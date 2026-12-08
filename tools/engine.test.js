const E = require('../www/js/engine.js');
const S = E.normSettings({});
const p = E.sampleProject(S);
for (const kind of Object.keys(E.PRESETS)) {
  const c = E.newCabinet(kind, S);
  const b = E.build(c, S);
  console.log(`\n== ${kind} ${c.W}x${c.H}x${c.D}  parts=${b.parts.length} warn=${JSON.stringify(b.warn)}`);
  const agg = {};
  b.parts.forEach(q => { const k = `${q.name} ${q.L}x${q.Wd} [${E.edgeCode(q.edges)}] ${q.mat}`; agg[k] = (agg[k]||0)+1; });
  Object.entries(agg).forEach(([k,v]) => console.log('  ', v, '×', k));
  if (b.kupe.length) console.log('   kupe:', b.kupe.map(k=>k.w+'x'+k.h).join(', '));
  console.log('   secs:', b.secs.map(s=>`${s.w} sh=[${s.shelves}] rod=${s.rod?Math.round(s.rod.y)+'/'+Math.round(s.rod.clear):'-'} dr=${s.drawers.length}`).join(' | '));
  console.log('   hw:', JSON.stringify(b.hw));
}
const t0 = Date.now();
const cut = E.cutList(p, S, false);
const nests = E.nestAll(cut, S);
console.log('\nSample project: groups', cut.groups.map(g => `${g.mat.name}: ${g.count} pcs, ${g.area.toFixed(2)} m2`));
nests.forEach(n => console.log('  nest', n.mat.name, 'sheets', n.sheets.length, 'util', (n.util*100).toFixed(1)+'%', 'over', n.over.length, n.sheets.map(s => (s.util*100).toFixed(0)+'%').join(',')));
console.log('  time ms', Date.now() - t0);
console.log('  edges', cut.edges);
const cost = E.costing(p, S, cut, nests);
console.log('  cost', Math.round(cost.matTotal), Math.round(cost.hwTotal), Math.round(cost.labor), cost.final);
// overlap check
nests.forEach(n => n.sheets.forEach((s, si) => {
  const P = s.placed;
  for (let i = 0; i < P.length; i++) {
    const a = P[i];
    if (a.x < n.trim - 0.01 || a.y < n.trim - 0.01 || a.x + a.w > n.mat.L - n.trim + 0.01 || a.y + a.h > n.mat.W - n.trim + 0.01) console.log('OUT OF BOUNDS', n.mat.name, si, a);
    for (let j = i+1; j < P.length; j++) { const b = P[j];
      if (a.x < b.x + b.w + n.kerf - 0.01 && b.x < a.x + a.w + n.kerf - 0.01 && a.y < b.y + b.h + n.kerf - 0.01 && b.y < a.y + a.h + n.kerf - 0.01) {
        // allow touching only with kerf gap
        const gx = Math.max(b.x - (a.x + a.w), a.x - (b.x + b.w)), gy = Math.max(b.y - (a.y + a.h), a.y - (b.y + b.h));
        if (gx < n.kerf - 0.01 && gy < n.kerf - 0.01) console.log('OVERLAP', n.mat.name, si, a, b);
      }
    }
  }
}));
// stress test
const big = E.normProject({ cabinets: [E.newCabinet('kupe', S), E.newCabinet('kupe', S), E.newCabinet('hinged', S), E.newCabinet('base', S), E.newCabinet('base', S), E.newCabinet('wall', S), E.newCabinet('wall', S), E.newCabinet('drawers', S)] }, S);
const t1 = Date.now(); const cut2 = E.cutList(big, S, false); const n2 = E.nestAll(cut2, S);
console.log('\nBig project:', cut2.total, 'parts;', n2.map(n => n.mat.name + ' ' + n.sheets.length + ' sheets ' + (n.util*100).toFixed(1) + '%').join('; '), 'time', Date.now()-t1, 'ms');
const fp = E.frontPrims(E.build(p.cabinets[0], S), { sel: 1 });
console.log('front prims', fp.prims.length, 'dims', fp.dims.length);
