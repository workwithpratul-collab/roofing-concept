// Signing with a finger. The typed name is still what counts; this is the part people enjoy.
import { need } from "./dom.js";

/** @param {HTMLElement} box @returns {()=>string} the drawing as a picture, or "" when nobody drew */
export function startPad(box) {
  const c = /** @type {HTMLCanvasElement} */ (need("canvas", box));
  const clear = need(".pad-clear", box);
  const g = /** @type {CanvasRenderingContext2D} */ (c.getContext("2d"));
  let drawn = false;
  const size = () => {
    const d = Math.min(2, devicePixelRatio || 1);
    if (c.width === Math.round(c.clientWidth * d)) return;
    c.width = Math.round(c.clientWidth * d);
    c.height = Math.round(c.clientHeight * d);
    drawn = false;
    clear.hidden = true;
  };
  c.addEventListener("pointerdown", (e) => {
    if (e.button) return;
    e.preventDefault();
    c.setPointerCapture(e.pointerId);
    size();
    const k = c.width / c.clientWidth;
    const at = (/** @type {PointerEvent} */ m) => {
      const b = c.getBoundingClientRect();
      return { x: (m.clientX - b.x) * k, y: (m.clientY - b.y) * k, t: m.timeStamp };
    };
    let a = at(e);
    let mid = a;
    let wide = 2.4;
    const move = (/** @type {PointerEvent} */ m) => {
      for (const q of m.getCoalescedEvents?.() ?? [m]) {
        const b = at(q);
        const half = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, t: b.t };
        const speed = Math.hypot(b.x - a.x, b.y - a.y) / k / Math.max(1, b.t - a.t);
        // A quick stroke is thin and a slow one is thick, like a real pen.
        wide += (Math.max(1.1, 3.4 - speed * 1.5) - wide) * 0.3;
        g.lineWidth = wide * k;
        g.lineCap = "round";
        g.strokeStyle = "#1d2829";
        g.beginPath();
        g.moveTo(mid.x, mid.y);
        g.quadraticCurveTo(a.x, a.y, half.x, half.y);
        g.stroke();
        [a, mid] = [b, half];
      }
      drawn = true;
      clear.hidden = false;
    };
    c.addEventListener("pointermove", move);
    c.addEventListener("lostpointercapture", () => c.removeEventListener("pointermove", move), {
      once: true,
    });
  });
  clear.addEventListener("click", () => {
    g.clearRect(0, 0, c.width, c.height);
    drawn = false;
    clear.hidden = true;
  });
  return () => (drawn ? c.toDataURL("image/png") : "");
}
