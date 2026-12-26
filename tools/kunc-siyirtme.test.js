// Künc modulunda siyirtmə: V-fasad (tutacaq hər iki tərəfdə) və bir qanadda adi siyirtmə + o biri qanadda qapı
const E = require('../www/js/engine.js'), S = E.normSettings({}); let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; if (bad < 25) console.log('■ künc siyirtmə:', m); } };
const inter = (a, b) => ['x', 'y', 'z'].every(k => a[k] < b[k] + b['s' + k] - 0.6 && a[k] + a['s' + k] > b[k] + 0.6);
['left', 'right'].forEach(side => ['A', 'B'].forEach(dw => [817, 900, 1100].forEach(W => [2, 3, 4].forEach(mn => [0, 70].forEach(cplank => ['sep', 'fold'].forEach(dmode => ['A', 'B', 'cnc'].forEach(joint => {
  const c0 = E.newCabinet('cornerBase', S); Object.assign(c0, { W }); c0.corner = Object.assign({}, c0.corner, { W2: W, side, joint, dmode, cplank, shelves: 1, mech: 'drw' + dw, mn }); const c = E.normCabinet(c0, S), T = [side, dw, W, mn, cplank, dmode, joint].join(' '), b = E.build(c, S), P = b.parts;
  if (W < 900 && b.warn.some(w => w.startsWith('Adi siyirtmə'))) { ok(!P.some(p => p.dr), T + ' sığmır, amma siyirtmə var'); return; }
  const fr = P.filter(p => p.cfr), bx = P.filter(p => p.group === 'box'), dr = P.filter(p => p.group === 'door'), st = P.filter(p => !p.dr && p.mat !== 'back');
  ok(fr.length === mn && fr.every(p => p.handle && p.handle.fits !== undefined), T + ' ön / tutacaq ' + fr.length); ok(dr.length >= 1 && dr.every(d => d.wing !== dw), T + ' qapı o biri qanadda deyil'); ok(bx.length === mn * 5, T + ' qutu detalı ' + bx.length);
  ok(Object.values(b.hw.slides).reduce((a, q) => a + q, 0) === mn, T + ' rels'); ok(b.hw.hingesFold === 0, T + ' qatlanan petlə qalıb');
  // bağlı və çıxan halda heç bir detala dəymir (tutacaqlar daxil: qonşu qanadın önündən 35 mm)
  const vis = st.filter(p => p.box);
  P.filter(p => p.dr).forEach(p => [0, 60, 200, 400].forEach(e => { const q = Object.assign({}, p.box); q.x += p.dirv[0] * e; q.z += p.dirv[1] * e; vis.forEach(o => { if (/bütöv L|^(Alt|Üst) panel|^Üst planka/.test(o.name) && o.box.sy <= 20 && (o.box.y + o.box.sy <= q.y + 0.6 || o.box.y >= q.y + q.sy - 0.6)) return; if (/bütöv L/.test(o.name) && p.cfr) return; ok(!inter(q, o.box), T + ' ' + p.name + ' +' + e + ' ↔ ' + o.name); }); if (p.cfr && e) dr.forEach(d => { const g = Object.assign({}, d.box); if (dw === 'A') { g.x -= 35; g.sx += 70; } else g.sz += 35; ok(!inter(q, g), T + ' siyirtmə qapının tutacağına dəyir'); }); }));
  for (let i = 0; i < vis.length; i++) for (let j = i + 1; j < vis.length; j++) if (!/bütöv L/.test(vis[i].name + vis[j].name) && !((vis[i].ops || {}).rcuts || (vis[j].ops || {}).rcuts)) ok(!inter(vis[i].box, vis[j].box), T + ' ' + vis[i].name + ' ↔ ' + vis[j].name);
})))))));
[['both', 2], ['A', 1], ['B', 1]].forEach(([dh, q]) => { const c = E.newCabinet('cornerBase', S); c.corner.mech = 'drw'; c.corner.mn = 3; if (dh !== 'both') c.corner.dh = dh; const b = E.build(E.normCabinet(c, S), S), H = b.parts.filter(p => p.dr && p.handle); ok(H.length === 3 * q, 'V tutacaq ' + dh + ' ' + H.length); ok(b.hw.handles === 3 * q, 'V tutacaq sayı'); });
console.log(bad ? 'künc siyirtmə: ' + bad + ' problem' : 'künc siyirtmə: problem yoxdur (' + n + ' yoxlama)'); process.exit(bad ? 1 : 0);
