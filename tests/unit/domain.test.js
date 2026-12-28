import { describe, expect, it } from "vitest";
import { angle, estimate, HOUSES, monthly, quick, slopeFactor } from "../../src/domain/estimate.js";
import {
  calendar,
  hours,
  NEEDS,
  openDays,
  PATHS,
  phone,
  problems,
} from "../../src/domain/booking.js";
import {
  ago,
  bySource,
  move,
  samples,
  STAGES,
  summary,
  textFor,
  today,
  waiting,
} from "../../src/domain/leads.js";
import { windAt } from "../../src/domain/wind.js";
import { CHOICES, choice, FINDINGS } from "../../src/domain/report.js";
import { findTown } from "../../src/domain/areas.js";

describe("estimate", () => {
  const job = /** @type {const} */ ({
    footprint: 1500,
    pitch: 8,
    material: "shingle",
    storeys: 2,
    layers: 1,
  });
  it("a 12 in 12 roof is 41% bigger than the ground under it", () => {
    expect(slopeFactor(12)).toBeCloseTo(1.414, 3);
    expect(angle(12)).toBe(45);
  });
  it("steeper, taller and extra layers all cost more", () => {
    const base = estimate(job).low;
    expect(estimate({ ...job, pitch: 12 }).low).toBeGreaterThan(base);
    expect(estimate({ ...job, storeys: 3 }).low).toBeGreaterThan(base);
    expect(estimate({ ...job, layers: 2 }).low).toBeGreaterThan(base);
    expect(estimate({ ...job, material: "slate" }).low).toBeGreaterThan(base);
  });
  it("low is always under high, and nonsense gives nothing", () => {
    const e = estimate(job);
    expect(e.low).toBeLessThan(e.high);
    expect(estimate({ ...job, footprint: 0 }).high).toBe(0);
  });
});
describe("booking", () => {
  it("offers working days only", () => {
    const days = openDays(new Date(2027, 0, 8)); // a Friday
    expect(days.map((d) => d.getDay())).toEqual([1, 2, 3, 4, 5]);
  });
  it("does not offer New Year's Day", () => {
    const days = openDays(new Date(2026, 11, 30));
    expect(days.map((d) => d.getDate())).toEqual([31, 4, 5, 6, 7]);
  });
  it("reads US phone numbers however they are typed", () => {
    expect(phone("+1 (860) 555-0142")).toBe("8605550142");
    expect(phone("555-0142")).toBe("");
    expect(phone("1234567890")).toBe("");
  });
  it("says what is missing", () => {
    expect(Object.keys(problems({ name: "", phone: "12", town: "" }))).toEqual([
      "name",
      "phone",
      "town",
    ]);
    expect(problems({ name: "Jo", phone: "8605550142", town: "12 Mill Lane" })).toEqual({});
  });
});
describe("leads", () => {
  const [lead] = samples(1e12);
  it("moves one stage at a time and texts the customer", () => {
    const next = move(lead, 1, 1e12);
    expect(next.stage).toBe("booked");
    expect(next.notes.at(-1)?.text).toContain("booked");
    expect(lead.stage).toBe("new");
  });
  it("stops at both ends, and going back sends nothing", () => {
    expect(move(lead, -1, 0)).toBe(lead);
    const won = { ...lead, stage: STAGES[3] };
    expect(move(won, 1, 0)).toBe(won);
    expect(move(won, -1, 0).notes).toHaveLength(lead.notes.length);
  });
  it("marks every made-up lead as a sample", () => {
    expect(samples(0).every((l) => l.sample && l.name.startsWith("Sample"))).toBe(true);
  });
  it("tells time in plain words", () => {
    expect(ago(0, 30e3)).toBe("1 min ago");
    expect(ago(0, 86400e3)).toBe("1 day ago");
    expect(textFor("missed", { name: "" })).toContain("LEAK");
  });
});
describe("wind and towns", () => {
  it("slates start to come off at 47 mph", () => {
    expect(windAt(46).name).toBe("Gale");
    expect(windAt(47).effect).toContain("slates");
    expect(windAt(3).name).toBe("Breeze");
  });
  it("finds a town from a few letters", () => {
    expect(findTown("quarry")?.name).toBe("Quarry Hill");
    expect(findTown("x")).toBeUndefined();
  });
});

describe("quick prices and payments", () => {
  it("a bigger house always costs more", () => {
    const lows = Object.keys(HOUSES).map(
      (h) => quick(/** @type {keyof typeof HOUSES} */ (h), "shingle").low,
    );
    expect([...lows].sort((a, b) => a - b)).toEqual(lows);
    expect(new Set(lows).size).toBe(3);
  });
  it("works out a month, with and without interest", () => {
    expect(monthly(12000, 0, 10)).toBe(100);
    expect(monthly(10000, 12, 1)).toBeCloseTo(888.49, 1);
  });
});
describe("the booking path", () => {
  it("a leak goes straight to the phone number", () => {
    expect(PATHS.leak).toEqual(["need", "who"]);
    for (const n of Object.keys(NEEDS))
      expect(PATHS[/** @type {keyof typeof PATHS} */ (n)][0]).toBe("need");
  });
  it("writes a calendar file with the right hours and safe text", () => {
    expect(hours("12 to 3")).toEqual({ from: 12, to: 15 });
    const c = calendar(new Date(2027, 0, 5), "8 to 11", "12 Mill Lane, Alder Falls\nEND:VEVENT");
    expect(c).toContain("DTSTART:20270105T080000");
    expect(c).toContain("DTEND:20270105T110000");
    expect(c).toContain("12 Mill Lane\\, Alder Falls END:VEVENT");
    expect(c.match(/\r\nEND:VEVENT/g)).toHaveLength(1);
  });
});
describe("the morning list", () => {
  const now = 1e12;
  const leads = samples(now);
  it("puts water coming in first", () => {
    const list = today(leads, now);
    expect(list[0].lead.name).toContain("Dana");
    expect(list.map((x) => x.act)).toEqual(["Call", "Reply", "Follow up"]);
  });
  it("calls five minutes late, and stops the clock once someone has answered", () => {
    expect(waiting({ ...leads[0], at: now - 4 * 60e3 }, now)).toEqual({ minutes: 4, late: false });
    expect(waiting(leads[0], now)?.late).toBe(true);
    expect(waiting(leads[1], now)).toBeNull();
  });
  it("adds up money by where it came from, best first", () => {
    const rows = bySource(leads);
    expect(rows[0]).toMatchObject({ name: "Referral", won: 86000 });
    expect(rows.reduce((n, r) => n + r.leads, 0)).toBe(leads.length);
  });
  it("sums a lead up without empty lines", () => {
    const text = summary(leads[0], "(860) 555-0100");
    expect(text).toContain("Problem: It is leaking now");
    expect(text).not.toMatch(/undefined|\n\n/);
  });
});
describe("the report", () => {
  it("prices follow from what was found", () => {
    expect(CHOICES[1].cost).toBe(FINDINGS.reduce((n, f) => n + f.cost, 0));
    expect(CHOICES[0].cost).toBeLessThan(CHOICES[1].cost);
    expect(choice("nonsense").id).toBe("sound");
  });
});
