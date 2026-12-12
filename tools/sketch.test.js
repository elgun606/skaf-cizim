// Eskiz: barmaq izi → xətt → şkaf. Şkaf adi qalmalıdır (köhnə redaktorlar, kəsim, 3D eyni məlumatla işləyir)
const assert = require('assert'); const E = require('../www/js/engine.js'); const S = E.normSettings({});
let n = 0; const ok = (c, m) => { n++; assert.ok(c, m); };
// 1. xəttin tanınması
const L = E.sketchLine;
ok(L([[0, 0], [5, 3]]) === null && L([[0, 0], [50, 2]]) === null && L([[0, 0], [70, 2]]).o === 'h', 'qısa xətt toxunuş sayılmalıdır');
let l = L([[100, 1000], [500, 1030], [900, 990]]); ok(l && l.o === 'h' && l.y === 1000 && l.x0 === 100 && l.x1 === 900, 'əyri üfüqi: ' + JSON.stringify(l));
l = L([[700, 100], [730, 900], [690, 1800]]); ok(l && l.o === 'v' && l.x === 700, 'əyri şaquli: ' + JSON.stringify(l));
ok(L([[0, 0], [600, 600]]) === null, 'çəp xətt tanınmamalıdır');
ok(L([[0, 0], [600, 270]]) && L([[0, 0], [600, 270]]).o === 'h', '24° hələ üfüqidir');
ok(L([[0, 0], [600, 300]]) === null, '27° artıq çəpdir');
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
r = ap({ o: 'h', y: 1000, x0: 100, x1: 1500 }); ok(c.sections[0].items.length === 2 && c.sections[1].items.length === 1 && /2 bölmədə/.test(r.msg), 'iki bölməni keçən rəf: ' + r.msg);
ok(/artıq var/.test(ap({ o: 'h', y: 1010, x0: 100, x1: 700 }, false).msg), 'eyni yerdə ikinci rəf');
ok(/antresol/.test(ap({ o: 'h', y: 2300, x0: 900, x1: 1500 }, false).msg), 'antresolun içinə rəf');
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
// 11. təsadüfi çəkmə: heç vaxt xəta, şkaf həmişə etibarlı
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (let it = 0; it < 400; it++) {
  let cc = E.sketchBlank(S, 600 + Math.round(rnd() * 3000), 700 + Math.round(rnd() * 2000), 300 + Math.round(rnd() * 400));
  for (let st = 0; st < 12; st++) {
    const q = rnd(), x = rnd() * cc.W, y = rnd() * cc.H;
    const res = q < .35 ? E.sketchApply(cc, S, { o: 'v', x, y0: 0, y1: cc.H }) : q < .7 ? E.sketchApply(cc, S, { o: 'h', y, x0: x - 300, x1: x + 300 + rnd() * cc.W })
      : E.sketchCell(cc, S, Math.floor(rnd() * cc.sections.length), y, ['drawers', 'rod', 'shelves', 'empty'][Math.floor(rnd() * 4)], 1 + Math.floor(rnd() * 4));
    assert.ok(res && typeof res.msg === 'string', 'nəticə');
    if (res.ok) cc = res.cab;
  }
  const bb = E.build(cc, S);
  assert.ok(bb.parts.every(p => p.L > 0 && p.Wd > 0 && Number.isFinite(p.L)), 'səhv detal ölçüsü');
  assert.ok(Math.abs(bb.secs[bb.secs.length - 1].x1 - (cc.W - bb.t)) < 1, 'eni pozuldu: ' + cc.W);
  n++;
}
console.log('eskiz: problem yoxdur (' + n + ' yoxlama)');
