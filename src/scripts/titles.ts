/** Draws each section title once, when it enters the screen. The drawing itself is CSS, in DrawnTitle.astro. */
import { loopsAllowed, onMotionChange } from './motion';

const titles = document.querySelectorAll<HTMLElement>('.drawn-title[data-drawing]');

function complete(title: HTMLElement) {
  observer.unobserve(title);
  delete title.dataset.drawing;
}

async function draw(title: HTMLElement) {
  // Motion may have been refused since the title was seen entering.
  if (!loopsAllowed()) return complete(title);
  observer.unobserve(title);
  title.dataset.drawing = 'now';
  // Settled too when the drawing is cut short.
  await Promise.allSettled(title.getAnimations({ subtree: true }).map((stroke) => stroke.finished));
  complete(title);
}

const observer = new IntersectionObserver(
  (entries) => {
    for (const { isIntersecting, target } of entries) if (isIntersecting) draw(target as HTMLElement);
  },
  { threshold: 0.6 },
);

for (const title of titles) {
  title.dataset.drawing = 'waiting';
  observer.observe(title);
}

// Refusing movement completes every title for good, like the arrival drawing.
onMotionChange(() => {
  if (!loopsAllowed()) titles.forEach(complete);
});
