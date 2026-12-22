// Vercel serverless function: one intake turn with Gemini function calling.
// Env: GEMINI_API_KEY (required), GEMINI_MODEL (optional).
import {
  MAX_MODEL_CALLS, MAX_USER_TURNS, SLOT_LABELS, SYSTEM_PROMPT, TOOLS,
  hardRedFlag, missingSlots, openingPrompt, runTool, toGeminiSchema,
} from "../src/lib/coach/intakeSpec.js";

const MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";
const URL = (key) => `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${key}`;

const declarations = TOOLS.map((t) => ({ name: t.name, description: t.description, parameters: toGeminiSchema(t.input_schema) }));

function stateNote(state, ctx) {
  const missing = missingSlots(state.slots);
  return `\n\nAPP STATE\nRETURNING USER: ${ctx?.profile?.focus ? "yes (the app recapped last time and asked same/changed with buttons)" : "no"}\nSAVED SO FAR: ${JSON.stringify(state.slots)}\nSTILL MISSING: ${missing.map((m) => SLOT_LABELS[m]).join("; ") || "nothing"}`;
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(503).json({ error: "GEMINI_API_KEY is not set" });

  const { messages = [], state = { slots: {}, status: "active" }, ctx = {}, mode } = req.body || {};

  if (mode === "opening") {
    const r = await fetch(URL(key), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: openingPrompt(ctx.profile, (ctx.history || []).slice(-5)) }] }],
        generationConfig: { temperature: 0.5, maxOutputTokens: 200 },
      }),
    });
    if (!r.ok) return res.status(502).json({ error: `Gemini error ${r.status}` });
    const data = await r.json();
    const reply = (data.candidates?.[0]?.content?.parts || []).map((p) => p.text || "").join("").trim();
    return res.json({ reply });
  }
  if (!Array.isArray(messages) || messages.filter((m) => m.role === "user").length > MAX_USER_TURNS) {
    return res.status(400).json({ error: "Conversation too long" });
  }

  // Guardrail: same safety pre-filter on the server.
  const flag = hardRedFlag(messages.at(-1)?.text);
  if (flag) return res.json({ reply: "", state: { ...state, status: "safety", safetyKind: flag } });

  let s = { slots: state.slots || {}, status: "active", ui: null };
  const contents = messages
    .filter((m) => m.text)
    .map((m) => ({ role: m.role === "user" ? "user" : "model", parts: [{ text: (m.tapped ? "[tapped] " : "") + String(m.text).slice(0, 1000) }] }));

  try {
    for (let i = 0; i < MAX_MODEL_CALLS; i += 1) {
      const r = await fetch(URL(key), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM_PROMPT + stateNote(s, ctx) }] },
          contents,
          tools: [{ functionDeclarations: declarations }],
          generationConfig: { temperature: 0.4, maxOutputTokens: 400 },
        }),
      });
      if (!r.ok) return res.status(502).json({ error: `Gemini error ${r.status}` });
      const data = await r.json();
      const parts = data.candidates?.[0]?.content?.parts || [];
      const calls = parts.filter((p) => p.functionCall);

      if (!calls.length) {
        const reply = parts.map((p) => p.text || "").join("").trim();
        return res.json({ reply: s.ui ? s.ui.question : reply, state: s });
      }

      contents.push({ role: "model", parts });
      const responses = [];
      for (const p of calls) {
        const out = runTool(p.functionCall.name, p.functionCall.args || {}, s, ctx);
        s = out.state;
        responses.push({ functionResponse: { name: p.functionCall.name, response: out.result } });
      }
      if (s.status !== "active") return res.json({ reply: "", state: s });
      if (s.ui) return res.json({ reply: s.ui.question, state: s }); // ask_user ends the turn
      contents.push({ role: "user", parts: responses });
    }
    return res.json({ reply: "", state: s });
  } catch (e) {
    return res.status(500).json({ error: "Intake failed" });
  }
}
