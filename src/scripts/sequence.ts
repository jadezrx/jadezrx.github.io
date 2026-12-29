/** The Scene sequence: a vertical list, or a held section where the Scenes travel sideways. */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motionAllowed, onMotionChange } from './motion';

gsap.registerPlugin(ScrollTrigger);
// arrange() measures again when needed. Its own refresh would put back an outdated scroll position.
ScrollTrigger.config({ autoRefreshEvents: 'none' });

/** How far each layer of a drawing shifts over the whole journey, in the drawing's own units. */
const depth = { hill: 56, drawing: -20 };

const section = document.querySelector<HTMLElement>('#projects')!;
const stage = section.querySelector<HTMLElement>('.stage')!;
const track = section.querySelector<HTMLElement>('ol')!;
const labels = [...section.querySelectorAll<HTMLElement>('nav li')];
const scenes = [...track.querySelectorAll('article')];
const addresses = scenes.map((scene) => scene.id);
const last = scenes.length - 1;

const roomy = matchMedia('(width >= 960px) and (hover: hover) and (pointer: fine)');

/** Only while the section is held. */
let held: { travel: number; marks: HTMLElement[]; motion: gsap.Context } | undefined;

/** Where the visitor was in the section. Kept while scrolling: a resize moves the page before it is announced. */
let lastPosition = readPosition();

/** How far the journey has gone, from 0 at the first Scene to 1 at the last. */
const progress = (travel: number) =>
  gsap.utils.clamp(0, 1, -section.getBoundingClientRect().top / travel);

/** How many Scenes the visitor has reached. */
function reached() {
  if (held) return Math.round(progress(held.travel) * last) + 1;
  // At the end of the page, the last Scenes cannot come any higher.
  if (scrollY > 0 && scrollY + innerHeight >= document.documentElement.scrollHeight - 1) return scenes.length;
  const line = Math.min(innerHeight / 2, 300);
  return scenes.filter((scene) => scene.getBoundingClientRect().top < line).length;
}

function readPosition() {
  const { top, bottom } = section.getBoundingClientRect();
  return {
    width: innerWidth,
    height: innerHeight,
    top,
    bottom,
    count: reached(),
    progress: held && progress(held.travel),
  };
}

/** Lights the labels of the Scenes reached so far, and remembers the position. */
function updateLabels() {
  lastPosition = readPosition();
  const { count } = lastPosition;
  labels.forEach((label, index) => {
    label.toggleAttribute('data-lit', index < count);
    const link = label.querySelector('a')!;
    if (index === count - 1) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  });
}

function hold() {
  section.dataset.held = '';
  const travel = track.scrollWidth - track.clientWidth;
  if (stage.offsetHeight > innerHeight || travel <= 0) {
    delete section.dataset.held;
    return;
  }
  section.style.setProperty('--travel', `${travel}px`);

  // A Scene that travels has no fixed place to scroll to, so a mark takes over its address.
  const marks = scenes.map((scene, index) => {
    const mark = document.createElement('span');
    mark.className = 'mark';
    mark.style.top = `${(travel * index) / last}px`;
    mark.tabIndex = -1;
    mark.addEventListener('focus', () => scene.focus({ preventScroll: true }));
    scene.removeAttribute('id');
    mark.id = addresses[index];
    return mark;
  });
  section.append(...marks);

  const motion = gsap.context(() => {
    const journey = gsap.timeline({
      defaults: { duration: 1, ease: 'none' },
      scrollTrigger: { trigger: section, start: 'top top', end: () => `+=${travel}`, scrub: true },
    });
    journey.to(track, { x: -travel }, 0);
    scenes.forEach((scene, index) => {
      for (const [layer, range] of Object.entries(depth)) {
        // In place when its Scene is reached.
        const from = -range * (index / last);
        journey.fromTo(scene.querySelector(`[data-depth="${layer}"]`), { x: from }, { x: from + range }, 0);
      }
    });
  });
  held = { travel, marks, motion };
}

function release() {
  if (!held) return;
  held.motion.revert();
  for (const mark of held.marks) mark.remove();
  scenes.forEach((scene, index) => (scene.id = addresses[index]));
  delete section.dataset.held;
  section.style.removeProperty('--travel');
  held = undefined;
}

const scrollToScene = (index: number) => document.getElementById(addresses[index])!.scrollIntoView();

/** Chooses the layout for the window as it is now, and keeps the visitor where they were. */
function arrange() {
  const canHold = roomy.matches && motionAllowed();
  if (!held && !canHold) return updateLabels();

  const resized = lastPosition.width !== innerWidth || lastPosition.height !== innerHeight;
  const before = resized ? lastPosition : readPosition();
  const place = scrollY;

  release();
  if (canHold) hold();

  // Trying the held layout can shorten the page, and so move it, even when the list comes back.
  scrollTo(0, place);
  const { top, bottom } = section.getBoundingClientRect();
  if (before.bottom < before.height) {
    // The credits are in sight: they stay at the same distance from the bottom of the window.
    scrollBy(0, bottom - innerHeight - (before.bottom - before.height));
  } else if (before.top <= 0) {
    if (held && before.progress !== undefined) scrollBy(0, top + before.progress * held.travel);
    else if (held || before.progress !== undefined) scrollToScene(Math.max(before.count - 1, 0));
  }
  ScrollTrigger.update();
  updateLabels();
}

/** The keyboard brings a whole Scene into view, and a browser cannot scroll to a Scene that travels. */
section.addEventListener('focusin', (event) => {
  const target = event.target as HTMLElement;
  const index = scenes.findIndex((scene) => scene.contains(target));
  // A pointer only focuses what is already in sight, and closing a Real Shot must not move the page.
  const fromRealShot = (event.relatedTarget as HTMLElement | null)?.closest('dialog');
  if (!held || index < 0 || target.closest('dialog') || fromRealShot || !target.matches(':focus-visible')) return;
  // After the browser's own scrolling, which would undo this one.
  requestAnimationFrame(() => {
    const { left, right, top, bottom } = scenes[index].getBoundingClientRect();
    if (left >= 0 && right <= stage.clientWidth && top >= 0 && bottom <= innerHeight) return;
    if (!held || document.activeElement !== target) return;
    scrollToScene(index);
    ScrollTrigger.update();
  });
});

addEventListener('scroll', updateLabels, { passive: true });
addEventListener('resize', arrange);
onMotionChange(arrange);
document.fonts.ready.then(arrange);
