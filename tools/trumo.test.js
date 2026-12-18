// Trümo: bütün şablonlar və təsadüfi seçimlər — penal, yazı masası, masa üstü rəflər, güzgü formaları, siyirmə rəngi / naxışı
const E = require('../www/js/engine.js');
let bad = 0, checks = 0;
const ok = (c, m) => { checks++; if (!c) { bad++; if (bad < 30) console.log('■ trümo:', m); } };
const S = E.normSettings({});
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = a => a[Math.floor(rnd() * a.length)];
const ovl = b => { const P = b.parts.filter(p => p.box && !p.hidden && !p.soft && !p.leg), n = [];
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { const a = P[i].box, q = P[j].box;
    if (Math.min(a.x + a.sx, q.x + q.sx) - Math.max(a.x, q.x) > 1 && Math.min(a.y + a.sy, q.y + q.sy) - Math.max(a.y, q.y) > 1 && Math.min(a.z + a.sz, q.z + q.sz) - Math.max(a.z, q.z) > 1) n.push(P[i].name + ' × ' + P[j].name); }
  return n; };
const mk = (kind, over) => { const c0 = E.newCabinet(kind, S); Object.assign(c0.gen, over || {}); const c = E.normCabinet(c0, S); c.panels = E.genPanels(c.gen); const n = E.normCabinet(c, S);
  return { n, b: E.build(n, S), g: n.gen, N: E.truNorm(n.gen, S, n.gen.v) }; };
const run = (tag, kind, over) => { const { n, b, g, N } = mk(kind, over);
  const o = ovl(b); ok(!o.length, tag + ': toqquşma ' + o.slice(0, 3).join(' | '));
  ok(b.parts.every(p => !p.box || (p.box.sx > 0 && p.box.sy > 0 && p.box.sz > 0)), tag + ': mənfi ölçü');
  ok(b.parts.every(p => !p.box || [p.box.x, p.box.y, p.box.z, p.box.sx, p.box.sy, p.box.sz].every(Number.isFinite)), tag + ': NaN ölçü');
  const pr = E.normProject({ cabinets: [n] }, S), cut = E.cutList(pr, S), cost = E.costing(pr, S, cut, E.nestAll(cut, S));
  ok(cost && cost.matTotal > 0 && isFinite(cost.hwTotal), tag + ': hesab');
  const M = E.truDeco(g).filter(d => d.t === 'mirror'); if (N.mir !== 'none') ok(M.length >= 1, tag + ': güzgü yoxdur');
  M.forEach(m => ok(m.w > 0 && m.h > 0 && m.x - m.w / 2 >= -1 - (N.mir === 'tri' ? m.w : 0) && m.x + m.w / 2 <= N.W + 1 + (N.mir === 'tri' ? m.w : 0), tag + ': güzgü trümodan çıxır'));
  if (N.dk) { const top = b.parts.find(p => p.name === 'Masa: Üstlük'); ok(!!top, tag + ': masanın üstlüyü yoxdur'); }
  return { n, b, g, N }; };
const kinds = Object.keys(E.TRU_KIND);
ok(kinds.includes('truDesk') && kinds.includes('truDeskPed'), 'yeni şablonlar kataloqda yoxdur');
ok(E.PRESET_GROUPS.some(g => g.id === 'trumo' && g.kinds.includes('truDesk')), 'trümo bölməsində yazı masası yoxdur');
kinds.forEach(k => run(k, k));
for (let i = 0; i < 400; i++) { const k = pick(kinds), g = {
    W: Math.round(600 + rnd() * 1800), D: Math.round(300 + rnd() * 350), TH: Math.round(600 + rnd() * 250), mt: pick(['floor', 'legs', 'wall', 'frame']), ped: pick(['L', 'R', 'LR', 'none']), pk: pick(['drw', 'mix', 'door', 'open']),
    cd: rnd() < 0.6, mir: pick(Object.keys(E.TRU_MIR)), mw: rnd() < 0.3 ? Math.round(rnd() * 1500) : 0, mh: rnd() < 0.3 ? Math.round(rnd() * 1300) : 0, mled: rnd() < 0.4, bulb: rnd() < 0.2, mm: pick(['wall', 'board']),
    sup: pick(['none', 'none', 'shelf', 'cab', 'bridge']), tc: pick(['none', 'L', 'R']), tw: Math.round(300 + rnd() * 400), th2: Math.round(1200 + rnd() * 1400), tk2: pick(['mirror', 'door', 'glass', 'open']),
    tpd: rnd() < 0.5 ? 0 : Math.round(250 + rnd() * 450), tsp: pick(['one', 'two']), tlh: rnd() < 0.5 ? 0 : Math.round(300 + rnd() * 1200), tns: rnd() < 0.5 ? 0 : Math.floor(rnd() * 9), pdn: Math.floor(rnd() * 3),
    dk: rnd() < 0.6, dw: Math.round(600 + rnd() * 1800), dd: rnd() < 0.5 ? 0 : Math.round(400 + rnd() * 400), dth: rnd() < 0.5 ? 0 : Math.round(600 + rnd() * 250), dsu: pick(['gable', 'ped', 'wall']),
    dpw: Math.round(300 + rnd() * 300), dnd: 1 + Math.floor(rnd() * 5), dcd: rnd() < 0.6, dcdh: Math.round(80 + rnd() * 120), dsf: pick(['none', 'plank', 'round', 'box']), dsn: 1 + Math.floor(rnd() * 5),
    dsl: Math.round(300 + rnd() * 2100), dsd: Math.round(120 + rnd() * 280), dsy: Math.round(150 + rnd() * 1050), dsg: Math.round(200 + rnd() * 400), dsa: pick(['far', 'center', 'near']), tk: rnd() < 0.3, pouf: rnd() < 0.5,
    dsj: pick(['share', 'own', 'gap']), tsj: pick(['share', 'own', 'gap']), tgap: Math.round(rnd() * 60), dgap: Math.round(rnd() * 60), drp: pick(['', 'flat', 'ribs', 'neoRound']), drmat: rnd() < 0.3 ? 'ldsp-walnut' : '' };
  run('təsadüfi ' + i + ' ' + JSON.stringify({ k, mt: g.mt, ped: g.ped, tc: g.tc, tsp: g.tsp, dk: g.dk, dsu: g.dsu, dsf: g.dsf, mir: g.mir }), k, g); }
// hədəfli yoxlamalar
{ const P = (b, re) => b.parts.filter(p => re.test(p.name));
  let r = mk('truDesk'); const tW = r.N.W, pw = r.N.tw;
  const top = P(r.b, /^Masa: Üstlük$/)[0], ptop = P(r.b, /^Üstlük$/)[0];
  ok(top && ptop && Math.abs((top.box.x - ptop.box.x) - (tW + pw)) < 1.5, 'masa penalın o biri tərəfində, aralıqsız olmalıdır');
  ok(!P(r.b, /^Masa: Yan dayaq \(sol\)/).length && P(r.b, /^Masa: Yan dayaq \(sağ\)/).length === 1, 'masanın penal tərəfində yan dayaq olmamalı, o biri tərəfdə olmalı');
  ok(P(r.b, /^Penal qapısı \((aşağı|yuxarı)\)$/).length === 2 && P(r.b, /^Penal ara panel$/).length === 1, 'penal aşağı + yuxarı qapılı olmalı');
  const ara = P(r.b, /^Penal ara panel$/)[0]; ok(ara && Math.abs(ara.box.y + ara.box.sy - r.N.TH) < 25, 'ara panel masa hündürlüyündə olmalı (' + (ara && ara.box.y) + ')');
  const z0 = b => Math.min(...b.parts.filter(p => p.box && !p.soft).map(p => p.box.z)), zF = (b, re) => Math.max(...P(b, re).filter(p => p.box && !p.soft).map(p => p.box.z + p.box.sz)) - z0(b);
  ok(Math.abs(zF(r.b, /^Penal/) - 500) < 0.6 && Math.abs(P(r.b, /^Penal sol yan$/)[0].box.sz - (500 - 18 - 3.5)) < 0.6, 'penalın dərinliyi (qapı və HDF daxil) yazılan ölçüdür');
  ok(P(r.b, /^Masa üstü rəf$/).length === 1 && E.truDeco(r.g).some(d => d.t === 'mirror' && d.sh === 'blob'), 'şablonun rəfi və dalğalı güzgüsü');
  r = mk('truDesk', { tlh: 1000 }); ok(Math.round(P(r.b, /^Penal ara panel$/)[0].box.y + 18 - r.N.pl) === 1000, 'aşağı hissənin hündürlüyü dəyişmir');
  r = mk('truDesk', { tns: 6 }); ok(P(r.b, /^Penal rəfi \(yuxarı\)/).length === 6, 'penal rəflərinin sayı dəyişmir');
  r = mk('truDesk', { tsp: 'one' }); ok(P(r.b, /^Penal qapısı$/).length === 1 && !P(r.b, /ara panel$/).filter(p => /^Penal/.test(p.name)).length, 'bir qapılı penal');
  r = mk('truDesk', { tc: 'L' }); const t2 = P(r.b, /^Masa: Üstlük$/)[0], p2 = P(r.b, /^Üstlük$/)[0];
  ok(t2.box.x + t2.box.sx <= p2.box.x - r.N.tw + 1 && !P(r.b, /^Masa: Yan dayaq \(sağ\)/).length, 'penal solda — masa onun solunda');
  r = mk('truDesk', { dsf: 'box', dsn: 3, dsg: 300 }); ok(P(r.b, /^Masa üstü rəf \(qutu\)/).length === 5, 'qutu rəf: 2 yan + 3 rəf');
  r = mk('truDesk', { dsf: 'round', dsn: 2 }); ok(P(r.b, /^Masa üstü rəf \d$/).every(p => p.free && p.free.loop) && P(r.b, /^Masa üstü rəf \d$/).length === 2, 'yumru künclü 2 rəf');
  r = mk('truDesk', { dsf: 'none' }); ok(!P(r.b, /Masa üstü rəf/).length, 'rəfsiz masa');
  r = mk('truDesk', { dsu: 'ped', dnd: 4 }); ok(P(r.b, /^Masa: Tumba \(sağ\): siyirmə \d$/).filter(p => p.box.sz < 30).length === 4, 'masanın tumbasında 4 siyirmə');
  r = mk('truDesk', { dsu: 'wall' }); ok(!P(r.b, /^Masa: Yan dayaq/).length && P(r.b, /^Masa: Mərkəzi siyirmə$/).length === 1, 'asma masa');
  r = mk('truDesk', { dw: 900, dd: 650 }); const t3 = P(r.b, /^Masa: Üstlük$/)[0]; ok(t3.box.sx === 900 && Math.abs(zF(r.b, /^Masa: /) - 650) < 0.6, 'masanın eni və dərinliyi (çöldən çölə) dəyişmir');
  E.ensureDecor(S, 'ldsp-walnut'); r = mk('truDesk', { drmat: 'ldsp-walnut', drp: 'ribs' }); const dr = r.b.parts.filter(p => /siyirmə$/.test(p.name) && p.box.sz < 30);
  ok(dr.length >= 2 && dr.every(p => p.matId === 'ldsp-walnut'), 'siyirmə rəngi tətbiq olunmur');
  ok(r.b.parts.filter(p => /^Penal qapısı/.test(p.name)).every(p => !/walnut/i.test(String(p.matId || ''))), 'siyirmə rəngi qapılara keçməməli');
  ok(r.n.panels.filter(p => p.hw === 'drawer').every(p => p.cnc && p.cnc.p === 'ribs') && r.n.panels.filter(p => p.hw === 'door' && !p.dst).every(p => p.cnc && p.cnc.p === 'frame'), 'siyirmə naxışı ayrıca olmalı');
  ['oval', 'blob', 'round'].forEach(m => { const q = mk('truDesk', { mir: m, mw: 600, mh: 800, mled: true }), d = E.truDeco(q.g).find(x => x.t === 'mirror');
    ok(d && d.sh === m && d.w === 600 && (m === 'round' ? d.h === 600 : d.h === 800), 'güzgü forması / ölçüsü: ' + m); });
  // trümo ↔ penal: share — penal tərəfdəki tumbanın yanı / asma yan panel atılır, tumbanın içi penalın panelinə qədər; own — öz yanı qalır
  ['R', 'L'].forEach(tc => ['floor', 'wall', 'legs'].forEach(mt => { const sd = tc === 'R' ? 'sağ' : 'sol', ped = tc;
    const sh = mk('truDesk', { tc, mt, ped, tsj: 'share' }), ow = mk('truDesk', { tc, mt, ped, tsj: 'own' }), tag = ' (' + tc + ', ' + mt + ')';
    const re = new RegExp('^Tumba \\(' + sd + '\\) ' + sd + ' yan$');
    ok(!P(sh.b, re).length && P(ow.b, re).length === 1, 'share: penal tərəfdəki tumba yanı atılmalı, own-da qalmalı' + tag);
    const fr = b => P(b, new RegExp('^Tumba \\(' + sd + '\\): siyirmə 1$'))[0], bx = b => P(b, new RegExp('^Tumba \\(' + sd + '\\): siyirmə 1: qutu önü$'))[0];
    ok(fr(sh.b) && fr(ow.b) && fr(sh.b).box.sx === fr(ow.b).box.sx && Math.abs(fr(sh.b).box.x - fr(ow.b).box.x) < 0.6, 'share: tumba fasadı dəyişməməli' + tag);
    ok(bx(sh.b) && bx(ow.b) && Math.abs(bx(sh.b).box.sx - bx(ow.b).box.sx - 18) < 1.5, 'share: siyirmə qutusu 18 mm enli olmalı' + tag); }));
  r = mk('truDesk', { tc: 'R', mt: 'wall', ped: 'L', tsj: 'share' }); ok(!P(r.b, /^Mərkəzi siyirmə: yan panel \(sağ\)$/).length && P(r.b, /^Mərkəzi siyirmə: alt panel$/).length === 1, 'share: mərkəzi siyirmənin penal tərəfdəki asma yanı atılmalı, alt panel qalmalı');
  r = mk('truDesk', { tc: 'R', mt: 'wall', ped: 'L', tsj: 'own' }); ok(P(r.b, /^Mərkəzi siyirmə: yan panel \(sağ\)$/).length === 1, 'own: mərkəzi siyirmənin asma yanı qalmalı');
  // trümo və masa seçimləri bir-birindən asılı deyil
  { const pen = b => P(b, /^Penal sol yan$/)[0].box.x, top = b => P(b, /^Üstlük$/)[0], mt = b => P(b, /^Masa: Üstlük$/)[0];
    const a = mk('truDesk', { tc: 'R', ped: 'none', tsj: 'share', dsj: 'gap', dgap: 40 }), c = mk('truDesk', { tc: 'R', ped: 'none', tsj: 'gap', tgap: 30, dsj: 'share' });
    ok(Math.abs(pen(a.b) - (top(a.b).box.x + top(a.b).box.sx)) < 1 && !P(a.b, /^Yan dayaq \(sağ\)$/).length, 'tsj share: trümo penala bitişik, yan dayaq yoxdur (masa gap olsa da)');
    ok(Math.abs(mt(a.b).box.x - (pen(a.b) + a.N.tw) - 40) < 1, 'dsj gap: masa penaldan 40 mm aralı');
    ok(Math.abs(pen(c.b) - (top(c.b).box.x + top(c.b).box.sx) - 30) < 1 && P(c.b, /^Yan dayaq \(sağ\)$/).length === 1, 'tsj gap: trümo penaldan 30 mm aralı, öz yan dayağı var');
    ok(Math.abs(mt(c.b).box.x - (pen(c.b) + c.N.tw)) < 1 && !P(c.b, /^Masa: Yan dayaq \(sol\)$/).length, 'dsj share: masa penala bitişik (trümo gap olsa da)'); }
  r = mk('truCorner'); ok(Math.abs(zF(r.b, /^Penal/) - 400) < 0.6 && !P(r.b, /^Masa/).length, 'köhnə penal + trümo şablonu: penal çöldən çölə 400');
  // yazılan dərinlik çöldən çölədir: trümo, penal (qapı daxil), masa — hamısı eyni divar xəttindən; ümumi dərinlik ən böyüyüdür
  for (let i = 0; i < 150; i++) { const o = { D: Math.round(300 + rnd() * 350), mt: pick(['floor', 'legs', 'wall', 'frame']), ped: pick(['L', 'R', 'LR', 'none']), tc: pick(['none', 'L', 'R']), tk2: pick(['mirror', 'door', 'glass', 'open']),
      tpd: rnd() < 0.5 ? 0 : Math.round(250 + rnd() * 450), dk: rnd() < 0.5, dd: rnd() < 0.5 ? 0 : Math.round(400 + rnd() * 400), dsu: pick(['gable', 'ped', 'wall']), sup: pick(['none', 'shelf', 'cab']), dsj: pick(['share', 'own', 'gap']), tsj: pick(['share', 'own', 'gap']) };
    const q = mk(pick(kinds), o), N = q.N, pE = N.tc !== 'none' ? N.tpd || Math.min(400, N.D) : 0, tag = 'dərinlik ' + JSON.stringify(o);
    ok(Math.abs(zF(q.b, /^Üstlük$/) - N.D) < 0.6, tag + ': trümo ' + zF(q.b, /^Üstlük$/) + ' ≠ ' + N.D);
    if (pE) ok(Math.abs(zF(q.b, /^(Penal|Hündür rəf)/) - pE) < 0.6, tag + ': penal ' + zF(q.b, /^(Penal|Hündür rəf)/) + ' ≠ ' + pE);
    if (N.dk) ok(zF(q.b, /^Masa: Üstlük$/) >= (N.dd || N.D) - 0.6 && zF(q.b, /^Masa: Üstlük$/) <= Math.max(N.dd || N.D, pE) + 0.6, tag + ': masa ' + zF(q.b, /^Masa: Üstlük$/));
    ok(Math.abs(zF(q.b, /^(?!Pufik)/) - Math.max(N.D, pE, N.dk ? Math.max(N.dd || N.D, N.tk2 !== 'open' && N.dsj !== 'gap' ? pE : 0) : 0)) < 0.6, tag + ': ümumi dərinlik ' + zF(q.b, /^(?!Pufik)/)); } }
console.log(bad ? 'trümo: ' + bad + ' problem (' + checks + ' yoxlama)' : 'trümo: problem yoxdur (' + checks + ' yoxlama)');
process.exit(bad ? 1 : 0);
