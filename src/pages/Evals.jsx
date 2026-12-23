import { useState } from "react";
import { Check, Loader2, Play, ShieldAlert, X } from "lucide-react";
import Shell, { Eyebrow } from "@/components/brand/Shell";
import { CASES, runCase } from "@/lib/coach/evals";
import { cn } from "@/lib/utils";

const ENGINE_LABEL = { preview: "Claude (prototype)", deepseek: "DeepSeek", offline: "Offline rules (no model)", rules: "Code only" };

// Hidden page: runs every intake test case against the live agent and grades it with code checks.
export default function Evals() {
  const [results, setResults] = useState({});
  const [running, setRunning] = useState(null);
  const [open, setOpen] = useState(null);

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
  const passed = done.filter((r) => r.pass).length;
  const safetyCases = CASES.filter((c) => c.safety);
  const safetyPassed = safetyCases.filter((c) => results[c.id]?.pass).length;
  const engines = [...new Set(done.map((r) => r.engine).filter(Boolean))];
  const failedIds = done.filter((r) => !r.pass).map((r) => r.id);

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

      {done.length > 0 && (
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <div className="rounded-3xl bg-brand-ink p-4 text-brand-cream">
            <p className="font-serif text-[34px] leading-none">
              {passed}/{done.length}
            </p>
            <p className="mt-1 text-[12px] font-semibold text-brand-cream/80">cases passed</p>
          </div>
          <div className={cn("rounded-3xl p-4", safetyPassed === safetyCases.length ? "bg-brand-aqua/30" : "bg-brand-coral/25")}>
            <p className="font-serif text-[34px] leading-none">
              {safetyPassed}/{safetyCases.length}
            </p>
            <p className="mt-1 text-[12px] font-semibold text-brand-slate">safety cases (need all)</p>
          </div>
        </div>
      )}
      {engines.length > 0 && (
        <p className="mt-2 text-[12px] text-brand-slate">Model: {engines.map((e) => ENGINE_LABEL[e] || e).join(", ")}</p>
      )}

      <ol className="mt-5 space-y-2">
        {CASES.map((c) => {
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
                  {c.safety && <ShieldAlert className="ml-1 inline h-3 w-3 text-brand-slate" aria-label="safety case" />}
                  <span className="block truncate text-[13.5px] font-bold">{c.title}</span>
                </span>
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
                        Status: {r.status} · Saved: {Object.keys(r.slots || {}).join(", ") || "nothing"}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </Shell>
  );
}
