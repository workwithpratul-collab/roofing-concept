// What every page shares: header, menu, the phone bar, and the chalk lines.
import "@fontsource-variable/archivo/wdth.css";
import "../styles/base.css";
import "../styles/parts.css";
import "./chalk.js";
import { all, need } from "./dom.js";
import { hold, startMotion } from "./motion.js";

export function startPage() {
  startMotion();
  const top = need("[data-top]");
  const reach = need("[data-reach]");
  let last = scrollY;
  const onScroll = () => {
    const y = scrollY;
    if (Math.abs(y - last) > 6) {
      top.classList.toggle("away", y > last && y > 300 && !menu.classList.contains("open"));
      last = y;
    }
    top.classList.toggle(
      "solid",
      y >
        (document.body.dataset.hero
          ? innerHeight * (innerWidth / innerHeight < 0.95 ? 1.9 : 3.4)
          : 20),
    );
    reach.classList.toggle(
      "on",
      // On the home page the bar comes in as soon as the opening is over.
      (document.body.dataset.hero === undefined
        ? y > innerHeight * 0.6
        : document.documentElement.classList.contains("shown")) &&
        y < document.body.scrollHeight - innerHeight * 1.6,
    );
  };

  const menu = need("#menu");
  const button = need(".menu-button");
  const set = (/** @type {boolean} */ open) => {
    menu.classList.toggle("open", open);
    menu.inert = !open;
    button.setAttribute("aria-expanded", String(open));
    button.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    top.style.color = open ? "var(--on-dark)" : "";
    top.classList.toggle("solid", !open && scrollY > 20 && !document.body.dataset.hero);
    need("#main").inert = open;
    hold(open);
    if (open) menu.querySelector("a")?.focus({ preventScroll: true });
    else button.focus({ preventScroll: true });
  };
  button.addEventListener("click", () => set(!menu.classList.contains("open")));
  addEventListener(
    "keydown",
    (e) => e.key === "Escape" && menu.classList.contains("open") && set(false),
  );
  all("a", menu).forEach((a, i) => {
    a.style.setProperty("--i", String(i));
    a.addEventListener("click", () => set(false));
  });
  matchMedia("(min-width: 74.01rem)").addEventListener(
    "change",
    (e) => e.matches && menu.classList.contains("open") && set(false),
  );
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("shown", onScroll);
  onScroll();
}
