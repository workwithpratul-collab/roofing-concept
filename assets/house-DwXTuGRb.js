function e(e,t,n,r,i=.5,a=.5){let o=Math.max(n/e,r/t),s=n/(e*o),c=r/(t*o);return[(1-s)*i,(1-c)*a,s,c]}var t=class{constructor(e){this.canvas=e;let t=e.getContext(`webgl2`,{alpha:!0,antialias:!1,premultipliedAlpha:!0});if(!t)throw Error(`no webgl2`);this.gl=t,this.values={lay:0,wipe:0,rain:0,film:0,split:.5,splitOn:0,drop:0,lean:.16},this.focus={x:.5,y:.5},this.size={w:1,h:1,dpr:1},this.tex={},this.at={},this.dirty=!0,this.live=!1;let n=t.createProgram();for(let[e,r]of[[t.VERTEX_SHADER,`#version 300 es
in vec2 p; out vec2 v; void main(){ v=p*.5+.5; v.y=1.-v.y; gl_Position=vec4(p,0,1); }`],[t.FRAGMENT_SHADER,`#version 300 es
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
}`]]){let i=t.createShader(e);if(!i)throw Error(`no shader`);if(t.shaderSource(i,r),t.compileShader(i),!t.getShaderParameter(i,t.COMPILE_STATUS))throw Error(t.getShaderInfoLog(i)??`shader`);t.attachShader(n,i)}t.linkProgram(n),t.useProgram(n),t.bindBuffer(t.ARRAY_BUFFER,t.createBuffer()),t.bufferData(t.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),t.STATIC_DRAW),t.enableVertexAttribArray(0),t.bindAttribLocation(n,0,`p`),t.vertexAttribPointer(t.getAttribLocation(n,`p`),2,t.FLOAT,!1,0,0),[`uA`,`uB`,`uMap`,`uStorm`,`uFilm`].forEach((e,r)=>t.uniform1i(t.getUniformLocation(n,e),r));for(let e of[`uFit`,`uFilmFit`,`uSize`,`uLay`,`uWipe`,`uRain`,`uTime`,`uFilmOn`,`uSplit`,`uSplitOn`,`uDpr`,`uDrop`,`uLean`])this.at[e]=t.getUniformLocation(n,e);this.resize=this.resize.bind(this),new ResizeObserver(this.resize).observe(e),new IntersectionObserver(e=>this.live=e[0].isIntersecting).observe(e),this.resize();let r=e=>{requestAnimationFrame(r);let t=this.values.rain>0&&(this.values.wipe>0||this.values.film>0);this.live&&!document.hidden&&(this.dirty||t)&&this.draw(e/1e3)};requestAnimationFrame(r)}resize(){let e=Math.min(devicePixelRatio||1,innerWidth<800?2:1.5),t=this.canvas.clientWidth,n=this.canvas.clientHeight;this.size={w:t,h:n,dpr:e},this.canvas.width=Math.max(1,Math.round(t*e)),this.canvas.height=Math.max(1,Math.round(n*e)),this.dirty=!0}put(e,t){let n=this.gl,r=t instanceof HTMLVideoElement?t.videoWidth:t.width,i=t instanceof HTMLVideoElement?t.videoHeight:t.height,a=this.tex[e];a||=this.tex[e]={tex:n.createTexture(),w:0,h:0},n.activeTexture(n.TEXTURE0+[`a`,`b`,`map`,`storm`,`film`].indexOf(e)),n.bindTexture(n.TEXTURE_2D,a.tex);let o=e===`map`?n.NEAREST:n.LINEAR;n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MIN_FILTER,o),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MAG_FILTER,o),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_S,n.CLAMP_TO_EDGE),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_T,n.CLAMP_TO_EDGE),n.texImage2D(n.TEXTURE_2D,0,n.RGBA,n.RGBA,n.UNSIGNED_BYTE,t),a.w=r,a.h=i,this.dirty=!0}set(e){Object.assign(this.values,e),this.dirty=!0}fit(){let t=this.tex.a??this.tex.storm;return t?e(t.w,t.h,this.size.w,this.size.h,this.focus.x,this.focus.y):[0,0,1,1]}draw(t){let n=this.gl,{values:r,at:i,size:a}=this;this.dirty=!1,n.viewport(0,0,this.canvas.width,this.canvas.height),n.uniform4fv(i.uFit,this.fit());let o=this.tex.film;n.uniform4fv(i.uFilmFit,o?e(o.w,o.h,a.w,a.h):[0,0,1,1]),n.uniform2f(i.uSize,this.canvas.width,this.canvas.height),n.uniform1f(i.uDpr,a.dpr),n.uniform1f(i.uTime,t%600),n.uniform1f(i.uDrop,r.drop),n.uniform1f(i.uLean,r.lean),n.uniform1f(i.uLay,r.lay),n.uniform1f(i.uWipe,r.wipe),n.uniform1f(i.uRain,r.rain),n.uniform1f(i.uFilmOn,r.film),n.uniform1f(i.uSplit,r.split),n.uniform1f(i.uSplitOn,r.splitOn),n.drawArrays(n.TRIANGLES,0,3)}};export{e as n,t};