// Sərbəst modulun hissəsini ayrıca böyüt/kiçilt: bütün sərbəst şablonlarda hissələr tapılır, ölçü tətbiq olunur, qalan hissələr yerində qalır
const E = require('../www/js/engine.js'); const S = E.normSettings({});
let n = 0, bad = 0; const no = m => { bad++; console.log('■ hissə ölçüsü:', m); };
const kinds = [].concat(...E.PRESET_GROUPS.map(g => g.kinds || [])).filter((k, i, a) => a.indexOf(k) === i);
let tested = 0;
for (const k of kinds) {
  let c; try { c = E.newCabinet(k, S); } catch (e) { continue; } if (!c || !E.isFreeKind(c.kind) || !c.panels) continue;
  c = E.normCabinet(c, S); tested++;
  for (const g of E.freeGroups(c, S)) for (const f of ['W', 'H', 'D']) for (const q of [0.8, 1.15]) {
    const c2 = E.clone(c), v = Math.max(60, Math.round(g[f] * q)); if (g[f] < 100) continue;
    const r = E.freeGroupResize(c2, g.key, { [f]: v }, null, S); n++; if (!r.ok) { no(k + ' ' + g.key + ': ' + r.msg); continue; }
    const c3 = E.normCabinet(c2, S); E.build(c3, S); const G = E.freeGroups(c3, S), h = G.find(x => x.key === g.key);
    if (!h || Math.abs(h[f] - v) > 2) no(`${k} ${g.key} ${f}: ${h && h[f]} ≠ ${v}`);
    E.freeGroups(c, S).filter(o => o.key !== g.key).forEach(o => { const p = G.find(x => x.key === o.key); n++;
      if (p && (Math.abs(p.box.x0 - o.box.x0) > 0.5 || Math.abs(p.W - o.W) > 0.5)) no(`${k}: ${g.key} dəyişəndə ${o.key} oynadı`); });
  }
}
// TV divarı nümunəsi: tumbanın eni nümunə parametrinə yazılır
{ const c = E.normCabinet(E.newCabinet('tvWall', S), S), o = E.tvGroupParam(c.gen, 'Tumba', 'W', 1800, 'R'); n++; if (!o || o.tl !== 1800) no('tvWall tumba → tl: ' + JSON.stringify(o));
  const p = E.tvGroupParam(c.gen, 'Penal', 'W', 500, 'L'); n++; if (!p || p.cw !== 500 || p.W !== c.gen.W + 150) no('tvWall penal → cw/W: ' + JSON.stringify(p)); }
if (tested < 10) no('az şablon yoxlandı: ' + tested);
console.log(bad ? `hissə ölçüsü: ${bad} problem` : `✓ hissə ölçüsü: ${n} yoxlama, ${tested} sərbəst şablon`);
process.exit(bad ? 1 : 0);
