// Həndəsi audit: minlərlə təsadüfi şkafda detalların ölçü, yer və bir-birinə girməsini yoxlayır.
// İstifadə: node tools/audit.js [say]
const E = require('../www/js/engine.js');
const N = +process.argv[2] || 3000;
let seed = 12345; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const pick = a => a[Math.floor(rnd() * a.length)];
const S = E.normSettings({});
const kinds = Object.keys(E.PRESETS).filter(k => !E.PRESETS[k].free);
const issues = {};
const note = (cat, msg, cfg) => { const b = issues[cat] = issues[cat] || { n: 0, ex: [] }; b.n++; if (b.ex.length < 4) b.ex.push(msg + '  ⟵ ' + JSON.stringify(cfg)); };
const EPS = 0.6;

function randCab() {
  const kind = pick(kinds), c = E.newCabinet(kind, S);
  const cfg = { kind };
  if (!E.PRESETS[kind].kitchen) {
    c.W = pick([400, 600, 800, 900, 1200, 1600, 2000, 2400]); c.H = pick([700, 900, 1800, 2100, 2400, 2700]); c.D = pick([350, 450, 580, 600, 650]);
  }
  c.top = pick(['between', 'over', 'rails']); c.bottom = pick(['between', 'under']);
  c.plinth = Object.assign({}, c.plinth, { type: pick(['panel', 'legs', 'none']), h: pick([0, 60, 100, 150]) });
  c.backType = pick(['dvp', 'ldsp', 'none']); c.backMount = pick(['nail', 'groove']);
  if (c.H >= 1500 && rnd() < 0.5) { c.antresol = pick([350, 450, 500, 600]); c.antMode = pick(['shared', 'box']); c.ltop = pick(['between', 'over', 'rails']); c.abot = pick(['between', 'under', 'rails']); } else c.antresol = 0;
  const o = ['over', 'in']; if (rnd() < 0.4) c.fit = { l: pick(o), r: pick(o), t: pick(o), b: pick(o), m: pick(o) };
  if (rnd() < 0.3 && c.doors.type !== 'sliding') c.doors = Object.assign({}, c.doors, { type: pick(['hinged', 'none']) });
  c.drawerType = pick(['internal', 'facade']);
  const n = Math.max(1, Math.min(4, Math.round(c.W / 600)));
  if (rnd() < 0.5) c.sections = Array.from({ length: n }, () => ({ shelves: pick([0, 1, 2, 3]), drawers: pick([0, 0, 1, 2, 3]), rod: rnd() < 0.3, doors: pick([0, 1, 2]) }));
  Object.assign(cfg, { W: c.W, H: c.H, D: c.D, top: c.top, bottom: c.bottom, pl: c.plinth.type + c.plinth.h, back: c.backType + '/' + c.backMount, ant: c.antresol ? c.antresol + c.antMode + '/' + c.ltop + '/' + c.abot : 0, fit: c.fit, doors: c.doors.type, dr: c.drawerType, secs: (c.sections || []).map(s => [s.shelves, s.drawers, s.doors].join(',')) });
  return { c: E.normCabinet(c, S), cfg };
}
const tOf = (b, p) => { const m = p.matId ? E.matById(S, p.matId) : b.mats[p.mat] || b.mats.body; return m.t; };
const ov = (a, b) => Math.min(a.x + a.sx, b.x + b.sx) - Math.max(a.x, b.x) > EPS && Math.min(a.y + a.sy, b.y + b.sy) - Math.max(a.y, b.y) > EPS && Math.min(a.z + a.sz, b.z + b.sz) - Math.max(a.z, b.z) > EPS;

for (let i = 0; i < N; i++) {
  const { c, cfg } = randCab();
  let b; try { b = E.build(c, S); } catch (e) { note('build xətası', e.message, cfg); continue; }
  if (b.isCorner) continue;
  const parts = b.parts.filter(p => p.box && p.rot === undefined);
  // A. kəsim ölçüsü ilə 3D qutunun ölçüsü uyğundurmu
  parts.forEach(p => {
    if (p.noCut || p.kupe || p.leg || p.free) return;
    const t = tOf(b, p), bx = [p.box.sx, p.box.sy, p.box.sz].sort((a, z) => a - z), pt = [p.L, p.Wd, t].sort((a, z) => a - z);
    if (bx.some((v, k) => Math.abs(v - pt[k]) > 1.01)) note('ölçü ≠ 3D', p.name + ' kəsim ' + p.L + '×' + p.Wd + '×' + t + ' / qutu ' + p.box.sx + '×' + p.box.sy + '×' + p.box.sz, cfg);
    if (!(p.L > 0 && p.Wd > 0)) note('sıfır/mənfi ölçü', p.name + ' ' + p.L + '×' + p.Wd, cfg);
  });
  // B. korpus detalları ümumi ölçüdən kənara çıxırmı; üst səviyyə H-ə çatırmı
  const carc = parts.filter(p => !/door|drawer|trim/.test(p.group || '') && !p.kupe && !/Siyirmə|Arxa divar|DVP/.test(p.name));
  const topY = Math.max(...carc.map(p => p.box.y + p.box.sy));
  if (Math.abs(topY - b.H) > 0.6) note('korpusun üstü H deyil', 'üst ' + topY + ' ≠ H ' + b.H, cfg);
  carc.forEach(p => { if (p.box.x < -0.6 || p.box.x + p.box.sx > b.W + 0.6) note('enə sığmır', p.name + ' x ' + p.box.x + '..' + (p.box.x + p.box.sx) + ' W ' + b.W, cfg);
    if (p.box.y < -0.6 || p.box.y + p.box.sy > b.H + 0.6) note('hündürlüyə sığmır', p.name + ' y ' + p.box.y + '..' + (p.box.y + p.box.sy), cfg); });
  // C. detallar bir-birinə girirmi (fasadlar daxil)
  const solid = parts.filter(p => !p.kupe && !p.noCut);
  for (let a = 0; a < solid.length; a++) for (let z = a + 1; z < solid.length; z++) {
    const p = solid[a], q = solid[z];
    if (p.ops && (p.ops.notches || p.ops.cuts) || q.ops && (q.ops.notches || q.ops.cuts)) continue;
    if (/kanala/.test(p.name + q.name)) { const g = S.groove; const ox = Math.min(p.box.x + p.box.sx, q.box.x + q.box.sx) - Math.max(p.box.x, q.box.x), oy = Math.min(p.box.y + p.box.sy, q.box.y + q.box.sy) - Math.max(p.box.y, q.box.y); if (Math.min(ox, oy) <= g.d - g.gap + 0.6) continue; }
    if (ov(p.box, q.box)) note('detallar üst-üstə', p.name + ' ↔ ' + q.name + ' ' + JSON.stringify(p.box) + ' ' + JSON.stringify(q.box), cfg);
  }
  // D. qapılar: aralarındakı boşluq və enə uyğunluq
  const doors = parts.filter(p => p.group === 'door').sort((a, z) => a.box.x - z.box.x || a.box.y - z.box.y);
  doors.forEach(d => { if (d.box.x < -0.6 || d.box.x + d.box.sx > b.W + 0.6) note('qapı enə sığmır', d.name + ' x ' + d.box.x + '+' + d.box.sx, cfg); if (d.box.y + d.box.sy > b.H + 0.6 || d.box.y < b.Y0 - 0.6) note('qapı hündürlüyə sığmır', d.name + ' y ' + d.box.y + '+' + d.box.sy + ' H ' + b.H + ' Y0 ' + b.Y0, cfg); });
  // E. antresol hündürlüyü yazılan ölçüyə uyğunmu
  if (c.antresol > 0 && b.antY !== null && b.antY !== undefined) {
    const ant = parts.find(p => /^ant:/.test(p.key || '')); if (ant && Math.abs(b.H - ant.box.y - c.antresol) > 0.6) note('antresol hündürlüyü', 'H−antresolAltı ' + (b.H - ant.box.y) + ' ≠ ' + c.antresol, cfg);
  }
  if (b.antBox) { const ab = parts.find(p => p.key === 'abot' || p.key === 'arail:f'); if (ab && Math.abs(b.H - ab.box.y - c.antresol) > 0.6) note('antresol qutusu hündürlüyü', (b.H - ab.box.y) + ' ≠ ' + c.antresol, cfg); }
  // F. rəf və siyirmələr bölmənin içindədirmi
  parts.filter(p => p.sec !== undefined && /Rəf|Siyirmə yanı|Siyirmə ön/.test(p.name)).forEach(p => {
    const sc = b.secs[p.sec]; if (!sc) return;
    if (p.box.x < sc.x0 - 0.6 || p.box.x + p.box.sx > sc.x1 + 0.6) note('bölmədən çıxır', p.name + ' x ' + p.box.x + '..' + (p.box.x + p.box.sx) + ' bölmə ' + sc.x0 + '..' + sc.x1, cfg);
    if (p.box.z < -0.6 || p.box.z + p.box.sz > b.D + 0.6) note('dərinlikdən çıxır', p.name + ' z ' + p.box.z + '+' + p.box.sz + ' D ' + b.D, cfg);
  });
  // G. ümumi dərinlik
  const zMax = Math.max(...parts.filter(p => !p.kupe).map(p => p.box.z + p.box.sz)), zMin = Math.min(...parts.map(p => p.box.z));
  const wantD = b.Dtot, sideOff = Math.max(0, (c.fit && c.fit.l === 'in' ? c.sideOff.l : 0), (c.fit && c.fit.r === 'in' ? c.sideOff.r : 0));
  if (Math.abs(zMax - zMin - wantD) > 1 && !(sideOff > 0) && !b.isKupe && !((b.kombi || []).length && !b.parts.some(p => /Arxa divar/.test(p.name))) && b.parts.some(p => p.group === 'door' || p.group === 'drawer')) note('ümumi dərinlik', 'detallarla ' + (zMax - zMin) + ' ≠ Dtot ' + wantD, cfg);
  // I. hər üfüqi korpus detalının iki ucu dayağa söykənirmi (yan, arakəsmə) və hər şaquli detalın altı-üstü
  const isV = p => p.box.sx < p.box.sy && p.box.sx < p.box.sz, isH = p => p.box.sy < p.box.sx && p.box.sy < p.box.sz;
  const near = (a2, b2) => Math.abs(a2 - b2) <= 0.6, yOv = (p, q) => Math.min(p.box.y + p.box.sy, q.box.y + q.box.sy) - Math.max(p.box.y, q.box.y) > -0.6;
  const verts = carc.filter(isV), hors = carc.filter(p => isH(p) && !/Sokol|plinth/.test(p.name + (p.key || '')));
  hors.forEach(p => {
    if (/Siyirmə|Planka \(arxa|Bərkitmə/.test(p.name)) return;
    ['L', 'R'].forEach(end => {
      const ex = end === 'L' ? p.box.x : p.box.x + p.box.sx;
      if (end === 'L' && ex < 0.6 || end === 'R' && ex > b.W - 0.6) { // kənarda: panelin özü yanın üstündə/altındadır
        const sup = verts.some(v => (end === 'L' ? v.box.x < 0.6 : v.box.x + v.box.sx > b.W - 0.6) && (near(v.box.y + v.box.sy, p.box.y) || near(v.box.y, p.box.y + p.box.sy)));
        if (!sup) note('dayaqsız panel ucu', p.name + ' (' + end + ' kənar) y ' + p.box.y, cfg);
        return;
      }
      const sup = verts.some(v => (end === 'L' ? near(v.box.x + v.box.sx, ex) : near(v.box.x, ex)) && v.box.y - 0.6 <= p.box.y && v.box.y + v.box.sy + 0.6 >= p.box.y + p.box.sy);
      if (!sup) note('dayaqsız panel ucu', p.name + ' ' + end + ' ucu x=' + ex + ' y=' + p.box.y + '..' + (p.box.y + p.box.sy), cfg);
    });
  });
  verts.forEach(v => {
    if (/Siyirmə/.test(v.name)) return;
    const topOk = hors.some(h => h.box.x - 0.6 <= v.box.x + v.box.sx && h.box.x + h.box.sx + 0.6 >= v.box.x && (near(h.box.y, v.box.y + v.box.sy) || (h.box.y < v.box.y + v.box.sy && h.box.y + h.box.sy >= v.box.y + v.box.sy - 0.6))) || near(v.box.y + v.box.sy, b.H);
    const botOk = hors.some(h => h.box.x - 0.6 <= v.box.x + v.box.sx && h.box.x + h.box.sx + 0.6 >= v.box.x && (near(h.box.y + h.box.sy, v.box.y) || (h.box.y <= v.box.y + 0.6 && h.box.y + h.box.sy > v.box.y))) || v.box.y <= b.Y0 + 0.6 || v.box.y < 0.6;
    if (!topOk) note('şaquli detalın üstü boşdadır', v.name + ' üstü y=' + (v.box.y + v.box.sy), cfg);
    if (!botOk) note('şaquli detalın altı boşdadır', v.name + ' altı y=' + v.box.y, cfg);
  });
  // J. fasadlar: kənarlar və aralarındakı boşluq
  const fr = parts.filter(p => (p.group === 'door' || p.group === 'drawer') && p.mat === 'facade');
  for (let a2 = 0; a2 < fr.length; a2++) for (let z2 = a2 + 1; z2 < fr.length; z2++) {
    const p = fr[a2], q = fr[z2], gx = Math.max(q.box.x - (p.box.x + p.box.sx), p.box.x - (q.box.x + q.box.sx)), gy = Math.max(q.box.y - (p.box.y + p.box.sy), p.box.y - (q.box.y + q.box.sy));
    const xo = gx < 0, yo = gy < 0;
    if (xo && yo) continue; // üst-üstəlik C-də tutulur
    if (yo && gx >= 0 && gx < S.doorGap - 0.6) note('fasadlar arası boşluq az', p.name + ' ↔ ' + q.name + ' ' + gx.toFixed(1) + ' mm', cfg);
    if (xo && gy >= 0 && gy < S.doorGap - 0.6) note('fasadlar arası boşluq az', p.name + ' ↔ ' + q.name + ' şaquli ' + gy.toFixed(1) + ' mm', cfg);
  }
  // K. petlə sayı qapı hündürlüyünə uyğun
  fr.filter(p => p.group === 'door' && p.ops && p.ops.hinges).forEach(p => { const h = p.box.sy, n = p.ops.hinges.pos.length, need = h <= 900 ? 2 : h <= 1600 ? 3 : h <= 2000 ? 4 : 5; if (n < need) note('petlə azdır', p.name + ' h ' + h + ' petlə ' + n + ' (lazım ' + need + ')', cfg); });
  // L. öndə görünən kənar kromkalanıbmı (qapısız şkafda xüsusilə)
  carc.forEach(p => { if (/Arxa|DVP|Sokol|Planka|planka|dayaq|Bərkitmə/.test(p.name) || !p.edges) return;
    let ax; try { ax = E.partAxes(p); } catch (e) { return; }
    if (ax.vAx !== 'z') return;
    const front = p.box.z + p.box.sz; if (front < b.D - 40) return;
    if (!(p.edges[0] > 0)) note('ön kənar kromkasız', p.name + ' (ön kənarı z=' + front + ')', cfg); });
  // H. kəsim siyahısı detal sayı
  try { const cut = E.cutList({ cabinets: [c] }, S); const q = cut.groups.reduce((a, g) => a + g.rows.reduce((s2, r) => s2 + r.qty, 0), 0), want = b.parts.filter(p => !p.noCut && !p.kupe && !p.leg).length;
    if (q !== want) note('kəsim siyahısı sayı', q + ' ≠ ' + want, cfg); } catch (e) { note('kəsim xətası', e.message, cfg); }
}
// Künc modulları
const ck = Object.keys(E.PRESETS).filter(k => E.isCornerKind && E.isCornerKind(k));
for (let i = 0; i < Math.min(N, 1500); i++) {
  const kind = pick(ck); if (!kind) break; const c = E.newCabinet(kind, S);
  if (c.corner) { c.corner.W2 = pick([600, 800, 900, 1000, 1200]); }
  c.W = pick([800, 900, 1000, 1200]); c.top = pick(['between', 'over', 'rails']); c.plinth = Object.assign({}, c.plinth, { type: pick(['panel', 'legs', 'none']), h: pick([0, 100, 150]) });
  const cfg = { kind, W: c.W, W2: c.corner && c.corner.W2, top: c.top, pl: c.plinth.type + c.plinth.h };
  let b; try { b = E.build(E.normCabinet(c, S), S); } catch (e) { note('künc: build xətası', e.message, cfg); continue; }
  b.parts.forEach(p => { if (!(p.L > 0 && p.Wd > 0)) note('künc: sıfır ölçü', p.name + ' ' + p.L + '×' + p.Wd, cfg); });
  const bp = b.parts.filter(p => p.box && p.rot === undefined && !p.noCut);
  for (let a = 0; a < bp.length; a++) for (let z = a + 1; z < bp.length; z++) if (ov(bp[a].box, bp[z].box)) note('künc: detallar üst-üstə', bp[a].name + ' ↔ ' + bp[z].name, cfg);
  try { E.cutList({ cabinets: [c] }, S); E.frontPrims(b, {}); } catch (e) { note('künc: kəsim/çertyoj xətası', e.message, cfg); }
}
// Listə yerləşdirmə: hər detal yerləşibmi, listdən çıxmırmı, üst-üstə düşmürmü
for (let it = 0; it < Math.min(N / 10, 400); it++) {
  const cabs = []; for (let i = 0; i < 1 + it % 5; i++) cabs.push(randCab().c);
  if (it % 3 === 0) { const c = E.newCabinet(pick(ck), S); c.W = pick([1200, 1800, 2400]); c.H = pick([2100, 2400, 2700]); cabs.push(E.normCabinet(c, S)); }
  const cut = E.cutList({ cabinets: cabs }, S), ns = E.nestAll(cut, S);
  cut.groups.forEach((g, gi) => { const Nn = ns[gi], M = g.mat; if (!Nn) return;
    const want = g.rows.reduce((a, r) => a + r.qty, 0), placed = Nn.sheets.reduce((a, sh) => a + sh.placed.length, 0);
    if ((Nn.over || []).length) note('listə sığmayan detal', M.name + ': ' + Nn.over.map(o => (o.name || '') + ' ' + (o.w || o.cL) + '×' + (o.h || o.cW)).join(', '), cabs.map(c => c.kind + ' ' + c.W + '×' + c.H));
    if (placed + (Nn.over || []).length !== want) note('yerləşdirmə sayı', M.name + ' ' + placed + ' ≠ ' + want, {});
    Nn.sheets.forEach(sh => sh.placed.forEach((a, i) => { if (a.x < -0.01 || a.y < -0.01 || a.x + a.w > M.L + 0.01 || a.y + a.h > M.W + 0.01) note('listdən çıxır', M.name + JSON.stringify(a), {});
      sh.placed.slice(i + 1).forEach(q => { if (a.x < q.x + q.w - 0.01 && q.x < a.x + a.w - 0.01 && a.y < q.y + q.h - 0.01 && q.y < a.y + a.h - 0.01) note('listdə üst-üstə', M.name, {}); }); }));
  });
}
// Yazı masaları: ölçü, üst səviyyəsi, toqquşma, dayaq, boru ucları, siyirmə furniturası, sol/sağ güzgü
// kəsik X: 2 xətt — bütöv diaqonal + mərkəzə qədər yarım; yuxarı küncün biri boş; çevriləndə güzgü
{ const chk = (w, h, fl) => { const B = E.braceBars('xcut', w, h, 1, fl), L = q => Math.hypot(q[2] - q[0], q[3] - q[1]), dg = Math.hypot(w, h), cfg = { xcut: [w, h, fl] };
    if (B.length !== 2 || Math.abs(L(B[0]) - dg) > 0.01 || Math.abs(L(B[1]) - dg / 2) > 0.01) note('bərkitmə: kəsik X xətləri səhvdir', JSON.stringify(B), cfg);
    const ends = B.flatMap(q => [[q[0], q[1]], [q[2], q[3]]]), corner = (x, y) => ends.some(e => Math.abs(e[0] - x) < 0.01 && Math.abs(e[1] - y) < 0.01);
    const topFree = [-w / 2, w / 2].filter(x => !corner(x, h / 2)), botFree = [-w / 2, w / 2].filter(x => !corner(x, -h / 2));
    if (topFree.length !== 1 || botFree.length || !corner(0, 0)) note('bərkitmə: kəsik X-in boş küncü yuxarıda deyil', JSON.stringify(B), cfg);
    return topFree[0]; };
  [[400, 300], [250, 900], [1000, 120]].forEach(([w, h]) => { if (chk(w, h, false) !== -chk(w, h, true)) note('bərkitmə: kəsik X çevrilmir', '', { w, h }); }); }
function deskAudit(c, b, gen, v, cfg) {
  const wood = b.parts.filter(p => !p.metal && !p.leg && p.box), met = b.parts.filter(p => p.metal && !p.metal.brace), braces = b.parts.filter(p => p.metal && p.metal.brace);
  const isL = v === 'lamL' || v === 'mL', Wexp = isL ? Math.max(gen.W, gen.D + 400) : gen.W, Dexp = isL ? Math.max(Math.min(3000, Math.max(600, gen.L2)), gen.D + 300) : gen.D;
  const Hexp = v === 'lamHut' ? E.deskHutGeo(c.gen).ht : ['lamTop', 'lamTower', 'mTop'].includes(v) ? Math.max(Math.min(2600, Math.max(900, gen.ht)), gen.H + 300) : gen.H;
  // üstdən keçən ayaq: dirəklər üstün önündə/arxasında, üst profil masanın üstündə
  let Dx = Dexp, Hx = Hexp; if (v === 'mHyb2') { const pr = E.METAL_BY[gen.prof] || E.METAL_BY['40x20'], f0 = E.METAL_BY[gen.fprof] || pr, fr = f0.a <= Math.min(pr.a, pr.b) ? f0 : pr; Dx = gen.D + 2 * pr.b; Hx = gen.H + fr.b;
    if (!met.some(m => /üstdən keçən/.test(m.name) && Math.abs(m.box.y - gen.H) <= 0.6)) note('masa: üstdən keçən profil yoxdur', '', cfg); }
  if (Math.abs(b.W - Wexp) > 1 || Math.abs(b.D - Dx) > 1 || Math.abs(b.H - Hx) > 1) note('masa: ölçü', Math.round(b.W) + '×' + Math.round(b.H) + '×' + Math.round(b.D) + ' ≠ ' + Wexp + '×' + Hx + '×' + Dx, cfg);
  const tops = wood.filter(w => /^Üst( \(|$)/.test(w.name));
  if (!tops.length) note('masa: üst yoxdur', '', cfg);
  tops.forEach(w => { if (Math.abs(w.box.y + w.box.sy - gen.H) > 0.6) note('masa: üst H-da deyil', w.name + ' ' + (w.box.y + w.box.sy), cfg); });
  // taxta-taxta, metal-taxta, metal-metal (bərkitmə xaric) toqquşma
  for (let i = 0; i < wood.length; i++) for (let j = i + 1; j < wood.length; j++) if (ov(wood[i].box, wood[j].box)) note('masa: taxta üst-üstə', wood[i].name + ' ↔ ' + wood[j].name, cfg);
  wood.forEach(w => met.concat(braces).forEach(m => { if (ov(w.box, m.box)) note('masa: metal taxtadan keçir', m.name + ' ↔ ' + w.name, cfg); }));
  for (let i = 0; i < met.length; i++) for (let j = i + 1; j < met.length; j++) if (ov(met[i].box, met[j].box)) note('masa: metal üst-üstə', met[i].name + ' ↔ ' + met[j].name, cfg);
  // üfüqi taxta: altdan söykənir və ya iki şaquli panelin arasındadır (siyirmə hissələri relsdədir)
  const vert = wood.filter(q => q.box.sy > q.box.sx || q.box.sy > q.box.sz);
  wood.filter(w => w.box.sy < w.box.sx && w.box.sy < w.box.sz && !/^Siyirmə/.test(w.name)).forEach(w => {
    const below = b.parts.some(q => q !== w && q.box && Math.abs(q.box.y + q.box.sy - w.box.y) <= 0.6 && Math.min(q.box.x + q.box.sx, w.box.x + w.box.sx) - Math.max(q.box.x, w.box.x) > 0.5 && Math.min(q.box.z + q.box.sz, w.box.z + w.box.sz) - Math.max(q.box.z, w.box.z) > 0.5);
    const at = x0 => vert.some(q => (Math.abs(q.box.x + q.box.sx - x0) <= 0.6 || Math.abs(q.box.x - x0) <= 0.6) && Math.min(q.box.y + q.box.sy, w.box.y + w.box.sy) - Math.max(q.box.y, w.box.y) > 0.5 && Math.min(q.box.z + q.box.sz, w.box.z + w.box.sz) - Math.max(q.box.z, w.box.z) > 0.5);
    if (!below && !(at(w.box.x) && at(w.box.x + w.box.sx))) note('masa: panel havadadır', w.name + ' y=' + w.box.y, cfg); });
  // şaquli metal: döşəmədədir və ya nəyinsə üstündə dayanır
  met.filter(m => m.metal.axis === 'y').forEach(m => { if (m.box.y <= 0.6) return;
    const on = b.parts.some(q => q !== m && q.box && Math.abs(q.box.y + q.box.sy - m.box.y) <= 0.6 && Math.min(q.box.x + q.box.sx, m.box.x + m.box.sx) - Math.max(q.box.x, m.box.x) > 0.5 && Math.min(q.box.z + q.box.sz, m.box.z + m.box.sz) - Math.max(q.box.z, m.box.z) > 0.5);
    if (!on) note('masa: dirək havadadır', m.name + ' y=' + m.box.y, cfg); });
  // üfüqi boru ucları dirəyə/boruya/taxtaya dirənir
  met.filter(m => m.metal.axis !== 'y').forEach(m => {
    const ax = m.metal.axis === 'x' ? 'x' : 'z', sz = 's' + ax, e0 = m.box[ax], e1 = m.box[ax] + m.box[sz], o2 = ax === 'x' ? 'z' : 'x';
    const touch = e => met.concat(wood, braces).some(q => q !== m && Math.abs((e === e0 ? q.box[ax] + q.box[sz] : q.box[ax]) - e) <= 0.6 && Math.min(q.box.y + q.box.sy, m.box.y + m.box.sy) - Math.max(q.box.y, m.box.y) > 0.4 && Math.min(q.box[o2] + q.box['s' + o2], m.box[o2] + m.box['s' + o2]) - Math.max(q.box[o2], m.box[o2]) > 0.4);
    const floor = m.box.y <= 0.6 && (m.metal.floor || 0) > 0, onBrace = braces.some(q => Math.abs(q.box.y + q.box.sy - m.box.y) <= 0.6 && Math.min(q.box.x + q.box.sx, m.box.x + m.box.sx) - Math.max(q.box.x, m.box.x) > 0.4 && Math.min(q.box.z + q.box.sz, m.box.z + m.box.sz) - Math.max(q.box.z, m.box.z) > 0.4);
    if (!(touch(e0) && touch(e1)) && !floor && !onBrace) note('masa: boru ucu boşdadır', m.name, cfg); });
  // bərkitmə (maili / X ayaq) xətləri öz düzbucaqlısında
  braces.forEach(p => { const L0 = p.free.loop, w = L0[1][0] - L0[0][0], h = L0[2][1] - L0[1][1]; p.free.bars.forEach(q => { if ([q[0], q[2]].some(u => Math.abs(u) > w / 2 + 0.5) || [q[1], q[3]].some(v2 => Math.abs(v2) > h / 2 + 0.5)) note('masa: ayaq xətti çərçivədən çıxır', p.name, cfg); }); });
  // siyirmələr: fasad sayı = rels cütü = tutacaq; hər siyirmə qutusu tumbanın içində
  const fronts = c.panels.filter(q => q.hw === 'drawer'), sl = Object.values(b.hw.slides || {}).reduce((a, x) => a + x, 0);
  if (fronts.length !== sl) note('masa: rels sayı', sl + ' ≠ ' + fronts.length, cfg);
  const nh = fronts.length + c.panels.filter(q => q.hw === 'door').length;
  if (nh && b.hw.handles !== nh) note('masa: tutacaq sayı', b.hw.handles + ' ≠ ' + nh, cfg);
  const peds = ['lamPed', 'mPed', 'mHyb', 'mHyb2'].includes(v) ? 1 : v === 'lamPed2' ? 2 : 0;
  if (peds && !fronts.length) note('masa: tumbada siyirmə yoxdur', '', cfg);
  wood.filter(w => w.name === 'Siyirmə dibi').forEach(w => { const sides = wood.filter(q => q.name === 'Tumba yanı');
    const inside = sides.some(L => sides.some(R => L !== R && L.box.x + L.box.sx <= w.box.x + 0.6 && R.box.x >= w.box.x + w.box.sx - 0.6 && R.box.x - L.box.x < 800));
    if (!inside) note('masa: siyirmə tumbadan kənardadır', w.name + ' x=' + Math.round(w.box.x), cfg); });
  // kəsim: hər taxta detal kəsim siyahısında; hesabda rels
  { const cut = E.cutList({ cabinets: [c] }, S), want = wood.length, got = cut.groups.reduce((a, g2) => a + g2.rows.reduce((x, r) => x + r.qty, 0), 0);
    if (b.parts.filter(p => !p.noCut).length !== got) note('masa: kəsim sayı', got + ' ≠ ' + b.parts.filter(p => !p.noCut).length, cfg);
    const co = E.costing({ cabinets: [c] }, S, cut, E.nestAll(cut, S)), rl = co.hwl.find(l => /^Şarikli rels/.test(l.name));
    if (fronts.length && (!rl || rl.q !== fronts.length)) note('masa: hesabda rels', (rl ? rl.q : 0) + ' ≠ ' + fronts.length, cfg);
    if (E.DESK_METAL.includes(v) && !co.metl.length) note('masa: metal hesabı yoxdur', '', cfg);
    if (!E.DESK_METAL.includes(v) && co.metl.length) note('masa: laminat masada metal var', '', cfg); }
  // diz boşluğu: 600-dən azdırsa xəbərdarlıq olmalı
  if (E.deskKnee(gen) < 600 && !b.warn.some(w => /Diz üçün boşluq/.test(w))) note('masa: diz boşluğu xəbərdarlığı yoxdur', Math.round(E.deskKnee(gen)), cfg);
  // UI düymələri xam dəyər yazır (mod: 0/1, rəqəm mətn kimi) — normallaşdırmadan əvvəl də eyni panellər qurulmalı
  { const raw = Object.assign({}, gen, { mod: gen.mod ? 1 : 0, nd: String(gen.nd), tw: String(gen.tw), n: String(gen.n), L2: String(gen.L2), ht: String(gen.ht) }), sigP = P => P.map(q => [q.name, Math.round(q.w), Math.round(q.h), Math.round(q.x), Math.round(q.y), Math.round(q.z)].join(':')).join('|');
    if (sigP(E.genPanels(raw)) !== sigP(E.genPanels(c.gen))) note('masa: xam dəyərlə fərqli panellər', '', cfg); }
  // sol/sağ: güzgü əksi — eyni kəsim siyahısı, eyni ölçü
  if (E.DESK_SIDED.includes(v)) { const g2 = Object.assign({}, gen, { side: gen.side === 'L' ? 'R' : 'L' }), c2 = E.newCabinet(kindOf(gen.t), S); c2.gen = g2; c2.panels = E.genPanels(g2);
    const cc = E.normCabinet(c2, S), bb = E.build(cc, S), sig = x => E.cutList({ cabinets: [x] }, S).groups.map(g3 => g3.rows.map(r => r.name + r.L + 'x' + r.W + '*' + r.qty).sort().join(';')).join('|');
    if (sig(c) !== sig(cc) || Math.abs(bb.W - b.W) > 0.6 || Math.abs(bb.D - b.D) > 0.6) note('masa: sol/sağ güzgü uyğun deyil', '', cfg);
    const mirror = p => ({ x: b.W - p.box.x - p.box.sx, y: p.box.y, z: p.box.z });
    b.parts.filter(p => p.box && !p.hidden).forEach(p => { const m = mirror(p); if (!bb.parts.some(q => q.name === p.name && q.box && Math.abs(q.box.x - m.x) < 1 && Math.abs(q.box.y - m.y) < 1 && Math.abs(q.box.z - m.z) < 1)) note('masa: güzgüdə detal yerində deyil', p.name, cfg); }); }
}
const kindOf = t => ({ tv: 'tvstand', table: 'table', rec: 'reception', loft: 'loft', desk: 'deskLam' })[t];
// Parametrik nümunələr (TV stend, masa, resepşn, metal loft rəflər): hər variant və ölçüdə
for (let it = 0; it < Math.min(N / 5, 800); it++) {
  const t = process.env.AUDIT_GEN && E.GEN[process.env.AUDIT_GEN] ? process.env.AUDIT_GEN : pick(Object.keys(E.GEN)), G = E.GEN[t], v = pick(Object.keys(G.v));
  const gen = Object.assign({ t, v }, G.def, (G.vdef || {})[v] || {});
  gen.W = Math.round(gen.W * (0.6 + rnd() * 0.9)); gen.H = Math.round(gen.H * (0.7 + rnd() * 0.5)); gen.D = Math.round(gen.D * (0.7 + rnd() * 0.6));
  if (t === 'loft') { gen.n = 2 + Math.floor(rnd() * 6); gen.prof = pick(['20x20', '25x25', '30x30', '40x20', '40x40']); gen.fprof = pick(['10x10', '20x20', '25x25', '40x20', '60x30']);
    gen.bpat = pick(Object.keys(E.BRACE_PAT)); gen.spat = pick(Object.keys(E.BRACE_PAT)); gen.bmat = pick(['Ø6', 'Ø8', '20x4', '10x10']); gen.bsc = pick(['full', 'level']); gen.ssc = pick(['full', 'level']); gen.sfit = pick(['inside', 'notch']); gen.ws = pick([0, 0, 0.8, 1, 1.2, 2, 3]); gen.fin = pick(Object.keys(E.LEG_FIN).filter(k => E.LEG_FIN[k].metal)); gen.fr = { f: rnd() < 0.6, b: rnd() < 0.6, m: rnd() < 0.3, s: rnd() < 0.6 }; gen.cprof = pick(['', '', '20x20', '40x40', '10x10']); gen.fix = rnd() < 0.2 ? 'direct' : 'frame';
    if (rnd() < 0.5) { gen.gmode = 'custom'; gen.gaps = Array.from({ length: Math.floor(rnd() * 8) }, () => pick([0, 0, 120, 250, 300, 350, 400, 600])); gen.ch = pick([0, 0, 500, 700, 900]); } gen.cd = pick([0, 0, 200, 280, 350, 500]); gen.y0 = pick([0, 0, 0, 20, 40, 60, 150, 250, 400]);
    gen.cb = Array.from({ length: Math.floor(rnd() * 3) }, () => ({ f: pick(['back', 'front', 'left', 'right']), a: Math.floor(rnd() * 4), b: Math.floor(rnd() * 6), p: pick(['half', 'x']), ua: rnd() < 0.5 ? 0 : 1, ub: rnd() < 0.5 ? 0 : 1 })); gen.cover = rnd() < 0.5; gen.nb = 1 + Math.floor(rnd() * 4); gen.tk = pick(['none', 'front', 'perim']); }
  if (t === 'desk') { gen.side = pick(['L', 'R']); gen.nd = 1 + Math.floor(rnd() * 5); gen.tw = pick([300, 350, 400, 450, 500]); gen.L2 = Math.round(gen.D + 300 + rnd() * 1200); gen.ht = Math.round(gen.H + 300 + rnd() * 1000);
    gen.n = 1 + Math.floor(rnd() * 5); gen.mod = rnd() < 0.7; gen.tk = pick(['none', 'none', 'front', 'perim']); gen.prof = pick(['20x20', '25x25', '40x20', '40x40', '60x30']); gen.fprof = pick(['20x20', '40x20', '40x40', '60x30']); gen.ws = pick([0, 0, 1, 1.5, 2]); }
  // qapı/siyirmə fasadları: material (MDF) və «xonça» CNC naxışı — bütün nümunələrdə
  gen.dmat = pick(['', '', '', 'mdf-paint', 'mdf-membran', 'mdf-membran-ceviz', 'ldsp-walnut']); if (gen.dmat) E.ensureDecor(S, gen.dmat);
  if (rnd() < 0.45) { gen.dsty = 'xonca'; gen.dpat = pick(E.CNC.map(x => x.id)); gen.df = pick([0, 0, 40, 80, 150, 300]); gen.gold = rnd() < 0.5; }
  const kind = { tv: 'tvstand', table: 'table', rec: 'reception', loft: 'loft', desk: 'deskLam', slat: 'slatWall', hall: 'hallClassic', van: 'vanFloat', tru: 'truClassic', con: 'conMetal', wdk: 'wdkOframe', lib: 'libArch', lau: 'lauSideL', bed: 'bedClassic', wic: 'wicUClassic', shop: 'shopClothes' }[t];
  if (t === 'shop') { const C = () => Array.from({ length: 1 + Math.floor(rnd() * 5) }, () => ({ k: pick(Object.keys(E.SHOP_COL).filter(k => k !== 'cor')), w: pick([0, 0, 0, 400, 600, 900]) }));
    Object.assign(gen, { shp: pick(Object.keys(E.WIC_SHP)), RW: pick([2000, 4000, 6000, 9000]), RD: pick([2000, 3500, 5000, 7000]), H: pick([2200, 2400, 2800]), D: pick([300, 400, 550]), bk: C(), lf: C(), rt: C(), led: rnd() < 0.5, back: rnd() < 0.5, cnt: pick(Object.keys(E.SHOP_CNT)), cpos: pick(Object.keys(E.SHOP_CPOS)), isl: pick(Object.keys(E.SHOP_ISL)), ni: 1 + Math.floor(rnd() * 3), puf: rnd() < 0.5 });
    Object.assign(gen, E.shopNorm(gen, S, v)); }
  if (t === 'bed') { Object.assign(gen, { side: pick(Object.keys(E.BED_SIDE)), ty: pick(Object.keys(E.BED_TY)), mt: pick(Object.keys(E.BED_MT)), hb: pick(Object.keys(E.BED_HB)), hbW: pick(Object.keys(E.BED_HBW)), nn: pick([1, 2, 3, 4]),
    sh: rnd() < 0.4, led: rnd() < 0.4, bed: rnd() < 0.8, bw: pick([900, 1200, 1400, 1600, 1800, 2000]), nw: pick([300, 400, 450, 600, 800]), nh: pick([300, 450, 550, 700, 900]), nd: pick([250, 350, 400, 550]), pl: pick([0, 40, 100]), lh: pick([80, 150, 300]), bh: pick([150, 250, 400, 600]), hbH: pick([700, 1100, 1600, 2400]) });
    Object.assign(gen, E.bedNorm(gen, S, v)); }
  if (t === 'wic') { const C = () => Array.from({ length: 1 + Math.floor(rnd() * 4) }, () => ({ k: pick(['rod', 'rod2', 'trs', 'shelf', 'drw', 'shoe', 'mir']), w: pick([0, 0, 0, 400, 600, 800, 1100]) }));
    Object.assign(gen, { shp: pick(Object.keys(E.WIC_SHP)), RW: pick([1500, 2000, 2600, 3400, 4500]), RD: pick([1200, 1800, 2400, 3200]), H: pick([2200, 2600, 2800]), D: pick([350, 450, 550, 650]), pl: pick([0, 80, 100]), bk: C(), lf: C(), rt: C(), dr: pick(Object.keys(E.WIC_DR)), led: rnd() < 0.5, back: rnd() < 0.4, isl: pick(Object.keys(E.WIC_ISL)), iw: pick([800, 1200, 1800]), puf: rnd() < 0.5 });
    Object.assign(gen, E.wicNorm(gen, S, v)); }
  if (t === 'lau') { Object.assign(gen, { lay: pick(Object.keys(E.LAU_LAY)), pos: pick(['L', 'R']), bk: pick(Object.keys(E.LAU_BK)), sink: rnd() < 0.5, up: pick(Object.keys(E.LAU_UP)), dry: pick(Object.keys(E.LAU_DRY)), tall: pick(Object.keys(E.LAU_TALL)), tk: pick(Object.keys(E.LAU_TK)), cov: rnd() < 0.3, ph: pick([0, 0, 150, 300, 400]) });
    Object.assign(gen, E.lauNorm(gen, S, v)); }
  if (t === 'tru') { Object.assign(gen, { W: pick([700, 900, 1100, 1200, 1400, 1800]), D: pick([350, 400, 450, 550]), TH: pick([720, 750, 780]), mt: pick(Object.keys(E.TRU_MT)), ped: pick(Object.keys(E.TRU_PED)), pk: pick(Object.keys(E.TRU_PK)),
      pw: pick([300, 350, 400, 450]), nd: pick([1, 2, 3, 4, 5]), cd: rnd() < 0.5, cdh: pick([90, 120, 160]), tk: rnd() < 0.3, rad: rnd() < 0.3, H: pick([200, 300, 450]), lh: pick([120, 200, 300]), leg: pick(['taper', 'round', 'hairpin', 'cabriole']),
      mir: pick(Object.keys(E.TRU_MIR)), mm: pick(Object.keys(E.TRU_MM)), mw: pick([0, 0, 600, 900]), mh: pick([0, 0, 700]), bulb: rnd() < 0.4, mled: rnd() < 0.4, led: rnd() < 0.4, sup: pick(Object.keys(E.TRU_SUP)), sw2: pick([200, 300, 400]), sh2: pick([500, 800, 1100]),
      tc: pick(Object.keys(E.TRU_TC)), tk2: pick(Object.keys(E.TRU_TK)), tw: pick([350, 450, 600]), th2: pick([1600, 2000, 2400]), pouf: rnd() < 0.6 });
    Object.assign(gen, E.truNorm(gen, S, v)); }
  if (t === 'con') { Object.assign(gen, { mt: pick(Object.keys(E.CON_MT)), low: pick(Object.keys(E.CON_LOW)), pl: pick([0, 60, 100, 200]), sb: rnd() < 0.5, ns: pick([0, 0, 1, 2]), bx: pick(Object.keys(E.CON_BX)), bh: pick([120, 160, 300, 500]), bn: pick([1, 2, 3]), nd: pick([1, 2]), bk: pick(['none', 'full']), mir: pick(Object.keys(E.CON_MIR)), mled: rnd() < 0.4, led: rnd() < 0.4, pf: pick([0, 1, 2]) });
    Object.assign(gen, E.conNorm(gen, S, v)); }
  if (t === 'wdk') { Object.assign(gen, { l: pick(Object.keys(E.WDK_S)), r: pick(Object.keys(E.WDK_S)), m: pick(Object.keys(E.WDK_M)), hb: pick(Object.keys(E.WDK_HB)), hh: pick([120, 200, 300]), hc: pick([1, 2, 3]), hgap: pick([0, 60]), pk: pick(Object.keys(E.WDK_K)), up: pick(Object.keys(E.WDK_UP)), mod: pick(Object.keys(E.WDK_MOD)), tk: pick(['none', 'front', 'perim']), tf: pick(Object.keys(E.WDK_TF)), ext: pick(Object.keys(E.WDK_SD)), mob: pick(Object.keys(E.WDK_SD)), led: rnd() < 0.4 });
    Object.assign(gen, E.wdkNorm(gen, S, v)); }
  if (t === 'lib') { Object.assign(gen, { bk: pick(Object.keys(E.LIB_BK)), mt: pick(Object.keys(E.LIB_MT)), ds: pick(Object.keys(E.LIB_DS)), lin: rnd() < 0.3, led: rnd() < 0.4 }); Object.assign(gen, E.libNorm(gen, S, v)); }
  if (t === 'van') { Object.assign(gen, { mt: pick(Object.keys(E.VAN_MT)), fr: pick(Object.keys(E.VAN_FR)), nd: pick([1, 2, 3]), nc: pick([0, 0, 1, 2, 3]), sh: pick(Object.keys(E.VAN_SH)), stk: pick(Object.keys(E.VAN_TOP)), stc: pick(Object.keys(E.VAN_STONE)), ap: pick([0, 0, 60, 120, 200]), bsh: pick([0, 0, 100]), bt: pick(Object.keys(E.VAN_BT)), bs: pick(Object.keys(E.VAN_BS)), nb: pick([1, 2]), fc: pick(['deck', 'wall']), mir: pick(Object.keys(E.VAN_MIR)), sd: pick(Object.keys(E.VAN_SD)), sp: pick(['L', 'R']), sw: pick([250, 300, 400, 500]), lh: pick([150, 250, 350]), H: Math.round(200 + rnd() * 600), W: Math.round(500 + rnd() * 1500) });
    Object.assign(gen, E.vanNorm(gen, S, v)); }
  if (t === 'hall') { ['ldsp-walnut', 'ldsp-sonoma', 'ldsp-grey', 'ldsp-craft', 'ldsp-black'].forEach(id => E.ensureDecor(S, id)); gen.cw = gen.W; gen.W = Math.round(gen.W * (0.7 + rnd() * 0.8)); gen.top = pick([0, 0, 300, 450, 600]); gen.cols = gen.cols.map(q => Object.assign({}, q, rnd() < 0.3 ? { k: pick(['wd', 'nic', 'drw', 'opn']), back: pick(['plain', 'slat', 'soft', 'groove']), bb: pick(['drw', 'door', 'open', 'cons', 'none']), uc: pick([0, 0, 300, 500]), n: pick([1, 2, 3]), bd: pick([0, 200, 400]), sh: rnd() < 0.5 } : {})); }
  const c0 = E.newCabinet(kind, S); c0.gen = gen; c0.panels = E.genPanels(gen);
  const cfg = { gen: t + '/' + v, W: gen.W, H: gen.H, D: gen.D, n: gen.n, prof: gen.prof, sfit: gen.sfit, fr: JSON.stringify(gen.fr), cover: gen.cover, cprof: gen.cprof, fix: gen.fix, bsc: gen.bsc, ssc: gen.ssc, cb: (gen.cb || []).length };
  let c, b; try { c = E.normCabinet(c0, S); b = E.build(c, S); E.cutList({ cabinets: [c] }, S); E.frontPrims(b, {}); } catch (e) { note('nümunə: xəta', e.message, cfg); continue; }
  const wood = b.parts.filter(p => !p.metal && !p.leg && p.box), met = b.parts.filter(p => p.metal && !p.metal.brace);
  b.parts.forEach(p => { if (!(p.L > 0 && p.Wd > 0)) note('nümunə: sıfır ölçü', p.name + ' ' + p.L + '×' + p.Wd, cfg); });
  { const cfgF = Object.assign({ dmat: gen.dmat, dsty: gen.dsty, dpat: gen.dpat, df: gen.df, gold: gen.gold }, cfg), isFac = q => q.shape === 'rect' && q.orient === 'front' && (q.hw === 'door' || q.hw === 'drawer' || /^(Dolab qapısı|Qapı \d+|Siyirmə fasadı)$/.test(q.name) || ((t === 'van' || t === 'tru' || t === 'lau' || t === 'bed' || t === 'wic' || t === 'shop' || t === 'con' || t === 'wdk' || t === 'lib') && !!q.fac));
    let area = 0, pat = 0;
    c.panels.forEach(q => { const p = b.parts.find(x => x.key === 'fp:' + q.id); if (!p) return; const fac = isFac(q);
      // giriş dolabı: CNC ayrı-ayrı qapılarda / arxalıqda ola bilər — yalnız sahənin hesabla uyğunluğu yoxlanır
      if (t === 'hall') { const cn = p.ops && p.ops.cnc; if (cn) { area += p.box.sx * p.box.sy / 1e6; if (cn.gold) pat += p.box.sx * p.box.sy / 1e6; } return; }
      if (!!q.fac !== fac) note('fasad: qapı/siyirmə işarəsi səhvdir', q.name, cfgF);
      if (!fac) { if (t === 'lib' && /^Yivli arxa/.test(q.name)) { area += p.box.sx * p.box.sy / 1e6; return; } if (p.ops && p.ops.cnc) note('fasad: qapı olmayan paneldə CNC', q.name, cfgF); if (/^mdf/.test(gen.dmat || '') && p.matId === gen.dmat) note('fasad: qapı materialı başqa panelə keçib', q.name, cfgF); return; }
      if (p.group !== 'free-f') note('fasad: qrup free-f deyil', q.name, cfgF);
      if (q.hw === 'door' && !p.lift && !(p.ops && p.ops.hinges)) note('fasad: qapıda petlə yoxdur', q.name, cfgF);
      if (gen.dmat && p.matId !== gen.dmat && !(t === 'lib' && gen.vmat && p.matId === gen.vmat)) note('fasad: seçilən material tətbiq olunmayıb', q.name + ' ' + p.matId, cfgF);
      if (/^mdf/.test(gen.dmat || '') && p.ops && p.ops.contour) note('fasad: MDF-də kromka sayılıb', q.name, cfgF);
      const cn = p.ops && p.ops.cnc;
      if (gen.dsty === 'xonca') { if (!cn) { if (q.dst) return; if (!b.warn.some(w => w.startsWith(q.name + ': fasad CNC'))) note('fasad: xonça naxışı yoxdur', q.name, cfgF); return; }
        if (cn.p !== gen.dpat) note('fasad: naxış növü səhv', cn.p + ' ≠ ' + gen.dpat, cfgF);
        if (!!cn.gold !== !!gen.gold) note('fasad: patina səhv', q.name, cfgF);
        const sx = p.box.sx, sy = p.box.sy, lines = E.CNC_LINES.includes(cn.p);
        if (!lines && (cn.f > (Math.min(sx, sy) - 80) / 2 + 0.5 || cn.f < 15)) note('fasad: naxış kənar məsafəsi sığmır', cn.f + ' / ' + Math.round(sx) + '×' + Math.round(sy), cfgF);
        if (!lines && (gen.df || 0) > 0 && cn.f !== Math.min(gen.df, Math.floor((Math.min(sx, sy) - 80) / 2))) note('fasad: seçilən kənar məsafəsi tutulmayıb', cn.f + ' ≠ ' + gen.df, cfgF);
        if (E.cncPaths(cn, sx, sy).some(pp => pp.pts.some(([u, w]) => u < -0.5 || w < -0.5 || u > sx + 0.5 || w > sy + 0.5))) note('fasad: naxış fasaddan çıxır', q.name + ' ' + cn.p, cfgF);
        area += sx * sy / 1e6; if (cn.gold) pat += sx * sy / 1e6; }
      else if (cn) note('fasad: düz fasadda CNC', q.name, cfgF); });
    const cut = E.cutList({ cabinets: [c] }, S);
    if (Math.abs((b.hw.cncArea || 0) - area) > 1e-6 || Math.abs((cut.hw.cncArea || 0) - area) > 1e-6) note('fasad: CNC sahəsi', (b.hw.cncArea || 0) + ' / ' + (cut.hw.cncArea || 0) + ' ≠ ' + area, cfgF);
    if (Math.abs((cut.hw.patinaArea || 0) - pat) > 1e-6) note('fasad: patina sahəsi', (cut.hw.patinaArea || 0) + ' ≠ ' + pat, cfgF);
    if (area > 0 || pat > 0) { const co = JSON.stringify(E.costing({ cabinets: [c] }, S, cut, E.nestAll(cut, S)));
      if (pat > 0 && !co.includes('Qızılı patina')) note('fasad: hesabda patina yoxdur', '', cfgF);
      if (area > 0 && !co.includes('CNC frez')) note('fasad: hesabda CNC frez yoxdur', '', cfgF); } }
  if (t === 'desk') { deskAudit(c, b, gen, v, cfg); continue; }
  if (t !== 'loft') continue;
  const FX = E.LOFT_FIXED.includes(v);
  // qalınlaşdırma: zolaqlar kəsim siyahısında olmalı; metal siyahısı ümumi uzunluğu detallarla üst-üstə düşməli
  const thickN = c.panels.filter(q => q.tk && q.tk !== 'none').length, strips = b.parts.filter(p => p.stripOf);
  if (thickN && strips.length < thickN) note('loft: qalınlaşdırma zolağı yoxdur', thickN + ' panel, ' + strips.length + ' zolaq', cfg);
  strips.forEach(p => { if (!(p.L > 20 && p.Wd > 20)) note('loft: zolaq ölçüsü', p.name + ' ' + p.L + '×' + p.Wd, cfg); });
  { const cut = E.cutList({ cabinets: [c] }, S), sumL = cut.metal.reduce((a2, m) => a2 + m.len * m.qty, 0), sumP = b.parts.filter(p => p.metal).reduce((a2, p) => a2 + (p.metal.brace ? p.free.bars.reduce((x, q) => x + Math.hypot(q[2] - q[0], q[3] - q[1]), 0) : p.metal.len), 0);
    if (Math.abs(sumL - sumP) > 0.5 * cut.metal.reduce((a2, m) => a2 + m.qty, 0) + 1) note('loft: metal siyahısı cəmi', Math.round(sumL) + ' ≠ ' + Math.round(sumP), cfg);
    const want = b.parts.filter(p => !p.noCut).length, got = cut.groups.reduce((a2, g2) => a2 + g2.rows.reduce((x, r) => x + r.qty, 0), 0); if (want !== got) note('loft: taxta kəsim sayı', got + ' ≠ ' + want, cfg); }
  // divar qalınlığı: hər boru sətrində seçilən qalınlıq (profilə sığan) olmalı; boyanın rənglər üzrə cəmi ümumi cəmə bərabər
  { const cut = E.cutList({ cabinets: [c] }, S);
    cut.metal.forEach(m => { const M0 = E.METAL_BY[m.prof]; if (M0.rod || M0.strip) return; 
      if (!(m.ws > 0 && m.ws <= Math.max(M0.s, Math.min(M0.a, M0.b) / 6.5))) note('loft: qalınlıq profilə sığmır', m.prof + '×' + m.ws, cfg); });
    b.parts.filter(p => p.metal && !p.metal.brace && E.METAL_BY[p.metal.prof] && !E.METAL_BY[p.metal.prof].rod && !E.METAL_BY[p.metal.prof].strip).forEach(p => { if (p.metal.ws !== E.metalWall(p.metal.prof, gen.ws)) note('loft: divar qalınlığı', p.name + ' ' + p.metal.prof + ' ' + p.metal.ws + ' ≠ ' + E.metalWall(p.metal.prof, gen.ws), cfg); });
    const pb = Object.values(cut.hw.metalPaintBy || {}).reduce((a2, x) => a2 + x, 0); if (Math.abs(pb - cut.hw.metalPaint) > 0.05) note('loft: boya cəmi', pb + ' ≠ ' + cut.hw.metalPaint, cfg); }
  // yan örtük: hər rəfin iki yanında üstü rəflə eyni səviyyədə profil, altında da dayaq (rəf örtükdən alçaqdırsa örtük döşəməyə dayanır)
  if (!FX && gen.cover && gen.fix !== 'direct' && gen.sfit === 'inside' && v !== 'wall') wood.filter(w => /^(Rəf|Üst səth)$/.test(w.name)).forEach(w => {
    const top = w.box.y + w.box.sy, side = (x0) => met.some(m => /^Yan örtük/.test(m.name) && (Math.abs(m.box.y + m.box.sy - top) <= 0.6 || (m.box.y <= 0.6 && top < m.box.sy && m.box.y + m.box.sy >= top - 0.6)) && (Math.abs(m.box.x + m.box.sx - x0) <= 0.6 || Math.abs(m.box.x - x0) <= 0.6));
    if (!side(w.box.x) || !side(w.box.x + w.box.sx)) note('loft: yan örtük yoxdur / səviyyə tutmur', w.name + ' y=' + w.box.y, cfg); });
  // 3D-də seçilən iki nöqtədən bərkitmə: uclar seçilən nöqtələrə düşməli
  if (v !== 'wall' && !FX) { const N0 = E.loftNodes(c, b); if (N0.length < 8) note('loft: seçim nöqtələri azdır', N0.length, cfg);
    for (let r = 0; r < 3 && N0.length; r++) { const n1 = pick(N0), n2 = pick(N0), res = E.loftBrace(n1, n2); if (res.err) continue;
      const c2 = JSON.parse(JSON.stringify(c)); c2.gen.cb = [res.q]; c2.panels = E.genPanels(c2.gen); const cc = E.normCabinet(c2, S), bb = E.build(cc, S), br = bb.parts.find(p => /xüsusi/.test(p.name));
      if (!br) { if (!(n1.k === n2.k && n1.i === n2.i && n1.j === n2.j) && Math.abs(n1.y - n2.y) >= 60 || n1.k === n2.k) note('loft: seçilən bərkitmə qurulmadı', JSON.stringify(res.q), cfg); continue; }
      const N1 = E.loftNodes(cc, bb), f1 = N1.find(n => n.i === n1.i && n.j === n1.j && n.k === n1.k), f2 = N1.find(n => n.i === n2.i && n.j === n2.j && n.k === n2.k), xf = E.freeXf(br.free);
      const ends = br.free.bars.flatMap(q => [xf(q[0], q[1], 0), xf(q[2], q[3], 0)]), tol = Math.max(...['a', 'b'].map(k => (E.METAL_BY[gen.prof] || {})[k] || 25)) + 12;
      [f1, f2].forEach(f => { if (!ends.some(e => Math.hypot(e[0] - f.x, e[1] - f.y, e[2] - f.z) <= tol)) note('loft: bərkitmə ucu seçilən nöqtədə deyil', JSON.stringify(res.q) + ' → ' + Math.round(Math.min(...ends.map(e => Math.hypot(e[0] - f.x, e[1] - f.y, e[2] - f.z)))), cfg); }); } }
  // boru planı: hər detal bir boruya düşməli, boru uzunluğu aşılmamalı, cəm düz olmalı; hesabda metal bölməsi
  { const cut = E.cutList({ cabinets: [c] }, S), G = E.metalNest(cut, S), L = S.metal.stock, kf = S.metal.kerf;
    const want = cut.metal.reduce((a2, m) => a2 + m.len * m.qty, 0), got = G.reduce((a2, g2) => a2 + g2.total, 0);
    if (Math.abs(want - got) > 0.5) note('metal: boru planında uzunluq itib', Math.round(want) + ' ≠ ' + Math.round(got), cfg);
    G.forEach(g2 => { g2.bars.forEach(bb2 => { const used = bb2.pieces.reduce((a2, pc) => a2 + pc.len, 0) + kf * Math.max(0, bb2.pieces.length - 1); if (used > L + 0.5) note('metal: boru aşıldı', g2.name + ' ' + Math.round(used) + ' > ' + L, cfg); if (bb2.pieces.some(pc => pc.len > L)) note('metal: detal borudan uzundur', g2.name, cfg); });
      if (g2.nBars < Math.ceil(g2.total / L)) note('metal: boru sayı azdır', g2.name, cfg); });
    for (const bill of ['m', 'bar']) { const S6 = Object.assign({}, S, { metal: Object.assign({}, S.metal, { bill }) }), co = E.costing({ cabinets: [c] }, S6, cut, E.nestAll(cut, S6));
      const sm = co.metl.reduce((a2, l) => a2 + l.sum, 0); if (Math.abs(sm - co.metalTotal) > 0.01) note('metal: hesab cəmi', bill, cfg);
      if (bill === 'bar') G.forEach(g2 => { const l = co.metl.find(x => x.name === g2.name + ' mm'); if (!l || l.q !== g2.nBars) note('metal: boru ilə hesab sayı', g2.name, cfg); });
      if (co.hwl.some(l => /^Profil|^Katanka|^Zolaq|Toz boya|Qaynaq/.test(l.name))) note('metal: furnituraya düşüb', bill, cfg);
      const calc = co.matTotal + co.hwTotal + co.metalTotal + co.labor + co.delivery - co.discount; if (Math.abs(Math.ceil(calc / 10) * 10 - co.calc) > 0.01) note('metal: ümumi qiymətə düşmür', bill, cfg); } }
  // alt rəf yerdən: seçilən hündürlükdə (döşəmədən aşağı düşmür); hazır dizaynlarda da
  if (v !== 'wall' && v !== 'hanger') { const fbY = (E.METAL_BY[gen.fprof] || E.METAL_BY[gen.prof] || {}).b, ys = wood.filter(w => /^(Rəf|Üst səth|Dolab altı)$/.test(w.name) && w.box.sy < w.box.sx).map(w => w.box.y), posts = met.filter(m => /^Dirək \d+$/.test(m.name));
    const oY = posts.length ? Math.min(...posts.map(m => m.box.y)) : 0, want = (gen.y0 > 0 ? Math.max(fbY, Math.min(gen.y0, gen.H - 300)) : (gen.v === 'tv' ? 80 : 100));
    if (ys.length && Math.abs(Math.min(...ys) - oY - want) > 0.6) note('loft: alt rəf yerdən seçilən hündürlükdə deyil', Math.round(Math.min(...ys) - oY) + ' ≠ ' + want, cfg);
    if (met.some(m => m.box.y < oY - 0.6)) note('loft: metal döşəmədən aşağıdadır', '', cfg); }
  // fərdi aralıqlar: yazılan ölçü dəqiq tutulmalı (sığmayanda xəbərdarlıq), ən üst rəf H-da, heç bir aralıq 80-dən az deyil; dolab dərinliyi
  if (!FX && v !== 'wall' && v !== 'hanger') { const st0 = gen.tk && gen.tk !== 'none' ? 36 : 18, pr0 = E.METAL_BY[gen.prof] || {}, fb0 = (E.METAL_BY[gen.fprof] || pr0).b;
    const sh = wood.filter(w => /^(Rəf|Üst səth)$/.test(w.name)).map(w => w.box.y).sort((a2, b2) => a2 - b2), oY = 0;
    if (sh.length && Math.abs(sh[sh.length - 1] + st0 - gen.H) > 0.6) note('loft: ən üst rəf H-da deyil', sh[sh.length - 1] + st0, cfg);
    const meas = sh.slice(0, -1).map((y, i) => sh[i + 1] - fb0 - (y + st0)); if (meas.some(x => x < 79.4)) note('loft: aralıq 80 mm-dən azdır', meas.map(Math.round).join(','), cfg);
    if (gen.gmode === 'custom') { const sq = b.warn.some(w => /Fərdi aralıqlar hündürlüyə sığmır/.test(w));
      meas.slice(0, -1).forEach((x, i) => { const want = i === 0 && v === 'cabinet' && gen.ch > 0 ? gen.ch : (gen.gaps || [])[i]; if (want >= 80 && !sq && Math.abs(x - want) > 0.6) note('loft: fərdi aralıq tutulmayıb', (i + 1) + ': ' + Math.round(x) + ' ≠ ' + want, cfg); }); }
    if (v === 'cabinet') { const posts = met.filter(m => /^Dirək \d+$/.test(m.name)), oZ = Math.min(...posts.map(m => m.box.z)), doors = wood.filter(w => w.name === 'Dolab qapısı'), cd = E.loftCabDepth(gen);
      doors.forEach(d => { if (Math.abs(d.box.z + d.box.sz - oZ - cd) > 0.6) note('loft: dolab dərinliyi tutulmayıb', Math.round(d.box.z + d.box.sz - oZ) + ' ≠ ' + cd, cfg); });
      // dolab üstdəki rəfə qədər qalxmalıdır; arada boşluq yalnız orada dolaba mane olan profil varsa ola bilər
      const cab = wood.filter(w => /^Dolab (yan|qapısı|arxası)/.test(w.name));
      if (cab.length) { const cT = Math.max(...cab.map(w => w.box.y + w.box.sy)), sAb = Math.min(...wood.filter(w => /^(Rəf|Üst səth)$/.test(w.name) && w.box.y > cT - 5).map(w => w.box.y));
        const bx = { x: Math.min(...cab.map(w => w.box.x)), z: Math.min(...cab.map(w => w.box.z)) }; bx.sx = Math.max(...cab.map(w => w.box.x + w.box.sx)) - bx.x; bx.sz = Math.max(...cab.map(w => w.box.z + w.box.sz)) - bx.z;
        const doorT = Math.max(...doors.map(d => d.box.y + d.box.sy));
        if (sAb - cT > 0.6) { const zone = { x: bx.x, sx: bx.sx, z: bx.z, sz: bx.sz, y: cT, sy: sAb - cT }; if (!met.some(m => ov(m.box, zone))) note('loft: dolabla üst rəf arasında boşluq', Math.round(sAb - cT) + ' mm', cfg); }
        if (sAb - doorT > 2.6 + 0.0 && sAb - cT < 0.6) note('loft: qapı üst rəfə çatmır', Math.round(sAb - doorT), cfg); }
      if (doors.length && b.hw.hinges < 4) note('loft: dolab qapısında petlə yoxdur', b.hw.hinges, cfg); } }
  // kəsik X bütün mərtəbələrdə eyni tərəfə baxır (növbələşmir)
  ['arxa', 'yan A', 'yan B'].forEach(f => { const xs = b.parts.filter(p => p.metal && p.metal.brace && p.free && p.metal.pat === 'xcut' && new RegExp('^Bərkitmə ' + f + '( \\d+)?$').test(p.name)).map(p => Math.sign(p.free.bars[1][0]));
    if (new Set(xs).size > 1) note('loft: kəsik X mərtəbələrdə növbələşir', f, cfg); });
  // bərkitmə xətləri öz düzbucaqlısının içində
  b.parts.filter(p => p.metal && p.metal.brace).forEach(p => { const L0 = p.free.loop, w = L0[1][0] - L0[0][0], h = L0[2][1] - L0[1][1]; p.free.bars.forEach(q => { if ([q[0], q[2]].some(u => Math.abs(u) > w / 2 + 0.5) || [q[1], q[3]].some(v2 => Math.abs(v2) > h / 2 + 0.5)) note('loft: bərkitmə çərçivədən çıxır', p.name, cfg); }); });
  // taxta detallar bir-birinə girməsin
  for (let i = 0; i < wood.length; i++) for (let j = i + 1; j < wood.length; j++) if (ov(wood[i].box, wood[j].box)) note('loft: taxta üst-üstə', wood[i].name + ' ↔ ' + wood[j].name, cfg);
  // metal taxtanın içindən keçməsin (rəfin künc kəsiyindəki dirək istisna)
  wood.forEach(w => met.forEach(m => { if (!ov(w.box, m.box)) return;
    const fp = c.panels.find(q => 'fp:' + q.id === w.key), cn = fp ? fp.cn || 0 : 0;
    const inCorner = cn > 0 && (m.box.x + m.box.sx <= w.box.x + cn + 0.6 || m.box.x >= w.box.x + w.box.sx - cn - 0.6) && (m.box.z + m.box.sz <= w.box.z + cn + 0.6 || m.box.z >= w.box.z + w.box.sz - cn - 0.6);
    if (!inCorner) note('loft: metal taxtadan keçir', m.name + ' ↔ ' + w.name, cfg); }));
  // hər üfüqi rəf altdan nəyəsə söykənsin
  wood.filter(w => w.box.sy < w.box.sx && w.box.sy < w.box.sz && !/^Siyirmə/.test(w.name)).forEach(w => {
    const sup = b.parts.some(q => q !== w && q.box && Math.abs(q.box.y + q.box.sy - w.box.y) <= 0.6 && Math.min(q.box.x + q.box.sx, w.box.x + w.box.sx) - Math.max(q.box.x, w.box.x) > 0.5 && Math.min(q.box.z + q.box.sz, w.box.z + w.box.sz) - Math.max(q.box.z, w.box.z) > 0.5);
    // və ya yan kənarları örtük profilinə şurupla bərkidilib (hər iki yanda toxunur)
    const edge = x0 => b.parts.some(q => /^Yan örtük/.test(q.name) && (Math.abs(q.box.x + q.box.sx - x0) <= 0.6 || Math.abs(q.box.x - x0) <= 0.6) && Math.min(q.box.y + q.box.sy, w.box.y + w.box.sy) - Math.max(q.box.y, w.box.y) > 0.5);
    // və ya ucuz variant: birbaşa dirəklərə şurupla — rəf 4 dirəyə toxunmalı (və ya künc kəsiyində dirək olmalı)
    const posts = met.filter(m => /^Dirək \d+$/.test(m.name)), yOv = m => Math.min(m.box.y + m.box.sy, w.box.y + w.box.sy) - Math.max(m.box.y, w.box.y) > 0.5;
    const touch4 = posts.filter(m => (Math.abs(m.box.x + m.box.sx - w.box.x) <= 0.6 || Math.abs(m.box.x - (w.box.x + w.box.sx)) <= 0.6 || ov(m.box, w.box) || (Math.abs(m.box.y + m.box.sy - w.box.y) <= 0.6 && Math.min(m.box.x + m.box.sx, w.box.x + w.box.sx) - Math.max(m.box.x, w.box.x) > 0.5)) && (yOv(m) || Math.abs(m.box.y + m.box.sy - w.box.y) <= 0.6)).length >= 4;
    if (!FX && gen.fix === 'direct' && v !== 'wall' && !touch4) note('loft: ucuz variantda rəf 4 dirəyə toxunmur', w.name + ' y=' + w.box.y, cfg);
    if (!sup && !(!FX && gen.fix === 'direct' && touch4) && !(edge(w.box.x) && edge(w.box.x + w.box.sx)) && !b.warn.some(x => /heç nəyə bərkidilməyib/.test(x))) note('loft: rəf havadadır', w.name + ' y=' + w.box.y, cfg); });
  // dirəklər yerə çatsın (divar rəfindən başqa)
  if (v !== 'wall') met.filter(m => m.metal.axis === 'y').forEach(m => { if (m.box.y > 0.6) note('loft: dirək yerə çatmır', m.name + ' y=' + m.box.y, cfg); });
  // hər üfüqi boru ucları ilə dirəyə/boruya toxunsun
  met.filter(m => m.metal.axis !== 'y').forEach(m => {
    const ax = m.metal.axis === 'x' ? 'x' : 'z', sz = 's' + ax, e0 = m.box[ax], e1 = m.box[ax] + m.box[sz];
    const touch = e => met.concat(wood).some(q => q !== m && Math.abs((e === e0 ? q.box[ax] + q.box[sz] : q.box[ax]) - e) <= 0.6 && Math.min(q.box.y + q.box.sy, m.box.y + m.box.sy) - Math.max(q.box.y, m.box.y) > 0.4);
    // ya ucu nəyəsə dirənir, ya da bütün boyu dirəyin daxili üzünə qaynaqlanıb (yan profil)
    const px2 = ax === 'z' ? 'x' : 'z', alongside = met.some(q => q !== m && q.metal.axis === 'y' && (Math.abs(q.box[px2] + q.box['s' + px2] - m.box[px2]) <= 0.6 || Math.abs(m.box[px2] + m.box['s' + px2] - q.box[px2]) <= 0.6)
      && Math.min(q.box[ax] + q.box[sz], e1) - Math.max(q.box[ax], e0) > 1 && q.box.y <= m.box.y + 0.6 && q.box.y + q.box.sy >= m.box.y + m.box.sy - 0.6);
    if (!(touch(e0) && touch(e1)) && !alongside && v !== 'wall') note('loft: boru ucu boşdadır', m.name, cfg); });
  // bərkitmə rəfin/taxtanın içindən keçməsin
  b.parts.filter(p => p.metal && p.metal.brace).forEach(m => wood.forEach(w => { if (ov(w.box, m.box)) note('loft: bərkitmə taxtadan keçir', m.name + ' ↔ ' + w.name, cfg); }));
  // nöqtədən nöqtəyə bərkitmə sayı: hündürlüyü 60 mm-dən çox olan hər biri qurulmalı
  if (v !== 'wall' && !FX) { const nL = c.panels.filter(q => /^(Rəf|Üst səth)$/.test(q.name)).length, cl = i => Math.min(i, nL), want = (gen.cb || []).filter(q => cl(q.a) !== cl(q.b) ? (q.p === 'x' || q.ua !== q.ub) : q.ua !== q.ub).length, got = b.parts.filter(p => /xüsusi/.test(p.name)).length; if (got > want || (got < want && !b.warn.some(w => /çox qısadır/.test(w)))) note('loft: xüsusi bərkitmə sayı', got + ' / ' + want, cfg); }
  // «yalnız yanlarda» seçiləndə ön/arxa çərçivə olmamalı; «dirəklər arasında» seçiləndə rəfdə künc kəsiyi olmamalı
  if (!FX) { const F0 = E.loftFrame(gen), nL = c.panels.filter(q => /^(Rəf|Üst səth)$/.test(q.name)).length;
    if (!F0.f && b.parts.some(p => /^Çərçivə ön/.test(p.name))) note('loft: ön seçilməyib, amma ön profil var', '', cfg);
    if (!F0.b && b.parts.some(p => /^Çərçivə arxa/.test(p.name))) note('loft: arxa seçilməyib, amma arxa profil var', '', cfg);
    if (v !== 'wall' && v !== 'hanger' && gen.fix !== 'direct') { const nS2 = c.panels.filter(q => /^(Rəf|Üst səth)$/.test(q.name)).length;
      if (F0.f && b.parts.filter(p => /^Çərçivə ön \d+$/.test(p.name)).length !== nS2) note('loft: ön profil hər rəfdə deyil', b.parts.filter(p => /^Çərçivə ön \d+$/.test(p.name)).length + ' / ' + nS2, cfg);
      if (F0.b && b.parts.filter(p => /^Çərçivə arxa \d+$/.test(p.name)).length !== nS2) note('loft: arxa profil hər rəfdə deyil', '', cfg); }
    if (!F0.s && !F0.m && b.parts.some(p => /^Çərçivə yan/.test(p.name))) note('loft: yan seçilməyib, amma yan profil var', '', cfg);
    if (v !== 'hanger' && v !== 'wall' && F0.m && b.parts.filter(p => /^Çərçivə orta/.test(p.name)).length !== nL) note('loft: orta profil sayı', '', cfg);
    if (gen.cover && gen.sfit === 'inside' && gen.cprof && b.parts.some(p => /^Yan örtük/.test(p.name) && p.metal.prof !== gen.cprof)) note('loft: örtük profili seçiləndən fərqlidir', gen.cprof, cfg); }
  if (!FX && gen.fix === 'direct' && v !== 'wall') { if (b.parts.some(p => /^(Çərçivə|Yan örtük)/.test(p.name))) note('loft: ucuz variantda profil qalıb', '', cfg);
    const cut = E.cutList({ cabinets: [c] }, S), nS = b.parts.filter(p => /^(Rəf|Üst səth)$/.test(p.name)).length; if (cut.hw.metalScrews !== nS * 8) note('loft: şurup sayı', cut.hw.metalScrews + ' ≠ ' + nS * 8, cfg); }
  // dizayner istənilən iki yerə toxunur: ucları həmin yerlərə düşməli
  if (v !== 'wall' && !FX) { const metP = b.parts.filter(p => p.metal && !p.metal.brace && p.box);
    for (let r = 0; r < 3 && metP.length; r++) { const pa = pick(metP), pb = pick(metP), rp = p => ({ x: p.box.x + rnd() * p.box.sx, y: p.box.y + rnd() * p.box.sy, z: p.box.z + rnd() * p.box.sz });
      const P1 = E.loftPoint(c, b, rp(pa), pa), P2 = E.loftPoint(c, b, rp(pb), pb); if (P1.err || P2.err) { note('loft: nöqtə alınmadı', (P1.err || P2.err), cfg); continue; }
      const res = E.loftBrace2(P1, P2); if (res.err) continue;
      const c2 = JSON.parse(JSON.stringify(c)); c2.gen.cb = [res.q]; c2.panels = E.genPanels(c2.gen); const cc = E.normCabinet(c2, S), bb = E.build(cc, S), br = bb.parts.find(p => /xüsusi/.test(p.name));
      if (!br) { note('loft: siçanla seçilən bərkitmə qurulmadı', JSON.stringify(res.q), cfg); continue; }
      const posts = bb.parts.filter(p => p.metal && p.metal.axis === 'y' && /^Dirək \d+$/.test(p.name)), oX = Math.min(...posts.map(p => p.box.x)), oZ = Math.min(...posts.map(p => p.box.z)), oY = Math.min(...posts.map(p => p.box.y));
      const pr0 = E.METAL_BY[gen.prof] || {}, xf = E.freeXf(br.free), ends = br.free.bars.flatMap(q => [xf(q[0], q[1], 0), xf(q[2], q[3], 0)]), tol = Math.max(pr0.a || 25, pr0.b || 25) + 14;
      const w2 = q => { const F0 = q.f, at = (u, y) => F0 === 'back' ? [u + oX, y + oY, oZ] : F0 === 'front' ? [u + oX, y + oY, oZ + gen.D] : F0 === 'left' ? [oX, y + oY, u + oZ] : [oX + gen.W, y + oY, u + oZ]; return [at(q.u1, q.y1), at(q.u2, q.y2)]; };
      w2(res.q).forEach(f => { const dd = Math.min(...ends.map(e => Math.hypot(e[0] - f[0], e[1] - f[1], (e[2] - f[2]) * (res.q.f === 'back' || res.q.f === 'front' ? 0 : 1) + 0 * (e[0] - f[0])))); const dd2 = Math.min(...ends.map(e => res.q.f === 'back' || res.q.f === 'front' ? Math.hypot(e[0] - f[0], e[1] - f[1]) : Math.hypot(e[2] - f[2], e[1] - f[1])));
        if (dd2 > tol) note('loft: siçanla bərkitmə ucu yerində deyil', JSON.stringify(res.q) + ' → ' + Math.round(dd2), cfg); }); } }
  if (gen.sfit === 'inside' && c.panels.some(q => (q.cn || 0) > 0)) note('loft: kəsiksiz seçilib, amma künc kəsiyi var', '', cfg);
}
// metal çəkisi və qiyməti divar qalınlığı artdıqca artmalı; dekor seçimi materialı əlavə etməli
E.METAL.filter(m => !m.rod && !m.strip).forEach(m => { let pk = 0, pp = 0; E.METAL_WALLS.filter(w => w <= Math.min(m.a, m.b) / 6.5).forEach(w => { const k2 = E.metalKg(m.id, w), p2 = E.metalPrice(S, m.id, w); if (k2 <= pk || p2 < pp) note('metal: çəki/qiymət qalınlıqla artmır', m.id + ' ' + w, {}); pk = k2; pp = p2; });
  if (Math.abs(E.metalKg(m.id, 0) - m.kg) > 0.001 || E.metalPrice(S, m.id, 0) !== E.metalPrice(S, m.id)) note('metal: standart qalınlıq dəyişib', m.id, {}); });
{ const S2 = E.normSettings(JSON.parse(JSON.stringify(S))); E.LDSP_DECORS.forEach(d => { E.ensureDecor(S2, d.id); if (!S2.materials.some(m => m.id === d.id)) note('dekor: əlavə olunmadı', d.id, {}); });
  const S3 = E.normSettings(S2); E.LDSP_DECORS.forEach(d => { if (!S3.materials.some(m => m.id === d.id)) note('dekor: normSettings sildi', d.id, {}); }); }
// dekor şəkli: düzgün şəkil saxlanmalı, yararsız mətn silinməli, «tmm» hüdudda olmalı
{ const S4 = JSON.parse(JSON.stringify(S)); S4.materials[0].img = 'data:image/jpeg;base64,AAAA'; S4.materials[0].tmm = 50000; S4.materials[1].img = 'javascript:alert(1)';
  const S5 = E.normSettings(S4); if (S5.materials[0].img !== 'data:image/jpeg;base64,AAAA') note('dekor şəkli: düzgün şəkil silindi', '', {}); if (S5.materials[1].img) note('dekor şəkli: yararsız mətn qaldı', '', {}); if (S5.materials[0].tmm !== 3000) note('dekor şəkli: tmm hüdudu', S5.materials[0].tmm, {}); }
// şablon qrupları: hər şablon düz bir qrupda, qrup boş deyil, olmayan şablon yoxdur
{ const cnt = {}; E.PRESET_GROUPS.forEach(g => { if (!g.kinds.length) note('qrup: boşdur', g.label, {}); g.kinds.forEach(k => { cnt[k] = (cnt[k] || 0) + 1; if (!E.PRESETS[k]) note('qrup: belə şablon yoxdur', g.label + ' → ' + k, {}); }); });
  Object.keys(E.PRESETS).forEach(k => { if (cnt[k] !== 1) note('qrup: şablon ' + (cnt[k] ? 'təkrarlanır' : 'heç bir qrupda deyil'), k, {}); }); }
const cats = Object.keys(issues);
console.log('yoxlandı:', N, 'şkaf; problem növü:', cats.length);
cats.forEach(k => { console.log('\n■ ' + k + ' — ' + issues[k].n); issues[k].ex.forEach(x => console.log('   ' + x.slice(0, 600))); });
