// Bir neçə detalı birlikdə silmək: mühərrik (partsDelete) bütün şablonlarda + app.js seçim funksiyaları (brauzersiz)
const fs = require('fs'), path = require('path'), vm = require('vm');
const E = require('../www/js/engine.js'), S = E.normSettings({});
let bad = 0, n = 0, tot = 0; const ok = (c, m) => { n++; if (!c) { bad++; if (bad < 30) console.log('■ çoxlu seçim:', m); } };
const near = (a, q) => Math.abs(a.x - q.x) < 1.5 && Math.abs(a.y - q.y) < 1.5 && Math.abs(a.sx - q.sx) < 1.5;
// 1) mühərrik
Object.keys(E.PRESETS).forEach(k => { let c; try { c = E.normCabinet(E.newCabinet(k, S), S); } catch (e) { return; } if (!c) return;
  const b = E.build(c, S), free = E.isFreeKind(c.kind);
  const del = b.parts.filter(p => p.key && p.box && (free ? /^fp:[^:]+$/.test(p.key) : /^(a?part:\d+|xp:|antb?:|d?sh:)/.test(p.key)));
  if (!del.length) return;
  del.forEach(p => { const r = E.partsDelete(c, S, [p.key]); tot++;
    if (!r.ok) { ok(free && c.panels.length === 1, k + ' ' + p.key + ': ' + r.msg); return; }
    ok(r.n === 1, k + ' ' + p.key + ' say ' + r.n);
    let b2; try { b2 = E.build(r.cab, S); } catch (e) { ok(false, k + ' build ' + e.message); return; }
    if (free) ok(!r.cab.panels.some(q => 'fp:' + q.id === p.key), k + ' ' + p.key + ' qaldı');
    else if (!/^antb?:/.test(p.key)) ok(!b2.parts.some(q => q.key && q.name === p.name && q.box && near(q.box, p.box) && Math.abs(q.box.sy - p.box.sy) < 1.5), k + ' ' + p.key + ' qaldı'); });
  const pick = del.filter((p, i) => i % 2 === 0).slice(0, 8);
  if (free && pick.length >= del.length) return;
  const r = E.partsDelete(c, S, pick.map(p => p.key).concat(['side:L', 'yoxdur:1'])); tot++;
  ok(r.ok, k + ' çoxlu: ' + r.msg); if (!r.ok) return;
  let b2; try { b2 = E.build(r.cab, S); } catch (e) { ok(false, k + ' çoxlu build ' + e.message); return; }
  ok(r.n === pick.length, k + ' çoxlu say ' + r.n + '/' + pick.length + ' ' + r.skip.join('; '));
  ok(r.skip.length === 2, k + ' silinməyən say ' + r.skip.length);
  if (free) ok(pick.every(p => !r.cab.panels.some(q => 'fp:' + q.id === p.key)), k + ' çoxlu: seçilən qaldı');
  else if (!pick.some(p => /^a?part:/.test(p.key))) b.parts.filter(p => /^d?sh:/.test(p.key) && !pick.includes(p)).forEach(p => ok(b2.parts.some(q => /^d?sh:/.test(q.key) && near(q.box, p.box)), k + ' seçilməyən rəf itdi ' + p.key));
  else { const nd = b.parts.filter(p => /^part:\d+$/.test(p.key)).length - pick.filter(p => /^part:\d+$/.test(p.key)).length; ok(b2.parts.filter(p => /^part:\d+$/.test(p.key)).length === nd, k + ' arakəsmə sayı'); }
});
ok(!E.partsDelete(E.normCabinet(E.newCabinet('kpWide4', S), S), S, []).ok, 'boş seçim');
ok(!E.partsDelete(E.normCabinet(E.newCabinet('kpWide4', S), S), S, ['side:L']).ok, 'silinməyən detal');
// 2) app.js: seçim (brauzersiz)
const src = fs.readFileSync(path.join(__dirname, '../www/js/app.js'), 'utf8').split('\n');
const grab = name => { const i = src.findIndex(l => l.startsWith('function ' + name + '(') || l.startsWith('const ' + name + ' =')); if (i < 0) throw Error('yoxdur: ' + name);
  let j = i + 1; while (j < src.length && !/^(async function |function |const |let |\/\/|\/\*)/.test(src[j])) j++; return src.slice(i, j).join('\n').replace(/^const (\w+) =/, 'var $1 ='); };
let cab, proj, toasts = [], bar = null, sheet = { hidden: true };
const ctx = { E, S, ui: {}, console, Math, JSON, Object, Set, Array, String, P: () => proj, C: () => proj.cabinets[ctx.ui.cab], toast: m => toasts.push(m),
  $: q => q === '#shPart' ? sheet : q === '#mselBar' ? bar : null, document: { createElement: () => ({ setAttribute() {}, remove() { bar = null; } }), body: { appendChild: el => { bar = el; } } },
  drawFront() {}, hl3D() {}, closeSheets() { ctx.ui.part = null; sheet.hidden = true; }, touchP() {}, mark3D() {}, renderChips() {}, renderCabArea() {}, renderTop() {}, ensureCur() {} };
vm.createContext(ctx);
vm.runInContext(['mselMod', 'mselKeys', 'mselToggle', 'mselClear', 'mselBarHTML', 'mselRender', 'mselDelete'].map(grab).join('\n'), ctx);
const c0 = E.normCabinet(E.newCabinet('lauLshape', S), S); proj = { cabinets: [c0] }; ctx.ui = { cab: 0 };
const ks = c0.panels.slice(0, 3).map(p => 'fp:' + p.id);
ok(ctx.mselMod({ ctrlKey: true }) && ctx.mselMod({ metaKey: true }) && !ctx.mselMod({}), 'Ctrl / Cmd tanınmır');
// açıq detal + Ctrl ilə ikinci: hər ikisi seçilir
ctx.ui.part = ks[0]; sheet.hidden = false; ctx.mselToggle(ks[1]);
ok(ctx.mselKeys().length === 2 && ctx.mselKeys()[0] === ks[0], 'açıq detal seçimə düşmədi: ' + ctx.mselKeys());
ok(bar && /2 detal seçildi/.test(bar.innerHTML), 'panel görünmür');
ctx.mselToggle(ks[2]); ctx.mselToggle(ks[1]); ok(ctx.mselKeys().join() === [ks[0], ks[2]].join(), 'yenə toxunanda çıxmadı');
const n0 = proj.cabinets[0].panels.length; ctx.mselDelete();
ok(proj.cabinets[0].panels.length <= n0 - 2 && !proj.cabinets[0].panels.some(p => 'fp:' + p.id === ks[0] || 'fp:' + p.id === ks[2]), 'silinmədi');
ok(!ctx.ui.msel && !bar, 'silinəndən sonra seçim qaldı');
ok(/2 detal silindi/.test(toasts[toasts.length - 1]) && /Ctrl\+Z/.test(toasts[toasts.length - 1]), 'mesaj: ' + toasts[toasts.length - 1]);
// başqa şkafın seçimi bu şkafda görünmür
ctx.ui.msel = { cab: 'başqa', keys: ['fp:x'] }; ok(ctx.mselKeys().length === 0, 'başqa şkafın seçimi');
ctx.mselClear(); ok(!ctx.ui.msel, 'ləğv olmadı');
// telefon rejimi: boş seçimdə də panel qalır
ctx.ui.msel = { cab: proj.cabinets[0].id, keys: [], on: true }; ctx.mselRender(); ok(bar && /Detallara toxunun/.test(bar.innerHTML) && /disabled/.test(bar.innerHTML), 'telefon rejimi paneli');
if (bad) process.exitCode = 1;
console.log(bad ? 'çoxlu seçim: ' + bad + ' problem (' + n + ' yoxlama)' : 'çoxlu seçim: problem yoxdur (' + n + ' yoxlama, ' + tot + ' silmə)');
