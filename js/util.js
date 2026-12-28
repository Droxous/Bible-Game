// Shared maths plus a small geometry kit. Everything in the game is built from code, with no model files.
import * as THREE from '../vendor/three.module.min.js';
import { kitMat } from './mat.js';
import { M } from './surface.js';
export { THREE };

export const TAU = Math.PI * 2;
export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (cur, target, k, dt) => cur + (target - cur) * (1 - Math.exp(-k * dt));
export const wrapAngle = a => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
export const turnTo = (a, b, max) => { const d = wrapAngle(b - a); return a + clamp(d, -max, max); };
export const pick = (arr, r = Math.random()) => arr[Math.floor(r * arr.length) % arr.length];
export const rand = (a, b) => a + Math.random() * (b - a);
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const shuffle = (a, r = Math.random) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// smooth random hills: the same x and z always give the same number, about -1 to 1
const hash = (x, z) => { let h = Math.imul(x | 0, 374761393) + Math.imul(z | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const noise = (x, z) => { const i = Math.floor(x), j = Math.floor(z); let u = x - i, v = z - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v) * 2 - 1; };
export const fbm = (x, z, o = 4) => { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += noise(x, z) * a; x = x * 2.03 + 17.1; z = z * 2.03 - 9.7; a *= .5; } return s; };
export const $ = s => document.querySelector(s);
export const wait = ms => new Promise(r => setTimeout(r, ms));
export function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/* ---------- geometry kit ---------- */
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _n = new THREE.Matrix3(), _c = new THREE.Color(), _cc = new THREE.Color(), _qa = new THREE.Vector3(), _qb = new THREE.Vector3();
const cache = new Map();
const cached = (key, make) => { let g = cache.get(key); if (!g) cache.set(key, g = make()); return g; };

// what is this colour most likely made of? Used when nobody said it: brown is wood, grey is stone, sand is plaster, green is leaves
const GOLDS = new Set(['#e9b638', '#f4cd5e', '#d9a53a', '#f0bd35', '#f0bf3d', '#ffd977', '#f0c040', '#d9a22e', '#f0c44a', '#e8b830', '#f7d56a', '#8d9298', '#cfd4da', '#c9ccd2']), SKINS = new Set(['#d9a273', '#c98d5e', '#b87a4c', '#a4683d', '#875230', '#e0b088']), HSL = {}, guessed = new Map();
const guess = c => { let m = guessed.get(c); if (m !== undefined) return m; const l = c.toLowerCase(); if ('!*~^'.includes(l[0])) m = M.smooth; else if (GOLDS.has(l)) m = M.metal; else if (SKINS.has(l)) m = M.skin; else { const { h, s, l: L } = new THREE.Color(c).getHSL(HSL, THREE.SRGBColorSpace), d = h * 360; m = L < .1 ? M.smooth : s < .27 && d > 15 && d < 75 || s < .12 ? (L > .84 ? M.cloth : M.stone) : d > 12 && d < 38 && s < .62 && L < .5 ? M.wood : d >= 24 && d < 46 && s > .25 && s < .62 && L >= .5 ? M.plaster : d >= 38 && d < 52 && s >= .5 ? M.fur : d >= 66 && d < 165 ? M.leaf : M.cloth; } guessed.set(c, m); return m; };
// joins corners that sit at the same place, so light rolls smoothly over a bumpy ball
function smoothen(g) { const p = g.attributes.position, m = new Map(), I = [], Q = []; for (let i = 0; i < p.count; i++) { const k = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`; let n = m.get(k); if (n === undefined) { n = Q.length / 3; m.set(k, n); Q.push(p.getX(i), p.getY(i), p.getZ(i)); } I.push(n); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(Q, 3)); q.setIndex(I); q.computeVertexNormals(); return q; }
// a stone: a ball with many flat cuts and a little unevenness
function stoneGeo(seed, bump) { let g = new THREE.IcosahedronGeometry(1, 7); const r = rng(seed * 131 + 7), p = g.attributes.position, cuts = Array.from({ length: 13 }, () => { const z = r() * 2 - 1, a = r() * TAU, q = Math.sqrt(1 - z * z); return [q * Math.cos(a), z, q * Math.sin(a), .66 + r() * .26]; }); for (let i = 0; i < p.count; i++) { _v.fromBufferAttribute(p, i); const k = 1 + bump * .7 * noise(_v.x * 1.7 + seed * 7.3 + _v.y, _v.z * 1.7 - seed * 3.1 + _v.y); _v.multiplyScalar(k); for (const c of cuts) { const d = _v.x * c[0] + _v.y * c[1] + _v.z * c[2] - c[3]; if (d > 0) { _v.x -= c[0] * d * .93; _v.y -= c[1] * d * .93; _v.z -= c[2] * d * .93; } } const e = 1 + .03 * noise(_v.x * 6 + seed, _v.z * 6 + _v.y * 5); p.setXYZ(i, _v.x * e, _v.y * e, _v.z * e); } g = smoothen(g); return g; }
// Collects many small shapes into one vertex-coloured mesh, so a whole building is a single draw call.
// A colour is '#rrggbb', or [bottom, top] for a gradient. '!#rrggbb' always glows, '*#rrggbb' glows softly, '~#rrggbb' glows at night,
// and '^#rrggbb' is window glass that lights up warm at night.
export class Kit {
  // mat: what new shapes are made of (see surface.js). mats: colours that always mean a certain surface. sk: which bones move a corner
  constructor(mat = -1, mats) { this.p = []; this.n = []; this.c = []; this.g = []; this.i = []; this.t = []; this.mat = mat; this.mats = mats; this.sk = null; this.si = []; this.sw = []; this.stack = [new THREE.Matrix4()]; }
  get top() { return this.stack[this.stack.length - 1]; }
  push(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) {
    const m = new THREE.Matrix4().compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), typeof s === 'number' ? _s.set(s, s, s) : _s.set(...s));
    this.stack.push(this.top.clone().multiply(m)); return this;
  }
  pop() { this.stack.pop(); return this; }
  // everything inside fn is made of m
  of(m, fn) { const o = this.mat, q = this.mats; this.mat = typeof m === 'string' ? M[m] : m; this.mats = null; fn(this); this.mat = o; this.mats = q; return this; }
  at(x, y, z, rx, ry, rz, s, fn) { this.push(x, y, z, rx, ry, rz, s); fn(this); return this.pop(); }
  add(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
    _m.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz)).premultiply(this.top);
    const flip = _m.determinant() < 0; _n.getNormalMatrix(_m);
    const P = geo.attributes.position, N = geo.attributes.normal, base = this.p.length / 3;
    let glow = 0, c0, c1, lo = 0, hi = 1;
    const parse = c => { if (c[0] === '!') { glow = 1; c = c.slice(1); } else if (c[0] === '*') { glow = .25; c = c.slice(1); } else if (c[0] === '~') { glow = -1; c = c.slice(1); } else if (c[0] === '^') { glow = -2; c = c.slice(1); } return new THREE.Color(c); };
    if (Array.isArray(color)) { c0 = parse(color[0]); c1 = parse(color[1]); if (!geo.boundingBox) geo.computeBoundingBox(); lo = geo.boundingBox.min.y; hi = geo.boundingBox.max.y; } else c0 = parse(color);
    const key = Array.isArray(color) ? color[0] : color, mt = this.mats?.[key] ?? this.mat;
    for (let i = 0; i < P.count; i++) {
      _v.fromBufferAttribute(P, i); const t = c1 ? (_v.y - lo) / (hi - lo || 1) : 0;
      _v.applyMatrix4(_m); this.p.push(_v.x, _v.y, _v.z);
      _v.fromBufferAttribute(N, i).applyMatrix3(_n).normalize(); this.n.push(_v.x, _v.y, _v.z);
      if (c1) { _c.copy(c0).lerp(c1, t); this.c.push(_c.r, _c.g, _c.b); } else this.c.push(c0.r, c0.g, c0.b);
      this.g.push(glow); this.t.push(mt); if (this.sk) { const j = base * 3 + i * 3, w = this.sk(this.p[j], this.p[j + 1], this.p[j + 2]); for (let q = 0; q < 4; q++) { this.si.push(w[q * 2] || 0); this.sw.push(w[q * 2 + 1] || 0); } }
    }
    const I = geo.index, cnt = I ? I.count : P.count;
    for (let i = 0; i < cnt; i += 3) {
      const a = I ? I.getX(i) : i, b = I ? I.getX(i + 1) : i + 1, c = I ? I.getX(i + 2) : i + 2;
      if (flip) this.i.push(base + a, base + c, base + b); else this.i.push(base + a, base + b, base + c);
    }
    return this;
  }
  // y is the BOTTOM of box, cyl and cone, which makes stacking easy
  box(w, h, d, col, x = 0, y = 0, z = 0, ry = 0) { return this.add(cached('box', () => new THREE.BoxGeometry(1, 1, 1)), col, x, y + h / 2, z, 0, ry, 0, w, h, d); }
  cbox(w, h, d, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { return this.add(cached('box', () => new THREE.BoxGeometry(1, 1, 1)), col, x, y, z, rx, ry, rz, w, h, d); }
  cyl(rt, rb, h, col, x = 0, y = 0, z = 0, seg = 12, rx = 0, ry = 0, rz = 0) {
    const g = cached(`c${rt.toFixed(3)},${rb.toFixed(3)},${seg}`, () => new THREE.CylinderGeometry(rt, rb, 1, seg));
    return this.at(x, y, z, rx, ry, rz, 1, q => q.add(g, col, 0, h / 2, 0, 0, 0, 0, 1, h, 1));
  }
  cone(r, h, col, x = 0, y = 0, z = 0, seg = 12, rx = 0, ry = 0, rz = 0) { return this.cyl(0, r, h, col, x, y, z, seg, rx, ry, rz); }
  ball(r, col, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx, seg = 14) { return this.add(cached('s' + seg, () => new THREE.SphereGeometry(1, seg, Math.max(6, seg * .7 | 0))), col, x, y, z, 0, 0, 0, r * sx, r * sy, r * sz); }
  dome(r, col, x = 0, y = 0, z = 0, sy = 1, seg = 16) { return this.add(cached('d' + seg, () => new THREE.SphereGeometry(1, seg, 8, 0, TAU, 0, Math.PI / 2)), col, x, y, z, 0, 0, 0, r, r * sy, r); }
  // box with soft rounded edges, centred on x y z
  soft(w, h, d, r, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    r = Math.min(r, w / 2 - .001, h / 2 - .001, d / 2 - .001);
    const g = cached(`r${w.toFixed(3)},${h.toFixed(3)},${d.toFixed(3)},${r.toFixed(3)}`, () => {
      const g = new THREE.BoxGeometry(1, 1, 1, 5, 5, 5), p = g.attributes.position, n = g.attributes.normal, H = [w / 2, h / 2, d / 2];
      const f = (v, q) => { const i = Math.round((v + .5) * 5), k = i < 3 ? i : 5 - i, e = -q + (k === 0 ? 0 : k === 1 ? r * .32 : r); return i < 3 ? e : -e; };
      for (let i = 0; i < p.count; i++) {
        const a = [f(p.getX(i), H[0]), f(p.getY(i), H[1]), f(p.getZ(i), H[2])], b = a.map((v, j) => clamp(v, -H[j] + r, H[j] - r)), m = a.map((v, j) => v - b[j]), l = Math.hypot(...m) || 1;
        p.setXYZ(i, b[0] + m[0] / l * r, b[1] + m[1] / l * r, b[2] + m[2] / l * r); n.setXYZ(i, m[0] / l, m[1] / l, m[2] / l);
      } return g;
    });
    return this.add(g, col, x, y, z, rx, ry, rz);
  }
  torus(R, r, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, seg = 20, arc = TAU) { return this.add(cached(`t${R.toFixed(3)},${r.toFixed(3)},${seg},${arc.toFixed(2)}`, () => new THREE.TorusGeometry(R, r, 8, seg, arc)), col, x, y, z, rx, ry, rz); }
  // straight bar between two points
  bar(a, b, r, col, seg = 6, r2 = r) {
    const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), len = d.length() || 1e-3;
    const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
    return this.cyl(r2, r, len, col, ...a, seg, e.x, e.y, e.z);
  }
  tube(pts, r, col, seg = 16, rad = 6) { return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), seg, r, rad), col); }
  lathe(pts, col, x = 0, y = 0, z = 0, seg = 18, rx = 0, ry = 0, rz = 0) { return this.add(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg), col, x, y, z, rx, ry, rz); }
  // gable roof, ridge runs along z
  roof(w, h, d, col, x = 0, y = 0, z = 0, ry = 0) { return this.add(cached('roof', () => { const s = new THREE.Shape([new THREE.Vector2(-.5, 0), new THREE.Vector2(.5, 0), new THREE.Vector2(0, 1)]); return new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }).translate(0, 0, -.5); }), col, x, y, z, 0, ry, 0, w, h, d); }
  // four-sided pyramid roof
  hip(w, h, d, col, x = 0, y = 0, z = 0) { return this.add(cached('hip', () => { const g = new THREE.CylinderGeometry(0, Math.SQRT1_2, 1, 4, 1).rotateY(Math.PI / 4).toNonIndexed(); g.computeVertexNormals(); return g; }), col, x, y + h / 2, z, 0, 0, 0, w, h, d); }
  extrude(pts, depth, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) { return this.add(new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))), { depth, bevelEnabled: false }).translate(0, 0, -depth / 2), col, x, y, z, rx, ry, rz, s); }
  gem(r, col, x = 0, y = 0, z = 0) { return this.add(cached('gem', () => { const g = new THREE.LatheGeometry([[0, -.75], [.8, .15], [.55, .5], [0, .5]].map(p => new THREE.Vector2(...p)), 8).toNonIndexed(); g.computeVertexNormals(); return g; }), col, x, y + r * .75, z, 0, 0, 0, r); }
  star(r, d, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { const p = []; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, q = i % 2 ? r * .48 : r; p.push([Math.sin(a) * q, Math.cos(a) * q]); } return this.extrude(p, d, col, x, y, z, rx, ry, rz); }
  // a leafy or rocky lump: a ball with bumps, lighter on top. flat = hard edges
  lump(r, col, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx, bump = .22, seed = 1, det = 2, flat = false) {
    const g = cached(`l${bump},${seed},${det},${flat}`, () => { if (flat) return stoneGeo(seed, bump); let g = new THREE.IcosahedronGeometry(1, det); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { _v.fromBufferAttribute(p, i); const k = 1 + bump * (noise(_v.x * 2.6 + seed * 7.3 + _v.y * 1.7, _v.z * 2.6 - seed * 3.1 + _v.y * 2.1) + .35 * noise(_v.x * 6 + seed, _v.z * 6 + _v.y * 5)); p.setXYZ(i, _v.x * k, _v.y * k, _v.z * k); } if (!flat) { g = smoothen(g); } else g.computeVertexNormals(); return g; });
    if (flat && this.mat < 0) return this.of(M.rock, q => q.add(g, col, x, y, z, 0, seed, 0, r * sx, r * sy, r * sz)); return this.add(g, col, x, y, z, 0, seed, 0, r * sx, r * sy, r * sz);
  }
  // many small leaves around some round clumps. blobs: [x, y, z, radius x, radius y, radius z]
  leaves(blobs, n, size, col, seed = 1, o = {}) {
    const r = rng(seed * 77 + 3), a = new THREE.Color(col[0]), b = new THREE.Color(col[1]), y0 = Math.min(...blobs.map(q => q[1] - q[4])), y1 = Math.max(...blobs.map(q => q[1] + q[4])), I = this.top, mt = o.mat ?? M.leaf, up = new THREE.Vector3(), out = new THREE.Vector3(), t = new THREE.Vector3(), w = new THREE.Vector3(), c = new THREE.Color(), tot = blobs.reduce((s, q) => s + q[3] * q[3], 0);
    for (const q of blobs) for (let i = 0, m = Math.round(n * q[3] * q[3] / tot); i < m; i++) {
      const z = r() * 2 - 1, f = r() * TAU, e = Math.sqrt(1 - z * z), k = .8 + r() * .28; out.set(e * Math.cos(f), z, e * Math.sin(f)); const px = q[0] + out.x * q[3] * k, py = q[1] + out.y * q[4] * k, pz = q[2] + out.z * q[5] * k; up.copy(out).multiplyScalar(.8); up.y += .45; up.x += (r() - .5) * .5; up.z += (r() - .5) * .5; up.normalize();
      t.set(r() - .5, (r() - .5) * .6 - (o.droop || .25), r() - .5).cross(out).cross(out).negate().normalize(); t.addScaledVector(out, .35 + r() * .4).normalize(); w.crossVectors(t, out).normalize(); const L = size * (.7 + r() * .7), W = L * (o.wide || .36) * .62, hh = clamp((py - y0) / (y1 - y0)), lit = clamp(hh * .75 + out.y * .28 + (r() - .5) * .35); c.copy(a).lerp(b, lit).multiplyScalar(.72 + .3 * hh + (k - .8) * .5); const n0 = this.p.length / 3;
      for (const [u, v, d] of [[0, 0, 0], [.45, 1, .1], [1, 0, -.05], [.45, -1, .1]]) { _v.set(px + t.x * L * u + w.x * W * v + out.x * L * d, py + t.y * L * u + w.y * W * v + out.y * L * d, pz + t.z * L * u + w.z * W * v + out.z * L * d).applyMatrix4(I); this.p.push(_v.x, _v.y, _v.z); _n.getNormalMatrix(I); _v.copy(up).addScaledVector(w, v * .25).applyMatrix3(_n).normalize(); this.n.push(_v.x, _v.y, _v.z); const g = u ? 1.06 : .8; this.c.push(c.r * g, c.g * g, c.b * g); this.g.push(0); this.t.push(mt); if (this.sk) throw Error('no bones in leaves'); }
      this.i.push(n0, n0 + 1, n0 + 2, n0, n0 + 2, n0 + 3);
    } return this;
  }
  // cloth that falls in folds: rings of [height, radius x, radius z, fold depth], from bottom to top. from and to open it at the front
  drape(rings, col, folds = 9, o = {}) {
    const seg = o.seg || 40, a0 = o.from ?? 0, a1 = o.to ?? TAU, P = [], C = [], I = [], cols = rings.map((r, i) => new THREE.Color(r[4] || (Array.isArray(col) ? col[Math.min(i, col.length - 1)] : col))), ph = o.phase || 0;
    rings.forEach((r, j) => { for (let i = 0; i <= seg; i++) { const a = a0 + (a1 - a0) * i / seg, f = Math.sin(a * folds + ph + r[0] * .9) * .7 + Math.sin(a * folds * .53 + 2 + ph) * .5, k = 1 + (r[3] || 0) * f; P.push(Math.sin(a) * r[1] * k, r[0], Math.cos(a) * r[2] * k); const s = 1 - (r[3] || 0) * 2.6 * (1 - f) * .75; C.push(cols[j].r * s, cols[j].g * s, cols[j].b * s); } });
    const w = seg + 1; for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < seg; i++) { const a = j * w + i; I.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
    const N = g.attributes.normal; if (a1 - a0 > TAU - .01) for (let j = 0; j < rings.length; j++) { const a = j * w, b = a + seg; _v.fromBufferAttribute(N, a).add(_s.fromBufferAttribute(N, b)).normalize(); N.setXYZ(a, _v.x, _v.y, _v.z); N.setXYZ(b, _v.x, _v.y, _v.z); }
    const n0 = this.c.length; this.add(g, '#ffffff', o.x || 0, o.y || 0, o.z || 0, o.rx || 0, o.ry || 0, o.rz || 0, o.s || 1); for (let i = 0; i < C.length; i++) this.c[n0 + i] = C[i];
    if (o.two) { const n1 = this.c.length, q = g.clone(); q.setIndex(I.slice().reverse()); const M = q.attributes.normal; for (let i = 0; i < M.count; i++) M.setXYZ(i, -M.getX(i), -M.getY(i), -M.getZ(i)); this.add(q, '#ffffff', o.x || 0, o.y || 0, o.z || 0, o.rx || 0, o.ry || 0, o.rz || 0, o.s || 1); for (let i = 0; i < C.length; i++) this.c[n1 + i] = C[i] * .72; }
    return this;
  }
  // a sheet with nu by nv corners. f(u, v) gives [x, y, z] and c(u, v) a colour; both go from 0 to 1. two: it can also be seen from behind
  sheet(nu, nv, f, c, o = {}) {
    if (typeof c === 'string') c = new THREE.Color(c); const P = [], C = [], I = [], w = nu + 1; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, p = f(u, v); P.push(p[0], p[1], p[2]); const q = typeof c === 'function' ? c(u, v, p) : c; C.push(q.r, q.g, q.b); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * w + i; I.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const N = g.attributes.normal;
    if (o.ring && !o.keep || o.out) { let e = 0; for (let j = 0; j <= nv; j++) { let x = 0, y = 0, z = 0; for (let i = 0; i < nu; i++) { const q = (j * w + i) * 3; x += P[q]; y += P[q + 1]; z += P[q + 2]; } x /= nu; y /= nu; z /= nu; for (let i = 0; i < nu; i++) { const a = j * w + i, q = a * 3; e += N.getX(a) * (P[q] - x) + N.getY(a) * (P[q + 1] - y) + N.getZ(a) * (P[q + 2] - z); } } if (e < 0) { for (let i = 0; i < I.length; i += 3) { const q = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = q; } g.setIndex(I); for (let i = 0; i < N.array.length; i++) N.array[i] *= -1; } } // the outside faces out
    if (o.ring) for (let j = 0; j <= nv; j++) { const a = j * w, b = a + nu; _v.fromBufferAttribute(N, a).add(_s.fromBufferAttribute(N, b)).normalize(); N.setXYZ(a, _v.x, _v.y, _v.z); N.setXYZ(b, _v.x, _v.y, _v.z); }
    if (o.bend) for (let i = 0; i < N.count; i++) { _v.fromBufferAttribute(N, i); o.bend(_v, P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); _v.normalize(); N.setXYZ(i, _v.x, _v.y, _v.z); }
    const put = (g, k) => { const n = this.c.length; this.add(g, (o.glow || '') + '#ffffff'); for (let i = 0; i < C.length; i++) this.c[n + i] = C[i] * k; }; put(g, 1); if (o.two) { const q = g.clone(); q.setIndex(I.slice().reverse()); const A = q.attributes.normal; for (let i = 0; i < A.count; i++) A.setXYZ(i, -A.getX(i), -A.getY(i), -A.getZ(i)); put(q, o.dim ?? .7); q.dispose(); } g.dispose(); return this;
  }
  // a lock of hair, a finger, a root: a tube that gets thinner, flat makes it oval
  lock(pts, r, col, seg = 6, rad = 5, o = {}) {
    const cv = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), F = cv.computeFrenetFrames(seg, false), cs = Array.isArray(col) ? col : [col, col], gl = '!*~'.includes(cs[0][0]) ? cs[0][0] : '', c0 = new THREE.Color(cs[0].slice(gl.length)), c1 = new THREE.Color(cs[1].slice(gl.length)), T = o.taper || (t => Math.pow(1 - t, .6) * (.55 + .45 * Math.min(1, t * 5))), Q = cv.getPoints(seg), out = o.out && new THREE.Vector3(...o.out), fl = o.flat || 1;
    return this.sheet(rad, seg, (u, v) => { const i = Math.round(v * seg), a = u * TAU, q = Q[i], k = Math.max(.02, T(v)) * r; let n = F.normals[i], b = F.binormals[i]; if (out) { b = _qa.crossVectors(F.tangents[i], out).normalize(); n = _qb.crossVectors(b, F.tangents[i]).normalize(); } const x = Math.cos(a) * k * fl, y = Math.sin(a) * k; return [q.x + n.x * x + b.x * y, q.y + n.y * x + b.y * y, q.z + n.z * x + b.z * y]; }, (u, v) => _cc.copy(c0).lerp(c1, v), { ring: 1, glow: gl });
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('glow', new THREE.Float32BufferAttribute(this.g, 1)); g.setAttribute('mt', new THREE.Float32BufferAttribute(this.t, 1)); if (this.sk) { g.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(this.si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.sw, 4)); }
    g.setIndex(this.p.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1));
    g.computeBoundingSphere(); return g;
  }
  mesh(mat = kitMat, shadow = true) { const m = new THREE.Mesh(this.geometry(), mat); m.castShadow = shadow; m.receiveShadow = true; return m; }
}

// a simpler copy of a shape for far away: corners close to each other become one
export function simple(g, c) {
  const A = g.attributes, p = A.position, n = p.count, id = new Int32Array(n), seen = new Map(), keep = [], T = [], I = g.index.array; for (let i = 0; i < n; i++) { const k = Math.round(p.getX(i) / c) + ',' + Math.round(p.getY(i) / c) + ',' + Math.round(p.getZ(i) / c) + ',' + (A.normal.getZ(i) > 0 ? 1 : 0); let j = seen.get(k); if (j === undefined) { j = keep.length; seen.set(k, j); keep.push(i); } else { const o = keep[j], d = q => p.getX(q) ** 2 + p.getZ(q) ** 2 + (p.getY(q) > 1.55 ? (p.getY(q) - 1.55) ** 2 : 0); if (d(i) > d(o)) keep[j] = i; } id[i] = j; } // the outermost corner wins, so nothing from below shows through
  for (let i = 0; i < I.length; i += 3) { const a = id[I[i]], b = id[I[i + 1]], d = id[I[i + 2]]; if (a !== b && b !== d && a !== d) T.push(a, b, d); } const q = new THREE.BufferGeometry(); for (const k in A) { const a = A[k]; if (a.isInstancedBufferAttribute) continue; const z = a.itemSize, B = new a.array.constructor(keep.length * z); keep.forEach((i, j) => { for (let e = 0; e < z; e++) B[j * z + e] = a.array[i * z + e]; }); q.setAttribute(k, new THREE.BufferAttribute(B, z)); } q.setIndex(T); return q;
}
// quick line tests against round shapes, in place of thousands of small faces
const _sp = new THREE.Sphere(), _r = new THREE.Vector3();
export const balls = (rc, L, m, list, mx = m.matrixWorld) => { for (const b of list) { _sp.center.set(b[0], b[1], b[2]).applyMatrix4(mx); _sp.radius = b[3] * mx.getMaxScaleOnAxis(); const h = rc.ray.intersectSphere(_sp, _r); if (!h) continue; const d = h.distanceTo(rc.ray.origin); if (d >= rc.near && d <= rc.far) L.push({ distance: d, point: h.clone(), object: m }); } };
/* ---------- bumping into things (everything stands on flat ground) ---------- */
export class Colliders {
  constructor(cell = 8) { this.cell = cell; this.map = new Map(); this.all = []; }
  key(i, j) { return i * 4096 + j; }
  put(o, x0, z0, x1, z1) {
    this.all.push(o); const c = this.cell;
    for (let i = Math.floor(x0 / c); i <= Math.floor(x1 / c); i++) for (let j = Math.floor(z0 / c); j <= Math.floor(z1 / c); j++) { const k = this.key(i, j); let l = this.map.get(k); if (!l) this.map.set(k, l = []); l.push(o); }
    return o;
  }
  // h is how tall it is: tall things block the view
  box(x, z, w, d, h = 3, extra) { return this.put({ x, z, hw: w / 2, hd: d / 2, h, ...extra }, x - w / 2, z - d / 2, x + w / 2, z + d / 2); }
  circle(x, z, r, h = 1, extra) { return this.put({ x, z, r, h, ...extra }, x - r, z - r, x + r, z + r); }
  // pushes a circle out of everything it touches. Returns the last thing it hit
  push(p, r, minH = 0) {
    let hit = null; const c = this.cell;
    for (let pass = 0; pass < 2; pass++) {
      const seen = new Set();
      for (let i = Math.floor((p.x - r) / c); i <= Math.floor((p.x + r) / c); i++) for (let j = Math.floor((p.z - r) / c); j <= Math.floor((p.z + r) / c); j++) {
        for (const o of this.map.get(this.key(i, j)) || []) {
          if (o.off || o.h < minH || seen.has(o)) continue; seen.add(o);
          if (o.r) { const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz), R = r + o.r; if (d < R) { const k = d > 1e-4 ? R / d : 0; p.x = o.x + (k ? dx * k : R); p.z = o.z + (k ? dz * k : 0); hit = o; } continue; }
          const nx = clamp(p.x, o.x - o.hw, o.x + o.hw), nz = clamp(p.z, o.z - o.hd, o.z + o.hd), dx = p.x - nx, dz = p.z - nz, d = Math.hypot(dx, dz);
          if (d >= r) continue; hit = o;
          if (d > 1e-4) { p.x = nx + dx / d * r; p.z = nz + dz / d * r; }
          else { const l = p.x - (o.x - o.hw), R = o.x + o.hw - p.x, t = p.z - (o.z - o.hd), b = o.z + o.hd - p.z, m = Math.min(l, R, t, b); if (m === l) p.x = o.x - o.hw - r; else if (m === R) p.x = o.x + o.hw + r; else if (m === t) p.z = o.z - o.hd - r; else p.z = o.z + o.hd + r; }
        }
      }
      if (!hit) break;
    }
    return hit;
  }
  free(x, z, r, minH = 0) { const p = { x, z }; this.push(p, r, minH); return Math.abs(p.x - x) + Math.abs(p.z - z) < .01; }
  // how far a ray gets before something tall stops it
  ray(x, z, dx, dz, max, minH = 1.3) {
    let best = max; const c = this.cell, steps = Math.ceil(max / c) * 2 + 1, seen = new Set();
    for (let s = 0; s <= steps; s++) {
      const t = max * s / steps; if (t > best + c) break;
      const ci = Math.floor((x + dx * t) / c), cj = Math.floor((z + dz * t) / c);
      for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) for (const o of this.map.get(this.key(i, j)) || []) {
        if (o.off || o.h < minH || seen.has(o)) continue; seen.add(o);
        if (o.r) { const ex = o.x - x, ez = o.z - z, b = ex * dx + ez * dz, q = ex * ex + ez * ez - b * b; if (b > 0 && q < o.r * o.r) best = Math.min(best, Math.max(0, b - Math.sqrt(o.r * o.r - q))); continue; }
        let a0 = 0, a1 = best;
        for (const [p, d, lo, hi] of [[x, dx, o.x - o.hw, o.x + o.hw], [z, dz, o.z - o.hd, o.z + o.hd]]) {
          if (Math.abs(d) < 1e-6) { if (p < lo || p > hi) { a0 = 1; a1 = 0; } } else { let u = (lo - p) / d, v = (hi - p) / d; if (u > v) [u, v] = [v, u]; a0 = Math.max(a0, u); a1 = Math.min(a1, v); }
        }
        if (a0 <= a1) best = Math.min(best, a0);
      }
    }
    return best;
  }
  sees(a, b, minH = 1.3) { const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); return d < .3 || this.ray(a.x, a.z, dx / d, dz / d, d, minH) >= d - .05; }
}


export function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}
export function disposeTree(o) { o.traverse(m => { m.geometry?.dispose(); m.dispose?.(); const a = m.material; if (a && !a.keep) { a.map?.dispose(); a.dispose?.(); } }); }
