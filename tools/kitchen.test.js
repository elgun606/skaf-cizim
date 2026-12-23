// Mətbəx qurucusu: düz / L / U / ada, avadanlıq qaydaları, kolon-riger-boru avtomatik kəsimi, planla uyğunluq
const E = require('../www/js/engine.js');
let bad = 0, checks = 0;
const ok = (c, m) => { checks++; if (!c) { bad++; if (bad < 25) console.log('■ mətbəx qurucusu:', m); } };
const S = E.normSettings({});
const { kitchenChecks } = require('./kitchen-checks.js');
let seed = 99; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, pick = a => a[Math.floor(rnd() * a.length)];
const inter = (a, b) => a.x < b.x + b.sx - 0.6 && a.x + a.sx > b.x + 0.6 && a.y < b.y + b.sy - 0.6 && a.y + a.sy > b.y + 0.6 && a.z < b.z + b.sz - 0.6 && a.z + a.sz > b.z + 0.6;
const segX = (a0, a1, b0, b1) => Math.min(a1, b1) - Math.max(a0, b0);
function check(proj, o, tag, expectClean) {
  const t0 = Date.now(), r = E.kitchenApply(proj, S, o), ms = Date.now() - t0;
  ok(ms < 1500, tag + ' çox yavaş: ' + ms + ' ms');
  if (!r.ok) { ok(typeof r.msg === 'string' && r.msg.length > 5, tag + ' səhv mesajsız'); return null; }
  const { P, p, K } = { P: r.plan, p: r.project, K: r.plan.K }; kitchenChecks(r, o, tag, ok, S);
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
  if (cab) ok(cabOf(r, /^Aspirator modulu/).length === 1 && cabOf(r, /^Aspirator modulu/)[0].elev === 900 + 720, 'daxili aspirator modulu: ' + JSON.stringify(cabOf(r, /^Aspirator/).map(c => c.elev)));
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
  [[undefined, 50], [35, 35], [0, 0]].forEach(([g, want]) => [['start', 'built'], ['end', 'built'], ['start', 'none']].forEach(([side, ft]) => {
    const tag = 'montaj boşluğu ' + want + ' ' + side + ' ' + ft, o = { shape: 'line', walls: [0], fridge: { type: ft, side } }; if (g !== undefined) o.wallGap = g;
    const r = check({ cabinets: [], plan: E.kitchenRoom(5120, 3000, 2700) }, o, tag); if (!r) { ok(false, tag + ' qurulmadı'); return; }
    const sp = span(r, 0), bs = bare(r, 0);
    ok(sp && Math.abs(sp[0]) < 0.6 && Math.abs(sp[1] - 5120) < 0.6, tag + ': planka ilə birlikdə divardan divara deyil ' + sp);
    ok(Math.abs(bs[0] - want) < 0.6 && Math.abs(5120 - bs[1] - want) < 0.6, tag + ': korpuslar divardan ' + want + ' mm aralı deyil ' + bs);
    ok(want ? r.plan.info.some(w => /^Montaj boşluğu/.test(w)) : !r.plan.info.some(w => /^Montaj boşluğu/.test(w)), tag + ': montaj boşluğu qeydi');
  }));
  // L: hər iki sərbəst ucda boşluq, küncdə yox; U: ortadakı divarın hər iki ucu küncdür — boşluq yalnız A-nın başında və C-nin sonunda
  { const r = check({ cabinets: [], plan: E.kitchenRoom(5120, 3000, 2700) }, { shape: 'L', walls: [0, 1] }, 'montaj boşluğu L'); const a = bare(r, 0), b = bare(r, 1);
    ok(Math.abs(a[0] - 50) < 0.6 && Math.abs(3000 - b[1] - 50) < 0.6, 'L: sərbəst uclarda 50 mm yoxdur ' + a + ' / ' + b); }
  { const r = check({ cabinets: [], plan: E.kitchenRoom(3000, 3600, 2700) }, { shape: 'U', walls: [0, 1, 2] }, 'montaj boşluğu U'); const a = bare(r, 0), c = bare(r, 2);
    ok(Math.abs(a[0] - 50) < 0.6 && Math.abs(3000 - c[1] - 50) < 0.6, 'U: sərbəst uclarda 50 mm yoxdur ' + a + ' / ' + c); }
  // xətt divara çatmırsa (uzunluğu yazılıb) — o ucda boşluq saxlanılmır
  { const r = check({ cabinets: [], plan: E.kitchenRoom(5120, 3000, 2700) }, { shape: 'line', walls: [0], runs: [4000] }, 'montaj boşluğu qısa xətt'); const sp = bare(r, 0);
    ok(Math.abs(sp[0] - 50) < 0.6 && sp[1] >= 4000 - 0.6, 'qısa xətt: sonda boşluq olmamalıdır ' + sp); }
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
        ok(g && Math.abs((side === 'L' ? g.L : g.R) - it.W) < 55, tag + ': boşluq səhv ölçülür ' + (g && [g.L, g.R]) + ' / ' + it.W);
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
// modul bölgüsü qapı eninə görə; sonradan yan-yana modulları yenidən bölmək — qonşular yerində qalır, toqquşma / xəbərdarlıq yoxdur
for (let k = 0; k < 60; k++) {
  const shape = pick(['line', 'L', 'U']), A = 2400 + Math.round(rnd() * 3200), B = 1800 + Math.round(rnd() * 2200), mods = { split: pick(['auto', 'single', 'double']), doorMax: pick([500, 600, 650]) };
  const r = E.kitchenApply({ cabinets: [], plan: E.kitchenRoom(A, B, 2700) }, S, { shape, walls: shape === 'line' ? [0] : shape === 'L' ? [0, 1] : [0, 1, 2], mods, variant: pick([0, 1, 2]) }); if (!r.ok) continue;
  const p = r.project, tag = 'bölgü ' + shape + ' ' + A + '×' + B + ' ' + JSON.stringify(mods);
  p.cabinets.forEach(c => { if (['base', 'wall'].includes(c.krole) && !c.klift && !c.kopen && c.sections.length === 1 && !(c.sections[0].drawers > 0) && c.sections[0].doors > 0 && mods.split !== 'single') ok(c.W / c.sections[0].doors <= mods.doorMax + 160 || c.sections[0].doors === 2, tag + ': qapı enli ' + c.W); });
  const L0 = E.computePlanLayout(p, S), pos0 = new Map(L0.items.map(it => [p.cabinets[it.i].id, Math.round(it.s) + ':' + it.wi]));
  const ci = p.cabinets.findIndex(c => ['base', 'wall'].includes(c.krole) && E.kitchenRegroupCand(p, S, p.cabinets.indexOf(c)).length > 1); if (ci < 0) continue;
  const cand = E.kitchenRegroupCand(p, S, ci), n = Math.max(1, cand.length + pick([-1, 0, 1])), mode = pick(['1', '2', 'dr']);
  const x = E.kitchenRegroup(p, S, cand.map(q => q.id), n, mode); if (!x.ok) { ok(/olmaz|ən azı/.test(x.msg), tag + ' yenidən bölgü: ' + x.msg); continue; }
  const L = E.computePlanLayout(x.project, S), tot = cand.reduce((t, q) => t + q.W, 0), nw = x.project.cabinets.filter(c => !p.cabinets.some(o => o.id === c.id));
  ok(nw.length === n && Math.abs(nw.reduce((t, c) => t + c.W, 0) - tot) < 1.5, tag + ' yenidən bölgü eni ' + tot + ' → ' + nw.map(c => c.W));
  ok(L.warn.length <= L0.warn.length, tag + ' yenidən bölgüdən sonra xəbərdarlıq: ' + L.warn[0]);
  L.items.forEach(it => { const c = x.project.cabinets[it.i]; if (pos0.has(c.id) && !cand.some(q => q.id === c.id)) ok(pos0.get(c.id) === Math.round(it.s) + ':' + it.wi, tag + ' qonşu yerindən oynadı: ' + c.name); });
  x.project.cabinets.forEach(c => { try { E.build(c, S); } catch (e) { ok(false, tag + ' build: ' + e.message); } });
}
// aspirator modulu öz enində qalır (standart); modul hərfləri; bağlı modulların eni
for (let k = 0; k < 60; k++) {
  const shape = pick(['line', 'L', 'U']), A = 2400 + Math.round(rnd() * 3200), B = 1800 + Math.round(rnd() * 2200), fit = pick(['keep', 'keep', 'widen']);
  const r = E.kitchenApply({ cabinets: [], plan: E.kitchenRoom(A, B, 2700) }, S, { shape, walls: shape === 'line' ? [0] : shape === 'L' ? [0, 1] : [0, 1, 2], hood: { fit }, variant: pick([0, 1, 2, 3]) }); if (!r.ok) continue;
  const p = r.project, tag = 'aspirator/hərf ' + shape + ' ' + A + '×' + B + ' ' + fit, h = p.cabinets.find(c => c.krole === 'hood'), hob = p.cabinets.find(c => c.krole === 'hob');
  if (h && fit === 'keep') ok(h.W <= Math.max(600, hob ? hob.W : 0) + 0.5, tag + ': aspirator modulu enləndi ' + h.W);
  const LT = E.kitLetters(p, S), kis = p.cabinets.filter(c => c.kis), vals = kis.map(c => LT[c.id]);
  ok(vals.every(Boolean) && new Set(vals).size === vals.length, tag + ': hərflər ' + vals.join(','));
  const ci = p.cabinets.findIndex(c => ['base', 'wall'].includes(c.krole) && E.kitchenRegroupCand(p, S, p.cabinets.indexOf(c)).length > 1); if (ci < 0) continue;
  const cand = E.kitchenRegroupCand(p, S, ci), tot = cand.reduce((t, q) => t + q.W, 0), W = Math.round(cand[0].W + pick([-120, -60, 60, 120]));
  const x = E.kitchenResizeLinked(p, S, cand[0].id, W, cand.map(q => q.id)); if (!x.ok) { ok(/olmaz|olmalıdır/.test(x.msg), tag + ' bağlı en: ' + x.msg); continue; }
  const nw = cand.map(q => x.project.cabinets.find(c => c.id === q.id).W);
  ok(Math.abs(nw.reduce((t, w) => t + w, 0) - tot) < 1 && nw[0] === W, tag + ' bağlı en cəmi ' + tot + ' → ' + nw);
  ok(E.computePlanLayout(x.project, S).warn.length <= E.computePlanLayout(p, S).warn.length, tag + ' bağlı en: xəbərdarlıq');
}
// çəkilən = hesabat: detal, petlə, tutacaq, rels, səth kəsiyi, cəmlər; qabyuyan fasadında petlə yuvası yoxdur
for (let k = 0; k < 24; k++) {
  const shape = ['line', 'L', 'U'][k % 3], A = 3000 + (k * 337) % 2400, B = 2400 + (k * 211) % 1500;
  const r = E.kitchenApply({ cabinets: [], plan: E.kitchenRoom(A, B, 2700) }, S, { shape, walls: shape === 'line' ? [0] : shape === 'L' ? [0, 1] : [0, 1, 2], variant: k % 4, ant: { on: k % 2 === 0 }, dw: [450, 600, 0][k % 3], extra: { tac: k % 3 === 1, light: k % 4 === 1 } }); if (!r.ok) continue;
  const p = r.project, tag = 'hesabat ' + shape + ' ' + A + '×' + B, cut = E.cutList(p, S, false), co = E.costing(p, S, cut, E.nestAll(cut, S)), sumQ = re => co.hwl.filter(l => re.test(l.name)).reduce((t, l) => t + l.q, 0);
  let n = 0, hng = 0, hnd = 0, drw = 0;
  cut.builds.forEach(b => b.parts.forEach(q => { if (q.hinges && q.fold !== 'leaf' && !q.lift) hng += q.hinges.n; if (q.handle && !q.handle.none) hnd++; if (/^Siyirmə dibi/.test(q.name)) drw++; if (!(q.leg || q.soft || q.stone || q.basin || q.metal || q.noCut)) n++; }));
  const kp = E.kitchenPlinth(p, S); n += kp ? kp.pieces.length : 0; ['tac', 'light'].forEach(m => { const K = E.kitchenStrips(p, S, m); n += K ? K.pieces.length : 0; });
  const cnt = cut.groups.reduce((t, g) => t + g.count, 0), sl = Object.values(cut.hw.slides).reduce((t, v) => t + v, 0);
  ok(cnt === n, tag + ': detal 3D ' + n + ' / kəsim ' + cnt);
  ok(sumQ(/^Petlə/) === hng, tag + ': petlə 3D ' + hng + ' / hesab ' + sumQ(/^Petlə/));
  ok(sumQ(/^Tutacaq/) === hnd, tag + ': tutacaq 3D ' + hnd + ' / hesab ' + sumQ(/^Tutacaq/));
  ok(sl === drw, tag + ': siyirmə 3D ' + drw + ' / rels ' + sl);
  const W = E.worktopPlan(p, S), kap = p.cabinets.reduce((t, c) => t + (c.kapp || []).filter(q => q.t === 'sink' || q.t === 'hob').length, 0);
  ok(W && W.pieces.reduce((t, q) => t + q.cuts.length, 0) === kap, tag + ': səth kəsiyi');
  ok(Math.abs(co.matTotal + co.hwTotal - co.lines.concat(co.hwl).reduce((t, l) => t + l.sum, 0)) < 0.05, tag + ': cəm');
}
// səthlə üst modul arasındakı qaz sayğacı / alçaq pəncərə: hündür modul (penal, soyuducu, duxovka penalı) onun qarşısına düşmür
for (let k = 0; k < 40; k++) {
  const A = 3600 + (k * 173) % 1800, shape = ['line', 'L', 'U'][k % 3], w = shape === 'U' ? k % 3 : shape === 'L' ? k % 2 : 0, L = w % 2 ? 3200 : A, win = k % 4 === 3, W = win ? 700 : 250;
  const plan = E.kitchenRoom(A, 3200, 2700); plan.objs = [win ? { t: 'window', w, x: (k * 389) % (L - W), y: 960, W, H: 500, D: 250 } : { t: 'gas', w, x: (k * 389) % (L - W), y: 1080, W, H: 300, D: 120 }];
  const r = E.kitchenApply({ cabinets: [], plan: E.normPlan(plan) }, S, { shape, walls: shape === 'line' ? [0] : shape === 'L' ? [0, 1] : [0, 1, 2], variant: k % 30, penal: { n: k % 3, W: 500, at: k % 2 ? 'other' : 'next' }, oven: { place: k % 2 ? 'tall' : 'hob' }, upper: { on: true, H: 700, gap: 600, D: 350 } }); if (!r.ok) continue;
  const hit = r.layoutWarn.filter(x => /üst-üstə düşür/.test(x)); ok(!hit.length, 'aralıqdakı maneə ' + shape + ' ' + A + ' v' + (k % 30) + ' (' + (win ? 'pəncərə' : 'qaz') + '): ' + hit[0]);
}
let mig = 0;
// pəncərə yanında antresol üst modul / aspirator / penal ilə bir xətdədir (paneli kənara çıxmır); köhnə layihə açılanda düzəlir, modullar yerindən tərpənmir
for (let k = 0; k < 60; k++) {
  const shape = ['line', 'L', 'U'][k % 3], A = 3800 + (k * 173) % 2000, B = 3000 + (k * 97) % 1200, w = shape === 'line' ? 0 : k % 2, L = w ? B : A, W = 900 + (k % 4) * 150, plan = E.kitchenRoom(A, B, 2700), x0 = Math.round((L - W) * (0.2 + (k % 7) / 10));
  plan.objs = [{ t: 'window', w, x: x0, y: 900, W, H: 1400, D: 250 }];
  const r = E.kitchenApply({ cabinets: [], plan: E.normPlan(plan) }, S, { shape, walls: shape === 'line' ? [0] : shape === 'L' ? [0, 1] : [0, 1, 2], variant: k % 30, ant: { on: true, H: 350 }, upper: { on: true, H: 700, gap: 600, D: 350 }, hood: { type: k % 4 ? 'built' : 'chimney' } }); if (!r.ok) continue;
  const tag = 'antresol/pəncərə ' + shape + ' ' + A + 'x' + B + ' v' + (k % 30), edges = p => { const Y = E.computePlanLayout(p, S), I = Y.items.filter(q => q.wi === w), c = q => p.cabinets[q.i], an = I.filter(q => c(q).krole === 'ant'), up = I.filter(q => !an.includes(q) && q.y1 > plan.H - 500 && c(q).krole !== 'cornerUp' && c(q).krole !== 'corner'), out = [];
    [['s', q => q.s + q.W, x0], ['e', q => q.s, x0 + W]].forEach(([d, f, x]) => { const near = L2 => L2.map(f).filter(v => d === 's' ? v <= x + 60 && v > x - 400 : v >= x - 60 && v < x + 400), a = near(an), u = near(up); if (!a.length || !u.length) return; const g = d === 's' ? Math.max(...a) - Math.max(...u) : Math.min(...u) - Math.min(...a); if (g > 0.6 && g < 60) out.push(g); }); return out; };
  ok(!edges(r.project).length, tag + ': kənara çıxır ' + edges(r.project));
  // köhnə səhvi bərpa et: antresola panel, sonra layihəni aç
  const p = JSON.parse(JSON.stringify(r.project)), Y0 = E.computePlanLayout(p, S), t = Y0.items.find(q => q.wi === w && p.cabinets[q.i].krole === 'ant' && !p.cabinets[q.i].sidePanel && Math.abs(q.s + q.W - x0) < 400 && Y0.items.some(u => u !== q && u.wi === w && Math.abs(u.y1 - q.y0) < 30 && Math.abs(u.s + u.W - q.s - q.W) < 1 && !p.cabinets[u.i].sidePanel)); if (!t) continue;
  { const nx = Y0.items.filter(q => q.wi === w && q.s > t.s + 1 && p.cabinets[q.i].krole === 'ant').sort((x, y) => x.s - y.s)[0]; if (nx) { if (!(p.cabinets[nx.i].pgap >= 18)) continue; p.cabinets[nx.i].pgap -= 18; } }   // köhnə proqram kimi: növbəti antresol yerindədir
  p.cabinets[t.i].sidePanel = 'r'; delete p.antFlush; mig++; const n = E.normProject(Object.assign({ status: 'measure' }, p), S), Y1 = E.computePlanLayout(n, S);
  ok(!n.cabinets[t.i].sidePanel && Y1.items.every(q => { const o = Y0.items.find(z => z.i === q.i); return Math.abs(o.s - q.s) < 0.6 && Math.abs(o.W - q.W) < 0.6; }), tag + ': köhnə layihə düzəlmədi');
  n.cabinets[t.i].sidePanel = 'r'; ok(E.normProject(n, S).cabinets[t.i].sidePanel === 'r', tag + ': istifadəçinin seçimi silindi');
  ok(E.normProject(Object.assign({}, p, { status: 'production' }), S).cabinets[t.i].sidePanel === 'r', tag + ': istehsaldakı layihə dəyişdi');
}
ok(mig >= 8, 'köhnə layihə keçidi az yoxlandı: ' + mig);
// antresolun altı 2 planka / üst və alt panel seçimləri: detallar, dərin antresol bütöv qalır, modul yenidən qurulanda seçim itmir
for (const shape of ['line', 'L', 'U']) for (const depth of ['upper', 'tall']) {
  const mk = x => { const r = E.kitchenApply({ cabinets: [], plan: E.normPlan(E.kitchenRoom(4200, 3400, 2700)) }, S, { shape, walls: shape === 'line' ? [0] : shape === 'L' ? [0, 1] : [0, 1, 2], fridge: { type: 'built' }, ant: Object.assign({ on: true, H: 350, depth }, x), upper: Object.assign({ on: true, H: 700, gap: 600, D: 350 }, x.u) }); ok(r.ok, 'antresol planka ' + shape + ': qurulmadı'); return r.project; };
  const p0 = mk({}), p = mk({ bot: 'rails', top: 'over', u: { top: 'over', bot: 'under' } }), tag = 'antresol planka ' + shape + '/' + depth, A = p.cabinets.filter(c => E.kitchenOf(c) === 'ant' && !E.isCornerKind(c.kind)), nR = A.filter(c => c.bottom === 'rails').length;
  ok(p0.cabinets.every(c => c.bottom !== 'rails'), tag + ': standart bütöv deyil'); ok(depth === 'upper' ? nR >= A.length - 2 && nR > 1 : A.every(c => c.bottom !== 'rails' || c.kantT), tag + ': plankalı ' + nR + '/' + A.length);
  A.forEach(c => { const b = E.build(c, S), n = k => b.parts.filter(q => q.name === k), W = b.W - 2 * b.t; ok(c.top === 'over', tag + ': üst panel'); if (c.bottom !== 'rails') { ok(n('Alt panel').length === 1, tag + ': alt panel yoxdur'); return; }
    ok(!n('Alt panel').length && n('Alt planka').length === 2 && n('Alt planka').every(q => q.L === W && q.box.y === 0 && q.box.z >= 0 && q.box.z + q.box.sz <= b.D), tag + ': alt planka səhvdir'); });
  p.cabinets.filter(c => E.kitchenOf(c) === 'wall' && !E.isCornerKind(c.kind)).forEach(c => ok(c.top === 'over' && c.bottom === 'under', tag + ': üst modul ' + c.top + '/' + c.bottom));
  const L0 = E.computePlanLayout(p0, S).items, L1 = E.computePlanLayout(p, S).items; ok(L0.length === L1.length && L0.every((q, i) => Math.abs(q.s - L1[i].s) < 0.6 && Math.abs(q.W - L1[i].W) < 0.6), tag + ': modulların yeri dəyişdi');
  const i = p.cabinets.findIndex(c => c.krole === 'ant' && c.bottom === 'rails'); if (i >= 0) { const r = E.kitchenModRebuild(p, S, i, Object.assign({}, p.kit, { ant: Object.assign({}, p.kit.ant, { H: 300 }) }), {}); ok(r.ok && r.cab.bottom === 'rails' && r.cab.top === 'over', tag + ': yenidən qurulanda seçim itdi'); }
}
// quraşdırma və texnika qiymətə əlavə: açar bağlıdırsa yekun dəyişmir, 0 — müştəri özü alır
{ const r = E.kitchenApply({ cabinets: [], plan: E.kitchenRoom(4200, 3000, 2700) }, S, { shape: 'L', walls: [0, 1] }), cst = pr => { const p = Object.assign({}, r.project, { price: pr }), c = E.cutList(p, S, false); return E.costing(p, S, c, E.nestAll(c, S)); };
  const a = cst({}), b = cst({ montaj: true, appl: true }), z = cst({ appl: true, applP: { oven: 0, hob: 500, dw: '' } }), get = (c, id) => c.appl.find(q => q.id === id);
  ok(['fridgeB', 'hob', 'oven', 'hood', 'dw', 'sink', 'tap'].every(id => get(a, id) && get(a, id).q === 1), 'texnika siyahısı: ' + a.appl.map(q => q.id + q.q));
  ok(Math.abs(b.calc - a.calc - a.montaj - a.applTotal) <= 10 && !a.applOn && b.applOn, 'quraşdırma + texnika: ' + a.calc + ' → ' + b.calc);
  ok(get(z, 'oven').sum === 0 && get(z, 'hob').sum === 500 && get(z, 'dw').sum === E.applPrice(S, 'dw'), 'texnikanın layihə qiyməti'); ok(a.montaj === b.montaj && a.labor === b.labor, 'texnika işçiliyi / quraşdırmanı artırır');
  ok(!('applP' in E.liveSafeSettings(E.normSettings({ applP: { oven: 777 } }))), 'texnika qiyməti müştəriyə göndərilir');
  const n = E.normCabinet(E.PRESETS.lauStackL.make ? E.PRESETS.lauStackL.make(S) : {}, S), al = E.applList({ cabinets: [n] }, S); ok(al.some(q => q.id === 'wm') && al.some(q => q.id === 'dry'), 'çamaşırxana texnikası: ' + al.map(q => q.id)); }
if (bad) { console.log('mətbəx qurucusu: ' + bad + ' problem (' + checks + ' yoxlama)'); process.exit(1); }
console.log('mətbəx qurucusu: problem yoxdur (' + checks + ' yoxlama)');
