// Mətbəx qurucusu — hər işə salınanda YENİ təsadüfi mətbəxlər qurulur və hərtərəfli yoxlanır (default 500).
// Otaq: düz / L / U, ada, ölçülər, pəncərə, qapı, kalon, rigel, boru, radiator, su / qaz / ventilyasiya çıxışları;
// seçimlər: soyuducu, duxovka, mikrodalğalı, plitə, aspirator, moyka, qabyuyan, paltaryuyan, penal, antresol, gola,
// səth növü, rənglər, künc modulları, vitrin, işıq, sokol / panel / planka … — qurucuda seçilə bilən hər şey.
// Hər mətbəxin bütün görünüş variantları qurulur, biri dərindən yoxlanır (kitchen-checks.js + kəsim, smeta, DXF, JSON,
// modulun ayarını dəyişmək, modulları sabitləyib variant dəyişmək).
//
// İşlətmək:
//   node tools/metbex-500.js              — 500 yeni mətbəx (toxum təsadüfi; problem çıxsa ekrana yazılır)
//   node tools/metbex-500.js 2000         — 2000 mətbəx
//   node tools/metbex-500.js 500 12345    — eyni 500 mətbəxi təkrar qur (toxum 12345)
//   ONLY=37 node tools/metbex-500.js 500 12345   — yalnız 37-ci mətbəx (problemə baxmaq üçün; seçimlər yazılır)
// Problem tapılsa: tools/out/metbex-<toxum>.json — hər problemli mətbəxin seçimləri və otağı (təkrar qurmaq üçün).
const path = require('path'), fs = require('fs'), os = require('os');
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');

const N = +process.argv[2] || 500;
const SEED = +process.argv[3] || (Date.now() % 2147483000) + 1;

if (isMainThread) {
  const only = process.env.ONLY !== undefined ? +process.env.ONLY : -1;
  const T = only >= 0 ? 1 : Math.max(1, Math.min(+process.env.THREADS || os.cpus().length, 8));
  const t0 = Date.now(); let done = 0, left = T; const all = { kitchens: 0, built: 0, noRoom: 0, variants: 0, deep: 0, checks: 0, keep: 0, rebuild: 0, bad: [] };
  console.log(`Mətbəx yoxlaması: ${N} yeni mətbəx, toxum ${SEED}, ${T} axın`);
  for (let w = 0; w < T; w++) {
    const wk = new Worker(__filename, { workerData: { w, T, only }, argv: process.argv.slice(2) });
    wk.on('message', m => {
      if (m.tick) { done++; if (done % 50 === 0) console.log(`  … ${done}/${N} (${Math.round((Date.now() - t0) / 1000)} s)`); return; }
      if (m.log) { console.log(m.log); return; }
      Object.keys(all).forEach(k => { if (k === 'bad') all.bad.push(...m.bad); else all[k] += m[k]; });
    });
    wk.on('error', e => { console.log('■ axın xətası:', e.stack || e); process.exitCode = 1; });
    wk.on('exit', () => { if (--left) return; finish(); });
  }
  function finish() {
    const kinds = {}; all.bad.forEach(b => b.fails.forEach(f => { kinds[f.k] = (kinds[f.k] || 0) + 1; }));
    console.log(`\nQuruldu: ${all.built} mətbəx (${all.noRoom} otaqda yer çatmadı — səbəb yazıldı), ${all.variants} görünüş variantı, ` +
      `${all.deep} dərin yoxlama, ${all.keep} sabitli variant, ${all.rebuild} modul ayarı dəyişikliyi; ${all.checks} yoxlama, ${Math.round((Date.now() - t0) / 1000)} s`);
    if (!all.bad.length) { console.log('✔ Problem yoxdur'); return; }
    all.bad.sort((a, b) => a.n - b.n);
    console.log(`✖ ${all.bad.length} mətbəxdə problem:`);
    Object.entries(kinds).sort((a, b) => b[1] - a[1]).forEach(([k, v]) => console.log(`   ${v} × ${k}`));
    const shown = {}; all.bad.forEach(b => b.fails.forEach(f => { shown[f.k] = (shown[f.k] || 0) + 1; if (shown[f.k] <= 3) console.log(`   #${b.n} ${b.tag}: ${f.m}`); }));
    const dir = path.join(__dirname, 'out'); fs.mkdirSync(dir, { recursive: true });
    const f = path.join(dir, `metbex-${SEED}.json`); fs.writeFileSync(f, JSON.stringify({ seed: SEED, n: N, bad: all.bad }, null, 1));
    console.log(`Ətraflı: ${path.relative(process.cwd(), f)}  ·  təkrar: ONLY=<nömrə> node tools/metbex-500.js ${N} ${SEED}`);
    process.exitCode = 1;
  }
  return;
}

// ================= axın: öz payına düşən mətbəxləri qurur =================
const E = require('../www/js/engine.js');
const { kitchenChecks } = require('./kitchen-checks.js');
const S = E.normSettings({});
const { w: WI, T, only } = workerData;
const st = { kitchens: 0, built: 0, noRoom: 0, variants: 0, deep: 0, checks: 0, keep: 0, rebuild: 0, bad: [] };
let seed = 1; const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const pick = a => a[Math.floor(rnd() * a.length)], rin = (a, b, s) => a + Math.round(rnd() * (b - a) / (s || 1)) * (s || 1), yes = p => rnd() < p;
// rənglər: qurucuda seçiləndə proqram dekoru ayarlara əlavə edir (ensureDecor) — burada da əvvəlcədən əlavə olunur
const DEC = ['ldsp-white', 'ldsp-cream', 'ldsp-grey', 'ldsp-anthr', 'ldsp-black', 'ldsp-sonoma', 'ldsp-artisan', 'ldsp-craft', 'mdf-paint'].filter(id => { E.ensureDecor(S, id); return !!E.matById(S, id); });

function gen(n) {
  seed = ((SEED * 7919 + n * 104729) % 2147483646) + 1; rnd(); rnd();
  const shape = pick(['line', 'line', 'L', 'L', 'L', 'U']), island = yes(0.15);
  const A = rin(shape === 'line' ? 1800 : 1600, shape === 'U' ? 4200 : 6500, 10), B = rin(shape === 'line' ? 2200 : 1600, 5200, 10), H = rin(2400, 3200, 10);
  const plan = E.kitchenRoom(A, B, H), walls = shape === 'U' ? [0, 1, 2] : shape === 'L' ? [0, 1] : [0];
  const WL = [A, B, A, B], objs = [];
  const onW = () => pick(walls.concat(walls, [walls.length < 4 ? 3 : 0])), xIn = (w, W) => rin(0, Math.max(0, WL[w] - W), 10);
  // kommunikasiya nöqtələri — adətən mətbəx divarlarında
  [['water', 0.7], ['drain', 0.4], ['gasp', 0.45], ['vent', 0.5], ['socket', 0.5], ['switch', 0.2], ['light', 0.2]].forEach(([t, p]) => { if (yes(p)) { const w = pick(walls); objs.push({ t, w, x: xIn(w, 100), W: E.PLAN_OBJ[t].W, y: E.PLAN_OBJ[t].y }); } });
  // açıqlıqlar və tikinti elementləri
  if (yes(0.45)) { const w = onW(), W = rin(600, 1800, 50); objs.push({ t: 'window', w, x: xIn(w, W), W, y: rin(800, 1000, 10), H: rin(1100, 1500, 10), D: 250 }); }
  if (yes(0.35)) { const w = pick([3, 3, walls[walls.length - 1], 2]), W = pick([800, 900, 1000]); objs.push({ t: pick(['door', 'door', 'opening']), w: w % 4, x: xIn(w % 4, W), W, y: 0, H: 2100 }); }
  if (yes(0.15)) { const w = pick(walls), W = rin(250, 500, 10); objs.push({ t: 'column', w, x: pick([0, Math.max(0, WL[w] - W), xIn(w, W)]), W, D: rin(150, 450, 10), y: 0 }); }
  if (yes(0.15)) { const w = pick(walls), W = rin(600, WL[w], 10); objs.push({ t: 'beam', w, x: xIn(w, W), W, D: rin(200, 450, 10), H: rin(200, 450, 10), y: -1 }); }
  if (yes(0.2)) { const w = pick(walls); objs.push({ t: 'pipe', w, x: pick([0, xIn(w, 110)]), W: rin(60, 160, 10), D: rin(60, 160, 10), y: 0 }); }
  if (yes(0.15)) { const w = onW(), W = rin(400, 1200, 50); objs.push({ t: 'radiator', w, x: xIn(w, W), W, H: 550, y: 150, D: 100 }); }
  if (yes(0.1)) { const w = pick(walls); objs.push({ t: 'gas', w, x: xIn(w, 250), W: 250, H: 300, y: rin(1300, 1900, 10), D: 120 }); }
  plan.objs = objs;
  const ft = pick(['built', 'built', 'free', 'free', 'none']), fdef = ft === 'built' ? { W: 600, H: 1780, D: 550 } : { W: 600, H: 1850, D: 650 };
  const pin = (L, to) => yes(0.15) ? { on: true, src: pick(['pt', 'man']), ref: pick(['L', 'R']), v: rin(500, Math.max(600, L - 500), 10), to } : undefined;
  const o = {
    shape, walls, wt: pick([900, 900, 870, 850, rin(800, 980, 5)]), wtT: pick([30, 30, 38, 12, 40, rin(10, 60, 2)]), legH: pick([100, 100, 150, 0, rin(50, 200, 10)]), baseD: pick([550, 550, 580, 600, rin(480, 640, 10)]),
    upper: { on: yes(0.9), H: pick([700, 700, 720, 900, rin(500, 960, 10)]), gap: pick([600, 600, 550, rin(450, 750, 10)]), D: pick([350, 350, 320, rin(260, 390, 10)]) },
    ant: { on: yes(0.35), H: pick([0, 0, 350, rin(200, 600, 10)]), depth: pick(['upper', 'tall']), handle: pick(['same', 'push']), top: pick(['between', 'over']), bot: pick(['between', 'under', 'rails', 'rails']) },
    sink: { W: pick([500, 600, 780, 800, 900, rin(400, 1000, 10)]), pin: pin(A, 'c') }, sinkCorner: yes(0.2),
    dw: pick([0, 450, 600, 600]), wm: { type: pick(['none', 'none', 'none', 'built', 'free']), W: pick([600, 450]), at: pick(['own', 'hob']) }, cornerSplit: pick(['none', 'none', 'A', 'B']), cornerSplitUp: pick(['none', 'none', 'A', 'B']),
    hob: { W: pick([300, 450, 600, 600, 750, 900]), gas: yes(0.6), pin: pin(A, 'c') },
    oven: { place: pick(['hob', 'hob', 'tall', 'none']), W: pick([595, 595, 450, 600]), H: pick([595, 595, 455]) },
    mw: { place: pick(['none', 'none', 'upper', 'tall']), W: pick([595, 500]), H: pick([380, 390]) },
    hood: { type: pick(['built', 'built', 'chimney', 'incline', 'none']), W: pick([600, 600, 900, 500]), align: pick(['clr', 'line']), clr: pick([0, 0, 650, 750]), fit: pick(['keep', 'keep', 'widen']) },
    fridge: Object.assign({ type: ft, box: pick(['side', 'top', 'open', 'full']), ptrim: yes(0.3), tallD: pick(['std', 'std', 'same']), wtD: pick(['back', 'deep']), to: pick(['line', 'line', 'ceil']), side: pick(['start', 'end']), doors: pick([1, 1, 2]) }, fdef, { W: pick([fdef.W, fdef.W, 700, 900, 540]) }),
    penal: { n: yes(0.3) ? rin(1, 3) : 0, W: pick([400, 450, 500, 600]), at: pick(['next', 'other']) },
    gola: { on: yes(0.25), up: pick(['push', 'same', 'drop', 'short', 'gola']), col: pick(['steel', 'black', 'white', 'gold']) },
    acc: { brand: pick(['', '', 'std', 'blum', 'hettich', 'gtv', 'samet']), lift: pick(['HK', 'none']), soft: yes(0.8), bin: yes(0.7), dryer: yes(0.7) },
    corner: pick([900, 900, 1000, rin(800, 1200, 10)]), cornerT: pick(['L', 'diag', 'str']), cornerUp: pick(['L', 'diag', 'blind', 'str']),
    wtType: pick(Object.keys(E.WT_TYPES)), apron: { on: yes(0.25) }, drN: pick([2, 3, 4]), drEq: seed % 2 ? 'front' : 'box',
    vitr: { glass: pick(['none', 'none', 'ends', 'all']), open: pick(['none', 'ends']) },
    light: { inside: yes(0.2), top: yes(0.2), plinth: yes(0.2), sw: pick(['sensor', 'wall']) },
    col: yes(0.6) ? { fac: pick(DEC), facU: yes(0.4) ? pick(DEC) : '', body: yes(0.5) ? pick(DEC) : '', wt: pick(E.KIT_WT)[0], app: pick(Object.keys(E.KAPP_COL)) } : undefined,
    island: { on: island, L: rin(1200, 2400, 100), D: pick([900, 1000, 1200]), aisle: pick([1000, 1100, 1200]) },
    wallGap: pick([20, 20, 0, 10, 40]),
    mods: { split: pick(['auto', 'auto', 'single', 'double']), doorMax: pick([600, 600, 500, 650]) },
    extra: { sokl: yes(0.9), panel: yes(0.8), fill: yes(0.85), pmat: pick(['facade', 'body']), btop: pick(['rails', 'full']), brail: pick([1, 1, 2, 0]), fillMode: pick(['trim', 'trim', 'widen']), join: yes(0.25), joinW: pick([450, 600, 400]) },
  };
  if (yes(0.5)) o.ant.join = 'side'; if (yes(0.5)) { o.wallGapL = pick([0, 20, 50, 80]); o.wallGapR = pick([0, 20, 50, 120]); }
  // hər ikinci mətbəx: dəzgahın ümumi dərinliyi verilir, alt modul dayaz, arxada boru boşluğu; penal və soyuducu dəzgah dərinliyində
  if (n % 2) { const d = [600, 600, 650, 620, 700][(n >> 1) % 5]; o.wtDep = d; o.baseD = [520, 520, 500, 560, 480][(n >> 3) % 5]; if ((n >> 1) % 4 === 3) o.tallF = 'front'; if ((n >> 2) % 3 === 2) o.baseM = 'body'; }
  if (yes(0.5)) { o.cornerE = [pick(['prev', 'next', 'none']), pick(['prev', 'next', 'none'])]; o.cornerPl = pick(['min', 'fill']); o.tallDep = pick(['', '', 'fridge', 600, 640]); }
  // hər ikinci mətbəxdə küncün öz qaydası (alt / üst ayrıca)
  if (shape !== 'line' && n % 2) { const cr1 = () => { const q = {}; ['low', 'up'].forEach(r => { if (yes(0.35)) return; const z = q[r] = { t: pick(['L', 'diag', 'str', 'str']) }; if (yes(0.5)) z.x = { mech: pick(['', '', 'car270', 'car180', 'pull', 'bin', 'drw', 'dry']), cham: pick([0, 0, 120]), door: pick(['fold', 'sep', 'one', 'none', 'lift']), back: pick(['', 'none']), led: pick([0, 1]) }; if (r === 'low' && yes(0.4)) z.wj = pick(['A', 'B', 'miter']); if (z.t === 'str') { z.E = pick(['prev', 'next', 'none']); if (yes(0.6)) z.G = pick([30, 50, 80, 100]); if (yes(0.5)) z.B = pick(['split', 'full', 'body', 'open']); if (yes(0.3)) z.R = pick([0, 200, 300, 400]); if (yes(0.4)) z.O = pick([400, 500, 600]); } else { if (yes(0.5)) { z.W = r === 'low' ? rin(850, 1200, 10) : rin(600, 900, 10); z.W2 = r === 'low' ? rin(850, 1200, 10) : rin(600, 900, 10); } if (yes(0.3)) z.sp = pick(['none', 'A', 'B']); } }); if (yes(0.2)) q.ant = { t: 'blind' }; return q; }; o.cr = [cr1(), cr1()]; }
  return { o, plan: E.normPlan(plan), tag: `${shape}${island ? '+ada' : ''} ${A}×${B}×${H}` };
}

function numScan(x, pathS, out, depth) {   // NaN / Infinity axtarışı (smeta, kəsim)
  if (out.length > 3 || depth > 6) return;
  if (typeof x === 'number') { if (!Number.isFinite(x)) out.push(pathS); return; }
  if (Array.isArray(x)) { x.slice(0, 400).forEach((v, i) => numScan(v, pathS + '[' + i + ']', out, depth + 1)); return; }
  if (x && typeof x === 'object') Object.keys(x).forEach(k => numScan(x[k], pathS + '.' + k, out, depth + 1));
}

function runOne(n) {
  const { o, plan, tag } = gen(n); const fails = [];
  const fail = (k, m) => { if (fails.length < 40) fails.push({ k, m: String(m).slice(0, 300) }); };
  const ok = (c, m) => { st.checks++; if (!c) { const s = String(m), k = s.replace(/^\S+ \S+ /, '').replace(/[-\d.,+×]+\s*(mm|ms)?/g, '#').replace(/«[^»]*»/g, '«…»').slice(0, 70); fail(k, s); } };
  if (only >= 0) parentPort.postMessage({ log: JSON.stringify({ o, plan }) });
  const p0 = E.normProject({ cabinets: [] }, S); p0.plan = plan;
  st.kitchens++;
  try {
    // 1) görünüş variantları
    let V; try { V = E.kitchenVariants(p0, S, o); } catch (e) { fail('variant istisna', e.stack.split('\n').slice(0, 2).join(' ')); return { fails, o, plan, tag }; }
    if (!V.length) {
      let r; try { r = E.kitchenApply(p0, S, o); } catch (e) { fail('qurulma istisna', e.message); return { fails, o, plan, tag }; }
      ok(!r.ok && typeof r.msg === 'string' && r.msg.length > 5, 'variant yoxdur, amma səbəb yazılmayıb: ' + (r.ok ? 'ok' : r.msg));
      st.noRoom++; return { fails, o, plan, tag };
    }
    st.built++;
    const deepI = Math.floor(rnd() * V.length); let deepR = null;
    V.forEach((x, vi) => {
      const ox = Object.assign({}, o, { variant: x.v }), t0 = Date.now(); let r;
      try { r = E.kitchenApply(p0, S, ox); } catch (e) { fail('qurulma istisna', 'v' + x.v + ' ' + e.stack.split('\n').slice(0, 2).join(' ')); return; }
      ok(Date.now() - t0 < 3000, 'v' + x.v + ' çox yavaş: ' + (Date.now() - t0) + ' ms');
      st.variants++;
      if (!r.ok) { fail('variant qurulmadı', 'v' + x.v + ' ' + r.msg); return; }
      layoutCheck(r.project, r.project.kit || E.normKitchen(o), 'v' + x.v, ok);
      if (vi === deepI) deepR = { r, ox };
    });
    // 2) dərin yoxlama (bir variant)
    if (deepR) { const { r, ox } = deepR; st.deep++;
      try { kitchenChecks(r, ox, 'v' + ox.variant, ok, S); } catch (e) { fail('yoxlama istisna', e.stack.split('\n').slice(0, 3).join(' ')); }
      deepExtra(r.project, ok, fail);
      modRebuild(r.project, ok, fail);
      keepPins(r.project, ok, fail);
      gapChecks(r.project, ok, fail);
    }
  } catch (e) { fail('gözlənilməz istisna', e.stack.split('\n').slice(0, 3).join(' ')); }
  return { fails, o, plan, tag };
}

// alt / üst / antresol sırasında üst-üstə düşmə və boşluq (kitstress.js qaydaları)
function layoutCheck(project, o, tag, ok, pinned) {
  let L; try { L = E.computePlanLayout(project, S); } catch (e) { ok(false, tag + ' layout istisna ' + e.message); return; }
  L.warn.filter(w => !/Otaq bağlanmır/.test(w)).forEach(w => ok(false, tag + ' plan xəbərdarlığı: ' + w));
  const cabs = project.cabinets;
  (o.walls || [0]).forEach(wi => {
    const rows = { low: [], up: [], ant: [] };
    L.items.filter(it => it.wi === wi).forEach(it => { const c = cabs[it.i], k = c.kantJ ? it.keys : it.lv === 'both' && project.plan.H - it.y1 > 60 ? ['low', 'up'] : it.lv === 'both' || it.lv === 'all' ? ['low', 'up', 'ant'] : [it.lv];
      const kk = E.kitRoleOf(c) === 'fridge' && (it.lv === 'up' || it.lv === 'ant') ? ['low', 'up'].concat(o.fridge.to === 'ceil' || it.lv === 'ant' ? ['ant'] : []) : k;
      kk.forEach(r => rows[r] && rows[r].push([it.s, it.s + it.W, E.kitRoleOf(c) || c.name])); });
    Object.entries(rows).forEach(([r, a]) => {
      a.sort((x, y) => x[0] - y[0]);
      for (let i = 1; i < a.length; i++) {
        const g = a[i][0] - a[i - 1][1];
        if (g < -1) ok(false, `${tag} ${r} üst-üstə: ${a[i - 1][2]}|${a[i][2]} ${Math.round(g)} mm`);
        else if (g > 2) {
          const hoodGap = r !== 'low' && o.hood.type !== 'built', noUp = r !== 'low' && !o.upper.on;
          const openF = r !== 'low' && o.fridge.type === 'free' && o.fridge.box === 'open' && rows.low.some(q => q[2] === 'fridge' && q[0] < a[i][0] + 1 && q[1] > a[i - 1][1] - 1);
          // antresol yalnız üst modulların / penalların üstündədir: altında üst modul yoxdursa (maneə, pəncərə) — boşluq qəsdəndir
          const antFree = r === 'ant' && (!o.ant.on || !rows.up.some(q => q[0] < a[i][0] - 1 && q[1] > a[i - 1][1] + 1));
          const noFill = !(o.extra && o.extra.fill !== false) && g < (r === 'low' ? 150 : 250);   // doldurucu söndürülüb — kiçik boşluq qəsdəndir
          const fAir = r === 'low' && o.fridge.type === 'free' && o.fridge.box !== 'side' && g < 150 && (a[i - 1][2] === 'fridge' || a[i][2] === 'fridge');
          // pəncərə / tikinti elementi qarşısı — qəsdən boş
          if (!hoodGap && !noUp && !openF && !fAir && !noFill && !antFree && !obstGap(project, wi, a[i - 1][1], a[i][0], r, o) && !(tallQ(a[i - 1]) && tallQ(a[i]) && obstGap(project, wi, a[i - 1][1], a[i][0], 'low', o))) ok(false, `${tag} ${r} boşluq: ${a[i - 1][2]}|${a[i][2]} ${Math.round(g)} mm`);
        }
      }
    });
  });
  (pinned || []).forEach(pn => { const c = cabs.find(q => q.id === pn.id); if (!c) { ok(false, tag + ' sabit modul itdi: ' + pn.role); return; }
    const it = L.items.find(q => cabs[q.i] === c); ok(it && Math.abs(it.s - pn.s) <= 1 && it.wi === pn.wi, `${tag} sabit modul yerindən oynadı: ${pn.role} ${pn.s} → ${it && it.s}`); });
}
const tallQ = q => ['fridge', 'ovenTall', 'mwTall', 'penal'].includes(q[2]);   // iki penal arası: planka bütün hündürlüyədir — aşağıdakı maneə də mane olur
function obstGap(project, wi, a, b, row, o) {   // boşluq pəncərə / qapı / kalon / radiator / qaz / boru qarşısındadırsa normaldır
  const pl = project.plan; if (!pl || !pl.objs) return false;
  const y0 = row === 'low' ? 0 : row === 'up' ? o.wt : o.wt + o.upper.gap + o.upper.H - 50, y1 = row === 'low' ? o.wt : row === 'up' ? o.wt + o.upper.gap + o.upper.H : pl.H;
  return pl.objs.some(q => q.w === wi && ['window', 'door', 'opening', 'column', 'radiator', 'gas', 'pipe', 'beam'].includes(q.t) && q.x < b + 50 && q.x + q.W > a - 50 &&
    (q.t === 'column' || q.t === 'pipe' || (q.y < y1 && (q.H ? q.y + q.H : pl.H) > y0) || q.y < 0));
}

// kəsim, smeta, NaN, list ölçüsü, DXF, JSON-dan geri yükləmə
function deepExtra(p, ok, fail) {
  let cut, nest, co;
  try { cut = E.cutList(p, S, false); nest = E.nestAll(cut, S); co = E.costing(p, S, cut, nest); } catch (e) { fail('kəsim / smeta istisna', e.stack.split('\n').slice(0, 2).join(' ')); return; }
  ok(cut.total > 0 && co.final > 0, 'kəsim / smeta boşdur');
  const nanC = [], nanK = []; numScan(co, 'smeta', nanC, 0); numScan({ total: cut.total, hw: cut.hw, edges: cut.edges }, 'kəsim', nanK, 0);
  ok(!nanC.length, 'smetada NaN/∞: ' + nanC.join(', ')); ok(!nanK.length, 'kəsimdə NaN/∞: ' + nanK.join(', '));
  cut.groups.forEach(g => g.rows.forEach(rw => {
    ok(Number.isFinite(rw.L) && Number.isFinite(rw.W) && rw.L > 0 && rw.W > 0 && rw.qty > 0, `detal ölçüsü səhv: ${rw.name} ${rw.L}×${rw.W}×${rw.qty}`);
  }));
  (Array.isArray(nest) ? nest : Object.values(nest)).forEach(ns => { if (ns && ns.over && ns.over.length) ok(false, `listə sığmayan detal (${ns.mat && ns.mat.id}): ` + ns.over.slice(0, 2).map(q => (q.name || '') + ' ' + (q.w || q.L) + '×' + (q.h || q.W)).join(', ')); });
  // hər modul ayrıca qurulur, xəbərdarlıqsız
  p.cabinets.forEach(c => { let b; try { b = E.build(c, S); } catch (e) { fail('modul qurulmur', c.name + ' ' + e.message); return; }
    (b.parts || []).forEach(q => ok(Number.isFinite(q.L) && Number.isFinite(q.Wd) && q.L > 0 && q.Wd > 0, `${c.name}: detal ölçüsü ${q.name} ${q.L}×${q.Wd}`));
    try { const li = E.logicIssues ? E.logicIssues(c, S, b) : []; (li || []).filter(x => x && (x.lv === 'err' || x.level === 'error')).forEach(x => ok(false, `${c.name}: məntiq xətası ${x.msg || x.t || JSON.stringify(x).slice(0, 80)}`)); } catch (e) { /* imza fərqli ola bilər */ } });
  try { const d = E.dxfExport(p, S); ok(typeof d === 'string' && d.length > 1000 && !/NaN|undefined/.test(d), 'DXF səhvdir (NaN / boş)'); } catch (e) { fail('DXF istisna', e.message); }
  // yadda saxlayıb açmaq: eyni kəsim və qiymət
  try { const p2 = E.normProject(JSON.parse(JSON.stringify(p)), S), c2 = E.cutList(p2, S, false), co2 = E.costing(p2, S, c2, E.nestAll(c2, S));
    ok(Math.abs(c2.total - cut.total) < 0.01 && Math.abs(co2.final - co.final) < 0.5, `saxlayıb açanda dəyişdi: detal ${cut.total}→${c2.total}, qiymət ${co.final}→${co2.final}`); } catch (e) { fail('saxlayıb açma istisna', e.message); }
}

// ortaq yan: ayır → birləşdir; plankalar: hamısını doldur, sil, qoy; divar kənarı — modullar yerində qalır, plan xəbərdarlığı artmır
function gapChecks(p, ok, fail) {
  const W0 = E.computePlanLayout(p, S).warn.length, pos = q => new Map(E.computePlanLayout(q, S).items.map(x => [q.cabinets[x.i].id, [x.s, x.s + x.W]]));
  const same = (a, b, skip, t) => { const A = pos(a), B = pos(b); let bad = 0; B.forEach((v, id) => { const u = A.get(id); if (u && !skip.includes(id) && (Math.abs(u[0] - v[0]) > 1 || Math.abs(u[1] - v[1]) > 1)) bad++; }); ok(!bad, t + ': ' + bad + ' modul yerindən oynadı'); ok(E.computePlanLayout(b, S).warn.length <= W0, t + ' plan xəbərdarlığı: ' + E.computePlanLayout(b, S).warn[0]); b.cabinets.forEach(c => { const q = E.build(c, S); ok(q.parts.every(z => z.L > 0 && z.Wd > 0), t + ' detal ölçüsü: ' + c.name); }); };
  try {
    const T = E.cabTags(p, S); ok(T.length === p.cabinets.length && T.every(t => t && t.full), 'modul adı boşdur');
    if (p.cabinets.some(c => c.kantJ)) { const a = E.kitAntJoin(p, S, [], false); ok(a.ok, 'ayrılmır: ' + a.msg); if (a.ok) { same(p, a.project, [], 'ortaq yan ayrılanda'); const b = E.kitAntJoin(a.project, S, [], true); ok(b.ok && b.project.cabinets.filter(c => c.kantJ).length >= p.cabinets.filter(c => c.kantJ).length, 'təzədən birləşmir'); if (b.ok) same(p, b.project, [], 'ortaq yan birləşəndə'); } }
    const all = E.kitPlankAll(p, S, { max: 300 }); if (all.ok) same(p, all.project, E.kitGaps(p, S).map(g => p.cabinets[g.i].id), 'plankalar');
    const G = E.kitGaps(all.ok ? all.project : p, S).filter(g => g.plank); if (G.length) { const g = pick(G), q = all.ok ? all.project : p, d = E.kitPlank(q, S, g.id, g.side, { w: 0 }); ok(d.ok, 'planka silinmir'); if (d.ok) same(q, d.project, [g.id], 'planka silinəndə'); }
    const c = pick(p.cabinets.filter(x => ['base', 'wall', 'drawers'].includes(x.krole) && x.pw >= 0)); if (c) { const r = E.kitPlank(p, S, c.id, pick(['L', 'R']), { w: 40, n: pick([1, 2]) }); if (r.ok) same(p, r.project, [c.id].concat(r.narrowed ? r.narrowed.ids : []), 'planka əlavə olunanda'); else ok(r.msg.length > 5, 'planka səbəbsiz alınmadı'); }
  } catch (e) { fail('boşluq / planka istisna', e.stack.split('\n').slice(0, 3).join(' ')); }
}

// modulun ayarını dəyişmək (qurucudakı «modulu dəyiş» kimi): 3 təsadüfi dəyişiklik
function modRebuild(p, ok, fail) {
  const idx = p.cabinets.map((c, i) => [c, i]).filter(([c]) => c.kis && E.KMOD_ROLES.includes(E.kitRoleOf(c)));
  for (let k = 0; k < 3 && idx.length; k++) {
    const [c, i] = idx[Math.floor(rnd() * idx.length)], role = E.kitRoleOf(c), o = JSON.parse(JSON.stringify(E.kitModOpts(p, c))), opt = {};
    const ch = pick([
      () => { if (E.KBASE_ROLES.includes(role)) opt.role = pick(E.KBASE_ROLES); }, () => { o.dw = pick([450, 600]); }, () => { o.hob.gas = !o.hob.gas; }, () => { o.hob.W = pick([450, 600, 900]); },
      () => { o.sink.W = pick([500, 600, 780]); }, () => { o.fridge.W = pick([600, 700]); }, () => { o.oven.place = pick(['hob', 'tall']); }, () => { o.drN = pick([2, 3, 4]); },
      () => { o.ant.H = pick([0, 300, 450]); }, () => { o.penal.W = pick([400, 500, 600]); }, () => { o.mw.place = pick(['upper', 'tall']); }]);
    ch(); st.rebuild++;
    let r; try { r = E.kitchenModRebuild(p, S, i, o, opt); } catch (e) { fail('modul ayarı istisna', role + ' ' + e.stack.split('\n').slice(0, 2).join(' ')); continue; }
    if (!r.ok) { ok(typeof r.msg === 'string' && r.msg.length > 5, 'modul ayarı səbəbsiz alınmadı'); continue; }
    try { const b = E.build(r.cab, S); ok(b && b.Wtot > 0 && b.parts.every(q => Number.isFinite(q.L) && q.L > 0 && q.Wd > 0), `modul ayarından sonra detal səhvdir: ${r.cab.name}`); E.cutList(r.project, S, false); }
    catch (e) { fail('modul ayarından sonra istisna', role + ' ' + e.message); }
  }
}

// 1–2 modulu sabitləyib başqa variantlar: sabitlər yerində qalmalıdır
function keepPins(p0, ok, fail) {
  if (!yes(0.5)) return;
  const pr = E.clone(p0), L0 = E.computePlanLayout(pr, S);
  const cand = L0.items.filter(it => it.wi >= 0 && ['sink', 'hob', 'fridge', 'ovenTall', 'penal', 'base', 'dw'].includes(E.kitRoleOf(pr.cabinets[it.i])) && !(pr.cabinets[it.i].elev > 0));
  const pinned = [];
  for (let k = 0; k < rin(1, 2) && cand.length; k++) { const it = cand.splice(Math.floor(rnd() * cand.length), 1)[0], c = pr.cabinets[it.i]; c.pin = { wi: it.wi, c: it.s + it.W / 2 }; pinned.push({ id: c.id, s: it.s, wi: it.wi, role: E.kitRoleOf(c) }); }
  let V; try { V = E.kitchenVariants(pr, S, pr.kit, { keep: true }); } catch (e) { fail('sabitli variant istisna', e.message); return; }
  V.slice(0, 3).forEach(x => { let r; try { r = E.kitchenApply(pr, S, Object.assign({}, pr.kit, { variant: x.v, replace: true }), { keep: true }); } catch (e) { fail('sabitli qurulma istisna', e.message); return; }
    if (!r.ok) return; st.keep++; layoutCheck(r.project, r.project.kit, 'sabit v' + x.v, ok, pinned); });
}

for (let n = WI; n < N; n += T) {
  if (only >= 0 && n !== only) continue;
  const t0 = Date.now(), res = runOne(n);
  if (Date.now() - t0 > 60000) res.fails.push({ k: 'çox yavaş mətbəx', m: Math.round((Date.now() - t0) / 1000) + ' s' });
  if (res.fails.length) st.bad.push({ n, tag: res.tag, fails: res.fails, o: res.o, plan: res.plan });
  parentPort.postMessage({ tick: 1 });
}
parentPort.postMessage(st);
