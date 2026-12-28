// A few leaves drift past the house. A hand, a mouse or a quick scroll stirs them up.
import { still } from "../config.js";
import { clamp } from "./dom.js";

const COLORS = ["#a8481f", "#c26a22", "#8c3a1c", "#c08f2f", "#7d4a22"];

/** @param {HTMLElement} root @param {()=>boolean} calm true while leaves should fall */
export function startLeaves(root, calm) {
  if (still) return;
  const c = document.createElement("canvas");
  c.className = "leaves";
  c.setAttribute("aria-hidden", "true");
  root.append(c);
  const g = /** @type {CanvasRenderingContext2D} */ (c.getContext("2d"));
  const many = innerWidth < 700 ? 13 : 26;
  const bits = Array.from({ length: many }, (_, i) => ({
    x: Math.random(),
    y: Math.random() * 1.2 - 0.2,
    vx: 0,
    vy: 0,
    z: 0.55 + Math.random() * 0.9,
    a: Math.random() * 6.3,
    s: Math.random() * 2.4 - 1.2,
    c: COLORS[i % COLORS.length],
  }));
  const hand = { x: -1e4, y: -1e4, vx: 0, vy: 0 };
  root.addEventListener("pointermove", (e) => {
    const b = c.getBoundingClientRect();
    const [x, y] = [e.clientX - b.x, e.clientY - b.y];
    if (hand.x > -1e3) [hand.vx, hand.vy] = [x - hand.x, y - hand.y];
    [hand.x, hand.y] = [x, y];
  });
  root.addEventListener("pointerleave", () => (hand.x = -1e4));
  let wind = 0;
  let y0 = scrollY;
  addEventListener(
    "scroll",
    () => {
      wind = clamp(wind + (scrollY - y0) * 0.02, -5, 5);
      y0 = scrollY;
    },
    { passive: true },
  );
  let live = false;
  let shown = 1;
  let last = 0;
  const step = (/** @type {number} */ now) => {
    if (!live) return;
    requestAnimationFrame(step);
    const dt = clamp((now - last) / 1000, 0, 0.05);
    last = now;
    shown = clamp(shown + (calm() ? dt : -dt * 2));
    c.style.opacity = String(shown);
    if (document.hidden || shown === 0) return;
    const d = Math.min(1.5, devicePixelRatio || 1);
    const { clientWidth: w, clientHeight: h } = c;
    const [W, H] = [Math.round(w * d), Math.round(h * d)];
    if (c.width !== W || c.height !== H) [c.width, c.height] = [W, H];
    g.setTransform(d, 0, 0, d, 0, 0);
    g.clearRect(0, 0, w, h);
    wind *= 0.96;
    for (const b of bits) {
      const px = b.x * w;
      const py = b.y * h;
      const far = Math.hypot(px - hand.x, py - hand.y);
      if (far < 130) {
        const k = (1 - far / 130) * 26;
        b.vx += clamp(hand.vx, -30, 30) * k * 0.5 + ((px - hand.x) / (far + 8)) * k;
        b.vy += clamp(hand.vy, -30, 30) * k * 0.5 + ((py - hand.y) / (far + 8)) * k;
        b.s += (Math.random() - 0.5) * 1.6;
      }
      b.vx += (-22 * b.z - b.vx) * dt * 1.6 + Math.sin(now / 900 + b.a) * 0.9;
      b.vy += (30 * b.z - wind * 46 - b.vy) * dt * 1.6;
      b.s = clamp(b.s * (1 - dt * 0.4), -7, 7);
      b.x += (b.vx * dt) / w;
      b.y += (b.vy * dt) / h;
      b.a += dt * (b.s + 0.6);
      if (b.y > 1.06 || b.x < -0.06 || b.x > 1.1 || b.y < -0.4)
        Object.assign(b, { x: 0.15 + Math.random() * 0.95, y: -0.06, vx: 0, vy: 20 });
      g.save();
      g.translate(b.x * w, b.y * h);
      g.rotate(b.a);
      g.scale(b.z, b.z * (0.3 + Math.abs(Math.sin(b.a * 1.6)) * 0.7));
      g.fillStyle = b.c;
      g.beginPath();
      g.moveTo(-9, 0);
      g.quadraticCurveTo(-1, -7, 10, 0);
      g.quadraticCurveTo(-1, 7, -9, 0);
      g.fill();
      g.strokeStyle = "#5a2a14";
      g.lineWidth = 0.7;
      g.beginPath();
      g.moveTo(-13, 0);
      g.lineTo(7, 0);
      g.stroke();
      g.restore();
    }
    hand.vx *= 0.8;
    hand.vy *= 0.8;
  };
  new IntersectionObserver(([e]) => {
    const was = live;
    live = e.isIntersecting;
    if (live && !was) {
      last = performance.now();
      requestAnimationFrame(step);
    }
  }).observe(c);
}
