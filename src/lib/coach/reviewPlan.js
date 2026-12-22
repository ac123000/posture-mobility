// ============================================================================
// Plan review. The rule check is real and runs today. The AI review (fit and
// difficulty for this user) is a STUB that always passes; add it later.
// ============================================================================
import { LIBRARY_BY_ID, isBlocked } from "../library";
import { PHASES } from "../labels";

export async function reviewPlan({ plan, tags }) {
  const reasons = [];
  const avoid = new Set(tags.avoid);

  for (const item of plan.items) {
    const move = LIBRARY_BY_ID[item.moveId];
    if (!move) reasons.push(`"${item.name}" is not in the library`);
    else if (isBlocked(move, avoid)) reasons.push(`"${item.name}" is ruled out for this user`);
  }

  for (const phase of PHASES) {
    if (!plan.items.some((i) => i.phase === phase.id)) reasons.push(`No ${phase.label} move`);
  }

  const limit = tags.minutes * 60 + 120;
  if (plan.totalSeconds > limit) reasons.push("Too long for the time available");

  // TODO: AI review of fit and difficulty goes here.
  return { ok: reasons.length === 0, reasons };
}
