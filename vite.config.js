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

/** Puts the shared header and footer into every page, so links are in the HTML search engines read. */
const layout = {
  name: "layout",
  transformIndexHtml: {
    order: /** @type {const} */ ("pre"),
    handler(/** @type {string} */ html, /** @type {{path:string}} */ ctx) {
      const here = ctx.path.replace(/index\.html$/, "").replaceAll("/", "");
      const root = here ? "../" : "./";
      const part = (/** @type {string} */ n) => readFileSync(`src/layout/${n}.html`, "utf8");
      return html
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
