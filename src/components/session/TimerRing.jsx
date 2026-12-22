import { formatClock } from "@/lib/labels";

export default function TimerRing({ progress, remaining, total }) {
  const radius = 84;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(1, Math.max(0, progress));

  return (
    <div className="relative grid h-[200px] w-[200px] place-items-center">
      <svg viewBox="0 0 200 200" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx="100" cy="100" r={radius} fill="none" stroke="rgba(11,42,46,0.10)" strokeWidth="10" />
        <circle
          cx="100"
          cy="100"
          r={radius}
          fill="none"
          stroke="#62D0C4"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - clamped)}
          style={{ transition: "stroke-dashoffset 900ms linear" }}
        />
      </svg>
      <div className="text-center">
        <p className="font-serif text-[52px] leading-none tabular-nums text-brand-ink">
          {formatClock(remaining)}
        </p>
        <p className="mt-1.5 text-[10.5px] font-bold uppercase tracking-[0.16em] text-brand-slate">
          of {formatClock(total)}
        </p>
      </div>
    </div>
  );
}