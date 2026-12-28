import { readFileSync, readdirSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig } from "vite";

// Every folder with an index.html is a page.
const pages = [
  "",
  ...readdirSync(".", { withFileTypes: true })
    .filter((d) => d.isDirectory() && !["dist", "node_modules", "public"].includes(d.name))
    .map((d) => d.name)
    .filter((n) => existsSync(resolve(n, "index.html"))),
];

/** Search engines read questions and answers as data. It is made from the page's own text, so the two cannot differ. @param {string} html */
const faq = (html) => {
  const plain = (/** @type {string} */ t) =>
    t
      .replace(/<[^>]+>/g, "")
      .replace(/\s+/g, " ")
      .trim();
  const list = [
    ...html.matchAll(
      /<details class="ask">\s*<summary>([\s\S]*?)<\/summary>([\s\S]*?)<\/details>/g,
    ),
  ].map(([, q, a]) => ({
    "@type": "Question",
    name: plain(q),
    acceptedAnswer: { "@type": "Answer", text: plain(a) },
  }));
  if (!list.length) return html;
  const data = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: list };
  return html.replace(
    "</head>",
    () => `<script type="application/ld+json">${JSON.stringify(data)}</script></head>`,
  );
};

/** Puts the shared header and footer into every page, so links are in the HTML search engines read. */
const layout = {
  name: "layout",
  transformIndexHtml: {
    order: /** @type {const} */ ("pre"),
    handler(/** @type {string} */ html, /** @type {{path:string}} */ ctx) {
      const here = ctx.path.replace(/index\.html$/, "").replaceAll("/", "");
      const root = here ? "../" : "./";
      const part = (/** @type {string} */ n) => readFileSync(`src/layout/${n}.html`, "utf8");
      return faq(html)
        .replace("<!-- head -->", () => part("head"))
        .replace("<!-- top -->", () => part("top"))
        .replace("<!-- end -->", () => part("end"))
        .replaceAll("%root%", root)
        .replaceAll(`data-page="${here || "home"}"`, 'aria-current="page"')
        .replace(/ data-page="[a-z]+"/g, "");
    },
  },
};

// Relative base so the same build works on GitHub Pages and on a domain.
export default defineConfig({
  base: "./",
  plugins: [layout],
  build: {
    rollupOptions: {
      input: Object.fromEntries(pages.map((p) => [p || "home", resolve(p, "index.html")])),
    },
  },
});
