// Mətbəx dekoru: tac (düz / karniz / tavana qədər), alt işıq plankası, yan dekor panellər; küncdə yarıq və dəzgah çıxıntısı
const E = require('../www/js/engine.js');
let bad = 0, checks = 0;
const ok = (c, m) => { checks++; if (!c) { bad++; if (bad < 30) console.log('■ mətbəx dekoru:', m); } };
const S = E.normSettings({});
const seg2 = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
[[3600, 3000, 'line', [0]], [3600, 3000, 'L', [0, 1]], [4200, 3200, 'U', [0, 1, 2]], [2400, 2400, 'L', [0, 1]], [5200, 3000, 'line', [0]]].forEach(([A, B, sh, walls]) => ['flat', 'karniz', 'ceil'].forEach(tt => [0, 20].forEach(over => {
  const tag = sh + ' ' + A + '×' + B + ' ' + tt + ' çıxıntı ' + over;
  let p = E.normProject({ cabinets: [], plan: E.kitchenRoom(A, B, 2700) }, S);
  const r = E.kitchenApply(p, S, { shape: sh, walls, extra: { tac: true, tacType: tt, tacH: 80, light: true } }); if (!r.ok && r.ok !== undefined) { ok(false, tag + ': mətbəx qurulmadı'); return; }
  p = E.normProject(r.project, S); ok(p.ktac && p.ktac.type === tt && p.klight, tag + ': tac / işıq ayarı layihəyə yazılmadı');
  p.ktac.over = over;
  const K = E.kitchenStrips(p, S, 'tac'), L = E.kitchenStrips(p, S, 'light');
  ok(K && K.pieces.length > 0, tag + ': tac hissəsi yoxdur'); ok(L && L.pieces.length > 0, tag + ': işıq plankası yoxdur'); if (!K || !L) return;
  ok(K.pieces.every(q => q.y + q.h <= 2700 + 0.5), tag + ': tac tavandan çıxır');
  if (tt === 'ceil') ok(K.pieces.every(q => q.kind !== 'front' || Math.abs(q.y + q.h - 2697) < 1), tag + ': tavana qədər tac tavana çatmır');
  ok(K.pieces.every(q => q.len >= 20 && q.len <= 2800), tag + ': hissə uzunluğu səhv ' + K.pieces.map(q => q.len));
  ok(K.pieces.every(q => Math.abs(seg2(q.a, q.b) - q.len) < 1.5), tag + ': hissənin yeri ölçüsünə uyğun deyil');
  ok(K.pieces.every(q => [q.a, q.b].every(([x, z]) => x >= -60 && x <= A + 60 && z >= -60 && z <= B + 60)), tag + ': tac otaqdan kənardadır');
  if (tt === 'karniz') ok(K.pieces.some(q => q.kind === 'cap'), tag + ': karnizin qapağı yoxdur'); else ok(!K.pieces.some(q => q.kind === 'cap'), tag + ': düz tacda qapaq olmamalıdır');
  ok(L.pieces.every(q => Math.abs(q.y + q.h - L.T) < 0.5 && L.T > 1200), tag + ': işıq plankası üst modulların altında deyil');
  // ön hissələr bir-birinə girmir (eyni divarda)
  const fr = K.pieces.filter(q => q.kind === 'front');
  fr.forEach((q, i) => fr.slice(i + 1).forEach(w => { if (q.wi !== w.wi || Math.abs(q.a[0] - q.b[0]) < 1 !== (Math.abs(w.a[0] - w.b[0]) < 1)) return;
    const ax = Math.abs(q.a[0] - q.b[0]) < 1 ? 1 : 0, lo = Math.max(Math.min(q.a[ax], q.b[ax]), Math.min(w.a[ax], w.b[ax])), hi = Math.min(Math.max(q.a[ax], q.b[ax]), Math.max(w.a[ax], w.b[ax]));
    if (Math.abs(q.a[1 - ax] - w.a[1 - ax]) < q.t) ok(hi - lo < 1, tag + ': tac hissələri üst-üstə düşür'); }));
  // kəsim siyahısında
  const cl = JSON.stringify(E.cutList(p, S)); ok(/Tac \(mətbəx\)/.test(cl) && /İşıq plankası/.test(cl), tag + ': tac / işıq plankası kəsimə düşmədi');
  if (tt === 'karniz') ok(/Tac qapağı/.test(cl), tag + ': karniz qapağı kəsimə düşmədi');
  // açıq yanlar
  const os = E.kitOpenSides(p, S); ok(Array.isArray(os), tag + ': açıq yan siyahısı');
  os.forEach(o => ok(['l', 'r'].includes(o.side) && p.cabinets[o.i], tag + ': açıq yan səhv'));
})));
// yan dekor açanda: tac paneli də örtür, yan siyahıda «var» görünür
{ let p = E.normProject(E.kitchenApply(E.normProject({ cabinets: [], plan: E.kitchenRoom(4200, 3000, 2700) }, S), S, { shape: 'line', walls: [0], runs: [3000], extra: { tac: true } }).project, S);
  const os = E.kitOpenSides(p, S); ok(os.length > 0, 'qısa sırada açıq yan tapılmadı');
  os.forEach(o => { const c = p.cabinets[o.i]; c.sidePanel = c.sidePanel === (o.side === 'l' ? 'r' : 'l') ? 'both' : o.side; });
  ok(E.kitOpenSides(p, S).every(o => o.on), 'yan panel qoyulandan sonra «var» görünmür'); }
// künc modulu: ayrı qapılarda yarıq bağlanır (dar bağlayıcı planka), dəzgah qonşularla bir xəttdə
{ let p = E.normProject({ cabinets: [], plan: E.kitchenRoom(3600, 3000, 2700) }, S); p = E.kitchenApply(p, S, { shape: 'L', walls: [0, 1] }).project;
  const c = p.cabinets.find(q => q.kind === 'cornerBase'), b = E.build(c, S);
  if (!c.corner.fold) ok(b.parts.filter(q => /Künc bağlayıcı planka/.test(q.name)).length === 2, 'künc yarığı bağlanmadı');
  const W = E.worktopPlan(p, S); ok(W && W.pieces.every(q => q.D === W.pieces[0].D), 'dəzgahın dərinliyi küncdə fərqlidir: ' + W.pieces.map(q => q.D));
  const nb = p.cabinets.find(q => q.kind === 'base'), bb = E.build(nb, S); ok(Math.abs(bb.worktop.D - (bb.Dtot + nb.worktop.over)) < 0.6, 'alt modulun səthi qapıdan ' + nb.worktop.over + ' mm çıxmır');
  const wl = b.worktopL; ok(wl && Math.abs(wl.boxes[0].sz - (c.D + c.worktop.over)) < 0.6, 'künc modulunun səthi qonşulardan fərqlidir'); }
console.log('mətbəx dekoru: ' + (bad ? bad + ' problem' : 'problem yoxdur') + ' (' + checks + ' yoxlama)');
process.exit(bad ? 1 : 0);
