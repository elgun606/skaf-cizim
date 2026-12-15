const E = require('../www/js/engine.js');
const S = E.normSettings({});
let seed = 12345; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const pick = a => a[Math.floor(rnd() * a.length)];
let bad = 0, n = 0, maxT = 0;
for (let it = 0; it < 400; it++) {
  const kind = pick(Object.keys(E.PRESETS));
  const c = E.newCabinet(kind, S);
  c.W = Math.round(150 + rnd() * 4000); c.H = Math.round(150 + rnd() * 3000); c.D = Math.round(100 + rnd() * 900);
  c.top = pick(['between', 'over', 'rails']); c.bottom = pick(['between', 'under']);
  c.plinth = { type: pick(['panel', 'legs', 'none']), h: Math.round(rnd() * 200) };
  c.backType = pick(['dvp', 'ldsp', 'none']); c.doors = { type: pick(['none', 'hinged', 'sliding']), count: pick([0, 2, 3, 4]) };
  c.drawerType = pick(['internal', 'facade']); c.antresol = pick([0, 0, 300, 450, 900]);
  const ns = 1 + Math.floor(rnd() * 5);
  c.sections = Array.from({ length: ns }, () => E.sec({ shelves: Math.floor(rnd() * 8), drawers: Math.floor(rnd() * 5), rod: rnd() < 0.4, fill: rnd() < 0.3, gap: 200 + rnd() * 400, doors: pick([-1, 0, 1, 2]), w: rnd() < 0.2 ? Math.round(100 + rnd() * 900) : 0 }));
  // bəzi bölmələr əl ilə: rəf/siyirmə/boru/aksesuar qarışığı (təsadüfi, yanlış dəyərlərlə də)
  c.sections.forEach(sx => { if (rnd() < 0.35) { sx.mode = 'manual'; sx.items = Array.from({ length: Math.floor(rnd() * 6) }, () => ({ type: pick(['shelf', 'drawer', 'rod', 'acc', 'acc', 'bad']), acc: pick(Object.keys(E.ACC).concat(['?'])), from: pick(['top', 'bottom', 'below', 'above']), at: Math.round(rnd() * 2500) - 100, count: Math.floor(rnd() * 5), h: pick([undefined, -5, 20, 120, 700, 5000]) })); } });
  const cn = E.normCabinet(c, S);
  try {
    const t0 = Date.now();
    const b = E.build(cn, S);
    const badPart = b.parts.find(p => !(p.L > 0) || !(p.Wd > 0) || (!p.box && !p.hidden) || p.box && [p.box.x, p.box.y, p.box.z, p.box.sx, p.box.sy, p.box.sz].some(v => !Number.isFinite(v)));
    const proj = E.normProject({ cabinets: [cn] }, S);
    const cut = E.cutList(proj, S, false); const nests = E.nestAll(cut, S); const cost = E.costing(proj, S, cut, nests);
    const fp = E.frontPrims(b, { sel: 0 });
    nests.forEach(ns2 => ns2.sheets.forEach(sh => E.sheetPrims(sh, ns2)));
    const dt = Date.now() - t0; maxT = Math.max(maxT, dt);
    if (badPart || !Number.isFinite(cost.final) || fp.prims.some(pr => Object.values(pr).some(v => typeof v === 'number' && !Number.isFinite(v)))) {
      bad++; if (bad < 6) console.log('BAD', kind, cn.W, cn.H, cn.D, cn.plinth, cn.top, cn.bottom, badPart && [badPart.name, badPart.L, badPart.Wd]);
    }
    n++;
  } catch (e) { bad++; if (bad < 6) console.log("ERR", kind, e.message, cn.W, cn.H, cn.D, (e.stack||"").split("\n").slice(1,3).join(" | ")); }
}
console.log('ran', n, 'bad', bad, 'max ms', maxT);
