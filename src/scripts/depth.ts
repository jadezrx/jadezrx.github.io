/** The multiplane camera: the far layers of the Landscape lag behind the page as it scrolls. */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motionAllowed, onMotionChange } from './motion';

gsap.registerPlugin(ScrollTrigger);

/** How far each layer sinks while the Opening leaves the screen, in the Landscape's units. The foreground follows
    the page. In the compact layout, the house's annotation must not come down onto the Character. */
const depth = {
  wide: { mountains: 180, hills: 56 },
  compact: { mountains: 130, hills: 14 },
};

const landscape = document.querySelector<SVGElement>('.landscape')!;
const compact = matchMedia('(width < 960px)');
let motion: gsap.Context | undefined;

/** Measures the Opening as it is now: its height depends on the window. */
function arrange() {
  motion?.revert();
  motion = undefined;
  if (!motionAllowed()) return;
  motion = gsap.context(() => {
    const camera = gsap.timeline({
      defaults: { duration: 1, ease: 'none' },
      scrollTrigger: { trigger: landscape.parentElement, start: 'top top', end: 'bottom top', scrub: true },
    });
    for (const [layer, shift] of Object.entries(compact.matches ? depth.compact : depth.wide)) {
      camera.fromTo(landscape.querySelectorAll(`[data-depth="${layer}"]`), { y: 0 }, { y: shift }, 0);
    }
  });
  // Now, not at the next tick: the layers must not jump back for a moment.
  ScrollTrigger.update();
}

addEventListener('resize', arrange);
onMotionChange(arrange);
document.fonts.ready.then(arrange);
