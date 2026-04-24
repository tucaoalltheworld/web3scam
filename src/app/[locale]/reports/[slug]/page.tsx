"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/components/providers/AuthProvider";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import RiskScoreGauge from "@/components/RiskScoreGauge";
import { shortAddress, formatDate, riskColor } from "@/lib/utils";
import { AlertTriangle, ShieldAlert, CheckCircle2, XCircle, ExternalLink, Users, Code, Flame, Share2, Loader2, Eye } from "lucide-react";

interface Report {
  id: string;
  slug: string;
  project_name: string;
  website_url: string;
  contract_address: string | null;
  chain: string;
  risk_score: number;
  risk_level: string;
  verdict: string;
  red_flags: Array<{ title: string; description: string; severity: number }>;
  team_analysis: any;
  contract_analysis: any;
  revenue_model: string;
  how_to_participate_safely: string;
  summary: string;
  raw_data: any;
  submission_count: number;
  victim_count: number;
  views: number;
  upvotes: number;
  published: boolean;
  created_at: string;
}

const VERDICT_META: Record<string, { color: string; label: string; icon: any }> = {
  avoid: { color: "#FF1744", label: "DO NOT PARTICIPATE", icon: XCircle },
  caution: { color: "#FFB800", label: "PROCEED WITH CAUTION", icon: AlertTriangle },
  safe: { color: "#00FF88", label: "APPEARS SAFE", icon: CheckCircle2 },
  uncertain: { color: "#00D4FF", label: "INSUFFICIENT DATA", icon: AlertTriangle },
};

export default function ReportDetailPage() {
  const params = useParams<{ slug: string }>();
  const { user } = useAuth();
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);
  const [voting, setVoting] = useState(false);
  const [hasVoted, setHasVoted] = useState(false);
  const supabase = createClient();

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from("reports")
        .select("*")
        .or(`slug.eq.${params.slug},id.eq.${params.slug}`)
        .single();
      setReport(data);
      setLoading(false);

      if (data) {
        // increment views (best effort)
        supabase.from("reports").update({ views: (data.views || 0) + 1 }).eq("id", data.id).then(() => {});

        // check if user voted
        if (user) {
          const { data: vote } = await supabase.from("victim_votes").select("id").eq("report_id", data.id).eq("user_id", user.id).maybeSingle();
          setHasVoted(!!vote);
        }
      }
    }
    load();
  }, [params.slug, user]);

  async function handleVote() {
    if (!user || !report) return;
    setVoting(true);
    if (hasVoted) {
      await supabase.from("victim_votes").delete().eq("report_id", report.id).eq("user_id", user.id);
      setHasVoted(false);
      setReport({ ...report, victim_count: Math.max(0, report.victim_count - 1) });
    } else {
      await supabase.from("victim_votes").insert({ report_id: report.id, user_id: user.id });
      setHasVoted(true);
      setReport({ ...report, victim_count: report.victim_count + 1 });
    }
    setVoting(false);
  }

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="min-h-[70vh] flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-danger" />
        </div>
      </>
    );
  }

  if (!report) {
    return (
      <>
        <Navbar />
        <div className="min-h-[70vh] flex items-center justify-center text-center">
          <div>
            <AlertTriangle className="w-12 h-12 text-warning mx-auto mb-4" />
            <h1 className="text-2xl font-black mb-2">Report not found</h1>
            <Link href="/reports" className="text-danger hover:underline">← Back to reports</Link>
          </div>
        </div>
      </>
    );
  }

  const verdict = VERDICT_META[report.verdict] || VERDICT_META.uncertain;
  const VerdictIcon = verdict.icon;

  return (
    <>
      <Navbar />
      <div className="scanline" />

      {/* HERO */}
      <section className="relative overflow-hidden border-b-2 border-[var(--color-border-default)] grid-bg">
        <div className="max-w-6xl mx-auto px-4 py-12">
          <div className="flex items-center gap-2 mb-3 text-xs font-mono text-muted">
            <Link href="/" className="hover:text-danger">HOME</Link>
            <span>/</span>
            <Link href="/reports" className="hover:text-danger">REPORTS</Link>
            <span>/</span>
            <span className="text-foreground">{report.project_name.toUpperCase()}</span>
          </div>

          <div className="grid lg:grid-cols-3 gap-8 items-start">
            {/* Left: Title + verdict */}
            <div className="lg:col-span-2">
              <div className="flex items-center gap-2 mb-3">
                <span className="px-2 py-1 text-[10px] font-mono uppercase tracking-widest bg-[var(--color-bg-secondary)] border border-[var(--color-border-default)]">
                  {report.chain}
                </span>
                {report.submission_count > 1 && (
                  <span className="px-2 py-1 text-[10px] font-mono uppercase tracking-widest text-warning bg-warning/10 border border-warning/30">
                    <Flame className="inline w-3 h-3 mr-1" /> Reported by {report.submission_count} users
                  </span>
                )}
              </div>

              <h1 className="font-[family-name:var(--font-display)] text-4xl md:text-5xl font-black mb-4 tracking-tight">
                {report.project_name}
              </h1>

              <a href={report.website_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm text-info hover:underline mb-6">
                {report.website_url} <ExternalLink className="w-3 h-3" />
              </a>

              {/* Verdict banner */}
              <div className="flex items-center gap-4 p-5 border-2" style={{ borderColor: verdict.color, backgroundColor: `${verdict.color}10` }}>
                <VerdictIcon className="w-12 h-12" style={{ color: verdict.color }} />
                <div>
                  <div className="text-xs font-mono opacity-70" style={{ color: verdict.color }}>FINAL VERDICT</div>
                  <div className="font-[family-name:var(--font-display)] text-xl font-black" style={{ color: verdict.color }}>
                    {verdict.label}
                  </div>
                </div>
              </div>

              {/* Meta */}
              <div className="flex flex-wrap gap-4 mt-5 text-xs font-mono text-muted">
                <span className="flex items-center gap-1"><Eye className="w-3 h-3" /> {report.views} views</span>
                <span>Analyzed {formatDate(report.created_at)}</span>
                {report.contract_address && (
                  <span className="flex items-center gap-1">
                    CA: <code className="text-secondary">{shortAddress(report.contract_address)}</code>
                  </span>
                )}
              </div>
            </div>

            {/* Right: Risk gauge */}
            <div>
              <RiskScoreGauge score={report.risk_score} />
            </div>
          </div>
        </div>
      </section>

      {/* Main content */}
      <main className="max-w-6xl mx-auto px-4 py-10">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Left: Red flags + article */}
          <div className="lg:col-span-2 space-y-8">
            {/* Red Flags */}
            {report.red_flags && report.red_flags.length > 0 && (
              <section>
                <h2 className="font-[family-name:var(--font-display)] text-2xl font-black mb-4 flex items-center gap-2">
                  <ShieldAlert className="w-6 h-6 text-danger" />
                  RED <span className="text-danger">FLAGS</span>
                  <span className="text-xs font-mono text-muted ml-2">{report.red_flags.length} detected</span>
                </h2>
                <div className="space-y-3">
                  {report.red_flags.sort((a, b) => b.severity - a.severity).map((flag, i) => (
                    <div key={i} className="bg-[var(--color-bg-secondary)] border-2 p-4 flex gap-4" style={{ borderColor: flag.severity >= 4 ? "#FF1744" : flag.severity >= 3 ? "#FFB800" : "#00D4FF" }}>
                      <div className="flex-shrink-0">
                        <div className="w-10 h-10 flex items-center justify-center font-bold text-sm" style={{ backgroundColor: flag.severity >= 4 ? "#FF174420" : flag.severity >= 3 ? "#FFB80020" : "#00D4FF20", color: flag.severity >= 4 ? "#FF1744" : flag.severity >= 3 ? "#FFB800" : "#00D4FF" }}>
                          {"★".repeat(flag.severity)}
                        </div>
                      </div>
                      <div className="flex-1">
                        <h3 className="font-bold text-sm mb-1">{flag.title}</h3>
                        <p className="text-sm text-secondary leading-relaxed">{flag.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Full Article */}
            <section>
              <h2 className="font-[family-name:var(--font-display)] text-2xl font-black mb-4">DEEP DIVE ANALYSIS</h2>
              <article className="prose prose-invert max-w-none prose-headings:font-[family-name:var(--font-display)] prose-headings:text-danger prose-a:text-info prose-strong:text-foreground prose-p:text-secondary prose-p:leading-relaxed prose-li:text-secondary bg-[var(--color-bg-secondary)] border-2 border-[var(--color-border-default)] p-6">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{report.summary}</ReactMarkdown>
              </article>
            </section>

            {/* Safe participation guide */}
            {report.how_to_participate_safely && (report.verdict === "safe" || report.verdict === "caution") && (
              <section className="bg-safe/5 border-2 border-safe/30 p-6">
                <h2 className="font-[family-name:var(--font-display)] text-xl font-black text-safe mb-3 flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5" /> HOW TO PARTICIPATE SAFELY
                </h2>
                <p className="text-sm text-secondary leading-relaxed whitespace-pre-line">{report.how_to_participate_safely}</p>
              </section>
            )}
          </div>

          {/* Right: Sidebar with quick stats + voting */}
          <aside className="space-y-4">
            {/* Quick diagnostics */}
            <div className="bg-[var(--color-bg-secondary)] border-2 border-[var(--color-border-default)] p-5">
              <h3 className="text-xs font-mono text-muted uppercase tracking-wider mb-3">Quick Diagnostics</h3>
              <div className="space-y-3 text-sm">
                <DiagRow label="Contract Audited" value={report.contract_analysis?.audited} />
                <DiagRow label="Honeypot Check" value={!report.contract_analysis?.honeypot} invert />
                <DiagRow label="Team Public" value={!report.team_analysis?.anonymous} />
              </div>
            </div>

            {/* Revenue model */}
            {report.revenue_model && (
              <div className="bg-[var(--color-bg-secondary)] border-2 border-[var(--color-border-default)] p-5">
                <h3 className="text-xs font-mono text-muted uppercase tracking-wider mb-3">Revenue Model</h3>
                <p className="text-sm text-secondary leading-relaxed">{report.revenue_model}</p>
              </div>
            )}

            {/* Victim vote */}
            <div className="bg-[var(--color-bg-secondary)] border-2 border-[var(--color-border-default)] p-5">
              <h3 className="text-xs font-mono text-muted uppercase tracking-wider mb-2">Community Report</h3>
              <p className="text-2xl font-[family-name:var(--font-mono)] font-black text-danger mb-2">{report.victim_count}</p>
              <p className="text-xs text-muted mb-3">people confirmed they lost money to this project</p>
              {user ? (
                <button onClick={handleVote} disabled={voting} className={`w-full px-3 py-2 text-xs font-bold border-2 transition-all ${hasVoted ? "bg-danger/10 border-danger/40 text-danger" : "bg-[var(--color-bg-primary)] border-[var(--color-border-default)] hover:border-danger/40"} disabled:opacity-50`}>
                  {voting ? "..." : hasVoted ? "✓ You reported this" : "I was scammed by this"}
                </button>
              ) : (
                <Link href="/login" className="block text-xs text-center text-info hover:underline">Login to report</Link>
              )}
            </div>

            {/* Share */}
            <div className="bg-[var(--color-bg-secondary)] border-2 border-[var(--color-border-default)] p-5">
              <h3 className="text-xs font-mono text-muted uppercase tracking-wider mb-3 flex items-center gap-1">
                <Share2 className="w-3 h-3" /> Share This Warning
              </h3>
              <div className="flex gap-2">
                <a target="_blank" rel="noopener" href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(`⚠️ SCAM ALERT: ${report.project_name} — Risk score ${report.risk_score}/100\n\nFull analysis:`)}&url=${encodeURIComponent(typeof window !== "undefined" ? window.location.href : "")}`} className="flex-1 px-3 py-2 text-xs text-center bg-info/10 border border-info/30 text-info hover:bg-info/20">Twitter</a>
                <a target="_blank" rel="noopener" href={`https://t.me/share/url?url=${encodeURIComponent(typeof window !== "undefined" ? window.location.href : "")}&text=${encodeURIComponent(`⚠️ SCAM ALERT: ${report.project_name}`)}`} className="flex-1 px-3 py-2 text-xs text-center bg-info/10 border border-info/30 text-info hover:bg-info/20">Telegram</a>
              </div>
            </div>
          </aside>
        </div>
      </main>
      <Footer />
    </>
  );
}

function DiagRow({ label, value, invert }: { label: string; value: any; invert?: boolean }) {
  const positive = invert ? !!value : !!value;
  return (
    <div className="flex items-center justify-between">
      <span className="text-secondary">{label}</span>
      {value === undefined ? (
        <span className="text-muted text-xs">—</span>
      ) : positive ? (
        <CheckCircle2 className="w-4 h-4 text-safe" />
      ) : (
        <XCircle className="w-4 h-4 text-danger" />
      )}
    </div>
  );
}
