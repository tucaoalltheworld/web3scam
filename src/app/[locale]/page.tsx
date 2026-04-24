"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { createClient } from "@/lib/supabase/client";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { ShieldAlert, Zap, Search, ArrowRight, Flame, AlertTriangle, ShieldCheck, Users, Activity } from "lucide-react";
import { riskColor, riskLabel, formatDate } from "@/lib/utils";

export default function HomePage() {
  const [reports, setReports] = useState<any[]>([]);
  const [stats, setStats] = useState({ totalReports: 0, highRisk: 0, totalSubmissions: 0 });
  const supabase = createClient();

  useEffect(() => {
    async function load() {
      const [{ data: latest }, reportsCount, highRiskCount, subCount] = await Promise.all([
        supabase.from("reports").select("*").eq("published", true).order("created_at", { ascending: false }).limit(12),
        supabase.from("reports").select("id", { count: "exact", head: true }).eq("published", true),
        supabase.from("reports").select("id", { count: "exact", head: true }).eq("published", true).gte("risk_score", 75),
        supabase.from("submissions").select("id", { count: "exact", head: true }),
      ]);
      setReports(latest || []);
      setStats({
        totalReports: reportsCount.count || 0,
        highRisk: highRiskCount.count || 0,
        totalSubmissions: subCount.count || 0,
      });
    }
    load();
  }, []);

  return (
    <>
      <Navbar />
      <div className="scanline" />

      {/* HERO */}
      <section className="relative overflow-hidden grid-bg">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-10 left-10 w-64 h-64 rounded-full bg-danger/20 blur-[120px]" />
          <div className="absolute bottom-10 right-10 w-64 h-64 rounded-full bg-critical/20 blur-[120px]" />
        </div>

        <div className="relative max-w-6xl mx-auto px-4 py-20 md:py-28 text-center">
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="inline-flex items-center gap-2 px-4 py-1.5 mb-6 bg-danger/10 border border-danger/30 text-danger text-xs font-mono uppercase tracking-widest pulse-danger">
            <AlertTriangle className="w-3 h-3" /> CRYPTO SCAM ALERT SYSTEM
          </motion.div>

          <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="font-[family-name:var(--font-display)] text-4xl md:text-7xl font-black mb-6 leading-[1.05]">
            UNMASK<br />
            <span className="text-danger">WEB3 SCAMS</span>
            <br /> BEFORE THEY DRAIN YOU
          </motion.h1>

          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }} className="text-lg md:text-xl text-secondary max-w-3xl mx-auto mb-10 leading-relaxed">
            Submit any blockchain project. AI investigates the team, smart contract, tokenomics & red flags in 60 seconds.<br />
            <span className="text-safe font-mono text-sm">Free. No sign-ups. Just answers.</span>
          </motion.p>

          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
            <Link href="/submit" className="group flex items-center gap-2 px-8 py-4 bg-danger text-white font-[family-name:var(--font-display)] font-black hover:shadow-[var(--shadow-glow-danger)] transition-all">
              <ShieldAlert className="w-5 h-5" /> INVESTIGATE A PROJECT
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
            <Link href="/reports" className="flex items-center gap-2 px-8 py-4 border-2 border-[var(--color-border-default)] font-bold hover:border-danger/40 hover:text-danger transition-colors">
              <Search className="w-4 h-4" /> Browse Reports
            </Link>
          </motion.div>

          {/* Stats row */}
          <div className="grid grid-cols-3 gap-4 max-w-3xl mx-auto">
            <StatBlock value={stats.totalReports} label="Projects Analyzed" color="#00D4FF" />
            <StatBlock value={stats.highRisk} label="Scams Identified" color="#FF1744" />
            <StatBlock value={stats.totalSubmissions} label="Community Submissions" color="#FFB800" />
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="border-y-2 border-[var(--color-border-default)] bg-[var(--color-bg-secondary)]/30">
        <div className="max-w-6xl mx-auto px-4 py-16">
          <h2 className="font-[family-name:var(--font-display)] text-2xl md:text-3xl font-black text-center mb-2">HOW IT WORKS</h2>
          <p className="text-secondary text-center mb-12">Three steps. One minute. Zero guesswork.</p>

          <div className="grid md:grid-cols-3 gap-6">
            <HowStep num="01" title="SUBMIT" desc="Paste a project URL, contract address, and any social links. Takes 30 seconds." icon={Zap} color="#00D4FF" />
            <HowStep num="02" title="AI INVESTIGATES" desc="GoPlus security scan + Etherscan on-chain check + Claude AI deep analysis of team, contract, tokenomics." icon={Search} color="#FFB800" />
            <HowStep num="03" title="GET VERDICT" desc="Risk score 0-100, red flags list, and a full plain-English report telling you exactly what to do." icon={ShieldCheck} color="#FF1744" />
          </div>
        </div>
      </section>

      {/* LATEST REPORTS */}
      <section className="max-w-6xl mx-auto px-4 py-16">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="font-[family-name:var(--font-display)] text-2xl md:text-3xl font-black mb-1 flex items-center gap-2">
              <Flame className="w-6 h-6 text-danger" /> LATEST ALERTS
            </h2>
            <p className="text-xs font-mono text-muted uppercase tracking-wider">Hottest scam warnings this week</p>
          </div>
          <Link href="/reports" className="text-sm font-bold text-danger hover:underline flex items-center gap-1">
            View All <ArrowRight className="w-3 h-3" />
          </Link>
        </div>

        {reports.length === 0 ? (
          <div className="text-center py-16 border-2 border-dashed border-[var(--color-border-default)]">
            <Activity className="w-10 h-10 text-muted mx-auto mb-3" />
            <p className="text-muted text-sm mb-4">No published reports yet. Be the first to submit a project.</p>
            <Link href="/submit" className="inline-flex items-center gap-2 px-5 py-2 bg-danger text-white text-sm font-bold">
              <ShieldAlert className="w-4 h-4" /> Submit First Project
            </Link>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {reports.map((r, i) => <ReportCard key={r.id} report={r} index={i} />)}
          </div>
        )}
      </section>

      {/* CTA */}
      <section className="max-w-4xl mx-auto px-4 py-16 text-center">
        <h2 className="font-[family-name:var(--font-display)] text-2xl md:text-4xl font-black mb-4">
          FOUND A SUSPICIOUS PROJECT?
        </h2>
        <p className="text-secondary mb-8">Protect the community. Submit it now — the AI will do the rest.</p>
        <Link href="/submit" className="inline-flex items-center gap-2 px-8 py-4 bg-danger text-white font-[family-name:var(--font-display)] font-black hover:shadow-[var(--shadow-glow-danger)] transition-all">
          <ShieldAlert className="w-5 h-5" /> START INVESTIGATION <ArrowRight className="w-4 h-4" />
        </Link>
      </section>

      <Footer />
    </>
  );
}

function StatBlock({ value, label, color }: { value: number; label: string; color: string }) {
  return (
    <div className="bg-[var(--color-bg-secondary)]/50 border-2 border-[var(--color-border-default)] p-4">
      <div className="font-[family-name:var(--font-mono)] text-3xl font-black" style={{ color }}>{value}</div>
      <div className="text-[10px] font-mono text-muted uppercase tracking-wider mt-1">{label}</div>
    </div>
  );
}

function HowStep({ num, title, desc, icon: Icon, color }: any) {
  return (
    <div className="relative bg-[var(--color-bg-secondary)] border-2 border-[var(--color-border-default)] p-6 hover:border-opacity-60 transition-all" style={{ borderColor: color + "40" }}>
      <div className="font-[family-name:var(--font-mono)] text-4xl font-black opacity-20 absolute top-4 right-4" style={{ color }}>{num}</div>
      <div className="w-10 h-10 mb-4 flex items-center justify-center border-2" style={{ borderColor: color, color, backgroundColor: color + "15" }}>
        <Icon className="w-5 h-5" />
      </div>
      <h3 className="font-[family-name:var(--font-display)] text-lg font-black mb-2" style={{ color }}>{title}</h3>
      <p className="text-sm text-secondary leading-relaxed">{desc}</p>
    </div>
  );
}

function ReportCard({ report, index }: { report: any; index: number }) {
  const color = riskColor(report.risk_score);
  const label = riskLabel(report.risk_score);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
    >
      <Link href={`/reports/${report.slug}`} className="block group">
        <div className="bg-[var(--color-bg-secondary)] border-2 border-[var(--color-border-default)] hover:border-opacity-60 transition-all h-full flex flex-col" style={{ borderColor: color + "40" }}>
          <div className="p-5 flex-1">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[10px] font-mono uppercase tracking-widest text-muted">{report.chain}</span>
              <span className="px-2 py-0.5 text-[10px] font-mono font-bold" style={{ color, backgroundColor: color + "15", border: `1px solid ${color}40` }}>
                {label}
              </span>
            </div>
            <h3 className="font-[family-name:var(--font-display)] text-lg font-black mb-2 group-hover:text-danger transition-colors line-clamp-2">
              {report.project_name}
            </h3>
            <p className="text-xs text-secondary line-clamp-2 mb-4">
              {report.summary?.replace(/[#*`>\-]/g, "").substring(0, 130)}...
            </p>
            <div className="flex items-center gap-2">
              <div className="flex-1 h-1.5 bg-[var(--color-bg-primary)] overflow-hidden">
                <div className="h-full transition-all" style={{ width: `${report.risk_score}%`, backgroundColor: color }} />
              </div>
              <span className="text-xs font-mono font-bold" style={{ color }}>{report.risk_score}</span>
            </div>
          </div>
          <div className="border-t border-[var(--color-border-default)] px-5 py-3 flex items-center justify-between text-[10px] font-mono text-muted">
            <span>{formatDate(report.created_at)}</span>
            <span className="flex items-center gap-3">
              {report.victim_count > 0 && <span className="text-danger"><Users className="w-3 h-3 inline" /> {report.victim_count}</span>}
              <span>{report.red_flags?.length || 0} flags</span>
            </span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
