// boyalı / membran fasad və alüminium profilli şüşə qapı: kənara PVC vurulmur — kəsim ölçüsü hazır ölçüdür, metrajda sayılmır
const E = require('../www/js/engine.js'), S = E.normSettings({}), bad = [], ok = (c, m) => { if (!c) { bad.push(m); console.log('■', m); } }; let n = 0, lam = 0;
const cutOf = (k, f, S2, mod) => { const T = S2 || S; if (E.tplEnsure) E.tplEnsure(T, k); const c = E.newCabinet(k, T, '', true); if (f) { if (E.ensureDecor) E.ensureDecor(T, f); c.facade = f; } if (mod) mod(c); return E.cutList({ cabinets: [E.normCabinet(c, T)] }, T); };
const fronts = (cut, id) => cut.groups.filter(g => g.mat.id === id).flatMap(g => g.rows).filter(r => /qapı|fasad/i.test(r.name));
const KS = E.PRESET_GROUPS.filter(g => g.id !== 'custom').flatMap(g => g.kinds).filter(k => E.PRESETS[k] && !['cad', 'free', 'blank'].includes(k));
// hər modul növü, hər MDF fasad: heç bir detaldan çıxılmır, kromka yoxdur
KS.forEach((k, i) => { const f = ['mdf-paint', 'mdf-membran', 'mdf-membran-ceviz'][i % 3], cut = cutOf(k, f), R = cut.groups.filter(g => E.pvcOff(g.mat)).flatMap(g => g.rows); n += R.length;
  R.forEach(r => ok(r.cL === r.L && r.cW === r.W && !E.rowEdges(r).some(Boolean), k + ' ' + f + ' ' + r.name + ': ' + r.L + '×' + r.W + ' → ' + r.cL + '×' + r.cW)); });
// laminat fasad əvvəlki kimi: 1 mm hər tərəfdən
for (const k of ['hinged', 'base', 'baseDrawers', 'wall', 'tall']) fronts(cutOf(k, 'ldsp-white'), 'ldsp-white').forEach(r => { lam++; ok(r.cL === r.L - 2 && r.cW === r.W - 2, k + ' laminat ' + r.L + '×' + r.W + ' → ' + r.cL + '×' + r.cW); });
// alüminium profil + şüşə: sifariş qapının tam ölçüsündədir
{ const a = cutOf('wall', 'ldsp-white', null, c => { c.kglass = 'alu'; }).orders.filter(o => o.kind === 'alu'), d = fronts(cutOf('wall', 'mdf-membran'), 'mdf-membran')[0]; ok(a.length && a.every(o => o.h === d.L && o.w === d.W), 'şüşə qapı ölçüsü'); }
// material seçimi və ad: istifadəçinin öz materialı
{ const M = o => Object.assign({ id: 'x1', name: 'LDSP x', t: 18, L: 2800, W: 2070, price: 0, m2: 0, color: '#ffffff', grain: false }, o), T = o => E.normSettings({ materials: E.normSettings({}).materials.concat([M(o)]) }), diff = o => { const r = fronts(cutOf('base', 'x1', T(o)), 'x1')[0]; return r.L - r.cL; };
  ok(diff({}) === 2, 'adi material'); ok(diff({ name: 'Membran bej' }) === 0 && diff({ name: 'Boyalı fasad' }) === 0, 'adına görə'); ok(diff({ pvc: 'no' }) === 0, 'seçim: vurulmur'); ok(diff({ name: 'Membran bej', pvc: 'yes' }) === 2, 'seçim: vurulur');
  ok(diff({ name: 'Akril parlaq' }) === 2, 'akril: kənarına PVC vurulur'); }
// metraj: membran fasadda 1 mm kromka sayılmır; detalda əllə seçilən kromka qalır
ok(!cutOf('base', 'mdf-membran').edges[1] && cutOf('base', 'ldsp-white').edges[1] > 0, 'metraj');
{ const c = E.normCabinet(Object.assign(E.newCabinet('base', S, '', true), { facade: 'mdf-membran' }), S), key = E.build(c, S).parts.find(p => p.group === 'door').key; c.mods = { [key]: { edges: [1, 1, 1, 1] } };
  const r = fronts(E.cutList({ cabinets: [E.normCabinet(c, S)] }, S), 'mdf-membran')[0]; ok(r.cL === r.L - 2, 'əl ilə seçim itdi'); }
ok(n > 300 && lam > 5, 'az yoxlandı ' + n + ' ' + lam);
console.log(bad.length ? '✗ ' + bad.length + ' problem' : '✓ PVC vurulmayan fasadlar OK (' + n + ' detal)'); process.exit(bad.length ? 1 : 0);
