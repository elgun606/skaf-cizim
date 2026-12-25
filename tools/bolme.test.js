// Qapı sayı ilə bölmə sayı ayrı seçilir: 4 qapıya 1 arakəsmə (2 bölmə). Tacla masanın üst dolabı, TV divarının asma tumbası.
const E = require('../www/js/engine.js'); const bad = []; let N = 0; const ok = (c, m) => { N++; if (!c) bad.push(m); }, S = E.normSettings({});
const sum = a => a.reduce((x, y) => x + y, 0);
// 1. bölgü: cəm düzdür, yana açılanda bir bölmədə ən çoxu 2 qapı, simmetrik
for (let n = 1; n <= 6; n++) for (const up of [false, true]) for (const dc of [undefined, 'auto', 'each', 1, 2, 3, 4, 5, 6]) for (const W of [900, 1500, 2000, 2600]) {
  const r = E.dcSplit(n, dc, W, up), t = [n, up, dc, W].join(); ok(sum(r) === n && r.every(q => q >= 1) && (up || Math.max(...r) <= 2), t + ' → ' + r);
  if (dc === undefined || dc === 'each') ok(r.length === n, t + ' hər qapıya'); if (dc === 'auto' && 2 * W / n <= 1000) ok(r.length === Math.ceil(n / 2), t + ' avto'); }
ok(E.dcSplit(4, 'auto', 1500).join() === '2,2' && E.dcSplit(5, 3, 1500).join() === '2,1,2' && E.dcSplit(4, 3, 1500).join() === '1,2,1', 'simmetriya');
// 2. mebel: qapılar eyni enli, zazor tam 3, petlə yanda / arakəsmədə, arakəsmə sayı
const door = /^(Üst qapı|Tumba qapısı) /, part = /^(Üst dolabın arakəsməsi|Tumba arakəsməsi)/;
const mk = (k, g, o) => { let c = E.newCabinet(k, S); Object.assign(c, o || {}); Object.assign(c.gen, g); c = E.normCabinet(c, S); if (o && o.ffit) { if (o.ffit.s === 'in') c.gen.fs = 'in'; else delete c.gen.fs; if (o.ffit.m === 'in') c.gen.fm = 'in'; }
  c.panels = E.genPanels(c.gen); c.genBase = E.genStamp(c.gen); return E.normCabinet(c, S); };
let vars = 0;
for (const [k, key, W] of [['deskLamHut', 'dn', 'W'], ['tvWall', 'nd', 'tl']]) for (let n = 1; n <= 6; n++) for (const dc of ['auto', 'each', 1, 2, 3, 4]) for (const eq of ['auto', 'out', 'in']) for (const m of ['over', 'in']) for (const s of ['over', 'in']) {
  const w0 = Math.min(2600, Math.max(900, n * 420)), c = mk(k, { [key]: n, dc, eq, [W]: w0 }, { ffit: { s, m }, W: k === 'tvWall' ? undefined : w0 }), b = E.build(c, S), t = [k, n, dc, eq, s, m].join(' '); vars++;
  const D = b.parts.filter(p => door.test(p.name) && p.fhw === 'door').sort((a, q) => a.box.x - q.box.x), P = b.parts.filter(p => part.test(p.name)), cnt = k === 'tvWall' ? E.tvDcCnt(c.gen) : E.hutCnt(c.gen);
  ok(D.length === n, t + ' qapı ' + D.length); ok(P.length === cnt.length - 1, t + ' arakəsmə ' + P.length + ' / ' + cnt); if (D.length !== n) continue;
  const ws = D.map(p => p.box.sx); if (eq !== 'in' && !(k === 'tvWall' && s + m !== 'overover')) ok(Math.max(...ws) - Math.min(...ws) <= 1.1, t + ' en ' + ws);
  let i = 0; cnt.forEach((q, j) => { for (let z = 0; z < q; z++, i++) { if (z === q - 1) continue; const g = D[i + 1].box.x - D[i].box.x - D[i].box.sx; ok(Math.abs(g - 3) <= 0.6, t + ' ara ' + g); ok(D[i].hinge === 'L' && D[i + 1].hinge === 'R', t + ' cüt petlə'); }
    if (j < cnt.length - 1) { const a = D[i - 1].box, z = D[i].box, mid = (a.x + a.sx + z.x) / 2, near = P.find(p => Math.abs(p.box.x + p.box.sx / 2 - mid) <= 9.6); ok(near, t + ' arakəsmə qapıların arasında deyil: ' + mid); } });
}
// 3. istifadəçinin halı: 4 qapı → 1 arakəsmə; standart şablonda da
{ const c = mk('deskLamHut', { dn: 4, dc: 'auto', W: 1600 }), P = E.build(c, S).parts.filter(p => part.test(p.name)); ok(P.length === 1 && Math.abs(P[0].box.x + 9 - 800) < 1, '4 qapı, 1 arakəsmə, ortada'); ok(E.newCabinet('deskLamHut', S).gen.dc === 'auto' && E.newCabinet('tvWall', S).gen.dc === 'auto', 'standart avto'); }
// 4. köhnə layihə dəyişmir
for (const [k, n] of [['deskLamHut', 3], ['tvWall', 4]]) { const c = E.newCabinet(k, S); delete c.gen.dc; const o = E.normCabinet(c, S); ok(!('dc' in o.gen) && E.genPanels(o.gen).filter(p => part.test(p.name)).length === n - 1, k + ' köhnə'); }
// 5. qapılar silinib, sonra say dəyişib: yeni qapıların hamısı yaranır; say dəyişməyibsə silinən qayıtmır
{ const c = mk('deskLamHut', { dn: 3 }), old = c.panels.filter(p => !door.test(p.name)), g = E.clone(c.gen); g.dn = 4; const r = E.regenKeep(old, E.genStamp(c.gen), g, S); ok(r.panels.filter(p => door.test(p.name)).length === 4, 'silinib, 4 qapı: ' + r.panels.filter(p => door.test(p.name)).length);
  const g2 = E.clone(c.gen); g2.ch = 500; ok(E.regenKeep(old, E.genStamp(c.gen), g2, S).panels.filter(p => door.test(p.name)).length === 0, 'hündürlük dəyişəndə silinən qapı qayıdıb'); }
// 6. xəbərdarlıq: enli bölmə, petlə üçün az bölmə; saxlanıb oxunanda seçim qalır
{ const W = (g) => (E.build(mk('deskLamHut', g), S).warn || []).join('|'); ok(/əyilə bilər/.test(W({ dn: 4, dc: 2, W: 2400 })) && !/əyilə bilər/.test(W({ dn: 4, dc: 'auto', W: 1600 })), 'enli bölmə'); ok(/yerləşmir/.test(W({ dn: 4, dc: 1, W: 1600 })), 'az bölmə');
  const c = mk('deskLamHut', { dn: 4, dc: 3 }), d = E.normCabinet(JSON.parse(JSON.stringify(c)), S); ok(d.gen.dc === 3, 'saxlanma'); }
console.log(bad.slice(0, 20).map(x => '■ ' + x).join('\n')); console.log(bad.length ? '✗ ' + bad.length + ' problem' : '✓ qapı və bölmə sayı OK — ' + N + ' yoxlama, ' + vars + ' variant'); process.exit(bad.length ? 1 : 0);
