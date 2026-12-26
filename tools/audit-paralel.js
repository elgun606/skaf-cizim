// `npm run audit` siyahısını hissələrə bölür (GitHub yayımı: hər hissə ayrı maşında). Heç bir test atılmır; hissənin içində testlər növbə ilə
// gedir — sürət ölçən testlər bir-birini yavaşlatmasın. İstifadə: node tools/audit-paralel.js 2/6   |   node tools/audit-paralel.js siyahi 6
const { spawnSync } = require('child_process'), path = require('path'), ROOT = path.resolve(__dirname, '..');
const all = require('../package.json').scripts.audit.split('&&').map(s => s.trim()).filter(Boolean);
if (all.length < 90) { console.error('Test siyahısı qısadır: ' + all.length); process.exit(1); }
// təxmini çəki (nisbi vaxt); siyahıda olmayan test — 10
const W = { 'coxlu-secim.test': 300, 'yer-deyis.test': 185, 'kitchen.test': 122, 'bos-toxun.test': 85, 'evez-et.test': 77, 'bos-yer-modul.test': 73, 'freedraw.test': 67, 'kunc-qayda.test': 56, 'grp.test': 48, 'fasadnov.test': 44, 'sabit-qapi.test': 43, 'baza.test': 42, 'fasad-yerlesme.test': 40, 'shop.test': 32, 'enyer.test': 32, 'ideya.test': 60 };
const w = c => { const k = Object.keys(W).find(x => c.includes('/' + x + '.')); return k ? W[k] : 10; };
// ən ağırdan başlayıb hər testi ən yüngül hissəyə qoyur
function parts(n) { const P = Array.from({ length: n }, () => ({ s: 0, L: [] })); all.map((c, i) => ({ c, i })).sort((a, b) => w(b.c) - w(a.c) || a.i - b.i).forEach(q => { const p = P.reduce((a, b) => b.s < a.s ? b : a); p.L.push(q); p.s += w(q.c); }); return P; }
const a = process.argv[2] || '';
if (a === 'siyahi') { const P = parts(+process.argv[3] || 6), n = new Set([].concat(...P.map(p => p.L.map(q => q.i)))).size; P.forEach((p, i) => console.log(i + 1, p.L.length + ' test', p.s, p.L.slice(0, 3).map(q => q.c.replace('node tools/', '')).join(', '))); console.log(n + '/' + all.length); process.exit(n === all.length ? 0 : 1); }
const m = /^(\d+)\/(\d+)$/.exec(a); if (!m || +m[1] < 1 || +m[1] > +m[2]) { console.error('İstifadə: node tools/audit-paralel.js 2/6'); process.exit(1); }
const L = parts(+m[2])[+m[1] - 1].L, bad = [], t0 = Date.now(); if (!L.length) { console.error('Hissə boşdur'); process.exit(1); }
L.forEach((q, i) => { const s = Date.now(), r = spawnSync(q.c, { cwd: ROOT, shell: true, encoding: 'utf8', maxBuffer: 1 << 28 }), ok = r.status === 0; console.log(`${ok ? '✓' : '✗'} ${i + 1}/${L.length} ${q.c} (${Math.round((Date.now() - s) / 1000)} s)`); if (!ok) { bad.push(q.c); console.log(String((r.stdout || '') + (r.stderr || '')).slice(-6000)); } });
console.log(`${L.length - bad.length}/${L.length} keçdi, ${Math.round((Date.now() - t0) / 1000)} s`); process.exit(bad.length ? 1 : 0);
