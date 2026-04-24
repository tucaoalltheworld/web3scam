"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/providers/AuthProvider";
import { createClient } from "@/lib/supabase/client";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { Loader2, FileClock, CheckCircle2, AlertCircle, Clock, ShieldAlert } from "lucide-react";
import { formatDate } from "@/lib/utils";

const STATUS_META: Record<string, { color: string; icon: any; label: string }> = {
  pending: { color: "#FFB800", icon: Clock, label: "Pending" },
  analyzing: { color: "#00D4FF", icon: Loader2, label: "Analyzing" },
  published: { color: "#00FF88", icon: CheckCircle2, label: "Published" },
  rejected: { color: "#FF1744", icon: AlertCircle, label: "Failed" },
};

export default function MySubmissionsPage() {
  const { user, loading: authLoading } = useAuth();
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();

  useEffect(() => {
    if (!user) return;
    async function load() {
      const { data } = await supabase
        .from("submissions")
        .select("*, reports(id, slug, risk_score, risk_level, verdict)")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false });
      setSubmissions(data || []);
      setLoading(false);
    }
    load();
  }, [user]);

  if (authLoading || loading) return (
    <><Navbar /><div className="min-h-[60vh] flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-danger" /></div></>
  );

  return (
    <>
      <Navbar />
      <main className="max-w-5xl mx-auto px-4 py-10">
        <h1 className="font-[family-name:var(--font-display)] text-3xl font-black mb-2">MY <span className="text-danger">SUBMISSIONS</span></h1>
        <p className="text-secondary mb-8">Track projects you've submitted for analysis</p>

        {submissions.length === 0 ? (
          <div className="text-center py-16 border-2 border-dashed border-[var(--color-border-default)]">
            <FileClock className="w-10 h-10 text-muted mx-auto mb-3" />
            <p className="text-muted mb-4">You haven't submitted any projects yet.</p>
            <Link href="/submit" className="inline-flex items-center gap-2 px-5 py-2 bg-danger text-white text-sm font-bold">
              <ShieldAlert className="w-4 h-4" /> Submit First Project
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {submissions.map(s => {
              const meta = STATUS_META[s.status] || STATUS_META.pending;
              const Icon = meta.icon;
              return (
                <div key={s.id} className="bg-[var(--color-bg-secondary)] border-2 border-[var(--color-border-default)] p-5 flex items-center gap-4 flex-wrap">
                  <Icon className={`w-5 h-5 ${s.status === "analyzing" ? "animate-spin" : ""}`} style={{ color: meta.color }} />
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold truncate">{s.project_name}</h3>
                    <p className="text-xs text-muted truncate">{s.website_url}</p>
                    <p className="text-[10px] font-mono text-muted mt-1">{formatDate(s.created_at)} · {s.chain}</p>
                  </div>
                  <span className="px-2 py-1 text-[10px] font-mono font-bold" style={{ color: meta.color, backgroundColor: meta.color + "15", border: `1px solid ${meta.color}40` }}>
                    {meta.label.toUpperCase()}
                  </span>
                  {s.reports && (
                    <Link href={`/reports/${s.reports.slug}`} className="px-3 py-1.5 text-xs font-bold bg-danger/10 text-danger border border-danger/30 hover:bg-danger hover:text-white transition-colors">
                      View Report →
                    </Link>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>
      <Footer />
    </>
  );
}
