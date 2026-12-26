// The rules for booking a roof check. No page access here, so they can be tested alone.

export const NEEDS = /** @type {const} */ ({
  leak: "It is leaking now",
  storm: "A storm hit it",
  old: "It is getting old",
  new: "I want a new roof",
});
/** @typedef {keyof typeof NEEDS} Need */

/** Working days on offer, starting tomorrow. @param {Date} from @param {number} [count] */
export function openDays(from, count = 5) {
  const days = [];
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  while (days.length < count) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() !== 0 && d.getDay() !== 6) days.push(new Date(d));
  }
  return days;
}

/** A US phone number as ten digits, or "" when it is not one. @param {string} raw */
export function phone(raw) {
  const n = raw.replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");
  return /^[2-9]\d{9}$/.test(n) ? n : "";
}
/** @param {string} n ten digits */
export const showPhone = (n) => `(${n.slice(0, 3)}) ${n.slice(3, 6)}-${n.slice(6)}`;

/** Plain messages for anything missing. @param {{name:string, phone:string, town:string}} v @returns {Record<string,string>} */
export function problems(v) {
  /** @type {Record<string,string>} */
  const out = {};
  if (v.name.trim().length < 2) out.name = "Tell us what to call you.";
  if (!phone(v.phone)) out.phone = "That number needs 10 digits, like (860) 555-0142.";
  if (v.town.trim().length < 2) out.town = "Tell us the street and town.";
  return out;
}
