# Lapwing Roofing (concept)

A concept website and lead board for a fictional roofing company in New England. Every picture is a 3D render made for this project.

**Live:** https://workwithpratul-collab.github.io/roofing-concept/

```
npm install
npm run dev            # see it while you work
npm run check          # rules, types, unit tests, build, project check, security
npm run test:browser   # real browser, desktop and phone
```

Pushing to `main` runs every check, then publishes.

- `index.html` and the folders beside it are the pages. `src/layout/` holds the shared header and footer.
- `src/domain/` is facts and rules (prices, wind, bookings, leads). No page access, always tested.
- `src/ui/` draws and moves things. `src/data/` holds words and the browser's own store.
- The path to a job: `book/` (booking), `desk/` (lead board), `report/` (three prices and approval). All three share one list of leads in the browser.
- `docs/HANDOVER.md` lists what a real client has to supply.
