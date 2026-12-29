// Finger joystick, keyboard and game controller. All of them end up in the same few numbers.
import { clamp } from './util.js';
export const input = { x: 0, y: 0, turbo: false, sneak: false, lookX: 0, lookY: 0, looked: 0 };
const keys = new Set(); let sx = 0, sy = 0, hold = false, act = () => { }, live = () => false; const pads = {};
export const onAct = f => { act = f; }; export const setLive = f => { live = f; }; export const setTurbo = v => { hold = v; };
const MAP = { Space: 'main', KeyE: 'main', Enter: 'main',  Escape: 'pause', KeyP: 'pause' };
addEventListener('keydown', e => { if (/INPUT|TEXTAREA/.test(e.target.tagName)) return; if (live() && /^(Space|Arrow|Enter|Tab)/.test(e.code)) e.preventDefault(); document.body.classList.add('keys'); keys.add(e.code); if (e.repeat) return; if (MAP[e.code]) act(MAP[e.code], e); else if (/^Digit\d$/.test(e.code)) act('n' + e.code[5], e); else if (/^Arrow(Left|Right)$/.test(e.code)) act(e.code.slice(5).toLowerCase(), e); });
addEventListener('keyup', e => { if (/^Meta/.test(e.code)) keys.clear(); keys.delete(e.code); }); // a Mac does not report keys lifted while Command is down
const fingers = []; /* Lets go of the stick, the camera and the keys, whatever the browser says. */
export const letGo = () => { keys.clear(); hold = false; for (const f of fingers) f.end(); sx = sy = 0; };
/* Follows one finger on a part of the screen. Safari sometimes forgets to say that a finger was lifted, so there are several ways to notice it. */
function finger(zone, down, move, up) {
  const f = { id: null, touch: false, end() { if (f.id === null) return; f.id = null; up(); } }; fingers.push(f);
  const start = e => { if (f.id !== null) f.end(); f.id = e.pointerId; f.touch = e.pointerType === 'touch'; try { zone.setPointerCapture(f.id); } catch { } down(e); };
  zone.addEventListener('pointerdown', e => { start(e); e.preventDefault(); }); // a new finger always wins, so the stick can never stay stuck
  zone.addEventListener('pointermove', e => { if (f.id === null && e.pointerType === 'touch') start(e); else if (e.pointerId === f.id) { if (e.pointerType === 'mouse' && !e.buttons) f.end(); else move(e); } });
  for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) addEventListener(k, e => { if (e.pointerId === f.id) f.end(); }, true);
  for (const k of ['touchstart', 'touchend', 'touchcancel']) addEventListener(k, e => { if (f.touch && f.id !== null && ![...e.touches].some(t => zone.contains(t.target))) f.end(); }, { capture: true, passive: true });
}
export function bindTouch(zone, base, knob, look) {
  let ox = 0, oy = 0, lx = 0, ly = 0;
  const move = e => { const r = base.offsetWidth * .36 || 60; let dx = (e.clientX - ox) / r, dy = (e.clientY - oy) / r; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; } knob.style.transform = `translate(${dx * r}px,${dy * r}px)`; const m = Math.min(1, l), k = m < .12 ? 0 : (m - .12) / .88 / (m || 1); sx = dx * k; sy = -dy * k; };
  finger(zone, e => { const b = base.getBoundingClientRect(), cx = b.left + b.width / 2, cy = b.top + b.height / 2; ox = e.clientX; oy = e.clientY; if (Math.hypot(ox - cx, oy - cy) < b.width * .55) { ox = cx; oy = cy; } else base.style.transform = `translate(${ox - cx}px,${oy - cy}px)`; base.classList.add('on'); document.body.classList.remove('keys'); move(e); }, move, () => { sx = sy = 0; base.classList.remove('on'); base.style.transform = knob.style.transform = ''; });
  finger(look, e => { lx = e.clientX; ly = e.clientY; }, e => { input.lookX += e.clientX - lx; input.lookY += e.clientY - ly; lx = e.clientX; ly = e.clientY; input.looked = 2; }, () => { });
}
addEventListener('blur', letGo); addEventListener('pagehide', letGo); document.addEventListener('visibilitychange', letGo);
export function readInput(dt) {
  const k = c => keys.has(c); let x = sx + (k('ArrowRight') || k('KeyD') ? 1 : 0) - (k('ArrowLeft') || k('KeyA') ? 1 : 0), y = sy + (k('ArrowUp') || k('KeyW') ? 1 : 0) - (k('ArrowDown') || k('KeyS') ? 1 : 0), turbo = hold || k('Space') || k('ShiftLeft'); input.sneak = k('ShiftLeft') || k('ShiftRight'); input.looked = Math.max(0, input.looked - dt);
  for (const g of navigator.getGamepads?.() || []) { if (!g?.connected || g.buttons.length < 10) continue; const P = pads[g.index] ||= {}, on = i => !!g.buttons[i]?.pressed, dz = v => Math.abs(v) < .16 ? 0 : v; x += dz(g.axes[0]); y -= dz(g.axes[1]); const rx = dz(g.axes[2] || 0), ry = dz(g.axes[3] || 0); if (rx || ry) { input.lookX += rx * 700 * dt; input.lookY += ry * 400 * dt; input.looked = 1; } if (on(7) || on(5)) turbo = true; [[0, 'main'], [9, 'pause'], [14, 'left'], [15, 'right']].forEach(([i, a]) => { if (on(i) && !P[i]) act(a); P[i] = on(i); }); }
  const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } input.x = clamp(x, -1, 1); input.y = clamp(y, -1, 1); input.turbo = turbo; return input;
}
