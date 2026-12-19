// Yan / arakəsmə silinəndə, əlavə olunanda və ya yeri dəyişəndə qonşu detallar özü uyğunlaşır:
// rəf, alt panel, dizlik, arasına oturan fasad və siyirmə qutusu (yanı, önü, arxası, dibi) boşluğu doldurur və ya yeni yanın üzünə qədər qısalır.
const fs = require('fs'), vm = require('vm');
const E = require('../www/js/engine.js'); const S = E.normSettings({});
let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; if (bad < 40) console.log('■ avto uyğunlaşma:', m); } };
const kinds = [].concat(...E.PRESET_GROUPS.map(g => g.kinds || [])).filter((k, i, a) => a.indexOf(k) === i)
  .filter(k => { try { return !!E.normCabinet(E.newCabinet(k, S), S).gen; } catch (e) { return false; } });
const sz = (b, nm) => { const p = b.parts.find(q => q.name === nm); return p ? p.L + '×' + p.Wd : '-'; };
const xr = (b, nm) => { const p = b.parts.find(q => q.name === nm); return p ? Math.round(p.box.x) + '-' + Math.round(p.box.x + p.box.sx) : '-'; };

// ── 1) istifadəçinin nümunəsi: masanın penal tərəfdəki yanı silinir
// (trümo penalla ortaq yan istifadə etmir — «own»: masanın öz sağ yanı var)
{ const c0 = E.newCabinet('truDesk', S); Object.assign(c0.gen, { tsj: 'own' }); const c1 = E.normCabinet(c0, S); c1.panels = E.genPanels(c1.gen);
  const c = E.normCabinet(c1, S), b0 = E.build(c, S), N = c.panels.find(p => p.name === 'Yan dayaq (sağ)');
  const r = E.partsDelete(c, S, ['fp:' + N.id]); ok(r.ok && r.fill === 7 && /7 qonşu detal uyğunlaşdı/.test(r.msg), 'masanın yanı silinəndə 7 detal uyğunlaşmalı: ' + r.fill + ' — ' + r.msg);
  const b = E.build(r.cab, S);
  [['Mərkəzi siyirmə: alt panel', '1064×480', '1082×480'], ['Mərkəzi siyirmə: qutu önü', '1002×70', '1020×70'], ['Mərkəzi siyirmə: qutu arxası', '1002×70', '1020×70'], ['Mərkəzi siyirmə: qutu dibi', '1036×398', '1054×398']]
    .forEach(([nm, a, z]) => ok(sz(b0, nm) === a && sz(b, nm) === z, nm + ': ' + sz(b0, nm) + ' → ' + sz(b, nm) + ' (' + z + ' olmalıdır)'));
  ok(xr(b, 'Mərkəzi siyirmə') === '20-1099' && xr(b0, 'Mərkəzi siyirmə') === '20-1081', 'siyirmə fasadı penala qədər uzanmalı: ' + xr(b, 'Mərkəzi siyirmə'));
  const dz = b.parts.find(p => p.name === 'Arxa panel (diz yeri)'), dz0 = b0.parts.find(p => p.name === 'Arxa panel (diz yeri)'); ok(dz && dz0 && Math.abs(dz.box.sx - dz0.box.sx - 18) < 0.6, 'dizlik 18 mm uzanmalı');
  const ks = b.parts.filter(p => p.name === 'Mərkəzi siyirmə: qutu yanı').map(p => Math.round(p.box.x)).sort((a, q) => a - q); ok(ks.join() === '31,1069', 'siyirmə qutusunun sağ yanı 18 mm sürüşməli: ' + ks);
  ok(sz(b, 'Penal sol yan') === sz(b0, 'Penal sol yan') && xr(b, 'Penal sol yan') === xr(b0, 'Penal sol yan'), 'penal yerində qalmalı');
  ok(sz(b, 'Üstlük') === sz(b0, 'Üstlük'), 'üstlük dəyişməməli');
  // geri əlavə olunanda hər şey əvvəlki ölçüyə qayıdır
  const ad = E.freeFill(Object.assign({}, r.cab, { panels: r.cab.panels.concat([N]) }), S, [{ add: N }]), b2 = E.build(E.normCabinet(Object.assign({}, r.cab, { panels: ad.panels.concat([N]) }), S), S);
  ok(ad.n === 7, 'yan geri qoyulanda 7 detal qısalmalı: ' + ad.n);
  b0.parts.forEach(p => { const q = b2.parts.find(x => x.key === p.key); ok(q && q.L === p.L && q.Wd === p.Wd && (!p.box || Math.abs(q.box.x - p.box.x) < 0.6), 'geri qoyulanda ' + p.name + ' ' + p.L + '×' + p.Wd + ' → ' + (q ? q.L + '×' + q.Wd : '-')); });
  // yeri dəyişəndə (sola 30 mm): qonşular 30 mm qısalır
  const m = Object.assign({}, N, { x: N.x - 30 }), mv = E.freeFill(Object.assign({}, c, { panels: c.panels.map(p => p.id === N.id ? m : p) }), S, [{ mv: m, from: N }]);
  const b3 = E.build(E.normCabinet(Object.assign({}, c, { panels: mv.panels }), S), S); ok(sz(b3, 'Mərkəzi siyirmə: alt panel') === '1034×480' && xr(b3, 'Mərkəzi siyirmə') === '20-1051', 'yan sola sürüşəndə qonşular qısalmalı: ' + sz(b3, 'Mərkəzi siyirmə: alt panel') + ', ' + xr(b3, 'Mərkəzi siyirmə'));
  // ortada yan olmayanda (açıq tərəf) heç nə dəyişmir; dekor / qutu hissəsi silinəndə qonşular uyğunlaşmır
  const bx = c.panels.find(p => p.name === 'Mərkəzi siyirmə: qutu yanı'), r2 = E.partsDelete(c, S, ['fp:' + bx.id]); ok(r2.ok && !r2.fill, 'siyirmə qutusunun yanı silinəndə qonşular dəyişməməli'); }

// ── 2) bütün şablonlar: hər yanı / arakəsməni silib geri qoymaq
const coll = b => { const P = b.parts.filter(p => p.box && !p.hidden && p.mat !== 'back' && !/arx/i.test(p.name) && !p.rot && !p.leg && !p.metal), L = new Set();
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { const a = P[i].box, c = P[j].box; if (['x', 'y', 'z'].every(z => Math.min(a[z] + a['s' + z], c[z] + c['s' + z]) - Math.max(a[z], c[z]) > 0.6)) L.add(P[i].name + '×' + P[j].name); } return L; };
let dels = 0, fills = 0, parts = 0;
kinds.forEach(k => { const c = E.normCabinet(E.newCabinet(k, S), S), b0 = E.build(c, S), c0 = coll(b0);
  const sides = c.panels.filter(p => p.orient === 'side' && p.shape === 'rect');
  sides.filter((_, i) => i % Math.max(1, Math.floor(sides.length / 6)) === 0).forEach(N => { dels++;
    const r = E.partsDelete(c, S, ['fp:' + N.id]); if (!r.ok) return; const tag = k + ' −' + N.name;
    let b; try { b = E.build(r.cab, S); } catch (e) { ok(false, tag + ': xəta ' + e.message); return; }
    const cc = coll(b); cc.forEach(x => ok(c0.has(x), tag + ': toqquşma ' + x));
    b.parts.forEach(p => { if (p.box && ['x', 'y', 'z', 'sx', 'sy', 'sz'].some(q => !Number.isFinite(p.box[q]))) ok(false, tag + ': ' + p.name + ' NaN'); });
    r.cab.panels.forEach(p => { const q = c.panels.find(x => x.id === p.id); if (!q) return; ok(p.w >= q.w - 0.6 && p.w <= q.w + 18.6 && p.h === q.h, tag + ': ' + p.name + ' ' + q.w + '→' + p.w); });
    if (!r.fill) return; fills++; parts += r.fill;
    const ad = E.freeFill(Object.assign({}, r.cab, { panels: r.cab.panels.concat([N]) }), S, [{ add: N }]);
    ad.panels.forEach(p => { const q = c.panels.find(x => x.id === p.id); if (q) ok(Math.abs(q.w - p.w) <= 1.1 && Math.abs(q.x - p.x) <= 1.1 && Math.abs(q.z - p.z) <= 0.6, tag + ' və geri: ' + p.name + ' ' + q.w + '/' + p.w); }); }); });
ok(fills >= 600, 'çox az şablonda işləyir: ' + fills);

// ── 3) proqram (app.js): silmə, qələmlə silmə, yerini dəyişmə
{ const src = fs.readFileSync(require('path').join(__dirname, '../www/js/app.js'), 'utf8').split('\n');
  const grab = name => { const i = src.findIndex(l => l.startsWith('function ' + name + '(')); let j = i + 1; while (j < src.length && !/^(async function |function |const |let |\/\/|\/\*)/.test(src[j])) j++; return src.slice(i, j).join('\n'); };
  const c0 = E.newCabinet('truDesk', S); Object.assign(c0.gen, { tsj: 'own' }); const c1 = E.normCabinet(c0, S); c1.panels = E.genPanels(c1.gen);
  let cab = E.normCabinet(c1, S), toasts = [], edits = [];
  const ctx = { E, S, C: () => cab, ui: {}, toast: m => toasts.push(m), afterEdit: k => edits.push(k), closeSheets: () => {}, console, Object, String, Math, JSON };
  vm.createContext(ctx); vm.runInContext(grab('fpMoveFill') + '\n' + grab('fpCmd'), ctx);
  const N = cab.panels.find(p => p.name === 'Yan dayaq (sağ)'), al = () => cab.panels.find(p => p.name === 'Mərkəzi siyirmə: alt panel');
  // yerini dəyişmək (panel menyusundan yazılanda və ya sürüşdürəndə)
  ctx.ui.part = 'fp:' + N.id; ctx.ui.fpPos = { id: N.id, x: N.x, z: N.z }; N.x -= 20; ctx.fpMoveFill();
  ok(Math.abs(al().w - 1044) < 0.6 && /2|7 qonşu/.test(toasts.join()), 'yan sola sürüşəndə alt panel qısalmalı: ' + al().w + ' ' + toasts.join());
  N.x += 20; ctx.fpMoveFill(); ok(Math.abs(al().w - 1064) < 0.6, 'yan geri sürüşəndə alt panel əvvəlki ölçüyə qayıtmalı: ' + al().w);
  const own = Object.assign({}, N, { own: 1 }); cab.panels = cab.panels.map(p => p.id === N.id ? own : p); ctx.ui.fpPos = { id: N.id, x: N.x, z: N.z }; own.x -= 20; ctx.fpMoveFill();
  ok(Math.abs(al().w - 1064) < 0.6, 'özün əlavə etdiyin panel sürüşəndə qonşular dəyişməməli (yeri hələ seçilir)'); own.x += 20;
  // panel menyusundan silmək
  toasts = []; ctx.fpCmd('fpDel', { dataset: { v: N.id } }); ok(!cab.panels.some(p => p.id === N.id) && Math.abs(al().w - 1082) < 0.6 && /qonşu detal uyğunlaşdı/.test(toasts.join()), 'menyudan silinəndə qonşular uzanmalı: ' + al().w + ' ' + toasts.join());
  ok(/fpMoveFill\(\)/.test(grab('afterEdit')) && /freeFill\(c2, S, \[\{ rm: fp \}\]\)/.test(src.join('\n')) && /freeFill\(res\.cab, S/.test(src.join('\n')), 'qələmlə silmə / əlavə və yer dəyişmə qonşuları uyğunlaşdırmalı'); }

console.log(bad ? 'avto uyğunlaşma: ' + bad + ' problem (' + n + ' yoxlama)' : `avto uyğunlaşma: problem yoxdur (${n} yoxlama; ${dels} silmə, ${fills} silmədə ${parts} detal uyğunlaşdı)`);
process.exit(bad ? 1 : 0);
