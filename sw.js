// Keeps the whole game on the device so it works with no internet, and keeps that copy up to date by itself.
// Every time the game opens it plays from the saved copy, then compares that with the website in the background.
// If anything changed, it saves a complete new copy and only then switches to it, so a lost connection can't break the game.
const FILES = ["index.html","manifest.webmanifest","css/font.css","css/style.css","img/ch-abraham.webp","img/ch-beginning.webp","img/ch-bethany.webp","img/ch-birth.webp","img/ch-church.webp","img/ch-daniel.webp","img/ch-david.webp","img/ch-elijah.webp","img/ch-esther.webp","img/ch-exodus.webp","img/ch-hannah.webp","img/ch-jonah.webp","img/ch-joseph.webp","img/ch-joshua.webp","img/ch-new.webp","img/ch-noah.webp","img/ch-parables.webp","img/ch-peter.webp","img/ch-risen.webp","img/ch-ruth.webp","img/ch-sinai.webp","img/ch-well.webp","img/icon-180.png","img/icon-192.png","img/icon-512.png","js/animals.js","js/audio.js","js/data/bible.js","js/data/daily.js","js/data/grow.js","js/data/pairs.js","js/data/reading.js","js/data/riddles.js","js/data/verses.js","js/effects.js","js/grow-ui.js","js/icons.js","js/input.js","js/main.js","js/mat.js","js/people.js","js/post.js","js/props.js","js/puzzles.js","js/save.js","js/sky.js","js/stage.js","js/story/c01.js","js/story/c02.js","js/story/c03.js","js/story/c04.js","js/story/c05.js","js/story/c06.js","js/story/c07.js","js/story/c08.js","js/story/c09.js","js/story/c10.js","js/story/c11.js","js/story/c12.js","js/story/c13.js","js/story/c14.js","js/story/c15.js","js/story/c16.js","js/story/c17.js","js/story/c18.js","js/story/c19.js","js/story/c20.js","js/story/c21.js","js/story/c22.js","js/story/cast.js","js/story/index.js","js/story/title.js","js/surface.js","js/ui.js","js/util.js","js/world.js","vendor/THREE-LICENSE.txt","vendor/three.core.min.js","vendor/three.module.min.js"];
const at = f => new URL(f, self.registration.scope).href, HOME = at('index.html'), DONE = at('__saved');
const key = u => { const n = new URL(u); n.search = n.hash = ''; if (n.pathname.endsWith('/')) n.pathname += 'index.html'; return n.href; };

/* ---------- the saved copy ---------- */
let current = null; // a copy only counts once its DONE mark is written, which happens last
async function saved() { if (current) return current; for (const k of (await caches.keys()).filter(k => k.startsWith('bible1-')).sort().reverse()) { const c = await caches.open(k); if (await c.match(DONE)) { c.id = k; return current = c; } } return null; }
async function tidy() { const c = await saved(); if (c) for (const k of await caches.keys()) if (k.startsWith('bible') && k !== c.id) await caches.delete(k); }

/* ---------- downloading ---------- */
function needs(url, type, text) { // files the game can't start without, so new ones are picked up too
  const L = [], add = m => { if (m && !/^[a-z]+:|^\/\//i.test(m)) L.push(key(new URL(m, url))); };
  if (type === 'js') for (const m of text.matchAll(/(?:^|[;\n}])\s*(?:import|export)\b(?:[^'";]*?\bfrom)?\s*['"](\.[^'"]+)['"]/g)) add(m[1]);
  if (type === 'html') for (const m of text.matchAll(/<(?:script|link)\b[^>]*?\b(?:src|href)="([^"]+\.(?:js|css))"/g)) add(m[1]);
  return L;
}
async function download(urls) {
  const got = new Map(), must = new Set([HOME]), seen = new Set(), todo = []; const want = u => { if (!seen.has(u) && u.startsWith(self.registration.scope)) { seen.add(u); todo.push(u); } }; [HOME, ...urls].forEach(want);
  const one = async u => {
    const r = await fetch(u, { cache: 'no-cache' }); if (r.status === 404) return; if (!r.ok) throw new Error(r.status + ' ' + u); // 404: that file was removed
    const body = await r.arrayBuffer(), type = /\.js$/.test(u) ? 'js' : /\.html$/.test(u) ? 'html' : ''; got.set(u, { body, type: r.headers.get('content-type') || '' });
    if (type) for (const n of needs(u, type, new TextDecoder().decode(body))) { must.add(n); want(n); }
  };
  while (todo.length) await Promise.all(todo.splice(0, 8).map(one));
  for (const m of must) if (!got.has(m)) throw new Error('missing ' + m); return got; // an unfinished upload: keep the copy that works
}
async function keep(got) { const k = 'bible1-' + String(Date.now()).padStart(15, '0'), c = await caches.open(k); await Promise.all([...got].map(([u, f]) => c.put(u, new Response(f.body, { headers: { 'content-type': f.type } })))); await c.put(DONE, new Response(String(Date.now()))); c.id = k; current = c; }

/* ---------- staying up to date ---------- */
const same = (a, b) => { if (a.byteLength !== b.byteLength) return false; const x = new Uint8Array(a), y = new Uint8Array(b); for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return false; return true; };
async function tell() { for (const w of await self.clients.matchAll()) w.postMessage('new version'); }
let busy = null; const update = () => busy = busy || check().catch(() => { }).finally(() => { busy = null; }); // offline or half uploaded: try again next time
async function check() {
  const old = await saved(); if (!old) return; if (Date.now() - Number(await (await old.match(DONE)).text()) < 20000) return; // just saved
  const had = (await old.keys()).map(r => r.url).filter(u => u !== DONE), got = await download([...FILES.map(at), ...had]);
  let changed = had.some(u => !got.has(u)); for (const [u, f] of got) { if (changed) break; const o = await old.match(u); changed = !o || !same(await o.arrayBuffer(), f.body); }
  if (changed) { await keep(got); await tidy(); await tell(); }
}
async function serve(req) {
  const c = await saved(), u = key(req.url), r = c && await c.match(u); if (r) return r;
  const n = await fetch(req); if (c && n.ok && n.type === 'basic' && u.startsWith(self.registration.scope)) c.put(u, n.clone()).catch(() => { }); return n;
}
self.addEventListener('install', e => e.waitUntil(download(FILES.map(at)).then(keep).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(async k => { const older = k.filter(x => x.startsWith('bible')).length > 1; await tidy(); await self.clients.claim(); if (older) await tell(); })));
self.addEventListener('fetch', e => { if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return; e.respondWith(serve(e.request)); if (e.request.mode === 'navigate') e.waitUntil(update()); });
self.addEventListener('message', e => { if (e.data === 'check') e.waitUntil(update()); });
