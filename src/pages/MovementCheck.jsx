import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Camera } from "lucide-react";
import Shell, { Eyebrow } from "@/components/brand/Shell";
import ActionButton from "@/components/common/ActionButton";
import { useFlow } from "@/lib/flow";
import { MOVEMENT_TESTS, TEST_ANSWERS, patternsFromTests } from "@/lib/labels";
import { cn } from "@/lib/utils";

export default function MovementCheck() {
  const navigate = useNavigate();
  const { ready, safety, update } = useFlow();
  const [tests, setTests] = useState({});

  useEffect(() => {
    if (ready && !safety) navigate("/chat", { replace: true });
  }, [ready, safety, navigate]);

  const allAnswered = MOVEMENT_TESTS.every((t) => tests[t.id]);

  const proceed = () => {
    update({ lastCheck: { tests, patterns: patternsFromTests(tests), at: new Date().toISOString() }, plan: null });
    navigate("/plan");
  };

  return (
    <Shell step={3}>
      <Eyebrow>About a minute</Eyebrow>
      <h1 className="mt-4 font-serif text-[34px] leading-[1.02] tracking-tight">A quick movement check</h1>
      <p className="mt-2 text-[13px] leading-relaxed text-brand-slate">
        Three easy self-tests. They show how you move, so your routine works on the cause, not just the spot that
        feels tight. We'll ask again about once a week.
      </p>

      <div className="mt-5 space-y-3">
        {MOVEMENT_TESTS.map((t, i) => (
          <div key={t.id} className="rounded-3xl border border-brand-ink/10 bg-brand-paper p-4">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-brand-teal">
              {i + 1}. {t.title}
            </p>
            <p className="mt-1.5 text-[14px] leading-relaxed">{t.text}</p>
            <div className="mt-3 grid grid-cols-3 gap-2" role="radiogroup" aria-label={t.title}>
              {TEST_ANSWERS.map((a) => {
                const on = tests[t.id] === a.id;
                return (
                  <button
                    key={a.id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => setTests((prev) => ({ ...prev, [t.id]: a.id }))}
                    className={cn(
                      "min-h-[44px] rounded-2xl border px-2 text-[13px] font-bold transition",
                      on ? "border-brand-ink bg-brand-ink text-brand-cream" : "border-brand-ink/15 bg-white/70 hover:border-brand-ink/40"
                    )}
                  >
                    {a.label}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <p className="mt-4 flex items-center gap-2 text-[12px] text-brand-slate">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-brand-slate/50 bg-white/60 px-3 py-1 font-bold">
          <Camera className="h-3.5 w-3.5" strokeWidth={2.4} />
          Phone camera check · coming soon
        </span>
      </p>

      <ActionButton className="mt-5" disabled={!allAnswered} onClick={proceed}>
        Build my routine
        <ArrowRight className="h-4 w-4" strokeWidth={2.6} />
      </ActionButton>
    </Shell>
  );
}
