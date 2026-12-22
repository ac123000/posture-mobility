import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { OPTION_TEXT, MAX_MINUTES, MIN_MINUTES, checkMinutes } from "@/lib/coach";

// Quick replies the agent chose to show (ask_user), placed right under its message.
// Typing stays the main way to answer; these are a shortcut.
// Two groups are shown one after the other: tap the first, the second appears, tap it and it sends.
export default function OptionPicker({ ui, lang, disabled, onSubmit }) {
  const T = OPTION_TEXT[lang];
  const [step, setStep] = useState(0);
  const [picks, setPicks] = useState({});
  const [otherOpen, setOtherOpen] = useState(false);
  const [otherVal, setOtherVal] = useState("");
  const [otherErr, setOtherErr] = useState("");

  useEffect(() => {
    const init = {};
    for (const g of ui.groups) if (g.selected?.length) init[g.slot] = g.selected;
    setPicks(init);
    setStep(0);
    setOtherOpen(false);
    setOtherVal("");
    setOtherErr("");
  }, [ui]);

  const g = ui.groups[step];
  if (!g) return null;
  const cur = picks[g.slot] || [];

  const advance = (next) => {
    if (step + 1 < ui.groups.length) {
      setPicks(next);
      setStep(step + 1);
    } else onSubmit(next);
  };

  const tap = (value) => {
    if (disabled) return;
    if (!g.multi) return advance({ ...picks, [g.slot]: [value] });
    let vals;
    if (value === "none") vals = cur.includes("none") ? [] : ["none"];
    else {
      const base = cur.filter((v) => v !== "none");
      vals = base.includes(value) ? base.filter((v) => v !== value) : [...base, value];
    }
    setPicks({ ...picks, [g.slot]: vals });
  };

  const submitOther = () => {
    const n = checkMinutes(otherVal);
    if (!n) {
      setOtherErr(`Please enter ${MIN_MINUTES} to ${MAX_MINUTES} minutes`);
      return;
    }
    advance({ ...picks, minutes: [String(n)] });
  };

  const chip = (on) =>
    cn(
      "inline-flex items-center gap-1 rounded-full border px-3 py-1 text-[12.5px] font-semibold transition",
      on ? "border-brand-ink bg-brand-ink text-brand-cream" : "border-brand-ink/20 bg-white/80 text-brand-ink hover:border-brand-aqua"
    );

  return (
    <motion.div
      key={`${g.slot}-${step}`}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="max-w-[92%] pl-1"
    >
      {step > 0 && (
        <p className="mb-1 text-[11.5px] text-brand-slate">
          {ui.groups.slice(0, step).map((pg) => (picks[pg.slot] || []).map((v) => T[v] || v).join(", ")).join(" · ")} ✓
        </p>
      )}
      <div className="flex flex-wrap gap-1.5">
        {g.options.map((o) => {
          const on = g.multi && cur.includes(o);
          return (
            <button key={o} type="button" disabled={disabled} onClick={() => tap(o)} aria-pressed={g.multi ? on : undefined} className={chip(on)}>
              {on && <Check className="h-3 w-3" strokeWidth={3} />}
              {g.slot === "minutes" ? `${o} min` : T[o]}
            </button>
          );
        })}
        {g.other && (
          <button type="button" disabled={disabled} onClick={() => setOtherOpen(true)} aria-pressed={otherOpen} className={chip(otherOpen)}>
            {T.other}
          </button>
        )}
        {g.multi && (
          <button
            type="button"
            disabled={disabled || !cur.length}
            onClick={() => advance(picks)}
            className="rounded-full bg-brand-aqua px-3 py-1 text-[12.5px] font-bold text-brand-ink transition disabled:opacity-40"
          >
            Done
          </button>
        )}
      </div>

      {g.other && otherOpen && (
        <form
          noValidate
          className="mt-1.5 flex items-center gap-1.5"
          onSubmit={(e) => {
            e.preventDefault();
            submitOther();
          }}
        >
          <label htmlFor="other-min" className="sr-only">
            Minutes, {MIN_MINUTES} to {MAX_MINUTES}
          </label>
          <input
            id="other-min"
            type="number"
            inputMode="numeric"
            min={MIN_MINUTES}
            max={MAX_MINUTES}
            autoFocus
            value={otherVal}
            aria-describedby="other-min-err"
            onChange={(e) => {
              setOtherVal(e.target.value.slice(0, 3));
              setOtherErr("");
            }}
            className="w-20 rounded-xl border border-brand-ink/20 bg-white px-2.5 py-1.5 text-[16px] outline-none focus:border-brand-aqua"
          />
          <span className="text-[12px] text-brand-slate">min ({MIN_MINUTES}–{MAX_MINUTES})</span>
          <button type="submit" className="rounded-full bg-brand-ink px-3 py-1 text-[12.5px] font-bold text-brand-cream">
            OK
          </button>
        </form>
      )}
      <p id="other-min-err" aria-live="polite" className="mt-1 text-[12px] font-semibold text-[#A3471F]">
        {otherErr}
      </p>
    </motion.div>
  );
}
