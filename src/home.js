import { startPage } from "./ui/chrome.js";
import "./styles/home.css";
import { startStage } from "./ui/stage.js";
import { startBuild } from "./ui/build.js";
import { startRoofs } from "./ui/roofs.js";
import { startCompare } from "./ui/compare.js";
import { need } from "./ui/dom.js";
import { open } from "./ui/opening.js";

startPage();
const { scene, ready } = startStage();
startBuild(need("#build"));
startRoofs(need("#roofs"));
startCompare();

const root = document.documentElement;
const curtain = need(".opening");
curtain.style.setProperty("--panel", `${need(".stage-panel").offsetHeight - 1}px`);
if (root.classList.contains("seen") || scrollY > 40) {
  curtain.remove();
  ready.then(() => root.classList.add("shown"));
} else {
  const done = () => {
    removeEventListener("scroll", skip);
    root.classList.add("shown");
    try {
      sessionStorage.seen = "1";
    } catch {
      // Private windows may refuse. The opening simply plays again.
    }
  };
  // Somebody who starts reading is not made to wait for the slates.
  const skip = () => {
    if (scrollY < 30) return;
    curtain.remove();
    done();
  };
  addEventListener("scroll", skip, { passive: true });
  open(curtain, scene)
    .catch(() => curtain.remove())
    .then(done);
}
