// The lead board: four columns, cards that move by drag or button, and a missed call that answers itself.
import { showPhone } from "../domain/booking.js";
import { dollars } from "../domain/estimate.js";
import {
  ago,
  bySource,
  move,
  nextStep,
  replies,
  STAGE_NAMES,
  STAGES,
  summary,
  textFor,
  today,
  waiting,
} from "../domain/leads.js";
import { clearLeads, readLeads, saveLeads } from "../data/store.js";
import { all, el, need } from "./dom.js";
import { tick } from "./feel.js";
import { ROOT, still } from "../config.js";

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
    tick(step > 0 ? 12 : 6);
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
    first(now);
    from();
    fresh = null;
  }

  /** The morning list: who to ring, in order. @param {number} now */
  function first(now) {
    const list = need(".first-list");
    const jobs = today(leads, now);
    list.replaceChildren(
      ...jobs.map(({ lead, why, act }) => {
        const li = el("li");
        const words = el("div");
        words.append(el("strong", "", lead.name), el("span", "", why));
        const w = waiting(lead, now);
        const b = el("button", `slate-button small${w?.late ? " red" : ""}`);
        b.type = "button";
        b.append(el("span", "", act));
        b.setAttribute("aria-label", `${act}: ${lead.name}`);
        b.addEventListener("click", () => openLead(lead.id));
        li.append(words, b);
        return li;
      }),
    );
    if (!jobs.length) list.append(el("li", "none", "Nobody is waiting. Good morning."));
  }
  /** Which way of finding you brings the money in. */
  function from() {
    const rows = bySource(leads);
    const most = Math.max(1, ...rows.map((r) => r.won + r.open));
    need(".from-list").replaceChildren(
      ...rows.map((r) => {
        const p = el("div", "from-row");
        const bar = el("i");
        bar.setAttribute("aria-hidden", "true");
        const won = el("b");
        won.style.width = `${(r.won / most) * 100}%`;
        const open = el("s");
        open.style.width = `${(r.open / most) * 100}%`;
        bar.append(won, open);
        const money = [r.won && `${dollars(r.won)} won`, r.open && `${dollars(r.open)} quoted`]
          .filter(Boolean)
          .join(", ");
        p.append(
          el("strong", "", r.name),
          el(
            "span",
            "num",
            money || `${r.leads} ${r.leads === 1 ? "lead" : "leads"}, no price yet`,
          ),
          bar,
        );
        return p;
      }),
    );
  }

  /** @param {Lead} l @param {number} now */
  function card(l, now) {
    const li = el("li", `card${l.id === fresh ? " fresh" : ""}`);
    if (l.stage === "won") li.classList.add("won");
    li.dataset.id = l.id;
    li.draggable = true;
    li.addEventListener("dragstart", () => {
      dragged = l.id;
      li.classList.add("lifted");
    });
    li.addEventListener("dragend", () => {
      dragged = null;
      li.classList.remove("lifted");
    });
    const b = el("button", "card-open");
    b.type = "button";
    b.append(
      el("strong", "", l.name),
      el("span", "", l.need),
      el("span", "card-meta", `${l.town}. ${l.source}, ${ago(l.at, now)}.`),
    );
    const w = waiting(l, now);
    if (w) {
      const long = w.minutes < 90 ? `${w.minutes} min` : `${Math.round(w.minutes / 60)} hours`;
      b.append(el("span", `clock${w.late ? " late" : ""}`, `Waiting ${long}`));
    }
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
    const facts = el("dl", "lead-facts");
    for (const [k, v] of [
      ["Phone", showPhone(l.phone)],
      ["Where", l.town],
      ["Problem", l.need],
      ["Roof now", l.roof],
      ["Said", l.said],
      ["Price they saw", l.rough],
      ["Visit", l.slot],
      ["Prefers", l.prefers],
      ["Came from", l.source],
    ]) {
      if (!v) continue;
      const row = el("div");
      row.append(el("dt", "", String(k)), el("dd", "", v));
      facts.append(row);
    }
    box.append(top, facts);
    if (l.photos?.length) {
      const pics = el("div", "lead-photos");
      l.photos.forEach((src, n) => {
        if (!src.startsWith("data:image/jpeg")) return;
        const i = el("img");
        i.src = src;
        i.alt = `Photo ${n + 1} from ${l.name}`;
        pics.append(i);
      });
      box.append(pics);
    }
    const acts = el("p", "answer-acts");
    const copy = el("button", "slate-button small");
    copy.type = "button";
    const said = el("span", "", "Copy for the roofer");
    copy.append(said);
    copy.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(summary(l, showPhone(l.phone)));
        said.textContent = "Copied";
      } catch {
        said.textContent = "Copying is blocked here";
      }
    });
    const rep = el(
      "a",
      "line-link",
      l.stage === "won" ? "Open the signed report" : "Open the report",
    );
    rep.href = `${ROOT}report/#${encodeURIComponent(l.id)}`;
    acts.append(copy);
    if (l.stage === "quoted" || l.stage === "won") acts.append(rep);
    box.append(acts);
    const chat = el("div", "lead-chat");
    for (const n of l.notes) {
      const p = el("p", `bubble ${n.from === "us" ? "them" : "us"}`, n.text);
      chat.append(
        p,
        el(
          "span",
          `when ${n.from}`,
          `${n.from === "us" ? "Lapwing" : l.name.replace("Sample: ", "")}, ${ago(n.at, Date.now())}`,
        ),
      );
    }
    box.append(chat);
    const quick = el("div", "lead-quick");
    quick.append(el("h3", "", "Answer with one tap"));
    for (const t of replies(l)) {
      const q = el("button", "", t);
      q.type = "button";
      q.addEventListener("click", () => {
        const cur = leads.find((y) => y.id === id) ?? l;
        swap(cur, { ...cur, notes: [...cur.notes, { from: "us", text: t, at: Date.now() }] });
        draw();
        openLead(id);
      });
      quick.append(q);
    }
    box.append(
      quick,
      el("p", "note", `Next by itself: ${nextStep(l)} In this demo nothing is sent.`),
    );
    if (!dialog.open) dialog.showModal();
    else x.focus();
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
  // The clocks on waiting leads tick over once a minute, unless someone is reading a card.
  setInterval(
    () => !dialog.open && !dragged && !board.contains(document.activeElement) && draw(),
    60e3,
  );
}
