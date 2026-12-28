// Booking: one question per screen, mostly taps. A leak skips straight to the phone.
import { ROOT, still } from "../config.js";
import { readLeads, saveLeads } from "../data/store.js";
import { calendar, NEEDS, openDays, PATHS, phone, problems, ROOF_NOW } from "../domain/booking.js";
import { textFor } from "../domain/leads.js";
import { all, el, need, ring } from "./dom.js";
import { tick } from "./feel.js";
import { shrink } from "./photo.js";

/** @typedef {import("../domain/booking.js").Need} Need */
const MAX_PHOTOS = 4;

export function startBook() {
  const form = /** @type {HTMLFormElement} */ (need(".book form"));
  const steps = all(".step", form);
  const back = need(".book-back", form);
  const chat = need(".phone-chat");
  const field = (/** @type {string} */ n) =>
    /** @type {HTMLInputElement} */ (form.elements.namedItem(n));
  /** @type {{need:Need, roof:string, photos:string[]}} */
  const job = { need: "old", roof: "", photos: [] };
  let at = 0;
  const path = () => /** @type {readonly string[]} */ (PATHS[job.need]);

  /** @param {number} n @param {boolean} [focus] */
  const go = (n, focus = true) => {
    at = n;
    const name = path()[at];
    for (const s of steps) s.hidden = s.dataset.step !== name;
    back.hidden = at === 0;
    need(".book-bar i", form).style.transform = `scaleX(${(at + 1) / path().length})`;
    need(".book-at", form).textContent = at ? `Step ${at + 1} of ${path().length}` : "";
    if (name === "who") {
      const leak = job.need === "leak";
      need(".now", form).hidden = !leak;
      need('[type="submit"] span', form).textContent = leak ? "Call me back" : "Choose a day";
      chips();
    }
    if (!focus) return;
    const legend = need("legend", need(`[data-step="${name}"]`, form));
    legend.focus({ preventScroll: true });
    if (legend.getBoundingClientRect().top < 70) scrollTo(0, 0);
  };
  const next = () => go(at + 1);

  const rough = () => {
    try {
      return String(sessionStorage.getItem("lapwing.rough") ?? "").slice(0, 80);
    } catch {
      return "";
    }
  };
  function chips() {
    const list = [NEEDS[job.need], job.need !== "leak" && job.roof, rough()].filter(Boolean);
    if (job.photos.length)
      list.push(`${job.photos.length} ${job.photos.length === 1 ? "photo" : "photos"}`);
    need(".chips", form).replaceChildren(...list.map((t) => el("li", "", String(t))));
  }

  /** Picture cards. A click answers and moves on. Arrow keys only choose; Enter moves on.
   * @param {HTMLElement} box @param {string} name @param {Record<string,string>} words @param {(id:string)=>string} pic @param {(id:string)=>void} done */
  function tiles(box, name, words, pic, done) {
    for (const [id, text] of Object.entries(words)) {
      const l = el("label");
      const i = el("input");
      i.type = "radio";
      i.name = name;
      i.value = id;
      const src = pic(id);
      if (src) {
        const p = el("img");
        p.src = src;
        p.alt = "";
        p.width = 560;
        p.height = 380;
        l.append(i, p, ring(), el("span", "", text));
      } else {
        l.classList.add("plain");
        l.append(i, el("span", "", text));
      }
      box.append(l);
      l.addEventListener("click", (e) => {
        if (!e.detail) return;
        tick();
        setTimeout(() => done(id), still ? 60 : 420); // long enough to see the ring close
      });
      i.addEventListener("keydown", (e) => {
        if (e.key !== "Enter") return;
        e.preventDefault();
        i.checked = true;
        done(id);
      });
    }
  }
  tiles(
    need(".book-needs"),
    "need",
    NEEDS,
    (id) => `${ROOT}need/${id}.webp`,
    (id) => {
      job.need = /** @type {Need} */ (id);
      go(1);
    },
  );
  tiles(
    need(".book-roofs"),
    "roof",
    ROOF_NOW,
    (id) => (id === "unsure" ? "" : `${ROOT}mat/${id}-s.webp`),
    (id) => {
      job.roof = ROOF_NOW[/** @type {keyof typeof ROOF_NOW} */ (id)];
      next();
    },
  );

  // Photos are made small here, in the visitor's browser, before anything keeps them.
  const shots = need(".shots");
  const drawShots = () =>
    shots.replaceChildren(
      ...job.photos.map((src, n) => {
        const li = el("li");
        const i = el("img");
        i.src = src;
        i.alt = `Your photo ${n + 1}`;
        const b = el("button", "", "Remove");
        b.type = "button";
        b.setAttribute("aria-label", `Remove photo ${n + 1}`);
        b.addEventListener("click", () => {
          job.photos.splice(n, 1);
          drawShots();
        });
        li.append(i, b);
        return li;
      }),
    );
  field("photos").addEventListener("change", async () => {
    const files = [...(field("photos").files ?? [])];
    for (const f of files.slice(0, MAX_PHOTOS - job.photos.length)) {
      const small = await shrink(f);
      if (small) job.photos.push(small);
    }
    field("photos").value = "";
    drawShots();
  });
  need("[data-next]", form).addEventListener("click", next);
  back.addEventListener("click", () => go(at - 1));

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (path()[at] !== "who") return;
    const bad = problems({
      name: field("name").value,
      phone: field("phone").value,
      town: field("town").value,
    });
    const order = ["name", "phone", "town"];
    for (const k of order) {
      const f = field(k);
      need(`#e-${k}`).textContent = bad[k] ?? "";
      f.setAttribute("aria-invalid", String(k in bad));
      if (bad[k]) f.setAttribute("aria-describedby", `e-${k}`);
      else f.removeAttribute("aria-describedby");
    }
    const first = order.find((k) => bad[k]);
    if (first) return field(first).focus();
    if (job.need === "leak") finish();
    else next();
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
      b.addEventListener("click", () => finish({ day: d, name: day, window: t }));
      row.append(b);
    }
    grid.append(row);
  }

  /** @param {{day:Date, name:string, window:string}} [visit] nothing when it is a leak and we call back */
  function finish(visit) {
    const name = field("name").value.trim();
    const town = field("town").value.trim();
    const now = Date.now();
    const slot = visit ? `${visit.name}, ${visit.window}` : undefined;
    const text = textFor(visit ? "asked" : "leak", { name, slot });
    const leads = readLeads();
    leads.unshift({
      id: `w${now}`,
      name,
      town,
      phone: phone(field("phone").value),
      need: NEEDS[job.need],
      stage: "new",
      value: 0,
      at: now,
      source: "Website",
      slot,
      roof: job.roof || undefined,
      said: field("said").value.trim() || undefined,
      rough: rough() || undefined,
      photos: job.photos.length ? [...job.photos] : undefined,
      prefers: field("prefers").value,
      notes: [{ from: "us", text, at: now }],
    });
    saveLeads(leads);

    form.hidden = true;
    need(".book-sub").hidden = true;
    const done = need(".booked");
    done.hidden = false;
    need("h2", done).textContent = visit ? `See you ${slot}` : "We are calling you now";
    const plan = visit
      ? [
          ["The evening before", "A text to remind you, with the roofer's name."],
          ["On the day", "He texts when he leaves the yard and rings the bell before he climbs."],
          ["The same day", "Your report, with a photo of everything we found and three prices."],
        ]
      : [
          ["Now", "Put a bucket under it and stay off the roof."],
          ["Within 15 minutes", "A roofer calls. If you miss it, he texts and tries again."],
          ["Today", "We cover the hole first and talk about repairs afterwards."],
        ];
    need(".booked-next", done).replaceChildren(
      ...plan.map(([h, t]) => {
        const li = el("li");
        li.append(el("h3", "", h), el("p", "", t));
        return li;
      }),
    );
    const cal = /** @type {HTMLAnchorElement} */ (need(".booked-cal", done));
    cal.hidden = !visit;
    if (visit)
      cal.href = URL.createObjectURL(
        new Blob([calendar(visit.day, visit.window, town)], { type: "text/calendar" }),
      );
    scrollTo(0, 0);
    need("h2", done).focus();
    setTimeout(() => {
      chat.querySelector(".phone-mid")?.remove();
      chat.append(el("p", "bubble us pop", text));
    }, 700);
  }
  need("[data-again]").addEventListener("click", () => {
    form.reset();
    job.photos = [];
    job.roof = "";
    drawShots();
    form.hidden = false;
    need(".book-sub").hidden = false;
    need(".booked").hidden = true;
    go(0);
  });

  const asked = location.hash.slice(1);
  if (asked in NEEDS) {
    /** @type {HTMLInputElement} */ (need(`input[value="${asked}"]`, form)).checked = true;
    job.need = /** @type {Need} */ (asked);
    go(1, false);
  } else go(0, false);
}
