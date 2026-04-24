import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { ShieldAlert, Search, Database, Bot } from "lucide-react";
import Link from "next/link";

export default function AboutPage() {
  return (
    <>
      <Navbar />
      <main className="max-w-3xl mx-auto px-4 py-16">
        <div className="inline-flex items-center gap-2 px-3 py-1 mb-4 bg-danger/10 border border-danger/30 text-danger text-xs font-mono uppercase tracking-wider">
          <ShieldAlert className="w-3 h-3" /> Our Mission
        </div>
        <h1 className="font-[family-name:var(--font-display)] text-4xl md:text-5xl font-black mb-4 leading-tight">
          WHY WE BUILT <span className="text-danger">WEB3SCAM</span>
        </h1>
        <p className="text-lg text-secondary leading-relaxed mb-10">
          Crypto scammers steal billions every year. Most victims find out <em>after</em> they've lost everything. Traditional "audits" cost thousands and take weeks. Community reviews are biased or sponsored.
          <br /><br />
          We built Web3Scam to give <strong className="text-foreground">anyone</strong> — not just pros — a way to check a project in 60 seconds, for free, with no bias.
        </p>

        <h2 className="font-[family-name:var(--font-display)] text-2xl font-black mb-6 text-danger">HOW OUR AI WORKS</h2>

        <div className="space-y-5 mb-12">
          <Step icon={Search} num="01" title="Data Collection">
            When you submit a project, we simultaneously fetch from multiple sources: the project website, GoPlus security API (honeypot detection), Etherscan (contract verification, creator wallet age), CoinGecko (market data), and social profiles. No API keys required from you.
          </Step>
          <Step icon={Database} num="02" title="Red Flag Analysis">
            Our system checks 30+ known scam patterns: hidden owners, selfdestruct functions, high taxes, unverified contracts, fresh creator wallets, suspicious holder concentration, domain age, missing SSL, and more.
          </Step>
          <Step icon={Bot} num="03" title="Claude AI Investigation">
            All data is fed to Anthropic's Claude AI, which acts as a senior scam investigator. It cross-references everything, considers context, and produces a full investigation report with a 0-100 risk score and plain-English explanation.
          </Step>
        </div>

        <h2 className="font-[family-name:var(--font-display)] text-2xl font-black mb-4 text-danger">WE ARE NOT</h2>
        <ul className="space-y-2 text-secondary mb-12">
          <li>• Not financial advisors — always do your own research (DYOR)</li>
          <li>• Not a replacement for professional audits on large investments</li>
          <li>• Not infallible — AI can miss novel scam patterns</li>
          <li>• Not biased — we don't accept payment from projects to change scores</li>
        </ul>

        <div className="bg-danger/10 border-2 border-danger/30 p-6">
          <h3 className="font-[family-name:var(--font-display)] text-xl font-black mb-2 text-danger">USE AT YOUR OWN RISK</h3>
          <p className="text-sm text-secondary leading-relaxed">
            Our analysis is informational only. Even "SAFE" rated projects can fail or be compromised. Never invest more than you can afford to lose. If in doubt, don't participate.
          </p>
        </div>

        <div className="text-center mt-12">
          <Link href="/submit" className="inline-flex items-center gap-2 px-8 py-4 bg-danger text-white font-[family-name:var(--font-display)] font-black hover:shadow-[var(--shadow-glow-danger)]">
            <ShieldAlert className="w-5 h-5" /> SUBMIT A PROJECT
          </Link>
        </div>
      </main>
      <Footer />
    </>
  );
}

function Step({ icon: Icon, num, title, children }: any) {
  return (
    <div className="flex gap-5">
      <div className="flex-shrink-0">
        <div className="w-12 h-12 border-2 border-danger bg-danger/10 flex items-center justify-center">
          <Icon className="w-5 h-5 text-danger" />
        </div>
        <div className="text-center font-mono text-[10px] text-muted mt-1">{num}</div>
      </div>
      <div>
        <h3 className="font-bold text-lg mb-1">{title}</h3>
        <p className="text-sm text-secondary leading-relaxed">{children}</p>
      </div>
    </div>
  );
}
