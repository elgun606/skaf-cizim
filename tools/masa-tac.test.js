// Tacla yazı masası + tac bütün uyğun sərbəst / şablon mebeldə: hissələr üst-üstə düşmür, seçimlər işləyir, qapalı halda heç nə dəyişmir
const E = require('../www/js/engine.js'), S = E.normSettings({}); let n = 0; const bad = [];
const ok = (c, m) => { n++; if (!c && bad.length < 40) bad.push(m); };
const hit = (a, b, e = 0.6) => ['x', 'y', 'z'].every(k => Math.min(a[k] + a['s' + k], b[k] + b['s' + k]) - Math.max(a[k], b[k]) > e);
const solid = b => b.parts.filter(p => !p.hidden && !p.mold && p.box && !(p.free && (p.free.rot || p.free.rx || p.free.rz)));
const over = (b, f) => { const P = solid(b).filter(p => p.fp !== undefined || p.key); for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) if ((!f || f(P[i]) || f(P[j])) && P[i].mat !== 'back' && P[j].mat !== 'back' && hit(P[i].box, P[j].box)) return P[i].name + ' × ' + P[j].name; return ''; };
const mk = (o, gen) => { const c = E.newCabinet('deskLamHut', S); Object.assign(c.gen, gen); const r = E.normCabinet(Object.assign(c, o || {}), S); r.panels = E.genPanels(r.gen, S).map((p, i) => Object.assign({ id: 'p' + i }, p)); return E.normCabinet(r, S); };
// 1. masa: ölçü və seçimlər
for (const W of [1000, 1500, 2000]) for (const side of ['L', 'R']) for (const dn of [0, 2, 3, 4]) for (const apr of ['plank', 'drw', 'none']) for (const [ht, ch, hd] of [[1620, 420, 320], [1300, 600, 250], [2200, 900, 400]]) for (const uop of ['side', 'up']) {
  const T = [W, side, dn, apr, ht, ch, hd, uop].join('/'), c = mk({}, { W, side, dn, apr, ht, ch, hd, uop }), b = E.build(c, S), h = E.deskHutGeo(c.gen);
  ok(b.H === h.ht && b.W === W && b.tacOk, T + ' ölçü ' + b.W + '×' + b.H); ok(h.niche >= 199, T + ' niş ' + h.niche);
  ok(b.parts.filter(p => p.fhw === 'door').length === dn, T + ' qapı'); ok(b.parts.filter(p => p.fhw === 'drawer').length === 3 + (apr === 'drw' ? 1 : 0), T + ' siyirmə');
  const o = over(b); ok(!o, T + ' üst-üstə: ' + o); ok(b.parts.every(p => p.L > 0 && p.Wd > 0 && isFinite(p.L * p.Wd)), T + ' ölçüsüz hissə');
  ok(Math.abs(b.Htot - h.ht - 70) < 0.1, T + ' Htot ' + b.Htot);
}
// 2. tac: bütün sərbəst şablonlarda — sol / sağ, növ, yer
let m = 0; const kinds = Object.keys(E.PRESETS).filter(k => E.PRESETS[k].free);
const seen = new Set(); kinds.forEach(k => { let c, b0; try { c = E.newCabinet(k, S); b0 = E.build(c, S); } catch (e) { return; }
  if (!b0.isFree) return; const id = JSON.stringify([c.gen && [c.gen.t, c.gen.v], c.W, c.H, c.D]); if (seen.has(id)) return; seen.add(id);   // yalnız rəngi fərqli şablonlar təkrarlanmır
  if (!b0.tacOk) { const c2 = E.clone(c); c2.trim = Object.assign({}, c2.trim, { top: 80 }); ok(E.build(c2, S).Htot === b0.Htot, k + ' uyğunsuz mebeldə tac qoyuldu'); return; }
  m++; const cl = E.clone(c); cl.trim = Object.assign({}, cl.trim, { top: 0, tac: null }); const base = E.build(cl, S);
  for (const type of ['flat', 'mold', 'karniz']) for (const pos of ['door', 'fwd', 'back']) for (const [sl, sr] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
    if (pos !== 'door' && !(sl && sr)) continue;   // yer yalnız tam tacla yoxlanır
    const q = E.clone(cl); q.trim = { l: 0, r: 0, top: 80, mat: 'facade', back: true, tac: { type, pos, sl: !!sl, sr: !!sr, prof: 'ogee' } }; const r = E.normCabinet(q, S), b = E.build(r, S), T = [k, type, pos, sl, sr].join('/');
    const P = b.parts.filter(p => /^trim/.test(p.key)); ok(b.parts.length - P.length === base.parts.length, T + ' başqa hissələr dəyişdi'); ok(P.length >= 1 && b.H === base.H && b.Htot >= b.H + 60, T + ' tac yoxdur');
    ok(P.every(p => p.box.y >= b.H - 0.1 && p.L > 0 && p.Wd > 0), T + ' yer'); const o = over(b, p => /^trim/.test(p.key)); ok(!o, T + ' üst-üstə: ' + o);
    if (type === 'mold') { const M = P.filter(p => p.mold); const nf = Math.ceil((r.W + 200) / 2750); ok(M.length >= 1 + sl + sr && M.length <= nf + sl + sr, T + ' profil sayı ' + M.length); const x0 = Math.min(...M.map(p => p.box.x)), x1 = Math.max(...M.map(p => p.box.x + p.box.sx)), F = E.tacFree(base.parts); ok(sl ? x0 < F.x0 - 1 : x0 > F.x0 - 0.6, T + ' sol'); ok(sr ? x1 > F.x1 + 1 : x1 < F.x1 + 0.6, T + ' sağ'); }
    else ok(!!P.find(p => p.key === 'trim:top:l') === !!sl && !!P.find(p => p.key === 'trim:top:r') === !!sr, T + ' yan planka');
    if (pos === 'door' && sl && sr) { const pr = E.normProject({ id: 'x', cabinets: [r] }, S), cut = E.cutList(pr, S); ok(type !== 'mold' || (cut.tacp && cut.tacp.rows.length), T + ' profil kəsimdə yoxdur'); ok(E.frontPrims(b, {}).prims.length > 0, T + " çertyoj"); }
  } });
ok(m >= 10, 'tac uyğun şablon azdır: ' + m);
// 3. köhnə masa ölçüləri normallaşdırmadan sonra qalır; LED hesabda
{ const c = E.normCabinet(E.clone(E.newCabinet('deskLamHut', S)), S), r = E.normCabinet(JSON.parse(JSON.stringify(c)), S); ok(JSON.stringify(c.gen) === JSON.stringify(r.gen), 'saxlama dəyişdi'); ok(E.build(c, S).hw.acc.led > 1, 'LED'); ok(!(E.build(mk({}, { led: false }), S).hw.acc || {}).led, 'LED sönmür'); }
console.log(bad.length ? 'XƏTA\n' + bad.join('\n') : `✓ tacla masa: ${n} yoxlama, ${m} şablonda tac`); process.exit(bad.length ? 1 : 0);
