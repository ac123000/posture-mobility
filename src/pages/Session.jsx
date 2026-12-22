import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Pause, Play, SkipForward, Volume2, VolumeX } from "lucide-react";
import Shell from "@/components/brand/Shell";
import HurtSheet from "@/components/session/HurtSheet";
import ActionButton from "@/components/common/ActionButton";
import AnimationSlot from "@/components/plan/AnimationSlot";
import { useFlow } from "@/lib/flow";
import { PHASE_LABELS, formatClock } from "@/lib/labels";
import { LIBRARY_BY_ID } from "@/lib/library";

export default function Session() {
  const navigate = useNavigate();
  const { ready, plan, update } = useFlow();
  const [items, setItems] = useState([]);
  const [index, setIndex] = useState(0);
  const [remaining, setRemaining] = useState(0);
  const [running, setRunning] = useState(true);
  const [voice, setVoice] = useState(true);
  const [hurtOpen, setHurtOpen] = useState(false);
  const events = useRef([]);
  const started = useRef(false);
  const finished = useRef(false);

  useEffect(() => {
    if (ready && !plan) navigate("/", { replace: true });
  }, [ready, plan, navigate]);

  useEffect(() => {
    if (!ready || !plan || started.current) return;
    started.current = true;
    setItems(plan.items.map((i) => ({ ...i })));
    setRemaining(plan.items[0]?.seconds ?? 0);
  }, [ready, plan]);

  useEffect(() => {
    if (!running || hurtOpen || !items.length) return;
    const t = setInterval(() => setRemaining((v) => (v > 0 ? v - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, [running, hurtOpen, items.length]);

  useEffect(() => {
    if (!items.length || remaining > 0 || !running) return;
    next();
  }, [remaining]); // eslint-disable-line react-hooks/exhaustive-deps

  function finish(outcome) {
    if (finished.current) return;
    finished.current = true;
    setRunning(false);
    update({
      session: {
        outcome,
        items: items.map((i) => ({ name: i.name, seconds: i.seconds, swapped: i.swapped })),
        discomfortEvents: events.current,
        completedAt: new Date().toISOString(),
      },
    });
    navigate("/checkin");
  }

  function next() {
    if (index < items.length - 1) {
      setIndex(index + 1);
      setRemaining(items[index + 1].seconds);
    } else {
      finish("completed");
    }
  }

  const current = items[index];
  if (!current) {
    return (
      <Shell step={5}>
        <p className="text-[13px] text-brand-slate">Getting your mat ready…</p>
      </Shell>
    );
  }

  const swapEasier = () => {
    events.current.push({ moveId: current.moveId, level: "mild", at: new Date().toISOString() });
    setItems((prev) =>
      prev.map((it, i) =>
        i === index
          ? { ...it, name: it.easier?.name || "Breathing reset", cue: it.easier?.cue || "Slow, easy breaths.", swapped: true }
          : it
      )
    );
    setRemaining((v) => Math.min(v, 45));
    setHurtOpen(false);
  };

  const stopSevere = () => {
    events.current.push({ moveId: current.moveId, level: "severe", at: new Date().toISOString() });
    setHurtOpen(false);
    finish("stopped");
  };

  const total = items.reduce((s, i) => s + i.seconds, 0);
  const done = items.slice(0, index).reduce((s, i) => s + i.seconds, 0) + (current.seconds - remaining);
  const pct = total ? Math.round((done / total) * 100) : 0;
  const isLast = index === items.length - 1;

  return (
    <Shell step={5}>
      <div className="flex items-center justify-between">
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-brand-slate">
          Move {index + 1} of {items.length} · {PHASE_LABELS[current.phase]}
        </p>
        <button
          type="button"
          onClick={() => setVoice((v) => !v)}
          aria-pressed={voice}
          aria-label={voice ? "Mute voice guidance" : "Turn on voice guidance"}
          className="grid h-9 w-9 place-items-center rounded-full border border-brand-ink/15 bg-white/70"
        >
          {voice ? <Volume2 className="h-4 w-4" strokeWidth={2.4} /> : <VolumeX className="h-4 w-4" strokeWidth={2.4} />}
        </button>
      </div>
      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-brand-ink/10">
        <div className="h-full rounded-full bg-brand-ink transition-all duration-500" style={{ width: `${pct}%` }} />
      </div>

      <AnimationSlot large name={current.name} src={!current.swapped ? LIBRARY_BY_ID[current.moveId]?.animation : null} className="mt-5" />

      <div className="mt-5 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-serif text-[32px] leading-[1.05] tracking-tight text-balance">{current.name}</h1>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <span className="rounded-full bg-brand-sand px-2.5 py-1 text-[10.5px] font-bold text-brand-ink">For: {current.why}</span>
            <span className="rounded-full bg-brand-sand px-2.5 py-1 text-[10.5px] font-bold text-brand-slate">{current.position}</span>
            {current.swapped && <span className="rounded-full bg-brand-aqua/30 px-2.5 py-1 text-[10.5px] font-bold">Easier version</span>}
          </div>
        </div>
        <p className="shrink-0 font-serif text-[44px] leading-none tabular-nums" aria-label={`${remaining} seconds left`}>
          {formatClock(remaining)}
        </p>
      </div>
      <p className="mt-3 text-[14px] leading-relaxed text-brand-slate">{current.cue}</p>

      <div className="mt-6 grid grid-cols-2 gap-2">
        <ActionButton variant="aqua" onClick={() => setRunning((v) => !v)}>
          {running ? <Pause className="h-4 w-4" strokeWidth={2.6} /> : <Play className="h-4 w-4" strokeWidth={2.6} />}
          {running ? "Pause" : "Resume"}
        </ActionButton>
        <ActionButton variant="ghost" onClick={next}>
          <SkipForward className="h-4 w-4" strokeWidth={2.6} />
          {isLast ? "Finish" : "Next"}
        </ActionButton>
      </div>
      <ActionButton className="mt-2" variant="coral" onClick={() => setHurtOpen(true)}>
        This hurts
      </ActionButton>
      <button
        type="button"
        onClick={() => finish("stopped")}
        className="mt-4 w-full py-2 text-center text-[11.5px] font-bold text-brand-slate/80 underline decoration-brand-slate/30 underline-offset-4"
      >
        End the session here
      </button>

      <HurtSheet open={hurtOpen} onClose={() => setHurtOpen(false)} onMild={swapEasier} onSevere={stopSevere} />
    </Shell>
  );
}
