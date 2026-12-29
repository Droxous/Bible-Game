// Makes js/data/bible.js: the passages listed in js/data/reading.js, copied from the Berean Standard Bible (public domain).
// node tools/make-passages.cjs <bsb.txt>   (each line: "Genesis 1:1<tab>text")
const fs = require('fs'), path = require('path'), { pathToFileURL } = require('url'), G = path.join(__dirname, '..');
(async () => {
  const { READ, MORE } = await import('data:text/javascript;base64,' + Buffer.from(fs.readFileSync(path.join(G, 'js/data/reading.js'))).toString('base64')); void pathToFileURL;
  const B = new Map(); for (const l of fs.readFileSync(process.argv[2], 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/)) { const m = l.match(/^(.+?) (\d+):(\d+)\t(.*)$/); if (!m) continue; const k = m[1].replace(/^Psalms$/, 'Psalm') + ' ' + m[2]; if (!B.has(k)) B.set(k, []); if (m[4].trim()) B.get(k).push([+m[3], m[4].trim()]); }
  const L = [...new Set([...Object.values(READ).flat(), ...MORE.flatMap(m => m[2])])], out = {}; let bad = 0, n = 0;
  for (const p of L) { const m = p.match(/^(.+ \d+)(?::(\d+)-(\d+))?$/), all = m && B.get(m[1]); const v = all?.filter(([i]) => !m[2] || i >= +m[2] && i <= +m[3]); if (!v?.length || m[2] && (v[0][0] !== +m[2] || v.at(-1)[0] !== +m[3])) { console.log('NOT FOUND', p); bad++; continue; } out[p] = v.map(([i, t]) => [i, t]); n += v.length; }
  fs.writeFileSync(path.join(G, 'js/data/bible.js'), '// Berean Standard Bible, public domain (berean.bible). Made by tools/make-passages.cjs. Do not edit by hand.\nexport const BIBLE = {\n' + Object.entries(out).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n') + '\n};\n');
  console.log(L.length + ' passages, ' + n + ' verses' + (bad ? ', ' + bad + ' BAD' : '')); process.exit(bad ? 1 : 0);
})();
