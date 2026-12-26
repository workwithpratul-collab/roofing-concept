// Before and after: two pictures and one slider. Works with a finger, a mouse and the arrow keys.
import { all, el } from "./dom.js";
import { gsap } from "./motion.js";
import { still } from "../config.js";

export function startCompare() {
  for (const box of all("[data-compare]")) {
    const start = Number(box.dataset.start ?? 50);
    const r = el("input");
    r.type = "range";
    r.min = "0";
    r.max = "100";
    r.value = String(start);
    r.setAttribute("aria-label", "Slide between before and after");
    const line = el("span", "compare-line");
    line.setAttribute("aria-hidden", "true");
    box.append(
      el("span", "compare-tag old", "Before"),
      el("span", "compare-tag new", "After"),
      line,
      r,
    );
    const set = (/** @type {number} */ v) => {
      box.style.setProperty("--x", `${v}%`);
      box.classList.toggle("all-old", v > 88);
      box.classList.toggle("all-new", v < 12);
    };
    r.addEventListener("input", () => set(Number(r.value)));
    set(still ? start : 100);
    if (still) continue;
    const o = new IntersectionObserver(
      (e) => {
        if (!e[0].isIntersecting) return;
        o.disconnect();
        const v = { x: 100 };
        gsap.to(v, {
          x: start,
          duration: 1.5,
          ease: "power3.inOut",
          onUpdate: () => {
            r.value = String(v.x);
            set(v.x);
          },
        });
      },
      { threshold: 0.45 },
    );
    o.observe(box);
  }
}
