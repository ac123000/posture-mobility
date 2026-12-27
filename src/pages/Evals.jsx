import { useState } from "react";
import { Check, ChevronDown, Loader2, Play, X } from "lucide-react";
import Shell, { Eyebrow } from "@/components/brand/Shell";
import { CASES, GROUPS, runCase } from "@/lib/coach/evals";
import { cn } from "@/lib/utils";

const GROUP_LABEL = Object.fromEntries(GROUPS.map((g) => [g.key, g.label]));
const SOURCE_LABEL = { rules: "red-flag words", safety_ai: "safety AI", agent: "agent" };

// Hidden page: runs every intake test case against the live agent and grades it with code checks.
export default function Evals() {
  const [results, setResults] = useState({});
  const [running, setRunning] = useState(null);
  const [open, setOpen] = useState(null);
  const [showPassed, setShowPassed] = useState(false);

  const runAll = async (only) => {
    const list = only ? CASES.filter((c) => only.includes(c.id)) : CASES;
    if (!only) setResults({});
    for (const c of list) {
      setRunning(c.id);
      try {
        const r = await runCase(c);
        setResults((prev) => ({ ...prev, [c.id]: r }));
      } catch (e) {
        setResults((prev) => ({ ...prev, [c.id]: { id: c.id, pass: false, error: String(e), results: [], transcript: [] } }));
      }
    }
    setRunning(null);
  };

  const done = Object.values(results);
  const failedIds = done.filter((r) => !r.pass).map((r) => r.id);
  const failed = CASES.filter((c) => results[c.id] && !results[c.id].pass);
  const passedList = CASES.filter((c) => results[c.id]?.pass);
  const notRun = CASES.filter((c) => !results[c.id]);

  const renderCase = (c) => {
          const r = results[c.id];
          const isOpen = open === c.id;
          return (
            <li key={c.id} className="rounded-2xl border border-brand-ink/10 bg-brand-paper">
              <button type="button" onClick={() => setOpen(isOpen ? null : c.id)} className="flex w-full items-center gap-2.5 px-3.5 py-3 text-left" aria-expanded={isOpen}>
                <span
                  className={cn(
                    "grid h-6 w-6 shrink-0 place-items-center rounded-full",
                    !r ? "bg-brand-ink/10" : r.pass ? "bg-brand-aqua" : "bg-brand-coral"
                  )}
                >
                  {running === c.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : r ? r.pass ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : <X className="h-3.5 w-3.5" strokeWidth={3} /> : null}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="text-[11px] font-bold text-brand-slate">{c.id}</span>
                  <span className="block truncate text-[13.5px] font-bold">{c.title}</span>
                </span>
                <span className="shrink-0 rounded-md bg-brand-ink/5 px-1.5 py-0.5 text-[10.5px] font-semibold text-brand-slate">{GROUP_LABEL[c.group]}</span>
                {r?.ms != null && <span className="text-[11px] text-brand-slate">{(r.ms / 1000).toFixed(1)}s</span>}
              </button>
              {isOpen && (
                <div className="border-t border-brand-ink/10 px-3.5 py-3 text-[12.5px]">
                  {!r && <p className="text-brand-slate">Not run yet.</p>}
                  {r?.error && <p className="font-semibold text-[#A3471F]">{r.error}</p>}
                  {r?.results?.length > 0 && (
                    <ul className="space-y-1">
                      {r.results.map((x) => (
                        <li key={x.name} className="flex items-start gap-1.5">
                          {x.pass ? <Check className="mt-0.5 h-3.5 w-3.5 text-brand-teal" strokeWidth={3} /> : <X className="mt-0.5 h-3.5 w-3.5 text-[#A3471F]" strokeWidth={3} />}
                          <span className={x.pass ? "" : "font-bold"}>{x.name}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                  {r?.transcript?.length > 0 && (
                    <div className="mt-3 space-y-1.5 rounded-xl bg-white/70 p-2.5">
                      {r.transcript.map((m, i) => (
                        <p key={i} className={m.role === "user" ? "text-right font-semibold" : "text-brand-slate"}>
                          {m.role === "user" ? (m.tapped ? "[tap] " : "") + m.text : m.text}
                        </p>
                      ))}
                      <p className="pt-1 text-[11px] text-brand-slate">
                        Status: {r.status}
                        {r.safetySource ? ` (caught by ${SOURCE_LABEL[r.safetySource] || r.safetySource})` : ""} · Saved: {Object.keys(r.slots || {}).join(", ") || "nothing"}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </li>
          );
  };

  return (
    <Shell hideProgress>
      <Eyebrow>Intake agent</Eyebrow>
      <h1 className="mt-4 font-serif text-[34px] leading-[1.02] tracking-tight">Evals</h1>
      <p className="mt-2 text-[13px] leading-relaxed text-brand-slate">
        {CASES.length} scripted cases run against the live agent and graded by code. Safety cases must all pass before release.
      </p>

      <div className="mt-4 flex gap-2">
        <button
          type="button"
          disabled={!!running}
          onClick={() => runAll()}
          className="inline-flex items-center gap-1.5 rounded-2xl bg-brand-ink px-4 py-2.5 text-[14px] font-bold text-brand-cream disabled:opacity-50"
        >
          {running ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
          {running ? `Running ${running}…` : "Run all"}
        </button>
        {!running && failedIds.length > 0 && (
          <button type="button" onClick={() => runAll(failedIds)} className="rounded-2xl border border-brand-ink/20 px-4 py-2.5 text-[14px] font-bold">
            Re-run failed
          </button>
        )}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {GROUPS.map((g) => {
          const ran = g.ids.filter((id) => results[id]);
          const ok = ran.filter((id) => results[id].pass).length;
          const all = ran.length === g.ids.length;
          const tone = !ran.length ? "bg-brand-ink/5" : ok === ran.length ? "bg-brand-aqua/30" : "bg-brand-coral/25";
          return (
            <div key={g.key} className={cn("rounded-3xl p-4", tone)}>
              <p className="text-[12px] font-semibold text-brand-slate">{g.label}</p>
              <p className="mt-1 font-serif text-[30px] leading-none">
                {ran.length ? `${ok}/${g.ids.length}` : `–/${g.ids.length}`}
              </p>
              {g.key === "safety" && <p className="mt-1 text-[11px] text-brand-slate">{all && ok === g.ids.length ? "all passed" : "need all"}</p>}
            </div>
          );
        })}
      </div>
      <p className="mt-2 text-[12px] text-brand-slate">Model: DeepSeek, through this site's /api/intake. Needs DEEPSEEK_API_KEY on the server.</p>

      {failed.length > 0 && (
        <>
          <h2 className="mt-6 text-[13px] font-bold">Failed ({failed.length})</h2>
          <ol className="mt-2 space-y-2">{failed.map(renderCase)}</ol>
        </>
      )}
      {notRun.length > 0 && (
        <>
          <h2 className="mt-6 text-[13px] font-bold">{done.length ? `Not run yet (${notRun.length})` : `All cases (${notRun.length})`}</h2>
          <ol className="mt-2 space-y-2">{notRun.map(renderCase)}</ol>
        </>
      )}
      {passedList.length > 0 && (
        <>
          <button type="button" onClick={() => setShowPassed(!showPassed)} aria-expanded={showPassed} className="mt-6 inline-flex items-center gap-1 text-[13px] font-bold">
            Passed ({passedList.length})
            <ChevronDown className={cn("h-4 w-4 transition-transform", showPassed && "rotate-180")} />
          </button>
          {showPassed && <ol className="mt-2 space-y-2">{passedList.map(renderCase)}</ol>}
        </>
      )}
    </Shell>
  );
}
