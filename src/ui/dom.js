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
