import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, OctagonAlert } from "lucide-react";
import Shell from "@/components/brand/Shell";
import ActionButton from "@/components/common/ActionButton";
import { useFlow } from "@/lib/flow";
import { testsPassed } from "@/lib/labels";
import { cn } from "@/lib/utils";

export const FEEL_AFTER = [
  { id: "better", label: "Better" },
  { id: "same", label: "About the same" },
  // Stored as "worse" for the safety rule and future recommendations; never shown back to the user.
  { id: "worse", label: "Not really" },
];

export default function Checkin() {
  const navigate = useNavigate();
  const { ready, session, chat, plan, lastCheck, history, update } = useFlow();
  const [feel, setFeel] = useState(null);
  const [note, setNote] = useState("");

  useEffect(() => {
    if (ready && !session) navigate("/", { replace: true });
  }, [ready, session, navigate]);

  const severe = session?.discomfortEvents?.some((e) => e.level === "severe");
  const stopped = session?.outcome === "stopped";

  const save = (skipped) => {
    const tags = chat?.tags ?? {};
    const entry = {
      at: new Date().toISOString(),
      areas: tags.areas ?? [],
      focusText: tags.goal || "",
      energy: tags.energy || null,
      minutes: Math.round((plan?.totalSeconds ?? 0) / 60),
      moves: (session?.items ?? []).map((i) => (i.swapped ? `${i.name} (easier)` : i.name)),
      feelAfter: skipped ? null : feel,
      note: skipped ? "" : note.trim(),
      testsPassed: testsPassed(lastCheck?.tests),
      outcome: session?.outcome ?? "completed",
      discomfortCount: session?.discomfortEvents?.length ?? 0,
    };
    update({ checkin: { feelAfter: entry.feelAfter, note: entry.note, skipped }, history: [...history, entry] });
    navigate("/progress");
  };

  return (
    <Shell step={6}>
      {(stopped || severe) && (
        <div className="mb-5 flex items-start gap-2.5 rounded-2xl border border-brand-coral/60 bg-brand-coral/10 p-3.5">
          <OctagonAlert className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2.4} />
          <p className="text-[12.5px] leading-relaxed text-brand-ink/85">
            {severe
              ? "You stopped because something felt sharp or numb. Please check with a doctor before your next session."
              : "You stopped early, and that's completely fine."}
          </p>
        </div>
      )}

      <h1 className="font-serif text-[34px] leading-[1.02] tracking-tight">How do you feel now?</h1>
      <p className="mt-2 text-[13px] leading-relaxed text-brand-slate">Compared with before you started. It goes in your journal.</p>

      <div className="mt-6 rounded-3xl border border-brand-ink/12 bg-brand-paper p-5">
        <div className="grid gap-2" role="radiogroup" aria-label="How do you feel now">
          {FEEL_AFTER.map((o) => (
            <button
              key={o.id}
              type="button"
              role="radio"
              aria-checked={feel === o.id}
              onClick={() => setFeel(o.id)}
              className={cn(
                "min-h-[48px] rounded-2xl border px-4 text-left text-[14px] font-bold transition",
                feel === o.id ? "border-brand-ink bg-brand-ink text-brand-cream" : "border-brand-ink/15 bg-white/70 hover:border-brand-ink/40"
              )}
            >
              {o.label}
            </button>
          ))}
        </div>
        <label htmlFor="note" className="mt-5 block text-[11px] font-bold uppercase tracking-[0.14em] text-brand-slate">
          A note for your journal <span className="normal-case tracking-normal text-brand-slate/70">(optional)</span>
        </label>
        <input
          id="note"
          value={note}
          onChange={(e) => setNote(e.target.value.slice(0, 200))}
          className="mt-1.5 w-full rounded-2xl border border-brand-ink/15 bg-white px-3.5 py-3 text-[16px] outline-none focus:border-brand-aqua"
        />
      </div>

      <div className="mt-4 grid grid-cols-[1fr_2fr] gap-2">
        <ActionButton variant="ghost" onClick={() => save(true)}>
          Skip
        </ActionButton>
        <ActionButton disabled={!feel} onClick={() => save(false)}>
          Save to journal
          <ArrowRight className="h-4 w-4" strokeWidth={2.6} />
        </ActionButton>
      </div>
    </Shell>
  );
}
