import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getGoPlusSecurity, interpretGoPlus } from "@/lib/apis/goplus";
import { getContractInfo, getWalletActivity, analyzeCreatorWallet } from "@/lib/apis/etherscan";
import { getCoinGeckoInfo } from "@/lib/apis/coingecko";
import { scrapeWebsite, getDomainAge } from "@/lib/apis/scraper";
import { slugify } from "@/lib/utils";

export const runtime = "nodejs";
export const maxDuration = 300; // 5 min for long analysis

interface AnalyzeBody {
  submission_id: string;
}

export async function POST(request: NextRequest) {
  try {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) return NextResponse.json({ error: "API key not configured" }, { status: 500 });

    const { submission_id }: AnalyzeBody = await request.json();
    const supabase = await createClient();

    // 1. Load submission
    const { data: submission, error: subErr } = await supabase
      .from("submissions")
      .select("*")
      .eq("id", submission_id)
      .single();
    if (subErr || !submission) return NextResponse.json({ error: "Submission not found" }, { status: 404 });

    // Check if a report already exists for this project (same contract or URL)
    if (submission.contract_address) {
      const { data: existing } = await supabase
        .from("reports")
        .select("id, submission_count, published")
        .eq("contract_address", submission.contract_address.toLowerCase())
        .maybeSingle();
      if (existing) {
        // Increment submission count
        const newCount = (existing.submission_count || 0) + 1;
        await supabase.from("reports").update({
          submission_count: newCount,
          published: existing.published || newCount >= 3, // auto-publish on 3+ reports
          published_at: existing.published ? undefined : new Date().toISOString(),
        }).eq("id", existing.id);

        await supabase.from("submissions").update({
          status: "published",
          report_id: existing.id,
          duplicate_of: submission_id,
        }).eq("id", submission_id);

        return NextResponse.json({ report_id: existing.id, duplicate: true });
      }
    }

    // 2. Mark as analyzing
    await supabase.from("submissions").update({ status: "analyzing" }).eq("id", submission_id);

    // 3. Collect data in parallel
    const [goplus, contract, website, coingecko] = await Promise.all([
      submission.contract_address ? getGoPlusSecurity(submission.chain, submission.contract_address) : Promise.resolve(null),
      submission.contract_address ? getContractInfo(submission.chain, submission.contract_address) : Promise.resolve(null),
      scrapeWebsite(submission.website_url),
      submission.contract_address ? getCoinGeckoInfo(submission.chain, submission.contract_address) : Promise.resolve(null),
    ]);

    const domainAge = await getDomainAge(website.domain).catch(() => null);
    const creatorActivity = contract?.creator_address
      ? await getWalletActivity(submission.chain, contract.creator_address).catch(() => null)
      : null;

    // 4. Build red flags from on-chain data
    const autoFlags = [
      ...interpretGoPlus(goplus),
      ...analyzeCreatorWallet(creatorActivity),
    ];

    if (website.error) autoFlags.push({ title: "Website is unreachable", description: website.error, severity: 3 });
    if (!website.has_ssl) autoFlags.push({ title: "Website has no SSL", description: "No HTTPS — data sent to the site is unencrypted.", severity: 2 });
    if (domainAge !== null && domainAge < 30) autoFlags.push({ title: `Domain only ${domainAge} days old`, description: "Very new domains are a classic scam signal.", severity: 4 });
    if (contract && !contract.is_verified) autoFlags.push({ title: "Smart contract source not verified", description: "Cannot inspect what the contract does.", severity: 4 });

    // 5. Build Claude prompt with all collected data
    const rawData = {
      submission: {
        project_name: submission.project_name,
        website_url: submission.website_url,
        chain: submission.chain,
        contract_address: submission.contract_address,
        twitter_url: submission.twitter_url,
        telegram_url: submission.telegram_url,
        discord_url: submission.discord_url,
        whitepaper_url: submission.whitepaper_url,
        user_description: submission.description,
        user_notes: submission.user_notes,
      },
      website,
      domain_age_days: domainAge,
      contract,
      creator_wallet: creatorActivity,
      goplus_security: goplus,
      coingecko: coingecko,
      auto_detected_flags: autoFlags,
    };

    const Anthropic = (await import("@anthropic-ai/sdk")).default;
    const anthropic = new Anthropic({ apiKey });

    const systemPrompt = `You are a senior Web3 scam investigator for Web3Scam, a public-safety platform. Your job is to produce a thorough, evidence-based analysis of a crypto/blockchain project to determine if it is a scam.

You will receive pre-fetched data: website content, on-chain security report (GoPlus), contract details, creator wallet activity, market data (CoinGecko), and user-submitted info.

Your response MUST be valid JSON matching this schema exactly:
{
  "risk_score": 0-100 (integer, 0=safe, 100=definite scam),
  "risk_level": "low" | "medium" | "high" | "critical",
  "verdict": "avoid" | "caution" | "safe" | "uncertain",
  "red_flags": [{"title": "Short title", "description": "Detailed explanation citing evidence", "severity": 1-5}],
  "team_analysis": {"anonymous": boolean, "verified_members": [], "concerns": "text"},
  "contract_analysis": {"audited": boolean, "honeypot": boolean, "owner_privileges": "text", "holder_concentration": "text"},
  "revenue_model": "How the project claims to make money (or how scammers profit from it)",
  "how_to_participate_safely": "Only if verdict is 'safe' or 'caution' — practical steps to minimize risk. Otherwise, empty string.",
  "summary_article": "A full 1500-2500 word markdown article explaining the analysis for a general audience. Include: intro, project overview, team investigation, contract breakdown, red flags explanation, verdict, and recommendation. Use ## headings."
}

RULES:
- Be rigorous and honest. Don't label safe projects as scams, don't let obvious scams pass.
- CITE specific evidence from the data in your analysis.
- Consider the severity and pattern of red flags, not just the count.
- If critical flags exist (honeypot, hidden owner, selfdestruct, known scam) → risk_score >= 85, verdict = "avoid".
- If 0 flags and on CoinGecko with decent market cap + verified contract → risk_score < 30.
- Output ONLY the JSON, no explanation before or after.`;

    const userPrompt = `Analyze this Web3 project and produce the JSON report.

PROJECT DATA:
${JSON.stringify(rawData, null, 2)}

Produce the complete JSON analysis now.`;

    const message = await anthropic.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 8000,
      system: systemPrompt,
      messages: [{ role: "user", content: userPrompt }],
    });

    const content = message.content[0];
    const text = content.type === "text" ? content.text : "";

    // Parse JSON from response
    let analysis: any;
    try {
      // Extract JSON if wrapped
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      analysis = JSON.parse(jsonMatch ? jsonMatch[0] : text);
    } catch (e) {
      throw new Error("AI returned invalid JSON: " + text.substring(0, 200));
    }

    // 6. Save report
    const slug = `${slugify(submission.project_name)}-${Date.now().toString(36)}`;
    const shouldAutoPublish = analysis.risk_score >= 75;

    const { data: report, error: reportErr } = await supabase
      .from("reports")
      .insert({
        slug,
        project_name: submission.project_name,
        website_url: submission.website_url,
        contract_address: submission.contract_address?.toLowerCase() || null,
        chain: submission.chain,
        risk_score: analysis.risk_score,
        risk_level: analysis.risk_level,
        verdict: analysis.verdict,
        red_flags: analysis.red_flags || [],
        team_analysis: analysis.team_analysis || {},
        contract_analysis: analysis.contract_analysis || {},
        revenue_model: analysis.revenue_model,
        how_to_participate_safely: analysis.how_to_participate_safely,
        summary: analysis.summary_article,
        raw_data: rawData,
        submission_count: 1,
        published: shouldAutoPublish,
        published_at: shouldAutoPublish ? new Date().toISOString() : null,
      })
      .select("id")
      .single();

    if (reportErr) throw reportErr;

    // 7. Update submission with link
    await supabase.from("submissions").update({
      status: shouldAutoPublish ? "published" : "pending",
      report_id: report.id,
    }).eq("id", submission_id);

    return NextResponse.json({ report_id: report.id, slug, auto_published: shouldAutoPublish });
  } catch (error: any) {
    console.error("Analyze error:", error);
    // Mark submission as rejected on fatal error
    try {
      const { submission_id } = await request.clone().json();
      const supabase = await createClient();
      await supabase.from("submissions").update({ status: "rejected" }).eq("id", submission_id);
    } catch {}

    return NextResponse.json({ error: error.message || "Analysis failed" }, { status: 500 });
  }
}
