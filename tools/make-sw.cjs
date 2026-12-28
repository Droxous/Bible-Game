// Refreshes the file list in sw.js. The game finds changed files and new code by itself,
// but listing every file here means it is ready to play offline right after the first visit.
const fs = require('fs'), path = require('path'), G = path.join(__dirname, '..'), SW = path.join(G, 'sw.js'), L = ['index.html', 'manifest.webmanifest'];
const walk = d => { for (const f of fs.readdirSync(path.join(G, d)).sort()) { const p = d + '/' + f; if (fs.statSync(path.join(G, p)).isDirectory()) walk(p); else if (!f.startsWith('.')) L.push(p); } };
['css', 'img', 'js', 'vendor'].forEach(walk);
fs.writeFileSync(SW, fs.readFileSync(SW, 'utf8').replace(/^const FILES = .*$/m, () => `const FILES = ${JSON.stringify(L)};`)); console.log(L.length + ' files listed in sw.js');
