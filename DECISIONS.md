# Decisions

- **Plain HTML, CSS and JavaScript modules with Vite.** Every page is real HTML, so search engines read it. The header and footer are added when the site is built.
- **Two packages for motion:** GSAP (timelines, scroll) and Lenis (smooth scroll). Both free. No 3D library: the opening and the house are two small WebGL programs.
- **Pictures are rendered, not drawn live.** One Blender model gives every view, so roofs, weather and close-ups line up exactly.
- **One map picture stores the row and number of every slate.** That is how a new roof is laid course by course over the old one.
- **Leads stay in the browser** (`src/data/store.js`). A real site replaces that one file with calls to a server.
- **Prices are typical 2026 US ranges** from the sources named on the pages. They are not a quote.
- **Insurance page explains and never promises.** Offering to cover a deductible or negotiating a claim is restricted in many states.
