// Qələm menyusu (app.js): brauzersiz yoxlama — toxunuş və çəkmə menyusu, çəkilən detal ölçü dəyişəndə qalır
const fs = require('fs'), vm = require('vm');
const src = fs.readFileSync(require('path').join(__dirname, '../www/js/app.js'), 'utf8').split('\n');
const E = require('../www/js/engine.js'); const S = E.normSettings({});
function grab(name) { const i = src.findIndex(l => l.startsWith('function ' + name + '(') || l.startsWith('async function ' + name + '(') || l.startsWith('const ' + name + ' ='));
  if (i < 0) throw Error('no ' + name); let j = i + 1; while (j < src.length && !/^(async function |function |const |let |\/\/|\/\*)/.test(src[j])) j++; return src.slice(i, j).join('\n'); }
const names = ['penOn', 'freeSkBarHTML', 'isFreeSk', 'frMenu', 'frStroke', 'frTap', 'keepLook', 'genRebuild', 'keptMsg', 'skLoop'];
let pops = [], toasts = [], cab;
const ctx = { E, S, ui: {}, frontK: 1, frontOX: 0, frontX0: 0, frontOY: 0, frontFH: 0, esc: x => String(x), fmt: x => String(x), console, Math, JSON, Object, String, Number, Set, Map, Array,
  C: () => cab, toast: m => toasts.push(m), drawFront: () => {}, frMark: () => {}, skPop: h => pops.push(h), $: () => null, FP_GEO: /^(x|y|z|w|h|rot)$/, LOOK_DEP: {} };
vm.createContext(ctx);
// FP_GEO / LOOK_DEP real definitions
const extra = src.filter(l => /^const (FP_GEO|LOOK_DEP) =/.test(l)).join('\n');
vm.runInContext(extra.replace(/^const /gm, 'var ') + '\n' + names.map(n => grab(n).replace(/^const (\w+) =/, 'var $1 =')).join('\n') + '\nvar skMMl = (px, py) => [px, py];', ctx);
let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; if (bad < 30) console.log('■', m); } };
const kinds = Object.keys(E.PRESETS).filter(k => { try { const c = E.newCabinet(k, S); return c && c.gen && E.isFreeKind(c.kind) && !E.loftSketchOK(E.normCabinet(c, S)); } catch (e) { return false; } });
let added = 0, taps = 0, kept = 0;
kinds.forEach(k => {
  cab = E.normCabinet(E.newCabinet(k, S), S); ctx.ui = { sketch: true, skFree: cab.id };
  ok(ctx.isFreeSk(), k + ': qələm açıq deyil');
  const bar = ctx.freeSkBarHTML(cab); ok(/Qələm — açıq/.test(bar) && !/undefined|NaN/.test(bar), k + ': bar');
  const b = E.build(cab, S);
  // toxunuş: bir neçə nöqtə
  [[0.25, 0.3], [0.5, 0.5], [0.75, 0.7]].forEach(([fx, fy]) => { pops = []; toasts = []; ctx.ui.frAt = null; ctx.ui.skAt = null;
    ctx.frTap(0, 0, b.W * fx, b.H * fy); taps++;
    ok(pops.length || toasts.length, k + ': toxunuşda heç nə olmadı');
    pops.forEach(h => ok(!/undefined|NaN/.test(h), k + ': menyuda undefined ' + h.slice(0, 120)));
    if (ctx.ui.skAt && ctx.ui.skAt.fp) ok(cab.panels.some(q => q.id === ctx.ui.skAt.fp), k + ': toxunulan panel tapılmadı'); });
  // çəkmək: düzbucaqlı (künc-künc), ortada
  pops = []; toasts = []; ctx.ui.frAt = null;
  const W = b.W, H = b.H, pts = [[W * 0.3, H * 0.35], [W * 0.5, H * 0.5], [W * 0.62, H * 0.66]];
  ctx.frStroke(pts, { left: 0, top: 0 });
  ok(pops.length || toasts.length, k + ': çəkmədə heç nə olmadı');
  if (ctx.ui.frAt) { const r = ctx.ui.frAt; ok(r.x0 >= 0 && r.x1 <= W && r.y0 >= 0 && r.y1 <= H && r.x1 > r.x0 && r.y1 > r.y0, k + ': düzbucaqlı şkafdan kənarda');
    ok(/data-act="frAdd" data-v="door"/.test(pops[0]), k + ': menyuda qapı yoxdur');
    for (const kind of ['door', 'shelf', 'part', 'panel']) { const res = E.freeRectAdd(cab, S, r, kind, 1); if (res.ok) { added++;
      // sonra ölçü dəyişir — çəkilən detal qalmalıdır
      const c2 = E.clone(res.cab); c2.gen.edited = true; const base = c2.genBase; ok(base, k + ': genBase yoxdur');
      c2.gen.W = Math.round(c2.gen.W * 1.05) || c2.gen.W; const rr = ctx.genRebuild(c2, base);
      ok(rr && res.added.every(id => c2.panels.some(q => q.id === id)), k + ': ' + kind + ' ölçü dəyişəndə itdi');
      { const gb = E.clone(c2.genBase); ok(gb && gb._gv === E.GEN_VER, k + ': genBase-də şablon versiyası yoxdur'); if (gb) delete gb._gv; ok(gb && JSON.stringify(gb) === JSON.stringify(c2.gen), k + ': genBase yenilənmədi'); }
      try { E.build(E.normCabinet(c2, S), S); kept++; } catch (e) { ok(false, k + ': build ' + e.message); }
      break; } }
  }
});
// keptMsg
ok(ctx.keptMsg({ edits: 2, lost: 0 }) === 'Əl ilə edilən düzəlişlər qaldı (2)', 'keptMsg');
ok(ctx.keptMsg({ edits: 0, lost: 0 }) === '', 'keptMsg 0');
// penOn: eskiz şkafından qalan rejim şablonda işləmir
cab = E.normCabinet(E.newCabinet(kinds[0], S), S); ctx.ui = { sketch: true, skFree: 'başqa' }; ok(!ctx.isFreeSk(), 'penOn başqa şkafda açıq qaldı');
// bölmə eskizi: düzbucaqlı tanınır
const sq = []; for (let i = 0; i <= 40; i++) { const t = i / 40 * 4, s = Math.floor(t), f = t - s; const P = [[100, 100], [700, 100], [700, 600], [100, 600], [100, 100]]; sq.push([P[s][0] + (P[Math.min(4, s + 1)][0] - P[s][0]) * f, P[s][1] + (P[Math.min(4, s + 1)][1] - P[s][1]) * f]); }
ok((ctx.skLoop(sq) || {}).o === 'r', 'düzbucaqlı tanınmadı');
if (bad) process.exitCode = 1;
console.log(bad ? "PROBLEM " + bad : 'qələm UI: problem yoxdur', '(' + n + ' yoxlama, ' + kinds.length + ' şablon, ' + taps + ' toxunuş, ' + added + ' əlavə, ' + kept + ' ölçü dəyişməsi)');
