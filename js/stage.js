// Runs the story. A chapter is a list of scenes, and every scene is a small script that uses the helpers in this file:
// say, v (words from the Bible), go, act, gather, ask, walk, cam, cut and loop (for a game of its own).
import { THREE, Kit, TAU, clamp, lerp, damp, dist, smooth, wrapAngle, turnTo, rng } from './util.js';
import { U, kitMat } from './mat.js';
import { Sky, glow, glowTex } from './sky.js';
import { Post } from './post.js';
import { Effects } from './effects.js';
import { World } from './world.js';
import { Person, Crowd, staffKit } from './people.js';
import { Animal, Bird, Fish, Snake } from './animals.js';
import { P } from './props.js';
import { save, store, chap } from './save.js';
import { sfx, music, ambience } from './audio.js';
import { VERSES } from './data/verses.js';
import { LOOK } from './story/cast.js';
export const verse = k => VERSES[k] || '';
export const refOf = k => k.split('|')[0].replace('Psalms ', 'Psalm ');
// a boat or ship that people can stand in
export class Boat {
  constructor(name = 'boat', o = {}) { const k = new Kit(); P[name](k, o); this.g = new THREE.Group(); this.m = k.mesh(); this.g.add(this.m); this.g.rotation.order = 'YXZ'; this.x = this.y = this.z = this.h = this.v = 0; this.speed = o.speed || 5; this.crew = []; this.top = 2; this.sink = o.sink ?? .12; this.boat = 1; this.rock = o.rock ?? 1; }
  at(x, z, h) { this.x = x; this.z = z; if (h !== undefined) this.h = h; return this; }
  add(p, x, z, y = .2, h = 0) { p.x = x; p.z = z; p.h = h; p.by = y; p.placed = false; this.g.add(p.g); this.crew.push(p); return p; }
  drop(p) { this.crew = this.crew.filter(q => q !== p); }
  tick(dt, y = 0, w) { this.y = y; const t = U.time.value; let rx = Math.sin(t * .9) * .02, rz = Math.sin(t * .7 + 1) * .03; if (w) { const s = Math.sin(this.h), c = Math.cos(this.h); rx = -(w.h(this.x + s * 1.6, this.z + c * 1.6) - w.h(this.x - s * 1.6, this.z - c * 1.6)) / 3.2; rz = (w.h(this.x + c, this.z - s) - w.h(this.x - c, this.z + s)) / 2; } this.g.position.set(this.x, y - this.sink + (this.lift || 0), this.z); this.g.rotation.set(damp(this.g.rotation.x, rx * this.rock, 4, dt), this.h, damp(this.g.rotation.z, rz * this.rock + (this.lean || 0), 4, dt)); for (const p of this.crew) p.tick(dt, p.by); }
}
const A = new THREE.Vector3(), B = new THREE.Vector3(), V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), V3 = new THREE.Vector3();
export class Stage {
  constructor(R) {
    this.R = R; this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(46, 1, .1, 900); this.sky = new Sky(this.scene); this.fx = new Effects(this.scene); this.post = new Post(R); this.token = 0; this.actors = []; this.by = {}; this.items = []; this.timers = []; this.loops = []; this.auto = 0; this.speedup = 1; this.yaw = 0; this.pitch = .3; this.zoom = 7; this.cpos = new THREE.Vector3(0, 4, 10); this.clook = new THREE.Vector3(); this.marker(); this.extra = [];
  }
  marker() {
    const g = this.mk = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: '#ffdf7a', transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, vertexColors: true, fog: false }), c = new THREE.CylinderGeometry(.75, .75, 7, 28, 1, true), a = []; for (let i = 0; i < c.attributes.position.count; i++) { const k = 1 - (c.attributes.position.getY(i) + 3.5) / 7; a.push(k * k, k * k, k * k); } c.setAttribute('color', new THREE.Float32BufferAttribute(a, 3)); c.translate(0, 3.5, 0); g.add(new THREE.Mesh(c, m)); this.mkr = new THREE.Mesh(new THREE.TorusGeometry(.85, .06, 8, 36).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff0b8', fog: false })); this.mkr.position.y = .1; g.add(this.mkr); const k = new Kit(); k.cone(.24, .42, '!#ffcf3a', 0, 0, 0, 5, Math.PI); this.mka = k.mesh(kitMat, false); g.add(this.mka); g.visible = false; this.scene.add(g);
    this.dots = new THREE.InstancedMesh(new THREE.CircleGeometry(.13, 12).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffe79a', transparent: true, opacity: .85, depthWrite: false, fog: false }), 16); this.dots.frustumCulled = false; this.dots.visible = false; this.scene.add(this.dots); this.o3 = new THREE.Object3D();
  }
  /* ---------- the timetable ---------- */
  // a promise that never comes true once the player has left the scene
  p(f) { const my = this.token; return new Promise(r => f(v => { if (this.token === my) r(v); })); }
  clear() { this.token++; for (const a of this.actors) this.free3(a.g); for (const e of this.extra) this.free3(e); this.extra = []; this.actors = []; this.by = {}; for (const i of this.items) if (i.g) this.free3(i.g); this.items = []; this.timers = []; this.loops = []; this.goal = null; this.list = null; this.w?.dispose(); this.w = null; this.crowds = []; this.fx.reset(); this.sky.off(); this.hero = null; this.shot = null; this.swayAmp = 0; this.trail = []; this.lock = false; this.mode = 'walk'; this.talker = null; this.dark = 0; this.flyY = 0; U.wind.value = 1; this.ui?.goal(null); this.ui?.btn(null); this.ui?.meter(null); this.zoomK = 1; this.pace = 1; this.wade = false; this.still = false; this.onPress = null; this.ui?.zone(0); }
  free3(g) { g.removeFromParent(); g.traverse(m => { if (m.geometry && !m.geometry.shared && !m.userData.keep) m.geometry.dispose(); if (m.isInstancedMesh) m.dispose(); m.skeleton?.dispose(); }); }
  async open(ch, i = 0) { // plays a chapter from scene i to its end
    const run = this.round = Symbol(); this.ch = ch; this.playing = true; if (i === 0) this.tally = { right: 0, asked: 0, miss: 0 }; else this.tally ||= { right: 0, asked: 0, miss: 0 }; this.used = []; for (; i < ch.scenes.length; i++) { this.si = i; const c = chap(ch.id); if (!c.done) c.scene = i; save.last = ch.id; store(); await this.stageScene(ch, ch.scenes[i], i, run); if (this.round !== run) return false; } return this.round === run;
  }
  async stageScene(ch, d, i, run) {
    await this.ui.fade(1); if (this.round !== run) return; /* the player already went somewhere else */ this.clear(); const my = this.token; this.sky.set(d.sky || 'day'); music(d.music || 'journey'); ambience(d.amb || ''); this.def = d; this.fx.setMotes(d.motes ?? .45, d.motec || '#ffe9b8'); this.w = new World(this.scene, { seed: i + ch.id.length * 3, ...d.world }); this.sky.size(d.world?.room ? 16 : d.shadow || 24);
    d.build?.(this.w, this); this.w.finish(); this.w.water?.light(this.sky); if (!this.hero && d.hero) this.be(this.man(...d.hero)); const h = this.hero; if (h) { this.yaw = d.yaw ?? h.h; this.pitch = d.pitch ?? .27; this.zoom = d.zoom || (d.world?.room ? 7.5 : 7.6); this.seed(); } this.sett(.6); this.camera(.01, null); this.ui.hud(this); this.R.compile?.(this.scene, this.cam); this.ui.place(d.place, d.when); await this.ui.fade(0); if (this.token !== my) return; await d.play(this); if (this.token !== my) return; this.goal = null; this.ui.goal(null);
  }
  sett(t) { for (let q = 0; q < t; q += .05) for (const a of this.actors) this.tickActor(a, .05); }
  leave() { this.round = null; this.playing = false; this.clear(); }
  /* ---------- who is here ---------- */
  man(name, x = 0, z = 0, h = 0, o = {}) { const p = new Person({ ...(LOOK[name.split('#')[0]] || {}), ...o }); return this.add(p, name, x, z, h); }
  pet(kind, x, z, h = 0, o = {}) { return this.add(new Animal(kind, o), o.name || kind, x, z, h); }
  bird(kind, x, z, y = 3, h = 0, o = {}) { const b = this.add(new Bird(kind, o), o.name || kind, x, z, h); b.y = y; b.sky = 1; return b; }
  fish(x, z, y, o = {}) { const f = this.add(new Fish(o), o.name || 'fish', x, z, o.h || 0); f.y = y; f.sky = 1; return f; }
  snake(x, z, h, o) { return this.add(new Snake(o), 'snake', x, z, h); }
  boat(name, x, z, h, o) { return this.add(new Boat(name, o), o?.name || 'boat', x, z, h); }
  add(a, name, x, z, h) { a.at(x, z, h); a.name = name; this.by[name] = a; this.actors.push(a); this.scene.add(a.g); return a; }
  kill(a) { this.actors = this.actors.filter(b => b !== a); this.items = this.items.filter(i => i !== a); if (a.crew) a.crew.forEach(c => this.free3(c.g)); this.free3(a.g); if (this.by[a.name] === a) delete this.by[a.name]; }
  be(a) { this.hero = a; a.follow = null; this.trail = []; return a; }
  crowd(spots, o = {}) { const c = new Crowd(spots, o.h || ((x, z) => this.w.h(x, z)), rng(o.seed || 7), o); this.scene.add(c.g); this.extra.push(c.g); this.crowds.push(c); return c; }
  // people or animals that walk behind the hero, along the same path
  follow(...list) { let d = 1.5; for (const a of this.actors) if (a.follow) d = Math.max(d, a.follow + 1.1); for (const a of list) { a.follow = d; a.side = (Math.random() - .5) * 1.1; d += a.gap || (a.d ? .8 + a.d.L * a.scale : 1.05); } }
  // sits on an animal and rides it. ride(person, null) gets off
  ride(p, a) { p.mount = a; p.pose = a ? 'ride' : 'idle'; }
  stay(...list) { for (const a of list.length ? list : this.actors) { a.follow = null; a.v = 0; } }
  seed() { const h = this.hero; this.trail = []; if (!h) return; for (let i = 60; i >= 0; i--) this.trail.push([h.x - Math.sin(h.h) * i * .5, h.z - Math.cos(h.h) * i * .5]); }
  thing(name, x, z, ry, o) { return this.w.thing(name, x, z, ry, o); }
  mesh(fn, x = 0, y = 0, z = 0) { const k = new Kit(); fn(k); const m = k.mesh(); m.position.set(x, y, z); this.scene.add(m); this.extra.push(m); return m; }
  glow(x, y, z, color = '#ffe9a8', size = 3, op = .8) { const g = glow(color, size, op); g.position.set(x, y, z); this.scene.add(g); this.extra.push(g); return g; }
  // a shining pillar from heaven
  beam(x, z, color = '#fff2c4', r = 1.6, h = 30, op = .35) { const c = new THREE.CylinderGeometry(r * 1.4, r, h, 32, 1, true), a = []; for (let i = 0; i < c.attributes.position.count; i++) { const k = .35 + .65 * (c.attributes.position.getY(i) / h + .5); a.push(k, k, k); } c.setAttribute('color', new THREE.Float32BufferAttribute(a, 3)); const m = new THREE.Mesh(c, new THREE.MeshBasicMaterial({ color, vertexColors: true, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); m.material.onBeforeCompile = q => { q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying float vE;').replace('#include <project_vertex>', '#include <project_vertex>\nvec3 e=normalize(cameraPosition-(modelMatrix*vec4(position,1.)).xyz);vec2 a=normalize(e.xz+1e-4),b=normalize(normal.xz+1e-4);vE=pow(abs(dot(a,b)),2.2)*1.35;'); q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vE;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a*=vE;'); }; m.position.set(x, (this.w?.h(x, z) || 0) + h / 2 - .3, z); this.scene.add(m); this.extra.push(m); m.out = (secs = 1.5) => this.tw(secs, (_, k) => { m.material.opacity = op * (1 - k); m.visible = k < 1; }); return m; }
  rainbow(x, z, r = 60, ry = 0, op = .5) { const g = new THREE.RingGeometry(r * .84, r, 96, 7, 0, Math.PI), cs = ['#8a4fd0', '#4a5fe0', '#3fa8f0', '#4fc96a', '#ffe04a', '#ff9a3a', '#f0484a', '#f0484a'].map(c => new THREE.Color(c)), a = [], pos = g.attributes.position; for (let i = 0; i < pos.count; i++) { const k = (Math.hypot(pos.getX(i), pos.getY(i)) - r * .84) / (r * .16), c = cs[Math.round(k * 7)]; const e = Math.sin(clamp(k) * Math.PI) ** .4; a.push(c.r * (.3 + e * .7), c.g * (.3 + e * .7), c.b * (.3 + e * .7)); } g.setAttribute('color', new THREE.Float32BufferAttribute(a, 3)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); m.position.set(x, -4, z); m.rotation.y = ry; this.scene.add(m); this.extra.push(m); return m; }
  sfx(n, ...a) { sfx[n]?.(...a); }
  mus(n) { music(n); } amb(n) { ambience(n); } get calm() { return save.calm; }
  kit(fn) { const k = new Kit(); fn(k); return k; }
  get props() { return P; }
  staff() { return staffKit(); }
  kitG(fn) { const g = new THREE.Group(); g.add(this.kit(fn).mesh()); return { g }; }
  /* ---------- telling the story ---------- */
  async say(text, ref) { this.talker = null; await this.panel({ text, ref: ref && refOf(ref) }); }
  // words from the Bible, exactly as written. who: the person who says them
  async v(key, who) { const a = who && (this.by[who] || Object.values(this.by).find(b => b.o?.is === who)); this.talker = a || null; if (a?.o) a.talk = true; await this.panel({ text: verse(key), ref: refOf(key), who: who || 'The Bible says', bible: true, solo: !who }); if (a) a.talk = false; this.talker = null; }
  panel(o) { this.lock = true; return this.p(r => this.ui.panel(o, () => { this.lock = false; r(); })); }
  card(text, sub, secs = 2.6) { this.ui.card(text, sub, secs); return this.wait(this.auto ? .1 : secs); }
  // goes black, changes something, and comes back
  async cut(fn, text, sub) { await this.p(r => this.ui.fade(1).then(r)); this.shot = null; fn?.(); this.seed(); this.sett(.3); if (text) { this.ui.card(text, sub, 2.2); await this.wait(this.auto ? .1 : 2.2); } this.camera(.01, null); await this.p(r => this.ui.fade(0).then(r)); }
  wait(t) { return this.p(r => this.timers.push({ t, r })); }
  tw(secs, f) { return this.p(r => { let t = 0; this.loops.push({ f: dt => { t += dt; const k = Math.min(1, t / secs); f(k * k * (3 - 2 * k), k); return k >= 1; }, r }); }); }
  // a game of its own: f runs on every picture until it gives something back
  loop(f, o = {}) { return this.p(r => this.loops.push({ f, r, auto: o.auto })); }
  /* ---------- where the camera looks ---------- */
  view(p, l, secs = 1.6) { const y = (x, z) => this.w ? this.w.h(x, z) : 0; void y; this.shot = { p: new THREE.Vector3(...p), l: new THREE.Vector3(...l), k: secs <= .02 ? 1 : 0, secs, p0: this.cam.position.clone(), l0: this.clook.clone() }; return this.wait(this.auto ? .05 : Math.min(secs, 1.2)); }
  free() { this.shot = null; }
  sway(a) { this.swayAmp = a; }
  /* ---------- things to do ---------- */
  go(x, z, label, o = {}) { this.shot = null; const y = o.y; return this.p(r => { this.goal = { x, z, y, r: o.r || 1.7, label, icon: o.icon || 'walk', done: () => { sfx.done(); r(); } }; this.ui.goal(label, o.icon || 'walk'); }); }
  // walk there, then press the big button
  act(x, z, label, btn, o = {}) { this.shot = null; if (x?.g) { const a = x; [x, z, label, btn, o] = [a.x, a.z, z, label, { on: a, r: 2.3, ...(btn || {}) }]; } return this.p(r => { this.goal = { x, z, y: o.y, r: o.r || 2, label, btn, on: o.on, icon: o.icon || 'hand', done: () => { sfx.tap(); r(); } }; this.ui.goal(label, o.icon || 'hand'); }); }
  talk(a, label, btn = 'Talk') { return this.act(a, label, btn, { icon: 'talk' }).then(() => { if (a.o) a.face(this.hero); if (this.hero.o) this.hero.face(a); }); }
  // picks up a number of things. make(i) gives back the thing to show; o.each runs after every one
  gather(spots, make, label, o = {}) {
    this.shot = null; const n = o.n || spots.length; let got = 0; return this.p(r => {
      const L = this.items = spots.map((q, i) => { const m = typeof make === 'function' ? make(i, q) : make; const g = m.g ? m.g : new THREE.Group(); if (!m.g) { const k = new Kit(); P[m]?.(k, o.o || {}); g.add(k.mesh()); } if (!g.parent) this.scene.add(g); const it = { g, x: q[0], z: q[1], i, a: m.g && m.at ? m : null, r: o.r || 1.25, y: q[2] ?? this.w.h(q[0], q[1]) }; if (!it.a) g.position.set(it.x, it.y, it.z); if (o.sc && !it.a) g.scale.setScalar(o.sc); if (!o.noGlow) { it.s = glow(o.glow || '#ffe28a', o.gs || 1.7, .55); it.s.position.y = (o.gy ?? .4) / (o.sc || 1); it.s.scale.divideScalar(o.sc || 1); g.add(it.s); } return it; });
      this.list = { n, take: it => { this.items = this.items.filter(q => q !== it); if (it.s) it.s.removeFromParent(); got++; sfx.pick(got - 1); this.fx.sparkle(it.x, it.y + .5, it.z, 12); const go = o.each?.(it.i, got, it); if (!it.a) { this.free3(it.g); } this.ui.count(got, n); if (got >= n) { for (const q of this.items) if (!q.a) this.free3(q.g); this.items = []; this.list = null; this.ui.goal(null); sfx.done(); Promise.resolve(go).then(() => r()); } } }; this.ui.goal(label, o.icon || 'pick', 0, n); void L;
    });
  }
  // press the big button a number of times. f(done from 0 to 1, how many)
  tap(n, label, btn, icon = 'hand', f) { let k = 0, t = 0; this.still = true; this.ui.goal(label, icon); this.ui.btn(btn, icon); this.bar(0, ''); return this.p(r => { const hit = () => { if (k >= n) return; k++; this.bar(k / n); f?.(k / n, k); if (k >= n) { this.onPress = null; this.still = false; this.ui.goal(null); this.bar(null); sfx.done(); r(); } }; this.onPress = hit; this.loops.push({ f: dt => { t += dt; if (this.auto && t > .15) { t = 0; hit(); } return k >= n; }, r() { } }); }); }
  // a pointer swings to and fro. Press while it is in the green part, n times
  aim(n, label, btn, icon = 'hand', f, o = {}) { let k = 0, t = 0, v = 0, rest = 0; const w = o.wide || .17; this.still = true; this.ui.goal(label, icon, 0, n > 1 ? n : 0); this.ui.btn(btn, icon); this.ui.zone(w); return this.p(r => { const end = () => { this.onPress = null; this.still = false; this.ui.goal(null); this.ui.zone(0); this.bar(null); sfx.done(); r(); }; const hit = () => { if (rest > 0 || k >= n) return; const ok = Math.abs(v - .5) <= w; rest = ok ? .7 : .45; if (ok) { k++; sfx.yes(); if (n > 1) this.ui.count(k, n); } else sfx.no(); f?.(ok, k, v); if (k >= n) end(); }; this.onPress = hit; this.loops.push({ f: dt => { rest -= dt; if (rest <= 0) t += dt * (o.speed || 1); v = .5 - Math.cos(t * 1.9) * .5; if (k < n) this.bar(v); if (this.auto && Math.abs(v - .5) < .05) hit(); return k >= n; }, r() { } }); }); }
  // one of the puzzles from the puzzle room, in the middle of the story
  async puz(kind, what, title) { this.lock = true; await this.p(r => this.ui.puzzle(kind, what, title).then(r)); this.lock = false; }
  walk(a, x, z, sp) { return this.p(r => { a.to = { x, z, r, sp: sp || a.speed }; }); }
  run(a, x, z) { return this.walk(a, x, z, 5); }
  turn(a, b) { a.face(b); }
  pose(p, ...list) { for (const a of list) a.pose = p; }
  // a question from this chapter. A right answer lights a lamp
  async ask(n = 1) { for (let i = 0; i < n; i++) { this.shot ||= null; const q = this.pickQ(); if (!q) return; this.lock = true; const ok = await this.p(r => this.ui.quiz(q, r, this)); this.lock = false; this.tally.asked++; if (ok) this.tally.right++; else this.tally.miss++; if (this.hero && ok) { this.fx.sparkle(this.hero.x, this.hero.y + 1.6, this.hero.z, 18); } this.ui.hud(this); store(); } }
  pickQ() { const L = save.level, all = this.ch.q.map((q, i) => ({ q, i, id: this.ch.id + i })), told = all.filter(q => (q.q.s || 0) <= this.si && !this.used.includes(q.i)), now = told.filter(q => (q.q.s || 0) === this.si), free = now.length ? now : told, fit = q => L === 1 ? q.q.l === 1 : L === 3 ? q.q.l >= 2 : true, pool = free.filter(fit); const list = (pool.length ? pool : free.length ? free : all).sort((a, b) => (save.seen[a.id] || 0) - (save.seen[b.id] || 0) || (L === 1 ? a.q.l - b.q.l : 0)); if (!list.length) return null; const least = save.seen[list[0].id] || 0, same = list.filter(q => (save.seen[q.id] || 0) === least), c = same[Math.random() * same.length | 0]; this.used.push(c.i); save.seen[c.id] = (save.seen[c.id] || 0) + 1; return c.q; }
  // a hidden scroll with something the Bible really says
  scroll(x, z, i) { const id = this.ch.id + i, k = new Kit(); P.scroll(k); const g = new THREE.Group(), m = k.mesh(); m.scale.setScalar(1.5); m.position.y = .55; g.add(m); const s = glow('#9fd8ff', 1.8, .7); s.position.y = .6; g.add(s); this.scene.add(g); this.extra.push(g); const y = this.w.h(x, z); g.position.set(x, y, z); if (save.scrolls[id]) { s.material = s.material.clone(); s.material.opacity = .15; } (this.w.scrolls ||= []).push({ g, m, x, z, i, id, old: !!save.scrolls[id] }); }
  bar(v, label) { this.ui.meter(v, label); }
  /* ---------- every picture ---------- */
  update(dt, I) {
    if (!this.w) return; U.time.value += dt; const h = this.hero, t = U.time.value; for (const q of [...this.timers]) { q.t -= dt; if (q.t <= 0) { this.timers.splice(this.timers.indexOf(q), 1); q.r(); } }
    let ax = null; if (this.auto && h && !this.lock) { const L = this.loops.find(l => l.auto), g = this.goal || (this.list && this.items.length ? this.items.reduce((a, b) => dist(a, h) < dist(b, h) ? a : b) : null), q = L ? L.auto(dt) : g; if (q) { const X = q.x ?? q[0], Z = q.z ?? q[1], a = Math.atan2(X - h.x, Z - h.z), d = Math.hypot(X - h.x, Z - h.z); ax = d > .25 ? a : null; const moved = Math.hypot(h.x - (this.lx || 0), h.z - (this.lz || 0)); this.stuck = d > (g?.r || 1) && moved < .02 ? (this.stuck || 0) + dt : 0; this.lx = h.x; this.lz = h.z; if (this.stuck > 1.2 && !L) { (window.autoLog ||= []).push(`stuck ${this.ch?.id} scene ${this.si} "${g?.label || this.ui.goalText}" at ${h.x.toFixed(1)},${h.z.toFixed(1)} to ${X.toFixed(1)},${Z.toFixed(1)}`); h.x = X; h.z = Z; this.stuck = 0; } } if (this.goal?.btn && dist(h, this.goal) < this.goal.r) this.press(); }
    if (h && this.playing) this.drive(dt, I, ax);
    for (const l of [...this.loops]) { const v = l.f(dt, I, ax); if (v) { const i = this.loops.indexOf(l); if (i >= 0) this.loops.splice(i, 1); l.r(v); } }
    for (const a of this.actors) this.tickActor(a, dt); for (const c of this.crowds || []) c.tick(dt);
    if (h && !this.lock) this.reach(h, dt); this.w.tick(dt, t); this.guide(dt, t); for (const s of this.w.scrolls || []) { s.m.rotation.y = t * 1.3; s.m.position.y = .6 + Math.sin(t * 2) * .08; }
    for (const i of this.items) if (i.s) i.s.material.opacity = .55;
  }
  drive(dt, I, ax) {
    const h = this.hero; if (h.o && this.pose4) { h.pose = this.pose4; } let mx = I.x, my = I.y, m = Math.hypot(mx, my), a = Math.atan2(-mx * Math.cos(this.yaw) + my * Math.sin(this.yaw), mx * Math.sin(this.yaw) + my * Math.cos(this.yaw)); if (ax !== null) { a = ax; m = 1; } const top = (this.mode === 'walk' ? 4.7 : h.speed || 5) * this.pace; if (this.lock || h.to || this.still) m = 0; if (m > .05 && h.o && h.pose !== 'idle' && h.pose !== 'carry' && this.mode === 'walk') h.pose = 'idle';
    if (this.mode === 'walk') { h.v = damp(h.v, m * top, m ? 9 : 14, dt); if (m > .05) h.h = turnTo(h.h, a, dt * 11); if (h.to) return; if (h.v > .02) this.step(h, Math.sin(h.h) * h.v * dt, Math.cos(h.h) * h.v * dt); const f = h.ph * 1 | 0; if (h.v > 1 && (f / 3 | 0) !== h.fs) { h.fs = f / 3 | 0; sfx.step(this.w.def.room ? 1 : 0); if (!this.w.def.room && !U.wet.value) this.fx.dust(h.x, h.y, h.z, 1, this.w.def.dust || '#d8c69a', .07); } }
    else { h.v = damp(h.v, m * top, this.mode === 'boat' ? 1.6 : 4, dt); if (m > .05) h.h = turnTo(h.h, a, dt * (this.mode === 'boat' ? 1.7 : 4)); const dx = Math.sin(h.h) * h.v * dt, dz = Math.cos(h.h) * h.v * dt; if (this.mode === 'boat') { const w = this.w; if (w.land(h.x + dx * 4, h.z + dz * 4) < w.water.y - .5) { h.x += dx; h.z += dz; } else h.v *= .8; if (h.v > 2 && Math.random() < .4) this.fx.splash(h.x - Math.sin(h.h) * 2.6, h.y + .1, h.z - Math.cos(h.h) * 2.6, 1); } else { h.x += dx; h.z += dz; } const b = this.w.b; h.x = clamp(h.x, b[0], b[2]); h.z = clamp(h.z, b[1], b[3]); }
    const L = this.trail, e = L[L.length - 1]; if (!e || Math.hypot(e[0] - h.x, e[1] - h.z) > .35) { L.push([h.x, h.z]); if (L.length > 260) L.shift(); }
  }
  step(h, dx, dz) { const w = this.w, q = { x: h.x + dx, z: h.z + dz }; w.col.push(q, .42); const b = w.b; q.x = clamp(q.x, b[0], b[2]); q.z = clamp(q.z, b[1], b[3]); const wet = (x, z) => w.water && !this.wade && w.h(x, z) < w.water.y - .4; if (wet(q.x, q.z)) { if (!wet(q.x, h.z)) q.z = h.z; else if (!wet(h.x, q.z)) q.x = h.x; else { q.x = h.x; q.z = h.z; } } h.x = q.x; h.z = q.z; }
  tickActor(a, dt) {
    if (a.to) { const t = a.to, dx = t.x - a.x, dz = t.z - a.z, d = Math.hypot(dx, dz), st = t.sp * dt; if (d <= Math.max(.12, st)) { a.x = t.x; a.z = t.z; a.v = 0; a.to = null; t.r(); } else { a.h = Math.atan2(dx, dz); a.v = t.sp; a.x += dx / d * st; a.z += dz / d * st; } }
    else if (a.follow && a !== this.hero && this.hero) { const p = this.back(a.follow), px = p[0] + Math.cos(p[2]) * a.side * .6, pz = p[1] - Math.sin(p[2]) * a.side * .6, dx = px - a.x, dz = pz - a.z, d = Math.hypot(dx, dz), v = d > .5 ? Math.min(d > 12 ? 12 : 6.2, d * 2.1) : 0; a.v = damp(a.v, v, 8, dt); if (a.v > .15 && d > .2) { a.h = turnTo(a.h, Math.atan2(dx, dz), dt * 8); a.x += dx / d * Math.min(d, a.v * dt); a.z += dz / d * Math.min(d, a.v * dt); } else a.v = 0; }
    if (a.boat) { const w = this.w?.water; a.tick(dt, w ? w.h(a.x, a.z) : this.w ? this.w.h(a.x, a.z) : 0, w); } else if (a.by !== undefined && a.g.parent !== this.scene) return; else if (a.sky) a.tick(dt); else if (a.mount) { const m = a.mount, v = a.v, y = this.w.h(a.x, a.z); m.x = a.x; m.z = a.z; m.h = a.h; m.v = v; a.v = 0; a.pose = 'ride'; a.tick(dt, y + m.top * .5 + Math.abs(Math.sin(m.ph)) * Math.min(1, v / 2) * .03); a.v = v; } else a.tick(dt, a.fy ?? (this.w ? this.w.h(a.x, a.z) : 0));
  }
  back(d) { const L = this.trail; let i = L.length - 1, x = this.hero.x, z = this.hero.z, h = this.hero.h; for (; i >= 0 && d > 0; i--) { const s = Math.hypot(L[i][0] - x, L[i][1] - z); if (s > .01) h = Math.atan2(x - L[i][0], z - L[i][1]); if (s >= d) { const k = d / s; return [x + (L[i][0] - x) * k, z + (L[i][1] - z) * k, h]; } d -= s; x = L[i][0]; z = L[i][1]; } return [x, z, h]; }
  reach(h) {
    if (this.list) for (const it of [...this.items]) { const q = it.a || it; if (it.a) { it.x = q.x; it.z = q.z; } if (Math.hypot(it.x - h.x, it.z - h.z) < it.r) { this.list.take(it); break; } }
    const g = this.goal; if (g) { if (g.on) { g.x = g.on.x; g.z = g.on.z; } const d = Math.hypot(g.x - h.x, g.z - h.z); if (d < g.r) { if (g.btn) this.ui.btn(g.btn, g.icon); else { this.goal = null; this.ui.goal(null); g.done(); } } else if (g.btn) this.ui.btn(null); }
    for (const s of this.w.scrolls || []) if (!s.got && Math.hypot(s.x - h.x, s.z - h.z) < 1.4 && this.mode === 'walk' && !this.auto) { s.got = 1; s.g.visible = false; save.scrolls[s.id] = 1; store(); sfx.scroll(); this.fx.sparkle(s.x, h.y + 1, s.z, 22, ['#9fd8ff', '#ffffff', '#ffe28a']); this.lock = true; const f = this.ch.facts[s.i]; this.ui.fact(f, () => { this.lock = false; }, s.old); this.ui.hud(this); }
  }
  press() { const g = this.goal; if (this.ui.panelOn) { this.ui.next(); return; } if (this.onPress) { this.onPress(); return; } if (g?.btn && this.hero && Math.hypot(g.x - this.hero.x, g.z - this.hero.z) < g.r && !this.lock) { this.goal = null; this.ui.goal(null); this.ui.btn(null); g.done(); } }
  guide(dt, t) {
    const h = this.hero, g = !this.lock && !this.shot && h && (this.goal || (this.list && this.items.length ? this.items.reduce((a, b) => dist(a, h) < dist(b, h) ? a : b) : null)); this.mk.visible = !!(g && this.goal); this.dots.visible = !!g && this.mode === 'walk'; this.ui.arrow(g ? { x: g.x, y: (g.y ?? this.w.h(g.x, g.z)) + 1.2, z: g.z } : null, this); if (!g) return;
    const y = g.y ?? (g.on ? g.on.y : this.w.h(g.x, g.z)), d = Math.hypot(g.x - h.x, g.z - h.z); this.mk.position.set(g.x, y + .03, g.z); this.mkr.scale.setScalar(1 + Math.sin(t * 3) * .08); this.mka.position.y = (g.on ? g.on.top + .55 : 2.1) + Math.sin(t * 3.4) * .13; this.mka.rotation.y = t * 1.5; const o = this.o3; for (let i = 0; i < 16; i++) { const s = ((i + (t * .9) % 1) * 1.15) + .9, k = s / (d || 1); if (s > d - .7 || s > 17) { o.scale.setScalar(0); } else { const x = lerp(h.x, g.x, k), z = lerp(h.z, g.z, k); o.position.set(x, this.w.h(x, z) + .07, z); o.scale.setScalar(clamp((17 - s) / 6) * smooth(.8, 1.8, s)); } o.updateMatrix(); this.dots.setMatrixAt(i, o.matrix); } this.dots.instanceMatrix.needsUpdate = true;
  }
  // can the camera at p see the point l? Looks at everything solid that is drawn
  sees(l, p, skip) {
    const d = V1.subVectors(p, l), D = d.length(), rc = this.rc ||= new THREE.Raycaster(); rc.set(l, d.normalize()); rc.near = .75; rc.far = D + .25; const list = []; this.scene.traverseVisible(m => { if (m.isMesh && m.castShadow && !m.material.transparent) { for (let q = m; q; q = q.parent) if (q === skip) return; list.push(m); } }); let r = D; for (const m of list) { const h = rc.intersectObject(m, false)[0]; if (h && h.distance < r) r = h.distance; }
    if (this.w.def.room) { const b = this.w.b; if (p.x < b[0] - .4 || p.x > b[2] + .4 || p.z < b[1] - .4 || p.z > b[3] + 3) r *= .3; } return r / D;
  }
  // the best side to film somebody from: the first one with nothing in the way
  side(who, base, angs, D, up, ly) { const T = this.tell; if (T && T.p === this.ui.pAt && T.w === who) return T.a; let best = -1, a = base + angs[0]; who.g.updateWorldMatrix(true, false); const l = V2.setFromMatrixPosition(who.g.matrixWorld).clone(); l.y += ly; const last = T && T.w === who && Math.hypot(T.x - l.x, T.z - l.z) < .3 ? [T.a - base] : [];
    for (const q of [...last, ...angs]) { const A = base + q, p = V3.set(l.x + Math.sin(A) * D, l.y + up, l.z + Math.cos(A) * D); if (!this.w.def.room) p.y = Math.max(p.y, this.w.land(p.x, p.z) + .8); const f = Math.min(this.sees(l, p, who.g), this.crowded(l, p)); if (f > best + .02) { best = f; a = A; } if (f > .97) break; } this.tell = { p: this.ui.pAt, w: who, a, x: l.x, z: l.z, f: best }; return a; }
  crowded(l, p) { const dx = p.x - l.x, dz = p.z - l.z, D = Math.hypot(dx, dz) || 1; let f = 1; for (const c of this.crowds) for (const o of c.all) { const x = o.x - l.x, z = o.z - l.z, t = (x * dx + z * dz) / D, w = Math.abs(x * dz - z * dx) / D; if (t > .6 && t < D + .7 && w < .55) f = Math.min(f, t / D * .9); } return f; }
  camera(dt, I, asp) {
    if (asp) this.cam.aspect = asp; const h = this.hero, c = this.cam, port = this.cam.aspect < .8; let P0 = A, L0 = B, k = 5;
    if (I && h && !this.shot) { if (I.looked > 0) { this.yaw -= I.lookX * .0052; this.pitch = clamp(this.pitch + I.lookY * .0036, -.02, 1.05); } else if (h.v > .6 && !this.lock) { const d = wrapAngle(h.h - this.yaw); if (Math.abs(d) < 2.5) this.yaw += d * dt * .95; this.pitch = damp(this.pitch, this.def?.pitch ?? .27, .5, dt); } }
    if (I) I.lookX = I.lookY = 0; const T = this.talker, S = this.shot;
    if (S) { S.k = Math.min(1, S.k + dt / S.secs); const e = S.k * S.k * (3 - 2 * S.k); c.position.lerpVectors(S.p0, S.p, e); this.clook.lerpVectors(S.l0, S.l, e); }
    else if (T && T.g) {
      T.g.getWorldPosition(L0); const top = (T.o ? 1.5 : T.top || 1) * (T.scale || 1); let a = T.o ? T.h + (T.g.parent?.rotation?.y || 0) : T.h; if (h && T !== h && T.g.parent === this.scene) a = Math.atan2(h.x - T.x, h.z - T.z); const D = (T.o ? 3.1 : 2.6 + (T.top || 1) * 1.1) * (port ? 1.35 : 1) * (this.def?.world?.room ? 1 : 1.05); a = this.side(T, a, T === h ? [.45, -.45, .9, -.9, 1.4, -1.4] : T.o ? [.5, -.5, 1, -1, 1.5, -1.5] : [1.1, -1.1, .7, -.7, 1.6, -1.6], D, .3, top * .94); L0.y += top * .94 - (port ? .3 : .12); let r = D; if (this.tell.f < .97) r = Math.max(1.7, D * this.tell.f - .35); P0.set(L0.x + Math.sin(a) * r, L0.y + .3, L0.z + Math.cos(a) * r); if (this.w && !T.sky) P0.y = Math.max(P0.y, this.w.land(P0.x, P0.z) + .7); L0.x += Math.cos(a) * -.35; L0.z += Math.sin(a) * .35; k = 4;
      const e = 1 - Math.exp(-k * dt); c.position.lerp(P0, e); this.clook.lerp(L0, e);
    } else if (h && this.ui?.panelOn && h.o && h.g.parent === this.scene && this.mode === 'walk') { // the storyteller speaks: show the hero's face
      const D = (port ? 6.4 : 5.2) * (h.scale > 1.2 ? 1.3 : 1), a = this.side(h, h.h, [.75, -.75, 1.25, -1.25, .2, 1.8, -1.8, 2.6, -2.6], D, .45, 1.25 * h.scale), r = this.tell.f < .97 ? Math.max(2.6, D * this.tell.f - .4) : D; P0.set(h.x + Math.sin(a) * r, h.y + 1.7, h.z + Math.cos(a) * r); if (!this.w.def.room) P0.y = Math.max(P0.y, this.w.land(P0.x, P0.z) + .9); L0.set(h.x, h.y + 1.25 * h.scale, h.z); const e = 1 - Math.exp(-2.6 * dt); c.position.lerp(P0, e); this.clook.lerp(L0, e);
    } else if (h) {
      const s = h.scale || 1, hy = h.sky ? h.y : h.y + (h.lift || 0); L0.set(h.x, hy + (h.boat ? 1.4 : 1.45 * Math.max(.7, s)), h.z); let D = this.zoom * this.zoomK * (port ? 1.22 : 1); const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch), sx = -Math.sin(this.yaw), sz = -Math.cos(this.yaw); if (this.w && !this.w.def.room && !h.boat && !h.sky) { const r = this.w.col.ray(h.x, h.z, sx, sz, D * cp + .5, 3.1); D = Math.min(D, Math.max(2.4, (r - .5) / cp)); } P0.set(L0.x + sx * D * cp, L0.y + sp * D + .35, L0.z + sz * D * cp); if (this.w && !this.w.def.room) P0.y = Math.max(P0.y, (this.w.water ? Math.max(this.w.land(P0.x, P0.z), this.w.water.y + this.w.water.amp) : this.w.land(P0.x, P0.z)) + .75); const e = dt < .012 ? 1 : 1 - Math.exp(-7 * dt), e2 = dt < .012 ? 1 : 1 - Math.exp(-11 * dt); c.position.lerp(P0, e); this.clook.lerp(L0, e2);
    }
    c.lookAt(this.clook); if (this.swayAmp) { const t = U.time.value; c.rotateZ(Math.sin(t * .8) * this.swayAmp); c.rotateX(Math.sin(t * 1.1) * this.swayAmp * .5); } if (this.shake > 0) { this.shake -= dt; const q = Math.min(.12, this.shake * .12) * (save.calm ? .3 : 1); c.position.x += (Math.random() - .5) * q; c.position.y += (Math.random() - .5) * q; }
    const f = port ? 58 : 46; if (c.fov !== f) c.fov = f; const up = this.ui?.panelOn ? (port ? .1 : .15) : 0; this.lift = damp(this.lift || 0, up, 4, Math.max(dt, .001)); if (this.lift > .002) { const V = c.aspect * 1000; c.setViewOffset(V, 1000, 0, this.lift * 1000, V, 1000); } else if (c.view?.enabled) c.clearViewOffset(); c.updateProjectionMatrix(); const fx = h || { x: c.position.x, y: 0, z: c.position.z }; this.sky.tick(dt, c, S ? this.clook.x : fx.x, S ? this.clook.y - 1 : fx.y || 0, S ? this.clook.z : fx.z); this.fx.tick(dt, c); this.w?.water?.light(this.sky);
  }
  render() { this.cam.updateMatrixWorld(); { const P = this.post, near = this.cam.position.distanceTo(this.clook), on = this.ui?.panelOn && !this.shot && near < 7 ? .85 : 0; P.dof = damp(P.dof, on, 5, .016); P.focus = near; } if (this.w) { this.w.lod = this.lod; this.w.eyeTo = this.shot ? null : this.hero; } this.w?.cull(this.cam); const c = this.cam.position; Crowd.eye = c; const lod = a => a.near?.(Math.hypot(a.g.matrixWorld.elements[12] - c.x, a.g.matrixWorld.elements[14] - c.z) / Math.max(1, a.scale || 1)); for (const a of this.actors) { lod(a); a.crew?.forEach(lod); if (a.sm) { const e = a.g.matrixWorld.elements; a.sm.visible = a === this.hero || Math.hypot(e[12] - c.x, e[14] - c.z) > 1.15 || Math.abs(e[13] + 1 - c.y) > 1.6; } } if (this.hero) this.hero.near?.(0); this.post.render(this.scene, this.cam, this.sky.now.d, this.sky.now.n); }
}
void TAU; void glowTex;
