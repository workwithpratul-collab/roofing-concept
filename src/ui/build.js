// The build film: scroll lays the roof, from rafters to slate. Pictures load coarse first, then fill in.
import { ROOT } from "../config.js";
import { STEPS } from "../data/words.js";
import { clamp, el, near, need } from "./dom.js";
import { ScrollTrigger, travel } from "./motion.js";

const FRAMES = 160;
const LAST = 7;

/** @param {HTMLElement} root */
export function startBuild(root) {
  const canvas = /** @type {HTMLCanvasElement} */ (need("canvas", root));
  const g = /** @type {CanvasRenderingContext2D} */ (canvas.getContext("2d"));
  const list = need(".build-steps", root);
  const range = /** @type {HTMLInputElement} */ (need(".build-range", root));
  const small = innerWidth < 800;
  const jump = small ? 2 : 1;
  const count = Math.floor((FRAMES - 1) / jump) + 1;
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
    b.addEventListener("click", () => to((i === 0 ? 0.01 : s.t) / LAST));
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
  /** @param {number} p */
  const show = (p) => {
    want = Math.round(clamp(p) * (count - 1));
    draw();
    const t = p * LAST;
    let now = 0;
    STEPS.forEach((s, i) => i > 0 && t > STEPS[i - 1].t + 0.05 && (now = i));
    items.forEach((li, i) => {
      li.classList.toggle("on", i === now);
      li.classList.toggle("done", i < now);
    });
    range.value = String(Math.round(p * 100));
  };
  const trigger = ScrollTrigger.create({
    trigger: root,
    start: "top top",
    end: "bottom bottom",
    onUpdate: (s) => show(clamp((s.progress - 0.03) / 0.9)),
  });
  /** @param {number} p */
  const to = (p) => travel(trigger.start + (trigger.end - trigger.start) * (0.03 + p * 0.9), 1.4);
  range.addEventListener("input", () => {
    const p = Number(range.value) / 100;
    travel(trigger.start + (trigger.end - trigger.start) * (0.03 + p * 0.9), 0.2);
  });
  show(0);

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
            const r = await fetch(
              `${ROOT}build/${small ? "s" : "l"}/${String(i * jump).padStart(3, "0")}.webp`,
            );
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
