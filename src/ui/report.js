// The report page: photos of what was found, three prices, and an approval that lands on the lead board.
import { ROOT } from "../config.js";
import { readLeads, saveLeads } from "../data/store.js";
import { dollars, monthly } from "../domain/estimate.js";
import { textFor } from "../domain/leads.js";
import { choice, CHOICES, FINDINGS, WHEN } from "../domain/report.js";
import { el, need } from "./dom.js";
import { tick } from "./feel.js";
import { startPad } from "./pad.js";

export function startReport() {
  const id = decodeURIComponent(location.hash.slice(1));
  const lead = readLeads().find((l) => l.id === id);
  if (lead) need(".rep-who").textContent = `For ${lead.name}, ${lead.town}. Sample findings.`;

  need(".finds").replaceChildren(
    ...FINDINGS.map((f) => {
      const li = el("li");
      const pic = el("img");
      pic.src = `${ROOT}report/${f.id}.webp`;
      pic.alt = f.title;
      pic.width = 960;
      pic.height = 640;
      pic.loading = "lazy";
      const words = el("div");
      const tag = el("p", `tag ${f.when}`, WHEN[f.when]);
      const later = el("p", "later");
      later.append(el("strong", "", "If you wait: "), f.later);
      words.append(
        tag,
        el("h3", "", f.title),
        el("p", "", f.text),
        later,
        el("p", "find-cost num", dollars(f.cost)),
      );
      li.append(pic, words);
      return li;
    }),
  );

  const form = /** @type {HTMLFormElement} */ (need(".deal-form"));
  const box = need(".deals", form);
  for (const c of CHOICES) {
    const l = el("label");
    const i = el("input");
    i.type = "radio";
    i.name = "deal";
    i.value = c.id;
    i.checked = c.id === "sound";
    const w = el("span", "deal-card");
    w.append(
      el("strong", "", c.name),
      el("b", "num", dollars(c.cost)),
      el("span", "", c.text),
      el("span", "soft-light", `${c.lasts}. ${c.days}.`),
    );
    if (c.advice) w.append(el("em", "", c.advice));
    l.append(i, w);
    box.append(l);
  }
  const picked = () => choice(String(new FormData(form).get("deal")));
  const sum = () => {
    const c = picked();
    need(".sign-sum", form).textContent =
      `${c.name}, ${dollars(c.cost)}. ` +
      (c.cost > 3000
        ? `About ${dollars(monthly(c.cost, 9, 10))} a month over 10 years at 9 percent, if you would rather spread it.`
        : "Payable when the work is done.");
  };
  box.addEventListener("change", sum);
  sum();

  const signed = startPad(need(".pad", form));
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = /** @type {HTMLInputElement} */ (need("#r-name", form));
    const ok = name.value.trim().split(/\s+/).length >= 2;
    need("#e-sign").textContent = ok ? "" : "We need your first and last name.";
    name.setAttribute("aria-invalid", String(!ok));
    if (!ok) {
      name.setAttribute("aria-describedby", "e-sign");
      return name.focus();
    }
    const c = picked();
    const who = name.value.trim();
    const now = Date.now();
    const leads = readLeads();
    const won = {
      ...(lead ?? {
        id: `r${now}`,
        name: who,
        town: "From the sample report",
        phone: "8605550100",
        need: "Two leaks",
        source: "Website",
        at: now,
        notes: [],
        sample: true,
      }),
      stage: /** @type {const} */ ("won"),
      value: c.cost,
    };
    won.notes = [
      ...won.notes,
      { from: "them", text: `Approved: ${c.name}, ${dollars(c.cost)}.`, at: now },
      { from: "us", text: textFor("won", { name: who }), at: now },
    ];
    saveLeads([won, ...leads.filter((l) => l.id !== won.id)]);
    form.hidden = true;
    need(".deal-words").hidden = true;
    const done = need(".signed");
    done.hidden = false;
    need(".signed-line", done).textContent =
      `${who} chose "${c.name}" for ${dollars(c.cost)}. The office sees it straight away.`;
    const ink = signed();
    if (ink) {
      const i = el("img", "signed-ink");
      i.src = ink;
      i.alt = `Signature of ${who}`;
      need(".signed-line", done).after(i);
    }
    tick(20);
    need("h2", done).focus();
  });
}
