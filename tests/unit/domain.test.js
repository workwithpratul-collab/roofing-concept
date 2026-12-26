import { describe, expect, it } from "vitest";
import { angle, estimate, slopeFactor } from "../../src/domain/estimate.js";
import { openDays, phone, problems } from "../../src/domain/booking.js";
import { ago, move, samples, STAGES, textFor } from "../../src/domain/leads.js";
import { windAt } from "../../src/domain/wind.js";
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
    const days = openDays(new Date(2026, 11, 25)); // a Friday
    expect(days.map((d) => d.getDay())).toEqual([1, 2, 3, 4, 5]);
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
