// Eskiz: barmaq izi → xətt → şkaf. Şkaf adi qalmalıdır (köhnə redaktorlar, kəsim, 3D eyni məlumatla işləyir)
const assert = require('assert'); const E = require('../www/js/engine.js'); const S = E.normSettings({});
let n = 0; const ok = (c, m) => { n++; assert.ok(c, m); };
// 1. xəttin tanınması
const L = E.sketchLine;
ok(L([[0, 0], [5, 3]]) === null && L([[0, 0], [50, 2]]) === null && L([[0, 0], [70, 2]]).o === 'h', 'qısa xətt toxunuş sayılmalıdır');
let l = L([[100, 1000], [500, 1030], [900, 990]]); ok(l && l.o === 'h' && l.y === 1000 && l.x0 === 100 && l.x1 === 900, 'əyri üfüqi: ' + JSON.stringify(l));
l = L([[700, 100], [730, 900], [690, 1800]]); ok(l && l.o === 'v' && l.x === 700, 'əyri şaquli: ' + JSON.stringify(l));
l = L([[0, 0], [300, 290], [600, 600]]); ok(l && l.o === 'd' && l.x1 === 0 && l.y2 === 600, 'çəp xətt: ' + JSON.stringify(l));
ok(L([[0, 0], [300, 0], [300, 300], [0, 300], [0, 600]]) === null && L([[0, 0], [200, 400], [400, 0], [600, 400]]) === null, 'əyri / cızma-qara tanınmamalıdır');
ok(L([[0, 0], [600, 270]]) && L([[0, 0], [600, 270]]).o === 'h', '24° hələ üfüqidir');
ok(L([[0, 0], [600, 300]]).o === 'd', '27° artıq çəpdir');
ok(L([[0, 0], [NaN, 5], [400, 0]]).o === 'h' && L(null) === null && L([[1, 2]]) === null, 'səhv nöqtələr');
// 2. boş çərçivə
let c = E.sketchBlank(S, 2400, 2600, 600);
ok(c.W === 2400 && c.H === 2600 && c.D === 600 && c.sections.length === 1 && c.sections[0].mode === 'manual' && !c.sections[0].items.length && c.doors.type === 'none', 'boş eskiz');
const ap = (ln, want) => { const r = E.sketchApply(c, S, ln); assert.strictEqual(r.ok, want !== false, r.msg); if (r.ok) c = r.cab; return r; };
// 3. arakəsmələr
ap({ o: 'v', x: 800, y0: 100, y1: 2400 });
let b = E.build(c, S);
ok(c.sections.length === 2 && Math.abs(b.secs[0].x1 + b.t / 2 - 800) < 1, 'arakəsmə çəkilən yerdə: ' + (b.secs[0].x1 + b.t / 2));
ok(/artıq var/.test(ap({ o: 'v', x: 820, y0: 0, y1: 2000 }, false).msg), 'yaxın ikinci arakəsmə');
ok(/dar/.test(ap({ o: 'v', x: 70, y0: 0, y1: 2000 }, false).msg), 'çox dar bölmə');
ok(/içində deyil/.test(ap({ o: 'v', x: 3000, y0: 0, y1: 2000 }, false).msg), 'çöldəki xətt');
ap({ o: 'v', x: 1600, y0: 0, y1: 2000 });
b = E.build(c, S); ok(c.sections.length === 3 && Math.abs(b.secs[1].x1 + b.t / 2 - 1600) < 1 && Math.abs(b.secs[2].x1 - (2400 - b.t)) < 1, 'ikinci arakəsmə; eni dəyişmir');
// 4. antresol: yuxarıda bütün eni boyu
let r = ap({ o: 'h', y: 2150, x0: 50, x1: 2350 }); ok(c.antresol === 450 && /Antresol/.test(r.msg), 'antresol: ' + c.antresol);
ok(/artıq var/.test(ap({ o: 'h', y: 2170, x0: 30, x1: 2380 }, false).msg), 'ikinci antresol');
// 5. rəf: yalnız toxunduğu bölmələrdə
r = ap({ o: 'h', y: 1500, x0: 100, x1: 700 });
b = E.build(c, S);
ok(c.sections[0].items.length === 1 && c.sections[1].items.length === 0, 'rəf yalnız 1-ci bölmədə');
ok(Math.abs(b.secs[0].shelves[0] + b.t / 2 - 1500) <= 1, 'rəf çəkilən hündürlükdə: ' + b.secs[0].shelves[0]);
r = ap({ o: 'h', y: 1000, x0: 100, x1: 1500 }); ok(c.sections[0].items.length === 2 && c.sections[1].items.length === 1 && /bölmə 1, bölmə 2/.test(r.msg), 'iki bölməni keçən rəf: ' + r.msg);
ok(/artıq var/.test(ap({ o: 'h', y: 1010, x0: 100, x1: 700 }, false).msg), 'eyni yerdə ikinci rəf');
{ const r3 = E.sketchApply(c, S, { o: 'h', y: 2300, x0: 900, x1: 1500 }), bq = r3.ok && E.build(r3.cab, S), sc1 = E.build(c, S).secs[1];
  ok(r3.ok && r3.cab.xp.length === 1 && r3.cab.xp[0].x1 === sc1.x0 && r3.cab.xp[0].x2 === sc1.x1 && r3.cab.xp[0].y1 === 2300 && bq.parts.some(p => p.name === 'Rəf (əlavə)'), 'antresolun içinə rəf (əlavə panel): ' + r3.msg); }
ok(/yaxındır/.test(ap({ o: 'h', y: 110, x0: 100, x1: 700 }, false).msg), 'alt panelə çox yaxın rəf');
// 5b. kənar hallar: qısa yuxarı xətt antresol deyil; qonşu bölməyə az girən xətt ona rəf qoymur; boşluğun sərhədi rəfin üst üzüdür
{ let q = E.sketchBlank(S, 2400, 2600, 600);
  q = E.sketchApply(q, S, { o: 'v', x: 800, y0: 0, y1: 2500 }).cab; q = E.sketchApply(q, S, { o: 'v', x: 1600, y0: 0, y1: 2500 }).cab;
  let r2 = E.sketchApply(q, S, { o: 'h', y: 2150, x0: 850, x1: 1550 });
  ok(r2.ok && r2.cab.antresol === 0 && r2.cab.sections[1].items.length === 1, 'qısa yuxarı xətt rəfdir, antresol deyil: ' + r2.msg);
  r2 = E.sketchApply(q, S, { o: 'h', y: 1200, x0: 100, x1: 900 });
  ok(r2.ok && r2.cab.sections[0].items.length === 1 && r2.cab.sections[1].items.length === 0, 'qonşuya az girən xətt ona rəf qoymur');
  const bq = E.build(r2.cab, S), sy = bq.secs[0].shelves[0], cu = E.sketchCellAt(bq, 0, sy + 200), cd = E.sketchCellAt(bq, 0, sy - 200);
  ok(cu.a === sy + bq.t && cd.b === sy, 'boşluq rəfin üst/alt üzündən başlayır: ' + JSON.stringify([cu, cd, sy]));
  // təkrar siyirmə seçimi əvvəlkini əvəz edir (ikiləşmir)
  let q2 = E.sketchCell(q, S, 0, 500, 'drawers', 3).cab; q2 = E.sketchCell(q2, S, 0, 300, 'drawers', 2).cab;
  ok(q2.sections[0].items.filter(i => i.type === 'drawer').length === 1 && q2.sections[0].items.find(i => i.type === 'drawer').count === 2, 'siyirmə əvəz olundu: ' + JSON.stringify(q2.sections[0].items));
  // bərabər aralıqlı rəflər
  const q3 = E.sketchCell(q, S, 1, 1000, 'shelves', 3).cab, b3 = E.build(q3, S), ys = [b3.innerBot - b3.t].concat(b3.secs[1].shelves, [b3.mainTop]);
  const gaps = ys.slice(1).map((y, i) => y - (ys[i] + b3.t));
  ok(Math.max(...gaps) - Math.min(...gaps) <= 1.5, 'rəf aralıqları bərabərdir: ' + gaps);
  // birləşmə: sabit enlər cəmlənir (+ arakəsmənin qalınlığı)
  const bm = E.build(q, S), w1 = bm.secs[1].w, w2 = bm.secs[2].w, qm = E.sketchPart(q, S, 'part:1', 'del').cab;
  ok(qm.sections[1].w === Math.round((w1 + w2 + bm.t) * 2) / 2, 'birləşən bölmənin eni: ' + qm.sections[1].w + ' ≠ ' + (w1 + w2 + bm.t));
}
// 6. boşluq: siyirmə, asılqan, rəf, boşalt
const ce = (si, y, act, k, want) => { const q = E.sketchCell(c, S, si, y, act, k); assert.strictEqual(q.ok, want !== false, q.msg); if (q.ok) c = q.cab; return q; };
b = E.build(c, S); let cell = E.sketchCellAt(b, 1, 500);
ok(cell.a === b.innerBot && Math.abs(cell.b - b.secs[1].shelves[0]) < 0.6, 'boşluğun sərhədləri');
ok(E.sketchCellAt(b, 1, 2300).ant, 'antresol boşluğu');
ce(1, 500, 'drawers', 3);
b = E.build(c, S);
ok(b.secs[1].drawers.length === 3 && b.secs[1].drawers[0].y0 === b.innerBot && Math.abs(b.secs[1].drawers[2].y1 - b.secs[1].shelves[0]) < 2 && b.secs[1].shelves.length === 1, '~900 mm boşluğu 3 siyirmə doldurur: ' + b.secs[1].drawers[0].hd);
ce(2, 500, 'drawers', 2);   // böyük boşluq (bütün hündürlük): standart siyirmə + üstünə rəf
b = E.build(c, S);
ok(b.secs[2].drawers.length === 2 && b.secs[2].drawers[0].hd === S.drawerH && b.secs[2].shelves.length === 1 && Math.abs(b.secs[2].shelves[0] - (b.innerBot + 2 * S.drawerH)) < 1, 'böyük boşluqda standart siyirmə və rəf: ' + b.secs[2].drawers[0].hd);
ok(!b.warn.length, 'xəbərdarlıq yoxdur: ' + b.warn.join('; '));
ce(0, 1250, 'drawers', 2);   // kiçik boşluq (1000–1500 arası): siyirmələr doldurur
b = E.build(c, S); const dd = b.secs[0].drawers;
ok(dd.length === 2 && dd[1].y1 <= b.secs[0].shelves[1] + 0.5 && dd[1].y1 > b.secs[0].shelves[1] - 2, 'siyirmələr boşluğu doldurur');
ce(2, 1200, 'rod');
b = E.build(c, S); ok(b.rods.some(q => q.sec === 2 && Math.abs(q.y - (b.mainTop - 50)) < 1), 'asılqan boşluğun üstündə');
{ const q = E.sketchCell(c, S, 0, 1250, 'rod'); ok(q.ok && /qısa paltar/.test(q.msg), 'orta boşluqda asılqan xəbərdarlıqla: ' + q.msg); }
ok(/azdır/.test(E.sketchCell(E.sketchBlank(S, 800, 500, 400), S, 0, 200, 'rod').msg), 'kiçik boşluqda asılqan olmur');
ce(2, 1200, 'shelves', 2);
b = E.build(c, S); ok(b.secs[2].shelves.length === 3 && b.rods.some(q => q.sec === 2), 'rəf əlavə olundu, asılqan qaldı');
ce(1, 500, 'empty');
b = E.build(c, S); ok(b.secs[1].drawers.length === 0 && b.secs[1].shelves.length === 1, 'boşalt: siyirmələr getdi, rəf qaldı');
ok(!ce(0, 2300, 'drawers', 1, false).ok, 'antresol boşluğuna siyirmə');
ok(/azdır/.test(ce(0, 1250, 'drawers', 12, false).msg), '12 siyirmə sığmır');
// 7. xətt menyusu
const pa = (key, act, v, want) => { const q = E.sketchPart(c, S, key, act, v); assert.strictEqual(q.ok, want !== false, q.msg); if (q.ok) c = q.cab; return q; };
const shId = c.sections[2].items.find(i => i.type === 'shelf').id;
pa('sh:' + shId, 'at', 600); ok(c.sections[2].items.find(i => i.id === shId).at === 600, 'rəfin hündürlüyü');
ok(!pa('sh:' + shId, 'at', 5000, false).ok, 'hündürlük hədd');
pa('sh:' + shId, 'rod'); ok(c.sections[2].items.find(i => i.id === shId).type === 'rod', 'rəf → asılqan');
const sh2 = c.sections[2].items.find(i => i.type === 'shelf').id; const nb = c.sections[2].items.length;
pa('sh:' + sh2, 'del'); ok(c.sections[2].items.length === nb - 1, 'rəf silindi');
b = E.build(c, S); const w01 = b.secs[0].w + b.secs[1].w;
pa('part:0', 'w', 700); b = E.build(c, S); ok(c.sections[0].w === 700 && Math.abs(b.secs[0].w + b.secs[1].w - w01) < 1, 'arakəsmənin yeri');
ok(!pa('part:0', 'w', 50, false).ok && !pa('part:9', 'w', 500, false).ok, 'arakəsmə hədləri');
pa('ant:' + c.sections[0].id, 'h', 500); ok(c.antresol === 500, 'antresolun hündürlüyü');
ok(!pa('ant:x', 'h', 5000, false).ok, 'antresol hədd');
pa('part:1', 'del'); b = E.build(c, S); ok(c.sections.length === 2 && Math.abs(b.secs[1].x1 - (2400 - b.t)) < 1, 'arakəsmə silindi, en saxlanıldı');
pa('antresol', 'del'); ok(c.antresol === 0, 'antresol silindi');
ok(/adi qaydada/.test(pa('dr:x:0', 'del', 0, false).msg), 'siyirmə xətt deyil');
// 8. köhnə (hazır düzülüşlü) şkafda eskiz: görünüş dəyişmədən əl ilə düzülüşə keçir, üstünə əlavə olunur
const k = E.newCabinet('kupe', S), bk = E.build(k, S), s0 = bk.secs[0].shelves.slice();
k.mods = { ['sh:' + k.sections[0].id + ':1']: { Wd: 300 } };
const map = E.secToManual(k, S, 0);
const bk2 = E.build(k, S);
ok(k.sections[0].mode === 'manual' && JSON.stringify(bk2.secs[0].shelves) === JSON.stringify(s0), 'əl ilə düzülüşə keçəndə rəflər yerində qaldı');
ok(Object.keys(k.mods).length === 1 && k.mods[map['sh:' + k.sections[0].id + ':1']], 'detal dəyişiklikləri yeni açara köçdü');
r = E.sketchApply(E.newCabinet('kupe', S), S, { o: 'h', y: 1130, x0: 60, x1: 500 });
ok(r.ok && r.cab.sections[0].mode === 'manual' && E.build(r.cab, S).secs[0].shelves.length === s0.length + 1, 'hazır şkafa rəf əlavə: ' + r.msg);
r = E.sketchPart(E.newCabinet('kupe', S), S, 'sh:' + k.sections[0].id + ':0', 'del');
ok(!r.ok, 'başqa şkafın açarı tapılmamalıdır');
const k3 = E.newCabinet('kupe', S); r = E.sketchPart(k3, S, 'sh:' + k3.sections[0].id + ':0', 'del');
ok(r.ok && E.build(r.cab, S).secs[0].shelves.length === s0.length - 1, 'hazır düzülüşdə rəf silinir: ' + r.msg);
// 9. künc / sərbəst şkaf — eskiz yoxdur
['corner', 'free'].forEach(kind => { const kc = E.normCabinet({ kind: kind === 'corner' ? 'cornerL' : 'free' }, S); if (E.isCornerKind(kc.kind) || E.isFreeKind(kc.kind)) ok(!E.sketchApply(kc, S, { o: 'v', x: 500 }).ok && !E.sketchCell(kc, S, 0, 500, 'rod').ok, kind + ' şkafda eskiz olmamalıdır'); });
// 10. nəticə adi şkafdır: normallaşdırmadan sonra eyni qalır, kəsim siyahısı və yığım işləyir
const cn = E.normCabinet(JSON.parse(JSON.stringify(c)), S);
ok(JSON.stringify(E.build(cn, S).parts.map(p => [p.key, p.L, p.Wd])) === JSON.stringify(E.build(c, S).parts.map(p => [p.key, p.L, p.Wd])), 'yenidən normallaşdırma şkafı dəyişmir');
const pr = E.normProject({ cabinets: [c] }, S), cut = E.cutList(pr, S, false);
ok(cut.groups.reduce((a, g) => a + g.count, 0) > 8, 'kəsim siyahısı');
ok(E.assemblyPlan(E.build(c, S), S).steps.length > 2, 'yığım təlimatı');
// 12. yarımçıq arakəsmə, antresol içi, çəp panel, kənarlardan böyütmə
{ let q = E.sketchBlank(S, 1800, 2400, 600);
  const A = (ln, w) => { const r = E.sketchApply(q, S, ln); assert.strictEqual(r.ok, w !== false, r.msg); if (r.ok) q = r.cab; return r; };
  A({ o: 'h', y: 1200, x0: 30, x1: 1770 });   // bütün eni boyu rəf (1 bölmə)
  let b = E.build(q, S); const sh = b.secs[0].shelves[0];
  // rəfdən yuxarıya — yarımçıq arakəsmə
  let r = A({ o: 'v', x: 900, y0: 1250, y1: 2250 });
  b = E.build(q, S); let xp = b.parts.filter(p => p.name === 'Arakəsmə (əlavə)');
  ok(q.sections.length === 1 && xp.length === 1 && Math.abs(xp[0].box.y - (sh + b.t)) < 0.6 && Math.abs(xp[0].box.y + xp[0].box.sy - b.innerTop) < 0.6 && Math.abs(xp[0].box.x + b.t / 2 - 900) < 0.6, 'yarımçıq arakəsmə rəfdən üstə qədər: ' + r.msg);
  ok(xp[0].L === Math.round((b.innerTop - sh - b.t) * 2) / 2 && xp[0].Wd === b.partD, 'yarımçıq arakəsmənin ölçüsü');
  ok(/artıq var/.test(A({ o: 'v', x: 915, y0: 1300, y1: 2200 }, false).msg), 'eyni yerdə ikinci yarımçıq arakəsmə');
  // yarımçıq arakəsmənin yanında qısa rəf: yalnız sol hissədə
  r = A({ o: 'h', y: 1800, x0: 60, x1: 860 });
  b = E.build(q, S); let rs = b.parts.filter(p => p.name === 'Rəf (əlavə)');
  ok(rs.length === 1 && Math.abs(rs[0].box.y + b.t / 2 - 1800) < 0.6 && Math.abs(rs[0].box.x - b.secs[0].x0) < 0.6 && Math.abs(rs[0].box.x + rs[0].box.sx - (900 - b.t / 2)) < 0.6, 'qısa rəf arakəsməyə qədər: ' + r.msg);
  // bütün eni keçən xətt arakəsmədə iki hissəyə bölünür
  r = A({ o: 'h', y: 2000, x0: 40, x1: 1760 });
  b = E.build(q, S); ok(b.parts.filter(p => p.name === 'Rəf (əlavə)').length === 3, 'arakəsmədən keçən rəf iki hissədir: ' + r.msg);
  // aşağıdan yuxarı — rəfdən keçən yarımçıq arakəsmə: iki hissə
  let q2 = E.sketchBlank(S, 1800, 2400, 600); q2 = E.sketchApply(q2, S, { o: 'h', y: 1200, x0: 30, x1: 1770 }).cab;
  q2 = E.sketchApply(q2, S, { o: 'h', y: 1900, x0: 30, x1: 1770 }).cab;
  r = E.sketchApply(q2, S, { o: 'v', x: 600, y0: 120, y1: 1820 }); const b2 = E.build(r.cab, S), sh2 = b2.secs[0].shelves[0];
  ok(Math.abs(Math.max(...b2.parts.filter(p => p.name === 'Arakəsmə (əlavə)').map(p => p.box.y + p.box.sy)) - b2.secs[0].shelves[1]) < 0.6, 'uc 120 mm-dəki rəfə yapışdı');
  { const r5 = E.sketchApply(q2, S, { o: 'v', x: 900, y0: 900, y1: 1800 }), b5 = E.build(r5.cab, S), p5 = b5.parts.filter(p => p.name === 'Arakəsmə (əlavə)').sort((m, n) => m.box.y - n.box.y);
    ok(r5.ok && p5.length === 2 && Math.abs(p5[0].box.y - b5.innerBot) < 0.6, 'havada başlayan uc aşağıdakı ilk lövhəyə qədər uzanır: ' + r5.msg); }
  { const r4 = E.sketchApply(q2, S, { o: 'v', x: 600, y0: 1300, y1: 1600 }), b4 = E.build(r4.cab, S), p4 = b4.parts.find(p => p.name === 'Arakəsmə (əlavə)');
    ok(r4.ok && Math.abs(p4.box.y - sh2 - b4.t) < 0.6 && Math.abs(p4.box.y + p4.box.sy - b4.secs[0].shelves[1]) < 0.6, 'havada bitən uc sonrakı lövhəyə qədər uzanır: ' + r4.msg); }
  const pp = b2.parts.filter(p => p.name === 'Arakəsmə (əlavə)').sort((m, n) => m.box.y - n.box.y);
  ok(r.ok && pp.length === 2 && Math.abs(pp[0].box.y - b2.innerBot) < 0.6 && Math.abs(pp[0].box.y + pp[0].box.sy - sh2) < 0.6 && Math.abs(pp[1].box.y - sh2 - b2.t) < 0.6, 'rəfdən keçən arakəsmə hissələrə bölündü: ' + r.msg);
  // tam hündürlük → bölmə bölünür, əlavə üfüqi panel də ikiyə bölünür
  let q3 = E.sketchBlank(S, 1800, 2400, 600); q3.xp = [{ id: 'h1', x1: 18, y1: 1500, x2: 1782, y2: 1500 }]; q3 = E.normCabinet(q3, S);
  r = E.sketchApply(q3, S, { o: 'v', x: 900, y0: 100, y1: 2380 });
  ok(r.ok && r.cab.sections.length === 2 && r.cab.xp.length === 2 && r.cab.xp.every(v => Math.max(v.x1, v.x2) <= 900 - 8.5 || Math.min(v.x1, v.x2) >= 900 + 8.5), 'tam arakəsmə əlavə rəfi böldü: ' + JSON.stringify(r.cab.xp));
  // xana menyusu: yarımçıq hissədə siyirmə olmur, rəf və arakəsmə əlavə panel olur
  b = E.build(q, S);
  ok(/yarımçıq/.test(E.sketchCell(q, S, 0, 1500, 'drawers', 2, 1300).msg), 'yarımçıq hissədə siyirmə olmamalıdır');
  r = E.sketchCell(q, S, 0, 1500, 'shelves', 1, 1300); ok(r.ok && E.build(r.cab, S).parts.filter(p => p.name === 'Rəf (əlavə)').length === 4, 'yarımçıq hissəyə rəf: ' + r.msg);
  r = E.sketchCell(q, S, 0, 600, 'parts', 2, 900); const bp = r.ok && E.build(r.cab, S);
  ok(r.ok && bp.parts.filter(p => p.name === 'Arakəsmə (əlavə)').length === 3, 'aşağı xanaya 2 arakəsmə: ' + r.msg);
  { const vv = bp.parts.filter(p => p.name === 'Arakəsmə (əlavə)' && p.box.y < 1000).map(p => p.box.x).sort((m, n) => m - n), xs2 = [bp.secs[0].x0 - bp.t].concat(vv, [bp.secs[0].x1]);
    const gp = xs2.slice(1).map((v, i) => v - xs2[i] - bp.t); ok(vv.length === 2 && Math.max(...gp) - Math.min(...gp) <= 1.5, 'arakəsmə aralıqları bərabərdir: ' + gp); }
  r = E.sketchCell(q, S, 0, 1500, 'empty', 1, 1300); ok(r.ok && r.cab.xp.length === q.xp.length, 'boş hissədə boşalt heç nəyi silmir');
  r = E.sketchCell(q, S, 0, 1900, 'empty', 1, 400); ok(r.ok && r.cab.xp.length === q.xp.length, 'qonşu panellər silinmir (yalnız içindəkilər)');
  // antresol içi
  let qa = E.sketchBlank(S, 2400, 2600, 600); qa = E.sketchApply(qa, S, { o: 'v', x: 1200, y0: 100, y1: 2580 }).cab; qa = E.sketchApply(qa, S, { o: 'h', y: 2150, x0: 40, x1: 2360 }).cab;
  const ba = E.build(qa, S);
  r = E.sketchCell(qa, S, 0, 2350, 'parts', 1, 600); const bb = r.ok && E.build(r.cab, S), ap2 = bb && bb.parts.find(p => p.name === 'Arakəsmə (əlavə)');
  ok(r.ok && ap2 && Math.abs(ap2.box.y - (ba.antY + ba.t)) < 0.6 && Math.abs(ap2.box.y + ap2.box.sy - ba.innerTop) < 0.6, 'antresola arakəsmə: ' + r.msg);
  ok(/Antresolda/.test(E.sketchCell(qa, S, 0, 2350, 'drawers', 1, 600).msg), 'antresolda siyirmə olmur');
  r = E.sketchCell(qa, S, 1, 2350, 'shelves', 1, 1800); ok(r.ok && E.build(r.cab, S).parts.some(p => p.name === 'Rəf (əlavə)' && p.box.y > ba.antY), 'antresola rəf: ' + r.msg);
  r = E.sketchApply(qa, S, { o: 'v', x: 600, y0: 2200, y1: 2560 }); ok(r.ok && r.cab.xp.length === 1 && r.cab.sections.length === 2, 'antresolda çəkilən arakəsmə yalnız antresolda: ' + r.msg);
  // çəp panel: uclar lövhələrə yapışır
  let qd = E.sketchBlank(S, 1200, 2000, 600); const bd = E.build(qd, S);
  r = E.sketchApply(qd, S, { o: 'd', x1: 40, y1: 600, x2: 1150, y2: 1150 });
  const dp = r.ok && E.build(r.cab, S).parts.find(p => p.name === 'Çəp panel');
  ok(r.ok && dp && r.cab.xp[0].x1 === bd.secs[0].x0 && r.cab.xp[0].x2 === bd.secs[0].x1 && dp.slant.ang > 20 && dp.slant.ang < 30 && /bucaq/.test(E.opsText(dp.ops)), 'çəp panel yapışdı: ' + r.msg + ' ' + JSON.stringify(r.cab && r.cab.xp));
  ok(Math.abs(dp.L - Math.hypot(r.cab.xp[0].x2 - r.cab.xp[0].x1, r.cab.xp[0].y2 - r.cab.xp[0].y1)) < 0.6 && dp.Wd === bd.partD, 'çəp panelin ölçüsü');
  const prd = E.normProject({ cabinets: [r.cab] }, S);
  ok(E.cutList(prd, S, false).groups.some(g => g.rows.some(w => w.name === 'Çəp panel')), 'çəp panel kəsim siyahısında');
  ok(E.frontPrims(E.build(r.cab, S), {}).prims.some(p => p.t === 'poly' && p.part === 'xp:' + r.cab.xp[0].id), 'çəp panel çertyojda');
  ok(/qısadır/.test(E.sketchApply(qd, S, { o: 'd', x1: 500, y1: 500, x2: 560, y2: 560 }).msg), 'çox qısa çəp panel');
  ok(/düzdür/.test(E.sketchApply(qd, S, { o: 'd', x1: 100, y1: 500, x2: 1000, y2: 540 }).msg), 'demək olar üfüqi çəp xətt');
  // əlavə paneli silmək
  r = E.sketchPart(q, S, 'xp:' + q.xp[0].id, 'del'); ok(r.ok && r.cab.xp.length === q.xp.length - 1, 'əlavə panel silindi');
  ok(!E.sketchPart(q, S, 'xp:yox', 'del').ok, 'olmayan panel');
  // kənarlardan böyütmə: qapı yuxarıdan +30, yan panel aşağıdan −20, rəf soldan −50
  const kh = E.newCabinet('hinged', S), b0 = E.build(kh, S), d0 = b0.parts.find(p => p.group === 'door'), s0 = b0.parts.find(p => p.key === 'side:L'), r0 = b0.parts.find(p => p.name === 'Rəf');
  kh.mods = { [d0.key]: { ext: { y1: 30 } }, [s0.key]: { ext: { y0: -20 } }, [r0.key]: { ext: { x0: -50, z1: 10, y1: 99 } } };
  const kn = E.normCabinet(kh, S), b1 = E.build(kn, S), d1 = b1.parts.find(p => p.key === d0.key), s1 = b1.parts.find(p => p.key === s0.key), r1 = b1.parts.find(p => p.key === r0.key);
  ok(Math.abs(d1.box.sy - d0.box.sy - 30) < 0.1 && d1.box.y === d0.box.y && Math.abs(Math.max(d1.L, d1.Wd) - Math.max(d0.L, d0.Wd) - 30) < 0.1 && d1.sizeMod, 'qapı yuxarıdan +30: ' + [d0.L, d0.Wd, d1.L, d1.Wd]);
  ok(Math.abs(s1.box.y - s0.box.y - 20) < 0.1 && Math.abs(s1.L - s0.L + 20) < 0.1 && s1.Wd === s0.Wd, 'yan panel aşağıdan −20');
  ok(Math.abs(r1.box.x - r0.box.x - 50) < 0.1 && Math.abs(r1.L - r0.L + 50) < 0.1 && Math.abs(r1.Wd - r0.Wd - 10) < 0.1 && r1.box.sy === r0.box.sy, 'rəf soldan −50, öndən +10, qalınlıq dəyişmir');
  const bad = E.normCabinet(Object.assign(JSON.parse(JSON.stringify(kh)), { mods: { [r0.key]: { ext: { x1: -900 } } } }), S), bb2 = E.build(bad, S);
  { const k15 = E.normCabinet(Object.assign(JSON.parse(JSON.stringify(kh)), { mods: { [r0.key]: { ext: { x1: -(r0.L - 15) } } } }), S), b15 = E.build(k15, S);
    ok(b15.parts.find(p => p.key === r0.key).L === r0.L, '20 mm-dən kiçik detal olmur'); }
  ok(bb2.parts.find(p => p.key === r0.key).L === r0.L && bb2.warn.some(w => /çox kiçildir/.test(w)), 'detalı yox edən dəyişiklik nəzərə alınmır');
  ok(E.normCabinet({ mods: { a: { ext: { x0: 'abc', y1: 1e9, q: 5 } } } }, S).mods.a.ext.y1 === 2000 && !('x0' in E.normCabinet({ mods: { a: { ext: { x0: 'abc' } } } }, S).mods.a), 'ext normallaşdırılır');
  const prk = E.normProject({ cabinets: [kn] }, S), rows = E.cutList(prk, S, false).groups.flatMap(g => g.rows);
  ok(rows.some(w => w.name === d1.name && (Math.abs(w.L - d1.L) < 0.6 || Math.abs(w.L - d1.Wd) < 0.6)), 'böyüdülən qapı kəsim siyahısında yeni ölçü ilə');
  // əlavə panellərin özü də kənardan dəyişir
  const qx = E.normCabinet(Object.assign(JSON.parse(JSON.stringify(q)), { mods: { ['xp:' + q.xp[0].id]: { ext: { y1: -100 } } } }), S), px = E.build(qx, S).parts.find(p => p.xp === q.xp[0].id), px0 = E.build(q, S).parts.find(p => p.xp === q.xp[0].id);
  ok(Math.abs(px.L - px0.L + 100) < 0.1, 'əlavə panel yuxarıdan −100');
}
// 13. seçilən yerə qapı
{ let q = E.sketchBlank(S, 1800, 2400, 600);
  for (const l of [{ o: 'v', x: 900, y0: 100, y1: 2380 }, { o: 'h', y: 1200, x0: 30, x1: 1770 }]) q = E.sketchApply(q, S, l).cab;
  let b = E.build(q, S); const sh = b.secs[0].shelves[0];
  let r = E.sketchCell(q, S, 0, 600, 'door', 1, 400); q = r.cab; b = E.build(q, S);
  ok(r.ok && q.doors.type === 'hinged' && b.doorsInfo.length === 1 && q.sections[1].dz.length === 0, 'qapısız şkafda yalnız seçilən yerə qapı: ' + r.msg);
  let d = b.doorsInfo[0];
  ok(Math.abs(d.y - b.doorY.bot - b.doorY.gap / 2) < 0.6 && Math.abs(d.y + d.h + b.doorY.gap / 2 - (sh + b.t / 2)) < 0.6 && Math.abs(d.x - b.doorY.gap / 2) < 0.6, 'qapı aşağıdan rəfin ortasına qədər: ' + JSON.stringify(d));
  r = E.sketchCell(q, S, 1, 1800, 'door', 2, 1300); q = r.cab; b = E.build(q, S);
  const up = b.doorsInfo.filter(v => v.sec === 1);
  ok(r.ok && up.length === 2 && Math.abs(up[0].y - b.doorY.gap / 2 - (sh + b.t / 2)) < 0.6 && Math.abs(up[0].y + up[0].h + b.doorY.gap / 2 - b.doorY.top) < 0.6 && up[0].hinge === 'L' && up[1].hinge === 'R', 'yuxarıya 2 qapı: ' + r.msg);
  ok(/qapı/.test(E.sketchCell(q, S, 0, 1800, 'nodoor', 1, 400).msg) && !E.sketchCell(q, S, 0, 1800, 'nodoor', 1, 400).ok, 'qapı olmayan yerdən götürmək');
  r = E.sketchCell(q, S, 0, 600, 'nodoor', 1, 400); ok(r.ok && E.build(r.cab, S).doorsInfo.length === 2, 'qapı götürüldü');
  r = E.sketchCell(q, S, 0, 600, 'door', 2, 400); ok(r.ok && E.build(r.cab, S).doorsInfo.filter(v => v.sec === 0).length === 2 && r.cab.sections[0].dz.length === 1, 'eyni yerə yenidən qapı — əvəz olunur');
  // yarımçıq arakəsmə ilə bölünmüş hissə: qapı yalnız o hissənin enində
  let qx = E.sketchApply(q, S, { o: 'v', x: 450, y0: 100, y1: 1150 }).cab, bx0 = E.build(qx, S);
  r = E.sketchCell(qx, S, 0, 600, 'door', 1, 200); const bx = E.build(r.cab, S), dl = bx.doorsInfo.filter(v => v.sec === 0);
  ok(r.ok && dl.length === 1 && Math.abs(dl[0].x + dl[0].w + bx.doorY.gap / 2 - 450) < 0.6 && dl[0].hinge === 'L', 'yarımçıq hissənin qapısı: ' + r.msg + ' ' + JSON.stringify(dl));
  { const r6 = E.sketchCell(qx, S, 0, 600, 'door', 1, 700), b6 = E.build(r6.cab, S), dr6 = b6.doorsInfo.filter(v => v.sec === 0);
    ok(r6.ok && dr6.length === 1 && Math.abs(dr6[0].x - b6.doorY.gap / 2 - 450) < 0.6 && dr6[0].hinge === 'L', 'yarımçıq arakəsmənin sağındakı qapı: ' + JSON.stringify(dr6.map(v => [v.x, v.w, v.hinge]))); }
  { const k3 = E.normCabinet(Object.assign(E.newCabinet('hinged', S), { W: 1800, antresol: 0, sections: [{ doors: 1 }, { doors: 1 }, { doors: 1 }] }), S);
    ok(JSON.stringify(E.build(k3, S).doorsInfo.map(v => v.hinge)) === '["L","L","R"]', 'adi şkafda tək qapının petlə tərəfi əvvəlki kimi: ' + E.build(k3, S).doorsInfo.map(v => v.hinge)); }
  // köhnə petləli şkaf: bir yerdəki qapını götürəndə qalanları yerində qalır
  const kh = E.newCabinet('hinged', S), bh = E.build(kh, S), n0 = bh.doorsInfo.length, s0n = bh.doorsInfo.filter(v => v.sec === 0).length;
  r = E.sketchCell(kh, S, 0, 2200, 'nodoor');
  const bh2 = E.build(r.cab, S);
  ok(r.ok && bh2.doorsInfo.length === n0 - 2 && bh2.doorsInfo.filter(v => v.sec === 0).every(v => v.y < bh.antY) && bh2.doorsInfo.filter(v => v.sec === 1).length === bh.doorsInfo.filter(v => v.sec === 1).length, 'antresol qapısı götürüldü, qalanlar qaldı: ' + r.msg);
  const keep = bh.doorsInfo.filter(v => v.sec === 0 && v.y < bh.antY).map(v => [Math.round(v.x), Math.round(v.y), Math.round(v.w), Math.round(v.h), v.hinge]);
  ok(JSON.stringify(bh2.doorsInfo.filter(v => v.sec === 0).map(v => [Math.round(v.x), Math.round(v.y), Math.round(v.w), Math.round(v.h), v.hinge])) === JSON.stringify(keep), 'qalan qapıların ölçüsü dəyişmədi');
  ok(!E.sketchCell(E.newCabinet('kupe', S), S, 0, 500, 'door', 1).ok, 'kupe şkafda qapı yeri yoxdur');
  // qapı zonası olan şkaf: kənar dəyişikliyi qapıya tətbiq olunur; normallaşdırma
  const dk = E.build(q, S).doorsInfo.find(v => v.sec === 0).key, qm = E.normCabinet(Object.assign(JSON.parse(JSON.stringify(q)), { mods: { [dk]: { ext: { y1: 30 } } } }), S);
  const d0 = E.build(q, S).parts.find(v => v.key === dk), d1 = E.build(qm, S).parts.find(v => v.key === dk);
  ok(d0 && d1 && Math.abs(d1.box.sy - d0.box.sy - 30) < 0.1, 'zonadakı qapı yuxarıdan +30');
  const nz = E.normCabinet({ sections: [{ dz: [{ y0: 100, y1: 150 }, { y0: 'a', y1: 900, k: 9 }, { y0: 0, y1: 800, x0: 10, x1: 50 }, 5] }] }, S).sections[0].dz;
  ok(nz.length === 1 && nz[0].y0 === 0 && nz[0].k === 4, 'qapı zonaları normallaşdırılır: ' + JSON.stringify(nz));
}
// 14. qapını xətlə kəsmək, birləşdirmək, götürmək
{ const k0 = E.newCabinet('hinged', S), b0 = E.build(k0, S), g = b0.doorY.gap, D0 = b0.doorsInfo;
  const sig = b => b.doorsInfo.map(v => [v.sec, Math.round(v.x * 2) / 2, Math.round(v.y * 2) / 2, Math.round(v.w * 2) / 2, Math.round(v.h * 2) / 2, v.hinge].join(',')).sort();
  // dəyişiklik qapıda qalmalıdır: 2-ci bölmənin sağ qapısına tutacaq/kənar
  const kR = D0.find(v => v.sec === 1 && v.hinge === 'R' && v.y < b0.antY).key;
  k0.mods = { [kR]: { ext: { y0: -40 } } };
  const kc = E.normCabinet(k0, S), bc = E.build(kc, S);
  // açılma: qapılar zonalara keçəndə görünüş eyni qalır
  { const c1 = JSON.parse(JSON.stringify(kc)); E.doorRect && 0; const r1 = E.sketchDoorRemove(kc, S, []); ok(!r1.ok, 'boş seçim'); }
  let r = E.sketchDoorCut(kc, S, { o: 'h', y: 1000, x0: 30, x1: 780 });
  let b = E.build(r.cab, S);
  const s0 = b.doorsInfo.filter(v => v.sec === 0 && v.y < b.antY);
  ok(r.ok && s0.length === 4 && b.doorsInfo.length === D0.length + 2, 'üfüqi xətt 1-ci bölmənin 2 qapısını böldü: ' + r.msg);
  ok(s0.some(v => Math.abs(v.y + v.h + g / 2 - 1000) < 0.6) && s0.some(v => Math.abs(v.y - g / 2 - 1000) < 0.6), 'kəsik çəkilən yerdə');
  ok(JSON.stringify(sig(b).filter(x => x[0] === '1')) === JSON.stringify(sig(bc).filter(x => x[0] === '1')), 'qonşu bölmənin qapıları dəyişmədi');
  ok(b.parts.find(v => v.group === 'door' && v.sec === 1 && v.hinge === 'R' && v.box.y < b.antY && v.ext), 'başqa qapının dəyişikliyi öz qapısında qaldı');
  ok(s0.filter(v => v.hinge === 'L').length === 2 && s0.filter(v => v.hinge === 'R').length === 2, 'kəsilən qapıların petlə tərəfi qaldı');
  // rəfə yaxın kəsik rəfin ortasına yapışır
  const shy = bc.secs[0].shelves[1] + bc.t / 2;
  r = E.sketchDoorCut(kc, S, { o: 'h', y: shy + 30, x0: 30, x1: 400 }); b = E.build(r.cab, S);
  ok(r.ok && b.doorsInfo.some(v => v.sec === 0 && Math.abs(v.y - g / 2 - shy) < 0.6), 'kəsik rəfin ortasına yapışdı: ' + r.msg);
  ok(b.doorsInfo.filter(v => v.sec === 0 && v.y < b.antY).length === 3, 'qısa xətt yalnız bir qapını kəsir');
  // şaquli kəsik: sol/sağ, petlələr kənarlara
  r = E.sketchDoorCut(kc, S, { o: 'v', x: 200, y0: 300, y1: 1700 }); b = E.build(r.cab, S);
  const v0 = b.doorsInfo.filter(v => v.sec === 0 && v.y < b.antY && v.x < 400).sort((m, n) => m.x - n.x);
  ok(r.ok && v0.length === 2 && v0[0].hinge === 'L' && v0[1].hinge === 'R' && Math.abs(v0[0].x + v0[0].w + g / 2 - 200) < 0.6, 'şaquli kəsik: ' + r.msg);
  ok(/kəsmir/.test(E.sketchDoorCut(kc, S, { o: 'h', y: 1000, x0: 30, x1: 120 }).msg), 'qapının az hissəsindən keçən xətt kəsmir');
  ok(!E.sketchDoorCut(kc, S, { o: 'h', y: 120, x0: 30, x1: 780 }).ok, 'kənara 100 mm-dən yaxın kəsik olmur');
  // birləşdirmək: 2-ci bölmənin iki qapısı + antresol qapıları
  const two = bc.doorsInfo.filter(v => v.sec === 1 && v.y < bc.antY).map(v => v.key);
  r = E.sketchDoorMerge(kc, S, two); b = E.build(r.cab, S);
  const m1 = b.doorsInfo.filter(v => v.sec === 1 && v.y < b.antY);
  ok(r.ok && m1.length === 1 && Math.abs(m1[0].w - (bc.secs[1].xr - bc.secs[1].xl - g)) < 0.6 && b.doorsInfo.length === D0.length - 1, 'iki qapı bir oldu: ' + r.msg);
  ok(/600/.test(r.msg), 'enli qapı xəbərdarlığı');
  const four = bc.doorsInfo.filter(v => v.sec === 1).map(v => v.key);
  r = E.sketchDoorMerge(kc, S, four); b = E.build(r.cab, S);
  ok(r.ok && b.doorsInfo.filter(v => v.sec === 1).length === 1 && Math.abs(b.doorsInfo.find(v => v.sec === 1).h - (b.doorY.top - b.doorY.bot - g)) < 0.6, 'qapı + antresol qapısı → bütün hündürlükdə bir qapı: ' + r.msg);
  // iki bölmənin qapıları (yan-yana): biri olur, eni iki bölmə qədər
  const across = bc.doorsInfo.filter(v => v.y >= bc.antY && ((v.sec === 0 && v.hinge === 'R') || (v.sec === 1 && v.hinge === 'L'))).map(v => v.key);
  r = E.sketchDoorMerge(kc, S, across); b = E.build(r.cab, S);
  ok(r.ok && b.doorsInfo.length === D0.length - 1 && b.doorsInfo.some(v => v.y >= b.antY && Math.abs(v.w - (797)) < 2), 'iki bölmənin qapıları bir oldu: ' + r.msg);
  ok(/dördbucaq/.test(E.sketchDoorMerge(kc, S, [D0[0].key, D0[7].key]).msg), 'qonşu olmayan qapılar birləşmir');
  ok(/dördbucaq/.test(E.sketchDoorMerge(kc, S, [D0.find(v => v.sec === 0 && v.y < bc.antY && v.hinge === 'L').key, D0.find(v => v.sec === 0 && v.y >= bc.antY && v.hinge === 'R').key]).msg), 'çarpaz qapılar birləşmir');
  ok(!E.sketchDoorMerge(kc, S, [D0[0].key]).ok, 'bir qapı birləşmir');
  // götürmək: yer açıq qalır, qalanlar yerində
  r = E.sketchDoorRemove(kc, S, two); b = E.build(r.cab, S);
  ok(r.ok && b.doorsInfo.length === D0.length - 2 && !b.doorsInfo.some(v => two.includes(v.key)), 'seçilən qapılar götürüldü');
  ok(JSON.stringify(sig(b).filter(x => x[0] === '0')) === JSON.stringify(sig(bc).filter(x => x[0] === '0')), 'qalan qapılar yerində');
  // ardıcıl: kəs → birləşdir → kəs (açarlar sabit qalır)
  let c2 = E.sketchDoorCut(kc, S, { o: 'h', y: 1000, x0: 30, x1: 780 }).cab, b2 = E.build(c2, S);
  const top2 = b2.doorsInfo.filter(v => v.sec === 0 && v.y > 900 && v.y < b2.antY).map(v => v.key);
  c2 = E.sketchDoorMerge(c2, S, top2).cab; b2 = E.build(c2, S);
  ok(b2.doorsInfo.filter(v => v.sec === 0 && v.y < b2.antY).length === 3, 'kəs → birləşdir');
  ok(new Set(b2.doorsInfo.map(v => v.key)).size === b2.doorsInfo.length, 'qapı açarları təkrarlanmır');
  ok(!E.sketchDoorCut(E.newCabinet('kupe', S), S, { o: 'h', y: 1000, x0: 0, x1: 2000 }).ok && /yoxdur/.test(E.sketchDoorCut(E.sketchBlank(S, 1000, 2000, 500), S, { o: 'h', y: 1000, x0: 0, x1: 900 }).msg), 'kupe / qapısız şkaf');
  // əl ilə eni dəyişdirilmiş sağ qapı (fw): başqa qapı kəsiləndə yeri və ölçüsü qalır
  { const kf = JSON.parse(JSON.stringify(kc)), bf0 = E.build(kf, S), dR = bf0.doorsInfo.find(v => v.sec === 0 && v.hinge === 'R' && v.y < bf0.antY);
    kf.mods[dR.key] = { fw: 300 }; const kfn = E.normCabinet(kf, S), bf1 = E.build(kfn, S), d1 = bf1.doorsInfo.find(v => v.key === dR.key);
    const rf = E.sketchDoorCut(kfn, S, { o: 'h', y: 1000, x0: 30, x1: 380 }), bf2 = E.build(rf.cab, S), d2 = bf2.doorsInfo.find(v => v.sec === 0 && v.hinge === 'R' && v.y < bf2.antY && v.h > 1500);
    ok(rf.ok && d2 && Math.abs(d2.x - d1.x) < 0.6 && Math.abs(d2.w - 300) < 0.6, 'əl ilə dəyişilmiş qapı yerində qaldı: ' + JSON.stringify([d1 && [d1.x, d1.w], d2 && [d2.x, d2.w]])); }
  // rəfə yapışan kəsik qapının kənarına çox yaxın düşürsə — olmur
  { let qe = E.sketchBlank(S, 800, 2000, 500); qe = E.sketchApply(qe, S, { o: 'h', y: 165, x0: 30, x1: 770 }).cab; qe.doors = { type: 'hinged', count: 0 }; qe = E.normCabinet(qe, S);
    const be = E.build(qe, S), d = be.doorsInfo[0], re = E.sketchDoorCut(qe, S, { o: 'h', y: d.y + 105, x0: 30, x1: 770 });
    ok(!re.ok && /yaxındır/.test(re.msg), 'kənara yaxın kəsik: ' + re.msg); }
  // boş yerləri örtən seçim birləşmir (L forması)
  { let ql = E.sketchDoorRemove(kc, S, [D0.find(v => v.sec === 0 && v.y < bc.antY && v.hinge === 'R').key, D0.find(v => v.sec === 0 && v.y >= bc.antY && v.hinge === 'L').key]).cab;
    const bl = E.build(ql, S), ks2 = [bl.doorsInfo.find(v => v.sec === 0 && v.y < bl.antY).key, bl.doorsInfo.find(v => v.sec === 0 && v.y >= bl.antY).key];
    ok(/dördbucaq/.test(E.sketchDoorMerge(ql, S, ks2).msg), 'çapraz, arası boş qapılar birləşmir'); }
  // qapının üstünə «qapı qoy» — həmin yerdəki qapılar bir qapı ilə əvəz olunur
  { const rr = E.sketchCell(kc, S, 0, 600, 'door', 1, 200), br2 = E.build(rr.cab, S), m0 = br2.doorsInfo.filter(v => v.sec === 0 && v.y < br2.antY);
    const cl = E.sketchCellAt(bc, 0, 600);
    ok(rr.ok && m0.length === 2 && m0.some(v => v.hinge === 'R' && v.h > 1500) && m0.some(v => Math.abs(v.h - (cl.b - cl.a + bc.t - g)) < 0.6 && v.x < 100), 'qapının üstünə qoyulan qapı onu əvəz edir, qonşu qalır: ' + rr.msg); }
  // açıq L-yer: yeni qapı ən böyük boş düzbucağı tutur (rəfsiz bölmə)
  { let qo = E.normCabinet(Object.assign(E.sketchBlank(S, 800, 2000, 500), { doors: { type: 'hinged', count: 0 } }), S);
    qo = E.sketchDoorCut(qo, S, { o: 'h', y: 1500, x0: 30, x1: 770 }).cab; const bo = E.build(qo, S);
    qo = E.sketchDoorRemove(qo, S, bo.doorsInfo.filter(v => !(v.hinge === 'R' && v.y > 1400)).map(v => v.key)).cab;
    const ro = E.sketchCell(qo, S, 0, 600, 'door', 1, 200), bo2 = E.build(ro.cab, S), nw = bo2.doorsInfo.filter(v => v.y < 1000);
    ok(ro.ok && nw.length === 1 && Math.abs(nw[0].w - (800 - bo2.doorY.gap)) < 0.6 && Math.abs(nw[0].y + nw[0].h + bo2.doorY.gap / 2 - 1500) < 0.6, 'ən böyük boş yer seçildi: ' + JSON.stringify(nw.map(v => [v.x, v.w, v.y, v.h]))); }
  // seçilmiş qapılar çertyojda rənglənir
  ok(E.frontPrims(bc, { dsel: [D0[0].key] }).prims.some(p => p.t === 'rect' && p.fill === 'sel' && Math.abs(p.x - D0[0].x) < 0.1 && Math.abs(p.w - D0[0].w) < 0.1), 'seçilmiş qapı çertyojda görünür');
  // normallaşdırmadan sonra eyni
  const cn2 = E.normCabinet(JSON.parse(JSON.stringify(c2)), S); ok(JSON.stringify(sig(E.build(cn2, S))) === JSON.stringify(sig(b2)), 'zonalar yenidən normallaşanda dəyişmir');
}
// 16. basıb saxlayıb sürüşdürmək
{ let q = E.sketchBlank(S, 1800, 2400, 600);
  for (const l of [{ o: 'v', x: 900, y0: 100, y1: 2380 }, { o: 'h', y: 1200, x0: 30, x1: 1770 }, { o: 'v', x: 450, y0: 1300, y1: 2300 }, { o: 'h', y: 1800, x0: 40, x1: 440 }]) q = E.sketchApply(q, S, l).cab;
  q = E.sketchCell(q, S, 1, 600, 'door', 1, 1300).cab;   // 2-ci bölmənin aşağısına qapı (zona)
  const b = E.build(q, S), t = b.t, w0 = b.secs[0].w, w1 = b.secs[1].w, xv = q.xp.find(v => v.x1 === v.x2), xh = q.xp.find(v => v.y1 === v.y2);
  // arakəsmə sağa 150: enlər dəyişir, cəmi qalır
  let r = E.sketchMove(q, S, 'part:0', 150, 37); let bb = E.build(r.cab, S);
  ok(r.ok && r.dx === 150 && r.dy === 0 && Math.abs(bb.secs[0].w - w0 - 150) < 0.6 && Math.abs(bb.secs[0].w + bb.secs[1].w - w0 - w1) < 0.6, 'arakəsmə sağa: ' + r.msg);
  ok(Math.abs(bb.doorsInfo.find(v => v.sec === 1).x - b.doorsInfo.find(v => v.sec === 1).x - 150) < 0.6, 'qapı yeri arakəsmə ilə getdi');
  // sola: yarımçıq arakəsməni keçmir (50 mm qalır)
  r = E.sketchMove(q, S, 'part:0', -2000, 0); bb = E.build(r.cab, S);
  ok(r.ok && Math.abs(bb.secs[0].x1 - (xv.x1 + t / 2 + 50)) < 0.6, 'arakəsmə yarımçıq arakəsməyə 50 mm-ə qədər: ' + r.msg);
  r = E.sketchMove(q, S, 'part:0', 5000, 0); bb = E.build(r.cab, S); ok(Math.abs(bb.secs[1].w - 100) < 0.6, 'qonşu bölmə 100 mm-dən dar olmur');
  // rəf (adi bölmə rəfi) aşağı 200: ona söykənən yarımçıq arakəsmənin aşağı ucu da gedir
  const shk = b.parts.find(v => v.name === 'Rəf' && v.sec === 0).key, sy = b.secs[0].shelves[0];
  r = E.sketchMove(q, S, shk, 0, -200); bb = E.build(r.cab, S);
  const nv = r.cab.xp.find(v => v.id === xv.id);
  ok(r.ok && Math.abs(bb.secs[0].shelves[0] - (sy - 200)) < 0.6 && Math.abs(Math.min(nv.y1, nv.y2) - (sy - 200 + t)) < 0.6, 'rəf aşağı, yarımçıq arakəsmə onunla: ' + r.msg);
  r = E.sketchMove(q, S, shk, 0, -5000); bb = E.build(r.cab, S); ok(Math.abs(bb.secs[0].shelves[0] - bb.innerBot) < 0.6, 'rəf alt paneldən aşağı getmir');
  // 2-ci bölmənin rəfi: qapının üst sərhədi (rəfin ortası) onunla gedir
  const sh2 = b.parts.find(v => v.name === 'Rəf' && v.sec === 1).key, d0 = b.doorsInfo.find(v => v.sec === 1);
  r = E.sketchMove(q, S, sh2, 0, 100); bb = E.build(r.cab, S); const d1 = bb.doorsInfo.find(v => v.sec === 1);
  ok(r.ok && Math.abs(d1.h - d0.h - 100) < 0.6, 'qapının üst kənarı rəflə getdi');
  // yarımçıq arakəsmə sağa-sola: ona bağlı qısa rəf uzanır/qısalır, sərhədlər
  r = E.sketchMove(q, S, 'xp:' + xv.id, -120, 0);
  ok(r.ok && r.cab.xp.find(v => v.id === xv.id).x1 === xv.x1 - 120 && r.cab.xp.find(v => v.id === xh.id).x2 === xh.x2 - 120, 'yarımçıq arakəsmə sola, qısa rəf onunla: ' + JSON.stringify(r.cab.xp));
  r = E.sketchMove(q, S, 'xp:' + xv.id, 9999, 0); ok(r.cab.xp.find(v => v.id === xv.id).x1 === b.secs[0].x1 - 50 - t / 2, 'yarımçıq arakəsmə arakəsməyə 50 mm-ə qədər');
  r = E.sketchMove(q, S, 'xp:' + xh.id, 0, 150); ok(r.ok && r.cab.xp.find(v => v.id === xh.id).y1 === xh.y1 + 150, 'əlavə rəf yuxarı');
  r = E.sketchMove(q, S, 'xp:' + xh.id, 0, -9999); ok(r.cab.xp.find(v => v.id === xh.id).y1 === sy + t + 20 + t / 2, 'əlavə rəf aşağıdakı rəfə 20 mm-ə qədər');
  // çəp panel
  let qd = E.sketchApply(E.sketchBlank(S, 1200, 2000, 600), S, { o: 'd', x1: 300, y1: 600, x2: 900, y2: 1000 }).cab, dp = qd.xp[0];
  r = E.sketchMove(qd, S, 'xp:' + dp.id, 50, -80); ok(r.ok && r.cab.xp[0].x1 === dp.x1 + 50 && r.cab.xp[0].y2 === dp.y2 - 80, 'çəp panel sürüşdü');
  r = E.sketchMove(qd, S, 'xp:' + dp.id, 0, -9999); ok(Math.min(r.cab.xp[0].y1, r.cab.xp[0].y2) === E.build(qd, S).innerBot, 'çəp panel şkafdan çıxmır');
  // antresol: hündürlüyü dəyişir, antresoldakı arakəsmənin aşağı ucu onunla
  let qa = E.sketchBlank(S, 2400, 2600, 600); qa = E.sketchApply(qa, S, { o: 'v', x: 1200, y0: 100, y1: 2580 }).cab; qa = E.sketchApply(qa, S, { o: 'h', y: 2150, x0: 40, x1: 2360 }).cab;
  qa = E.sketchApply(qa, S, { o: 'v', x: 600, y0: 2200, y1: 2560 }).cab; const ba = E.build(qa, S), ak = ba.parts.find(v => /^ant:/.test(v.key)).key;
  r = E.sketchMove(qa, S, ak, 0, -100); ok(r.ok && r.cab.antresol === qa.antresol + 100 && Math.min(r.cab.xp[0].y1, r.cab.xp[0].y2) === Math.min(qa.xp[0].y1, qa.xp[0].y2) - 100, 'antresol aşağı, içindəki arakəsmə onunla: ' + r.msg);
  // hərəkətsiz — eyni şkaf; sürüşməyən detal
  r = E.sketchMove(q, S, 'part:0', 0, 0); ok(r.ok && JSON.stringify(E.build(r.cab, S).parts.map(v => [v.key, v.L, v.Wd])) === JSON.stringify(b.parts.map(v => [v.key, v.L, v.Wd])), 'sıfır hərəkət heç nə dəyişmir');
  ok(!E.sketchMove(q, S, b.doorsInfo[0].key, 10, 10).ok && !E.sketchMove(q, S, 'side:L', 10, 0).ok && !E.sketchMove(q, S, 'yox', 1, 1).ok, 'qapı / yan panel sürüşmür');
  // 3 bölmə: ortadakı arakəsmə tərpənəndə üçüncü bölmənin eni dəyişmir
  { let q3 = E.sketchBlank(S, 2400, 2400, 600); q3 = E.sketchApply(q3, S, { o: 'v', x: 800, y0: 100, y1: 2380 }).cab; q3 = E.sketchApply(q3, S, { o: 'v', x: 1600, y0: 100, y1: 2380 }).cab;
    const b3 = E.build(q3, S), r3 = E.sketchMove(q3, S, 'part:0', 100, 0), b4 = E.build(r3.cab, S);
    ok(Math.abs(b4.secs[2].w - b3.secs[2].w) < 0.6 && Math.abs(b4.secs[1].w - b3.secs[1].w + 100) < 0.6, 'yalnız qonşu iki bölmənin eni dəyişir'); }
  // rəf yuxarıdakı rəfi keçmir
  { let q4 = E.sketchBlank(S, 900, 2400, 600); q4 = E.sketchApply(q4, S, { o: 'h', y: 800, x0: 30, x1: 870 }).cab; q4 = E.sketchApply(q4, S, { o: 'h', y: 1600, x0: 30, x1: 870 }).cab;
    const b5 = E.build(q4, S), lowK = b5.parts.filter(v => v.name === 'Rəf').sort((m, n) => m.box.y - n.box.y)[0].key, r5 = E.sketchMove(q4, S, lowK, 0, 3000), b6 = E.build(r5.cab, S);
    ok(Math.abs(b6.secs[0].shelves[0] - (b5.secs[0].shelves[1] - b5.t - 20)) < 0.6 && b6.secs[0].shelves.length === 2, 'rəf yuxarıdakı rəfə 20 mm-ə qədər: ' + b6.secs[0].shelves); }
  // ayrı-ayrı qapılar (kəsilmiş): arakəsmə tərpənəndə qapının kənarı onunla gedir
  { let kq = E.newCabinet('hinged', S); kq = E.sketchDoorCut(kq, S, { o: 'h', y: 1000, x0: 830, x1: 1570 }).cab;
    const b7 = E.build(kq, S), L7 = b7.doorsInfo.filter(v => v.sec === 1).map(v => v.x).sort((m, n) => m - n)[0];
    const r7 = E.sketchMove(kq, S, 'part:0', 100, 0), b8 = E.build(r7.cab, S), L8 = b8.doorsInfo.filter(v => v.sec === 1).map(v => v.x).sort((m, n) => m - n)[0];
    ok(Math.abs(L8 - L7 - 100) < 0.6 && b8.doorsInfo.length === b7.doorsInfo.length, 'kəsilmiş qapıların kənarı arakəsmə ilə: ' + [L7, L8]); }
  // hazır (avto) bölmədə rəf
  const kh = E.newCabinet('hinged', S), bk = E.build(kh, S), k0 = bk.parts.find(v => v.name === 'Rəf' && v.sec === 0 && /^sh:/.test(v.key));
  r = E.sketchMove(kh, S, k0.key, 0, 40); const bk2 = E.build(r.cab, S);
  ok(r.ok && r.cab.sections[0].mode === 'manual' && bk2.parts.some(v => v.name === 'Rəf' && v.sec === 0 && Math.abs(v.box.y - k0.box.y - 40) < 0.6) && /^sh:/.test(r.key), 'hazır bölmədə rəf sürüşdü: ' + r.msg);
}
// 11. təsadüfi çəkmə: heç vaxt xəta, şkaf həmişə etibarlı
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (let it = 0; it < 400; it++) {
  let cc = E.sketchBlank(S, 600 + Math.round(rnd() * 3000), 700 + Math.round(rnd() * 2000), 300 + Math.round(rnd() * 400));
  for (let st = 0; st < 12; st++) {
    const q = rnd(), x = rnd() * cc.W, y = rnd() * cc.H;
    const res = q < .25 ? E.sketchApply(cc, S, { o: 'v', x, y0: 0, y1: cc.H }) : q < .35 ? E.sketchApply(cc, S, { o: 'v', x, y0: y, y1: y + rnd() * 900 }) : q < .6 ? E.sketchApply(cc, S, { o: 'h', y, x0: x - 300, x1: x + 300 + rnd() * cc.W })
      : q < .7 ? E.sketchApply(cc, S, { o: 'd', x1: x, y1: y, x2: rnd() * cc.W, y2: rnd() * cc.H })
      : E.sketchCell(cc, S, Math.floor(rnd() * cc.sections.length), y, ['drawers', 'rod', 'shelves', 'empty', 'parts', 'door', 'nodoor'][Math.floor(rnd() * 7)], 1 + Math.floor(rnd() * 4), rnd() * cc.W);
    assert.ok(res && typeof res.msg === 'string', 'nəticə');
    if (res.ok) cc = res.cab;
  }
  const bb = E.build(cc, S);
  assert.ok(bb.parts.every(p => p.L > 0 && p.Wd > 0 && Number.isFinite(p.L)), 'səhv detal ölçüsü');
  assert.ok(Math.abs(bb.secs[bb.secs.length - 1].x1 - (cc.W - bb.t)) < 1, 'eni pozuldu: ' + cc.W);
  n++;
}
// 15. təsadüfi qapı əməliyyatları: qapılar heç vaxt üst-üstə düşmür, şkafdan çıxmır
for (let it = 0; it < 200; it++) {
  let cc = E.normCabinet(Object.assign(E.newCabinet(rnd() < 0.5 ? 'hinged' : 'kupe', S), { doors: { type: 'hinged', count: 0 }, W: 900 + Math.round(rnd() * 1800) }), S);
  for (let st = 0; st < 8; st++) {
    const bb0 = E.build(cc, S), q = rnd(), ks = bb0.doorsInfo.map(v => v.key);
    const res = q < .4 ? E.sketchDoorCut(cc, S, rnd() < .5 ? { o: 'h', y: rnd() * cc.H, x0: rnd() * cc.W * .5, x1: cc.W * (.5 + rnd() * .5) } : { o: 'v', x: rnd() * cc.W, y0: rnd() * cc.H * .3, y1: cc.H * (.6 + rnd() * .4) })
      : q < .7 ? E.sketchDoorMerge(cc, S, ks.filter(() => rnd() < .35)) : q < .8 ? E.sketchDoorRemove(cc, S, ks.filter(() => rnd() < .2))
      : E.sketchCell(cc, S, Math.floor(rnd() * cc.sections.length), rnd() * cc.H, 'door', 1 + Math.floor(rnd() * 2), rnd() * cc.W);
    if (res.ok) cc = res.cab;
  }
  const bb = E.build(cc, S), R = bb.doorsInfo;
  for (let i = 0; i < R.length; i++) {
    assert.ok(R[i].w > 50 && R[i].h > 50 && R[i].x >= -1 && R[i].x + R[i].w <= cc.W + 1 && R[i].y + R[i].h <= cc.H + 1, 'qapı şkafdan çıxır: ' + JSON.stringify(R[i]));
    for (let j = i + 1; j < R.length; j++) { const A = R[i], B = R[j]; assert.ok(!(A.x < B.x + B.w - 1 && B.x < A.x + A.w - 1 && A.y < B.y + B.h - 1 && B.y < A.y + A.h - 1), 'qapılar üst-üstə düşür: ' + A.key + ' ' + B.key); }
  }
  assert.ok(new Set(R.map(v => v.key)).size === R.length, 'qapı açarı təkrarlanır');
  n++;
}
console.log('eskiz: problem yoxdur (' + n + ' yoxlama)');
