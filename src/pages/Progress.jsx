import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Star, Stethoscope } from "lucide-react";
import Shell, { Eyebrow } from "@/components/brand/Shell";
import ActionButton from "@/components/common/ActionButton";
import { useFlow } from "@/lib/flow";
import { AREA_LABELS } from "@/lib/labels";
import { cn } from "@/lib/utils";

const DAY = 24 * 60 * 60 * 1000;
const fmtDate = (d) => new Date(d).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
const dayKey = (d) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${x.getMonth()}-${x.getDate()}`;
};

// Safety rule, runs quietly: an area trained over 14+ days whose last 3 sessions didn't help
// (or mostly didn't) gets a gentle suggestion to see a physical therapist.
// "Not really" answers are kept for this rule and for future recommendations, but never shown.
function areasNotImproving(history) {
  const out = [];
  const areas = [...new Set(history.flatMap((h) => h.areas || []))].filter((a) => a !== "full_body");
  for (const area of areas) {
    const sessions = history.filter((h) => (h.areas || []).includes(area) && h.feelAfter);
    if (sessions.length < 3) continue;
    const span = new Date(sessions.at(-1).at) - new Date(sessions[0].at);
    const last3 = sessions.slice(-3);
    if (span >= 14 * DAY && (!last3.some((s) => s.feelAfter === "better") || last3.filter((s) => s.feelAfter === "worse").length >= 2)) {
      out.push(area);
    }
  }
  return out;
}

function MonthDots({ month, byDay, selected, onSelect }) {
  const year = month.getFullYear();
  const m = month.getMonth();
  const first = new Date(year, m, 1).getDay(); // Sunday = 0
  const days = new Date(year, m + 1, 0).getDate();
  const today = dayKey(new Date());
  const cells = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  return (
    <div>
      <div className="grid grid-cols-7 gap-1.5 text-center text-[10.5px] font-bold text-brand-slate/70">
        {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => (
          <span key={i}>{d}</span>
        ))}
      </div>
      <div className="mt-1.5 grid grid-cols-7 gap-1.5">
        {cells.map((d, i) => {
          if (!d) return <span key={i} />;
          const key = `${year}-${m}-${d}`;
          const info = byDay[key];
          const isSel = selected === key;
          return (
            <button
              key={i}
              type="button"
              disabled={!info}
              onClick={() => onSelect(isSel ? null : key)}
              aria-pressed={info ? isSel : undefined}
              aria-label={`${fmtDate(new Date(year, m, d))}${info ? `, trained${info.better ? ", felt better" : ""}` : ""}`}
              className={cn(
                "relative grid aspect-square place-items-center rounded-lg text-[11.5px] font-semibold transition",
                info ? "bg-brand-aqua text-brand-ink" : "bg-brand-ink/[0.05] text-brand-slate/70",
                isSel && "ring-2 ring-brand-ink",
                key === today && !info && "ring-1 ring-brand-ink/30"
              )}
            >
              {d}
              {info?.better && <Star className="absolute right-0.5 top-0.5 h-2.5 w-2.5 fill-brand-ink text-brand-ink" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function Progress() {
  const navigate = useNavigate();
  const { ready, history, newRun } = useFlow();
  const [selected, setSelected] = useState(null);
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    if (ready && !history.length) navigate("/", { replace: true });
  }, [ready, history, navigate]);

  const now = new Date();
  const byDay = useMemo(() => {
    const out = {};
    for (const h of history) {
      const k = dayKey(h.at);
      out[k] = out[k] || { better: false };
      if (h.feelAfter === "better") out[k].better = true;
    }
    return out;
  }, [history]);

  const thisMonth = history.filter((h) => {
    const d = new Date(h.at);
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  });
  const betterCount = thisMonth.filter((h) => h.feelAfter === "better").length;
  const flagged = areasNotImproving(history);

  const all = [...history].reverse();
  const list = selected ? all.filter((h) => dayKey(h.at) === selected) : showAll ? all : all.slice(0, 5);

  return (
    <Shell step={6} hideProgress>
      <Eyebrow>Your journal</Eyebrow>

      {flagged.length > 0 && (
        <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-brand-ink/10 bg-brand-sand/60 p-3.5">
          <Stethoscope className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2.4} />
          <p className="text-[12.5px] leading-relaxed">
            Your {flagged.map((a) => AREA_LABELS[a].toLowerCase()).join(" and ")} hasn't eased up in a couple of weeks. A
            physical therapist could help figure out why.
          </p>
        </div>
      )}

      <div className="mt-4 rounded-3xl border border-brand-ink/10 bg-brand-paper p-4">
        <div className="flex items-baseline justify-between">
          <h1 className="font-serif text-[28px] leading-none tracking-tight">
            {now.toLocaleDateString("en-US", { month: "long" })}
          </h1>
          <p className="text-[12px] font-bold text-brand-slate">
            {thisMonth.length} session{thisMonth.length === 1 ? "" : "s"}
            {betterCount > 0 && ` · ${betterCount} felt better`}
          </p>
        </div>
        <div className="mt-3">
          <MonthDots month={now} byDay={byDay} selected={selected} onSelect={setSelected} />
        </div>
      </div>

      <div className="mt-6 flex items-baseline justify-between">
        <h2 className="text-[15px] font-extrabold tracking-tight">{selected ? fmtDate(list[0]?.at) : "Recent"}</h2>
        {selected && (
          <button type="button" onClick={() => setSelected(null)} className="text-[12px] font-bold text-brand-slate underline">
            Show recent
          </button>
        )}
      </div>
      <ol className="mt-3 space-y-2.5">
        {list.map((h, i) => (
          <li key={h.at + i} className="rounded-3xl border border-brand-ink/10 bg-brand-paper p-4">
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-[12px] font-bold text-brand-slate">
                {fmtDate(h.at)}
                {h.minutes ? ` · ${h.minutes} min` : ""}
              </p>
              {h.feelAfter === "better" && (
                <span className="inline-flex items-center gap-1 text-[11.5px] font-bold text-brand-teal">
                  <Star className="h-3 w-3 fill-current" /> Felt better
                </span>
              )}
            </div>
            <p className="mt-1 text-[14px] font-extrabold tracking-tight">
              {(h.areas || []).map((a) => AREA_LABELS[a] || a).join(", ") || "Whole body"}
            </p>
            {h.note && <p className="mt-1.5 text-[13px] leading-relaxed text-brand-slate">"{h.note}"</p>}
            {h.moves?.length > 0 && (
              <details className="mt-2 text-[12.5px] text-brand-slate">
                <summary className="cursor-pointer font-bold">{h.moves.length} moves</summary>
                <p className="mt-1 leading-relaxed">{h.moves.join(" · ")}</p>
              </details>
            )}
          </li>
        ))}
      </ol>
      {!selected && !showAll && all.length > 5 && (
        <button type="button" onClick={() => setShowAll(true)} className="mt-3 w-full text-center text-[12.5px] font-bold text-brand-slate underline">
          See all {all.length}
        </button>
      )}

      <ActionButton
        className="mt-6"
        onClick={() => {
          newRun();
          navigate("/");
        }}
      >
        Back to home
        <ArrowRight className="h-4 w-4" strokeWidth={2.6} />
      </ActionButton>
    </Shell>
  );
}
