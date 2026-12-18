// Çertyoj lövhəsi: detalları nöqtədən-nöqtəyə ölçü ilə çəkmək, toqquşma və aralıq yoxlaması
const E = require('../www/js/engine.js'); const S = E.normSettings({});
let ok = 0, bad = 0; const t = (cond, msg) => { if (cond) ok++; else { bad++; console.log('✗', msg); } };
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
