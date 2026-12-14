// Kolon / boru: mətbəxdə modul, səth (stoleşnitsa) və hesab; adi şkafda detallar kolonun içinə girmir
const E = require('../www/js/engine.js');
let bad = 0, checks = 0;
const ok = (c, m, x) => { checks++; if (!c) { bad++; if (bad < 30) console.log('■ kolon:', m, x !== undefined ? JSON.stringify(x).slice(0, 300) : ''); } };
const S = E.normSettings({});
// detal kolonun (divardan d dərinlikdə, x0..x1) içinə girirmi — kəsikləri nəzərə alaraq
const inside = (p, x0, x1, zFar, z0) => { const b = p.box; if (b.x >= x1 - 0.5 || b.x + b.sx <= x0 + 0.5 || b.z >= zFar - 0.5 || b.z + b.sz <= z0 + 0.5) return false;
  const o = p.ops || {}, ax = E.partAxes(p);
  if ((o.holes || []).some(h => h.pipe && b.x + h.u - h.d / 2 <= x0 + 6 && b.x + h.u + h.d / 2 >= x1 - 6 && h.v - h.d / 2 >= 0 && h.v + h.d / 2 <= b.sz)) return false;   // boru deşikdən keçir
  if (ax.uAx === 'x' && ax.vAx === 'z') { const cov = (o.cuts || []).some(c => b.x + c.u0 <= x0 + 1 && b.x + c.u1 >= x1 - 1 && b.z + c.d >= zFar - 1) || (o.notches || []).some(n => n.dv >= zFar - b.z - 1 && ((n.c === 2 && b.x + n.du >= Math.min(x1, b.x + b.sx) - 1) || (n.c === 3 && b.x + b.sx - n.du <= Math.max(x0, b.x) + 1))); return !cov; }
  return true; };
[['column', 200, 400], ['column', 120, 300], ['pipe', 80, 110], ['column', 450, 400]].forEach(([t, D, W]) => [600, 1500, 2600].forEach(x => {
  const tag = t + ' D' + D + ' x' + x;
  let plan = E.kitchenRoom(3600, 3000, 2700); plan.objs = [{ id: 'k1', t, w: 0, x, W, D, y: 0, H: 0 }]; plan = E.normPlan(plan);
  const r = E.kitchenApply(E.normProject({ cabinets: [], plan }, S), S, { shape: 'line', walls: [0] }); ok(r.project, tag + ': mətbəx qurulmadı'); if (!r.project) return;
  const p = E.normProject(r.project, S), L = E.computePlanLayout(p, S), wtp = E.worktopPlan(p, S);
  const ox0 = x - 5, ox1 = x + W + 5;
  let cut = false;
  L.items.forEach(it => { if (it.wi !== 0) return; const c = p.cabinets[it.i], b = E.build(c, S); if (it.s + it.W <= x + 1 || it.s >= x + W - 1) return;
    if (c.elev > 0) return; cut = true;
    ok((c.obst || []).length > 0, tag + ': ' + c.name + ' kolonun üstündədir, amma maneə yoxdur');
    const zFar = -b.extB + (t === 'pipe' ? D + W / 2 : D + 5);
    const sx0 = it.s + (b.xl || 0); b.parts.filter(q => q.box && !/Arxa divar/.test(q.name) && q.group !== 'door' && !q.metal).forEach(q => ok(!inside(q, ox0 - sx0, ox1 - sx0, zFar - 1, -b.extB), tag + ': ' + c.name + ' / ' + q.name + ' kolonun içinə girir', q.box));
    ok(!b.warn.some(w => /demək olar bütün dərinlikdə/.test(w)), tag + ': nazik zolaq qaldı', b.warn.filter(w => /kolon|boru/.test(w)));
  });
  if (!wtp) return;
  const want = cut ? 1 : 0;
  ok(wtp.notches === want, tag + ': səthdə kəsik sayı ' + wtp.notches + ' ≠ ' + want);
  wtp.pieces.forEach(pc => (pc.notches || []).forEach(n => ok(n.x0 >= 0 && n.x0 + n.w <= pc.len + 0.5 && n.d > D && n.d < pc.D, tag + ': səth kəsiyi hissədən çıxır', [n, pc.len])));
  // səth kolonun içindən keçmir: kolonun x aralığına düşən hissədə kəsik var və ya səth yoxdur
  const runs = wtp.runs.filter(q => q.wi === 0), cover = runs.some(q => q.a < ox1 - 6 && q.a + q.len > ox0 + 6);
  if (cover) ok(runs.some(q => (q.notches || []).some(n => q.a + n.x0 <= Math.max(q.a, ox0) + 1 && q.a + n.x0 + n.w >= Math.min(q.a + q.len, ox1) - 1)), tag + ': səth kolonun üstündən kəsiksiz keçir');
  const cu = E.cutList(p, S, false), cs = E.costing(p, S, cu, E.nestAll(cu, S)), ln = cs.hwl.find(l => /^Səthdə kəsik \(kolon/.test(l.name)), lp = cs.hwl.find(l => /^Detalda kəsik/.test(l.name));
  ok(want ? ln && ln.q === wtp.notches : !ln, tag + ': hesabda kolon kəsiyi sətri səhv', ln);
  ok(cut ? lp && lp.q > 0 && lp.sum > 0 : true, tag + ': detallardakı kolon kəsikləri hesaba düşmədi', lp);
}));
// adi şkaf: kolonun yeri və dərinliyi müxtəlif — heç bir detal kolonun içinə girmir, arxa divar kəsilir
Object.keys(E.PRESETS).slice(0, 12).forEach(kind => [[0, 300, 150], [500, 400, 200], [-100, 300, 120]].forEach(([x, w, d]) => {
  const c0 = E.normCabinet(E.newCabinet(kind, S), S); if (E.isCornerKind(c0.kind) || E.isFreeKind(c0.kind)) return;
  const c = E.normCabinet(Object.assign(JSON.parse(JSON.stringify(c0)), { obst: [{ id: 'o', type: 'column', x, w, d }] }), S), b = E.build(c, S), tag = kind + ' kolon x' + x;
  const zFar = -b.extB + d + 5;
  const dr = b.parts.filter(q => /^Siyirmə (yanı|ön|dibi)/.test(q.name) && q.box.x < x + w + 5 && q.box.x + q.box.sx > x - 5 && q.box.z < zFar);
  ok(!dr.length || b.warn.some(w => /Siyirmə qutusu kolona dəyir/.test(w)), tag + ': siyirmə kolona dəyir, xəbərdarlıq yoxdur');
  b.parts.filter(q => q.box && !/Arxa divar|^Siyirmə (yanı|ön|dibi)/.test(q.name) && q.group !== 'door' && !q.kupe && !q.metal && q.box.z < zFar - 1).forEach(q => ok(!inside(q, x - 5, x + w + 5, zFar - 1, -b.extB), tag + ': ' + q.name + ' kolonun içinə girir', q.box));
  ok(!b.parts.some(q => /Arxa divar/.test(q.name) && q.box.x < x + w && q.box.x + q.box.sx > Math.max(0, x)), tag + ': arxa divar kolonun yerində qaldı');
}));
console.log('kolon: ' + (bad ? bad + ' problem' : 'problem yoxdur') + ' (' + checks + ' yoxlama)');
process.exit(bad ? 1 : 0);
