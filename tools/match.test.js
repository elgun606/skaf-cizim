// Təsvirdən şkaf (öz bazamızdan): ölçü/növ/istəklər mətndən çıxarılır, ən uyğun şablon və bölmə düzülüşü seçilir
const E = require('../www/js/engine.js');
const S = E.normSettings({});
let bad = 0, n = 0;
const ok = (c, m, x) => { n++; if (!c) { bad++; if (bad < 20) console.log('■ təsvir:', m, x !== undefined ? JSON.stringify(x).slice(0, 300) : ''); } };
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
console.log(bad ? 'təsvirdən şkaf: ' + bad + ' problem (' + n + ' yoxlama)' : 'təsvirdən şkaf: problem yoxdur (' + n + ' yoxlama)');
process.exitCode = bad ? 1 : 0;
// ERP bağlantısı layihədə saxlanır və təmizlənir (səhifə yenilənəndə itməməlidir)
{ const P = E.normProject({ erp: { id: '42', code: '1234-01'.repeat(10), rev: -3, sent: 'x', hack: 1 } }, S);
  if (!(P.erp && P.erp.id === 42 && P.erp.code.length === 30 && P.erp.rev === 0 && P.erp.hack === undefined)) { console.log('■ ERP bağlantısı normallaşmadı', JSON.stringify(P.erp)); process.exitCode = 1; }
  const Q = E.normProject(JSON.parse(JSON.stringify(P)), S); if (!(Q.erp && Q.erp.id === 42)) { console.log('■ ERP bağlantısı təkrar normallaşmada itdi'); process.exitCode = 1; }
  ['x', { id: 0 }, { id: -5 }, null].forEach(v => { if (E.normProject({ erp: v }, S).erp !== null) { console.log('■ səhv ERP bağlantısı qəbul olundu', JSON.stringify(v)); process.exitCode = 1; } }); }
