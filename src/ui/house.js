// Draws the house: one roof laid over another course by course, a storm pulled across it,
// falling rain, and a close-up split between bad work and good. One small WebGL program.

const VERTEX = `#version 300 es
in vec2 p; out vec2 v; void main(){ v=p*.5+.5; v.y=1.-v.y; gl_Position=vec4(p,0,1); }`;

const FRAGMENT = `#version 300 es
precision highp float; in vec2 v; out vec4 o;
uniform sampler2D uA,uB,uMap,uStorm,uFilm;
uniform vec4 uFit,uFilmFit; uniform vec2 uSize; uniform float uLay,uWipe,uRain,uTime,uFilmOn,uSplit,uSplitOn,uDpr,uDrop,uLean;
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float n1(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y); }
// One sheet of rain: long thin streaks that fall fast and lean with the wind.
float sheet(vec2 px,float size,float speed,float seed){
  vec2 q=px/size; q.x+=q.y*uLean; q.y-=uTime*speed; float c=floor(q.x); q.y+=h1(vec2(c,seed))*37.;
  float r=h1(vec2(c,floor(q.y/9.)+seed)); float x=abs(fract(q.x)-.5); float y=fract(q.y/9.);
  return step(.62,r)*smoothstep(.09,.0,x)*smoothstep(0.,.35,y)*smoothstep(.62,.35,y);
}
void main(){
  vec2 uv=uFit.xy+v*uFit.zw; uv.y-=uDrop; float sky=step(0.,uv.y); vec4 a=texture(uA,uv)*sky; vec3 m=texture(uMap,uv).rgb; vec4 col=a;
  if(uLay>0.){
    vec4 b=texture(uB,uv); float at=m.r*.86+m.g*.10; float k=uLay*1.02-at; float on=smoothstep(.0,.012,k)*step(.5,m.b);
    float lift=smoothstep(.05,.0,abs(k-.02))*step(.5,m.b);
    col=mix(a,b,uLay>=1.?1.:on); col.rgb*=1.-lift*.34*step(uLay,.999);
  }
  float wet=uFilmOn;
  if(uWipe>0.){
    vec2 px=v*uSize/uSize.y; float edge=(px.x-px.y*.34)*.9; float w=uSize.x/uSize.y*.9;
    float front=mix(w+.12,-.55,uWipe)+(n1(v*vec2(3.,5.)+uTime*.05)-.5)*.13;
    float k=smoothstep(front-.03,front+.13,edge); vec4 s=vec4(texture(uStorm,uv).rgb,1.); col=mix(col,s,k); wet=max(wet,k);
  }
  if(uFilmOn>0.){
    vec2 f=uFilmFit.xy+v*uFilmFit.zw; vec3 c=texture(uFilm,f).rgb;
    if(uSplitOn>0.) c=mix(texture(uB,f).rgb,c,step(uSplit,v.x));
    col=mix(col,vec4(c,1.),uFilmOn);
  }
  if(uRain>0.){
    vec2 px=v*uSize/uDpr; float r=sheet(px,3.2,26.,1.)*.34+sheet(px+91.,5.5,24.,7.)*.42+sheet(px+37.,10.,20.,13.)*.40; r*=wet*uRain;
    vec2 g=px/7.; vec2 c=floor(g); float t=uTime*3.+h1(c)*20.; float e=h1(c+floor(t)); vec2 d=fract(g)-.5; d.y*=1.9;
    float ring=smoothstep(.16,.0,abs(length(d)-fract(t)*.42))*(1.-fract(t))*step(.93,e)*m.b*wet*uRain*(1.-uFilmOn);
    col.rgb=mix(col.rgb,vec3(.86,.91,.93),clamp(r*.55+ring*.5,0.,1.)); col.a=max(col.a,0.);
  }
  o=vec4(col.rgb*col.a,col.a);
}`;

/** How a picture fills a box: the part of it that shows. @param {number} iw @param {number} ih @param {number} w @param {number} h @param {number} fx @param {number} fy */
export function cover(iw, ih, w, h, fx = 0.5, fy = 0.5) {
  const s = Math.max(w / iw, h / ih);
  const sw = w / (iw * s);
  const sh = h / (ih * s);
  return /** @type {[number,number,number,number]} */ ([(1 - sw) * fx, (1 - sh) * fy, sw, sh]);
}

/** @typedef {TexImageSource & {width:number,height:number}} Pic */

export class House {
  /** @param {HTMLCanvasElement} canvas */
  constructor(canvas) {
    this.canvas = canvas;
    const gl = canvas.getContext("webgl2", {
      alpha: true,
      antialias: false,
      premultipliedAlpha: true,
    });
    if (!gl) throw new Error("no webgl2");
    this.gl = gl;
    this.values = {
      lay: 0,
      wipe: 0,
      rain: 0,
      film: 0,
      split: 0.5,
      splitOn: 0,
      drop: 0,
      lean: 0.16,
    };
    this.focus = { x: 0.5, y: 0.5 };
    this.size = { w: 1, h: 1, dpr: 1 };
    /** @type {Record<string,{tex:WebGLTexture,w:number,h:number}>} */
    this.tex = {};
    /** @type {Record<string,WebGLUniformLocation|null>} */
    this.at = {};
    this.dirty = true;
    this.live = false;
    const program = gl.createProgram();
    for (const [type, src] of /** @type {[number,string][]} */ ([
      [gl.VERTEX_SHADER, VERTEX],
      [gl.FRAGMENT_SHADER, FRAGMENT],
    ])) {
      const s = gl.createShader(type);
      if (!s) throw new Error("no shader");
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
        throw new Error(gl.getShaderInfoLog(s) ?? "shader");
      gl.attachShader(program, s);
    }
    gl.linkProgram(program);
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.bindAttribLocation(program, 0, "p");
    gl.vertexAttribPointer(gl.getAttribLocation(program, "p"), 2, gl.FLOAT, false, 0, 0);
    ["uA", "uB", "uMap", "uStorm", "uFilm"].forEach((n, i) =>
      gl.uniform1i(gl.getUniformLocation(program, n), i),
    );
    for (const n of [
      "uFit",
      "uFilmFit",
      "uSize",
      "uLay",
      "uWipe",
      "uRain",
      "uTime",
      "uFilmOn",
      "uSplit",
      "uSplitOn",
      "uDpr",
      "uDrop",
      "uLean",
    ])
      this.at[n] = gl.getUniformLocation(program, n);
    this.resize = this.resize.bind(this);
    new ResizeObserver(this.resize).observe(canvas);
    new IntersectionObserver((e) => (this.live = e[0].isIntersecting)).observe(canvas);
    this.resize();
    const loop = (/** @type {number} */ t) => {
      requestAnimationFrame(loop);
      const moving = this.values.rain > 0 && (this.values.wipe > 0 || this.values.film > 0);
      if (this.live && !document.hidden && (this.dirty || moving)) this.draw(t / 1000);
    };
    requestAnimationFrame(loop);
  }
  resize() {
    const dpr = Math.min(devicePixelRatio || 1, innerWidth < 800 ? 2 : 1.5);
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    this.size = { w, h, dpr };
    this.canvas.width = Math.max(1, Math.round(w * dpr));
    this.canvas.height = Math.max(1, Math.round(h * dpr));
    this.dirty = true;
  }
  /** Puts a picture in one of the five places: a, b, map, storm or film. @param {"a"|"b"|"map"|"storm"|"film"} slot @param {Pic} pic */
  put(slot, pic) {
    const gl = this.gl;
    const w = pic instanceof HTMLVideoElement ? pic.videoWidth : pic.width;
    const h = pic instanceof HTMLVideoElement ? pic.videoHeight : pic.height;
    let t = this.tex[slot];
    if (!t) {
      t = this.tex[slot] = { tex: /** @type {WebGLTexture} */ (gl.createTexture()), w: 0, h: 0 };
    }
    gl.activeTexture(gl.TEXTURE0 + ["a", "b", "map", "storm", "film"].indexOf(slot));
    gl.bindTexture(gl.TEXTURE_2D, t.tex);
    const f = slot === "map" ? gl.NEAREST : gl.LINEAR;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pic);
    t.w = w;
    t.h = h;
    this.dirty = true;
  }
  /** @param {Partial<House["values"]>} v */
  set(v) {
    Object.assign(this.values, v);
    this.dirty = true;
  }
  /** The part of the main picture that shows. */
  fit() {
    const a = this.tex.a ?? this.tex.storm;
    return a
      ? cover(a.w, a.h, this.size.w, this.size.h, this.focus.x, this.focus.y)
      : /** @type {[number,number,number,number]} */ ([0, 0, 1, 1]);
  }
  /** @param {number} time */
  draw(time) {
    const gl = this.gl;
    const { values: q, at, size } = this;
    this.dirty = false;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.uniform4fv(at.uFit, this.fit());
    const f = this.tex.film;
    gl.uniform4fv(at.uFilmFit, f ? cover(f.w, f.h, size.w, size.h) : [0, 0, 1, 1]);
    gl.uniform2f(at.uSize, this.canvas.width, this.canvas.height);
    gl.uniform1f(at.uDpr, size.dpr);
    gl.uniform1f(at.uTime, time % 600);
    gl.uniform1f(at.uDrop, q.drop);
    gl.uniform1f(at.uLean, q.lean);
    gl.uniform1f(at.uLay, q.lay);
    gl.uniform1f(at.uWipe, q.wipe);
    gl.uniform1f(at.uRain, q.rain);
    gl.uniform1f(at.uFilmOn, q.film);
    gl.uniform1f(at.uSplit, q.split);
    gl.uniform1f(at.uSplitOn, q.splitOn);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
