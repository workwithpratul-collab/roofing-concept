// A chalk line: a string pulled tight, lifted, and let go. It leaves a dusty red mark.
import { still } from "../config.js";

const RED = [185, 53, 34];

class ChalkLine extends HTMLElement {
  connectedCallback() {
    if (this.canvas) return;
    this.canvas = document.createElement("canvas");
    this.append(this.canvas);
    this.setAttribute("aria-hidden", "true");
    const o = new IntersectionObserver(
      (e) => {
        if (!e[0].isIntersecting) return;
        o.disconnect();
        this.snap();
      },
      { rootMargin: "0px 0px -18% 0px" },
    );
    o.observe(this);
    new ResizeObserver(() => this.done && this.paint(1, 0, [])).observe(this);
  }
  /** @param {number} drawn how much of the mark is down @param {number} pull height of the string @param {number[][]} dust */
  paint(drawn, pull, dust) {
    const c = /** @type {HTMLCanvasElement} */ (this.canvas);
    const dpr = Math.min(2, devicePixelRatio || 1);
    const w = this.clientWidth;
    const h = this.clientHeight;
    if (!w) return;
    if (c.width !== Math.round(w * dpr)) {
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
    }
    const g = c.getContext("2d");
    if (!g) return;
    this.classList.add("drawn");
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    const y = h / 2;
    if (drawn >= 1) {
      // The mark itself: a broken, powdery stroke. Fixed pattern, so it never flickers.
      let s = 7;
      const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
      for (let x = 0; x < w; x += 1.5) {
        const a = 0.45 + rnd() * 0.55;
        g.fillStyle = `rgba(${RED},${a})`;
        g.fillRect(x, y - 1 + rnd() * 0.8, 1.6, 1.3 + rnd() * 1.1);
        if (rnd() < 0.16) g.fillRect(x, y - 3 + rnd() * 6, 0.9, 0.9);
      }
    }
    if (pull !== null && drawn < 2) {
      g.strokeStyle = `rgb(${RED})`;
      g.lineWidth = 1.4;
      if (drawn < 1 || Math.abs(pull) > 0.3) {
        g.beginPath();
        g.moveTo(0, y);
        g.quadraticCurveTo(w / 2, y - pull * 2, w * Math.min(1, drawn || 1), y);
        g.stroke();
      }
    }
    for (const d of dust) {
      g.fillStyle = `rgba(${RED},${d[4]})`;
      g.fillRect(d[0], d[1], d[5], d[5]);
    }
  }
  snap() {
    this.done = true;
    if (still) return this.paint(1, 0, []);
    const t0 = performance.now();
    /** @type {number[][]} */
    const dust = [];
    let loose = false;
    const step = (/** @type {number} */ now) => {
      const t = (now - t0) / 1000;
      const w = this.clientWidth;
      const y = this.clientHeight / 2;
      if (t < 0.38) this.paint(Math.min(0.999, 1 - (1 - t / 0.38) ** 3), 0, []);
      else if (t < 0.6) this.paint(0.999, ((t - 0.38) / 0.22) ** 2 * y * 0.8, []);
      else {
        if (!loose) {
          loose = true;
          for (let i = 0; i < 90; i++)
            dust.push([
              Math.random() * w,
              y,
              (Math.random() - 0.5) * 14,
              -6 - Math.random() * 34,
              0.75,
              0.8 + Math.random() * 1.3,
            ]);
        }
        const k = t - 0.6;
        for (const d of dust) {
          d[0] += d[2] / 60;
          d[1] += d[3] / 60;
          d[3] += 1.1;
          d[4] *= 0.955;
        }
        this.paint(1, Math.cos(k * 62) * Math.exp(-k * 9) * y * 0.8, dust);
      }
      if (t < 1.7) requestAnimationFrame(step);
      else this.paint(1, 0, []);
    };
    requestAnimationFrame(step);
  }
}
customElements.define("chalk-line", ChalkLine);
