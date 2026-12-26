// Mətbəx qurucusunun ümumi yoxlamaları: qurulmuş mətbəx (kitchenApply nəticəsi) qaydalara uyğundurmu.
// kitchen.test.js (sabit hallar) və metbex-500.js (hər dəfə yeni təsadüfi mətbəxlər) ikisi də bunu işlədir.
const E = require('../www/js/engine.js');
const inter = (a, b) => a.x < b.x + b.sx - 0.6 && a.x + a.sx > b.x + 0.6 && a.y < b.y + b.sy - 0.6 && a.y + a.sy > b.y + 0.6 && a.z < b.z + b.sz - 0.6 && a.z + a.sz > b.z + 0.6;
const segX = (a0, a1, b0, b1) => Math.min(a1, b1) - Math.max(a0, b0);
function kitchenChecks(r, o, tag, ok, S) {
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
      if ((q.t === 'pipe' ? q.D + q.W / 2 : q.D) <= E.backOff(c, b) + 0.5) return;   // arxadakı boşluqdan keçir
      const oh = q.H || plan.H; if (segX(elev, top, q.y, q.y + oh) <= 1 || segX(it.s, it.s + it.W, q.x, q.x + q.W) <= 0.5) return;
      ok((c.obst || []).some(x => x.type === q.t), tag + ' ' + c.name + ' ' + q.t + ' qarşısındadır, amma kəsilməyib');
      if (q.t !== 'beam') ok(c.appl !== 'dw' && !/duxovka altı|penalı|Soyuducu yeri|Soyuducu qutusu/.test(c.name), tag + ' ' + c.name + ' (tam dərinlik) ' + q.t + ' qarşısına qoyulub');
    });
  });
  // 5) hündürlüklər
  // gola «korpus qısa»: üst modulun korpusu ud qədər yuxarıdan başlayır (qapı yerində qalır)
  const gShort = c => P.o.gola.on && P.o.gola.up === 'short' && c.fdrop > 0 ? P.o.gola.ud : 0;
  cabs.forEach(c => {
    const role = E.kitRoleOf(c);
    if (/^Aspirator modulu/.test(c.name)) { ok(Math.abs(c.elev + c.H - (c.kantJ ? c.antresol - E.matById(S, c.body).t / 2 : 0) - (K.uElev + K.uH)) < 1 && Math.abs(c.elev - gShort(c) - (P.o.hood.align === 'line' ? K.uElev : Math.max(K.uElev + K.uH - E.KSTD.wall.Hr[1], Math.min(K.uElev + K.uH - 150, P.o.wt + P.o.hood.clr)))) < 1, tag + ' aspirator modulu: ' + c.elev + '+' + c.H); }
    else if (/^Soyuducu üstü/.test(c.name)) ok(Math.abs(c.elev - (P.o.fridge.H + P.o.fridge.gT)) < 1, tag + ' soyuducu üstü qutu: ' + c.elev);
    else if (role === 'ant' || role === 'cornerAnt') {   // antresol: üst modulların / penalların üstündə, dərinliyi üst modul və ya penal kimi
      ok(Math.abs(c.elev - K.antElev) < 1 && Math.abs(c.H - K.antH) < 1, tag + ' antresolun yeri: ' + c.name + ' ' + c.elev + '+' + c.H + ' ≠ ' + K.antElev + '+' + K.antH);
      ok(P.o.wtDep > 0 && (c.kantT || P.o.ant.depth === 'tall') || (c.kantT ? c.D >= P.o.upper.D : c.D === (P.o.ant.depth === 'tall' ? (P.o.tallDep > 0 ? P.o.tallDep : P.o.baseD) : P.o.upper.D)), tag + ' antresol dərinliyi ' + c.D); }
    else if (c.elev > 0) { ok(Math.abs(c.elev - gShort(c) - K.uElev) < 1, tag + ' üst modulun hündürlüyü: ' + c.name + ' ' + c.elev); ok(c.D === P.o.upper.D, tag + ' üst modul dərinliyi: ' + c.name + ' ' + c.D); }
    else if (/^Soyuducu yeri/.test(c.name)) ok(Math.abs(c.H - P.o.fridge.H) < 1, tag + ' sərbəst soyuducu yeri ' + c.H);
    else if (c.fpan) ok(c.H <= K.ceilH + 1 && c.H >= P.o.fridge.H + P.o.fridge.gT, tag + ' panel qutunun hündürlüyü ' + c.H);   // panel qutu soyuducunun üstündə bitə bilər
    else if (/penalı|Soyuducu|^Penal/.test(c.name)) ok(Math.abs(c.H - (P.o.fridge.to === 'ceil' && /Soyuducu/.test(c.name) ? K.ceilH : K.tallH)) < 1, tag + ' penal hündürlüyü: ' + c.name + ' ' + c.H + ' ≠ ' + K.tallH);
    else ok(Math.abs(c.H - K.baseH) < 1 && c.worktop && c.worktop.on, tag + ' alt modul hündürlüyü / səth: ' + c.name + ' ' + c.H);
    // qapı eni: adi alt / üst modulda qapı seçilən ən böyük endən enli olmur (qaldırıcılı üst qapı, siyirmə, açıq rəf, birləşmiş korpus — sayılmır)
    if (['base', 'wall'].includes(c.krole) && !c.klift && !c.kopen && !c.kjoin && c.sections.length === 1 && !(c.sections[0].drawers > 0) && c.sections[0].doors > 0 && P.o.mods && P.o.mods.split !== 'single') {
      const dn = c.sections[0].doors, wD = (c.W - (c.kblind ? c.kblind.d + c.kblind.g : 0)) / dn; ok(wD <= P.o.mods.doorMax + 160 || c.W >= 500 && dn === 2, tag + ' qapı çox enlidir: ' + c.name + ' ' + c.W + ' / ' + dn + ' qapı'); }
    if (c.worktop && c.worktop.on && !E.isCornerKind(c.kind)) ok(c.worktop.t === P.o.wtT, tag + ' səthin qalınlığı ' + c.worktop.t + ' ≠ ' + P.o.wtT);
    if (!(c.elev > 0) && c.plinth && !c.nicheFloor && !c.appl) ok(P.o.legH > 0 ? c.plinth.type === 'legs' && c.plinth.h === P.o.legH : c.plinth.type !== 'legs', tag + ' ayaqlar ' + JSON.stringify([c.plinth.type, c.plinth.h]) + ' ≠ ' + P.o.legH + ': ' + c.name);
  });
  ok(Math.abs(K.uElev - (P.o.wt + P.o.upper.gap)) < 1, tag + ' üst sıranın hündürlüyü');
  // 5b) dəzgah dərinliyi rejimi: bütün alt modulların dəzgahı eyni dərinlikdə, önləri bir xətdə; penal / soyuducu dəzgah dərinliyində; boşluq divarla korpus arasındadır
  if (P.o.wtDep > 0) { const KD = E.kitDepth(P.o, S), WP = E.worktopPlan(p, S), tl = ['fridge', 'ovenTall', 'mwTall', 'penal'];
    ((WP && WP.runs) || []).forEach(q => { if (!q.island) ok(Math.abs(q.D - KD.wt) < 1.1, tag + ' dəzgahın dərinliyi ' + q.D + ' ≠ ' + KD.wt); });
    cabs.forEach(c => { const it = L0.items[p.cabinets.indexOf(c)], b = E.build(c, S), g = G.walls[c.pw], ba = E.kitchenOf(c) === 'base', z0 = (it.x - g.p0[0]) * g.n[0] + (it.z - g.p0[1]) * g.n[1];   // korpusun 0 nöqtəsi divardan
      if (ba) { ok(c.bgap >= 0 && Math.abs(it.D - (KD.wt - 20)) < 1.1, tag + ' alt modulun önü dəzgahdan 20 mm içəridə deyil: ' + c.name + ' ' + it.D);
        ok(Math.abs(z0 - c.bgap - b.extB) < 0.6, tag + ' boşluq ' + c.name + ' ' + z0); const ns = b.parts.filter(x => !/^Dekor yan/.test(x.name)).map(x => x.box.z); if (ns.length) ok(z0 + Math.min(...ns) >= c.bgap - 0.6, tag + ' detal boru boşluğuna girir: ' + c.name);
        b.parts.filter(x => /^Dekor yan/.test(x.name)).forEach(x => ok((Math.abs(z0 + x.box.z) < 0.6 || (c.obst || []).some(q => q.d > 0 && q.x < x.box.x + x.box.sx && q.x + q.w > x.box.x && x.box.z >= q.d - 0.6 && x.box.z <= q.d + 6)) && Math.abs(x.box.z + x.box.sz - b.D - b.extF) < 0.6, tag + ' yan panel divara çatmır: ' + c.name)); }
      else if (tl.includes(c.krole) || c.kantT) { const TD = E.kitTallD(P.o, 18), FD = Math.max(KD.tall, E.kitFridgeD(P.o, 18)), lo = c.krole === 'fridge' ? KD.tall : c.kantT ? Math.min(TD, KD.tall) : TD, need = c.krole === 'fridge' ? FD : c.kantT ? Math.max(TD, FD) : TD; ok(it.D >= lo - 1.1 && it.D <= need + 1.1 && c.bgap === 0, tag + ' penal dəzgah dərinliyində deyil: ' + c.name + ' ' + it.D + ' ≠ ' + TD); } }); }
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
        if (q.t === 'sink' || q.t === 'hob') { const wt = b.worktop || (b.worktopL && c.worktop && c.worktop.on ? c.worktop : null); ok(wt && Math.abs(q.y - (b.H + wt.t)) < 0.6, tag + ' ' + c.name + ': ' + q.t + ' səthin üstündə deyil'); return; }
        if (q.t === 'fridge' && !q.hid) return;   // sərbəst soyuducu qutudan çıxa bilər
        if (q.t === 'hood') { ok(q.y + q.h <= 0.5 && q.y >= -80, tag + ' daxili aspirator modulun altında deyil'); return; }
        ok(q.t === 'led' || q.y >= -0.5 && q.y + q.h <= b.Htot + 0.5 && q.z >= -0.5 - E.backOff(c, b) && q.z + q.d <= b.D + 0.5, tag + ' ' + c.name + ': ' + q.t + ' şkafdan çıxır');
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
    else { ok(p.kplinth && ((KP && KP.pieces.length) || !p.cabinets.some(c => !(c.elev > 0) && E.build(c, S).pt === 'legs')), tag + ' sokol yoxdur');
      if (KP) { KP.pieces.forEach(pc => ok(pc.len > 0 && pc.len <= 2780 && pc.h >= Math.min(50, P.o.legH - 2), tag + ' sokol hissəsi ' + pc.len + '×' + pc.h));
        R0.items.forEach(it => { const c = p.cabinets[it.i], b0 = E.build(c, S); if (!c.kis || c.elev > 0 || it.wi < 0 || (c.appl && c.appl !== 'dw') || c.nicheFloor || b0.pt !== 'legs' || E.isCornerKind(c.kind)) return;
          const g = G0.walls[it.wi], [a, b] = wallS(it), cov = KP.pieces.filter(pc => pc.kind === 'front' && pc.wi === it.wi).reduce((s0, pc) => { const ta = (pc.a[0] - g.p0[0]) * g.d[0] + (pc.a[1] - g.p0[1]) * g.d[1], tb = (pc.b[0] - g.p0[0]) * g.d[0] + (pc.b[1] - g.p0[1]) * g.d[1]; return s0 + Math.max(0, Math.min(b, Math.max(ta, tb)) - Math.max(a, Math.min(ta, tb))); }, 0);
          ok(cov >= b - a - 2 * 20 - 1 - (c.sidePanel ? 36 : 0) - (c.kblind ? c.kblind.d + 60 : 0), tag + ' ' + c.name + ' önündə sokol yoxdur: ' + Math.round(cov) + ' / ' + Math.round(b - a));
          const tt = q => (q[0] - g.p0[0]) * g.d[0] + (q[1] - g.p0[1]) * g.d[1], pn = KP.pieces.filter(pc => pc.kind === 'front' && pc.wi === it.wi && Math.min(b, Math.max(tt(pc.a), tt(pc.b))) - Math.max(a, Math.min(tt(pc.a), tt(pc.b))) > 50).map(pc => ((pc.a[0] + pc.b[0]) / 2 - g.p0[0]) * g.n[0] + ((pc.a[1] + pc.b[1]) / 2 - g.p0[1]) * g.n[1]);
          pn.forEach(d0 => ok(d0 < it.D - 20 && d0 > it.D - 200, tag + ' sokol qapılardan içəridə deyil: ' + Math.round(d0) + ' / ' + it.D)); });
        const cut0 = E.cutList(p, S, false), rowsK = cut0.groups.flatMap(g => g.rows.filter(x => /^Sokol \(mətbəx/.test(x.name))).reduce((s0, x) => s0 + x.qty, 0);
        ok(rowsK === KP.pieces.length, tag + ' kəsimdə sokol ' + rowsK + ' ≠ ' + KP.pieces.length);
        ok(cut0.hw.plinthClips >= KP.pieces.length * 2 && cut0.hw.plinthCorner === KP.corners, tag + ' sokol furniturası'); } }
  }
  return true;
}
module.exports = { kitchenChecks, inter, segX };
