"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ShieldAlert, ArrowRight } from "lucide-react";
import Navbar from "@/components/layout/Navbar";

export default function SignupPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const supabase = createClient();

  async function handleGoogle() {
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const form = new FormData(e.currentTarget);
    const { error } = await supabase.auth.signUp({
      email: form.get("email") as string,
      password: form.get("password") as string,
      options: { data: { full_name: form.get("username") as string } },
    });
    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }
    router.push("/");
  }

  return (
    <>
      <Navbar />
      <div className="min-h-[calc(100vh-70px)] flex items-center justify-center p-4 grid-bg">
        <div className="relative max-w-md w-full bg-[var(--color-bg-secondary)] border-2 border-[var(--color-border-default)] p-8">
          <div className="absolute -top-1 -left-1 w-12 h-12 border-l-2 border-t-2 border-safe" />
          <div className="absolute -bottom-1 -right-1 w-12 h-12 border-r-2 border-b-2 border-safe" />

          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 border-2 border-safe bg-safe/10 flex items-center justify-center">
              <ShieldAlert className="w-5 h-5 text-safe" />
            </div>
            <h1 className="font-[family-name:var(--font-display)] text-2xl font-black">SIGN UP</h1>
          </div>
          <p className="text-sm text-secondary mb-6">Join the fight against Web3 scams</p>

          <button onClick={handleGoogle} className="w-full mb-4 flex items-center justify-center gap-3 px-4 py-3 bg-[var(--color-bg-surface)] border-2 border-[var(--color-border-default)] text-sm font-bold hover:border-info/40 hover:text-info">
            <svg className="w-4 h-4" viewBox="0 0 24 24"><path fill="#4285f4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" /><path fill="#34a853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" /><path fill="#fbbc05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" /><path fill="#ea4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" /></svg>
            Continue with Google
          </button>

          <div className="flex items-center gap-3 my-5">
            <div className="flex-1 h-px bg-[var(--color-border-default)]" />
            <span className="text-xs font-mono text-muted">OR</span>
            <div className="flex-1 h-px bg-[var(--color-border-default)]" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-xs font-mono text-muted uppercase mb-1 block">Username</label>
              <input name="username" type="text" required className="w-full px-4 py-3 bg-[var(--color-bg-primary)] border-2 border-[var(--color-border-default)] text-sm focus:border-safe/40 outline-none" placeholder="CryptoHunter" />
            </div>
            <div>
              <label className="text-xs font-mono text-muted uppercase mb-1 block">Email</label>
              <input name="email" type="email" required className="w-full px-4 py-3 bg-[var(--color-bg-primary)] border-2 border-[var(--color-border-default)] text-sm focus:border-safe/40 outline-none" />
            </div>
            <div>
              <label className="text-xs font-mono text-muted uppercase mb-1 block">Password (min 6 chars)</label>
              <input name="password" type="password" required minLength={6} className="w-full px-4 py-3 bg-[var(--color-bg-primary)] border-2 border-[var(--color-border-default)] text-sm focus:border-safe/40 outline-none" />
            </div>
            {error && <p className="text-xs text-danger font-mono bg-danger/10 p-3 border border-danger/30">{error}</p>}
            <button type="submit" disabled={loading} className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-safe text-black font-bold hover:shadow-[var(--shadow-glow-safe)] disabled:opacity-50">
              {loading ? "Creating..." : (<>Create Account <ArrowRight className="w-4 h-4" /></>)}
            </button>
          </form>

          <p className="text-sm text-center text-muted mt-5">
            Already have an account? <Link href="/login" className="text-danger hover:underline">Login</Link>
          </p>
        </div>
      </div>
    </>
  );
}
