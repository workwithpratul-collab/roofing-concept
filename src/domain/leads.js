// The office's list of jobs: what a lead is, which way it moves, and what gets texted when.

export const STAGES = /** @type {const} */ (["new", "booked", "quoted", "won"]);
/** @typedef {typeof STAGES[number]} Stage */
export const STAGE_NAMES = { new: "New", booked: "Check booked", quoted: "Quote sent", won: "Won" };
/** @typedef {{from:"us"|"them", text:string, at:number}} Note */
/** @typedef {{id:string, name:string, town:string, phone:string, need:string, stage:Stage, value:number, at:number, source:string, notes:Note[], sample?:boolean, slot?:string}} Lead */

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

/** The text that goes out by itself when a job reaches a stage. @param {Stage|"missed"|"asked"} stage @param {Pick<Lead,"name"|"slot">} lead */
export function textFor(stage, lead) {
  const name = lead.name.split(" ")[0];
  if (stage === "missed")
    return "Sorry we missed you, we were on a roof. Is it leaking now, or can it wait for a call back this afternoon? Reply LEAK or CALL.";
  if (stage === "asked")
    return `Hi ${name}, Lapwing Roofing here. We have you down for ${lead.slot ?? "a roof check"}. A roofer will text when he leaves the yard. Reply here to change it.`;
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
  /** @param {string} id @param {string} name @param {string} town @param {string} need @param {Stage} stage @param {number} value @param {number} age @param {string} source @param {Note[]} notes @returns {Lead} */
  const lead = (id, name, town, need, stage, value, age, source, notes) => ({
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
  });
  return [
    lead("s1", "Sample: Dana", "Alder Falls", "It is leaking now", "new", 0, 0.3 * h, "Website", [
      { from: "them", text: "Water is coming in beside the chimney.", at: now - 0.3 * h },
      {
        from: "us",
        text: "Hi Dana, a roofer is calling you now. Put a bucket under it and stay off the roof.",
        at: now - 0.299 * h,
      },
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
