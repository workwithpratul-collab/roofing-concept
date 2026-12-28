// The service map: hills as contour lines, and a chalk line snapped from the yard to each town.
import { findTown, REACH, TOWNS } from "../domain/areas.js";
import { all, el, need } from "./dom.js";
import { gsap } from "./motion.js";
import { still } from "../config.js";

const NS = "http://www.w3.org/2000/svg";
/** @param {string} tag @param {Record<string,string|number>} at */
const svg = (tag, at) => {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(at)) n.setAttribute(k, String(v));
  return n;
};

export function startMap() {
  const root = need(".map svg");
  const names = need(".map-towns");
  const out = need(".areas-out");
  const input = /** @type {HTMLInputElement} */ (need("#town"));
  const yard = TOWNS[0];

  // Contours: rings around a few hilltops, each ring pushed about by slow waves.
  const hills = [
    [620, 250, 9, 2.1],
    [160, 830, 6, 5.2],
    [860, 640, 7, 1.3],
    [230, 220, 6, 3.9],
  ];
  for (const [x, y, n, seed] of hills)
    for (let i = 1; i <= n; i++) {
      let d = "";
      for (let a = 0; a <= 72; a++) {
        const t = (a / 72) * Math.PI * 2;
        const r =
          i *
          34 *
          (1 +
            0.16 * Math.sin(t * 2 + seed) +
            0.1 * Math.sin(t * 3 + seed * 2 + i * 0.12) +
            0.04 * Math.sin(t * 7 + seed + i * 0.3));
        d += `${a ? "L" : "M"}${(x + Math.cos(t) * r * 1.15).toFixed(1)} ${(y + Math.sin(t) * r * 0.9).toFixed(1)}`;
      }
      root.append(svg("path", { d: `${d}Z`, class: "m-hill" }));
    }
  root.append(
    svg("path", {
      d: "M-20 700C160 660 250 600 380 610S520 520 600 560 760 480 1020 520",
      class: "m-river",
    }),
  );
  root.append(svg("circle", { cx: yard.x * 10, cy: yard.y * 10, r: 440, class: "m-reach" }));
  const lines = TOWNS.slice(1).map((t) => {
    const p = svg("path", {
      d: `M${yard.x * 10} ${yard.y * 10}L${t.x * 10} ${t.y * 10}`,
      class: "m-line",
      pathLength: 1,
    });
    root.append(p);
    return p;
  });

  /** @param {typeof TOWNS[number]} t */
  const pick = (t) => {
    need("h2", out).textContent = t.name;
    need("p", out).textContent = `${t.miles ? `${t.miles} miles from our yard. ` : ""}${t.roofs}`;
    all("button", names).forEach((b, i) => b.setAttribute("aria-pressed", String(TOWNS[i] === t)));
    lines.forEach((l, i) => {
      const on = TOWNS[i + 1] === t;
      l.classList.toggle("on", on);
      if (!on || still) return;
      // The string is pulled straight, lifted, and let go.
      const [x1, y1, x2, y2] = [yard.x * 10, yard.y * 10, t.x * 10, t.y * 10];
      const v = { k: 60 };
      const bow = () => {
        const [mx, my] = [(x1 + x2) / 2, (y1 + y2) / 2];
        const len = Math.hypot(x2 - x1, y2 - y1);
        l.setAttribute(
          "d",
          `M${x1} ${y1}Q${mx - ((y2 - y1) / len) * v.k} ${my + ((x2 - x1) / len) * v.k} ${x2} ${y2}`,
        );
      };
      gsap.killTweensOf(v);
      gsap.to(v, { k: 0, duration: 0.95, ease: "elastic.out(1.1, 0.13)", onUpdate: bow });
    });
  };
  for (const t of TOWNS) {
    const b = el("button", t === yard ? "yard" : "");
    b.type = "button";
    b.dataset.town = t.name;
    b.style.left = `${t.x}%`;
    b.style.top = `${t.y}%`;
    if (t.x > 70) b.classList.add("left");
    b.append(el("span", "", t.name));
    b.addEventListener("click", () => {
      input.value = t.name;
      pick(t);
    });
    names.append(b);
    const o = el("option");
    o.value = t.name;
    need("#towns").append(o);
  }
  input.addEventListener("input", () => {
    const t = findTown(input.value);
    if (t) return pick(t);
    if (input.value.trim().length < 4) return;
    need("h2", out).textContent = "Not on our map yet";
    need("p", out).textContent =
      `If you are within ${REACH} miles of Alder Falls, call us anyway. If not, we will tell you who we would call.`;
    lines.forEach((l) => l.classList.remove("on"));
  });
  need("form").addEventListener("submit", (e) => e.preventDefault());
  pick(TOWNS[2]);
}
