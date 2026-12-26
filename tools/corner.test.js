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
// petlə plankası rəfə girir — yalnız rəfdə onun üçün kəsik varsa
const cutFor = (sh, bd) => bd.hingeBoard && sh.ops && sh.ops.rcuts && sh.ops.rcuts.some(c => c.why === 'petlə plankası' && Math.abs(Math.min(c.u1 - c.u0, c.v1 - c.v0) - 2 - Math.min(bd.box.sx, bd.box.sz)) < 1);
const kinds = ['cornerBase', 'cornerWall', 'corner'];
const HS = [['', ''], ['c', 'o'], ['o', 'c'], ['co', 'oc'], ['oo', 'cc']];
kinds.forEach(kind => ['left', 'right'].forEach(side => ['A', 'B', 'cnc'].forEach(joint => [true, false].forEach(fold => [0, 70].forEach(cplank => [0, 450].forEach(D2 => (fold ? HS.slice(0, 1) : HS).forEach(([hA, hB]) => {
  const tag = kind + ' ' + side + ' ' + joint + (fold ? ' qatlanan' : ' ayrı') + ' planka ' + cplank + ' D2 ' + D2 + ' petlə ' + (hA || '-') + '/' + (hB || '-');
  let c = E.newCabinet(kind, S); c.corner = Object.assign({}, c.corner, { side, joint, fold, cplank, D2: kind === 'corner' ? D2 : 0, rod: 'none', shelves: 2, hA, hB, dA: hA.length > 1 ? 2 : -1, dB: hB.length > 1 ? 2 : -1 }); c.doors = Object.assign({}, c.doors, { type: 'hinged' });
  c = E.normCabinet(c, S); ok(c.corner.joint === joint && c.corner.fold === fold && c.corner.cplank === cplank, tag + ': ayar saxlanmadı');
  const b = E.build(c, S), body = b.parts.filter(p => p.mat === 'body'), W = b.W, W2 = b.corner.W2, t = b.t;
  // 1) korpus detalları bir-birinə girmir (CNC L — iki düzbucaq kimi)
  for (let i = 0; i < body.length; i++) for (let j = i + 1; j < body.length; j++) { const A = boxesOf(body[i]), B = boxesOf(body[j]); if (A.some(a => B.some(q => inter(a, q))) && !cutFor(body[i], body[j]) && !cutFor(body[j], body[i])) ok(false, tag + ': ' + body[i].name + ' ilə ' + body[j].name + ' bir-birinə girir'); }
  // 2) alt / üst panel L sahəsini tam örtür, birləşmə qaydası düzgündür
  ['Alt panel', 'Üst panel', 'Rəf'].forEach(nm => {
    if (nm === 'Üst panel' && c.top === 'rails') { ok(body.filter(p => p.name.startsWith('Üst planka')).reduce((n, p) => n + (p.qty || 1), 0) >= 4, tag + ': hər qanadda 2 üst planka yoxdur'); return; } const ps = body.filter(p => p.name.startsWith(nm)); if (!ps.length) { ok(nm === 'Rəf', tag + ': ' + nm + ' yoxdur'); return; }
    const ys = [...new Set(ps.map(p => Math.round(p.box.y)))];
    ys.forEach(y => { const lv = ps.filter(p => Math.round(p.box.y) === y), area = lv.reduce((a, p) => a + boxesOf(p).reduce((s, q) => s + q.sx * q.sz, 0), 0);
      const dA = nm === 'Rəf' ? b.D - S.shelfSetback : b.D, dB = nm === 'Rəf' ? (b.corner.D2 || b.D) - S.shelfSetback : (b.corner.D2 || b.D), want = (W - t) * dA + dB * (W2 - t - dA);
      const cutA = lv.reduce((a, p) => a + ((p.ops && p.ops.rcuts) || []).length, 0) * 20 * 100;
      ok(Math.abs(area - want) < 2000 + cutA, tag + ': ' + nm + ' sahəsi ' + Math.round(area) + ' ≠ ' + Math.round(want));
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
  const CL = fold || cplank > 0 ? 0 : b.tf + 3, Dd = b.D, D2d = b.corner.D2 || b.D, runA = W - D2d - CL, runB = W2 - Dd - (CL ? 0 : b.tf + 1) - CL;   // plankasız: künc dirəyi arxada, qapılar bir-birinin üzünə ~3 mm qalana qədər gedir
  if (CL) { ok(b.parts.filter(p => /^Künc dirəyi/.test(p.name)).length === 1, tag + ': künc dirəyi yoxdur'); const L = doors.filter(d => d.wingIdx === 0 && d.hside === 'o');   // hər qapı tək, sonra o biri: heç bir bucaqda o birinə və dirəyə dəymir
    const post = b.parts.find(p => /^Künc dirəyi/.test(p.name)), poly = (cx, cz, w, t, r) => [[-w / 2, -t / 2], [w / 2, -t / 2], [w / 2, t / 2], [-w / 2, t / 2]].map(([x, z]) => [cx + x * Math.cos(r) + z * Math.sin(r), cz - x * Math.sin(r) + z * Math.cos(r)]), at = (d, a) => { const s = d.hinge === 'L' ? -1 : 1, hx = s * d.dim.w / 2, hz = -d.dim.d / 2, r = d.rot + s * a, H = [d.c.x + hx * Math.cos(d.rot) + hz * Math.sin(d.rot), d.c.z - hx * Math.sin(d.rot) + hz * Math.cos(d.rot)]; return poly(H[0] - hx * Math.cos(r) - hz * Math.sin(r), H[1] + hx * Math.sin(r) - hz * Math.cos(r), d.dim.w, d.dim.d, r); };
    const sep = (P, Q) => [P, Q].some(R => R.some((p, i) => { const q = R[(i + 1) % 4], n = [q[1] - p[1], p[0] - q[0]], pr = Z => Z.map(z => z[0] * n[0] + z[1] * n[1]), A = pr(P), B = pr(Q); return Math.max(...A) <= Math.min(...B) + 1 || Math.max(...B) <= Math.min(...A) + 1; }));
    const PP = poly(post.c.x, post.c.z, post.dim.w, post.dim.d, post.rot), AN = [0, 0.05, 0.1, 0.2, 0.4, 0.8, 1.2, 1.57]; L.forEach(d => ok(AN.every(a => sep(at(d, a), PP)), tag + ': ' + d.name + ' dirəyə dəyir')); if (L.length === 2) ok(AN.every(a => AN.every(z => (a > 0 && a < 1.5 && z > 0) || (z > 0 && z < 1.5 && a > 0) || sep(at(L[0], a), at(L[1], z)))), tag + ': qapılar açılanda dəyir'); }
  const sumA = front.filter(p => /A qanadı/.test(p.name)).reduce((a, p) => a + p.dim.w, 0), sumB = front.filter(p => /B qanadı/.test(p.name)).reduce((a, p) => a + p.dim.w, 0);
  ok(Math.abs(sumA - runA) < 10 && Math.abs(sumB - runB) < 10, tag + ': fasad qanadı örtmür A ' + Math.round(sumA) + '/' + Math.round(runA) + ' B ' + Math.round(sumB) + '/' + Math.round(runB));
  // ayrı qapılar: künc ucu o biri qapının üzündən ≥ 2 mm kənarda (hansı açılsa dəyməsin); seçilmiş petlə tərəfi; petlə yan panelə düşmürsə — planka
  if (!fold) {
    const mx = q => side === 'right' ? Object.assign({}, q, { x: W - q.x - q.sx }) : q;
    const dA = doors.filter(d => d.wing === 'A'), dB = doors.filter(d => d.wing === 'B');
    if (cplank === 0) { const bFace = Math.max(...dB.map(d => mx(d.box).x + d.box.sx)), aFace = Math.max(...dA.map(d => d.box.z + d.box.sz));
      ok(Math.min(...dA.map(d => mx(d.box).x)) >= bFace + 2 - 0.01 && Math.min(...dB.map(d => d.box.z)) >= aFace + 2 - 0.01, tag + ': küncdə qapılar arasında 2 mm aralıq yoxdur'); }
    [[dA, hA, 'A'], [dB, hB, 'B']].forEach(([ds, hs, w]) => ds.forEach(d => { const want = hs[d.wingIdx];
      if (want) ok(d.hside === want, tag + ': ' + w + d.wingIdx + ' petlə tərəfi ' + d.hside + ' ≠ ' + want);
      const hl = side === 'right' ? (d.hingeLoc === 'L' ? 'R' : 'L') : d.hingeLoc; ok((w === 'A' ? (hl === 'L') : (hl === 'R')) === (d.hside === 'c'), tag + ': ' + w + d.wingIdx + ' hingeLoc səhvdir');
      const bx = mx(d.box), atPanel = d.hside === 'o' && d.wingIdx === ds.length - 1;
      const edge = w === 'A' ? (d.hside === 'c' ? bx.x : bx.x + bx.sx) : (d.hside === 'c' ? bx.z : bx.z + bx.sz);
      const bd = b.parts.filter(p => p.hingeBoard && p.name.includes(w + ' qanadı')).map(p => mx(p.box)).find(q => w === 'A' ? q.x - 3 < edge && edge < q.x + q.sx + 3 : q.z - 3 < edge && edge < q.z + q.sz + 3);
      ok(atPanel ? !bd : !!bd, tag + ': ' + w + d.wingIdx + (atPanel ? ' yan paneldə olsa da planka var' : ' petlə tərəfində planka yoxdur'));
      if (bd) ok((w === 'A' ? bd.sz : bd.sx) === 100 && (w === 'A' ? bd.x > (b.corner.D2 || b.D) : bd.z > b.D), tag + ': planka ölçüsü / yeri');
    }));
    // rəflərdə planka yerinə kəsik var, kontur qapalıdır
    body.filter(p => /^Rəf/.test(p.name) && p.ops && p.ops.rcuts).forEach(p => { const o = E.partOutline(p.L, p.Wd, p.ops); ok(o.length >= 4 + 4 * p.ops.rcuts.length, tag + ': rəf konturunda kəsik yoxdur'); });
  }
})))))));
// köhnə layihə: joint yoxdur → A uzun (əvvəlki kimi)
{ const c = E.normCabinet(E.newCabinet('cornerBase', S), S); ok(c.corner.joint === 'A' && c.corner.cplank === 0, 'köhnə künc modulu dəyişdi'); }
if (bad) { console.log('künc modulu: ' + bad + ' problem (' + checks + ' yoxlama)'); process.exit(1); }
console.log('künc modulu: problem yoxdur (' + checks + ' yoxlama)');
