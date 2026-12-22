import { Link } from "react-router-dom";
import Mark from "@/components/brand/Mark";
import { cn } from "@/lib/utils";

export const STEPS = ["Start", "Chat", "Safety", "Movement", "Plan", "Session", "Check-in"];

export default function Shell({ children, step = 0, wide = false, hideProgress = false }) {
  const pct = ((step + 1) / STEPS.length) * 100;

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-brand-cream text-brand-ink">
      <div aria-hidden="true" className="pointer-events-none absolute -left-28 -top-24 h-72 w-72 rounded-full bg-brand-aqua/25 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-24 top-52 h-64 w-64 rounded-full bg-brand-coral/20 blur-3xl" />

      <header className="sticky top-0 z-20 border-b border-brand-ink/10 bg-brand-cream/85 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-xl items-center justify-between px-5 py-3">
          <Link to="/" className="flex items-center gap-2" aria-label="Home">
            <Mark className="h-7 w-7" />
            <span className="text-[13px] font-extrabold tracking-tight">Posture &amp; Mobility</span>
          </Link>
          {!hideProgress && (
            <span className="rounded-full border border-brand-ink/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-brand-slate">
              {step === 0 ? "No account needed" : `Step ${step + 1} · ${STEPS[step]}`}
            </span>
          )}
        </div>
        {!hideProgress && (
          <div className="h-[3px] w-full bg-brand-ink/10">
            <div className="h-full bg-brand-aqua transition-all duration-500 ease-out" style={{ width: `${pct}%` }} />
          </div>
        )}
      </header>

      <main className={cn("relative z-10 mx-auto w-full px-5 pb-14 pt-7", wide ? "max-w-2xl" : "max-w-xl")}>{children}</main>

      <footer className="relative z-10 mx-auto w-full max-w-xl px-5 pb-10">
        <p className="text-[11px] leading-relaxed text-brand-slate/75">
          This product is a fitness and wellness product and does not provide medical advice. Consult a healthcare
          professional before starting any exercise program. Stop if you feel sharp pain, numbness or dizziness.
        </p>
      </footer>
    </div>
  );
}

export function Eyebrow({ icon: Icon, children, className }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-full border border-brand-ink/15 bg-white/70 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-brand-slate",
        className
      )}
    >
      {Icon ? <Icon className="h-3 w-3" strokeWidth={2.6} /> : <span className="h-1.5 w-1.5 rounded-full bg-brand-aqua" />}
      {children}
    </span>
  );
}

export function StopCard({ title, children, actions }) {
  return (
    <div className="mt-5 rounded-3xl border border-brand-coral/60 bg-brand-coral/10 p-5">
      <h2 className="font-serif text-[26px] leading-tight text-brand-ink">{title}</h2>
      <div className="mt-2 text-[13px] leading-relaxed text-brand-ink/80">{children}</div>
      {actions && <div className="mt-4 grid gap-2">{actions}</div>}
    </div>
  );
}
