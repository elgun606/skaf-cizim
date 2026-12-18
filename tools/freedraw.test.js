// Qələm (şablonda düzbucaqlı çəkib qapı / siyirmə / rəf / arakəsmə / qutu / panel) və şablonun ayarı dəyişəndə əl düzəlişlərinin qalması
const E = require('../www/js/engine.js');
let bad = 0, checks = 0;
const ok = (c, m) => { checks++; if (!c) { bad++; if (bad < 40) console.log('■ qələm:', m); } };
const S = E.normSettings({});
const sig = P => P.map(p => { const o = Object.assign({}, p); delete o.id; return JSON.stringify(o); }).join('\n');
const ovl = (b, keys) => { const P = b.parts.filter(p => p.box && !p.hidden && !p.soft && !p.leg && !p.metal), n = [];
  P.filter(p => keys.has(p.fp)).forEach(a0 => P.forEach(q0 => { if (a0 === q0 || (keys.has(q0.fp) && q0.fp <= a0.fp)) return; const a = a0.box, q = q0.box;
    if (Math.min(a.x + a.sx, q.x + q.sx) - Math.max(a.x, q.x) > 1 && Math.min(a.y + a.sy, q.y + q.sy) - Math.max(a.y, q.y) > 1 && Math.min(a.z + a.sz, q.z + q.sz) - Math.max(a.z, q.z) > 1) n.push(a0.name + ' × ' + q0.name); }));
  return n; };
const kinds = Object.keys(E.PRESETS).filter(k => { try { const c = E.newCabinet(k, S); return c && c.gen && E.isFreeKind(c.kind); } catch (e) { return false; } });
ok(kinds.length > 40, 'şablon azdır: ' + kinds.length);
// 1) heç nə dəyişməyibsə yenidən qurmaq eyni panelləri verir (əsas ayar düzgün saxlanılır)
kinds.forEach(k => { const c = E.normCabinet(E.newCabinet(k, S), S);
  ok(c.genBase, k + ': genBase yoxdur');
  const r = E.regenKeep(c.panels, c.genBase, c.gen, S); ok(r && r.edits === 0, k + ': dəyişiklik olmadan ' + (r && r.edits) + ' düzəliş tapıldı');
  ok(r && sig(r.panels) === sig(E.genPanels(c.gen).map(p => E.normFreePanel(p, S))), k + ': dəyişiklik olmadan panellər fərqlənir'); });
// 2) hər şablonda: ön görünüşdə bir neçə nöqtədə boş yer tapılır, hər növ əlavə olunur — yeni detallar köhnələrə girmir
let tried = 0, added = 0;
kinds.forEach(k => { const c = E.normCabinet(E.newCabinet(k, S), S), b = E.build(c, S);
  [[0.25, 0.3], [0.5, 0.5], [0.75, 0.7], [0.5, 0.15]].forEach(([fx, fy]) => { const x = b.W * fx, y = b.H * fy, op = E.freeOpening(b, x, y);
    if (op.cover.length || op.x1 - op.x0 < 200 || op.y1 - op.y0 < 200 || op.d < 250 || !(op.walls.L && op.walls.R && op.walls.B)) return;
    const r = { x0: op.x0, x1: op.x1, y0: op.y0, y1: Math.min(op.y1, op.y0 + 600) };
    [['door', 1], ['door', 2], ['drawer', 2], ['shelf', 2], ['part', 1], ['panel', 1]].forEach(([kd, n]) => { tried++;
      const R = E.freeRectAdd(c, S, kd === 'door' || kd === 'panel' ? { x0: op.x0, x1: op.x1, y0: op.y0, y1: op.y1 } : r, kd, n);
      if (!R.ok) { ok(/dəyir|rəf|dar|dərinlik|fasadının/.test(R.msg), k + ' ' + kd + ': alınmadı — ' + R.msg); return; } added++;
      const b2 = E.build(R.cab, S), keys = new Set(R.added), nw = b2.parts.filter(p => keys.has(p.fp)), fo = b2.parts.filter(p => p.group === 'free-f' && p.box && !keys.has(p.fp));
      ok(fo.every(p => Math.min(p.box.x + p.box.sx, op.x1) - Math.max(p.box.x, op.x0) <= 5 || Math.min(p.box.y + p.box.sy, kd === 'door' || kd === 'panel' ? op.y1 : r.y1) - Math.max(p.box.y, op.y0) <= 5 || !(kd === 'door' || kd === 'drawer' || kd === 'panel')), k + ' ' + kd + ': köhnə fasad qaldı');
      ok(nw.length >= (kd === 'drawer' ? 2 * 5 : n), k + ' ' + kd + ': detal sayı ' + nw.length);
      ok(nw.every(p => p.box.sx > 0 && p.box.sy > 0 && p.box.sz > 0), k + ' ' + kd + ': mənfi ölçü');
      const o = ovl(b2, keys); ok(!o.length, k + ' ' + kd + ' (' + Math.round(fx * 100) + '/' + Math.round(fy * 100) + '): toqquşma ' + o.slice(0, 2).join(' | '));
      if (kd === 'door' || kd === 'drawer') { const f = nw.filter(p => p.fhw === (kd === 'door' ? 'door' : 'drawer')); ok(f.length === n, k + ' ' + kd + ': fasad sayı ' + f.length);
        const cz = Math.max(...b.parts.filter(p => p.box && p.group !== 'free-f').map(p => p.box.z + p.box.sz));
        const oc = E.freeOpening(b, (op.x0 + op.x1) / 2, kd === 'door' ? (op.y0 + op.y1) / 2 : (r.y0 + r.y1) / 2); ok(f.every(p => p.box.z >= oc.z1 - 1), k + ' ' + kd + ': fasad korpusun içinə girir'); void cz; }
      ok(R.cab.panels.filter(p => keys.has(p.id)).every(p => p.own === 1), k + ' ' + kd + ': əlavə edilən panel işarələnməyib'); }); }); });
ok(tried > 200 && added > 150, 'az sınandı: ' + tried + ' / ' + added);
// 3) yapışma: kənara 10 mm yaxın çəkilən düzbucaqlı detalın kənarına yapışır
{ const c = E.normCabinet(E.newCabinet('lauLshape', S), S), b = E.build(c, S), pl = b.parts.find(p => p.name === 'Penal sol yan').box, pr = b.parts.find(p => p.name === 'Penal sağ yan').box;
  const r = E.freeSnapRect(b, { x0: pl.x + 7, x1: pr.x + pr.sx - 9, y0: 112, y1: 1500 }, 25);
  ok(Math.abs(r.x0 - pl.x) < 0.5 && Math.abs(r.x1 - (pr.x + pr.sx)) < 0.5 && Math.abs(r.y0 - 118) < 0.5, 'yapışma işləmir ' + JSON.stringify(r)); }
// 4) qapı çəkilən yeri örtür, menteşə tərəfi, siyirmə rəfdən keçəndə qəbul olunmur
{ const c = E.normCabinet(E.newCabinet('lauLshape', S), S), b = E.build(c, S), op = E.freeOpening(b, b.parts.find(p => p.name === 'Penal sol yan').box.x + 200, 1500);
  ok(op.walls.L && op.walls.R && op.y1 > 1900 && op.y0 > 100, 'penalın boş yeri tapılmadı ' + JSON.stringify(op));
  let R = E.freeRectAdd(c, S, { x0: op.x0 - 18, x1: op.x1 + 18, y0: 0, y1: 2400 }, 'door', 1), f = E.build(R.cab, S).parts.find(p => p.fp === R.added[0]);
  ok(R.ok && Math.abs(f.box.sx - (op.x1 - op.x0 + 36 - 3)) < 1 && Math.abs(f.box.sy - 2397) < 1, 'qapı çəkilən yeri örtmür');
  R = E.freeRectAdd(c, S, { x0: op.x0, x1: op.x1, y0: 1700, y1: 2300 }, 'drawer', 2); ok(!R.ok && /rəf/.test(R.msg), 'siyirmə rəfdən keçir, qəbul olunmamalı idi');
  R = E.freeRectAdd(c, S, { x0: 0, x1: 30, y0: 0, y1: 30 }, 'door', 1); ok(!R.ok, 'çox kiçik düzbucaqlı qəbul olundu'); }
// 5) əl düzəlişləri qalır: əlavə edilən qapı, silinən panel, yeri dəyişən rəf, rəngi dəyişən panel — sonra şablonun eni dəyişir
{ let c = E.normCabinet(E.newCabinet('lauLshape', S), S); const b = E.build(c, S), op = E.freeOpening(b, b.parts.find(p => p.name === 'Penal sol yan').box.x + 200, 1500);
  c = E.freeRectAdd(c, S, { x0: op.x0, x1: op.x1, y0: op.y0, y1: op.y1 }, 'door', 1).cab;
  const sh = c.panels.find(p => p.name === 'Penal rəfi 1'), y0 = sh.y; sh.y += 100;
  const del = c.panels.findIndex(p => p.name.indexOf('Penal: asma lövhə') === 0); ok(del >= 0, 'asma lövhə tapılmadı'); c.panels.splice(del, 1);
  const st = c.panels.find(p => p.name === 'Penal sol yan'); st.mat = 'facade'; st.usr = { mat: 1 };
  const g2 = Object.assign({}, c.gen, { W: c.gen.W + 200 }), base = E.genPanels(g2), r = E.regenKeep(c.panels, c.genBase, g2, S);
  ok(r.edits === 4 && r.lost === 0, 'düzəliş sayı ' + r.edits + ' / itən ' + r.lost);
  ok(r.panels.some(p => /^Qapı \(çəkilmiş\)/.test(p.name)), 'çəkilmiş qapı itdi');
  ok(!r.panels.some(p => /asma lövhə/.test(p.name)), 'silinmiş panel qayıtdı');
  const sh2 = r.panels.find(p => p.name === 'Penal rəfi 1'), sb = base.find(p => p.name === 'Penal rəfi 1'); ok(sh2 && Math.abs(sh2.y - (sb.y + 100)) < 0.5, 'rəfin yeri itdi ' + (sh2 && sh2.y) + ' / ' + (sb.y + 100));
  ok(r.panels.find(p => p.name === 'Penal sol yan').mat === 'facade', 'rəng itdi');
  ok(r.panels.length === base.length - 1 + 1, 'panel sayı ' + r.panels.length + ' / ' + base.length);
  // eni dəyişməyən panellər yeni ölçünü alır (sütunun yanı yeni yerdə)
  const a = r.panels.find(p => p.name === 'Sütun sol yanı'), a2 = base.find(p => p.name === 'Sütun sol yanı'); ok(a && a.x === a2.x, 'dəyişməyən panel yeni yerinə keçmədi');
  ok(E.regenKeep(c.panels, null, g2, S) === null, 'əsas ayar yoxdursa null qayıtmalıdır'); }
// 6) bütün şablonlarda: təsadüfi əl düzəlişi + ölçü dəyişikliyi — yenidən qurmaq xətasız
kinds.forEach(k => { let c = E.normCabinet(E.newCabinet(k, S), S); if (!c.panels.length) return;
  c.panels[0].x += 50; c.panels.splice(c.panels.length - 1, 1);
  const g2 = Object.assign({}, c.gen); ['W', 'H', 'D'].forEach(f => { if (typeof g2[f] === 'number') g2[f] = Math.round(g2[f] * 1.1); });
  let r; try { r = E.regenKeep(c.panels, c.genBase, g2, S); } catch (e) { ok(false, k + ': xəta ' + e.message); return; }
  ok(r && r.edits >= 2, k + ': düzəliş tapılmadı ' + (r && r.edits));
  try { const n = E.normCabinet(Object.assign(c, { gen: g2, panels: r.panels }), S); E.build(n, S); ok(true, ''); } catch (e) { ok(false, k + ': qurulmadı ' + e.message); } });
console.log(bad ? 'qələm: ' + bad + ' problem (' + checks + ' yoxlama)' : 'qələm: problem yoxdur (' + checks + ' yoxlama)');
process.exit(bad ? 1 : 0);
