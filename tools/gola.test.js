// Gola profil: korpusda profil yeri düzgün kəsilir (heç bir detal profilin içində qalmır), fasadların cəmi düzdür,
// profil hissələri divar boyu birləşir, 4,1 m-lik profil planı, künc / uc / bərkidici sayı, bütün mebel növləri
const E = require('../www/js/engine.js');
let bad = 0, n = 0; const seen = new Set();
const ok = (c, m) => { n++; if (!c) { bad++; const k = m.replace(/[\d.,]+/g, '#'); if (!seen.has(k) && seen.size < 25) { seen.add(k); console.log('■ gola:', m); } } };
const S = E.normSettings({}), G = S.gola;
const inPoly = (P, u, v) => { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [c, d] = P[j]; if ((b > v) !== (d > v) && u < (c - a) * (v - b) / (d - b) + a) r = !r; } return r; };
// detalın kəsilmiş konturu profil zonasına girirmi
function hits(p, Z) {
  const b = p.box, sz = { x: 'sx', y: 'sy', z: 'sz' }, I = {}; if (!['x', 'y', 'z'].every(k => { I[k] = [Math.max(b[k], Z[k][0]) + 0.3, Math.min(b[k] + b[sz[k]], Z[k][1]) - 0.3]; return I[k][1] - I[k][0] > 0.5; })) return false;
  const ax = E.partAxes(p), P = E.partOutline(p.L, p.Wd, p.ops || {}).map(c => c[0] === 'A' ? [c[1] + c[3] * Math.cos(c[5]), c[2] + c[3] * Math.sin(c[5])] : [c[1], c[2]]);
  for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6; j++) { const q = {}; q[ax.uAx] = I[ax.uAx][0] + (I[ax.uAx][1] - I[ax.uAx][0]) * i / 6; q[ax.vAx] = I[ax.vAx][0] + (I[ax.vAx][1] - I[ax.vAx][0]) * j / 6;
    if (inPoly(P, q[ax.uAx] - b[ax.uAx], ax.vAx === 'x' ? q.x - b.x : b[ax.vAx] + b[sz[ax.vAx]] - q[ax.vAx])) return true; }
  return false;
}
function zonesOf(b) {
  if (b.isCorner) { const K = b.corner, D = b.D, D2 = K.D2, R = K.side === 'right', out = []; if (K.type === 'diag') return out; b.golaP.slice(0, 1).forEach(g => { const y = g.t === 'L' ? [b.H - G.Lh, b.H] : [b.P, b.P + G.Lh], f = (a, c) => R ? [b.W - c, b.W - a] : [a, c];
    out.push({ x: f(D2 - G.Ld, b.W), y, z: [D - G.Ld, D] }, { x: f(D2 - G.Ld, D2), y, z: [D, K.W2] }); }); return out; }
  return b.golaP.map(g => ({ t: g.t, x: g.zx || [g.x0, g.x1], y: g.t === 'L' ? [g.y - G.Lh, g.y] : g.t === 'U' ? [b.Y0, b.Y0 + G.Lh] : g.t === 'C' ? [g.y - G.Ch / 2, g.y + G.Ch / 2] : [g.y0, g.y1], z: [b.D - (g.t[0] === 'V' ? G.Vd : g.t === 'C' ? G.Cd : G.Ld), b.D] }));
}
function check(c, tag, isApp) {
  const b = E.build(c, S); if (!b.golaP || !b.golaP.length || isApp) return b;
  const Z = zonesOf(b); Z.forEach((z, k) => b.parts.forEach(p => { if (p.group === 'door' || p.group === 'trim' || p.group === 'side' || p.rot || p.mat === 'back' && !p.dr || /fasadı/.test(p.name) || p.key === 'clad') return;
    ok(!hits(p, z), tag + ': «' + p.name + '» ' + (p.key || p.dr || '') + ' profilin yerindədir (' + (b.golaP[k] || b.golaP[0]).t + ')'); }));
  // yan panel kəsiyinin ölçüsü
  if (!b.isCorner && b.golaP.some(g => g.t === 'L' && g.y >= b.H - 1) && !c.gv) { const s = b.parts.find(p => p.key === 'side:R'); const q = s && s.ops && (s.ops.notches || []).find(x => x.c === 1); ok(q && q.du === G.Lh - (c.top === 'over' ? b.t : 0) && q.dv >= G.Ld, tag + ': yan paneldə L kəsiyi ' + JSON.stringify(q)); }
  b.golaP.filter(g => g.t === 'C').forEach(g => { const s = b.parts.find(p => p.key === 'side:L'), y0 = g.y - G.Ch / 2 - s.box.y; ok(s && s.ops && (s.ops.rcuts || []).some(q => Math.abs(q.u0 - y0) < 0.6 && Math.abs(q.u1 - q.u0 - G.Ch) < 0.6 && q.d >= G.Cd), tag + ': yan paneldə C kəsiyi yoxdur'); });
  ok(!b.warn.some(w => /avtomatik kəsilə/.test(w)), tag + ': ' + b.warn.filter(w => /avtomatik/.test(w)));
  return b;
}
// 1) tək siyirməli modul: fasadların cəmi + profil araları = hündürlük
for (const nd of [1, 2, 3, 4]) for (const slide of ['side', 'under']) for (const top of ['rails', 'between', 'over']) for (const rail of ['flat', 'edge']) {
  S.gola.rail = rail; const c = E.normCabinet({ W: 800, H: 720, D: 550, kind: 'base', top, slide, plinth: { type: 'none', h: 0 }, drawerType: 'facade', gola: 30, handle: { id: 'gola', fin: 'black' }, doors: { type: 'none' }, sections: [{ mode: 'auto', drawers: nd, fill: true, shelves: 0, doors: 0 }] }, S), tag = nd + ' siyirmə ' + slide + ' ' + top + ' ' + rail;
  const b = check(c, tag), f = b.parts.filter(p => p.name === 'Siyirmə fasadı'); ok(f.length === nd, tag + ': fasad sayı ' + f.length);
  ok(Math.abs(f.reduce((s, p) => s + p.box.sy, 0) + nd * (30 + S.doorGap) - 720) < 1.1, tag + ': fasadların cəmi + profillər ≠ 720');
  ok(b.golaP.filter(g => g.t === 'L').length === 1 && b.golaP.filter(g => g.t === 'C').length === nd - 1, tag + ': profil sayı');
  // fasadların arası profil qədərdir
  const ys = f.map(p => [p.box.y, p.box.y + p.box.sy]).sort((a, q) => a[0] - q[0]); ys.slice(1).forEach((y, i) => ok(Math.abs(y[0] - ys[i][1] - 30 - S.doorGap) < 0.6, tag + ': fasadlar arası ' + (y[0] - ys[i][1])));
}
S.gola.rail = 'flat';
// 2) qapı + siyirmə, çoxbölməli, hündür və asma şkaflar; şaquli profil
const mk = o => E.normCabinet(Object.assign({ W: 900, H: 720, D: 550, plinth: { type: 'legs', h: 100 }, drawerType: 'facade', doors: { type: 'hinged' }, sections: [{ mode: 'auto', drawers: 1, shelves: 1, doors: 2 }] }, o), S);
[['üstdə siyirmə', mk({})], ['iki bölmə', mk({ W: 1200, H: 820, sections: [{ drawers: 3, shelves: 0, doors: 0 }, { drawers: 0, shelves: 2, doors: 1 }] })], ['dar', mk({ W: 300, sections: [{ drawers: 0, shelves: 1, doors: 1 }] })]].forEach(([t, c]) => {
  const g = E.golaSet(JSON.parse(JSON.stringify(c)), S, { G: 30, fin: 'black' }), b = check(g, t), b0 = E.build(c, S); ok(g.gola === 30 && b.golaP.length, t + ': profil yoxdur');
  const sum = q => q.parts.filter(p => p.group === 'door').reduce((s, p) => s + p.box.sy, 0); if (b0.parts.some(p => p.group === 'door')) ok(sum(b) < sum(b0), t + ': qapı qısalmayıb'); });
for (const W of [450, 600, 900, 1200, 1800]) for (const secs of [1, 2, 3]) for (const dr of [0, 2]) for (const H of [2000, 2400]) {
  const c = mk({ W, H, D: 600, drawerType: 'internal', sections: Array.from({ length: secs }, () => ({ mode: 'auto', drawers: dr, shelves: 3, doors: W / secs > 600 ? 2 : 1 })) }); if (W / secs < 250) continue;
  const g = E.golaSet(JSON.parse(JSON.stringify(c)), S, { G: 30 }), tag = 'hündür ' + W + '/' + secs + ' dr' + dr; ok(g.gv === 30, tag + ': şaquli seçilmədi'); const b = check(g, tag), b0 = E.build(c, S), w = q => q.parts.filter(p => p.group === 'door').reduce((s, p) => s + p.box.sx, 0);
  const d = b0.doorsInfo.length, exp = b.golaP.reduce((s, q) => s + 30, 0); ok(Math.abs(w(b0) - w(b) - exp) < 0.6, tag + ': qapılar ' + (w(b0) - w(b)) + ' mm daralıb, gözlənilən ' + exp + ' (' + d + ' qapı)');
  ok(b.parts.filter(p => p.group === 'door').every(p => p.box.sx > 100), tag + ': qapı çox dardır'); }
{ const c = mk({ W: 800, H: 720, D: 350, elev: 1500, plinth: { type: 'none', h: 0 }, sections: [{ drawers: 0, shelves: 1, doors: 2 }] }), g = E.golaSet(c, S, { G: 30 }); ok(g.golaU === 30, 'asma: altdan profil seçilmədi'); check(g, 'asma'); }
// 3) kəsim söndürüləndə korpus əvvəlki kimi
{ const S2 = E.normSettings({ gola: { cut: false } }), c = mk({ gola: 30, handle: { id: 'gola' } }), b = E.build(c, S2); ok(!b.parts.some(p => p.ops && (p.ops.notches || p.ops.rcuts)), 'kəsik söndürülüb, amma kəsilib'); }
// 4) mətbəxlər: düz, L, U; künc növləri; üst modulda gola
let kits = 0;
[[3600, 3000, 'line', [0]], [3600, 3000, 'L', [0, 1]], [3800, 3200, 'L', [0, 3]], [4200, 3200, 'U', [0, 1, 2]], [5600, 3000, 'line', [0]]].forEach(([A, B, shape, walls]) => ['L', 'diag', 'blind'].forEach(cornerT => ['push', 'gola', 'drop'].forEach(up => [2, 3].forEach(drN => {
  const tag = shape + ' ' + A + ' ' + cornerT + ' üst ' + up + ' ' + drN; const r = E.kitchenApply(E.normProject({ cabinets: [], plan: E.kitchenRoom(A, B, 2700) }, S), S, { shape, walls, cornerT, cornerUp: cornerT, drN, gola: { on: true, G: 30, up, col: 'black' } }); if (r.ok === false) return; kits++;
  const p = E.normProject(r.project, S); p.cabinets.forEach(c => check(c, tag + ' ' + c.krole, !!c.appl));
  const cut = E.cutList(p, S), g = cut.gola; ok(g && g.rows.length, tag + ': profil siyahısı yoxdur'); if (!g) return;
  ok(g.rows.every(q => q.len <= G.bar + 60 && q.len > 20), tag + ': hissə uzunluğu ' + g.rows.map(q => q.len));
  ok(g.nests.every(q => q.bars.every(x => x.used <= G.bar + 0.1)), tag + ': profil planı daşır');
  const hwm = (cut.hw.golaL + cut.hw.golaC + cut.hw.golaU) * 1000; ok(Math.abs(g.total - hwm) < 0.06 * hwm + 40, tag + ': profil cəmi ' + g.total + ' ≠ ' + Math.round(hwm));
  if (shape !== 'line' && cornerT === 'L') ok(g.acc.inC >= walls.length - 1, tag + ': iç künc birləşdirici ' + g.acc.inC);
  // alt sıra bir parça olur: L hissələrin sayı modul sayından az
  const low = p.cabinets.filter(c => c.gola).length; if (low > 2) ok(g.rows.filter(q => q.t === 'L').reduce((s, q) => s + q.qty, 0) < low, tag + ': L profil modul-modul qalıb');
}))));
ok(kits > 40, 'mətbəx az quruldu: ' + kits);
// 5) düzülüş: 4100-lük profil
{ const b = E.barNest([{ len: 2000 }, { len: 2000 }, { len: 1500 }, { len: 1500 }, { len: 1000 }], 4100, 4); ok(b.length === 2 && b.every(x => x.used <= 4100), 'barNest: ' + b.map(x => x.used)); }
console.log('gola: ' + (bad ? bad + ' problem' : 'problem yoxdur') + ' (' + n + ' yoxlama, ' + kits + ' mətbəx)'); process.exit(bad ? 1 : 0);
