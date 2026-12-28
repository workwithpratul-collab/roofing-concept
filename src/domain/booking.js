// The rules for booking a roof check. No page access here, so they can be tested alone.

export const NEEDS = /** @type {const} */ ({
  leak: "It is leaking now",
  storm: "A storm hit it",
  old: "It is getting old",
  new: "I want a new roof",
});
/** @typedef {keyof typeof NEEDS} Need */

const HOLIDAYS = ["0-1", "6-4", "11-25"];
/** Working days on offer, starting tomorrow, without the fixed US holidays. @param {Date} from @param {number} [count] */
export function openDays(from, count = 5) {
  const days = [];
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  while (days.length < count) {
    d.setDate(d.getDate() + 1);
    const off = [0, 6].includes(d.getDay()) || HOLIDAYS.includes(`${d.getMonth()}-${d.getDate()}`);
    if (!off) days.push(new Date(d));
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

/** Which questions each problem needs. A leak skips to the phone number: water does not wait for a form. */
export const PATHS = /** @type {const} */ ({
  leak: ["need", "who"],
  storm: ["need", "roof", "photos", "who", "day"],
  old: ["need", "roof", "photos", "who", "day"],
  new: ["need", "roof", "photos", "who", "day"],
});
/** @typedef {typeof PATHS["storm"][number]} Step */

export const ROOF_NOW = /** @type {const} */ ({
  shingle: "Shingle",
  slate: "Slate",
  cedar: "Cedar",
  seam: "Metal",
  unsure: "Not sure",
});

/** The first and last hour of an arrival window like "8 to 11" or "12 to 3". @param {string} slot */
export function hours(slot) {
  const [a, b] = slot.split(" to ").map(Number);
  return { from: a, to: b <= a ? b + 12 : b };
}

/** A calendar file for the visit. Times are local to the house, so no time zone is written. @param {Date} day @param {string} slot @param {string} place */
export function calendar(day, slot, place) {
  const two = (/** @type {number} */ n) => String(n).padStart(2, "0");
  const at = (/** @type {number} */ h) =>
    `${day.getFullYear()}${two(day.getMonth() + 1)}${two(day.getDate())}T${two(h)}0000`;
  const { from, to } = hours(slot);
  const safe = place.replace(/[\\,;]/g, (c) => `\\${c}`).replace(/\s+/g, " ");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Lapwing Roofing concept//EN",
    "BEGIN:VEVENT",
    `UID:${at(from)}-roof-check@lapwing.example`,
    `DTSTAMP:${at(from)}`,
    `DTSTART:${at(from)}`,
    `DTEND:${at(to)}`,
    "SUMMARY:Roof check with Lapwing Roofing (concept)",
    `LOCATION:${safe}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}
