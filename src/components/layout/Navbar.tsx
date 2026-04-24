"use client";

import Link from "next/link";
import { useState } from "react";
import { useAuth } from "@/components/providers/AuthProvider";
import { ShieldAlert, Menu, X } from "lucide-react";

export default function Navbar() {
  const { user, role, signOut } = useAuth();
  const [open, setOpen] = useState(false);

  const links = [
    { href: "/reports", label: "Reports" },
    { href: "/submit", label: "Submit Project" },
    { href: "/about", label: "About" },
  ];

  return (
    <nav className="sticky top-0 z-40 border-b-2 border-[var(--color-border-default)] bg-[var(--color-bg-primary)]/85 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 group">
          <div className="w-9 h-9 border-2 border-danger bg-danger/10 flex items-center justify-center group-hover:shadow-[var(--shadow-glow-danger)] transition-all">
            <ShieldAlert className="w-5 h-5 text-danger" />
          </div>
          <div>
            <span className="font-[family-name:var(--font-display)] text-lg font-black tracking-tight">
              WEB3<span className="text-danger">SCAM</span>
            </span>
            <p className="text-[9px] font-mono text-muted -mt-1">SCAM DETECTION AI</p>
          </div>
        </Link>

        <div className="hidden md:flex items-center gap-1">
          {links.map(l => (
            <Link key={l.href} href={l.href} className="px-4 py-2 text-sm font-medium text-secondary hover:text-danger hover:bg-danger/5 transition-colors">
              {l.label}
            </Link>
          ))}
          {user ? (
            <>
              <Link href="/my-submissions" className="px-4 py-2 text-sm font-medium text-secondary hover:text-danger">My Submissions</Link>
              {role === "admin" && <Link href="/admin" className="px-4 py-2 text-sm font-medium text-info hover:text-info">Admin</Link>}
              <button onClick={signOut} className="ml-2 px-4 py-2 text-sm font-mono text-muted hover:text-danger">Logout</button>
            </>
          ) : (
            <>
              <Link href="/login" className="px-4 py-2 text-sm font-medium text-secondary hover:text-foreground">Login</Link>
              <Link href="/signup" className="ml-2 px-4 py-2 text-sm font-bold bg-danger text-white hover:shadow-[var(--shadow-glow-danger)] transition-all">Sign Up</Link>
            </>
          )}
        </div>

        <button onClick={() => setOpen(!open)} className="md:hidden p-2 text-foreground">
          {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {open && (
        <div className="md:hidden border-t-2 border-[var(--color-border-default)] bg-[var(--color-bg-secondary)]">
          <div className="px-4 py-3 flex flex-col gap-1">
            {links.map(l => (
              <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="px-3 py-2 text-sm font-medium text-secondary">{l.label}</Link>
            ))}
            {user ? (
              <>
                <Link href="/my-submissions" onClick={() => setOpen(false)} className="px-3 py-2 text-sm">My Submissions</Link>
                {role === "admin" && <Link href="/admin" onClick={() => setOpen(false)} className="px-3 py-2 text-sm text-info">Admin</Link>}
                <button onClick={() => { signOut(); setOpen(false); }} className="px-3 py-2 text-sm text-left text-muted">Logout</button>
              </>
            ) : (
              <>
                <Link href="/login" onClick={() => setOpen(false)} className="px-3 py-2 text-sm">Login</Link>
                <Link href="/signup" onClick={() => setOpen(false)} className="px-3 py-2 text-sm font-bold bg-danger text-white">Sign Up</Link>
              </>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
