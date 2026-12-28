// The office's list of jobs: what a lead is, which way it moves, and what gets texted when.

export const STAGES = /** @type {const} */ (["new", "booked", "quoted", "won"]);
/** @typedef {typeof STAGES[number]} Stage */
export const STAGE_NAMES = { new: "New", booked: "Check booked", quoted: "Quote sent", won: "Won" };
/** @typedef {{from:"us"|"them", text:string, at:number}} Note */
/** @typedef {{id:string, name:string, town:string, phone:string, need:string, stage:Stage, value:number, at:number, source:string, notes:Note[], sample?:boolean, slot?:string, roof?:string, said?:string, rough?:string, photos?:string[], prefers?:string}} Lead */

/** @param {Lead} lead @param {1|-1} step @param {number} now @returns {Lead} */
export function move(lead, step, now) {
  const stage = STAGES[Math.min(STAGES.length - 1, Math.max(0, STAGES.indexOf(lead.stage) + step))];
  if (stage === lead.stage) return lead;
  const text = step > 0 ? textFor(stage, lead) : "";
  return {
    ...lead,
    stage,
    notes: text ? [...lead.notes, { from: "us", text, at: now }] : lead.notes,
  };
}

/** The text that goes out by itself when a job reaches a stage. @param {Stage|"missed"|"asked"|"leak"} stage @param {Pick<Lead,"name"|"slot">} lead */
export function textFor(stage, lead) {
  const name = lead.name.split(" ")[0];
  if (stage === "missed")
    return "Sorry we missed you, we were on a roof. Is it leaking now, or can it wait for a call back this afternoon? Reply LEAK or CALL.";
  if (stage === "asked")
    return `Hi ${name}, Lapwing Roofing here. We have you down for ${lead.slot ?? "a roof check"}. A roofer will text when he leaves the yard. Reply here to change it.`;
  if (stage === "leak")
    return `Hi ${name}, a roofer is calling you now. Put a bucket under it and stay off the roof, please.`;
  if (stage === "booked")
    return `Hi ${name}, your roof check is booked. We will send photos of everything we find.`;
  if (stage === "quoted")
    return `Hi ${name}, your quote is ready, with a photo beside every line. Any questions, just reply.`;
  if (stage === "won")
    return `Thank you, ${name}. We will order your roof today and text you the start date.`;
  return "";
}

/** What the board does next by itself. @param {Lead} lead */
export const nextStep = (lead) =>
  ({
    new: "Call back. If nobody answers, a text goes in 5 minutes.",
    booked: "A reminder goes out the evening before.",
    quoted: "A friendly check-in goes out after 2 days.",
    won: "A review request goes out when the job is signed off.",
  })[lead.stage];

/** @param {number} at @param {number} now */
export function ago(at, now) {
  const m = Math.max(0, Math.round((now - at) / 60000));
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  if (m < 1440) return `${Math.round(m / 60)} h ago`;
  const d = Math.round(m / 1440);
  return `${d} ${d === 1 ? "day" : "days"} ago`;
}

/** Made-up jobs so the board is not empty. @param {number} now @returns {Lead[]} */
export function samples(now) {
  const h = 3600e3;
  /** @param {string} id @param {string} name @param {string} town @param {string} need @param {Stage} stage @param {number} value @param {number} age @param {string} source @param {Note[]} notes @param {Partial<Lead>} [more] @returns {Lead} */
  const lead = (id, name, town, need, stage, value, age, source, notes, more = {}) => ({
    id,
    name,
    town,
    need,
    stage,
    value,
    source,
    notes,
    at: now - age,
    phone: "8605550100",
    sample: true,
    ...more,
  });
  return [
    lead("s1", "Sample: Dana", "Alder Falls", "It is leaking now", "new", 0, 0.3 * h, "Website", [
      { from: "them", text: "Water is coming in beside the chimney.", at: now - 0.3 * h },
      { from: "us", text: textFor("leak", { name: "Dana" }), at: now - 0.299 * h },
    ]),
    lead("s2", "Sample: Theo", "Quarry Hill", "It is getting old", "booked", 0, 20 * h, "Phone", [
      {
        from: "us",
        text: "Hi Theo, your roof check is booked. We will send photos of everything we find.",
        at: now - 19 * h,
      },
    ]),
    lead(
      "s3",
      "Sample: Marguerite",
      "West Barrow",
      "I want a new roof",
      "quoted",
      48500,
      52 * h,
      "Website",
      [
        {
          from: "us",
          text: "Hi Marguerite, your quote is ready, with a photo beside every line. Any questions, just reply.",
          at: now - 50 * h,
        },
        { from: "them", text: "Thank you. Is the copper included?", at: now - 47 * h },
        { from: "us", text: "It is, on every valley and around the chimney.", at: now - 46.8 * h },
      ],
    ),
    lead(
      "s4",
      "Sample: Ruiz family",
      "Millbrook Green",
      "A storm hit it",
      "quoted",
      17200,
      30 * h,
      "Missed call",
      [
        { from: "us", text: textFor("missed", { name: "" }), at: now - 30 * h },
        { from: "them", text: "CALL", at: now - 29.9 * h },
      ],
    ),
    lead(
      "s5",
      "Sample: Pell House",
      "Alder Falls",
      "I want a new roof",
      "won",
      86000,
      200 * h,
      "Referral",
      [
        {
          from: "us",
          text: "Thank you, Pell. We will order your roof today and text you the start date.",
          at: now - 90 * h,
        },
      ],
    ),
  ];
}

const MIN = 60e3;
/** Has a person, not only the automatic text, still to answer? @param {Lead} lead */
const unanswered = (lead) => lead.stage === "new";

/** How long a new lead has waited, and whether that is too long. @param {Lead} lead @param {number} now */
export function waiting(lead, now) {
  if (!unanswered(lead)) return null;
  const minutes = Math.max(0, Math.round((now - lead.at) / MIN));
  return { minutes, late: minutes >= 5 };
}

/** The short list for this morning: who to ring first and why. @param {Lead[]} leads @param {number} now @returns {{lead:Lead, why:string, act:string}[]} */
export function today(leads, now) {
  /** @type {{lead:Lead, why:string, act:string, rank:number}[]} */
  const list = [];
  for (const lead of leads) {
    const age = now - lead.at;
    const leak = /leak/i.test(lead.need);
    const asked = lead.notes.at(-1)?.from === "them";
    if (unanswered(lead))
      list.push({
        lead,
        why: leak ? "Water is coming in." : "Nobody has called back yet.",
        act: "Call",
        rank: (leak ? 0 : 10) - Math.min(9, age / 36e5),
      });
    else if (lead.stage === "quoted" && asked)
      list.push({ lead, why: "Wrote back and is waiting for an answer.", act: "Reply", rank: 20 });
    else if (lead.stage === "quoted" && age > 2 * 864e5)
      list.push({
        lead,
        why: `Has had the quote for ${ago(lead.at, now).replace(" ago", "")}.`,
        act: "Follow up",
        rank: 30 - lead.value / 1e5,
      });
  }
  return list.sort((a, b) => a.rank - b.rank).slice(0, 4);
}

/** What each way of finding you has brought in, best first. @param {Lead[]} leads */
export function bySource(leads) {
  /** @type {Map<string,{name:string, leads:number, open:number, won:number}>} */
  const all = new Map();
  for (const l of leads) {
    const s = all.get(l.source) ?? { name: l.source, leads: 0, open: 0, won: 0 };
    s.leads++;
    if (l.stage === "won") s.won += l.value;
    if (l.stage === "quoted") s.open += l.value;
    all.set(l.source, s);
  }
  return [...all.values()].sort((a, b) => b.won - a.won || b.open - a.open || b.leads - a.leads);
}

/** Everything a roofer needs before he calls, as plain text he can paste anywhere. @param {Lead} l @param {string} phone */
export const summary = (l, phone) =>
  [
    `${l.name}, ${phone}`,
    `Where: ${l.town}`,
    `Problem: ${l.need}`,
    l.roof && `Roof now: ${l.roof}`,
    l.said && `In their words: ${l.said}`,
    l.rough && `Rough price they saw: ${l.rough}`,
    l.photos?.length && `Photos: ${l.photos.length}`,
    l.slot && `Visit: ${l.slot}`,
    l.prefers && `Prefers: ${l.prefers}`,
    `Came from: ${l.source}`,
  ]
    .filter(Boolean)
    .join("\n");

/** Answers the office sends most, ready to go with one tap. @param {Lead} l */
export function replies(l) {
  const name = l.name.replace("Sample: ", "").split(" ")[0];
  return [
    `Hi ${name}, is now a good time to talk? It takes five minutes.`,
    `Hi ${name}, could you send a photo from the ground? It helps us bring the right ladder.`,
    `Hi ${name}, any questions about the quote? I can walk you through it on the phone.`,
  ];
}
