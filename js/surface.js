// Surfaces: small pictures of cloth, plaster, stone, wood, hair, sand and so on. They are painted by the code when the game starts.
// Red and green hold the slope of the bumps, blue is lighter or darker, alpha is how deep a spot lies (less light gets there).
import * as THREE from '../vendor/three.module.min.js';
const N = 256, TAU = Math.PI * 2;
export const M = { smooth: 0, skin: 1, cloth: 2, plaster: 3, stone: 4, wood: 5, hair: 6, metal: 7, leaf: 8, bark: 9, sand: 10, soil: 11, rock: 12, fur: 13 };
// how often each picture repeats in a metre, how strong its bumps are, how rough and how metallic it is
export const SCALE = [1, 5, 9, .5, .62, 1.1, 3.4, 1.6, 1.6, 1.1, .3, .42, .14, 3.2], BUMP = [0, .25, .38, .55, .75, .8, 1.3, .35, .6, 1.5, .9, 1.1, 1.4, .55], ROUGH = [.7, .52, .92, .95, .88, .74, .5, .3, .62, .95, .96, .97, .92, .85], METAL = [0, 0, 0, 0, 0, 0, 0, .85, 0, 0, 0, 0, 0, 0];
let seed = 1; const tab = new Float32Array(65536); for (let i = 0, s = 7; i < 65536; i++) { s = (Math.imul(s, 1103515245) + 12345) >>> 0; tab[i] = (s >>> 8 & 0xffff) / 65535; }
const hs = (i, j) => tab[(i * 7919 + j * 104729 + seed * 1299709) & 65535];
// noise that fits together at the edges: p is how many cells there are across the picture
const pn = (x, y, p, q = p) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = ((i % p) + p) % p, b = (a + 1) % p, c = ((j % q) + q) % q, d = (c + 1) % q; const A = hs(a, c), B = hs(b, c), C = hs(a, d), D = hs(b, d); return A + (B - A) * u + (C - A) * v + (A - B - C + D) * u * v; };
const fb = (u, v, p, o = 4, q = p) => { let s = 0, a = .5, t = 0; for (let i = 0; i < o; i++) { s += pn(u * p, v * q, p, q) * a; t += a; p *= 2; q *= 2; a *= .55; } return s / t; };
const cell = (u, v, p) => { const x = u * p, y = v * p, i = Math.floor(x), j = Math.floor(y); let a = 9, b = 9; for (let m = -1; m < 2; m++) for (let n = -1; n < 2; n++) { const I = ((i + m) % p + p) % p, J = ((j + n) % p + p) % p, dx = i + m + hs(I, J) - x, dy = j + n + hs(J + 31, I + 17) - y, d = Math.hypot(dx, dy); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return [a, b - a]; };
const st = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
// each one gives back [height, lightness]. The height is in picture widths
const F = [
  () => [0, .5],
  (u, v) => { const a = fb(u, v, 24, 2); return [a * .002, .47 + fb(u, v, 5, 3) * .06]; },
  (u, v) => { const n = 36, x = u * n, y = v * n, o = (Math.floor(x) + Math.floor(y)) & 1, a = Math.abs(Math.sin(x * Math.PI)), b = Math.abs(Math.sin(y * Math.PI)), h = o ? a * .75 + b * .25 : b * .75 + a * .25, s = fb(u, v, 6, 3), t = pn(u * 36, v * 3, 36, 3) * .5 + pn(u * 3, v * 36, 3, 36) * .5; return [h * .009 + s * .02, .4 + h * .07 + s * .16 + t * .08]; },
  (u, v) => { const a = fb(u, v, 5, 5), t = fb(u, v, 6, 3, 26), c = cell(u + fb(u, v, 8, 2) * .06, v, 5)[1], k = 1 - st(.0, .035, c), s = pn(u * 90, v * 90, 90) > .93 ? 1 : 0; return [a * .035 + t * .012 - k * .006 * (a > .5 ? 1 : 0) + s * .002, .28 + a * .26 + t * .14 - k * .09 * (a > .5 ? 1 : 0) + s * .1]; },
  (u, v) => { const a = fb(u, v, 4, 5), r = 1 - Math.abs(fb(u + .3, v, 5, 4) * 2 - 1), p = st(.62, .8, pn(u * 40, v * 40, 40)); return [a * .05 + r * r * .035 - p * .006, .25 + a * .3 + r * .14 - p * .1]; },
  (u, v) => { const w = fb(u, v, 3, 3), g = fb(u + w * .02, v, 34, 3, 3), r = .5 + .5 * Math.sin((u * 7 + w * 1.3) * TAU), k = st(.6, .9, pn(u * 64, v * 4, 64, 4)); return [g * .014 + r * .006 - k * .004, .3 + g * .26 + r * .1 - k * .12]; },
  (u, v) => { const w = fb(u, v, 4, 2) * .05, g = fb(u + w, v, 46, 3, 2), b = fb(u + w, v, 11, 2, 2); return [g * .016 + b * .025, .2 + g * .38 + b * .2]; },
  (u, v) => { const a = cell(u, v, 9)[0], b = fb(u, v, 12, 3); return [a * a * .02 + b * .006, .44 + b * .1]; },
  (u, v) => { const a = fb(u, v, 7, 4); return [a * .03, .34 + a * .32]; },
  (u, v) => { const w = fb(u, v, 5, 3), r = 1 - Math.abs(fb(u + w * .09, v, 15, 3, 4) * 2 - 1); return [r * r * .06 + w * .02, .18 + r * .44 + w * .1]; },
  (u, v) => { const w = fb(u, v, 3, 3), r = .5 + .5 * Math.sin((v * 13 + w * 5 + Math.sin(u * TAU) * .5) * TAU), g = pn(u * 128, v * 128, 128); return [r * .008 * st(.3, .62, w) + w * .03 + g * .0009, .38 + w * .18 + g * .08 + r * .03]; },
  (u, v) => { const a = fb(u, v, 6, 5), c = cell(u, v, 19), p = (1 - st(.03, .06 + .2 * pn(u * 7, v * 7, 7), c[0])) * st(.5, .7, pn(u * 5 + .5, v * 5, 5)), g = pn(u * 100, v * 100, 100); return [a * .03 + p * .009 + g * .001, .25 + a * .36 + p * .3 + g * .08]; },
  (u, v) => { const a = fb(u, v, 4, 5), c = cell(u + a * .1, v + fb(v, u, 5, 3) * .1, 6)[1], k = 1 - st(0, .09, c); return [a * .06 - k * .006 * st(.45, .6, a), .27 + a * .42 - k * .06 * st(.45, .6, a)]; },
  (u, v) => { const a = fb(u, v, 22, 3), b = fb(u, v, 7, 3); return [a * .03 + b * .03, .2 + a * .4 + b * .2]; },
];
let tex; export function surfaces() {
  if (tex) return tex; const L = F.length, D = new Uint8Array(N * N * 4 * L), h = new Float32Array(N * N), l = new Float32Array(N * N);
  F.forEach((f, z) => { seed = z + 1; let lo = 9, hi = -9; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const r = f(i / N, j / N), k = j * N + i; h[k] = r[0]; l[k] = r[1]; if (r[0] < lo) lo = r[0]; if (r[0] > hi) hi = r[0]; }
    const q = v => Math.max(0, Math.min(255, Math.round(v * 255))); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i, o = (z * N * N + k) * 4, x = (h[j * N + (i + 1) % N] - h[j * N + (i + N - 1) % N]) * N / 2, y = (h[((j + 1) % N) * N + i] - h[((j + N - 1) % N) * N + i]) * N / 2; D[o] = q(.5 + x * .25); D[o + 1] = q(.5 + y * .25); D[o + 2] = q(l[k]); D[o + 3] = q(hi > lo ? .55 + .45 * (h[k] - lo) / (hi - lo) : 1); } });
  tex = new THREE.DataArrayTexture(D, N, N, L); tex.format = THREE.RGBAFormat; tex.type = THREE.UnsignedByteType; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.anisotropy = 4; tex.needsUpdate = true; return tex;
}
