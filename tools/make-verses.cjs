// Copies the exact words of every Bible reference used in the game out of the Berean Standard Bible (public domain).
// Get the text once from https://bereanbible.com/bsb.txt, then run: node tools/make-verses.cjs path/to/bsb.txt
// References in the code look like 'Genesis 1:3', 'Genesis 1:3-5' or 'Ruth 1:16|For wherever you go…your God will be my God.'
// If a reference or its words are not in the Bible exactly like that, this stops with an error.
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..'), src = process.argv[2]; if (!src) { console.error('Where is bsb.txt?'); process.exit(1); }
const B = {}; for (const l of fs.readFileSync(src, 'utf8').split(/\r?\n/)) { const i = l.indexOf('\t'); if (i > 0) B[l.slice(0, i).trim().replace('Psalms ', 'Psalm ')] = l.slice(i + 1).trim(); }
const files = []; (function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (/\.js$/.test(f) && f !== 'verses.js') files.push(p); } })(path.join(root, 'js'));
const RE = /'((?:[123] )?[A-Z][a-z]+(?: of [A-Z][a-z]+)? \d+:\d+(?:-\d+)?(?:\|[^'\n]*)?)'/g, out = {}, bad = [];
for (const f of files) for (const m of fs.readFileSync(f, 'utf8').matchAll(RE)) {
  const key = m[1]; if (out[key]) continue; const [r, frag] = key.split('|'), q = r.match(/^(.*) (\d+):(\d+)(?:-(\d+))?$/), L = []; for (let v = +q[3]; v <= +(q[4] || q[3]); v++) { const t = B[`${q[1]} ${q[2]}:${v}`]; if (t === undefined) { bad.push(`${path.basename(f)}: no such verse ${r}`); break; } if (t) L.push(t); } let t = L.join(' ').replace(/\s+/g, ' ');
  if (frag) { const [a, b] = frag.split('…'), i = t.indexOf(a), j = b === undefined ? i + a.length : b === '' ? t.length : t.indexOf(b, i + a.length - 1) + b.length; if (i < 0 || b && t.indexOf(b, i) < 0) { bad.push(`${path.basename(f)}: "${frag}" is not in ${r}: ${t}`); continue; } const next = t.slice(j).trim()[0]; t = t.slice(i, j); if (!/[.!?”’—]$/.test(t)) { const c = /[,;:]$/.test(t); t = t.replace(/[,;:]$/, '') + (c && (next === '”' || next === undefined) ? '.' : '…'); } if (/^[a-z]/.test(t)) t = '…' + t; const n = c => t.split(c).length - 1; if (n('“') > n('”')) t += '”'; else if (n('”') > n('“')) t = '“' + t; if (n('“') === 0 && /’$/.test(t) && n('‘') === 0) t = t.slice(0, -1); }
  // quotation marks that begin or end in another verse
  const n = c => t.split(c).length - 1; if (n('“') > n('”')) t += '”'; else if (n('”') > n('“')) t = '“' + t; out[key] = t;
}
if (bad.length) { console.error(bad.join('\n')); console.error(bad.length + ' problems'); if (!process.env.FORCE) process.exit(1); }
fs.writeFileSync(path.join(root, 'js/data/verses.js'), `// Made by tools/make-verses.cjs. Do not change by hand.\n// Scripture: the Berean Standard Bible, which is in the public domain.\nexport const VERSES = {\n${Object.keys(out).map(k => `  ${JSON.stringify(k)}: ${JSON.stringify(out[k])},`).join('\n')}\n};\n`); console.log(Object.keys(out).length + ' verses');
