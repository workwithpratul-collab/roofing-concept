// The calculator. The slope is set by dragging the peak of a drawn house.
import { ROOT } from "../config.js";
import { angle, dollars, estimate, MATERIALS } from "../domain/estimate.js";
import { all, clamp, el, need } from "./dom.js";
import { gsap } from "./motion.js";

export function startCost() {
  const form = /** @type {HTMLFormElement} */ (need(".cost-form"));
  const svg = need(".gable svg");
  const peak = need(".gable-peak");
  const box = need(".gable");
  let pitch = 8;

  const mats = need(".cost-mats");
  const asked = location.hash.slice(1);
  const first = asked in MATERIALS ? asked : "slate";
  for (const [id, m] of Object.entries(MATERIALS)) {
    const l = el("label");
    const i = el("input");
    i.type = "radio";
    i.name = "material";
    i.value = id;
    i.checked = id === first;
    const pic = el("img");
    pic.src = `${ROOT}mat/${id}-s.webp`;
    pic.alt = "";
    l.append(i, pic, el("span", "", m.name));
    mats.append(l);
  }

  // Drawing units: the eaves sit 240 either side of the middle, so 12 of run is 240 units.
  const EAVE = 372;
  const draw = () => {
    const rise = 20 * pitch;
    const top = EAVE - rise;
    const set = (/** @type {string} */ s, /** @type {string} */ d) =>
      need(s, svg).setAttribute("d", d);
    set(".g-house", `M160 ${EAVE}V520H640V${EAVE}L400 ${top}Z`);
    set(
      ".g-roof",
      `M400 ${top - 20}L122 ${EAVE + 11.6 * (pitch / 6)}L134 ${EAVE + 11.6 * (pitch / 6) + 17}L400 ${top + 6}L666 ${EAVE + 11.6 * (pitch / 6) + 17}L678 ${EAVE + 11.6 * (pitch / 6)}Z`,
    );
    set(".g-chalk", `M400 ${EAVE}H640M640 ${EAVE}V${top}`);
    const t = need(".g-rise", svg);
    t.setAttribute("x", "656");
    t.setAttribute("y", String((EAVE + top) / 2 + 8));
    t.textContent = String(Math.round(pitch * 2) / 2);
    peak.style.top = `${((top - 20) / 520) * 100}%`;
    peak.setAttribute("aria-valuenow", String(pitch));
    peak.setAttribute("aria-valuetext", `${pitch} in 12, ${angle(pitch)} degrees`);
  };
  const shown = { low: 0, high: 0 };
  const show = () => {
    const d = new FormData(form);
    const e = estimate({
      footprint: Number(d.get("footprint")),
      storeys: Number(d.get("storeys")),
      layers: Number(d.get("layers")),
      material: /** @type {any} */ (d.get("material")),
      pitch,
    });
    draw();
    need('[data-for="footprint"]').textContent =
      `${Number(d.get("footprint")).toLocaleString("en-US")} sq ft`;
    need(".cost-area").textContent =
      `${e.area.toLocaleString("en-US")} sq ft of roof, ${pitch} in 12 slope (${angle(pitch)}°)`;
    gsap.to(shown, {
      low: e.low,
      high: e.high,
      duration: 0.5,
      overwrite: true,
      onUpdate: () =>
        (need(".cost-range").textContent =
          `${dollars(Math.round(shown.low / 100) * 100)} to ${dollars(Math.round(shown.high / 100) * 100)}`),
    });
  };
  /** @param {number} v */
  const to = (v) => {
    const next = clamp(Math.round(v * 2) / 2, 2, 16);
    if (next === pitch) return;
    pitch = next;
    show();
  };
  peak.addEventListener("pointerdown", (e) => {
    peak.setPointerCapture(e.pointerId);
    const move = (/** @type {PointerEvent} */ m) => {
      const r = box.getBoundingClientRect();
      to((EAVE - 20 - ((m.clientY - r.top) / r.height) * 520) / 20);
    };
    peak.addEventListener("pointermove", move);
    peak.addEventListener(
      "lostpointercapture",
      () => peak.removeEventListener("pointermove", move),
      { once: true },
    );
  });
  peak.addEventListener("keydown", (e) => {
    const by = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 3, PageDown: -3 }[
      e.key
    ];
    if (!by) return;
    e.preventDefault();
    to(pitch + by);
  });
  all("input", form).forEach((i) => i.addEventListener("input", show));
  form.addEventListener("submit", (e) => e.preventDefault());
  show();
}
