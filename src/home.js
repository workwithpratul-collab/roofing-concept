import { startPage } from "./ui/chrome.js";
import "./styles/home.css";
import { startStage } from "./ui/stage.js";
import { startBuild } from "./ui/build.js";
import { startRoofs } from "./ui/roofs.js";
import { startCompare } from "./ui/compare.js";
import { need } from "./ui/dom.js";
import { hold } from "./ui/motion.js";
import { open } from "./ui/opening.js";

startPage();
const { scene, ready } = startStage();
startBuild(need("#build"));
startRoofs(need("#roofs"));
startCompare();

const root = document.documentElement;
const curtain = need(".opening");
if (root.classList.contains("seen") || scrollY > 40) {
  curtain.remove();
  ready.then(() => root.classList.add("shown"));
} else {
  hold(true);
  open(curtain, scene)
    .catch(() => curtain.remove())
    .then(() => {
      hold(false);
      root.classList.add("shown");
      try {
        sessionStorage.seen = "1";
      } catch {
        // Private windows may refuse. The opening simply plays again.
      }
    });
}
