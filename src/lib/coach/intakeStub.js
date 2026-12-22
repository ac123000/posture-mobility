// Offline fallback: keyword rules, no AI. Used only when no model is reachable,
// so the app still works. Same rules as the agent: asks until every slot is filled.
import { defaultAsk, missingSlots, mergeSlots } from "./intakeSpec";

const AREA_WORDS = {
  neck: ["neck", "脖子", "颈"],
  shoulders: ["shoulder", "肩"],
  upper_back: ["upper back", "posture", "stand tall", "挺拔", "驼背", "上背"],
  lower_back: ["lower back", "low back", "back", "waist", "腰", "下背"],
  hips: ["hip", "髋", "胯"],
  glutes: ["glute", "butt", "屁股", "臀"],
  legs: ["hamstring", "leg", "thigh", "腿"],
  full_body: ["whole body", "all over", "everything", "全身", "浑身"],
};
const FEEL_WORDS = {
  stiff: ["stiff", "tight", "僵", "紧", "硬"],
  sore: ["sore", "ache", "achy", "酸", "痛", "疼"],
  heavy: ["heavy", "沉", "胀"],
  restricted: ["can't move", "restricted", "limited", "动不开", "卡"],
  tired: ["tired", "fatigue", "累", "乏"],
};
const has = (t, words) => words.some((w) => t.includes(w));

function readAnswers(text, slots, lastAsked) {
  const t = ` ${text.toLowerCase()} `;
  const input = {};
  if (!slots.focus && lastAsked.includes("focus")) {
    const labels = Object.keys(AREA_WORDS).filter((a) => has(t, AREA_WORDS[a]));
    if (labels.length) input.focus = { raw: text, labels: labels.includes("full_body") && labels.length > 1 ? labels.filter((l) => l !== "full_body") : labels };
  }
  if (!slots.feeling) {
    const labels = Object.keys(FEEL_WORDS).filter((f) => has(t, FEEL_WORDS[f]));
    if (labels.length) input.feeling = { raw: text, labels };
    else if (has(t, ["no discomfort", "feel fine", "feel great", "nothing", "just want", "没有不舒服", "没啥", "没事", "挺好", "很爽", "想改善"])) input.feeling = { raw: text, labels: ["none"] };
  }
  if (!slots.duration) {
    const map = [["days", ["day", "天", "yesterday", "昨天"]], ["weeks", ["week", "周", "星期"]], ["months", ["month", "月"]], ["longer", ["year", "年", "always", "一直"]]];
    const hit = map.find(([, w]) => has(t, w));
    if (hit) input.duration = { raw: text, label: hit[0] };
  }
  if (!slots.energy) {
    if (has(t, ["tired", "exhausted", "low energy", "累", "困"])) input.energy = { raw: text, label: "low" };
    else if (has(t, ["great", "good energy", "energetic", "精神不错", "精力不错", "挺好"])) input.energy = { raw: text, label: "good" };
    else if (has(t, ["okay", "fine", "so-so", "还行", "一般"])) input.energy = { raw: text, label: "ok" };
  }
  if (!slots.avoid) {
    if (has(t, ["kneel", "跪"])) input.avoid = { raw: text, items: ["kneeling"] };
    else if (has(t, ["face down", "趴"])) input.avoid = { raw: text, items: ["lying face down"] };
    else if (lastAsked?.includes("avoid") && has(t, ["nothing", "none", "no ", "都可以", "没有", "nope"])) input.avoid = { raw: text, none_confirmed: true };
  }
  if (!slots.minutes) {
    const m = t.match(/(\d{1,3})\s*(min|minute|分钟|分)/);
    let n = m ? Number(m[1]) : null;
    if (!n && has(t, ["half an hour", "half hour", "半小时", "半个小时"])) n = 30;
    if (!n && has(t, ["an hour", "one hour", "一小时", "一个小时"])) n = 60;
    if (n) input.minutes = { raw: text, label: String(n) }; // out-of-range values are rejected by code
  }
  return input;
}

export async function stubTurn({ messages, state, ctx, lang = "en" }) {
  await new Promise((r) => setTimeout(r, 450));
  const last = messages.at(-1);
  const text = last?.text ?? "";
  let slots = state.slots;
  // Returning user who typed "same" instead of tapping.
  if (ctx?.profile?.focus && !slots.focus && /\b(same|nothing changed)\b|一样|没变/i.test(text)) {
    slots = { ...slots };
    for (const k of ["focus", "feeling", "duration", "avoid"]) if (ctx.profile[k]) slots[k] = ctx.profile[k];
  }
  if (!last?.tapped) slots = mergeSlots(slots, readAnswers(text, slots, state.asked || [])).slots;
  // Like the agent: the user describes it first, then confirms focus with options (pre-selected from their words).
  const said = messages.filter((m) => m.role === "user" && !m.tapped).map((m) => m.text.toLowerCase()).join(" ");
  const guess = Object.keys(AREA_WORDS).filter((a) => has(` ${said} `, AREA_WORDS[a]));
  const next = { ...state, slots, status: missingSlots(slots).length ? "active" : "done" };
  if (next.status === "done") return { reply: "", state: next };
  const ui = defaultAsk(next, lang, guess);
  return { reply: ui.question, state: { ...next, ui: ui.groups.length ? ui : null, asked: ui.groups.map((g) => g.slot) } };
}
