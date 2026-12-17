// Mətbəx qurucusu: düz / L / U / ada, avadanlıq qaydaları, kolon-riger-boru avtomatik kəsimi, planla uyğunluq
const E = require('../www/js/engine.js');
let bad = 0, checks = 0;
const ok = (c, m) => { checks++; if (!c) { bad++; if (bad < 25) console.log('■ mətbəx qurucusu:', m); } };
const S = E.normSettings({});
let seed = 99; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, pick = a => a[Math.floor(rnd() * a.length)];
const inter = (a, b) => a.x < b.x + b.sx - 0.6 && a.x + a.sx > b.x + 0.6 && a.y < b.y + b.sy - 0.6 && a.y + a.sy > b.y + 0.6 && a.z < b.z + b.sz - 0.6 && a.z + a.sz > b.z + 0.6;
const segX = (a0, a1, b0, b1) => Math.min(a1, b1) - Math.max(a0, b0);
function check(proj, o, tag, expectClean) {
  const t0 = Date.now(), r = E.kitchenApply(proj, S, o), ms = Date.now() - t0;
  ok(ms < 1500, tag + ' çox yavaş: ' + ms + ' ms');
  if (!r.ok) { ok(typeof r.msg === 'string' && r.msg.length > 5, tag + ' səhv mesajsız'); return null; }
  const P = r.plan, p = r.project, plan = p.plan, K = P.K, G = E.planGeom(plan);
  // 1) modullar üst-üstə düşmür və öz divar hissəsindədir
  ['low', 'up'].forEach(row => {
    const ms2 = P.mods.filter(m => m.row === row || (row !== 'up' && m.row === 'tall') || (row === 'up' && m.row === 'tall'));
    for (let i = 0; i < ms2.length; i++) for (let j = i + 1; j < ms2.length; j++) {
      const A = ms2[i], B = ms2[j]; if (A.wi !== B.wi) continue;
      if (segX(A.s, A.s + A.W, B.s, B.s + B.W) > 0.6) ok(false, tag + ' ' + row + ' üst-üstə: ' + A.name + ' ' + A.s + '+' + A.W + ' / ' + B.name + ' ' + B.s + '+' + B.W);
    }
    ms2.forEach(m => { const run = P.runs.find(q => q.wi === m.wi); ok(run && m.s >= run.r0 - 0.6 && m.s + m.W <= run.r1 + 0.6, tag + ' modul divar hissəsindən çıxır: ' + m.name + ' ' + m.s + '+' + m.W); });
  });
  ok(P.mods.every(m => m.W >= 150 - 0.6), tag + ' çox dar modul var');
  // 2) planla uyğunluq: sığmır / şkaflar bir-birinə girir / qapı-pəncərə-radiator qarşısında şkaf — yoxdur
  ok(r.layoutWarn.length === 0, tag + ' plan xəbərdarlığı: ' + r.layoutWarn.slice(0, 2).join(' | '));
  // 3) avadanlıq qaydaları
  const sl = P.slots, sink = sl.sink, hob = sl.hob, dw = sl.dw, fr = sl.fridge;
  if (dw && sink && !P.info.some(w => /^Qabyuyan moykanın yanına sığmadı/.test(w))) ok(Math.abs(dw.a - sink.b) < 1 || Math.abs(dw.b - sink.a) < 1, tag + ' qabyuyan moykanın yanında deyil');
  if (hob && fr) ok(hob.b <= fr.a - 150 + 0.5 || hob.a >= fr.b + 150 - 0.5, tag + ' plitə soyuducuya 150 mm-dən yaxındır');
  if (o.dw && sink && !dw) ok(P.warn.some(w => /Qabyuyan/.test(w)), tag + ' qabyuyan çıxarıldı, amma xəbərdarlıq yoxdur');
  // 4) kəsilən maneələr: duxovka / qabyuyan / penal onların qarşısında deyil; kəsiləcək hər şkafda maneə yazılıb
  const cabs = p.cabinets.filter(c => c.kis && c.pw >= 0), L0 = E.computeLayout(p, S);
  cabs.forEach(c => {
    const it = L0.items[p.cabinets.indexOf(c)], b = E.build(c, S), elev = c.elev || 0, top = elev + b.Htot;
    plan.objs.forEach(q => {
      if (q.w !== c.pw || !['column', 'pipe', 'beam'].includes(q.t)) return;
      const oh = q.H || plan.H; if (segX(elev, top, q.y, q.y + oh) <= 1 || segX(it.s, it.s + it.W, q.x, q.x + q.W) <= 0.5) return;
      ok((c.obst || []).some(x => x.type === q.t), tag + ' ' + c.name + ' ' + q.t + ' qarşısındadır, amma kəsilməyib');
      if (q.t !== 'beam') ok(c.appl !== 'dw' && !/duxovka altı|penalı|Soyuducu yeri|Soyuducu qutusu/.test(c.name), tag + ' ' + c.name + ' (tam dərinlik) ' + q.t + ' qarşısına qoyulub');
    });
  });
  // 5) hündürlüklər
  cabs.forEach(c => {
    if (/^Aspirator modulu/.test(c.name)) { ok(Math.abs(c.elev + c.H - (K.uElev + K.uH)) < 1 && Math.abs(c.elev - Math.min(K.uElev + K.uH - 150, P.o.wt + P.o.hood.clr)) < 1, tag + ' aspirator modulu: ' + c.elev + '+' + c.H); }
    else if (/^Soyuducu üstü/.test(c.name)) ok(Math.abs(c.elev - (P.o.fridge.H + P.o.fridge.gT)) < 1, tag + ' soyuducu üstü qutu: ' + c.elev);
    else if (c.elev > 0) { ok(Math.abs(c.elev - K.uElev) < 1, tag + ' üst modulun hündürlüyü: ' + c.name + ' ' + c.elev); ok(c.D === P.o.upper.D, tag + ' üst modul dərinliyi ' + c.D); }
    else if (/^Soyuducu yeri/.test(c.name)) ok(Math.abs(c.H - P.o.fridge.H) < 1, tag + ' sərbəst soyuducu yeri ' + c.H);
    else if (/penalı|Soyuducu/.test(c.name)) ok(Math.abs(c.H - (P.o.fridge.to === 'ceil' && /Soyuducu/.test(c.name) ? K.ceilH : K.tallH)) < 1, tag + ' penal hündürlüyü ' + c.H + ' ≠ ' + K.tallH);
    else ok(Math.abs(c.H - K.baseH) < 1 && c.worktop && c.worktop.on, tag + ' alt modul hündürlüyü / səth: ' + c.name + ' ' + c.H);
  });
  ok(Math.abs(K.uElev - (P.o.wt + P.o.upper.gap)) < 1, tag + ' üst sıranın hündürlüyü');
  // 6) xüsusi modullar
  cabs.filter(c => c.appl === 'dw').forEach(c => { const b = E.build(c, S); ok(b.parts.length >= 1 && b.parts.every(q => q.group === 'door' || q.group === 'trim') && b.worktop, tag + ' qabyuyan yerində korpus kəsilir'); });
  cabs.filter(c => c.appl === 'fridge').forEach(c => ok(E.build(c, S).parts.length === 0, tag + ' sərbəst soyuducu yerində detal var'));
  // 6b) seçilən avadanlıq mebeldə görünür (kapp) — şkafın içində, detallara dəymir; kəsimə düşmür
  { const all = p.cabinets.filter(c => c.kis), K2 = c => (c.kapp || []).map(q => q.t), anyT = (t, f) => all.some(c => (c.kapp || []).some(q => q.t === t && (!f || f(q, c))));
    if (sl.sink) ok(anyT('sink'), tag + ' moyka görünmür');
    if (sl.hob) ok(anyT('hob', q => !!q.gas === !!P.o.hob.gas), tag + ' plitə görünmür');
    if (sl.dw) ok(anyT('dw', q => q.hid), tag + ' qabyuyan görünmür');
    if (all.some(c => /^Plitə \+ duxovka|^Duxovka/.test(c.name))) ok(anyT('oven'), tag + ' duxovka görünmür');
    if (all.some(c => /mikrodalğalı/i.test(c.name))) ok(anyT('mw'), tag + ' mikrodalğalı görünmür');
    if (all.some(c => /^Soyuducu (penalı|yeri|qutusu|üstü)/.test(c.name))) ok(anyT('fridge'), tag + ' soyuducu görünmür');
    if (all.some(c => /^Aspirator modulu/.test(c.name))) ok(anyT('hood', q => q.k === 'built'), tag + ' daxili aspirator görünmür');
    if (sl.hob && (P.o.hood.type === 'chimney' || P.o.hood.type === 'incline') && P.o.upper.on && P.mods.some(m => m.role === 'hoodFree')) ok(anyT('hood', (q, c) => q.k === P.o.hood.type && !(c.elev > 0) && q.y >= P.o.wt), tag + ' divar aspiratoru görünmür');
    all.forEach(c => { const b = E.build(c, S); ok((b.appl || []).length === (c.kapp || []).length, tag + ' build avadanlığı itirdi');
      (b.appl || []).forEach(q => { if (q.t === 'hood' && q.k !== 'built') return;
        ok(q.x >= -1 && q.x + q.w <= b.Wtot + 1, tag + ' ' + c.name + ': ' + q.t + ' şkafın enindən çıxır ' + q.x + '+' + q.w);
        if (q.t === 'sink' || q.t === 'hob') { ok(b.worktop && Math.abs(q.y - (b.H + b.worktop.t)) < 0.6, tag + ' ' + q.t + ' səthin üstündə deyil'); return; }
        if (q.t === 'fridge' && !q.hid) return;   // sərbəst soyuducu qutudan çıxa bilər
        if (q.t === 'hood') { ok(q.y + q.h <= 0.5 && q.y >= -80, tag + ' daxili aspirator modulun altında deyil'); return; }
        ok(q.t === 'led' || q.y >= -0.5 && q.y + q.h <= b.Htot + 0.5 && q.z >= -0.5 && q.z + q.d <= b.D + 0.5, tag + ' ' + c.name + ': ' + q.t + ' şkafdan çıxır');
        const qb = { x: q.x, y: q.y, z: q.z, sx: q.w, sy: q.h, sz: q.d };
        b.parts.forEach(pp => { if (inter(qb, pp.box)) ok(false, tag + ' ' + c.name + ': ' + q.t + ' detala dəyir — ' + pp.name); }); }); });
    const C = P.o.col; if (C.fac || C.body || C.facU) all.forEach(c => { const up = c.elev > 0 && !/^Soyuducu üstü/.test(c.name);
      if (C.fac && !up) ok(c.facade === C.fac, tag + ' fasad rəngi tətbiq olunmadı: ' + c.name);
      if (up) ok(c.facade === (C.facU || C.fac || c.facade), tag + ' üst fasad rəngi: ' + c.name);
      if (C.body) ok(c.body === C.body, tag + ' korpus rəngi: ' + c.name); });
    all.forEach(c => { if (c.worktop && c.worktop.on) ok(c.worktop.col === C.wt, tag + ' səth rəngi: ' + c.name); (c.kapp || []).forEach(q => { if (q.t !== 'hob' && q.t !== 'sink' && q.t !== 'led') ok(q.col === C.app, tag + ' avadanlıq rəngi: ' + q.t); }); });
  }
  // 6c) sokol, dekor yan panel, doldurucu planka
  { const R0 = E.computePlanLayout(p, S), G0 = R0.geom, X = P.o.extra;
    const wallS = (it) => { const g = G0.walls[it.wi]; const ts = it.world.map(Q => (Q[0] - g.p0[0]) * g.d[0] + (Q[1] - g.p0[1]) * g.d[1]); return [Math.min(...ts), Math.max(...ts)]; };
    // panel yalnız açıq yanda: o tərəfdə divar və ya hündürlükcə kəsişən başqa şkaf yoxdur
    R0.items.forEach(it => { const c = p.cabinets[it.i]; if (!c.sidePanel || it.wi < 0) return; ok(X.panel, tag + ' panel söndürülüb, amma qoyulub');
      const [a, b] = wallS(it), L = G0.walls[it.wi].L;
      ['l', 'r'].forEach(sd => { if (c.sidePanel !== sd && c.sidePanel !== 'both') return; const x = sd === 'l' ? a : b;
        ok(x > 1 && x < L - 1, tag + ' ' + c.name + ': panel divara söykənir');
        R0.items.forEach(o2 => { if (o2 === it || o2.wi !== it.wi || segX(it.y0, it.y1, o2.y0, o2.y1) <= 1) return; const [a2, b2] = wallS(o2); ok(!(sd === 'l' ? Math.abs(b2 - x) < 2 : Math.abs(a2 - x) < 2), tag + ' ' + c.name + ': panel qonşu şkafa söykənir (' + p.cabinets[o2.i].name + ')'); }); });
      const b0 = E.build(c, S); ok(b0.parts.filter(q => /^Dekor yan panel/.test(q.name)).length === (c.sidePanel === 'both' ? 2 : 1) && Math.abs(b0.Wtot - c.W - c.trim.l - c.trim.r - (c.sidePanel === 'both' ? 2 : 1) * b0.mats.facade.t) < 0.6, tag + ' panel detalı / en'); });
    if (!X.fill) ok(cabs.every(c => !c.trim.l && !c.trim.r), tag + ' doldurucu söndürülüb, amma planka var');
    // sokol: ayaq üstündəki hər modulun önü örtülür; hissələr listdən qısadır; kəsimdə və hesabda
    const KP = E.kitchenPlinth(p, S);
    if (!X.sokl) ok(!p.kplinth && !KP, tag + ' sokol söndürülüb, amma var');
    else { ok(p.kplinth && KP && KP.pieces.length, tag + ' sokol yoxdur');
      if (KP) { KP.pieces.forEach(pc => ok(pc.len > 0 && pc.len <= 2750 && pc.h >= 50, tag + ' sokol hissəsi ' + pc.len + '×' + pc.h));
        R0.items.forEach(it => { const c = p.cabinets[it.i], b0 = E.build(c, S); if (!c.kis || c.elev > 0 || it.wi < 0 || (c.appl && c.appl !== 'dw') || c.nicheFloor || b0.pt !== 'legs' || E.isCornerKind(c.kind)) return;
          const g = G0.walls[it.wi], [a, b] = wallS(it), cov = KP.pieces.filter(pc => pc.kind === 'front' && pc.wi === it.wi).reduce((s0, pc) => { const ta = (pc.a[0] - g.p0[0]) * g.d[0] + (pc.a[1] - g.p0[1]) * g.d[1], tb = (pc.b[0] - g.p0[0]) * g.d[0] + (pc.b[1] - g.p0[1]) * g.d[1]; return s0 + Math.max(0, Math.min(b, Math.max(ta, tb)) - Math.max(a, Math.min(ta, tb))); }, 0);
          ok(cov >= b - a - 2 * 20 - 1 - (c.sidePanel ? 36 : 0) - P.o.baseD * 0, tag + ' ' + c.name + ' önündə sokol yoxdur: ' + Math.round(cov) + ' / ' + Math.round(b - a));
          const pn = KP.pieces.filter(pc => pc.kind === 'front' && pc.wi === it.wi).map(pc => ((pc.a[0] + pc.b[0]) / 2 - g.p0[0]) * g.n[0] + ((pc.a[1] + pc.b[1]) / 2 - g.p0[1]) * g.n[1]);
          pn.forEach(d0 => ok(d0 < it.D - 20 && d0 > it.D - 200, tag + ' sokol qapılardan içəridə deyil: ' + Math.round(d0) + ' / ' + it.D)); });
        const cut0 = E.cutList(p, S, false), rowsK = cut0.groups.flatMap(g => g.rows.filter(x => /^Sokol \(mətbəx/.test(x.name))).reduce((s0, x) => s0 + x.qty, 0);
        ok(rowsK === KP.pieces.length, tag + ' kəsimdə sokol ' + rowsK + ' ≠ ' + KP.pieces.length);
        ok(cut0.hw.plinthClips >= KP.pieces.length * 2 && cut0.hw.plinthCorner === KP.corners, tag + ' sokol furniturası'); } }
  }
  // 7) kəsim və smeta qurulur
  const cut = E.cutList(p, S, false), co = E.costing(p, S, cut, E.nestAll(cut, S));
  ok(cut.total > 0 && co.final > 0, tag + ' kəsim / smeta boşdur');
  // təmiz otaq: iş üçbucağından başqa xəbərdarlıq yoxdur, üçbucaq 7 m-dən qısadır (düz mətbəxdə soyuducu ucda olanda bir tərəfi 2,7 m-i keçə bilər)
  if (expectClean) { ok(P.warn.filter(w => !/İş üçbucağı/.test(w)).length === 0, tag + ' xəbərdarlıq gözlənilmirdi: ' + P.warn.join(' | ')); ok(P.tri.sum && P.tri.sum <= 7000, tag + ' üçbucaq: ' + P.tri.sum); }
  return r;
}
// --- təmiz otaqlar: xəbərdarlıq olmamalıdır
check({ cabinets: [], plan: E.kitchenRoom(4800, 3000, 2700) }, { shape: 'line', walls: [0] }, 'düz 4800', true);
check({ cabinets: [], plan: E.kitchenRoom(3600, 3000, 2700) }, { shape: 'L', walls: [0, 1] }, 'L 3600×3000', true);
check({ cabinets: [], plan: E.kitchenRoom(2400, 3000, 2700) }, { shape: 'U', walls: [0, 1, 2] }, 'U 2400×3000', true);
{ const r = check({ cabinets: [], plan: E.kitchenRoom(3600, 4400, 2700) }, { shape: 'U', walls: [0, 1, 2], island: { on: true } }, 'U + ada', true); ok(r && r.plan.island.length >= 1, 'böyük U otağında ada qoyulmadı'); }
{ const r = check({ cabinets: [], plan: E.kitchenRoom(2400, 3000, 2700) }, { shape: 'U', walls: [0, 1, 2], island: { on: true } }, 'dar U + ada'); ok(r && r.plan.island.length === 0 && r.plan.warn.some(w => /Ada üçün yer yoxdur.*keçid/.test(w)), 'dar U-da ada qoyuldu / səbəb yazılmadı'); }
// --- qısa mətbəx: xəbərdarlıq verilir
{ const r = check({ cabinets: [], plan: E.kitchenRoom(2000, 3000, 2700) }, { shape: 'line', walls: [0] }, 'düz 2000'); ok(r && r.plan.warn.length > 0, 'qısa mətbəxdə xəbərdarlıq yoxdur'); }
// --- səhv girişlər
ok(!E.kitchenApply({ cabinets: [], plan: E.kitchenRoom(3600, 3000, 2700) }, S, { shape: 'L', walls: [0, 2] }).ok, 'ardıcıl olmayan divarlar qəbul olundu');
ok(!E.kitchenApply({ cabinets: [], plan: E.kitchenRoom(3600, 3000, 2700) }, S, { shape: 'L', walls: [0, 1], runs: [500, 3000] }).ok, 'küncdə yer olmadan qəbul olundu');
ok(!E.kitchenApply({ cabinets: [], plan: null }, S, { shape: 'line' }).ok, 'plansız qəbul olundu');
// --- su nöqtəsi: moyka onun yanında
{ const pl = E.kitchenRoom(4200, 3000, 2700); pl.objs = [{ t: 'water', w: 0, x: 3000, W: 60, y: 500 }];
  const r = check({ cabinets: [], plan: E.normPlan(pl) }, { shape: 'line', walls: [0] }, 'su nöqtəsi'); const sk = r.plan.slots.sink; ok(sk && Math.abs((sk.a + sk.b) / 2 - 3030) <= 600, 'moyka su çıxışından uzaqdır: ' + (sk && (sk.a + sk.b) / 2)); }
// --- pəncərə: plitə altında deyil, üst modul pəncərə qarşısında yox
{ const pl = E.kitchenRoom(4200, 3000, 2700); pl.objs = [{ t: 'window', w: 0, x: 2600, W: 1200, y: 900, H: 1400 }];
  const r = check({ cabinets: [], plan: E.normPlan(pl) }, { shape: 'line', walls: [0] }, 'pəncərə'); const hb = r.plan.slots.hob;
  ok(hb && !(hb.a < 3800 && hb.b > 2600), 'plitə pəncərənin altındadır'); ok(!r.plan.mods.some(m => m.row === 'up' && segX(m.s, m.s + m.W, 2600, 3800) > 0.5), 'üst modul pəncərənin qarşısındadır'); }
// --- kolon küncdə: künc modulu yox, kor zona
{ const pl = E.kitchenRoom(3600, 3000, 2700); pl.objs = [{ t: 'column', w: 0, x: 3200, W: 400, D: 400 }];
  const r = check({ cabinets: [], plan: E.normPlan(pl) }, { shape: 'L', walls: [0, 1] }, 'kolon küncdə'); ok(!r.plan.mods.some(m => m.role === 'corner') && r.plan.info.some(t => /künc modulu qoyulmadı/.test(t)), 'küncdə kolon olanda künc modulu qoyuldu'); }
// --- riger: hündür penal və üst modullar kəsilir
{ const pl = E.kitchenRoom(4200, 3000, 2500); pl.objs = [{ t: 'beam', w: 0, x: 0, W: 4200, D: 350, y: 2100, H: 400 }];
  const r = check({ cabinets: [], plan: E.normPlan(pl) }, { shape: 'line', walls: [0] }, 'riger'); ok(r.project.cabinets.filter(c => c.elev > 0 || /penalı/.test(c.name)).every(c => (c.obst || []).some(q => q.type === 'beam')), 'riger altındakı modullar kəsilmədi');
  ok(r.project.cabinets.some(c => c.elev > 0 && E.build(c, S).warn.some(w => /riger/i.test(w))), 'riger kəsimi detallara çatmadı'); }
// --- dayaz kolon (200 mm): modul qoyulur və kəsilir (boş yer qalmır)
{ const pl = E.kitchenRoom(4200, 3000, 2700); pl.objs = [{ t: 'column', w: 0, x: 3300, W: 300, D: 200 }];
  const r = check({ cabinets: [], plan: E.normPlan(pl) }, { shape: 'line', walls: [0], fridge: { type: 'none' } }, 'dayaz kolon');
  ok(r.plan.mods.some(m => m.row !== 'up' && m.s < 3300 + 300 && m.s + m.W > 3300), 'dayaz kolonun önündə modul yoxdur (bloklanıb)');
  ok(r.project.cabinets.some(c => c.elev === undefined || !c.elev ? (c.obst || []).some(q => q.type === 'column') : false), 'kolonun önündəki alt modul kəsilmədi'); }
// --- stoyak: su nöqtəsi yoxdursa moyka onun önündə (boru moykanın arxasından keçir)
{ const pl = E.kitchenRoom(4200, 3000, 2700); pl.objs = [{ t: 'pipe', w: 0, x: 2000, W: 110, D: 80 }];
  const r = check({ cabinets: [], plan: E.normPlan(pl) }, { shape: 'line', walls: [0] }, 'stoyak'); const sk = r.plan.slots.sink;
  ok(sk && sk.a <= 2000 && sk.b >= 2110, 'moyka stoyakın önündə deyil: ' + (sk && [sk.a, sk.b])); }
// --- avadanlıq ölçüləri: nişlər cihaza görə, nişlərdə qapı yoxdur (yalnız quraşdırılan soyuducuda fasad)
const room = () => ({ cabinets: [], plan: E.kitchenRoom(4600, 3000, 2700) });
const cabOf = (r, re) => r.project.cabinets.filter(c => re.test(c.name));
const geo = c => { const b = E.build(c, S), sides = b.parts.filter(p => /Yan/.test(p.name) && p.group !== 'trim'), sh = b.parts.filter(p => /Rəf/.test(p.name)).map(p => p.box.y).sort((x, y) => x - y);
  return { b, inner: sides.length >= 2 ? Math.max(...sides.map(p => p.box.x)) - Math.min(...sides.map(p => p.box.x + p.box.sx)) : null, sh, bot: b.parts.find(p => /^bottom(:s0)?$/.test(p.key || '')), doors: b.doorsInfo, t: b.t }; };
{ const r = check(room(), { shape: 'line', walls: [0], fridge: { type: 'built', W: 560, H: 1780, gL: 4, gR: 6, gT: 12, doors: 2 } }, 'quraşdırılan soyuducu'); const c = cabOf(r, /^Soyuducu penalı/)[0], g = c && geo(c);
  ok(c && Math.abs(g.inner - 570) < 0.6, 'penalın daxili eni soyuducu + boşluqlar deyil: ' + (g && g.inner));
  ok(c && Math.abs(g.sh[0] - g.b.innerBot - (1780 + 12)) < 0.6, 'niş hündürlüyü: ' + (g && g.sh[0] - g.b.innerBot));
  ok(c && g.doors.filter(d => d.y < g.sh[0]).length === 2 && g.doors.some(d => d.y > g.sh[0]), 'soyuducu fasadı (2) və üst qutu qapısı yoxdur');
  ok(c && c.backType === 'none', 'soyuducu penalında arxalıq var (havalandırma)'); }
{ const r = check(room(), { shape: 'line', walls: [0], fridge: { type: 'free', W: 600, H: 1850, D: 650, gL: 40, gR: 20, gT: 60, box: 'side' } }, 'sərbəst yan qutu'); const c = cabOf(r, /^Soyuducu qutusu/)[0], g = c && geo(c);
  ok(c && !g.bot && (g.b.legs || []).length === 0 && !g.b.parts.some(p => /Sokol/.test(p.name)), 'yan qutuda alt panel / ayaq var — soyuducu döşəmədə durmalıdır');
  ok(c && Math.abs(g.inner - 660) < 0.6 && Math.abs(g.sh[0] - 1910) < 0.6, 'yan qutunun eni / rəfi: ' + (g && [g.inner, g.sh[0]]));
  ok(c && g.doors.every(d => d.y > g.sh[0]), 'sərbəst soyuducunun önündə qapı var'); }
{ const r = check(room(), { shape: 'line', walls: [0], fridge: { type: 'free', W: 700, H: 1900, gL: 30, gR: 30, gT: 50, box: 'top', to: 'ceil' } }, 'üst qutu'); const c = cabOf(r, /^Soyuducu üstü/)[0];
  ok(c && c.elev === 1950 && c.W === 796 && Math.abs(c.elev + c.H - (2700 - 20)) < 1, 'üst qutu: ' + (c && [c.elev, c.W, c.H]));
  const f = r.plan.slots.fridge; ok(f && !r.plan.mods.some(m => m.row !== 'up' && m.role !== 'fridge' && m.s < f.b && m.s + m.W > f.a), 'soyuducunun yerinə alt modul qoyulub'); }
{ const r = check(room(), { shape: 'line', walls: [0], fridge: { type: 'free', W: 600, H: 1850, gL: 25, gR: 25, box: 'open' } }, 'açıq soyuducu'); const c = cabOf(r, /^Soyuducu yeri/)[0];
  ok(c && c.appl === 'fridge' && c.W === 686 && E.build(c, S).parts.length === 0, 'açıq soyuducu yeri'); }
{ const r = check(room(), { shape: 'line', walls: [0], fridge: { type: 'built', to: 'ceil' } }, 'penal tavana'); const c = cabOf(r, /^Soyuducu penalı/)[0]; ok(c && c.H === 2680, 'tavana qədər penal: ' + (c && c.H)); }
{ const r = check(room(), { shape: 'line', walls: [0], oven: { place: 'hob', W: 595, H: 595 }, hob: { W: 600 } }, 'duxovka plitə altında'); const c = cabOf(r, /duxovka altı/)[0], g = c && geo(c);
  ok(c && g.doors.length === 0 && g.b.parts.some(p => /Siyirmə fasadı/.test(p.name)), 'duxovka nişinin önündə qapı var / siyirmə yoxdur');
  ok(c && (c.H - g.sh[0] - g.t) >= 595 + 5 - 0.6, 'duxovka nişi alçaqdır: ' + (g && c.H - g.sh[0] - g.t)); }
{ const r = check(room(), { shape: 'line', walls: [0], oven: { place: 'tall', W: 595, H: 595 }, mw: { place: 'tall', W: 595, H: 380 } }, 'duxovka + mikro penalda'); const c = cabOf(r, /mikrodalğalı penalı/)[0], g = c && geo(c);
  ok(c && g.sh.length === 3 && Math.abs(g.sh[1] - g.sh[0] - g.t - 600) < 0.6 && Math.abs(g.sh[2] - g.sh[1] - g.t - 390) < 0.6, 'penalda nişlər: ' + (g && g.sh));
  ok(c && g.doors.length === 1 && g.doors[0].y > g.sh[2] && g.b.parts.filter(p => /Siyirmə fasadı/.test(p.name)).length >= 1, 'penalda qapı/siyirmə səhvdir'); }
{ const r = check(room(), { shape: 'line', walls: [0], mw: { place: 'upper', W: 595, H: 380 } }, 'mikro üst modulda'); const c = cabOf(r, /mikrodalğalı\)/)[0], g = c && geo(c);
  ok(c && g.sh.length >= 1 && g.sh[0] - g.b.innerBot >= 390 - 0.6 && g.doors.every(d => d.y > g.sh[0]), 'mikrodalğalı üst modulu: ' + (g && g.sh)); }
for (const [ty, cab] of [['built', true], ['chimney', false], ['incline', false], ['none', false]]) {
  const r = check(room(), { shape: 'line', walls: [0], hood: { type: ty, W: 900, clr: 720 }, hob: { W: 600, gas: true } }, 'aspirator ' + ty), hb = r.plan.slots.hob;
  const over = r.plan.mods.filter(m => m.row === 'up' && hb && m.s < (hb.b) && m.s + m.W > hb.a);
  if (cab) ok(cabOf(r, /^Aspirator modulu/).length === 1 && cabOf(r, /^Aspirator modulu/)[0].elev === 870 + 720, 'daxili aspirator modulu: ' + JSON.stringify(cabOf(r, /^Aspirator/).map(c => c.elev)));
  else { ok(cabOf(r, /^Aspirator modulu/).length === 0 && over.every(m => m.role === 'hoodFree'), ty + ': plitənin üstündə modul var'); ok(over.length === 1 && over[0].W >= 900 - 0.5, ty + ': aspirator yeri ' + JSON.stringify(over.map(m => m.W))); }
  if (ty === 'none') ok(r.plan.warn.some(w => /aspirator yoxdur/.test(w)), 'aspiratorsuz xəbərdarlıq yoxdur');
}
{ const r = check(room(), { shape: 'line', walls: [0], hob: { W: 750 }, oven: { place: 'tall' }, sink: { W: 860 } }, 'plitə 750, moyka 860');
  ok(r.plan.slots.hob && r.plan.slots.hob.b - r.plan.slots.hob.a === 800 && r.plan.slots.sink.b - r.plan.slots.sink.a === 900, 'modul eni: plitə ' + (r.plan.slots.hob && r.plan.slots.hob.b - r.plan.slots.hob.a) + ', moyka ' + (r.plan.slots.sink && r.plan.slots.sink.b - r.plan.slots.sink.a)); }
{ const r = check(room(), { shape: 'line', walls: [0], hood: { type: 'chimney', clr: 500 }, hob: { gas: true } }, 'aspirator alçaq'); ok(r.plan.warn.some(w => /qazda 650–750/.test(w)), 'qaz plitəsinə yaxın aspirator xəbərdarlığı yoxdur'); }
{ const r = check(room(), { shape: 'line', walls: [0], fridge: { type: 'built', H: 2100 } }, 'hündür soyuducu'); ok(r.plan.warn.some(w => /penala sığmır/.test(w)), 'sığmayan soyuducu xəbərdarlığı yoxdur'); }
// köhnə saxlanmış seçimlər (oven: 'tall', sink 800) oxunur
{ const n = E.normKitchen({ oven: 'tall', sink: { W: 800 } }); ok(n.oven.place === 'tall' && n.sink.W === 800, 'köhnə seçimlər oxunmadı'); }
// --- əvəzetmə: iki dəfə quranda dublikat yoxdur; əvəz etməsəniz köhnələr qalır
{ const base = { cabinets: [E.normCabinet(Object.assign(E.newCabinet('hinged', S), { pw: 2 }), S)], plan: E.kitchenRoom(3600, 3000, 2700) };
  const r1 = E.kitchenApply(base, S, { shape: 'L', walls: [0, 1] }), n1 = r1.project.cabinets.length;
  const r2 = E.kitchenApply(r1.project, S, { shape: 'L', walls: [0, 1] }); ok(r2.project.cabinets.length === n1 && r2.removed === n1 - 1, 'ikinci dəfə dublikat: ' + n1 + ' → ' + r2.project.cabinets.length);
  ok(r2.project.cabinets.some(c => c.kind === 'hinged' && c.pw === 2), 'başqa divardakı şkaf silindi');
  const r3 = E.kitchenApply(r1.project, S, { shape: 'L', walls: [0, 1], replace: false }); ok(r3.project.cabinets.length > n1, 'əvəz etmədən köhnələr qalmadı');
  const r4 = E.kitchenApply(base, S, { shape: 'L', walls: [0, 1] }); ok(JSON.stringify(r4.plan.mods) === JSON.stringify(r1.plan.mods), 'nəticə təkrarlanmır'); }
// --- avadanlıq variantları
for (const fr of ['built', 'free', 'none']) for (const ov of ['hob', 'tall', 'none']) for (const dw of [0, 450, 600]) for (const side of ['start', 'end'])
  check({ cabinets: [], plan: E.kitchenRoom(4200, 3000, 2700) }, { shape: 'L', walls: [0, 1], fridge: { type: fr, side }, oven: ov, dw }, 'L ' + fr + '/' + ov + '/' + dw + '/' + side);
// --- rənglər və avadanlıq görüntüsü: bütün aspirator / duxovka / mikrodalğalı variantları
['ldsp-walnut', 'ldsp-grey', 'ldsp-anthr', 'mdf-paint'].forEach(id => E.ensureDecor(S, id));
for (const hood of ['built', 'chimney', 'incline', 'none']) for (const ov of ['hob', 'tall']) for (const mw of ['none', 'upper', 'tall']) for (const fb of ['open', 'top', 'side', 'built']) {
  const col = { fac: 'ldsp-walnut', facU: hood === 'built' ? 'ldsp-grey' : '', body: mw === 'tall' ? 'ldsp-anthr' : '', wt: '#3a3b3d', app: pick(['inox', 'black', 'white']) };
  check({ cabinets: [], plan: E.kitchenRoom(4200, 3200, 2700) }, { shape: 'L', walls: [0, 1], hood: { type: hood }, oven: { place: ov }, mw: { place: mw }, fridge: fb === 'built' ? { type: 'built' } : { type: 'free', box: fb }, col }, 'rəng ' + hood + '/' + ov + '/' + mw + '/' + fb);
}
{ const n = E.normKitchen({ col: { fac: 'BAD ID!', wt: 'red', app: 'gold' } }); ok(n.col.fac === '' && n.col.wt === '#d9d4cb' && n.col.app === 'inox', 'pis rəng qəbul olundu: ' + JSON.stringify(n.col));
  const r = E.kitchenApply({ cabinets: [], plan: E.kitchenRoom(3600, 3000, 2700) }, S, { col: { fac: 'ldsp-yoxdur' } }); ok(r.ok && r.project.cabinets.every(c => c.facade !== 'ldsp-yoxdur'), 'olmayan material fasada yazıldı');
  const c = r.project.cabinets.find(x => x.kapp), c2 = E.normCabinet(JSON.parse(JSON.stringify(c)), S); ok(JSON.stringify(c2.kapp) === JSON.stringify(c.kapp), 'saxlananda avadanlıq itdi');
  const cut = E.cutList(r.project, S, false); ok(!JSON.stringify(cut).includes('Duxovka"') && cut.total > 0, 'avadanlıq kəsimə düşdü');
  const fp = E.frontPrims(E.build(r.project.cabinets.find(x => (x.kapp || []).some(q => q.t === 'oven')), S), {}).prims; ok(fp.some(q => q.t === 'rect' && q.fill === '#26282b'), 'öndən duxovkanın şüşəsi çəkilmir'); }
// --- sokol / panel / doldurucu söndürüləndə; yan panel və sol planka ilə şkaf otaqda düz yerdə
for (const ex of [{ sokl: false }, { panel: false }, { fill: false }, { sokl: false, panel: false, fill: false }])
  check({ cabinets: [], plan: E.kitchenRoom(3000, 3000, 2700) }, { shape: 'L', walls: [0, 1], runs: [0, 2400], extra: ex }, 'söndür ' + JSON.stringify(ex));
{ const r = check({ cabinets: [], plan: E.kitchenRoom(3000, 3000, 2700) }, { shape: 'line', walls: [0], runs: [2400] }, 'açıq uc 2400');
  ok(r.project.cabinets.filter(c => c.sidePanel === 'r').length >= 2, 'qısa sıranın açıq ucunda alt və üst panel yoxdur: ' + r.project.cabinets.map(c => c.sidePanel || '-').join(','));
  ok(!(r.plan.fillers || []).length || r.project.cabinets.some(c => c.trim.r > 0 || c.trim.l > 0), 'kiçik boşluqda doldurucu planka yoxdur'); }
{ const c = E.normCabinet(Object.assign(E.newCabinet('base', S), { W: 600, pw: 0, pgap: 400, sidePanel: 'both', trim: { l: 40, r: 0, top: 0 } }), S), p = E.normProject({ cabinets: [c], plan: E.kitchenRoom(3000, 3000, 2700) }, S);
  const R = E.computePlanLayout(p, S), it = R.items[0], b = E.build(c, S), cs = Math.cos(it.rot), sn = Math.sin(it.rot);
  ok(Math.abs(b.Wtot - 676) < 0.6 && Math.abs(it.W - 676) < 0.6, 'yan panel + planka eni: ' + b.Wtot);
  const xs = it.world.map(w => w[0]), zs = it.world.map(w => w[1]);
  b.parts.forEach(q => [[q.box.x, q.box.z], [q.box.x + q.box.sx, q.box.z + q.box.sz]].forEach(([x, z]) => { const wx = it.x + x * cs + z * sn, wz = it.z - x * sn + z * cs; ok(wx >= Math.min(...xs) - 5 && wx <= Math.max(...xs) + 5 && wz >= Math.min(...zs) - 5 && wz <= Math.max(...zs) + 5, 'detal otaqda ayaq izindən çıxır: ' + q.name); }));
  ok(E.normCabinet(Object.assign(E.newCabinet('cornerBase', S), { sidePanel: 'l' }), S).sidePanel === undefined && E.normCabinet(Object.assign(E.newCabinet('base', S), { sidePanel: 'x' }), S).sidePanel === undefined, 'yan panel normallaşdırılmır'); }
// --- təsadüfi otaqlar
const T = ['column', 'beam', 'pipe', 'window', 'door', 'water', 'radiator', 'vent'];
for (let k = 0; k < 120; k++) {
  const shape = pick(['line', 'L', 'U']), A = 1800 + Math.round(rnd() * 3600 / 10) * 10, B = 1800 + Math.round(rnd() * 3000 / 10) * 10, H = pick([2500, 2700, 3000]);
  const pl = E.kitchenRoom(A, B, H), m = shape === 'U' ? 3 : shape === 'L' ? 2 : 1, n = Math.floor(rnd() * 5);
  pl.objs = Array.from({ length: n }, () => { const t = pick(T), w = Math.floor(rnd() * m), L = w % 2 ? B : A, T0 = E.PLAN_OBJ[t]; return { t, w, x: Math.round(rnd() * (L - 200)), W: t === 'beam' ? Math.round(300 + rnd() * L) : T0.W, D: t === 'column' ? pick([150, 300, 450]) : T0.D, y: t === 'beam' ? H - pick([250, 400]) : T0.y, H: t === 'beam' ? 400 : T0.H }; });
  const o = { shape, walls: Array.from({ length: m }, (_, i) => i), sink: { W: pick([600, 800]) }, dw: pick([0, 450, 600]), hob: { W: pick([450, 600, 900]), gas: rnd() < 0.5 }, oven: pick(['hob', 'tall', 'none']), fridge: { type: pick(['built', 'free', 'none']), side: pick(['start', 'end']) }, island: { on: rnd() < 0.2 }, wt: pick([850, 870, 900]), upper: { on: rnd() < 0.85, H: pick([720, 920]), gap: pick([500, 550, 600]) } };
  check({ cabinets: [], plan: E.normPlan(pl) }, o, '#' + k + ' ' + shape + ' ' + A + '×' + B);
}
// --- montaj boşluğu: divar tam ölçüdür (5120) — modullar divara dirənmir, uclarda wallGap mm qalır və planka ilə bağlanır
{ const span = (r, wi) => { const L = E.computePlanLayout(r.project, S).items.filter(it => it.wi === wi); return L.length ? [Math.min(...L.map(it => it.s)), Math.max(...L.map(it => it.s + it.W))] : null; };
  const bare = (r, wi) => { const L = E.computePlanLayout(r.project, S).items.filter(it => it.wi === wi), xs = []; L.forEach(it => { const c = r.project.cabinets[it.i], t = c.trim || {}; xs.push([it.s + (t.l || 0), it.s + it.W - (t.r || 0)]); }); return [Math.min(...xs.map(q => q[0])), Math.max(...xs.map(q => q[1]))]; };
  [[undefined, 20], [35, 35], [0, 0]].forEach(([g, want]) => [['start', 'built'], ['end', 'built'], ['start', 'none']].forEach(([side, ft]) => {
    const tag = 'montaj boşluğu ' + want + ' ' + side + ' ' + ft, o = { shape: 'line', walls: [0], fridge: { type: ft, side } }; if (g !== undefined) o.wallGap = g;
    const r = check({ cabinets: [], plan: E.kitchenRoom(5120, 3000, 2700) }, o, tag); if (!r) { ok(false, tag + ' qurulmadı'); return; }
    const sp = span(r, 0), bs = bare(r, 0);
    ok(sp && Math.abs(sp[0]) < 0.6 && Math.abs(sp[1] - 5120) < 0.6, tag + ': planka ilə birlikdə divardan divara deyil ' + sp);
    ok(Math.abs(bs[0] - want) < 0.6 && Math.abs(5120 - bs[1] - want) < 0.6, tag + ': korpuslar divardan ' + want + ' mm aralı deyil ' + bs);
    ok(want ? r.plan.info.some(w => /^Montaj boşluğu/.test(w)) : !r.plan.info.some(w => /^Montaj boşluğu/.test(w)), tag + ': montaj boşluğu qeydi');
  }));
  // L: hər iki sərbəst ucda boşluq, küncdə yox; U: ortadakı divarın hər iki ucu küncdür — boşluq yalnız A-nın başında və C-nin sonunda
  { const r = check({ cabinets: [], plan: E.kitchenRoom(5120, 3000, 2700) }, { shape: 'L', walls: [0, 1] }, 'montaj boşluğu L'); const a = bare(r, 0), b = bare(r, 1);
    ok(Math.abs(a[0] - 20) < 0.6 && Math.abs(3000 - b[1] - 20) < 0.6, 'L: sərbəst uclarda 20 mm yoxdur ' + a + ' / ' + b); }
  { const r = check({ cabinets: [], plan: E.kitchenRoom(3000, 3600, 2700) }, { shape: 'U', walls: [0, 1, 2] }, 'montaj boşluğu U'); const a = bare(r, 0), c = bare(r, 2);
    ok(Math.abs(a[0] - 20) < 0.6 && Math.abs(3000 - c[1] - 20) < 0.6, 'U: sərbəst uclarda 20 mm yoxdur ' + a + ' / ' + c); }
  // xətt divara çatmırsa (uzunluğu yazılıb) — o ucda boşluq saxlanılmır
  { const r = check({ cabinets: [], plan: E.kitchenRoom(5120, 3000, 2700) }, { shape: 'line', walls: [0], runs: [4000] }, 'montaj boşluğu qısa xətt'); const sp = bare(r, 0);
    ok(Math.abs(sp[0] - 20) < 0.6 && sp[1] >= 4000 - 0.6, 'qısa xətt: sonda boşluq olmamalıdır ' + sp); }
}
// --- künc modulları: üst künc — qatlanan qapı (tək tutacaq A-nın sərbəst ucunda, A qapısı B-yə 90° künc petləsi ilə); alt künc — L-forma iş səthi (3D-də boşluq qalmır)
{ const r = check({ cabinets: [], plan: E.kitchenRoom(3600, 3000, 2700) }, { shape: 'L', walls: [0, 1] }, 'künc modulları');
  const up = r.project.cabinets.find(c => c.kind === 'cornerWall'), lo = r.project.cabinets.find(c => c.kind === 'cornerBase');
  ok(up && up.corner.fold, 'üst künc modulunda qatlanan qapı yoxdur');
  if (up) { const b = E.build(up, S), ds = b.parts.filter(p => p.group === 'door'), withH = ds.filter(d => d.handle);
    ok(ds.length === 2, 'üst künc: 2 qapı olmalıdır: ' + ds.length);
    ok(withH.length === 1 && /A qanadı/.test(withH[0].name), 'üst künc: tək tutacaq A qapısında olmalıdır');
    const A = ds.find(d => /A qanadı/.test(d.name));
    ok(A && A.hinge === 'L' && A.fold === 'leaf' && A.c.x > b.corner.D2, 'üst künc: A qapısı küncdən (B-yə) petlələnməlidir');
    ok(A && A.handle && A.handle.u > A.dim.w / 2, 'üst künc: tutacaq A qapısının sərbəst (sağ) ucunda deyil: ' + (A && A.handle && A.handle.u));
    ok(b.hw.hingesFold === A.hinges.n && b.hw.hinges === ds.find(d => /B qanadı/.test(d.name)).hinges.n, 'üst künc: petlə sayı (adi / 90° künc) səhvdir'); }
  if (lo) { const b = E.build(lo, S), q = b.worktopL;
    ok(q && q.boxes.length === 2 && Math.abs(q.t - lo.worktop.t) < 0.6, 'alt künc modulunda L-forma iş səthi yoxdur');
    if (q) { const zf = Math.max(...q.boxes.map(x => x.z + x.sz)), xf = Math.max(...q.boxes.map(x => x.x + x.sx));
      ok(Math.abs(zf - lo.corner.W2) < 1 && Math.abs(xf - lo.W) < 1, 'künc səthi modulun hər iki qanadını örtmür: ' + [xf, zf]); } }
}
// modulun sürətli qurulması: modul silinəndə qalan boşluğa qonşu uzanır — başqa modullar tərpənmir, xəbərdarlıq çıxmır
{
  const rooms = [['düz', E.kitchenRoom(4800, 3000, 2700), { shape: 'line', walls: [0] }], ['L', E.kitchenRoom(3600, 3000, 2700), { shape: 'L', walls: [0, 1] }], ['U', E.kitchenRoom(2400, 3000, 2700), { shape: 'U', walls: [0, 1, 2] }]];
  rooms.forEach(([nm, plan, o]) => {
    const p0 = E.kitchenApply({ cabinets: [], plan }, S, o).project;
    p0.cabinets.forEach((c, i) => { const g = E.kitModGaps(p0, S, i); ok(!g || (g.L < 1 && g.R < 1), nm + ': təzə mətbəxdə «' + c.name + '» yanında boşluq qalıb ' + (g && [g.L, g.R])); });
    p0.cabinets.forEach((c0, k) => {
      if (E.isCornerKind(c0.kind) || !['wall', 'base', 'drawers', 'narrow'].includes(c0.krole)) return;
      const L0 = E.computePlanLayout(p0, S), it = L0.items.find(x => x.i === k), p = E.clone(p0), up = c0.elev > 0;
      // silinən modulun yeri boş qalır: arxasındakı modul əvvəldən boşluq alır
      const next = L0.items.filter(x => x.wi === it.wi && x.i > k && (x.lv === it.lv || x.lv === 'both' || x.lv === 'all')).sort((a, b) => a.i - b.i)[0];
      if (next) p.cabinets[next.i].pgap += it.W + c0.pgap;
      p.cabinets.splice(k, 1);
      const Lp = E.computePlanLayout(p, S), pos = new Map(Lp.items.map(x => [p.cabinets[x.i].id, x.s]));
      const nb = Lp.items.filter(x => x.wi === it.wi && !E.isCornerKind(p.cabinets[x.i].kind) && (up ? p.cabinets[x.i].elev > 0 : !(p.cabinets[x.i].elev > 0)) && ['wall', 'base', 'drawers', 'narrow', 'sink', 'hob', 'dw'].includes(p.cabinets[x.i].krole));
      const fixedW = n => ['hob', 'dw'].includes(p.cabinets[n.i].krole);
      const left = nb.filter(x => x.s + x.W <= it.s + 1).sort((a, b) => b.s - a.s)[0], right = nb.filter(x => x.s >= it.s + it.W - 1).sort((a, b) => a.s - b.s)[0];
      [[right, 'L'], [left, 'R']].forEach(([n, side]) => {
        if (!n || (side === 'L' ? Math.abs(n.s - it.s - it.W) > 2 : Math.abs(n.s + n.W - it.s) > 2)) return;   // yalnız bitişik qonşu (arada aspirator / cihaz yoxdur)
        if (fixedW(n)) { const rr = E.kitModGrow(p, S, n.i, side); ok(!rr.ok && /cihaz/i.test(rr.msg), nm + ': cihaz modulu (' + p.cabinets[n.i].name + ') uzadıldı'); return; }
        const g = E.kitModGaps(p, S, n.i), tag = nm + ' ' + c0.name + ' (№' + (k + 1) + ') silinib, qonşu ' + (side === 'L' ? 'sola' : 'sağa');
        ok(g && Math.abs((side === 'L' ? g.L : g.R) - it.W) < 25, tag + ': boşluq səhv ölçülür ' + (g && [g.L, g.R]) + ' / ' + it.W);
        const r = E.kitModGrow(p, S, n.i, side); ok(r.ok, tag + ': uzanmadı — ' + r.msg); if (!r.ok) return;
        const L2 = E.computePlanLayout(r.project, S), me = p.cabinets[n.i].id;
        ok(L2.warn.length === 0, tag + ': xəbərdarlıq — ' + L2.warn[0]);
        ok(L2.items.every(x => { const c = r.project.cabinets[x.i]; return c.id === me || Math.abs(pos.get(c.id) - x.s) < 0.6; }), tag + ': başqa modul tərpəndi');
        const m2 = L2.items.find(x => r.project.cabinets[x.i].id === me), g2 = E.kitModGaps(r.project, S, m2.i);
        ok(g2 && (r.capped ? Math.abs((side === 'L' ? g2.L : g2.R) - r.left) < 1 : (side === 'L' ? g2.L : g2.R) < 1), tag + ': uzandıqdan sonra boşluq səhvdir ' + (g2 && [g2.L, g2.R]) + (r.capped ? ' (ən böyük en, qalmalı ' + r.left + ')' : ''));
        const c2 = r.project.cabinets[m2.i], nD = E.build(c2, S).doorsInfo.length; ok(!(c2.W > 600 && nD === 1 && !c2.klift) && !(c2.klift && c2.W > 1200), tag + ': enli modulda tək qapı (' + c2.W + ')');
      });
    });
  });
  // sürətli seçimlər
  let p = E.kitchenApply({ cabinets: [], plan: E.kitchenRoom(3600, 3000, 2700) }, S, { shape: 'L', walls: [0, 1] }).project;
  const bi = p.cabinets.findIndex(c => c.krole === 'base'), ui0 = p.cabinets.findIndex(c => c.krole === 'wall'), step = (i, k, v) => { const r = E.kitQuick(p, S, i, k, v); ok(r.ok, 'kitQuick ' + k + '=' + v + ': ' + r.msg); if (r.ok) p = r.project; return E.kitQuickInfo(p, S, i); };
  let I = step(bi, 'door', 'drw'); ok(I.door === 'drw' && p.cabinets[bi].krole === 'drawers' && I.drN >= 2, 'siyirməyə keçmədi');
  I = step(bi, 'drN', 4); ok(I.drN === 4 && E.build(p.cabinets[bi], S).parts.filter(x => /siyirmə/i.test(x.name) && x.group === 'door').length >= 0, 'siyirmə sayı');
  I = step(bi, 'door', '1'); ok(I.door === 1 && p.cabinets[bi].krole === 'base' && I.shelves >= 1, 'siyirmədən qapıya qayıtmadı');
  const h0 = I.hinge, h1 = h0 === 'L' ? 'R' : 'L'; I = step(bi, 'hinge', h1); ok(I.hinge === h1, 'petlə tərəfi dəyişmədi');
  { const d = E.build(p.cabinets[bi], S).doorsInfo[0]; ok(d.handle && (h1 === 'L' ? d.handle.u > d.w / 2 : d.handle.u < d.w / 2), 'dəstək petlənin əks tərəfində deyil'); }
  I = step(bi, 'shelves', 3); ok(p.cabinets[bi].sections[0].shelves === 3, 'rəf sayı');
  I = step(bi, 'acc', 'bin'); ok(I.acc.bin === 1, 'aksesuar əlavə olmadı'); I = step(bi, 'acc', 'bin'); ok(!I.acc.bin, 'aksesuar silinmədi');
  I = step(bi, 'door', 'open'); ok(I.door === 'open' && E.build(p.cabinets[bi], S).doorsInfo.length === 0, 'açıq rəf olmadı');
  ok(!E.kitQuick(p, S, bi, 'door', 'lift').ok && !E.kitQuick(p, S, ui0, 'door', 'drw').ok, 'altda lift / üstdə siyirmə qəbul olundu');
  I = step(ui0, 'door', '2'); ok(I.door === 2 && !p.cabinets[ui0].klift, 'üstdə 2 qapı'); I = step(ui0, 'glass', 1); ok(p.cabinets[ui0].kglass === 'alu', 'şüşə fasad');
  I = step(ui0, 'door', 'lift'); ok(I.door === 'lift' && p.cabinets[ui0].klift === 'HK', 'lift qayıtmadı');
  ok(E.computePlanLayout(p, S).warn.length === 0, 'sürətli seçimlərdən sonra plan xəbərdarlığı');
}
// təzə mətbəxdə heç bir modulun yanında örtülməmiş boşluq qalmır (doldurucu planka modula verilir — künc qanadı, montaj boşluğu yanında da)
for (const shape of ['line', 'L', 'U']) for (let A = 1800; A <= 5200; A += 260) for (const B of [2200, 3000]) {
  const r = E.kitchenApply({ cabinets: [], plan: E.kitchenRoom(A, B, 2700) }, S, { shape, walls: shape === 'line' ? [0] : shape === 'L' ? [0, 1] : [0, 1, 2] }); if (!r.ok) continue;
  r.project.cabinets.forEach((c, i) => { const g = E.kitModGaps(r.project, S, i); ok(!g || (g.L < 1 && g.R < 1), shape + ' ' + A + '×' + B + ': «' + c.name + '» yanında örtülməmiş boşluq ' + (g && [g.L, g.R])); });
}
if (bad) { console.log('mətbəx qurucusu: ' + bad + ' problem (' + checks + ' yoxlama)'); process.exit(1); }
console.log('mətbəx qurucusu: problem yoxdur (' + checks + ' yoxlama)');
