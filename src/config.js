/** While true, the site says it is a concept and marks samples. */
export const IS_DEMO = true;
export const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
/** Where media lives, from any page. */
export const ROOT = document.documentElement.dataset.root ?? "./";
/** Tall pictures for upright screens, wide ones for the rest. */
export const shape = () => (innerWidth / innerHeight < 0.95 ? "t" : "d");
