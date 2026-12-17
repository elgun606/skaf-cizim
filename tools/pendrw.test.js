// Hər modulun penalında siyirmə + qapı: TV divarı (penal, simmetrik kənar dolablar), moydadır, trümo, çamaşırxana.
// Hər şablonda penal açılır, 0–4 siyirmə qoyulur: siyirmələr qurulur, qapı və rəflər onların üstündədir, detallar toqquşmur, qiymət hesablanır.
const E = require('../www/js/engine.js'); const S = E.normSettings({});
const kinds = [].concat(...E.PRESET_GROUPS.map(g => g.kinds || [])).filter((k, i, a) => a.indexOf(k) === i);
const fails = []; let checks = 0, tpl = 0; const ok = (c, m) => { checks++; if (!c) fails.push(m); };
// penalı aç (yoxdursa)
const open = g => { if (g.t === 'tv' && g.v === 'media') { g.col = true; return ['Penal']; } if (g.t === 'tv' && g.v === 'sym') { g.out = true; return ['Sol dolab', 'Sağ dolab']; }
  if (g.t === 'van') { if (!/^tall/.test(g.sd || '') || g.sd === 'tallO') g.sd = 'tall'; if (g.mt === 'frame') g.mt = 'wall'; return ['Penal']; }
  if (g.t === 'tru') { if (!g.tc || g.tc === 'none') g.tc = 'R'; if (g.tk2 === 'open') g.tk2 = 'door'; return ['Penal']; }
  if (g.t === 'lau') { if (!g.tall || g.tall === 'none') g.tall = 'R'; return ['Penal']; } return null; };
for (const k of kinds) {
  const c0 = E.newCabinet(k, S); if (!c0.gen) continue; const pres = open(E.clone(c0.gen)); if (!pres) continue; tpl++;
  for (const n of [0, 1, 2, 3, 4]) for (const dh of [160, 240]) {
    if (n === 0 && dh !== 160) continue;
    let c = E.clone(c0); const pr = open(c.gen); Object.assign(c.gen, { pdn: n, pdh: dh }); delete c.gen.edited; c.panels = E.genPanels(c.gen);
    let b; const tag = k + ' n=' + n + ' h=' + dh;
    try { c = E.normCabinet(c, S); b = E.build(c, S); } catch (e) { ok(false, tag + ': build xətası ' + e.message); continue; }
    const fps = c.panels || [];
    for (const pre of pr) { if (!fps.some(f => f.name === pre + ' sağ yan' || f.name === pre + ' sol yan')) continue;   // geometriyaya sığmayıb (məs. dar çamaşırxana)
      const dr = fps.filter(f => f.name.startsWith(pre + ': siyirmə') && f.hw === 'drawer');
      const want = n; ok(dr.length === want || (dr.length < want && dr.length > 0), tag + ' ' + pre + ': siyirmə sayı ' + dr.length + ' ≠ ' + want);
      if (n === 0) { ok(dr.length === 0, tag + ' ' + pre + ': standartda siyirmə olmamalıdır'); continue; }
      const top = Math.max(...dr.map(f => f.y + f.h)), bot = Math.min(...dr.map(f => f.y));
      const ap = fps.find(f => f.name === pre + ' ara panel (siyirmələrin üstü)'); ok(!!ap, tag + ' ' + pre + ': ara panel yoxdur');
      if (ap) ok(ap.y + 18 <= top + 2 && ap.y >= top - 22, tag + ' ' + pre + ': ara panel siyirmələrin üstündə deyil (' + ap.y + ' / ' + top + ')');
      fps.filter(f => f.hw === 'door' && (f.name.startsWith(pre + ' qapısı'))).forEach(d => ok(d.y >= top + 1, tag + ' ' + pre + ': qapı siyirmənin üstünə düşür (' + d.y + ' < ' + top + ')'));
      fps.filter(f => f.name.startsWith(pre + ' rəfi')).forEach(s => ok(s.y >= top - 1, tag + ' ' + pre + ': rəf siyirmə yerindədir (' + s.y + ')'));
      dr.forEach(f => ok(f.sl >= 250 && f.w > 100 && f.h > 100, tag + ' ' + pre + ': siyirmə ölçüsü səhv ' + f.w + 'x' + f.h + ' sl=' + f.sl));
      ok(bot >= 0, tag + ' ' + pre + ': siyirmə döşəmənin altında');
    }
    // toqquşma (sweep.test ilə eyni qayda)
    const P = b.parts.filter(p => p.box && !p.hidden), fpOf = p => p.fp && fps.find(f => f.id === p.fp), sk = p => p.rot || p.diag || p.leg || p.metal || p.mat === 'back' || /arx(a|alı)/i.test(p.name) || p.deco || p.soft || (p.free && (!fpOf(p) || fpOf(p).shape !== 'rect' || +fpOf(p).rot));
    for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { if (sk(P[i]) || sk(P[j])) continue; const a = P[i].box, q = P[j].box;
      const o = ['x', 'y', 'z'].map(z => Math.min(a[z] + a['s' + z], q[z] + q['s' + z]) - Math.max(a[z], q[z])); if (!/siyirmə|ara panel/.test(P[i].name + P[j].name)) continue;
      ok(!o.every(v => v > 5), tag + ': ' + P[i].name + ' × ' + P[j].name + ' toqquşur (' + o.map(Math.round) + ')'); }
    try { const pj = E.normProject({ name: 't', cabinets: [c] }, S), cut = E.cutList(pj, S), cost = E.costing(pj, S, cut, E.nestAll ? E.nestAll(cut, S) : null); ok(Number.isFinite(+cost.final) && cost.final > 0, tag + ': qiymət'); }
    catch (e) { ok(false, tag + ': hesab xətası ' + e.message); }
  }
}
ok(tpl >= 75, 'penallı şablon azdır: ' + tpl);
fails.slice(0, 25).forEach(m => console.log('■ penal siyirmə: ' + m)); if (fails.length > 25) console.log('■ ... cəmi ' + fails.length);
console.log(fails.length ? '✗ penal siyirmə: ' + fails.length + ' problem' : `✓ penal siyirmə + qapı: ${tpl} şablon, ${checks} yoxlama`);
process.exit(fails.length ? 1 : 0);
