// January: the same house under snow. A hand brushes it away, and it slowly comes back.
import { ROOT, shape, still } from "../config.js";
import { clamp, near, need, picture } from "./dom.js";
import { cover } from "./house.js";
import { gsap } from "./motion.js";

const VERTEX = `#version 300 es
in vec2 p; out vec2 v; void main(){ v=p*.5+.5; v.y=1.-v.y; gl_Position=vec4(p,0,1); }`;
const FRAGMENT = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D uSnow,uDry,uSky,uMask; uniform vec4 uFit; uniform vec2 uSize; uniform float uTime,uAll,uFall;
float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y); }
float flakes(vec2 px,float s,float sp,float seed){ vec2 q=px/s; q.y-=uTime*sp; q.x+=sin(uTime*.7+floor(q.y)*1.7+seed)*.35; vec2 c=floor(q); float r=h(c+seed); vec2 d=fract(q)-.5-(vec2(h(c+seed+3.),h(c+seed+7.))-.5)*.6; return step(.55,r)*smoothstep(.17,.03,length(d)*(1.3-r*.5)); }
void main(){
  vec2 uv=uFit.xy+v*uFit.zw; vec3 s=texture(uSnow,uv).rgb; vec4 h4=texture(uDry,uv); vec3 d=mix(texture(uSky,v).rgb,h4.rgb,h4.a);
  float edge=(n(v*uSize/uSize.y*34.)-.5)*.34+(n(v*uSize/uSize.y*110.)-.5)*.2; float m=max(texture(uMask,v).r,uAll*1.5-.25)+edge*step(.004,max(texture(uMask,v).r,uAll));
  float k=smoothstep(.40,.52,m); float rim=smoothstep(.22,.42,m)*(1.-smoothstep(.44,.60,m));
  vec3 c=mix(s,d,k); c=mix(c,vec3(.97,.985,1.),rim*.75);
  if(uFall>0.){ vec2 px=v*uSize/uSize.y*900.; float f=flakes(px,26.,1.6,1.)*.95+flakes(px+40.,15.,2.1,9.)*.7+flakes(px+90.,8.,2.8,23.)*.45; c=mix(c,vec3(1.),clamp(f*uFall*(1.-k*.75),0.,1.)); }
  o=vec4(c,1.);
}`;

/** @param {HTMLElement} root */
export function startSnow(root) {
  const canvas = /** @type {HTMLCanvasElement} */ (need("canvas", root));
  const button = /** @type {HTMLButtonElement} */ (need(".snow-clear", root));
  const s = shape();
  const dir = `${ROOT}house/${s}/`;
  const focus = s === "d" ? { x: 0.5, y: 0.75 } : { x: 0.5, y: 0.6 };
  let cleared = false;
  const label = () => {
    button.setAttribute("aria-pressed", String(cleared));
    need("span", button).textContent = cleared ? "Let it snow" : "Clear all of it";
  };

  near(
    root,
    async () => {
      const [snow, dry, sky] = await Promise.all(
        ["winter", "slate-full", "sky"].map((n) => picture(`${dir}${n}.webp`)),
      );
      const gl = canvas.getContext("webgl2", { alpha: true, antialias: false });
      if (!gl) {
        // Two pictures and the button still tell it.
        const flat = () =>
          (canvas.style.background = `url(${(cleared ? dry : snow).src}) 50% 70% / cover`);
        flat();
        button.addEventListener("click", () => {
          cleared = !cleared;
          label();
          flat();
        });
        root.classList.add("ready");
        return;
      }
      play(gl, [snow, dry, sky]);
      root.classList.add("ready");
    },
    "900px",
  );

  /** @param {WebGL2RenderingContext} gl @param {HTMLImageElement[]} pics */
  function play(gl, pics) {
    const p = gl.createProgram();
    for (const [t, src] of /** @type {[number,string][]} */ ([
      [gl.VERTEX_SHADER, VERTEX],
      [gl.FRAGMENT_SHADER, FRAGMENT],
    ])) {
      const sh = /** @type {WebGLShader} */ (gl.createShader(t));
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS))
        throw new Error(gl.getShaderInfoLog(sh) ?? "shader");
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
    /** @param {number} slot @param {TexImageSource} pic */
    const put = (slot, pic) => {
      gl.activeTexture(gl.TEXTURE0 + slot);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pic);
    };
    const mask = document.createElement("canvas");
    const g = /** @type {CanvasRenderingContext2D} */ (mask.getContext("2d"));
    mask.width = 256;
    mask.height = 256;
    g.fillRect(0, 0, 256, 256);
    [...pics, mask].forEach((pic, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      for (const [k, v] of [
        [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
        [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
        [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
        [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
      ])
        gl.texParameteri(gl.TEXTURE_2D, k, v);
      put(i, pic);
    });
    ["uSnow", "uDry", "uSky", "uMask"].forEach((n, i) => gl.uniform1i(u(n), i));
    const at = Object.fromEntries(
      ["uFit", "uSize", "uTime", "uAll", "uFall"].map((n) => [n, u(n)]),
    );
    const v = { all: 0 };
    let live = false;
    let dirty = true;
    let since = 0;

    /** Brushes along a line, in shares of the picture. @param {number} x0 @param {number} y0 @param {number} x1 @param {number} y1 */
    const brush = (x0, y0, x1, y1) => {
      const { clientWidth: w, clientHeight: h } = canvas;
      const r = clamp(Math.min(w, h) * 0.11, 44, 105);
      const far = Math.hypot((x1 - x0) * w, (y1 - y0) * h);
      const n = Math.max(1, Math.ceil(far / (r * 0.3)));
      for (let i = 1; i <= n; i++) {
        const [x, y] = [x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n];
        g.save();
        g.scale(256 / w, 256 / h);
        const c = g.createRadialGradient(x * w, y * h, 0, x * w, y * h, r);
        c.addColorStop(0, "rgba(255,255,255,.75)");
        c.addColorStop(1, "rgba(255,255,255,0)");
        g.fillStyle = c;
        g.fillRect(x * w - r, y * h - r, r * 2, r * 2);
        g.restore();
      }
      since = performance.now();
      dirty = true;
      root.classList.add("brushed");
    };
    /** @type {{x:number,y:number}|null} */
    let last = null;
    canvas.addEventListener("pointermove", (e) => {
      const b = canvas.getBoundingClientRect();
      const q = { x: (e.clientX - b.x) / b.width, y: (e.clientY - b.y) / b.height };
      brush(last?.x ?? q.x, last?.y ?? q.y, q.x, q.y);
      last = q;
    });
    for (const n of ["pointerleave", "pointerup", "pointercancel"])
      canvas.addEventListener(n, () => (last = null));
    button.addEventListener("click", () => {
      cleared = !cleared;
      label();
      gsap.to(v, {
        all: cleared ? 1 : 0,
        duration: still ? 0 : 2,
        ease: "power1.inOut",
        overwrite: true,
        onUpdate: () => (dirty = true),
      });
    });

    const draw = (/** @type {number} */ t) => {
      const { clientWidth: w, clientHeight: h } = canvas;
      if (!w) return;
      const d = Math.min(devicePixelRatio || 1, 1.5);
      const [W, H] = [Math.round(w * d), Math.round(h * d)];
      if (canvas.width !== W || canvas.height !== H) [canvas.width, canvas.height] = [W, H];
      // Left alone for two seconds, the snow settles again.
      if (!still && t - since > 2200 && root.classList.contains("brushed")) {
        g.fillStyle = "rgba(0,0,0,.022)";
        g.fillRect(0, 0, 256, 256);
        if (t - since > 9000) {
          g.fillStyle = "#000";
          g.fillRect(0, 0, 256, 256);
          root.classList.remove("brushed");
        }
      }
      put(3, mask);
      gl.viewport(0, 0, W, H);
      gl.uniform4fv(at.uFit, cover(pics[0].width, pics[0].height, w, h, focus.x, focus.y));
      gl.uniform2f(at.uSize, W, H);
      gl.uniform1f(at.uTime, (t / 1000) % 600);
      gl.uniform1f(at.uAll, v.all);
      gl.uniform1f(at.uFall, still ? 0 : 1);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      dirty = false;
    };
    const loop = (/** @type {number} */ t) => {
      if (!live) return;
      requestAnimationFrame(loop);
      if (!document.hidden && (!still || dirty)) draw(t);
    };
    new IntersectionObserver(([e]) => {
      const was = live;
      live = e.isIntersecting;
      if (live && !was) requestAnimationFrame(loop);
    }).observe(canvas);
    new ResizeObserver(() => (dirty = true)).observe(canvas);
    draw(0);

    // One stroke by itself shows what a hand can do here.
    if (!still) {
      const seen = new IntersectionObserver(
        ([e]) => {
          if (!e.isIntersecting) return;
          seen.disconnect();
          if (root.classList.contains("brushed")) return;
          const q = { t: 0 };
          let from = [0.2, 0.62];
          gsap.to(q, {
            t: 1,
            delay: 0.5,
            duration: 1.5,
            ease: "power1.inOut",
            onUpdate: () => {
              const to = [0.2 + q.t * 0.56, 0.6 - Math.sin(q.t * 3.6) * 0.09];
              brush(from[0], from[1], to[0], to[1]);
              from = to;
            },
          });
        },
        { threshold: 0.6 },
      );
      seen.observe(canvas);
    }
  }
}
