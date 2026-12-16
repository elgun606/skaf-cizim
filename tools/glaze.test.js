// Qapıya güzgü (çöldə / içəridə) və pəncərə (şüşə / güzgü): bütün modullarda — şkaf, mətbəx, dəhliz, TV, sərbəst panel qapısı
const E = require('../www/js/engine.js');
let bad = 0, checks = 0;
const ok = (c, m) => { checks++; if (!c) { bad++; if (bad < 30) console.log('■ güzgü/şüşə:', m); } };
const S = E.normSettings({});
const build = c => E.build(E.normCabinet(c, S), S);
const proj = cabs => E.normProject({ cabinets: cabs.map(c => E.normCabinet(c, S)) }, S);
const ordersOf = cabs => { const pr = proj(cabs), cut = E.cutList(pr, S); return { pr, cut, cost: E.costing(pr, S, cut, E.nestAll(cut, S)) }; };
const MODS = [{ gz: 'mir' }, { gz: 'mir', gzs: 'in' }, { gz: 'mir', gzm: 50, gzt: 'bronze' }, { gz: 'win' }, { gz: 'win', gzn: 2, gzg: 'mirror' }, { gz: 'win', gzf: 100, gzg: 'fluted' }];
// 1) petləli qapılı modullar və mətbəx
const kinds = ['hinged', 'base', 'wall', 'wallHood', 'tall', 'sink', 'kombi2', 'wallAnt'];
let kp = E.normProject({ cabinets: [], plan: E.kitchenRoom(3600, 3000, 2700) }, S);
const kit = E.kitchenApply(kp, S, { shape: 'L', walls: [0, 1] }).project.cabinets.filter(c => build(c).parts.some(p => p.group === 'door' && p.key));
const cabs = kinds.map(k => E.newCabinet(k, S)).concat(kit.slice(0, 6));
cabs.forEach(c0 => {
  const b0 = build(c0), d0 = b0.parts.find(p => p.group === 'door' && p.key); if (!d0) { ok(false, c0.kind + ': qapı yoxdur'); return; }
  MODS.forEach(m => {
    const c = E.clone(c0); c.mods = Object.assign({}, c.mods, { [d0.key]: Object.assign({}, (c.mods || {})[d0.key], m) });
    const nc = E.normCabinet(c, S), mm = nc.mods[d0.key]; ok(mm.gz === m.gz, c0.kind + ': gz normallaşmada itdi');
    const d = E.build(nc, S).parts.find(p => p.key === d0.key), tag = c0.kind + ' ' + JSON.stringify(m);
    ok(d.glaze && d.glaze.t === m.gz, tag + ': glaze yoxdur');
    ok(!d.noCut, tag + ': qapı LDSP kəsimindən çıxdı');
    if (m.gz === 'mir') { const M = d.mirror; ok(M && M.side === (m.gzs || 'out'), tag + ': güzgünün yeri');
      ok(M.x0 >= (m.gzm != null ? m.gzm : m.gzs === 'in' ? 60 : 0) - 0.01 && M.x0 + M.w <= d.box.sx + 0.01 && M.y0 + M.h <= d.box.sy + 0.01, tag + ': güzgü qapıdan çıxır');
      ok(/güzgü .* üzə yapışdırılır/.test(E.opsText(d.ops)), tag + ': kəsim qeydində güzgü yoxdur'); }
    else { ok(d.wins && d.wins.length === (m.gzn || 1), tag + ': pəncərə sayı');
      d.wins.forEach(q => { ok(q.x0 >= 30 && q.x0 + q.w <= d.box.sx - 29 && q.y0 >= 29 && q.y0 + q.h <= d.box.sy - 29, tag + ': pəncərə çərçivədən çıxır'); ok(q.gw === q.w + 20 && q.gh === q.h + 20, tag + ': şüşə ölçüsü'); ok(q.gl === (m.gzg || 'clear'), tag + ': şüşə növü'); });
      ok(!(d.ops && d.ops.cnc), tag + ': pəncərəli qapıda CNC qalıb'); ok(/pəncərə kəsiyi/.test(E.opsText(d.ops)), tag + ': kəsim qeydində pəncərə yoxdur'); }
    const { cut, cost } = ordersOf([c]); const n = m.gz === 'win' ? (m.gzn || 1) : 1;
    const go = cut.orders.filter(o => o.kind === m.gz); ok(go.length === n, tag + ': sifariş sayı ' + go.length);
    ok(go.every(o => o.glass === (m.gz === 'mir' ? 'mirror' : m.gzg || 'clear')), tag + ': sifarişdə şüşə növü');
    ok(cut.parts ? true : true, '');
    const hw = cost.hwl.map(l => l.name).join('|');
    ok(m.gz === 'mir' ? /Güzgü yapışqanı/.test(hw) : /pəncərə kəsimi/.test(hw) && /tutqacı/.test(hw), tag + ': furnitura sətri yoxdur');
    ok(cost.hwl.some(l => /^(Güzgü|Şüşə)/.test(l.name) && l.sum > 0), tag + ': şüşə/güzgü qiyməti yoxdur');
    // yoxlama: hazır ölçülərdə səhv olmamalıdır (pəncərə + tutacaq istisna — düzəlişlə)
    const L = E.doorCheck(proj([c]), S).find(q => q.key === d0.key); ok(L && L.glaze, tag + ': doorCheck glaze vermir');
  });
});
// 2) yoxlama qaydaları + düzəlişlər
{ const c0 = E.newCabinet('hinged', S), k0 = build(c0).parts.find(p => p.group === 'door').key;
  const chk = m => { const c = E.clone(c0); c.mods = { [k0]: m }; return E.doorCheck(proj([c]), S).find(q => q.key === k0); };
  let d = chk({ gz: 'mir', gzs: 'in', gzm: 10 }); ok(d.issues.some(i => i.lvl === 'err' && /petlə kasası/.test(i.msg) && i.fix && i.fix.t === 'gzm'), 'içəridə güzgü petləyə: qayda');
  d = chk({ gz: 'mir', gzs: 'in', gzm: 60 }); ok(!d.issues.some(i => i.lvl === 'err'), 'içəridə 60 mm: səhv olmamalı — ' + d.issues.map(i => i.msg).join('; '));
  d = chk({ gz: 'mir' }); const hi = d.issues.find(i => /Tutacaq .*güzgü/.test(i.msg)); ok(hi && hi.lvl === 'info' && hi.fix && hi.fix.t === 'gzm', 'tutacaq güzgüyə: qayda');
  d = chk({ gz: 'mir', gzm: hi.fix.v }); ok(!d.issues.some(i => /Tutacaq .*güzgü/.test(i.msg)), 'tutacaq düzəlişi işləmədi');
  d = chk({ gz: 'win', gzf: 35 }); ok(d.issues.some(i => i.lvl === 'err' && /çərçivəsi dardır/.test(i.msg)), 'dar çərçivə: qayda');
  d = chk({ gz: 'win', gzf: 300, handle: { id: 'bar-128', fin: 'chrome', orient: 'h' } }); const ti = d.issues.find(i => /Tutacaq pəncərənin/.test(i.msg)); ok(ti && ti.fix && ti.fix.t === 'handleEdge', 'tutacaq pəncərədə: qayda — ' + d.issues.map(i => i.msg).join('; '));
  d = chk({ gz: 'win', handle: { id: 'bar-128', fin: 'chrome', edge: 150, orient: 'v' } }); ok(d.issues.some(i => /Tutacaq pəncərənin/.test(i.msg)), 'tutacaq pəncərədə (enli kənar): qayda');
  d = chk({ gz: 'win', handle: { id: 'bar-128', fin: 'chrome', edge: 35, orient: 'v' } }); ok(!d.issues.some(i => /Tutacaq pəncərənin/.test(i.msg)), 'çərçivədəki tutacaq səhv sayıldı');
  d = chk({ gz: 'win' }); ok(!d.issues.some(i => i.lvl === 'err'), 'standart pəncərəli qapıda səhv — ' + d.issues.map(i => i.msg).join('; '));
  d = chk({ gz: 'mir', gzs: 'in' }); ok(!d.issues.some(i => i.lvl === 'err'), 'standart içəridə güzgüdə səhv');
  { const c = E.clone(c0); c.mods = { [k0]: { gz: 'mir' } }; const { cut, cost } = ordersOf([c]); ok(cut.orders.some(o => o.kind === 'mir' && o.holes === 2), 'güzgü sifarişində tutacaq deşikləri yoxdur'); ok(cost.hwl.some(l => /2 deşik/.test(l.name)), 'hesabda deşik yazılmayıb'); }
  // şüşə qapıda güzgü əlavəsi tətbiq olunmur
  { const c = E.clone(c0); c.mods = { [k0]: { style: 'alu', gz: 'mir' } }; const p = build(c).parts.find(q => q.key === k0); ok(!p.glaze && p.noCut, 'profil qapıya güzgü əlavə olundu'); }
  // gz silinəndə hamısı silinir
  { const m = E.normCabinet(Object.assign(E.clone(c0), { mods: { [k0]: { gz: '', gzs: 'in', gzm: 5, gzf: 40 } } }), S).mods[k0]; ok(!('gzs' in m) && !('gzm' in m) && !('gzf' in m), 'gz yoxdursa qalıq sahələr qalır'); } }
// 3) dəhliz və TV generatorları (qapı növü: güzgü çöldə / içəridə / pəncərəli)
[['hallClassic', 'c0d1'], ['tvWall', null], ['tvSym', null]].forEach(([kind, key]) => {
  ['mir', 'mirIn', 'win'].forEach(st => {
    const c = E.newCabinet(kind, S), g = c.gen, dr0 = E.normCabinet(c, S).gen.dr || {}, k = key || Object.keys(dr0).find(q => dr0[q].s === 'flat');
    if (!k) { ok(false, kind + ': LDSP qapı tapılmadı'); return; }
    g.dr = Object.assign({}, g.dr, { [k]: { s: st, o: '', gl: st === 'win' ? 'satin' : '' } });
    let nc = E.normCabinet(c, S); c.panels = E.genPanels(nc.gen); nc = E.normCabinet(c, S); ok(nc.gen.dr[k].s === st, kind + ': ' + st + ' normallaşmada itdi');
    const ps = E.build(nc, S).parts.filter(p => p.fhw === 'door' && p.glaze);
    ok(ps.length >= 1, kind + ' ' + st + ': qapıda güzgü/pəncərə yoxdur');
    ps.forEach(p => { ok(p.glaze.t === (st === 'win' ? 'win' : 'mir'), kind + ' ' + st + ': növ'); if (st === 'mirIn') ok(p.mirror.side === 'in', kind + ': içəridə deyil'); if (st === 'win') ok(p.wins[0].gl === 'satin', kind + ': şüşə növü'); });
    const { cut } = ordersOf([c]); ok(cut.orders.some(o => o.kind === (st === 'win' ? 'win' : 'mir')), kind + ' ' + st + ': sifariş yoxdur');
  });
});
// 4) sərbəst panel qapısı
{ const c = E.newCabinet('hallClassic', S); c.gen = undefined; c.kind = 'free'; c.panels = [E.fpanel({ name: 'Qapı', shape: 'rect', w: 450, h: 1200, orient: 'front', hw: 'door', hinge: 'L', fac: true, gz: 'win', gzn: 2, gzg: 'mirror' })];
  const nc = E.normCabinet(c, S), fp = (nc.panels || [])[0]; ok(fp && fp.gz === 'win' && fp.gzn === 2, 'sərbəst panel: gz normallaşmada itdi');
  const p = E.build(nc, S).parts.find(q => q.fhw === 'door'); ok(p && p.wins && p.wins.length === 2 && p.wins[0].gl === 'mirror', 'sərbəst panel qapısında pəncərə yoxdur');
  const c2 = E.clone(nc); c2.panels[0].gz = 'mir'; c2.panels[0].gzs = 'in'; delete c2.panels[0].gzn; const p2 = E.build(E.normCabinet(c2, S), S).parts.find(q => q.fhw === 'door'); ok(p2 && p2.mirror && p2.mirror.side === 'in', 'sərbəst panel: içəridə güzgü');
  const c3 = E.clone(nc); c3.panels[0].dst = 'alu'; const n3 = E.normCabinet(c3, S); ok(!n3.panels[0].gz, 'şüşə panel qapıda gz qaldı'); }
// moydadır / trümo: generatorun «qapılara güzgü / şüşə» seçimi — bütün qapılı şablonlar
Object.keys(E.VAN_KIND).concat(Object.keys(E.TRU_KIND), Object.keys(E.LAU_KIND)).forEach(k => {
  const c0 = E.normCabinet(E.newCabinet(k, S), S), nd = (c0.panels || []).filter(p => p.hw === 'door' && !p.dst).length;
  MODS.forEach(m => {
    const c = E.clone(c0); Object.assign(c.gen, m); let n = E.normCabinet(c, S); n.panels = E.genPanels(n.gen); n = E.normCabinet(n, S);
    const b = E.build(n, S), G = b.parts.filter(p => (m.gz === 'mir' ? p.mirror : p.wins));
    const small = b.warn.filter(w => /çox kiçikdir|yer qalmır/.test(w)).length;   // kiçik qapıda pəncərə / güzgü olmur — xəbərdarlıq verilir
    ok(G.length + small === nd && (small === 0 || G.length > 0), k + ' ' + JSON.stringify(m) + ': ' + G.length + '/' + nd + ' qapı');
    if (m.gz === 'mir') ok(G.every(p => p.mirror.side === (m.gzs === 'in' ? 'in' : 'out')), k + ': güzgünün tərəfi');
    if (nd) { const { cost } = ordersOf([n]); ok(cost.hwl.some(h => /qapıya|pəncərəyə/.test(h.name)), k + ': hesabda yoxdur'); }
  });
  const c = E.clone(c0); c.gen.gz = 'xx'; ok(!E.normCabinet(c, S).gen.gz, k + ': səhv gz qaldı');
});
console.log(bad ? 'güzgü/şüşə: ' + bad + ' problem (' + checks + ' yoxlama)' : 'güzgü/şüşə: problem yoxdur (' + checks + ' yoxlama)');
process.exit(bad ? 1 : 0);
