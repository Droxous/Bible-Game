// Checks that words shown as said by a person hold only that person's words, never the storyteller's: node tools/check-speech.mjs
import { readFileSync, readdirSync } from 'fs';
import { VERSES } from '../js/data/verses.js';
let bad = 0, n = 0; const nested = ['Luke 15:18-19']; // here the speaker says aloud what he is going to say
for (const f of readdirSync('js/story').filter(f => /^c\d+\.js$/.test(f))) for (const m of readFileSync('js/story/' + f, 'utf8').matchAll(/s\.v\('([^']+)', '([^']+)'\)/g)) {
  n++; const t = (VERSES[m[1]] || '').replace(/^…|…$/g, '').trim(), x = t.replace(/^“/, '').replace(/”$/, '');
  if (!t || /[“”]/.test(x) && !nested.includes(m[1].split('|')[0])) { bad++; console.log(f, m[2] + ':', m[1], '=>', t || 'NOT FOUND'); }
}
console.log(n, 'speeches,', bad, 'to look at');
