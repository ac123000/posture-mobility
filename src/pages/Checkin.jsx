import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, OctagonAlert } from "lucide-react";
import Shell from "@/components/brand/Shell";
import ScaleSlider from "@/components/chat/ScaleSlider";
import ActionButton from "@/components/common/ActionButton";
import { useFlow } from "@/lib/flow";
import { testsPassed } from "@/lib/labels";

export default function Checkin() {
  const navigate = useNavigate();
  const { ready, session, chat, lastCheck, history, update } = useFlow();
  const [value, setValue] = useState(3);
  const [note, setNote] = useState("");

  useEffect(() => {
    if (ready && !session) navigate("/", { replace: true });
  }, [ready, session, navigate]);

  const severe = session?.discomfortEvents?.some((e) => e.level === "severe");
  const stopped = session?.outcome === "stopped";

  const save = (skipped) => {
    const entry = {
      at: new Date().toISOString(),
      stiffness: skipped ? null : value,
      note: skipped ? "" : note.trim(),
      testsPassed: testsPassed(lastCheck?.tests),
      areas: chat?.tags?.areas ?? [],
      outcome: session?.outcome ?? "completed",
      discomfortCount: session?.discomfortEvents?.length ?? 0,
    };
    update({ checkin: { stiffness: entry.stiffness, note: entry.note, skipped }, history: [...history, entry] });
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

      <h1 className="font-serif text-[34px] leading-[1.02] tracking-tight">How stiff do you feel now?</h1>
      <p className="mt-2 text-[13px] leading-relaxed text-brand-slate">One tap, totally optional. It's how you'll see your progress.</p>

      <div className="mt-6 rounded-3xl border border-brand-ink/12 bg-brand-paper p-5">
        <ScaleSlider value={value} onChange={setValue} />
        <label htmlFor="note" className="mt-5 block text-[11px] font-bold uppercase tracking-[0.14em] text-brand-slate">
          How do you feel? <span className="normal-case tracking-normal text-brand-slate/70">(optional)</span>
        </label>
        <input
          id="note"
          value={note}
          onChange={(e) => setNote(e.target.value.slice(0, 200))}
          placeholder="e.g. hips feel looser"
          className="mt-1.5 w-full rounded-2xl border border-brand-ink/15 bg-white px-3.5 py-3 text-[14px] outline-none placeholder:text-brand-slate/50 focus:border-brand-aqua"
        />
      </div>

      <div className="mt-4 grid grid-cols-[1fr_2fr] gap-2">
        <ActionButton variant="ghost" onClick={() => save(true)}>
          Skip
        </ActionButton>
        <ActionButton onClick={() => save(false)}>
          Save
          <ArrowRight className="h-4 w-4" strokeWidth={2.6} />
        </ActionButton>
      </div>
    </Shell>
  );
}
