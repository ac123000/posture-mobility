// Vercel serverless function: one intake turn.
//   Typed message: ① red-flag words (code) -> ② safety classifier (one DeepSeek call) -> ③ agent (DeepSeek + tools)
//   Tapped answer: goes straight to ③ (the client already saved the tap and checked if all 6 are in)
// DeepSeek uses the OpenAI-style chat completions API.
// Env: DEEPSEEK_API_KEY (required), DEEPSEEK_MODEL (optional, default deepseek-chat).
import {
  MAX_MODEL_CALLS, MAX_USER_TURNS, SAFETY_CLASSIFIER_PROMPT, SLOT_LABELS, SYSTEM_PROMPT, TOOLS,
  hardRedFlag, missingSlots, openingPrompt, readSafetyVerdict, runTool,
} from "../src/lib/coach/intakeSpec.js";

const MODEL = process.env.DEEPSEEK_MODEL || "deepseek-chat";
const ENDPOINT = "https://api.deepseek.com/chat/completions";

const tools = TOOLS.map((t) => ({
  type: "function",
  function: { name: t.name, description: t.description, parameters: t.input_schema },
}));

function stateNote(state, ctx) {
  const missing = missingSlots(state.slots);
  return `\n\nAPP STATE\nRETURNING USER: ${ctx?.profile?.focus ? "yes (the app recapped last time and asked same/changed with buttons)" : "no"}\nSAVED SO FAR: ${JSON.stringify(state.slots)}\nSTILL MISSING: ${missing.map((m) => SLOT_LABELS[m]).join("; ") || "nothing"}`;
}

async function chat(key, body) {
  const r = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify({ model: MODEL, ...body }),
  });
  if (!r.ok) throw Object.assign(new Error(`DeepSeek error ${r.status}`), { status: r.status });
  const data = await r.json();
  return data.choices?.[0]?.message || {};
}

function parseArgs(s) {
  try {
    return typeof s === "string" ? JSON.parse(s || "{}") : s || {};
  } catch {
    return null;
  }
}

// ② Safety classifier: one call, JSON out, no tools, no loop.
async function classifySafety(key, text) {
  const msg = await chat(key, {
    messages: [
      { role: "system", content: SAFETY_CLASSIFIER_PROMPT },
      { role: "user", content: String(text).slice(0, 1000) },
    ],
    response_format: { type: "json_object" },
    temperature: 0,
    max_tokens: 60,
  });
  const verdict = readSafetyVerdict(msg.content);
  if (!verdict) throw Object.assign(new Error("Safety check gave no clear answer"), { status: 502 });
  return verdict;
}

export default async function handler(req, res) {
  // GET = health check: says whether the key is visible to this deployment. Never shows the key itself.
  if (req.method === "GET") {
    const k = process.env.DEEPSEEK_API_KEY;
    return res.json({
      key_set: !!k,
      key_length: k ? k.length : 0,
      key_looks_right: !!k && k.trim().startsWith("sk-") && k === k.trim(),
      deepseek_vars_seen: Object.keys(process.env).filter((n) => /deepseek/i.test(n)),
      environment: process.env.VERCEL_ENV || null,
      commit: (process.env.VERCEL_GIT_COMMIT_SHA || "").slice(0, 7) || null,
    });
  }
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  const key = process.env.DEEPSEEK_API_KEY;
  if (!key) return res.status(503).json({ error: "DEEPSEEK_API_KEY is not set" });

  const { messages = [], state = { slots: {}, status: "active" }, ctx = {}, mode } = req.body || {};

  if (mode === "opening") {
    try {
      const msg = await chat(key, {
        messages: [{ role: "user", content: openingPrompt(ctx.profile, (ctx.history || []).slice(-5)) }],
        temperature: 0.5,
        max_tokens: 200,
      });
      return res.json({ reply: (msg.content || "").trim() });
    } catch (e) {
      return res.status(502).json({ error: e.message });
    }
  }
  if (!Array.isArray(messages) || messages.filter((m) => m.role === "user").length > MAX_USER_TURNS) {
    return res.status(400).json({ error: "Conversation too long" });
  }

  const last = messages.at(-1);
  try {
    if (!last?.tapped) {
      // ① Red-flag words (code)
      const flag = hardRedFlag(last?.text);
      if (flag) return res.json({ reply: "", state: { ...state, status: "safety", safetyKind: flag, safetySource: "rules" } });
      // ② Safety classifier (AI)
      const verdict = await classifySafety(key, last?.text || "");
      if (verdict.needsCheck) {
        return res.json({ reply: "", state: { ...state, status: "safety", safetyKind: verdict.kind, safetySource: "safety_ai" } });
      }
    }

    // ③ Agent: DeepSeek with tools, up to MAX_MODEL_CALLS rounds.
    let s = { slots: state.slots || {}, status: "active", ui: null };
    const convo = messages
      .filter((m) => m.text)
      .map((m) => ({ role: m.role === "user" ? "user" : "assistant", content: (m.tapped ? "[tapped] " : "") + String(m.text).slice(0, 1000) }));

    for (let i = 0; i < MAX_MODEL_CALLS; i += 1) {
      const msg = await chat(key, {
        messages: [{ role: "system", content: SYSTEM_PROMPT + stateNote(s, ctx) }, ...convo],
        tools,
        temperature: 0.4,
        max_tokens: 400,
      });
      const calls = msg.tool_calls || [];
      if (!calls.length) {
        const reply = (msg.content || "").trim();
        return res.json({ reply: s.ui ? s.ui.question : reply, state: s });
      }

      convo.push({ role: "assistant", content: msg.content || "", tool_calls: calls });
      for (const c of calls) {
        const args = parseArgs(c.function?.arguments);
        const out = args
          ? runTool(c.function?.name, args, s, ctx)
          : { result: { error: "Arguments were not valid JSON. Try again." }, state: s };
        s = out.state;
        convo.push({ role: "tool", tool_call_id: c.id, content: JSON.stringify(out.result) });
      }
      if (s.status === "safety") return res.json({ reply: "", state: { ...s, safetySource: "agent" } });
      if (s.status !== "active") return res.json({ reply: "", state: s });
      if (s.ui) return res.json({ reply: s.ui.question, state: s }); // ask_user ends the turn
    }
    return res.json({ reply: "", state: s });
  } catch (e) {
    return res.status(e.status ? 502 : 500).json({ error: e.status ? e.message : "Intake failed" });
  }
}
