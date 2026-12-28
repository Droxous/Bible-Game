// Remembers chapters, stars, scrolls and settings on this device. The game still works if storage is blocked.
const KEY = 'bible-adventure-1';
const base = () => ({ ch: {}, scrolls: {}, seen: {}, puz: {}, riddles: {}, stats: { asked: 0, right: 0, best: 0 }, last: null, voice: true, music: true, sound: true, calm: false, level: 2, big: false, quality: 'auto', met: false, notes: {}, prayers: [], days: { n: 0, last: '' }, mem: {}, faith: {} });
let old = {}; try { old = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { }
export const save = { ...base(), ...old }; save.stats = { ...base().stats, ...save.stats };
let to; export const storeNow = () => { clearTimeout(to); try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { } };
export const store = () => { clearTimeout(to); to = setTimeout(storeNow, 200); };
/* "Start over" never throws away notes, prayers or learned verses. */
export function resetSave() { const keep = {}; for (const k of ['voice', 'music', 'sound', 'calm', 'level', 'big', 'quality', 'notes', 'prayers', 'days', 'mem', 'faith']) keep[k] = save[k]; for (const k of Object.keys(save)) delete save[k]; Object.assign(save, base(), keep); storeNow(); }
export const chap = id => save.ch[id] ||= { done: 0, scene: 0, perfect: 0 };
export const starsOf = c => { const s = save.ch[c.id]; return !s ? 0 : (s.done ? 1 : 0) + (s.perfect ? 1 : 0) + (c.facts.every((_, i) => save.scrolls[c.id + i]) ? 1 : 0); };
