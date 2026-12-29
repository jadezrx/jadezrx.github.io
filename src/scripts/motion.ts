/** The one place that decides whether motion is allowed. Every animation asks it.
    Only what comes before the first paint asks the device itself: the arrival drawing, in CSS, and the hiding of
    the titles still to be drawn, in DrawnTitle.astro. */
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const updates = new Set<() => void>();
let paused = false;

/** Whether the visitor's device accepts motion at all. */
export const motionAllowed = () => !reducedMotion.matches;

/** Whether looping movement may run: the device accepts motion and the visitor has not paused it. */
export const loopsAllowed = () => motionAllowed() && !paused;

export function togglePause() {
  paused = !paused;
  announce();
}

/** Calls back now, then each time one of the answers above changes. */
export function onMotionChange(update: () => void) {
  updates.add(update);
  update();
}

function announce() {
  for (const update of updates) update();
}

reducedMotion.addEventListener('change', announce);
