// How a roof is built, layer by layer. On a wide screen the page's own scrolling lays the roof.
// On a phone nothing is tied to scrolling: each tap or swipe lays the next layer in under two seconds.
import { ROOT, still } from "../config.js";
import { STEPS } from "../data/words.js";
import { clamp, el, near, need } from "./dom.js";
import { tick } from "./feel.js";
import { gsap, ScrollTrigger, travel } from "./motion.js";

const LAST = 7;
const FILMS = {
  wide: { dir: "l", frames: 160 },
  tap: { dir: "p", frames: 133 },
};

/** @param {HTMLElement} root */
export function startBuild(root) {
  const mode = matchMedia("(max-width: 60rem)").matches ? "tap" : "wide";
  root.dataset.mode = mode;
  const { dir, frames: count } = FILMS[mode];
  const canvas = /** @type {HTMLCanvasElement} */ (need("canvas", root));
  const g = /** @type {CanvasRenderingContext2D} */ (canvas.getContext("2d"));
  const list = need(".build-steps", root);
  const range = /** @type {HTMLInputElement} */ (need(".build-range", root));
  /** @type {(ImageBitmap|undefined)[]} */
  const frames = new Array(count);
  let want = 0;
  let shown = -1;

  const items = STEPS.map((s, i) => {
    const li = el("li");
    const b = el("button");
    b.type = "button";
    b.append(el("strong", "", s.title), el("span", "", s.text));
    li.append(b);
    list.append(li);
    b.addEventListener("click", () => to(i));
    return li;
  });

  const draw = () => {
    // The nearest picture that has arrived.
    let best = -1;
    for (let d = 0; d < count && best < 0; d++)
      best = frames[want - d] ? want - d : frames[want + d] ? want + d : -1;
    if (best < 0 || best === shown) return;
    const f = /** @type {ImageBitmap} */ (frames[best]);
    if (canvas.width !== f.width) {
      canvas.width = f.width;
      canvas.height = f.height;
    }
    g.drawImage(f, 0, 0);
    shown = best;
  };
  /** @param {number} now */
  const mark = (now) =>
    items.forEach((li, i) => {
      li.classList.toggle("on", i === now);
      li.classList.toggle("done", i < now);
    });
  /** @param {number} p */
  const film = (p) => {
    want = Math.round(clamp(p) * (count - 1));
    draw();
  };

  const to = mode === "wide" ? byScroll() : byTap();

  function byScroll() {
    /** @param {number} p */
    const show = (p) => {
      film(p);
      const t = p * LAST;
      let now = 0;
      STEPS.forEach((_, i) => i > 0 && t > STEPS[i - 1].t + 0.05 && (now = i));
      mark(now);
      range.value = String(Math.round(p * 100));
    };
    const trigger = ScrollTrigger.create({
      trigger: root,
      start: "top top",
      end: "bottom bottom",
      onUpdate: (s) => show(clamp((s.progress - 0.03) / 0.9)),
    });
    const spot = (/** @type {number} */ p) =>
      trigger.start + (trigger.end - trigger.start) * (0.03 + p * 0.9);
    range.addEventListener("input", () => travel(spot(Number(range.value) / 100), 0.2));
    show(0);
    return (/** @type {number} */ i) => travel(spot((i === 0 ? 0.01 : STEPS[i].t) / LAST), 1.4);
  }

  function byTap() {
    const v = { t: 0 };
    let now = 0;
    range.remove();
    // The picture can be swiped, so it says so: two arrows, a few words and one small push sideways.
    const pic = el("div", "build-pic");
    canvas.before(pic);
    pic.append(canvas);
    const arrows = [-1, 1].map((by) => {
      const b = el("button", `build-arrow ${by < 0 ? "left" : "right"}`);
      b.type = "button";
      b.setAttribute("aria-label", by < 0 ? "Layer before" : "Next layer");
      b.addEventListener("click", () => {
        used();
        tick();
        go(now + by);
      });
      pic.append(b);
      return b;
    });
    const hint = el("p", "build-hint", "Swipe sideways to lay the next layer");
    pic.append(hint);
    const used = () => pic.classList.add("used");
    const acts = el("div", "build-acts");
    const back = el("button", "line-link", "Back");
    const next = el("button", "slate-button");
    back.type = next.type = "button";
    const label = el("span");
    next.append(label);
    acts.append(next, back);
    need(".build-words", root).append(acts);
    list.setAttribute("aria-live", "polite");
    for (const li of items) need("button", li).tabIndex = -1;
    const bar = el("div", "build-bar");
    bar.setAttribute("role", "group");
    bar.setAttribute("aria-label", "Layers");
    const dots = STEPS.map((s, i) => {
      const b = el("button");
      b.type = "button";
      b.setAttribute("aria-label", s.title);
      b.addEventListener("click", () => go(i));
      bar.append(b);
      return b;
    });
    need(".build-words", root).append(bar);

    /** @param {number} i */
    const go = (i) => {
      now = Math.min(STEPS.length - 1, Math.max(0, i));
      mark(now);
      dots.forEach((b, n) => {
        b.classList.toggle("done", n <= now);
        b.setAttribute("aria-current", n === now ? "step" : "false");
      });
      const last = now === STEPS.length - 1;
      label.textContent = last ? "Watch it again" : `Next: ${STEPS[now + 1].title.toLowerCase()}`;
      back.style.visibility = arrows[0].style.visibility = now ? "visible" : "hidden";
      arrows[1].style.visibility = last ? "hidden" : "visible";
      const goal = STEPS[now].t;
      const far = Math.abs(goal - v.t);
      gsap.to(v, {
        t: goal,
        duration: still ? 0 : clamp(far * 1.15, 0.5, 2.6),
        ease: far > 2 ? "power1.inOut" : "power2.inOut",
        overwrite: true,
        onUpdate: () => film(v.t / LAST),
      });
    };
    next.addEventListener("click", () => {
      tick();
      go(now === STEPS.length - 1 ? 0 : now + 1);
    });
    back.addEventListener("click", () => go(now - 1));
    // A sideways swipe on the picture does the same as the buttons.
    let x0 = 0;
    let y0 = 0;
    canvas.addEventListener("pointerdown", (e) => ([x0, y0] = [e.clientX, e.clientY]));
    canvas.addEventListener("pointerup", (e) => {
      const dx = e.clientX - x0;
      if (Math.abs(dx) > 34 && Math.abs(dx) > Math.abs(e.clientY - y0)) {
        used();
        go(now + (dx < 0 ? 1 : -1));
      } else if (Math.abs(dx) < 8 && Math.abs(e.clientY - y0) < 8) go(now + 1);
    });
    go(0);
    // The first layer lays itself when the picture comes into view, to show that it moves.
    if (!still) {
      const seen = new IntersectionObserver(
        ([e]) => {
          if (!e.isIntersecting) return;
          seen.disconnect();
          setTimeout(() => now === 0 && go(1), 500);
          setTimeout(() => pic.classList.add("nudge"), 1900);
        },
        { threshold: 0.7 },
      );
      seen.observe(canvas);
    }
    return go;
  }

  near(
    root,
    async () => {
      /** @type {number[]} */
      const order = [];
      for (const step of [16, 8, 4, 2, 1])
        for (let i = 0; i < count; i += step) if (!order.includes(i)) order.push(i);
      const load = async () => {
        for (let i = order.shift(); i !== undefined; i = order.shift()) {
          try {
            const r = await fetch(`${ROOT}build/${dir}/${String(i).padStart(3, "0")}.webp`);
            if (r.ok) frames[i] = await createImageBitmap(await r.blob());
            if (Math.abs(i - want) < 17) {
              shown = -1;
              draw();
            }
          } catch {
            // One missing picture is covered by its neighbour.
          }
        }
      };
      await Promise.all([load(), load(), load(), load(), load(), load()]);
    },
    "1200px",
  );
}
