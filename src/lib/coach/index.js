import { buildPlan, safeDefaultPlan } from "./buildPlan";
import { reviewPlan } from "./reviewPlan";

export { runIntakeTurn, runOpening } from "./intakeClient";
export { openingLine, slotsToTags, SLOTS, applyPicks, checkMinutes, chatLanguage, OPTION_TEXT, GROUP_HINT, MIN_MINUTES, MAX_MINUTES } from "./intakeSpec";

// Plan generation stays rule-based (decided): build, check, retry at most twice, then a safe default.
export async function makePlan({ tags, patterns }) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const plan = await buildPlan({ tags, patterns, attempt });
    const review = await reviewPlan({ plan, tags });
    if (review.ok) return plan;
    console.warn("Plan failed review", attempt + 1, review.reasons);
  }
  return safeDefaultPlan(tags);
}
