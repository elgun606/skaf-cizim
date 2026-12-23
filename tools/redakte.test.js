// Qrup üzrə tutacaq / açılış, üst modul altının üzlənməsi, qurucu ayarının mətbəxə köçürülməsi, sabit soyuducu böyüyəndə qonşular
const E = require('../www/js/engine.js'), S = E.normSettings({}); let n = 0; const bad = [], ok = (c, m) => { n++; if (!c) bad.push(m); };
const room = (o, L) => { const p = E.normProject({ cabinets: [] }, S); p.plan = E.kitchenRoom(L || 4600, 3300, 2700); const r = E.kitchenApply(p, S, E.normKitchen(Object.assign({ shape: 'line', walls: [0], replace: true }, o))); if (!r.ok) throw new Error(r.msg); return r.project; };
const doors = c => E.build(c, S).parts.filter(q => q.group === 'door'), role = r => c => E.kitRoleOf(c) === r;
for (const join of ['sep', 'side']) for (const shape of ['line', 'L']) {
  const t = join + '/' + shape + ': ', base = { shape, walls: shape === 'L' ? [0, 1] : [0], ant: { on: true, join }, penal: { n: 1 } }, p = room(base);
  // 1) üzləmə: hər üst modulda fasad materialından panel, modulun altından aşağıda, qapının önünə qədər
  E.kitGrpClad(p, S, 'clad'); const W = p.cabinets.filter(c => E.kitchenOf(c) === 'wall'); ok(W.length > 2 && W.every(c => c.botClad === 'clad'), t + 'üzləmə yazılmadı');
  W.forEach(c => { const b = E.build(c, S), q = b.parts.filter(x => x.clad === 'clad'), d = b.parts.filter(x => x.group === 'door'); ok(q.length >= 1 && q.every(x => x.mat === 'facade' && x.box.y < 0 && x.L > 0 && x.Wd > 0), t + c.name + ' üzlük detalı');
    if (q.length === 1 && d.length) ok(Math.abs(q[0].L - c.W) < 0.6 && Math.abs(q[0].Wd - b.D - b.mats.facade.t) < 0.6, t + c.name + ' üzlük ölçüsü ' + q[0].L + '×' + q[0].Wd); });
  E.kitGrpClad(p, S, 'mat'); W.length && p.cabinets.filter(c => E.kitchenOf(c) === 'wall').forEach(c => ok(E.build(c, S).parts.some(x => x.clad), t + c.name + ' mat')); E.kitGrpClad(p, S, 'none'); ok(!p.cabinets.some(c => c.botClad || E.build(c, S).parts.some(x => x.clad)), t + 'üzləmə silinmədi');
  // 2) tutacaq: qruplar bir-birinə təsir etmir
  E.kitGrpHandle(p, S, 'wall', { id: 'bar-192', fin: 'gold', pos: 'mm', y: 120 }); E.kitGrpHandle(p, S, 'ant', { id: 'push' }); E.kitGrpHandle(p, S, 'base', { none: true });
  const st = g => E.kitGrpState(p, S, g); ok(st('wall').id === 'bar-192' && st('wall').fin === 'gold' && st('wall').y === 120, t + 'üst ' + JSON.stringify(st('wall'))); ok(st('ant').mode === 'push', t + 'antresol bas-aç'); ok(st('base').mode === 'none', t + 'alt tutacaqsız'); ok(st('tall').mode === 'h', t + 'penal dəyişdi');
  { const s = p.cabinets.reduce((a, c) => { const b = E.build(c, S); a.push += b.hw.pushOpen || 0; return a; }, { push: 0 }); /* qatlanan künc qapısının kiçik qanadında mexanizm olmur */ ok(s.push >= st('ant').fronts - 1, t + 'bas-aç mexanizmi hesabda yoxdur ' + s.push); }
  // 3) açılış
  let r = E.kitGrpOpen(p, S, 'wall', 'up'); ok(r.n > 0 && st('wall').open === 'up' && st('ant').open === 'side', t + 'üst üstə ' + st('wall').open + '/' + st('ant').open);
  E.kitGrpOpen(p, S, 'ant', 'down'); ok(st('ant').open === 'down' && st('wall').open === 'up', t + 'antresol aşağı');
  p.cabinets.forEach(c => { const b = E.build(c, S), D = b.parts.filter(q => q.group === 'door'), up = D.filter(q => q.lift).length, dn = D.filter(q => q.flap).length; ok(((b.hw.kacc || {}).liftHK || 0) === up && ((b.hw.kacc || {}).flap || 0) === dn, t + c.name + ' mexanizm sayı');
    D.filter(q => q.flap).forEach(q => ok(q.ops.hinges.side === 'B' && q.ops.hinges.pos.every(v => v > 30 && v < q.box.sx - 30), t + 'alt petlə yeri')); D.filter(q => q.lift).forEach(q => ok(!(q.ops && q.ops.hinges), t + 'qalxan qapıda petlə deşiyi')); });
  // 4) bir qapı: öz açılışı
  { const c = p.cabinets.find(role('base')) || p.cabinets.find(role('sink')), k = doors(c)[0].key; for (const v of ['down', 'up', 'side']) { const q = E.normCabinet(Object.assign(JSON.parse(JSON.stringify(c)), { mods: { [k]: { op: v } } }), S), d = E.build(q, S).parts.find(x => x.key === k); ok((d.lift ? 'up' : d.flap ? 'down' : 'side') === v, t + 'bir qapı ' + v); } }
  // 5) qurucu ayarı: əl ilə edilən qalır, qrup seçimləri qalır, üst-üstə düşmür
  const m = p.cabinets.find(role('base')) || p.cabinets.find(role('drawers')); m.name = 'Mənim'; const n0 = E.kitClashes(p, S).length; ok(!n0, t + 'başlanğıcda toqquşma');
  for (const [path, v] of [['wt', 880], ['upper.H', 900], ['drN', 4], ['upper.clad', 'clad'], ['dw', 0], ['ant.H', 300], ['col.wt', '#1c1917']]) { const o = JSON.parse(JSON.stringify(p.kit)), ks = path.split('.'); let x = o; ks.slice(0, -1).forEach(z => { x = x[z]; }); x[ks[ks.length - 1]] = v;
    const q = E.kitchenRetune(p, S, E.normKitchen(o)); ok(q.ok && !E.kitClashes(q.project, S).length, t + path + ' toqquşma'); if (q.mode === 'soft') ok(q.project.cabinets.some(c => c.name === 'Mənim'), t + path + ' əl ilə ad itdi'); ok(E.kitGrpState(q.project, S, 'wall').open === 'up' && E.kitGrpState(q.project, S, 'ant').mode === 'push', t + path + ' qrup seçimi itdi'); }
}
// 6) sabit soyuducu böyüyəndə qonşu üst modul / antresol qutuya girmir (müştərinin şəkli)
for (const at of [0.35, 0.5, 0.65]) for (const ant of [false, true]) { const p = room({ ant: { on: ant }, fridge: { type: 'free', box: 'side', W: 600, pin: { on: true, v: Math.round(4600 * at), ref: 'L', to: 'c' } } }), i = p.cabinets.findIndex(role('fridge')); if (i < 0) continue;
  for (const w of [700, 800]) { const o = JSON.parse(JSON.stringify(E.kitModOpts(p, p.cabinets[i], p.kit))); o.fridge.W = w; const r = E.kitchenModRebuild(p, S, i, o, {}); ok(r.ok && !E.kitClashes(r.project, S).length, 'sabit soyuducu ' + at + ' → ' + w + (ant ? ' antresollu' : '') + ' üst-üstə düşür'); }
  // köhnə layihə: artıq girib → düzəliş
  const q = JSON.parse(JSON.stringify(p)), f = q.cabinets[i]; const L = E.computePlanLayout(q, S).items.find(x => x.i === i); f.pin = { wi: L.wi, c: L.s + L.W / 2 }; f.W += 200; q.cabinets[i] = E.normCabinet(f, S); if (E.kitClashes(q, S).length) { const u = E.kitUnclash(q, S); ok(u.ok && !E.kitClashes(u.project, S).length, 'düzəliş alınmadı ' + at); } }
bad.slice(0, 30).forEach(b => console.log('■ redaktə:', b)); console.log('redaktə (tutacaq / açılış / üzləmə / qurucu): ' + (bad.length ? bad.length + ' problem' : 'problem yoxdur') + ' (' + n + ' yoxlama)'); process.exit(bad.length ? 1 : 0);
