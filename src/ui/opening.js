// The opening: one slate becomes a whole roof of them, then every slate turns over
// and carries its piece of the picture. Tiles are drawn by a small WebGL program.
import { gsap } from "./motion.js";
import { need } from "./dom.js";

const VERTEX = `#version 300 es
in vec2 q; in vec4 box; in vec4 id; uniform vec2 uS; uniform float uA,uB; out vec2 l; out vec2 pos; out float face; out float rnd; out float lit; out float gone;
float ez(float t){ t=clamp(t,0.,1.); return 1.-pow(1.-t,3.); } float io(float t){ t=clamp(t,0.,1.); return t<.5?4.*t*t*t:1.-pow(-2.*t+2.,3.)/2.; }
void main(){
  float a=ez((uA-id.x)/.42); float b=io((uB-id.y)/.62); rnd=id.z; gone=(uA<id.x?1.:0.)+(b>=1.?1.:0.);
  float lap=mix(.42,.0,step(.5,b)); vec2 c=box.xy; vec2 half_=box.zw*.5; vec2 p=q*half_; if(p.y<0.) p.y-=lap*box.w; vec2 grow=vec2(1.); 
  float r=(1.-a)*-1.35*(1.+id.z*.3)+b*3.14159265; float z=(1.-a)*(380.+id.z*260.)+sin(b*3.14159)*70.;
  float sy=p.y*cos(r); float sz=p.y*sin(r)+z; vec2 w=c+vec2(p.x,sy)+vec2(0.,-(1.-a)*90.);
  float k=1500./(1500.-sz); vec2 m=uS*.5; w=m+(w-m)*k;
  l=vec2(q.x,p.y/half_.y); face=cos(r); pos=c+vec2(p.x,-p.y); lit=.72+.28*abs(cos(r))+sin(r)*.18*(1.-step(1.57,r));
  gl_Position=vec4(w.x/uS.x*2.-1.,1.-w.y/uS.y*2.,0,1);
}`;
const FRAGMENT = `#version 300 es
precision highp float; in vec2 l,pos; in float face,rnd,lit,gone; out vec4 o; uniform sampler2D uP; uniform vec2 uS; uniform float uHas;
float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y); }
void main(){
  if(gone>.5) discard;
  if(face<0.&&uHas>.5){ o=vec4(texture(uP,pos/uS).rgb,1.); return; }
  vec2 q=pos*vec2(1.,-1.)+rnd*900.; float g=n(q*.018)*.5+n(q*vec2(.05,.09))*.3+n(q*.6)*.2;
  vec3 a=mix(vec3(.205,.265,.27),vec3(.36,.39,.375),rnd); vec3 c=a*(.72+g*.55)*lit;
  float edge=smoothstep(1.,.93,l.y); c+=smoothstep(.955,.985,l.y)*(1.-smoothstep(.985,1.,l.y))*.13; c*=mix(.45,1.,edge*.5+.5);
  c*=1.-smoothstep(.965,1.,abs(l.x))*.55; o=vec4(c,1.);
}`;

/** @param {WebGL2RenderingContext} gl */
function build(gl) {
  const p = gl.createProgram();
  for (const [t, s] of /** @type {[number,string][]} */ ([
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ])) {
    const sh = /** @type {WebGLShader} */ (gl.createShader(t));
    gl.shaderSource(sh, s);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS))
      throw new Error(gl.getShaderInfoLog(sh) ?? "shader");
    gl.attachShader(p, sh);
  }
  gl.linkProgram(p);
  gl.useProgram(p);
  return p;
}

/**
 * @param {HTMLElement} root
 * @param {Promise<HTMLCanvasElement>} scene the finished picture, drawn at screen size
 * @returns {Promise<void>} when the page underneath is showing
 */
export async function open(root, scene) {
  const canvas = /** @type {HTMLCanvasElement} */ (need("canvas", root));
  const mark = need(".opening-mark", root);
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!gl) throw new Error("no webgl2"); // the caller lifts the curtain at once
  const W = innerWidth;
  const H = innerHeight;
  const dpr = Math.min(2, devicePixelRatio || 1);
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  gl.viewport(0, 0, canvas.width, canvas.height);
  const p = build(gl);
  const cols = W < 700 ? 5 : 11;
  const tw = W / cols;
  const rows = Math.ceil(H / (tw * 0.82));
  const th = H / rows;
  /** @type {number[]} */
  const data = [];
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let r = rows - 1; r >= 0; r--) {
    const up = rows - 1 - r;
    // Every other course starts half a slate along, as on a real roof.
    for (let c = up % 2 ? -1 : 0; c < cols; c++) {
      const x = (c + (up % 2 ? 1 : 0.5)) * tw;
      const q = rnd();
      const far = Math.hypot(x - W / 2, (r + 0.5) * th - H) / Math.hypot(W / 2, H);
      data.push(
        x,
        (r + 0.5) * th,
        tw,
        th,
        (up / rows) * 0.72 + q * 0.1,
        far * 0.62 + q * 0.12,
        rnd(),
        0,
      );
    }
  }
  const count = data.length / 8;
  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const q = gl.getAttribLocation(p, "q");
  gl.enableVertexAttribArray(q);
  gl.vertexAttribPointer(q, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
  ["box", "id"].forEach((n, i) => {
    const a = gl.getAttribLocation(p, n);
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 4, gl.FLOAT, false, 32, i * 16);
    gl.vertexAttribDivisor(a, 1);
  });
  const u = (/** @type {string} */ n) => gl.getUniformLocation(p, n);
  gl.uniform2f(u("uS"), W, H);
  const uA = u("uA");
  const uB = u("uB");
  const t = { a: 0, b: 0 };
  const draw = () => {
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(uA, t.a);
    gl.uniform1f(uB, t.b);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
  };

  // Phones get a shorter one: people there are more often in a hurry.
  const quick = W < 740;
  // 1. The mark, alone. 2. Slates laid from the eave up.
  await gsap.fromTo(
    mark,
    { scale: 0.6, autoAlpha: 0, y: 20 },
    { scale: 1, autoAlpha: 1, y: 0, duration: quick ? 0.35 : 0.55, ease: "back.out(1.8)" },
  );
  gsap.to(mark, { color: "#f6f8f6", duration: 0.35, delay: quick ? 0.25 : 0.42 });
  await gsap.to(t, { a: 1.3, duration: quick ? 0.95 : 1.25, ease: "none", onUpdate: draw });
  const picture = await Promise.race([scene, new Promise((ok) => setTimeout(ok, 6000, null))]);
  if (picture) {
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
    gl.uniform1f(u("uHas"), 1);
  }
  // 3. They turn over, and the small mark flies home to the header.
  root.classList.add("clear");
  const home = need(".brand-mark").getBoundingClientRect();
  const at = mark.getBoundingClientRect();
  gsap.to(mark, {
    x: home.x + home.width / 2 - at.x - at.width / 2,
    y: home.y + home.height / 2 - at.y - at.height / 2,
    scale: home.width / at.width,
    color: "#1d2829",
    duration: 0.95,
    ease: "power3.inOut",
  });
  gsap.to(t, {
    b: 1.42,
    duration: 1.5,
    ease: "none",
    onUpdate: draw,
    onComplete: () => {
      root.remove();
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  });
  await new Promise((ok) => setTimeout(ok, 1180));
}
