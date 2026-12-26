// The lead board: four columns, cards that move by drag or button, and a missed call that answers itself.
import { showPhone } from "../domain/booking.js";
import { dollars } from "../domain/estimate.js";
import { ago, move, nextStep, STAGE_NAMES, STAGES, textFor } from "../domain/leads.js";
import { clearLeads, readLeads, saveLeads } from "../data/store.js";
import { all, el, need } from "./dom.js";
import { still } from "../config.js";

/** @typedef {import("../domain/leads.js").Lead} Lead */
const pause = (/** @type {number} */ ms) =>
  new Promise((ok) => setTimeout(ok, still ? Math.min(ms, 60) : ms));

export function startDesk() {
  const board = need(".board");
  const dialog = /** @type {HTMLDialogElement} */ (need("dialog.lead"));
  let leads = readLeads();
  /** @type {string|null} */
  let fresh = null;
  /** @type {string|null} */
  let dragged = null;

  /** @param {Lead} l @param {Lead} next */
  const swap = (l, next) => {
    leads = leads.map((x) => (x.id === l.id ? next : x));
    saveLeads(leads);
  };
  /** @param {string} id @param {1|-1} step */
  const shift = (id, step) => {
    const l = leads.find((x) => x.id === id);
    if (!l) return;
    swap(l, move(l, step, Date.now()));
    fresh = id;
    draw();
    /** @type {HTMLElement|null} */ (
      board.querySelector(`[data-id="${CSS.escape(id)}"] .card-open`)
    )?.focus({ preventScroll: true });
  };

  function draw() {
    // Remember where cards were, so they glide to their new column.
    const was = new Map(all(".card", board).map((c) => [c.dataset.id, c.getBoundingClientRect()]));
    board.replaceChildren();
    const now = Date.now();
    for (const s of STAGES) {
      const col = el("section", "col");
      col.dataset.stage = s;
      col.setAttribute("role", "listitem");
      const mine = leads.filter((l) => l.stage === s);
      const h = el("h2", "", STAGE_NAMES[s]);
      h.append(el("span", "num", String(mine.length)));
      col.append(h);
      const list = el("ul");
      for (const l of mine) list.append(card(l, now));
      if (!mine.length)
        list.append(
          el(
            "li",
            "none",
            s === "won" ? "Nothing won yet. Move a quote here." : "Nobody waiting here.",
          ),
        );
      col.append(list);
      col.addEventListener("dragover", (e) => {
        e.preventDefault();
        col.classList.add("over");
      });
      col.addEventListener("dragleave", () => col.classList.remove("over"));
      col.addEventListener("drop", (e) => {
        e.preventDefault();
        const l = leads.find((x) => x.id === dragged);
        if (!l || l.stage === s) return draw();
        let next = l;
        const step = STAGES.indexOf(s) > STAGES.indexOf(l.stage) ? 1 : -1;
        while (next.stage !== s) next = { ...move(next, step, now), notes: next.notes };
        const text = step > 0 ? textFor(s, l) : "";
        if (text) next = { ...next, notes: [...l.notes, { from: "us", text, at: now }] };
        swap(l, next);
        fresh = l.id;
        draw();
      });
      board.append(col);
    }
    if (!still)
      for (const c of all(".card", board)) {
        const a = was.get(c.dataset.id);
        if (!a) continue;
        const b = c.getBoundingClientRect();
        if (Math.abs(a.x - b.x) + Math.abs(a.y - b.y) > 2)
          c.animate(
            [{ transform: `translate(${a.x - b.x}px, ${a.y - b.y}px)` }, { transform: "none" }],
            { duration: 480, easing: "cubic-bezier(.22,1,.36,1)" },
          );
      }
    const open = leads.filter((l) => l.stage === "quoted").reduce((n, l) => n + l.value, 0);
    const won = leads.filter((l) => l.stage === "won").reduce((n, l) => n + l.value, 0);
    const wait = leads.filter((l) => l.stage === "new").length;
    need(".desk-sum").textContent =
      `${wait === 1 ? "1 person is" : `${wait} people are`} waiting for a call. ${dollars(open)} in quotes is open, ${dollars(won)} is won.`;
    fresh = null;
  }

  /** @param {Lead} l @param {number} now */
  function card(l, now) {
    const li = el("li", `card${l.id === fresh ? " fresh" : ""}`);
    li.dataset.id = l.id;
    li.draggable = true;
    li.addEventListener("dragstart", () => {
      dragged = l.id;
      li.classList.add("lifted");
    });
    li.addEventListener("dragend", () => li.classList.remove("lifted"));
    const b = el("button", "card-open");
    b.type = "button";
    b.append(
      el("strong", "", l.name),
      el("span", "", l.need),
      el("span", "card-meta", `${l.town}. ${l.source}, ${ago(l.at, now)}.`),
    );
    if (l.value) b.append(el("span", "card-value num", dollars(l.value)));
    b.addEventListener("click", () => openLead(l.id));
    const next = el("p", "card-next", nextStep(l));
    const acts = el("p", "card-acts");
    const i = STAGES.indexOf(l.stage);
    if (i > 0) acts.append(mover(l, -1, "Back"));
    if (i < STAGES.length - 1)
      acts.append(mover(l, 1, `Move to ${STAGE_NAMES[STAGES[i + 1]].toLowerCase()}`));
    li.append(b, next, acts);
    return li;
  }
  /** @param {Lead} l @param {1|-1} step @param {string} text */
  function mover(l, step, text) {
    const b = el("button", step > 0 ? "go" : "", text);
    b.type = "button";
    b.setAttribute("aria-label", `${text}: ${l.name}`);
    b.addEventListener("click", () => shift(l.id, step));
    return b;
  }

  /** @param {string} id */
  function openLead(id) {
    const l = leads.find((x) => x.id === id);
    if (!l) return;
    const box = need(".lead-in", dialog);
    box.replaceChildren();
    const h = el("h2", "mid", l.name);
    h.id = "lead-name";
    const x = el("button", "line-link", "Close");
    x.type = "button";
    x.addEventListener("click", () => dialog.close());
    const top = el("div", "lead-top");
    top.append(h, x);
    box.append(top, el("p", "", `${l.need}. ${l.town}. ${showPhone(l.phone)}.`));
    if (l.slot) box.append(el("p", "", `Asked for ${l.slot}.`));
    const chat = el("div", "lead-chat");
    for (const n of l.notes) {
      const p = el("p", `bubble ${n.from === "us" ? "them" : "us"}`, n.text);
      chat.append(
        p,
        el(
          "span",
          `when ${n.from}`,
          `${n.from === "us" ? "Sent by itself" : l.name.replace("Sample: ", "")}, ${ago(n.at, Date.now())}`,
        ),
      );
    }
    box.append(chat, el("p", "note", `Next: ${nextStep(l)}`));
    dialog.showModal();
  }
  dialog.addEventListener("click", (e) => e.target === dialog && dialog.close());

  const ring = /** @type {HTMLButtonElement} */ (need("#ring"));
  ring.addEventListener("click", async () => {
    ring.disabled = true;
    const box = need(".ringing");
    const what = need(".ringing-what");
    box.hidden = false;
    box.classList.add("shake");
    for (const t of ["Ringing", "Still ringing", "Nobody is at the desk"]) {
      what.textContent = t;
      await pause(850);
    }
    box.classList.remove("shake");
    what.textContent = "Missed. Texting back now.";
    await pause(900);
    const now = Date.now();
    const id = `c${now}`;
    leads.unshift({
      id,
      name: "Sample: missed call",
      town: "Town not known yet",
      phone: "8605550117",
      need: "Called, no answer",
      stage: "new",
      value: 0,
      at: now,
      source: "Missed call",
      sample: true,
      notes: [{ from: "us", text: textFor("missed", { name: "" }), at: now }],
    });
    saveLeads(leads);
    fresh = id;
    draw();
    box.hidden = true;
    await pause(2600);
    const l = leads.find((q) => q.id === id);
    if (l) {
      swap(l, {
        ...l,
        need: "It is leaking now",
        notes: [
          ...l.notes,
          { from: "them", text: "LEAK. Water in the upstairs hall.", at: Date.now() },
        ],
      });
      fresh = id;
      draw();
    }
    ring.disabled = false;
  });
  need("#reset").addEventListener("click", () => {
    clearLeads();
    leads = readLeads();
    draw();
  });
  draw();
}
