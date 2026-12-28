// Standing on the roof: one view all the way round, found and left.
import { ROOT, still } from "../config.js";
import { SPOTS } from "../data/words.js";
import { Around } from "./around.js";
import { all, el, near, need } from "./dom.js";
import { tick } from "./feel.js";
import { gsap } from "./motion.js";
import pins from "../data/top.json";

/** @param {HTMLElement} root */
export function startTop(root) {
  const box = need(".top-view", root);
  const call = need(".top-call-out", root);
  const card = need(".top-card", root);
  const line = need(".top-line path", root);
  const lens = need(".lens", root);
  const [lensBad, lensGood] = /** @type {HTMLImageElement[]} */ (all("img", lens));
  near(
    root,
    async () => {
      const view = new Around(box, {
        yaw: 212,
        pitch: -31,
        low: -62,
        high: 35,
        label:
          "The view from the ridge of the roof, with the chimney, the garden and the autumn trees",
      });
      await view.show("top/bad");
      root.classList.add("ready");
      let good = false;
      /** @type {string|null} */
      let on = null;
      const say = () => {
        const w = SPOTS.find((q) => q.id === on);
        call.hidden = !w;
        root.classList.toggle("calling", !!w);
        if (!w) return;
        need("h3", card).textContent = w.title;
        need("p", card).textContent = good ? w.good : w.bad;
      };
      let asked = false;
      /** @type {(()=>void)|null} */
      let first = null;
      for (const w of SPOTS) {
        const at = pins[/** @type {keyof typeof pins} */ (w.id)];
        if (!at) continue;
        const b = el("button", "top-pin");
        b.type = "button";
        const ns = "http://www.w3.org/2000/svg";
        const svg = document.createElementNS(ns, "svg");
        svg.setAttribute("viewBox", "0 0 60 60");
        svg.setAttribute("aria-hidden", "true");
        const path = document.createElementNS(ns, "path");
        path.setAttribute("pathLength", "1");
        path.setAttribute("class", "bad");
        path.setAttribute("d", "M31 5C15 4 5 16 6 31s13 25 27 23 23-14 21-27S44 6 27 7");
        // Green chalk, in another hand's stroke, and a tick: this one is done.
        const fine = document.createElementNS(ns, "path");
        fine.setAttribute("class", "good");
        fine.setAttribute("pathLength", "1");
        fine.setAttribute("d", "M27 6C12 9 4 20 7 34s16 22 29 20 21-15 18-28S39 3 24 8");
        const done = document.createElementNS(ns, "path");
        done.setAttribute("class", "good done");
        done.setAttribute("pathLength", "1");
        done.setAttribute("d", "M43 10l6 7L63-3");
        svg.append(path, fine, done);
        b.append(
          svg,
          el(
            "span",
            "",
            w.title.replace("The ", "").replace(/^./, (c) => c.toUpperCase()),
          ),
        );
        const pick = (/** @type {boolean} */ byHand) => {
          on = on === w.id ? null : w.id;
          all(".top-pin", box).forEach((q) => q.classList.toggle("on", q === b && on !== null));
          b.setAttribute("aria-expanded", String(on === w.id));
          if (on) {
            lensBad.src = `${ROOT}lens/${w.id}-bad.webp`;
            lensGood.src = `${ROOT}lens/${w.id}-good.webp`;
            // The spot is brought to the open side of the picture, away from the close view.
            const wide = box.clientWidth > 740;
            view.turn(at[0] - (wide ? 14 : 5), at[1] + (wide ? 6 : -5));
          }
          if (byHand) tick();
          say();
          view.draw();
        };
        b.setAttribute("aria-expanded", "false");
        b.addEventListener("click", () => {
          asked = true;
          pick(true);
        });
        if (w.id === "chimney") first = () => pick(false);
        box.append(b);
        view.pin(at[0], at[1], b);
      }
      // A chalk line runs from the ring to the close view, wherever the picture is turned.
      view.ondraw = () => {
        const n = on && need(".top-pin.on", box);
        if (!n || n.classList.contains("away") || call.hidden) return line.setAttribute("d", "");
        const [o, a, z] = [box, n, lens].map((q) => q.getBoundingClientRect());
        const r = z.width / 2;
        const [x1, y1] = [a.x + a.width / 2 - o.x, a.y + a.height / 2 - o.y];
        const [x2, y2] = [z.x + r - o.x, z.y + r - o.y];
        const far = Math.hypot(x2 - x1, y2 - y1);
        const near = a.width * 0.42;
        if (far < r + near + 8) return line.setAttribute("d", "");
        const [dx, dy] = [(x2 - x1) / far, (y2 - y1) / far];
        const [ax, ay] = [x1 + dx * near, y1 + dy * near];
        const [bx, by] = [x2 - dx * (r + 3), y2 - dy * (r + 3)];
        // A hand never draws quite straight.
        const bow = far * 0.05;
        line.setAttribute(
          "d",
          `M${ax.toFixed(1)} ${ay.toFixed(1)}Q${((ax + bx) / 2 - dy * bow).toFixed(1)} ${((ay + by) / 2 + dx * bow).toFixed(1)} ${bx.toFixed(1)} ${by.toFixed(1)}`,
        );
      };
      // The first one opens by itself, to show what the rings are for.
      const seen = new IntersectionObserver(
        ([e]) => {
          if (!e.isIntersecting) return;
          seen.disconnect();
          setTimeout(() => !asked && !on && !box.classList.contains("used") && first?.(), 1400);
        },
        { threshold: 0.6 },
      );
      seen.observe(box);
      /** @type {Promise<void>|null} */
      let loaded = null;
      const load = () => (loaded ??= view.show("top/good", 1));
      for (const b of /** @type {HTMLButtonElement[]} */ (all("[data-state]", root)))
        b.addEventListener("click", async () => {
          const next = b.dataset.state === "good";
          if (next === good) return;
          good = next;
          asked = true;
          root.classList.toggle("fixed", good);
          all("[data-state]", root).forEach((q) => q.setAttribute("aria-pressed", String(q === b)));
          tick();
          if (view.gl) await load();
          else view.show(good ? "top/good" : "top/bad");
          say();
          gsap.to(view, {
            mix: good ? 1 : 0,
            duration: still ? 0 : 0.8,
            ease: "power2.inOut",
            onUpdate: () => view.draw(),
          });
        });
    },
    "700px",
  );
}
