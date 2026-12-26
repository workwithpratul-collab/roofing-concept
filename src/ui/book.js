// Booking: three short questions, one at a time, and the text a customer would get.
import { readLeads, saveLeads } from "../data/store.js";
import { NEEDS, openDays, phone, problems } from "../domain/booking.js";
import { textFor } from "../domain/leads.js";
import { all, el, need } from "./dom.js";

export function startBook() {
  const form = /** @type {HTMLFormElement} */ (need(".book form"));
  const steps = all(".step", form);
  const chat = need(".phone-chat");
  const field = (/** @type {string} */ n) =>
    /** @type {HTMLInputElement} */ (form.elements.namedItem(n));
  let what = "";

  /** @param {number} n @param {boolean} [focus] */
  const go = (n, focus = true) => {
    steps.forEach((s, i) => (s.hidden = i !== n - 1));
    if (focus) need("legend", steps[n - 1]).focus();
  };
  /** @param {string} text @param {"us"|"them"} who */
  const say = (text, who) => {
    chat.querySelector(".phone-mid")?.remove();
    chat.append(el("p", `bubble ${who} pop`, text));
  };

  const needs = need(".book-needs");
  for (const [id, text] of Object.entries(NEEDS)) {
    const l = el("label");
    const i = el("input");
    i.type = "radio";
    i.name = "need";
    i.value = id;
    l.append(i, el("span", "", text));
    needs.append(l);
    // A click answers and moves on. Arrow keys only choose; Enter moves on.
    l.addEventListener("click", (e) => {
      if (e.detail === 0 && e.target !== i) return;
      if (e.detail > 0) setTimeout(() => answer(id), 180);
    });
    i.addEventListener("keydown", (e) => {
      if (e.key !== "Enter") return;
      e.preventDefault();
      i.checked = true;
      answer(id);
    });
  }
  /** @param {string} id */
  function answer(id) {
    what = NEEDS[/** @type {keyof typeof NEEDS} */ (id)];
    go(2);
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const v = { name: field("name").value, phone: field("phone").value, town: field("town").value };
    const bad = problems(v);
    for (const k of ["town", "name", "phone"]) {
      const f = field(k);
      need(`#e-${k}`).textContent = bad[k] ?? "";
      f.setAttribute("aria-invalid", String(k in bad));
      if (bad[k]) f.setAttribute("aria-describedby", `e-${k}`);
      else f.removeAttribute("aria-describedby");
    }
    const first = ["town", "name", "phone"].find((k) => bad[k]);
    if (first) return field(first).focus();
    go(3);
  });

  const grid = need(".days-grid");
  for (const d of openDays(new Date())) {
    const row = el("div");
    const day = d.toLocaleDateString("en-US", { weekday: "long" });
    const date = d.toLocaleDateString("en-US", { month: "long", day: "numeric" });
    const p = el("p");
    p.append(el("strong", "", day), el("span", "", date));
    row.append(p);
    for (const t of ["8 to 11", "12 to 3"]) {
      const b = el("button", "", t);
      b.type = "button";
      b.setAttribute("aria-label", `${day} ${date}, ${t}`);
      b.addEventListener("click", () => finish(`${day}, ${t}`));
      row.append(b);
    }
    grid.append(row);
  }

  /** @param {string} slot */
  function finish(slot) {
    const name = field("name").value.trim();
    const now = Date.now();
    const text = textFor("asked", { name, slot });
    const leads = readLeads();
    leads.unshift({
      id: `w${now}`,
      name,
      town: field("town").value.trim(),
      phone: phone(field("phone").value),
      need: what || NEEDS.old,
      stage: "new",
      value: 0,
      at: now,
      source: "Website",
      slot,
      notes: [{ from: "us", text, at: now }],
    });
    saveLeads(leads);
    form.hidden = true;
    const done = need(".booked");
    done.hidden = false;
    need(".booked-when").textContent = slot;
    need("h2", done).focus();
    setTimeout(() => say(text, "us"), 700);
  }
  all("[data-back]", form).forEach((b, i) => b.addEventListener("click", () => go(i + 1)));
  need("[data-again]").addEventListener("click", () => {
    form.reset();
    form.hidden = false;
    need(".booked").hidden = true;
    go(1);
  });

  const asked = location.hash.slice(1);
  if (asked in NEEDS) {
    /** @type {HTMLInputElement} */ (need(`input[value="${asked}"]`, needs)).checked = true;
    what = NEEDS[/** @type {keyof typeof NEEDS} */ (asked)];
    go(2, false);
  }
}
