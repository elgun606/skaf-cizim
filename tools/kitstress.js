// Mətbəx: təsadüfi mətbəxlər (düz / L / U, cihazlar, penallar, çıxışlar, sabit yerlər) — bütün variantlar qurulur və yoxlanır:
// istisna yoxdur, şkaflar divara sığır, bir-birinə girmir, alt / üst / antresol sırasında boşluq qalmır, sabitlənmiş modul yerində qalır.
// İşlətmək: node tools/kitstress.js [say=1000] [toxum=1]   (audit: kiçik say)
const E = require('../www/js/engine.js');
const S = E.normSettings({});
const N = +process.argv[2] || 1000;
const seed0 = +process.argv[3] || 1; let seed = seed0;
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const pick = a => a[Math.floor(rnd() * a.length)], rin = (a, b, st) => a + Math.round(rnd() * (b - a) / (st || 1)) * (st || 1);
let bad = 0, kitchens = 0, plans = 0, keepRuns = 0; const kinds = {};
const fail = (k, m) => { if (/ sabit v/.test(m)) k = 'sabitli: ' + k; bad++; kinds[k] = (kinds[k] || 0) + 1; if (kinds[k] <= 3) console.log('■ mətbəx stres:', k, '—', m); };

function check(tag, project, o, pinned) {
  let L; try { L = E.computePlanLayout(project, S); } catch (e) { fail('layout istisna', tag + ' ' + e.message); return; }
  plans++;
  L.warn.filter(w => !/Otaq bağlanmır/.test(w)).forEach(w => fail('layout xəbərdarlığı', tag + ' ' + w));
  const cabs = project.cabinets, walls = (o.walls || [0]);
  walls.forEach(wi => {
    const its = L.items.filter(it => it.wi === wi), rows = { low: [], up: [], ant: [] };
    its.forEach(it => { const c = cabs[it.i], k = it.lv === 'both' ? ['low', 'up'] : it.lv === 'all' ? ['low', 'up', 'ant'] : [it.lv];
      // soyuducu üstü qutu (sərbəst soyuducu, «yalnız üst qutu») — altı soyuducunun yeri
      const kk = E.kitRoleOf(c) === 'fridge' && it.lv === 'up' ? ['low', 'up'].concat(o.fridge.to === 'ceil' ? ['ant'] : []) : k;
      kk.forEach(r => rows[r] && rows[r].push([it.s, it.s + it.W, E.kitRoleOf(c) || c.name])); });
    const holes = (project.kplanHoles || []);
    Object.entries(rows).forEach(([r, a]) => {
      a.sort((x, y) => x[0] - y[0]);
      for (let i = 1; i < a.length; i++) {
        const g = a[i][0] - a[i - 1][1];
        if (g < -1) fail('üst-üstə', `${tag} ${r} ${a[i - 1][2]}|${a[i][2]} ${Math.round(g)} mm`);
        else if (g > 2) {
          // divar / maili aspirator — qəsdən modulsuz; antresol sırasında soyuducu tavana qədərdirsə
          const hoodGap = r !== 'low' && o.hood.type !== 'built', noUp = r !== 'low' && !o.upper.on;
          // sərbəst soyuducu «açıq qalsın» — üstündə antresol / qutu yoxdur
          const openF = r !== 'low' && o.fridge.type === 'free' && o.fridge.box === 'open' && rows.low.some(q => q[2] === 'fridge' && q[0] < a[i][0] + 1 && q[1] > a[i - 1][1] - 1);
          // sərbəst soyuducunun yanında (qutusuz alt hissə) kiçik hava boşluğu — normaldır
          const fAir = r === 'low' && o.fridge.type === 'free' && o.fridge.box !== 'side' && g < 150 && (a[i - 1][2] === 'fridge' || a[i][2] === 'fridge');
          if (!hoodGap && !noUp && !openF && !fAir) fail('boşluq', `${tag} ${r} ${a[i - 1][2]}|${a[i][2]} ${Math.round(g)} mm`);
        }
      }
    });
    if (o.ant.on && o.upper.on) {   // antresol: üst modulların və penalların hamısının üstündə
      rows.up.forEach(([a0, b, n]) => { if (n === 'hood' && o.hood.type !== 'built') return; const a = o.ant.depth === 'tall' && walls.indexOf(wi) > 0 ? Math.max(a0, o.baseD + 30) : a0; if (b - a < 150) return; const cov = rows.ant.filter(q => q[1] > a + 1 && q[0] < b - 1).reduce((s, q) => s + Math.min(b, q[1]) - Math.max(a, q[0]), 0); if (cov < b - a - 2 && !(n === 'fridge' && (o.fridge.to === 'ceil' || (o.fridge.type === 'free' && o.fridge.box === 'open')))) fail('antresol yoxdur', `${tag} ${n} ${Math.round(a)}–${Math.round(b)} örtülü ${Math.round(cov)}`); });
    }
  });
  (pinned || []).forEach(pn => { const c = cabs.find(q => q.id === pn.id); if (!c) { fail('sabit itdi', tag + ' ' + pn.role); return; }
    const it = L.items.find(q => cabs[q.i] === c); if (!it || Math.abs(it.s - pn.s) > 1 || it.wi !== pn.wi) fail('sabit yerindən oynadı', `${tag} ${pn.role} ${pn.s} → ${it && it.s}`); });
}

for (let n = +(process.env.FROM || 0); n < N; n++) {
  seed = (seed0 * 7919 + n * 104729) % 2147483648; rnd(); rnd();
  const shape = pick(['line', 'line', 'L', 'L', 'U']);
  const A = rin(shape === 'line' ? 2400 : 2000, 7000, 10), B = rin(2400, 5000, 10), H = rin(2500, 3000, 10);
  const p = E.normProject({ cabinets: [] }, S); p.plan = E.kitchenRoom(A, B, H);
  const objs = [];
  if (rnd() < 0.6) objs.push({ t: 'water', w: 0, x: rin(300, A - 300), W: 20, y: 500 });
  if (rnd() < 0.3) objs.push({ t: 'drain', w: 0, x: rin(300, A - 300), W: 50, y: 300 });
  if (rnd() < 0.5) objs.push({ t: 'vent', w: pick([0, 0, 1]), x: rin(300, (shape === 'line' ? A : B) - 300), W: 20, y: 2100 });
  if (rnd() < 0.4) objs.push({ t: 'gasp', w: 0, x: rin(300, A - 300), W: 20, y: 600 });
  if (rnd() < 0.3) objs.push({ t: 'socket', w: 0, x: rin(300, A - 300), W: 20, y: 1100 });
  p.plan.objs = objs; p.plan = E.normPlan(p.plan);
  const ft = pick(['built', 'free', 'free', 'none']);
  const o = {
    shape, walls: shape === 'U' ? [0, 1, 2] : shape === 'L' ? [0, 1] : [0],
    fridge: { type: ft, box: pick(['side', 'top', 'open']), to: pick(['line', 'line', 'ceil']), side: pick(['start', 'end']), W: pick([600, 600, 700, 900]) },
    oven: { place: pick(['hob', 'tall', 'none']) }, mw: { place: pick(['none', 'upper', 'tall']) },
    wm: { type: pick(['none', 'none', 'built', 'free']), W: pick([600, 450]) }, dw: pick([0, 450, 600]),
    ant: { on: rnd() < 0.4, depth: pick(['upper', 'tall']) }, upper: { on: rnd() < 0.9 },
    hood: { type: pick(['built', 'built', 'chimney', 'incline', 'none']), align: pick(['clr', 'line']) },
    hob: { gas: rnd() < 0.6, W: pick([450, 600, 600, 900]), pin: rnd() < 0.25 ? { on: true, src: pick(['pt', 'man']), ref: 'L', v: rin(800, A - 800), to: 'c' } : undefined },
    sink: { W: pick([500, 600, 780]), pin: rnd() < 0.25 ? { on: true, src: pick(['pt', 'man']), ref: 'L', v: rin(800, A - 800), to: 'c' } : undefined },
    penal: { n: rnd() < 0.35 ? rin(1, 3) : 0, W: pick([400, 450, 500, 600]), at: pick(['next', 'other']) },
    cornerT: pick(['L', 'diag', 'str']), cornerUp: pick(['L', 'diag', 'blind', 'str']), gola: { on: rnd() < 0.3 }, acc: { lift: pick(['HK', 'none']) }, sinkCorner: rnd() < 0.25, drN: pick([2, 3, 4]), vitr: { glass: pick(['none', 'ends']), open: pick(['none', 'ends']) },
  };
  const tag0 = `#${n} ${shape} ${A}×${B}`;
  if (process.env.ONLY && +process.env.ONLY !== n) continue;
  if (process.env.ONLY) { console.log(JSON.stringify(o), JSON.stringify(objs)); global.DBG = { p, o }; }
  let V; try { V = E.kitchenVariants(p, S, o); } catch (e) { fail('variant istisna', tag0 + ' ' + e.message); continue; }
  kitchens++;
  if (!V.length) { let r0; try { r0 = E.kitchenApply(p, S, o); } catch (e) { fail('qurulma istisna', tag0 + ' ' + e.message); } continue; }   // yer çatmır — qurulmur (normaldır)
  let built = null;
  V.forEach(x => {
    let r; try { r = E.kitchenApply(p, S, Object.assign({}, o, { variant: x.v })); } catch (e) { fail('qurulma istisna', tag0 + ' v' + x.v + ' ' + e.message); return; }
    if (!r.ok) { fail('variant qurulmadı', tag0 + ' v' + x.v + ' ' + r.msg); return; }
    check(tag0 + ' v' + x.v, r.project, r.project.kit || E.normKitchen(o));
    if (!built) built = r;
  });
  // qurulmuş mətbəx: 1–2 modulu sabitlə, variantları dəyiş — sabitlər yerində qalmalıdır
  if (built && rnd() < 0.5) {
    const pr = E.clone(built.project), L0 = E.computePlanLayout(pr, S);
    const cand = L0.items.filter(it => it.wi >= 0 && ['sink', 'hob', 'fridge', 'ovenTall', 'penal', 'base', 'dw'].includes(E.kitRoleOf(pr.cabinets[it.i])) && !(pr.cabinets[it.i].elev > 0));
    const pinned = [];
    for (let k = 0; k < rin(1, 2) && cand.length; k++) { const it = cand.splice(Math.floor(rnd() * cand.length), 1)[0], c = pr.cabinets[it.i]; c.pin = { wi: it.wi, c: it.s + it.W / 2 }; pinned.push({ id: c.id, s: it.s, wi: it.wi, role: E.kitRoleOf(c) }); }
    if (process.env.ONLY) global.DBG2 = { pr: E.clone(pr), pinned };
    let V2; try { V2 = E.kitchenVariants(pr, S, pr.kit, { keep: true }); } catch (e) { fail('sabitli variant istisna', tag0 + ' ' + e.message); V2 = []; }
    V2.slice(0, 4).forEach(x => { let r; try { r = E.kitchenApply(pr, S, Object.assign({}, pr.kit, { variant: x.v, replace: true }), { keep: true }); } catch (e) { fail('sabitli qurulma istisna', tag0 + ' ' + e.message); return; }
      if (!r.ok) return; keepRuns++; check(tag0 + ' sabit v' + x.v, r.project, r.project.kit, pinned); });
  }
}
console.log('mətbəx stres: ' + kitchens + ' mətbəx, ' + plans + ' düzülüş, sabitli ' + keepRuns + (bad ? ' — ' + bad + ' problem: ' + JSON.stringify(kinds) : ' — problem yoxdur'));
process.exitCode = bad ? 1 : 0;
