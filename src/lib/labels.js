export const AREA_LABELS = {
  neck: "Neck",
  shoulders: "Shoulders",
  upper_back: "Upper back",
  lower_back: "Lower back",
  hips: "Hips",
  glutes: "Glutes",
  legs: "Back of legs",
  full_body: "Full body",
};

export const PHASES = [
  { id: "release", label: "Release", blurb: "Ease off the muscles that feel tight." },
  { id: "stretch", label: "Stretch", blurb: "Give those same muscles more length." },
  { id: "activate", label: "Activate", blurb: "Wake up the muscles that have gone quiet." },
  { id: "integrate", label: "Integrate", blurb: "Put it together in a whole-body move." },
];

export const PHASE_LABELS = Object.fromEntries(PHASES.map((p) => [p.id, p.label]));

export const PATTERNS = {
  head_forward: "Head sits forward",
  shoulders_round: "Shoulders round forward",
  hips_tight: "Front of the hips is tight",
};

export const MOVEMENT_TESTS = [
  {
    id: "head",
    pattern: "head_forward",
    title: "Wall test",
    text: "Stand with your heels, hips and upper back against a wall. Can the back of your head rest on the wall without tipping your chin up?",
  },
  {
    id: "arms",
    pattern: "shoulders_round",
    title: "Arms overhead",
    text: "Still against the wall, raise both arms overhead. Can your thumbs touch the wall while your low back stays on it?",
  },
  {
    id: "hips",
    pattern: "hips_tight",
    title: "Hip test",
    text: "Lie on your back and hug one knee to your chest. Does the other leg stay flat on the floor?",
  },
];

export const TEST_ANSWERS = [
  { id: "yes", label: "Yes" },
  { id: "no", label: "Not quite" },
  { id: "unsure", label: "Not sure" },
];

export function formatClock(totalSeconds) {
  const safe = Math.max(0, Math.round(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export function patternsFromTests(tests = {}) {
  return MOVEMENT_TESTS.filter((t) => tests[t.id] === "no").map((t) => t.pattern);
}

export function testsPassed(tests = {}) {
  return MOVEMENT_TESTS.filter((t) => tests[t.id] === "yes").length;
}
