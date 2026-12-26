// Leads live in this browser only. A real site swaps this file for calls to a server.
import { samples } from "../domain/leads.js";

const KEY = "lapwing.leads";
/** @typedef {import("../domain/leads.js").Lead} Lead */

/** @returns {Lead[]} */
export function readLeads() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (Array.isArray(raw) && raw.every((l) => typeof l?.id === "string" && Array.isArray(l.notes)))
      return raw;
  } catch {
    // Storage may be blocked or damaged. Start fresh.
  }
  const fresh = samples(Date.now());
  saveLeads(fresh);
  return fresh;
}
/** @param {Lead[]} leads */
export function saveLeads(leads) {
  try {
    localStorage.setItem(KEY, JSON.stringify(leads));
  } catch {
    // The board still works for this visit.
  }
}
export function clearLeads() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing was stored.
  }
}
