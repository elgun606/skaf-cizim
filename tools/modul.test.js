// Çertyoj: hazır modullar (yanbayan, ortaq yan, üstünə, N ədəd) və bölməni bərabər bölmək
const E = require('../www/js/engine.js'); const S = E.normSettings({});
let ok = 0, bad = 0; const t = (cond, msg) => { if (cond) ok++; else { bad++; console.log('✗', msg); } };
const start = () => E.normCabinet(E.newCabinet('cad', S), S), T = (E.matById(S, start().body) || {}).t || 18;
const bounds = c => { const b = E.build(c, S), o = b.origin; return { x0: o.x, x1: o.x + b.W, y0: o.y, y1: o.y + b.H }; };
const errs = c => E.cadCheck(c, S);
let c = start();
const mod = (o, want = true) => { const r = E.cadModule(c, S, Object.assign({ D: 560, back: true }, o)); t(r.ok === want, (want ? 'modul qoyulmadı: ' : 'qəbul olunmamalı idi: ') + JSON.stringify(o) + ' — ' + r.msg); if (r.ok) c = r.cab; return r; };
// 1) boş lövhəyə 2 qapılı modul
mod({ x: 0, y: 0, W: 800, H: 2000, sh: 3, dr: 2 });
t(errs(c).length === 0, '2 qapılı modul səhvsiz olmalı: ' + JSON.stringify(errs(c)));
t(c.panels.filter(p => p.hw === 'door').length === 2, 'qapı sayı 2 olmalı');
t(c.panels.filter(p => / rəf \d/.test(p.name)).length === 3, 'rəf sayı 3 olmalı');
{ const ys = c.panels.filter(p => / rəf \d/.test(p.name)).map(p => p.y).sort((a, b) => a - b), iy0 = T, iy1 = 2000 - T, g = [ys[0] - iy0, ys[1] - ys[0] - T, ys[2] - ys[1] - T, iy1 - ys[2] - T];
  t(Math.max(...g) - Math.min(...g) < 0.5, 'rəf araları bərabər olmalı: ' + g); }
// 2) sağına ortaq yanla, siyirmə + qapı
{ const B = bounds(c); mod({ x: B.x1, y: 0, W: 600, H: 2000, dw: 3, dr: 1, sh: 1, shareL: true }); }
t(errs(c).length === 0, 'ortaq yanlı modul səhvsiz olmalı: ' + JSON.stringify(errs(c)));
t(!c.panels.some(p => p.name === 'Modul 2 sol yan'), 'ortaq yanda sol yan olmamalı');
t(c.panels.filter(p => p.hw === 'drawer').length === 3, 'siyirmə sayı 3 olmalı');
t(c.panels.some(p => p.name === 'Modul 2 ara rəf'), 'siyirmə ilə qapı arasında ara rəf olmalı');
// 3) eyni yerə — toqquşma
mod({ x: 0, y: 0, W: 800, H: 2000 }, false);
// 4) sağına 3 ədəd ayrıca yanla (penal), sonra üstünə antresol bütün enə
{ const B = bounds(c); mod({ x: B.x1, y: 0, W: 450, H: 2000, dr: 1, sh: 4, n: 3 }); }
t(errs(c).length === 0, '3 penal səhvsiz olmalı: ' + JSON.stringify(errs(c)));
{ const B = bounds(c); t(Math.abs(B.x1 - B.x0 - (800 + 600 + 3 * 450)) < 0.5, 'ümumi en: ' + (B.x1 - B.x0)); mod({ x: B.x0, y: B.y1, W: B.x1 - B.x0, H: 500, dr: 4 }); }
t(errs(c).length === 0, 'antresol səhvsiz olmalı: ' + JSON.stringify(errs(c)));
// 5) qarderob: asılqan, arakəsmə ilə 2 sütun
let c2 = start(); { const r = E.cadModule(c2, S, { x: 0, y: 0, W: 1200, H: 2400, D: 580, rod: true, pt: 1, dr: 2 }); t(r.ok, 'qarderob: ' + r.msg); c2 = r.cab;
  t(c2.panels.filter(p => p.shape === 'tube').length === 2, 'hər sütunda asılqan olmalı'); t(errs(c2).length === 0, 'qarderob səhvsiz: ' + JSON.stringify(errs(c2))); }
// 6) mətbəx alt modulu sokolla, 3 ədəd ortaq yanla
let c3 = start(); { const r = E.cadModule(c3, S, { x: 0, y: 0, W: 600, H: 820, D: 560, pl: 100, dr: 2, sh: 1, n: 3, chain: true }); t(r.ok, 'mətbəx: ' + r.msg); c3 = r.cab;
  t(c3.panels.filter(p => / yan$/.test(p.name)).length === 4, '3 modul ortaq yanla — 4 yan olmalı, var: ' + c3.panels.filter(p => / yan$/.test(p.name)).length);
  t(c3.panels.filter(p => / sokol$/.test(p.name)).length === 3, 'sokol 3'); t(errs(c3).length === 0, 'mətbəx səhvsiz: ' + JSON.stringify(errs(c3))); }
// 7) bərabər böl: qapısız açıq modulun içini 4 rəfə, sonra bir hissəni 3 arakəsməyə
let c4 = start(); { let r = E.cadModule(c4, S, { x: 0, y: 0, W: 1000, H: 1800, D: 350 }); c4 = r.cab;
  r = E.cadDivide(c4, S, { x: 500, y: 900, kind: 'shelf', n: 4 }); t(r.ok, 'rəflə böl: ' + r.msg); c4 = r.cab;
  const ys = c4.panels.filter(p => /^Rəf \d+$/.test(p.name)).map(p => p.y).sort((a, b) => a - b); t(ys.length === 3, '4 hissə — 3 rəf');
  const g = [ys[0] - T, ys[1] - ys[0] - T, ys[2] - ys[1] - T, 1800 - T - ys[2] - T]; t(Math.max(...g) - Math.min(...g) < 0.5, 'hissələr bərabər: ' + g);
  r = E.cadDivide(c4, S, { x: 500, y: ys[0] + 100, kind: 'part', n: 3 }); t(r.ok, 'arakəsmə ilə böl: ' + r.msg); c4 = r.cab;
  t(errs(c4).length === 0, 'bölünmüş modul səhvsiz: ' + JSON.stringify(errs(c4)));
  r = E.cadDivide(c4, S, { x: 5000, y: 5000, kind: 'shelf', n: 2 }); t(!r.ok, 'boş yerdə bölmə olmamalı');
  r = E.cadDivide(c4, S, { x: 500, y: ys[0] + 100, kind: 'shelf', n: 10 }); t(!r.ok || errs(r.cab).length === 0, 'çox kiçik bölmə'); }
// 9) modulu dəyiş / təkrarla / sil
{ let k = start(); let r = E.cadModule(k, S, { x: 0, y: 0, W: 600, H: 820, D: 560, pl: 100, dr: 2, sh: 1, n: 3, chain: true, key: 'kb' }); k = r.cab;
  const ids = [...new Set(k.panels.map(p => p.mod))]; t(ids.length === 3 && k.panels.every(p => p.mod), 'hər detal modula aid olmalı: ' + ids.length);
  t(k.panels.filter(p => p.hw === 'door').every(p => p.mod), 'qapılar da modula aid');
  const I1 = E.cadModInfo(k, k.panels.find(p => p.name === 'Modul 2 alt').mod); t(I1 && I1.mp && I1.mp.x === 600 && I1.mp.shareL && I1.num === 2, 'modul 2 məlumatı: ' + JSON.stringify(I1 && I1.mp));
  // ortadakını genişlət: sağdakı sürüşməli
  r = E.cadModEdit(k, S, I1.id, { W: 800, dr: 1, sh: 2 }); t(r.ok, 'dəyiş: ' + r.msg); k = r.cab;
  t(errs(k).length === 0, 'dəyişəndən sonra səhvsiz: ' + JSON.stringify(errs(k)));
  { const B = bounds(k); t(Math.abs(B.x1 - B.x0 - 2000) < 0.5, 'ümumi en 2000 olmalı: ' + (B.x1 - B.x0)); }
  t(k.panels.filter(p => p.hw === 'door').length === 5, 'qapı sayı 2+1+2: ' + k.panels.filter(p => p.hw === 'door').length);
  t(k.panels.some(p => p.name === 'Modul 2 alt'), 'nömrə saxlanmalı');
  // daralt
  r = E.cadModEdit(k, S, I1.id, { W: 450 }); t(r.ok, 'daralt: ' + r.msg); k = r.cab; t(errs(k).length === 0, 'daraltdıqdan sonra səhvsiz: ' + JSON.stringify(errs(k)));
  { const B = bounds(k); t(Math.abs(B.x1 - B.x0 - 1650) < 0.5, 'ümumi en 1650: ' + (B.x1 - B.x0)); }
  // təkrarla sağına və üstünə
  const last = k.panels.find(p => p.name === 'Modul 3 alt').mod;
  r = E.cadModCopy(k, S, last, 'R'); t(r.ok, 'təkrarla: ' + r.msg); k = r.cab; t(errs(k).length === 0, 'təkrardan sonra səhvsiz: ' + JSON.stringify(errs(k)));
  r = E.cadModCopy(k, S, last, 'U'); t(r.ok, 'üstünə təkrarla: ' + r.msg); k = r.cab;
  r = E.cadModCopy(k, S, last, 'R'); t(!r.ok, 'dolu yerə təkrar olmamalı');
  // ortadakını sil: sağdakı (ortaq yanlı) öz yanını saxlamalı
  const n0 = k.panels.length; r = E.cadModDel(k, S, I1.id); t(r.ok, 'sil: ' + r.msg); k = r.cab;
  t(k.panels.length < n0 && !k.panels.some(p => p.mod === I1.id), 'modul silinməli');
  const m3 = k.panels.filter(p => /^Modul 3 /.test(p.name)); t(m3.some(p => p.name === 'Modul 3 sol yan'), 'qonşu ortaq yanı saxlamalı: ' + m3.map(p => p.name));
  t(errs(k).length === 0, 'silindikdən sonra səhvsiz: ' + JSON.stringify(errs(k)));
  const I3 = E.cadModInfo(k, m3[0].mod); t(I3.mp.shareL === false, 'qonşu artıq ortaq yan istifadə etmir');
  r = E.cadModEdit(k, S, I3.id, { sh: 3 }); t(r.ok && errs(r.cab).length === 0, 'qonşunu sonra dəyiş: ' + r.msg + JSON.stringify(r.ok && errs(r.cab)));
  t(r.ok && r.cab.panels.filter(p => / yan$/.test(p.name) && /^Modul 3 /.test(p.name)).length === 2, 'qonşu 2 yanla qurulmalı');
  // normCabinet mod / mp saxlayır
  const nk = E.normCabinet(JSON.parse(JSON.stringify(k)), S); t(nk.panels.filter(p => p.mp).length === k.panels.filter(p => p.mp).length, 'saxlanma: mp itməməli'); }
// 10) doldur: qapı / siyirmə; tor
{ let k = start(); let r = E.cadModule(k, S, { x: 0, y: 0, W: 1000, H: 1800, D: 400 }); k = r.cab;
  r = E.cadDivide(k, S, { x: 500, y: 900, kind: 'grid', n: 2, m: 3 }); t(r.ok, 'tor: ' + r.msg); k = r.cab;
  t(k.panels.filter(p => /^Arakəsmə/.test(p.name)).length === 1 && k.panels.filter(p => /^Rəf \d/.test(p.name)).length === 4, 'tor 2×3: 1 arakəsmə, 4 rəf');
  t(errs(k).length === 0, 'tor səhvsiz: ' + JSON.stringify(errs(k)));
  r = E.cadFill(k, S, { x: 250, y: 200, kind: 'drawer', n: 2 }); t(r.ok, 'siyirmə ilə doldur: ' + r.msg); k = r.cab;
  r = E.cadFill(k, S, { x: 750, y: 200, kind: 'door', n: 1 }); t(r.ok, 'qapı ilə doldur: ' + r.msg); k = r.cab;
  r = E.cadFill(k, S, { x: 750, y: 200, kind: 'door', n: 1 }); t(!r.ok, 'ikinci dəfə olmamalı');
  t(errs(k).length === 0, 'doldurulmuş səhvsiz: ' + JSON.stringify(errs(k)));
  const b = E.build(k, S), o = b.origin, d = b.parts.find(p => p.hw === 'door' || (p.group === 'free-f' && /Qapı/.test(p.name)));
  // sağ alt xana: sağda xarici yan (tam örtür), solda arakəsmə (yarı), altda alt panel (tam), üstdə rəf (yarı)
  if (d) { const x0 = d.box.x + o.x, x1 = d.box.x + d.box.sx + o.x; t(x1 > 1000 - 3 && x1 <= 1000, 'qapı xarici yanı örtür: ' + x1); t(Math.abs(x0 - 500) < 3, 'qapı arakəsmənin yarısına: ' + x0); } else t(false, 'qapı tapılmadı');
  r = E.cadFill(k, S, { x: 5000, y: 5000, kind: 'door' }); t(!r.ok, 'korpusdan kənarda doldurma olmamalı'); }
// 8) təsadüfi: müxtəlif modullar yanbayan / üstünə
let n = 0;
for (let k = 0; k < 150; k++) { let cc = start(), last = null; const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  for (let j = 0; j < 4; j++) { const up = last && j === 3 && Math.random() < 0.5, B = cc.panels.length ? bounds(cc) : { x1: 0 }, n0 = up ? 1 : R(1, 2), W = up ? last.W * last.n : R(300, 1200), H = up ? R(300, 600) : R(700, 2400);
    const o = { x: up ? last.x : B.x1, y: up ? last.y + last.H : 0, W, H, D: R(300, 600), sh: R(0, 4), pt: R(0, 2), dr: R(0, 3), dw: R(0, 4), pl: !up && Math.random() < 0.3 ? 100 : 0, rod: Math.random() < 0.2, shareL: j > 0 && !up && Math.random() < 0.5, n: n0, chain: Math.random() < 0.5, back: Math.random() < 0.8 };
    const r = E.cadModule(cc, S, o); if (!r.ok) continue; n++; const e = errs(r.cab);
    t(e.length === 0, 'təsadüfi modul səhvi: ' + JSON.stringify(o) + ' → ' + JSON.stringify(e.slice(0, 2))); if (e.length) break; cc = r.cab; if (!up) last = { x: o.x, y: 0, W, H, n: n0 }; } }
console.log((bad ? '✗ ' : '') + 'modullar: ' + (bad ? bad + ' səhv, ' : 'problem yoxdur (') + ok + ' yoxlama, ' + n + ' təsadüfi modul' + (bad ? '' : ')'));
process.exit(bad ? 1 : 0);
