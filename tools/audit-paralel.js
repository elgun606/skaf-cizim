// `npm run audit` siyahısındakı bütün testləri paralel işlədir (GitHub yayımı üçün). Heç biri atılmır; biri keçməsə, çıxış kodu 1-dir
// İstifadə: node tools/audit-paralel.js [eyni anda neçə] [yalnız adında bu söz olanlar]
const { exec } = require('child_process'), os = require('os'), path = require('path'), ROOT = path.resolve(__dirname, '..');
const all = require('../package.json').scripts.audit.split('&&').map(s => s.trim()).filter(Boolean), only = process.argv[3] || '', N = Math.max(1, +process.argv[2] || (os.availableParallelism ? os.availableParallelism() : os.cpus().length));
if (all.length < 90) { console.error('Test siyahısı qısadır: ' + all.length); process.exit(1); }
// uzun testlər əvvəl başlayır ki, sonda tək qalmasınlar
const LONG = ['coxlu-secim', 'yer-deyis', 'kitchen.test', 'bos-toxun', 'evez-et', 'bos-yer-modul', 'freedraw', 'kunc-qayda', 'grp.test'], w = c => { const i = LONG.findIndex(x => c.includes(x)); return i < 0 ? 99 : i; };
const Q = all.filter(c => c.includes(only)).map((c, i) => ({ c, i })).sort((a, b) => w(a.c) - w(b.c) || a.i - b.i), total = Q.length, bad = [], t0 = Date.now(); let done = 0;
if (!total) { console.error('Uyğun test yoxdur'); process.exit(1); }
const next = () => { const q = Q.shift(); if (!q) return; const s = Date.now();
  exec(q.c, { cwd: ROOT, maxBuffer: 1 << 28, timeout: 25 * 60e3 }, (err, out, er) => { done++; const sec = Math.round((Date.now() - s) / 1000); console.log(`${err ? '✗' : '✓'} ${done}/${total} ${q.c} (${sec} s)`); if (err) { bad.push(q.c); console.log(String(out + er).slice(-6000)); }
    if (done === total) { console.log(`${total - bad.length}/${total} keçdi, ${Math.round((Date.now() - t0) / 1000)} s, eyni anda ${N}`); bad.forEach(b => console.log('✗ ' + b)); process.exit(bad.length ? 1 : 0); } next(); }); };
for (let i = 0; i < Math.min(N, total); i++) next();
