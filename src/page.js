// Inner pages: start the shared parts, then only what this page needs.
import { startPage } from "./ui/chrome.js";
import "./styles/pages.css";
import { startCompare } from "./ui/compare.js";
import { need } from "./ui/dom.js";

startPage();
startCompare();
const at = document.body.dataset.at;
if (at === "replacement") import("./ui/build.js").then((m) => m.startBuild(need("#build")));
if (at === "storm") import("./ui/windy.js").then((m) => m.startWind(need("#wind")));
if (at === "cost") import("./ui/cost.js").then((m) => m.startCost());
if (at === "areas") import("./ui/map.js").then((m) => m.startMap());
if (at === "book") import("./ui/book.js").then((m) => m.startBook());
if (at === "report") import("./ui/report.js").then((m) => m.startReport());
if (at === "materials") import("./ui/lay.js").then((m) => m.startLay(need("#mats")));
