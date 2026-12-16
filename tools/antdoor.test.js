// Əsas qapı və antresol qapısı ayrıca: biri silinəndə o biri qalır (bütün antresollu modullar)
const E = require('../www/js/engine.js');
let bad = 0, checks = 0;
const ok = (c, m) => { checks++; if (!c) { bad++; if (bad < 30) console.log('■ antresol qapısı:', m); } };
const S = E.normSettings({});
const doorsOf = c => { const b = E.build(E.normCabinet(c, S), S); return { b, main: b.parts.filter(p => p.group === 'door' && p.name === 'Qapı'), ant: b.parts.filter(p => p.group === 'door' && p.name === 'Antresol qapısı') }; };
const kinds = [...new Set(E.PRESET_GROUPS.flatMap(g => g.kinds || []).concat(E.WR_KINDS || []))];
let tested = 0;
kinds.forEach(kind => {
  let c0; try { c0 = E.normCabinet(E.newCabinet(kind, S), S); } catch (e) { return; }
  if (!c0 || c0.doors.type !== 'hinged') return;
  if (!(c0.antresol > 0)) { c0.antresol = 450; c0 = E.normCabinet(c0, S); }
  const base = doorsOf(c0); if (!base.ant.length) return;
  tested++;
  const set = (d, a) => { const c = JSON.parse(JSON.stringify(c0)); c.sections.forEach(s => { s.doors = d; s.adoors = a; delete s.dz; }); return doorsOf(c); };
  const def = set(-1, -1);
  ok(def.main.length === base.main.length && def.ant.length === base.ant.length, kind + ': standart dəyişməyib');
  const noMain = set(0, -1); ok(!noMain.main.length && !noMain.ant.length, kind + ': köhnə qayda — əsas 0, antresol «əsas kimi» → heç biri');
  const onlyAnt = set(0, 2); ok(!onlyAnt.main.length && onlyAnt.ant.length === 2 * c0.sections.length, kind + ': yalnız antresol qapısı ' + onlyAnt.ant.length);
  const onlyMain = set(2, 0); ok(onlyMain.main.length >= 2 * c0.sections.length && !onlyMain.ant.length, kind + ': yalnız əsas qapı');
  const mix = set(1, 2); ok(mix.ant.length === 2 * c0.sections.length, kind + ': əsas 1, antresol 2');
  // açarlar təkrarlanmır, əsas qapının ölçü dəyişikliyi antresola keçmir
  const keys = onlyAnt.b.parts.filter(p => p.group === 'door').map(p => p.key);
  ok(new Set(keys).size === keys.length, kind + ': qapı açarları təkrarsız');
  ok(keys.every(k => /:a:\d+$/.test(k)), kind + ': antresol açarı «a» ' + keys[0]);
  const c = JSON.parse(JSON.stringify(c0)); c.sections.forEach(s => { s.doors = 0; s.adoors = 1; });
  c.mods = { ['door:' + c.sections[0].id + ':0:0']: { fh: 300 } };
  const r = doorsOf(c); ok(r.ant.every(p => Math.abs(p.L - 300) > 1), kind + ': əsas qapının ölçüsü antresola keçmir');
  // kəsim siyahısı və qiymət işləyir
  const pr = E.normProject({ cabinets: [E.normCabinet(Object.assign(JSON.parse(JSON.stringify(c0)), { sections: c0.sections.map(s => Object.assign({}, s, { doors: 0, adoors: 2 })) }), S)] }, S);
  const cut = E.cutList(pr, S); ok(cut && E.costing(pr, S, cut, E.nestAll(cut, S)), kind + ': kəsim/qiymət');
  ok(E.normCabinet({ ...c0, sections: [{ adoors: 9 }] }, S).sections[0].adoors === 4, kind + ': normallaşdırma');
});
ok(tested >= 5, 'antresollu modul tapıldı: ' + tested);
console.log(bad ? `✗ antresol qapısı: ${bad}/${checks} səhv` : `✓ antresol qapısı: ${checks} yoxlama (${tested} modul)`);
process.exit(bad ? 1 : 0);
