// Look around: a picture taken in every direction, turned by hand, by arrow keys or by its two buttons.
// The six sides of a box are the cheapest way to do this well on a phone.
import { ROOT, still } from "../config.js";
import { clamp, el, picture } from "./dom.js";

const VERTEX = `#version 300 es
in vec2 p; out vec2 v; void main(){ v=p; gl_Position=vec4(p,0,1); }`;
const FRAGMENT = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform samplerCube uA,uB; uniform vec3 uX,uY,uZ; uniform vec2 uK; uniform float uMix;
void main(){ vec3 d=normalize(uZ+uX*v.x*uK.x+uY*v.y*uK.y); vec3 c=texture(uA,d).rgb;
  if(uMix>0.) c=mix(c,texture(uB,d).rgb,uMix); o=vec4(c,1.); }`;
const SIDES = ["px", "nx", "py", "ny", "pz", "nz"];
const RAD = Math.PI / 180;

/** @typedef {{yaw:number, pitch:number, node:HTMLElement}} Pin */

export class Around {
  /** @param {HTMLElement} box holds the canvas, the pins and the buttons @param {{yaw?:number, pitch?:number, low?:number, high?:number, label:string}} opt */
  constructor(box, opt) {
    this.box = box;
    this.yaw = opt.yaw ?? 0;
    this.pitch = opt.pitch ?? 0;
    this.low = opt.low ?? -55;
    this.high = opt.high ?? 40;
    this.speed = { yaw: 0, pitch: 0 };
    this.mix = 0;
    this.touched = still;
    /** @type {Pin[]} */
    this.pins = [];
    /** @type {(()=>void)|null} called after every drawing */
    this.ondraw = null;
    this.canvas = el("canvas", "around-view");
    this.canvas.tabIndex = 0;
    this.canvas.setAttribute("role", "application");
    this.canvas.setAttribute("aria-roledescription", "view you can turn");
    this.canvas.setAttribute("aria-label", `${opt.label}. Use the arrow keys to look around`);
    box.prepend(this.canvas);
    this.turnButtons();
    // See-through on purpose: while a picture loads, the calm colour of the box shows instead of black.
    const gl = this.canvas.getContext("webgl2", { alpha: true, antialias: false });
    this.gl = gl;
    if (gl) this.build(gl);
    /** @type {Record<string,{a:WebGLTexture|null, flat:string}>} */
    this.kept = {};
    this.hands();
    new ResizeObserver(() => this.draw()).observe(this.canvas);
    this.live = false;
    new IntersectionObserver(([e]) => {
      this.live = e.isIntersecting;
      if (this.live) this.wake();
    }).observe(this.canvas);
  }
  /** @param {WebGL2RenderingContext} gl */
  build(gl) {
    const p = gl.createProgram();
    for (const [t, s] of /** @type {[number,string][]} */ ([
      [gl.VERTEX_SHADER, VERTEX],
      [gl.FRAGMENT_SHADER, FRAGMENT],
    ])) {
      const sh = /** @type {WebGLShader} */ (gl.createShader(t));
      gl.shaderSource(sh, s);
      gl.compileShader(sh);
      gl.attachShader(p, sh);
    }
    gl.linkProgram(p);
    gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(p, "p");
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    const u = (/** @type {string} */ n) => gl.getUniformLocation(p, n);
    this.at = { x: u("uX"), y: u("uY"), z: u("uZ"), k: u("uK"), mix: u("uMix") };
    gl.uniform1i(u("uA"), 0);
    gl.uniform1i(u("uB"), 1);
  }
  /** Loads a view once and shows it in slot 0, or in slot 1 to blend towards. @param {string} dir @param {0|1} [slot] */
  async show(dir, slot = 0) {
    const gl = this.gl;
    if (!gl) {
      this.canvas.style.backgroundImage = `url(${ROOT}${dir}/flat.webp)`;
      this.draw();
      return;
    }
    let k = this.kept[dir];
    if (!k) {
      const pics = await Promise.all(SIDES.map((s) => picture(`${ROOT}${dir}/${s}.webp`)));
      const a = gl.createTexture();
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_CUBE_MAP, a);
      pics.forEach((i, n) =>
        gl.texImage2D(
          gl.TEXTURE_CUBE_MAP_POSITIVE_X + n,
          0,
          gl.RGB,
          gl.RGB,
          gl.UNSIGNED_BYTE,
          /** @type {HTMLImageElement} */ (i),
        ),
      );
      gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      k = this.kept[dir] = { a, flat: "" };
    }
    gl.activeTexture(slot ? gl.TEXTURE1 : gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_CUBE_MAP, k.a);
    if (!slot && !this.kept.none) {
      // The second slot must always hold something the program can read.
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_CUBE_MAP, k.a);
    }
    this.draw();
  }
  /** @param {number} yaw @param {number} pitch @param {HTMLElement} node */
  pin(yaw, pitch, node) {
    this.pins.push({ yaw, pitch, node });
    node.addEventListener("focus", () => {
      if (node.classList.contains("away")) this.turn(yaw, pitch);
    });
    this.draw();
  }
  /** How much of the world the window shows, as the tangent of half its width and height. @returns {[number,number]} */
  lens() {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    const tall = Math.tan((h > w ? 74 : 62) * 0.5 * RAD);
    return [(tall * w) / Math.max(1, h), tall];
  }
  draw() {
    const c = this.canvas;
    const { clientWidth: w, clientHeight: h } = c;
    if (!w || !h) return;
    this.pitch = clamp(this.pitch, this.low, this.high);
    const [y, p] = [this.yaw * RAD, this.pitch * RAD];
    const z = [Math.sin(y) * Math.cos(p), Math.sin(p), -Math.cos(y) * Math.cos(p)];
    const x = [Math.cos(y), 0, Math.sin(y)];
    const u = [-Math.sin(y) * Math.sin(p), Math.cos(p), Math.cos(y) * Math.sin(p)];
    const k = this.lens();
    const gl = this.gl;
    if (gl && this.at) {
      const d = Math.min(devicePixelRatio || 1, w < 800 ? 2 : 1.5);
      const [W, H] = [Math.round(w * d), Math.round(h * d)];
      if (c.width !== W || c.height !== H) [c.width, c.height] = [W, H];
      gl.viewport(0, 0, W, H);
      gl.uniform3fv(this.at.x, x);
      gl.uniform3fv(this.at.y, u);
      gl.uniform3fv(this.at.z, z);
      gl.uniform2f(this.at.k, k[0], k[1]);
      gl.uniform1f(this.at.mix, this.mix);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    } else {
      // Without WebGL the same picture is slid sideways. Straight lines bend, but everything is there.
      c.style.backgroundSize = `auto ${h * 2.1}px`;
      c.style.backgroundPosition = `${-(((this.yaw + 180) / 360) * h * 4.2 - w / 2)}px ${-h * 0.55 + (this.pitch / 90) * h}px`;
    }
    const dot = (/** @type {number[]} */ a, /** @type {number[]} */ b) =>
      a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    for (const n of this.pins) {
      const [a, b] = [n.yaw * RAD, n.pitch * RAD];
      const v = [Math.sin(a) * Math.cos(b), Math.sin(b), -Math.cos(a) * Math.cos(b)];
      const f = dot(v, z);
      const sx = f > 0.05 ? (dot(v, x) / f / k[0] + 1) / 2 : -1;
      const sy = f > 0.05 ? (1 - dot(v, u) / f / k[1]) / 2 : -1;
      const on = sx > 0.04 && sx < 0.96 && sy > 0.06 && sy < 0.94;
      // Out of view it waits unseen in the middle, where the keyboard can still reach it.
      n.node.classList.toggle("away", !on);
      n.node.style.transform = on
        ? `translate(${(sx * w).toFixed(1)}px, ${(sy * h).toFixed(1)}px)`
        : `translate(${w / 2}px, ${h / 2}px)`;
      // Near the lower edge the name goes above the ring, so it is never cut off.
      n.node.classList.toggle("high", on && sy * h > h - 92);
    }
    this.ondraw?.();
  }
  wake() {
    if (this.going) return;
    this.going = true;
    let last = performance.now();
    const step = (/** @type {number} */ t) => {
      const dt = clamp((t - last) / 1000, 0, 0.05);
      last = t;
      const s = this.speed;
      if (!this.touched) this.yaw += dt * 3.2;
      else if (!this.held) {
        const slow = Math.exp(-dt * 4.2);
        this.yaw += (s.yaw * (1 - slow)) / 4.2;
        this.pitch += (s.pitch * (1 - slow)) / 4.2;
        s.yaw *= slow;
        s.pitch *= slow;
      }
      this.draw();
      const rest = this.touched && !this.held && Math.abs(s.yaw) + Math.abs(s.pitch) < 0.4;
      if (!this.live || document.hidden || rest) return (this.going = false);
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  /** @param {number} yaw @param {number} [pitch] turns smoothly to a direction */
  turn(yaw, pitch = this.pitch) {
    this.touched = true;
    const by = ((((yaw - this.yaw) % 360) + 540) % 360) - 180;
    if (still) {
      this.yaw += by;
      this.pitch = pitch;
      return this.draw();
    }
    this.speed = { yaw: by * 4.2, pitch: (pitch - this.pitch) * 4.2 };
    this.wake();
  }
  turnButtons() {
    for (const [side, by] of /** @type {[string,number][]} */ ([
      ["left", -40],
      ["right", 40],
    ])) {
      const b = el("button", `around-turn ${side}`);
      b.type = "button";
      b.setAttribute("aria-label", `Look ${side}`);
      b.addEventListener("click", () => this.turn(this.yaw + by));
      this.box.append(b);
    }
  }
  hands() {
    const c = this.canvas;
    c.addEventListener("pointerdown", (e) => {
      if (e.button) return;
      c.setPointerCapture(e.pointerId);
      this.touched = this.held = true;
      this.box.classList.add("held", "used");
      let [x, y, t] = [e.clientX, e.clientY, performance.now()];
      const deg = () => (Math.atan(this.lens()[1]) * 2) / RAD / c.clientHeight;
      const move = (/** @type {PointerEvent} */ m) => {
        const now = performance.now();
        const dt = Math.max(8, now - t) / 1000;
        const [dx, dy] = [(x - m.clientX) * deg(), (m.clientY - y) * deg()];
        this.yaw += dx;
        this.pitch += dy;
        this.speed = {
          yaw: this.speed.yaw * 0.6 + (dx / dt) * 0.4,
          pitch: this.speed.pitch * 0.6 + (dy / dt) * 0.4,
        };
        [x, y, t] = [m.clientX, m.clientY, now];
        this.wake();
      };
      c.addEventListener("pointermove", move);
      c.addEventListener(
        "lostpointercapture",
        () => {
          c.removeEventListener("pointermove", move);
          this.held = false;
          this.box.classList.remove("held");
          if (still || performance.now() - t > 90) this.speed = { yaw: 0, pitch: 0 };
          this.wake();
        },
        { once: true },
      );
    });
    c.addEventListener("keydown", (e) => {
      const by = {
        ArrowLeft: [-22, 0],
        ArrowRight: [22, 0],
        ArrowUp: [0, 14],
        ArrowDown: [0, -14],
      }[e.key];
      if (!by) return;
      e.preventDefault();
      this.box.classList.add("used");
      this.turn(this.yaw + by[0], clamp(this.pitch + by[1], this.low, this.high));
    });
  }
}
