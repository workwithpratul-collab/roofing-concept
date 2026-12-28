// Small answers to small actions: numbers that roll, and a tick you can feel on phones that allow it.
import { still } from "../config.js";

/** @type {WeakMap<HTMLElement, number>} when each number last changed */
const last = new WeakMap();

/** Writes a new number. Only the digits that changed move, up when it grows and down when it shrinks.
 * The text itself is always complete, so screen readers and copying work. @param {HTMLElement} box @param {string} text */
export function roll(box, text) {
  const old = box.textContent ?? "";
  if (old === text) return;
  // While a slider is being dragged the numbers simply change: rolling them would leave gaps.
  const now = performance.now();
  const rush = now - (last.get(box) ?? -1e4) < 180;
  last.set(box, now);
  const size = (/** @type {string} */ t) => Number(t.replace(/\D/g, "") || 0);
  const up = size(text) >= size(old) ? 1 : -1;
  const same = old.length === text.length && box.childElementCount === [...text].length;
  const spans = same
    ? /** @type {HTMLElement[]} */ ([...box.children])
    : [...text].map((c) => {
        const s = document.createElement("span");
        s.className = "rolls";
        s.textContent = c;
        return s;
      });
  if (!same) box.replaceChildren(...spans);
  [...text].forEach((c, i) => {
    const s = spans[i];
    if (same && s.textContent === c) return;
    s.textContent = c;
    s.getAnimations().forEach((a) => a.cancel());
    if (still || rush || !old || !/\d/.test(c)) return;
    s.animate(
      [
        { transform: `translateY(${up * 55}%)`, opacity: 0 },
        { transform: "none", opacity: 1 },
      ],
      {
        duration: 320,
        delay: (text.length - i) * 12,
        easing: "cubic-bezier(.22,1,.36,1)",
        fill: "backwards",
      },
    );
  });
}
/** @param {number} [ms] */
export const tick = (ms = 8) => {
  if (!still) navigator.vibrate?.(ms);
};
