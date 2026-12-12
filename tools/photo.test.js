// Divarın şəkli: 4 nöqtədən kamera pozası — sintetik kamera ilə yoxlanır (bərpa olunan poza 3D nöqtələri eyni yerə proyeksiya etməlidir)
const assert = require('assert'); const E = require('../www/js/engine.js');
let n = 0; const ok = (c, m) => { n++; assert.ok(c, m); };
const rot = (yaw, pitch, roll) => {   // kamera oxları (OpenCV: x sağa, y aşağı, z irəli)
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll);
  const Ry = [[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]], Rx = [[1, 0, 0], [0, cp, -sp], [0, sp, cp]], Rz = [[cr, -sr, 0], [sr, cr, 0], [0, 0, 1]];
  const mul = (A, B) => A.map(r => B[0].map((_, j) => r.reduce((s, v, k) => s + v * B[k][j], 0)));
  // dünya (X sağa, Y yuxarı, Z kameraya) → kamera: Y və Z işarəsi dəyişir
  const F = [[1, 0, 0], [0, -1, 0], [0, 0, -1]];
  return mul(mul(mul(Rz, Rx), Ry), F);
};
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
let worst = 0, fErr = 0, nEst = 0, nAll = 0;
for (let it = 0; it < 300; it++) {
  const W = 4000, H = 3000, f = (0.7 + rnd() * 0.8) * W, Wm = 1000 + rnd() * 2500, Hm = 1500 + rnd() * 1300;
  const R = rot((rnd() - 0.5) * 1.0, (rnd() - 0.5) * 0.5, (rnd() - 0.5) * 0.15);
  const target = [Wm / 2 + (rnd() - 0.5) * 600, Hm / 2 + (rnd() - 0.5) * 600, 0], dist = 2500 + rnd() * 2500;
  // kamera yeri: hədəfdən kameranın arxa istiqamətində (R-in 3-cü sətri — kameranın z oxu dünyada)
  const zAx = R[2], C = target.map((v, i) => v - zAx[i] * dist);
  if (C[2] < 600) continue;
  const t = R.map(r => -(r[0] * C[0] + r[1] * C[1] + r[2] * C[2]));
  const P = { R, t, f, cx: W / 2, cy: H / 2 }, pr = (X, Y, Z) => E.photoProject(P, X, Y, Z);
  const pts = [[0, 0], [Wm, 0], [Wm, Hm], [0, Hm]].map(([X, Y]) => pr(X, Y, 0).slice(0, 2));
  if (pts.some(p => p[0] < 0 || p[0] > W || p[1] < 0 || p[1] > H)) continue;
  const Q = E.photoPose(pts, Wm, Hm, W, H); nAll++;
  assert.ok(Q.ok, 'poza tapılmadı: ' + Q.msg);
  assert.ok(Q.err < 0.5, 'künclər üst-üstə düşmür: ' + Q.err);
  // şkafın ön künclərindən biri (divardan 600 mm irəli) — eyni pikselə düşməlidir (fokus bilinəndə)
  if (Q.fEst) {
    nEst++; fErr = Math.max(fErr, Math.abs(Q.f - f) / f);
    const a = pr(Wm * 0.7, Hm * 0.8, 600), b = E.photoProject(Q, Wm * 0.7, Hm * 0.8, 600);
    worst = Math.max(worst, Math.hypot(a[0] - b[0], a[1] - b[1]));
    ok(Math.hypot(Q.C[0] - C[0], Q.C[1] - C[1], Q.C[2] - C[2]) < 60, 'kameranın yeri: ' + Q.C.map(Math.round) + ' ≠ ' + C.map(Math.round));
  }
  n++;
}
ok(nEst > nAll * 0.6, 'fokus çox az halda tapıldı: ' + nEst + '/' + nAll);
ok(worst < 4, 'divardan irəli nöqtə: ən çox ' + worst.toFixed(2) + ' px fərq');
ok(fErr < 0.02, 'fokus xətası: ' + (fErr * 100).toFixed(2) + '%');
// diaqonal ox ətrafında əyilmə: bir fokus düsturu işləmir (|X| və |Y| dərinliyi bərabər) — o biri tapmalıdır
{ const th = 0.45, k = [1 / Math.SQRT2, 1 / Math.SQRT2, 0], cs = Math.cos(th), sn = Math.sin(th);
  const Rk = [0, 1, 2].map(i => [0, 1, 2].map(j => (i === j ? cs : 0) + (1 - cs) * k[i] * k[j] + sn * [[0, -k[2], k[1]], [k[2], 0, -k[0]], [-k[1], k[0], 0]][i][j]));
  const F = [[1, 0, 0], [0, -1, 0], [0, 0, -1]], mul = (A, B) => A.map(r => B[0].map((_, j) => r.reduce((q, v, kk) => q + v * B[kk][j], 0)));
  const R = mul(F, Rk), W = 4000, H = 3000, f = 3000, C = [1000, 1000, 4000], t = R.map(r => -(r[0] * C[0] + r[1] * C[1] + r[2] * C[2]));
  const P = { R, t, f, cx: W / 2, cy: H / 2 }, pts = [[0, 0], [2000, 0], [2000, 2000], [0, 2000]].map(([X, Y]) => E.photoProject(P, X, Y, 0).slice(0, 2));
  const Q = E.photoPose(pts, 2000, 2000, W, H);
  ok(Q.ok && Q.fEst && Math.abs(Q.f - f) / f < 0.01, 'diaqonal əyilmədə fokus: ' + Q.f); }
// real ölçmə: künclərdə ±1 piksel səhv — oxlar düzbucaqlı qalır, fokus həmişə ağlabatan aralıqda
{ let orth = 0, fOut = 0;
  for (let it = 0; it < 300; it++) {
    const W = 4000, H = 3000, frontal = it % 2 === 0, R = rot((rnd() - 0.5) * (frontal ? 0.02 : 0.8), (rnd() - 0.5) * (frontal ? 0.02 : 0.4), 0), f = 3200;
    const C = [1000 + (rnd() - 0.5) * 300, 1200, 3500], t = R.map(r => -(r[0] * C[0] + r[1] * C[1] + r[2] * C[2])), P = { R, t, f, cx: W / 2, cy: H / 2 };
    const pts = [[0, 0], [2000, 0], [2000, 2400], [0, 2400]].map(([X, Y]) => E.photoProject(P, X, Y, 0).slice(0, 2).map(v => v + (rnd() - 0.5) * 2));
    const Q = E.photoPose(pts, 2000, 2400, W, H); if (!Q.ok) continue;
    const r1 = Q.R.map(r => r[0]), r2 = Q.R.map(r => r[1]); orth = Math.max(orth, Math.abs(r1[0] * r2[0] + r1[1] * r2[1] + r1[2] * r2[2]));
    if (!(Q.f >= 0.45 * 4000 && Q.f <= 3.5 * 4000)) fOut++;
  }
  ok(orth < 1e-9, 'oxlar düzbucaqlı deyil: ' + orth); ok(fOut === 0, 'fokus ağlabatan aralıqdan çıxdı: ' + fOut + ' dəfə'); }
// düz qarşıdan: fokus bilinmir — adi telefon bucağı, künclər yenə dəqiq
{ const pts = [[1000, 2500], [3000, 2500], [3000, 500], [1000, 500]], Q = E.photoPose(pts, 2000, 2000, 4000, 3000);
  ok(Q.ok && !Q.fEst && Math.abs(Q.f - 0.85 * 4000) < 1 && Q.err < 0.5, 'düz qarşıdan çəkilmiş şəkil: ' + JSON.stringify([Q.f, Q.err])); }
// səhv künclər
ok(!E.photoPose([[0, 0], [10, 10], [20, 20], [30, 30]], 1000, 1000, 100, 100).ok, 'bir xətt üzərində');
ok(/çarpaz/.test(E.photoPose([[100, 900], [900, 900], [100, 100], [900, 100]], 1000, 1000, 1000, 1000).msg), 'çarpaz künclər');
ok(/tərs/.test(E.photoPose([[900, 900], [100, 900], [100, 100], [900, 100]], 1000, 1000, 1000, 1000).msg), 'sol-sağ tərs');
ok(!E.photoPose(null, 1, 1, 1, 1).ok && !E.photoPose([[0, 0]], 1, 1, 1, 1).ok, 'boş məlumat');
console.log('divar şəkli: problem yoxdur (' + n + ' yoxlama, ən çox ' + worst.toFixed(2) + ' px, fokus ' + (fErr * 100).toFixed(2) + '%)');
