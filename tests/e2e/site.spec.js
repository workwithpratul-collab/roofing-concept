import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const PAGES = [
  "",
  "replacement/",
  "repairs/",
  "storm/",
  "materials/",
  "cost/",
  "work/",
  "areas/",
  "about/",
  "book/",
  "desk/",
];

/** @param {import("@playwright/test").Page} page @param {string} url */
async function visit(page, url) {
  await page.addInitScript(() => (sessionStorage.seen = "1"));
  await page.goto(`/${url}`);
}
/** Scrolls so a tall section is part of the way through. @param {import("@playwright/test").Page} page @param {string} sel @param {number} f */
const through = (page, sel, f) =>
  page.evaluate(
    ([s, k]) => {
      const r = /** @type {Element} */ (document.querySelector(String(s))).getBoundingClientRect();
      scrollTo(0, r.top + scrollY + (r.height - innerHeight) * Number(k));
    },
    [sel, f],
  );

for (const url of PAGES)
  test(`/${url} reads well, fits the screen and has no errors`, async ({ page }) => {
    /** @type {string[]} */
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    await visit(page, url);
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(1600);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
    ).toBeLessThanOrEqual(0);
    expect(await page.locator("h1").count()).toBe(1);
    await expect(page.getByText("Concept website", { exact: false }).last()).toBeAttached();
    const axe = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(
      axe.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" | ")}`),
    ).toEqual([]);
    expect(errors).toEqual([]);
  });

test("the opening plays once and gives way to the page", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".opening")).toHaveCount(0, { timeout: 25000 });
  await expect(page.locator("html")).toHaveClass(/shown/);
  await page.reload();
  await expect(page.locator(".opening")).toHaveCount(0);
});

test("a weak spot opens, compares by keyboard and closes again", async ({ page }) => {
  await visit(page, "");
  await page.waitForTimeout(1200);
  await through(page, "#stage", 0.85);
  const ring = page.locator('.spot[data-spot="chimney"]');
  await expect(ring).toBeVisible();
  await ring.focus();
  await page.keyboard.press("Enter");
  const title = page.getByRole("heading", { name: "The chimney" });
  await expect(title).toBeFocused({ timeout: 15000 });
  await page.waitForTimeout(1600);
  const range = page.locator(".close input");
  await range.focus();
  const before = Number(await range.inputValue());
  await page.keyboard.press("ArrowRight");
  expect(Number(await range.inputValue())).toBeGreaterThan(before);
  await page.locator(".close-next").click();
  await expect(page.getByRole("heading", { name: "The valley" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(ring).toBeFocused();
});

test("another roof is laid on the house, with its own facts", async ({ page }) => {
  await visit(page, "");
  await through(page, "#roofs", 0);
  await page.getByRole("radio", { name: "Standing seam" }).check({ force: true });
  await expect(page.locator(".roofs-years")).toHaveText("40 to 60 years");
  await expect(page.locator(".roofs-link")).toHaveAttribute("href", /cost\/#seam$/);
});

test("the calculator follows the slope and the material", async ({ page }) => {
  await visit(page, "cost/#slate");
  const out = page.locator(".cost-range");
  await expect(out).toHaveText("$32,000 to $64,000");
  const peak = page.getByRole("slider", { name: "Roof slope" });
  await peak.focus();
  for (let i = 0; i < 4; i++) await page.keyboard.press("ArrowUp");
  await expect(peak).toHaveAttribute("aria-valuenow", "12");
  await expect(out).not.toHaveText("$32,000 to $64,000");
  await page.getByRole("radio", { name: "Architectural shingle" }).check({ force: true });
  await expect(out).toContainText("$11,000");
});

test("a booking reaches the lead board", async ({ page }) => {
  await visit(page, "book/");
  await page.locator(".book-needs label").first().click();
  await page.getByRole("button", { name: "Choose a day" }).click();
  await expect(page.locator("#e-town")).not.toBeEmpty();
  await expect(page.getByLabel("Street and town")).toBeFocused();
  await page.getByLabel("Street and town").fill("12 Mill Lane, Alder Falls");
  await page.getByLabel("Your name").fill("Test Person");
  await page.getByLabel("Mobile number").fill("(860) 555-0177");
  await page.getByRole("button", { name: "Choose a day" }).click();
  await page.locator(".days-grid button").first().click();
  await expect(page.getByRole("heading", { name: /See you/ })).toBeFocused();
  await expect(page.locator(".phone-chat")).toContainText("Hi Test");
  await page.getByRole("link", { name: "See it arrive on the lead board" }).click();
  const card = page.locator(".card", { hasText: "Test Person" });
  await expect(card).toContainText("It is leaking now");
  await card.getByRole("button", { name: /Move to check booked/ }).click();
  await expect(
    page.locator('[data-stage="booked"] .card', { hasText: "Test Person" }),
  ).toBeVisible();
});

test("a missed call answers itself", async ({ page }) => {
  await visit(page, "desk/");
  await page.getByRole("button", { name: "Let a call go unanswered" }).click();
  await expect(page.locator(".ringing")).toBeVisible();
  const card = page.locator(".card", { hasText: "missed call" }).first();
  await expect(card).toBeVisible({ timeout: 8000 });
  await expect(card).toContainText("It is leaking now", { timeout: 8000 });
  await card.locator(".card-open").click();
  await expect(page.getByRole("dialog")).toContainText("we were on a roof");
});

test("the menu opens, holds focus and closes with Escape", async ({ page, isMobile }) => {
  test.skip(!isMobile, "links are visible on a wide screen");
  await visit(page, "about/");
  await page.getByRole("button", { name: "Open menu" }).click();
  await expect(page.getByRole("dialog", { name: "Menu" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Open menu" })).toBeFocused();
});

test("everything is still there with motion turned off", async ({ browser }) => {
  const page = await (await browser.newContext({ reducedMotion: "reduce" })).newPage();
  await page.goto("/");
  await expect(page.locator(".opening")).toHaveCount(0);
  await expect(page.locator("h1")).toBeVisible();
  await page.goto("/storm/");
  await expect(page.locator(".wind-name")).toHaveText("Gale");
});

test("without WebGL the house, the storm and a weak spot still show", async ({ page }) => {
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    // @ts-expect-error only the one kind is refused
    HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
      return kind === "webgl2" ? null : get.call(this, kind, ...rest);
    };
  });
  await page.goto("/");
  await expect(page.locator(".opening")).toHaveCount(0);
  await expect(page.locator("html")).toHaveClass(/shown/);
  await expect(page.locator("#house")).toHaveCSS("background-image", /slate/);
  await through(page, "#stage", 0.85);
  await page.locator('.spot[data-spot="pipe"]').click();
  await expect(page.getByRole("heading", { name: "The vent pipe" })).toBeVisible();
  await page.goto("/storm/");
  await expect(page.locator(".wind-name")).toHaveText("Gale");
});
