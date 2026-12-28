// Choosing a roof: the new one is laid over the old, course by course, from the eave to the ridge.
import { ROOT, shape, still } from "../config.js";
import { ROOFS } from "../data/words.js";
import { dollars, HOUSES, quick } from "../domain/estimate.js";
import { el, near, need, picture } from "./dom.js";
import { House } from "./house.js";
import { roll, tick } from "./feel.js";
import { gsap } from "./motion.js";

/** @param {HTMLElement} root */
export function startRoofs(root) {
  const canvas = /** @type {HTMLCanvasElement} */ (need("canvas", root));
  const names = need(".roofs-names", root);
  const link = /** @type {HTMLAnchorElement} */ (need(".roofs-link", root));
  const s = shape();
  const dir = `${ROOT}house/${s}/`;
  /** @type {House|null} */
  let house = null;
  let now = "slate";
  let turn = 0;

  /** @type {keyof typeof HOUSES} */
  let size = "medium";
  const total = () => {
    const r = quick(size, /** @type {import("../domain/estimate.js").Material} */ (now));
    roll(need(".roofs-total", root), `${dollars(r.low)} to ${dollars(r.high)}`);
  };
  for (const [id, h] of Object.entries(HOUSES)) {
    const l = el("label");
    const i = el("input");
    i.type = "radio";
    i.name = "size";
    i.value = id;
    i.checked = id === size;
    l.append(i, el("span", "", h.name));
    need(".roofs-size div", root).append(l);
    i.addEventListener("change", () => {
      size = /** @type {keyof typeof HOUSES} */ (id);
      total();
    });
  }

  const facts = (/** @type {string} */ id) => {
    const r = ROOFS.find((x) => x.id === id) ?? ROOFS[0];
    need(".roofs-line", root).textContent = r.line;
    need(".roofs-years", root).textContent = r.years;
    total();
    need(".roofs-weight", root).textContent = r.weight;
    link.href = `${ROOT}cost/#${r.id}`;
  };
  /** @param {string} id */
  async function lay(id) {
    if (id === now) return;
    const me = ++turn;
    now = id;
    tick();
    facts(id);
    const next = await picture(`${dir}${id}-full.webp`);
    if (me !== turn || !house) {
      if (me === turn) need("img", root).setAttribute("src", next.src);
      return;
    }
    house.put("b", next);
    const v = { x: 0 };
    await gsap.to(v, {
      x: 1,
      duration: still ? 0 : 2.1,
      ease: "power1.inOut",
      onUpdate: () => house?.set({ lay: Math.min(0.999, v.x) }),
    });
    if (me !== turn) return;
    house.put("a", next);
    house.set({ lay: 0 });
  }
  for (const r of ROOFS) {
    const l = el("label");
    const i = el("input");
    i.type = "radio";
    i.name = "roof";
    i.value = r.id;
    i.checked = r.id === now;
    l.append(i, el("span", "", r.name));
    names.append(l);
    i.addEventListener("change", () => lay(r.id));
  }
  facts(now);
  near(
    root,
    async () => {
      const [a, map] = await Promise.all([
        picture(`${dir}slate-full.webp`),
        picture(`${dir}map.webp`),
      ]);
      try {
        house = new House(canvas);
        house.focus = { x: 0.62, y: s === "d" ? 0.7 : 0.9 };
        house.put("a", a);
        house.put("map", map);
      } catch {
        const i = el("img", "roofs-flat");
        i.alt = "";
        i.src = a.src;
        canvas.replaceWith(i);
      }
      root.classList.add("ready");
    },
    "900px",
  );
}
