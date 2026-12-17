// TV divarı: vitrin + penalın üst və alt panelinin yığılması (içində / üstdə / ortaq) — toqquşma yoxdur, ölçülər düz, sayı düz
const E = require('../www/js/engine.js');
let bad = 0, checks = 0;
const ok = (c, m) => { checks++; if (!c) { bad++; if (bad < 30) console.log('■ TV yığılma:', m); } };
const S = E.normSettings({});
const ovl = b => { const P = b.parts.filter(p => p.box && !p.hidden && /^(Vitrin|Penal)/.test(p.name) && !/qapısı/.test(p.name)), n = [];
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { const a = P[i].box, q = P[j].box;
    if (Math.min(a.x + a.sx, q.x + q.sx) - Math.max(a.x, q.x) > 1 && Math.min(a.y + a.sy, q.y + q.sy) - Math.max(a.y, q.y) > 1 && Math.min(a.z + a.sz, q.z + q.sz) - Math.max(a.z, q.z) > 1) n.push(P[i].name + ' × ' + P[j].name); }
  return n; };
const base = E.normCabinet(E.newCabinet('tvWall', S), S);
const zone = (b, re) => b.parts.filter(p => p.box && re.test(p.name));
[0, 1].forEach(share => ['in', 'over', 'shIn', 'shOver'].forEach(ct => ['in', 'under', 'shIn', 'shUnder'].forEach(cb => ['R', 'L'].forEach(side => {
  const c = JSON.parse(JSON.stringify(base)); Object.assign(c.gen, { share, ctop: ct, cbot: cb, side, vit: true, col: true });
  c.panels = E.genPanels(c.gen); const n = E.normCabinet(c, S), b = E.build(n, S), tag = 'share=' + share + ' üst=' + ct + ' alt=' + cb + ' ' + side;
  const o = ovl(b); ok(!o.length, tag + ': toqquşma ' + o.slice(0, 3).join(' | '));
  const vp = zone(b, /^(Vitrin|Penal)/), H = n.gen.H || b.H;
  const top = Math.max(...vp.map(p => p.box.y + p.box.sy)), bot = Math.min(...vp.map(p => p.box.y));
  ok(Math.abs(top - Math.max(...b.parts.filter(p => p.box && /^(Vitrin|Penal)/.test(p.name) && /yan/.test(p.name)).map(p => p.box.y + p.box.sy)) - (/over|Over/.test(ct) ? 18 : 0)) < 0.6, tag + ': üst panel yanların üstündə deyil');
  ok(bot >= -0.5, tag + ': döşəmədən aşağı');
  const sh = b.parts.filter(p => /ortaq (üstü|altı)/.test(p.name));
  const wantSh = (share ? 1 : 0) * ((/^sh/.test(ct) || ct === 'over' ? 1 : 0) + (/^sh/.test(cb) || cb === 'under' ? 1 : 0));
  ok(sh.length === wantSh, tag + ': ortaq panel sayı ' + sh.length + ' ≠ ' + wantSh);
  ['Vitrin', 'Penal'].forEach(z => { const ps = zone(b, new RegExp('^' + z + ' (üstü|altı)$')); const want = 2 - (share && (/^sh/.test(ct) || ct === 'over') ? 1 : 0) - (share && (/^sh/.test(cb) || cb === 'under') ? 1 : 0); ok(ps.length === want, tag + ': ' + z + ' üst/alt sayı ' + ps.length); });
  // ölçülər: hamısı müsbət, ortaq yan qısalır
  ok(b.parts.every(p => !p.box || (p.box.sx > 0 && p.box.sy > 0 && p.box.sz > 0)), tag + ': mənfi ölçü');
}))));
console.log((bad ? '✗' : '✓') + ' TV yığılma: ' + checks + ' yoxlama, ' + bad + ' problem');
process.exit(bad ? 1 : 0);
