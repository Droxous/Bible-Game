// Remembers chapters, stars, scrolls and settings on this device. The game still works if storage is blocked.
const KEY = 'bible-adventure-1';
const base = () => ({ ch: {}, scrolls: {}, seen: {}, puz: {}, riddles: {}, stats: { asked: 0, right: 0, best: 0 }, last: null, voice: true, music: true, sound: true, calm: false, level: 2, big: false, quality: 'auto', met: false, notes: {}, prayers: [], days: { n: 0, last: '' }, mem: {}, faith: {}, fav: {}, read: {} });
let old = {}; try { old = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { }
export const save = { ...base(), ...old }; save.stats = { ...base().stats, ...save.stats };
let to; export const storeNow = () => { clearTimeout(to); try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { } };
export const store = () => { clearTimeout(to); to = setTimeout(storeNow, 200); };
/* "Start over" never throws away notes, prayers or learned verses. */
export function resetSave() { const keep = {}; for (const k of ['voice', 'music', 'sound', 'calm', 'level', 'big', 'quality', 'notes', 'prayers', 'days', 'mem', 'faith', 'fav', 'read']) keep[k] = save[k]; for (const k of Object.keys(save)) delete save[k]; Object.assign(save, base(), keep); storeNow(); }
export const chap = id => save.ch[id] ||= { done: 0, scene: 0, perfect: 0 };
export const starsOf = c => { const s = save.ch[c.id]; return !s ? 0 : (s.done ? 1 : 0) + (s.perfect ? 1 : 0) + (c.facts.every((_, i) => save.scrolls[c.id + i]) ? 1 : 0); };
/* ---------- moving to another device: everything in one piece of text, and adding such a text without losing anything ---------- */
const PACK = ['ch', 'scrolls', 'seen', 'puz', 'riddles', 'stats', 'last', 'notes', 'prayers', 'days', 'mem', 'faith', 'fav', 'read'], HEAD = 'BIBLE1.';
export function exportSave() { const o = {}; for (const k of PACK) o[k] = save[k]; let b = ''; for (const c of new TextEncoder().encode(JSON.stringify(o))) b += String.fromCharCode(c); return HEAD + btoa(b); }
export function importSave(text, ids) {
  let o; try { const t = text.replace(/\s+/g, ''), i = t.indexOf(HEAD); if (i < 0) return false; o = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(t.slice(i + HEAD.length)), c => c.charCodeAt(0)))); } catch { return false; } if (!o || typeof o !== 'object') return false;
  const E = (v, re) => v && typeof v === 'object' && !Array.isArray(v) ? Object.entries(v).filter(([k]) => re.test(k) && k.length < 200 && !/^(__proto__|constructor|prototype)$/.test(k)) : [], num = v => Math.max(0, Math.min(1e6, Math.floor(+v) || 0)), date = v => /^\d{4}-\d\d-\d\d$/.test(v) ? v : '2020-01-01', later = (a, b) => a > b ? a : b;
  for (const [id, c] of E(o.ch, /^[a-z]+$/)) if (ids.includes(id) && c) { const s = chap(id); s.done = s.done || c.done ? 1 : 0; s.perfect = s.perfect || c.perfect ? 1 : 0; s.scene = s.done ? 0 : Math.min(3, Math.max(num(s.scene), num(c.scene))); }
  for (const [k, re] of [['scrolls', /^[a-z]+\d$/], ['puz', /^[a-z]+:\w+$/], ['riddles', /^\d+$/], ['mem', /^[\w ]+:/], ['faith', /^\d+$/], ['read', /^[\w :-]+$/]]) for (const [q, v] of E(o[k], re)) if (v) save[k][q] = 1;
  for (const [q, v] of E(o.seen, /^[a-z]+\d+$/)) save.seen[q] = Math.max(num(save.seen[q]), num(v)); for (const k of ['asked', 'right', 'best']) save.stats[k] = Math.max(save.stats[k] || 0, num(o.stats?.[k])); if (!save.last && ids.includes(o.last)) save.last = o.last;
  for (const [k, v] of E(o.fav, /^[\w ]+ \d+:\d+$/)) if (typeof v === 'string') save.fav[k] = v.slice(0, 1500);
  for (const [k, v] of E(o.notes, /^[cdfx]:[\w-]+$/)) if (typeof v?.t === 'string') { const a = save.notes[k]?.t || '', b = v.t.slice(0, 4000); save.notes[k] = { t: !a || b.includes(a) ? b : a.includes(b) ? a : a + '\n\n' + b, d: save.notes[k]?.d || date(v.d) }; }
  for (const p of (Array.isArray(o.prayers) ? o.prayers : []).slice(0, 2000)) if (typeof p?.t === 'string') { const t = p.t.slice(0, 600), d = date(p.d), h = save.prayers.find(q => q.t === t && q.d === d); if (h) h.a = h.a || (p.a ? date(p.a) : null); else save.prayers.push({ t, d, a: p.a ? date(p.a) : null }); }
  save.days = { n: Math.max(num(save.days.n), num(o.days?.n)), last: later(save.days.last || '', /^\d{4}-\d\d-\d\d$/.test(o.days?.last) ? o.days.last : '') }; storeNow(); return true;
}
