"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { Search, Loader2, ShieldAlert } from "lucide-react";
import { riskColor, riskLabel, formatDate } from "@/lib/utils";

const CHAINS = ["all", "ethereum", "bsc", "polygon", "arbitrum", "base", "optimism", "solana"];
const LEVELS = [
  { v: "all", label: "All" },
  { v: "critical", label: "Critical" },
  { v: "high", label: "High" },
  { v: "medium", label: "Medium" },
  { v: "low", label: "Low" },
];

export default function ReportsListPage() {
  const [reports, setReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [chain, setChain] = useState("all");
  const [level, setLevel] = useState("all");
  const [search, setSearch] = useState("");
  const supabase = createClient();

  useEffect(() => {
    async function load() {
      setLoading(true);
      let q = supabase.from("reports").select("*").eq("published", true).order("created_at", { ascending: false });
      if (chain !== "all") q = q.eq("chain", chain);
      if (level !== "all") q = q.eq("risk_level", level);
      if (search) q = q.ilike("project_name", `%${search}%`);
      const { data } = await q.limit(60);
      setReports(data || []);
      setLoading(false);
    }
    load();
  }, [chain, level, search]);

  return (
    <>
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 py-10">
        <div className="mb-8">
          <h1 className="font-[family-name:var(--font-display)] text-3xl md:text-4xl font-black mb-2">
            ALL <span className="text-danger">SCAM REPORTS</span>
          </h1>
          <p className="text-secondary">AI-investigated Web3 projects — filter by chain or risk level</p>
        </div>

        {/* Filters */}
        <div className="grid md:grid-cols-[1fr_auto_auto] gap-3 mb-8">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search project..." className="w-full pl-10 pr-4 py-2.5 bg-[var(--color-bg-secondary)] border-2 border-[var(--color-border-default)] text-sm focus:border-danger/40 outline-none" />
          </div>
          <select value={chain} onChange={e => setChain(e.target.value)} className="px-4 py-2.5 bg-[var(--color-bg-secondary)] border-2 border-[var(--color-border-default)] text-sm">
            {CHAINS.map(c => <option key={c} value={c}>{c === "all" ? "All Chains" : c.toUpperCase()}</option>)}
          </select>
          <select value={level} onChange={e => setLevel(e.target.value)} className="px-4 py-2.5 bg-[var(--color-bg-secondary)] border-2 border-[var(--color-border-default)] text-sm">
            {LEVELS.map(l => <option key={l.v} value={l.v}>{l.label}</option>)}
          </select>
        </div>

        {loading ? (
          <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-danger" /></div>
        ) : reports.length === 0 ? (
          <div className="text-center py-20 border-2 border-dashed border-[var(--color-border-default)]">
            <ShieldAlert className="w-10 h-10 text-muted mx-auto mb-3" />
            <p className="text-muted mb-4">No reports match your filters.</p>
            <Link href="/submit" className="text-sm text-danger hover:underline">Submit a project</Link>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {reports.map(r => {
              const color = riskColor(r.risk_score);
              return (
                <Link key={r.id} href={`/reports/${r.slug}`} className="group">
                  <div className="bg-[var(--color-bg-secondary)] border-2 h-full p-5 transition-all hover:scale-[1.02]" style={{ borderColor: color + "40" }}>
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-[10px] font-mono text-muted uppercase">{r.chain}</span>
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5" style={{ color, backgroundColor: color + "15", border: `1px solid ${color}40` }}>
                        {riskLabel(r.risk_score)}
                      </span>
                    </div>
                    <h3 className="font-[family-name:var(--font-display)] font-black text-lg mb-2 group-hover:text-danger line-clamp-2">{r.project_name}</h3>
                    <div className="flex items-center gap-2 mb-3">
                      <div className="flex-1 h-1 bg-[var(--color-bg-primary)]"><div className="h-full" style={{ width: `${r.risk_score}%`, backgroundColor: color }} /></div>
                      <span className="text-xs font-mono font-bold" style={{ color }}>{r.risk_score}</span>
                    </div>
                    <p className="text-xs text-muted">{formatDate(r.created_at)} · {r.red_flags?.length || 0} red flags</p>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </main>
      <Footer />
    </>
  );
}
