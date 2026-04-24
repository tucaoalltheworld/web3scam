import Link from "next/link";
import { ShieldAlert } from "lucide-react";

export default function Footer() {
  return (
    <footer className="border-t-2 border-[var(--color-border-default)] bg-[var(--color-bg-secondary)] mt-20">
      <div className="max-w-7xl mx-auto px-4 py-10 grid md:grid-cols-4 gap-8">
        <div>
          <div className="flex items-center gap-2 mb-3">
            <div className="w-8 h-8 border-2 border-danger bg-danger/10 flex items-center justify-center">
              <ShieldAlert className="w-4 h-4 text-danger" />
            </div>
            <span className="font-[family-name:var(--font-display)] font-black">
              WEB3<span className="text-danger">SCAM</span>
            </span>
          </div>
          <p className="text-xs text-muted leading-relaxed">
            AI-powered scam detection for the decentralized web. Submit any project, get a full investigation in seconds.
          </p>
        </div>

        <div>
          <h4 className="text-xs font-mono text-muted uppercase tracking-wider mb-3">Platform</h4>
          <ul className="space-y-2 text-sm">
            <li><Link href="/reports" className="text-secondary hover:text-danger">All Reports</Link></li>
            <li><Link href="/submit" className="text-secondary hover:text-danger">Submit Project</Link></li>
            <li><Link href="/about" className="text-secondary hover:text-danger">How It Works</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-mono text-muted uppercase tracking-wider mb-3">Legal</h4>
          <ul className="space-y-2 text-sm">
            <li><Link href="/privacy" className="text-secondary hover:text-danger">Privacy</Link></li>
            <li><Link href="/terms" className="text-secondary hover:text-danger">Terms</Link></li>
            <li><Link href="/disclaimer" className="text-secondary hover:text-danger">Disclaimer</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-mono text-muted uppercase tracking-wider mb-3">Built With</h4>
          <p className="text-xs text-muted">AI analysis by Claude, on-chain data by GoPlus & Etherscan V2.</p>
        </div>
      </div>

      <div className="border-t border-[var(--color-border-default)] px-4 py-4 text-center">
        <p className="text-xs font-mono text-muted">
          &copy; {new Date().getFullYear()} Web3Scam. Not financial advice. Always DYOR.
        </p>
      </div>
    </footer>
  );
}
