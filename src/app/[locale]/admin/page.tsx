"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/components/providers/AuthProvider";
import { createClient } from "@/lib/supabase/client";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { Loader2, Shield, Eye, CheckCircle2, X } from "lucide-react";
import { riskColor, formatDate } from "@/lib/utils";

export default function AdminPage() {
  const { user, role, loading: authLoading } = useAuth();
  const router = useRouter();
  const [reports, setReports] = useState<any[]>([]);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [tab, setTab] = useState<"pending" | "all">("pending");
  const [loading, setLoading] = useState(true);
  const supabase = createClient();

  useEffect(() => {
    if (authLoading) return;
    if (!user || role !== "admin") { router.push("/"); return; }

    async function load() {
      const [{ data: rpts }, { data: subs }] = await Promise.all([
        supabase.from("reports").select("*").order("created_at", { ascending: false }).limit(100),
        supabase.from("submissions").select("*").order("created_at", { ascending: false }).limit(50),
      ]);
      setReports(rpts || []);
      setSubmissions(subs || []);
      setLoading(false);
    }
    load();
  }, [user, role, authLoading]);

  async function togglePublish(id: string, published: boolean) {
    await supabase.from("reports").update({
      published: !published,
      published_at: !published ? new Date().toISOString() : null,
    }).eq("id", id);
    setReports(reports.map(r => r.id === id ? { ...r, published: !published } : r));
  }

  async function deleteReport(id: string) {
    if (!confirm("Delete this report permanently?")) return;
    await supabase.from("reports").delete().eq("id", id);
    setReports(reports.filter(r => r.id !== id));
  }

  if (authLoading || loading) return <><Navbar /><div className="min-h-[60vh] flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-danger" /></div></>;

  const filtered = tab === "pending" ? reports.filter(r => !r.published) : reports;

  return (
    <>
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 py-10">
        <div className="flex items-center gap-3 mb-6">
          <Shield className="w-7 h-7 text-info" />
          <h1 className="font-[family-name:var(--font-display)] text-3xl font-black">ADMIN <span className="text-info">CONTROL</span></h1>
        </div>

        {/* Stats */}
        <div className="grid md:grid-cols-4 gap-4 mb-8">
          <StatCard label="Total Reports" value={reports.length} color="#00D4FF" />
          <StatCard label="Published" value={reports.filter(r => r.published).length} color="#00FF88" />
          <StatCard label="Pending Review" value={reports.filter(r => !r.published).length} color="#FFB800" />
          <StatCard label="Submissions" value={submissions.length} color="#FF1744" />
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6 border-b-2 border-[var(--color-border-default)]">
          <button onClick={() => setTab("pending")} className={`px-4 py-2 text-sm font-bold ${tab === "pending" ? "text-danger border-b-2 border-danger -mb-[2px]" : "text-muted"}`}>
            PENDING ({reports.filter(r => !r.published).length})
          </button>
          <button onClick={() => setTab("all")} className={`px-4 py-2 text-sm font-bold ${tab === "all" ? "text-danger border-b-2 border-danger -mb-[2px]" : "text-muted"}`}>
            ALL REPORTS ({reports.length})
          </button>
        </div>

        {/* Reports table */}
        <div className="bg-[var(--color-bg-secondary)] border-2 border-[var(--color-border-default)] overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b-2 border-[var(--color-border-default)]">
                <th className="text-left px-4 py-3 text-xs font-mono text-muted uppercase">Project</th>
                <th className="text-left px-4 py-3 text-xs font-mono text-muted uppercase">Chain</th>
                <th className="text-left px-4 py-3 text-xs font-mono text-muted uppercase">Risk</th>
                <th className="text-left px-4 py-3 text-xs font-mono text-muted uppercase">Verdict</th>
                <th className="text-left px-4 py-3 text-xs font-mono text-muted uppercase">Status</th>
                <th className="text-left px-4 py-3 text-xs font-mono text-muted uppercase">Date</th>
                <th className="text-right px-4 py-3 text-xs font-mono text-muted uppercase">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-muted">No reports</td></tr>
              ) : filtered.map(r => (
                <tr key={r.id} className="border-b border-[var(--color-border-default)] hover:bg-[var(--color-bg-surface)]">
                  <td className="px-4 py-3 font-bold">{r.project_name}</td>
                  <td className="px-4 py-3 text-xs font-mono">{r.chain}</td>
                  <td className="px-4 py-3">
                    <span className="font-mono font-bold" style={{ color: riskColor(r.risk_score) }}>{r.risk_score}</span>
                  </td>
                  <td className="px-4 py-3 text-xs uppercase">{r.verdict}</td>
                  <td className="px-4 py-3">
                    <span className={`text-[10px] font-mono px-2 py-0.5 ${r.published ? "bg-safe/10 text-safe border border-safe/30" : "bg-warning/10 text-warning border border-warning/30"}`}>
                      {r.published ? "PUBLISHED" : "DRAFT"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted font-mono">{formatDate(r.created_at)}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1 justify-end">
                      <Link href={`/reports/${r.slug}`} className="p-1.5 hover:bg-info/10 text-info"><Eye className="w-4 h-4" /></Link>
                      <button onClick={() => togglePublish(r.id, r.published)} className="p-1.5 hover:bg-safe/10 text-safe" title={r.published ? "Unpublish" : "Publish"}><CheckCircle2 className="w-4 h-4" /></button>
                      <button onClick={() => deleteReport(r.id)} className="p-1.5 hover:bg-danger/10 text-danger"><X className="w-4 h-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
      <Footer />
    </>
  );
}

function StatCard({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="bg-[var(--color-bg-secondary)] border-2 border-[var(--color-border-default)] p-4">
      <div className="text-xs font-mono text-muted uppercase mb-1">{label}</div>
      <div className="text-3xl font-[family-name:var(--font-mono)] font-black" style={{ color }}>{value}</div>
    </div>
  );
}
