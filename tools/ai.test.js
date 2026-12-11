// AI ilə şkaf: cavabın təhlilı və tətbiqi — səhv/zərərli cavab proqramı pozmamalıdır, mövcud şkaf təsviri geri eyni şkafı verməlidir
const E = require('../www/js/engine.js');
const S = E.normSettings({});
let bad = 0, n = 0;
const ok = (c, m, x) => { n++; if (!c) { bad++; if (bad < 20) console.log('■ AI:', m, x !== undefined ? JSON.stringify(x).slice(0, 300) : ''); } };
const thr = f => { try { f(); return false; } catch (e) { return true; } };
// təlimat: bütün növlər və əsas sahələr
const P = E.aiPrompt(); ok(E.AI_KINDS.every(k => P.includes(k + ' — ')) && /"cabinets"/.test(P) && /kombi/.test(P) && /panels/.test(P), 'təlimat natamamdır');
// mətn içində JSON, ```json, massiv, tək şkaf
ok(E.aiApply('Budur:\n```json\n{"note":"x","cabinets":[{"kind":"hinged","W":1200}]}\n```', S).cabinets[0].W === 1200, '```json içində cavab oxunmadı');
ok(E.aiApply('[{"kind":"open","W":900},{"kind":"base","W":600}]', S).cabinets.length === 2, 'massiv oxunmadı');
ok(E.aiApply('{"kind":"drawers","W":800,"H":900}', S).cabinets[0].kind === 'drawers', 'tək şkaf oxunmadı');
// səhv cavablar istisna atır
['', 'heç nə', '{"cabinets":[]}', '{"note":"yox"}', '{"cabinets":[{"kind":"free","panels":[]}]}', '{bozuq json'].forEach(t => ok(thr(() => E.aiApply(t, S)), 'səhv cavab qəbul olundu: ' + t));
// tanınmayan növ → boş korpus; ölçülər normallaşır
{ const r = E.aiApply('{"cabinets":[{"kind":"raket","W":-5,"H":99999,"D":"abc","sections":[{"shelves":500,"doors":9}]}]}', S).cabinets[0];
  ok(r.kind === 'blank' && r.W > 0 && r.H <= 5000 && r.D > 0 && r.sections[0].shelves <= 30 && r.sections[0].doors <= 4, 'normallaşma səhv', [r.kind, r.W, r.H, r.D, r.sections[0]]); }
// zərərli açarlar
{ const r = E.aiApply('{"cabinets":[{"kind":"hinged","plinth":{"__proto__":{"polluted":1},"h":100},"constructor":{"x":1}}]}', S).cabinets[0];
  ok(({}).polluted === undefined && r.plinth.polluted === undefined && r.plinth.h === 100, 'prototip çirklənməsi', r.plinth); }
{ const r = E.aiParse('{"a":{"__proto__":{"p":1},"b":2}}'); ok(r.a.p === undefined && Object.getPrototypeOf(r.a) === Object.prototype && r.a.b === 2, 'aiParse __proto__ açarını saxladı'); }
{ const r = E.aiApply('{"cabinets":[{"kind":"open","sections":[{"mode":"auto","shelves":2,"items":[{"type":"shelf","at":100}]}]}]}', S).cabinets[0]; ok(r.sections[0].items.length === 0, 'avto bölmədə items qaldı'); }
{ const j = E.aiCabJSON(E.normCabinet(E.newCabinet('open', S), S)); ok(j.sections.every(q => q.items === undefined), 'avto bölmənin təsvirində items var'); }
{ const r = E.aiApply('{"cabinets":[{"kind":"free","panels":[{"shape":"tube","w":500},{"shape":"leg","w":50,"h":700}]}]}', S).cabinets[0]; ok(r.panels.every(q => q.shape === 'rect'), 'AI metal profil/ayaq yarada bildi', r.panels.map(q => q.shape)); }
// ən çox 8 şkaf, panellər məhdud
ok(E.aiApply(JSON.stringify({ cabinets: Array.from({ length: 20 }, () => ({ kind: 'open' })) }), S).cabinets.length === 8, '8-dən çox şkaf qəbul olundu');
{ const r = E.aiApply('{"cabinets":[{"kind":"free","panels":[{"name":"Üst","shape":"circle","w":800,"h":800,"orient":"flat","x":400,"y":700,"z":400},{"shape":"ulduz","w":999999,"orient":"diaqonal","mat":"qızıl","y":-50}]}]}', S).cabinets[0];
  ok(r.kind === 'free' && r.panels.length === 2 && r.panels[1].shape === 'rect' && r.panels[1].w <= 4000 && r.panels[1].orient === 'flat' && r.panels[1].mat === 'body' && r.panels[1].y >= 0, 'sərbəst panellər normallaşmadı', r.panels[1]);
  const b = E.build(r, S); ok(b.parts.length === 2 && Math.abs(b.Htot - 718) < 1, 'sərbəst konstruksiya qurulmadı', [b.parts.length, b.Htot]); }
// əl ilə yerləşdirmə və kombi
{ const r = E.aiApply('{"cabinets":[{"kind":"hinged","W":1000,"sections":[{"mode":"manual","items":[{"type":"rod","from":"top","at":60},{"type":"drawer","from":"bottom","at":0,"count":2,"h":180}]},{"kombi":{"on":true,"below":"shelves","bn":2}}]}]}', S).cabinets[0];
  ok(r.sections[0].mode === 'manual' && r.sections[0].items.length === 2 && r.sections[0].items.every(i => i.id) && r.sections[1].kombi && r.sections[1].kombi.below === 'shelves', 'manual/kombi bölmə səhv', r.sections); }
// gediş-dönüş: hər növ üçün aiCabJSON → aiApply eyni şkafı verir
E.AI_KINDS.filter(k => E.PRESETS[k]).forEach(k => {
  const c = E.normCabinet(E.newCabinet(k, S), S), back = E.aiApply({ cabinets: [E.aiCabJSON(c)] }, S).cabinets[0];
  const pick = x => JSON.stringify({ k: x.kind, W: x.W, H: x.H, D: x.D, d: x.doors, t: x.top, b: x.bottom, a: x.antresol, pl: x.plinth.type, bt: x.backType, s: x.sections.map(q => [q.w, q.doors, q.mode, q.shelves, q.drawers, q.rod, q.items.map(i => [i.type, i.from, i.at, i.count, i.h]), q.kombi]) });
  ok(pick(c) === pick(back), 'gediş-dönüş fərqlidir: ' + k, [pick(c).slice(0, 200), pick(back).slice(0, 200)]);
  const bb = E.build(back, S); ok(bb.parts.length === E.build(c, S).parts.length, 'detal sayı fərqlidir: ' + k);
});
{ const c = E.normCabinet(Object.assign(E.newCabinet('free', S), { panels: [E.fpanel({ name: 'A', w: 500, h: 300, orient: 'front', x: 250, y: 0, z: 100 })] }), S), back = E.aiApply(E.aiCabJSON(c), S).cabinets[0];
  ok(back.panels.length === 1 && back.panels[0].w === 500 && back.panels[0].orient === 'front', 'sərbəst gediş-dönüş səhv'); }
// adlar və qeyd
{ const r = E.aiApply('{"note":"' + 'a'.repeat(900) + '","cabinets":[{"kind":"open","name":"' + 'b'.repeat(200) + '"}]}', S); ok(r.note.length <= 500 && r.cabinets[0].name.length <= 60, 'uzun ad/qeyd kəsilmədi'); }
// ===== bazadan seçim (AI-siz) =====
const PS = t => JSON.stringify(E.parseSizes(t));
ok(PS('2400×2600×600') === JSON.stringify({ W: 2400, H: 2600, D: 600 }), 'üçlü ölçü', PS('2400×2600×600'));
ok(PS('1.5m en, 2.4 m hündür') === JSON.stringify({ W: 1500, H: 2400 }), 'metr', PS('1.5m en, 2.4 m hündür'));
ok(PS('en 180 sm, dərinlik 45sm') === JSON.stringify({ W: 1800, D: 450 }), 'santimetr', PS('en 180 sm, dərinlik 45sm'));
ok(PS('1800 en, 850 hündür, 400 dərin') === JSON.stringify({ W: 1800, H: 850, D: 400 }), 'sözlə ölçü', PS('1800 en, 850 hündür, 400 dərin'));
ok(PS('ø800 masa') === JSON.stringify({ W: 800, D: 800 }), 'diametr', PS('ø800 masa'));
ok(PS('salam 5') === '{}', 'yalançı ölçü', PS('salam 5'));
const M = (t, n) => E.matchTemplates(t, S, n || 3);
const cases = [
  ['2400×2600×600 kupe, asılqan, siyirmə və rəflər', 'kupe', { W: 2400, H: 2600, D: 600 }, ['rod', 'drw', 'shelf']],
  ['Dəhliz üçün 1200 en ayaqqabılıq, 2100 hündür, 350 dərin', 'open', { W: 1200, H: 2100, D: 350 }, ['shoes']],
  ['Dairəvi jurnal masası Ø800, 450 hündür', 'round', { W: 800, H: 450 }, []],
  ['balkonda kombi üçün 3 qapılı şkaf 1.5m en', 'kombi3', { W: 1500 }, []],
  ['kombi üçün 2 qapılı şkaf', 'kombi2', {}, []],
  ['yataq otağı paltar dolabı 4 qapı 2 m en 2.4 m hündür, asılqan və siyirmə', 'hinged', { W: 2000, H: 2400 }, ['rod', 'drw']],
  ['mətbəx alt modul 600 en moyka üçün', 'sink', { W: 600 }, []],
  ['komod 5 siyirmə 900 en', 'drawers', { W: 900 }, []],
  ['TV stend 1800', 'tvstand', {}, []],
  ['penal soyuducu yanında 600 en', 'tall', { W: 600 }, []],
];
cases.forEach(([t, kind, sz, feats]) => {
  const r = M(t), top = r[0];
  ok(top && top.kind === kind, 'birinci namizəd səhv: ' + t, r.map(x => x.kind));
  if (!top) return;
  Object.keys(sz).forEach(k => ok(top.cab[k] === sz[k], 'ölçü tətbiq olunmadı: ' + t + ' ' + k, [top.cab[k], sz[k]]));
  ok(!top.warn.length, 'birinci namizəd xəbərdarlıq verir: ' + t, top.warn);
  const b = E.build(top.cab, S), has = { rod: b.rods.length > 0, drw: b.secs.some(x => x.drawers.length), shelf: b.secs.some(x => x.shelves.length), shoes: b.secs.some(x => x.shelves.length >= 3) };
  feats.forEach(f => ok(has[f], 'istənən xüsusiyyət yoxdur: ' + t + ' → ' + f));
});
ok(PS('2.4 hündür, 1,8 en') === JSON.stringify({ W: 1800, H: 2400 }), 'vahidsiz metr', PS('2.4 hündür, 1,8 en'));
ok(M('paltar dolabı 6 qapı 3 m en')[0].cab.sections.length === 3, '6 qapı → 3 bölmə olmadı', M('paltar dolabı 6 qapı 3 m en')[0].cab.sections.length);
ok(M('5900 en 300 hündür').length >= 1, 'heç bir namizəd qaytarılmadı');
ok(M('ayaqqabı üçün 1000 en 1200 hündür')[0].kind === 'open', 'ayaqqabı → açıq rəf deyil', M('ayaqqabı üçün 1000 en 1200 hündür').map(x => x.kind));
ok(M('komod 5 siyirmə 900 en')[0].cab.sections[0].drawers === 5, 'siyirmə sayı tətbiq olunmadı');
ok(M('yataq otağı paltar dolabı 4 qapı 2 m en')[0].cab.sections.length === 2, '4 qapı → 2 bölmə olmadı');
ok(M('salam').length >= 1 && M('salam').every(r => !r.warn.length), 'boş təsvirdə xəbərdarlıqlı variant');
ok(M('900 hündür şkaf')[0].cab.antresol === 0, 'alçaq şkafda antresol qaldı');
for (let i = 0; i < 200; i++) { const t = ['kupe', 'komod', 'rəf', 'mətbəx alt', 'kombi', 'asma', 'penal', 'masa', 'tv', 'loft', 'künc'][i % 11] + ' ' + (300 + (i * 137) % 3000) + ' en ' + (400 + (i * 91) % 2500) + ' hündür ' + ['asılqan', 'siyirmə', 'rəf', ''][i % 4]; try { const r = M(t); ok(r.length >= 1 && r.every(x => x.cab && x.cab.W > 0), 'boş nəticə: ' + t); } catch (e) { ok(false, 'xəta: ' + t + ' ' + e.message); } }
// AI: bölmə "preset" bazadan açılır
ok(/preset/.test(P) && E.SEC_PRESETS.every(q => P.includes(q.id + ' (')), 'təlimatda bölmə düzülüşləri yoxdur');
{ const r = E.aiApply('{"cabinets":[{"kind":"hinged","W":1600,"H":2400,"sections":[{"preset":"hangDrw"},{"preset":"shoes"},{"preset":"yox"}]}]}', S).cabinets[0];
  const b = E.build(r, S); ok(r.sections[0].mode === 'manual' && b.rods.some(x => x.sec === 0) && b.secs[0].drawers.length > 0 && b.secs[1].shelves.length >= 3 && r.sections[2].mode !== 'manual', 'preset açılmadı', r.sections.map(x => [x.mode, x.items.length])); }
console.log(bad ? 'AI ilə şkaf: ' + bad + ' problem (' + n + ' yoxlama)' : 'AI ilə şkaf: problem yoxdur (' + n + ' yoxlama)');
process.exitCode = bad ? 1 : 0;
