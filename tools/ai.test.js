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
console.log(bad ? 'AI ilə şkaf: ' + bad + ' problem (' + n + ' yoxlama)' : 'AI ilə şkaf: problem yoxdur (' + n + ' yoxlama)');
process.exitCode = bad ? 1 : 0;
