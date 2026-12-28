// Standing on the roof: one view all the way round, found and left.
import { still } from "../config.js";
import { SPOTS } from "../data/words.js";
import { Around } from "./around.js";
import { all, el, near, need } from "./dom.js";
import { tick } from "./feel.js";
import { gsap } from "./motion.js";
import pins from "../data/top.json";

/** @param {HTMLElement} root */
export function startTop(root) {
  const box = need(".top-view", root);
  const card = need(".top-card", root);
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
        card.hidden = !w;
        if (!w) return;
        need("h3", card).textContent = w.title;
        need("p", card).textContent = good ? w.good : w.bad;
      };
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
        path.setAttribute("d", "M31 5C15 4 5 16 6 31s13 25 27 23 23-14 21-27S44 6 27 7");
        svg.append(path);
        b.append(
          svg,
          el(
            "span",
            "",
            w.title.replace("The ", "").replace(/^./, (c) => c.toUpperCase()),
          ),
        );
        b.addEventListener("click", () => {
          on = on === w.id ? null : w.id;
          all(".top-pin", box).forEach((q) => q.classList.toggle("on", q === b && on !== null));
          view.turn(at[0], at[1]);
          tick();
          say();
        });
        box.append(b);
        view.pin(at[0], at[1], b);
      }
      /** @type {Promise<void>|null} */
      let loaded = null;
      const load = () => (loaded ??= view.show("top/good", 1));
      for (const b of /** @type {HTMLButtonElement[]} */ (all("[data-state]", root)))
        b.addEventListener("click", async () => {
          const next = b.dataset.state === "good";
          if (next === good) return;
          good = next;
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
