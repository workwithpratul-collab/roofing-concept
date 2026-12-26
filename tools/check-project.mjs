// The checks a linter can't do: the kit is complete, the demo is labelled,
// media fits a phone on mobile data, and no key was pasted into a file.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const problems = [];
const required = ["README.md", "DECISIONS.md", "docs/DESIGN.md", "docs/HANDOVER.md"];
for (const f of required) if (!existsSync(f)) problems.push(`Missing ${f}`);

/** @param {string} dir @returns {string[]} */
const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    [
      "node_modules",
      ".git",
      "dist",
      "open",
      "media-raw",
      "test-results",
      "playwright-report",
    ].includes(e.name)
      ? []
      : e.isDirectory()
        ? walk(join(dir, e.name))
        : [join(dir, e.name)],
  );
const files = walk(".");

const secret =
  /(sk-[A-Za-z0-9_-]{20,}|AKIA[0-9A-Z]{16}|gh[pousr]_[A-Za-z0-9]{30,}|AIza[0-9A-Za-z_-]{35}|-----BEGIN [A-Z ]*PRIVATE KEY)/;
for (const f of files)
  if (
    /\.(js|mjs|json|html|css|md|yml|txt)$/.test(f) &&
    statSync(f).size < 1e6 &&
    secret.test(readFileSync(f, "utf8"))
  )
    problems.push(`Possible key or password in ${f}`);

const MB = 1024 * 1024;
const budgets = [
  ["public/house/d", 6 * MB],
  ["public/house/t", 4 * MB],
  ["public/build/l", 7 * MB],
  ["public/build/s", 3 * MB],
  ["public/dive", 12 * MB],
  ["public", 45 * MB],
];
for (const [dir, max] of budgets) {
  if (!existsSync(dir)) continue;
  const all = statSync(dir).isDirectory() ? walk(dir) : [dir];
  const total = all.reduce((sum, f) => sum + statSync(f).size, 0);
  if (total > max) problems.push(`${dir} is ${(total / MB).toFixed(1)} MB, limit ${max / MB} MB`);
}

if (
  /IS_DEMO = true/.test(readFileSync("src/config.js", "utf8")) &&
  !readFileSync("src/layout/end.html", "utf8").includes("Concept website.")
)
  problems.push("Demo mode is on but the footer has no concept label");

if (problems.length) {
  console.error(problems.map((p) => `✗ ${p}`).join("\n"));
  process.exit(1);
}
console.log(
  `✓ Project complete: ${required.length} required files, no keys found, media within limits`,
);
