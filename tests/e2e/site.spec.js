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
  "report/",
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
  const price = await page.locator(".roofs-total").textContent();
  await page.getByRole("radio", { name: "Large" }).check({ force: true });
  await expect(page.locator(".roofs-total")).not.toHaveText(String(price));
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

const PIXEL = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);

test("a booking with a photo reaches the lead board", async ({ page }) => {
  await visit(page, "book/");
  await page.locator(".book-needs label", { hasText: "It is getting old" }).click();
  await page.locator(".book-roofs label", { hasText: "Slate" }).click();
  await page
    .locator('input[type="file"]')
    .setInputFiles({ name: "roof.png", mimeType: "image/png", buffer: PIXEL });
  await expect(page.getByAltText("Your photo 1")).toBeVisible();
  await page.getByLabel("In your own words").fill("A slate slid into the gutter");
  await page.getByRole("button", { name: "Carry on" }).click();
  await expect(page.locator(".chips")).toContainText("Slate");
  await page.getByRole("button", { name: "Choose a day" }).click();
  await expect(page.locator("#e-town")).not.toBeEmpty();
  await expect(page.getByLabel("Your name")).toBeFocused();
  await page.getByLabel("Street and town").fill("12 Mill Lane, Alder Falls");
  await page.getByLabel("Your name").fill("Test Person");
  await page.getByLabel("Mobile number").fill("(860) 555-0177");
  // Going back and forward keeps every answer.
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await expect(page.getByLabel("In your own words")).toHaveValue("A slate slid into the gutter");
  await page.getByRole("button", { name: "Carry on" }).click();
  await page.getByRole("button", { name: "Choose a day" }).click();
  await page.locator(".days-grid button").first().click();
  await expect(page.getByRole("heading", { name: /See you/ })).toBeFocused();
  await expect(page.locator(".phone-chat")).toContainText("Hi Test");
  await expect(page.getByRole("link", { name: "Add it to my calendar" })).toHaveAttribute(
    "href",
    /^blob:/,
  );
  await page.getByRole("link", { name: "See this booking arrive on the lead board" }).click();
  const card = page.locator(".card", { hasText: "Test Person" });
  await expect(card).toContainText("It is getting old");
  await card.locator(".card-open").click();
  const lead = page.getByRole("dialog");
  await expect(lead).toContainText("A slate slid into the gutter");
  await expect(lead.getByAltText(/Photo 1 from/)).toBeVisible();
  await lead.getByRole("button", { name: /is now a good time to talk/ }).click();
  await expect(lead.locator(".lead-chat")).toContainText("is now a good time to talk");
  await lead.getByRole("button", { name: "Close" }).click();
  await card.getByRole("button", { name: /Move to check booked/ }).click();
  await expect(
    page.locator('[data-stage="booked"] .card', { hasText: "Test Person" }),
  ).toBeVisible();
});

test("a leak skips the questions and can be done by keyboard", async ({ page }) => {
  await visit(page, "book/");
  const leak = page.getByRole("radio", { name: "It is leaking now" });
  await leak.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("link", { name: "Call (860) 555-0142" })).toBeVisible();
  await page.getByLabel("Street and town").fill("12 Mill Lane");
  await page.getByLabel("Your name").fill("Wet Person");
  await page.getByLabel("Mobile number").fill("8605550177");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "We are calling you now" })).toBeFocused();
  await page.goto("/desk/");
  await expect(page.locator(".first-list li").first()).toContainText(/Water is coming in/);
});

test("the price from the calculator travels to the booking", async ({ page }) => {
  await visit(page, "cost/");
  await expect(page.locator(".pay-month")).toContainText("a month");
  await page.getByRole("link", { name: "Get the exact number" }).click();
  await page.locator(".book-roofs label", { hasText: "Not sure" }).click();
  await page.getByRole("button", { name: "Carry on" }).click();
  await expect(page.locator(".chips")).toContainText("Natural slate, $32,000 to $64,000");
});

test("the view from the roof turns, and shows the roof before and after", async ({ page }) => {
  await visit(page, "");
  const top = page.locator("#top");
  await top.scrollIntoViewIfNeeded();
  await expect(top).toHaveClass(/ready/, { timeout: 10000 });
  await top.getByRole("button", { name: "Look right" }).click();
  await top.getByRole("button", { name: "Look left" }).click();
  await page.waitForTimeout(1500);
  // The chimney may have opened by itself already.
  const chimney = top.locator(".top-pin", { hasText: "Chimney" });
  if ((await chimney.getAttribute("aria-expanded")) === "false") {
    await chimney.focus();
    await page.keyboard.press("Enter");
  }
  await expect(top.locator(".top-card h3")).toHaveText("The chimney");
  const found = await top.locator(".top-card p").textContent();
  await top.getByRole("button", { name: "How we leave it" }).click();
  await expect(top.locator(".top-card p")).not.toHaveText(found ?? "");
});

test("putting the roof right turns the rings green and changes the close view", async ({
  page,
}) => {
  await visit(page, "");
  const top = page.locator("#top");
  await top.scrollIntoViewIfNeeded();
  await expect(top).toHaveClass(/ready/, { timeout: 10000 });
  await expect(top).toHaveClass(/calling/, { timeout: 10000 });
  await top.getByRole("button", { name: "How we leave it" }).click();
  await expect(top).toHaveClass(/fixed/);
  await expect(top.locator(".lens-good")).toHaveCSS("opacity", "1");
  await expect(top.locator(".top-pin.on .good").first()).toHaveCSS("stroke-dashoffset", "0px");
});

test("each material is laid on the same roof and can be picked by name", async ({ page }) => {
  await visit(page, "materials/");
  const names = page.getByRole("group", { name: "Materials" });
  await expect(names.getByRole("button")).toHaveCount(4);
  // The page moves a little when the letters arrive.
  await page.evaluate(() => document.fonts.ready.then(() => true));
  await names.getByRole("button", { name: "Cedar shake" }).click();
  await expect(names.getByRole("button", { name: "Cedar shake" })).toHaveAttribute(
    "aria-pressed",
    "true",
    { timeout: 6000 },
  );
  await expect(page.locator("#cedar h2")).toBeInViewport();
});

test("pages know whether they are later or earlier in the menu", async ({ page }) => {
  await visit(page, "repairs/");
  const turn = () => page.evaluate(() => document.documentElement.dataset.turn);
  await page.goto("/cost/");
  expect(await turn()).toBe("on");
  await page.goto("/storm/");
  expect(await turn()).toBe("back");
  await page.goto("/work/");
  expect(await turn()).toBe("on");
  await page.goBack();
  await expect.poll(turn).toBe("back");
});

test("the whole piece of roof fits on the screen while it is built", async ({ page, isMobile }) => {
  test.skip(isMobile, "On a phone the picture is square and scrolls with the page.");
  for (const size of [
    { width: 1890, height: 905 },
    { width: 1366, height: 650 },
  ]) {
    await page.setViewportSize(size);
    await visit(page, "");
    await page.evaluate(() => {
      const b = /** @type {HTMLElement} */ (document.querySelector("#build"));
      scrollTo(0, b.getBoundingClientRect().top + scrollY + (b.offsetHeight - innerHeight) * 0.9);
    });
    await expect
      .poll(() =>
        page.evaluate(() => {
          const r = /** @type {Element} */ (
            document.querySelector(".build-film")
          ).getBoundingClientRect();
          return r.top >= 0 && r.bottom <= innerHeight;
        }),
      )
      .toBe(true);
  }
});

test("the snow can be cleared without a hand on it", async ({ page }) => {
  await visit(page, "");
  const snow = page.locator("#snow");
  await snow.scrollIntoViewIfNeeded();
  await expect(snow).toHaveClass(/ready/, { timeout: 10000 });
  await snow.getByRole("button", { name: "Clear all of it" }).press("Enter");
  await expect(snow.getByRole("button", { name: "Let it snow" })).toBeVisible();
});

test("a report can be signed with a finger, and the mark can be wiped", async ({ page }) => {
  await visit(page, "report/#s3");
  const pad = page.locator(".pad canvas");
  await pad.scrollIntoViewIfNeeded();
  const b = /** @type {{x:number,y:number}} */ (await pad.boundingBox());
  await page.mouse.move(b.x + 30, b.y + 50);
  await page.mouse.down();
  await page.mouse.move(b.x + 120, b.y + 70, { steps: 6 });
  await page.mouse.up();
  await page.getByRole("button", { name: "Clear it" }).click();
  await expect(page.getByRole("button", { name: "Clear it" })).toBeHidden();
});

test("a report can be approved, and the office sees it won", async ({ page }) => {
  await visit(page, "desk/");
  await page.goto("/report/#s3");
  await expect(page.locator(".rep-who")).toContainText("Marguerite");
  await page.locator(".deals label", { hasText: "Stop the leak" }).click();
  await expect(page.locator(".sign-sum")).toContainText("$4,250");
  await page.getByRole("button", { name: "Approve this work" }).click();
  await expect(page.locator("#e-sign")).not.toBeEmpty();
  await page.getByLabel("Type your full name to approve").fill("Marguerite Sample");
  await page.getByRole("button", { name: "Approve this work" }).click();
  await expect(page.getByRole("heading", { name: /^Approved/ })).toBeFocused();
  await page.goto("/desk/");
  await expect(page.locator('[data-stage="won"]')).toContainText("Marguerite");
});

test("on a phone the layers move by tapping, and the page is short", async ({ page, isMobile }) => {
  test.skip(!isMobile, "a wide screen keeps the scroll scene");
  await visit(page, "");
  await page.waitForTimeout(800);
  const build = page.locator("#build");
  expect((await build.boundingBox())?.height).toBeLessThan(900);
  const step = build.locator(".build-steps .on strong");
  await expect(step).toHaveText("Rafters");
  await build.getByRole("button", { name: "Next: boards" }).click();
  await expect(step).toHaveText("Boards");
  await build.getByRole("button", { name: "Slates" }).click();
  await expect(step).toHaveText("Slates");
  await expect(build.getByRole("button", { name: "Watch it again" })).toBeVisible();
  const screens = await page.evaluate(() => document.documentElement.scrollHeight / innerHeight);
  expect(screens).toBeLessThan(11);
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

test("nothing covers the opening, the way to book arrives after it, and scrolling skips it", async ({
  page,
  isMobile,
}) => {
  await page.goto("/");
  if (isMobile) await expect(page.locator("[data-reach]")).not.toHaveClass(/\bon\b/);
  await expect(page.locator(".stage-panel")).not.toBeInViewport();
  await page.evaluate(() => scrollTo(0, 200));
  await expect(page.locator(".opening")).toHaveCount(0, { timeout: 2000 });
  await expect(page.locator("html")).toHaveClass(/shown/);
});
