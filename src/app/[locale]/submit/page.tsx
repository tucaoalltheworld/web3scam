"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/providers/AuthProvider";
import { createClient } from "@/lib/supabase/client";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { ShieldAlert, Loader2, AlertTriangle, Zap } from "lucide-react";

const CHAINS = [
  { id: "ethereum", name: "Ethereum" },
  { id: "bsc", name: "BNB Smart Chain" },
  { id: "polygon", name: "Polygon" },
  { id: "arbitrum", name: "Arbitrum" },
  { id: "base", name: "Base" },
  { id: "optimism", name: "Optimism" },
  { id: "avalanche", name: "Avalanche" },
  { id: "solana", name: "Solana" },
  { id: "other", name: "Other" },
];

export default function SubmitPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [phase, setPhase] = useState<"form" | "submitting" | "analyzing">("form");
  const supabase = createClient();

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!user) { router.push("/login?redirect=/submit"); return; }
    setError("");
    setLoading(true);
    setPhase("submitting");

    try {
      const form = new FormData(e.currentTarget);
      const submission = {
        user_id: user.id,
        project_name: form.get("project_name") as string,
        website_url: form.get("website_url") as string,
        chain: form.get("chain") as string,
        contract_address: (form.get("contract_address") as string) || null,
        twitter_url: (form.get("twitter_url") as string) || null,
        telegram_url: (form.get("telegram_url") as string) || null,
        discord_url: (form.get("discord_url") as string) || null,
        whitepaper_url: (form.get("whitepaper_url") as string) || null,
        description: (form.get("description") as string) || null,
        user_notes: (form.get("user_notes") as string) || null,
        status: "pending",
      };

      const { data: inserted, error: insErr } = await supabase
        .from("submissions")
        .insert(submission)
        .select("id")
        .single();
      if (insErr) throw insErr;

      setPhase("analyzing");

      // Trigger AI analysis
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ submission_id: inserted.id }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || "Analysis failed");

      router.push(`/reports/${result.slug || result.report_id}`);
    } catch (e: any) {
      setError(e.message);
      setLoading(false);
      setPhase("form");
    }
  }

  if (authLoading) return <div className="min-h-screen flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-danger" /></div>;

  if (!user) {
    return (
      <>
        <Navbar />
        <div className="min-h-[calc(100vh-70px)] flex items-center justify-center p-4">
          <div className="text-center max-w-md">
            <AlertTriangle className="w-12 h-12 text-warning mx-auto mb-4" />
            <h1 className="font-[family-name:var(--font-display)] text-2xl font-black mb-3">Login Required</h1>
            <p className="text-secondary mb-6">You need an account to submit projects. This prevents spam and lets us track submissions.</p>
            <button onClick={() => router.push("/login?redirect=/submit")} className="px-6 py-3 bg-danger text-white font-bold">Login</button>
          </div>
        </div>
      </>
    );
  }

  if (phase === "analyzing") {
    return (
      <>
        <Navbar />
        <div className="min-h-[calc(100vh-70px)] flex items-center justify-center p-4">
          <div className="max-w-lg text-center">
            <div className="relative w-20 h-20 mx-auto mb-6">
              <div className="absolute inset-0 border-4 border-danger/20 rounded-full" />
              <div className="absolute inset-0 border-4 border-transparent border-t-danger rounded-full animate-spin" />
              <ShieldAlert className="absolute inset-0 m-auto w-8 h-8 text-danger" />
            </div>
            <h2 className="font-[family-name:var(--font-display)] text-2xl font-black mb-3">AI INVESTIGATION IN PROGRESS</h2>
            <div className="space-y-2 text-sm text-secondary text-left bg-[var(--color-bg-secondary)] border-2 border-[var(--color-border-default)] p-5 font-mono">
              <p className="text-safe">{"> Fetching website data..."}</p>
              <p className="text-safe">{"> Scanning smart contract on-chain..."}</p>
              <p className="text-safe">{"> Running GoPlus security checks..."}</p>
              <p className="text-warning">{"> Analyzing creator wallet history..."}</p>
              <p className="text-info">{"> Cross-referencing CoinGecko data..."}</p>
              <p className="text-danger">{"> Claude AI composing report..."}</p>
            </div>
            <p className="text-xs text-muted mt-4 font-mono">This can take 30-90 seconds. Do not close this page.</p>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Navbar />
      <main className="min-h-[calc(100vh-70px)] max-w-3xl mx-auto px-4 py-10">
        <div className="mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 mb-4 bg-danger/10 border border-danger/30 text-danger text-xs font-mono uppercase tracking-wider">
            <Zap className="w-3 h-3" /> AI Analysis • Avg 60 seconds
          </div>
          <h1 className="font-[family-name:var(--font-display)] text-3xl md:text-4xl font-black mb-3">
            SUBMIT A PROJECT FOR <span className="text-danger">INVESTIGATION</span>
          </h1>
          <p className="text-secondary">
            The more info you provide, the more accurate the AI analysis. Contract address is highly recommended for deep on-chain checks.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="bg-[var(--color-bg-secondary)] border-2 border-[var(--color-border-default)] p-5 space-y-4">
            <h3 className="text-xs font-mono text-danger uppercase tracking-wider">Required Info</h3>
            <div>
              <label className="text-xs font-bold text-secondary mb-1 block">Project Name *</label>
              <input name="project_name" required className="w-full px-4 py-3 bg-[var(--color-bg-primary)] border-2 border-[var(--color-border-default)] text-sm focus:border-danger/40 outline-none" placeholder="e.g. SquidGame Token" />
            </div>
            <div>
              <label className="text-xs font-bold text-secondary mb-1 block">Official Website URL *</label>
              <input name="website_url" type="url" required className="w-full px-4 py-3 bg-[var(--color-bg-primary)] border-2 border-[var(--color-border-default)] text-sm focus:border-danger/40 outline-none" placeholder="https://example.com" />
            </div>
            <div>
              <label className="text-xs font-bold text-secondary mb-1 block">Blockchain *</label>
              <select name="chain" required className="w-full px-4 py-3 bg-[var(--color-bg-primary)] border-2 border-[var(--color-border-default)] text-sm focus:border-danger/40 outline-none">
                {CHAINS.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-secondary mb-1 block">Contract Address (highly recommended)</label>
              <input name="contract_address" className="w-full px-4 py-3 bg-[var(--color-bg-primary)] border-2 border-[var(--color-border-default)] text-sm font-mono focus:border-danger/40 outline-none" placeholder="0x..." />
              <p className="text-[10px] text-muted mt-1 font-mono">Enables on-chain security scan (honeypot, owner privileges, etc.)</p>
            </div>
          </div>

          <div className="bg-[var(--color-bg-secondary)] border-2 border-[var(--color-border-default)] p-5 space-y-4">
            <h3 className="text-xs font-mono text-info uppercase tracking-wider">Social & Docs (optional)</h3>
            <div className="grid sm:grid-cols-2 gap-4">
              <input name="twitter_url" className="px-4 py-3 bg-[var(--color-bg-primary)] border-2 border-[var(--color-border-default)] text-sm focus:border-info/40 outline-none" placeholder="Twitter / X URL" />
              <input name="telegram_url" className="px-4 py-3 bg-[var(--color-bg-primary)] border-2 border-[var(--color-border-default)] text-sm focus:border-info/40 outline-none" placeholder="Telegram URL" />
              <input name="discord_url" className="px-4 py-3 bg-[var(--color-bg-primary)] border-2 border-[var(--color-border-default)] text-sm focus:border-info/40 outline-none" placeholder="Discord URL" />
              <input name="whitepaper_url" className="px-4 py-3 bg-[var(--color-bg-primary)] border-2 border-[var(--color-border-default)] text-sm focus:border-info/40 outline-none" placeholder="Whitepaper URL" />
            </div>
          </div>

          <div className="bg-[var(--color-bg-secondary)] border-2 border-[var(--color-border-default)] p-5 space-y-4">
            <h3 className="text-xs font-mono text-warning uppercase tracking-wider">Your Context (optional)</h3>
            <div>
              <label className="text-xs font-bold text-secondary mb-1 block">How did you come across this project?</label>
              <textarea name="description" rows={3} className="w-full px-4 py-3 bg-[var(--color-bg-primary)] border-2 border-[var(--color-border-default)] text-sm focus:border-warning/40 outline-none resize-none" placeholder="e.g. I saw an ad on Telegram promising 100x returns..." />
            </div>
            <div>
              <label className="text-xs font-bold text-secondary mb-1 block">Why are you suspicious?</label>
              <textarea name="user_notes" rows={3} className="w-full px-4 py-3 bg-[var(--color-bg-primary)] border-2 border-[var(--color-border-default)] text-sm focus:border-warning/40 outline-none resize-none" placeholder="e.g. Team is anonymous, unrealistic APY, no audit..." />
            </div>
          </div>

          {error && <p className="text-sm text-danger font-mono bg-danger/10 p-3 border border-danger/30">{error}</p>}

          <button type="submit" disabled={loading} className="w-full flex items-center justify-center gap-3 px-8 py-4 bg-danger text-white font-[family-name:var(--font-display)] text-lg font-black hover:shadow-[var(--shadow-glow-danger)] transition-all disabled:opacity-50">
            {loading ? <><Loader2 className="w-5 h-5 animate-spin" /> Submitting...</> : <><ShieldAlert className="w-5 h-5" /> Investigate This Project</>}
          </button>
          <p className="text-xs text-center text-muted font-mono">Free • No payment • Results delivered in under 90 seconds</p>
        </form>
      </main>
      <Footer />
    </>
  );
}
