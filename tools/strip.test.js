// Asan kəsim (zolaqlı yerləşdirmə): düzgünlük, lövhə sayı artmır, eyni ölçülər bir istiqamətdə, mişar ayarı azalır
const E = require('../www/js/engine.js');
let bad = 0, checks = 0;
const ok = (c, m) => { checks++; if (!c) { bad++; if (bad < 15) console.log('■ asan kəsim:', m); } };
const S0 = E.normSettings ? E.normSettings({}) : E.defaultSettings();
// müxtəlif ölçülü parçalardan qrup (kəsim siyahısı formatında)
let seed = 12345; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
function group(mat, n) {
  const rows = []; let no = 0;
  for (let i = 0; i < n; i++) { const L = 100 + Math.round(rnd() * (mat.L - 300) / 10) * 10, W = 60 + Math.round(rnd() * Math.min(900, mat.W - 200) / 10) * 10; rows.push({ no: ++no, name: 'D' + no, cL: L, cW: W, qty: 1 + Math.floor(rnd() * 6), cat: 'carcass' }); }
  return { mat, rows };
}
// istənilən layout üçün mişar ayarı: fərqli kəsik ölçüsü (en + uzunluq) — sadə müqayisə üçün
const setups = n => new Set(n.sheets.flatMap(s => s.placed.flatMap(p => ['w' + p.w, 'h' + p.h]))).size;
function valid(n, g, S, tag, kerf, trim) {
  const M = g.mat, want = g.rows.reduce((a, r) => a + r.qty, 0);
  const got = n.sheets.reduce((a, s) => a + s.placed.length, 0) + n.over.length;
  ok(got === want, tag + ' parça sayı ' + got + '/' + want);
  const cnt = {}; n.sheets.forEach(s => s.placed.forEach(p => { cnt[p.no] = (cnt[p.no] || 0) + 1; }));
  g.rows.forEach(r => { const o = n.over.filter(x => x.no === r.no).length; ok((cnt[r.no] || 0) + o === r.qty, tag + ' №' + r.no + ' say ' + (cnt[r.no] || 0) + '+' + o + '/' + r.qty); });
  n.sheets.forEach((s, si) => {
    s.placed.forEach((p, i) => {
      const r = g.rows.find(x => x.no === p.no);
      ok((p.w === r.cL && p.h === r.cW && !p.rot) || (p.w === r.cW && p.h === r.cL && p.rot), tag + ' ölçü/çevirmə səhv №' + p.no);
      if (M.grain) ok(!p.rot, tag + ' damarlı parça çevrilib');
      ok(p.x >= trim - 1e-6 && p.y >= trim - 1e-6 && p.x + p.w <= M.L - trim + 1e-6 && p.y + p.h <= M.W - trim + 1e-6, tag + ' L' + (si + 1) + ' kənardan çıxır №' + p.no);
      s.placed.forEach((q, j) => { if (j > i && p.x < q.x + q.w + kerf - 1e-6 && p.x + p.w + kerf > q.x + 1e-6 && p.y < q.y + q.h + kerf - 1e-6 && p.y + p.h + kerf > q.y + 1e-6) ok(false, tag + ' L' + (si + 1) + ' üst-üstə №' + p.no + '/№' + q.no); });
    });
    if (s.strips) {
      // hər parça bir zolağın içindədir, zolaqlar üst-üstə düşmür
      const ax = s.strips[0].y !== undefined ? 'y' : 'x', sz = ax === 'y' ? 'h' : 'w';
      s.placed.forEach(p => ok(s.strips.some(z => p[ax] >= z[ax] - 1e-6 && p[ax] + p[sz] + kerf <= z[ax] + z[sz] + 1e-6), tag + ' parça zolaqdan çıxır №' + p.no));
      const zs = s.strips.slice().sort((a, b) => a[ax] - b[ax]);
      for (let i = 1; i < zs.length; i++) ok(zs[i][ax] >= zs[i - 1][ax] + zs[i - 1][sz] - 1e-6, tag + ' zolaqlar üst-üstə');
    }
  });
}
let easyWins = 0, total = 0, suSum0 = 0, suSum1 = 0;
const mats = [{ id: 'a', name: 'A', L: 2800, W: 2070, t: 18, grain: false, color: '#fff' }, { id: 'b', name: 'B', L: 2750, W: 1830, t: 18, grain: false, color: '#fff' }, { id: 'c', name: 'C', L: 2800, W: 2070, t: 18, grain: true, color: '#fff' }];
for (let k = 0; k < 160; k++) {
  const M = mats[k % 3], g = group(M, 2 + Math.floor(rnd() * 12)), kerf = [0, 3, 4, 6][k % 4], trim = [0, 10, 15][k % 3];
  const S = Object.assign({}, S0, { kerf, trim });
  for (const dir of ['', 'uz', 'en']) {
    const e = E.packMaterial(g, S, { dir }), m = E.packMaterial(g, S, { dir, mode: 'max' });
    const tag = '#' + k + (dir ? ' ' + dir : '') + (M.grain ? ' damar' : '');
    valid(e, g, S, tag + ' asan', kerf, trim); valid(m, g, S, tag + ' max', kerf, trim);
    ok(e.sheets.length <= m.sheets.length, tag + ' asan kəsim lövhə sayını artırdı ' + e.sheets.length + '>' + m.sheets.length);
    ok(!m.easy, tag + ' max rejimində zolaqlı seçilib');
    total++; if (e.easy) { easyWins++; suSum0 += setups(m); suSum1 += setups(e); ok(e.sheets.every(s => s.strips && s.strips.length), tag + ' zolaq sərhədləri yoxdur'); }
  }
}
ok(easyWins / total > 0.5, 'zolaqlı yerləşdirmə az seçilir: ' + easyWins + '/' + total);
ok(suSum1 < suSum0, 'mişar ayarı azalmadı: ' + suSum1 + ' / ' + suSum0);
// nümunə layihə: eyni ölçülü parçalar bir lövhədə həmişə eyni istiqamətdə
{
  const S = Object.assign({}, S0), proj = E.sampleProject(S), cut = E.cutList(proj, S, false), ns = E.nestAll(cut, S), nm = E.nestAll(cut, S, { mode: 'max' });
  ns.forEach((n, i) => {
    ok(n.sheets.length <= nm[i].sheets.length, 'nümunə: lövhə sayı artdı ' + n.mat.name);
    if (!n.easy) return;
    n.sheets.forEach((s, si) => { const o = {}; s.placed.forEach(p => { const k = p.no; if (o[k] === undefined) o[k] = p.rot; ok(o[k] === p.rot, 'nümunə ' + n.mat.name + ' L' + (si + 1) + ' №' + p.no + ' fərqli istiqamətdə'); }); });
  });
}
console.log('  asan kəsim seçildi ' + easyWins + '/' + total + ', mişar ayarı ' + suSum0 + ' → ' + suSum1);
if (bad) { console.log('asan kəsim: ' + bad + ' problem (' + checks + ' yoxlama)'); process.exit(1); }
console.log('asan kəsim: problem yoxdur (' + checks + ' yoxlama)');
