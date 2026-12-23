// Runs one intake turn from the browser.
//   Typed message: ① red-flag words (code, here) -> server: ② safety classifier -> ③ agent
//   Tapped answer: already saved by applyPicks(); if all 6 are in, done here; otherwise -> server ③
// The model is DeepSeek, called only from the server (/api/intake), so the API key never reaches the browser.
// If the server can't answer, this throws and the page says the coach is unavailable (no offline fallback).
import { CLOSING_DONE, SAFETY_MESSAGE, defaultAsk, hardRedFlag, missingSlots, openingLine } from "./intakeSpec";

const unavailable = () => Object.assign(new Error("The coach isn't available right now."), { code: "coach_unavailable" });

async function serverTurn({ messages, state, ctx }) {
  let res;
  try {
    res = await fetch("/api/intake", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages, state, ctx }),
    });
  } catch {
    throw unavailable();
  }
  if (!res.ok) throw unavailable();
  return res.json();
}

/**
 * @returns {Promise<{ reply: string, state: object }>}
 * state.status: "active" | "done" | "safety"; state.safetySource: "rules" | "safety_ai" | "agent"
 */
export async function runIntakeTurn({ messages, state, ctx }) {
  state = { ...state, ui: null };
  const last = messages.at(-1);

  if (last?.tapped) {
    // Tap path: answers were saved directly. All 6 in -> done, no model call.
    if (!missingSlots(state.slots).length) return { reply: CLOSING_DONE, state: { ...state, status: "done" } };
  } else {
    // Typed path, layer ①: red-flag words. Checked here too so it works even if the server is down.
    const flag = hardRedFlag(last?.text);
    if (flag) return { reply: SAFETY_MESSAGE, state: { ...state, status: "safety", safetyKind: flag, safetySource: "rules" } };
  }

  // Layers ② and ③ run on the server.
  const out = await serverTurn({ messages, state, ctx });

  // Code decides the ending and owns the fixed texts.
  if (out.state.status === "safety") return { ...out, state: { ...out.state, ui: null }, reply: SAFETY_MESSAGE };
  if (!missingSlots(out.state.slots).length) return { ...out, state: { ...out.state, status: "done", ui: null }, reply: CLOSING_DONE };
  if (out.state.ui) return { ...out, reply: out.state.ui.question };
  if (!out.reply) {
    const ui = defaultAsk(out.state);
    return { ...out, state: { ...out.state, ui: ui.groups.length ? ui : null }, reply: ui.question };
  }
  return out;
}

// First message. Returning users get a recap (DeepSeek-written, or code-written from labels if the
// server can't answer) plus two buttons: same / changed. Never assume today is the same.
export async function runOpening({ ctx }) {
  if (!ctx.profile?.focus) return { text: openingLine(null), ui: null };
  let text = null;
  try {
    const r = await fetch("/api/intake", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: "opening", ctx }),
    });
    if (r.ok) text = (await r.json()).reply || null;
  } catch {
    /* fall back below */
  }
  text = text || openingLine(ctx.profile);
  return { text, ui: { question: text, groups: [{ slot: "confirm_last", options: ["same", "changed"], multi: false, other: false, selected: [] }] } };
}
