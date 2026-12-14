// Qapılar rejimi: qapı modeli (petlə tərəfi, zamok, profil, şüşə, rəng, xonçalar), yoxlama qaydaları və düzəlişlər
const E = require('../www/js/engine.js');
let bad = 0, checks = 0;
const ok = (c, m) => { checks++; if (!c) { bad++; if (bad < 30) console.log('■ qapılar:', m); } };
const S = E.normSettings({});
const doorsOf = c => E.build(E.normCabinet(c, S), S).parts.filter(p => p.group === 'door' && p.key);
const proj = cabs => E.normProject({ cabinets: cabs.map(c => E.normCabinet(c, S)) }, S);
// 1) hazır şkaf və mətbəxlərdə səhv olmamalıdır
['hinged', 'base', 'wall', 'wallHood', 'tall', 'sink', 'cornerBase', 'cornerWall'].forEach(k => {
  const L = E.doorCheck(proj([E.newCabinet(k, S)]), S);
  ok(L.length > 0, k + ': qapı tapılmadı');
  L.forEach(d => ok(d.lvl !== 'err', k + ' ' + d.w + '×' + d.h + ': hazır modulda səhv — ' + d.issues.map(i => i.msg).join('; ')));
});
let kp = E.normProject({ cabinets: [], plan: E.kitchenRoom(3600, 3000, 2700) }, S);
['line', 'L', 'U'].forEach(sh => { const r = E.kitchenApply(kp, S, { shape: sh, walls: sh === 'line' ? [0] : sh === 'L' ? [0, 1] : [0, 1, 2] });
  const L = E.doorCheck(r.project, S); ok(L.every(d => d.grp === 'kitchen'), sh + ': mətbəx qapısı mətbəx bölməsinə düşmədi');
  ok(L.every(d => !d.issues.some(i => /bir xəttdə deyil/.test(i.msg))), sh + ': hazır mətbəxdə qapılar bir xəttdə deyil');
  ok(new Set(L.map(d => d.zone)).size >= 2, sh + ': alt / üst ayrılmadı'); });
// 2) model: hər mod sınağı
const base = E.newCabinet('hinged', S), keys = doorsOf(base).map(p => p.key), k0 = keys[0];
const withMod = m => { const c = E.clone(base); c.mods = { [k0]: m }; return doorsOf(c).find(p => p.key === k0); };
['L', 'R'].forEach(hs => { const p = withMod({ hside: hs }); ok(p.hinge === hs && p.hinges.side === hs, 'petlə tərəfi ' + hs + ' tətbiq olunmadı'); });
E.LOCK_TYPES.forEach(([t]) => { const p = withMod({ lock: { t, y: 0 } }); ok(p.lock && p.lock.t === t, 'zamok ' + t + ' yoxdur');
  ok(p.lock.u > 0 && p.lock.u < p.box.sx && p.lock.v > 0 && p.lock.v < p.box.sy, 'zamok ' + t + ' qapıdan kənardadır');
  ok(Math.abs(p.lock.u - (p.hinge === 'L' ? p.box.sx - 22 : 22)) < 0.6, 'zamok sərbəst kənarda deyil');
  const hd = p.handle; if (hd && hd.v >= 0 && !hd.none) ok(Math.abs(p.lock.v - hd.v) >= (hd.orient === 'h' ? 20 : hd.len / 2) + 30, 'zamok ' + t + ' tutacağa dəyir'); });
E.GLASS_TYPES.forEach(([g]) => ['glass', 'alu'].forEach(st => { const p = withMod({ style: st, glass: g }); ok(p.glass === g && p.order && p.order.glass === g, 'şüşə ' + g + ' / ' + st); }));
E.PROF_COLORS.forEach(([pc]) => E.PROF_W.forEach(([w]) => { const p = withMod({ style: 'alu', prof: { c: pc, w } }); ok(p.prof && p.prof.c === pc && p.prof.w === w, 'profil ' + pc + ' ' + w);
  ok(Math.abs(p.order.gw - (p.box.sx - (w === 45 ? S.aluDeduct + 50 : S.aluDeduct))) < 0.6, 'profil ' + w + ': şüşə ölçüsü səhv'); }));
E.FAC_COLORS.forEach(([hx, nm]) => { const p = withMod({ col: hx }); ok(p.col === hx && p.colName === nm, 'rəng ' + nm); });
E.CNC.forEach(x => [[300, 400], [450, 700], [597, 2000]].forEach(([w, h]) => { const c = E.clone(base); c.mods = { [k0]: { style: 'cnc', cnc: { p: x.id, f: 0, s: 0, gold: true }, fw: w, fh: h } };
  const p = doorsOf(c).find(q => q.key === k0); if (!p.ops || !p.ops.cnc) { ok(false, 'xonça ' + x.id + ' ' + w + '×' + h + ' açılmadı'); return; }
  const P = E.cncPaths(p.ops.cnc, p.box.sx, p.box.sy); ok(P.length > 0, 'xonça ' + x.id + ': xətt yoxdur');
  P.forEach(pp => pp.pts.forEach(([u, v]) => ok(u >= -0.5 && u <= p.box.sx + 0.5 && v >= -0.5 && v <= p.box.sy + 0.5, 'xonça ' + x.id + ' qapıdan çıxır'))); }));
ok(E.CNC.length >= 25, 'xonça naxışları azdır: ' + E.CNC.length);
// 3) yoxlama qaydaları və düzəlişlər (app-dakı kimi)
const fix = (m, f) => { switch (f.t) { case 'resetSize': delete m.fw; delete m.fh; break; case 'hingeN': m.hingeN = f.n; delete m.hingePos; break; case 'hingeAuto': delete m.hingePos; break;
  case 'hingePos': m.hingePos = f.pos.slice(); m.hingeN = f.pos.length; break; case 'style': m.style = f.v; break; case 'profW': m.prof = Object.assign({ c: 'silver' }, m.prof, { w: f.v }); break;
  case 'lock': m.lock = Object.assign({ y: 0 }, m.lock, { t: f.v }); break; case 'lockAuto': m.lock.y = 0; break; case 'cncF': m.cnc = Object.assign({}, m.cnc, { f: f.v }); break; } };
const cases = [
  ['petlə azdır', { hingeN: 2 }, /Petlə azdır/, 'err'],
  ['petlələr yaxın', { hingePos: [50, 90, 300, 1800] }, /çox yaxındır/, 'err'],
  ['şüşədə Ø19', { style: 'glass', lock: { t: 'cam', y: 0 } }, /Ø19/, 'err'],
  ['zamok tutacağa dəyir', null, /tutacağa dəyir/, 'err'],
  ['taxtada şüşə kilidi', { lock: { t: 'glass', y: 0 } }, /Şüşə qapı kilidi/, 'warn'],
  ['xonça sığmır', { style: 'cnc', cnc: { p: 'classic', f: 250, s: 0 } }, /sığmadı/, 'warn'],
];
cases.forEach(([nm, m, re, lvl]) => {
  const c = E.clone(base);
  if (!m) { const p = doorsOf(base).find(q => q.key === k0); m = { lock: { t: 'cam', y: p.handle.v } }; }
  c.mods = { [k0]: E.clone(m) };
  let d = E.doorCheck(proj([c]), S).find(q => q.key === k0);
  const is = d.issues.find(i => re.test(i.msg)); ok(is && is.lvl === lvl, nm + ': qayda işləmədi — ' + d.issues.map(i => i.msg).join('; '));
  // düzəliş
  for (let r = 0; r < 3 && d.issues.some(i => i.fix && i.lvl !== 'info'); r++) { const mm = c.mods[k0]; d.issues.filter(i => i.fix && i.lvl !== 'info').forEach(i => fix(mm, i.fix)); d = E.doorCheck(proj([c]), S).find(q => q.key === k0); }
  ok(!d.issues.some(i => re.test(i.msg) && i.lvl !== 'info'), nm + ': düzəlişdən sonra da qalır');
});
// rəf petləyə düşür → hingePos düzəlişi
{ const c = E.clone(base); const b = E.build(E.normCabinet(c, S), S), p = b.parts.find(q => q.key === k0), sh = b.parts.find(q => q.name === 'Rəf' && q.sec === p.sec);
  if (sh) { const v = sh.box.y - p.box.y + sh.box.sy / 2, hp = [100, v, p.box.sy - 100].sort((a, z) => a - z); c.mods = { [k0]: { hingePos: hp, hingeN: 3 } };
    const sb = E.build(E.normCabinet(c, S), S).parts.find(q => q.name === 'Rəf' && q.sec === p.sec && Math.abs(q.box.y - sh.box.y) < 1);
    if (sb && sb.box.z + sb.box.sz > b.D - 60) { let d = E.doorCheck(proj([c]), S).find(q => q.key === k0), is = d.issues.find(i => /rəfin səviyyəsinə/.test(i.msg)); ok(!!is, 'rəf / petlə qaydası işləmədi');
      if (is && is.fix) { fix(c.mods[k0], is.fix); d = E.doorCheck(proj([c]), S).find(q => q.key === k0); ok(!d.issues.some(i => /rəfin səviyyəsinə/.test(i.msg)), 'rəf / petlə düzəlişi kömək etmədi'); } } } }
// 4) qruplaşdırma: eyni qapılar bir qrup, rəng dəyişəndə ayrılır
{ const c = E.clone(base); const L = E.doorCheck(proj([c]), S), G = E.doorGroups(L); ok(G.reduce((a, g) => a + g.doors.length, 0) === L.length, 'qruplarda qapı itdi');
  c.mods = { [k0]: { col: '#2f4a63' } }; const G2 = E.doorGroups(E.doorCheck(proj([c]), S)); ok(G2.length === G.length + 1 || G2.some(g => g.doors.length === 1 && g.d.col === '#2f4a63'), 'rəngli qapı ayrı qrup olmadı'); }
// 5) qiymət: zamok, profil, patina hesaba düşür
{ const c = E.clone(base); c.mods = { [k0]: { lock: { t: 'rfid', y: 0 } }, [keys[1]]: { style: 'cnc', cnc: { p: 'gothic', f: 0, s: 0, gold: true } } };
  const pj = proj([c]), cl = E.cutList(pj, S); ok(cl.hw && cl.hw.locks && cl.hw.locks.rfid === 1, 'zamok kəsim siyahısına düşmədi'); }
console.log('qapılar: ' + (bad ? bad + ' problem' : 'problem yoxdur') + ' (' + checks + ' yoxlama)');
process.exit(bad ? 1 : 0);
