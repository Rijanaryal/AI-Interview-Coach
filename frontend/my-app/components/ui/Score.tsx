import { cn, scoreTone } from "@/lib/utils";

const toneVar = { great: "var(--great)", good: "var(--good)", fair: "var(--fair)", low: "var(--low)" };
const toneText = { great: "text-great", good: "text-good", fair: "text-fair", low: "text-low" };
const toneLabel = { great: "Excellent", good: "Solid", fair: "Developing", low: "Needs work" };

export function ScoreRing({ score, size = 88, stroke = 8 }: { score: number | null; size?: number; stroke?: number }) {
  const tone = scoreTone(score);
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = score == null ? 0 : score / 10;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface-2)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={toneVar[tone]}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
          style={{ transition: "stroke-dashoffset 700ms cubic-bezier(.2,.7,.2,1)" }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <div className={cn("font-display text-2xl leading-none", toneText[tone])}>{score ?? "–"}</div>
          <div className="mt-0.5 text-[10px] font-semibold uppercase tracking-wider text-subtle">/ 10</div>
        </div>
      </div>
    </div>
  );
}

export function ScoreLabel({ score }: { score: number | null }) {
  const tone = scoreTone(score);
  return <span className={cn("font-semibold", toneText[tone])}>{score == null ? "Unscored" : toneLabel[tone]}</span>;
}

export function ScoreChip({ score, className }: { score: number | null; className?: string }) {
  const tone = scoreTone(score);
  return (
    <span
      className={cn(
        "inline-grid h-6 min-w-6 place-items-center rounded-md px-1.5 text-xs font-bold tabular-nums",
        toneText[tone],
        className,
      )}
      style={{ background: `color-mix(in srgb, ${toneVar[tone]} 14%, transparent)` }}
    >
      {score ?? "–"}
    </span>
  );
}

export function Sparkline({ values, width = 160, height = 44 }: { values: number[]; width?: number; height?: number }) {
  if (values.length < 2) return null;
  const step = width / (values.length - 1);
  const y = (v: number) => height - 4 - (v / 10) * (height - 8);
  const points = values.map((v, i) => `${(i * step).toFixed(1)},${y(v).toFixed(1)}`);
  const area = `M0,${height} L${points.join(" L")} L${width},${height} Z`;
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="overflow-visible" aria-hidden>
      <defs>
        <linearGradient id="spark" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.25" />
          <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill="url(#spark)" />
      <polyline points={points.join(" ")} fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={(values.length - 1) * step} cy={y(values[values.length - 1])} r="3.5" fill="var(--accent)" />
    </svg>
  );
}
