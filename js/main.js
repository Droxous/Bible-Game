// Starts everything and runs the picture loop.
import { THREE, $, clamp, wait } from './util.js';
import { save, store, storeNow, chap } from './save.js';
import { Stage } from './stage.js';
import { UI } from './ui.js';
import { CH } from './story/index.js';
import { titleScene } from './story/title.js';
import { bindTouch, readInput, input, onAct, setLive, letGo } from './input.js';
import { unlockAudio, applyAudio, suspendAudio, musicTick, hush, sfx } from './audio.js';
const url = new URLSearchParams(location.search), bar = p => { $('#load em i').style.width = p + '%'; }, sorry = t => { const s = $('#sorry'); s.textContent = t; s.classList.add('on'); };
for (const e of ['gesturestart', 'gesturechange', 'contextmenu', 'selectstart', 'dragstart']) document.addEventListener(e, x => { if (x.target?.tagName !== 'TEXTAREA') x.preventDefault(); }, { passive: false });
document.addEventListener('touchmove', e => { if (!e.target.closest?.('.sheet,#panel')) e.preventDefault(); }, { passive: false }); let lastTap = 0; document.addEventListener('touchend', e => { const n = Date.now(); if (n - lastTap < 320 && !e.target.closest?.('button')) e.preventDefault(); lastTap = n; }, { passive: false });
let R; try { R = new THREE.WebGLRenderer({ canvas: $('#c'), antialias: false, powerPreference: 'high-performance' }); } catch (e) { sorry('This device can’t show 3D pictures. Try updating it, or use another browser.'); throw e; }
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; $('#c').addEventListener('webglcontextlost', e => { e.preventDefault(); storeNow(); setTimeout(() => location.reload(), 400); });
const S = new Stage(R); let q = 1, paused = false, dirty = 1, newer = false, ui;
const size = () => { const W = innerWidth, H = innerHeight, most = Math.sqrt((q > .8 ? 2.9e6 : 2e6) / (W * H)), pr = Math.max(.5, Math.min(devicePixelRatio || 1, 2, most) * q * (+url.get('q') || 1)); R.setPixelRatio(pr); R.setSize(W, H, false); S.cam.aspect = W / H; S.post.size(Math.round(W * pr), Math.round(H * pr)); S.fx.motes.material.uniforms.px.value = H * pr; dirty = 1; };
const quality = () => { q = save.quality === 'low' ? .6 : 1; S.post.on = save.quality !== 'low'; S.post.samples(save.quality === 'low' ? 0 : 4); S.post.soft = save.quality !== 'low'; S.lod = save.quality === 'low' ? .6 : 1; size(); }; addEventListener('resize', size); addEventListener('orientationchange', () => setTimeout(size, 250));
let trip = 0; // counts every start and every way home, so an old one can never finish on top of a new one
async function play(ch, i) {
  const my = ++trip; paused = false; ui.screen('play'); ui.voiceIcon(); let ok; try { ok = await S.open(ch, i); } catch (e) { console.error(e); if (my === trip) { ui.wipe(); ui.fade(0); ui.pause('Something went wrong here'); } return; } if (!ok || my !== trip) return; const c = chap(ch.id), t = S.tally;
  if (ch.end) { const o = await ui.puzzle(ch.end, ch, 'One puzzle to finish the chapter'); if (o.ok) save.puz[ch.end + ':' + ch.id] = 1; if (!S.playing || my !== trip) return; }
  c.done = 1; c.scene = 0; if (t.asked && !t.miss) c.perfect = 1; storeNow(); sfx.win(); const k = await ui.chapterEnd(ch, t); if (my !== trip) return; if (k === 'next') play(CH[CH.indexOf(ch) + 1], 0); else if (k === 'again') play(ch, 0); else home();
}
async function home() { const my = ++trip; paused = false; hush(); S.leave(); ui.wipe(); if (newer) { storeNow(); location.reload(); return; } await ui.fade(1); if (my !== trip) return; titleScene(S); ui.screen('title'); dirty = 1; ui.fade(0); }
async function boot() {
  bar(15); await Promise.all([document.fonts?.load('700 40px Fredoka'), document.fonts?.load('800 40px Alegreya')]).catch(() => { }); bar(40); await wait(20);
  ui = S.ui = new UI({ playing: () => S.playing, unlock: () => { unlockAudio(); applyAudio(); }, play, press: () => S.press(), pause: v => { paused = v; dirty = 1; }, home, again: () => { const c = S.ch, i = S.si; if (!c) return home(); S.round = null; ui.wipe(); play(c, i); }, closed: () => { dirty = 1; }, quality }); quality();
  bindTouch($('#stick'), $('#s-base'), $('#s-knob'), $('#look')); setLive(() => ui.ui.dataset.scr === 'play' && !ui.modal);
  onAct((k, e) => { unlockAudio(); if (ui.modal) { if (k === 'pause' && $('#sheet').classList.contains('on')) ui.back(); return; } if (ui.ui.dataset.scr === 'title') { if (k === 'main' && document.activeElement?.tagName !== 'BUTTON') ui.playNext(); return; } if (k === 'pause') { if (S.playing) ui.pause(); } else if (k === 'main') { S.press(); e?.preventDefault?.(); } });
  titleScene(S); bar(75); await wait(20); S.camera(.01, null, innerWidth / innerHeight); S.render(); bar(100); ui.screen('title'); await wait(120); $('#load').classList.add('off'); Object.assign(window, { game: S, ui, CH, save, playCh: play, ready: 1 }); if (url.has('ch')) play(CH.find(c => c.id === url.get('ch')) || CH[+url.get('ch')], +url.get('s') || 0); requestAnimationFrame(frame);
}
let step2 = 0, last = 0, skip = 0, slow = 0, n = 0, sum = 0;
const step = dt => { const I = readInput(dt); S.update(dt, I); S.camera(dt, I); };
let alone = false, busy = false;
function frame(t) {
  requestAnimationFrame(frame); const raw = (t - last) / 1000; last = t; if (document.hidden || window.hold) return; const k = clamp(Math.ceil(raw / .05), 1, 5), dt = clamp(raw / k, .001, .05); musicTick(); const b = !!(paused || ui.modal || ui.panelOn || ui.ui.dataset.scr !== 'play'); if (b && !busy) letGo(); busy = b; /* the walk always stops when a page or a story box opens */ // a very slow device takes several small steps, so the story keeps real time
  if (paused || ui.modal && !S.playing) { skip++; if (!dirty && skip % 20) return; dirty = 0; S.render(); return; }
  if (ui.modal) { S.lock = true; for (let i = 0; i < k; i++) S.update(dt, input); S.camera(dt, null); if (++skip % 2) S.render(); return; }
  for (let i = 0; i < k; i++) step(dt); if (alone !== !S.hero) document.body.classList.toggle('alone', alone = !S.hero); S.render();
  // a slower device gets fewer pixels, and then no glow, in place of a jerky picture
  if (save.quality === 'auto' && raw < .6) { sum += raw; n++; if (n >= 50) { if (sum / n > .0245) { if (++slow > 1) { slow = 0; if (step2++ === 1) { S.post.soft = false; S.lod = .7; } else if (q > .55) { q *= .84; if (q < .7) S.post.samples(0); size(); } else if (S.post.on) S.post.on = false; } } else slow = 0; n = sum = 0; } }
}
// for tests: runs the game without drawing
window.stepGame = (dt, k = 1) => { for (let i = 0; i < k; i++) step(dt); };
document.addEventListener('visibilitychange', () => { if (document.hidden) { storeNow(); hush(); suspendAudio(true); } else { suspendAudio(false); last = performance.now(); dirty = 1; } }); addEventListener('pagehide', storeNow); void store;
boot().catch(e => { console.error(e); sorry('Something went wrong. Close the game and open it again.'); });
// works without internet, and updates itself between games
if ('serviceWorker' in navigator && (location.protocol === 'https:' || url.has('sw')) && !/claude/.test(location.hostname) && window === top) { const sw = navigator.serviceWorker; let asked = Date.now(); sw.addEventListener('message', e => { if (e.data === 'new version') { newer = true; if (ui && !S.playing && !ui.modal) location.reload(); } }); sw.register('sw.js').then(r => r.update()).catch(() => { }); document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - asked > 6e5) { asked = Date.now(); sw.controller?.postMessage('check'); } }); }
