// The house on the home page: it opens, a storm comes in over it, and four weak spots can be visited.
import { ROOT, shape, still } from "../config.js";
import spots from "../data/spots.json";
import { all, clamp, need, picture } from "./dom.js";
import { cover, House } from "./house.js";
import { gsap, hold, ScrollTrigger, travel } from "./motion.js";
import { SPOTS } from "../data/words.js";

const smooth = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** Starts the stage. Returns the picture the opening turns over to. */
export function startStage() {
  const root = need("#stage");
  const canvas = /** @type {HTMLCanvasElement} */ (need("#house", root));
  const s = shape();
  const dir = `${ROOT}house/${s}/`;
  const DROP = s === "d" ? 0.235 : 0;
  root.dataset.shape = s;
  /** @type {House|null} */
  let house = null;
  try {
    house = new House(canvas);
  } catch {
    root.classList.add("flat");
  }
  const dry = picture(`${dir}slate.webp`);
  const skyPic = picture(`${dir}sky.webp`);
  if (house) house.focus = s === "d" ? { x: 0.5, y: 1 } : { x: 0.5, y: 0.62 };
  const ready = dry.then((i) => {
    house?.put("a", i);
    house?.set({ drop: DROP });
    root.classList.add("ready");
  });
  ready.then(() =>
    Promise.all([
      picture(`${dir}storm.webp`).then((i) => house?.put("storm", i)),
      picture(`${dir}map.webp`).then((i) => house?.put("map", i)),
    ]),
  );
  /** The first view as one flat picture, for the slates to carry. */
  const scene = Promise.all([dry, skyPic]).then(([h, k]) => {
    const c = document.createElement("canvas");
    c.width = innerWidth;
    c.height = innerHeight;
    const g = /** @type {CanvasRenderingContext2D} */ (c.getContext("2d"));
    const f = cover(k.width, k.height, c.width, c.height);
    g.drawImage(
      k,
      f[0] * k.width,
      f[1] * k.height,
      f[2] * k.width,
      f[3] * k.height,
      0,
      0,
      c.width,
      c.height,
    );
    const q = cover(h.width, h.height, c.width, c.height, house?.focus.x, house?.focus.y);
    const down = (DROP / q[3]) * c.height;
    g.drawImage(
      h,
      q[0] * h.width,
      q[1] * h.height,
      q[2] * h.width,
      q[3] * h.height,
      0,
      down,
      c.width,
      c.height,
    );
    return c;
  });

  // Scrolling: the view tilts down, the headline sinks away, the storm arrives, the spots light up.
  const title = need(".stage-title", root);
  const panel = need(".stage-panel", root);
  const lead = need(".stage-lead", root);
  const rainWords = need(".stage-rain", root);
  const spotWords = need(".stage-spots", root);
  const rings = all(".spot", root);
  const sky2 = need(".sky-storm", root);
  let open = false;
  let struck = false;
  /** One soft flash as the storm settles in. Never more than one, so it is safe for everyone. */
  const bolt = document.createElement("div");
  bolt.className = "bolt";
  bolt.setAttribute("aria-hidden", "true");
  canvas.after(bolt);
  const flash = () => {
    struck = true;
    bolt.animate([{ opacity: 0 }, { opacity: 0.5, offset: 0.12 }, { opacity: 0 }], {
      duration: 900,
      easing: "ease-out",
    });
  };
  /** @param {number} p */
  const show = (p) => {
    const up = smooth(0, 0.2, p);
    house?.set({ drop: DROP * (1 - up), wipe: smooth(0.24, 0.56, p), rain: still ? 0 : 1 });
    // Without WebGL the same two pictures are simply swapped.
    if (!house) {
      canvas.style.backgroundImage = `url(${dir}${p > 0.42 ? "storm" : "slate"}.webp)`;
      canvas.style.translate = `0 ${DROP * (1 - up) * 100}%`;
    }
    title.style.transform = `translateY(${-up * 34}vh)`;
    title.style.opacity = lead.style.opacity = String(1 - smooth(0.08, 0.2, p));
    lead.style.transform = title.style.transform;
    panel.style.opacity = String(1 - smooth(0.02, 0.12, p));
    panel.style.transform = `translateY(${smooth(0, 0.14, p) * 60}px)`;
    panel.inert = p > 0.1;
    sky2.style.opacity = String(smooth(0.4, 0.56, p));
    const words = smooth(0.42, 0.5, p) * (1 - smooth(0.62, 0.67, p));
    rainWords.style.opacity = String(words);
    rainWords.style.transform = `translateY(${(1 - smooth(0.42, 0.52, p)) * 40}px)`;
    if (p > 0.6 && !struck && !still) flash();
    if (p < 0.3) struck = false;
    const on = p > 0.7;
    root.classList.toggle("spotting", on);
    spotWords.inert = !on || open;
    for (const r of rings) r.tabIndex = on && !open ? 0 : -1;
  };
  let at = 0;
  if (s === "d")
    ScrollTrigger.create({
      trigger: root,
      start: "top top",
      end: "bottom bottom",
      onUpdate: (t) => show((at = t.progress)),
    });
  else {
    // On a phone one swipe is enough. The storm then comes in by itself, and leaves if you go back.
    const v = { p: 0 };
    let storm = false;
    ScrollTrigger.create({
      trigger: root,
      start: "top top",
      end: "bottom bottom",
      onUpdate: (t) => {
        const next = t.progress > (storm ? 0.25 : 0.4);
        if (next === storm) return;
        storm = next;
        root.classList.toggle("stormy", storm);
        gsap.to(v, {
          p: storm ? 0.8 : 0,
          duration: still ? 0 : storm ? 2.2 : 0.9,
          ease: storm ? "power1.inOut" : "power2.out",
          overwrite: true,
          onUpdate: () => show((at = v.p)),
        });
      },
    });
  }
  show(0);

  const place = () => {
    const pic = s === "d" ? { w: 16, h: 9 } : { w: 9, h: 16 };
    const at = house?.focus ?? { x: 0.5, y: 0.6 };
    const f = cover(pic.w, pic.h, canvas.clientWidth, canvas.clientHeight, at.x, at.y);
    for (const r of rings) {
      const [x, y] = spots[s][/** @type {keyof typeof spots["d"]} */ (r.dataset.spot)];
      r.style.left = `${clamp((x - f[0]) / f[2], 0.09, 0.91) * 100}%`;
      r.style.top = `${clamp((y - f[1]) / f[3], 0.1, 0.9) * 100}%`;
    }
  };
  ready.then(place);
  addEventListener("resize", () => requestAnimationFrame(place));

  // Visiting a weak spot
  const close = need(".close", root);
  const range = /** @type {HTMLInputElement} */ (need("input", close));
  const film = document.createElement("video");
  film.muted = true;
  film.playsInline = true;
  film.preload = "auto";
  /** @type {HTMLElement|null} */
  let from = null;
  let visit = 0;

  /** @param {string} name */
  async function go(name) {
    const n = SPOTS.findIndex((q) => q.id === name);
    const w = SPOTS[n];
    const me = ++visit;
    const first = !open;
    open = true;
    hold(true);
    root.classList.add("closeup");
    spotWords.inert = true;
    need(".top").classList.add("away");
    need("h3", close).textContent = w.title;
    need(".close-bad", close).textContent = w.bad;
    need(".close-good", close).textContent = w.good;
    need(".close-next span", close).textContent = `Next: ${SPOTS[(n + 1) % SPOTS.length].short}`;
    need(".close-next", close).dataset.spot = SPOTS[(n + 1) % SPOTS.length].id;
    range.setAttribute(
      "aria-label",
      `Slide between the ${w.short} as we find it and as we leave it`,
    );
    root.classList.remove("arrived");
    const pics = Promise.all([
      picture(`${dir}${name}-bad.webp`),
      picture(`${dir}${name}-good.webp`),
    ]);
    if (house && first && !still) {
      house.set({ splitOn: 0 });
      film.src = `${ROOT}dive/${s}-${name}.mp4`;
      const played = await film.play().then(
        () => true,
        () => false,
      );
      if (played)
        await new Promise((ok) => {
          let began = false;
          const step = () => {
            if (me !== visit) return ok(null);
            if (film.readyState >= 2) {
              house?.put("film", film);
              if (!began)
                gsap.to(
                  { v: 0 },
                  {
                    v: 1,
                    duration: 0.16,
                    onUpdate() {
                      house?.set({ film: this.targets()[0].v });
                    },
                  },
                );
              began = true;
            }
            if (film.ended) return ok(null);
            requestAnimationFrame(step);
          };
          step();
        });
    } else if (house && !first) {
      await gsap.to(house.values, { film: 0.0, duration: 0.28, onUpdate: () => house?.set({}) });
    }
    const [bad, good] = await pics;
    if (me !== visit) return;
    if (house) {
      house.put("film", bad);
      house.put("b", good);
      house.set({ splitOn: 1, split: 0 });
      gsap.to(house.values, { film: 1, duration: 0.3, onUpdate: () => house?.set({}) });
    } else {
      /** @type {HTMLImageElement} */ (need(".flat-bad", close)).src = bad.src;
      /** @type {HTMLImageElement} */ (need(".flat-good", close)).src = good.src;
    }
    root.classList.add("arrived");
    close.inert = false;
    need("h3", close).focus({ preventScroll: true });
    // The good work slides halfway in by itself, to show there is something to drag.
    const v = { x: 0 };
    gsap.to(v, {
      x: 46,
      duration: still ? 0 : 1.1,
      delay: 0.25,
      ease: "power3.inOut",
      onUpdate: () => split(v.x),
    });
  }
  /** @param {number} x percent */
  function split(x) {
    range.value = String(x);
    house?.set({ split: x / 100 });
    close.style.setProperty("--x", `${x}%`);
  }
  range.addEventListener("input", () => split(Number(range.value)));
  function leave() {
    if (!open) return;
    visit++;
    open = false;
    film.pause();
    root.classList.remove("closeup", "arrived");
    close.inert = true;
    hold(false);
    if (house)
      gsap.to(house.values, {
        film: 0,
        duration: still ? 0 : 0.6,
        onUpdate: () => house?.set({}),
        onComplete: () => house?.set({ splitOn: 0 }),
      });
    show(at);
    from?.focus({ preventScroll: true });
  }
  for (const r of all("[data-spot]", root))
    r.addEventListener("click", () => {
      if (!open) from = r;
      go(r.dataset.spot ?? "chimney");
    });
  need(".close-back", close).addEventListener("click", leave);
  addEventListener("keydown", (e) => e.key === "Escape" && leave());
  need(".stage-skip", root).addEventListener("click", () => travel(need("#build")));

  return { scene, ready };
}
