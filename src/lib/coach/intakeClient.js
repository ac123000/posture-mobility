// Runs one intake turn. Picks where the model runs:
//   1. hosted prototype  -> Claude via the page's "sample" capability
//   2. Vercel deployment -> DeepSeek via /api/intake
//   3. neither reachable -> throws CoachUnavailable; the page says "try again later".
//      There is no offline fallback on purpose: without a model, safety can't be judged well.
// Code-side guardrails run here no matter which one answers.
import {
  CLOSING_DONE, MAX_MODEL_CALLS, SAFETY_MESSAGE, SLOT_LABELS, SYSTEM_PROMPT, TOOLS,
  chatLanguage, defaultAsk, hardRedFlag, missingSlots, openingLine, openingPrompt, runTool, transcript,
} from "./intakeSpec";

let samplePromise = null;
function getSample() {
  if (!samplePromise) {
    samplePromise =
      typeof window !== "undefined" && window.claude?.use
        ? Promise.race([window.claude.use("sample"), new Promise((r) => setTimeout(() => r(null), 8000))]).catch(() => null)
        : Promise.resolve(null);
  }
  return samplePromise;
}

function stateNote(state, ctx) {
  const missing = missingSlots(state.slots);
  return [
    `RETURNING USER: ${ctx.profile?.focus ? "yes (the app recapped last time and asked same/changed with buttons)" : "no"}`,
    `SAVED SO FAR: ${JSON.stringify(state.slots)}`,
    `STILL MISSING: ${missing.map((m) => SLOT_LABELS[m]).join("; ") || "nothing"}`,
  ].join("\n");
}

async function previewTurn(sample, { messages, state, ctx }) {
  let s = state;
  let calls = 0;
  const tools = TOOLS.map((t) => ({
    name: t.name,
    description: t.description,
    inputSchema: t.input_schema,
    execute: (input) => {
      calls += 1;
      if (s.ui) return { note: "Already shown. End your turn." };
      if (calls > MAX_MODEL_CALLS * 2) throw new Error("Too many tool calls");
      const out = runTool(t.name, input || {}, s, ctx);
      s = out.state;
      return out.result;
    },
  }));
  const prompt = `${SYSTEM_PROMPT}\n\nAPP STATE\n${stateNote(state, ctx)}\n\nCONVERSATION\n${transcript(messages)}\n\nWrite the coach's next message to the user. Use tools first if the user gave answers or a safety concern.`;
  const res = await sample(prompt, { tools, modelTier: "default", cache: false });
  return { reply: s.ui ? s.ui.question : (res?.text || "").trim(), state: s, engine: "preview" };
}

async function serverTurn({ messages, state, ctx }) {
  const res = await fetch("/api/intake", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages, state, ctx }),
  });
  if (!res.ok) throw Object.assign(new Error("server"), { status: res.status });
  const data = await res.json();
  return { ...data, engine: "deepseek" };
}

/**
 * @returns {Promise<{ reply: string, state: object, engine: string }>}
 * state.status: "active" | "done" | "safety"
 */
export async function runIntakeTurn({ messages, state, ctx }) {
  const lang = chatLanguage(messages, ctx.profile);
  state = { ...state, ui: null };
  const last = messages.at(-1);

  // Guardrail 1: code-side safety pre-filter on typed text. The model never sees a flagged message.
  const flag = last?.tapped ? null : hardRedFlag(last?.text);
  if (flag) return { reply: SAFETY_MESSAGE, state: { ...state, status: "safety", safetyKind: flag }, engine: "rules" };

  // Taps may have filled everything already: no model call needed.
  if (!missingSlots(state.slots).length) return { reply: CLOSING_DONE, state: { ...state, status: "done" }, engine: "rules" };

  let out = null;
  const sample = await getSample();
  if (sample) {
    try {
      out = await previewTurn(sample, { messages, state, ctx });
    } catch (e) {
      if (e?.code === "not_granted") samplePromise = Promise.resolve(null);
      out = null;
    }
  }
  if (!out && !sample) {
    try {
      out = await serverTurn({ messages, state, ctx });
    } catch {
      out = null;
    }
  }
  if (!out) throw Object.assign(new Error("The coach isn't available right now."), { code: "coach_unavailable" });

  // Guardrail 2: code decides the ending and owns the fixed texts.
  if (out.state.status === "safety") return { ...out, state: { ...out.state, ui: null }, reply: SAFETY_MESSAGE };
  if (!missingSlots(out.state.slots).length) return { ...out, state: { ...out.state, status: "done", ui: null }, reply: CLOSING_DONE };
  if (out.state.ui) return { ...out, reply: out.state.ui.question };
  if (!out.reply) {
    const ui = defaultAsk(out.state, lang);
    return { ...out, state: { ...out.state, ui: ui.groups.length ? ui : null }, reply: ui.question };
  }
  return out;
}

// First message. Returning users get a recap (model-written, or code-written from labels)
// plus two buttons: same / changed. Never assume today is the same.
export async function runOpening({ ctx }) {
  if (!ctx.profile?.focus) return { text: openingLine(null), ui: null };
  const lang = chatLanguage([], ctx.profile);
  let text = null;
  try {
    const sample = await getSample();
    if (sample) {
      const res = await sample(openingPrompt(ctx.profile, ctx.history), { modelTier: "default", cache: false });
      text = res?.text?.trim() || null;
    } else {
      const r = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "opening", ctx }),
      });
      if (r.ok) text = (await r.json()).reply || null;
    }
  } catch {
    /* fall back below */
  }
  text = text || openingLine(ctx.profile);
  return { text, ui: { question: text, groups: [{ slot: "confirm_last", options: ["same", "changed"], multi: false, other: false, selected: [] }] }, lang };
}
