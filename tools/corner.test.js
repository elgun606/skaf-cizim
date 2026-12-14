// L künc modulu: panellərin birləşməsi (A uzun / B uzun / CNC bütöv L), qapılar (qatlanan / ayrı), iç küncdə planka, sol / sağ künc
const E = require('../www/js/engine.js');
let bad = 0, checks = 0;
const ok = (c, m) => { checks++; if (!c) { bad++; if (bad < 30) console.log('■ künc modulu:', m); } };
const S = E.normSettings({});
const inter = (a, b) => a.x < b.x + b.sx - 0.6 && a.x + a.sx > b.x + 0.6 && a.y < b.y + b.sy - 0.6 && a.y + a.sy > b.y + 0.6 && a.z < b.z + b.sz - 0.6 && a.z + a.sz > b.z + 0.6;
// CNC L detalı: iki düzbucaq (künc kəsiyi çıxılır) — toqquşma və sahə hesabı üçün
const boxesOf = p => { const n = p.ops && p.ops.notches && p.ops.notches.find(q => !q.diag && /bütöv L/.test(p.name)); if (!n) return [p.box];
  const b = p.box, right = b.x > 0.5 || (b.x + b.sx) < 0;   // sağ küncdə güzgü — kəsik o biri tərəfdədir
  const dB = b.sx - n.du, dA = b.sz - n.dv;
  return [{ x: b.x, y: b.y, z: b.z, sx: b.sx, sy: b.sy, sz: dA }, right ? { x: b.x + b.sx - dB, y: b.y, z: b.z + dA, sx: dB, sy: b.sy, sz: b.sz - dA } : { x: b.x, y: b.y, z: b.z + dA, sx: dB, sy: b.sy, sz: b.sz - dA }]; };
const kinds = ['cornerBase', 'cornerWall', 'corner'];
kinds.forEach(kind => ['left', 'right'].forEach(side => ['A', 'B', 'cnc'].forEach(joint => [true, false].forEach(fold => [0, 70].forEach(cplank => [0, 450].forEach(D2 => {
  const tag = kind + ' ' + side + ' ' + joint + (fold ? ' qatlanan' : ' ayrı') + ' planka ' + cplank + ' D2 ' + D2;
  let c = E.newCabinet(kind, S); c.corner = Object.assign({}, c.corner, { side, joint, fold, cplank, D2: kind === 'corner' ? D2 : 0, rod: 'none', shelves: 2 }); c.doors = Object.assign({}, c.doors, { type: 'hinged' });
  c = E.normCabinet(c, S); ok(c.corner.joint === joint && c.corner.fold === fold && c.corner.cplank === cplank, tag + ': ayar saxlanmadı');
  const b = E.build(c, S), body = b.parts.filter(p => p.mat === 'body'), W = b.W, W2 = b.corner.W2, t = b.t;
  // 1) korpus detalları bir-birinə girmir (CNC L — iki düzbucaq kimi)
  for (let i = 0; i < body.length; i++) for (let j = i + 1; j < body.length; j++) { const A = boxesOf(body[i]), B = boxesOf(body[j]); if (A.some(a => B.some(q => inter(a, q)))) ok(false, tag + ': ' + body[i].name + ' ilə ' + body[j].name + ' bir-birinə girir'); }
  // 2) alt / üst panel L sahəsini tam örtür, birləşmə qaydası düzgündür
  ['Alt panel', 'Üst panel', 'Rəf'].forEach(nm => {
    const ps = body.filter(p => p.name.startsWith(nm)); if (!ps.length) { ok(nm === 'Rəf', tag + ': ' + nm + ' yoxdur'); return; }
    const ys = [...new Set(ps.map(p => Math.round(p.box.y)))];
    ys.forEach(y => { const lv = ps.filter(p => Math.round(p.box.y) === y), area = lv.reduce((a, p) => a + boxesOf(p).reduce((s, q) => s + q.sx * q.sz, 0), 0);
      const dA = nm === 'Rəf' ? b.D - S.shelfSetback : b.D, dB = nm === 'Rəf' ? (b.corner.D2 || b.D) - S.shelfSetback : (b.corner.D2 || b.D), want = (W - t) * dA + dB * (W2 - t - dA);
      ok(Math.abs(area - want) < 2000, tag + ': ' + nm + ' sahəsi ' + Math.round(area) + ' ≠ ' + Math.round(want));
      if (joint === 'cnc') ok(lv.length === 1 && /bütöv L/.test(lv[0].name) && lv[0].ops.notches.length === 1, tag + ': ' + nm + ' bir parça L deyil');
      else { ok(lv.length === 2, tag + ': ' + nm + ' iki parça deyil'); const long = lv.find(p => p.name.includes(joint === 'A' ? '(A qanadı)' : '(B qanadı)')); ok(long && Math.abs(long.L - (joint === 'A' ? W - t : W2 - t)) < 1, tag + ': ' + nm + ' — ' + joint + ' qanadı tam uzunluqda deyil'); }
    });
  });
  if (joint === 'cnc') { ok(b.hw.cncArea > 0, tag + ': CNC işi hesaba düşmür'); const cut = E.cutList({ cabinets: [c] }, S); ok(JSON.stringify(cut).includes('L-forma, bir parça'), tag + ': kəsim siyahısında CNC qeydi yoxdur'); }
  // 3) qapılar və planka
  const doors = b.parts.filter(p => p.group === 'door'), pl = b.parts.filter(p => /Künc planka/.test(p.name)), front = doors.concat(pl);
  ok(fold ? pl.length === 0 && doors.length === 2 : (cplank > 0 ? pl.length === 2 : pl.length === 0), tag + ': planka sayı ' + pl.length);
  if (fold) ok(doors.filter(d => d.handle).length === 1 && b.hw.hingesFold > 0, tag + ': qatlanan qapıda bir tutacaq / künc petləsi yoxdur');
  else ok(b.hw.hingesFold === 0 && doors.every(d => d.handle || d.fold), tag + ': ayrı qapılarda künc petləsi / tutacaqsız qapı');
  for (let i = 0; i < front.length; i++) for (let j = i + 1; j < front.length; j++) if (inter(front[i].box, front[j].box)) ok(false, tag + ': ' + front[i].name + ' ilə ' + front[j].name + ' üst-üstə');
  front.forEach(d => ok(body.every(p => boxesOf(p).every(q => !inter(q, d.box))), tag + ': ' + d.name + ' korpusa girir'));
  // fasad xətti: hər qanadda qapılar + planka qanadın bütün önünü örtür
  const Dd = b.D, D2d = b.corner.D2 || b.D, runA = W - D2d, runB = W2 - Dd - b.tf - 1;
  const sumA = front.filter(p => /A qanadı/.test(p.name)).reduce((a, p) => a + p.dim.w, 0), sumB = front.filter(p => /B qanadı/.test(p.name)).reduce((a, p) => a + p.dim.w, 0);
  ok(Math.abs(sumA - runA) < 10 && Math.abs(sumB - runB) < 10, tag + ': fasad qanadı örtmür A ' + Math.round(sumA) + '/' + Math.round(runA) + ' B ' + Math.round(sumB) + '/' + Math.round(runB));
}))))));
// köhnə layihə: joint yoxdur → A uzun (əvvəlki kimi)
{ const c = E.normCabinet(E.newCabinet('cornerBase', S), S); ok(c.corner.joint === 'A' && c.corner.cplank === 0, 'köhnə künc modulu dəyişdi'); }
if (bad) { console.log('künc modulu: ' + bad + ' problem (' + checks + ' yoxlama)'); process.exit(1); }
console.log('künc modulu: problem yoxdur (' + checks + ' yoxlama)');
