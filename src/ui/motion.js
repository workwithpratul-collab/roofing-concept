// Smooth scrolling and scroll-led motion, set up once for a page.
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { still } from "../config.js";

gsap.registerPlugin(ScrollTrigger);
gsap.defaults({ ease: "power3.out", duration: 0.9 });

/** @type {Lenis|null} */
let lenis = null;
export function startMotion() {
  if (still) return;
  lenis = new Lenis({ lerp: 0.12, anchors: false });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((s) => lenis?.raf(s * 1000));
  gsap.ticker.lagSmoothing(0);
}
/** @param {number|HTMLElement} to */
export function travel(to, seconds = 1.1) {
  if (lenis) lenis.scrollTo(to, { duration: seconds, force: true });
  else if (typeof to === "number") scrollTo(0, to);
  else to.scrollIntoView();
}
/** Holds the page still while something fills the screen. @param {boolean} held */
export function hold(held) {
  if (held) lenis?.stop();
  else lenis?.start();
  document.documentElement.classList.toggle("held", held);
}
export { gsap, ScrollTrigger };
