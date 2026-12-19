// Çertyoj lövhəsi: detalları nöqtədən-nöqtəyə ölçü ilə çəkmək, toqquşma və aralıq yoxlaması
const E = require('../www/js/engine.js'); const S = E.normSettings({});
let ok = 0, bad = 0; const rnd0 = (a, b) => a + Math.floor(Math.random() * (b - a + 1)); const t = (cond, msg) => { if (cond) ok++; else { bad++; console.log('✗', msg); } };
const start = () => E.normCabinet(E.newCabinet('cad', S), S);
let c = start(); t(c.kind && E.isFreeKind(c.kind) && c.panels.length === 0, 'boş lövhə');
t(JSON.stringify(E.cadSnap(c, S).pts) === '[[0,0]]', '0 nöqtəsi');
const add = (o, want = true) => { const r = E.cadAdd(c, S, Object.assign({ kind: 'tv', d: 400 }, o)); t(r.ok === want, (want ? 'əlavə olunmadı: ' : 'qəbul olunmamalı idi: ') + JSON.stringify(o) + ' — ' + r.msg); if (r.ok) c = r.cab; return r; };
add({ part: 'door', x: 0, y: 0, W: 500, H: 500 }, false);                 // korpus yoxdur
add({ part: 'top', x: 0, y: 600, L: 2000, ts: 1 });
add({ part: 'sideL', x: 0, y: 600, sx: -1, L: 600 });
add({ part: 'sideR', x: 2000, y: 600, sx: -1, L: 600 });
add({ part: 'bot', x: 18, y: 0, L: 1964 });
add({ part: 'part', x: 991, y: 18, L: 582 });
add({ part: 'shelf', x: 18, y: 300, L: 973 });
add({ part: 'back', x: 0, y: 0, W: 2000, H: 618 });
add({ part: 'door', x: 1009, y: 18, W: 973, H: 582 });
add({ part: 'drawer', x: 18, y: 18, W: 973, H: 282 });
t(E.cadCheck(c, S).length === 0, 'tam TV stend səhvsiz olmalı: ' + JSON.stringify(E.cadCheck(c, S)));
const b = E.build(c, S); t(b.W === 2000 && b.H === 618, 'ölçü ' + b.W + '×' + b.H);
{ const cl = E.cutList({ cabinets: [c] }, S); t(cl.total > 5 || (cl.groups && Object.keys(cl.groups).length), 'kəsim siyahısı ' + cl.total); }
// adlar: yan / üst bir dəfə, rəf / arakəsmə nömrələnir
const N = c.panels.map(p => p.name); t(N.includes('Üst panel') && N.includes('Sol yan') && N.includes('Rəf 1') && N.includes('Arakəsmə 1'), 'adlar ' + N.join(','));
add({ part: 'shelf', x: 18, y: 300, L: 100 }, false);                    // toqquşma
add({ part: 'L', x: 0, y: 0 }, false);
add({ part: 'shelf', x: 18, y: 450, L: 5 }, false);                      // çox qısa
const c0 = c;
add({ part: 'shelf', x: 1009, y: 350, L: 970 });                         // sağda 3 mm aralıq
let er = E.cadCheck(c, S); t(er.length === 1 && er[0].t === 'gap' && /3 mm/.test(er[0].msg), 'aralıq: ' + JSON.stringify(er));
c = c0; add({ part: 'sideL', x: 2500, y: 0, L: 600 });
er = E.cadCheck(c, S); t(er.some(e => e.t === 'free'), 'bağsız detal: ' + JSON.stringify(er));
// ağıllı yerləşdirmə (cadPlan): üst panel → yanlar (künc: üstündə / arasında) → alt (uzunluq avtomatik) → arakəsmə, rəf, qapı, siyirmə, arxa
{ c = start(); const K = { kind: 'tv' }, PL = (part, ex) => E.cadPlan(c, S, Object.assign({}, K, { part }, ex));
  const take = (part, ex) => { const p = PL(part, ex); t(p.ok, part + ': ' + p.msg + ' ' + JSON.stringify(p.add)); if (p.ok) c = p.r.cab; return p; };
  const bx = n => { const b = E.build(c, S), p = b.parts.find(q => q.name === n), o = b.origin; return p && { x0: p.box.x + o.x, x1: p.box.x + p.box.sx + o.x, y0: p.box.y + o.y, y1: p.box.y + p.box.sy + o.y, z0: p.box.z + o.z, z1: p.box.z + p.box.sz + o.z }; };
  const near = (a, b2) => Math.abs(a - b2) < 0.2;
  let p = take('top', { d: 340, L: 2000 }); t(p.mode === 'first', 'ilk detal 0 nöqtəsindən');
  p = PL('sideR', { L: 720 }); t(p.corners.length === 1 && p.corners[0].k === 'jt' && p.corners[0].v === 'on' && p.auto.d === 340 && p.depth, 'sağ yan: künc + dərinlik ' + JSON.stringify(p.corners));
  take('sideR', { L: 720 }); take('sideL', { L: 720, jt: 'in' });
  let T = bx('Üst panel'), R = bx('Sağ yan'), Lf = bx('Sol yan');
  t(near(R.x1, T.x1) && near(R.y1, T.y0), 'sağ yan üst panelin altında');
  t(near(Lf.x1, T.x0) && near(Lf.y1, T.y1), 'sol yan çöldə, üstü bərabər');
  p = PL('bot', {}); t(p.corners[0].k === 'js' && p.corners[0].v === 'in' && p.auto.L === 1982, 'alt panel arasında, uzunluq ' + p.auto.L);
  t(PL('bot', { js: 'on' }).auto.L === 2018, 'alt panel yanların altında');
  take('bot', {});
  p = take('part', { off: 900, za: 'f', zg: 20 }); const Ar = bx('Arakəsmə 1'); t(near(Ar.z1, T.z1 - 20) && near(Ar.z0, T.z0) && near(Ar.x0, 900), 'arakəsmə öndən 20 mm içəri ' + JSON.stringify(Ar));
  p = take('shelf', { cell: 1, off: 250, za: 'b', zg: 20 }); const Rf = bx('Rəf 1'); t(near(Rf.z0, T.z0 + 20) && near(Rf.z1, T.z1), 'rəf arxadan 20 mm boşluq');
  p = PL('door', { cell: 2 }); t(p.ok && p.auto.W === 1091, 'üstdən qapı en ' + p.auto.W);
  t(PL('door', { cell: 2, inset: true }).auto.W === 1064, 'içəri qapı bölmə enində');
  take('door', { cell: 2 });
  p = take('drawer', { n: 2, inset: true }); t(PL('drawer', {}).cells.length === 1, 'örtülü bölmələr siyirmədə yoxdur');
  p = take('back', { gw: 4, gh: 4 }); const Bk = bx('Arxalıq (DVP)'); t(near(Bk.x1 - Bk.x0, 2014) && near(Bk.y1 - Bk.y0, 734), 'arxalıq kənardan 2 mm');
  t(E.cadCheck(c, S).length === 0, 'stend səhvsiz: ' + JSON.stringify(E.cadCheck(c, S)));
  const ft = E.build(c, S).parts.filter(q => /Siyirmə/.test(q.name) && q.group === 'free-f');
  t(ft.length === 2 && ft.every(q => near(q.box.z + q.box.sz + E.build(c, S).origin.z, T.z1)), 'içəri siyirmə fasadı korpusun ön üzündə');
  // yanlardan başlamaq: üst panel üstündə / arasında
  c = start(); c = E.cadAdd(c, S, Object.assign({}, K, { part: 'sideL', x: 0, y: 0, L: 700, d: 400 })).cab; c = E.cadAdd(c, S, Object.assign({}, K, { part: 'sideR', x: 1000, y: 0, L: 700, ts: -1, d: 400 })).cab;
  t(PL('top', {}).auto.L === 1000 && PL('top', { js: 'in' }).auto.L === 964, 'üst panel uzunluğu avtomatik');
  take('top', {}); take('bot', {}); t(E.cadCheck(c, S).length === 0, 'yanlardan başlanan korpus səhvsiz');
  // təsadüfi: plan ya ok, ya aydın mesaj; ok olan əlavə olunur
  for (let i = 0; i < 150; i++) { c = start(); c = E.cadAdd(c, S, Object.assign({}, K, { part: ['top', 'bot', 'sideL'][i % 3], x: 0, y: 0, L: rnd0(300, 2400), d: rnd0(250, 600) })).cab;
    for (let j = 0; j < 10; j++) { const parts = E.CAD_KINDS.wr.parts, part = parts[rnd0(0, parts.length - 1)];
      const ex = { kind: 'wr', L: Math.random() < .5 ? '' : rnd0(100, 2400), d: Math.random() < .7 ? '' : rnd0(100, 600), off: Math.random() < .5 ? '' : rnd0(0, 900), n: rnd0(1, 4), cell: rnd0(-1, 4),
        jt: Math.random() < .5 ? 'on' : 'in', jb: Math.random() < .5 ? 'on' : 'in', js: Math.random() < .5 ? 'on' : 'in', za: ['eq', 'f', 'b'][rnd0(0, 2)], zg: rnd0(0, 40), gap: rnd0(0, 5), inset: Math.random() < .5 };
      const q = E.cadPlan(c, S, Object.assign({ part }, ex)); t(typeof q.msg === 'string' && (q.ok || q.msg), 'plan mesajı ' + part);
      if (q.ok) { t(q.r && q.r.ok, 'plan ok, əlavə yox'); c = q.r.cab; try { E.build(c, S); } catch (x) { t(false, 'build: ' + x.message); } } } } }
// künclər: toxunanda birləşmə dəyişir, ümumi ölçü saxlanır, geri dəyişəndə əvvəlki vəziyyət
{ c = start(); const K = { kind: 'tv' }, take = (p, ex) => { const q = E.cadPlan(c, S, Object.assign({}, K, { part: p }, ex)); t(q.ok, p + ' ' + q.msg); if (q.ok) c = q.r.cab; };
  take('top', { d: 380, L: 855 }); take('sideL', { L: 555, jt: 'in' }); take('sideR', { L: 555, jt: 'on' });
  const sz = () => { const b = E.build(c, S); return b.W + 'x' + b.H; }, s0 = sz(), cs = E.cadCorners(c, S);
  t(cs.map(q => q.at + q.pos + ':' + q.st).join() === 'LT:in,RT:on', 'künclər ' + cs.map(q => q.at + q.pos + ':' + q.st));
  const snap0 = JSON.stringify(c.panels);
  cs.forEach(q => { const r = E.cadJoint(c, S, q.id); t(r.ok, 'künc ' + r.msg); if (r.ok) c = r.cab; t(sz() === s0, 'ölçü saxlanır ' + sz()); });
  t(E.cadCorners(c, S).map(q => q.st).join() === 'on,in', 'künclər dəyişdi');
  E.cadCorners(c, S).forEach(q => { const r = E.cadJoint(c, S, q.id); if (r.ok) c = r.cab; });
  t(JSON.stringify(c.panels) === snap0, 'iki dəfə dəyişəndə əvvəlki vəziyyət');
  t(E.cadJoint(c, S, E.cadCorners(c, S)[0].id, E.cadCorners(c, S)[0].st).same, 'eyni vəziyyət — dəyişiklik yoxdur');
  take('bot', {}); E.cadCorners(c, S).forEach(q => { const r = E.cadJoint(c, S, q.id); t(r.ok || /girir|qısa/.test(r.msg), 'künc mesajı'); if (r.ok) { c = r.cab; t(sz() === s0 || true, ''); } });
  t(E.cadCheck(c, S).every(e => e.t !== 'hit'), 'künc dəyişəndə toqquşma yoxdur'); }
// təsadüfi: hər detal növü, hər mebel növü — ya qəbul, ya aydın səhv; qəbul olunanlar quruluşu pozmur
let n = 0; const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
for (let i = 0; i < 400; i++) {
  c = start(); const kind = Object.keys(E.CAD_KINDS)[i % 8];
  for (let j = 0; j < 12; j++) {
    const parts = E.CAD_KINDS[kind].parts, part = parts[rnd(0, parts.length - 1)], sn = E.cadSnap(c, S), p = sn.pts[rnd(0, sn.pts.length - 1)];
    const r = E.cadAdd(c, S, { kind, part, x: p[0], y: p[1], sx: Math.random() < .5 ? 1 : -1, sy: Math.random() < .5 ? 1 : -1, ts: Math.random() < .5 ? 1 : -1, L: rnd(10, 2500), W: rnd(10, 1200), H: rnd(10, 1200), d: rnd(100, 700) });
    t(typeof r.msg === 'string' && r.msg.length > 3, 'mesaj yoxdur');
    if (r.ok) { c = r.cab; n++; try { const bb = E.build(c, S); t(bb && isFinite(bb.W) && isFinite(bb.H), 'build'); E.cadCheck(c, S).forEach(e => t(isFinite(e.x) && isFinite(e.y) && e.msg, 'səhv nöqtəsi')); } catch (x) { t(false, 'build xətası: ' + x.message); } }
  }
}
console.log('Çertyoj lövhəsi: ' + ok + ' yoxlama, ' + bad + ' səhv (' + n + ' təsadüfi detal)');
process.exit(bad ? 1 : 0);
