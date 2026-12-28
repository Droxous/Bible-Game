// The sky, the sun, the moon, the stars, the clouds and the light that falls on everything.
import { THREE, canvasTex, rng, lerp, damp } from './util.js';
import { U, GLSL_NOISE } from './mat.js';
// top, middle and horizon colours, fog, sun direction and strength, light from above and below
export const SKIES = {
  morning: { a: '#3f8fe0', b: '#a9dcf7', c: '#ffe3b8', fog: '#d9ecf2', near: 45, far: 210, sun: '#ffe2ae', si: 3.1, d: [.55, .55, .5], up: '#cfe6ff', dn: '#8f8a5c', hi: 1.35, cl: .55, rim: '#fff0cf' },
  day: { a: '#1f7fe0', b: '#86c8f5', c: '#dff2fb', fog: '#cfe6f3', near: 55, far: 230, sun: '#fff2d4', si: 3.3, d: [.45, .85, .4], up: '#d6ebff', dn: '#94905f', hi: 1.45, cl: .5, rim: '#fff4dc' },
  desert: { a: '#3a86cf', b: '#a8d2ea', c: '#f8e3bb', fog: '#f0dfc0', near: 45, far: 210, sun: '#ffeabf', si: 3.4, d: [.5, .8, .35], up: '#dbe9f5', dn: '#b0925e', hi: 1.4, cl: .28, rim: '#fff0cf' },
  sunset: { a: '#3d4f9e', b: '#e8879a', c: '#ffc36b', fog: '#f0b18f', near: 40, far: 200, sun: '#ffb163', si: 3.0, d: [.75, .3, -.45], up: '#c5b4e6', dn: '#8a6256', hi: 1.3, cl: .6, rim: '#ffcf96' },
  dawn: { a: '#4668b5', b: '#f0a7b0', c: '#ffdca0', fog: '#f0c9b8', near: 40, far: 200, sun: '#ffcb8c', si: 2.7, d: [-.7, .33, -.5], up: '#ccc8ee', dn: '#907468', hi: 1.35, cl: .55, rim: '#ffe0b0' },
  night: { a: '#0b1440', b: '#1f3277', c: '#46549c', fog: '#2c3a78', near: 35, far: 180, sun: '#a9c0ff', si: 1.55, d: [-.45, .8, -.4], up: '#7f97e6', dn: '#3d4378', hi: 1.45, cl: .2, n: 1, rim: '#b9ccff' },
  storm: { a: '#28313f', b: '#46535f', c: '#76838a', fog: '#59666f', near: 18, far: 130, sun: '#b9c9d6', si: 1.1, d: [.3, .9, .3], up: '#9fb0c0', dn: '#4d5459', hi: 1.45, cl: 1, n: .45, rim: '#cfdce6' },
  dark: { a: '#151420', b: '#2e2a3c', c: '#5c4a4e', fog: '#3a3340', near: 30, far: 150, sun: '#b99a9a', si: .85, d: [.3, .8, .5], up: '#7e7896', dn: '#3a3238', hi: 1.2, cl: 1, n: .5, rim: '#d8b8b0' },
  glory: { a: '#f0c65f', b: '#ffe6a3', c: '#fff8e2', fog: '#ffeec2', near: 45, far: 230, sun: '#fff0c0', si: 2.7, d: [.3, .85, .45], up: '#fff6e0', dn: '#d9b777', hi: 1.55, cl: .5, rim: '#ffffff' },
  room: { a: '#1b1420', b: '#1b1420', c: '#1b1420', fog: '#1b1420', near: 60, far: 160, sun: '#ffe0b0', si: 2.3, d: [.4, .95, .6], up: '#ffeed8', dn: '#8a6a58', hi: 1.25, cl: 0, rim: '#ffe3ba' },
  lamp: { a: '#0f0c18', b: '#0f0c18', c: '#0f0c18', fog: '#0f0c18', near: 40, far: 120, sun: '#ffb76b', si: 1.5, d: [-.3, .95, .5], up: '#b8a4d6', dn: '#57434f', hi: 1.05, cl: 0, n: 1, rim: '#ffc88a' },
  sea: { a: '#0a3a63', b: '#12608c', c: '#1d8bab', fog: '#12608c', near: 8, far: 70, sun: '#b5f0ff', si: 1.9, d: [.2, 1, .2], up: '#a6e6ff', dn: '#1d4d6b', hi: 1.6, cl: 0, n: .3, rim: '#aef0ff' },
};
const C = s => new THREE.Color(s);
export class Sky {
  constructor(scene) {
    this.scene = scene; this.u = { a: { value: C('#fff') }, b: { value: C('#fff') }, c: { value: C('#fff') }, sc: { value: C('#fff') }, sd: { value: new THREE.Vector3(0, 1, 0) }, n: { value: 0 }, cl: { value: 0 }, t: U.time };
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 20), new THREE.ShaderMaterial({ uniforms: this.u, side: THREE.BackSide, depthWrite: false, fog: false, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 p;uniform vec3 a,b,c,sc,sd;uniform float n,cl,t;${GLSL_NOISE}
float f(vec2 q){return ns(q)*.5+ns(q*2.1+3.)*.27+ns(q*4.3+7.)*.15+ns(q*9.1)*.08;}
void main(){vec3 d=normalize(p);float y=d.y;vec3 k=mix(c,b,smoothstep(-.02,.2,y));k=mix(k,a,smoothstep(.12,.7,y));
float s=max(0.,dot(d,sd));k+=sc*(pow(s,6.)*.13+pow(s,60.)*.3)*(1.-n*.75);k+=sc*smoothstep(.9988,.9993,s)*mix(4.5,1.6,n);
if(n>.9){vec2 g=vec2(atan(d.z,d.x)*60.,d.y*70.);vec2 i=floor(g);float r=hs(i+3.);float q=length(fract(g)-vec2(.3+.4*hs(i),.3+.4*hs(i+9.)));k+=vec3(1.,.95,.85)*step(.9,r)*smoothstep(.13,.0,q)*(.7+.6*sin(t*(1.+r*3.)+r*40.))*smoothstep(.0,.25,y)*2.2;k+=vec3(.25,.3,.55)*smoothstep(.55,.95,f(d.xz*3.+d.y))*.35*smoothstep(.1,.5,y);}
if(cl>.01&&y>.015){vec2 q=d.xz/(y+.16);float m=f(q*1.1+t*.006);float w=smoothstep(1.02-cl*.62,1.22-cl*.5,m+.12);vec3 lit=mix(mix(b,vec3(1.),.72),sc,.18)*(1.-n*.55);vec3 sh=mix(a,b,.55)*(cl>.9?.75:1.05);k=mix(k,mix(lit,sh,smoothstep(.42,.86,f(q*1.7+4.+t*.004))*.7),w*smoothstep(.015,.17,y)*.92);}
gl_FragColor=vec4(k,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` }));
    this.dome.renderOrder = -10; this.dome.frustumCulled = false; scene.add(this.dome);
    this.hemi = new THREE.HemisphereLight(); this.sun = new THREE.DirectionalLight(); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -.0005; this.sun.shadow.normalBias = .045; this.fog = new THREE.Fog('#fff', 40, 200); scene.fog = this.fog; this.fill = new THREE.DirectionalLight('#fff4e6', .5); scene.add(this.fill, this.fill.target);
    // two lamps that scenes can put anywhere: a fire, a burning bush, an angel
    this.lamps = [0, 1].map(() => { const p = new THREE.PointLight('#ff9a3d', 0, 26, 1.6); scene.add(p); return { p, i: 0, fl: 0 }; });
    scene.add(this.hemi, this.sun, this.sun.target); this.dir = new THREE.Vector3(0, 1, 0); this.flash = 0; this.size(26); this.now = null; this.set('day');
  }
  size(s) { if (this.sz === s) return; this.sz = s; const c = this.sun.shadow.camera; c.left = c.bottom = -s; c.right = c.top = s; c.near = 1; c.far = 140; c.updateProjectionMatrix(); }
  // changes the sky at once, or slowly over some seconds
  set(k, secs = 0) { const g = SKIES[k] || k, v = { n: 0, cl: 0, ...g }; const o = { a: C(v.a), b: C(v.b), c: C(v.c), fog: C(v.fog), sun: C(v.sun), up: C(v.up), dn: C(v.dn), rim: C(v.rim), d: new THREE.Vector3(...v.d).normalize(), near: v.near, far: v.far, si: v.si, hi: v.hi, n: v.n, cl: v.cl }; this.key = k; if (secs && this.now) { this.from = this.now; this.to = o; this.t = 0; this.secs = secs; } else { this.to = null; this.apply(o); } }
  apply(o) { this.now = o; const u = this.u; u.a.value.copy(o.a); u.b.value.copy(o.b); u.c.value.copy(o.c); u.sc.value.copy(o.sun); u.sd.value.copy(o.d); u.n.value = o.n; u.cl.value = o.cl; this.fog.color.copy(o.fog); this.fog.near = o.near; this.fog.far = o.far; this.hemi.color.copy(o.up); this.hemi.groundColor.copy(o.dn); this.hemi.intensity = o.hi; this.sun.color.copy(o.sun); this.sun.intensity = o.si; this.dir.copy(o.d); if (this.dir.y < .28) { this.dir.y = .28; this.dir.normalize(); } U.night.value = o.n; U.rim.value.copy(o.rim); const lum = .3 + .7 * Math.min(1, o.si / 2.8); U.s1.value.copy(o.c).multiplyScalar(lum); U.s2.value.copy(o.b).lerp(o.a, .3).multiplyScalar(lum); U.s3.value.copy(o.dn).multiplyScalar(.6 * lum); }
  lamp(i, x, y, z, color, power = 30, flicker = .15, reach = 26) { const l = this.lamps[i]; l.p.position.set(x, y, z); l.p.color.set(color || '#ff9a3d'); l.p.distance = reach; l.i = power; l.fl = flicker; }
  off() { for (const l of this.lamps) { l.i = 0; l.p.intensity = 0; } this.flash = 0; }
  bolt() { this.flash = 1; }
  tick(dt, cam, x, y, z) {
    if (this.to) { this.t += dt; const k = Math.min(1, this.t / this.secs), f = this.from, g = this.to, o = {}; for (const q in g) o[q] = g[q].isColor ? f[q].clone().lerp(g[q], k) : g[q].isVector3 ? f[q].clone().lerp(g[q], k).normalize() : lerp(f[q], g[q], k); this.apply(o); if (k >= 1) this.to = null; }
    this.flash = Math.max(0, this.flash - dt * 2.4); const fl = this.flash > .6 || this.flash > .15 && this.flash < .4 ? this.flash : 0; this.hemi.intensity = this.now.hi + fl * 2.2;
    for (const l of this.lamps) l.p.intensity = damp(l.p.intensity, l.i * (1 - l.fl * .5 + l.fl * (Math.sin(U.time.value * 11 + l.p.position.x) * .5 + Math.sin(U.time.value * 23) * .3)), 8, dt);
    cam.getWorldDirection(this.fill.target.position).multiplyScalar(10).add(cam.position); this.fill.position.copy(cam.position); this.fill.position.y += 2.5; this.fill.intensity = this.now.n > .6 ? .6 : .9; this.fill.target.updateMatrixWorld();
    this.dome.position.copy(cam.position); const q = this.sz * 2 / 2048 * 8, X = Math.round(x / q) * q, Z = Math.round(z / q) * q; this.sun.target.position.set(X, y, Z); this.sun.position.set(X + this.dir.x * 70, y + this.dir.y * 70, Z + this.dir.z * 70);
  }
}
// a soft round glow, used for halos, lamps, stars and angels
let glowT; export const glowTex = () => glowT ||= canvasTex(128, 128, g => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.25, 'rgba(255,255,255,.5)'); q.addColorStop(.6, 'rgba(255,255,255,.12)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); });
export function glow(color, size, op = .8) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); m.material.keep = true; m.scale.setScalar(size); return m; }
void rng;
