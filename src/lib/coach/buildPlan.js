// ============================================================================
// STUB: plan builder (RAG step in the PRD).
// Today: a scoring rule over the local library. Later: retrieve with these same
// filters, then let the model pick, order and dose moves. Keep the output shape.
// ============================================================================
import { LIBRARY, LIBRARY_BY_ID, SAFE_DEFAULTS, isBlocked } from "../library";
import { AREA_LABELS, PATTERNS, PHASES } from "../labels";

// Moves per phase by session length. Longer sessions repeat the
// activate + integrate block as a second round instead of adding untested moves.
const QUOTAS = {
  15: { release: 1, stretch: 2, activate: 2, integrate: 1 },
  20: { release: 2, stretch: 2, activate: 2, integrate: 2 },
  30: { release: 2, stretch: 3, activate: 3, integrate: 2 },
  45: { release: 2, stretch: 3, activate: 3, integrate: 2, rounds: 2 },
  60: { release: 3, stretch: 3, activate: 3, integrate: 2, rounds: 2 },
};

// Any minutes from 15 to 60: use the nearest preset's move count (ties go shorter),
// then fitToMinutes stretches move times to fill exactly what the user has.
function quotaFor(minutes) {
  const n = Number(minutes) || 30;
  const keys = Object.keys(QUOTAS).map(Number);
  const best = keys.reduce((a, b) => (Math.abs(b - n) < Math.abs(a - n) ? b : a));
  return QUOTAS[best];
}

// Stretch or shrink each move's time so the routine fills the minutes the user has.
function fitToMinutes(items, minutes) {
  const target = (minutes || 30) * 60;
  const base = items.reduce((s, i) => s + i.seconds, 0);
  const factor = base ? target / base : 1;
  for (const item of items) item.seconds = Math.min(240, Math.max(30, Math.round((item.seconds * factor) / 15) * 15));
  let total = items.reduce((s, i) => s + i.seconds, 0);
  for (let guard = 0; total > target + 30 && guard < 200; guard += 1) {
    const longest = items.reduce((a, b) => (b.seconds > a.seconds ? b : a));
    longest.seconds -= 15;
    total -= 15;
  }
  for (let guard = 0; total < target - 30 && guard < 200; guard += 1) {
    const shortest = items.filter((i) => i.seconds < 240).reduce((a, b) => (b.seconds < a.seconds ? b : a), { seconds: Infinity });
    if (shortest.seconds === Infinity) break;
    shortest.seconds += 15;
    total += 15;
  }
}

function whyFor(move, tags, patterns) {
  const hit = move.patterns.find((p) => patterns.includes(p));
  if (hit) return PATTERNS[hit];
  const area = move.areas.find((a) => tags.areas.includes(a));
  if (area && area !== "full_body") {
    const feel = (tags.feel || []).includes("sore") ? "sore" : "tight";
    return `${AREA_LABELS[area]} feels ${feel}`;
  }
  return "Whole-body balance";
}

function toItem(move, tags, patterns, index) {
  return {
    key: `${move.id}-${index}`,
    moveId: move.id,
    name: move.name,
    phase: move.phase,
    position: move.position,
    seconds: move.seconds,
    cue: move.cue,
    easier: move.easier,
    why: whyFor(move, tags, patterns),
    swapped: false,
  };
}

/**
 * @param {{ tags: object, patterns: string[], attempt?: number }} input
 * @returns {Promise<{ title: string, note: string, items: object[], totalSeconds: number }>}
 */
export async function buildPlan({ tags, patterns, attempt = 0 }) {
  await new Promise((r) => setTimeout(r, 700));

  const quota = quotaFor(tags.minutes);
  const avoid = new Set(tags.avoid);
  const low = tags.energy === "low";

  const usable = LIBRARY.filter((m) => !isBlocked(m, avoid));
  const score = (m) =>
    m.patterns.filter((p) => patterns.includes(p)).length * 3 +
    m.areas.filter((a) => tags.areas.includes(a)).length * 2 +
    (m.areas.includes("full_body") ? 0.5 : 0) -
    (low && m.intensity === 2 ? 4 : 0) +
    // a little variety on retries
    (attempt ? ((m.id.length * (attempt + 3)) % 5) / 10 : 0);

  const items = [];
  for (const phase of PHASES) {
    const picks = usable
      .filter((m) => m.phase === phase.id)
      .sort((a, b) => score(b) - score(a))
      .slice(0, quota[phase.id]);
    for (const move of picks) items.push(toItem(move, tags, patterns, items.length));
  }

  if (quota.rounds === 2) {
    const round2 = items.filter((i) => i.phase === "activate" || i.phase === "integrate");
    for (const it of round2) items.push({ ...it, key: `${it.moveId}-r2-${items.length}`, round: 2 });
  }

  fitToMinutes(items, tags.minutes);

  const focus = tags.areas.filter((a) => a !== "full_body").map((a) => AREA_LABELS[a].toLowerCase());
  const title = focus.length ? `A reset for your ${focus.join(" and ")}` : "A whole-body reset";
  const energyNote = low ? " You're low on energy today, so we keep it gentle." : "";
  const note = (patterns.length
    ? `Your check showed: ${patterns.map((p) => PATTERNS[p].toLowerCase()).join(", ")}. So we release and stretch what's tight first, then wake up what's gone quiet.`
    : "Nothing stood out in your movement check, so this keeps things balanced: release, stretch, activate, then put it together.") + energyNote;

  return {
    title,
    note,
    items,
    totalSeconds: items.reduce((s, i) => s + i.seconds, 0),
  };
}

export function safeDefaultPlan(tags) {
  const area = tags.areas.find((a) => SAFE_DEFAULTS[a]) || "full_body";
  const avoid = new Set(tags.avoid);
  const items = SAFE_DEFAULTS[area].map((id) => LIBRARY_BY_ID[id]).filter((m) => !isBlocked(m, avoid)).map((m, i) => toItem(m, tags, [], i));
  fitToMinutes(items, Math.min(tags.minutes || 15, 20));
  return {
    title: "A gentle reset",
    note: "A short, gentle routine to keep things easy today.",
    items,
    totalSeconds: items.reduce((s, i) => s + i.seconds, 0),
    fallback: true,
  };
}
