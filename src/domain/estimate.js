// A rough roof price from a few plain facts. Ranges are typical US figures for 2026,
// installed, per square foot of roof; the pages name the sources.

/** @typedef {"shingle"|"cedar"|"seam"|"slate"} Material */
/** @type {Record<Material,{name:string, low:number, high:number, years:string, tear:number}>} */
export const MATERIALS = {
  shingle: { name: "Architectural shingle", low: 4, high: 8.5, years: "25 to 30 years", tear: 1 },
  cedar: { name: "Cedar shake", low: 8, high: 15, years: "about 30 years", tear: 1 },
  seam: { name: "Standing seam metal", low: 9, high: 16, years: "40 to 60 years", tear: 1 },
  slate: { name: "Natural slate", low: 15, high: 30, years: "100 years or more", tear: 1 },
};

/** How much bigger the sloping roof is than the flat ground it covers. @param {number} pitch rise in 12 */
export const slopeFactor = (pitch) => Math.hypot(1, pitch / 12);

/** What steepness and height add to labour. @param {number} pitch @param {number} storeys */
export const difficulty = (pitch, storeys) =>
  1 + Math.max(0, pitch - 7) * 0.025 + (storeys - 1) * 0.05;

/**
 * @param {{footprint:number, pitch:number, material:Material, storeys:number, layers:number}} job
 * @returns {{area:number, low:number, high:number}}
 */
export function estimate({ footprint, pitch, material, storeys, layers }) {
  const m = MATERIALS[material];
  if (!m || !(footprint > 0)) return { area: 0, low: 0, high: 0 };
  // Eaves and overhangs add about a tenth to the ground plan.
  const area = footprint * 1.1 * slopeFactor(pitch);
  const hard = difficulty(pitch, storeys);
  const extraLayers = Math.max(0, layers - 1) * 1.25;
  const round = (/** @type {number} */ n) => Math.round(n / 500) * 500;
  return {
    area: Math.round(area / 10) * 10,
    low: round(area * (m.low * hard + extraLayers)),
    high: round(area * (m.high * hard + extraLayers)),
  };
}

/** Pitch as an angle in degrees. @param {number} pitch */
export const angle = (pitch) => Math.round((Math.atan(pitch / 12) * 180) / Math.PI);

/** @param {number} n */
export const dollars = (n) => `$${Math.round(n).toLocaleString("en-US")}`;

/** Three everyday houses, for people who do not want to measure anything. */
export const HOUSES = /** @type {const} */ ({
  small: { name: "Small", footprint: 900, storeys: 1 },
  medium: { name: "Medium", footprint: 1300, storeys: 2 },
  large: { name: "Large", footprint: 2000, storeys: 2 },
});
/** A price range from the house size alone. @param {keyof typeof HOUSES} size @param {Material} material */
export const quick = (size, material) =>
  estimate({ ...HOUSES[size], pitch: 8, material, layers: 1 });

/** One month of a plain fixed-rate loan. @param {number} amount @param {number} rate yearly percent @param {number} years */
export function monthly(amount, rate, years) {
  const r = rate / 1200;
  const n = years * 12;
  return r === 0 ? amount / n : (amount * r) / (1 - (1 + r) ** -n);
}
