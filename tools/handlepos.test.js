// Yuxarı açılan qapıda tutacaq aşağıda, ortada; istifadəçi dəyişə bilir (adi şkaf, sərbəst panel, TV qapıları)
const E = require('../www/js/engine.js');
let bad = 0, checks = 0;
const ok = (c, m, x) => { checks++; if (!c) { bad++; console.log('■ tutacaq:', m, x !== undefined ? JSON.stringify(x).slice(0, 300) : ''); } };
const S = E.normSettings({});
// 1) adi üst şkaf, qaldırıcı mexanizm
let c = E.newCabinet('wallAnt', S); c.W = 800; c.H = 400; c.elev = 1600; c.klift = 'HK'; c.handle = { id: 'bar-128', fin: 'chrome' };
c = E.normCabinet(c, S);
let b = E.build(c, S), d = b.parts.find(p => p.group === 'door' && p.lift);
ok(d && d.handle, 'qaldırıcılı qapı / tutacaq yoxdur', b.parts.filter(p => p.group === 'door').map(p => p.name));
if (d && d.handle) { ok(d.handle.v < d.box.sy / 2 && Math.abs(d.handle.u - d.box.sx / 2) < 1 && d.handle.orient === 'h', 'qaldırıcılı qapı: tutacaq aşağı-ortada deyil', d.handle);
  c.mods = Object.assign({}, c.mods, { [d.key]: { handle: { id: 'bar-128', fin: 'chrome', pos: 'top' } } });
  const d2 = E.build(E.normCabinet(c, S), S).parts.find(p => p.key === d.key);
  ok(d2.handle.v > d2.box.sy / 2, 'qaldırıcılı qapı: «yuxarı» seçimi işləmir', d2.handle); }
// 2) sərbəst panel qapısı
const mk = (extra) => { let f = E.newCabinet('free', S); f.kind = 'free'; f.handle = { id: 'bar-128', fin: 'chrome' };
  f.panels = [E.fpanel(Object.assign({ name: 'Q', shape: 'rect', w: 600, h: 400, orient: 'front', x: 300, y: 800, z: 300, hw: 'door', hinge: 'L', fac: true }, extra))];
  f = E.normCabinet(f, S); return E.build(f, S).parts.find(p => p.fhw === 'door'); };
let p = mk({ op: 'up' }); ok(p && p.handle && p.handle.v < 200 && Math.abs(p.handle.u - 300) < 1, 'sərbəst yuxarı açılan qapı: aşağı-ortada deyil', p && p.handle);
p = mk({ op: 'down' }); ok(p && p.handle && p.handle.v > 200 && Math.abs(p.handle.u - 300) < 1, 'sərbəst aşağı açılan qapı: yuxarı-ortada deyil', p && p.handle);
p = mk({ op: 'up', hp: 'top' }); ok(p && p.handle && p.handle.v > 200, 'sərbəst qapı: hp=top işləmir', p && p.handle);
p = mk({ op: 'up', hp: 'center' }); ok(p && p.handle && Math.abs(p.handle.v - 200) < 1, 'sərbəst qapı: hp=center işləmir', p && p.handle);
p = mk({ hp: 'xx' }); ok(p && p.handle, 'yanlış hp');
// 3) TV simmetrik divar: üst qapılar standart yuxarı açılır → tutacaq aşağıda; hp dəyişir
let tv = Object.assign(E.PRESETS.tvSym.make(S), { kind: 'tvSym' }); tv = E.normCabinet(tv, S); tv.handle = { id: 'bar-128', fin: 'chrome' };
if (tv.gen && tv.gen.dr && tv.gen.dr.u0) {
  tv.panels = E.genPanels(tv.gen); let up = E.build(tv, S).parts.filter(q => q.fhw === 'door' && q.lift && q.handle);
  ok(up.length && up.every(q => q.handle.v < q.box.sy / 2), 'TV üst qapılar: tutacaq aşağıda deyil', up.map(q => q.handle && q.handle.v));
  tv.gen.dr.u0.hp = 'top'; tv = E.normCabinet(tv, S); tv.panels = E.genPanels(tv.gen);
  up = E.build(tv, S).parts.filter(q => q.fhw === 'door' && q.lift && q.handle);
  ok(up.some(q => q.handle.v > q.box.sy / 2), 'TV qapısı: hp=top işləmir');
} else ok(false, 'TV sym qurulmadı', tv.gen);
// 4) daraq (oval başlı reykalar) CNC naxışı
[['reed', 60], ['reedFull', 0]].forEach(([pid, f]) => { const P = E.cncPaths({ p: pid, f, s: 30 }, 400, 700), m = pid === 'reed' ? 60 : 10;
  ok(P.length >= 8 && P.length <= 14 && P.every(q => q.closed), pid + ': reyka sayı / kontur', P.length);
  ok(P.every(q => q.pts.every(([u, v]) => u >= m - 0.5 && u <= 400 - m + 0.5 && v >= m - 0.5 && v <= 700 - m + 0.5)), pid + ': reyka çərçivədən çıxır');
  ok(P.every(q => { const vs = q.pts.map(x => x[1]); return Math.max(...vs) - Math.min(...vs) > 500; }), pid + ': reyka qısadır'); });
ok(E.cncStepOf('reed', 0, S) === 30 && E.cncStepOf('reed', 45, S) === 45 && E.cncStepOf('classic', 0, S) === S.cncStep, 'cncStepOf');
let rc = E.newCabinet('hinged', S); rc = E.normCabinet(rc, S); const dk = E.build(rc, S).parts.find(q => q.group === 'door');
if (dk) { rc.mods = { [dk.key]: { style: 'cnc', cnc: { p: 'reed' } } }; rc = E.normCabinet(rc, S); const d3 = E.build(rc, S).parts.find(q => q.key === dk.key);
  ok(d3.ops && d3.ops.cnc && d3.ops.cnc.p === 'reed' && d3.ops.cnc.s === 30, 'adi qapıda daraq naxışı', d3.ops && d3.ops.cnc); } else ok(false, 'qapı yoxdur');
console.log(bad ? `tutacaq: ${bad}/${checks} XƏTA` : `tutacaq: ${checks} yoxlama keçdi`); process.exit(bad ? 1 : 0);
