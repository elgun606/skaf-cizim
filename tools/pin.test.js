// Mətbəx: sabit yerlər (moyka / plitə / soyuducu) və sabitlənmiş şkafın yerində qalması
const E = require('../www/js/engine.js');
const S = E.normSettings({});
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('■ sabit yer:', m); } };
const base = () => { const p = E.normProject({ cabinets: [] }, S); p.plan = E.kitchenRoom(3600, 3000, 2700); return p; };
const items = (p) => { const L = E.computePlanLayout(p, S); return { L, by: role => L.items.find(it => p.cabinets[it.i].krole === role) }; };
// moyka mərkəzi sağdan 1340, plitə mərkəzi soldan 1300, soyuducu soldan 0
let r = E.kitchenApply(base(), S, { sink: { W: 780, pin: { on: true, ref: 'R', v: 1340, to: 'c' } }, hob: { pin: { on: true, ref: 'L', v: 1300, to: 'c' } }, fridge: { pin: { on: true, ref: 'L', v: 0, to: 'e' } } });
ok(r.ok, 'mətbəx qurulmadı');
let { L, by } = items(r.project), sk = by('sink'), hb = by('hob'), fr = by('fridge');
ok(sk && Math.abs(sk.L - sk.s - sk.W / 2 - 1340) <= sk.W / 2 - 100 + 0.6, 'moyka sağdan 1340 ± tolerans içində deyil: ' + (sk && sk.L - sk.s - sk.W / 2));
ok(hb && Math.abs(hb.s + hb.W / 2 - 1300) <= hb.W / 2 - 100 + 0.6, 'plitə soldan 1300 ± tolerans içində deyil');   // sabit yer — ideal yer ± (en/2 − 100)
ok(fr && Math.abs(fr.s) < 0.6, 'soyuducu soldan 0-da deyil');
ok(r.project.cabinets.filter(c => c.pin).length === 3, 'üç modul sabitlənməlidir');
// kənar modul: kənarına qədər sağdan 500
r = E.kitchenApply(base(), S, { sink: { pin: { on: true, ref: 'R', v: 500, to: 'e' } } }); ({ by } = items(r.project)); sk = by('sink');
ok(sk && Math.abs(sk.L - sk.s - sk.W - 500) < 0.6, 'moykanın sağ kənarı sağdan 500-də deyil');
// qonşu böyüyəndə sabitlənmiş yerində qalır, xəbərdarlıq çıxır
r = E.kitchenApply(base(), S, { sink: { pin: { on: true, ref: 'R', v: 1340, to: 'c' } } });
const p2 = E.clone(r.project), L0 = E.computePlanLayout(p2, S), skI = L0.items.find(it => p2.cabinets[it.i].krole === 'sink');
const prev = L0.items.filter(it => !(p2.cabinets[it.i].elev > 0) && it.s < skI.s).sort((a, b) => b.s - a.s)[0];
p2.cabinets[prev.i].W += 120; ({ L, by } = items(p2)); sk = by('sink');
ok(Math.abs(sk.s - skI.s) < 0.6, 'qonşu böyüyəndə sabit moyka yerindən oynadı');
ok(L.warn.some(w => /Sabitlənmiş/.test(w)), 'sabitlənmişə girəndə xəbərdarlıq yoxdur');
// mümkün olmayan yer: xəbərdarlıq + adi qaydada
r = E.kitchenApply(base(), S, { sink: { pin: { on: true, ref: 'R', v: 50, to: 'c' } } });
ok(r.ok && r.plan.warn.some(w => /Alınmadı/.test(w)), 'xəttdən çıxan sabit yer üçün xəbərdarlıq yoxdur');
ok(!r.project.cabinets.some(c => c.pin), 'alınmayan sabit yer sabitlənməməlidir');
// normCabinet: zibil pin atılır
ok(!E.normCabinet({ pin: 'x' }, S).pin && E.normCabinet({ pin: { wi: 1, c: 500 } }, S).pin.c === 500, 'pin normallaşdırılmır');

// çıxış qaydası: moyka çıxışın üstündə, çıxış modulun kənarından ən azı edge mm içəridə (kolon mərkəzi tutursa da)
{ const S2 = E.normSettings({ kit: { edge: 100 } });
  const p = base(); p.plan.objs = [{ id: 'w', t: 'water', w: 0, x: 1320, W: 60, H: 60, D: 0, y: 500 }]; p.plan = E.normPlan(p.plan);
  const r = E.kitchenApply(p, S2, {}), L = E.computePlanLayout(r.project, S2), sk = L.items.find(it => r.project.cabinets[it.i].krole === 'sink');
  ok(sk && 1350 - sk.s >= 99.5 && sk.s + sk.W - 1350 >= 99.5, 'çıxış moyka modulunun içində (kənardan ≥ 100) deyil: ' + (sk && [sk.s, sk.s + sk.W]));
  // variantlar: bir neçə fərqli düzülüş, hamısında çıxış qaydası qorunur
  const V = E.kitchenVariants(p, S2, {}); ok(V.length >= 2, 'variant azdır: ' + V.length);
  V.filter(x => x.plan.cat !== 'forced').forEach(x => { const m = x.plan.mods.find(q => q.role === 'sink'); ok(m && 1350 - m.s >= 99.5 && m.s + m.W - 1350 >= 99.5, 'variant ' + x.v + ': çıxış moykanın içində deyil'); });
  // görünüşü dəyiş: sabitlənmiş şkaflar yerində qalır
  const pr = r.project, L0 = E.computePlanLayout(pr, S2), bi = pr.cabinets.findIndex(c => ['base', 'cargo', 'drawers'].includes(c.krole)), it0 = L0.items.find(x => x.i === bi);
  pr.cabinets[bi].pin = { wi: it0.wi, c: it0.off + it0.W / 2 };
  E.kitchenVariants(pr, S2, pr.kit, { keep: true }).forEach(x => { const r2 = E.kitchenApply(pr, S2, Object.assign({}, pr.kit, { variant: x.v }), { keep: true }), L2 = E.computePlanLayout(r2.project, S2);
    const it2 = L2.items.find(q => r2.project.cabinets[q.i].id === pr.cabinets[bi].id); ok(it2 && Math.abs(it2.s - it0.s) < 0.6, 'görünüş ' + x.v + ': sabit şkaf yerindən oynadı'); ok(!L2.warn.some(w => /girir|sığmır/.test(w)), 'görünüş ' + x.v + ': ' + L2.warn.join('; ')); }); }
// dar modul — kargo; ayarda «qapılı» — dar rəfli
{ const p = base(); const r = E.kitchenApply(p, S, {}); const has = r.project.cabinets.some(c => c.krole === 'cargo' || c.krole === 'narrow'); 
  if (has) ok(r.project.cabinets.filter(c => c.krole === 'narrow' && c.W >= 150).length === 0, 'kargo ayarında dar modul qapılı qaldı');
  const S3 = E.normSettings({ kit: { narrowFill: 'door' } }), r3 = E.kitchenApply(p, S3, {}); ok(!r3.project.cabinets.some(c => c.krole === 'cargo'), 'qapılı ayarında kargo qoyuldu'); }

// antresol: üst modulların və penalın üstündə, divara sığır; tavana qədər penalın üstündə yoxdur; bas-aç
{ const p = base(), r = E.kitchenApply(p, S, { ant: { on: true, H: 350, depth: 'tall', handle: 'push' } }), L = E.computePlanLayout(r.project, S), A = r.project.cabinets.filter(c => c.krole === 'ant');
  ok(A.length >= 4, 'antresol azdır: ' + A.length); ok(!L.warn.some(w => /sığmır|girir/.test(w)), 'antresol: ' + L.warn.join('; '));
  ok(A.every(c => c.H === 350 && c.D === 550 && c.handle && c.handle.id === 'push'), 'antresolun ölçüsü / bas-aç düz deyil');
  const r3 = E.kitchenApply(p, S, { ant: { on: true, depth: 'upper' } }), A3 = r3.project.cabinets.filter(c => c.krole === 'ant');
  ok(A3.some(c => c.kantT && c.D === 550) && A3.filter(c => !c.kantT).every(c => c.D === 350), 'penalın üstündəki antresol penal dərinliyində deyil');
  const r2 = E.kitchenApply(p, S, { ant: { on: true }, fridge: { to: 'ceil' } }), L2 = E.computePlanLayout(r2.project, S), fr = L2.items.find(it => r2.project.cabinets[it.i].krole === 'fridge');
  ok(!L2.items.some(it => r2.project.cabinets[it.i].krole === 'ant' && it.s < fr.s + fr.W - 1 && it.s + it.W > fr.s + 1), 'tavana qədər soyuducu penalının üstündə antresol var');
  ok(!L2.warn.some(w => /sığmır|girir/.test(w)), 'antresol (tavana qədər penal): ' + L2.warn.join('; ')); }

// aspirator modulu üst modullarla bir xətdə
{ const r = E.kitchenApply(base(), S, { hood: { type: 'built', align: 'line' } }), hd = r.project.cabinets.find(c => c.krole === 'hood'), w = r.project.cabinets.find(c => c.krole === 'wall');
  ok(hd && w && hd.elev === w.elev && hd.H === w.H, 'aspirator modulu üst modullarla bir xətdə deyil');
  const r2 = E.kitchenApply(base(), S, {}), hd2 = r2.project.cabinets.find(c => c.krole === 'hood'); ok(hd2 && hd2.elev > w.elev, 'adi rejimdə aspirator modulu qaldırılmalıdır'); }
// köhnə antresol (qeydsiz) penalın üstündədirsə — yenidən qurulanda penal dərinliyi
{ const r = E.kitchenApply(base(), S, { ant: { on: true } }), pr = r.project, i = pr.cabinets.findIndex(c => c.kantT); delete pr.cabinets[i].kantT; pr.cabinets[i].D = 320;
  const rr = E.kitchenModRebuild(pr, S, i, pr.kit, {}); ok(rr.ok && rr.cab.kantT && rr.cab.D === 580, 'köhnə antresol penal dərinliyinə gətirilmədi'); }

// paltaryuyan: su xəttinə / moykaya yaxın (moyka-qabyuyan blokunun yanında), plitənin yanında deyil; quraşdırılan — yalnız fasad, sərbəst — heç nə kəsilmir, səth qalır
for (const type of ['built', 'free']) { const p = E.normProject({ cabinets: [] }, S); p.plan = E.kitchenRoom(4200, 3000, 2700); p.plan.objs = [{ id: 'w', t: 'water', w: 0, x: 1470, W: 60, H: 60, D: 0, y: 500 }]; p.plan = E.normPlan(p.plan);
  const r = E.kitchenApply(p, S, { wm: { type, H: 820 } }), L = E.computePlanLayout(r.project, S), by = k => L.items.find(it => r.project.cabinets[it.i].krole === k);
  const wm = by('wm'), sk = by('sink'), hb = by('hob'); ok(wm, type + ': paltaryuyan yoxdur');
  if (wm) { const near = Math.abs(wm.s + wm.W / 2 - 1500); ok(near < 1300, type + ': paltaryuyan su xəttindən uzaqdır: ' + near); ok(!(hb && wm.s < hb.s + hb.W + 49 && wm.s + wm.W > hb.s - 49), type + ': paltaryuyan plitənin yanındadır');
    const c = r.project.cabinets[wm.i], b = E.build(c, S); ok(type === 'built' ? b.parts.every(q => q.group === 'door') && b.parts.length > 0 : b.parts.length === 0, type + ': kəsim detalları səhv'); ok(b.hw.worktop > 0, type + ': paltaryuyanın üstündə səth yoxdur'); }
  ok(!L.warn.length, type + ': ' + L.warn.join('; ')); }

// sabit moyka / plitə penallardan önəmlidir: soyuducu + duxovka penalı onların yerinə qoyulmur, bütün variantlarda yerindədir
{ const p = E.normProject({ cabinets: [] }, S); p.plan = E.kitchenRoom(5000, 3000, 2700);
  const o = { sink: { pin: { on: true, ref: 'L', v: 1000, to: 'c' } }, hob: { pin: { on: true, ref: 'L', v: 2000, to: 'c' } }, oven: { place: 'tall' }, wm: { type: 'built' } };
  const V = E.kitchenVariants(p, S, o); ok(V.length >= 2, 'sabit yerlərlə variant azdır');
  ok(V.some(x => x.plan.cat === 'ideal'), 'ideal variant yoxdur'); ok(V.some(x => x.plan.cat === 'forced'), 'məcburi variant yoxdur');
  V.filter(x => x.plan.cat !== 'forced').forEach(x => { const m = k => x.plan.mods.find(q => q.role === k); ok(m('sink') && Math.abs(m('sink').u + m('sink').W / 2 - 1000) <= m('sink').W / 2 - 100 + 0.6 && m('hob') && Math.abs(m('hob').u + m('hob').W / 2 - 2000) <= m('hob').W / 2 - 100 + 0.6, 'variant ' + x.v + ': sabit moyka / plitə tolerans içində deyil'); ok(m('dw'), 'variant ' + x.v + ': qabyuyan itdi'); ok(!x.plan.warn.some(w => /^Alınmadı/.test(w)), 'variant ' + x.v + ': ' + x.plan.warn.join('; ')); }); }
// mane yoxdursa — sabit yer dəqiq ortada; plitə ventilyasiyaya görə, qaz yalnız yumşaq
{ const p = base(); const r = E.kitchenPlan(p, S, { sink: { pin: { on: true, ref: 'L', v: 1500, to: 'c' } }, fridge: { type: 'none' } }), m = r.mods.find(q => q.role === 'sink'); ok(m && Math.abs(m.u + m.W / 2 - 1500) < 0.6, 'mane yoxdur, amma moyka ortada deyil: ' + (m && m.u + m.W / 2));
  const p2 = base(); p2.plan.objs = [{ id: 'v', t: 'vent', w: 0, x: 2900, W: 200, H: 200, D: 0, y: 2300 }, { id: 'g', t: 'gasp', w: 0, x: 970, W: 60, H: 60, D: 0, y: 600 }]; p2.plan = E.normPlan(p2.plan);
  const r2 = E.kitchenPlan(p2, S, {}), h = r2.mods.find(q => q.role === 'hob'); ok(h && Math.abs(h.u + h.W / 2 - 3000) <= h.W / 2 - 100 + 0.6, 'plitə ventilyasiyaya görə deyil (qaz önə keçdi): ' + (h && h.u + h.W / 2)); }

// üst sıra və antresol: penalın yanında dar boşluq qalmır (aspirator modulu enlənir / antresol uzanır)
for (const w of [3600, 4000, 4500]) for (const v of [0, 15]) { const p = E.normProject({ cabinets: [] }, S); p.plan = E.kitchenRoom(w, 3000, 2700);
  const r = E.kitchenApply(p, S, { fridge: { type: 'free', box: 'top' }, oven: { place: 'tall' }, mw: { place: 'tall' }, ant: { on: true }, hob: { pin: { on: true, ref: 'L', v: 2000, to: 'c' } }, variant: v }), L = E.computePlanLayout(r.project, S);
  for (const k of ['up', 'ant']) { const a = L.items.filter(it => it.lv === k || it.lv === 'both' || (k === 'ant' && it.lv === 'all')).map(it => [it.s, it.s + it.W]).sort((x, y) => x[0] - y[0]);
    for (let i = 1; i < a.length; i++) ok(a[i][0] - a[i - 1][1] < 2, w + ' v' + v + ' ' + k + ' sırasında boşluq: ' + Math.round(a[i][0] - a[i - 1][1]) + ' mm'); } }

// sabit moyka / plitə — ölçü yuxarıdakı çıxışdan (təkrar yazmağa ehtiyac yoxdur); əl ilə ölçü yazılsa — o
{ const p = base(); p.plan.objs = [{ id: 'w', t: 'water', w: 0, x: 1470, W: 60, H: 60, D: 0, y: 500 }, { id: 'v', t: 'vent', w: 0, x: 2900, W: 200, H: 200, D: 0, y: 2300 }]; p.plan = E.normPlan(p.plan);
  const r = E.kitchenPlan(p, S, { sink: { pin: { on: true } }, hob: { pin: { on: true } }, fridge: { type: 'none' } }), m = k => r.mods.find(q => q.role === k);
  ok(Math.abs(m('sink').u + m('sink').W / 2 - 1500) < 0.6 && Math.abs(m('hob').u + m('hob').W / 2 - 3000) < 0.6 && r.cat === 'ideal', 'sabit yer çıxışdan götürülmədi');
  const r2 = E.kitchenPlan(p, S, { sink: { pin: { on: true, src: 'man', ref: 'L', v: 2000, to: 'c' } }, fridge: { type: 'none' } }), s2 = r2.mods.find(q => q.role === 'sink'); ok(Math.abs(s2.u + s2.W / 2 - 2000) < 0.6, 'əl ilə yazılan ölçü götürülmədi'); }
console.log(bad ? 'sabit yer: ' + bad + ' problem' : 'sabit yer: problem yoxdur');
process.exit(bad ? 1 : 0);
// ideal düzülüş: çıxışlarsız — moyka üstündə su və kanalizasiya, plitə üstündə ventilyasiya, plan xəbərdarlığı yoxdur
{ const p = base(); p.plan.objs = [{ t: 'water', w: 0, x: 300, W: 60, y: 500 }]; p.plan = E.normPlan(p.plan);
  const r = E.kitIdeal(p, S, { oven: { place: 'tall' }, wm: { type: 'built' } }); ok(r.ok, 'ideal düzülüş qurulmadı');
  const sk = r.plan.mods.find(m => m.role === 'sink'), hb = r.plan.mods.find(m => m.role === 'hob'), c = q => q.x + q.W / 2;
  ok(r.objs.some(q => q.t === 'drain' && c(q) > sk.s && c(q) < sk.s + sk.W) && r.objs.some(q => q.t === 'water' && c(q) > sk.s && c(q) < sk.s + sk.W), 'ideal: su / kanalizasiya moykanın altında deyil');
  ok(r.objs.some(q => q.t === 'vent' && c(q) > hb.s && c(q) < hb.s + hb.W), 'ideal: ventilyasiya plitənin üstündə deyil');
  ok(!r.objs.some(q => q.t === 'socket' && q.y > 900 && q.y < 1300 && ((c(q) > sk.s && c(q) < sk.s + sk.W) || (c(q) > hb.s && c(q) < hb.s + hb.W))), 'ideal: səth rozetkası moyka / plitənin üstündədir');
  const p2 = E.clone(p); p2.plan = E.normPlan(Object.assign({}, p2.plan, { objs: r.objs })); const a = E.kitchenApply(p2, S, Object.assign({}, r.o, { variant: r.variant }));
  ok(a.ok && !E.computePlanLayout(a.project, S).warn.length, 'ideal çıxışlarla qurulanda xəbərdarlıq var'); }
// furnitura firması: mətbəx aksesuarları və qaldırıcı hesaba firmanın adı / qiyməti ilə düşür; Parametrlərdəki qiymət üstündür
{ const S2 = E.normSettings({ hwBrandP: { gtv: { bin: 33 } } }), p = base();
  const r = E.kitchenApply(p, S2, { shape: 'L', walls: [0, 1], oven: { place: 'tall' }, acc: { brand: 'gtv' } }), cut = E.cutList(r.project, S2, false), co = E.costing(r.project, S2, cut, E.nestAll(cut, S2));
  const ln = re => co.hwl.find(l => re.test(l.name));
  ok(r.project.cabinets.some(c => c.klift === 'HK') && ln(/^Qaldırıcı mexanizm.*GTV/), 'qaldırıcı mexanizm hesabda yoxdur');
  ok(ln(/^Zibil qabı.*GTV/) && ln(/^Zibil qabı/).unit === 33, 'zibil qabının qiyməti Parametrlərdən götürülmədi');
  ok(ln(/^Künc mexanizmi/) && ln(/^Qabquruducu/) && ln(/^Relinq/) && ln(/^Petlə.*damperli/), 'mətbəx aksesuarları hesabda yoxdur');
  const r2 = E.kitchenApply(p, S2, { acc: { lift: 'none', bin: false, dryer: false, cutlery: false, corner: false, rail: false, led: false, soft: false } }), c2 = E.cutList(r2.project, S2, false), co2 = E.costing(r2.project, S2, c2, E.nestAll(c2, S2));
  ok(!r2.project.cabinets.some(c => c.klift || c.kacc) && !co2.hwl.some(l => /Qaldırıcı|Zibil|damperli/.test(l.name)), 'söndürülən aksesuarlar hesaba düşdü');
  ok(E.hwItem(S2, 'blum', 'bin').std, 'Blum-da olmayan məhsul standartdan götürülmədi'); }
// açılış yoxlaması: divara bitişik petlə — xəbərdarlıq; planka ilə düzəlir; qurucu petləni özü o biri tərəfə keçirir
{ const p = base(); const r = E.kitchenApply(p, S, { fridge: { type: 'none' }, acc: { lift: 'none' } });
  ok(!E.kitCollide(r.project, S).some(w => w.kind === 'door' && /Alt modul|Üst modul/.test(r.project.cabinets[w.i].name) && r.project.cabinets[w.i].sections.length === 1 && w.what === 'wall' && !r.project.cabinets[w.i].hingeFlip), 'qurucu divara dəyən tək qapının petləsini keçirmədi');
  const p2 = E.clone(r.project), i0 = p2.cabinets.findIndex(c => c.krole === 'base' || c.krole === 'drawers' || c.krole === 'cargo'); p2.cabinets.forEach(c => { delete c.hingeFlip; });
  const C = E.kitCollide(p2, S); ok(C.length > 0, 'divara bitişik petlə tapılmadı');
  const w = C[0], f = E.kitCollideFix(p2, S, w, 'trim'); ok(E.kitCollide(f, S, w.i).length === 0, '50 mm planka toqquşmanı aradan qaldırmadı: ' + w.msg); }
// gola: alt modulların fasadları qısa, profil metrlə hesabda, «tutacaq uzundur» xəbərdarlığı yoxdur; üst modullar bas-aç
{ const r = E.kitchenApply(base(), S, { gola: { on: true, G: 30 }, oven: { place: 'tall' }, acc: { lift: 'none' } }), cut = E.cutList(r.project, S, false), co = E.costing(r.project, S, cut, E.nestAll(cut, S));
  const lw = r.project.cabinets.filter(c => c.gola); ok(lw.length > 0 && lw.every(c => !E.build(c, S).warn.some(w => /Gola|uzundur/.test(w))), 'gola modullarında xəbərdarlıq var');
  ok(co.hwl.some(l => /^Gola profil L/.test(l.name) && l.q > 0), 'gola L profili hesabda yoxdur');
  ok(r.project.cabinets.filter(c => c.elev > 0 && c.krole === 'wall').every(c => c.handle && c.handle.id === 'push'), 'gola mətbəxində üst modullar bas-aç deyil'); }
// künc modulları: L / U-da üst künc modulu (L və diaqonal), antresol açıqdırsa künc antresolu; kor künc seçilə bilir
for (const cu of ['L', 'diag', 'blind']) { const p = base(); const r = E.kitchenApply(p, S, { shape: 'L', walls: [0, 1], cornerUp: cu, cornerT: cu === 'diag' ? 'diag' : 'L', ant: { on: true } });
  const cs = r.project.cabinets; ok(r.ok && !E.computePlanLayout(r.project, S).warn.length, 'künc ' + cu + ': xəbərdarlıq var');
  ok(cu === 'blind' ? !cs.some(c => c.krole === 'cornerUp') : cs.some(c => c.krole === 'cornerUp' && c.elev > 0) && cs.some(c => c.krole === 'cornerAnt'), 'künc ' + cu + ': üst künc modulu / antresolu yoxdur');
  if (cu === 'diag') ok(cs.some(c => c.krole === 'corner' && c.corner.type === 'diag'), 'diaqonal alt künc qoyulmadı'); }
// iş səthinin növü: qalınlıq alt modulun hündürlüyünə təsir edir (səth yerdən eyni), qiymət növə görə
{ const a = E.kitchenApply(base(), S, { wtType: 'compact' }), b = E.kitchenApply(base(), S, { wtType: 'lam38' }), ha = a.project.cabinets.find(c => c.krole === 'base').H, hb = b.project.cabinets.find(c => c.krole === 'base').H;
  ok(Math.abs((ha - hb) - (38 - 12)) < 0.6, 'kompakt səthdə alt modulun hündürlüyü dəyişmədi');
  const cut = E.cutList(a.project, S, false), co = E.costing(a.project, S, cut, E.nestAll(cut, S)); ok(co.hwl.some(l => /Kompakt/.test(l.name) && l.unit === E.wtPrice(S, 'compact')), 'səthin növü hesabda yoxdur'); }
// işıqlandırma: zonalar metrlə, qida bloku və sensor açar hesabda
{ const r = E.kitchenApply(base(), S, { light: { inside: true, plinth: true, top: true } }), cut = E.cutList(r.project, S, false), co = E.costing(r.project, S, cut, E.nestAll(cut, S));
  ['altı', 'içində', 'sokolda', 'üstündə', 'qida bloku', 'açarı'].forEach(k => ok(co.hwl.some(l => l.name.includes(k)), 'işıqlandırma hesabında yoxdur: ' + k));
  ok(E.kitIdeal(base(), S, { light: { plinth: true } }).objs.some(q => /qida bloku/.test(q.lab)), 'ideal düzülüşdə LED qida blokunun rozetkası yoxdur'); }
// montaj vərəqəsi: hər divar, asma relsi üst modulların üstündən 15 mm aşağı, asma mexanizmi və rels hesabda
{ const r = E.kitchenApply(base(), S, { shape: 'L', walls: [0, 1] }), M = E.kitMount(r.project, S);
  ok(M && M.walls.length === 2 && M.walls.every(w => w.railUp.length && w.railUp.every(q => Math.abs(q.y - (w.up[0].y1 - 15)) < 1)), 'montaj: asma relsi yoxdur / hündürlüyü səhvdir');
  ok(M.walls[0].low.some(q => q.wing), 'montaj: künc modulunun qanadı əvvəlki divarda göstərilmir');
  const cut = E.cutList(r.project, S, false), co = E.costing(r.project, S, cut, E.nestAll(cut, S)); ok(co.hwl.some(l => /^Asma relsi/.test(l.name)) && co.hwl.some(l => /^Asma mexanizmi/.test(l.name) && l.q === M.hang), 'montaj: rels / asma mexanizmi hesabda yoxdur'); }
// fartuk paneli: qurucuda açılanda hissələr, rozetka kəsikləri (ideal düzülüşdəki səth üstü rozetkalar) və hesab
{ const p = base(), I = E.kitIdeal(p, S, {}); p.plan = E.normPlan(Object.assign({}, p.plan, { objs: I.objs }));
  const r = E.kitchenApply(p, S, Object.assign({}, I.o, { variant: I.variant, apron: { on: true } })), w = E.worktopPlan(r.project, S);
  ok(w.runs.some(q => q.apron && q.apron.pieces.length && q.apron.holes.length), 'fartuk: hissə / rozetka kəsiyi yoxdur');
  const cut = E.cutList(r.project, S, false), co = E.costing(r.project, S, cut, E.nestAll(cut, S)); ok(co.hwl.some(l => /^Fartuk paneli/.test(l.name) && l.q > 0), 'fartuk hesabda yoxdur'); }
// vitrin və açıq rəf: uclarda şüşə qapı (sifarişdə), sərbəst ucda qapısız rəf
{ const p = base(); p.plan.objs = [{ t: 'door', w: 0, x: 3000, W: 800, H: 2100, y: 0 }]; p.plan = E.normPlan(p.plan);
  const r = E.kitchenApply(p, S, { fridge: { type: 'none' }, vitr: { glass: 'ends', open: 'ends' } }), cs = r.project.cabinets.filter(c => c.elev > 0);
  ok(cs.some(c => c.kglass === 'alu'), 'vitrin: şüşə qapı yoxdur'); ok(E.cutList(r.project, S, false).orders.length > 0, 'vitrin: şüşə sifarişi yoxdur'); }
// künc moyka: moyka künc modulunda, ayrıca moyka modulu yoxdur, səthdə moyka kəsiyi, ideal düzülüşdə su küncdə
{ const r = E.kitchenApply(base(), S, { shape: 'L', walls: [0, 1], sinkCorner: true }), cs = r.project.cabinets;
  ok(cs.some(c => c.ksink && c.krole === 'corner') && !cs.some(c => c.krole === 'sink'), 'künc moyka: modul yoxdur və ya ayrıca moyka qaldı');
  ok(E.worktopPlan(r.project, S).runs.some(q => q.cuts.some(c => c.t === 'sink')), 'künc moyka: səthdə moyka kəsiyi yoxdur');
  ok(!E.computePlanLayout(r.project, S).warn.length, 'künc moyka: xəbərdarlıq var'); }
