// Çertyoj lövhəsi: hazır şablonu (metal rəf, trümo, komod …) lövhəyə qoymaq.
// 1) bütün bölmələrin şablonları lövhəyə qoyulur; kəsim ölçüləri, furnitura, şüşə / güzgü sifarişi və xəbərdarlıqlar şablonun özü ilə eynidir;
// 2) yanbayan qoymaq, bir-birinə girmə, yerini dəyişmək, təkrarlamaq, silmək; 3) ölçünü dəyişəndə əl düzəlişləri qalır;
// 4) klassik şkaflar (qarderob, mətbəx modulu, komod, kombi) detallara çevrilir: menteşə, rels, tutacaq, qatlanan qapı, diaqonal künc.
const E = require('../www/js/engine.js'); const S = E.normSettings({});
let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; if (bad < 40) console.log('■ çertyoj şablon:', m); } };
const empty = () => E.normCabinet(E.newCabinet('cad', S), S);
const sig = b => b.parts.filter(p => !p.hidden && !p.metal && p.L > 0).map(p => [Math.round(Math.max(p.L, p.Wd)), Math.round(Math.min(p.L, p.Wd)), p.mat === 'back' ? 'b' : p.mat === 'facade' || p.fac || p.group === 'free-f' ? 'f' : 'k'].join('x')).sort().join(',');
const hwS = h => JSON.stringify({ h: h.hinges, g: h.hingesGlass || 0, a: h.hingesAlu || 0, f: h.hingesFold || 0, sl: h.slides, hd: h.handles, led: (h.acc || {}).led || 0, k: h.kacc || {} });
const ord = b => b.parts.filter(p => p.order).length;
const wn = b => b.warn.filter(w => !/Sərbəst konstruksiya/.test(w));

// ── 1) bütün şablonlar
const G = E.cadTplGroups(S), all = [].concat(...G.map(g => g.items.map(i => i.k)));
ok(!G.some(g => g.id === 'custom'), '«Sıfırdan» bölməsi siyahıda olmamalı');
ok(all.length >= 240, 'şablon az: ' + all.length);
ok(['loft', 'truClassic', 'truHollywood', 'drawers', 'open', 'hinged', 'base', 'kombi2', 'vanFloat', 'hallClassic', 'wicLClassic', 'shopClothes', 'lauLshape', 'bedClassic', 'tvWall', 'deskLam'].every(k => all.includes(k)), 'əsas şablonlar siyahıda yoxdur');
ok(!all.includes('kupe') && !all.some(k => /^kp/.test(k)), 'sürüşən qapılı kupe lövhəyə çevrilmir — siyahıda olmamalı');
all.forEach(k => {
  const t = E.normCabinet(E.newCabinet(k, S), S), free = Array.isArray(t.panels), bt = E.build(free && !t.handle.none && E.HANDLE_BY[t.handle.id].none ? Object.assign({}, t, { handle: Object.assign({}, t.handle, { pd: 0 }) }) : t, S);   // lövhədə tutacağı lövhənin özü təyin edir — basac boşluğu şablonla köçmür
  let r; try { r = E.cadTemplate(empty(), S, { key: k, x: 100, y: 50, z0: 0 }); } catch (e) { ok(false, k + ': xəta ' + e.message); return; }
  if (!r.ok) { ok(false, k + ': ' + r.msg); return; }
  const bb = E.build(r.cab, S);
  ok(sig(bt) === sig(bb), k + ': kəsim ölçüləri dəyişdi');
  ok(ord(bt) === ord(bb), k + ': şüşə / güzgü sifarişi ' + ord(bt) + ' → ' + ord(bb));
  if (free) { ok(hwS(bt.hw) === hwS(bb.hw), k + ': furnitura ' + hwS(bt.hw) + ' → ' + hwS(bb.hw)); ok(wn(bt).length === wn(bb).length, k + ': xəbərdarlıq ' + wn(bt).length + ' → ' + wn(bb).length); }
  else { const a = bt.hw, b = bb.hw, sl = h => Object.values(h.slides || {}).reduce((s, v) => s + (+v || 0), 0);
    ok(a.hinges === b.hinges && (a.hingesFold || 0) === (b.hingesFold || 0) && a.handles === b.handles && sl(a) === sl(b), k + ': klassik furnitura ' + [a.hinges, a.hingesFold, a.handles, sl(a)] + ' → ' + [b.hinges, b.hingesFold, b.handles, sl(b)]); }
  ok(r.cab.subs.length === 1 && r.cab.panels.every(q => q.sub === r.id && /^#1 /.test(q.name)), k + ': blok işarəsi / adı');
  // qabarit yazılan yerdən başlayır
  const o = bb.origin || { x: 0, y: 0, z: 0 }, P = bb.parts.filter(p => p.box && !p.hidden && p.group !== 'trim');   // bəzəkli tac yanlara çıxır
  ok(Math.abs(Math.min(...P.map(p => p.box.x + o.x)) - 100) < 1 && Math.abs(Math.min(...P.map(p => p.box.y + o.y)) - 50) < 1, k + ': blok yazılan nöqtədə deyil');
});

// ── 2) bəzək və sifariş blokun adı ilə; iki eyni şablon — açarlar təkrarlanmır
{ let c = empty(); let r = E.cadTemplate(c, S, { key: 'truHollywood', x: 0, y: 0 }); c = r.cab; const W = c.subs[0].size.W;
  r = E.cadTemplate(c, S, { key: 'truHollywood', x: W, y: 0 }); ok(r.ok, 'ikinci trümo yanına: ' + r.msg); c = r.cab;
  const b = E.build(c, S), mir = b.parts.filter(p => p.order && p.order.glass === 'mirror');
  ok(mir.length === 2 && mir.some(p => /^#1 /.test(p.name)) && mir.some(p => /^#2 /.test(p.name)), 'hər trümonun güzgüsü sifarişdə öz adı ilə: ' + mir.map(p => p.name));
  ok(new Set(b.parts.map(p => p.key)).size === b.parts.length, 'detal açarları təkrarlanır');
  ok(b.warn.some(w => /^#2 .*Trümo/.test(w) || /^#2 /.test(w)), 'blokun xəbərdarlığı nömrəsi ilə');
  ok((b.hw.kacc || {}).bulb > 0 && (b.hw.kacc || {}).bulb === 2 * (E.build(E.normCabinet(E.newCabinet('truHollywood', S), S), S).hw.kacc || {}).bulb, 'lampalar iki trümo üçün sayılmalı');
  const d = E.truDeco(c.subs[1].gen), sh = E.cadTplShift(c.subs[1]); ok(d.length && Number.isFinite(sh.x + sh.y + sh.z) && Math.abs(sh.x - W) < 2, '3D bəzək sürüşməsi: ' + JSON.stringify(sh));
  // girmə
  r = E.cadTemplate(c, S, { key: 'drawers', x: 200, y: 0 }); ok(!r.ok && /girir/.test(r.msg), 'detala girən şablon qoyulmamalı');
  // metal stelajın vint hesabı blokda da
  r = E.cadTemplate(c, S, { key: 'loft', x: 2 * W, y: 0 }); ok(r.ok, 'metal stelaj yanına'); const prj = { cabinets: [r.cab] }, cut = E.cutList(prj, S), cs = E.costing(prj, S, cut, E.nestAll(cut, S)); ok(cs, 'hesab qurulmalı'); }

// ── 3) yerini dəyiş, təkrarla, sil
{ let c = E.cadTemplate(empty(), S, { key: 'drawers', x: 0, y: 0 }).cab; const id = c.subs[0].id, W = c.subs[0].size.W;
  let r = E.cadTplMove(c, S, id, 500, 100); ok(r.ok && r.cab.subs[0].x === 500 && r.cab.subs[0].y === 100, 'yerini dəyiş: ' + r.msg);
  const b0 = E.build(c, S), b1 = E.build(r.cab, S); ok(sig(b0) === sig(b1), 'yer dəyişəndə ölçülər dəyişməməli');
  r = E.cadTplCopy(c, S, id, 'R'); ok(r.ok && r.cab.subs.length === 2 && r.cab.subs[1].x === W && r.cab.panels.filter(q => /^#2 /.test(q.name)).length === c.panels.length, 'sağına təkrarla: ' + r.msg); c = r.cab;
  r = E.cadTplCopy(c, S, id, 'U'); ok(r.ok && r.cab.subs[2].y === c.subs[0].size.H, 'üstünə təkrarla');
  r = E.cadTplCopy(c, S, id, 'R'); ok(!r.ok, 'təkrar başqa bloka girməməli');
  r = E.cadTplDel(c, S, id); ok(r.ok && r.cab.subs.length === 1 && !r.cab.panels.some(q => q.sub === id), 'sil');
  // detalları əl ilə silinən blok siyahıdan çıxır
  const c2 = E.clone(c); c2.panels = c2.panels.filter(q => q.sub !== c.subs[1].id); ok(E.normCabinet(c2, S).subs.length === 1, 'detalı qalmayan blok silinməli');
  const sid = c.subs[0].id, c3 = E.normCabinet(E.clone(c), S); ok(c3.subs[0].id === sid && c3.panels.filter(q => q.sub === sid).length === c.panels.filter(q => q.sub === sid).length, 'yaddaşdan sonra blok qalır'); }

// ── 4) ölçünü dəyiş: əl düzəlişləri qalır
{ const D0 = E.cadTplDims('loft', S); ok(D0 && D0.edit.W && D0.edit.H && D0.edit.D && D0.val.W === 1000, 'metal stelajın öz ölçüləri: ' + JSON.stringify(D0 && D0.val));
  const Dt = E.cadTplDims('truClassic', S); ok(Dt && Dt.edit.W && !Dt.edit.H && Dt.size.H > 700, 'trümoda hündürlük şablonun ümumi ölçüsü deyil — dəyişdirilmir: ' + JSON.stringify(Dt && Dt.edit));
  let c = E.cadTemplate(empty(), S, { key: 'loft', x: 0, y: 0 }).cab; const id = c.subs[0].id;
  const sh = c.panels.find(q => /^#1 Rəf/.test(q.name) && q.shape === 'rect'); sh.mat = 'facade'; c = E.normCabinet(c, S);
  const r = E.cadTplEdit(c, S, id, { W: 1300 }); ok(r.ok && Math.abs(r.cab.subs[0].size.W - 1300) < 30, 'en 1300: ' + r.msg + ' ' + (r.cab && r.cab.subs[0].size.W));
  ok(/əl düzəlişləri qaldı/.test(r.msg) && r.cab.panels.some(q => q.sub === id && /^#1 Rəf/.test(q.name) && q.mat === 'facade'), 'əl düzəlişi qalmalı: ' + r.msg);
  ok(r.cab.subs[0].x === 0 && r.cab.panels.every(q => !q.sub || /^#1 /.test(q.name)), 'blok yerində və adı ilə qalmalı');
  // klassik şkaf: ölçü dəyişir
  const k = E.cadTemplate(empty(), S, { key: 'drawers', x: 0, y: 0 }).cab, r2 = E.cadTplEdit(k, S, k.subs[0].id, { W: 1200 }); ok(r2.ok && Math.abs(r2.cab.subs[0].size.W - 1200) < 5, 'komodun eni 1200: ' + (r2.cab && r2.cab.subs[0].size.W)); }

// ── 5) klassik: diaqonal künc fırlanmış detallar yerində
{ const t = E.normCabinet(E.newCabinet('cornerDiag', S), S), bt = E.build(t, S), r = E.cadTemplate(empty(), S, { key: 'cornerDiag', x: 0, y: 0 }), bb = E.build(r.cab, S);
  const box = b => { const o = b.origin || { x: 0, y: 0, z: 0 }, P = b.parts.filter(p => p.box && !p.hidden), mn = ['x', 'z'].map(a => Math.min(...P.map(p => p.box[a]))); return b.parts.filter(p => p.rot || (p.free && p.free.rot)).map(p => [p.box.x - mn[0], p.box.z - mn[1], p.box.sx, p.box.sz].map(v => Math.round(v))); };
  const A = box(bt).map(String).sort(), B = box(bb).map(String).sort(); ok(A.length === 3 && A.every((v, i) => { const a = v.split(',').map(Number), b2 = (B[i] || '').split(',').map(Number); return a.every((x, j) => Math.abs(x - b2[j]) <= 1); }), 'diaqonal künc: fırlanmış qapı və sokol ' + A + ' / ' + B);
  const fl = E.cadTemplate(empty(), S, { key: 'cornerWall', x: 0, y: 0 }); ok(fl.cab.panels.some(q => q.fold === 'leaf') && E.build(fl.cab, S).hw.hingesFold === 2, 'qatlanan qapı: 90° künc petləsi');
  const kb = E.cadTemplate(empty(), S, { key: 'base', x: 0, y: 0 }); ok(/ayaqlar/.test(kb.msg) && /üstlüy/.test(kb.msg), 'mətbəx modulu: ayaq və üstlük ayrıca — bildiriş: ' + kb.msg); }

// ── 6) yalnız sərbəst konstruksiyada; tanınmayan şablon
{ const cl = E.normCabinet(E.newCabinet('hinged', S), S); ok(!E.cadTemplate(cl, S, { key: 'loft', x: 0, y: 0 }).ok, 'klassik şkafa şablon qoyulmamalı');
  ok(!E.cadTemplate(empty(), S, { key: 'kupe', x: 0, y: 0 }).ok && !E.cadTemplate(empty(), S, { key: 'yox', x: 0, y: 0 }).ok, 'kupe / tanınmayan şablon qoyulmamalı');
  const lf = E.normCabinet(E.newCabinet('loft', S), S), r = E.cadTemplate(lf, S, { key: 'drawers', x: 2000, y: 0 }); ok(r.ok && r.cab.gen && r.cab.subs.length === 1, 'şablon şkafın öz lövhəsinə də qoyulur (öz parametrləri qalır)'); }

console.log(bad ? 'çertyoj şablon: ' + bad + ' problem (' + n + ' yoxlama)' : `çertyoj şablon: problem yoxdur (${n} yoxlama, ${all.length} şablon)`);
process.exit(bad ? 1 : 0);
