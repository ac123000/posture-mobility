import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Sparkles } from "lucide-react";
import Shell, { Eyebrow } from "@/components/brand/Shell";
import ActionButton from "@/components/common/ActionButton";
import AnimationSlot from "@/components/plan/AnimationSlot";
import { useFlow } from "@/lib/flow";
import { makePlan } from "@/lib/coach";
import { PHASES } from "@/lib/labels";
import { LIBRARY_BY_ID } from "@/lib/library";

export default function Plan() {
  const navigate = useNavigate();
  const { ready, chat, safety, lastCheck, plan, update } = useFlow();
  const [error, setError] = useState(false);

  useEffect(() => {
    if (ready && (!safety || !lastCheck)) navigate("/chat", { replace: true });
  }, [ready, safety, lastCheck, navigate]);

  useEffect(() => {
    if (!ready || plan || !safety || !lastCheck) return;
    let cancelled = false;
    makePlan({ tags: chat.tags, patterns: lastCheck.patterns || [] })
      .then((p) => !cancelled && update({ plan: p, session: null, checkin: null }))
      .catch(() => !cancelled && setError(true));
    return () => {
      cancelled = true;
    };
  }, [ready, plan, safety, lastCheck, chat, update]);

  if (!plan) {
    return (
      <Shell step={4}>
        <h1 className="font-serif text-[34px] leading-[1.02] tracking-tight">Building your routine…</h1>
        <p className="mt-2 text-[13px] leading-relaxed text-brand-slate">Matching moves to how you feel and how you move.</p>
        {error ? (
          <ActionButton className="mt-6" variant="ghost" onClick={() => window.location.reload()}>
            Something went wrong. Try again
          </ActionButton>
        ) : (
          <div className="mt-6 space-y-2.5">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-[84px] animate-pulse rounded-2xl border border-brand-ink/10 bg-white/60" style={{ animationDelay: `${i * 120}ms` }} />
            ))}
          </div>
        )}
      </Shell>
    );
  }

  const minutes = Math.max(1, Math.round(plan.totalSeconds / 60));

  return (
    <Shell step={4}>
      <Eyebrow icon={Sparkles}>Built for today</Eyebrow>
      <h1 className="mt-4 font-serif text-[36px] leading-[1.02] tracking-tight">{plan.title}</h1>
      <p className="mt-1.5 text-[12.5px] font-semibold text-brand-slate">
        {plan.items.length} moves · about {minutes} min · mat or floor space
      </p>

      <div className="mt-5 rounded-3xl border border-brand-aqua/50 bg-brand-aqua/15 p-4">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-brand-slate">Why this routine</p>
        <p className="mt-1.5 text-[13px] leading-relaxed text-brand-ink/85">{plan.note}</p>
      </div>

      <div className="mt-5 space-y-6">
        {PHASES.map((phase, pi) => {
          const items = plan.items.filter((i) => i.phase === phase.id);
          if (!items.length) return null;
          return (
            <section key={phase.id}>
              <div className="flex items-baseline gap-2">
                <span className="grid h-6 w-6 place-items-center rounded-full bg-brand-ink text-[11px] font-extrabold text-brand-cream">{pi + 1}</span>
                <h2 className="text-[15px] font-extrabold tracking-tight">{phase.label}</h2>
                <span className="text-[12px] text-brand-slate">{phase.blurb}</span>
              </div>
              <div className="mt-2.5 space-y-2">
                {items.map((item) => (
                  <div key={item.key} className="flex gap-3 rounded-2xl border border-brand-ink/10 bg-brand-paper p-3">
                    <AnimationSlot name={item.name} src={LIBRARY_BY_ID[item.moveId]?.animation} className="w-[92px] shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="text-[14px] font-extrabold leading-snug tracking-tight">{item.name}</p>
                        <span className="shrink-0 text-[11px] font-bold text-brand-slate">{item.seconds}s</span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-[12px] leading-relaxed text-brand-slate">{item.cue}</p>
                      <span className="mt-2 inline-block rounded-full bg-brand-sand px-2 py-0.5 text-[10.5px] font-bold text-brand-ink">
                        For: {item.why}
                      </span>
                      {item.round === 2 && (
                        <span className="ml-1.5 mt-2 inline-block rounded-full bg-brand-aqua/30 px-2 py-0.5 text-[10.5px] font-bold text-brand-ink">Round 2</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>

      <ActionButton className="mt-6" onClick={() => navigate("/session")}>
        Start the session
        <ArrowRight className="h-4 w-4" strokeWidth={2.6} />
      </ActionButton>
      <p className="mt-2.5 text-center text-[11px] leading-relaxed text-brand-slate/80">
        A foam roller or ball helps for the release moves. No equipment? Each one has an easier version.
      </p>
    </Shell>
  );
}
