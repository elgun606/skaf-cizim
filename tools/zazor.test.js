// Zazor: qapı / siyirmə fasadı lövhələrin arasındadırsa hər boşluq tam zazordur (2 yan arasında 1 qapı: 2 × 3 = 6, 2 qapı: 3 × 3 = 9);
// LDSP qapının kəsimindən PVC-nin qalınlığı çıxılır, membran / boya / şüşədə çıxılmır. Bütün hazır mebellərdə.
const E = require('../www/js/engine.js'); const bad = []; let N = 0; const ok = (c, m) => { N++; if (!c) bad.push(m); }, eqv = (a, b, e) => Math.abs(a - b) <= (e || 0.06);
const S0 = E.normSettings({}), mk = (k, S, o) => { const c = E.newCabinet(k, S); Object.assign(c, o); return E.normCabinet(c, S); };
const knd = (c, S, k) => { const p = { cabinets: [c] }; if (k !== 'ldsp') E.setFacKind(p, S, 'all', k); return E.normCabinet(p.cabinets[0], S); };
const isF = p => p.group === 'door' || p.fhw === 'door' || p.fhw === 'drawer' || /^dr:/.test(p.key || '');
// fasad ilə yanındakı lövhə / fasad arasındakı ara (eyni müstəvidə)
function gaps(b) { const P = b.parts.filter(p => p.box && p.box.sx !== undefined && !p.metal), out = [];
  P.filter(p => isF(p) && p.box.sz <= 30).forEach(f => { const a = f.box; P.forEach(q => { if (q === f) return; const c = q.box; if (Math.min(a.z + a.sz, c.z + c.sz) - Math.max(a.z, c.z) < 5) return;
    const oy = Math.min(a.y + a.sy, c.y + c.sy) - Math.max(a.y, c.y), ox = Math.min(a.x + a.sx, c.x + c.sx) - Math.max(a.x, c.x);
    [[oy, c.x - a.x - a.sx], [oy, a.x - c.x - c.sx], [ox, c.y - a.y - a.sy], [ox, a.y - c.y - c.sy]].forEach(([o, d]) => { if (o > 40 && d > 0.3 && d < 8) out.push([d, f.name + ' ↔ ' + q.name]); }); }); });
  return out; }
// 1. bütün hazır mebellər, zazor 3 və 4
const all = Object.keys(E.PRESETS);
[3, 4].forEach(g => { const S = E.normSettings({ doorGap: g, facGap: Object.fromEntries(E.FAC_KINDS.slice(1).map(([k]) => [k, g])) });
  (g === 3 ? all : all.filter((k, i) => i % 3 === 0 || /^con/.test(k))).forEach(k => { const c = mk(k, S), r = gaps(E.build(c, S)), w = r.filter(([d]) => !eqv(d, g)); ok(!w.length, k + ' zazor ' + g + ': ' + w.slice(0, 2).map(q => q[0].toFixed(2) + ' ' + q[1]).join('; ')); }); });
// 2. adi şkaf, qapı içəridə: n qapı → (n + 1) boşluq; fasadın növü, zazoru və PVC-si fərqli
const inn = { l: 'in', r: 'in', t: 'in', b: 'in', m: 'in' }, KM = E.FAC_KINDS.map(([k]) => k);
KM.forEach(k => [2, 3, 5].forEach(g => { const S = E.normSettings({ doorGap: 3, facGap: { [k]: g } }), G = k === 'ldsp' ? 3 : g;
  [1, 2, 3].forEach(n => { let c = mk('hinged', S, { W: 900, antresol: 0, fit: inn, sections: [{ doors: n, shelves: 2 }] }); c = knd(c, S, k);
    const b = E.build(c, S), D = b.parts.filter(p => p.group === 'door'), iw = 900 - 2 * b.t, w = D.reduce((a, p) => a + p.box.sx, 0), t = k + ' ' + g + ' ' + n + ' qapı'; ok(D.length === n, t + ' say');
    ok(eqv(iw - w, (n + 1) * G, 0.8), t + ': cəm boşluq ' + (iw - w) + ' ≠ ' + (n + 1) * G); gaps(b).forEach(([d, m]) => ok(eqv(d, G, 0.3), t + ': ' + d + ' ' + m)); }); }));
// 3. şablonda fərqli növ: yenə hər boşluq öz zazoru
['deskLamHut', 'truDesk', 'tvSym'].forEach(k => { const S = E.normSettings({ facGap: { mem: 5 } }), c = knd(mk(k, S), S, 'mem'), r = gaps(E.build(c, S)); ok(r.length && r.every(([d]) => eqv(d, 5) || eqv(d, 3) || eqv(d, 4)), k + ' membran 5: ' + r.map(q => q[0].toFixed(1)).join()); });
// 4. PVC: LDSP qapıda hər qalınlıq çıxılır; membranda yox
[0.4, 0.6, 0.8, 1, 2].forEach(e => ['ldsp', 'mem'].forEach(k => ['hinged', 'truDesk', 'wrWhiteGold'].forEach(kind => { const S = E.normSettings({}); S.edge.facade = e; const c = knd(mk(kind, S), S, k), p = E.normProject({ name: 'T', cabinets: [c] }, S), rows = [].concat(...E.cutList(p, S).groups.map(g => g.rows)).filter(r => r.sample && E.isFrontPart(r.sample) && (kind === 'hinged' || r.sample.fhw)); ok(rows.length, 'fasad sətri');
  rows.forEach(r => { const q = r.sample, s = q.contour ? 2 * q.contour.th : (q.edges[0] || 0) + (q.edges[1] || 0), x = k === 'mem' && q.mat === 'facade' ? 0 : s; ok(Math.abs(q.Wd - r.cW - x) <= 0.55 && (k === 'mem' || s === 2 * e), kind + ' ' + k + ' PVC ' + e + ': ' + q.Wd + ' → ' + r.cW); }); })));
{ const S = E.normSettings({}); S.edge.facade = 0.6; S.edge.fsub = false; ok(E.edgeSub(S, 0.6, true) === 0 && E.edgeSub(S, 1, true) === 1, 'fsub yox'); S.edge.fsub = true; ok(E.edgeSub(S, 0.6, true) === 0.6 && E.edgeSub(S, 0.6, false) === 0, 'fsub'); S.edge.sub = 'none'; ok(E.edgeSub(S, 2, true) === 0, 'çıxma'); }
// 5. köhnə layihə (zg yoxdur) dəyişmir; əl ilə ölçüsü verilən fasada toxunulmur
{ const c = mk('truDesk', S0), o = E.clone(c); delete o.zg; const b = E.build(E.normCabinet(o, S0), S0); ok(gaps(b).some(([d]) => eqv(d, 1.5, 0.1)), 'köhnə layihə dəyişib');
  b.parts.filter(p => p.fhw).forEach(p => { const fp = o.panels.find(q => q.id === p.fp); ok(eqv(p.box.sx, fp.w), 'köhnə: panel ölçüsü'); });
  const e = E.clone(c), f = e.panels.find(q => q.hw === 'door' || q.hw === 'drawer'); f.w -= 7; f.man = 1; e.gen.edited = true; const p = E.build(E.normCabinet(e, S0), S0).parts.find(q => q.fp === f.id); ok(eqv(p.box.sx, f.w), 'əl ölçüsü pozuldu ' + p.box.sx + ' ≠ ' + f.w); }
// 7. detalların kodu: təsadüfi ədəd eyni olsa belə təkrarlanmır
{ const R = Math.random; Math.random = () => 0.5; try { ['shopElectronics', 'wrWhiteGold'].forEach(k => { const c = E.newCabinet(k, S0), I = c.panels.map(p => p.id); ok(new Set(I).size === I.length && I.every(x => /^[a-z0-9]{11}$/.test(x)), k + ' təkrar kod'); }); } finally { Math.random = R; } }
// 6. yeni mebeldə standart
{ const c = mk('wrWhiteGold', S0); ok(c.zg === 'all', 'yeni mebeldə standart'); }
if (bad.length) { console.log(bad.slice(0, 40).join('\n')); console.log('✗ ' + bad.length + ' / ' + N); process.exit(1); } console.log('✓ zazor OK — ' + N + ' yoxlama');
