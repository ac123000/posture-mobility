import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Stethoscope } from "lucide-react";
import Shell, { Eyebrow } from "@/components/brand/Shell";
import ActionButton from "@/components/common/ActionButton";
import { useFlow } from "@/lib/flow";
import { AREA_LABELS } from "@/lib/labels";

const DAY = 24 * 60 * 60 * 1000;
const fmtDate = (iso) => new Date(iso).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
const FEEL_TEXT = { better: "Felt better after", same: "Felt about the same", worse: "Felt worse after" };
const FEEL_STYLE = { better: "bg-brand-aqua/30", same: "bg-brand-sand", worse: "bg-brand-coral/25" };

// The 2–3 week rule, per body area: an area trained over 14+ days whose last 3 sessions
// didn't help (or got worse) is a reason to suggest a physical therapist.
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

export default function Progress() {
  const navigate = useNavigate();
  const { ready, history, newRun } = useFlow();

  useEffect(() => {
    if (ready && !history.length) navigate("/", { replace: true });
  }, [ready, history, navigate]);

  const now = new Date();
  const thisMonth = history.filter((h) => {
    const d = new Date(h.at);
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  });
  const minutesThisMonth = thisMonth.reduce((s, h) => s + (h.minutes || 0), 0);
  const rated = history.filter((h) => h.feelAfter).slice(-10);
  const better = rated.filter((h) => h.feelAfter === "better").length;
  const checks = history.filter((h) => typeof h.testsPassed === "number");
  const firstCheck = checks[0]?.testsPassed;
  const lastCheck = checks.at(-1)?.testsPassed;
  const flagged = areasNotImproving(history);
  const entries = [...history].reverse();

  return (
    <Shell step={6} hideProgress>
      <Eyebrow>Your journal</Eyebrow>
      <h1 className="mt-4 font-serif text-[36px] leading-[1.02] tracking-tight">Every session, in one place.</h1>

      <div className="mt-5 grid grid-cols-2 gap-2.5">
        <div className="rounded-3xl bg-brand-ink p-4 text-brand-cream">
          <p className="font-serif text-[40px] leading-none">{thisMonth.length}</p>
          <p className="mt-1.5 text-[12px] font-semibold text-brand-cream/80">sessions this month · {minutesThisMonth} min</p>
        </div>
        <div className="rounded-3xl bg-brand-aqua/25 p-4">
          <p className="font-serif text-[40px] leading-none">
            {better}
            <span className="text-[22px] text-brand-slate">/{rated.length || 0}</span>
          </p>
          <p className="mt-1.5 text-[12px] font-semibold text-brand-slate">recent sessions left you feeling better</p>
        </div>
      </div>

      {checks.length > 0 && (
        <div className="mt-2.5 rounded-3xl border border-brand-ink/10 bg-brand-paper p-4">
          <p className="text-[13px] font-extrabold tracking-tight">Posture checks passed</p>
          <p className="mt-1 text-[13px] leading-relaxed text-brand-slate">
            {checks.length > 1 && firstCheck !== lastCheck
              ? `${firstCheck} of 3 when you started, ${lastCheck} of 3 now.`
              : `${lastCheck} of 3 so far. We'll check again about once a week.`}
          </p>
        </div>
      )}

      {flagged.length > 0 && (
        <div className="mt-2.5 flex items-start gap-2.5 rounded-2xl border border-brand-coral/60 bg-brand-coral/10 p-3.5">
          <Stethoscope className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2.4} />
          <p className="text-[12.5px] leading-relaxed">
            Your {flagged.map((a) => AREA_LABELS[a].toLowerCase()).join(" and ")} hasn't eased after a couple of weeks. It's
            worth seeing a physical therapist for a closer look.
          </p>
        </div>
      )}

      <h2 className="mt-7 text-[15px] font-extrabold tracking-tight">Journal</h2>
      <ol className="mt-3 space-y-2.5">
        {entries.map((h, i) => (
          <li key={h.at + i} className="rounded-3xl border border-brand-ink/10 bg-brand-paper p-4">
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-[13px] font-extrabold tracking-tight">{fmtDate(h.at)}</p>
              <p className="text-[11.5px] font-bold text-brand-slate">{h.minutes ? `${h.minutes} min` : ""}</p>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {(h.areas || []).map((a) => (
                <span key={a} className="rounded-full bg-brand-sand px-2.5 py-0.5 text-[11px] font-bold">
                  {AREA_LABELS[a] || a}
                </span>
              ))}
              {h.feelAfter && (
                <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${FEEL_STYLE[h.feelAfter]}`}>{FEEL_TEXT[h.feelAfter]}</span>
              )}
              {h.outcome === "stopped" && <span className="rounded-full bg-brand-coral/25 px-2.5 py-0.5 text-[11px] font-bold">Stopped early</span>}
            </div>
            {h.focusText && <p className="mt-2.5 text-[13px] leading-relaxed text-brand-slate">Before: "{h.focusText}"</p>}
            {h.note && <p className="mt-1 text-[13px] leading-relaxed">After: "{h.note}"</p>}
            {h.moves?.length > 0 && (
              <details className="mt-2 text-[12.5px] text-brand-slate">
                <summary className="cursor-pointer font-bold">{h.moves.length} moves</summary>
                <p className="mt-1 leading-relaxed">{h.moves.join(" · ")}</p>
              </details>
            )}
          </li>
        ))}
      </ol>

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
