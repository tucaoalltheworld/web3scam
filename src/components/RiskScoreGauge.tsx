"use client";

import { riskColor, riskLabel } from "@/lib/utils";

export default function RiskScoreGauge({ score }: { score: number }) {
  const color = riskColor(score);
  const label = riskLabel(score);
  const radius = 80;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  return (
    <div className="relative w-56 h-56 mx-auto">
      <svg className="w-full h-full transform -rotate-90">
        <circle cx="50%" cy="50%" r={radius} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="12" />
        <circle
          cx="50%" cy="50%" r={radius}
          fill="none" stroke={color} strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 1s ease-out", filter: `drop-shadow(0 0 12px ${color})` }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <div className="font-[family-name:var(--font-mono)] text-6xl font-black" style={{ color }}>{score}</div>
        <div className="text-xs font-mono text-muted uppercase tracking-widest mt-1">Risk Score</div>
        <div className="text-sm font-black mt-2 px-3 py-1" style={{ color, backgroundColor: `${color}15`, border: `1px solid ${color}40` }}>
          {label}
        </div>
      </div>
    </div>
  );
}
