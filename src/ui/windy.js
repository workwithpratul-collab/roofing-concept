// The wind dial: rain leans, leaves fly, and past 47 mph so do slates.
import { ROOT, still } from "../config.js";
import { windAt } from "../domain/wind.js";
import { clamp, need, picture } from "./dom.js";
import { House } from "./house.js";

/** @param {HTMLElement} root */
export function startWind(root) {
  const dial = /** @type {HTMLInputElement} */ (need("input", root));
  const [scene, air] = /** @type {HTMLCanvasElement[]} */ ([...root.querySelectorAll("canvas")]);
  const g = /** @type {CanvasRenderingContext2D} */ (air.getContext("2d"));
  let mph = Number(dial.value);
  /** @type {House|null} */
  let house = null;
  picture(`${ROOT}page/low.webp`).then((pic) => {
    try {
      house = new House(scene);
      house.focus = { x: 0.6, y: 0.75 };
      house.put("storm", pic);
      house.put("a", pic);
      weather();
    } catch {
      root.style.backgroundImage = `url(${pic.src})`;
    }
    root.classList.add("ready");
  });
  const weather = () => house?.set({ wipe: 1, rain: still ? 0 : 0.35 + mph / 55, lean: mph / 95 });

  const show = () => {
    mph = Number(dial.value);
    const w = windAt(mph);
    need(".wind-mph span", root).textContent = String(mph);
    need(".wind-name", root).textContent = w.name;
    need(".wind-effect", root).textContent = w.effect;
    need(".wind-look", root).textContent = w.look;
    dial.setAttribute("aria-valuetext", `${mph} miles per hour, ${w.name}. ${w.effect}`);
    root.classList.toggle("harsh", mph >= 47);
    root.style.setProperty("--p", `${((mph - 10) / 65) * 100}%`);
    weather();
  };
  dial.addEventListener("input", show);
  show();
  if (still) return;

  const COLORS = ["#a8481f", "#c26a22", "#8c3a1c", "#b98a2e", "#6f5a2a"];
  const bits = Array.from({ length: innerWidth < 700 ? 46 : 90 }, (_, i) => ({
    x: Math.random(),
    y: Math.random(),
    z: 0.4 + Math.random() * 1.1,
    a: Math.random() * 6.3,
    s: Math.random() * 6 - 3,
    slate: i % 8 === 0,
    c: COLORS[i % COLORS.length],
  }));
  let live = false;
  new IntersectionObserver((e) => (live = e[0].isIntersecting)).observe(air);
  let last = performance.now();
  const step = (/** @type {number} */ now) => {
    requestAnimationFrame(step);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!live || document.hidden) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    const w = air.clientWidth;
    const h = air.clientHeight;
    if (air.width !== Math.round(w * dpr) || air.height !== Math.round(h * dpr)) {
      air.width = Math.round(w * dpr);
      air.height = Math.round(h * dpr);
    }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    const v = (mph * mph) / 2300;
    const many = clamp((mph - 12) / 45);
    bits.forEach((b, i) => {
      if (b.slate ? mph < 47 : i / bits.length > many) return;
      const gust = 1 + Math.sin(now / 900 + b.y * 5) * 0.35;
      b.x -= (dt * v * gust * b.z * 620) / w;
      b.y += dt * (0.05 + Math.sin(now / 400 + b.a) * 0.06) * b.z;
      b.a += dt * b.s * (1 + v * 2);
      if (b.x < -0.05 || b.y > 1.05) {
        b.x = 1.05;
        b.y = Math.random() * 0.95 - 0.1;
      }
      g.save();
      g.translate(b.x * w, b.y * h);
      g.rotate(b.a);
      g.scale(b.z, b.z * (0.35 + Math.abs(Math.sin(b.a * 1.7)) * 0.65));
      g.fillStyle = b.slate ? "#39464a" : b.c;
      g.beginPath();
      if (b.slate) g.rect(-11, -15, 22, 30);
      else {
        g.moveTo(-9, 0);
        g.quadraticCurveTo(0, -7, 10, 0);
        g.quadraticCurveTo(0, 7, -9, 0);
      }
      g.fill();
      g.restore();
    });
  };
  requestAnimationFrame(step);
}
