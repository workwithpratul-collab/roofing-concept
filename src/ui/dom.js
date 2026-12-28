/** @template {HTMLElement} T @param {string} s @param {ParentNode} [root] @returns {T} */
export function need(s, root = document) {
  const n = root.querySelector(s);
  if (!n) throw new Error(`Missing ${s}`);
  return /** @type {T} */ (n);
}
/** @template {HTMLElement} T @param {string} s @param {ParentNode} [root] @returns {T[]} */
export const all = (s, root = document) => /** @type {T[]} */ ([...root.querySelectorAll(s)]);
/**
 * @template {keyof HTMLElementTagNameMap} K
 * @param {K} tag @param {string} [cls] @param {string} [text] @returns {HTMLElementTagNameMap[K]}
 */
export function el(tag, cls = "", text = "") {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text) n.textContent = text;
  return n;
}
export const clamp = (/** @type {number} */ v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** @param {string} src @returns {Promise<HTMLImageElement>} */
export const picture = (src) =>
  new Promise((ok, no) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = no;
    i.src = src;
  });
/** Runs once when something comes near the screen. @param {Element} node @param {()=>void} run @param {string} [margin] */
export function near(node, run, margin = "600px") {
  const o = new IntersectionObserver(
    (e) => {
      if (!e.some((x) => x.isIntersecting)) return;
      o.disconnect();
      run();
    },
    { rootMargin: margin },
  );
  o.observe(node);
}

/** A chalk ring, drawn by hand round whatever was chosen. @returns {SVGSVGElement} */
export function ring() {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 100 60");
  svg.setAttribute("preserveAspectRatio", "none");
  svg.setAttribute("aria-hidden", "true");
  svg.classList.add("ring");
  const p = document.createElementNS(ns, "path");

  p.setAttribute("d", "M56 5C26 1 6 12 5 29s18 26 46 26 45-10 44-27S70 4 40 8");
  svg.append(p);
  return svg;
}
