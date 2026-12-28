# Decisions

- **Plain HTML, CSS and JavaScript modules with Vite.** Every page is real HTML, so search engines read it. The header and footer are added when the site is built.
- **Two packages for motion:** GSAP (timelines, scroll) and Lenis (smooth scroll). Both free. No 3D library: the opening and the house are two small WebGL programs.
- **Pictures are rendered, not drawn live.** One Blender model gives every view, so roofs, weather and close-ups line up exactly.
- **One map picture stores the row and number of every slate.** That is how a new roof is laid course by course over the old one.
- **Leads stay in the browser** (`src/data/store.js`). A real site replaces that one file with calls to a server.
- **Prices are typical 2026 US ranges** from the sources named on the pages. They are not a quote.
- **Insurance page explains and never promises.** Offering to cover a deductible or negotiating a claim is restricted in many states.
- **Phones have no scroll films.** On a wide screen scrolling lays the roof and brings the storm. On a phone one swipe brings the storm, and each tap or sideways swipe lays the next layer. The phone has its own square film of the layers (`public/build/p`), filmed closer.
- **Words and the button never wait for the opening.** On a phone the slates cover only the picture. Scrolling skips the opening everywhere.
- **Booking is one question per screen.** Four picture cards first, personal details last. A leak skips to the phone number. Photos are made small in the visitor's own browser.
- **The price a visitor worked out goes with the booking,** so nobody asks twice.
- **The report page gives three prices** and can be approved there. An approval moves the lead to Won.
- **The lead board opens with who to call first.** Leaks, then people nobody has called, then quotes waiting for an answer. Five minutes counts as late.
- **Proof is left empty and says so.** Reviews, registration and insurance belong to a real client.
- **Questions for search engines are made from the page's own text** when the site is built, so the two cannot differ.
