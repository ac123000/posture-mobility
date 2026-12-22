// Tiny dependency-free line chart for the progress page.
export default function LineChart({ points, min, max, color, label, unit, lowerIsBetter }) {
  const W = 320;
  const H = 140;
  const pad = { l: 26, r: 14, t: 14, b: 26 };
  const n = points.length;
  const x = (i) => (n <= 1 ? (pad.l + W - pad.r) / 2 : pad.l + (i * (W - pad.l - pad.r)) / (n - 1));
  const y = (v) => pad.t + ((max - v) * (H - pad.t - pad.b)) / (max - min);
  const path = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(p.value).toFixed(1)}`).join(" ");
  const ticks = max - min <= 5 ? Array.from({ length: max - min + 1 }, (_, i) => min + i) : [min, Math.round((min + max) / 2), max];

  return (
    <figure className="rounded-3xl border border-brand-ink/10 bg-brand-paper p-4">
      <figcaption className="flex items-baseline justify-between gap-2">
        <span className="text-[13px] font-extrabold tracking-tight">{label}</span>
        <span className="text-[11px] font-bold text-brand-slate">{lowerIsBetter ? "lower is better" : unit}</span>
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-2 w-full" role="img" aria-label={label}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke="rgba(11,42,46,0.08)" />
            <text x={pad.l - 8} y={y(t) + 4} textAnchor="end" fontSize="10" fill="#3C5A55">
              {t}
            </text>
          </g>
        ))}
        {n > 1 && <path d={path} fill="none" stroke={color} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />}
        {points.map((p, i) => (
          <circle key={i} cx={x(i)} cy={y(p.value)} r="4.5" fill={color} />
        ))}
        {points.length > 0 && (
          <>
            <text x={x(0)} y={H - 6} textAnchor="start" fontSize="10" fill="#3C5A55">
              {points[0].label}
            </text>
            {n > 1 && (
              <text x={x(n - 1)} y={H - 6} textAnchor="end" fontSize="10" fill="#3C5A55">
                {points[n - 1].label}
              </text>
            )}
          </>
        )}
      </svg>
    </figure>
  );
}
