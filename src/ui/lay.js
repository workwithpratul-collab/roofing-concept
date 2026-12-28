// The materials page: one roof that stays still. Each material is laid over the last one, from the eave up.
// Every picture has the same camera, so only the roof seems to change.
import { ROOT, still } from "../config.js";
import { all, clamp, el, need, picture } from "./dom.js";
import { tick } from "./feel.js";
import { gsap, ScrollTrigger, travel } from "./motion.js";

/** How each roof goes on. Width and height are shares of the picture's width.
 * @type {Record<string,{w:number,h:number,lean:number,strips?:boolean}>} */
const KIND = {
  slate: { w: 0.052, h: 0.036, lean: 0.13 },
  seam: { w: 0.066, h: 0, lean: 0.56, strips: true },
  cedar: { w: 0.034, h: 0.044, lean: 0.13 },
  shingle: { w: 0.094, h: 0.036, lean: 0.13 },
};
/** The same small numbers every time, so a course looks the same on the way back. @param {number} n */
const odd = (n) => {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
};
const ease = (/** @type {number} */ t) => 1 - (1 - clamp(t)) ** 3;

/** @param {HTMLElement} root */
export function startLay(root) {
  const parts = all(".mat", root);
  const names = parts.map((p) => p.id);
  const small = matchMedia("(max-width: 60rem)").matches;
  const stage = el("div", "lay");
  const canvas = el("canvas");
  canvas.setAttribute("role", "img");
  const g = /** @type {CanvasRenderingContext2D} */ (canvas.getContext("2d"));
  const mask = document.createElement("canvas");
  const m = /** @type {CanvasRenderingContext2D} */ (mask.getContext("2d"));
  const tabs = el("div", "lay-names");
  tabs.setAttribute("role", "group");
  tabs.setAttribute("aria-label", "Materials");
  stage.append(canvas, tabs);
  root.prepend(stage);
  root.classList.add("laid");
  /** @type {(HTMLImageElement|undefined)[]} */
  const pics = [];
  /** How much of each material is on the roof, 0 to 1. */
  const on = names.map(() => 0);
  let at = -1;

  /** Paints the finished part of one material into the mask. @param {number} n @param {number} p @param {number} drop */
  const tiles = (n, p, drop) => {
    const k = KIND[names[n]];
    const { width: W, height: H } = mask;
    m.clearRect(0, 0, W, H);
    m.fillStyle = "#000";
    const h = k.strips ? H * 1.6 : k.h * W;
    const w = k.w * W;
    m.save();
    m.translate(W / 2, H / 2);
    m.rotate(k.lean);
    const far = Math.hypot(W, H) / 2;
    if (k.strips) {
      // Metal comes in long sheets, side by side.
      const count = Math.ceil((far * 2) / w);
      for (let i = 0; i < count; i++) {
        const t = ease((p * 1.35 - (i / count) * 1.0) / 0.35);
        if (t <= 0) continue;
        m.globalAlpha = clamp(t * 1.6);
        m.fillRect(-far + i * w, -far - (1 - t) * far * 0.5 + drop, w + 0.8, far * 2);
      }
    } else {
      const rows = Math.ceil((far * 2) / h);
      for (let r = 0; r < rows; r++) {
        const y = far - (r + 1) * h;
        if (y > H * 0.72 || y < -H * 0.78) continue;
        const up = (far - y - far * 0.05) / (far * 1.95);
        for (let c = -1; c * w < far * 2; c++) {
          const wait = up * 0.74 + odd(r * 91 + c) * 0.11;
          const t = ease((p - wait) / 0.15);
          if (t <= 0) continue;
          m.globalAlpha = clamp(t * 2);
          m.fillRect(-far + (c + (r % 2) / 2) * w, y - (1 - t) * h * 1.3 + drop, w + 0.7, h + 0.7);
        }
      }
    }
    m.restore();
  };
  const cover = (/** @type {HTMLImageElement} */ i, /** @type {CanvasRenderingContext2D} */ to) => {
    const { width: W, height: H } = canvas;
    const k = Math.max(W / i.naturalWidth, H / i.naturalHeight);
    const [w, h] = [i.naturalWidth * k, i.naturalHeight * k];
    to.drawImage(i, (W - w) * 0.42, (H - h) * 0.5, w, h);
  };
  const draw = () => {
    const { width: W, height: H } = canvas;
    g.clearRect(0, 0, W, H);
    // Everything below the last finished layer is covered, so it is not drawn.
    let from = 0;
    on.forEach((v, n) => v >= 1 && pics[n] && (from = n));
    for (let n = from; n < names.length; n++) {
      const [pic, v] = [pics[n], on[n]];
      if (!pic || v <= 0) continue;
      if (v >= 1) {
        cover(pic, g);
        continue;
      }
      if (n) {
        // A thin shadow under the edge of the new course.
        tiles(n, v, W * 0.004);
        g.globalAlpha = 0.34;
        g.drawImage(mask, 0, 0);
        g.globalAlpha = 1;
      }
      tiles(n, v, 0);
      m.globalCompositeOperation = "source-in";
      cover(pic, m);
      m.globalCompositeOperation = "source-over";
      g.drawImage(mask, 0, 0);
    }
  };
  const size = () => {
    const d = Math.min(devicePixelRatio || 1, 1.5);
    const [w, h] = [canvas.clientWidth * d, canvas.clientHeight * d].map(Math.round);
    if (!w || !h || (canvas.width === w && canvas.height === h)) return;
    canvas.width = mask.width = w;
    canvas.height = mask.height = h;
    draw();
  };
  new ResizeObserver(size).observe(canvas);

  const buttons = parts.map((p, i) => {
    const b = el("button", "", need("h2", p).textContent?.replace("Architectural s", "S") ?? "");
    b.type = "button";
    b.addEventListener("click", () => {
      tick();
      travel(top(i), 1.1);
    });
    tabs.append(b);
    return b;
  });
  /** Where to scroll so that a material is laid and its words are in view. @param {number} i */
  const top = (i) =>
    parts[i].getBoundingClientRect().top + scrollY - (small ? stage.offsetHeight + 16 : 0);
  /** @param {number} i */
  const say = (i) => {
    if (i === at) return;
    at = i;
    buttons.forEach((b, n) => b.setAttribute("aria-pressed", String(n === i)));
    parts.forEach((p, n) => p.classList.toggle("on", n === i));
    canvas.setAttribute(
      "aria-label",
      `The same roof in ${need("h2", parts[i]).textContent?.toLowerCase()}, in evening sun`,
    );
  };
  /** Lays or lifts one material by itself. @param {number} n @param {number} v @param {number} [s] */
  const go = (n, v, s = 1.5) =>
    gsap.to(on, {
      [n]: v,
      duration: still ? 0 : s,
      ease: "none",
      overwrite: "auto",
      onUpdate: draw,
    });

  const load = async (/** @type {number} */ n) => {
    pics[n] = await picture(`${ROOT}mat/${names[n]}${small ? "-m" : ""}.webp`);
    draw();
  };
  load(0).then(() => go(0, 1, 1.9));
  Promise.all([1, 2, 3].map(load)).catch(() => {});
  say(0);

  parts.forEach((p, i) => {
    if (!i) return;
    if (small || still)
      // On a phone a layer is never tied to the finger: it lays itself when its words arrive.
      ScrollTrigger.create({
        trigger: p,
        start: "top 78%",
        onEnter: () => (go(i, 1, 1.3), say(i)),
        onLeaveBack: () => (go(i, 0, 0.8), say(i - 1)),
      });
    else
      ScrollTrigger.create({
        trigger: p,
        start: "top 96%",
        end: "top 18%",
        onUpdate: (t) => {
          on[i] = t.progress;
          draw();
          say(t.progress > 0.55 ? i : i - 1);
        },
        onRefresh: (t) => {
          on[i] = t.progress;
          if (t.progress > 0.55) say(i);
          draw();
        },
      });
  });
}
