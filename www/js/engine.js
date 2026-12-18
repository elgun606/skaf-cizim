/* Şkaf Cızım — hesablama mühərriki (DOM-suz, brauzer və node üçün) */
(function (root) {
'use strict';

const RAILS = [250, 300, 350, 400, 450, 500, 550, 600, 650, 700];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const num = (v, d) => { const n = parseFloat(v); return Number.isFinite(n) ? n : (d || 0); };
const int = (v, d) => { const n = parseInt(v, 10); return Number.isFinite(n) ? n : (d || 0); };
const r05 = v => Math.round(v * 2) / 2;
const uid = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-5);
const clone = o => JSON.parse(JSON.stringify(o));

const STATUSES = [
  { id: 'measure', label: 'Ölçü' },
  { id: 'agreed', label: 'Razılaşdı' },
  { id: 'production', label: 'İstehsalda' },
  { id: 'ready', label: 'Hazır' },
  { id: 'done', label: 'Təhvil verildi' },
];

const DEFAULTS = {
  v: 1,
  updated: 0,
  shop: { name: '', phone: '' },
  materials: [
    { id: 'ldsp-white', name: 'LDSP Ağ', t: 18, L: 2750, W: 1830, price: 95, m2: 0, color: '#f1efe9', grain: false },
    { id: 'ldsp-sonoma', name: 'LDSP Sonoma palıd', t: 18, L: 2800, W: 2070, price: 120, m2: 0, color: '#cfa676', grain: true },
    { id: 'ldsp-anthr', name: 'LDSP Antrasit', t: 18, L: 2800, W: 2070, price: 120, m2: 0, color: '#4d5157', grain: false },
    { id: 'mdf-paint', name: 'MDF fasad (boyalı)', t: 18, L: 2800, W: 2070, price: 0, m2: 90, color: '#e4ddd0', grain: false },
    { id: 'dvp', name: 'DVP (HDF) 3 mm', t: 3, L: 2745, W: 1700, price: 22, m2: 0, color: '#f1efe9', grain: false },
  ],
  def: { body: 'ldsp-white', facade: 'ldsp-white', back: 'dvp' },
  join: 'confirmat', legPrices: {}, metalPrices: {}, metal: { stock: 6000, kerf: 3, bill: 'm', waste: 5 },
  // mətbəx səthi: listin uzunluqları (600 mm enində), enli list (ada), mişar, qiymətlər (list — hw.worktopM × uzunluq)
  worktop: { stock: [3000, 4100], wideD: 1200, kerf: 4, bill: 'sheet', cut: 15, joint: 12, plinthM: 6, endCap: 3, apronM2: 0, apronH: 0 },
  backMount: 'nail', groove: { off: 16, d: 8, w: 4, gap: 1 },
  kerf: 4, trim: 10,
  edge: { front: 2, facade: 2, thin: 0.4, drawer: 0.4, plinth: 0.4, subtract: false, sub: 'thick', extra: 30, waste: 0, pThin: 0.5, pThick: 1.5, prices: {} },
  doorGap: 3, kupeOverlap: 30, kupeDeduct: 40, kupeZone: 100,
  hingeEdge: 22, hingeOffset: 100, frameW: 60, cncStep: 100, aluDeduct: 30, aluProfileW: 20,
  slideGap: 13, underGap: 5, underGroove: 8, drawerH: 200, shelfSetback: 10, backGap: 2, railW: 100,
  hw: { pouf: 40, softM2: 30, cush: 20, obstCut: 4, obstHole: 3, railHang: 7, hanger: 3, golaL: 18, golaC: 22, hinge: 3, slide: 14, slideUnder: 35, plinthClip: 1, plinthCorner: 1.5, plinthJoin: 1, hingeGlass: 7, hingeAlu: 6, hingeFold: 6, lockCam: 6, lockGlass: 9, lockPush: 5, lockRfid: 35, lockMag: 4, cncM2: 25, patinaM2: 15, vent: 6, acc: { trouser: 45, lift: 85, pullRod: 25, tray: 25, basket: 30, shoe: 28, laundry: 35, iron: 90, belt: 18, mirror: 40, led: 12 }, glassM2: 40, mirrorM2: 50, aluM: 9, handle: 5, leg: 2, rod: 8, rodHolder: 1, support: 0.1, confirmat: 0.1, minifix: 0.35, dowel: 0.03, worktopM: 45, paintM2: 12, weld: 1, metalFoot: 0.8, metalScrew: 0.05, backNail: 0.01, grooveM: 0.5, hProfileM: 2, corner: 0.15, cornerScrew: 0.02, kupeSet: 70, kupeRail: 12 },
  handlePrices: {},
  std: {},
  laborPct: 40, delivery: 50,
};

function isObj(o) { return o && typeof o === 'object' && !Array.isArray(o); }
function deepMerge(base, over) {
  const out = clone(base);
  if (!isObj(over)) return out;
  for (const k of Object.keys(over)) {
    if (isObj(out[k]) && isObj(over[k])) out[k] = deepMerge(out[k], over[k]);
    else if (over[k] !== undefined && over[k] !== null) out[k] = clone(over[k]);
  }
  return out;
}

const EDGE_TH = [0.4, 0.8, 1, 2];
// Korpusun yığım üsulu: hər birləşmə nöqtəsi üçün hansı furnitura gedir
const JOINS = {
  confirmat: { name: 'Konfirmat (şrup)', short: 'Konfirmat', note: 'Konfirmat 7×50: üz tərəfdə Ø7, uc tərəfdə Ø5 deşik, kənardan 50 mm.' },
  minifix: { name: 'Minifiks', short: 'Minifiks', note: 'Minifiks: üz tərəfdə Ø15 yuva (kənardan 34 mm), uc tərəfdə Ø8 çubuq deşiyi; hər birləşməyə 1 şkant Ø8×30.' },
  corner: { name: 'Zaqatovka + uqolnik', short: 'Uqolnik', note: 'Detallar zaqatovka kimi kəsilir, korpus metal/plastik uqolniklə yığılır — hər uqolnikə 4 şurup 4×16; deşik açılmır.' } };
const ePK = th => String(Math.round(+th * 10));
const edgePrice = (S, th) => { const v = S.edge.prices && S.edge.prices[ePK(th)]; return v !== undefined ? v : (+th >= 1 ? S.edge.pThick : S.edge.pThin); };
const mountOf = (c, S) => (c && c.backType === 'dvp' ? (c.backMount || S.backMount || 'nail') : c && c.backType === 'ldsp' ? 'confirmat' : 'none');
const joinOf = (c, S) => (c && JOINS[c.join] ? c.join : JOINS[S.join] ? S.join : 'confirmat');
// Mətbəx qaydaları (ümumi ayarlar): çıxış modulun kənarından ən azı edge mm içəridə; siyirmə / kargo qaydaları
function kitRules(S) {
  const k = S && isObj(S.kit) ? S.kit : {};
  return { edge: clamp(num(k.edge, 100), 0, 300), hobUnder: k.hobUnder === 'base' ? 'base' : 'drawers', hobSide: k.hobSide === 'drawers' ? 'drawers' : 'base',
    tallDr: k.tallDr !== false && k.tallDr !== 'false', narrowW: clamp(num(k.narrowW, 350), 150, 600), narrowFill: k.narrowFill === 'door' ? 'door' : 'cargo' };
}
function normSettings(s) {
  const out = deepMerge(DEFAULTS, s);
  // furnitura firması (mətbəx qurucusunda seçilməyibsə) və firmaların qiymətləri
  out.hwBrand = HW_BRANDS[out.hwBrand] ? out.hwBrand : 'std'; out.hwSoft = !!out.hwSoft;
  { const wp = isObj(out.wtPrices) ? out.wtPrices : {}, r = {}; Object.keys(wp).forEach(k => { if (WT_TYPES[k] && wp[k] !== '' && wp[k] !== null && isFinite(+wp[k])) r[k] = clamp(+wp[k], 0, 100000); }); out.wtPrices = r; }
  { const bp = isObj(out.hwBrandP) ? out.hwBrandP : {}, o2 = {}; Object.keys(HW_BRANDS).forEach(b => { const q = isObj(bp[b]) ? bp[b] : {}, r = {}; Object.keys(HW_ITEMS).forEach(k => { if (q[k] !== undefined && q[k] !== null && q[k] !== '' && isFinite(+q[k])) r[k] = clamp(+q[k], 0, 100000); }); if (Object.keys(r).length) o2[b] = r; }); out.hwBrandP = o2; }
  { const w0 = isObj(out.worktop) ? out.worktop : {}, st = (Array.isArray(w0.stock) ? w0.stock : [3000, 4100]).map(v => Math.round(clamp(num(v), 1000, 6000))).filter((v, i, a) => a.indexOf(v) === i).sort((a, b) => a - b).slice(0, 4);
    out.worktop = { stock: st.length ? st : [3000, 4100], wideD: clamp(num(w0.wideD, 1200), 700, 1500), kerf: clamp(num(w0.kerf, 4), 0, 10), bill: w0.bill === 'm' ? 'm' : 'sheet', cut: clamp(num(w0.cut, 15), 0, 1000), joint: clamp(num(w0.joint, 12), 0, 1000),
      plinthM: clamp(num(w0.plinthM, 6), 0, 1000), endCap: clamp(num(w0.endCap, 3), 0, 1000), apronM2: clamp(num(w0.apronM2, 0), 0, 10000), apronH: clamp(num(w0.apronH, 0), 0, 1200) }; }
  { const m0 = isObj(out.metal) ? out.metal : {}; out.metal = { stock: clamp(num(m0.stock, 6000), 1000, 12000), kerf: clamp(num(m0.kerf, 3), 0, 10), bill: m0.bill === 'bar' ? 'bar' : 'm', waste: clamp(num(m0.waste, 5), 0, 50) }; }
  out.kit = kitRules(out);
  if (!Array.isArray(out.materials) || !out.materials.length) out.materials = clone(DEFAULTS.materials);
  out.materials = out.materials.filter(isObj).map(m => {
    const r = Object.assign({ id: uid(), name: 'Material', t: 18, L: 2750, W: 1830, price: 0, m2: 0, color: '#e6e1d8', grain: false }, m);
    r.t = clamp(num(r.t, 18), 1, 60); r.L = clamp(num(r.L, 2750), 300, 6000); r.W = clamp(num(r.W, 1830), 300, 3000);
    r.price = Math.max(0, num(r.price)); r.m2 = Math.max(0, num(r.m2));
    if (!/^#[0-9a-f]{6}$/i.test(r.color)) r.color = '#e6e1d8';
    r.grain = !!r.grain; r.name = String(r.name).slice(0, 60);
    if (!(typeof r.img === 'string' && /^data:image\/(jpeg|png|webp);base64,/.test(r.img) && r.img.length < 900000)) delete r.img; r.tmm = clamp(num(r.tmm, 600), 100, 3000);
    if (r.id === 'dvp' && r.color.toLowerCase() === '#b48a5f') r.color = '#f1efe9'; // arxa divar ağ laminatlıdır
    return r;
  });
  // Hər mebel növü üçün standartlar: '*' — bütün şkaflar, digərləri — şablon adı
  const std = isObj(out.std) ? out.std : {}; out.std = {};
  Object.keys(std).forEach(k => { if ((k === '*' || PRESETS[k]) && isObj(std[k])) out.std[k] = pickStd(std[k]); });
  // PVC kromka: qalınlıq seçimləri, qiymətlər, kəsimdən çıxılma
  const ed = out.edge, okT = v => EDGE_TH.includes(+v) ? +v : null;
  ['front', 'facade', 'thin', 'drawer', 'plinth'].forEach(k => { const v = +ed[k]; ed[k] = v === 0 ? 0 : (okT(v) !== null ? v : (k === 'front' || k === 'facade' ? 2 : 0.4)); });
  if (!(s && s.edge && s.edge.sub)) ed.sub = s && s.edge && s.edge.subtract ? 'thick' : 'none';
  if (!['none', 'thick', 'all'].includes(ed.sub)) ed.sub = 'none';
  if (!JOINS[out.join]) out.join = 'confirmat';
  if (!['nail', 'groove'].includes(out.backMount)) out.backMount = 'nail';
  { const gr = isObj(out.groove) ? out.groove : {}; out.groove = { off: clamp(num(gr.off, 16), 4, 60), d: clamp(num(gr.d, 8), 3, 14), w: clamp(num(gr.w, 4), 2, 12), gap: clamp(num(gr.gap, 1), 0, 4) }; }
  ed.subtract = ed.sub !== 'none';
  ed.extra = clamp(num(ed.extra, 30), 0, 200); ed.waste = clamp(num(ed.waste, 0), 0, 50);
  ed.pThin = Math.max(0, num(ed.pThin, 0.5)); ed.pThick = Math.max(0, num(ed.pThick, 1.5));
  const pr = isObj(ed.prices) ? ed.prices : {}; ed.prices = {};
  EDGE_TH.forEach(t => { const v = parseFloat(pr[ePK(t)]); ed.prices[ePK(t)] = Number.isFinite(v) && v >= 0 ? v : (t >= 1 ? ed.pThick : ed.pThin); });
  for (const k of ['body', 'facade', 'back']) {
    if (!out.materials.find(m => m.id === out.def[k])) out.def[k] = (k === 'back' ? (out.materials.find(m => m.t <= 6) || out.materials[0]) : out.materials[0]).id;
  }
  return out;
}

function sec(o) {
  return Object.assign({ id: uid(), w: 0, shelves: 3, drawers: 0, dh: 0, fill: false, rod: false, gap: 350, doors: -1, mode: 'auto', items: [] }, o || {});
}

const PRESETS = {
  kupe: { label: 'Kupe şkaf', desc: 'Sürüşən qapılı qarderob', make: () => ({
    W: 2400, H: 2600, D: 600, top: 'between', bottom: 'between', plinth: { type: 'panel', h: 80 },
    backType: 'dvp', doors: { type: 'sliding', count: 0 }, drawerType: 'internal', antresol: 0,
    sections: [sec({ shelves: 5 }), sec({ rod: true, shelves: 1, gap: 380 }), sec({ rod: true, shelves: 1, gap: 380, drawers: 2 })] }) },
  hinged: { label: 'Petləli şkaf', desc: 'Açılan qapılı, antresollu', make: () => ({
    W: 1600, H: 2400, D: 580, top: 'between', bottom: 'between', plinth: { type: 'panel', h: 80 },
    backType: 'dvp', doors: { type: 'hinged', count: 0 }, drawerType: 'internal', antresol: 450,
    sections: [sec({ shelves: 4 }), sec({ rod: true, shelves: 0 })] }) },
  base: { label: 'Mətbəx alt modul', desc: '600 × 820 (+38 səth) × 580, ayaqlı', kitchen: 'base', make: () => ({
    W: 600, H: 820, D: 580, top: 'rails', bottom: 'under', plinth: { type: 'legs', h: 100 },
    backType: 'dvp', doors: { type: 'hinged', count: 0 }, drawerType: 'facade', antresol: 0, worktop: { on: true },
    sections: [sec({ shelves: 1, doors: 1 })] }) },
  baseDrawers: { label: 'Mətbəx alt — siyirməli', desc: '3 siyirmə, 600 × 820 × 580', kitchen: 'base', make: () => ({
    W: 600, H: 820, D: 580, top: 'rails', bottom: 'under', plinth: { type: 'legs', h: 100 },
    backType: 'dvp', doors: { type: 'none', count: 0 }, drawerType: 'facade', antresol: 0, worktop: { on: true },
    sections: [sec({ shelves: 0, drawers: 3, fill: true })] }) },
  sink: { label: 'Mətbəx alt — moyka altı', desc: 'Arxalıqsız, rəfsiz, 800 × 820 × 580', kitchen: 'base', make: () => ({
    W: 800, H: 820, D: 580, top: 'rails', bottom: 'under', plinth: { type: 'legs', h: 100 },
    backType: 'none', doors: { type: 'hinged', count: 0 }, drawerType: 'facade', antresol: 0, worktop: { on: true, sink: true },
    sections: [sec({ shelves: 0, doors: 2 })] }) },
  wall: { label: 'Mətbəx üst modul', desc: '800 × 720 × 320, altı 1450 mm', kitchen: 'wall', make: () => ({
    W: 800, H: 720, D: 320, elev: 1450, top: 'between', bottom: 'between', plinth: { type: 'none', h: 0 },
    backType: 'dvp', doors: { type: 'hinged', count: 0 }, drawerType: 'internal', antresol: 0,
    sections: [sec({ shelves: 2 })] }) },
  wallFtop: { label: 'Soyuducu üstü qutu', desc: '696 × 300 × 580, sərbəst soyuducunun üstündə', kitchen: 'ftop', make: () => ({
    W: 696, H: 300, D: 580, elev: 1850, top: 'between', bottom: 'between', plinth: { type: 'none', h: 0 },
    backType: 'dvp', doors: { type: 'hinged', count: 0 }, drawerType: 'internal', antresol: 0,
    sections: [sec({ shelves: 0 })] }) },
  wallAnt: { label: 'Mətbəx antresolu', desc: '800 × 350 × 320, üst modulların üstündə', kitchen: 'ant', make: () => ({
    W: 800, H: 350, D: 320, elev: 2170, top: 'between', bottom: 'between', plinth: { type: 'none', h: 0 },
    backType: 'dvp', doors: { type: 'hinged', count: 0 }, drawerType: 'internal', antresol: 0,
    sections: [sec({ shelves: 0 })] }) },
  wallHood: { label: 'Mətbəx üst — aspirator üstü', desc: '600 × 360 × 320, altı 1810 mm', kitchen: 'wall', make: () => ({
    W: 600, H: 360, D: 320, elev: 1810, top: 'between', bottom: 'between', plinth: { type: 'none', h: 0 },
    backType: 'dvp', doors: { type: 'hinged', count: 0 }, drawerType: 'internal', antresol: 0,
    sections: [sec({ shelves: 0, doors: 1 })] }) },
  tall: { label: 'Mətbəx penal (soba/soyuducu)', desc: '600 × 2170 × 580, ayaqlı', kitchen: 'tall', make: () => ({
    W: 600, H: 2170, D: 580, top: 'between', bottom: 'under', plinth: { type: 'legs', h: 100 },
    backType: 'dvp', doors: { type: 'hinged', count: 0 }, drawerType: 'facade', antresol: 0,
    sections: [sec({ shelves: 4, doors: 1 })] }) },
  drawers: { label: 'Komod', desc: 'Fasadlı siyirmələr', make: () => ({
    W: 900, H: 850, D: 450, top: 'over', bottom: 'between', plinth: { type: 'panel', h: 60 },
    backType: 'dvp', doors: { type: 'none', count: 0 }, drawerType: 'facade', antresol: 0,
    sections: [sec({ shelves: 0, drawers: 4, fill: true })] }) },
  kombi2: { label: 'Kombi şkafı, 2 qapı', desc: 'Balkon: kombi + rəfli bölmə', make: () => ({
    W: 1000, H: 2400, D: 450, top: 'between', bottom: 'between', plinth: { type: 'panel', h: 80 },
    backType: 'dvp', doors: { type: 'hinged', count: 0 }, drawerType: 'internal', antresol: 0,
    sections: [sec({ w: 560, shelves: 0, doors: 1, kombi: { on: true } }), sec({ shelves: 5, doors: 1 })] }) },
  kombi3: { label: 'Kombi şkafı, 3 qapı', desc: 'Ortada kombi, yanlarda rəf və süpürgə yeri', make: () => ({
    W: 1500, H: 2400, D: 450, top: 'between', bottom: 'between', plinth: { type: 'panel', h: 80 },
    backType: 'dvp', doors: { type: 'hinged', count: 0 }, drawerType: 'internal', antresol: 0,
    sections: [sec({ w: 450, shelves: 5, doors: 1 }), sec({ w: 560, shelves: 0, doors: 1, kombi: { on: true } }), sec({ shelves: 1, doors: 1 })] }) },
  kombi2d: { label: 'Kombi qutusu, 2 qapı', desc: 'Yalnız kombini örtür, qoşa qapı', make: () => ({
    W: 800, H: 2400, D: 450, top: 'between', bottom: 'between', plinth: { type: 'panel', h: 80 },
    backType: 'dvp', doors: { type: 'hinged', count: 0 }, drawerType: 'internal', antresol: 0,
    sections: [sec({ shelves: 0, doors: 2, kombi: { on: true } })] }) },
  open: { label: 'Açıq rəf', desc: 'Qapısız kitab rəfi', make: () => ({
    W: 800, H: 2000, D: 300, top: 'between', bottom: 'between', plinth: { type: 'panel', h: 60 },
    backType: 'dvp', doors: { type: 'none', count: 0 }, drawerType: 'internal', antresol: 0,
    sections: [sec({ shelves: 4 }), sec({ shelves: 4 })] }) },
  corner: { label: 'Künc şkafı (L)', desc: 'L-forma, iki divar boyunca', make: () => ({
    W: 1500, H: 2400, D: 580, top: 'between', bottom: 'between', plinth: { type: 'panel', h: 80 },
    backType: 'dvp', doors: { type: 'hinged', count: 0 }, drawerType: 'internal', antresol: 0,
    corner: { type: 'L', side: 'left', W2: 1200, D2: 0, shelves: 4, rod: 'A' }, sections: [sec()] }) },
  cornerDiag: { label: 'Diaqonal künc şkafı', desc: 'Küncü kəsik, qapısı çəp', make: () => ({
    W: 1000, H: 2400, D: 550, top: 'between', bottom: 'between', plinth: { type: 'panel', h: 80 },
    backType: 'dvp', doors: { type: 'hinged', count: 0 }, drawerType: 'internal', antresol: 0,
    corner: { type: 'diag', side: 'left', W2: 1000, D2: 0, shelves: 5, rod: 'none' }, sections: [sec()] }) },
  cornerBase: { label: 'Mətbəx künc modulu', desc: 'L-forma alt künc, 900 × 900 × 820', kitchen: 'base', make: () => ({
    W: 900, H: 820, D: 580, worktop: { on: true }, top: 'between', bottom: 'between', plinth: { type: 'legs', h: 100 },
    backType: 'dvp', doors: { type: 'hinged', count: 0 }, drawerType: 'internal', antresol: 0,
    corner: { type: 'L', side: 'left', W2: 900, D2: 0, shelves: 1, rod: 'none' }, sections: [sec()] }) },
  cornerWall: { label: 'Mətbəx üst künc modulu', desc: 'L-forma üst künc, 600 × 600 × 720', kitchen: 'wall', make: () => ({
    W: 600, H: 720, D: 320, elev: 1420, top: 'between', bottom: 'between', plinth: { type: 'none', h: 0 },
    backType: 'dvp', doors: { type: 'hinged', count: 0 }, drawerType: 'internal', antresol: 0,
    corner: { type: 'L', side: 'left', W2: 600, D2: 0, shelves: 2, rod: 'none', fold: true }, sections: [sec()] }) },
  cornerAnt: { label: 'Künc antresolu', desc: 'L-forma, üst künc modulunun üstündə', kitchen: 'ant', make: () => ({
    W: 600, H: 400, D: 320, elev: 2140, top: 'between', bottom: 'between', plinth: { type: 'none', h: 0 },
    backType: 'dvp', doors: { type: 'hinged', count: 0 }, drawerType: 'internal', antresol: 0,
    corner: { type: 'L', side: 'left', W2: 600, D2: 0, shelves: 0, rod: 'none' }, sections: [sec()] }) },
  reception: { label: 'Resepşn (yarımdairəvi)', desc: 'Əyri ön panel, qövs masa və piştaxta', free: true, make: () => freeTpl('reception') },
  tvstand: { label: 'TV stend', desc: '6 nümunə: oval, düz, asma, qüllə, yarımdairə, ayaqlı', free: true, make: () => freeTpl('tvstand') },
  slatWall: { label: 'Reyka panel (divar)', desc: 'Şaquli reykalar + arxalıq: en, reykanın eni, ara — sayı özü hesablanır', free: true, make: () => freeTpl('slatWall') },
  hallClassic: { label: 'Giriş: klassik, güzgülü', desc: 'Güzgülü 2 qapı, işıqlı niş (üst dolab, oturacaq siyirməsi), antresol, alt siyirmələr', free: true, make: () => freeTpl('hallClassic') },
  hallHooks: { label: 'Giriş: asılqanlı niş', desc: '2 qapılı dolab, güzgülü qapı, qarmaqlı niş və oturacaq, antresol', free: true, make: () => freeTpl('hallHooks') },
  hallReed: { label: 'Giriş: daraqlı + konsol', desc: 'Uzun tutacaqlı dolab, daraqlı antresol, işıqlı niş və asma konsol', free: true, make: () => freeTpl('hallReed') },
  hallSoft: { label: 'Giriş: yumşaq panel', desc: 'Yumşaq panelli niş, asılqan rəfi, oturacaq qutusu, siyirməli komod', free: true, make: () => freeTpl('hallSoft') },
  hallMirror: { label: 'Giriş: güzgü + yivli niş', desc: 'Güzgülü qapı, yivli arxalıqlı niş, qarmaqlar, alt siyirmələr', free: true, make: () => freeTpl('hallMirror') },
  hallSlatDark: { label: 'Giriş: reyka + boz dolab', desc: 'Boz 2 qapılı dolab, uzun tutacaq, qoz reyka divar, qarmaqlar, LED', free: true, make: () => freeTpl('hallSlatDark') },
  hallSlatLight: { label: 'Giriş: açıq palıd reyka', desc: 'Güzgü qapı, reyka divar, oturacaq + ayaqqabı rəfi, 2 siyirməli komod', free: true, make: () => freeTpl('hallSlatLight') },
  hallRound: { label: 'Giriş: oval rəflər', desc: 'Oval künclü açıq rəflər, güzgülü dolab, yumşaq panelli niş', free: true, make: () => freeTpl('hallRound') },
  hallSlatHooks: { label: 'Giriş: reyka + ayaqqabılıq', desc: 'Boz dolab, reyka divar, asılqan rəfi, oturacaq və açıq ayaqqabı rəfi', free: true, make: () => freeTpl('hallSlatHooks') },
  tvSym: { label: 'TV divarı (simmetrik)', desc: 'Ortada TV paneli və üst qaldırıcılı dolab, yanlarda işıqlı rəflər, altda bütöv tumba, kənarlarda hündür dolablar', free: true, make: () => freeTpl('tvSym') },
  tvWall: { label: 'TV divarı (reyka + vitrin)', desc: 'Reyka panel, LED-li TV paneli, asma tumba, işıqlı vitrin və penal — hər hissənin ölçüsü dəyişir', free: true, make: () => freeTpl('tvWall') },
  table: { label: 'Masa', desc: '5 nümunə: oval, düz, dairə, ayaqlı, yarımoval', free: true, make: () => freeTpl('table') },
  round: { label: 'Dairəvi jurnal masası', desc: 'Dairə üst və alt, çarpaz dayaq', free: true, make: () => freeTpl('round') },
  loft: { label: 'Metal stelaj (loft)', desc: 'Qara metal karkas + taxta rəflər, 7 nümunə', free: true, make: () => freeTpl('loft') },
  loftBook: { label: 'Metal kitab rəfi', desc: 'Yan nərdivan, arxada X bərkitmə', free: true, make: () => freeTpl('loftBook') },
  loftWall: { label: 'Metal divar rəfi', desc: 'Divara konsollu rəflər', free: true, make: () => freeTpl('loftWall') },
  loftLadder: { label: 'Nərdivan yanlı rəf', desc: 'Yanlarda pillə profillər, dirəklər yuxarı çıxır', free: true, make: () => freeTpl('loftLadder') },
  loftTower: { label: 'Dar qüllə + siyirmə', desc: 'Yanlarda X, altda siyirmə', free: true, make: () => freeTpl('loftTower') },
  loftSlats: { label: 'Şaquli millərlə rəf', desc: 'Ön və yanlarda şaquli millər', free: true, make: () => freeTpl('loftSlats') },
  loftCorner: { label: 'Künc rəfi (dörddəbir)', desc: 'Yarımdairə rəflər, yanlarda X', free: true, make: () => freeTpl('loftCorner') },
  loftHall: { label: 'Dəhliz: dolab + asılqan', desc: 'Altda 2 qapılı dolab, asılqan, üst rəf', free: true, make: () => freeTpl('loftHall') },
  loftStepCab: { label: 'Pilləli rəf + alt dolablar', desc: '2 sütun, pilləli rəflər, altda dolablar', free: true, make: () => freeTpl('loftStepCab') },
  loftTetris: { label: 'Tetris rəf (arakəsmə)', desc: '3 sütun, pilləli rəflər və kublar', free: true, make: () => freeTpl('loftTetris') },
  loftHoney: { label: 'Pətək rəf (altıbucaq)', desc: 'Altıbucaq metal naxış, pilləli rəflər', free: true, make: () => freeTpl('loftHoney') },
  loftSlatStep: { label: 'Millər + pilləli rəflər', desc: 'Qızılı, şaquli millər, növbəli rəflər', free: true, make: () => freeTpl('loftSlatStep') },
  deskLam: { label: 'Yazı masası (sadə)', desc: 'İki yan panel, arxa panel · 1200×750×600', free: true, make: () => freeTpl('deskLam') },
  deskLamPed: { label: 'Tumbalı yazı masası', desc: '3 siyirməli tumba · 1200×750×600', free: true, make: () => freeTpl('deskLamPed') },
  deskLamPed2: { label: 'İki tumbalı masa (ofis)', desc: '2 tumba, 6 siyirmə · 1600×750×700', free: true, make: () => freeTpl('deskLamPed2') },
  deskLamL: { label: 'Künc yazı masası (L)', desc: '1600 + 1200 qanad, dərinlik 600', free: true, make: () => freeTpl('deskLamL') },
  deskLamTop: { label: 'Üst rəfli yazı masası', desc: 'Nadstroyka ilə · ümumi hündürlük 1500', free: true, make: () => freeTpl('deskLamTop') },
  deskLamTower: { label: 'Masa + rəf qülləsi', desc: 'Yanında 4 rəfli qüllə · 1500×1500', free: true, make: () => freeTpl('deskLamTower') },
  deskMetU: { label: 'Loft masa (düzbucaqlı ayaq)', desc: 'Metal O-ayaq 40×20 + laminat üst', free: true, make: () => freeTpl('deskMetU') },
  deskMetTrap: { label: 'Loft masa (trapesiya ayaq)', desc: 'Maili metal ayaqlar', free: true, make: () => freeTpl('deskMetTrap') },
  deskMetX: { label: 'Loft masa (X ayaq)', desc: 'Çarpaz metal ayaqlar', free: true, make: () => freeTpl('deskMetX') },
  deskMetShelf: { label: 'Loft masa + yan rəf', desc: 'Bir tərəfdə 2 rəfli metal stelaj', free: true, make: () => freeTpl('deskMetShelf') },
  deskMetTop: { label: 'Loft masa + üst rəflər', desc: 'Masanın üstündə metal rəf · 1500', free: true, make: () => freeTpl('deskMetTop') },
  deskMetPed: { label: 'Loft masa + siyirməli tumba', desc: 'Metal karkas, laminat tumba', free: true, make: () => freeTpl('deskMetPed') },
  deskMetL: { label: 'Loft künc masa (L)', desc: 'Metal karkas, 1600 + 1300', free: true, make: () => freeTpl('deskMetL') },
  deskMetHyb2: { label: 'Tumba + üstdən keçən ayaq', desc: 'Qoşa metal çərçivə masa üstündən keçir', free: true, make: () => freeTpl('deskMetHyb2') },
  deskMetHyb: { label: 'Tumba + qoşa metal ayaq', desc: 'Laminat tumba, o biri tərəfdə qoşa metal çərçivə', free: true, make: () => freeTpl('deskMetHyb') },
  free: { label: 'Sərbəst konstruksiya', desc: 'Panelləri özünüz yığın: düz, dairə, oval, qövs', free: true, make: () => freeTpl('free') },
  blank: { label: 'Boş korpus', desc: 'Sıfırdan qurun', make: () => ({
    W: 1000, H: 2000, D: 550, top: 'between', bottom: 'between', plinth: { type: 'panel', h: 80 },
    backType: 'dvp', doors: { type: 'none', count: 0 }, drawerType: 'internal', antresol: 0,
    sections: [sec({ shelves: 3 })] }) },
};


// Standart kimi yadda saxlanan sahələr
const STD_KEYS = ['fit', 'join', 'backMount', 'backFit', 'top', 'bottom', 'ltop', 'abot', 'backType', 'drawerType', 'antMode', 'antJoint', 'body', 'facade', 'back', 'W', 'H', 'D', 'antresol'];
function pickStd(o) {
  const r = {};
  STD_KEYS.forEach(k => { if (o[k] !== undefined && o[k] !== null && o[k] !== '') r[k] = o[k]; });
  if (isObj(o.plinth)) { const pl = {}; ['type', 'h', 'front', 'sides', 'setback'].forEach(k => { if (o.plinth[k] !== undefined && o.plinth[k] !== '') pl[k] = o.plinth[k]; }); if (Object.keys(pl).length) r.plinth = pl; }
  if (isObj(o.handle)) r.handle = clone(o.handle);
  ['W', 'H', 'D', 'antresol'].forEach(k => { if (r[k] !== undefined) { const v = num(r[k]); if (v > 0 || (k === 'antresol' && v === 0)) r[k] = v; else delete r[k]; } });
  return r;
}
function applyStd(c, st, generic) {
  if (!isObj(st)) return c;
  Object.keys(st).forEach(k => {
    if (generic && kitchenOf(c) && /^(W|H|D|antresol|top|bottom|plinth|backType)$/.test(k)) return;
    if (k === 'plinth') c.plinth = Object.assign({}, c.plinth || {}, st.plinth);
    else if (k === 'handle') c.handle = clone(st.handle);
    else c[k] = clone(st[k]);
  });
  return c;
}
// Şablon vərəqəsindən əlavə olunanda hazır rəng (fasad / korpus / tutacaq) — mətbəx qurucusu bunu istifadə etmir
const TPL_LOOK = {
  kupe: ['ldsp-halifax', 'ldsp-cream'], hinged: ['ldsp-cream', 'ldsp-cream', 'bar-160', 'gold'], corner: ['ldsp-grey', 'ldsp-white', 'bar-160', 'black'], cornerDiag: ['ldsp-artisan', 'ldsp-white', 'bar-128', 'black'],
  kombi2: ['ldsp-grey', 'ldsp-white', 'bar-160', 'black'], kombi3: ['ldsp-sonoma', 'ldsp-white', 'bar-128', 'black'], kombi2d: ['ldsp-concrete', 'ldsp-anthr', 'bar-160', 'black'],
  drawers: ['ldsp-walnut', 'ldsp-walnut', 'bar-160', 'gold'], open: ['ldsp-craft', 'ldsp-craft'],
  tvSym: ['ldsp-cream', 'ldsp-wotan'], tvstand: ['ldsp-black', 'ldsp-wotan', 'bar-128', 'black'], table: ['ldsp-black', 'ldsp-walnut'], round: ['ldsp-anthr', 'ldsp-artisan'], reception: ['ldsp-white', 'ldsp-walnut'],
  deskLam: ['ldsp-artisan', 'ldsp-black'], deskLamPed: ['ldsp-sonoma', 'ldsp-anthr', 'bar-128', 'black'], deskLamPed2: ['ldsp-walnut', 'ldsp-black', 'bar-160', 'gold'], deskLamL: ['ldsp-craft', 'ldsp-white', 'bar-128', 'black'],
  deskLamTop: ['ldsp-wotan', 'ldsp-cream'], deskLamTower: ['ldsp-halifax', 'ldsp-white', 'bar-128', 'black'], deskMetU: ['ldsp-walnut'], deskMetTrap: ['ldsp-artisan'], deskMetX: ['ldsp-concrete'],
  deskMetShelf: ['ldsp-craft'], deskMetTop: ['ldsp-halifax'], deskMetPed: ['ldsp-wotan', 'ldsp-anthr', 'bar-128', 'black'], deskMetL: ['ldsp-walnut'], deskMetHyb: ['ldsp-sonoma', 'ldsp-anthr'], deskMetHyb2: ['ldsp-artisan', 'ldsp-white'],
  loft: ['ldsp-artisan'], loftBook: ['ldsp-walnut'], loftWall: ['ldsp-craft'], loftLadder: ['ldsp-halifax'], loftTower: ['ldsp-wotan'], loftSlats: ['ldsp-sonoma'], loftCorner: ['ldsp-walnut'],
  loftHall: ['ldsp-halifax', 'ldsp-black'], loftStepCab: ['ldsp-craft', 'ldsp-anthr', 'bar-128', 'black'], loftTetris: ['ldsp-artisan'], loftHoney: ['ldsp-wotan'], loftSlatStep: ['ldsp-walnut']
};
function tplLook(kind) {
  const L = TPL_LOOK[kind]; if (L) return { facade: L[0], body: L[1], handle: L[2] ? { id: L[2], fin: L[3] || 'black' } : null };
  if (VAN_KIND[kind]) { const T = VAN_TPL[VAN_KIND[kind]] || VAN_TPL.float; return { facade: T[0], body: T[1], handle: clone(T[2]) }; }   // moydadır
  if (SHOP_KIND[kind]) { const T = SHOP_TPL[SHOP_KIND[kind]] || SHOP_TPL.clothes; return { facade: T[0], body: T[1], handle: clone(T[2]) }; }   // mağaza
  if (WIC_KIND[kind]) { const T = WIC_TPL[WIC_KIND[kind]] || WIC_TPL.uClassic; return { facade: T[0], body: T[1], handle: clone(T[2]) }; }   // qarderob otağı
  if (LAU_KIND[kind]) { const T = LAU_TPL[LAU_KIND[kind]] || LAU_TPL.sideL; return { facade: T[0], body: T[1], handle: clone(T[2]) }; }   // çamaşırxana
  if (BED_KIND[kind]) { const T = BED_TPL[BED_KIND[kind]] || BED_TPL.classic; return { facade: T[0], body: T[1], handle: clone(T[2]) }; }   // yataq tumbaları
  if (TRU_KIND[kind]) { const T = TRU_TPL[TRU_KIND[kind]] || TRU_TPL.classic; return { facade: T[0], body: T[1], handle: clone(T[2]) }; }   // trümo
  if (HALL_KIND[kind] && HALL_TPL[HALL_KIND[kind]]) { const T = HALL_TPL[HALL_KIND[kind]]; return { facade: T.facade, body: T.body, handle: clone(T.handle) }; }   // dəhliz dolabı, qarderob
  const kt = PRESETS[kind] && kitchenOf({ kind }); if (!kt) return null;
  // mətbəx: iki rəngli — alt və penal antrasit, üst krem, korpus ağ
  return { facade: kt === 'wall' ? 'ldsp-cream' : 'ldsp-anthr', body: 'ldsp-white', handle: { id: 'bar-160', fin: 'black' } };
}
function newCabinet(kind, S, name, look) {
  const p = PRESETS[kind] || PRESETS.blank;
  const c = Object.assign({ id: uid(), kind, name: name || p.label, elev: 0, depthMode: 'total',
    body: S.def.body, facade: S.def.facade, back: S.def.back, niche: null }, p.make());
  { const L = look && tplLook(kind);
    if (L) { if (L.facade) c.facade = L.facade; if (L.body) c.body = L.body; if (L.handle) c.handle = Object.assign({}, c.handle || {}, L.handle); } }
  if (S.std) { applyStd(c, S.std['*'], true); applyStd(c, S.std[kind]); }
  return normCabinet(c, S);
}

/* Kupe qapı: bölgü (aşağıdan yuxarı: [hissə payı, 'a' — əsas doldurma | 'b' — ikinci]), doldurma, güzgünün tonu; profil rəngi/eni şkaf üzrə */
const KUPE_INS = { one: ['Bütöv', [[1, 'a']]], h2: ['2 hissə', [[0.5, 'a'], [0.5, 'b']]], h3: ['3 bərabər', [[1 / 3, 'a'], [1 / 3, 'b'], [1 / 3, 'a']]],
  c3: ['Ortası böyük', [[0.22, 'a'], [0.56, 'b'], [0.22, 'a']]], top: ['Üstdə zolaq', [[0.78, 'a'], [0.22, 'b']]], h4: ['4 hissə', [[0.25, 'a'], [0.25, 'b'], [0.25, 'a'], [0.25, 'b']]],
  h5: ['5 zolaq', [[0.2, 'a'], [0.2, 'b'], [0.2, 'a'], [0.2, 'b'], [0.2, 'a']]], ribs: ['Sıx zolaqlar (9)', Array.from({ length: 9 }, (_, i) => [1 / 9, i % 2 ? 'b' : 'a'])] };
const KUPE_FILL = { ldsp: 'LDSP', mirror: 'Güzgü', glass: 'Şüşə' };
const KUPE_MT = { '': 'Gümüşü', bronze: 'Bürünc', graphite: 'Qrafit' };
function kupeSegs(k, dh, S) {
  const okM = id => id && S.materials.some(m => m.id === id) ? id : null;
  const side = (f, gl, mt, matId) => ({ f: KUPE_FILL[f] ? f : 'ldsp', gl: GLASS_IDS.includes(gl) && gl !== 'mirror' ? gl : 'clear', mt: KUPE_MT[mt] !== undefined ? mt || '' : '', matId: okM(matId) });
  const A = side(k.fill, k.glass, k.mt, k.matId), B = side(k.fill2 || 'mirror', k.glass2, k.mt2, k.matId2), L = (KUPE_INS[k.ins] || KUPE_INS.one)[1];
  let y = 0; return L.map(([fr, ab], i) => { const h = i === L.length - 1 ? dh - y : r05(dh * fr), sg = Object.assign({ y, h }, ab === 'a' ? A : B); y += h; return sg; });
}
function normCabinet(c, S) {
  const d = { id: uid(), kind: 'blank', name: 'Şkaf', W: 1000, H: 2000, D: 550, elev: 0,
    body: S.def.body, facade: S.def.facade, back: S.def.back, top: 'between', bottom: 'between',
    plinth: { type: 'panel', h: 80 }, backType: 'dvp', doors: { type: 'none', count: 0 },
    drawerType: 'internal', antresol: 0, sections: [sec()], niche: null };
  const o = Object.assign(d, isObj(c) ? clone(c) : {});
  o.W = clamp(num(o.W, 1000), 150, 6000); o.H = clamp(num(o.H, 2000), 150, 3500); o.D = clamp(num(o.D, 550), 100, 1200);
  const legacyDepth = o.depthMode !== 'total';
  o.elev = clamp(num(o.elev), 0, 3000);
  { const kt = kitchenOf(o), K = kt && KSTD[kt];
    if (K) {
      // mətbəx modulu standart çərçivədən çıxmasın (məs. alt modul 2400 hündürlük ola bilməz)
      const fixed = [];
      const fit = (k, r) => { const v = clamp(o[k], r[0], r[1]); if (v !== o[k]) fixed.push(k); o[k] = v; };
      if (!isCornerKind(o.kind)) fit('W', K.Wr);
      fit('H', K.Hr); fit('D', K.Dr);
      if (K.elev[1] > 0) { const v = clamp(o.elev || K.elevStd[1], K.elev[0], K.elev[1]); if (v !== o.elev) fixed.push('elev'); o.elev = v; } else o.elev = 0;
      if (o.corner && isCornerKind(o.kind)) { o.W = clamp(o.W, kt === 'base' ? 800 : 450, 1300); }
      o.kfix = fixed.length ? fixed : undefined;
      const wt = isObj(o.worktop) ? o.worktop : {}; o.worktop = kt === 'base' ? { on: wt.on !== false, ...(WT_TYPES[wt.type] ? { type: wt.type } : {}), t: clamp(num(wt.t, 38), 10, 60), over: clamp(num(wt.over, 20), 0, 60), sink: !!wt.sink, col: typeof wt.col === 'string' && /^#[0-9a-f]{6}$/i.test(wt.col) ? wt.col : '#d9d4cb' } : undefined;
      if (o.worktop && num(wt.back) > 0) o.worktop.back = Math.round(clamp(num(wt.back), 0, 600));   // arxadan çıxıntı (ada / bar stolu)
      if (!o.worktop) delete o.worktop;
    } else delete o.worktop;
  }
  if (!['between', 'over', 'rails'].includes(o.top)) o.top = 'between';
  if (!['between', 'under'].includes(o.bottom)) o.bottom = 'between';
  o.plinth = Object.assign({ type: 'panel', h: 80 }, isObj(o.plinth) ? o.plinth : {});
  if (!['panel', 'legs', 'none', 'metal'].includes(o.plinth.type)) o.plinth.type = 'panel';
  // metal ayaqlı karkas: yalnız düz şkafda (künc və sərbəst növlərdə — adi ayaq)
  if (o.plinth.type === 'metal' && (isCornerKind(o.kind) || isFreeKind(o.kind))) o.plinth.type = 'legs';
  o.plinth.h = clamp(num(o.plinth.h, 80), 0, o.plinth.type === 'metal' ? 900 : 400);
  if (o.plinth.type === 'metal') {
    const pr = METAL_BY[o.plinth.prof];
    o.plinth.prof = pr && isTubeM(pr) && pr.a >= 15 ? pr.id : '40x40';
    o.plinth.fin = LEG_FIN[o.plinth.fin] && (LEG_FIN[o.plinth.fin].metal || o.plinth.fin === 'white') ? o.plinth.fin : 'black';
    o.plinth.frame = ['top', 'both', 'none'].includes(o.plinth.frame) ? o.plinth.frame : 'top';
  }
  o.plinth.front = !!o.plinth.front;
  o.plinth.setback = clamp(num(o.plinth.setback), 0, 200);
  o.plinth.sides = ['none', 'left', 'right', 'both'].includes(o.plinth.sides) ? o.plinth.sides : 'none';
  o.plinth.mat = ['body', 'facade'].includes(o.plinth.mat) ? o.plinth.mat : null;
  { const lg = isObj(o.plinth.leg) ? o.plinth.leg : {}; o.plinth.leg = { style: LEG_BY[lg.style] ? lg.style : 'std', fin: LEG_FIN[lg.fin] ? lg.fin : (LEG_BY[lg.style] || LEGS[0]).fin, d: clamp(num(lg.d, 0), 0, 120), n: clamp(int(lg.n), 0, 12) }; }
  o.wall = Object.assign({ bh: 0, bt: 15, lh: 0, lt: 15, rh: 0, rt: 15 }, isObj(o.wall) ? o.wall : {});
  ['bh', 'lh', 'rh'].forEach(k => { o.wall[k] = clamp(num(o.wall[k]), 0, 300); });
  ['bt', 'lt', 'rt'].forEach(k => { o.wall[k] = clamp(num(o.wall[k], 15), 0, 60); });
  if (!['dvp', 'ldsp', 'none'].includes(o.backType)) o.backType = 'dvp';
  o.trim = Object.assign({ l: 0, r: 0, top: 0, mat: 'facade', back: true }, isObj(o.trim) ? o.trim : {});
  ['l', 'r', 'top'].forEach(k => { o.trim[k] = clamp(num(o.trim[k]), 0, 400); });
  o.trim.mat = o.trim.mat === 'body' ? 'body' : 'facade'; o.trim.back = o.trim.back !== false;
  o.doors = Object.assign({ type: 'none', count: 0 }, isObj(o.doors) ? o.doors : {});
  if (!['none', 'hinged', 'sliding'].includes(o.doors.type)) o.doors.type = 'none';
  o.doors.count = clamp(int(o.doors.count), 0, 8);
  if (!['internal', 'facade'].includes(o.drawerType)) o.drawerType = 'internal';
  if (!JOINS[o.join]) delete o.join;
  o.obst = (Array.isArray(o.obst) ? o.obst : []).filter(isObj).slice(0, 10).map(b => { const ty = ['pipe', 'beam'].includes(b.type) ? b.type : 'column';
    const r = { id: b.id || uid(), type: ty, x: clamp(num(b.x), -500, 6500), w: clamp(num(b.w, ty === 'pipe' ? 50 : ty === 'beam' ? (o.W || 2000) : 400), 10, ty === 'beam' ? 7000 : 2000), d: clamp(num(b.d, ty === 'pipe' ? 40 : ty === 'beam' ? 250 : 300), 0, 1500) };
    if (ty === 'beam') r.y = clamp(num(b.y, (o.H || 2400) - 250), 0, 4000);
    return r; });
  if (isFreeKind(o.kind)) {
    if (isObj(o.gen) && GEN[o.gen.t]) { const G = GEN[o.gen.t], g0 = o.gen; o.gen = { t: g0.t, v: G.v[g0.v] ? g0.v : Object.keys(G.v)[0], W: clamp(num(g0.W, G.def.W), 300, 6000), H: clamp(num(g0.H, G.def.H), 150, 2600), D: clamp(num(g0.D, G.def.D), 150, 2000), edited: !!g0.edited,
        dmat: typeof g0.dmat === 'string' && (!S || S.materials.some(m => m.id === g0.dmat)) ? g0.dmat.slice(0, 40) : '', dsty: g0.dsty === 'xonca' ? 'xonca' : 'flat', dpat: CNC_IDS.includes(g0.dpat) ? g0.dpat : 'classic', df: clamp(num(g0.df), 0, 300), gold: !!g0.gold };
      if (g0.t === 'desk' && o.gen.H < 450) o.gen.H = 450;   // masa 450 mm-dən alçaq olmur (tumba və siyirmələr sığmır)
      if (g0.t === 'tv' && o.gen.v === 'media') o.gen = Object.assign(o.gen, tvMediaNorm(g0, S));
      if (g0.t === 'tv' && o.gen.v === 'sym') o.gen = Object.assign(o.gen, tvSymNorm(g0));
      if (g0.t === 'hall') o.gen = Object.assign(o.gen, hallNorm(g0, S, o.gen.v));
      if (g0.t === 'van') o.gen = Object.assign(o.gen, vanNorm(g0, S, o.gen.v));
      if (g0.t === 'tru') o.gen = Object.assign(o.gen, truNorm(g0, S, o.gen.v));
      if (g0.t === 'lau') o.gen = Object.assign(o.gen, lauNorm(g0, S, o.gen.v));
      if (g0.t === 'bed') o.gen = Object.assign(o.gen, bedNorm(g0, S, o.gen.v));
      if (g0.t === 'wic') o.gen = Object.assign(o.gen, wicNorm(g0, S, o.gen.v));
      if (g0.t === 'shop') o.gen = Object.assign(o.gen, shopNorm(g0, S, o.gen.v));
      if (g0.t === 'van' || g0.t === 'tru' || g0.t === 'lau' || g0.t === 'bed' || g0.t === 'wic' || g0.t === 'shop') normGlaze(g0, o.gen);   // qapılara güzgü / pəncərə
      if (g0.t === 'slat') o.gen = Object.assign(o.gen, slatNorm(g0, S), { H: clamp(num(g0.H, 2700), 300, 3200), W: clamp(num(g0.W, 600), 60, 6000) });
      if (g0.t === 'desk') { const okP = id => METAL_BY[id] && !METAL_BY[id].strip && !METAL_BY[id].rod;
        Object.assign(o.gen, { H: clamp(o.gen.H, 450, 1200), D: clamp(o.gen.D, 300, 1200), side: g0.side === 'L' ? 'L' : 'R', nd: clamp(int(g0.nd || 3), 1, 5), tw: clamp(num(g0.tw, 400), 300, 700), L2: clamp(num(g0.L2, 1200), 600, 3000),
          ht: clamp(num(g0.ht, 1500), 900, 2600), n: clamp(int(g0.n || 2), 1, 6), mod: g0.mod === undefined ? true : !!(+g0.mod || g0.mod === true), tk: ['front', 'perim'].includes(g0.tk) ? g0.tk : 'none',
          prof: okP(g0.prof) ? g0.prof : G.def.prof, fprof: okP(g0.fprof) ? g0.fprof : G.def.fprof, fin: LEG_FIN[g0.fin] && LEG_FIN[g0.fin].color ? g0.fin : G.def.fin, ws: parseFloat(g0.ws) > 0 ? Math.min(3, parseFloat(g0.ws)) : 0 }); }
      if (g0.t === 'loft') { const okP = id => METAL_BY[id] && !METAL_BY[id].strip && !METAL_BY[id].rod;
        Object.assign(o.gen, { n: clamp(int(g0.n || G.def.n), 2, 10), prof: okP(g0.prof) ? g0.prof : G.def.prof, fprof: okP(g0.fprof) ? g0.fprof : (okP(g0.prof) ? g0.prof : G.def.prof), fin: LEG_FIN[g0.fin] && LEG_FIN[g0.fin].color ? g0.fin : G.def.fin, ws: parseFloat(g0.ws) > 0 ? Math.min(3, parseFloat(g0.ws)) : 0,
          bpat: BRACE_PAT[g0.bpat] ? g0.bpat : (g0.v === 'rackX' ? 'x' : g0.v === 'book' ? 'x' : 'none'), spat: BRACE_PAT[g0.spat] ? g0.spat : (g0.v === 'rackX' ? 'x' : 'none'), bmat: METAL_BY[g0.bmat] ? g0.bmat : 'Ø8', bscope: g0.bscope === 'level' ? 'level' : 'full', nb: clamp(int(g0.nb || 2), 1, 8), tk: ['front', 'perim'].includes(g0.tk) ? g0.tk : 'none',
          sfit: g0.sfit === 'notch' ? 'notch' : 'inside', fmode: g0.fmode === 'sides' ? 'sides' : 'full',
          bsc: (g0.bsc || g0.bscope) === 'level' ? 'level' : 'full', ssc: (g0.ssc || g0.bscope) === 'level' ? 'level' : 'full',
          cover: !!g0.cover,
          // forma (yalnız sadə stelaj): düz, tağ (yuxarısı qövs), kapsul (yan çərçivələr yumru); kapsulda barmaqlıq; altda sokl paneli
          shape: (g0.v === 'rack' || g0.v === 'rackX') && LOFT_SHAPE[g0.shape] ? g0.shape : 'rect', ah: Math.round(clamp(num(g0.ah, 0), 0, 1300)),
          grill: ['mid', 'ends', 'all'].includes(g0.grill) ? g0.grill : 'none', gn: clamp(int(g0.gn || 5), 1, 12), base: g0.base === 'front' ? 'front' : 'none',
          gmode: g0.gmode === 'custom' ? 'custom' : 'eq', gaps: (Array.isArray(g0.gaps) ? g0.gaps : []).slice(0, 12).map(x => clamp(num(x, 0), 0, 2600)), ch: clamp(num(g0.ch, 0), 0, 2600), cd: clamp(num(g0.cd, 0), 0, 3000), y0: clamp(num(g0.y0, 0), 0, 1000),
          // eskizdən: rəf səviyyələri (üst səthsiz) və ara dirəklərin mərkəzləri — yalnız sadə stelajda
          ys: (g0.v === 'rack' || g0.v === 'rackX') && Array.isArray(g0.ys) ? g0.ys.slice(0, 20).map(v => Math.round(num(v, -1))).filter(v => v >= 0 && v <= 2600) : undefined,
          segs: (g0.v === 'rack' || g0.v === 'rackX') && Array.isArray(g0.segs) ? g0.segs.filter(isObj).slice(0, 40).map(q => { const c = v => Math.round(clamp(num(v), -100, 6100));
            if (q.t === 'v') return { t: 'v', x: c(q.x), y0: c(q.y0), y1: c(q.y1) };
            if (q.t === 'd') return { t: 'd', x0: c(q.x0), y0: c(q.y0), x1: c(q.x1), y1: c(q.y1) };
            if (q.t === 'o') return { t: 'o', cx: c(q.cx), cy: c(q.cy), rx: Math.round(clamp(num(q.rx), 30, 3000)), ry: Math.round(clamp(num(q.ry), 30, 3000)) };
            if (q.t === 'a') { const x0 = c(Math.min(q.x0, q.x1)), x1 = c(Math.max(q.x0, q.x1)); return x1 - x0 >= 100 ? { t: 'a', x0, x1, y: c(q.y), h: Math.round(clamp(num(q.h), 30, 2000)) } : null; }
            if (q.t === 'r') { const x0 = c(Math.min(q.x0, q.x1)), x1 = c(Math.max(q.x0, q.x1)), y0 = c(Math.min(q.y0, q.y1)), y1 = c(Math.max(q.y0, q.y1)); return x1 - x0 >= 40 && y1 - y0 >= 40 ? { t: 'r', x0, y0, x1, y1 } : null; }
            return null; }).filter(Boolean) : undefined,
          cols: (g0.v === 'rack' || g0.v === 'rackX') && Array.isArray(g0.cols) ? g0.cols.slice(0, 12).map(v => Math.round(num(v, -1))).filter(v => v > 0 && v < 6000).sort((a, b) => a - b) : undefined,
          fix: g0.fix === 'direct' ? 'direct' : 'frame', fr: loftFrame(Object.assign({}, g0, { fix: 'frame' })), cprof: METAL_BY[g0.cprof] && !METAL_BY[g0.cprof].rod && !METAL_BY[g0.cprof].strip ? g0.cprof : '',
          cb: (Array.isArray(g0.cb) ? g0.cb : []).slice(0, 24).filter(isObj).map(q => { if (q.u1 !== undefined) return { f: ['back', 'front', 'left', 'right'].includes(q.f) ? q.f : 'back', u1: clamp(num(q.u1), -100, 6100), y1: clamp(num(q.y1), 0, 2700), u2: clamp(num(q.u2), -100, 6100), y2: clamp(num(q.y2), 0, 2700), p: q.p === 'x' ? 'x' : 'half' };
            const ua = q.ua === 0 || q.ua === 1 ? q.ua : (q.fl ? 1 : 0), ub = q.ub === 0 || q.ub === 1 ? q.ub : 1 - ua;
            return { f: ['back', 'front', 'left', 'right'].includes(q.f) ? q.f : 'back', a: clamp(int(q.a || 0), 0, 10), b: clamp(int(q.b === undefined ? 1 : q.b), 0, 10), p: q.p === 'x' ? 'x' : 'half', ua, ub }; }) }); } } else delete o.gen;
    o.panels = (Array.isArray(o.panels) ? o.panels : []).slice(0, 1000).map(p => normFreePanel(p, S));
    o.depthMode = 'total';
    if (S) { const fb = buildFree(o, S); o.W = Math.round(fb.W); o.H = Math.round(fb.H); o.D = Math.round(fb.D); }
  } else delete o.panels;
  { const f = isObj(o.fit) ? o.fit : {}, ok = v => v === 'in' ? 'in' : 'over'; o.fit = { l: ok(f.l), r: ok(f.r), t: ok(f.t), b: ok(f.b), m: ok(f.m) }; }
  { const so = isObj(o.sideOff) ? o.sideOff : {}; o.sideOff = { l: clamp(num(so.l), -40, 150), r: clamp(num(so.r), -40, 150) }; }
  if (!['nail', 'groove'].includes(o.backMount)) delete o.backMount;
  // LDSP arxalıq: 'inset' — yanların arasında (əvvəlki kimi), 'over' — yanların, üstün və altın arxasına vurulur
  if (o.backType !== 'ldsp' || o.backFit !== 'over') delete o.backFit;
  if ((o.backIn === false || o.backIn === 0 || o.backIn === '0') && Array.isArray(o.panels)) o.backIn = false; else delete o.backIn;   // sərbəst / nümunə şkafı: laminat arxa içəridən (standart) və ya arxadan üstə
  { const q = clamp(int(o.qty, 1), 1, 999); if (q > 1) o.qty = q; else delete o.qty; }
  o.slide = o.slide === 'under' ? 'under' : 'side';
  // kupe profili: rəng ('' — fasadın rəngi, əvvəlki kimi) və eni (20 nazik / 45 enli tutacaq profil)
  if (PROF_COLORS.some(q => q[0] === o.kpc)) { if (+o.kpw !== 45) o.kpw = 20; } else { delete o.kpc; delete o.kpw; }
  const mods = {};
  if (isObj(o.mods)) Object.keys(o.mods).slice(0, 300).forEach(k => {
    const m = o.mods[k];
    if (!isObj(m) || !/^[\w:.-]{1,80}$/.test(k)) return;
    const r = { Wd: Math.max(0, num(m.Wd)), L: Math.max(0, num(m.L)), align: ['left', 'center', 'right'].includes(m.align) ? m.align : 'left',
      r: clamp(num(m.r), 0, 1000), corners: [0, 1, 2, 3].map(i => !!(Array.isArray(m.corners) && m.corners[i])),
      holes: (Array.isArray(m.holes) ? m.holes : []).filter(isObj).slice(0, 30).map(h => ({ id: h.id || uid(), d: clamp(num(h.d), 0, 500), u: Math.max(0, num(h.u)), v: Math.max(0, num(h.v)) })),
      note: String(m.note || '').slice(0, 120) };
    if (['flat', 'cnc', 'glass', 'alu'].includes(m.style)) r.style = m.style;
    if (m.style === 'frame') { r.style = 'cnc'; r.cnc = { p: 'frame', f: num(m.frame) > 0 ? clamp(num(m.frame), 10, 200) : 0, s: 0 }; }
    if (isObj(m.cnc)) { r.cnc = { p: CNC_IDS.includes(m.cnc.p) ? m.cnc.p : 'classic', f: clamp(num(m.cnc.f), 0, 300), s: clamp(num(m.cnc.s), 0, 500) }; if (m.cnc.gold) r.cnc.gold = true; }
    // qapı: petlə tərəfi, zamok, profil, şüşənin rəngi, fasadın rəngi
    if (m.hside === 'L' || m.hside === 'R') r.hside = m.hside;
    if (isObj(m.lock) && LOCK_BY[m.lock.t]) r.lock = { t: m.lock.t, y: clamp(num(m.lock.y), 0, 3000) };
    if (isObj(m.prof)) r.prof = { c: PROF_COLORS.some(q => q[0] === m.prof.c) ? m.prof.c : 'silver', w: +m.prof.w === 45 ? 45 : 20 };
    if (typeof m.gcol === 'string' && /^#[0-9a-f]{6}$/i.test(m.gcol)) r.gcol = m.gcol.toLowerCase();
    if (typeof m.col === 'string' && /^#[0-9a-f]{6}$/i.test(m.col)) { r.col = m.col.toLowerCase(); r.colName = String(m.colName || FAC_COL_NAME[r.col] || '').slice(0, 40); }
    if (['ldsp', 'mirror', 'glass'].includes(m.fill)) r.fill = m.fill;
    if (['ldsp', 'mirror', 'glass'].includes(m.fill2)) r.fill2 = m.fill2;
    if (KUPE_INS[m.ins] && m.ins !== 'one') r.ins = m.ins;
    if (GLASS_IDS.includes(m.glass2)) r.glass2 = m.glass2;
    if (m.mt && KUPE_MT[m.mt]) r.mt = m.mt;
    if (m.mt2 && KUPE_MT[m.mt2]) r.mt2 = m.mt2;
    if (typeof m.matId2 === 'string' && m.matId2) r.matId2 = m.matId2.slice(0, 60);
    if (GLASS_IDS.includes(m.glass)) r.glass = m.glass;
    if (m.grain === 'h' || m.grain === 'v') r.grain = m.grain;
    if (typeof m.matId === 'string' && m.matId) r.matId = m.matId.slice(0, 60);
    if (num(m.frame) > 0) r.frame = clamp(num(m.frame), 10, 200);
    normGlaze(m, r);
    if (int(m.hingeN) >= 2) r.hingeN = clamp(int(m.hingeN), 2, 7);
    if (Array.isArray(m.hingePos)) r.hingePos = m.hingePos.slice(0, 7).map(v => clamp(num(v), 0, 3000));
    if (isObj(m.handle)) r.handle = normHandle(m.handle, o.handle);
    if (num(m.fw) > 0) r.fw = clamp(num(m.fw), 30, 3000);
    if (num(m.fh) > 0) r.fh = clamp(num(m.fh), 30, 3000);
    // kənarlardan böyütmə/kiçiltmə (mm): x0 sol, x1 sağ, y0 alt, y1 üst, z0 arxa, z1 ön
    if (isObj(m.ext)) { const e = {}; ['x0', 'x1', 'y0', 'y1', 'z0', 'z1'].forEach(q => { const v = Math.round(clamp(num(m.ext[q]), -2000, 2000) * 2) / 2; if (v) e[q] = v; }); if (Object.keys(e).length) r.ext = e; }
    if (Array.isArray(m.edges) && m.edges.length === 4) r.edges = m.edges.map(v => (+v === 0 || EDGE_TH.includes(+v)) ? +v : 0);
    mods[k] = r;
  });
  o.mods = mods;
  o.wall = o.wall === 'B' ? 'B' : 'A';
  // ölçülmüş otaqda yeri: pw — divarın nömrəsi (0 = A …), -1 = otağın ortasında (px, pz, prot); pgap — özündən əvvəl boşluq
  o.pw = clamp(int(o.pw, 0), -1, 15); o.pgap = clamp(num(o.pgap), 0, 20000);
  if (!['dw', 'fridge', 'wm', 'wmf'].includes(o.appl)) delete o.appl;   // wm — quraşdırılan paltaryuyan (yalnız fasad), wmf — sərbəst (heç nə kəsilmir, səth qalır)
  if (o.kis) o.kis = true; else delete o.kis;
  // mətbəx qurucusunun modul növü (soyuducu, plitə …) — qurulandan sonra xüsusiyyətlərini dəyişmək üçün
  if (!KROLES.includes(o.krole)) delete o.krole;
  // sabitlənmiş yer: divar (wi) və şkafın mərkəzi (c) divarın düzülmə başlanğıcından, mm — şkaflar dəyişsə də yerində qalır
  if (isObj(o.pin) && Number.isFinite(+o.pin.c)) o.pin = { wi: clamp(int(o.pin.wi, 0), 0, 15), c: clamp(num(o.pin.c), 0, 30000) }; else delete o.pin;
  if (o.knoOven) o.knoOven = true; else delete o.knoOven;
  if (o.kantT) o.kantT = true; else delete o.kantT;   // penalın üstündəki antresol
  // dekor yan panel (mətbəxdə açıq qalan yan): fasad materialından, döşəmədən şkafın üstünə qədər, qapıların önünə qədər
  if (['l', 'r', 'both'].includes(o.sidePanel) && !isCornerKind(o.kind) && !isFreeKind(o.kind)) { /* saxlanır */ } else delete o.sidePanel;
  // mətbəx avadanlığının görüntüsü (soyuducu, duxovka, plitə …): yalnız göstərmək üçün — kəsimə / hesaba düşmür; şkafın öz koordinatında
  if (Array.isArray(o.kapp)) { const n = (v, a, b) => Math.round(clamp(num(v), a, b));
    o.kapp = o.kapp.filter(q => isObj(q) && KAPP[q.t]).slice(0, 8).map(q => Object.assign({ t: q.t, x: n(q.x, -3000, 6000), y: n(q.y, -3000, 4000), z: n(q.z, -500, 2000), w: n(q.w, 20, 3000), h: n(q.h, 5, 3000), d: n(q.d, 20, 2000), col: KAPP_COL[q.col] ? q.col : 'inox' },
      q.top ? { top: true } : {}, q.hid ? { hid: true } : {}, q.gas ? { gas: true } : {}, ['built', 'chimney', 'incline'].includes(q.k) ? { k: q.k } : {}, int(q.doors) === 2 ? { doors: 2 } : {}));
    if (!o.kapp.length) delete o.kapp; } else delete o.kapp;
  if (o.nicheFloor) o.nicheFloor = true; else delete o.nicheFloor;
  if (o.klift === 'HK') o.klift = 'HK'; else delete o.klift;
  if (o.hingeFlip) o.hingeFlip = true; else delete o.hingeFlip;
  if (o.ksink) o.ksink = true; else delete o.ksink;
  if (o.kglass === 'alu' || o.kglass === 'glass') o.kglass = o.kglass; else delete o.kglass;
  if (num(o.gola) > 0) o.gola = Math.round(clamp(num(o.gola), 15, 60)); else delete o.gola;
  // asma modul, tutacaqsız: fdrop — qapı korpusdan aşağı düşür (barmaq altdan tutur); golaU — qapı altdan qısa, altında gola profil
  if (num(o.fdrop) > 0) o.fdrop = Math.round(clamp(num(o.fdrop), 10, 50)); else delete o.fdrop;
  if (num(o.golaU) > 0) o.golaU = Math.round(clamp(num(o.golaU), 15, 60)); else delete o.golaU;   // üst modul: qapı qaldırıcı mexanizmlə (petləsiz)
  if (isObj(o.kacc)) { const a = {}; Object.keys(o.kacc).forEach(k => { if (HW_ITEMS[k] && num(o.kacc[k]) > 0) a[k] = Math.round(clamp(num(o.kacc[k]), 0, 100) * 10) / 10; }); if (Object.keys(a).length) o.kacc = a; else delete o.kacc; } else delete o.kacc;   // mətbəx qurucusundan gəlib (yenidən qurulanda əvəz olunur)
  o.px = clamp(num(o.px, 1000), -30000, 30000); o.pz = clamp(num(o.pz, 1000), -30000, 30000); o.prot = ((Math.round(num(o.prot)) % 360) + 360) % 360;
  // Dərinlik həmişə ümumi ölçüdür (qapı/fasad və DVP daxil). Köhnə «yalnız korpus» şkaflar bir dəfə çevrilir — korpus eyni qalır
  if (legacyDepth && S && !isCornerKind(o.kind)) {
    try {
      const hasFront = o.doors && (o.doors.type === 'hinged' || (o.drawerType === 'facade' && o.doors.type !== 'sliding' && (o.sections || []).some(s => s.drawers > 0)));
      o.D = o.D + (hasFront ? matById(S, o.facade).t : 0) + (o.backType === 'dvp' ? matById(S, o.back).t : 0);
    } catch (e) { /* materiallar yoxdursa olduğu kimi */ }
  }
  o.depthMode = 'total';
  if (isCornerKind(o.kind)) {
    const k = isObj(o.corner) ? o.corner : {};
    o.corner = { type: k.type === 'diag' ? 'diag' : 'L', side: k.side === 'right' ? 'right' : 'left', W2: clamp(num(k.W2, 1200), 300, 4000), D2: clamp(num(k.D2), 0, 1200),
      shelves: clamp(int(k.shelves === undefined ? 4 : k.shelves), 0, 12), rod: ['none', 'A', 'B', 'both'].includes(k.rod) ? k.rod : 'none',
      dA: clamp(int(k.dA === undefined ? -1 : k.dA), -1, 6), dB: clamp(int(k.dB === undefined ? -1 : k.dB), -1, 6), dD: clamp(int(k.dD === undefined ? -1 : k.dD), -1, 2),
      // qatlanan qapı (L-forma): bir qanadın qapısı divar ucundan petlələnir, o birisi ona küncdə 90° künc petləsi ilə bağlanır; tutacaq sərbəst ucda
      fold: k.dmode === 'fold' ? true : k.dmode === 'sep' ? false : !!k.fold,
      // L-formada alt / üst panel və rəflər: A qanadı uzun (B ona söykənir), B uzun, və ya CNC-də bütöv L detal
      joint: ['A', 'B', 'cnc'].includes(k.joint) ? k.joint : 'A',
      // ayrı qapılarda iç küncdə planka (qapılar küncdə bir-birinə dəyməsin), mm
      cplank: clamp(int(k.cplank), 0, 200),
      // ayrı qapılarda hər qapının petlə tərəfi (küncdən başlayaraq): c — küncə yaxın kənar, o — uzaq kənar, - — avtomatik
      hA: String(k.hA || '').replace(/[^co-]/g, '').slice(0, 6), hB: String(k.hB || '').replace(/[^co-]/g, '').slice(0, 6) };
    if (o.doors.type === 'sliding') o.doors.type = 'hinged';
  }
  o.handle = normHandle(o.handle);
  o.antresol = clamp(num(o.antresol), 0, 1500);
  o.antMode = o.antMode === 'box' ? 'box' : 'shared';
  o.antJoint = ['full', 'lowRails', 'antRails'].includes(o.antJoint) ? o.antJoint : 'full';
  // antresol qutusu: aşağı korpusun üstü və antresolun altı ayrıca seçilir (köhnə antJoint-dən köçürülür)
  if (!['between', 'over', 'rails'].includes(o.ltop)) o.ltop = o.antJoint === 'lowRails' ? 'rails' : 'between';
  if (!['between', 'under', 'rails'].includes(o.abot)) o.abot = o.antJoint === 'antRails' ? 'rails' : 'between';
  o.antJoint = o.ltop === 'rails' ? 'lowRails' : o.abot === 'rails' ? 'antRails' : 'full';
  if (!Array.isArray(o.sections) || !o.sections.length) o.sections = [sec()];
  o.sections = o.sections.slice(0, 12).map(s => {
    const r = sec(isObj(s) ? s : {});
    r.w = Math.max(0, num(r.w)); r.shelves = clamp(int(r.shelves), 0, 30); r.drawers = clamp(int(r.drawers), 0, 12);
    r.dh = Math.max(0, num(r.dh)); r.fill = !!r.fill; r.rod = !!r.rod; r.gap = clamp(num(r.gap, 350), 100, 1500);
    r.doors = clamp(int(r.doors, -1), -1, 4);
    r.adoors = clamp(int(r.adoors, -1), -1, 4);   // antresol qapısı: -1 = əsas qapı kimi (standart), 0 = yoxdur
    r.mode = r.mode === 'manual' ? 'manual' : 'auto';
    r.items = (Array.isArray(r.items) ? r.items : []).filter(isObj).slice(0, 40).map(it => ({
      id: it.id || uid(), type: ['shelf', 'drawer', 'rod', 'acc'].includes(it.type) ? it.type : 'shelf',
      from: ['top', 'below', 'above'].includes(it.from) ? it.from : 'bottom', at: clamp(num(it.at), 0, 3500),
      count: clamp(int(it.count, 1), 1, 12), h: it.type === 'acc' ? clamp(num(it.h, (ACC[it.acc] || ACC.tray).h), 20, 1500) : clamp(num(it.h, 200), 60, 800),
      ...(it.type === 'acc' ? { acc: ACC[it.acc] ? it.acc : 'tray' } : {}) }));
    r.kombi = normKombi(r.kombi);
    // qapı zonaları (eskizdə seçilən yerlər): varsa bölmənin qapıları yalnız bu zonalardadır; [] — qapısız
    if (Array.isArray(r.dz)) r.dz = r.dz.filter(isObj).slice(0, 12).map(z => { const q = { y0: r05(clamp(num(z.y0), -100, 3600)), y1: r05(clamp(num(z.y1), -100, 3600)), k: clamp(int(z.k, 1), 1, 4) };
      if (Number.isFinite(+z.x0) && z.x0 !== null) q.x0 = r05(clamp(num(z.x0), -100, 6100)); if (Number.isFinite(+z.x1) && z.x1 !== null) q.x1 = r05(clamp(num(z.x1), -100, 6100)); if (z.h === 'L' || z.h === 'R') q.h = z.h; q.id = typeof z.id === 'string' && /^[\w-]{1,24}$/.test(z.id) ? z.id : uid(); return q; }).filter(z => z.y1 - z.y0 >= 100 && (z.x0 === undefined || z.x1 === undefined || z.x1 - z.x0 >= 100));
    else delete r.dz;
    return r;
  });
  { let seen = false; o.sections.forEach(s2 => { if (s2.kombi && seen) s2.kombi = null; if (s2.kombi) seen = true; }); }
  // eskizdən əlavə panellər (ön görünüşdə xətt — panelin orta xətti, mm): yarımçıq arakəsmə, antresol içi, qısa və çəp rəf
  if (!isFreeKind(o.kind) && !isCornerKind(o.kind) && Array.isArray(o.xp) && o.xp.length) {
    o.xp = o.xp.filter(isObj).slice(0, 80).map(q => ({ id: typeof q.id === 'string' && /^[\w-]{1,24}$/.test(q.id) ? q.id : uid(),
      x1: r05(clamp(num(q.x1), -100, 6100)), y1: r05(clamp(num(q.y1), -100, 3600)), x2: r05(clamp(num(q.x2), -100, 6100)), y2: r05(clamp(num(q.y2), -100, 3600)) }))
      .filter(q => Math.hypot(q.x2 - q.x1, q.y2 - q.y1) >= 40);
    if (!o.xp.length) delete o.xp;
  } else delete o.xp;
  const ids = S.materials.map(m => m.id);
  for (const k of ['body', 'facade', 'back']) if (!ids.includes(o[k])) o[k] = S.def[k];
  o.name = String(o.name || 'Şkaf').slice(0, 60);
  return o;
}

function normProject(p, S) {
  const d = { id: uid(), v: 1, created: Date.now(), updated: Date.now(), deleted: false, sample: false,
    customer: { name: '', phone: '', address: '', note: '' }, status: 'measure', measureDate: '', dueDate: '',
    cabinets: [], price: { laborPct: null, delivery: null, discount: 0, agreed: 0, paid: 0 } };
  const o = Object.assign(d, isObj(p) ? clone(p) : {});
  o.customer = Object.assign({ name: '', phone: '', address: '', note: '' }, isObj(o.customer) ? o.customer : {});
  o.price = Object.assign({ laborPct: null, delivery: null, discount: 0, agreed: 0, paid: 0 }, isObj(o.price) ? o.price : {});
  if (!STATUSES.find(s => s.id === o.status)) o.status = 'measure';
  // ERP (Axça) sifarişi ilə əlaqə: sifarişin id-si, kodu, ERP-dəki versiya, son göndərmə vaxtı
  o.erp = isObj(o.erp) && int(o.erp.id, 0) > 0 ? { id: int(o.erp.id, 0), code: String(o.erp.code || '').slice(0, 30), rev: Math.max(0, int(o.erp.rev, 0)), sent: String(o.erp.sent || '').slice(0, 30) } : null;
  o.cabinets = (Array.isArray(o.cabinets) ? o.cabinets : []).map(c => normCabinet(c, S));
  // mətbəx sokolu (divar boyu bir parça): mətbəx qurucusu yazır
  if (isObj(o.kit)) o.kit = normKitchen(Object.assign({}, KIT_DEF, o.kit)); else delete o.kit;
  if (isObj(o.kplinth)) o.kplinth = { sb: clamp(num(o.kplinth.sb, 50), 0, 150), mat: o.kplinth.mat === 'body' ? 'body' : 'facade' }; else delete o.kplinth;
  { const t = normKtac(o.ktac); if (t) o.ktac = t; else delete o.ktac; const l = normKlight(o.klight); if (l) o.klight = l; else delete o.klight; }
  const L = isObj(o.layout) ? o.layout : {};
  const RM = isObj(o.room) ? o.room : {}, RO = isObj(RM.objs) ? RM.objs : {};
  o.room = { on: !!RM.on, wall: /^#[0-9a-f]{6}$/i.test(RM.wall || '') ? RM.wall : '#e8e3da', wallT: ['paint', 'plaster', 'brick', 'stripes', 'slats'].includes(RM.wallT) ? RM.wallT : 'paint',
    floor: ['oakL', 'oakD', 'oakG', 'weave', 'tile', 'marble', 'concrete'].includes(RM.floor) ? RM.floor : 'oakL',
    views: (Array.isArray(RM.views) ? RM.views : ['iso', 'isoR', 'rFront']).filter(v => ['cur', 'iso', 'isoR', 'rFront', 'close', 'high'].includes(v)).slice(0, 6),
    q: [8, 32, 64, 128, 256].includes(+RM.q) ? +RM.q : 32, px: [1920, 2400, 3200].includes(+RM.px) ? +RM.px : 2400, ptq: ['fast', 'high', 'max'].includes(RM.ptq) ? RM.ptq : 'max',
    objs: { window: RO.window !== false, plant: RO.plant !== false, lamp: RO.lamp !== false, rug: RO.rug !== false, chair: !!RO.chair } };
  o.plan = normPlan(o.plan);
  // kəsim ölçüsünün əl ilə dəyişdirilməsi (kəsim siyahısı / xəritə): açar — detalın adı və ilkin ölçüsü
  if (isObj(o.cutOv)) { const co = {}; Object.keys(o.cutOv).slice(0, 400).forEach(k => { const v = o.cutOv[k]; if (isObj(v) && num(v.L) >= 10 && num(v.W) >= 10) co[String(k).slice(0, 120)] = { L: r05(clamp(num(v.L), 10, 6000)), W: r05(clamp(num(v.W), 10, 6000)) }; }); if (Object.keys(co).length) o.cutOv = co; else delete o.cutOv; } else delete o.cutOv;
  o.layout = { type: L.type === 'L' ? 'L' : 'line', side: L.side === 'right' ? 'right' : 'left', A: clamp(num(L.A), 0, 20000), B: clamp(num(L.B), 0, 20000) };
  return o;
}

function matById(S, id) { return S.materials.find(m => m.id === id) || S.materials[0]; }

/* ---------- Şkafın qurulması: bütün detallar və həndəsə ---------- */
// list ölçüsündən uzun detal (geniş kupe şkafın üstü/altı, sokol …): ən yaxın arakəsmənin üstündən iki (və ya çox) hissəyə bölünür
function splitLong(parts, S, MM, W1) {
  const out = [];
  const matOf = p => MM[p.mat] || matById(S, p.mat);
  const verts = parts.filter(q => q.box && q.box.sx <= 60 && q.box.sy >= 200 && q.group !== 'door');
  parts.forEach(p => {
    const M = matOf(p), b = p.box; if (!M || !b || !p.key || /^dr:|Siyirmə/.test(p.key + '|' + p.name) || p.group === 'door' || p.hw || p.free || p.metal || p.noCut || M.full) { out.push(p); return; }
    const uL = M.L - 2 * S.trim, uW = M.W - 2 * S.trim, lim = M.grain ? uL : Math.max(uL, uW), other = M.grain ? uW : Math.min(uL, uW);
    if (!(p.L > lim) || Math.abs(b.sx - p.L) > 2 || p.Wd > other) { out.push(p); return; }
    // bölgü yerləri: altındakı/üstündəki dik detalların (yan, arakəsmə) ortası
    const cand = verts.filter(q => q !== p && q.box.z < b.z + b.sz && q.box.z + q.box.sz > b.z).map(q => q.box.x + q.box.sx / 2).filter(x => x > b.x + 300 && x < b.x + b.sx - 300).sort((u, v) => u - v);
    const cuts = []; let x0 = b.x;
    while (b.x + b.sx - x0 > lim) { const ok = cand.filter(x => x > x0 + 300 && x - x0 <= lim); const want = x0 + Math.min(lim, (b.x + b.sx - x0) / Math.ceil((b.x + b.sx - x0) / lim));
      const x = ok.length ? ok.reduce((a, c) => Math.abs(c - want) < Math.abs(a - want) ? c : a) : want; cuts.push(x); x0 = x; }
    const xs = [b.x].concat(cuts, [b.x + b.sx]);
    xs.slice(0, -1).forEach((xa, i) => { const xb = xs[i + 1], q = Object.assign({}, p, { key: (p.key || p.name) + ':s' + i, name: p.name + ' (' + (i + 1) + '/' + (xs.length - 1) + ')', L: r05(xb - xa), box: Object.assign({}, b, { x: xa, sx: xb - xa }) });
      const e = (p.edges || [0, 0, 0, 0]).slice(); if (i > 0) e[2] = 0; if (i < xs.length - 2) e[3] = 0; q.edges = e; if (p.ops) q.ops = Object.assign({}, p.ops); out.push(q); });
    W1(p.name + ' ' + fmt(p.L) + ' mm — list (' + fmt(M.L) + ' mm) ölçüsündən uzundur: ' + (xs.length - 1) + ' hissəyə bölündü (' + xs.slice(1).map((x, i) => fmt(r05(x - xs[i]))).join(' + ') + ' mm), birləşmə ' + (cuts.every(x => cand.includes(x)) ? 'arakəsmənin üstündədir' : 'yerinə planka qoyun'));
  });
  parts.length = 0; out.forEach(p => parts.push(p));
}
function build(cab, S) {
  if (isFreeKind(cab.kind)) return buildFree(cab, S);
  if (isCornerKind(cab.kind) && cab.corner) return buildCorner(cab, S);
  const warn = [];
  const W1 = msg => { if (!warn.includes(msg)) warn.push(msg); };
  const bodyM = matById(S, cab.body), facM = matById(S, cab.facade), backM = matById(S, cab.back);
  const t = bodyM.t, tf = facM.t, tb = backM.t;
  const W = cab.W, H = cab.H;
  // Dərinlik: 'total' — qapı/fasad və DVP daxil ümumi ölçü; 'body' — yalnız korpus (yan panel)
  const hasFront = !cab._noFront && (cab.doors.type === 'hinged' || (cab.drawerType === 'facade' && cab.doors.type !== 'sliding' && cab.sections.some(s => s.drawers > 0)));
  const bMount = mountOf(cab, S), GR = S.groove || { off: 16, d: 8, w: 4, gap: 1 }, groove = bMount === 'groove';
  const extF = hasFront ? tf : 0, extB = cab.backType === 'dvp' && !groove ? tb : 0;
  const D = cab.depthMode === 'total' ? Math.max(100, cab.D - extF - extB) : cab.D;
  const Dtot = D + extF + extB;
  const E = S.edge, FR = E.front, FA = E.facade, TH = E.thin, TD = E.drawer !== undefined ? E.drawer : TH, TP = E.plinth !== undefined ? E.plinth : TH;
  const parts = [], rods = [], kupe = [];
  const hw = { handleList: {}, pushOpen: 0, cncArea: 0, plinthClips: 0, hingesGlass: 0, hingesAlu: 0, hinges: 0, slides: {}, handles: 0, legs: 0, rodLen: 0, rods: 0, supports: 0, confirmat: 0, backScrews: 0, kupeDoors: 0, kupeRail: 0 };
  // list ölçüsünə görə bölünmüş detalın hissəsinə edilən dəyişiklik (açar «top:s1») bütöv detala aiddir
  const MODS = (() => { const m0 = isObj(cab.mods) ? cab.mods : {}; if (!Object.keys(m0).some(k => /:s\d+$/.test(k))) return m0; const o = {}; Object.keys(m0).forEach(k => { const bk = k.replace(/:s\d+$/, ''); o[bk] = Object.assign({}, o[bk] || {}, m0[k]); }); return o; })();
  const thkFx = [];
  const applyMod = (p, m) => {
    if (Array.isArray(m.edges) && m.edges.length === 4) p.edges = m.edges.map(v => (+v === 0 || EDGE_TH.includes(+v)) ? +v : 0);
    const shelfLike = p.name === 'Rəf' || p.name === 'Antresol rəfi';
    if (shelfLike && m.Wd > 0 && m.Wd < p.Wd) { p.Wd = m.Wd; p.box.sz = m.Wd; p.shortD = true; }
    if (shelfLike && m.L > 0 && m.L < p.L) {
      const d = p.L - m.L;
      p.box.x += m.align === 'right' ? d : m.align === 'center' ? d / 2 : 0;
      p.L = m.L; p.box.sx = m.L; p.shortL = true;
    }
    if (shelfLike && m.matId && S.materials.some(mm => mm.id === m.matId)) {
      const M2 = matById(S, m.matId); p.matId = m.matId;
      if (Math.abs(M2.t - p.box.sy) > 0.01) { p.box.sy = M2.t; p.thick = M2.t; }
    }
    // istənilən detalın materialı / qalınlığı: şkafın ümumi ölçüsü dəyişmir — detal içəri qalınlaşır, ona dirənən detallar qısalır / uzanır (sonda thkFix)
    else if (m.matId && p.box && !p.slant && !p.free && S.materials.some(mm => mm.id === m.matId)) {
      const M2 = matById(S, m.matId); p.matId = m.matId;
      const k = partAxes(p).th, SZ = { x: 'sx', y: 'sy', z: 'sz' }[k], cur = p.box[SZ], d = r05(M2.t - cur);
      if (Math.abs(d) > 0.01 && M2.t >= 3) {
        const lo = p.box[k], hi = lo + cur, [eL, eH] = { x: [0, W], y: [P, H], z: [0, D] }[k], fx = [];
        if (p.mat === 'facade' || p.group === 'door' || (p.mat === 'back' && hi <= 0.5)) { if (p.mat === 'back') p.box[k] = r05(lo - d); }   // fasad öndən, mismarlı DVP arxadan çölə
        else if (lo <= eL + 0.5) fx.push({ k, end: 'min', old: hi, nw: r05(lo + M2.t) });                  // sol / alt / arxa: çöl üz yerində
        else if (hi >= eH - 0.5) { p.box[k] = r05(hi - M2.t); fx.push({ k, end: 'max', old: lo, nw: p.box[k] }); }   // sağ / üst / ön
        else if (k === 'y') fx.push({ k, end: 'min', old: hi, nw: r05(lo + M2.t) });                        // daxili üfüqi: yuxarıya
        else { p.box[k] = r05(lo - d / 2); fx.push({ k, end: 'max', old: lo, nw: p.box[k] }, { k, end: 'min', old: hi, nw: r05(p.box[k] + M2.t) }); }
        p.box[SZ] = M2.t; p.thick = M2.t;
        if (fx.length) thkFx.push({ p, fx });
      }
    }
    const ops = {};
    if (m.r > 0 && Array.isArray(m.corners) && m.corners.some(Boolean)) {
      ops.r = Math.min(m.r, Math.min(p.L, p.Wd) / 2 - 0.5); ops.corners = [0, 1, 2, 3].map(i => !!m.corners[i]);
      if (ops.r <= 0) delete ops.r;
    }
    if (Array.isArray(m.holes)) {
      const hs = m.holes.filter(h => h.d > 0 && h.u - h.d / 2 >= 0 && h.u + h.d / 2 <= p.L && h.v - h.d / 2 >= 0 && h.v + h.d / 2 <= p.Wd);
      if (hs.length < m.holes.filter(h => h.d > 0).length) W1(p.name + ': deşik detalın kənarından çıxır — mövqeyini yoxlayın');
      if (hs.length) ops.holes = hs.map(h => ({ d: h.d, u: h.u, v: h.v }));
    }
    if (m.note) ops.note = String(m.note).slice(0, 120);
    if (p.group === 'door' || p.name === 'Siyirmə fasadı' || p.group === 'trim') {
      if (m.matId && S.materials.some(mm => mm.id === m.matId)) p.matId = m.matId;
      if (m.grain === 'h') { const L0 = p.L; p.L = p.Wd; p.Wd = L0; p.grainH = true; }
      if (m.style === 'cnc' && p.group === 'door' && p.box) {
        const c = m.cnc || {}, pid = CNC_IDS.includes(c.p) ? c.p : 'classic', lines = CNC_LINES.includes(pid);
        let f = c.f > 0 ? c.f : (lines ? 0 : S.frameW);
        const fit = (Math.min(p.box.sx, p.box.sy) - 80) / 2;
        if (!lines && f > fit) { f = Math.max(0, Math.floor(fit)); W1(p.name + ': CNC naxışı qapıya sığmır — kənar məsafə ' + fmt(f) + ' mm-ə endirildi'); }
        if (!lines && f < 15) W1(p.name + ': qapı CNC naxışı üçün çox kiçikdir');
        else { ops.cnc = { p: pid, name: CNC_NAME[pid], f, s: cncStepOf(pid, c.s, S) }; if (c.gold) ops.cnc.gold = true; }
      }
      // qapıya güzgü (çöldə / içəridə) və ya pəncərə (şüşə / güzgü yerləşdirilir)
      if (m.gz && p.group === 'door' && p.box && p.style !== 'glass' && p.style !== 'alu') doorGlaze(p, m, p.box.sx, p.box.sy, hw, ops, W1);
    }
    if (Object.keys(ops).length) p.ops = ops;
  };
  const defHinges = (h, nn) => { const o = Math.min(S.hingeOffset, h / 4); if (nn < 2) return [h / 2]; return Array.from({ length: nn }, (_, i) => r05(o + (h - 2 * o) * i / (nn - 1))); };
  const add = p => {
    p.edges = p.edges || [0, 0, 0, 0];
    if (p.key && MODS[p.key]) { applyMod(p, MODS[p.key]); if (MODS[p.key].ext) extendPart(p, MODS[p.key].ext, W1); }
    if (p.notch && p.notch.length) { const ax = partAxes(p); p.notch.forEach(nn => { nn.name = cornerName(ax, nn.c); }); p.ops = Object.assign({}, p.ops || {}); p.ops.notches = p.notch; if (p.ops.corners) p.ops.corners = p.ops.corners.map((v, i) => v && !p.notch.some(nn => nn.c === i)); }
    delete p.notch;
    parts.push(p); return p;
  };
  const WL = cab.wall || { bh: 0, bt: 15, lh: 0, lt: 15, rh: 0, rt: 15 };
  const cj = depth => Math.max(2, Math.round(depth / 200));

  const pt = cab.plinth.type;
  // metal karkas hündür ola bilər (stolaltı, hündür ayaqlı şkaf): gövdəyə ən azı 300 mm qalsın
  const P = pt === 'none' ? 0 : pt === 'metal' ? Math.max(0, Math.min(cab.plinth.h, H - 300)) : Math.min(cab.plinth.h, H / 3);
  if (pt === 'metal' && P < cab.plinth.h) W1('Metal ayaq ' + fmt(cab.plinth.h) + ' mm çox hündürdür — gövdəyə ən azı 300 mm qalmalıdır, ' + fmt(P) + ' mm götürüldü');
  const bottom = pt === 'panel' ? 'between' : cab.bottom;
  const top = cab.top;
  const Y0 = P;
  const sideBot = pt === 'panel' ? 0 : (bottom === 'under' ? Y0 + t : Y0);
  const sideTop = top === 'over' ? H - t : H;
  const innerBot = Y0 + t, innerTop = H - t, innerH = innerTop - innerBot;
  if (innerH < 120) W1('Hündürlük korpus üçün çox kiçikdir');

  const isKupe = cab.doors.type === 'sliding', isHinged = cab.doors.type === 'hinged';
  const backInset = cab.backType === 'ldsp' ? t : groove ? GR.off + tb : 0;
  const zone = isKupe ? S.kupeZone : 0;
  const partD = D - backInset - zone;
  const shelfD = Math.max(50, partD - S.shelfSetback);
  const zPartFront = backInset + partD;
  if (partD < 150) W1('Dərinlik çox kiçikdir');

  // Antresol ayrıca korpus kimi: aşağı korpus Hl-ə qədər, antresol qutusu Hl..H (öz yanları, altı, üstü, arxası)
  const antBox = cab.antMode === 'box' && cab.antresol > 0 && !isKupe;
  let Hl = H;
  if (antBox) {
    // antresol — xarici hündürlük: şkafın üstündən antresolun altına qədər (yanların ölçüsü üst panelin növündən asılıdır)
    Hl = H - cab.antresol;
    if (Hl - innerBot < 300) W1('Antresol hündürlüyü çox böyükdür — ayrıca korpus kimi qurula bilmir');
  }
  const antOK = antBox && Hl - innerBot >= 300;
  if (!antOK) Hl = H;
  if (cab.antMode === 'box' && cab.antresol > 0 && isKupe) W1('Kupe şkafda antresol ümumi yanlarla qurulur (qapılar tam hündürlükdədir)');

  // Yan panellər
  const LT = antOK ? cab.ltop || 'between' : null, AB = antOK ? cab.abot || 'between' : null;
  const sideH = (antOK ? Hl - (LT === 'over' ? t : 0) : sideTop) - sideBot;
  const sideEdges = [FR, 0, (antOK ? LT === 'over' : top === 'over') ? 0 : TH, bottom === 'under' ? 0 : TH];
  const sideNotch = WL.bh > sideBot ? [{ c: 2, du: r05(WL.bh - sideBot + 2), dv: r05(WL.bt + 2) }] : null;
  if (sideNotch && WL.bt + 2 >= D / 2) W1('Arxa plintus çox qalındır');
  add({ key: 'side:L', notch: sideNotch, name: 'Yan panel', mat: 'body', L: sideH, Wd: D, edges: sideEdges.slice(), box: { x: 0, y: sideBot, z: 0, sx: t, sy: sideH, sz: D } });
  add({ key: 'side:R', notch: sideNotch, name: 'Yan panel', mat: 'body', L: sideH, Wd: D, edges: sideEdges.slice(), box: { x: W - t, y: sideBot, z: 0, sx: t, sy: sideH, sz: D } });
  if (antOK) {
    const ay = Hl + (AB === 'under' ? t : 0), ah = sideTop - ay, ae = [FR, 0, top === 'over' ? 0 : TH, AB === 'under' ? 0 : TH], rw = Math.min(S.railW, D / 2), len = W - 2 * t;
    add({ key: 'aside:L', name: 'Antresol yan paneli', mat: 'body', L: ah, Wd: D, edges: ae.slice(), box: { x: 0, y: ay, z: 0, sx: t, sy: ah, sz: D } });
    add({ key: 'aside:R', name: 'Antresol yan paneli', mat: 'body', L: ah, Wd: D, edges: ae.slice(), box: { x: W - t, y: ay, z: 0, sx: t, sy: ah, sz: D } });
    // birləşmə yeri: aşağı korpusun üstü və antresolun altı — hər biri ayrıca: yanlar arasında / üstündə-altında / planka
    if (LT === 'rails') {
      add({ key: 'lrail:f', name: 'Üst planka (aşağı korpus)', mat: 'body', L: len, Wd: rw, edges: [FR, 0, 0, 0], box: { x: t, y: Hl - t, z: D - rw, sx: len, sy: t, sz: rw } });
      add({ key: 'lrail:b', name: 'Üst planka (aşağı korpus)', mat: 'body', L: len, Wd: rw, box: { x: t, y: Hl - t, z: 0, sx: len, sy: t, sz: rw } });
      hw.confirmat += 8;
    } else if (LT === 'over') { add({ key: 'ltop', name: 'Aşağı korpusun üstü', mat: 'body', L: W, Wd: D, edges: [FR, 0, TH, TH], box: { x: 0, y: Hl - t, z: 0, sx: W, sy: t, sz: D } }); hw.confirmat += 2 * cj(D); }
    else { add({ key: 'ltop', name: 'Aşağı korpusun üstü', mat: 'body', L: len, Wd: D, edges: [FR, 0, 0, 0], box: { x: t, y: Hl - t, z: 0, sx: len, sy: t, sz: D } }); hw.confirmat += 2 * cj(D); }
    if (AB === 'rails') {
      add({ key: 'arail:f', name: 'Alt planka (antresol)', mat: 'body', L: len, Wd: rw, edges: [FR, 0, 0, 0], box: { x: t, y: Hl, z: D - rw, sx: len, sy: t, sz: rw } });
      add({ key: 'arail:b', name: 'Alt planka (antresol)', mat: 'body', L: len, Wd: rw, box: { x: t, y: Hl, z: 0, sx: len, sy: t, sz: rw } });
      hw.confirmat += 8;
    } else if (AB === 'under') { add({ key: 'abot', name: 'Antresol alt paneli', mat: 'body', L: W, Wd: D, edges: [FR, 0, TH, TH], box: { x: 0, y: Hl, z: 0, sx: W, sy: t, sz: D } }); hw.confirmat += 2 * cj(D); }
    else { add({ key: 'abot', name: 'Antresol alt paneli', mat: 'body', L: len, Wd: D, edges: [FR, 0, 0, 0], box: { x: t, y: Hl, z: 0, sx: len, sy: t, sz: D } }); hw.confirmat += 2 * cj(D); }
    hw.confirmat += 4 + 2 * Math.max(0, cab.sections.length - 1); // iki korpusu bir-birinə bağlamaq üçün
  }

  // Üst
  if (top === 'rails') {
    const rw = Math.min(S.railW, D / 2), len = W - 2 * t;
    add({ key: 'rail:f', name: 'Üst planka', mat: 'body', L: len, Wd: rw, edges: [FR, 0, 0, 0], box: { x: t, y: H - t, z: D - rw, sx: len, sy: t, sz: rw } });
    add({ key: 'rail:b', name: 'Üst planka', mat: 'body', L: len, Wd: rw, box: { x: t, y: H - t, z: backInset, sx: len, sy: t, sz: rw } });
    hw.confirmat += 8;
  } else {
    const len = top === 'over' ? W : W - 2 * t, x = top === 'over' ? 0 : t;
    add({ key: 'top', name: 'Üst panel', mat: 'body', L: len, Wd: D, edges: [FR, 0, top === 'over' ? TH : 0, top === 'over' ? TH : 0], box: { x, y: H - t, z: 0, sx: len, sy: t, sz: D } });
    hw.confirmat += 2 * cj(D);
  }
  // Alt
  {
    const len = bottom === 'under' ? W : W - 2 * t, x = bottom === 'under' ? 0 : t;
    add({ key: 'bottom', name: 'Alt panel', mat: 'body', L: len, Wd: D, edges: [FR, 0, bottom === 'under' ? TH : 0, bottom === 'under' ? TH : 0], box: { x, y: Y0, z: 0, sx: len, sy: t, sz: D } });
    hw.confirmat += 2 * cj(D);
  }

  // Bölmələr
  const n = cab.sections.length;
  const innerW = W - 2 * t - (n - 1) * t;
  let fixed = 0, autos = 0;
  cab.sections.forEach(s => { if (s.w > 0) fixed += s.w; else autos++; });
  // exact: yerləşmə üçün dəqiq en; widths: detallar üçün 0,5 mm-ə aşağı yuvarlaqlaşdırılmış bərabər en
  let exact, widths;
  if (autos === 0) {
    if (Math.abs(fixed - innerW) > 0.5) W1('Bölmə enlərinin cəmi daxili enə uyğun deyil — sonuncu bölmə uyğunlaşdırıldı');
    exact = cab.sections.map((s, i) => i === n - 1 ? innerW - (fixed - s.w) : s.w);
    widths = exact.map(w => Math.floor(w * 2) / 2);
  } else {
    const each = (innerW - fixed) / autos;
    exact = cab.sections.map(s => s.w > 0 ? s.w : each);
    widths = exact.map((w, i) => cab.sections[i].w > 0 ? w : Math.floor(w * 2) / 2);
  }
  if (exact.some(w => w < 60) && fixed > 0) {
    W1('Sabit bölmə enləri sığmır — bütün bölmələr bərabər bölündü');
    exact = cab.sections.map(() => innerW / n);
    widths = exact.map(w => Math.floor(w * 2) / 2);
  }
  if (widths.some(w => w < 100)) W1('Bölmə eni 100 mm-dən kiçikdir — ölçüləri yoxlayın');
  const secs = [];
  let cx = t;
  exact.forEach((ew, i) => {
    const w = widths[i], x0 = cx + (ew - w) / 2;
    secs.push({ i, x0, x1: x0 + w, w, s: cab.sections[i], shelves: [], drawers: [], accs: [], rod: null, drawerShelf: null, drawerFacade: false, ex0: cx, ex1: cx + ew });
    cx += ew + t;
  });

  const partH = antOK ? Hl - t - innerBot : innerH;
  for (let i = 0; i < n - 1; i++) {
    add({ key: 'part:' + i, sec: i, name: 'Arakəsmə', mat: 'body', L: partH, Wd: partD, edges: [FR, 0, 0, 0], box: { x: secs[i].ex1, y: innerBot, z: backInset, sx: t, sy: partH, sz: partD } });
    hw.confirmat += 2 * cj(partD);
    if (antOK) { add({ key: 'apart:' + i, sec: i, name: 'Antresol arakəsməsi', mat: 'body', L: innerTop - Hl - t, Wd: partD, edges: [FR, 0, 0, 0], box: { x: secs[i].ex1, y: Hl + t, z: backInset, sx: t, sy: innerTop - Hl - t, sz: partD } }); hw.confirmat += 2 * cj(partD); }
  }

  // Antresol
  let antY = null, mainTop = innerTop;
  if (antOK) { antY = Hl; mainTop = Hl - t; }
  else if (cab.antresol > 0) {
    if (cab.antresol > innerH - 300) W1('Antresol hündürlüyü çox böyükdür — nəzərə alınmadı');
    else if (cab.antresol < 2 * t + 100) W1('Antresol çox alçaqdır — içi ' + fmt(cab.antresol - 2 * t) + ' mm qalır');
    else { antY = H - cab.antresol; mainTop = antY; }
  }

  const facadeDr = cab.drawerType === 'facade' && !isKupe, GOLA = !(cab.elev > 0) && cab.gola > 0 ? cab.gola : 0;   // gola profil (tutacaqsız mətbəx): fasadlar üstdən qısa
  // Əl ilə yerləşdirmə: hər element aşağıdan (alt panelin üstündən) və ya yuxarıdan (üst paneldən / antresoldan) ölçülür
  function manualLayout(sc, zb, zt, label, ws) {
    sc.manual = true;
    const rodYs = [], shelfIt = [], spans = resolveItems(sc.s.items, zb, zt, t);
    const FROM = { top: 'yuxarıdan ', bottom: 'aşağıdan ', below: 'aşağıdakından ', above: 'yuxarıdakından ' };
    sc.s.items.forEach((it, ii) => {
      const at = it.at;
      if (it.type === 'shelf') {
        const y = spans[ii][0];
        if (y < zb - 0.5 || y + t > zt + 0.5) { W1(label + ': rəf (' + FROM[it.from] + at + ' mm) bölməyə sığmır'); return; }
        sc.shelves.push(r05(y)); shelfIt.push({ y: r05(y), id: it.id });
      } else if (it.type === 'acc') {
        const A = ACC[it.acc], base = spans[ii][0], cnt = A.stack ? it.count : 1, y1 = base + cnt * it.h;
        if (base < zb - 0.5 || y1 > zt + 0.5) { W1(label + ': ' + A.name.toLowerCase() + ' bölməyə sığmır'); return; }
        if (ws < A.minW) W1(label + ': ' + A.name.toLowerCase() + ' üçün bölmə dardır (' + fmt(Math.round(ws)) + ' mm, ən azı ' + A.minW + ' mm)');
        if (ws > A.maxW) W1(label + ': ' + A.name.toLowerCase() + ' bu enə yoxdur (' + fmt(Math.round(ws)) + ' mm, ən çox ' + A.maxW + ' mm) — bölməni bölün');
        if (partD < A.minD) W1(label + ': ' + A.name.toLowerCase() + ' üçün dərinlik azdır (' + fmt(Math.round(partD)) + ' mm, ən azı ' + A.minD + ' mm)');
        sc.accs.push({ kind: it.acc, x0: sc.x0, x1: sc.x1, y0: base, y1, h: it.h, n: cnt, item: it.id, block: A.block, slide: !!A.slide, z0: backInset, d: partD, sec: sc.i });
        hw.acc = hw.acc || {}; hw.acc[it.acc] = (hw.acc[it.acc] || 0) + (A.perM ? cnt * ws / 1000 : cnt);
      } else if (it.type === 'drawer') {
        const cnt = it.count, h = it.h;
        const base = spans[ii][0];
        if (base < zb - 0.5 || base + cnt * h > zt + 0.5) { W1(label + ': siyirmələr bölməyə sığmır — mövqeyi və ya hündürlüyü yoxlayın'); return; }
        for (let j = 0; j < cnt; j++) sc.drawers.push({ y0: base + j * h, y1: base + (j + 1) * h, hd: h, item: it.id });
      } else {
        const y = spans[ii][0];
        if (y < zb + 60 || y > zt - 25) { W1(label + ': asılqan borusu bölməyə sığmır'); return; }
        rodYs.push(y);
      }
    });
    shelfIt.sort((a, c) => a.y - c.y);
    sc.shelves = shelfIt.map(x => x.y);
    sc.shelfKeys = shelfIt.map(x => 'sh:' + x.id); sc.shelfItems = shelfIt.map(x => x.id);
    sc.drawers.sort((a, c) => a.y0 - c.y0);
    const blocks = sc.shelves.map(y => [y, y + t]).concat(sc.drawers.map(d => [d.y0, d.y1]), sc.accs.filter(a => a.block).map(a => [a.y0, a.y1])).sort((a, c) => a[0] - c[0]);
    for (let i = 1; i < blocks.length; i++) if (blocks[i][0] < blocks[i - 1][1] - 0.5) { W1(label + ': rəf, siyirmə və aksesuarlar üst-üstə düşür'); break; }
    rodYs.sort((a, c) => c - a).forEach(y => {
      const below = blocks.filter(bl => bl[1] <= y).reduce((mx, bl) => Math.max(mx, bl[1]), zb);
      const clear = y - below;
      if (!sc.rod) sc.rod = { y, clear };
      if (blocks.some(bl => bl[0] < y + 15 && bl[1] > y - 15)) W1(label + ': asılqan borusu rəfə/siyirməyə dəyir');
      else if (clear < 700) W1(label + ': asılqan altında cəmi ' + Math.round(clear) + ' mm qalır');
      rods.push({ x0: sc.x0, x1: sc.x1, y, z: backInset + partD / 2, sec: sc.i, clear });
      hw.rodLen += ws; hw.rods++;
    });
  }
  secs.forEach(sc => {
    const s = sc.s, ws = sc.w, label = 'Bölmə ' + (sc.i + 1);
    if (antY !== null && !antOK) {
      if (cab.abot === 'rails') {
        // antresolun altı açıq: yalnız ön və arxa planka (qapılar arasında bölücü)
        const rw = Math.min(S.railW, partD / 2);
        add({ key: 'ant:' + s.id, sec: sc.i, name: 'Antresol plankası', mat: 'body', L: ws, Wd: rw, edges: [FR, 0, 0, 0], box: { x: sc.x0, y: antY, z: backInset + partD - rw, sx: ws, sy: t, sz: rw } });
        add({ key: 'antb:' + s.id, sec: sc.i, name: 'Antresol plankası', mat: 'body', L: ws, Wd: rw, edges: [0, 0, 0, 0], box: { x: sc.x0, y: antY, z: backInset, sx: ws, sy: t, sz: rw } });
        hw.confirmat += 4;
      } else {
        add({ key: 'ant:' + s.id, sec: sc.i, name: 'Antresol rəfi', mat: 'body', L: ws, Wd: partD, edges: [FR, 0, 0, 0], box: { x: sc.x0, y: antY, z: backInset, sx: ws, sy: t, sz: partD } });
        hw.confirmat += 2 * cj(partD);
      }
    }
    const zb = innerBot, zt = mainTop;
    if (s.kombi) {
      const K = sc.kombi = s.kombi;
      if (s.mode === 'manual' ? s.items.length : (s.shelves || s.drawers || s.rod)) W1(label + ': kombi bölməsində adi rəf, siyirmə və asılqan qoyulmur — nəzərə alınmadı (kombinin altına və üstünə siyirmə və ya rəf kombi ayarlarından seçilir)');
      // kombinin altında: siyirmə və ya rəf (boruların önündə — dərinlik borular qədər az)
      const ztK = Math.min(zt, K.y - KOMBI_CLR), dh = S.drawerH, liftOK = isHinged && !facadeDr && !isKupe;
      const lift = liftOK ? Math.max(0, Math.ceil(S.hingeOffset + HINGE_ZONE + 2 - t)) : 0;
      sc.kz = { zb, zt, ztK, needB: K.below === 'drawers' ? lift + K.bn * dh : K.below === 'shelves' ? K.bn * (150 + t) + 150 : 0, needA: 0 };
      if (K.below === 'shelves' && K.bys) {
        K.bys.forEach(v => { const y = zb + v; if (y + t > ztK + 0.5) W1(label + ': kombinin altındakı rəf (' + fmt(v) + ' mm) kranlara çox yaxındır — kombidən ' + KOMBI_CLR + ' mm aşağı olmalıdır; qoyulmadı'); else sc.shelves.push(y); });
        sc.shDep = Math.max(0, Math.round(Math.max(0, -extB + K.pd - backInset)));
      } else if (K.below === 'shelves') {
        const N = K.bn, clear = (ztK - zb - N * t) / (N + 1);
        if (clear < 150) W1(label + ': kombinin altında ' + N + ' rəfə yer yoxdur — rəf sayını azaldın');
        else for (let k = 1; k <= N; k++) sc.shelves.push(Math.round(zb + k * clear + (k - 1) * t));
        sc.shDep = Math.max(0, Math.round(Math.max(0, -extB + K.pd - backInset)));
      } else if (K.below === 'drawers') {
        let N = K.bn; while (N > 0 && lift + N * dh > ztK - zb) N--;
        if (N < K.bn) W1(label + ': kombinin altına ' + K.bn + ' siyirmə sığmır' + (N ? ' — ' + N + ' qoyuldu' : ''));
        for (let j = 0; j < N; j++) sc.drawers.push({ y0: zb + lift + j * dh, y1: zb + lift + (j + 1) * dh, hd: dh, kz: 'b' });
      }
      sc.shDepN = sc.shelves.length;   // kombinin üstündəki rəflər tam dərinlikdədir
      // kombinin üstündə: rəf (tüstü borusu yuxarı gedirsə rəfdə deşik açılır) və ya siyirmə (boru yuxarı gedirsə qoyulmur)
      const zaK = Math.max(zb, K.y + K.H + kombiTopClr(K));
      let above = K.above;
      if (above === 'drawers' && K.flue === 'top') { W1(label + ': kombinin üstünə siyirmə qoyulmur — tüstü borusu yuxarıdan keçir; rəf qoyuldu (borunun yerində deşik)'); above = 'shelves'; }
      sc.kz.zaK = zaK; sc.kz.aboveKind = above;
      sc.kz.needA = K.above === 'drawers' && K.flue !== 'top' ? lift + K.an * dh : K.above !== 'none' ? K.an * (150 + t) : 0;
      if (above === 'shelves' && K.ays) {
        K.ays.forEach(v => { const y = zb + v; if (y < zaK - 0.5 || y + t > zt + 0.5) W1(label + ': kombinin üstündəki rəf (' + fmt(v) + ' mm) ' + (y < zaK ? 'kombiyə çox yaxındır' : 'bölməyə sığmır') + ' — qoyulmadı'); else sc.shelves.push(y); });
      } else if (above === 'shelves') {
        let N = K.an; while (N > 0 && (zt - zaK - N * t) / N < 150) N--;
        if (N < K.an) W1(label + ': kombinin üstündə ' + K.an + ' rəfə yer yoxdur' + (N ? ' — ' + N + ' qoyuldu' : ' — kombini aşağı salın'));
        const clear = N ? (zt - zaK - N * t) / N : 0;
        for (let k = 0; k < N; k++) sc.shelves.push(Math.round(zaK + k * (clear + t)));
      } else if (above === 'drawers') {
        let N = K.an; while (N > 0 && lift + N * dh > zt - zaK) N--;
        if (N < K.an) W1(label + ': kombinin üstünə ' + K.an + ' siyirmə sığmır' + (N ? ' — ' + N + ' qoyuldu' : ' — kombini aşağı salın'));
        for (let j = N - 1; j >= 0; j--) sc.drawers.push({ y0: zt - lift - (j + 1) * dh, y1: zt - lift - j * dh, hd: dh, kz: 'a' });
      }
      // rəflərin açarları: kombinin altında / üstündə ayrıca (toxunanda tək-tək dəyişmək üçün)
      sc.shelfKeys = sc.shelves.map((y, k) => k < sc.shDepN ? 'ksb:' + s.id + ':' + k : 'ksa:' + s.id + ':' + (k - sc.shDepN));
    } else if (s.mode === 'manual') manualLayout(sc, zb, zt, label, ws);
    else {
    let m = s.drawers;
    let hd = s.dh > 0 ? s.dh : S.drawerH;
    let fb = zb;
    const fill = s.fill && m > 0 && !s.rod && s.shelves === 0;
    sc.fill = fill;
    if (m > 0) {
      if (fill) hd = (zt - zb) / m;
      else if (zb + m * hd > zt - 60) {
        m = Math.max(0, Math.floor((zt - zb - 60) / hd));
        W1(label + ': siyirmələr sığmır — say azaldıldı');
      }
      for (let j = 0; j < m; j++) sc.drawers.push({ y0: zb + j * hd, y1: zb + (j + 1) * hd, hd });
      const dTop = zb + m * hd;
      if (!fill && m > 0) {
        if (zt - dTop > 150) {
          sc.drawerShelf = dTop;
          add({ key: 'dsh:' + s.id, sec: sc.i, name: 'Rəf', mat: 'body', L: ws, Wd: shelfD, edges: [FR, 0, 0, 0], box: { x: sc.x0, y: dTop, z: backInset, sx: ws, sy: t, sz: shelfD } });
          hw.supports += 4;
          fb = dTop + t;
        } else fb = dTop;
      } else if (fill) fb = zt;
    }
    // Rəflər və asılqan
    const N = s.shelves;
    if (s.rod) {
      const gap = Math.max(100, s.gap);
      for (let k = 1; k <= N; k++) {
        const y = zt - k * (gap + t);
        if (y < fb + 400) { W1(label + ': rəflər asılqana yer saxlamır'); break; }
        sc.shelves.push(Math.round(y));
      }
      const ceil = sc.shelves.length ? sc.shelves[sc.shelves.length - 1] : zt;
      const rodY = ceil - 50;
      sc.rod = { y: rodY, clear: rodY - fb };
      if (rodY - fb < 700) W1(label + ': asılqan altında cəmi ' + Math.round(rodY - fb) + ' mm qalır');
      rods.push({ x0: sc.x0, x1: sc.x1, y: rodY, z: backInset + partD / 2, sec: sc.i, clear: rodY - fb });
      hw.rodLen += ws; hw.rods++;
    } else if (N > 0 && zt - fb > 40) {
      const N2 = Math.min(N, Math.max(0, Math.floor((zt - fb - 40) / (t + 40))));   // ən azı 40 mm ara; sığmayan rəf qoyulmur
      if (N2 < N) W1(label + ': ' + N + ' rəf sığmır — ' + N2 + ' rəf qoyuldu');
      const clear = (zt - fb - N2 * t) / (N2 + 1);
      if (clear < 80 && N2) W1(label + ': rəflər çox sıxdır (' + Math.round(clear) + ' mm)');
      for (let k = 1; k <= N2; k++) sc.shelves.push(Math.round(fb + k * clear + (k - 1) * t));
    }
    }
    sc.shelves.forEach((y, k) => {
      const dd = sc.shDepN == null || k < sc.shDepN ? (sc.shDep || 0) : 0, sd = shelfD - dd;
      add({ key: sc.shelfKeys ? sc.shelfKeys[k] : 'sh:' + s.id + ':' + k, item: sc.shelfItems ? sc.shelfItems[k] : null, sec: sc.i, name: 'Rəf', mat: 'body', L: ws, Wd: sd, edges: [FR, 0, 0, 0], box: { x: sc.x0, y, z: backInset + dd, sx: ws, sy: t, sz: sd } });
      hw.supports += 4;
    });

    // Siyirmələr
    sc.drawerFacade = facadeDr;
    const under = cab.slide === 'under', sg = under ? S.underGap : S.slideGap;
    // qapı arxasındakı daxili siyirmələr: petlə (kasa və plata) yan panelə bərkidilir — siyirmə ona dəyməsin deyə
    // yanlara dayaq planka (LDSP) qoyulur, relslər onun üstünə vurulur, siyirmə 2 × qalınlıq qədər daralır
    const sp = sc.drawers.length && isHinged && !facadeDr && !isKupe ? t : 0, X0 = sc.x0 + sp, WS = ws - 2 * sp;
    if (sc.drawers.length && WS - 2 * sg - 2 * t < 60) {
      W1(label + ': siyirmə üçün bölmə çox dardır — siyirmələr çıxarıldı');
      sc.drawers = [];
    }
    if (sc.drawers.some(d => d.hd < 50)) {   // çox alçaq: siyirmə qutusu (ən azı 60 mm) heç sığmır
      W1(label + ': siyirmə üçün hündürlük çatmır (' + Math.round(Math.min(...sc.drawers.map(d => d.hd))) + ' mm) — siyirmələr çıxarıldı, sayını azaldın və ya korpusu hündür edin');
      sc.drawers = [];
    }
    if (sc.drawers.length) {
      const bw = WS - 2 * sg;
      const fz = facadeDr ? D - 2 : (isKupe ? zPartFront - 2 : (isHinged ? D - 25 : D - 2));
      const frontT = facadeDr ? 0 : t;
      const kPipe = sc.kombi && sc.drawers.some(d => d.kz !== 'a');   // kombinin üstündəki siyirmələrə borular mane olmur
      const avail = fz - frontT - backInset - 10 - (kPipe ? Math.max(0, -extB + sc.kombi.pd - backInset) : 0);   // kombi: borular arxada
      let Lr = RAILS.filter(r => r <= avail).pop();
      if (!Lr) { Lr = Math.max(100, Math.floor(avail / 10) * 10); W1(label + ': siyirmə üçün dərinlik azdır' + (kPipe ? ' — arxada kombi boruları ' + fmt(sc.kombi.pd) + ' mm tutur, siyirmə ' + fmt(Lr) + ' mm qalır (rels ən azı 250): şkafın dərinliyini ' + fmt(Math.ceil(D + 250 - avail)) + ' mm edin və ya boru zonasını azaldın' : '')); }
      sc.drawers.forEach((d, j) => {
        const bh = clamp(Math.round((d.hd - 60) / 10) * 10, 60, 250);
        // yandan: şarikli rels, qutu = rels uzunluğu, dib altdan mıxlanır
        // altdan (gizli): qutu = rels − 10 mm, dib yanların kanalına girir, 13 mm yuxarıda
        const Lb = under ? Lr - 10 : Lr;
        const by = d.y0 + (under ? 8 : 15), bz1 = fz - frontT, bz0 = bz1 - Lb, dr = sc.i + '-' + j;
        const inner = bw - 2 * t, gx = X0 + sg;
        const common = { group: 'drawer', dr, Lr, sec: sc.i, item: d.item || null, dj: j };
        add(Object.assign({ name: 'Siyirmə yanı', mat: 'body', L: Lb, Wd: bh, edges: [TD, 0, 0, 0], box: { x: gx, y: by, z: bz0, sx: t, sy: bh, sz: Lb } }, common));
        add(Object.assign({ name: 'Siyirmə yanı', mat: 'body', L: Lb, Wd: bh, edges: [TD, 0, 0, 0], box: { x: X0 + sg + bw - t, y: by, z: bz0, sx: t, sy: bh, sz: Lb } }, common));
        if (under) {
          const fh2 = bh - 13 - tb, g2 = S.underGroove;
          add(Object.assign({ name: 'Siyirmə ön/arxa', mat: 'body', L: inner, Wd: bh, edges: [TD, 0, 0, 0], box: { x: gx + t, y: by, z: bz1 - t, sx: inner, sy: bh, sz: t } }, common));
          add(Object.assign({ name: 'Siyirmə arxası (gizli rels)', mat: 'body', L: inner, Wd: fh2, edges: [TD, 0, 0, 0], box: { x: gx + t, y: by + 13 + tb, z: bz0, sx: inner, sy: fh2, sz: t } }, common));
          add(Object.assign({ name: 'Siyirmə dibi (kanala)', mat: 'back', L: inner + 2 * g2 - 2, Wd: Lb - t + g2 - 2, box: { x: gx + t - g2 + 1, y: by + 13, z: bz0 + 1, sx: inner + 2 * g2 - 2, sy: tb, sz: Lb - t + g2 - 2 } }, common));
        } else {
          add(Object.assign({ name: 'Siyirmə ön/arxa', mat: 'body', L: inner, Wd: bh, edges: [TD, 0, 0, 0], box: { x: gx + t, y: by, z: bz1 - t, sx: inner, sy: bh, sz: t } }, common));
          add(Object.assign({ name: 'Siyirmə ön/arxa', mat: 'body', L: inner, Wd: bh, edges: [TD, 0, 0, 0], box: { x: gx + t, y: by, z: bz0, sx: inner, sy: bh, sz: t } }, common));
          add(Object.assign({ name: 'Siyirmə dibi', mat: 'back', L: bw - 2, Wd: Lb - 2, box: { x: gx + 1, y: by - tb, z: bz0 + 1, sx: bw - 2, sy: tb, sz: Lb - 2 } }, common));
        }
        if (!facadeDr) {
          const fw = WS - 4, fh = d.hd - 4;
          add(Object.assign({ key: 'dr:' + sc.s.id + ':' + j, name: 'Siyirmə ön paneli', mat: 'body', L: fw, Wd: fh, edges: [FR, FR, FR, FR], box: { x: X0 + 2, y: d.y0 + 2, z: fz - t, sx: fw, sy: fh, sz: t } }, common));
        }
        const sk = (under ? 'A' : 'Y') + Lr;
        hw.slides[sk] = (hw.slides[sk] || 0) + 1; hw.confirmat += 8; hw.boxConf = (hw.boxConf || 0) + 8;
      });
      if (sp) {
        const y0 = Math.min(...sc.drawers.map(d => d.y0)), y1 = Math.max(...sc.drawers.map(d => d.y0 + d.hd)), zd = fz - backInset;
        [sc.x0, sc.x1 - sp].forEach((x, k) => add({ key: 'dsp:' + sc.s.id + ':' + k, sec: sc.i, name: 'Siyirmə dayaq plankası', mat: 'body', L: r05(y1 - y0), Wd: r05(zd), edges: [FR, 0, 0, 0], box: { x, y: y0, z: backInset, sx: sp, sy: y1 - y0, sz: zd } }));
        hw.confirmat += 4;
      }
    }
  });

  // Qapı ilə korpusun birləşməsi: 'over' — qapı panelin üstünə oturur (nakladnoy), 'in' — panelin içinə (vkladnoy), panel fasad qədər irəli çıxır
  const FIT = (hasFront && !isKupe && cab.fit) ? cab.fit : { l: 'over', r: 'over', t: 'over', b: 'over', m: 'over' };
  const SOFF = cab.sideOff || { l: 0, r: 0 };
  if (hasFront && !isKupe) {
    const ext = (p, d) => { if (!d) return; p.Wd = r05(p.Wd + d); p.box.sz = r05(p.box.sz + d); p.fitExt = r05((p.fitExt || 0) + d); };
    parts.forEach(p => {
      if (!p.key) return;
      if (/^a?side:L$/.test(p.key) && FIT.l === 'in') ext(p, tf + SOFF.l);
      else if (/^a?side:R$/.test(p.key) && FIT.r === 'in') ext(p, tf + SOFF.r);
      else if (p.key === 'top' && FIT.t === 'in') ext(p, tf);
      else if (p.key === 'rail:f' && FIT.t === 'in') { p.box.z += tf; }
      else if (p.key === 'bottom' && FIT.b === 'in') ext(p, tf);
      else if (/^a?part:/.test(p.key) && FIT.m === 'in') ext(p, tf);
    });
    if ((FIT.l === 'in' && SOFF.l < 0) || (FIT.r === 'in' && SOFF.r < 0)) W1('Yan panel qapıdan geri çəkilib — qapının kənarı yandan görünəcək');
  }
  // Fasadlar: petləli qapılar və fasadlı siyirmələr
  const gap = S.doorGap, fy1 = FIT.t === 'in' ? innerTop - gap / 2 : H;
  const UPB = cab.elev > 0 && !isKupe ? (cab.golaU > 0 ? cab.golaU : cab.fdrop > 0 ? -cab.fdrop : 0) : 0;   // asma modul: + gola üçün qısa, − qapı aşağı düşür
  const yBot = (FIT.b === 'in' ? innerBot + gap / 2 : Y0) + UPB;
  if (UPB > 0) hw.golaU = (hw.golaU || 0) + W / 1000;
  hw.hingeKinds = { full: 0, half: 0, inset: 0 };
  const antSplit = antOK ? Hl : antY !== null ? antY + t / 2 : fy1, mainTopFront = antSplit;
  const doorsInfo = [];
  secs.forEach((sc, i) => {
    const xl = i === 0 ? (FIT.l === 'in' ? sc.x0 + gap / 2 : 0) : (FIT.m === 'in' ? sc.x0 + gap / 2 : sc.ex0 - t / 2);
    const xr = i === n - 1 ? (FIT.r === 'in' ? sc.x1 - gap / 2 : W) : (FIT.m === 'in' ? sc.x1 - gap / 2 : sc.ex1 + t / 2);
    const edgeKind = side => { const outer = side === 'L' ? i === 0 : i === n - 1, f = outer ? FIT[side === 'L' ? 'l' : 'r'] : FIT.m; return f === 'in' ? 'inset' : outer ? 'full' : 'half'; };
    sc.xl = xl; sc.xr = xr;
    const occ = [];
    if (sc.drawerFacade && sc.drawers.length) {
      const m = sc.drawers.length, zt = mainTop;
      for (let j = 0; j < m; j++) {
        const d = sc.drawers[j];
        let yA, yB;
        if (sc.manual) {
          yA = d.y0 - innerBot < 1 ? yBot : d.y0;
          yB = zt - d.y1 < 1 ? mainTopFront : d.y1;
        } else {
          yA = j === 0 ? yBot : d.y0;
          yB = j < m - 1 ? d.y1 : (sc.drawerShelf !== null ? sc.drawerShelf + t / 2 : mainTopFront);
        }
        const fw0 = xr - xl - gap, fh0 = yB - yA - gap - (GOLA || 0), dk = 'dr:' + sc.s.id + ':' + j, mdd = MODS[dk] || {};   // gola: hər siyirmə fasadının üstündə profil yeri
        if (GOLA) { hw[j === m - 1 && yB >= mainTopFront - 1 ? 'golaL' : 'golaC'] = (hw[j === m - 1 && yB >= mainTopFront - 1 ? 'golaL' : 'golaC'] || 0) + (xr - xl) / 1000; }
        const fw = mdd.fw > 0 ? mdd.fw : fw0, fh = mdd.fh > 0 ? mdd.fh : fh0;
        const fp = add({ key: dk, sec: sc.i, item: d.item || null, dj: j, name: 'Siyirmə fasadı', mat: 'facade', L: fw, Wd: fh, edges: [FA, FA, FA, FA], group: 'drawer', dr: sc.i + '-' + j, Lr: 0,
          box: { x: xl + gap / 2 + (fw0 - fw) / 2, y: yA + gap / 2, z: D, sx: fw, sy: fh, sz: tf } });
        if (mdd.fw > 0 || mdd.fh > 0) { fp.sizeMod = true; fp.auto = { w: r05(fw0), h: r05(fh0) }; }
        occ.push([yA, yB]);
      }
    }
    if (isHinged) {
      const k = sc.s.doors >= 0 ? sc.s.doors : (sc.w <= 600 ? 1 : 2);
      const ka = sc.s.adoors >= 0 ? sc.s.adoors : k;   // antresol qapısı ayrıca seçilir
      const ranges = [];
      if (Array.isArray(sc.s.dz)) sc.s.dz.forEach(z => {
        const ya = clamp(z.y0, yBot, fy1), yb = clamp(z.y1, yBot, fy1);
        if (yb - ya < 100) return;
        if (occ.some(([a, c]) => a < yb - 1 && c > ya + 1)) W1('Bölmə ' + (i + 1) + ': qapı siyirmə fasadının üstünə düşür');
        ranges.push([ya, yb, antY !== null && ya >= antSplit - 1 ? 'Antresol qapısı' : 'Qapı', z]);
      });
      else if (k > 0) {
        let cur = yBot;
        occ.sort((a, c) => a[0] - c[0]).forEach(([a, c]) => { if (a - cur > 100) ranges.push([cur, a, 'Qapı']); cur = Math.max(cur, c); });
        if (mainTopFront - cur > 100) ranges.push([cur, mainTopFront, 'Qapı']);
      }
      if (ka > 0 && antY !== null && !Array.isArray(sc.s.dz)) ranges.push([antSplit, fy1, 'Antresol qapısı', null, k > 0 ? null : 'a']);
      ranges.forEach(([ya, yb, nm, z, rk], ri) => {
        const kk = z ? z.k : nm === 'Antresol qapısı' ? ka : k, zl = z && z.x0 !== undefined ? z.x0 : xl, zr = z && z.x1 !== undefined ? z.x1 : xr;
        for (let j = 0; j < kk; j++) {
          const span = (zr - zl) / kk;
          const golaTop = GOLA && yb >= mainTopFront - 1 && nm === 'Qapı', dw0 = span - gap, dh0 = yb - ya - gap - (golaTop ? GOLA : 0);   // gola: üst qapı profil qədər qısa
          if (golaTop) hw.golaL = (hw.golaL || 0) + span / 1000;
          const hinge0 = kk === 1 && z && z.h ? z.h : kk === 1 ? ((z && (z.x0 !== undefined || z.x1 !== undefined) ? (zl + zr) / 2 < W / 2 - 0.01 : i < n / 2 - 0.01) ? 'L' : 'R') : (j < kk / 2 ? 'L' : 'R');
          const dkey = 'door:' + sc.s.id + ':' + (z ? 'z' + z.id : rk || ranges.indexOf(ranges.find(r => r[0] === ya))) + ':' + j, md = MODS[dkey] || {};
          // açılış: qapının öz seçimi (Qapılar rejimi) > şkafın «o biri tərəfə» seçimi > avtomatik
          const hinge = md.hside || (cab.hingeFlip && kk === 1 && !(z && z.h) ? (hinge0 === 'L' ? 'R' : 'L') : hinge0);
          // əl ilə ölçü: petlə tərəfi və alt kənar yerində qalır
          const dw = md.fw > 0 ? md.fw : dw0, dh = md.fh > 0 ? md.fh : dh0, dx = zl + j * span + gap / 2 + (hinge === 'R' ? dw0 - dw : 0);
          const style = md.style || cab.kglass || 'flat';   // mətbəx vitrini: alüminium çərçivəli şüşə qapı
          const dp = add({ key: dkey, sec: i, name: nm, mat: 'facade', L: dh, Wd: dw, edges: [FA, FA, FA, FA], group: 'door', hinge, style,
            box: { x: dx, y: ya + gap / 2, z: D, sx: dw, sy: dh, sz: style === 'glass' ? 6 : style === 'alu' ? 20 : tf } });
          const nDef = dh <= 900 ? 2 : dh <= 1600 ? 3 : dh <= 2000 ? 4 : 5, nH = md.hingeN >= 2 ? md.hingeN : nDef;
          let hp = Array.isArray(md.hingePos) && md.hingePos.length === nH ? md.hingePos.slice() : defHinges(dh, nH);
          hp = hp.map(v => clamp(v, 40, dh - 40)).sort((a, c) => a - c);
          // kombinin altındakı siyirmələr: orta petlələr siyirmə zonasından yuxarı köçürülür (alt və üst petlə yerində qalır)
          if (!(md.hingePos && md.hingePos.length === nH) && secs[i].kombi && secs[i].drawers.length && !facadeDr && hp.length > 2) {
            const yb = ya + gap / 2, bel = secs[i].drawers.filter(q => q.kz !== 'a'), abv = secs[i].drawers.filter(q => q.kz === 'a');
            const z1 = bel.length ? Math.max(...bel.map(q => q.y1)) - yb : null, z2 = abv.length ? Math.min(...abv.map(q => q.y0)) - yb : null;
            const top = hp[hp.length - 1], mid = hp.slice(1, -1);
            if (z2 == null) {
              const lo = r05(z1 + HINGE_ZONE + 2);
              if (mid.some(v => v - HINGE_ZONE < z1) && lo < top - HINGE_ZONE * 2) hp = [hp[0]].concat(mid.map((_, k) => r05(lo + (top - lo) * k / mid.length)), [top]);
            } else if (mid.some(v => (z1 != null && v - HINGE_ZONE < z1) || v + HINGE_ZONE > z2)) {
              // üstdə (və altda) siyirmə: orta petlələr siyirmələrin arasındakı zonaya (kombinin yanına) köçürülür
              const a = z1 != null ? z1 + HINGE_ZONE + 2 : hp[0] + HINGE_ZONE * 2, c2 = z2 - HINGE_ZONE - 2;
              if (c2 > a) hp = [hp[0]].concat(mid.map((_, k) => r05(mid.length > 1 ? a + (c2 - a) * k / (mid.length - 1) : (a + c2) / 2)), [top]);
            }
          }
          dp.hinges = { side: hinge, pos: hp, n: nH, edge: S.hingeEdge, d: 35, custom: !!(md.hingePos && md.hingePos.length === nH) };
          if (style === 'glass' || style === 'alu') {
            dp.noCut = true;
            const pf = style === 'alu' ? (md.prof || { c: 'silver', w: 20 }) : null, ded = pf ? (pf.w === 45 ? S.aluDeduct + 50 : S.aluDeduct) : 0;
            const gw = dw - ded, gh = dh - ded;
            if (pf) dp.prof = pf;
            dp.order = { kind: style, glass: md.glass || (style === 'glass' ? 'clear' : 'frosted'), gcol: md.gcol, w: dw, h: dh, gw: r05(gw), gh: r05(gh), prof: style === 'alu' ? 2 * (dw + dh) / 1000 : 0, pc: pf ? pf.c : undefined, pw: pf ? pf.w : undefined };
            dp.glass = dp.order.glass; if (md.gcol) dp.gcol = md.gcol;
            if (style === 'glass') hw.hingesGlass = (hw.hingesGlass || 0) + nH; else hw.hingesAlu = (hw.hingesAlu || 0) + nH;
          } else {
            if (cab.klift) { hw.kacc = hw.kacc || {}; hw.kacc.liftHK = (hw.kacc.liftHK || 0) + 1; dp.lift = cab.klift; }   // qaldırıcı mexanizm — petlə yoxdur
            else { hw.hinges += nH; dp.hingeKind = edgeKind(hinge); hw.hingeKinds[dp.hingeKind] += nH;
            dp.ops = Object.assign({}, dp.ops || {}, { hinges: { side: hinge, pos: hp, edge: S.hingeEdge, d: 35 } }); }
          }
          if (md.fw > 0 || md.fh > 0) { dp.sizeMod = true; dp.auto = { w: r05(dw0), h: r05(dh0) }; }
          doorExtras(dp, md, hw, hinge, dw, dh, cab);
          doorsInfo.push({ sec: i, x: dx, y: ya + gap / 2, w: dw, h: dh, hinge, key: dkey, style, hinges: dp.hinges, cnc: dp.ops && dp.ops.cnc, mirror: dp.mirror, wins: dp.wins });
          if (dp.ops && dp.ops.cnc) { hw.cncArea = (hw.cncArea || 0) + dw * dh / 1e6; if (dp.ops.cnc.gold) hw.patinaArea = (hw.patinaArea || 0) + dw * dh / 1e6; }
          if (dw > 600) W1('Qapı eni ' + Math.round(dw) + ' mm — 600 mm-dən enli qapı ağır olur, qapı sayını artırın');
        }
      });
    }
  });
  // daxili siyirmənin dayaq plankası petlənin yerinə düşməsin (petlə platası yan panelə vurulur)
  doorsInfo.forEach(d => { const sc = secs[d.sec]; if (!sc || !d.hinges || isKupe || sc.drawerFacade) return;
    // çəkilən elementlər (siyirmə, şalvarlıq, səbət, qab…) petlənin yanından keçə bilməz — hər biri ayrıca yoxlanır
    const sl = sc.drawers.map(q => [q.y0, q.y0 + q.hd, 0]).concat((sc.accs || []).filter(q => q.slide).map(q => [q.y0, q.y1, 1]));
    const hy0 = d.hinges.pos.map(v => d.y + v), H2 = sl.find(r => hy0.some(hy => hy + HINGE_ZONE > r[0] && hy - HINGE_ZONE < r[1]));
    if (!H2 || sc._hingeWarn) return;
    const y0 = H2[0], hit = hy0.find(hy => hy + HINGE_ZONE > H2[0] && hy - HINGE_ZONE < H2[1]);
    if (hit !== undefined) { sc._hingeWarn = true; W1('Bölmə ' + (d.sec + 1) + ': ' + (H2[2] ? 'çəkilən aksesuar' : 'siyirmələr') + ' petlənin yerinə düşür (petlə yerdən ' + Math.round(hit) + ' mm) — ' + (H2[2] ? 'aksesuarı' : 'siyirmələri') + ' petlədən yuxarı qaldırın (ən azı ' + Math.ceil(hit + HINGE_ZONE - y0) + ' mm) və ya petlələri köçürün'); } });


  // Kupe qapıları
  if (isKupe) {
    const Wo = W - 2 * t, Ho = innerTop - innerBot;
    const N = cab.doors.count > 0 ? cab.doors.count : (Wo <= 1800 ? 2 : Wo <= 2700 ? 3 : Wo <= 3600 ? 4 : 5);
    const ov = S.kupeOverlap;
    const dw = r05((Wo + (N - 1) * ov) / N), dh = r05(Ho - S.kupeDeduct);
    for (let j = 0; j < N; j++) { const mk = MODS['kupe:' + j] || {}; kupe.push({ key: 'kupe:' + j, x: t + j * (dw - ov), y: innerBot + S.kupeDeduct / 2, w: dw, h: dh, track: j % 2, fill: mk.fill || 'ldsp', matId: mk.matId && S.materials.some(mm => mm.id === mk.matId) ? mk.matId : null, ins: KUPE_INS[mk.ins] ? mk.ins : 'one', seg: kupeSegs(mk, dh, S), pc: cab.kpc || '', pw: cab.kpc ? cab.kpw || 20 : 20 }); }
    hw.kupeDoors = N; hw.kupeRail = Wo;
    // daxili siyirmə bir qapının açılan hissəsinə sığmalıdır — qapıların birləşdiyi yerin arxasında olsa çəkilib açılmır
    secs.forEach(sc => { if (!sc.drawers || !sc.drawers.length) return;
      const ok = kupe.some((k, j) => sc.x0 >= (j === 0 ? t : k.x + ov) - 1 && sc.x1 <= (j === N - 1 ? W - t : k.x + k.w - ov) + 1);
      if (!ok) W1('Bölmə ' + (sc.i + 1) + ': siyirmələr kupe qapılarının birləşmə yerinin arxasındadır — qapı açılanda siyirmə çıxmaya bilər; bölmənin enini qapıya uyğunlaşdırın'); });
    if (dw > 1100) W1('Kupe qapı eni ' + Math.round(dw) + ' mm — qapı sayını artırın');
    if (dh > 2750) W1('Kupe qapı hündürlüyü 2750 mm-dən böyükdür');
  }

  // Dekor plankalar (nalıçnik, tac): ön müstəvidə, qapılarla bir səviyyədə
  const TR = cab.trim || { l: 0, r: 0, top: 0, mat: 'facade', back: true };
  void TR;
  const trimM = TR.mat === 'body' ? bodyM : facM, ts = trimM.t, tmk = TR.mat === 'body' ? 'body' : 'facade';
  const zf = D + extF, bd = Math.min(100, D / 3);
  const trimBot = pt === 'panel' || pt === 'none' ? 0 : Y0;
  [['l', -TR.l], ['r', W]].forEach(([k, x]) => {
    const w = TR[k];
    if (w < 1) return;
    const h = H - trimBot;
    const wh = k === 'l' ? WL.lh : WL.rh, wt = k === 'l' ? WL.lt : WL.rt;
    const tn = wh > trimBot ? [{ c: k === 'l' ? 0 : 2, du: r05(wh - trimBot + 2), dv: r05(Math.min(wt + 2, w - 5)) }] : null;
    if (tn && wt + 2 >= w - 5) W1((k === 'l' ? 'Sol' : 'Sağ') + ' planka plintusdan dar olmamalıdır');
    add({ key: 'trim:' + k, notch: tn, name: 'Yan planka (nalıçnik)', mat: tmk, L: h, Wd: w, edges: [FA, 0, FA, FA], group: 'trim', box: { x, y: trimBot, z: zf - ts, sx: w, sy: h, sz: ts } });
    if (TR.back && w >= ts) add({ name: 'Bərkitmə planka', mat: tmk, L: h, Wd: bd, group: 'trim', box: { x: k === 'l' ? -ts : W, y: trimBot, z: zf - ts - bd, sx: ts, sy: h, sz: bd } });
  });
  if (TR.top >= 1) {
    const len = W + TR.l + TR.r;
    add({ key: 'trim:top', name: 'Üst tac planka', mat: tmk, L: len, Wd: TR.top, edges: [FA, 0, FA, FA], group: 'trim', box: { x: -TR.l, y: H, z: zf - ts, sx: len, sy: TR.top, sz: ts } });
    if (TR.back && TR.top >= ts) add({ name: 'Bərkitmə planka', mat: tmk, L: len, Wd: bd, group: 'trim', box: { x: -TR.l, y: H, z: zf - ts - bd, sx: len, sy: ts, sz: bd } });
  }
  if (TR.l || TR.r || TR.top) hw.confirmat += 6;
  // dekor yan panel: plankanın (varsa) bayır tərəfində
  const SPN = cab.sidePanel, spL = SPN === 'l' || SPN === 'both' ? facM.t : 0, spR = SPN === 'r' || SPN === 'both' ? facM.t : 0;
  [['l', spL, -TR.l - spL], ['r', spR, W + TR.r]].forEach(([k, th, x]) => { if (!th) return;
    add({ key: 'side:' + k, name: 'Dekor yan panel (' + (k === 'l' ? 'sol' : 'sağ') + ')', mat: 'facade', L: r05(H), Wd: r05(zf), edges: [FA, FA, FA, FA], group: 'side', box: { x, y: 0, z: 0, sx: th, sy: H, sz: zf } }); hw.confirmat += 4; });
  const xl = TR.l + spL, xr = TR.r + spR;
  const Wtot = W + xl + xr, Htot = H + TR.top;

  // Sokol
  const PL = cab.plinth, plK = PL.mat || (pt === 'legs' ? 'facade' : 'body'), plM = plK === 'facade' ? facM : bodyM, pts = plM.t;
  const backOff = WL.bh > 0 ? WL.bt + 2 : 0;
  if (pt === 'panel' && P > 0) {
    const len = W - 2 * t, sbk = Math.min(PL.setback, D / 2);
    add({ key: 'plinth', name: 'Sokol', mat: plK, L: len, Wd: P, edges: [TP, 0, 0, 0], box: { x: t, y: 0, z: D - pts - sbk, sx: len, sy: P, sz: pts } });
    const sd = D - pts - sbk - backOff;
    const supX = secs.slice(0, -1).map(sc => sc.ex1);
    if (n === 1 && W > 1000) supX.push(W / 2 - t / 2);
    if (sd > 30) supX.forEach(x => add({ name: 'Sokol dayağı', mat: 'body', L: sd, Wd: P, box: { x, y: 0, z: backOff, sx: t, sy: P, sz: sd } }));
    hw.confirmat += 4 + supX.length * 2;
  }
  if (pt === 'legs' && P > 0) {
    if (WL.bh > Y0) W1('Arxa plintus (' + fmt(WL.bh) + ' mm) ayaqdan hündürdür — alt panel plintusa dəyir, şkafı divardan ' + fmt(WL.bt) + ' mm aralı qoyun');
    const ph = Math.max(20, P - 2);
    const zFront = PL.front ? D + extF - Math.min(PL.setback, D / 2) : D + extF;
    const sl = PL.sides === 'left' || PL.sides === 'both', sr = PL.sides === 'right' || PL.sides === 'both';
    if (PL.front) add({ key: 'plinth', name: 'Sokol (ön)', mat: plK, L: W, Wd: ph, edges: [TP, 0, FA, FA], box: { x: 0, y: 0, z: zFront - pts, sx: W, sy: ph, sz: pts } });
    const sideLen = (PL.front ? zFront - pts : zFront) - backOff;
    if (sideLen > 30) [[sl, 0, 'L'], [sr, W - pts, 'R']].forEach(([on, x, kk]) => {
      if (!on) return;
      if ((kk === 'L' ? WL.lh : WL.rh) > 0) W1((kk === 'L' ? 'Sol' : 'Sağ') + ' tərəfdə divar plintusu var — yan baza divara dəyəcək');
      add({ key: 'plinth:' + kk, name: 'Sokol (yan)', mat: plK, L: sideLen, Wd: ph, edges: [TP, 0, 0, FA], box: { x, y: 0, z: backOff, sx: pts, sy: ph, sz: sideLen } });
    });
    if (PL.front || sl || sr) hw.plinthClips = (W <= 1000 ? 4 : W <= 2000 ? 6 : 8);
  }
  // yan divar plintusu: yerə qədər gələn yan panel plintusa dəyir
  [['l', WL.lh, WL.lt, 'Sol'], ['r', WL.rh, WL.rt, 'Sağ']].forEach(([k, h, tt, nm]) => {
    if (h > 0 && sideBot < h && !(TR[k] > 0)) W1(nm + ' divarda plintus var — yan panel ona dəyir: şkafı ' + fmt(tt) + ' mm aralı qoyun və ' + nm.toLowerCase() + ' planka verin');
  });
  // Metal ayaqlı karkas: dirəklər (küncdə və ortada) + dirəklər arasında tirlər (gövdənin altında; istəsə aşağıda da)
  if (pt === 'metal' && P > 0) {
    const pr = METAL_BY[PL.prof] || METAL_BY['40x40'], ws = metalWall(pr.id, 0), fin = PL.fin;
    const pw = pr.b, pd = pr.a, rh = pr.b, rd = pr.a;   // dirək: geniş üzü önə; tir: hündürlüyü rh, qalınlığı rd
    const nRow = W <= 1000 ? 2 : W <= 2000 ? 3 : 4, xs = Array.from({ length: nRow }, (_, i) => (W - pw) * i / (nRow - 1));
    const zs = [backOff, D - pd], fz = D - pd - backOff - pd;
    const mp = (key, name, axis, len, box, floor) => parts.push({ key, name, noCut: true, mat: 'body', L: r05(len), Wd: axis === 'y' ? pw : rh, edges: [0, 0, 0, 0], group: 'metal',
      metal: { prof: pr.id, ws, len: r05(len), qty: 1, fin, axis, floor: floor ? 1 : 0 }, box });
    let n = 0, rails = 0;
    xs.forEach((x, i) => zs.forEach((z, j) => mp('mb:p' + i + j, 'Metal ayaq ' + (++n), 'y', P, { x, y: 0, z, sx: pw, sy: P, sz: pd }, true)));
    const levels = PL.frame === 'none' ? [] : PL.frame === 'both' && P >= 250 ? [[P - rh, ''], [Math.min(120, Math.round(P * 0.2)), 'alt ']] : [[P - rh, '']];
    if (PL.frame === 'both' && P < 250) W1('Metal ayaq ' + fmt(P) + ' mm — alt çərçivə üçün yer azdır (ən azı 250 mm), yalnız üst çərçivə qoyuldu');
    if (PL.frame === 'none' && P > 300) W1('Çərçivəsiz ' + fmt(P) + ' mm metal ayaq yırğalanar — çərçivə seçin');
    levels.forEach(([y, lb], li) => {
      for (let i = 0; i + 1 < xs.length; i++) {
        const x0 = xs[i] + pw, len = xs[i + 1] - x0;
        if (len > 20) zs.forEach((z, j) => { rails++; mp('mb:x' + li + i + j, 'Metal ' + lb + 'tir (' + (j ? 'ön' : 'arxa') + ')', 'x', len, { x: x0, y, z, sx: len, sy: rh, sz: rd }); });
      }
      if (fz > 20) xs.forEach((x, i) => { rails++; mp('mb:z' + li + i, 'Metal ' + lb + 'tir (' + (i === 0 || i === xs.length - 1 ? 'yan' : 'ara') + ')', 'z', fz, { x: x + (pw - rd) / 2, y, z: backOff + pd, sx: rd, sy: rh, sz: fz }); });
    });
    hw.metalScrews = (hw.metalScrews || 0) + (PL.frame === 'none' ? xs.length * 2 : rails * 2);
    if (P < 60) W1('Metal ayaq çox alçaqdır (' + fmt(P) + ' mm) — ən azı 60 mm');
    if (WL.bh > Y0) W1('Arxa plintus (' + fmt(WL.bh) + ' mm) metal ayaqdan hündürdür — şkafı divardan ' + fmt(WL.bt) + ' mm aralı qoyun');
  }
  const legsPos = [];
  if (pt === 'legs') {
    const LG = cab.plinth.leg || { style: 'std' }, LS = LEG_BY[LG.style] || LEGS[0], ld = LG.d > 0 ? LG.d : LS.d;
    const nRow = LG.n >= 2 ? Math.round(LG.n / 2) : (W <= 1000 ? 2 : W <= 2000 ? 3 : 4), ins = Math.max(35, ld / 2 + 15);
    const zs = [ins, D - ins];
    for (let i = 0; i < nRow; i++) zs.forEach(z => legsPos.push({ x: nRow === 1 ? W / 2 : ins + (W - 2 * ins) * i / (nRow - 1), z, h: P, d: ld, style: LS.id, fin: LG.fin }));
    hw.legs = legsPos.length; hw.legStyle = LS.id;
    if (P < LS.h[0] || P > LS.h[1]) W1('«' + LS.name + '» ayaq adətən ' + LS.h[0] + '–' + LS.h[1] + ' mm olur (indi ' + fmt(P) + ')');
  }

  // LDSP arxalıq üstə: korpusun yanları, üstü, altı arxalığın qalınlığı qədər irəli çəkilir və qısalır
  const backOver = cab.backType === 'ldsp' && cab.backFit === 'over';
  if (backOver) parts.forEach(p => {
    if (!p.box || !/^(side:[LR]|aside:[LR]|top|bottom|ltop|abot)$/.test(p.key || '') || p.box.z > 0.5) return;
    p.box.z += t; p.box.sz -= t; p.Wd = r05(p.Wd - t);
  });
  if (backOver) parts.forEach(p => { if (/^(lrail|arail):b$/.test(p.key || '') && p.box && p.box.z < 0.5) p.box.z += t; });
  // Arxa divar
  if (cab.backType !== 'none') {
    const ldsp = cab.backType === 'ldsp';
    const M = ldsp ? bodyM : backM;
    // listin istifadə olunan sahəsi: kənarlardan kəsilən zolaq çıxılır
    const uL = M.L - 2 * S.trim, uW = M.W - 2 * S.trim;
    const fits = (w, h) => M.grain ? (h <= uL && w <= uW) : ((w <= uL && h <= uW) || (w <= uW && h <= uL));
    const g = ldsp ? 0 : S.backGap, gi = GR.d - GR.gap; // kanala girən hissə
    const X0 = backOver ? 0 : ldsp ? t : groove ? t - gi : g, X1 = backOver ? W : ldsp ? W - t : groove ? W - t + gi : W - g;
    const yOb = Math.min(Y0, sideBot);
    const yRanges = backOver ? (antOK ? [[yOb, Hl], [Hl, H]] : [[yOb, H]]) : groove
      ? (antOK ? [[innerBot - gi, Hl - t + gi], [Hl + t - gi, innerTop + gi]] : [[innerBot - gi, innerTop + gi]])
      : antOK ? [[ldsp ? innerBot : Y0 + g, ldsp ? Hl - t : Hl - g], [ldsp ? Hl + t : Hl + g, ldsp ? innerTop : H - g]] : [[ldsp ? innerBot : Y0 + g, ldsp ? innerTop : H - g]];
    yRanges.forEach(([y0, y1], yi) => {
    const hh = y1 - y0;
    // kanala salınan arxalıq arakəsmələrin arxasından keçir — bölünmür
    const joints = groove ? [] : secs.slice(0, -1).map(sc => sc.ex1 + t / 2);
    const bounds = [X0, ...joints, X1];
    const edgeX = (bi, side) => {
      if (bi === 0 || bi === bounds.length - 1) return bounds[bi];
      return bounds[bi] + (side === 'start' ? 1 : -1);
    };
    const pieces = [];
    let a = 0;
    while (a < bounds.length - 1) {
      let b = a + 1;
      while (b + 1 < bounds.length && fits(edgeX(b + 1, 'end') - edgeX(a, 'start'), hh)) b++;
      pieces.push([edgeX(a, 'start'), edgeX(b, 'end')]);
      a = b;
    }
    const name = backOver ? 'Arxa divar (LDSP, üstə)' : ldsp ? 'Arxa divar (LDSP)' : 'Arxa divar';
    const mat = ldsp ? 'body' : 'back';
    pieces.forEach(([xa, xb], pi) => {
      const pw = xb - xa, bkey = 'back:' + yi + ':' + pi;
      const zz = ldsp ? 0 : groove ? GR.off : -tb, th = ldsp ? t : tb;
      const fix = (w, h) => { if (ldsp) hw.confirmat += Math.max(4, Math.ceil(2 * (w + h) / 350)); else if (!groove) hw.backScrews += Math.ceil(2 * (w + h) / 150); };
      const nm = groove ? 'Arxa divar (kanala)' : name;
      // üstə vurulan LDSP: çöldən görünən kənarlara kromka (sol/sağ — uzun tərəflər, üst/alt — qısa)
      const oe = backOver ? (ya, yb) => [xa < 0.5 ? TH : 0, xb > W - 0.5 ? TH : 0, yb > H - 0.5 || (antOK && Math.abs(yb - Hl) < 0.5) ? TH : 0, ya <= yOb + 0.5 || (antOK && Math.abs(ya - Hl) < 0.5) ? TH : 0] : null;
      if (fits(pw, hh)) {
        add({ key: bkey, name: nm, mat, L: hh, Wd: pw, edges: oe ? oe(y0, y1) : undefined, box: { x: xa, y: y0, z: zz, sx: pw, sy: hh, sz: th } });
        fix(pw, hh);
      } else {
        W1(groove ? 'Kanala salınan arxa divar list ölçüsünə sığmır — üfüqi iki hissəyə bölündü (birləşmə yerinə H-profil və ya planka qoyun)' : 'Arxa divar list ölçüsünə sığmır — üfüqi iki hissəyə bölündü (birləşmə yerinə planka qoyun)');
        const h2 = (hh - 2) / 2;
        [y0, y0 + h2 + 2].forEach((yy, hi) => {
          add({ key: bkey + ':' + hi, name: nm, mat, L: h2, Wd: pw, edges: oe ? oe(yy, yy + h2) : undefined, box: { x: xa, y: yy, z: zz, sx: pw, sy: h2, sz: th } });
          fix(pw, h2);
        });
        if (groove) hw.hProfile = (hw.hProfile || 0) + pw;
      }
    });
    });
    // kanal: yanlar, üst/alt (və antresol panelləri) frezlənir
    if (groove) {
      const gk = /^(side:|aside:|top$|bottom$|ltop$|abot$)/;
      parts.forEach(p => { if (p.key && gk.test(p.key)) { p.ops = Object.assign({}, p.ops || {}, { groove: { off: GR.off, d: GR.d, w: GR.w, len: p.L } }); } });
      if (top === 'rails') W1('Üst plankalı korpusda arxa divarın üst kənarı kanala düşmür — yuxarıdan mıxlayın');
      if (tb + 0.5 > GR.w) W1('Kanalın eni (' + fmt(GR.w) + ' mm) arxa divardan (' + fmt(tb) + ' mm) dar ola bilməz');
    }
  }

  // Kombi bölməsi: arxa divar çıxarılır (cihaz divardan asılır), üstdə tüstü borusu üçün deşik, altda borular üçün kəsik, qapıda havalandırma
  const kombi = [];
  secs.forEach(sc => {
    const K = sc.kombi; if (!K) return;
    const label = 'Bölmə ' + (sc.i + 1), wallZ = -extB, xc = (sc.x0 + sc.x1) / 2, kx0 = xc - K.W / 2, ky1 = K.y + K.H, zc = wallZ + K.fz;
    const sideF = Math.max(...parts.filter(p => p.name === 'Yan panel').map(p => p.box.z + p.box.sz), D - extF);
    const topY = Math.min(...parts.filter(p => p.box && p.box.sy <= t + 0.6 && p.box.sx > p.box.sy && p.box.x < xc && p.box.x + p.box.sx > xc && p.box.y >= ky1 - 0.5 && !/Arxa|qapı|Qapı|Siyirmə/.test(p.name)).map(p => p.box.y).concat([innerTop]));
    const side = (sc.w - K.W) / 2, front = sideF - (wallZ + K.D), above = topY - ky1;
    kombi.push({ sec: sc.i, x: kx0, y: K.y, z: wallZ, sx: K.W, sy: K.H, sz: K.D, flue: K.flue, fd: K.fd, xc, zc, topY, vent: K.vent });
    if (side < 50) W1(label + ': kombi üçün bölmə dardır — yanlarda ' + Math.round(Math.max(0, side)) + ' mm qalır, ən azı 50 mm lazımdır (bölmənin içi ≥ ' + (K.W + 100) + ' mm)');
    if (front < 20) W1(label + ': kombi qapıya dəyir — şkafın dərinliyi ən azı ' + Math.ceil(D + 20 - front) + ' mm olmalıdır (cihazın önündə ≥ 20 mm boşluq)');
    if (K.y < innerBot - 0.5) W1(label + ': kombi alt paneldən aşağıdadır — hündürlüyünü yoxlayın');
    if (above < 0) W1(label + ': kombi bölməyə sığmır — üstündəki paneldən ' + Math.round(-above) + ' mm hündürdür');
    else if (above < 100) W1(label + ': kombinin üstündə cəmi ' + Math.round(above) + ' mm qalır — ən azı 100 mm lazımdır (tüstü borusu, təmir)');
    if (K.vent === 'none' && doorsInfo.some(d => d.sec === sc.i)) W1(label + ': kombi bağlı qapı arxasındadır, havalandırma yoxdur — qapıya barmaqlıq qoyun');
    const cx0 = sc.x0 - t / 2, cx1 = sc.x1 + t / 2, keep = [];
    parts.forEach(p => {
      const bx = p.box;
      if (/Arxa divar/.test(p.name) && bx.sz <= 20 && bx.x < cx1 && bx.x + bx.sx > cx0 && bx.y < ky1) {
        // arxalıq: kombi bölməsinin arxası açıq qalır (yanlardakı hissələr arakəsmənin ortasına qədər)
        const L0 = cx0 - bx.x, R0 = bx.x + bx.sx - cx1;
        if (L0 > 30) keep.push(Object.assign({}, p, { Wd: r05(L0), box: Object.assign({}, bx, { sx: L0 }) }));
        if (R0 > 30) keep.push(Object.assign({}, p, { Wd: r05(R0), box: Object.assign({}, bx, { x: cx1, sx: R0 }) }));
        return;
      }
      const horiz = bx.sy <= t + 0.6 && bx.sx > bx.sy && bx.sz > bx.sy && !/qapı|Qapı|Siyirmə/.test(p.name);
      if (horiz && bx.x < sc.x1 - 0.5 && bx.x + bx.sx > sc.x0 + 0.5) {
        const ax = partAxes(p);
        if (ax.uAx === 'x' && ax.vAx === 'z') {
          const ops = Object.assign({}, p.ops || {});
          if (K.flue === 'top' && bx.y >= ky1 - 0.5) {
            const v = r05(bx.z + bx.sz - zc);
            if (v - K.fd / 2 < 20 || v + K.fd / 2 > bx.sz - 5) W1(label + ': tüstü borusunun deşiyi ' + p.name.toLowerCase() + 'in kənarına çıxır — borunun divardan məsafəsini yoxlayın');
            ops.holes = (ops.holes || []).concat([{ d: K.fd, u: r05(xc - bx.x), v, pipe: true, why: 'kombi tüstü borusu' }]);
            p.ops = ops;
          } else if (K.pd > 0 && bx.y + bx.sy <= K.y + 0.5) {
            const dv = r05(wallZ + K.pd - bx.z), u0 = Math.max(0, sc.x0 - bx.x), u1 = Math.min(p.L, sc.x1 - bx.x);
            if (dv > 0 && dv < bx.sz - 40) {
              if (u0 <= 1 && u1 >= p.L - 1) { bx.z += dv; bx.sz -= dv; p.Wd = r05(p.Wd - dv); }
              else if (u0 <= 1) ops.notches = (ops.notches || []).concat([{ c: 2, du: r05(u1), dv, name: cornerName(ax, 2) + ' — kombi boruları' }]);
              else if (u1 >= p.L - 1) ops.notches = (ops.notches || []).concat([{ c: 3, du: r05(p.L - u0), dv, name: cornerName(ax, 3) + ' — kombi boruları' }]);
              else ops.cuts = (ops.cuts || []).concat([{ u0: r05(u0), u1: r05(u1), d: dv, why: 'kombi boruları' }]);
              p.ops = ops;
            }
          }
        }
      }
      keep.push(p);
    });
    parts.length = 0; keep.forEach(p => parts.push(p));
    // qapılarda havalandırma barmaqlığı: aşağıda və yuxarıda, ortada
    if (K.vent === 'grille') doorsInfo.filter(d => d.sec === sc.i).forEach(d => {
      const dp = parts.find(p => p.key === d.key); if (!dp) return;
      const gw = [400, 300, 250, 200].find(v => v <= d.w - 120), gh = 100; if (!gw || d.h < 500) return;
      const gx = r05((d.w - gw) / 2), off = 80, vs = [{ x: gx, y: off, w: gw, h: gh }, { x: gx, y: r05(d.h - off - gh), w: gw, h: gh }];
      dp.ops = Object.assign({}, dp.ops || {}, { vents: vs });
      hw.vents = (hw.vents || 0) + vs.length;
    });
  });

  // Kolon (şaquli beton), riger / kiriş (tavan altında üfüqi beton) və boru: şkaf onların ətrafında kəsilir
  const obst = [];
  // Riger: divar boyu, döşəmədən y hündürlükdən yuxarıda, divardan d qədər çıxır — korpusun yuxarı-arxa hissəsi kəsilir
  const beamCut = ob => {
    const wallZ = -extB, x0 = ob.x - 5, x1 = ob.x + ob.w + 5, yb = ob.y - 5, zFar = wallZ + ob.d + 5;
    obst.push({ type: 'beam', x: ob.x, w: ob.w, d: ob.d, y: ob.y, z0: wallZ });
    if (x1 <= 0 || x0 >= W || yb >= H) return;
    if (zFar >= D - 5) W1('Riger qapıya qədər çıxır — şkafın hündürlüyünü rigerin altına qədər azaldın');
    const keep = [];
    parts.forEach(p => {
      const bx = p.box;
      const ox0 = Math.max(bx.x, x0), ox1 = Math.min(bx.x + bx.sx, x1);
      if (ox1 - ox0 <= 0.5 || zFar <= bx.z || bx.y + bx.sy <= yb) { keep.push(p); return; }
      if (/Arxa divar/.test(p.name)) {
        if (bx.z > zFar) { keep.push(p); return; }
        const segs = [];
        if (bx.x < x0) segs.push([bx.x, x0, bx.y + bx.sy]);
        segs.push([Math.max(bx.x, x0), Math.min(bx.x + bx.sx, x1), Math.min(bx.y + bx.sy, yb - 2)]);
        if (bx.x + bx.sx > x1) segs.push([x1, bx.x + bx.sx, bx.y + bx.sy]);
        segs.forEach(([a, b, top]) => { const w = b - a, h = top - bx.y; if (w > 30 && h > 30) keep.push(Object.assign({}, p, { L: r05(h), Wd: r05(w), box: Object.assign({}, bx, { x: a, sx: w, sy: h }) })); });
        W1('Arxa divar riger altında kəsildi (' + fmt(Math.round(ob.y)) + ' mm hündürlüyə qədər)');
        return;
      }
      const ax = partAxes(p), horiz = ax.th === 'y', vert = ax.th === 'x';
      if (horiz) {
        // riger səviyyəsindəki üst panel / rəf — arxadan kəsilir
        if (bx.y + bx.sy <= yb) { keep.push(p); return; }
        if (ax.uAx !== 'x' || ax.vAx !== 'z') { keep.push(p); return; }
        const ops = Object.assign({}, p.ops || {}), dv = r05(zFar - bx.z), u0 = Math.max(0, ox0 - bx.x), u1 = Math.min(p.L, ox1 - bx.x);
        if (dv >= bx.sz - 40) { if (u0 <= 1 && u1 >= p.L - 1) { W1(p.name + ': riger bütün dərinliyi tutur — detal çıxarıldı'); return; } W1(p.name + ': riger üçün kəsik demək olar bütün dərinlikdədir'); }
        if (u0 <= 1 && u1 >= p.L - 1) { bx.z += dv; bx.sz -= dv; p.Wd = r05(p.Wd - dv); p.obstCut = true; keep.push(p); return; }
        if (u0 <= 1) ops.notches = (ops.notches || []).concat([{ c: 2, du: r05(u1), dv, name: cornerName(ax, 2) }]);
        else if (u1 >= p.L - 1) ops.notches = (ops.notches || []).concat([{ c: 3, du: r05(p.L - u0), dv, name: cornerName(ax, 3) }]);
        else ops.cuts = (ops.cuts || []).concat([{ u0: r05(u0), u1: r05(u1), d: dv, why: 'riger' }]);
        p.ops = ops; keep.push(p); return;
      }
      if (vert && ax.uAx === 'y' && ax.vAx === 'z') {
        // yan panel / arakəsmə: yuxarı-arxa küncü riger ölçüsündə kəsilir
        const du = r05(bx.y + bx.sy - yb), dv = r05(zFar - bx.z);
        if (du >= bx.sy - 40) { bx.z += dv; bx.sz -= dv; p.Wd = r05(p.Wd - dv); keep.push(p); return; }
        if (dv >= bx.sz - 40) W1(p.name + ': riger bütün dərinliyi tutur — şkafı rigerin altına qədər alçaldın');
        p.ops = Object.assign({}, p.ops || {}, { notches: ((p.ops || {}).notches || []).concat([{ c: 3, du, dv, name: cornerName(ax, 3) + ' — riger' }]) });
        keep.push(p); return;
      }
      keep.push(p);
    });
    parts.length = 0; keep.forEach(p => parts.push(p));
    rods.forEach(rd => { if (rd.x0 < x1 && rd.x1 > x0 && rd.y > yb - 40 && rd.z < zFar + 15) W1('Asılqan borusu rigerə dəyir — borunu aşağı salın'); });
  };
  (cab.obst || []).forEach(ob => {
    if (ob.type === 'beam') return beamCut(ob);
    const wallZ = -extB, col = ob.type === 'column';
    const r = col ? 0 : ob.w / 2 + 5, x0 = col ? ob.x - 5 : ob.x - r, x1 = col ? ob.x + ob.w + 5 : ob.x + r;
    const zc = col ? wallZ + ob.d + 5 : wallZ + ob.d, zFar = col ? zc : zc + r;
    obst.push({ type: ob.type, x: ob.x, w: ob.w, d: ob.d, z0: wallZ, zc, r });
    if (x1 <= 0 || x0 >= W) return;
    const keep = [];
    parts.forEach(p => {
      const bx = p.box; if (!p.key && !/Arxa divar|Sokol/.test(p.name)) { keep.push(p); return; }   // sokol dayağı da kolonun ətrafında qısalır
      const ox0 = Math.max(bx.x, x0), ox1 = Math.min(bx.x + bx.sx, x1);
      if (ox1 - ox0 <= 0.5 || zFar <= bx.z) { keep.push(p); return; }
      if (/Arxa divar/.test(p.name)) {
        // arxalıq: kolon/boru keçən zolaq çıxarılır
        if (bx.z > zFar) { keep.push(p); return; }
        const a = { L: p.L, Wd: bx.x < x0 ? x0 - bx.x : 0 }, c = bx.x + bx.sx > x1 ? bx.x + bx.sx - x1 : 0;
        if (a.Wd > 30) keep.push(Object.assign({}, p, { Wd: r05(a.Wd), box: Object.assign({}, bx, { sx: a.Wd }) }));
        if (c > 30) keep.push(Object.assign({}, p, { Wd: r05(c), box: Object.assign({}, bx, { x: x1, sx: c }) }));
        hw.obstCut = (hw.obstCut || 0) + 1;
        W1('Arxa divar ' + (col ? 'kolon' : 'boru') + ' keçən yerdə kəsildi (' + fmt(Math.round(x0)) + '–' + fmt(Math.round(x1)) + ' mm)');
        return;
      }
      const horiz = bx.sy < bx.sx && bx.sy < bx.sz, vert = !horiz && bx.sx < bx.sz;
      if (vert) {
        // yan panel / arakəsmə: arxadan qısalır
        const dz = zFar - bx.z; if (dz >= bx.sz - 60) { W1(p.name + ': ' + (col ? 'kolon' : 'boru') + ' ilə üst-üstə düşür — yerini dəyişin'); keep.push(p); return; }
        bx.z += dz; bx.sz -= dz; p.Wd = r05(p.Wd - dz); p.obstCut = true; keep.push(p); return;
      }
      if (!horiz) { keep.push(p); return; }
      const ax = partAxes(p); if (ax.uAx !== 'x' || ax.vAx !== 'z') { keep.push(p); return; }
      const ops = Object.assign({}, p.ops || {});
      if (!col && zc - r > bx.z + 8 && zc + r < bx.z + bx.sz - 8 && ob.x - r > bx.x + 8 && ob.x + r < bx.x + bx.sx - 8) {   // boru detalın içindən keçir — deşik (sığmırsa arxadan kəsik)
        ops.holes = (ops.holes || []).concat([{ d: r05(2 * r), u: r05(ob.x - bx.x), v: r05(bx.z + bx.sz - zc), pipe: true }]); hw.obstHole = (hw.obstHole || 0) + 1;
      } else {
        const dv = r05(zFar - bx.z), u0 = Math.max(0, ox0 - bx.x), u1 = Math.min(p.L, ox1 - bx.x);
        if (dv >= bx.sz - 40) {
          if (u0 <= 1 && u1 >= p.L - 1) { W1(p.name + ': ' + (col ? 'kolon' : 'boru') + ' bütün dərinliyi tutur — detal çıxarıldı'); return; }
          // dar detal (planka, dar rəf): nazik zolaq saxlamaq olmaz — maneənin iki tərəfində iki ayrı hissə
          const segs = [[0, u0], [u1, p.L]].filter(([a2, b2]) => b2 - a2 > 30);
          if (segs.length) hw.obstCut = (hw.obstCut || 0) + 1;
          segs.forEach(([a2, b2], k) => keep.push(Object.assign({}, p, { key: p.key + (segs.length > 1 ? (k ? ':R' : ':L') : ''), L: r05(b2 - a2), ops: p.ops, obstCut: true, box: Object.assign({}, bx, { x: bx.x + a2, sx: b2 - a2 }) })));
          W1(p.name + ': ' + (col ? 'kolon' : 'boru') + ' keçən yerdə ' + (segs.length > 1 ? 'iki hissəyə bölündü (' + segs.map(([a2, b2]) => fmt(r05(b2 - a2))).join(' + ') + ' mm)' : 'qısaldıldı (' + fmt(segs.length ? r05(segs[0][1] - segs[0][0]) : 0) + ' mm)'));
          return;
        }
        if (u0 <= 1 && u1 >= p.L - 1) { bx.z += dv; bx.sz -= dv; p.Wd = r05(p.Wd - dv); keep.push(p); return; }
        hw.obstCut = (hw.obstCut || 0) + 1;
        if (u0 <= 1) { ops.notches = (ops.notches || []).concat([{ c: 2, du: r05(u1), dv, name: cornerName(ax, 2) }]); }
        else if (u1 >= p.L - 1) { ops.notches = (ops.notches || []).concat([{ c: 3, du: r05(p.L - u0), dv, name: cornerName(ax, 3) }]); }
        else ops.cuts = (ops.cuts || []).concat([{ u0: r05(u0), u1: r05(u1), d: dv, why: col ? 'kolon' : 'boru' }]);
      }
      p.ops = ops; keep.push(p);
    });
    parts.length = 0; keep.forEach(p => parts.push(p));
    rods.forEach(rd => { if (rd.x0 < x1 && rd.x1 > x0 && rd.z < zFar + 15) W1('Asılqan borusu ' + (col ? 'kolona' : 'boruya') + ' dəyir — borunu qısaldın və ya yerini dəyişin'); });
    if (parts.some(p => /Siyirmə yanı/.test(p.name) && p.box.x < x1 && p.box.x + p.box.sx > x0 && p.box.z < zFar)) W1('Siyirmə qutusu ' + (col ? 'kolona' : 'boruya') + ' dəyir — siyirmə dərinliyini azaldın');
  });
  // əl ilə dəyişdirilmiş fasadlar qonşu fasadlara dəyirmi?
  if (parts.some(p => p.sizeMod)) {
    const fr = parts.filter(p => p.group === 'door' || p.name === 'Siyirmə fasadı');
    const hit = (a, c) => a.box.x < c.box.x + c.box.sx - 0.5 && c.box.x < a.box.x + a.box.sx - 0.5 && a.box.y < c.box.y + c.box.sy - 0.5 && c.box.y < a.box.y + a.box.sy - 0.5;
    fr.filter(p => p.sizeMod).forEach(p => { if (fr.some(q => q !== p && hit(p, q))) W1(p.name + ' (əl ilə ölçü ' + fmt(p.box.sx) + '×' + fmt(p.box.sy) + '): qonşu fasada dəyir'); });
    fr.filter(p => p.sizeMod).forEach(p => { if (p.box.x < -0.5 || p.box.x + p.box.sx > W + 0.5 || p.box.y + p.box.sy > H + 0.5) W1(p.name + ': əl ilə yazılan ölçü şkafdan kənara çıxır'); });
  }
  // tutacaqlar
  if (!isKupe) parts.forEach(p => {
    const isDoor = p.group === 'door', isDr = p.name === 'Siyirmə fasadı' || p.name === 'Siyirmə ön paneli';
    if (!isDoor && !isDr) return;
    const md = (p.key && MODS[p.key]) || {}, hd = normHandle(md.handle || cab.handle, cab.handle);
    if (hd.none) { p.handle = { none: true, off: true }; return; }
    if (cab.elev > 0 && (cab.fdrop > 0 || cab.golaU > 0) && !md.handle) { p.handle = { none: true, off: true }; return; }   // altdan tutulur — tutacaq və push yoxdur
    const bx = p.box, lift = isDoor && p.lift, open = isDoor && !lift ? (p.hinge === 'L' ? 'R' : 'L') : 'C';   // qaldırıcılı qapı — tutacaq siyirmədəki kimi ortada
    const rw = p.free && p.free.rot && p.free.plane === 'xy' && Array.isArray(p.free.loop) ? Math.max(...p.free.loop.map(q => q[0])) - Math.min(...p.free.loop.map(q => q[0])) : bx.sx;   // fırlanmış sərbəst fasad (yan divarda): öz eni
    const pl = placeHandle(hd, lift ? 'lift' : isDoor && p.flap ? 'flap' : isDoor ? 'door' : 'drawer', rw, bx.sy, open, (cab.elev || 0) + bx.y, cab);
    if (!pl) return;
    p.handle = pl; hw.handles++;
    if (pl.none) { hw.pushOpen++; p.ops = Object.assign({}, p.ops || {}, { handle: { name: pl.m.name, none: true } }); }
    else {
      const k = hd.id + '|' + hd.fin + (hd.fin === 'custom' ? hd.col : ''); if (!(cab.gola && pl.m.t === 'gola')) { const e = hw.handleList[k] || (hw.handleList[k] = { id: hd.id, fin: hd.fin, col: hd.col, q: 0 }); e.q++; }
      if (!pl.fits) W1(p.name + ': «' + pl.m.name + '» tutacağı fasaddan uzundur — kiçik ölçü seçin');
      p.ops = Object.assign({}, p.ops || {}, { handle: { name: pl.m.name, fin: (FIN_BY[hd.fin] || {}).name, holes: pl.holes.map(([u, v]) => [r05(u), r05(v)]), edge: pl.m.edge, full: pl.m.full, inset: pl.m.t === 'inset', len: pl.len, th: pl.m.th, pos: pl.pos, u: r05(pl.u) } });
    }
    if (isDoor) { const di = doorsInfo.find(d => d.key === p.key); if (di) di.handle = pl; }
  });
  // zamok tutacağın üstünə düşməsin (yeri əl ilə yazılmayıbsa): tutacaqdan yuxarı, sığmasa aşağı
  parts.forEach(p => { const L = p.lock, hp = p.handle; if (!L || !L.auto || !hp || hp.none || hp.off || !(hp.v >= 0)) return;
    const half = (hp.orient === 'h' ? 20 : (hp.len || 0) / 2) + 45; if (Math.abs(L.v - hp.v) >= half) return;
    const up = hp.v + half, dn = hp.v - half; L.v = r05(up <= p.box.sy - 30 ? up : dn >= 30 ? dn : L.v); });
  if (!cab.gola && Object.keys(hw.handleList).some(k => k.startsWith('gola|'))) W1('Gola profil: korpusda profil yeri və fasadın hündürlüyü (adətən 30–35 mm qısa) ayrıca nəzərə alınmalıdır');

  parts.forEach(p => { p.L = r05(p.L); p.Wd = r05(p.Wd); });
  const okPart = p => p.L > 0 && p.Wd > 0 && p.box.sx > 0 && p.box.sy > 0 && p.box.sz > 0;
  if (parts.some(p => !okPart(p))) {
    W1('Bəzi detallar bu ölçüyə sığmır — ölçüləri və bölmə sayını yoxlayın');
    for (let i = parts.length - 1; i >= 0; i--) if (!okPart(parts[i])) parts.splice(i, 1);
  }
  // fasad gözlənilirdi, amma heç biri alınmadı (məs. siyirmələr bütün hündürlüyü tutur) — korpus tam dərinlikdə olsun
  if (hasFront && !parts.some(p => p.mat === 'facade' && (p.group === 'door' || p.group === 'drawer'))) return build(Object.assign({}, cab, { _noFront: true }), S);
  // eskizdən əlavə panellər
  (cab.xp || []).forEach(q => {
    const dx = q.x2 - q.x1, dy = q.y2 - q.y1, len = Math.hypot(dx, dy), z = backInset, d = partD;
    if (len < 40) return;
    const base = { key: 'xp:' + q.id, xp: q.id, mat: 'body', Wd: d, edges: [FR, 0, 0, 0] };
    if (Math.abs(dy) < 0.5) add(Object.assign(base, { name: 'Rəf (əlavə)', L: r05(len), box: { x: Math.min(q.x1, q.x2), y: q.y1 - t / 2, z, sx: len, sy: t, sz: d } }));
    else if (Math.abs(dx) < 0.5) add(Object.assign(base, { name: 'Arakəsmə (əlavə)', L: r05(len), box: { x: q.x1 - t / 2, y: Math.min(q.y1, q.y2), z, sx: t, sy: len, sz: d } }));
    else {
      const ang = Math.atan2(dy, dx), cs = Math.cos(ang), sn = Math.sin(ang), hl = len / 2, ht = t / 2, mx = (q.x1 + q.x2) / 2, my = (q.y1 + q.y2) / 2;
      const loop = [[-hl, -ht], [hl, -ht], [hl, ht], [-hl, ht]].map(([u, v]) => [u * cs - v * sn, u * sn + v * cs]);
      const pts = loop.map(([u, v]) => [mx + u, my + v]), xs = pts.map(v => v[0]), ys = pts.map(v => v[1]);
      let deg = Math.round(Math.abs(ang * 180 / Math.PI)) % 180; if (deg > 90) deg = 180 - deg;
      add(Object.assign(base, { name: 'Çəp panel', L: r05(len), slant: { plane: 'xy', loop, depth: d, c: { x: mx, y: my, z: z + d / 2 }, rot: 0, pts, ang: deg },
        box: { x: Math.min(...xs), y: Math.min(...ys), z, sx: Math.max(...xs) - Math.min(...xs), sy: Math.max(...ys) - Math.min(...ys), sz: d }, ops: { note: 'Uclar ' + deg + '° bucaqla kəsilir (çəp panel)' } }));
    }
    hw.confirmat += 2 * cj(d);
  });
  // qalınlığı dəyişən detal: onun daxili üzünə dirənən detalların ucu yeni üzə çəkilir (yan panel üst panelin altına qədər və s.)
  thkFx.forEach(({ p: tp, fx }) => fx.forEach(f => {
    const SZ = { x: 'sx', y: 'sy', z: 'sz' }, oth = ['x', 'y', 'z'].filter(a => a !== f.k), tb = tp.box; let n = 0;
    parts.forEach(q => {
      if (q === tp || !q.box || q.slant || q.metal && q.metal.axis) return;
      const qb = q.box, qlo = qb[f.k], qhi = qlo + qb[SZ[f.k]];
      if (Math.abs((f.end === 'max' ? qhi : qlo) - f.old) > 0.6) return;
      if (!oth.every(a => Math.min(qb[a] + qb[SZ[a]], tb[a] + tb[SZ[a]]) - Math.max(qb[a], tb[a]) > 0.5)) return;
      const delta = f.end === 'max' ? f.nw - f.old : f.old - f.nw;   // + uzanır, − qısalır
      const ax = partAxes(q);
      // detal qalınlığı ilə dirənir (dayaq plankası və s.): sürüşür, kiçilmir
      if (ax.th === f.k) { f.tr = (f.tr || []).concat(f.end === 'min' ? qhi : qlo); qb[f.k] = r05(qlo + (f.nw - f.old)); n++; return; }
      if (qb[SZ[f.k]] + delta < 10) return;
      if (f.end === 'min') qb[f.k] = f.nw; qb[SZ[f.k]] = r05(qb[SZ[f.k]] + delta);
      if (f.k === ax.uAx) q.L = r05(q.L + delta); else if (f.k === ax.vAx) q.Wd = r05(q.Wd + delta);
      n++;
    });
    void n;
  }));
  // siyirmələr arakəsmə / yan panelə dirənmir (rels boşluğu var) — qalınlaşma relsin yerini daraldırsa xəbər ver
  thkFx.forEach(({ p: tp, fx }) => fx.forEach(f => { if (f.k !== 'x' || Math.abs(f.nw - f.old) < 0.01) return;
    const into = f.end === 'min' ? f.nw > f.old : f.nw < f.old; if (!into) return;
    let gmin = Infinity; const walls = [f.old].concat(f.tr || []), sh = Math.abs(f.nw - f.old);
    parts.forEach(q => { if (!/^Siyirmə (yanı|dibi|ön\/arxa)/.test(q.name) || !q.box || !(q.box.y < tp.box.y + tp.box.sy && q.box.y + q.box.sy > tp.box.y)) return;
      if (!(Math.min(q.box.z + q.box.sz, tp.box.z + tp.box.sz) > Math.max(q.box.z, tp.box.z))) return;
      const g0 = Math.min(...walls.map(w => f.end === 'min' ? q.box.x - w : w - (q.box.x + q.box.sx)).filter(v => v > -0.5));
      if (g0 < 60) gmin = Math.min(gmin, g0 - sh); });
    if (gmin < 12.5) W1(tp.name + ': qalınlaşdı — yanındakı siyirmə ilə arasında ' + fmt(Math.max(0, r05(gmin))) + ' mm qalır, rels üçün 12,5 mm lazımdır (siyirmə qutusunu ' + fmt(r05(12.5 - gmin)) + ' mm dar edin)');
  }));
  // avadanlıq yeri (mətbəx qurucusu): quraşdırılan qabyuyan — yalnız fasad, sərbəst soyuducu — heç nə kəsilmir (yer saxlanır)
  // sərbəst soyuducu qutusu: alt panel, sokol və ayaq yoxdur — soyuducu döşəmədə dayanır
  if (cab.nicheFloor) { const keep = parts.filter(p => p.key !== 'bottom' && !/^plinth/.test(p.key || '') && !/Sokol/.test(p.name)); parts.length = 0; keep.forEach(p => parts.push(p)); legsPos.length = 0; hw.legs = 0; hw.plinthClips = 0; }
  if (cab.appl) {
    const keep = parts.filter(p => p.group === 'trim' || ((cab.appl === 'dw' || cab.appl === 'wm') && p.group === 'door'));   // doldurucu planka (nalıçnik) qalır
    parts.length = 0; keep.forEach(p => parts.push(p));
    ['confirmat', 'supports', 'backScrews', 'legs', 'plinthClips', 'hinges', 'hingesGlass', 'hingesAlu', 'hingesFold', 'minifix', 'dowels', 'corners', 'cornerScrews', 'boxConf', 'rods', 'rodLen'].forEach(k => { if (typeof hw[k] === 'number') hw[k] = 0; });
    hw.slides = {}; rods.length = 0; legsPos.length = 0;
    if (cab.appl !== 'dw' && cab.appl !== 'wm') { hw.handles = 0; hw.handleList = {}; doorsInfo.length = 0; }
  }
  splitLong(parts, S, { body: bodyM, facade: facM, back: backM }, W1);
  return { doorY: { bot: yBot, top: fy1, ant: antSplit, gap }, cab, W, H, D, Dtot, extF, extB, Wtot, Htot, trim: TR, t, tf, tb, P, Y0, pt, bottom, top, innerBot, innerTop, mainTop, antY, antBox: antOK, Hl, partD, shelfD, zPartFront,
    xl, xr, backInset, zone, secs, parts, rods, kupe, kombi, appl: (cab.kapp || []).map(q => Object.assign({}, q, q.top ? { y: H + (cab.worktop && cab.worktop.on ? cab.worktop.t : 0) } : {})), doorsInfo, hw, warn: kitchenWarn(cab, warn, hw, W, D), isKupe, isHinged, legs: legsPos, obst, worktop: cab.worktop && cab.worktop.on ? Object.assign({ W, D: D + extF + extB + (cab.worktop.over || 0) + (cab.worktop.back || 0) }, cab.worktop) : null, mats: { body: bodyM, facade: facM, back: backM } };
}

/* ---------- Kəsim siyahısı ---------- */
const ORDER = ['Yan panel', 'Antresol yan paneli', 'Üst panel', 'Aşağı korpusun üstü', 'Antresol alt paneli', 'Alt panel', 'Arakəsmə', 'Antresol arakəsməsi', 'Antresol rəfi', 'Üst planka (aşağı korpus)', 'Alt planka (antresol)', 'Rəf', 'Üst planka', 'Sokol', 'Sokol (ön)', 'Sokol (yan)', 'Sokol dayağı',
  'Arxa divar (LDSP)', 'Yan planka (nalıçnik)', 'Üst tac planka', 'Bərkitmə planka', 'Qapı', 'Antresol qapısı', 'Siyirmə fasadı', 'Siyirmə ön paneli', 'Siyirmə yanı', 'Siyirmə ön/arxa', 'Siyirmə arxası (gizli rels)', 'Arxa divar', 'Arxa divar (kanala)', 'Siyirmə dibi', 'Siyirmə dibi (kanala)'];
const CAT = name => /Qapı|fasad|nalıçnik|tac/.test(name) ? 'front' : /Siyirmə/.test(name) ? 'drawer' : /Arxa/.test(name) ? 'back' : /Rəf/.test(name) ? 'shelf' : /Sokol|planka/.test(name) ? 'plinth' : 'carcass';

function cutSize(p, S) {
  const mode = S.edge.sub || (S.edge.subtract ? 'thick' : 'none');
  if (mode === 'none') return { L: p.L, W: p.Wd };
  const e = p.edges, sub = v => (mode === 'all' ? (+v || 0) : (v >= 1 ? v : 0));
  if (p.contour) { const c = sub(p.contour.th); return { L: r05(p.L - 2 * c), W: r05(p.Wd - 2 * c) }; }
  return { L: r05(p.L - sub(e[2]) - sub(e[3])), W: r05(p.Wd - sub(e[0]) - sub(e[1])) };
}

const cutOvKey = p => p.name + '|' + p.L + '|' + p.Wd;
const cabQty = c => clamp(int(c && c.qty, 1), 1, 999);
// qapı və fasad detalları (kəsim siyahısında «Qapılar və fasadlar» bölməsinə düşür)
function isFrontPart(p) { return !!p && (p.group === 'door' || p.name === 'Siyirmə fasadı' || p.fhw === 'door' || p.fhw === 'drawer' || (p.group === 'drawer' && p.mat === 'facade')); }
// mebelin harada olduğu (mətbəxdə: alt modul, üst modul, penal …)
function cabWhere(c) { const k = kitchenOf(c); return k && KSTD[k] ? KSTD[k].name : ''; }
function cutList(project, S, byCab) {
  const builds = project.cabinets.map(c => build(c, S));
  // eyni şkafdan neçə ədəd (c.qty): hər şey (detal, furnitura, sifariş) o qədər dəfə sayılır
  const reps = []; builds.forEach((b, ci) => { for (let k = 0; k < cabQty(project.cabinets[ci]); k++) reps.push([b, ci]); });
  const groups = new Map(), orders = [], metal = {}, mx = { feet: 0, joints: 0, paint: 0, paintBy: {}, screws: 0 };
  reps.forEach(([b, ci]) => {
    // loft rəfləri metala şurupla: birbaşa dirəyə — hər küncdə 2 (8 əd.), çərçivəyə/örtüyə — 4 əd.
    { const g = b.cab && b.cab.gen; if (g && g.t === 'loft') mx.screws += b.parts.filter(p => /^(Rəf|Üst səth)$/.test(p.name)).length * (g.fix === 'direct' ? 8 : 4); }
    mx.screws += (b.hw && b.hw.metalScrews) || 0;
    b.kupe.forEach((k, j) => { const sg = k.seg || [{ y: 0, h: k.h, f: k.fill, gl: 'clear', mt: '' }], n = sg.length;
      sg.forEach((q, i) => { if (q.f === 'ldsp') return; const o = { ci, name: 'Kupe qapı ' + (j + 1) + ' doldurması' + (n > 1 ? ' (' + (i + 1) + '-ci hissə)' : ''), cab: b.cab.name, kind: 'kupe', glass: q.f === 'mirror' ? 'mirror' : q.gl || 'clear', w: k.w, h: r05(q.h), gw: r05(k.w - S.aluDeduct), gh: r05(q.h - (n > 1 ? S.aluDeduct / 2 + 5 : S.aluDeduct)), prof: 0, hinges: 0 };
        if (q.f === 'mirror' && q.mt) o.gcol = KUPE_MT[q.mt].toLowerCase(); orders.push(o); }); });
    b.parts.forEach(p => addPart(b, ci, p));
  });
  // mətbəx sokolu: hissələr divar boyu (birinci şkafın altında sayılır)
  const kpl = kitchenPlinth(project, S);
  if (kpl) kpl.pieces.forEach(pc => addPart(builds[pc.ci], pc.ci, { common: true, name: pc.kind === 'front' ? 'Sokol (mətbəx)' : 'Sokol (mətbəx, yan)', mat: kpl.mat, L: r05(pc.len), Wd: r05(pc.h), edges: [S.edge.plinth !== undefined ? S.edge.plinth : S.edge.thin, 0, 0, 0] }));
  // mətbəx tacı və işıq plankası
  ['tac', 'light'].forEach(md => { const K = kitchenStrips(project, S, md); if (!K) return;
    K.pieces.forEach(pc => addPart(builds[pc.ci], pc.ci, md === 'light' ? { common: true, name: 'İşıq plankası (mətbəx)', mat: K.mat, L: r05(pc.len), Wd: r05(pc.h), edges: [S.edge.facade, 0, S.edge.facade, S.edge.facade] }
      : pc.kind === 'cap' ? { common: true, name: 'Tac qapağı (mətbəx)', mat: K.mat, L: r05(pc.len), Wd: r05(pc.t), edges: [S.edge.facade, 0, 0, 0] }
      : { common: true, name: pc.kind === 'front' ? 'Tac (mətbəx)' : 'Tac (mətbəx, yan)', mat: K.mat, L: r05(pc.len), Wd: r05(pc.h), edges: [S.edge.facade, 0, 0, 0] })); });
  function addPart(b, ci, p) {
    {
      if (p.leg || p.soft || p.stone || p.basin) return;
      if (p.metal) { const m = p.metal, mL = (m.segs || [[m.len, m.qty]]).reduce((a2, q) => a2 + q[0] * q[1], 0); (m.segs || [[m.len, m.qty]]).forEach(([sl, sq]) => { const k = m.prof + '|' + (m.ws || 0) + '|' + Math.round(sl) + '|' + m.fin; const e = metal[k] || (metal[k] = { prof: m.prof, ws: m.ws || 0, len: Math.round(sl), fin: m.fin, qty: 0, brace: m.brace && (m.pat === 'x' || m.pat === 'half' || m.pat === 'xcut'), names: [] }); e.qty += sq; { const nm = p.name.replace(/\s*\d+(\.\d+)?[AB]?$/, ''); if (!e.names.includes(nm)) e.names.push(nm); } }); if (m.floor) mx.feet += m.floor === true ? 1 : m.floor; mx.joints += BENT_PAT[m.pat] ? BENT_PAT[m.pat] : m.brace ? 2 * m.qty : m.axis === 'y' ? 0 : 2; { const pa = 2 * ((METAL_BY[m.prof] || METAL[0]).a + (METAL_BY[m.prof] || METAL[0]).b) * mL / 1e6; mx.paintBy[m.fin] = (mx.paintBy[m.fin] || 0) + pa; } mx.paint += (m.brace ? 2 * ((METAL_BY[m.prof] || METAL[0]).a + (METAL_BY[m.prof] || METAL[0]).b) : 2 * ((METAL_BY[m.prof] || METAL[0]).a + (METAL_BY[m.prof] || METAL[0]).b)) * mL / 1e6; return; }
      if (p.gorders && p.mirror && p.handle && Array.isArray(p.handle.holes)) { const M = p.mirror, nh = p.handle.holes.filter(([u, v]) => u > M.x0 && u < M.x0 + M.w && v > M.y0 && v < M.y0 + M.h).length; if (nh) p.gorders[0].holes = nh; }   // tutacaq güzgünün üstündədir — güzgüdə deşik
      if (p.gorders) p.gorders.forEach((o, i) => orders.push(Object.assign({ ci, name: p.name + (p.gorders.length > 1 ? ' (' + (i + 1) + ')' : ''), cab: b.cab.name }, o, { hinges: 0 })));
      if (p.noCut) { orders.push(Object.assign({ ci, name: p.name, cab: b.cab.name }, p.order, { hinges: p.hinges ? p.hinges.n : 0 })); return; }
      const B0 = p.mat === 'body' ? b.mats.body : p.mat === 'facade' ? b.mats.facade : b.mats.back;
      let M = p.matId ? matById(S, p.matId) : B0, ply = 1;
      // 2 qat: eyni dekorlu iki lövhə üst-üstə yapışdırılır (məs. 36 = 2 × 18) — kəsimdə əsas lövhədən 2 ədəd
      if (p.matId && M.id !== B0.id && Math.abs(M.t - 2 * B0.t) < 0.01 && String(M.color).toLowerCase() === String(B0.color).toLowerCase()) { M = B0; ply = 2; }
      if (!groups.has(M.id)) groups.set(M.id, { mat: M, rows: new Map() });
      const g = groups.get(M.id);
      let cs = cutSize(p, S), ovk = cutOvKey(p), ovFrom = null;
      const ov = project.cutOv && project.cutOv[ovk];
      if (ov && (ov.L !== cs.L || ov.W !== cs.W)) { ovFrom = { L: cs.L, W: cs.W }; p = Object.assign({}, p, { L: r05(p.L + ov.L - cs.L), Wd: r05(p.Wd + ov.W - cs.W) }); cs = { L: ov.L, W: ov.W }; }
      const pname = ply > 1 ? p.name + ' (2 qat, yapışdırılır)' : p.name;
      // 'mod': hər modulun korpusu ayrıca, qapı və fasadlar sonda (haranın qapısı yazılır), mətbəxin ümumi sokol/tacı ayrıca
      const rk = byCab === 'mod' ? (isFrontPart(p) ? 2 : p.common ? 1 : 0) : 0;
      const key = [byCab ? ci : '', rk, pname, p.L, p.Wd, p.edges.join(','), p.contour ? p.contour.th + ':' + Math.round(p.contour.len) + ':' + (p.contour.wide || 0) : '', p.ops ? JSON.stringify(p.ops) : ''].join('|');
      if (!g.rows.has(key)) g.rows.set(key, { name: pname, L: p.L, W: p.Wd, cL: cs.L, cW: cs.W, qty: 0, edges: p.edges.slice(), cabs: {}, ci: byCab ? ci : -1, rk, cat: CAT(p.name), ops: p.ops || null, contour: p.contour || null, contour2: p.contour2 || null, sample: p, ovKey: ovk, ovFrom });
      const r = g.rows.get(key);
      r.qty += ply; r.cabs[ci] = (r.cabs[ci] || 0) + ply;
    }
  }
  let no = 0;
  const out = [];
  const mats = [...groups.values()].sort((a, b) => (b.mat.t - a.mat.t) || a.mat.name.localeCompare(b.mat.name));
  mats.forEach(g => {
    const rows = [...g.rows.values()].sort((a, b) => (a.rk - b.rk) || (a.ci - b.ci) || (ORDER.indexOf(a.name) - ORDER.indexOf(b.name)) || (b.L - a.L) || (b.W - a.W));
    rows.forEach(r => { r.no = ++no; });
    const area = rows.reduce((s, r) => s + r.L * r.W * r.qty, 0) / 1e6;
    const count = rows.reduce((s, r) => s + r.qty, 0);
    out.push({ mat: g.mat, rows, area, count });
  });
  // Kromka
  const edges = {};
  out.forEach(g => g.rows.forEach(r => {
    r.edges.forEach((th, i) => {
      if (!th) return;
      const len = i < 2 ? r.L : r.W;
      const ex = S.edge.extra !== undefined ? S.edge.extra : 30, wf = 1 + (S.edge.waste || 0) / 100;
      edges[th] = (edges[th] || 0) + r.qty * (len + ex) * wf / 1000;
    });
    [r.contour, r.contour2].forEach(cc => { if (!cc) return; const ex = S.edge.extra !== undefined ? S.edge.extra : 30, wf = 1 + (S.edge.waste || 0) / 100, th = cc.wide ? cc.th + '×' + cc.wide : cc.th; edges[th] = (edges[th] || 0) + r.qty * (cc.len + ex) * wf / 1000; });
  }));
  // Furnitura
  const hw = { handleList: {}, pushOpen: 0, cncArea: 0, plinthClips: 0, hingesGlass: 0, hingesAlu: 0, hinges: 0, slides: {}, handles: 0, legs: 0, rodLen: 0, rods: 0, supports: 0, confirmat: 0, minifix: 0, dowels: 0, corners: 0, cornerScrews: 0, joins: {}, backScrews: 0, kupe: [] };
  reps.forEach(([b, ci]) => {
    const h = b.hw;
    if (h.acc) { hw.acc = hw.acc || {}; Object.keys(h.acc).forEach(k => { hw.acc[k] = (hw.acc[k] || 0) + h.acc[k]; }); }
    [h.kacc, b.cab && b.cab.kacc].forEach(ka => { if (ka) { hw.kacc = hw.kacc || {}; Object.keys(ka).forEach(k => { hw.kacc[k] = (hw.kacc[k] || 0) + ka[k]; }); } });   // qaldırıcı (build) + mətbəx aksesuarları (şkafın özündə)
    hw.vents = (hw.vents || 0) + (h.vents || 0); if (h.hidBrk) hw.hidBrk = (hw.hidBrk || 0) + h.hidBrk;
    hw.obstCut = (hw.obstCut || 0) + (h.obstCut || 0); hw.obstHole = (hw.obstHole || 0) + (h.obstHole || 0);
    if (h.soft) { const T = hw.soft || (hw.soft = { fab: {}, pouf: 0, cush: 0, panelM2: 0 }); Object.keys(h.soft.fab).forEach(k => { T.fab[k] = Math.round(((T.fab[k] || 0) + h.soft.fab[k]) * 100) / 100; });
      T.pouf += h.soft.pouf; T.cush += h.soft.cush; T.panelM2 = Math.round((T.panelM2 + h.soft.panelM2) * 100) / 100; }
    if (h.locks) { hw.locks = hw.locks || {}; Object.keys(h.locks).forEach(k => { hw.locks[k] = (hw.locks[k] || 0) + h.locks[k]; }); }
    if (h.van) { const T = hw.van || (hw.van = { top: {}, cut: 0, miter: 0, basin: {} }); Object.keys(h.van.top).forEach(k => { T.top[k] = Math.round(((T.top[k] || 0) + h.van.top[k]) * 100) / 100; });
      Object.keys(h.van.basin).forEach(k => { T.basin[k] = (T.basin[k] || 0) + h.van.basin[k]; }); T.cut += h.van.cut; T.miter = Math.round((T.miter + h.van.miter) * 100) / 100; }
    hw.cncArea += h.cncArea || 0; hw.patinaArea = (hw.patinaArea || 0) + (h.patinaArea || 0); hw.pushOpen += h.pushOpen || 0; Object.keys(h.handleList || {}).forEach(k => { const a = h.handleList[k], e = hw.handleList[k] || (hw.handleList[k] = { id: a.id, fin: a.fin, col: a.col, q: 0 }); e.q += a.q; }); hw.plinthClips += h.plinthClips || 0; hw.hingesGlass += h.hingesGlass || 0; hw.hingesAlu += h.hingesAlu || 0; hw.hingesFold = (hw.hingesFold || 0) + (h.hingesFold || 0); hw.worktop = (hw.worktop || 0) + (h.worktop || 0); hw.legList = hw.legList || {}; (b.legs || []).concat(b.freeLegs || []).forEach(l => { const k = l.style + '|' + l.fin + '|' + Math.round(l.h); const e = hw.legList[k] || (hw.legList[k] = { style: l.style, fin: l.fin, h: Math.round(l.h), q: 0 }); e.q++; }); hw.hinges += h.hinges; hw.hingeKinds = hw.hingeKinds || { full: 0, half: 0, inset: 0 }; Object.keys(h.hingeKinds || {}).forEach(k => { hw.hingeKinds[k] += h.hingeKinds[k]; }); hw.handles += h.handles; hw.legs += h.legs; hw.rodLen += h.rodLen; hw.rods += h.rods;
    hw.golaL = (hw.golaL || 0) + (h.golaL || 0); hw.golaC = (hw.golaC || 0) + (h.golaC || 0); hw.golaU = (hw.golaU || 0) + (h.golaU || 0);
    hw.supports += h.supports; hw.backScrews += h.backScrews; hw.hProfile = (hw.hProfile || 0) + (h.hProfile || 0);
    { const bm = mountOf(b.cab, S); hw.mounts = hw.mounts || {}; hw.mounts[bm] = (hw.mounts[bm] || 0) + 1; if (bm === 'groove') hw.grooveM = (hw.grooveM || 0) + b.parts.reduce((a, p) => a + (p.ops && p.ops.groove ? p.L : 0), 0) / 1000; }
    // yığım üsulu: korpus birləşmələri seçilmiş furnitura ilə, siyirmə qutuları həmişə konfirmatla
    const jm = joinOf(b.cab, S), box = h.boxConf || 0, n = Math.max(0, h.confirmat - box);
    hw.confirmat += box; hw.joins[jm] = (hw.joins[jm] || 0) + 1;
    if (jm === 'minifix') { hw.minifix += n; hw.dowels += n; }
    else if (jm === 'corner') { const k = Math.ceil(n / 2); hw.corners += k; hw.cornerScrews += k * 4; }
    else hw.confirmat += n;
    Object.keys(h.slides).forEach(k => { hw.slides[k] = (hw.slides[k] || 0) + h.slides[k]; });
    if (h.kupeDoors) hw.kupe.push({ ci, name: b.cab.name, n: h.kupeDoors, w: b.kupe[0].w, h: b.kupe[0].h, rail: h.kupeRail, mat: b.mats.facade.name });
  });
  // metal profil siyahısı: profil və uzunluğa görə; ayaq, qaynaq, toz boya
  const metalRows = Object.values(metal).sort((a, b) => (a.prof > b.prof ? 1 : a.prof < b.prof ? -1 : a.ws !== b.ws ? a.ws - b.ws : b.len - a.len)).map((m, i) => Object.assign({ no: i + 1 }, m));
  if (kpl) { hw.plinthClips += kpl.clips; hw.plinthCorner = kpl.corners; hw.plinthJoin = kpl.joins; }
  hw.metalFeet = mx.feet; hw.metalScrews = mx.screws; hw.metalJoints = mx.joints; hw.metalPaint = Math.round(mx.paint * 100) / 100; hw.metalPaintBy = Object.fromEntries(Object.entries(mx.paintBy).map(([k, v]) => [k, Math.round(v * 100) / 100]));
  return { builds, groups: out, edges, hw, orders, kpl, metal: metalRows, total: out.reduce((s, g) => s + g.count, 0) };
}

/* ---------- Edge code ---------- */
// cədvəl / PDF / ERP üçün sətrin kromkası: kontur kromkalı detal (fasad, formalı) — hər tərəf o qalınlıqda
function rowEdges(r) { const e = (r.edges || [0, 0, 0, 0]).slice(); if (e.some(Boolean) || !(r.contour || r.contour2)) return e; const th = (r.contour || r.contour2).th; return [th, th, th, th]; }
function edgeCode(e) {
  const by = {};
  e.forEach((th, i) => { if (!th) return; const k = String(th).replace('.', ','); by[k] = by[k] || { U: 0, Q: 0 }; by[k][i < 2 ? 'U' : 'Q']++; });
  const keys = Object.keys(by).sort((a, b) => parseFloat(b.replace(',', '.')) - parseFloat(a.replace(',', '.')));
  if (!keys.length) return '—';
  return keys.map(k => { const v = by[k], s = []; if (v.U) s.push(v.U + 'U'); if (v.Q) s.push(v.Q + 'Q'); return k + ': ' + s.join(' '); }).join(' · ');
}

/* ---------- List üzərində yerləşdirmə (guillotine) ---------- */
function packMaterial(group, S, opts) {
  const M = group.mat;
  const ov = opts || {};
  const kerf = ov.kerf !== undefined ? ov.kerf : S.kerf;
  const trim = ov.trim !== undefined ? ov.trim : S.trim;
  const canRot = ov.noRotate ? false : !M.grain;
  const UW = M.L - 2 * trim + kerf, UH = M.W - 2 * trim + kerf;
  const pieces = [], over = [];
  group.rows.forEach(r => {
    for (let q = 0; q < r.qty; q++) {
      const it = { no: r.no, w: r.cL, h: r.cW, iw: r.cL + kerf, ih: r.cW + kerf, cat: r.cat, name: r.name };
      const fitN = it.iw <= UW && it.ih <= UH, fitR = canRot && it.ih <= UW && it.iw <= UH;
      if (fitN || fitR) pieces.push(it); else over.push(it);
    }
  });
  if (!pieces.length) return { sheets: [], over, mat: M, util: 0, kerf, trim, easy: null };
  const sorts = [
    (a, b) => b.iw * b.ih - a.iw * a.ih,
    (a, b) => Math.max(b.iw, b.ih) - Math.max(a.iw, a.ih) || b.iw * b.ih - a.iw * a.ih,
    (a, b) => b.ih - a.ih || b.iw - a.iw,
    (a, b) => b.iw - a.iw || b.ih - a.ih,
    (a, b) => (b.iw + b.ih) - (a.iw + a.ih),
    (a, b) => Math.min(b.iw, b.ih) - Math.min(a.iw, a.ih) || b.iw * b.ih - a.iw * a.ih,
  ];
  // kəsmə istiqaməti: 'uz' — zolaqlar lövhənin uzunluğu boyunca (ilk kəsiklər uzununa), 'en' — eninə; boş — ən qənaətli
  const choices = ['baf', 'bssf', 'blsf'], splits = ov.dir === 'uz' ? ['H'] : ov.dir === 'en' ? ['V'] : ['slas', 'llas', 'minas', 'maxas', 'sas', 'las'];
  let best = null;
  for (const sf of sorts) {
    const items = pieces.slice().sort(sf);
    for (const ch of choices) for (const sp of splits) for (const global of [false, true]) {
      const r = runPack(items, UW, UH, canRot, ch, sp, global);
      if (!best || r.n < best.n || (r.n === best.n && r.last < best.last - 1)) best = r;
    }
  }
  if (best.n > 1 && best.last < UW * UH * 0.3) {
    let seed = (pieces.length * 7919 + Math.round(pieces.reduce((a, p) => a + p.iw * p.ih, 0) / 997)) % 2147483646 + 1;
    const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let it = 0; it < 180; it++) {
      const items = pieces.slice().sort(sorts[it % sorts.length]);
      const swaps = 1 + Math.floor(rnd() * Math.max(2, items.length / 5));
      for (let q = 0; q < swaps; q++) {
        const i = Math.floor(rnd() * items.length), j = Math.min(items.length - 1, i + 1 + Math.floor(rnd() * 5));
        const tmp = items[i]; items[i] = items[j]; items[j] = tmp;
      }
      const r = runPack(items, UW, UH, canRot, choices[Math.floor(rnd() * 3)], splits[Math.floor(rnd() * splits.length)], rnd() < 0.5);
      if (r.n < best.n || (r.n === best.n && r.last < best.last - 1)) best = r;
    }
  }
  // asan kəsim (standart): zolaqlı yerləşdirmə lövhə sayını artırmırsa, o götürülür — eyni ölçülər bir zolaqda, bir istiqamətdə
  let strip = null;
  if (ov.mode !== 'max') {
    const dirs = ov.dir === 'uz' ? ['uz'] : ov.dir === 'en' ? ['en'] : ['uz', 'en'];
    for (const d of dirs) for (const orient of canRot ? ['short', 'long', 'asis'] : ['asis']) for (const mix of [true, false]) {
      // 'en' — zolaqlar lövhənin eni boyunca: koordinatları çevirib eyni alqoritm
      const tr = d === 'en', its = tr ? pieces.map(p => ({ no: p.no, w: p.h, h: p.w, iw: p.ih, ih: p.iw, cat: p.cat })) : pieces;
      const r = stripPack(its, tr ? UH : UW, tr ? UW : UH, canRot, orient, mix);
      if (tr) r.sheets.forEach(s => { s.placed = s.placed.map(p => ({ x: p.y, y: p.x, w: p.h, h: p.w, rot: p.rot, no: p.no, cat: p.cat })); s.strips = s.strips.map(q => ({ x: q.y, w: q.h })); });
      r.dir = d;
      if (!strip || r.n < strip.n || (r.n === strip.n && (r.setups < strip.setups || (r.setups === strip.setups && r.last < strip.last - 1)))) strip = r;
    }
    if (strip.n > best.n) strip = null;
  }
  const use = strip || best;
  const sheetArea = M.L * M.W;
  const sheets = use.sheets.map(s => {
    const used = s.placed.reduce((a, p) => a + p.w * p.h, 0);
    const o = { placed: s.placed.map(p => ({ x: p.x + trim, y: p.y + trim, w: p.w, h: p.h, rot: p.rot, no: p.no, cat: p.cat })), used, util: used / sheetArea };
    // 1-ci kəsiklər (zolaq sərhədləri), lövhə koordinatında
    if (s.strips) o.strips = s.strips.map(q => q.y !== undefined ? { y: q.y + trim, h: q.h } : { x: q.x + trim, w: q.w });
    return o;
  });
  const totalUsed = sheets.reduce((a, s) => a + s.used, 0);
  return { sheets, over, mat: M, util: totalUsed / (sheetArea * sheets.length), kerf, trim, easy: strip ? { strips: strip.strips, setups: strip.setups, dir: strip.dir } : null };
}

/* ---------- Asan kəsim: zolaqlı yerləşdirmə ----------
   Lövhə əvvəl tam boyunca zolaqlara bölünür (1-ci kəsik), zolaq parçalara (2-ci kəsik). Eyni ölçülü parçalar
   eyni istiqamətdə, eyni zolaqda düzülür — mişarı bir dəfə qurub ard-arda kəsmək olur. Hündür zolaqdakı boş yerə
   kiçik parçalar sütun kimi (eyni ölçülülər üst-üstə) yığılır — itki azalır. */
function stripPack(items, UW, UH, canRot, orient, mix) {
  const types = new Map();
  for (const it of items) {
    const k = it.w + 'x' + it.h;
    if (!types.has(k)) {
      const fitN = it.iw <= UW && it.ih <= UH, fitR = canRot && it.ih <= UW && it.iw <= UH;
      // zolaq hündürlüyü: 'short' — qısa tərəf, 'long' — uzun tərəf, 'asis' — çevirmədən
      let r = false;
      if (canRot && fitN && fitR) r = orient === 'short' ? it.ih > it.iw : orient === 'long' ? it.ih < it.iw : false;
      else if (!fitN) r = true;
      types.set(k, { r, pw: r ? it.ih : it.iw, ph: r ? it.iw : it.ih, list: [] });
    }
    types.get(k).list.push(it);
  }
  const T = [...types.values()].sort((a, b) => b.ph - a.ph || b.pw - a.pw);
  const strips = [];
  const put = (s, x, y, t, it) => s.items.push({ x, y, w: t.r ? it.h : it.w, h: t.r ? it.w : it.h, rot: t.r, no: it.no, cat: it.cat });
  for (const t of T) {
    for (const it of t.list) {
      let done = false;
      // 1) eyni hündürlüklü zolaq (əvvəl eyni növ olan)
      const same = strips.filter(s => s.h === t.ph && s.len + t.pw <= UW + 1e-6).sort((a, b) => (b.last === t ? 1 : 0) - (a.last === t ? 1 : 0));
      if (same.length) { const s = same[0]; put(s, s.len, 0, t, it); s.len += t.pw; s.last = t; s.kinds.add(t); done = true; }
      // 2) hündür zolaqda bu növün açıq sütunu
      if (!done && mix) for (const s of strips) { const c = s.cols.find(c => c.t === t && c.y + t.ph <= s.h + 1e-6); if (c) { put(s, c.x, c.y, t, it); c.y += t.ph; done = true; break; } }
      // 3) hündür zolağın boş uzunluğunda yeni sütun
      if (!done && mix) {
        const cand = strips.filter(s => s.h > t.ph && s.len + t.pw <= UW + 1e-6).sort((a, b) => a.h - b.h);
        if (cand.length) { const s = cand[0], c = { t, x: s.len, y: t.ph }; put(s, s.len, 0, t, it); s.len += t.pw; s.cols.push(c); s.kinds.add(t); done = true; }
      }
      if (!done) { const s = { h: t.ph, len: t.pw, items: [], cols: [], kinds: new Set([t]), last: t }; put(s, 0, 0, t, it); strips.push(s); }
    }
  }
  // zolaqları lövhələrə: ən uyğun yer (best-fit decreasing)
  const order = strips.slice().sort((a, b) => b.h - a.h);
  const sheets = [];
  for (const s of order) {
    let best = null;
    for (const sh of sheets) { const left = UH - sh.used - s.h; if (left >= -1e-6 && (!best || left < best.left)) best = { sh, left }; }
    const sh = best ? best.sh : (sheets[sheets.length] = { used: 0, strips: [] });
    s.y = sh.used; sh.used += s.h; sh.strips.push(s);
  }
  const out = sheets.map(sh => ({ placed: sh.strips.flatMap(s => s.items.map(p => ({ x: p.x, y: s.y + p.y, w: p.w, h: p.h, rot: p.rot, no: p.no, cat: p.cat }))), strips: sh.strips.map(s => ({ y: s.y, h: s.h })) }));
  const used = out.map(s => s.placed.reduce((a, p) => a + p.w * p.h, 0));
  // mişar ayarı: fərqli zolaq eni + fərqli parça uzunluğu (hər biri bir dəfə qurulur)
  const rips = new Set(strips.map(s => Math.round(s.h * 10))), cross = new Set(), mixed = strips.filter(s => s.kinds.size > 1).length;
  strips.forEach(s => s.items.forEach(p => cross.add(Math.round((p.rot ? p.h : p.w) * 10) + ':' + Math.round(s.h * 10))));
  return { sheets: out, n: out.length, last: used[used.length - 1], setups: rips.size + new Set(strips.flatMap(s => s.items.map(p => Math.round(p.w * 10)))).size, strips: strips.length, mixed };
}

function runPack(items, UW, UH, rot, ch, sp, global) {
  const sheets = [];
  for (const it of items) {
    let fit = null;
    for (let si = 0; si < sheets.length; si++) {
      const f = findFit(sheets[si].free, it, rot, ch);
      if (f && (!fit || f.score < fit.score)) { fit = f; fit.si = si; if (!global) break; }
    }
    if (!fit) {
      sheets.push({ free: [{ x: 0, y: 0, w: UW, h: UH }], placed: [] });
      fit = findFit(sheets[sheets.length - 1].free, it, rot, ch);
      fit.si = sheets.length - 1;
    }
    const sh = sheets[fit.si], fr = sh.free[fit.i];
    sh.placed.push({ x: fr.x, y: fr.y, w: fit.o ? it.h : it.w, h: fit.o ? it.w : it.h, rot: !!fit.o, no: it.no, cat: it.cat });
    const pw = fit.w, ph = fit.h, lw = fr.w - pw, lh = fr.h - ph;
    let horiz;
    switch (sp) {
      case 'slas': horiz = lw <= lh; break;
      case 'llas': horiz = lw > lh; break;
      case 'minas': horiz = pw * lh > lw * ph; break;
      case 'maxas': horiz = pw * lh <= lw * ph; break;
      case 'sas': horiz = fr.w <= fr.h; break;
      case 'H': horiz = true; break;
      case 'V': horiz = false; break;
      default: horiz = fr.w > fr.h;
    }
    const bottom = { x: fr.x, y: fr.y + ph, w: horiz ? fr.w : pw, h: lh };
    const right = { x: fr.x + pw, y: fr.y, w: lw, h: horiz ? ph : fr.h };
    sh.free.splice(fit.i, 1);
    if (bottom.w > 0.5 && bottom.h > 0.5) sh.free.push(bottom);
    if (right.w > 0.5 && right.h > 0.5) sh.free.push(right);
  }
  const used = sheets.map(s => s.placed.reduce((a, p) => a + p.w * p.h, 0));
  return { sheets, n: sheets.length, last: used[used.length - 1] };
}

function findFit(free, it, rot, ch) {
  let best = null;
  for (let i = 0; i < free.length; i++) {
    const r = free[i];
    for (let o = 0; o < (rot ? 2 : 1); o++) {
      const w = o ? it.ih : it.iw, h = o ? it.iw : it.ih;
      if (w <= r.w + 1e-6 && h <= r.h + 1e-6) {
        const lw = r.w - w, lh = r.h - h;
        const score = ch === 'baf' ? (r.w * r.h - w * h) * 1e3 + Math.min(lw, lh)
          : ch === 'bssf' ? Math.min(lw, lh) * 1e6 + Math.max(lw, lh)
          : Math.max(lw, lh) * 1e6 + Math.min(lw, lh);
        if (!best || score < best.score) best = { i, o, w, h, score };
      }
    }
  }
  return best;
}

function nestAll(cut, S, opts) { return cut.groups.map(g => packMaterial(g, S, opts)); }

/* ---------- Qiymət ---------- */
function costing(project, S, cut, nests) {
  const lines = [];
  let matTotal = 0;
  cut.groups.forEach((g, i) => {
    const M = g.mat, nest = nests[i];
    const sheets = nest ? nest.sheets.length + nest.over.length : 0;
    let sum, qty, unit;
    if (M.m2 > 0) { qty = g.area * 1.1; unit = M.m2; sum = qty * unit; lines.push({ k: 'mat', name: M.name, q: qty, u: 'm²', unit, sum, note: '+10% itki' }); }
    else { qty = sheets; unit = M.price; sum = qty * unit; lines.push({ k: 'mat', name: M.name, q: qty, u: 'list', unit, sum }); }
    matTotal += sum;
  });
  const E = S.edge;
  Object.keys(cut.edges).forEach(th => {
    const m = cut.edges[th], unit = edgePrice(S, parseFloat(th)) * (String(th).includes('×') ? (S.edge.wideK || 1.8) : 1), sum = m * unit;
    lines.push({ k: 'edge', name: 'Kromka ' + String(th).replace('.', ',') + ' mm', q: m, u: 'm', unit, sum });
    matTotal += sum;
  });
  const h = cut.hw, P = S.hw;
  const hwl = [];
  const addHw = (name, q, u, unit) => { if (q > 0) hwl.push({ k: 'hw', name, q, u, unit, sum: q * unit }); };
  // furnitura firması: mətbəx qurucusundakı seçim, yoxdursa Parametrlər; damperli petlə — mətbəxdə ilkin olaraq açıq
  const ka = project.kit && isObj(project.kit.acc) ? project.kit.acc : null, brand = (ka && ka.brand) || S.hwBrand || 'std', soft = ka ? ka.soft !== false : !!S.hwSoft;
  const HI = hwItem(S, brand, soft ? 'hingeSoft' : 'hinge');
  { const hk = h.hingeKinds || {}, tot = (hk.full || 0) + (hk.half || 0) + (hk.inset || 0), nm = HI.name.replace(/^Petlə( damperli \(yumşaq bağlanan\))?/, '');
    if (tot && tot === h.hinges) { addHw('Petlə nakladnoy' + (soft ? ' damperli' : '') + nm, hk.full, 'əd.', HI.price); addHw('Petlə yarım-nakladnoy' + (soft ? ' damperli' : '') + nm, hk.half, 'əd.', HI.price); addHw('Petlə vkladnoy' + (soft ? ' damperli' : '') + nm, hk.inset, 'əd.', HI.price); }
    else addHw(HI.name, h.hinges, 'əd.', HI.price); }
  addHw('Şüşə qapı petləsi', h.hingesGlass, 'əd.', P.hingeGlass);
  addHw('Profil qapı petləsi', h.hingesAlu, 'əd.', P.hingeAlu);
  addHw('Künc petləsi 90° (qatlanan qapı)', h.hingesFold, 'əd.', P.hingeFold !== undefined ? P.hingeFold : 6);
  if (h.cncArea > 0) addHw('CNC frez (fasad naxışı)', Math.round(h.cncArea * 100) / 100, 'm²', P.cncM2 || 0);
  if (h.acc) Object.keys(h.acc).forEach(k => { const A = ACC[k]; if (!A || !(h.acc[k] > 0)) return; if ((k === 'cargo' || k === 'led') && brand !== 'std') { const it = hwItem(S, brand, k); addHw(it.name, A.perM ? Math.round(h.acc[k] * 100) / 100 : h.acc[k], A.perM ? 'm' : 'əd.', it.price); return; } const pr = P.acc && P.acc[k] !== undefined ? P.acc[k] : A.price; addHw(A.name, A.perM ? Math.round(h.acc[k] * 100) / 100 : h.acc[k], A.perM ? 'm' : 'əd.', pr); });
  if (h.vents > 0) addHw('Havalandırma barmaqlığı', h.vents, 'əd.', P.vent !== undefined ? P.vent : 6);
  if (h.soft) { const T = h.soft;
    Object.keys(T.fab).sort().forEach(k => { const [t, c] = k.split('|'); if (T.fab[k] > 0) addHw('Parça: ' + (FAB_BY[t] || FAB_BY.velur).name + ', ' + (FAB_CN[c] || c), T.fab[k], 'm²', fabPrice(S, t)); });
    if (T.pouf) addHw('Pufik / yumşaq oturacaq (karkas, porolon, üzlük işi)', T.pouf, 'əd.', P.pouf !== undefined ? P.pouf : 40);
    if (T.cush) addHw('Oturacaq döşəyi (porolon, üzlük işi)', T.cush, 'əd.', P.cush !== undefined ? P.cush : 20);
    if (T.panelM2) addHw('Yumşaq divar paneli (porolon, üzlük işi)', T.panelM2, 'm²', P.softM2 !== undefined ? P.softM2 : 30); }
  if (h.van) { const V = h.van;
    Object.keys(V.top).forEach(k => addHw(VAN_TOP[k].name + ' üstlük (kəsim, cilalama)', V.top[k], 'm²', P['stone_' + k] !== undefined ? P['stone_' + k] : VAN_TOP[k].price));
    addHw('Daş: kənarın 45° birləşməsi (bort)', V.miter, 'm', P.stoneMiter !== undefined ? P.stoneMiter : 30);
    addHw('Daşda deşik (çanaq, kran, drenaj)', V.cut, 'əd.', P.stoneCut !== undefined ? P.stoneCut : 25);
    Object.keys(V.basin).forEach(k => addHw(VAN_BTP[k][0], V.basin[k], 'əd.', P['basin_' + k] !== undefined ? P['basin_' + k] : VAN_BTP[k][1])); }
  if (h.obstCut > 0) addHw('Detalda kəsik (kolon / boru)', h.obstCut, 'əd.', P.obstCut !== undefined ? P.obstCut : 4);
  if (h.obstHole > 0) addHw('Detalda boru deşiyi', h.obstHole, 'əd.', P.obstHole !== undefined ? P.obstHole : 3);
  if (h.locks) LOCK_TYPES.forEach(([k, nm, pk]) => { if (h.locks[k] > 0) addHw(nm, h.locks[k], 'əd.', P[pk] !== undefined ? P[pk] : LOCK_DEF_P[pk]); });
  if (h.patinaArea > 0) addHw('Qızılı patina (xonça)', Math.round(h.patinaArea * 100) / 100, 'm²', P.patinaM2 || 0);
  (cut.orders || []).forEach(o => {
    const a = o.gw * o.gh / 1e6;
    hwl.push({ k: 'hw', name: (o.glass === 'mirror' ? 'Güzgü' : 'Şüşə ' + (GLASS_NAME[o.glass] || o.glass).toLowerCase()) + (o.gcol ? ' ' + o.gcol : '') + ' ' + fmt(o.gw) + '×' + fmt(o.gh) + (o.holes ? ', ' + o.holes + ' deşik Ø6 (tutacaq)' : '') + (o.kind === 'mir' ? ', qapıya yapışdırılır' : o.kind === 'win' ? ', pəncərəyə' : ''), q: a, u: 'm²', unit: o.glass === 'mirror' ? P.mirrorM2 : P.glassM2, sum: a * (o.glass === 'mirror' ? P.mirrorM2 : P.glassM2) });
    if (o.prof) hwl.push({ k: 'hw', name: 'Alüminium profil' + (o.pw === 45 ? ' enli 45 mm' : '') + (o.pc && o.pc !== 'silver' ? ' — ' + ((PROF_COLORS.find(q => q[0] === o.pc) || [])[1] || '').toLowerCase() : ''), q: o.prof, u: 'm', unit: P.aluM, sum: o.prof * P.aluM });
  });
  const pairs = pre => Object.keys(h.slides).filter(k => k[0] === pre).reduce((a, k) => a + h.slides[k], 0);
  { const a = hwItem(S, brand, 'slide'), b = hwItem(S, brand, 'slideUnder'); addHw(a.name + ' (yandan)', pairs('Y'), 'cüt', a.price); addHw(b.name + ' (altdan)', pairs('A'), 'cüt', b.price); }
  // mətbəx aksesuarları (qurucudan): qaldırıcı, zibil qabı, qabquruducu, qaşıq qabı, künc mexanizmi, relinq, LED
  if (h.kacc) Object.keys(HW_ITEMS).forEach(k => { const q = h.kacc[k]; if (!(q > 0)) return; const it = hwItem(S, brand, k); addHw(it.name, Math.round(q * 10) / 10, it.u, it.price); });
  Object.keys(h.handleList || {}).forEach(k => { const a = h.handleList[k], M = HANDLE_BY[a.id]; if (!M || !a.q) return; addHw('Tutacaq: ' + M.name + ', ' + (FIN_BY[a.fin] || FINISHES[0]).name.toLowerCase(), a.q, M.full ? 'əd.' : 'əd.', handlePrice(S, a.id, a.fin)); });
  addHw('Push-to-open mexanizmi', h.pushOpen, 'əd.', handlePrice(S, 'push', 'chrome'));
  // asma modullar (mətbəx): montaj relsi və asma mexanizmləri
  if (project.plan && project.plan.on && project.cabinets.some(c => c.kis)) { const M = kitMount(project, S); if (M && M.hang) { addHw('Asma relsi (montaj şinası)', M.railM, 'm', P.railHang !== undefined ? P.railHang : 7); addHw('Asma mexanizmi (tənzimlənən)', M.hang, 'əd.', P.hanger !== undefined ? P.hanger : 3); } }
  addHw('Gola profil L (səthin altında)', Math.round((h.golaL || 0) * 10) / 10, 'm', P.golaL !== undefined ? P.golaL : 18);
  addHw('Gola profil (üst modulların altında)', Math.round((h.golaU || 0) * 10) / 10, 'm', P.golaL !== undefined ? P.golaL : 18);
  addHw('Gola profil C (siyirmələr arasında)', Math.round((h.golaC || 0) * 10) / 10, 'm', P.golaC !== undefined ? P.golaC : 22);
  { const ll = Object.values(h.legList || {}), cnt = ll.reduce((a, l) => a + l.q, 0);
    ll.forEach(l => { const L0 = LEG_BY[l.style] || LEGS[0]; addHw('Ayaq «' + L0.name + '» ' + l.h + ' mm, ' + (LEG_FIN[l.fin] || {}).name, l.q, 'əd.', l.style === 'std' ? P.leg : ((S.legPrices || {})[l.style] !== undefined ? S.legPrices[l.style] : L0.price)); });
    if (h.legs > cnt) addHw('Ayaq', h.legs - cnt, 'əd.', P.leg); }
  addHw('Sokol klipsi', h.plinthClips, 'əd.', P.plinthClip);
  addHw('Sokol küncü (90° birləşdirici)', h.plinthCorner || 0, 'əd.', P.plinthCorner || 0);
  addHw('Sokol birləşdiricisi (düz)', h.plinthJoin || 0, 'əd.', P.plinthJoin || 0);
  addHw('Asılqan borusu', h.rodLen / 1000, 'm', P.rod);
  addHw('Boru tutucu', h.rods * 2, 'əd.', P.rodHolder);
  addHw('Rəf tutucu', h.supports, 'əd.', P.support);
  // metal karkas — ayrıca bölmə: profil (metr və ya bütöv boru), toz boya, qaynaq, ayaq, şurup
  const metl = [], addM = (name, q, u, unit, note) => { if (q > 0) metl.push({ k: 'metal', name, q, u, unit, sum: q * unit, note }); };
  const mnest = metalNest(cut, S), MS = S.metal || { stock: 6000, bill: 'm', waste: 5 };
  mnest.forEach(g => { const unitM = metalPrice(S, g.prof, g.ws), info = g.nBars + ' boru × ' + fmt(g.stock / 1000) + ' m · ~' + dec1(g.kg) + ' kq' + (g.joints ? ' · ' + g.joints + ' uzadılma' : '');
    if (MS.bill === 'bar') addM(g.name + ' mm', g.nBars, 'boru', Math.round(unitM * g.stock / 1000 * 100) / 100, info);
    else addM(g.name + ' mm', Math.round(g.total / 1000 * (1 + (MS.waste || 0) / 100) * 10) / 10, 'm', unitM, info + (MS.waste ? ' · +' + MS.waste + '% tullantı' : '')); });
  { const addHw = addM;
    if ((cut.metal || []).length) { const pb = h.metalPaintBy || {}; Object.keys(pb).forEach(f => { const F0 = LEG_FIN[f] || {}; addHw('Toz boya (metal' + (F0.name ? ', ' + F0.name.toLowerCase() : '') + ')', pb[f], 'm²', Math.round(P.paintM2 * (F0.pk || 1) * 100) / 100); }); addHw('Qaynaq (birləşmə)', h.metalJoints || 0, 'əd.', P.weld); addHw('Metal ayaq tənzimləyicisi', h.metalFeet || 0, 'əd.', P.metalFoot); addHw('Şurup (rəf → metal)', h.metalScrews || 0, 'əd.', P.metalScrew); } }
  // mətbəx səthi: otaq planı varsa — divar boyu bir parça (listlər, kəsiklər, birləşmələr, plintus); yoxdursa — şkafların eni ilə metr
  const wtp = h.worktop > 0 && project.plan && project.plan.on ? worktopPlan(project, S) : null, WS = S.worktop || {};
  if (wtp && wtp.pieces.length) {
    const COLN = c => ({ '#d9d4cb': 'açıq daş', '#f2f0ec': 'ağ', '#3a3b3d': 'qara daş', '#9b9a95': 'beton', '#b48a5f': 'palıd', '#7d6a58': 'qoz' })[c] || c;
    const grp = {}; wtp.sheets.forEach(q => { const k = q.L + '×' + q.D + '×' + q.t + ' · ' + COLN(q.col); (grp[k] = grp[k] || { q: 0, L: q.L, D: q.D, used: 0 }); grp[k].q++; grp[k].used += q.used; });
    // səthin növü (laminat, kvars, akril …): daş və kompakt ölçü ilə sifariş olunur — metrlə
    const wk = project.kit && WT_TYPES[project.kit.wtType] ? project.kit.wtType : 'lam38', WT = WT_TYPES[wk], wpr = wtPrice(S, wk), byM = WS.bill === 'm' || WT.bill === 'm', wn = wk === 'lam38' ? '' : ' — ' + WT.name.replace(/ \d+ mm$/, '');
    Object.keys(grp).forEach(k => { const g = grp[k], wide = g.D > 600 ? g.D / 600 : 1;
      if (byM) addHw('Mətbəx səthi' + wn + ' ' + k, Math.round(g.used / 100) / 10, 'm', Math.round(wpr * wide * 100) / 100);
      else addHw('Mətbəx səthi (list)' + wn + ' ' + k, g.q, 'list', Math.round(wpr * g.L / 1000 * wide * 100) / 100); });
    addHw('Səthdə kəsik (moyka / plitə)', wtp.cuts, 'əd.', WS.cut || 0);
    if (wtp.notches) addHw('Səthdə kəsik (kolon / boru)', wtp.notches, 'əd.', WS.cut || 0);
    addHw('Səth birləşməsi (künc / düz: bolt + germetik)', wtp.joints, 'əd.', WS.joint || 0);
    addHw('Səth plintusu (divar tərəfi)', Math.round(wtp.plinth / 100) / 10, 'm', WS.plinthM || 0);
    addHw('Səthin uc qapağı / kromkası', wtp.caps, 'əd.', WS.endCap || 0);
    { const ap = project.kit && project.kit.apron && project.kit.apron.on, pr = WS.apronM2 > 0 ? WS.apronM2 : ap ? 25 : 0;   // fartuk paneli — mətbəx qurucusunda seçilibsə (qiymət yoxdursa 25 ₼/m²)
      if (pr > 0) addHw('Fartuk paneli (divar, səth ilə üst modul arası)', wtp.apron, 'm²', pr);
      if (ap) addHw('Fartukda rozetka kəsiyi', wtp.runs.reduce((a, r) => a + (r.apron ? r.apron.holes.length : 0), 0), 'əd.', WS.cut || 0); }
  } else { const wk = project.kit && WT_TYPES[project.kit.wtType] ? project.kit.wtType : 'lam38'; addHw('Mətbəx səthi (stoleşnitsa) — ' + WT_TYPES[wk].name, Math.round((h.worktop || 0) / 100) / 10, 'm', wtPrice(S, wk)); }
  addHw('Konfirmat', h.confirmat, 'əd.', P.confirmat);
  addHw('DVP mismarı / şurupu', h.backScrews || 0, 'əd.', P.backNail);
  addHw('Arxalıq kanalı (frez)', Math.round((h.grooveM || 0) * 10) / 10, 'm', P.grooveM);
  addHw('H-profil (arxalıq birləşməsi)', Math.round((h.hProfile || 0) / 100) / 10, 'm', P.hProfileM);
  addHw('Minifiks (ekssentrik + çubuq)', h.minifix || 0, 'əd.', P.minifix);
  addHw('Şkant Ø8×30', h.dowels || 0, 'əd.', P.dowel);
  addHw('Uqolnik', h.corners || 0, 'əd.', P.corner);
  addHw('Uqolnik şurupu 4×16', h.cornerScrews || 0, 'əd.', P.cornerScrew);
  const kd = h.kupe.reduce((a, k) => a + k.n, 0), kr = h.kupe.reduce((a, k) => a + k.rail * 2, 0) / 1000;
  addHw('Kupe qapı dəsti (profil, təkər)', kd, 'əd.', P.kupeSet);
  addHw('Kupe relsi (üst + alt)', kr, 'm', P.kupeRail);
  const hwTotal = hwl.reduce((a, l) => a + l.sum, 0), metalTotal = metl.reduce((a, l) => a + l.sum, 0), metalKgT = mnest.reduce((a, g) => a + g.kg, 0);
  const pr = project.price || {};
  const laborPct = pr.laborPct === null || pr.laborPct === undefined || pr.laborPct === '' ? S.laborPct : num(pr.laborPct);
  const delivery = pr.delivery === null || pr.delivery === undefined || pr.delivery === '' ? S.delivery : num(pr.delivery);
  const labor = (matTotal + hwTotal + metalTotal) * laborPct / 100;
  const discount = num(pr.discount);
  const calc = Math.max(0, matTotal + hwTotal + metalTotal + labor + delivery - discount);
  const rounded = Math.ceil(calc / 10) * 10;
  const agreed = num(pr.agreed);
  const final = agreed > 0 ? agreed : rounded;
  const paid = num(pr.paid);
  return { lines, hwl, metl, mnest, wtp, metalTotal, metalKg: Math.round(metalKgT * 10) / 10, matTotal, hwTotal, laborPct, labor, delivery, discount, calc: rounded, final, agreed, paid, rest: final - paid };
}

/* ---------- 2D ön görünüş: primitivlər (mm, y yuxarı) ---------- */
function frontPrims(b, opt) {
  if (b.isFree) return freePrims(b, opt);
  if (b.isCorner) return cornerPrims(b);
  opt = opt || {};
  const P = [], dims = [];
  const { W, H, t, Y0 } = b;
  // opt.real = { body, facade, inner } — şablon şəkli üçün materialın öz rəngi
  const RL = opt.real, rc = f => RL ? (f === 'board' ? RL.body : f === 'front' ? RL.facade : f === 'inner' ? RL.inner : f) : f;
  const rect = (x, y, w, h, fill, o) => P.push(Object.assign({ t: 'rect', x, y, w, h, fill: rc(fill), stroke: 'line', sw: 1 }, o || {}));
  // daxili sahələr (toxunmaq üçün)
  b.secs.forEach(sc => {
    rect(sc.ex0, b.innerBot, sc.ex1 - sc.ex0, b.innerTop - b.innerBot, opt.sel === sc.i ? 'sel' : 'inner', { sec: sc.i, stroke: 'none' });
  });
  // korpus
  b.parts.forEach(p => {
    const nm = p.name, bx = p.box;
    if (p.group === 'door' || p.group === 'drawer' || p.group === 'trim' || p.group === 'metal' || /Arxa|dayağı/.test(nm)) return;
    if (nm === 'Üst planka' && bx.z < b.D / 2) return;
    const selp = (opt.part && opt.part === p.key) || (opt.hl && p.key && opt.hl.includes(p.key)), mod = p.ops || p.shortD || p.shortL || p.thick || p.sizeMod;
    const o = { part: p.key, sw: (nm === 'Rəf' || nm === 'Antresol rəfi') ? 0.8 : 1 };
    if (selp) { o.stroke = 'acc'; o.sw = 3; }
    const qf = opt.qpart && opt.qpart === p.key ? 'qpart' : opt.qmod && p.key && opt.qmod.includes(p.key) ? 'qmod' : null;   // QR ilə oxudulan detal / modulu
    if (qf) { o.stroke = 'line'; o.sw = qf === 'qpart' ? 3 : 1.5; }
    if (p.slant) { P.push({ t: 'poly', pts: p.slant.pts.concat([p.slant.pts[0]]), fill: qf || 'board', stroke: selp ? 'acc' : 'line', sw: selp ? 3 : 1, part: p.key }); return; }
    rect(bx.x, bx.y, bx.sx, bx.sy, qf || (mod ? 'acc' : 'board'), o);
  });
  b.parts.forEach(p => { if (p.name === 'Yan planka (nalıçnik)' || p.name === 'Üst tac planka') rect(p.box.x, p.box.y, p.box.sx, p.box.sy, 'front', opt.part === p.key ? { sw: 3, stroke: 'acc', part: p.key } : { sw: 1, part: p.key }); });
  // metal ayaqlı karkas: öndən görünən dirəklər və tirlər
  if (b.pt === 'metal' && b.P > 0) b.parts.forEach(p => { if (!p.metal || !p.box || p.metal.axis === 'z' || p.box.z + p.box.sz < b.D - 1) return; const LF = LEG_FIN[p.metal.fin] || {}; rect(p.box.x, p.box.y, p.box.sx, p.box.sy, LF.color || 'metal', opt.part === p.key ? { sw: 3, stroke: 'acc', part: p.key } : { stroke: 'line', sw: 0.8, part: p.key }); });
  // ayaqlar
  if (b.pt === 'legs' && b.P > 0 && !b.parts.some(q => q.name === 'Sokol (ön)')) {
    const fr = (b.legs || []).filter(l => l.z > b.D / 2);
    fr.forEach(l => { const LF = LEG_FIN[l.fin] || {}; P.push({ t: 'poly', pts: legSil(l.style, b.P, l.d).map(([x, y]) => [l.x + x, y]).concat([[l.x + legSil(l.style, b.P, l.d)[0][0], legSil(l.style, b.P, l.d)[0][1]]]), fill: LF.color || 'metal', stroke: 'line', sw: 0.8 }); });
    if (!fr.length) { const lw = Math.min(50, W / 8); [40, W - 40 - lw].forEach(x => rect(x, 0, lw, b.P, 'metal', { stroke: 'line', sw: 0.8 })); }
  }
  if (b.worktop) { P.push({ t: 'rect', x: -2, y: b.H, w: b.W + 4, h: b.worktop.t, fill: '#d9d4cb', stroke: 'line', sw: 1 }); if (!(opt && opt.compact)) P.push({ t: 'text', x: b.W / 2, y: b.H + b.worktop.t / 2 - 5, s: 'səth ' + fmt(b.worktop.t), size: 10, fill: 'muted', anchor: 'middle' }); }
  // kolon / boru
  (b.obst || []).forEach(o => { if (o.type === 'beam') { P.push({ t: 'rect', x: o.x, y: o.y, w: o.w, h: Math.max(60, b.H + 60 - o.y), fill: 'none', stroke: '#c42b1c', sw: 1.4, dash: [7, 4] }); P.push({ t: 'text', x: o.x + o.w / 2, y: b.H + 70, s: 'riger (kiriş) — döşəmədən ' + fmt(o.y) + ', divardan ' + fmt(o.d), size: 11, fill: '#c42b1c', anchor: 'middle' }); return; } const x = o.type === 'column' ? o.x : o.x - o.w / 2; P.push({ t: 'rect', x, y: 0, w: o.w, h: b.H + 60, fill: 'none', stroke: '#c42b1c', sw: 1.4, dash: [7, 4] }); P.push({ t: 'text', x: x + o.w / 2, y: b.H + 70, s: (o.type === 'column' ? 'kolon ' : 'boru Ø') + fmt(o.w), size: 11, fill: '#c42b1c', anchor: 'middle' }); });
  // asılqan
  b.rods.forEach(r => {
    P.push({ t: 'line', x1: r.x0 + 8, y1: r.y, x2: r.x1 - 8, y2: r.y, stroke: 'metal', sw: 3.2, cap: 'round' });
    P.push({ t: 'circle', x: r.x0 + 8, y: r.y, r: 3, fill: 'metal' }, { t: 'circle', x: r.x1 - 8, y: r.y, r: 3, fill: 'metal' });
  });
  // siyirmələr
  b.parts.forEach(p => {
    if (p.name !== 'Siyirmə ön paneli' && p.name !== 'Siyirmə fasadı') return;
    const bx = p.box;
    rect(bx.x, bx.y, bx.sx, bx.sy, 'front', opt.part === p.key ? { sw: 3, stroke: 'acc', part: p.key } : { sw: 1, part: p.key });
    if (p.handle) handlePrims(P, p.handle, bx.x, bx.y, bx.sx, bx.sy);
  });
  // divar aspiratoru şkafın xaricindədir — öndən yalnız istəniləndə (opt.hoodFree)
  // mətbəx avadanlığı (görüntü): fasad arxasında qalanlar (quraşdırılan soyuducu, qabyuyan) çəkilmir
  (b.appl || []).forEach(q => { if (q.hid) return;
    const C0 = (KAPP_COL[q.col] || KAPP_COL.inox).c, dk = '#26282b', R = (x, y, w, h, fill, o2) => P.push(Object.assign({ t: 'rect', x, y, w, h, fill, stroke: 'line', sw: 0.8 }, o2 || {})), x = q.x, y = q.y, w = q.w, h = q.h;
    if (q.t === 'fridge') { R(x, y, w, h, C0); if (q.doors === 2) P.push({ t: 'line', x1: x + 4, y1: y + h * 0.36, x2: x + w - 4, y2: y + h * 0.36, stroke: 'line', sw: 1 }); R(x + w - 46, y + h * 0.45, 12, h * 0.3, '#9aa0a6'); if (q.doors === 2) R(x + w - 46, y + h * 0.12, 12, h * 0.16, '#9aa0a6'); }
    else if (q.t === 'oven') { R(x, y, w, h, C0); R(x + 40, y + h * 0.12, w - 80, h * 0.56, dk); R(x + 10, y + h * 0.82, w - 20, h * 0.14, '#3a3c40'); R(x + 60, y + h * 0.72, w - 120, 12, '#9aa0a6'); }
    else if (q.t === 'mw') { R(x, y, w, h, C0); R(x + w * 0.05, y + h * 0.15, w * 0.62, h * 0.7, dk); R(x + w * 0.72, y + h * 0.15, w * 0.22, h * 0.7, '#3a3c40'); }
    else if (q.t === 'dw') R(x, y, w, h, C0);
    else if (q.t === 'wm') { R(x, y, w, h, C0); R(x + 10, y + h - 100, w - 20, 80, '#3a3c40'); const r0 = Math.min(w, h) * 0.32; P.push({ t: 'circle', x: x + w / 2, y: y + h * 0.45, r: r0, mm: true, fill: '#9aa0a6', stroke: 'line', sw: 0.8 }, { t: 'circle', x: x + w / 2, y: y + h * 0.45, r: r0 * 0.78, mm: true, fill: '#25282c' }); }
    else if (q.t === 'hob') { R(x, y, w, Math.max(6, h), '#111214'); [0.25, 0.42, 0.58, 0.75].forEach(f => P.push({ t: 'circle', x: x + w * f, y: y + 14, r: 2.5, fill: dk })); }
    else if (q.t === 'sink') { R(x, y, w, Math.max(5, h), C0); const fx = x + w * 0.35; R(fx - 12, y + 5, 24, 230, '#b9bec4'); R(fx - 12, y + 215, 150, 22, '#b9bec4'); }
    else if (q.t === 'hood') { if (q.k === 'built') R(x, y, w, h, C0); else if (opt.hoodFree) { const ch = Math.min(150, h), cw = Math.min(280, w * 0.45); R(x + (w - cw) / 2, y + ch, cw, h - ch, C0); if (q.k === 'incline') P.push({ t: 'poly', pts: [[x, y], [x + w, y], [x + w, y + ch * 2.4], [x, y + ch * 2.4], [x, y]], fill: dk, stroke: 'line', sw: 0.8 }); else P.push({ t: 'poly', pts: [[x, y], [x + w, y], [x + w - 40, y + ch], [x + 40, y + ch], [x, y]], fill: C0, stroke: 'line', sw: 0.8 }); } }
  });
  // kombi: cihazın yeri (qırmızı qırıq xətt) və tüstü borusu
  (b.kombi || []).forEach(k => {
    P.push({ t: 'rect', x: k.x, y: k.y, w: k.sx, h: k.sy, fill: 'none', stroke: '#c42b1c', sw: 1.4, dash: [7, 4] });
    if (!opt.compact) P.push({ t: 'text', x: k.x + k.sx / 2, y: k.y + k.sy / 2, s: 'Kombi ' + fmt(k.sx) + '×' + fmt(k.sy), size: 12, fill: '#c42b1c', anchor: 'middle', fitH: k.sy, fitW: k.sx });
    if (k.flue === 'top') { P.push({ t: 'line', x1: k.xc - k.fd / 2, y1: k.y + k.sy, x2: k.xc - k.fd / 2, y2: b.H, stroke: '#c42b1c', sw: 1, dash: [4, 3] }); P.push({ t: 'line', x1: k.xc + k.fd / 2, y1: k.y + k.sy, x2: k.xc + k.fd / 2, y2: b.H, stroke: '#c42b1c', sw: 1, dash: [4, 3] }); }
  });
  // aksesuarlar: qırıq xətli çərçivə və adı
  b.secs.forEach(sc => (sc.accs || []).forEach(a => { const A = ACC[a.kind], x0 = sc.x0 + 12, w = sc.w - 24, h = a.y1 - a.y0;
    if (a.kind === 'led') { P.push({ t: 'line', x1: x0, y1: a.y1 - 4, x2: x0 + w, y2: a.y1 - 4, stroke: 'acc', sw: 3 }); return; }
    const xx = a.block ? x0 : sc.x1 - 70, ww = a.block ? w : 58;
    P.push({ t: 'rect', x: xx, y: a.y0, w: ww, h, stroke: 'acc', sw: 1.4, fill: 'none', dash: [6, 4] });
    if (!opt.compact && h >= 60 && ww >= 120) P.push({ t: 'text', x: xx + ww / 2, y: a.y0 + h / 2, s: A.name.replace(/ \(.*\)/, '') + (a.n > 1 ? ' × ' + a.n : ''), size: 12, fill: 'muted', anchor: 'middle', fitH: h, fitW: ww }); }));
  // bölmə hündürlükləri (yazı)
  if (!opt.compact) {
    b.secs.forEach(sc => {
      const marks = [];
      sc.shelves.forEach(y => { const sp = b.parts.find(q => q.name === 'Rəf' && q.sec === sc.i && Math.abs(q.box.y - y) < 0.5); marks.push([y, y + (sp ? sp.box.sy : t)]); });
      if (sc.drawerShelf !== null) marks.push([sc.drawerShelf, sc.drawerShelf + t]);
      if (b.antY !== null) marks.push(b.antBox ? [b.antY - t, b.antY + t] : [b.antY, b.antY + t]);
      sc.drawers.forEach(d => marks.push([d.y0, d.y1]));
      (sc.accs || []).forEach(q => { if (q.block) marks.push([q.y0, q.y1]); });
      marks.sort((a, c) => a[0] - c[0]);
      let y = b.innerBot;
      const spaces = [];
      marks.forEach(m => { if (m[0] >= y - 1) { spaces.push([y, m[0]]); y = m[1]; } });
      spaces.push([y, b.innerTop]);
      spaces.forEach(([a, c]) => {
        const hgt = c - a;
        if (hgt < 40) return;
        const cx = sc.x0 + sc.w / 2;
        const rr = b.rods.find(r => r.sec === sc.i && r.y > a && r.y < c);
        const rod = rr ? { y: rr.y, clear: rr.clear !== undefined ? rr.clear : (sc.rod ? sc.rod.clear : rr.y - a) } : null;
        if (rod) {
          P.push({ t: 'text', x: cx, y: a + (rod.y - a) / 2, s: '↕ ' + Math.round(rod.clear), size: 12, fill: 'muted', anchor: 'middle', fitH: rod.y - a, fitW: sc.w });
          if (c - rod.y > 120) P.push({ t: 'text', x: cx, y: rod.y + (c - rod.y) / 2, s: String(Math.round(hgt)), size: 11, fill: 'muted', anchor: 'middle', fitH: c - rod.y, fitW: sc.w });
        } else P.push({ t: 'text', x: cx, y: a + hgt / 2, s: String(Math.round(hgt)), size: 11, fill: 'muted', anchor: 'middle', fitH: hgt, fitW: sc.w });
      });
    });
  }
  // qapılar
  if (opt.doors !== false) {
    const pick = opt.doorPick;
    b.doorsInfo.forEach(d => {
      const sel = opt.part === d.key || (Array.isArray(opt.dsel) && opt.dsel.includes(d.key));
      if (sel && opt.dsel) P.push({ t: 'rect', x: d.x, y: d.y, w: d.w, h: d.h, fill: 'sel', stroke: 'none', sw: 0 });
      if (d.style === 'glass' || d.style === 'alu') P.push({ t: 'rect', x: d.x, y: d.y, w: d.w, h: d.h, fill: 'glass', stroke: 'none', sw: 0 });
      else if (RL) P.push({ t: 'rect', x: d.x, y: d.y, w: d.w, h: d.h, fill: RL.facade, stroke: 'none', sw: 0 });
      P.push({ t: 'rect', x: d.x, y: d.y, w: d.w, h: d.h, fill: 'none', stroke: sel ? 'acc' : RL ? 'line' : 'door', sw: sel ? 3 : 1.1, dash: sel || RL ? null : [6, 4], part: pick ? d.key : undefined });
      if (d.style === 'alu') P.push({ t: 'rect', x: d.x + 20, y: d.y + 20, w: d.w - 40, h: d.h - 40, fill: 'none', stroke: 'door', sw: 0.9 });
      if (d.mirror && d.mirror.side === 'out') P.push({ t: 'rect', x: d.x + d.mirror.x0, y: d.y + d.mirror.y0, w: d.mirror.w, h: d.mirror.h, fill: 'metal', stroke: 'door', sw: 0.6 });
      (d.wins || []).forEach(q => P.push({ t: 'rect', x: d.x + q.x0, y: d.y + q.y0, w: q.w, h: q.h, fill: q.gl === 'mirror' ? 'metal' : 'glass', stroke: 'door', sw: 0.9 }));
      if (d.cnc) cncPaths(d.cnc, d.w, d.h).forEach(pp => P.push({ t: 'poly', pts: (pp.closed ? pp.pts.concat([pp.pts[0]]) : pp.pts).map(([u, v]) => [d.x + u, d.y + v]), stroke: 'door', sw: 0.9, fill: 'none' }));
      { const dp = b.parts.find(q => q.key === d.key); ((dp && dp.ops && dp.ops.vents) || []).forEach(v => { P.push({ t: 'rect', x: d.x + v.x, y: d.y + v.y, w: v.w, h: v.h, fill: 'none', stroke: 'door', sw: 1.1 }); for (let k = 1; k < 5; k++) P.push({ t: 'line', x1: d.x + v.x + 8, y1: d.y + v.y + k * v.h / 5, x2: d.x + v.x + v.w - 8, y2: d.y + v.y + k * v.h / 5, stroke: 'door', sw: 0.8 }); }); }
      const hx = d.hinge === 'L' ? d.x : d.x + d.w, ox = d.hinge === 'L' ? d.x + d.w : d.x;
      P.push({ t: 'poly', pts: [[ox, d.y], [hx, d.y + d.h / 2], [ox, d.y + d.h]], stroke: 'door', sw: 0.9, dash: [3, 4], fill: 'none' });
      if (d.handle) handlePrims(P, d.handle, d.x, d.y, d.w, d.h);
      if (d.hinges) d.hinges.pos.forEach(py => P.push({ t: 'circle', x: d.hinge === 'L' ? d.x + d.hinges.edge : d.x + d.w - d.hinges.edge, y: d.y + py, r: 3.2, fill: 'metal', stroke: 'line', sw: 0.6 }));
    });
    b.kupe.forEach(k => {
      const sel = opt.part === k.key;
      (k.seg || [{ y: 0, h: k.h, f: k.fill }]).forEach((q, i) => { if (q.f !== 'ldsp') P.push({ t: 'rect', x: k.x, y: k.y + q.y, w: k.w, h: q.h, fill: q.f === 'mirror' ? 'metal' : 'glass', stroke: 'none', sw: 0 });
        if (i) P.push({ t: 'line', x1: k.x, y1: k.y + q.y, x2: k.x + k.w, y2: k.y + q.y, stroke: 'door', sw: 0.9 }); });
      P.push({ t: 'rect', x: k.x, y: k.y, w: k.w, h: k.h, fill: 'none', stroke: sel ? 'acc' : 'door', sw: sel ? 3 : k.track ? 0.9 : 1.3, dash: sel ? null : k.track ? [3, 4] : [7, 4], part: pick ? k.key : undefined });
    });
  }
  if (!opt.compact) {
    // ölçü xətləri
    const T2 = b.trim;
    dims.push({ side: 'top', a: -(b.xl || 0), b: W + (b.xr || 0), at: b.Htot, s: String(Math.round(b.Wtot)), lvl: 0 });
    if (T2.l) dims.push({ side: 'bottom', a: -T2.l, b: 0, at: 0, s: fmt(T2.l), lvl: 0 });
    if (T2.r) dims.push({ side: 'bottom', a: W, b: W + T2.r, at: 0, s: fmt(T2.r), lvl: 0 });
    if (T2.top) dims.push({ side: 'right', a: H, b: b.Htot, at: W + T2.r, s: fmt(T2.top), lvl: 0 });
    dims.push({ side: 'left', a: 0, b: b.Htot, at: -(b.xl || 0), s: String(Math.round(b.Htot)), lvl: 0 });
    b.secs.forEach(sc => dims.push({ side: 'bottom', a: sc.ex0, b: sc.ex1, at: 0, s: fmt(sc.w), lvl: 0 }));
    if (b.P > 0) dims.push({ side: 'right', a: 0, b: b.P, at: W, s: String(Math.round(b.P)), lvl: 0 });
    if (b.antY !== null) dims.push({ side: 'right', a: b.antY + t, b: b.innerTop, at: W, s: String(Math.round(b.innerTop - b.antY - t)), lvl: 0 });
    b.secs.forEach(sc => P.push({ t: 'badge', x: sc.ex0, y: b.innerTop, dx: 13, dy: 13, s: String(sc.i + 1), sel: opt.sel === sc.i, w: sc.w }));
  }
  // detalların ölçü yazıları (kəsim siyahısındakı kimi: uzunluq × en)
  if (opt.partDims && !opt.compact) {
    const lab = p => fmt(p.L) + '×' + fmt(p.Wd), half = W / 2;
    if (opt.doors !== false) {
      b.doorsInfo.forEach(d => { const p = b.parts.find(q => q.key === d.key); if (p) P.push({ t: 'plabel', x: d.x, y: d.y, w: d.w, h: d.h, s: lab(p), pri: 2, kind: 'in' }); });
      b.kupe.forEach(k => P.push({ t: 'plabel', x: k.x, y: k.y, w: k.w, h: k.h, s: fmt(k.h) + '×' + fmt(k.w), pri: 2, kind: 'in' }));
    }
    b.parts.forEach(p => {
      const bx = p.box, nm = p.name;
      if (p.group === 'door') return;
      if (nm === 'Siyirmə fasadı' || nm === 'Siyirmə ön paneli') P.push({ t: 'plabel', x: bx.x, y: bx.y, w: bx.sx, h: bx.sy, s: lab(p), pri: 2, kind: 'front' });
      else if (nm === 'Rəf' || nm === 'Antresol rəfi') P.push({ t: 'plabel', x: bx.x, y: bx.y, w: bx.sx, h: bx.sy, s: lab(p), pri: 3, kind: 'above' });
      else if (nm === 'Yan panel' || nm === 'Arakəsmə' || nm === 'Yan planka (nalıçnik)' || nm === 'Antresol yan paneli' || nm === 'Antresol arakəsməsi') P.push({ t: 'plabel', x: bx.x, y: bx.y, w: bx.sx, h: bx.sy, s: lab(p), pri: 4, kind: 'side', pref: bx.x + bx.sx / 2 < half ? 'r' : 'l' });
      else if (nm === 'Üst panel' || nm === 'Üst tac planka' || (nm === 'Üst planka' && bx.z >= b.D / 2)) P.push({ t: 'plabel', x: bx.x, y: bx.y, w: bx.sx, h: bx.sy, s: lab(p), pri: 4, kind: 'below' });
      else if (nm === 'Aşağı korpusun üstü' || nm === 'Üst planka (aşağı korpus)') P.push({ t: 'plabel', x: bx.x, y: bx.y, w: bx.sx, h: bx.sy, s: lab(p), pri: 4, kind: 'below' });
      else if (nm === 'Antresol alt paneli' || nm === 'Alt planka (antresol)') P.push({ t: 'plabel', x: bx.x, y: bx.y, w: bx.sx, h: bx.sy, s: lab(p), pri: 4, kind: 'above' });
      else if (nm === 'Alt panel') P.push({ t: 'plabel', x: bx.x, y: bx.y, w: bx.sx, h: bx.sy, s: lab(p), pri: 4, kind: 'above' });
      else if ((nm === 'Sokol' || nm === 'Sokol (ön)') && bx.sx > bx.sz) P.push({ t: 'plabel', x: bx.x, y: bx.y, w: bx.sx, h: bx.sy, s: lab(p), pri: 5, kind: 'in' });
    });
  }
  return { prims: P, dims, w: b.Wtot, h: b.Htot + (b.worktop ? b.worktop.t : 0), x0: -(b.xl || 0) };
}

function handlePrims(P, pl, x0, y0, w, h) {
  if (!pl || pl.off) return;
  const M = pl.m, X = x0 + pl.u, Y = y0 + pl.v, st = { stroke: 'ink', sw: 0.6, hnd: true };
  if (pl.none) { P.push({ t: 'circle', x: X, y: Y, r: 9, mm: true, fill: 'none', stroke: 'door', sw: 0.8 }); return; }
  if (M.full) { P.push(Object.assign({ t: 'rect', x: x0, y: Y - 18, w, h: 18, fill: pl.col }, st)); return; }
  if (M.edge) { const top = pl.pos !== 'bottom'; P.push(Object.assign({ t: 'rect', x: X - pl.len / 2, y: top ? Y - M.th : Y, w: pl.len, h: M.th, fill: pl.col }, st)); return; }
  if (M.t === 'knob') { P.push(Object.assign({ t: 'circle', x: X, y: Y, r: M.size / 2, mm: true, fill: pl.col }, st)); return; }
  if (M.t === 'knobSq') { P.push(Object.assign({ t: 'rect', x: X - M.size / 2, y: Y - M.size / 2, w: M.size, h: M.size, fill: pl.col }, st)); return; }
  const L = pl.len, T = M.th;
  if (pl.orient === 'v') P.push(Object.assign({ t: 'rect', x: X - T / 2, y: Y - L / 2, w: T, h: L, fill: pl.col }, st));
  else P.push(Object.assign({ t: 'rect', x: X - L / 2, y: Y - T / 2, w: L, h: T, fill: pl.col }, st));
}

/* ---------- List xəritəsi: primitivlər (mm, y aşağı) ---------- */
function sheetPrims(sheet, nest, info) {   // info: nömrə → { name, edges } (kromka və ad xəritədə)
  const M = nest.mat, P = [];
  P.push({ t: 'rect', x: 0, y: 0, w: M.L, h: M.W, fill: 'waste', stroke: 'line', sw: 1.2, hatch: true });
  P.push({ t: 'rect', x: nest.trim, y: nest.trim, w: M.L - 2 * nest.trim, h: M.W - 2 * nest.trim, fill: 'none', stroke: 'muted', sw: 0.6, dash: [4, 3] });
  sheet.placed.forEach(p => {
    P.push({ t: 'rect', x: p.x, y: p.y, w: p.w, h: p.h, fill: 'cat-' + p.cat, stroke: 'line', sw: 0.9 });
    const L = p.rot ? p.h : p.w, Wd = p.rot ? p.w : p.h;
    const I = info && info[p.no], e = I && I.edges ? I.edges.map(x => +x || 0) : null;
    P.push({ t: 'label', x: p.x, y: p.y, w: p.w, h: p.h, main: String(p.no), sub: fmt(L) + '×' + fmt(Wd), rot: p.rot, ew: fmt(p.w), eh: fmt(p.h), nm: I ? I.name : '', ed: e ? (p.rot ? [e[2], e[3], e[0], e[1]] : [e[0], e[1], e[2], e[3]]) : null });   // ed: [yuxarı, aşağı, sol, sağ]   // ew — üfüqi tərəf, eh — şaquli tərəf (listdə necə durursa)
  });
  if (M.grain) P.push({ t: 'grain', x: M.L - 10, y: 12 });
  return { prims: P, w: M.L, h: M.W };
}

function fmt(v) { const r = Math.round(v * 2) / 2; return (r % 1 ? r.toFixed(1).replace('.', ',') : String(r)); }

/* ---------- Nümunə layihə ---------- */
function sampleProject(S) {
  const p = normProject({ sample: true, status: 'measure', customer: { name: 'Leyla Həsənova', phone: '+994 50 555 12 34', address: 'Bakı, Yasamal r., yataq otağı', note: 'Divar sol tərəfdə 8 mm əyridir. Tavan 2620 mm.' } }, S);
  const k = newCabinet('kupe', S, 'Kupe şkaf (yataq otağı)');
  k.niche = { w1: 2412, w2: 2405, w3: 2409, h1: 2620, h2: 2614, d: 640, gap: 10 };
  const c = newCabinet('drawers', S, 'Komod');
  c.facade = 'ldsp-sonoma';
  p.cabinets = [k, c];
  const d = new Date();
  p.measureDate = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  return p;
}

function opsText(o) {
  if (!o) return '';
  const a = [];
  if (o.r) a.push('oval R' + fmt(o.r) + ' (' + o.corners.filter(Boolean).length + ' künc)');
  if (o.holes) { const by = {}; o.holes.forEach(h => { by[h.d] = (by[h.d] || 0) + 1; }); Object.keys(by).forEach(d => a.push('deşik Ø' + fmt(+d) + (by[d] > 1 ? ' ×' + by[d] : ''))); }
  if (o.shape) a.push(o.shape.name + (o.shape.cnc ? ' — CNC/frez ilə kəsilir' : ''));
  if (o.thick) a.push('qalınlaşdırma ' + fmt(o.thick.t) + ' mm (' + (o.thick.mode === 'perim' ? 'bütün kənarlar' : 'ön kənar') + ', altdan ' + fmt(o.thick.sw) + ' mm zolaq yapışdırılır)');
  if (o.contour) a.push('kontur kromka ' + String(o.contour.th).replace('.', ',') + (o.contour.wide ? '×' + o.contour.wide : '') + ' mm, ' + (o.contour.len / 1000).toFixed(2).replace('.', ',') + ' m');
  if (o.groove) a.push('arxalıq kanalı ' + fmt(o.groove.w) + '×' + fmt(o.groove.d) + ' mm, arxa kənardan ' + fmt(o.groove.off) + ' mm, detal boyu');
  if (o.frame) a.push('frez çərçivə ' + fmt(o.frame) + ' mm');
  if (o.cnc) a.push('CNC frez «' + o.cnc.name + '»' + (o.cnc.gold ? ' + qızılı patina' : '') + ', kənardan ' + fmt(o.cnc.f) + ' mm' + (CNC_STEP.includes(o.cnc.p) ? ', addım ' + fmt(o.cnc.s) : ''));
  if (o.handle) {
    const hh = o.handle;
    if (hh.none) a.push('tutacaqsız (push-to-open)');
    else if (hh.full) a.push('Gola profil, fasad boyu');
    else if (hh.edge) a.push('tutacaq «' + hh.name + '» ' + (hh.fin || '') + ', ' + (hh.pos === 'bottom' ? 'alt' : 'üst') + ' kənarda, mərkəzi soldan ' + fmt(hh.u));
    else a.push('tutacaq «' + hh.name + '» ' + (hh.fin || '') + (hh.inset ? ', gömmə yuva frezi ' + fmt(hh.len) + '×' + fmt(hh.th) : '') + (hh.holes.length ? ': deşik Ø5 ×' + hh.holes.length + ' — ' + hh.holes.map(([u, v]) => 'soldan ' + fmt(u) + '/altdan ' + fmt(v)).join('; ') : ''));
  }
  if (o.vents && o.vents.length) a.push('havalandırma barmaqlığı ×' + o.vents.length + ': yuva ' + fmt(o.vents[0].w - 10) + '×' + fmt(o.vents[0].h - 10) + ' mm (barmaqlıq ' + fmt(o.vents[0].w) + '×' + fmt(o.vents[0].h) + '), ortada — altdan ' + o.vents.map(v => fmt(v.y)).join(' və ') + ' mm');
  if (o.hinges) a.push('petlə Ø' + o.hinges.d + ' ×' + o.hinges.pos.length + ': altdan ' + o.hinges.pos.map(fmt).join(', ') + ' mm, ' + (o.hinges.side === 'L' ? 'sol' : 'sağ') + ' kənardan ' + fmt(o.hinges.edge));
  if (o.lock) a.push(o.lock.name + (o.lock.d ? ': deşik Ø' + o.lock.d : '') + ' — ' + (o.lock.side === 'L' ? 'sol' : 'sağ') + ' kənardan 22, altdan ' + fmt(o.lock.v) + ' mm');
  if (o.mirror) a.push('güzgü ' + fmt(o.mirror.w) + '×' + fmt(o.mirror.h) + ' ' + (o.mirror.side === 'in' ? 'İÇ' : 'ÇÖL') + ' üzə yapışdırılır (kənardan ' + fmt(o.mirror.x0) + ' mm)');
  if (o.wins) o.wins.forEach((q, i) => a.push('pəncərə kəsiyi' + (o.wins.length > 1 ? ' ' + (i + 1) : '') + ' ' + fmt(q.w) + '×' + fmt(q.h) + ' (soldan ' + fmt(q.x0) + ', altdan ' + fmt(q.y0) + '), daxili kənar kromkalanır; arxadan ' + (q.gl === 'mirror' ? 'güzgü' : 'şüşə') + ' ' + fmt(q.gw) + '×' + fmt(q.gh)));
  if (o.rcuts) o.rcuts.forEach(c => a.push('kəsik ' + fmt(c.u1 - c.u0) + '×' + fmt(c.v1 - c.v0) + ' (soldan ' + fmt(c.u0) + ') — ' + (c.why || '') + ' üçün'));
  if (o.cuts) o.cuts.forEach(c => a.push('arxa kənarda kəsik ' + fmt(c.u1 - c.u0) + '×' + fmt(c.d) + ' (soldan ' + fmt(c.u0) + ') — ' + (c.why || 'kolon') + ' üçün'));
  if (o.notches) o.notches.forEach(n => a.push((n.diag ? 'diaqonal kəsik ' : 'kəsik ') + fmt(n.du) + '×' + fmt(n.dv) + ' (' + (n.name || 'künc') + ')'));
  if (o.note) a.push(o.note);
  return a.join(', ');
}
// Detalın sxemi: u — uzunluq (L) oxu, v — en (W) oxu, v=0 kənarı = L1 kənarı (adətən ön)
// Detalın konturu (u,v müstəvisində): oval künclər, düzbucaq kəsiklər
function partOutline(L, W, ops) {
  const o = ops || {}, r = o.r || 0, cs = o.corners || [], N = {};
  (o.notches || []).forEach(n => { N[n.c] = n; });
  const R = i => (!N[i] && cs[i]) ? Math.min(r, L / 2, W / 2) : 0;
  const P = [];
  P.push(['M', N[0] ? N[0].du : R(0), 0]);
  if (N[1] && N[1].diag) P.push(['L', L - N[1].du, 0], ['L', L, N[1].dv]);
  else if (N[1]) P.push(['L', L - N[1].du, 0], ['L', L - N[1].du, N[1].dv], ['L', L, N[1].dv]);
  else { const q = R(1); P.push(['L', L - q, 0]); if (q) P.push(['A', L - q, q, q, -Math.PI / 2, 0]); }
  if (N[3] && N[3].diag) P.push(['L', L, W - N[3].dv], ['L', L - N[3].du, W]);
  else if (N[3]) P.push(['L', L, W - N[3].dv], ['L', L - N[3].du, W - N[3].dv], ['L', L - N[3].du, W]);
  else { const q = R(3); P.push(['L', L, W - q]); if (q) P.push(['A', L - q, W - q, q, 0, Math.PI / 2]); }
  (o.cuts || []).slice().sort((a, b) => b.u1 - a.u1).forEach(c => { P.push(['L', c.u1, W], ['L', c.u1, W - c.d], ['L', c.u0, W - c.d], ['L', c.u0, W]); });
  if (N[2] && N[2].diag) P.push(['L', N[2].du, W], ['L', 0, W - N[2].dv]);
  else if (N[2]) P.push(['L', N[2].du, W], ['L', N[2].du, W - N[2].dv], ['L', 0, W - N[2].dv]);
  else { const q = R(2); P.push(['L', q, W]); if (q) P.push(['A', q, W - q, q, Math.PI / 2, Math.PI]); }
  if (N[0] && N[0].diag) P.push(['L', 0, N[0].dv]);
  else if (N[0]) P.push(['L', 0, N[0].dv], ['L', N[0].du, N[0].dv], ['L', N[0].du, 0]);
  else { const q = R(0); P.push(['L', 0, q]); if (q) P.push(['A', q, q, q, Math.PI, Math.PI * 1.5]); }
  return o.rcuts && o.rcuts.length && P.every(c => c[0] !== 'A') ? rectCuts(P, o.rcuts) : P;
}
// kənardan içəri düzbucaq kəsik (kəsik kənarı kəsib keçir): nöqtələr həmin kənara əlavə olunur
function rectCuts(P, cuts) {
  let pts = P.map(c => [c[1], c[2]]);
  const inside = (u, v) => { let r = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [ui, vi] = pts[i], [uj, vj] = pts[j]; if ((vi > v) !== (vj > v) && u < (uj - ui) * (v - vi) / (vj - vi) + ui) r = !r; } return r; };
  cuts.forEach(c => {
    for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length];
      if (Math.abs(p[1] - q[1]) < 0.01 && c.v0 < p[1] && p[1] < c.v1 && Math.min(p[0], q[0]) < c.u0 && Math.max(p[0], q[0]) > c.u1) {
        const v = p[1], m = (c.u0 + c.u1) / 2, vi = inside(m, (v + c.v0) / 2) ? c.v0 : c.v1, f = p[0] < q[0];
        pts.splice(i + 1, 0, ...(f ? [[c.u0, v], [c.u0, vi], [c.u1, vi], [c.u1, v]] : [[c.u1, v], [c.u1, vi], [c.u0, vi], [c.u0, v]])); return; }
      if (Math.abs(p[0] - q[0]) < 0.01 && c.u0 < p[0] && p[0] < c.u1 && Math.min(p[1], q[1]) < c.v0 && Math.max(p[1], q[1]) > c.v1) {
        const u = p[0], m = (c.v0 + c.v1) / 2, ui = inside((u + c.u0) / 2, m) ? c.u0 : c.u1, f = p[1] < q[1];
        pts.splice(i + 1, 0, ...(f ? [[u, c.v0], [ui, c.v0], [ui, c.v1], [u, c.v1]] : [[u, c.v1], [ui, c.v1], [ui, c.v0], [u, c.v0]])); return; }
    }
  });
  return pts.map((p, i) => [i ? 'L' : 'M', p[0], p[1]]);
}
function cornerName(ax, c) {
  const uN = c % 2 ? { x: 'sağ', y: 'üst', z: 'ön' }[ax.uAx] : { x: 'sol', y: 'alt', z: 'arxa' }[ax.uAx];
  const vN = c < 2 ? { z: 'ön', x: 'sol', y: 'üst' }[ax.vAx] : { z: 'arxa', x: 'sağ', y: 'alt' }[ax.vAx];
  return vN + '-' + uN + ' künc';
}


/* ---------- Tutacaqlar (dəstəklər): kataloq ---------- */
// cc — deşiklərin mərkəzləri arası (mm), len — ümumi uzunluq, th — görünən qalınlıq/en, holes — deşik sayı
const HANDLE_TYPES = [
  { t: 'bar', name: 'Reylinq', sizes: [96, 128, 160, 192, 224, 256, 320, 448, 640, 896], len: cc => cc + 40, th: 12, base: 3, per: 0.012 },
  { t: 'bow', name: 'Skoba (D-forma)', sizes: [64, 96, 128, 160, 192], len: cc => cc + 12, th: 10, base: 2.5, per: 0.01 },
  { t: 'flat', name: 'Düz planka', sizes: [128, 160, 192, 256, 320, 448], len: cc => cc + 32, th: 20, base: 4, per: 0.014 },
  { t: 'square', name: 'Kvadrat profil', sizes: [128, 192, 256, 320], len: cc => cc + 30, th: 14, base: 4, per: 0.014 },
  { t: 'knob', name: 'Knopka dairəvi', sizes: [25, 30, 35], len: d => d, th: 0, base: 2, per: 0.03, one: true },
  { t: 'knobSq', name: 'Knopka kvadrat', sizes: [25, 32], len: d => d, th: 0, base: 2.5, per: 0.03, one: true },
  { t: 'shell', name: 'Qabıq (çanaq)', sizes: [64, 96], len: cc => cc + 24, th: 34, base: 4, per: 0.02 },
  { t: 'leather', name: 'Dəri ilgək', sizes: [96, 128], len: cc => cc + 20, th: 18, base: 6, per: 0.02 },
  { t: 'edge', name: 'Kənar profil', sizes: [100, 150, 200, 300, 400], len: l => l, th: 16, base: 3, per: 0.02, edge: true },
  { t: 'inset', name: 'Gömmə tutacaq', sizes: [128, 160, 192], len: cc => cc + 40, th: 35, base: 5, per: 0.015 },
  { t: 'gola', name: 'Gola profil (fasad boyu)', sizes: [0], len: () => 0, th: 20, base: 0, per: 0.012, edge: true, full: true },
  { t: 'push', name: 'Push-to-open (tutacaqsız)', sizes: [0], len: () => 0, th: 0, base: 6, per: 0, none: true },
];
const HANDLES = [];
HANDLE_TYPES.forEach(T => T.sizes.forEach(z => HANDLES.push({ id: T.t + (z ? '-' + z : ''), t: T.t, type: T.name, cc: T.one || T.edge ? 0 : z, size: z, len: T.len(z), th: T.th,
  name: T.name + (z ? (T.one ? ' Ø' : ' ') + z + (T.one ? '' : ' mm') : ''), price: Math.round((T.base + T.per * z) * 2) / 2, one: !!T.one, edge: !!T.edge, full: !!T.full, none: !!T.none })));
const HANDLE_BY = Object.fromEntries(HANDLES.map(h => [h.id, h]));
const FINISHES = [
  { id: 'chrome', name: 'Xrom', color: '#c9ced3', k: 1 }, { id: 'nickel', name: 'Mat nikel', color: '#a7abae', k: 1 },
  { id: 'steel', name: 'Paslanmaz polad', color: '#b7bbbe', k: 1.1 }, { id: 'black', name: 'Qara mat', color: '#26282c', k: 1.05 },
  { id: 'graphite', name: 'Qrafit', color: '#4a4e54', k: 1.05 }, { id: 'white', name: 'Ağ', color: '#f3f2ee', k: 1 },
  { id: 'gold', name: 'Qızılı', color: '#c9a54c', k: 1.3 }, { id: 'brass', name: 'Bürünc (antik)', color: '#8a683e', k: 1.3 },
  { id: 'champagne', name: 'Şampan', color: '#d6c39a', k: 1.2 }, { id: 'custom', name: 'Öz rəngi', color: '#9a7b5c', k: 1.1 },
];
const FIN_BY = Object.fromEntries(FINISHES.map(f => [f.id, f]));
// Mebel ayaqları: forma, standart diametr, qiymət (₼/əd.), uyğun hündürlük
const LEGS = [
  { id: 'std', name: 'Tənzimlənən (plastik/metal)', d: 40, price: 2, fin: 'chrome', h: [60, 150] },
  { id: 'square', name: 'Düz kvadrat', d: 45, price: 6, fin: 'oak', h: [60, 400] },
  { id: 'round', name: 'Düz silindr', d: 40, price: 5, fin: 'black', h: [60, 400] },
  { id: 'taper', name: 'Uzun konus (retro)', d: 45, price: 8, fin: 'oak', h: [120, 450] },
  { id: 'cabriole', name: 'Ceyran ayaq (kabriol)', d: 55, price: 15, fin: 'walnut', h: [100, 450] },
  { id: 'turned', name: 'Bəzəkli (torna)', d: 60, price: 12, fin: 'walnut', h: [80, 450] },
  { id: 'bun', name: 'Kürə (bun)', d: 80, price: 6, fin: 'white', h: [50, 120] },
  { id: 'hairpin', name: 'Metal hairpin', d: 60, price: 9, fin: 'black', h: [100, 720] },
  { id: 'frame', name: 'Metal çərçivə (П)', d: 30, price: 25, fin: 'black', h: [100, 720] }];
const LEG_BY = Object.fromEntries(LEGS.map(l => [l.id, l]));
// ayağın yarım profili (radius, hündürlük) — torna/silindr formaları üçün; null — xüsusi forma
function legHalf(style, h, d) {
  const r = d / 2, Y = f => f * h;
  if (style === 'std') return [[0, 0], [r, 0], [r, Y(0.12)], [r * 0.75, Y(0.18)], [r * 0.75, h], [0, h]];
  if (style === 'round') return [[0, 0], [r, 0], [r, h], [0, h]];
  if (style === 'taper') return [[0, 0], [r * 0.45, 0], [r * 0.55, Y(0.05)], [r, h], [0, h]];
  if (style === 'bun') { const out = [[0, 0]]; for (let i = 0; i <= 12; i++) { const a = -Math.PI / 2 + Math.PI * i / 12; out.push([Math.max(0.5, r * Math.cos(a)), h / 2 + h / 2 * Math.sin(a)]); } out.push([0, h]); return out; }
  if (style === 'turned') return [[0, 0], [r * 0.55, 0], [r * 0.7, Y(0.05)], [r * 0.45, Y(0.12)], [r * 0.4, Y(0.28)], [r * 0.95, Y(0.42)], [r, Y(0.47)], [r * 0.95, Y(0.52)], [r * 0.42, Y(0.64)], [r * 0.55, Y(0.74)], [r * 0.42, Y(0.8)], [r * 0.85, Y(0.84)], [r * 0.85, h], [0, h]];
  return null;
}
// ayağın öndən siluyeti (x — mərkəzdən, y — döşəmədən)
function legSil(style, h, d) {
  const hf = legHalf(style, h, d);
  if (hf) return hf.map(([x, y]) => [x, y]).concat(hf.slice().reverse().map(([x, y]) => [-x, y]));
  if (style === 'cabriole') {
    const K = [[0, 0.1, 0.6], [0.05, 0, 0.5], [0.15, -0.15, 0.32], [0.35, -0.08, 0.42], [0.55, 0.08, 0.6], [0.75, 0.24, 0.95], [0.88, 0.2, 1.05], [1, 0, 1]];
    const R = K.map(([f, c, w]) => [(c + w / 2) * d, f * h]), L = K.map(([f, c, w]) => [(c - w / 2) * d, f * h]).reverse();
    return R.concat(L);
  }
  if (style === 'square') return [[-d * 0.35, 0], [d * 0.35, 0], [d / 2, h], [-d / 2, h]];
  if (style === 'hairpin') return [[-d * 0.05, 0], [d * 0.05, 0], [d / 2, h], [d * 0.4, h], [0, d * 0.2], [-d * 0.4, h], [-d / 2, h]];
  return [[-d / 2, 0], [d / 2, 0], [d / 2, h], [-d / 2, h]];
}
const LEG_FIN = { chrome: { name: 'Xrom', color: '#c9ced3', metal: true, pk: 1.3 }, black: { name: 'Qara', color: '#26282c', metal: true }, gold: { name: 'Qızılı', color: '#c9a54c', metal: true, pk: 1.4, gold: true },
  rosegold: { name: 'Rose gold', color: '#c48a7e', metal: true, pk: 1.5, gold: true }, champagne: { name: 'Şampan qızılı', color: '#d6c193', metal: true, pk: 1.4, gold: true },
  brightgold: { name: 'Parlaq qızılı', color: '#e0b544', metal: true, pk: 1.5, gold: true }, matgold: { name: 'Mat qızılı', color: '#b49250', metal: true, pk: 1.4, gold: true },
  brass: { name: 'Antik latun', color: '#9a7a3e', metal: true, pk: 1.4, gold: true }, bronze: { name: 'Bürünc', color: '#7c5434', metal: true, pk: 1.3 },
  graphite: { name: 'Qrafit', color: '#4a4d52', metal: true }, grey: { name: 'Boz', color: '#8d9095', metal: true }, white: { name: 'Ağ', color: '#f3f2ee' },
  oak: { name: 'Palıd', color: '#b48a5f' }, walnut: { name: 'Qoz', color: '#6b4a32' }, wenge: { name: 'Venge', color: '#3d2b22' }, body: { name: 'Korpus rəngi', color: null } };
const HPOS = ['auto', 'top', 'center', 'bottom', 'mm'];
function normHandle(h, def) {
  const o = isObj(h) ? h : {}, d = def || {};
  if (o.none) return { none: true };
  return { id: HANDLE_BY[o.id] ? o.id : (HANDLE_BY[d.id] ? d.id : 'bar-128'), fin: FIN_BY[o.fin] ? o.fin : (FIN_BY[d.fin] ? d.fin : 'chrome'),
    col: /^#[0-9a-f]{6}$/i.test(o.col || '') ? o.col : (/^#[0-9a-f]{6}$/i.test(d.col || '') ? d.col : '#9a7b5c'),
    orient: ['auto', 'v', 'h'].includes(o.orient) ? o.orient : 'auto', pos: HPOS.includes(o.pos) ? o.pos : 'auto',
    y: clamp(num(o.y), 0, 3000), edge: clamp(num(o.edge, 40), 10, 400) };
}
function handlePrice(S, id, fin) { const h = HANDLE_BY[id]; if (!h) return 0; const ov = S.handlePrices && num(S.handlePrices[id], -1); return Math.round((ov >= 0 ? ov : h.price) * (FIN_BY[fin] || FINISHES[0]).k * 100) / 100; }
// Fasadın ön görünüşündə tutacağın yeri: u soldan, v aşağıdan (fasadın öz koordinatı)
function placeHandle(hd, kind, w, h, open, floorY, cab) {
  const M = HANDLE_BY[hd.id]; if (!M) return null;
  if (M.none) return { m: M, fin: hd.fin, col: hd.col, none: true, holes: [], u: w / 2, v: h / 2, orient: 'h', len: 0 };
  const top = (cab.elev || 0) + cab.H;
  let pos = hd.pos;
  // lift — yuxarı açılan qapı (tutacaq aşağıda, ortada); flap — aşağı açılan qapı (yuxarıda, ortada)
  if (pos === 'auto') pos = kind === 'lift' ? 'bottom' : kind === 'flap' ? 'top' : kind === 'drawer' ? (h <= 300 ? 'center' : 'top') : (top <= 1150 ? 'top' : (floorY >= 1000 ? 'bottom' : 'std'));
  let orient = M.edge ? 'h' : M.one ? 'h' : hd.orient !== 'auto' ? hd.orient : kind !== 'door' ? 'h' : 'v';
  const len = M.full ? w : M.len, half = (orient === 'v' ? len : M.th || M.len) / 2, m0 = 50;
  let v;
  if (M.edge) v = pos === 'bottom' ? 0 : h;
  else if (pos === 'top') v = h - m0 - (orient === 'v' ? len / 2 : 0) - (orient === 'h' ? 0 : 0);
  else if (pos === 'bottom') v = m0 + (orient === 'v' ? len / 2 : 0);
  else if (pos === 'center') v = h / 2;
  else if (pos === 'mm') v = hd.y;
  else v = 1000 - floorY; // standart: döşəmədən ~1000 mm
  if (!M.edge) v = clamp(v, half + 15, Math.max(half + 15, h - half - 15));
  let u;
  const span = orient === 'h' ? len : (M.th || M.len);
  if (kind !== 'door' || M.full || open === 'C') u = w / 2;
  else u = open === 'R' ? w - hd.edge - (orient === 'h' ? span / 2 - (M.one ? 0 : 0) : 0) : hd.edge + (orient === 'h' ? span / 2 : 0);
  if (orient === 'h' && !M.full) u = clamp(u, len / 2 + 5, Math.max(len / 2 + 5, w - len / 2 - 5));
  const holes = [];
  if (M.one) holes.push([u, v]);
  else if (M.cc && !M.edge) { const dx = orient === 'h' ? M.cc / 2 : 0, dy = orient === 'v' ? M.cc / 2 : 0; holes.push([u - dx, v - dy], [u + dx, v + dy]); }
  const fits = M.full || (orient === 'v' ? len <= h - 30 : len <= w - 10);
  return { m: M, fin: hd.fin, col: hd.fin === 'custom' ? hd.col : FIN_BY[hd.fin].color, orient, u, v, len, holes, fits, pos };
}

/* ---------- Künc şkafları (L-forma və diaqonal) ----------
   Yerli koordinat (sol künc): künc x=0,z=0; A divarı x oxu boyunca, B divarı z oxu boyunca (önə doğru).
   Sağ künc üçün hər şey x = W − x ilə güzgülənir. */
/* ================= Sərbəst konstruksiya: resepşn, TV stend, masa ================= */
/* Parça (yumşaq detallar): pufik / oturacaq, oturacaq döşəyi, yumşaq divar paneli — üzlükçüdə hazırlanır, kəsim siyahısına düşmür.
   Hesab: parça (səth sahəsi × 1,3 tikiş / ehtiyat) + iş və porolon (pufik — ədəd, döşək — ədəd, panel — m²) */
const FAB_TYPES = [['velur', 'Velur (məxmər)', 14], ['bukle', 'Buklə', 18], ['rogojka', 'Roqojka (kətan toxuma)', 11], ['eko', 'Eko-dəri', 15], ['shenill', 'Şenil', 13]];
const FAB_COLORS = [['#d9d4cb', 'Süd'], ['#c9b9a3', 'Bej'], ['#a99880', 'Qum'], ['#8b8f94', 'Boz'], ['#5c6066', 'Qrafit'], ['#2c2e32', 'Qara'], ['#8a6a4f', 'Kakao'], ['#b5653f', 'Terrakota'],
  ['#c9a43a', 'Xardal'], ['#7d8c6a', 'Zeytun'], ['#4f6b5d', 'Zümrüd'], ['#3e5a7a', 'Göy'], ['#a7b8c8', 'Açıq mavi'], ['#b9848c', 'Pudra']];
const FAB_BY = Object.fromEntries(FAB_TYPES.map(f => [f[0], { name: f[1], price: f[2] }])), FAB_CN = Object.fromEntries(FAB_COLORS);
const SOFT_K = { pouf: 'Pufik / oturacaq', cushion: 'Oturacaq döşəyi', panel: 'Yumşaq divar paneli' };
// kəsim hesabatı (ekran və sex PDF-i) üçün: parça, yumşaq hissələr, gizli kronşteyn — [ad, miqdar]
function shopExtraRows(h) {
  const out = [], f2 = v => String(Math.round(v * 100) / 100).replace('.', ',');
  if (h.soft) { const T = h.soft;
    Object.keys(T.fab).sort().forEach(k => { const [t, c] = k.split('|'); if (T.fab[k] > 0) out.push(['Parça: ' + (FAB_BY[t] || FAB_BY.velur).name + ', ' + (FAB_CN[c] || c), f2(T.fab[k]) + ' m²']); });
    if (T.pouf) out.push(['Pufik (karkas, porolon, üzlük işi)', T.pouf + ' əd.']);
    if (T.cush) out.push(['Oturacaq döşəyi (porolon, üzlük)', T.cush + ' əd.']);
    if (T.panelM2) out.push(['Yumşaq divar paneli', f2(T.panelM2) + ' m²']); }
  if (h.hidBrk) out.push(['Gizli rəf kronşteyni', h.hidBrk + ' əd.']);
  return out;
}
function fabPrice(S, t) { const v = S && S.hw && S.hw['fab_' + t]; return typeof v === 'number' && v >= 0 ? v : (FAB_BY[t] || FAB_BY.velur).price; }
const FREE_SHAPES = { soft: 'Yumşaq (parça)', rect: 'Düzbucaqlı', circle: 'Dairə', oval: 'Oval', dshape: 'Yarımoval', ring: 'Qövs (halqa)', curve: 'Əyri panel', leg: 'Ayaq', tube: 'Metal profil', brace: 'Bərkitmə (X, katanka)', stone: 'Daş üstlük (mərmər, keramoqranit)', basin: 'Çanaq (lavabo)' };
// Metal profillər (kvadrat/düzbucaqlı boru, zolaq): en × hündürlük × divar, kq/m, nümunə qiymət ₼/m
const METAL = [
  { id: '20x20', a: 20, b: 20, s: 1.5, kg: 0.84, price: 3 },
  { id: '25x25', a: 25, b: 25, s: 1.5, kg: 1.07, price: 3.6 },
  { id: '30x30', a: 30, b: 30, s: 1.5, kg: 1.31, price: 4.2 },
  { id: '40x20', a: 20, b: 40, s: 1.5, kg: 1.31, price: 4.2 },
  { id: '40x40', a: 40, b: 40, s: 2, kg: 2.31, price: 7 },
  { id: '60x30', a: 30, b: 60, s: 2, kg: 2.62, price: 8 },
  { id: '10x10', a: 10, b: 10, s: 1, kg: 0.27, price: 1.5 },
  { id: '15x15', a: 15, b: 15, s: 1.2, kg: 0.49, price: 2.2 },
  { id: 'Ø6', a: 6, b: 6, s: 6, kg: 0.222, price: 0.8, rod: true },
  { id: 'Ø8', a: 8, b: 8, s: 8, kg: 0.395, price: 1.1, rod: true },
  { id: 'Ø10', a: 10, b: 10, s: 10, kg: 0.617, price: 1.5, rod: true },
  { id: 'Ø12', a: 12, b: 12, s: 12, kg: 0.888, price: 2, rod: true },
  { id: '20x4', a: 4, b: 20, s: 4, kg: 0.63, price: 2, strip: true },
  { id: '30x4', a: 4, b: 30, s: 4, kg: 0.94, price: 2.6, strip: true }];
const METAL_BY = Object.fromEntries(METAL.map(m => [m.id, m]));
// LDSP dekorları (laminat rəngləri) — seçiləndə materiallar siyahısına öz-özünə əlavə olunur
const LDSP_DECORS = [['ldsp-white', 'LDSP Ağ', '#f1efe9', false], ['ldsp-cream', 'LDSP Kaşemir (krem)', '#dccdb4', false], ['ldsp-grey', 'LDSP Açıq boz', '#c4c3bf', false],
  ['ldsp-anthr', 'LDSP Antrasit', '#4d5157', false], ['ldsp-black', 'LDSP Qara', '#222325', false], ['ldsp-sonoma', 'LDSP Sonoma palıd', '#cfa676', true],
  ['ldsp-artisan', 'LDSP Artisan palıd', '#b98a5a', true], ['ldsp-craft', 'LDSP Kraft qızılı palıd', '#c59a5c', true], ['ldsp-halifax', 'LDSP Halifax palıd', '#8f6a4a', true],
  ['ldsp-walnut', 'LDSP Qoz (ceviz)', '#6b4a32', true], ['ldsp-wenge', 'LDSP Venge', '#3d2b22', true], ['ldsp-concrete', 'LDSP Beton', '#9b9a95', false],
  ['ldsp-marble', 'LDSP Ağ mərmər', '#e7e4de', false], ['ldsp-wotan', 'LDSP Wotan palıd', '#ab7d5b', true], ['ldsp-hareli-ceviz', 'LDSP Açıq hareli ceviz', '#bea191', true]].map(([id, name, color, grain]) => ({ id, name, t: 18, L: 2800, W: 2070, price: 120, m2: 0, color, grain }));
// MDF fasadlar: boyalı və membran (plyonka) — kvadrat metrlə satılır, kromka yoxdur; «xonça» = membran MDF üzərində klassik CNC naxış
const MDF_FACADES = [{ id: 'mdf-paint', name: 'MDF fasad (boyalı)', t: 18, L: 2800, W: 2070, price: 0, m2: 90, color: '#e4ddd0', grain: false },
  { id: 'mdf-membran', name: 'MDF fasad (membran)', t: 18, L: 2800, W: 2070, price: 0, m2: 110, color: '#efe7d8', grain: false },
  { id: 'mdf-membran-ceviz', name: 'MDF membran (ceviz)', t: 18, L: 2800, W: 2070, price: 0, m2: 120, color: '#7a5236', grain: true }];
// Laminat kataloqları (istehsalçı dekorları). Embapanel — embapanel.az kataloqu: [kod, ad, tekstura, rəng qrupu, səth (B bute / G gloss), orta rəng, 2800×2070 da var]
// list ölçüsü 2440×1830, qalınlıq 8/16/18/25 mm; qiymət — ilkin, Ayarlarda dəyişin
const EMBA_DECORS = [[7, 'Açıq Ağcaağac', 'Ağac', 'Krem', 'B', '#d3bba9'], [10, 'Açıq Hareli Ceviz', 'Ağac', 'Qəhvəyi', 'BG', '#bda091'], [11, 'Antik Dark', 'Ağac', 'Tünd qəhvəyi', 'BG', '#5c4f4c'],
  [12, 'Bendir Gloss', 'Mərmər', 'Qara', 'G', '#1e1d1f'], [13, 'Bəyaz Meşə', 'Ağac', 'Ağ', 'B', '#afb6bd'], [14, 'Ceviz', 'Ağac', 'Tünd narıncı', 'B', '#9f694f'], [15, 'Fayerstoun Gloss', 'Mərmər', 'Qara', 'G', '#1b1918'],
  [16, 'Grey Kaspi Gloss', 'Mərmər', 'Ağ', 'G', '#97a0a5'], [17, 'Hareli Ceviz', 'Ağac', 'Qəhvəyi', 'BG', '#533e36'], [18, 'Kampala Venge', 'Ağac', 'Tünd qəhvəyi', 'BG', '#302825'], [19, 'Lyon Valnut', 'Ağac', 'Qəhvəyi', 'B', '#9a7157'],
  [20, 'Meşə', 'Ağac', 'Ağ', 'B', '#acaaa7'], [21, 'Napaleon', 'Ağac', 'Tünd narıncı', 'B', '#703b31'], [22, 'Navara', 'Ağac', 'Ağ', 'B', '#b3b1ad'], [23, 'Oak Banifasio', 'Ağac', 'Krem', 'B', '#d6c1b3'],
  [24, 'Oak Kanyon Manument', 'Ağac', 'Krem', 'B', '#957d72'], [25, 'Oak Sonoma Light', 'Ağac', 'Krem', 'BG', '#d1b29e'], [26, 'Rodos', 'Ağac', 'Krem', 'B', '#c3c2c0'], [27, 'Sosna Panderassa', 'Ağac', 'Qəhvəyi', 'B', '#9f999c'],
  [28, 'Paladina Brown Gloss', 'Mərmər', 'Boz', 'G', '#54555b'], [29, 'Torano Gloss', 'Mərmər', 'Ağ', 'G', '#c1cbd0'], [30, 'Viktoriya Ceviz', 'Ağac', 'Tünd qəhvəyi', 'B', '#493833'], [31, 'Vizyon Kumaş', 'Parça', 'Boz', 'B', '#c0c4cc'],
  [32, 'Wotan', 'Ağac', 'Narıncı', 'BG', '#ac7d5b'], [33, 'Ağ', 'Sadə', 'Ağ', 'B', '#f4f4f2', 1], [34, 'Aytaşı Gloss', 'Sadə', 'Krem', 'G', '#faf3e2'], [35, 'Metalik İnci Gloss', 'Qum', 'Krem', 'G', '#ebe4d2'],
  [36, 'Krem', 'Sadə', 'Krem', 'BG', '#eee8d0', 1], [37, 'Qara', 'Sadə', 'Qara', 'BG', '#1b1b1c'], [38, 'Cappucino', 'Sadə', 'Krem', 'BG', '#ddbda6'], [39, 'Antrasit', 'Sadə', 'Boz', 'B', '#505052'],
  [40, 'Liqna Platin', 'Sadə', 'Boz', 'B', '#b6b6b6'], [41, 'Portağal', 'Sadə', 'Narıncı', 'B', '#fb8b03'], [42, 'Pəmbə', 'Sadə', 'Çəhrayı', 'B', '#ec5cb1'], [43, 'Çim Yaşıl', 'Sadə', 'Yaşıl', 'B', '#70b123'],
  [44, 'Qırmızı', 'Sadə', 'Qırmızı', 'B', '#b03434'], [45, 'Mavi', 'Sadə', 'Mavi', 'B', '#474aa7'], [46, 'Metalik Füme Gloss', 'Qum', 'Boz', 'G', '#4e5051'], [47, 'Nehir Kumu Gloss', 'Qum', 'Boz', 'G', '#9e9a91'],
  [48, 'Çöl Kumu Gloss', 'Qum', 'Krem', 'G', '#b7a194'], [73, 'Jackson Hickory', 'Ağac', 'Qəhvəyi', 'B', '#af998d'], [74, 'Gri', 'Sadə', 'Boz', 'BG', '#bebbb2'], [75, 'Mentol', 'Sadə', 'Yaşıl', 'BG', '#b2c0a6']].map(([n, name, tex, grp, srf, color, big]) => ({ id: 'emba-' + n, name: 'Embapanel ' + name, t: 18, L: big ? 2800 : 2440, W: big ? 2070 : 1830, price: 120, m2: 0, color, grain: tex === 'Ağac', cat: 'emba', tex, grp, srf, pic: tex !== 'Sadə' ? 'img/emba/' + n + '.webp' : '', tmm: 1200 }));
// Kastamonu Entegre (kastamonuentegre.com, məhsul kataloqu): [kod, ad, tekstura, qrup, səth (B bute / G gloss / M soft touch mat), orta rəng, foto]
// sunta — Vision (Yongalam / Teknolam, laminasiya olunmuş yonqar lövhə) 2800×2100; panel — Evogloss (PET/PVC örtüklü, parlaq və soft touch) 2800×1220
const KAST_ROWS = [
  ['D129', 'Lacquer White', 'Sadə', 'Düz rənglər', 'B', '#fffffc', 0],
  ['D152', 'Corpus White', 'Sadə', 'Düz rənglər', 'B', '#f7f7f5', 0],
  ['D160', 'Moonstone', 'Sadə', 'Düz rənglər', 'B', '#f9f2e2', 0],
  ['D106', 'Dark Grey', 'Sadə', 'Düz rənglər', 'B', '#58595b', 0],
  ['D143', 'Anthracite', 'Sadə', 'Düz rənglər', 'B', '#4f5051', 0],
  ['D158', 'Brown Galaxy', 'Sadə', 'Düz rənglər', 'B', '#736b68', 0],
  ['D118', 'Elvira', 'Sadə', 'Düz rənglər', 'B', '#fff3d7', 0],
  ['D162', 'Pearl', 'Sadə', 'Düz rənglər', 'B', '#fbf3e2', 0],
  ['D163', 'Coral', 'Sadə', 'Düz rənglər', 'B', '#ede4d0', 0],
  ['D230', 'Pasific Blue', 'Sadə', 'Düz rənglər', 'B', '#384555', 0],
  ['D188', 'Deep', 'Sadə', 'Düz rənglər', 'B', '#23364c', 0],
  ['D109', 'Navy Blue', 'Sadə', 'Düz rənglər', 'B', '#164476', 0],
  ['D122', 'Mink', 'Sadə', 'Düz rənglər', 'B', '#ebe3d7', 0],
  ['D218', 'Cashmere', 'Sadə', 'Düz rənglər', 'B', '#cac1b4', 0],
  ['D217', 'Ice Grey', 'Sadə', 'Düz rənglər', 'B', '#d3d3c7', 0],
  ['D108', 'Blue', 'Sadə', 'Düz rənglər', 'B', '#0769b4', 0],
  ['D125', 'Sugar Pink', 'Sadə', 'Düz rənglər', 'B', '#e48cb9', 0],
  ['D133', 'Dark Yellow', 'Sadə', 'Düz rənglər', 'B', '#fcda01', 0],
  ['D116', 'Metallic Grey', 'Sadə', 'Düz rənglər', 'B', '#c7c9cb', 0],
  ['D123', 'Light Grey', 'Sadə', 'Düz rənglər', 'B', '#c2c8ca', 0],
  ['D141', 'Ash Grey', 'Sadə', 'Düz rənglər', 'B', '#b2b6b8', 0],
  ['D117', 'Red', 'Sadə', 'Düz rənglər', 'B', '#e11e2f', 0],
  ['D107', 'Black', 'Sadə', 'Düz rənglər', 'B', '#000100', 0],
  ['D102', 'Beige', 'Sadə', 'Düz rənglər', 'B', '#f7e9d2', 0],
  ['D243', 'Costa', 'Sadə', 'Düz rənglər', 'B', '#cecdc4', 0],
  ['D140', 'Sandstone', 'Sadə', 'Düz rənglər', 'B', '#d9d7ce', 0],
  ['D216', 'Latte', 'Sadə', 'Düz rənglər', 'B', '#cfb7a3', 0],
  ['D126', 'Cappuccino', 'Sadə', 'Düz rənglər', 'B', '#c7b198', 0],
  ['D142', 'Granite', 'Sadə', 'Düz rənglər', 'B', '#b1a59f', 0],
  ['A439', 'Ibiza', 'Ağac', 'Ağac dekorları', 'B', '#f3ecdc', 1],
  ['A504', 'Albatros', 'Ağac', 'Ağac dekorları', 'B', '#dbd7d0', 1],
  ['A415', 'Bianco', 'Ağac', 'Ağac dekorları', 'B', '#e8e4d8', 1],
  ['D159', 'Caramel Galaxy', 'Sadə', 'Düz rənglər', 'B', '#afa28d', 0],
  ['D161', 'Daphne', 'Sadə', 'Düz rənglər', 'B', '#b5af9f', 0],
  ['D145', 'Bronze', 'Sadə', 'Düz rənglər', 'B', '#96887c', 0],
  ['A428', 'Antique White', 'Ağac', 'Ağac dekorları', 'B', '#e0e2d8', 1],
  ['A496', 'Lydia', 'Ağac', 'Ağac dekorları', 'B', '#afbab7', 1],
  ['A401', 'White Alpi', 'Ağac', 'Ağac dekorları', 'B', '#e0d4c4', 1],
  ['D155', 'Almond', 'Sadə', 'Düz rənglər', 'B', '#bfbcb9', 0],
  ['D164', 'Luna', 'Sadə', 'Düz rənglər', 'B', '#9c9b98', 0],
  ['D166', 'Kuba', 'Sadə', 'Düz rənglər', 'B', '#74675b', 0],
  ['A393', 'Natural Birch', 'Ağac', 'Ağac dekorları', 'B', '#e9d6c8', 1],
  ['A480', 'Capri', 'Ağac', 'Ağac dekorları', 'B', '#ded1c1', 1],
  ['A482', 'Paradise', 'Ağac', 'Ağac dekorları', 'B', '#dac8b6', 1],
  ['A385', 'White Plum', 'Ağac', 'Ağac dekorları', 'B', '#dbc4b3', 1],
  ['A396', 'Carmen', 'Ağac', 'Ağac dekorları', 'B', '#d1bba9', 1],
  ['A809', 'Acacia', 'Ağac', 'Ağac dekorları', 'B', '#dfc9b5', 1],
  ['A362', 'Africa Walnut', 'Ağac', 'Ağac dekorları', 'B', '#aa783e', 1],
  ['A379', 'Bamboo', 'Ağac', 'Ağac dekorları', 'B', '#a4714a', 1],
  ['A530', 'Cadorna', 'Ağac', 'Ağac dekorları', 'B', '#af7a57', 1],
  ['A479', 'Calipso', 'Ağac', 'Ağac dekorları', 'B', '#b89e85', 1],
  ['A842', 'Light Sonoma', 'Ağac', 'Ağac dekorları', 'B', '#bda28b', 1],
  ['A339', 'Yenice Oak', 'Ağac', 'Ağac dekorları', 'B', '#bfa186', 1],
  ['A303', 'Natural Beech 1', 'Ağac', 'Ağac dekorları', 'B', '#bd9065', 1],
  ['A308', 'Pear', 'Ağac', 'Ağac dekorları', 'B', '#ae6730', 1],
  ['A306', 'Natural Beech 4', 'Ağac', 'Ağac dekorları', 'B', '#e5ac75', 1],
  ['A505', 'Acapulco', 'Ağac', 'Ağac dekorları', 'B', '#aaa5a2', 1],
  ['A491', 'Montreal', 'Ağac', 'Ağac dekorları', 'B', '#b7a89b', 1],
  ['A429', 'Etna', 'Ağac', 'Ağac dekorları', 'B', '#a4958d', 1],
  ['A500', 'Tortana', 'Ağac', 'Ağac dekorları', 'B', '#ab8968', 1],
  ['A353', 'Teak', 'Ağac', 'Ağac dekorları', 'B', '#855c35', 1],
  ['A455', 'Garda', 'Ağac', 'Ağac dekorları', 'B', '#89613f', 1],
  ['A441', 'Flora', 'Ağac', 'Ağac dekorları', 'B', '#bba28a', 1],
  ['A447', 'Samara', 'Ağac', 'Ağac dekorları', 'B', '#a48f78', 1],
  ['A395', 'Cordoba', 'Ağac', 'Ağac dekorları', 'B', '#9f8d7f', 1],
  ['A607', 'Garden Oak', 'Ağac', 'Ağac dekorları', 'B', '#a2876e', 1],
  ['A488', 'Miranda', 'Ağac', 'Ağac dekorları', 'B', '#907557', 1],
  ['A364', 'Cheery Marbella', 'Ağac', 'Ağac dekorları', 'B', '#987758', 1],
  ['A442', 'Malta', 'Ağac', 'Ağac dekorları', 'B', '#998878', 1],
  ['A411', 'Karya', 'Ağac', 'Ağac dekorları', 'B', '#988877', 1],
  ['A542', 'San Marino', 'Ağac', 'Ağac dekorları', 'B', '#a4998d', 1],
  ['A543', 'Valencia', 'Ağac', 'Ağac dekorları', 'B', '#b79980', 1],
  ['A551', 'Atlas Pine', 'Ağac', 'Ağac dekorları', 'B', '#9c795c', 1],
  ['A506', 'Petra', 'Ağac', 'Ağac dekorları', 'B', '#9d714a', 1],
  ['A612', 'Alpine', 'Ağac', 'Ağac dekorları', 'B', '#9b877a', 1],
  ['A847', 'Alaska', 'Ağac', 'Ağac dekorları', 'B', '#8d7864', 1],
  ['A534', 'Nagano Oak', 'Ağac', 'Ağac dekorları', 'B', '#87684d', 1],
  ['A473', 'Amalfi', 'Ağac', 'Ağac dekorları', 'B', '#917050', 1],
  ['A492', 'Armada', 'Ağac', 'Ağac dekorları', 'B', '#7b6249', 1],
  ['A495', 'Rivoli', 'Ağac', 'Ağac dekorları', 'B', '#c9a679', 1],
  ['A402', 'Natural Oak', 'Ağac', 'Ağac dekorları', 'B', '#b3a289', 1],
  ['A474', 'Soho', 'Ağac', 'Ağac dekorları', 'B', '#c5ad93', 1],
  ['A476', 'Palmira', 'Ağac', 'Ağac dekorları', 'B', '#b99875', 1],
  ['A440', 'Pera', 'Ağac', 'Ağac dekorları', 'B', '#856a51', 1],
  ['A423', 'Sanremo', 'Ağac', 'Ağac dekorları', 'B', '#7c5f49', 1],
  ['A608', 'Ascona', 'Ağac', 'Ağac dekorları', 'B', '#5f4838', 1],
  ['A319', 'Maple', 'Ağac', 'Ağac dekorları', 'B', '#dbc9a6', 1],
  ['A424', 'Lefkas Oak', 'Ağac', 'Ağac dekorları', 'B', '#c4aa86', 1],
  ['A475', 'Cadiz', 'Ağac', 'Ağac dekorları', 'B', '#b99a75', 1],
  ['A398', 'Italian Walnut', 'Ağac', 'Ağac dekorları', 'B', '#786351', 1],
  ['A606', 'Navarro', 'Ağac', 'Ağac dekorları', 'B', '#726555', 1],
  ['A410', 'Venezia', 'Ağac', 'Ağac dekorları', 'B', '#766552', 1],
  ['A485', 'Massa', 'Ağac', 'Ağac dekorları', 'B', '#705033', 1],
  ['A378', 'Anatolia Walnut', 'Ağac', 'Ağac dekorları', 'B', '#684f3c', 1],
  ['A609', 'Belmonte', 'Ağac', 'Ağac dekorları', 'B', '#79614c', 1],
  ['A454', 'Söğüt', 'Ağac', 'Ağac dekorları', 'B', '#816152', 1],
  ['A453', 'İznik', 'Ağac', 'Ağac dekorları', 'B', '#5e392a', 1],
  ['A452', 'İnegöl', 'Ağac', 'Ağac dekorları', 'B', '#7c5547', 1],
  ['A532', 'Empoli', 'Ağac', 'Ağac dekorları', 'B', '#8e6f58', 1],
  ['A450', 'Dakota', 'Ağac', 'Ağac dekorları', 'B', '#7a5d46', 1],
  ['A445', 'Mercury', 'Ağac', 'Ağac dekorları', 'B', '#7c614b', 1],
  ['A448', 'Odesa', 'Ağac', 'Ağac dekorları', 'B', '#715e51', 1],
  ['A540', 'Sorrento', 'Ağac', 'Ağac dekorları', 'B', '#60453a', 1],
  ['A412', 'Arkadya', 'Ağac', 'Ağac dekorları', 'B', '#82705e', 1],
  ['A456', 'Ürgüp', 'Ağac', 'Ağac dekorları', 'B', '#6c4931', 1],
  ['A531', 'Torino', 'Ağac', 'Ağac dekorları', 'B', '#6c4b36', 1],
  ['A569', 'Bilbao', 'Ağac', 'Ağac dekorları', 'B', '#6e5545', 1],
  ['A541', 'Lugano', 'Ağac', 'Ağac dekorları', 'B', '#655245', 1],
  ['A446', 'Venus', 'Ağac', 'Ağac dekorları', 'B', '#524b41', 1],
  ['A435', 'Florida', 'Ağac', 'Ağac dekorları', 'B', '#6f6860', 1],
  ['A405', 'Palisander', 'Ağac', 'Ağac dekorları', 'B', '#5c3515', 1],
  ['A333', 'Bergama', 'Ağac', 'Ağac dekorları', 'B', '#683d17', 1],
  ['A387', 'Milas', 'Ağac', 'Ağac dekorları', 'B', '#6a492c', 1],
  ['A414', 'Anthracite Oak', 'Ağac', 'Ağac dekorları', 'B', '#5a5752', 1],
  ['A610', 'Cabana', 'Ağac', 'Ağac dekorları', 'B', '#3a3633', 1],
  ['A574', 'Treviso', 'Ağac', 'Ağac dekorları', 'B', '#2f3239', 1],
  ['A416', 'Nevada', 'Ağac', 'Ağac dekorları', 'B', '#593921', 1],
  ['A427', 'Baroque', 'Ağac', 'Ağac dekorları', 'B', '#5f4226', 1],
  ['A406', 'Milano', 'Ağac', 'Ağac dekorları', 'B', '#694b2c', 1],
  ['A611', 'Argos', 'Ağac', 'Ağac dekorları', 'B', '#20120f', 1],
  ['A466', 'Aral', 'Ağac', 'Ağac dekorları', 'B', '#362114', 1],
  ['A316', 'Wenge', 'Ağac', 'Ağac dekorları', 'B', '#2a1e1d', 1],
  ['A384', 'Metalic Walnut', 'Ağac', 'Ağac dekorları', 'B', '#5d3e23', 1],
  ['A544', 'Vincenza', 'Ağac', 'Ağac dekorları', 'B', '#875c47', 1],
  ['A354', 'Bosphorus', 'Ağac', 'Ağac dekorları', 'B', '#292a25', 1],
  ['A373', 'Latin Walnut', 'Ağac', 'Ağac dekorları', 'B', '#482d1b', 1],
  ['A545', 'Cambridge', 'Ağac', 'Ağac dekorları', 'B', '#252428', 1],
  ['A538', 'Pesaro', 'Ağac', 'Ağac dekorları', 'B', '#77543e', 1],
  ['A546', 'Richmond', 'Ağac', 'Ağac dekorları', 'B', '#7e5b44', 1],
  ['A377', 'Apple', 'Ağac', 'Ağac dekorları', 'B', '#664230', 1],
  ['A332', 'Dark Cherry', 'Ağac', 'Ağac dekorları', 'B', '#84471e', 1],
  ['A338', 'Venice Walnut', 'Ağac', 'Ağac dekorları', 'B', '#82471e', 1],
  ['A369', 'Napoleon Cherry', 'Ağac', 'Ağac dekorları', 'B', '#7e391b', 1],
  ['F255', 'Carrara', 'Fantaziya', 'Daş və fantaziya', 'B', '#dcd6cf', 1],
  ['F240', 'White Matrix', 'Fantaziya', 'Daş və fantaziya', 'B', '#d9d8ce', 1],
  ['F304', 'Calcutta', 'Fantaziya', 'Daş və fantaziya', 'B', '#e2decd', 1],
  ['F239', 'Beige Trend', 'Fantaziya', 'Daş və fantaziya', 'B', '#e3dac9', 1],
  ['F238', 'Grey Trend', 'Fantaziya', 'Daş və fantaziya', 'B', '#cfc8b6', 1],
  ['F322', 'Spring', 'Fantaziya', 'Daş və fantaziya', 'B', '#d6cabc', 1],
  ['F236', 'Cotton Mink', 'Fantaziya', 'Daş və fantaziya', 'B', '#b0a497', 1],
  ['F251', 'Vegas Beige', 'Fantaziya', 'Daş və fantaziya', 'B', '#978473', 1],
  ['F254', 'Canvas Cream', 'Fantaziya', 'Daş və fantaziya', 'B', '#998b7e', 1],
  ['F237', 'Cotton Latte', 'Fantaziya', 'Daş və fantaziya', 'B', '#8d8071', 1],
  ['F257', 'Bermuda', 'Fantaziya', 'Daş və fantaziya', 'B', '#b2aaa3', 1],
  ['F324', 'Marmol', 'Fantaziya', 'Daş və fantaziya', 'B', '#a1a6a9', 1],
  ['F293', 'Belek', 'Fantaziya', 'Daş və fantaziya', 'B', '#af957e', 1],
  ['F292', 'Alanya', 'Fantaziya', 'Daş və fantaziya', 'B', '#837e75', 1],
  ['F258', 'Cosmos', 'Fantaziya', 'Daş və fantaziya', 'B', '#514945', 1],
  ['F297', 'Aris Grey', 'Fantaziya', 'Daş və fantaziya', 'B', '#6f6c65', 1],
  ['F298', 'Aris Anthracite', 'Fantaziya', 'Daş və fantaziya', 'B', '#424444', 1],
  ['F301', 'Padova', 'Fantaziya', 'Daş və fantaziya', 'B', '#454348', 1],
  ['F323', 'Luanda', 'Fantaziya', 'Daş və fantaziya', 'B', '#33383c', 1],
  ['F256', 'Lotus', 'Fantaziya', 'Daş və fantaziya', 'B', '#0b0d13', 1],
  ['F291', 'Tunusia Marble', 'Fantaziya', 'Daş və fantaziya', 'B', '#0d0e10', 1]];
const KEVO_ROWS = [
  ['P001', 'Soft Touch Lacquer White', 'Sadə', 'Soft touch (mat)', 'M', '#f9f9fa', 0],
  ['P100', 'White', 'Sadə', 'Düz gloss', 'G', '#faf7f4', 0],
  ['P013', 'Soft Touch Light Grey', 'Sadə', 'Soft touch (mat)', 'M', '#cdcdcd', 0],
  ['P116', 'Light Grey', 'Sadə', 'Düz gloss', 'G', '#d0d0d0', 0],
  ['P101', 'Bianco', 'Sadə', 'Düz gloss', 'G', '#fef2da', 0],
  ['P002', 'Soft Touch Cream', 'Sadə', 'Soft touch (mat)', 'M', '#fff5d1', 0],
  ['P102', 'Cream', 'Sadə', 'Düz gloss', 'G', '#fee5c7', 0],
  ['P008', 'Soft Touch Mink', 'Sadə', 'Soft touch (mat)', 'M', '#b0a18f', 0],
  ['P005', 'Soft Touch New Gray', 'Sadə', 'Soft touch (mat)', 'M', '#d0cab7', 0],
  ['P003', 'Soft Touch Dark Gray', 'Sadə', 'Soft touch (mat)', 'M', '#777367', 0],
  ['P103', 'Mink', 'Sadə', 'Düz gloss', 'G', '#ab9789', 0],
  ['P007', 'Soft Touch Mocca', 'Sadə', 'Soft touch (mat)', 'M', '#3d2c22', 0],
  ['P004', 'Soft Touch Storm Gray', 'Sadə', 'Soft touch (mat)', 'M', '#4d4d44', 0],
  ['P110', 'Anthracite', 'Sadə', 'Düz gloss', 'G', '#474b4c', 0],
  ['P006', 'Soft Touch Black', 'Sadə', 'Soft touch (mat)', 'M', '#212020', 0],
  ['P104', 'Black', 'Sadə', 'Düz gloss', 'G', '#000004', 0],
  ['P010', 'Soft Touch Mint', 'Sadə', 'Soft touch (mat)', 'M', '#96b09e', 0],
  ['P011', 'Soft Touch Ocean Blue', 'Sadə', 'Soft touch (mat)', 'M', '#73a9c0', 0],
  ['P114', 'Turquoise', 'Sadə', 'Düz gloss', 'G', '#00a2b7', 0],
  ['P012', 'Soft Touch Blue', 'Sadə', 'Soft touch (mat)', 'M', '#4b5c7b', 0],
  ['P115', 'Midnight Blue', 'Sadə', 'Düz gloss', 'G', '#282781', 0],
  ['P112', 'Yellow', 'Sadə', 'Düz gloss', 'G', '#fede00', 0],
  ['P113', 'Orange', 'Sadə', 'Düz gloss', 'G', '#f15b22', 0],
  ['P106', 'Red', 'Sadə', 'Düz gloss', 'G', '#ce181e', 0],
  ['P107', 'Merlo', 'Sadə', 'Düz gloss', 'G', '#690010', 0],
  ['P105', 'Damson', 'Sadə', 'Düz gloss', 'G', '#3e002c', 0],
  ['P308', 'White Oak', 'Ağac', 'Ağac (gloss)', 'G', '#e5cea8', 1],
  ['P217', 'Terra Brown', 'Fantaziya', 'Fantaziya və metal (gloss)', 'G', '#674523', 1],
  ['P257', 'Vintage Brown', 'Fantaziya', 'Fantaziya və metal (gloss)', 'G', '#674430', 1],
  ['P251', 'Light Oxidized Copper', 'Fantaziya', 'Fantaziya və metal (gloss)', 'G', '#6c4826', 1],
  ['P313', 'Sonomo Oak', 'Ağac', 'Ağac (gloss)', 'G', '#a1927d', 1],
  ['P315', 'Bamboo', 'Ağac', 'Ağac (gloss)', 'G', '#c68749', 1],
  ['P304', 'Europe Teak', 'Ağac', 'Ağac (gloss)', 'G', '#461808', 1],
  ['P252', 'Dark Oxidized Copper', 'Fantaziya', 'Fantaziya və metal (gloss)', 'G', '#5e3b2c', 1],
  ['P255', 'Soft Touch Oxidized Modern', 'Fantaziya', 'Soft touch (mat)', 'M', '#423a35', 1],
  ['P264', 'Oxidized Modern', 'Fantaziya', 'Fantaziya və metal (gloss)', 'G', '#3f3730', 1],
  ['P300', 'Ebony', 'Ağac', 'Ağac (gloss)', 'G', '#3f1707', 1],
  ['P307', 'Oregon Walnut', 'Ağac', 'Ağac (gloss)', 'G', '#320b02', 1],
  ['P309', 'Milano Walnut', 'Ağac', 'Ağac (gloss)', 'G', '#60472a', 1],
  ['P249', 'Empredor Brown', 'Fantaziya', 'Fantaziya və metal (gloss)', 'G', '#4b3f30', 1],
  ['P219', 'Matrix Rose', 'Fantaziya', 'Fantaziya və metal (gloss)', 'G', '#96283b', 1],
  ['P208', 'Galaxy White', 'Fantaziya', 'Fantaziya və metal (gloss)', 'G', '#f6f2e9', 1],
  ['P310', 'Imperial Walnut', 'Ağac', 'Ağac (gloss)', 'G', '#685546', 1],
  ['P306', 'Metallic Elm', 'Ağac', 'Ağac (gloss)', 'G', '#171611', 1],
  ['P260', 'White Pearl', 'Fantaziya', 'Fantaziya və metal (gloss)', 'G', '#e0ddd6', 1],
  ['P209', 'Galaxy Cream', 'Fantaziya', 'Fantaziya və metal (gloss)', 'G', '#eedeb9', 1],
  ['P230', 'Dark Honey Mist', 'Fantaziya', 'Fantaziya və metal (gloss)', 'G', '#886e57', 1],
  ['P210', 'Galaxy Gold', 'Fantaziya', 'Fantaziya və metal (gloss)', 'G', '#bd9d7b', 1],
  ['P206', 'Ivy White', 'Fantaziya', 'Fantaziya və metal (gloss)', 'G', '#f1ebe3', 1],
  ['P218', 'Matrix Pearl', 'Fantaziya', 'Fantaziya və metal (gloss)', 'G', '#eee7cd', 1],
  ['P250', 'Empredor Beige', 'Fantaziya', 'Fantaziya və metal (gloss)', 'G', '#ddd1b4', 1],
  ['P268', 'Brush Gold', 'Fantaziya', 'Fantaziya və metal (gloss)', 'G', '#9a7d53', 1],
  ['P244', 'Terra Star', 'Fantaziya', 'Fantaziya və metal (gloss)', 'G', '#332417', 1],
  ['P265', 'Brush Bronze', 'Fantaziya', 'Fantaziya və metal (gloss)', 'G', '#bf9e7b', 1],
  ['P246', 'Terra Latte', 'Fantaziya', 'Fantaziya və metal (gloss)', 'G', '#eed1ac', 1],
  ['P253', 'Soft Touch Light Oxidized Grey', 'Fantaziya', 'Soft touch (mat)', 'M', '#dde0e2', 1],
  ['P262', 'Light Oxidized Grey', 'Fantaziya', 'Fantaziya və metal (gloss)', 'G', '#dde0e2', 1],
  ['P211', 'Galaxy Metallic Anthracite', 'Fantaziya', 'Fantaziya və metal (gloss)', 'G', '#43474a', 1],
  ['P266', 'Dark Inox', 'Fantaziya', 'Fantaziya və metal (gloss)', 'G', '#444647', 1],
  ['P267', 'Bronze Inox', 'Fantaziya', 'Fantaziya və metal (gloss)', 'G', '#3c322d', 1],
  ['P254', 'Soft Touch Dark Oxidized Grey', 'Fantaziya', 'Soft touch (mat)', 'M', '#9ea2a5', 1],
  ['P263', 'Dark Oxidized Grey', 'Fantaziya', 'Fantaziya və metal (gloss)', 'G', '#9ea2a5', 1],
  ['P259', 'High Gloss Metal', 'Fantaziya', 'Fantaziya və metal (gloss)', 'G', '#b1b1b1', 1],
  ['P231', 'Galaxy Black', 'Fantaziya', 'Fantaziya və metal (gloss)', 'G', '#21221f', 1],
  ['P213', 'Inox', 'Fantaziya', 'Fantaziya və metal (gloss)', 'G', '#686c6b', 1],
  ['P256', 'Vintage Cream', 'Fantaziya', 'Fantaziya və metal (gloss)', 'G', '#cbbea8', 1],
  ['P258', 'Vintage Green', 'Fantaziya', 'Fantaziya və metal (gloss)', 'G', '#6b6f64', 1]];
// tm — nümunə şəklinin real ölçüsü (en × hündürlük, mm), 3D-də teksturanın miqyası
const catOf = (pre, brand, dir, L, W, rows, tm) => rows.map(([code, name, tex, grp, srf, color, ph]) => ({ id: pre + '-' + code, name: brand + ' ' + code + ' ' + name, t: 18, L, W, price: 120, m2: 0, color, grain: tex === 'Ağac', cat: pre, tex, grp, srf, pic: ph ? 'img/' + dir + '/' + code + '.' + tm[2] : '', tmm: tex === 'Ağac' ? tm[0] : tm[0] * (tm[3] || 1), tmh: tex === 'Ağac' ? tm[1] : tm[1] * (tm[3] || 1) }));
// Egger (egger.com, Decorative Collection — Avropa çeşidi): Eurodekor laminasiya olunmuş yonqar lövhə 2800×2070; adın sonunda səth teksturası (ST9, PM, TM…)
const EGG_TM = 900;   // Egger şəklinin eni (mm)
const EGG_ROWS = [
  ['W1000', 'Premium White ST76', 'Sadə', 'Ağlar', 'B', '#fcfdf5', 0],
  ['W1001', 'Solid Premium White PG', 'Sadə', 'Ağlar', 'G', '#fefdf5', 0],
  ['W1100', 'Alpine White TM', 'Sadə', 'Ağlar', 'M', '#fefffa', 0],
  ['W1101', 'Solid Alpine White ST9', 'Sadə', 'Ağlar', 'B', '#fefffa', 0],
  ['W1200', 'Porcelain White ST9', 'Sadə', 'Ağlar', 'B', '#f7f0e5', 0],
  ['W960', 'Classic White ST7', 'Sadə', 'Ağlar', 'B', '#f5f3ee', 0],
  ['W980', 'Platinum White SM', 'Sadə', 'Ağlar', 'M', '#fcfaed', 0],
  ['W990', 'Crystal White ST9', 'Sadə', 'Ağlar', 'B', '#fbf5e2', 0],
  ['U311', 'Burgundy Red ST9', 'Sadə', 'Düz rənglər', 'B', '#710a0d', 0],
  ['U398', 'Dark Berry PM', 'Sadə', 'Düz rənglər', 'M', '#644b4a', 0],
  ['U399', 'Garnet Red ST9', 'Sadə', 'Düz rənglər', 'B', '#5f1e22', 0],
  ['U430', 'Violet ST9', 'Sadə', 'Düz rənglər', 'B', '#615a83', 0],
  ['U444', 'Cassis ST9', 'Sadə', 'Düz rənglər', 'B', '#5b3b3d', 0],
  ['U502', 'Misty Blue ST9', 'Sadə', 'Düz rənglər', 'B', '#556f84', 0],
  ['U504', 'Tyrolean Blue ST9', 'Sadə', 'Düz rənglər', 'B', '#3a536f', 0],
  ['U505', 'Nordic Blue ST9', 'Sadə', 'Düz rənglər', 'B', '#659ebb', 0],
  ['U525', 'Delft Blue ST9', 'Sadə', 'Düz rənglər', 'B', '#005ca8', 0],
  ['U545', 'Baltic Blue ST9', 'Sadə', 'Düz rənglər', 'B', '#4a5c6b', 0],
  ['U560', 'Deep Sea Blue ST9', 'Sadə', 'Düz rənglər', 'B', '#16336d', 0],
  ['U565', 'Ocean Blue ST9', 'Sadə', 'Düz rənglər', 'B', '#254f61', 0],
  ['U570', 'Midnight Blue ST9', 'Sadə', 'Düz rənglər', 'B', '#1e2a53', 0],
  ['U575', 'Cosmos Blue ST9', 'Sadə', 'Düz rənglər', 'B', '#132744', 0],
  ['U590', 'Deep Blue PM', 'Sadə', 'Düz rənglər', 'M', '#2c3840', 0],
  ['U599', 'Indigo Blue PM', 'Sadə', 'Düz rənglər', 'M', '#272e3a', 0],
  ['U604', 'Reed Green TM', 'Sadə', 'Düz rənglər', 'M', '#747f74', 0],
  ['U606', 'Forest Green ST9', 'Sadə', 'Düz rənglər', 'B', '#16402b', 0],
  ['U633', 'Turquoise Blue ST9', 'Sadə', 'Düz rənglər', 'B', '#008397', 0],
  ['U645', 'Agave Green ST9', 'Sadə', 'Düz rənglər', 'B', '#6b6850', 0],
  ['U646', 'Niagara Green ST9', 'Sadə', 'Düz rənglər', 'B', '#3e7880', 0],
  ['U665', 'Stone Green TM', 'Sadə', 'Düz rənglər', 'M', '#526261', 0],
  ['U699', 'Fir Green ST9', 'Sadə', 'Düz rənglər', 'B', '#1b3628', 0],
  ['U741', 'Lava Grey ST9', 'Sadə', 'Düz rənglər', 'B', '#5f5750', 0],
  ['U748', 'Truffle Brown ST9', 'Sadə', 'Düz rənglər', 'B', '#675950', 0],
  ['U755', 'Havanna Grey ST9', 'Sadə', 'Düz rənglər', 'B', '#504647', 0],
  ['U780', 'Monument Grey ST9', 'Sadə', 'Düz rənglər', 'B', '#777c83', 0],
  ['U803', 'Brown Terra PM', 'Sadə', 'Düz rənglər', 'M', '#312923', 0],
  ['U818', 'Dark Brown ST9', 'Sadə', 'Düz rənglər', 'B', '#54382b', 0],
  ['U899', 'Soft Black ST9', 'Sadə', 'Düz rənglər', 'B', '#3c3835', 0],
  ['U8991', 'Solid Soft Black ST9', 'Sadə', 'Düz rənglər', 'B', '#3c3835', 0],
  ['U960', 'Onyx Grey TM', 'Sadə', 'Düz rənglər', 'M', '#696967', 0],
  ['U961', 'Graphite Grey ST7', 'Sadə', 'Düz rənglər', 'B', '#403c39', 0],
  ['U963', 'Diamond Grey ST9', 'Sadə', 'Düz rənglər', 'B', '#4b4b4b', 0],
  ['U9631', 'Solid Diamond Grey ST9', 'Sadə', 'Düz rənglər', 'B', '#4b4b4b', 0],
  ['U968', 'Carbon Grey TM', 'Sadə', 'Düz rənglər', 'M', '#31353a', 0],
  ['U989', 'Black Brown ST9', 'Sadə', 'Düz rənglər', 'B', '#382721', 0],
  ['U998', 'Shadow Black ST38', 'Sadə', 'Düz rənglər', 'B', '#050406', 0],
  ['U999', 'Black TM12', 'Sadə', 'Düz rənglər', 'B', '#050406', 0],
  ['U9991', 'Solid Black PM', 'Sadə', 'Düz rənglər', 'M', '#050406', 0],
  ['U104', 'Alabaster White ST9', 'Sadə', 'Düz rənglər', 'B', '#fef9e4', 0],
  ['U113', 'Cotton Beige ST9', 'Sadə', 'Düz rənglər', 'B', '#feeed2', 0],
  ['U114', 'Brilliant Yellow ST9', 'Sadə', 'Düz rənglər', 'B', '#fcc100', 0],
  ['U115', 'Carat Beige ST9', 'Sadə', 'Düz rənglər', 'B', '#f0e2c7', 0],
  ['U125', 'Sand Yellow ST9', 'Sadə', 'Düz rənglər', 'B', '#e5bf90', 0],
  ['U131', 'Citrus Yellow ST9', 'Sadə', 'Düz rənglər', 'B', '#feed3d', 0],
  ['U156', 'Sand Beige ST9', 'Sadə', 'Düz rənglər', 'B', '#e7d6c2', 0],
  ['U163', 'Curry Yellow ST9', 'Sadə', 'Düz rənglər', 'B', '#e5b13c', 0],
  ['U201', 'Pebble Grey ST9', 'Sadə', 'Düz rənglər', 'B', '#b5ae9f', 0],
  ['U211', 'Almond Beige ST9', 'Sadə', 'Düz rənglər', 'B', '#b6a294', 0],
  ['U216', 'Camè Beige ST9', 'Sadə', 'Düz rənglər', 'B', '#faf2e0', 0],
  ['U220', 'Soft Beige ST9', 'Sadə', 'Düz rənglər', 'B', '#efe5da', 0],
  ['U222', 'Crema Beige ST9', 'Sadə', 'Düz rənglər', 'B', '#fff4dc', 0],
  ['U232', 'Apricot Nude ST9', 'Sadə', 'Düz rənglər', 'B', '#c79a87', 0],
  ['U250', 'Caramel Beige ST9', 'Sadə', 'Düz rənglər', 'B', '#a88b6e', 0],
  ['U321', 'China Red ST9', 'Sadə', 'Düz rənglər', 'B', '#c81619', 0],
  ['U323', 'Chilli Red ST9', 'Sadə', 'Düz rənglər', 'B', '#9e0b1f', 0],
  ['U325', 'Antique Rose ST9', 'Sadə', 'Düz rənglər', 'B', '#c39d96', 0],
  ['U332', 'Orange ST9', 'Sadə', 'Düz rənglər', 'B', '#f1852c', 0],
  ['U335', 'Rusty Red ST9', 'Sadə', 'Düz rənglər', 'B', '#8d5750', 0],
  ['U350', 'Siena Orange ST9', 'Sadə', 'Düz rənglər', 'B', '#d06e00', 0],
  ['U363', 'Flamingo Pink ST9', 'Sadə', 'Düz rənglər', 'B', '#f09fa6', 0],
  ['U420', 'Purple ST9', 'Sadə', 'Düz rənglər', 'B', '#968195', 0],
  ['U500', 'Glacier Blue ST9', 'Sadə', 'Düz rənglər', 'B', '#acd3d1', 0],
  ['U522', 'Horizon Blue ST9', 'Sadə', 'Düz rənglər', 'B', '#a5c1e7', 0],
  ['U540', 'Denim Blue ST9', 'Sadə', 'Düz rənglər', 'B', '#93a6b2', 0],
  ['U608', 'Pistachio Green ST9', 'Sadə', 'Düz rənglər', 'B', '#c8d2c1', 0],
  ['U626', 'Kiwi Green ST9', 'Sadə', 'Düz rənglər', 'B', '#849a4a', 0],
  ['U630', 'Lime Green ST9', 'Sadə', 'Düz rənglər', 'B', '#aaca4b', 0],
  ['U636', 'Fjord Green ST9', 'Sadə', 'Düz rənglər', 'B', '#909e9e', 0],
  ['U638', 'Sage Green ST9', 'Sadə', 'Düz rənglər', 'B', '#c1bba4', 0],
  ['U640', 'Olive Green ST9', 'Sadə', 'Düz rənglər', 'B', '#9b9971', 0],
  ['U669', 'Estate Green TM', 'Sadə', 'Düz rənglər', 'M', '#817f79', 0],
  ['U702', 'Cashmere Grey ST78', 'Sadə', 'Düz rənglər', 'B', '#d8cabd', 0],
  ['U7021', 'Solid Cashmere Grey ST9', 'Sadə', 'Düz rənglər', 'B', '#d8cabd', 0],
  ['U705', 'Angora Grey ST9', 'Sadə', 'Düz rənglər', 'B', '#e4dcd1', 0],
  ['U707', 'Silk Grey ST9', 'Sadə', 'Düz rənglər', 'B', '#e5e1dc', 0],
  ['U708', 'Light Grey PG', 'Sadə', 'Düz rənglər', 'G', '#d4cec9', 0],
  ['U7081', 'Solid Light Grey ST76', 'Sadə', 'Düz rənglər', 'B', '#d4cec9', 0],
  ['U727', 'Stone Grey ST9', 'Sadə', 'Düz rənglər', 'B', '#a69989', 0],
  ['U732', 'Dust Grey PG', 'Sadə', 'Düz rənglər', 'G', '#838683', 0],
  ['U740', 'Dark Taupe TM', 'Sadə', 'Düz rənglər', 'M', '#8f8679', 0],
  ['U750', 'Taupe Grey PM', 'Sadə', 'Düz rənglər', 'M', '#d3caba', 0],
  ['U763', 'Pearl Grey ST76', 'Sadə', 'Düz rənglər', 'B', '#c3c0ba', 0],
  ['U767', 'Cubanit Grey ST9', 'Sadə', 'Düz rənglər', 'B', '#898075', 0],
  ['U775', 'White Grey ST9', 'Sadə', 'Düz rənglər', 'B', '#e9e6db', 0],
  ['U788', 'Arctic Grey ST9', 'Sadə', 'Düz rənglər', 'B', '#9b9592', 0],
  ['U830', 'Caramel Nude ST9', 'Sadə', 'Düz rənglər', 'B', '#c9845d', 0],
  ['H1199', 'Black-Brown Thermo Oak ST12', 'Ağac', 'Ağac dekorları', 'B', '#2d2119', 1],
  ['H1227', 'Brown Abano Ash TM12', 'Ağac', 'Ağac dekorları', 'B', '#43362d', 1],
  ['H1228', 'Anthracite Abano Ash TM12', 'Ağac', 'Ağac dekorları', 'B', '#312a2a', 1],
  ['H1247', 'Graphite Sheffield Acacia ST17', 'Ağac', 'Ağac dekorları', 'B', '#4d3d36', 1],
  ['H1307', 'Brown Warmia Walnut ST19', 'Ağac', 'Ağac dekorları', 'B', '#61402c', 1],
  ['H1313', 'Grey Brown Whiteriver Oak ST10', 'Ağac', 'Ağac dekorları', 'B', '#7d726c', 1],
  ['H1330', 'Vintage Santa Fe Oak ST10', 'Ağac', 'Ağac dekorları', 'B', '#79634d', 1],
  ['H1346', 'Anthracite Sherman Oak ST32', 'Ağac', 'Ağac dekorları', 'B', '#5a4c46', 1],
  ['H1369', 'Marone Casella Oak ST40', 'Ağac', 'Ağac dekorları', 'B', '#4e3d32', 1],
  ['H1379', 'Brown Orleans Oak ST36', 'Ağac', 'Ağac dekorları', 'B', '#7a6859', 1],
  ['H1714', 'Lincoln Walnut ST19', 'Ağac', 'Ağac dekorları', 'B', '#724f33', 1],
  ['H2033', 'Dark Hunton Oak ST10', 'Ağac', 'Ağac dekorları', 'B', '#725134', 1],
  ['H2409', 'Brown Cardiff Oak STG8', 'Ağac', 'Ağac dekorları', 'B', '#473528', 1],
  ['H3003', 'Norwich Oak ST19', 'Ağac', 'Ağac dekorları', 'B', '#64594f', 1],
  ['H3041', 'Natural Eucalyptus TM12', 'Ağac', 'Ağac dekorları', 'B', '#62483a', 1],
  ['H3043', 'Dark Brown Eucalyptus ST12', 'Ağac', 'Ağac dekorları', 'B', '#241814', 1],
  ['H307', 'Brown Warmia Walnut Horizontal STG4', 'Ağac', 'Ağac dekorları', 'B', '#61402e', 1],
  ['H309', 'Brown Tonsberg Oak ST12', 'Ağac', 'Ağac dekorları', 'B', '#70523e', 1],
  ['H3154', 'Dark Brown Charleston Oak ST36', 'Ağac', 'Ağac dekorları', 'B', '#73573e', 1],
  ['H3180', 'Brown Halifax Oak TM12', 'Ağac', 'Ağac dekorları', 'B', '#775d44', 1],
  ['H3190', 'Anthracite Fineline Metallic ST19', 'Ağac', 'Ağac dekorları', 'B', '#403936', 1],
  ['H3198', 'Dark Grey Fineline ST19', 'Ağac', 'Ağac dekorları', 'B', '#625850', 1],
  ['H3325', 'Tobacco Gladstone Oak ST28', 'Ağac', 'Ağac dekorları', 'B', '#615042', 1],
  ['H3342', 'Sepia Gladstone Oak TM28', 'Ağac', 'Ağac dekorları', 'B', '#473e33', 1],
  ['H3406', 'Anthracite Mountain Larch ST38', 'Ağac', 'Ağac dekorları', 'B', '#534b44', 1],
  ['H3702', 'Tobacco Pacific Walnut ST10', 'Ağac', 'Ağac dekorları', 'B', '#614b37', 1],
  ['H3710', 'Natural Carini Walnut ST12', 'Ağac', 'Ağac dekorları', 'B', '#785f48', 1],
  ['H3787', 'Brown Bolivar Wood ST19', 'Ağac', 'Ağac dekorları', 'B', '#6f4e3a', 1],
  ['H7586', 'Tobacco Alba Walnut ST17', 'Ağac', 'Ağac dekorları', 'B', '#64432e', 1],
  ['H011', 'Rustic Nebrodi Spruce STG8', 'Ağac', 'Ağac dekorları', 'B', '#ae916e', 1],
  ['H1113', 'Brown Kansas Oak ST10', 'Ağac', 'Ağac dekorları', 'B', '#a88662', 1],
  ['H1133', 'Natural Hamilton Oak Horizontal ST10', 'Ağac', 'Ağac dekorları', 'B', '#b79368', 1],
  ['H1142', 'Brown Sacramento Oak ST36', 'Ağac', 'Ağac dekorları', 'B', '#bb9a75', 1],
  ['H1143', 'Grey Sacramento Oak ST36', 'Ağac', 'Ağac dekorları', 'B', '#a2907f', 1],
  ['H1145', 'Natural Bardolino Oak ST10', 'Ağac', 'Ağac dekorları', 'B', '#c0a384', 1],
  ['H1176', 'White Halifax Oak ST37', 'Ağac', 'Ağac dekorları', 'B', '#c4b29b', 1],
  ['H1180', 'Natural Halifax Oak ST37', 'Ağac', 'Ağac dekorları', 'B', '#b4946f', 1],
  ['H1181', 'Tobacco Halifax Oak ST37', 'Ağac', 'Ağac dekorları', 'B', '#876c50', 1],
  ['H1204', 'Light Natural Lugano Ash TM22', 'Ağac', 'Ağac dekorları', 'B', '#d8bb9e', 1],
  ['H1223', 'Sevilla Ash ST19', 'Ağac', 'Ağac dekorları', 'B', '#e7dbc9', 1],
  ['H1225', 'Trondheim Ash ST10', 'Ağac', 'Ağac dekorları', 'B', '#eeeae7', 1],
  ['H1242', 'Natural Sheffield Acacia ST10', 'Ağac', 'Ağac dekorları', 'B', '#caa882', 1],
  ['H1250', 'Navarra Ash ST36', 'Ağac', 'Ağac dekorları', 'B', '#d2bca5', 1],
  ['H1277', 'Light Lakeland Acacia ST9', 'Ağac', 'Ağac dekorları', 'B', '#dac3a9', 1],
  ['H1303', 'Brown Belmont Oak ST12', 'Ağac', 'Ağac dekorları', 'B', '#896e54', 1],
  ['H1312', 'Sand Beige Whiteriver Oak ST10', 'Ağac', 'Ağac dekorları', 'B', '#c8b7a2', 1],
  ['H1316', 'Bookmatch Oak ST17', 'Ağac', 'Ağac dekorları', 'B', '#c1986f', 1],
  ['H1318', 'Natural Wild Oak ST10', 'Ağac', 'Ağac dekorları', 'B', '#be976b', 1],
  ['H1344', 'Cognac Brown Sherman Oak ST32', 'Ağac', 'Ağac dekorları', 'B', '#926b41', 1],
  ['H1357', 'Grey Beige Spree Oak ST10', 'Ağac', 'Ağac dekorları', 'B', '#ab9680', 1],
  ['H1362', 'Light Baronia Oak ST12', 'Ağac', 'Ağac dekorları', 'B', '#c3a88e', 1],
  ['H1367', 'Light Natural Casella Oak ST17', 'Ağac', 'Ağac dekorları', 'B', '#ceb18d', 1],
  ['H1377', 'Sand Orleans Oak ST36', 'Ağac', 'Ağac dekorları', 'B', '#b7a088', 1],
  ['H1384', 'White Casella Oak ST17', 'Ağac', 'Ağac dekorları', 'B', '#e2cfbc', 1],
  ['H1385', 'Natural Casella Oak ST40', 'Ağac', 'Ağac dekorları', 'B', '#b58e66', 1],
  ['H1386', 'Brown Casella Oak ST40', 'Ağac', 'Ağac dekorları', 'B', '#8f6b4c', 1],
  ['H1388', 'Sand Casella Oak ST17', 'Ağac', 'Ağac dekorları', 'B', '#d5bca3', 1],
  ['H1399', 'Truffle Brown Denver Oak ST10', 'Ağac', 'Ağac dekorları', 'B', '#99856f', 1],
  ['H1401', 'Cascina Pine ST22', 'Ağac', 'Ağac dekorları', 'B', '#d5cfc3', 1],
  ['H1487', 'Bramberg Pine ST22', 'Ağac', 'Ağac dekorları', 'B', '#b08e6b', 1],
  ['H1636', 'Locarno Cherry ST9', 'Ağac', 'Ağac dekorları', 'B', '#aa7141', 1],
  ['H1708', 'Brighton Chestnut ST17', 'Ağac', 'Ağac dekorları', 'B', '#b08e72', 1],
  ['H1710', 'Sand Kentucky Chestnut ST10', 'Ağac', 'Ağac dekorları', 'B', '#c8b298', 1],
  ['H1715', 'Parona Walnut ST12', 'Ağac', 'Ağac dekorları', 'B', '#c49874', 1],
  ['H1732', 'Sand Birch ST9', 'Ağac', 'Ağac dekorları', 'B', '#e7cfaf', 1],
  ['H180', 'Natural Halifax Oak Horizontal ST86', 'Ağac', 'Ağac dekorları', 'B', '#a88f6e', 1],
  ['H1910', 'Willow Beech ST9', 'Ağac', 'Ağac dekorları', 'B', '#d4a873', 1],
  ['H193', 'Oak Butcherblock ST12', 'Ağac', 'Ağac dekorları', 'B', '#bfaa86', 1],
  ['H197', 'Natural Vintage Wood ST10', 'Ağac', 'Ağac dekorları', 'B', '#9d7b58', 1],
  ['H2032', 'Light Hunton Oak ST10', 'Ağac', 'Ağac dekorları', 'B', '#99774f', 1],
  ['H3012', 'Coco Bolo ST22', 'Ağac', 'Ağac dekorları', 'B', '#caaa7f', 1],
  ['H305', 'Natural Tonsberg Oak ST12', 'Ağac', 'Ağac dekorları', 'B', '#bda58b', 1],
  ['H3131', 'Natural Davos Oak ST12', 'Ağac', 'Ağac dekorları', 'B', '#c4ae89', 1],
  ['H3133', 'Truffle Brown Davos Oak ST12', 'Ağac', 'Ağac dekorları', 'B', '#856c58', 1],
  ['H3146', 'Beige Grey Lorenzo Oak ST19', 'Ağac', 'Ağac dekorları', 'B', '#a99a88', 1],
  ['H3152', 'Bleached Vicenza Oak ST19', 'Ağac', 'Ağac dekorları', 'B', '#e1bc93', 1],
  ['H3156', 'Grey Corbridge Oak ST9', 'Ağac', 'Ağac dekorları', 'B', '#9e8874', 1],
  ['H3157', 'Vicenza Oak ST9', 'Ağac', 'Ağac dekorları', 'B', '#d0b187', 1],
  ['H3158', 'Grey Vicenza Oak ST19', 'Ağac', 'Ağac dekorları', 'B', '#918172', 1],
  ['H3165', 'Light Vicenza Oak ST12', 'Ağac', 'Ağac dekorları', 'B', '#d8c0a6', 1],
  ['H3170', 'Natural Kendal Oak ST12', 'Ağac', 'Ağac dekorları', 'B', '#bba07f', 1],
  ['H3171', 'Oiled Kendal Oak ST12', 'Ağac', 'Ağac dekorları', 'B', '#b49064', 1],
  ['H3176', 'Pewter Halifax Oak ST37', 'Ağac', 'Ağac dekorları', 'B', '#81644a', 1],
  ['H3195', 'White Fineline ST19', 'Ağac', 'Ağac dekorları', 'B', '#ebe9e3', 1],
  ['H3197', 'Medium Grey Fineline ST19', 'Ağac', 'Ağac dekorları', 'B', '#9f968f', 1],
  ['H3303', 'Natural Hamilton Oak ST10', 'Ağac', 'Ağac dekorları', 'B', '#bf9e70', 1],
  ['H3309', 'Sand Gladstone Oak ST28', 'Ağac', 'Ağac dekorları', 'B', '#c6a988', 1],
  ['H3311', 'Bleached Cuneo Oak ST28', 'Ağac', 'Ağac dekorları', 'B', '#d2b291', 1],
  ['H3317', 'Brown Cuneo Oak ST28', 'Ağac', 'Ağac dekorları', 'B', '#ae8b68', 1],
  ['H3322', 'Light Natural Rovato Oak ST17', 'Ağac', 'Ağac dekorları', 'B', '#c0a37e', 1],
  ['H3326', 'Grey-Beige Gladstone Oak ST28', 'Ağac', 'Ağac dekorları', 'B', '#b1997b', 1],
  ['H3331', 'Natural Nebraska Oak ST10', 'Ağac', 'Ağac dekorları', 'B', '#c1a27d', 1],
  ['H3332', 'Grey Nebraska Oak ST10', 'Ağac', 'Ağac dekorları', 'B', '#8c7967', 1],
  ['H3349', 'Kaisersberg Oak ST19', 'Ağac', 'Ağac dekorları', 'B', '#ceb48f', 1],
  ['H3359', 'Light Natural Davenport Oak ST32', 'Ağac', 'Ağac dekorları', 'B', '#c1a17d', 1],
  ['H3368', 'Natural Lancaster Oak ST9', 'Ağac', 'Ağac dekorları', 'B', '#c39960', 1],
  ['H3395', 'Natural Corbridge Oak ST9', 'Ağac', 'Ağac dekorları', 'B', '#bd925f', 1],
  ['H3398', 'Cognac Kendal Oak ST12', 'Ağac', 'Ağac dekorları', 'B', '#91663e', 1],
  ['H3408', 'Thermo Brown Mountain Larch ST38', 'Ağac', 'Ağac dekorları', 'B', '#846146', 1],
  ['H3409', 'Natural Mountain Larch ST38', 'Ağac', 'Ağac dekorları', 'B', '#e4c79c', 1],
  ['H3430', 'White Aland Pine ST22', 'Ağac', 'Ağac dekorları', 'B', '#d1c3b1', 1],
  ['H3433', 'Polar Aland Pine ST22', 'Ağac', 'Ağac dekorları', 'B', '#e6dcca', 1],
  ['H3450', 'White Fleetwood ST22', 'Ağac', 'Ağac dekorları', 'B', '#e2d3bd', 1],
  ['H357', 'Vicenza Oak Horizontal STG4', 'Ağac', 'Ağac dekorları', 'B', '#c8b392', 1],
  ['H358', 'Grey Vicenza Oak Horizontal STG4', 'Ağac', 'Ağac dekorları', 'B', '#948779', 1],
  ['H367', 'Light Natural Casella Oak Horizontal ST71', 'Ağac', 'Ağac dekorları', 'B', '#cfb28c', 1],
  ['H3700', 'Natural Pacific Walnut ST10', 'Ağac', 'Ağac dekorları', 'B', '#b2926e', 1],
  ['H3730', 'Natural Hickory ST10', 'Ağac', 'Ağac dekorları', 'B', '#c39f6e', 1],
  ['H3734', 'Natural Dijon Walnut ST9', 'Ağac', 'Ağac dekorları', 'B', '#8b6039', 1],
  ['H3786', 'Natural Bolivar Wood ST19', 'Ağac', 'Ağac dekorları', 'B', '#9e7c65', 1],
  ['H384', 'White Casella Oak Horizontal ST71', 'Ağac', 'Ağac dekorları', 'B', '#e2cfbb', 1],
  ['H3840', 'Natural Mandal Maple ST9', 'Ağac', 'Ağac dekorları', 'B', '#ddbf97', 1],
  ['H385', 'Natural Casella Oak Horizontal ST71', 'Ağac', 'Ağac dekorları', 'B', '#b58e66', 1],
  ['H386', 'Brown Casella Oak Horizontal ST71', 'Ağac', 'Ağac dekorları', 'B', '#866c4f', 1],
  ['H3860', 'Champagne Hard Maple ST9', 'Ağac', 'Ağac dekorları', 'B', '#e1cfba', 1],
  ['H433', 'Polar Aland Pine Horizontal ST86', 'Ağac', 'Ağac dekorları', 'B', '#e8dfcc', 1],
  ['H7604', 'Natural Dimaro Walnut ST17', 'Ağac', 'Ağac dekorları', 'B', '#a68b74', 1],
  ['H8913', 'Three Layer Mountain Larch ST10', 'Ağac', 'Ağac dekorları', 'B', '#f2efeb', 1],
  ['F032', 'Grey Cascia Granite ST78', 'Fantaziya', 'Daş, beton, metal, parça', 'B', '#6f6b65', 1],
  ['F121', 'Anthracite Metal Rock ST87', 'Fantaziya', 'Daş, beton, metal, parça', 'B', '#5b5750', 1],
  ['F128', 'Black Ambiance Granite PA', 'Fantaziya', 'Daş, beton, metal, parça', 'B', '#474644', 1],
  ['F187', 'Dark Grey Chicago Concrete ST9', 'Fantaziya', 'Daş, beton, metal, parça', 'B', '#5f5447', 1],
  ['F199', 'Black Ambiance Marble PA', 'Fantaziya', 'Daş, beton, metal, parça', 'B', '#2f2b2a', 1],
  ['F205', 'Anthracite Pietra Grigia ST9', 'Fantaziya', 'Daş, beton, metal, parça', 'B', '#655e55', 1],
  ['F206', 'Black Pietra Grigia ST9', 'Fantaziya', 'Daş, beton, metal, parça', 'B', '#322e2e', 1],
  ['F208', 'Grey Pietra Fanano ST75', 'Fantaziya', 'Daş, beton, metal, parça', 'B', '#7e7a77', 1],
  ['F227', 'Grey Titanite ST78', 'Fantaziya', 'Daş, beton, metal, parça', 'B', '#61564c', 1],
  ['F228', 'Anthracite Titanite ST87', 'Fantaziya', 'Daş, beton, metal, parça', 'B', '#3a322d', 1],
  ['F235', 'Scivaro Slate ST76', 'Fantaziya', 'Daş, beton, metal, parça', 'B', '#454243', 1],
  ['F237', 'Cupria Slate ST76', 'Fantaziya', 'Daş, beton, metal, parça', 'B', '#302a27', 1],
  ['F244', 'Anthracite Candela Marble ST76', 'Fantaziya', 'Daş, beton, metal, parça', 'B', '#5a5858', 1],
  ['F247', 'Anthracite Mountain Basalt ST76', 'Fantaziya', 'Daş, beton, metal, parça', 'B', '#2e2a28', 1],
  ['F251', 'Taupe Gavi Stone ST9', 'Fantaziya', 'Daş, beton, metal, parça', 'B', '#7d7669', 1],
  ['F267', 'Lava Grey Bellisara Stone ST76', 'Fantaziya', 'Daş, beton, metal, parça', 'B', '#6e6258', 1],
  ['F275', 'Dark Concrete ST9', 'Fantaziya', 'Daş, beton, metal, parça', 'B', '#5f5954', 1],
  ['F302', 'Ferro Bronze ST87', 'Fantaziya', 'Daş, beton, metal, parça', 'B', '#6e5748', 1],
  ['F311', 'Ceramic Anthracite ST87', 'Fantaziya', 'Daş, beton, metal, parça', 'B', '#39332d', 1],
  ['F352', 'Terra Basaltino ST76', 'Fantaziya', 'Daş, beton, metal, parça', 'B', '#6b6357', 1],
  ['F434', 'Cubanite Steelbrush ST20', 'Fantaziya', 'Daş, beton, metal, parça', 'B', '#675b53', 1],
  ['F528', 'Bronze Brushed Metal ST20', 'Fantaziya', 'Daş, beton, metal, parça', 'B', '#6b503c', 1],
  ['F620', 'Anthracite Steel Grey ST87', 'Fantaziya', 'Daş, beton, metal, parça', 'B', '#686461', 1],
  ['F635', 'Anthracite Canvas ST76', 'Fantaziya', 'Daş, beton, metal, parça', 'B', '#6b6764', 1],
  ['F021', 'Grey Triestino Terrazzo ST75', 'Fantaziya', 'Daş, beton, metal, parça', 'B', '#99968e', 1],
  ['F030', 'Margalida Travertine ST75', 'Fantaziya', 'Daş, beton, metal, parça', 'B', '#e4cfb6', 1],
  ['F031', 'Light Grey Cascia Granite ST78', 'Fantaziya', 'Daş, beton, metal, parça', 'B', '#c4c0bc', 1],
  ['F037', 'Taormina Travertine ST76', 'Fantaziya', 'Daş, beton, metal, parça', 'B', '#dcc9b6', 1],
  ['F052', 'Calais Travertine ST75', 'Fantaziya', 'Daş, beton, metal, parça', 'B', '#c2b8b0', 1],
  ['F093', 'Grey Cipollino Marble ST7', 'Fantaziya', 'Daş, beton, metal, parça', 'B', '#938d86', 1],
  ['F095', 'Grey Siena Marble ST87', 'Fantaziya', 'Daş, beton, metal, parça', 'B', '#958c83', 1],
  ['F108', 'San Luca Marble ST9', 'Fantaziya', 'Daş, beton, metal, parça', 'B', '#e0d6c2', 1],
  ['F129', 'Beige Ambiance Granite PA', 'Fantaziya', 'Daş, beton, metal, parça', 'B', '#ded3c1', 1],
  ['F186', 'Light Grey Chicago Concrete ST9', 'Fantaziya', 'Daş, beton, metal, parça', 'B', '#9a9693', 1],
  ['F1861', 'Solid Light Grey Chicago Concrete ST9', 'Fantaziya', 'Daş, beton, metal, parça', 'B', '#9a9693', 1],
  ['F221', 'Cream Tessina Ceramic ST87', 'Fantaziya', 'Daş, beton, metal, parça', 'B', '#bcb4a2', 1],
  ['F226', 'Sand Beige Titanite ST87', 'Fantaziya', 'Daş, beton, metal, parça', 'B', '#8a735e', 1],
  ['F229', 'Cremona Marble ST75', 'Fantaziya', 'Daş, beton, metal, parça', 'B', '#ebe5dc', 1],
  ['F230', 'Light Grey Pietra Fanano ST75', 'Fantaziya', 'Daş, beton, metal, parça', 'B', '#bcb5aa', 1],
  ['F234', 'Light Grey Scivaro Slate ST76', 'Fantaziya', 'Daş, beton, metal, parça', 'B', '#b1adaa', 1],
  ['F243', 'Light Grey Candela Marble ST76', 'Fantaziya', 'Daş, beton, metal, parça', 'B', '#a8a4a0', 1],
  ['F323', 'Cobra Bronze ST20', 'Fantaziya', 'Daş, beton, metal, parça', 'B', '#886c54', 1],
  ['F416', 'Beige Textile ST10', 'Fantaziya', 'Daş, beton, metal, parça', 'B', '#d0c2a9', 1],
  ['F417', 'Grey Textile ST10', 'Fantaziya', 'Daş, beton, metal, parça', 'B', '#c5bcaf', 1],
  ['F422', 'White Linen ST10', 'Fantaziya', 'Daş, beton, metal, parça', 'B', '#f1f3e9', 1],
  ['F424', 'Brown Linen ST10', 'Fantaziya', 'Daş, beton, metal, parça', 'B', '#918879', 1],
  ['F433', 'Anthracite Linen ST10', 'Fantaziya', 'Daş, beton, metal, parça', 'B', '#807a74', 1],
  ['F500', 'Metallic Inox ST20', 'Fantaziya', 'Daş, beton, metal, parça', 'B', '#8b837f', 1],
  ['F502', 'Finely Brushed Aluminium ST7', 'Fantaziya', 'Daş, beton, metal, parça', 'B', '#928f87', 1],
  ['F527', 'Golden Brushed Metal ST20', 'Fantaziya', 'Daş, beton, metal, parça', 'B', '#c39f6d', 1],
  ['F579', 'Champagne Crossed Metal ST20', 'Fantaziya', 'Daş, beton, metal, parça', 'B', '#9e8c7b', 1],
  ['F634', 'Grey Canvas ST76', 'Fantaziya', 'Daş, beton, metal, parça', 'B', '#98928d', 1],
  ['F637', 'White Chromix ST10', 'Fantaziya', 'Daş, beton, metal, parça', 'B', '#e0d8c5', 1],
  ['F638', 'Chromix Silver ST10', 'Fantaziya', 'Daş, beton, metal, parça', 'B', '#a19a91', 1],
  ['F661', 'Sand Beige Calcit Stone ST76', 'Fantaziya', 'Daş, beton, metal, parça', 'B', '#d7c5b5', 1],
  ['F662', 'Pebble Grey Calcit Stone ST76', 'Fantaziya', 'Daş, beton, metal, parça', 'B', '#b2a49a', 1],
  ['F675', 'Light Grey Calvia Stone ST75', 'Fantaziya', 'Daş, beton, metal, parça', 'B', '#d8d2ca', 1],
  ['F676', 'Sand Grey Calvia Stone ST75', 'Fantaziya', 'Daş, beton, metal, parça', 'B', '#d5cabe', 1],
  ['F685', 'Acapulco ST10', 'Fantaziya', 'Daş, beton, metal, parça', 'B', '#baa485', 1],
  ['F765', 'Brushed Silvergrey ST20', 'Fantaziya', 'Daş, beton, metal, parça', 'B', '#a6a59e', 1],
  ['F800', 'Crystal Marble ST9', 'Fantaziya', 'Daş, beton, metal, parça', 'B', '#eeeae4', 1],
  ['F8001', 'Solid Crystal Marble ST9', 'Fantaziya', 'Daş, beton, metal, parça', 'B', '#eeeae4', 1],
  ['F812', 'White Levanto Marble ST9', 'Fantaziya', 'Daş, beton, metal, parça', 'B', '#ebeae5', 1],
  ['F836', 'White Formello Marble ST75', 'Fantaziya', 'Daş, beton, metal, parça', 'B', '#c8c1bc', 1]];
const KAST_DECORS = catOf('kast', 'Kastamonu', 'kast', 2800, 2100, KAST_ROWS, [300, 130, 'jpg', 3.5]), KEVO_DECORS = catOf('kevo', 'Kastamonu Evogloss', 'kast', 2800, 1220, KEVO_ROWS, [300, 130, 'jpg', 3.5]),
  EGG_DECORS = catOf('egg', 'Egger', 'egger', 2800, 2070, EGG_ROWS, [EGG_TM, EGG_TM * 9 / 16, 'webp']);
const DECOR_CATS = [{ id: 'std', name: 'Əsas dekorlar', list: LDSP_DECORS }, { id: 'emba', name: 'Embapanel', list: EMBA_DECORS, site: 'embapanel.az', note: 'list 2440×1830, qalınlıq 8 / 16 / 18 / 25 mm' },
  { id: 'kast', name: 'Kastamonu sunta', list: KAST_DECORS, site: 'kastamonuentegre.com', note: 'Vision — laminasiya olunmuş yonqar lövhə (sunta), list 2800×2100, qalınlıq 8–25 mm' },
  { id: 'kevo', name: 'Kastamonu panel', list: KEVO_DECORS, site: 'kastamonuentegre.com', note: 'Evogloss — parlaq (high gloss) və soft touch (mat) fasad panelləri, list 2800×1220, qalınlıq 8–18 mm' },
  { id: 'egg', name: 'Egger sunta', list: EGG_DECORS, site: 'egger.com', note: 'Decorative Collection — Eurodekor laminasiya olunmuş yonqar lövhə, list 2800×2070, qalınlıq 8–38 mm; addakı ST9, PM, TM — səth teksturası' }];
const ALL_DECORS = DECOR_CATS.reduce((a, c) => c.id === 'std' ? a : a.concat(c.list), LDSP_DECORS.slice());
const decorById = id => ALL_DECORS.find(d => d.id === id) || null;
const isMdf = M => !!M && /^mdf/.test(M.id || '');
function ensureDecor(S, id) { if ((S.materials || []).some(m => m.id === id)) return false; const d = ALL_DECORS.concat(MDF_FACADES).find(m => m.id === id); if (!d) return false; S.materials.push(clone(d)); return true; }
const METAL_WALLS = [0.8, 1, 1.2, 1.5, 2, 2.5, 3];
const isTubeM = m => !!m && !m.rod && !m.strip;
// divar qalınlığı: 0 / boş = profilin standartı; boru içi boş qalmalıdır
const metalWall = (id, ws) => { const m = METAL_BY[id] || METAL[0]; if (!isTubeM(m)) return m.s; const v = parseFloat(ws); const mx = METAL_WALLS.filter(w => w <= Math.min(m.a, m.b) / 6.5).pop() || METAL_WALLS[0]; return v > 0 ? Math.min(v, mx) : m.s; };
const kgRaw = (m, s) => (2 * (m.a + m.b) - 4 * s) * s * 0.00785;
const metalKg = (id, ws) => { const m = METAL_BY[id] || METAL[0]; if (!isTubeM(m)) return m.kg; return Math.round(m.kg * kgRaw(m, metalWall(id, ws)) / kgRaw(m, m.s) * 1000) / 1000; };
const metalName = (id, ws) => { const m = METAL_BY[id] || METAL[0]; return m.rod ? 'Katanka ' + m.id : m.strip ? 'Zolaq ' + m.id : 'Profil ' + m.id + '×' + metalWall(id, ws); };
// əyilmiş tək parça kimi hesablanan naxışlar (halqa, tağ, kapsul) və yalnız generatorun işlətdiyi naxışlar
const BENT_PAT = { ring: 1, arch: 2, cap: 1 }, GEN_PAT = ['ring', 'arch', 'cap', 'grill', 'frame'];
const BRACE_PAT = { hex: 'Altıbucaq (pətək)', x: 'X (çarpaz)', xcut: 'Kəsik X (bir qolu yox)', half: 'Yarım X (bir diaqonal)', vert: 'Düz — şaquli', horz: 'Düz — üfüqi', none: 'Yoxdur' };
// bərkitmə xətləri: w × h düzbucaqlıda (mərkəzə görə) seqmentlər
// bərkitmə xətlərini uzunluğa görə qrupla: [[uzunluq, say], ...] (kəsik X-də xətlər fərqli uzunluqdadır)
function barSegs(bars) { const o = []; bars.forEach(q => { const l = Math.hypot(q[2] - q[0], q[3] - q[1]), e = o.find(s2 => Math.abs(s2[0] - l) < 0.5); if (e) e[1]++; else o.push([l, 1]); }); return o; }
function braceBars(pat, w, h, nb, flip) {
  const W2 = w / 2, H2 = h / 2, n = Math.max(1, nb || 1), B = [];
  if (pat === 'half') B.push(flip ? [-W2, H2, W2, -H2] : [-W2, -H2, W2, H2]);
  // kəsik X: bütöv bir diaqonal + o birinin yarısı (mərkəzə qədər) — yuxarı küncün biri boş qalır
  else if (pat === 'xcut') B.push(flip ? [-W2, -H2, W2, H2] : [-W2, H2, W2, -H2], flip ? [W2, -H2, 0, 0] : [-W2, -H2, 0, 0]);
  else if (pat === 'vert') for (let i = 1; i <= n; i++) { const u = -W2 + w * i / (n + 1); B.push([u, -H2, u, H2]); }
  else if (pat === 'horz') for (let i = 1; i <= n; i++) { const v = -H2 + h * i / (n + 1); B.push([-W2, v, W2, v]); }
  // halqa (dairə / oval): ellipsin 24 hissəli çoxbucağı — əyilmiş tək parça kimi hesablanır
  else if (pat === 'ring') { const N = 24; for (let i = 0; i < N; i++) { const a1 = 2 * Math.PI * i / N, a2 = 2 * Math.PI * (i + 1) / N; B.push([W2 * Math.cos(a1), H2 * Math.sin(a1), W2 * Math.cos(a2), H2 * Math.sin(a2)]); } }
  // tağ: aşağı iki ucdan (dirəklərin başı) yuxarı qövs — yarım ellips
  else if (pat === 'arch') { const N = 16; for (let i = 0; i < N; i++) { const a1 = Math.PI * i / N, a2 = Math.PI * (i + 1) / N; B.push([-W2 * Math.cos(a1), -H2 + h * Math.sin(a1), -W2 * Math.cos(a2), -H2 + h * Math.sin(a2)]); } }
  // kapsul: dar tərəfi tam yumru düzbucaqlı (əyilmiş tək boru)
  else if (pat === 'cap') { const r = Math.min(W2, H2), cx = W2 - r, cy = H2 - r, pts = [], N = 10;
    [[cx, cy, 0], [-cx, cy, 1], [-cx, -cy, 2], [cx, -cy, 3]].forEach(([ox, oy, q]) => { for (let i = 0; i <= N; i++) { const a = Math.PI / 2 * (q + i / N); pts.push([ox + r * Math.cos(a), oy + r * Math.sin(a)]); } });
    pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; if (Math.hypot(q[0] - p[0], q[1] - p[1]) > 0.5) B.push([p[0], p[1], q[0], q[1]]); }); }
  // barmaqlıq: kapsulun içində şaquli çubuqlar — uclar yumru hissəyə qədər
  else if (pat === 'grill') { const r = Math.min(W2, H2); for (let i = 1; i <= n; i++) { const u = -W2 + w * i / (n + 1), du = Math.abs(u) - (W2 - r), dy = du > 0 && W2 <= H2 ? r - Math.sqrt(Math.max(0, r * r - du * du)) : 0; B.push([u, -H2 + dy, u, H2 - dy]); } }
  // çərçivə: düzbucaqlı (dekor)
  else if (pat === 'frame') B.push([-W2, -H2, W2, -H2], [W2, -H2, W2, H2], [W2, H2, -W2, H2], [-W2, H2, -W2, -H2]);
  else if (pat === 'hex') B.push([-W2, 0, -W2 / 2, H2], [W2 / 2, H2, W2, 0], [W2, 0, W2 / 2, -H2], [-W2 / 2, -H2, -W2, 0]);
  else B.push([-W2, -H2, W2, H2], [-W2, H2, W2, -H2]);
  return B;
}
const dec1 = v => String(Math.round(v * 10) / 10).replace('.', ',');
// Metal borularının 6 m-lik (S.metal.stock) uzunluqlara bölünməsi: ən uzundan başlayaraq ilk uyğun boruya (FFD), mişar kəsimi (kerf) nəzərə alınır.
// Borudan uzun detal hissələrə bölünür (qaynaqla birləşir).
function metalNest(cut, S) {
  const M = (S && S.metal) || { stock: 6000, kerf: 3 }, L = M.stock, kf = M.kerf, groups = {};
  (cut.metal || []).forEach(m => { const k = m.prof + '|' + (m.ws || 0), g = groups[k] || (groups[k] = { prof: m.prof, ws: m.ws || 0, pieces: [], joints: 0 });
    for (let i = 0; i < m.qty; i++) { let len = m.len; while (len > L) { g.pieces.push({ len: L, no: m.no, part: true }); len -= L; g.joints++; } if (len > 0) g.pieces.push({ len, no: m.no, part: g.joints > 0 && len < m.len }); } });
  return Object.values(groups).map(g => {
    // hər boru üçün qalan detallardan ən dolu dəsti seç (alt-cəm DP, 1 mm addım): ən uzun detal həmişə daxil edilir
    const bars = [], rest = g.pieces.slice().sort((a, b) => b.len - a.len), C = Math.round(L + kf);
    while (rest.length) { const first = rest.shift(), cap = C - Math.round(first.len + kf), from = new Int32Array(cap + 1).fill(-2), item = new Int32Array(cap + 1).fill(-1); from[0] = -1;
      if (cap > 0) rest.forEach((pc, i) => { const w = Math.round(pc.len + kf); if (w > cap) return; for (let c2 = cap; c2 >= w; c2--) if (from[c2] === -2 && from[c2 - w] !== -2) { from[c2] = c2 - w; item[c2] = i; } });
      let best = 0; for (let c2 = Math.max(0, cap); c2 >= 0; c2--) if (from[c2] !== -2) { best = c2; break; }
      const pick = []; for (let c2 = best; c2 > 0; c2 = from[c2]) pick.push(item[c2]);
      const pcs = [first].concat(pick.map(i => rest[i])); pick.sort((a, b) => b - a).forEach(i => rest.splice(i, 1));
      const used = pcs.reduce((a2, pc) => a2 + pc.len, 0) + kf * (pcs.length - 1); bars.push({ pieces: pcs, free: Math.max(0, L - used) }); }
    const total = g.pieces.reduce((a, pc) => a + pc.len, 0), kgM = metalKg(g.prof, g.ws);
    return { prof: g.prof, ws: g.ws, name: metalName(g.prof, g.ws), stock: L, bars: bars.map(b => ({ pieces: b.pieces, used: L - b.free, waste: b.free })), nBars: bars.length, total, joints: g.joints, kg: Math.round(total / 1000 * kgM * 10) / 10, kgBought: Math.round(bars.length * L / 1000 * kgM * 10) / 10, util: bars.length ? total / (bars.length * L) : 0 };
  }).sort((a, b) => (a.prof > b.prof ? 1 : -1));
}
const metalPrice = (S, id, ws) => { const m = METAL_BY[id] || METAL[0], v = S.metalPrices && parseFloat(S.metalPrices[String(id).replace('x', '_')]), base = v >= 0 ? v : m.price; return isTubeM(m) ? Math.round(base * metalKg(id, ws) / m.kg * 100) / 100 : base; };
const FREE_ORIENT = { flat: 'Üfüqi', front: 'Şaquli — öndən', side: 'Şaquli — yandan' };
// rəfin altındakı çərçivə: ön / arxa / orta / yanlar — hər biri ayrıca (köhnə fmode-dan çevrilir)
function loftFrame(g) { if (g.fix === 'direct') return { f: false, b: false, m: false, s: false }; const f = isObj(g.fr) ? g.fr : null; if (f) return { f: !!f.f, b: !!f.b, m: !!f.m, s: !!f.s }; return g.fmode === 'sides' ? { f: false, b: false, m: false, s: true } : g.fmode === 'none' ? { f: false, b: false, m: false, s: false } : { f: true, b: true, m: false, s: true }; }
// 3D-də toxunulan yer → loft üzündə nöqtə (nümunənin öz koordinatında): dirək iki üzə aiddir, profil bir üzə
function loftPoint(cab, b, pt, part) {
  const g = cab && cab.gen; if (!g || g.t !== 'loft' || g.v === 'wall') return { err: 'Bu yalnız metal stelaj üçündür' };
  const posts = b.parts.filter(p => p.metal && p.metal.axis === 'y' && /^Dirək \d+$/.test(p.name)); if (posts.length < 4) return { err: 'Dirəklər tapılmadı' };
  const pr = METAL_BY[g.prof] || METAL[0], a = pr.a, bb = pr.b, W = g.W, D = g.D, H = g.H;
  const offX = Math.min(...posts.map(p => p.box.x)), offZ = Math.min(...posts.map(p => p.box.z)), offY = Math.min(...posts.map(p => p.box.y));
  const gx = pt.x - offX, gz = pt.z - offZ; let y = Math.max(0, Math.min(H, pt.y - offY));
  const px = [a / 2, W - a / 2], pz = [bb / 2, D - bb / 2], snapU = (u, arr) => arr.reduce((r, q) => Math.abs(q - u) <= 30 ? q : r, u);
  const fb = (METAL_BY[g.fprof] || pr).b, lv = [0].concat(b.parts.filter(p => /^(Rəf|Üst səth)$/.test(p.name) && p.box).map(p => p.box.y - offY - fb / 2));
  y = lv.reduce((r, q) => Math.abs(q - y) <= 30 ? q : r, y); y = Math.round(y);
  if (!part || !part.metal) return { err: 'Metal hissəyə toxunun — dirək, profil və ya bərkitmə' };
  let faces;
  if (part.metal.axis === 'y' && !part.metal.brace) { const i = gx < W / 2 ? 0 : 1, j = gz < D / 2 ? 0 : 1; faces = [{ f: j ? 'front' : 'back', u: px[i] }, { f: i ? 'right' : 'left', u: pz[j] }]; }
  else if (part.metal.brace ? part.free.plane === 'xy' : part.metal.axis === 'x') faces = [{ f: gz < D / 2 ? 'back' : 'front', u: Math.round(snapU(Math.max(px[0], Math.min(px[1], gx)), px)) }];
  else faces = [{ f: gx < W / 2 ? 'left' : 'right', u: Math.round(snapU(Math.max(pz[0], Math.min(pz[1], gz)), pz)) }];
  return { faces, y, at: { x: (faces.length === 2 ? px[gx < W / 2 ? 0 : 1] : faces[0].f === 'left' ? px[0] : faces[0].f === 'right' ? px[1] : Math.max(px[0], Math.min(px[1], gx))) + offX, y: y + offY, z: (faces.length === 2 ? pz[gz < D / 2 ? 0 : 1] : faces[0].f === 'back' ? pz[0] : faces[0].f === 'front' ? pz[1] : Math.max(pz[0], Math.min(pz[1], gz))) + offZ } };
}
function loftBrace2(P1, P2) {
  const common = P1.faces.filter(f1 => P2.faces.some(f2 => f2.f === f1.f));
  if (!common.length) return { err: 'Nöqtələr eyni üzdə deyil (çarpaz) — arxa, ön və ya eyni yandakı iki yeri seçin' };
  if (common.length === 2) return { err: 'İki nöqtə eyni dirəkdədir — bərkitmə dirəyin özü olardı' };
  const f = common[0].f, u1 = P1.faces.find(x => x.f === f).u, u2 = P2.faces.find(x => x.f === f).u;
  if (Math.abs(u1 - u2) < 20 && Math.abs(P1.y - P2.y) < 20) return { err: 'İki nöqtə eyni yerdədir' };
  return { q: { f, u1, y1: P1.y, u2, y2: P2.y, p: 'half' } };
}
// loft: 3D-də seçmək üçün nöqtələr (dirək × səviyyə) və iki nöqtədən bərkitmə
function loftNodes(cab, b) {
  const g = cab && cab.gen; if (!g || g.t !== 'loft' || g.v === 'wall') return [];
  const posts = b.parts.filter(p => p.metal && p.metal.axis === 'y' && /^Dirək \d+$/.test(p.name)); if (posts.length < 4) return [];
  const cx = p => p.box.x + p.box.sx / 2, cz = p => p.box.z + p.box.sz / 2, mxX = (Math.min(...posts.map(cx)) + Math.max(...posts.map(cx))) / 2, mzZ = (Math.min(...posts.map(cz)) + Math.max(...posts.map(cz))) / 2;
  const fb = (METAL_BY[g.fprof] || METAL[0]).b, ys = [posts[0].box.y].concat(b.parts.filter(p => /^(Rəf|Üst səth)$/.test(p.name) && p.box).map(p => p.box.y - fb / 2).sort((u, v) => u - v));
  const out = []; posts.forEach(p => ys.forEach((y, k) => out.push({ i: cx(p) < mxX ? 0 : 1, j: cz(p) < mzZ ? 0 : 1, k, x: cx(p), y: k ? y : p.box.y, z: cz(p) }))); return out;
}
function loftBrace(n1, n2) {
  if (n1.i === n2.i && n1.j === n2.j) return { err: 'İki nöqtə eyni dirəkdədir — başqa dirəkdə nöqtə seçin' };
  let f, u1, u2; if (n1.j === n2.j) { f = n1.j ? 'front' : 'back'; u1 = n1.i; u2 = n2.i; } else if (n1.i === n2.i) { f = n1.i ? 'right' : 'left'; u1 = n1.j; u2 = n2.j; } else return { err: 'Nöqtələr eyni üzdə deyil (çarpaz) — arxa, ön və ya yan üzdəki iki dirəyi seçin' };
  return { q: { f, a: n1.k, b: n2.k, ua: u1, ub: u2, p: 'half' } };
}
/* TV divar kompozisiyası: reyka panel + TV arxa paneli (LED) + asma tumba + işıqlı vitrin + qapılı penal — hamısı ölçüyə görə yenidən qurulur */
// penalın altında siyirmələr — bütün modullarda eyni seçim: pdn (0 — yoxdur, standart) × pdh hündürlük; üstündə ara panel.
// qaytarır: siyirmələrin üst sərhədi (qapı və rəflər buradan yuxarı başlayır)
const PEN_DRN = [[0, 'Yoxdur (standart)'], [1, '1'], [2, '2'], [3, '3'], [4, '4']];
function penDrNorm(g0, o) { const q = k => isObj(g0) ? g0[k] : undefined;
  o.pdn = clamp(int(q('pdn') || 0), 0, 4); o.pdh = clamp(num(q('pdh'), 200), 120, 450); return o; }
// o: pre, cx/iw (qutunun ortası və içəri eni), fcx/fw (fasad), ya (penalın altı = fasadın başı), top (penalın üstü), n, dh, d (dərinlik), zf, t, mat
function penalDrw(A, o) {
  const t = o.t || 18, r1 = v => Math.round(v * 10) / 10, n = Math.min(o.n | 0, Math.max(0, Math.floor((o.top - o.ya - 350) / o.dh)));
  if (!n) return o.ya;
  const d = o.d, sl = Math.max(250, Math.min(550, Math.floor((d - 30) / 50) * 50)), bw = o.iw - 26, bx = o.cx, z0 = d - sl, z1 = d, yS = o.ya + n * o.dh;
  for (let j = 0; j < n; j++) { const a0 = o.ya + j * o.dh, a1 = a0 + o.dh, nm = o.pre + ': siyirmə' + (n > 1 ? ' ' + (n - j) : ''), by = Math.round(a0 + (j ? 20 : t + 12)), bh = clamp(Math.round((a1 - by - 35) / 10) * 10, 50, 250);
    [bx - bw / 2 + t / 2, bx + bw / 2 - t / 2].forEach(xx => A({ name: nm + ': qutu yanı', shape: 'rect', w: sl, h: bh, orient: 'side', x: r1(xx), y: by, z: (z0 + z1) / 2, edge: 0.4 }));
    A({ name: nm + ': qutu önü', shape: 'rect', w: Math.round(bw - 2 * t), h: bh, orient: 'front', x: r1(bx), y: by, z: z1 - t / 2, edge: 0.4 });
    A({ name: nm + ': qutu arxası', shape: 'rect', w: Math.round(bw - 2 * t), h: bh, orient: 'front', x: r1(bx), y: by, z: z0 + t / 2, edge: 0.4 });
    A({ name: nm + ': qutu dibi', shape: 'rect', w: Math.round(bw - 2), h: sl - 2, mat: 'back', x: r1(bx), y: by - 4, z: (z0 + z1) / 2, edge: 0 });
    A({ name: nm, shape: 'rect', w: Math.round(o.fw), h: Math.round(o.dh - 3), orient: 'front', mat: o.mat || 'facade', x: r1(o.fcx), y: r1(a0 + 1.5), z: o.zf, fac: true, hw: 'drawer', sl }); }
  A({ name: o.pre + ' ara panel (siyirmələrin üstü)', shape: 'rect', w: Math.round(o.iw), h: d, x: r1(bx), y: Math.round(yS - t), z: d / 2 });
  return yS;
}
const TVM_DEF = { sw: 600, rw: 40, rg: 20, tl: 2600, th: 400, ty: 150, nd: 4, ph: 1200, py: 720, vw: 350, cw: 350, kd: 400, bph: 80, bpy: 0, ns: 5, nc: 4, side: 'R', led: true, slat: true, panel: true, vit: true, col: true, share: false, wmat: 'ldsp-artisan', vmat: 'ldsp-black', back: true, bmat: 'ldsp-black', ra: 'c' };
function tvMediaNorm(g0, S) {
  const okM = id => typeof id === 'string' && (!S || S.materials.some(m => m.id === id)), b = (k) => g0[k] === undefined ? TVM_DEF[k] : !!(+g0[k] || g0[k] === true);
  const o = { H: clamp(num(g0.H, 2700), 1500, 3200), sw: clamp(num(g0.sw, TVM_DEF.sw), 200, 1500), rw: clamp(num(g0.rw, TVM_DEF.rw), 20, 120), rg: clamp(num(g0.rg, TVM_DEF.rg), 5, 100),
    tl: clamp(num(g0.tl, TVM_DEF.tl), 600, 6000), th: clamp(num(g0.th, TVM_DEF.th), 200, 800), ty: clamp(num(g0.ty, TVM_DEF.ty), 0, 1200), nd: clamp(int(g0.nd || TVM_DEF.nd), 1, 6),
    ph: clamp(num(g0.ph, TVM_DEF.ph), 300, 2400), py: clamp(num(g0.py, TVM_DEF.py), 0, 2500), vw: clamp(num(g0.vw, TVM_DEF.vw), 200, 1200), cw: clamp(num(g0.cw, TVM_DEF.cw), 200, 1200),
    kd: clamp(num(g0.kd, TVM_DEF.kd), 150, 700), bph: g0.bph === undefined ? TVM_DEF.bph : clamp(num(g0.bph), 0, 300), bpy: clamp(num(g0.bpy), 0, 3000), ns: clamp(int(g0.ns === undefined ? TVM_DEF.ns : g0.ns), 0, 10), nc: clamp(int(g0.nc === undefined ? TVM_DEF.nc : g0.nc), 0, 10), side: g0.side === 'L' ? 'L' : 'R',
    led: b('led'), slat: b('slat'), panel: b('panel'), vit: b('vit'), col: b('col'), share: b('share'), ctop: ['in', 'over', 'shIn', 'shOver'].includes(g0.ctop) ? g0.ctop : 'in', cbot: ['in', 'under', 'shIn', 'shUnder'].includes(g0.cbot) ? g0.cbot : 'in', wmat: okM(g0.wmat) ? g0.wmat : TVM_DEF.wmat, vmat: okM(g0.vmat) ? g0.vmat : TVM_DEF.vmat };
  o.dr = tvDoorsNorm(g0.dr, o); penDrNorm(g0, o);
  return Object.assign(o, slatNorm(g0, S));
}
// zonaların eni: reyka | TV zonası | vitrin | penal — TV zonası ümumi endən qalan yerdir
function tvMediaZones(g) {
  const sw = g.slat ? g.sw : 0, vw = g.vit ? g.vw : 0, cw = g.col ? g.cw : 0, pw = Math.max(600, g.W - sw - vw - cw);
  return { sw, pw, vw, cw, W: sw + pw + vw + cw };
}
function tvMediaPanels(g, F) {
  const t = 18, H = g.H, D = g.D, Z = tvMediaZones(g), { sw, pw, vw, cw } = Z, W = Z.W, wm = g.wmat || 'body', vm = g.vmat || 'body', out = [], A = o => out.push(o);
  const xT = sw + pw, kd = Math.min(g.kd, 700), dr = isObj(g.dr) ? g.dr : {};
  // 1) reyka panel: arxalıq + şaquli reykalar (ara boşluqlu)
  if (g.slat) slatPanels(g, 0, sw, H, A);
  // 2) TV arxa paneli: divardan dayaqlar üstündə, arxadan LED işıq
  if (g.panel) {
    const w = Math.max(300, pw - 100), ph = Math.min(g.ph, H - 50), py = Math.min(g.py, H - ph);
    A({ name: 'TV dayağı (üst)', shape: 'rect', w: Math.max(200, w - 300), h: 100, orient: 'front', x: sw + w / 2, y: py + ph - 250, z: t / 2, edge: 0 });
    A({ name: 'TV dayağı (alt)', shape: 'rect', w: Math.max(200, w - 300), h: 100, orient: 'front', x: sw + w / 2, y: py + 150, z: t / 2, edge: 0 });
    A({ name: 'TV paneli', shape: 'rect', w, h: ph, orient: 'front', mat: 'facade', x: sw + w / 2, y: py, z: t + t / 2 });
  }
  // 3) asma tumba: üstü taxta, qapılar fasaddan; reyka zonasına çıxa bilər
  // DVP arxalıq yanların arxasına vurulur (içəriyə salınmır): yanlar, alt və arakəsmələr DVP qalınlığı qədər qısadır, üst (taxta) DVP-nin üstünü də örtür
  { const tl = Math.min(g.tl, xT), x0 = xT - tl, zb = g.slat && x0 < sw ? (g.back ? t : 0) + (g.rp === 'thick' ? 2 * t : t) : 0,   // reyka zonasında tumba reykanın önündən başlayır (qalın reykada 2 qat)
    // arxada dik planka: standartda tumbanın üstündə; aşağı salınıb tumbanın arxasına düşərsə tumba planka qalınlığı qədər irəli çəkilir
    px0 = g.slat ? Math.max(x0, sw) : x0, px1 = xT, pz = Math.max(zb, g.panel ? 2 * t : 0), yTop = g.ty + g.th, py2 = Math.min(g.bpy || yTop, H - g.bph),   // bpy: döşəmədən hündürlük (0 — tumbanın üstündə, standart)
    ph2 = g.panel && py2 < g.py ? Math.min(g.bph, Math.max(0, g.py - py2 - 2)) : g.bph, hasP = ph2 >= 30 && px1 - px0 > 100,
    z0 = hasP && py2 < yTop && py2 + ph2 > g.ty ? Math.max(zb, pz + t) : zb,
    y0 = g.ty, th = g.th, hb = th - t, n = g.nd, dw = tl / n, bk = 3, zc = z0 + bk, Dc = D - t - bk;   // yazılan dərinlik = qapılar daxil ümumi dərinlik (üst də o qədər)
    A({ name: 'Tumba sol yan', shape: 'rect', w: Dc, h: hb, orient: 'side', x: x0 + t / 2, y: y0, z: zc + Dc / 2 });
    A({ name: 'Tumba sağ yan', shape: 'rect', w: Dc, h: hb, orient: 'side', x: xT - t / 2, y: y0, z: zc + Dc / 2 });
    A({ name: 'Tumba altı', shape: 'rect', w: tl - 2 * t, h: Dc, x: x0 + tl / 2, y: y0, z: zc + Dc / 2 });
    A({ name: 'Tumba üstü', shape: 'rect', w: tl, h: D, mat: wm, x: x0 + tl / 2, y: y0 + hb, z: z0 + D / 2 });
    A({ name: 'Tumba arxası', shape: 'rect', w: tl, h: hb, orient: 'front', mat: 'back', x: x0 + tl / 2, y: y0, z: z0 + bk / 2, edge: 0 });
    for (let i = 1; i < n; i++) A({ name: 'Tumba arakəsməsi ' + i, shape: 'rect', w: Dc - 20, h: hb - t, orient: 'side', x: Math.round(x0 + i * dw), y: y0 + t, z: zc + (Dc - 20) / 2 });
    if (hasP) A({ name: 'Tumba arxası planka', shape: 'rect', w: Math.round(px1 - px0), h: Math.round(ph2), orient: 'front', mat: wm, x: (px0 + px1) / 2, y: Math.round(py2), z: pz + t / 2, edge: 2 });
    for (let i = 0; i < n; i++) { const d = tvDoor('Tumba qapısı ' + (i + 1), dr['t' + i] || tvDoorDef('t'), i < n / 2 ? 'L' : 'R', 'facade', x0 + i * dw + dw / 2, y0, dw - 3, hb - 3, z0 + D - t / 2, g); if (d) A(d); } }
  // 4) vitrin: qara karkas, rəflər altından LED
  // vitrin və penal bitişik (ortaq yan): aradakı iki yan əvəzinə bir; qapılar ortaq yanın yarısını örtür, ümumi en dəyişmir
  const shr = !!((+g.share || g.share === true) && g.vit && g.col), vdw = vw - 3, vcx = xT + vw / 2;   // ortaq yan sərhədin tam ortasındadır: vitrin və penal eyni endə eyni qapı / eyni iç alır
  /* üst və alt panelin yığılması (vitrin + penal): 'in' — hər qutunun üstü yanların arasında (standart), 'over' — yanların üstündə;
     ortaq yanda: 'shIn' — bir ortaq üst panel iki çöl yanın arasında (orta yan altında qurtarır), 'shOver' — bir ortaq panel bütün yanların üstündə. Alt panel də eyni ('under' — yanların altında) */
  const both = g.vit && g.col, tm = !both ? (g.ctop === 'over' || g.ctop === 'shOver' ? 'over' : 'in') : shr ? (g.ctop === 'over' ? 'shOver' : g.ctop) : (/^sh/.test(g.ctop) ? (g.ctop === 'shOver' ? 'over' : 'in') : g.ctop);
  const bm = !both ? (g.cbot === 'under' || g.cbot === 'shUnder' ? 'under' : 'in') : shr ? (g.cbot === 'under' ? 'shUnder' : g.cbot) : (/^sh/.test(g.cbot) ? (g.cbot === 'shUnder' ? 'under' : 'in') : g.cbot);
  const oT = tm === 'over' || tm === 'shOver', oB = bm === 'under' || bm === 'shUnder';   // hər yan qısalır
  const sideY = mid => (oB || (mid && bm === 'shIn') ? t : 0), sideH = mid => H - sideY(mid) - (oT || (mid && tm === 'shIn') ? t : 0);
  const xA = xT + (g.vit ? 0 : vw), xB = xT + vw + (g.col ? cw : 0), cm = g.vit ? vm : 'body';
  // ortaq üst / alt: bir lövhə vitrin və penalın üstündə (altında)
  if (both && shr && /^sh/.test(tm)) { const ins = tm === 'shIn'; A({ name: 'Vitrin və penal ortaq üstü', shape: 'rect', w: xB - xA - (ins ? 2 * t : 0), h: kd, mat: cm, x: (xA + xB) / 2, y: H - t, z: kd / 2 }); }
  if (both && shr && /^sh/.test(bm)) { const ins = bm === 'shIn'; A({ name: 'Vitrin və penal ortaq altı', shape: 'rect', w: xB - xA - (ins ? 2 * t : 0), h: kd, mat: cm, x: (xA + xB) / 2, y: 0, z: kd / 2 }); }
  const ownT = !(both && shr && /^sh/.test(tm)), ownB = !(both && shr && /^sh/.test(bm));
  if (g.vit) { const x0 = xT, xi = shr ? vw - 1.5 * t : vw - 2 * t, n = g.ns, vic = shr ? x0 + t + xi / 2 : x0 + vw / 2;
    A({ name: 'Vitrin sol yan', shape: 'rect', w: kd, h: sideH(false), orient: 'side', mat: vm, x: x0 + t / 2, y: sideY(false), z: kd / 2 });
    A({ name: shr ? 'Vitrin və penal ortaq yan' : 'Vitrin sağ yan', shape: 'rect', w: kd, h: sideH(shr), orient: 'side', mat: vm, x: shr ? x0 + vw : x0 + vw - t / 2, y: sideY(shr), z: kd / 2 });
    if (ownB) A({ name: 'Vitrin altı', shape: 'rect', w: oB ? vw : xi, h: kd, mat: vm, x: oB ? x0 + vw / 2 : vic, y: 0, z: kd / 2 });
    if (ownT) A({ name: 'Vitrin üstü', shape: 'rect', w: oT ? vw : xi, h: kd, mat: vm, x: oT ? x0 + vw / 2 : vic, y: H - t, z: kd / 2 });
    A({ name: 'Vitrin arxası', shape: 'rect', w: xi, h: H - 2 * t, orient: 'front', mat: wm, x: vic, y: t, z: t / 2 });
    const ys = Array.from({ length: n }, (_, i) => Math.round(t + (i + 1) * (H - 2 * t) / (n + 1) - t / 2));
    ys.forEach((y, i) => A({ name: 'Vitrin rəfi ' + (i + 1), shape: 'rect', w: xi - 2, h: kd - t - 20, mat: vm, x: vic, y, z: t + (kd - t - 20) / 2 }));
    const qv = dr.v || tvDoorDef('v');
    if (qv.s !== 'none') { const d = tvDoor('Vitrin qapısı', qv, 'L', vm, vcx, 1.5, vdw, H - 3, kd + t / 2, g); if (d) A(d); }
    else { const bnd = tvCells(ys, t, H); for (let j = 0; j <= n; j++) { const d = tvDoor('Vitrin qapısı ' + (j + 1), dr['v' + j], 'L', vm, vcx, bnd[j] + 1.5, vdw, bnd[j + 1] - bnd[j] - 3, kd + t / 2, g); if (d) A(d); } } }
  // 5) penal: taxta yanlar və hündür qapı, içində rəflər
  if (g.col) { const x0 = xT + vw, xi = cw - 2 * t, n = g.nc, ic = x0 + cw / 2, pdw = cw - 3, pcx = x0 + cw / 2;
    const pxi = shr ? cw - 1.5 * t : xi, pic = shr ? x0 + t / 2 + pxi / 2 : x0 + cw / 2;
    if (!shr) A({ name: 'Penal sol yan', shape: 'rect', w: kd, h: sideH(false), orient: 'side', mat: wm, x: x0 + t / 2, y: sideY(false), z: kd / 2 });
    A({ name: 'Penal sağ yan', shape: 'rect', w: kd, h: sideH(false), orient: 'side', mat: wm, x: x0 + cw - t / 2, y: sideY(false), z: kd / 2 });
    // ortaq yanda ayrı üst/alt yalnız yanların arasında olur (yanların üstündə — bir ortaq lövhə)
    if (ownB) A({ name: 'Penal altı', shape: 'rect', w: oB ? cw : pxi, h: kd, x: oB ? x0 + cw / 2 : pic, y: 0, z: kd / 2 });
    if (ownT) A({ name: 'Penal üstü', shape: 'rect', w: oT ? cw : pxi, h: kd, x: oT ? x0 + cw / 2 : pic, y: H - t, z: kd / 2 });
    A({ name: 'Penal arxası', shape: 'rect', w: shr ? cw + t / 2 - 2 : cw - 2, h: H - 2, orient: 'front', mat: 'back', x: shr ? x0 - t / 2 + (cw + t / 2) / 2 : x0 + cw / 2, y: 1, z: -t / 2, edge: 0 });
    const yS = penalDrw(A, { pre: 'Penal', cx: pic, iw: pxi, fcx: pcx, fw: pdw, ya: 0, top: H, n: g.pdn, dh: g.pdh, d: kd, zf: kd + t / 2, t, mat: wm });
    const ys = Array.from({ length: n }, (_, i) => Math.round(yS + (i + 1) * (H - yS) / (n + 1)));
    ys.forEach((y, i) => A({ name: 'Penal rəfi ' + (i + 1), shape: 'rect', w: pxi - 2, h: kd - 20, x: pic, y, z: kd / 2 - 10 }));
    const qp = dr.p || tvDoorDef('p');
    if (qp.s !== 'none') { const d = tvDoor('Penal qapısı', qp, 'R', wm, pcx, yS + 1.5, pdw, H - yS - 3, kd + t / 2, g); if (d) A(d); }
    else { const bnd = tvCells(ys, t, H); bnd[0] = yS; for (let j = 0; j <= n; j++) { const d = tvDoor('Penal qapısı ' + (j + 1), dr['p' + j], 'R', wm, pcx, bnd[j] + 1.5, pdw, bnd[j + 1] - bnd[j] - 3, kd + t / 2, g); if (d) A(d); } } }
  // sol tərəf seçilibsə: güzgü əksi
  if (g.side === 'L') out.forEach(o => { o.x = W - o.x; if (o.hw === 'door') o.hinge = o.hinge === 'L' ? 'R' : 'L'; });
  out.forEach(o => F(o));
}
// LED: TV panelinin perimetri + vitrin rəflərinin (və üstünün) altı, metrlə
function tvMediaLed(g) {
  if (!g || g.t !== 'tv' || g.v !== 'media' || !g.led) return 0;
  const Z = tvMediaZones(g); let m = 0;
  if (g.panel) { const w = Math.max(300, Z.pw - 100), ph = Math.min(g.ph, g.H - 50); m += 2 * (w + ph) / 1000; }
  if (g.vit) m += (g.ns + 1) * (Z.vw - 36) / 1000;
  return Math.round(m * 10) / 10;
}
// TV divarında qapılar: hər yuva ayrıca — tumba (t0..), vitrin bütöv (v) və ya rəf aralıqları (v0..), penal bütöv (p) və ya aralıqlar (p0..)
// s: none | flat (LDSP) | cnc (xonça) | glass (şüşə) | alu (alüminium profil + şüşə); o: L | R | up (qaldırıcı) | down (aşağı açılan)
const TVD_STY = { none: 'Qapı yoxdur', flat: 'LDSP / MDF', cnc: 'Xonça (CNC)', glass: 'Şüşə (çərçivəsiz)', alu: 'Alüminium profil + şüşə', mir: 'LDSP + güzgü (çöldə)', mirIn: 'LDSP + güzgü (içəridə)', win: 'Pəncərəli (şüşə / güzgü)' };
const TVD_OPEN = { L: 'Petlə solda', R: 'Petlə sağda', up: 'Yuxarı açılır (qaldırıcı)', down: 'Aşağı açılır' };
function tvDoorKeys(g) { if (g.t === 'hall') return hallKeys(g); if (g.v === 'sym') return tvSymKeys(g); return Array.from({ length: g.nd }, (_, i) => 't' + i).concat(['v'], Array.from({ length: g.ns + 1 }, (_, i) => 'v' + i), ['p'], Array.from({ length: g.nc + 1 }, (_, i) => 'p' + i)); }
function tvDoorDef(k, v) { if (v === 'sym') return /^(b\d|oL|oR)$/.test(k) ? { s: 'flat', o: '' } : /^u\d/.test(k) ? { s: 'flat', o: 'up' } : { s: 'none', o: '' }; return k[0] === 't' ? { s: 'flat', o: '' } : k === 'p' ? { s: 'flat', o: '' } : { s: 'none', o: '' }; }
function tvDoorsNorm(dr, g) {
  const src = isObj(dr) ? dr : {}, out = {};
  tvDoorKeys(g).forEach(k => { const q = isObj(src[k]) ? src[k] : {}, d = g.t === 'hall' ? { s: 'flat', o: '' } : tvDoorDef(k, g.v);
    out[k] = { s: TVD_STY[q.s] ? q.s : d.s, o: TVD_OPEN[q.o] ? q.o : q.o === undefined ? d.o : '', gl: GLASS_IDS.includes(q.gl) ? q.gl : '', pc: PROF_COLORS.some(x => x[0] === q.pc) ? q.pc : 'silver', pw: +q.pw === 45 ? 45 : 20 }; if (['top', 'center', 'bottom'].includes(q.hp)) out[k].hp = q.hp; });
  return out;
}
// yuvaya qapı paneli: növünə görə şüşə / profil / xonça; açılış
function tvDoor(name, q, defHinge, mat, x, y, w, h, z, g) {
  if (!q || q.s === 'none' || w < 60 || h < 60) return null;
  const o = { name, shape: 'rect', w: Math.round(w), h: Math.round(h), orient: 'front', mat, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, z, hw: 'door', hinge: q.o === 'L' || q.o === 'R' ? q.o : defHinge, fac: true };
  if (q.o === 'up' || q.o === 'down') o.op = q.o;
  if (q.hp) o.hp = q.hp;
  if (q.s === 'glass' || q.s === 'alu') { o.dst = q.s; o.gl = q.gl || (q.s === 'glass' ? 'clear' : 'frosted'); if (q.s === 'alu') { o.pfc = q.pc; o.pfw = q.pw; } }
  if (q.s === 'cnc') o.cnc = { p: CNC_IDS.includes(g.dpat) ? g.dpat : 'classic', f: 0, gold: !!g.gold };
  if ((q.s === 'mir' || q.s === 'mirIn' || q.s === 'win') && !o.op) { o.gz = q.s === 'win' ? 'win' : 'mir'; if (q.s === 'mirIn') o.gzs = 'in'; if (q.s === 'win' && q.gl && q.gl !== 'clear') o.gzg = q.gl; }
  return o;
}
// rəflərə görə yuvaların sərhədləri (rəfin ortası); b[0] = 0, b[n+1] = H
function tvCells(ys, t, H) { return [0].concat(ys.map(y => y + t / 2), [H]); }
/* TV divarı (simmetrik): kənarlarda hündür dolablar, yanlarda işıqlı açıq rəflər, ortada TV paneli və üstündə qaldırıcılı dolab, altda bütöv tumba */
const TVS_DEF = { oc: 450, tw: 650, bh: 650, pl: 80, ud: 350, ns: 4, th: 500, nt: 2, no: 4, out: true, tow: true, top: true, panel: true, led: true };
function tvSymNorm(g0) {
  const b = k => g0[k] === undefined ? TVS_DEF[k] : !!(+g0[k] || g0[k] === true), n = (k, a, z) => clamp(num(g0[k], TVS_DEF[k]), a, z), i = (k, a, z) => clamp(int(g0[k] === undefined ? TVS_DEF[k] : g0[k]), a, z);
  const o = { H: clamp(num(g0.H, 2600), 1500, 3200), W: clamp(num(g0.W, 4200), 1800, 6000), oc: n('oc', 300, 1000), tw: n('tw', 300, 1200), bh: n('bh', 300, 1000), pl: n('pl', 0, 200), ud: n('ud', 200, 600),
    ns: i('ns', 0, 10), th: n('th', 250, 900), nt: i('nt', 1, 6), no: i('no', 0, 10), out: b('out'), tow: b('tow'), top: b('top'), panel: b('panel'), led: b('led') };
  // orta hissəyə (TV) ən azı 400 mm qalmalıdır: sığmırsa əvvəl yan rəflər, sonra kənar dolablar daralır, yenə çatmırsa ümumi en böyüyür
  const need = () => 2 * (o.out ? o.oc : 0) + 2 * (o.tow ? o.tw : 0) + 400;
  if (o.tow && need() > o.W) o.tw = Math.max(300, Math.floor((o.W - 400 - 2 * (o.out ? o.oc : 0)) / 2 / 10) * 10);
  if (o.out && need() > o.W) o.oc = Math.max(300, Math.floor((o.W - 400 - 2 * (o.tow ? o.tw : 0)) / 2 / 10) * 10);
  if (need() > o.W) o.W = need();
  o.dr = tvDoorsNorm(g0.dr, Object.assign({ v: 'sym' }, o)); penDrNorm(g0, o);
  return o;
}
// tumbanın bölmələri: kənar rəflərin altı və orta hissə — hər biri ən çox 600 mm-lik qapılara bölünür
function tvSymZones(g) {
  const oc = g.out ? g.oc : 0, tw = g.tow ? g.tw : 0, W = g.W, c0 = oc + tw, c1 = W - oc - tw, cw = Math.max(400, c1 - c0);
  const secs = (tw ? [[oc, oc + tw]] : []).concat([[c0, c0 + cw]], tw ? [[c1, c1 + tw]] : []).map(([a, z]) => ({ a, z, n: Math.max(1, Math.ceil((z - a - 1) / 600)) }));
  return { oc, tw, c0, c1: c0 + cw, cw, secs, nb: secs.reduce((s2, q) => s2 + q.n, 0) };
}
function tvSymKeys(g) { const Z = tvSymZones(g), k = Array.from({ length: Z.nb }, (_, i) => 'b' + i);
  if (g.top) for (let i = 0; i < g.nt; i++) k.push('u' + i);
  if (g.tow) ['l', 'r'].forEach(s2 => { k.push(s2); for (let j = 0; j <= g.ns; j++) k.push(s2 + j); });
  if (g.out) k.push('oL', 'oR');
  return k; }
function tvSymPanels(g, F) {
  const t = 18, H = g.H, D = g.D, Z = tvSymZones(g), { oc, tw } = Z, W = g.W, dr = isObj(g.dr) ? g.dr : {}, bh = Math.min(g.bh, H - 600), pl = Math.min(g.pl, bh - 200), ud = Math.min(g.ud, D);
  const dq = k => dr[k] || tvDoorDef(k, 'sym'), A = F;
  // döşəmədə duran qutu (sokolla): yanlar döşəməyə qədər, sokol yanların arasında
  const box = (pre, x0, x1, y0, y1, d, z0, o) => { const w = x1 - x0, h = y1 - y0, ys = pl > 0 && y0 === pl ? 0 : y0;
    A({ name: pre + ' sol yan', shape: 'rect', w: d, h: y1 - ys, orient: 'side', x: x0 + t / 2, y: ys, z: z0 + d / 2 });
    A({ name: pre + ' sağ yan', shape: 'rect', w: d, h: y1 - ys, orient: 'side', x: x1 - t / 2, y: ys, z: z0 + d / 2 });
    A({ name: pre + ' altı', shape: 'rect', w: w - 2 * t, h: d, x: x0 + w / 2, y: y0, z: z0 + d / 2 });
    A({ name: pre + ' üstü', shape: 'rect', w: (o && o.topW) || w - 2 * t, h: (o && o.topD) || d, x: x0 + w / 2, y: y1 - t, z: z0 + ((o && o.topD) || d) / 2 });
    A({ name: pre + ' arxası', shape: 'rect', w: w - 2, h: h - 2, orient: 'front', mat: 'back', x: x0 + w / 2, y: y0 + 1, z: z0 - 2, edge: 0 }); };
  // 1) kənar hündür dolablar (döşəmədən tavana, sokolla)
  if (g.out) [['oL', 0, oc, 'L'], ['oR', W - oc, W, 'R']].forEach(([k, x0, x1, hg]) => { const nm = k === 'oL' ? 'Sol dolab' : 'Sağ dolab';
    box(nm, x0, x1, pl, H, D - t, 0);
    const yS = penalDrw(A, { pre: nm, cx: (x0 + x1) / 2, iw: x1 - x0 - 2 * t, fcx: (x0 + x1) / 2, fw: x1 - x0 - 3, ya: pl, top: H, n: g.pdn, dh: g.pdh, d: D - t, zf: D - t / 2, t });
    for (let i = 1; i <= g.no; i++) A({ name: nm + ' rəfi ' + i, shape: 'rect', w: x1 - x0 - 2 * t - 2, h: D - t - 20, x: (x0 + x1) / 2, y: Math.round(yS + i * (H - yS) / (g.no + 1)), z: (D - t - 20) / 2 });
    if (pl) A({ name: nm + ' sokolu', shape: 'rect', w: x1 - x0 - 2 * t, h: pl, orient: 'front', x: (x0 + x1) / 2, y: 0, z: D - t - 30 - t / 2, edge: 0.4 });
    const d = tvDoor(nm + ' qapısı', dq(k), hg, 'facade', (x0 + x1) / 2, yS + 1.5, x1 - x0 - 3, H - yS - 3, D - t / 2, g); if (d) A(d); });
  // 2) alt tumba: kənar dolabların arasında, bütöv üst
  { const x0 = oc, x1 = W - oc, y0 = pl, y1 = bh, dd = D - t;
    box('Tumba', x0, x1, y0, y1, dd, 0);
    Z.secs.slice(0, -1).forEach((q, i) => A({ name: 'Tumba arakəsməsi ' + (i + 1), shape: 'rect', w: dd - 20, h: y1 - y0 - 2 * t, orient: 'side', x: q.z, y: y0 + t, z: (dd - 20) / 2 }));
    if (pl) A({ name: 'Tumba sokolu', shape: 'rect', w: x1 - x0 - 2 * t, h: pl, orient: 'front', x: (x0 + x1) / 2, y: 0, z: D - t - 30 - t / 2, edge: 0.4 });
    let k = 0; Z.secs.forEach(q => { const dw = (q.z - q.a) / q.n; for (let j = 0; j < q.n; j++, k++) { const d = tvDoor('Tumba qapısı ' + (k + 1), dq('b' + k), j % 2 ? 'R' : 'L', 'facade', q.a + j * dw + dw / 2, y0 + 1.5, dw - 3, y1 - y0 - 3, dd + t / 2, g); if (d) A(d); } }); }
  // 3) yan açıq rəflər (tumbanın üstündə): rəflər altından LED
  if (g.tow) [['l', oc, oc + tw, 'Sol rəf', 'L'], ['r', W - oc - tw, W - oc, 'Sağ rəf', 'R']].forEach(([k, x0, x1, nm, hg]) => { const y0 = bh, w = x1 - x0;
    A({ name: nm + ' sol yan', shape: 'rect', w: ud, h: H - y0, orient: 'side', x: x0 + t / 2, y: y0, z: ud / 2 });
    A({ name: nm + ' sağ yan', shape: 'rect', w: ud, h: H - y0, orient: 'side', x: x1 - t / 2, y: y0, z: ud / 2 });
    A({ name: nm + ' üstü', shape: 'rect', w: w - 2 * t, h: ud, x: x0 + w / 2, y: H - t, z: ud / 2 });
    A({ name: nm + ' arxası', shape: 'rect', w: w - 2 * t, h: H - y0 - t, orient: 'front', x: x0 + w / 2, y: y0, z: t / 2 });
    const ys = Array.from({ length: g.ns }, (_, i) => Math.round(y0 + (i + 1) * (H - t - y0) / (g.ns + 1) - t / 2));
    ys.forEach((y, i) => A({ name: nm + ' rəfi ' + (i + 1), shape: 'rect', w: w - 2 * t - 2, h: ud - t - 20, x: x0 + w / 2, y, z: t + (ud - t - 20) / 2 }));
    const qw = dq(k);
    if (qw.s !== 'none') { const d = tvDoor(nm + ' qapısı', qw, hg, 'facade', x0 + w / 2, y0 + 1.5, w - 3, H - y0 - 3, ud + t / 2, g); if (d) A(d); }
    else { const bnd = [y0].concat(ys.map(y => y + t / 2), [H]); for (let j = 0; j <= g.ns; j++) { const d = tvDoor(nm + ' qapısı ' + (j + 1), dq(k + j), hg, 'facade', x0 + w / 2, bnd[j] + 1.5, w - 3, bnd[j + 1] - bnd[j] - 3, ud + t / 2, g); if (d) A(d); } } });
  // 4) orta: üstdə qaldırıcılı dolab, altında TV paneli
  { const x0 = Z.c0, x1 = Z.c1, w = x1 - x0, yT = g.top ? H - g.th : H;
    if (g.top) { box('Üst dolab', x0, x1, yT, H, ud, 0);
      const dw = w / g.nt; for (let i = 0; i < g.nt; i++) { const d = tvDoor('Üst dolab qapısı ' + (i + 1), dq('u' + i), i < g.nt / 2 ? 'L' : 'R', 'facade', x0 + i * dw + dw / 2, yT + 1.5, dw - 3, g.th - 3, ud + t / 2, g); if (d) A(d); } }
    if (g.panel) A({ name: 'TV paneli', shape: 'rect', w: w - (g.tow ? 0 : 2 * t), h: yT - bh, orient: 'front', mat: 'facade', x: x0 + w / 2, y: bh, z: t / 2 }); }
}
function tvSymLed(g) { if (!g || g.v !== 'sym' || !g.led || !g.tow) return 0; return Math.round(2 * (g.ns + 1) * (g.tw - 36) / 100) / 10; }
/* Reyka panel (şaquli reykalar + arxalıq): ayrıca şablon və TV divarının bir hissəsi */
const SLAT_DEF = { rw: 40, rg: 20, back: true, bmat: 'ldsp-black', wmat: 'ldsp-artisan', ra: 'c', rt: 0, rb: 0, rp: 'flat' };
// reykanın profili: düz (18 mm lövhə), qalın (2 qat yapışdırılır, 36 mm), yarımdairə (önü frezlə yumrulanır)
const SLAT_PROF = { flat: 'Düz (18 mm)', thick: 'Qalın (2 qat, 36 mm)', round: 'Yarımdairə (frez)' };
function slatNorm(g0, S) {
  const okM = id => typeof id === 'string' && (!S || S.materials.some(m => m.id === id));
  return { rw: clamp(num(g0.rw, SLAT_DEF.rw), 20, 120), rg: clamp(num(g0.rg, SLAT_DEF.rg), 5, 100), back: g0.back === undefined ? true : !!(+g0.back || g0.back === true),
    bmat: okM(g0.bmat) ? g0.bmat : (okM(g0.wmat) && g0.bmat === undefined ? g0.wmat : SLAT_DEF.bmat), wmat: okM(g0.wmat) ? g0.wmat : SLAT_DEF.wmat, ra: ['c', 'e'].includes(g0.ra) ? g0.ra : 'c', rt: clamp(num(g0.rt), 0, 2000), rb: clamp(num(g0.rb), 0, 2000), rp: SLAT_PROF[g0.rp] ? g0.rp : 'flat' };
}
// reykaların sayı və yeri: «c» — ortalanır (kənarlarda bərabər boşluq), «e» — ilk və son reyka kənara söykənir (ara bərabər bölünür)
function slatLayout(g, sw) {
  const rw = Math.min(g.rw, sw), step = rw + g.rg, n = Math.max(1, Math.floor((sw + g.rg) / step));
  if (g.ra === 'e' && n > 1) { const gap = (sw - n * rw) / (n - 1); return { n, rw, gap, xs: Array.from({ length: n }, (_, i) => i * (rw + gap) + rw / 2), edge: 0 }; }
  const used = n * rw + (n - 1) * g.rg, x0 = (sw - used) / 2; return { n, rw, gap: g.rg, xs: Array.from({ length: n }, (_, i) => x0 + i * step + rw / 2), edge: x0 };
}
function slatSpan(g, H) { const rt = g.back ? num(g.rt) : 0, rb = g.back ? num(g.rb) : 0, len = Math.max(100, H - rt - rb); return { y0: Math.min(rb, H - 100), len, rt, rb }; }
function slatPanels(g, x0, sw, H, A) {
  const t = 18, L = slatLayout(g, sw), zs = g.back ? t + t / 2 : t / 2;
  if (g.back) A({ name: 'Reyka arxalığı', shape: 'rect', w: sw, h: H, orient: 'front', mat: g.bmat || g.wmat || 'body', x: x0 + sw / 2, y: 0, z: t / 2, edge: 0 });
  // yuxarıda / aşağıda reykasız zolaq: reyka qısalır, arxalıq bütöv qalır (yalnız arxalıq varsa)
  const { y0, len } = slatSpan(g, H);
  L.xs.forEach((x, i) => { const xx = Math.round((x0 + x) * 10) / 10;
    A(Object.assign({ name: 'Reyka ' + (i + 1), shape: 'rect', w: L.rw, h: len, orient: 'front', mat: g.wmat || 'body', x: xx, y: y0, z: zs }, g.rp === 'round' ? { rp: 'round' } : {}));
    if (g.rp === 'thick') A({ name: 'Reyka ' + (i + 1) + ' (2-ci qat)', shape: 'rect', w: L.rw, h: len, orient: 'front', mat: g.wmat || 'body', x: xx, y: y0, z: zs + t }); });
}
/* Giriş (dəhliz) dolabı: sütunlardan qurulur — qapılı dolab, açıq niş (oturacaq, qarmaqlar, reyka / yumşaq panel arxalıq), siyirməli komod, açıq rəflər;
   üstdə antresol sırası (bütün sütunlarda və ya seçilənlərdə). Sütunun eni ümumi en dəyişəndə mütənasib dəyişir. */
const HALL_IN = { rod: 'Asılqan + papaq rəfi', rod2: 'İki sıra asılqan', mix: 'Asılqan + altda rəflər', shelf: 'Rəflər' };
const HALL_K = { wd: 'Qapılı dolab', nic: 'Açıq niş (oturacaq, asılqan)', drw: 'Siyirməli komod', opn: 'Açıq rəflər' };
const HALL_BACK = { plain: 'Düz arxalıq', slat: 'Reyka (şaquli)', soft: 'Yumşaq panellər', groove: 'Yivli (CNC şaquli xətlər)' };
const HALL_BENCH = { pouf: 'Pufik (parça, yumşaq)', drw: 'Oturacaq + siyirmə', door: 'Oturacaq + qapılı qutu', open: 'Oturacaq + ayaqqabı rəfi (açıq)', cons: 'Asma konsol (siyirməli)', none: 'Oturacaq yoxdur' };
const HALL_COL = { wd: { w: 900, n: 2, bd: 0, in: 'rod', tp: true }, nic: { w: 800, back: 'plain', bb: 'drw', bh: 460, nh: 4, uc: 0, sh: false, cush: true, led: true, mir: false, tp: true }, drw: { w: 450, h: 900, n: 4, tp: false }, opn: { w: 400, ns: 4, rnd: false, tp: true } };
function hallCol(c0) {
  const c = isObj(c0) ? c0 : {}, k = HALL_K[c.k] ? c.k : 'wd', d = HALL_COL[k], b = f => c[f] === undefined ? d[f] : !!(+c[f] || c[f] === true), n = (f, a, z) => clamp(num(c[f], d[f]), a, z), i = (f, a, z) => clamp(int(c[f] === undefined ? d[f] : c[f]), a, z);
  const o = { k, w: Math.round(n('w', 250, 1600)), tp: b('tp') };
  if (c.dc) o.dc = true;   // bu sütunun siyirmə fasadlarına da xonça naxışı
  if (k === 'wd') Object.assign(o, { n: i('n', 1, 3), bd: num(c.bd) >= 120 ? Math.round(clamp(num(c.bd), 120, 700)) : 0, in: HALL_IN[c.in] ? c.in : 'rod' });
  if (k === 'nic') Object.assign(o, { back: HALL_BACK[c.back] ? c.back : d.back, bb: HALL_BENCH[c.bb] ? c.bb : d.bb, bh: Math.round(n('bh', 300, 1100)), nh: i('nh', 0, 12), uc: num(c.uc) >= 200 ? Math.round(clamp(num(c.uc), 200, 900)) : 0, sh: b('sh'), cush: b('cush'), led: b('led'), mir: b('mir') });
  if (k === 'drw') Object.assign(o, { h: Math.round(n('h', 300, 1500)), n: i('n', 1, 6) });
  if (k === 'opn') Object.assign(o, { ns: i('ns', 1, 10), rnd: b('rnd') });
  return o;
}
function hallNorm(g0, S, v) {
  const okM = id => typeof id === 'string' && (!S || S.materials.some(m => m.id === id)), V = HALL_V[v] || HALL_V.classic;
  const o = { H: clamp(num(g0.H, V.H || 2600), 1800, 3000), pl: clamp(num(g0.pl, 80), 0, 200), top: num(g0.top, V.top) >= 250 ? Math.round(clamp(num(g0.top, V.top), 250, 900)) : 0,
    ft: FAB_BY[g0.ft] ? g0.ft : V.ft || 'velur', fc: /^#[0-9a-f]{6}$/i.test(g0.fc || '') ? g0.fc.toLowerCase() : V.fc || '#8b8f94',
    wmat: okM(g0.wmat) ? g0.wmat : V.wmat || 'ldsp-walnut', bmat: okM(g0.bmat) ? g0.bmat : V.bmat || 'ldsp-black', smat: okM(g0.smat) ? g0.smat : V.smat || 'ldsp-grey' };
  let cols = (Array.isArray(g0.cols) && g0.cols.length ? g0.cols : V.cols).slice(0, 8).map(hallCol);
  // ümumi en yalnız istifadəçi onu dəyişəndə (W ≠ son cəm cw) sütunlara paylanır; sütun eni dəyişəndə ümumi en cəmdir
  const sum = cols.reduce((a, c) => a + c.w, 0), W0 = clamp(num(g0.W, sum), 600, 6000);
  if (g0.cw !== undefined && Math.abs(W0 - num(g0.cw)) > 1 && Math.abs(W0 - sum) > 1) { const k = W0 / sum; cols.forEach(c => { c.w = Math.round(clamp(c.w * k, 250, 1600)); }); }
  o.cols = cols; o.W = o.cw = cols.reduce((a, c) => a + c.w, 0); o.D = clamp(num(g0.D, 550), 300, 800);
  o.share = !!g0.share;   // qonşu sütunlar bir ortaq yanı paylaşır (iki yan əvəzinə bir)
  o.dr = tvDoorsNorm(g0.dr, Object.assign({ t: 'hall' }, o));
  return o;
}
// sütunun qapı açarları: c{i}d{j} — dolab qapıları, c{i}t{j} — antresol, c{i}u{j} — nişdə üst dolab, c{i}e{j} — oturacaq qutusunun qapısı
const hallTopN = c => c.k === 'wd' ? c.n : c.w > 650 ? 2 : 1;
function hallKeys(g) { const k = [];
  (g.cols || []).forEach((c, i) => {
    if (c.k === 'wd') for (let j = 0; j < c.n; j++) k.push('c' + i + 'd' + j);
    if (c.k === 'nic' && c.uc) for (let j = 0; j < (c.w > 650 ? 2 : 1); j++) k.push('c' + i + 'u' + j);
    if (c.k === 'nic' && c.bb === 'door') for (let j = 0; j < (c.w > 650 ? 2 : 1); j++) k.push('c' + i + 'e' + j);
    if (g.top && c.tp) for (let j = 0; j < hallTopN(c); j++) k.push('c' + i + 't' + j); });
  return k; }
// Dc — yalnız 3D üçün bəzək (asılqan borusu, qarmaqlar, nişdə güzgü): {t:'rod'|'hook'|'mirror', ...} — konstruksiyanın koordinatlarında
function hallPanels(g, F, Dc) {
  const deco = typeof Dc === 'function' ? Dc : () => {};
  const t = 18, H = g.H, D = g.D, pl = g.pl, dr = isObj(g.dr) ? g.dr : {}, dq = k => dr[k] || { s: 'flat', o: '' }, A = F, dd = D - t, W = g.W;
  // döşəmədə duran qutu (sokolla): yanlar döşəməyə qədər, sokol yanların arasında
  const box = (pre, x0, x1, y0, y1, d, o) => { const w = x1 - x0, h = y1 - y0, ys = pl > 0 && y0 === pl ? 0 : y0;
    if (!(o && o.noL)) A({ name: pre + (o && o.shL ? ' sol yan (ortaq)' : ' sol yan'), shape: 'rect', w: d, h: (o && o.yL || y1) - ys, orient: 'side', x: x0 + t / 2, y: ys, z: d / 2 });
    if (!(o && o.noR)) A({ name: pre + (o && o.shR ? ' sağ yan (ortaq)' : ' sağ yan'), shape: 'rect', w: d, h: (o && o.yR || y1) - ys, orient: 'side', x: x1 - t / 2, y: ys, z: d / 2 });
    if (!(o && o.noBot)) A({ name: pre + ' altı', shape: 'rect', w: w - 2 * t, h: d, x: x0 + w / 2, y: y0, z: d / 2 });
    A({ name: pre + ' üstü', shape: 'rect', w: w - 2 * t, h: d, x: x0 + w / 2, y: y1 - t, z: d / 2 });
    // arxa HDF: ortaq yanda yalnız yanın yarısını örtür (qonşunun arxası ilə üst-üstə düşməsin)
    const bx0 = x0 + (o && o.bL ? t / 2 : 0), bx1 = x1 - (o && o.bR ? t / 2 : 0);
    if (!(o && o.noBack)) A({ name: pre + ' arxası', shape: 'rect', w: bx1 - bx0 - 2, h: h - 2, orient: 'front', mat: 'back', x: (bx0 + bx1) / 2, y: y0 + 1, z: -2, edge: 0 }); };
  const doors = (pre, key, n, x0, x1, y0, y1, def) => { const dw = (x1 - x0) / n;
    for (let j = 0; j < n; j++) { const hg = n === 1 ? def : j % 2 ? 'R' : 'L', d = tvDoor(pre + (n > 1 ? ' ' + (j + 1) : ''), dq(key + j), hg, 'facade', x0 + j * dw + dw / 2, y0 + 1.5, dw - 3, y1 - y0 - 3, dd + t / 2, g); if (d) A(d); } };
  // siyirmə: fasad + qutu (yanlar, ön/arxa, dib — rels boyu); bir sütunda yan-yana siyirmələr arasında arakəsmə
  // fl — zonanın altında korpusun altı var (qutu ondan yuxarıda başlayır)
  const drawers = (pre, n, x0, x1, y0, y1, c, cols, fl, fr) => { const fx0 = fr ? fr[0] : x0, dh = (y1 - y0) / n, m = cols || 1, dw = (fr ? fr[1] - fr[0] : x1 - x0) / m, iw = x1 - x0 - 2 * t, sw = (iw - (m - 1) * t) / m, sl = Math.max(250, Math.floor((dd - 30) / 50) * 50), yb = fl === false ? 0 : t;
    for (let q = 1; q < m; q++) A({ name: pre + ' arakəsməsi ' + q, shape: 'rect', w: dd - 20, h: Math.round(y1 - y0 - yb - t), orient: 'side', x: Math.round((x0 + t + q * (sw + t) - t / 2) * 10) / 10, y: y0 + yb, z: (dd - 20) / 2 });
    for (let j = 0; j < n; j++) for (let q = 0; q < m; q++) {
      const bw = sw - 26, bh = clamp(Math.round((dh - (j ? 0 : yb) - 60) / 10) * 10, 60, 250), by = Math.round(y0 + j * dh + (j ? 0 : yb) + 15), bx0 = x0 + t + q * (sw + t) + 13, z1 = dd, z0 = dd - sl, nm2 = pre + (n * m > 1 ? ' ' + (j * m + q + 1) : '');
      if (bw >= 80) { [bx0 + t / 2, bx0 + bw - t / 2].forEach(xx => A({ name: nm2 + ': qutu yanı', shape: 'rect', w: sl, h: bh, orient: 'side', x: Math.round(xx * 10) / 10, y: by, z: (z0 + z1) / 2, edge: 0.4 }));
        [z1 - t / 2, z0 + t / 2].forEach(zz => A({ name: nm2 + ': qutu ön/arxa', shape: 'rect', w: Math.round(bw - 2 * t), h: bh, orient: 'front', x: Math.round((bx0 + bw / 2) * 10) / 10, y: by, z: zz, edge: 0.4 }));
        A({ name: nm2 + ': qutu dibi', shape: 'rect', w: Math.round(bw - 2), h: sl - 2, mat: 'back', x: Math.round((bx0 + bw / 2) * 10) / 10, y: by - 4, z: (z0 + z1) / 2, edge: 0 }); }
      const o = { name: pre + (n * m > 1 ? ' ' + (j * m + q + 1) : ''), shape: 'rect', w: Math.round(dw - 3), h: Math.round(dh - 3), orient: 'front', mat: 'facade', x: Math.round((fx0 + q * dw + dw / 2) * 10) / 10, y: Math.round((y0 + j * dh + 1.5) * 10) / 10, z: dd + t / 2, hw: 'drawer', sl: Math.max(250, Math.floor((dd - 30) / 50) * 50), fac: true };
      if (c && c.dc && g.dpat) o.cnc = { p: CNC_IDS.includes(g.dpat) ? g.dpat : 'reedFull', f: 0, gold: !!g.gold }; A(o); } };
  const soft = (name, sk, cx0, y, w2, h2, d2, zc) => A({ name, shape: 'soft', sk, w: Math.round(w2), h: Math.round(h2), sd: Math.round(d2), x: Math.round(cx0 * 10) / 10, y: Math.round(y * 10) / 10, z: Math.round(zc * 10) / 10, ft: g.ft, fc: g.fc });
  const plinth = (nm, x0, x1) => { if (pl) A({ name: nm + ' sokolu', shape: 'rect', w: x1 - x0 - 2 * t, h: pl, orient: 'front', x: (x0 + x1) / 2, y: 0, z: dd - 30 - t / 2, edge: 0.4 }); };
  // ortaq yan: sütunun karkası sərhəddən t/2 qonşuya keçir, iki qutunun yanı üst-üstə düşür — biri (hündürü) qalır
  const n0 = g.cols.length, sh = !!g.share && n0 > 1, xs = []; { let a = 0; g.cols.forEach(c => { xs.push(a); a += c.w; }); }
  const lowTop = c => c.k === 'drw' ? Math.min(H, pl + c.h) : (g.top && c.tp ? H - g.top : H), topOn = c => !!(g.top && c.tp);
  let x = 0;
  g.cols.forEach((c, i) => {
    const fx0 = x, fx1 = x + c.w, shL = sh && i > 0, shR = sh && i < n0 - 1, x0 = fx0 - (shL ? t / 2 : 0), x1 = fx1 + (shR ? t / 2 : 0), w = x1 - x0, iw = w - 2 * t, cx = (x0 + x1) / 2, nm = (i + 1) + '-ci ' + (c.k === 'wd' ? 'dolab' : c.k === 'nic' ? 'niş' : c.k === 'drw' ? 'komod' : 'rəf'), def = cx < W / 2 ? 'L' : 'R';
    const yT = g.top && c.tp ? H - g.top : H, y0 = pl; x = fx1;
    // aşağı qutu: sol yan solda qonşu varsa və o hündür/bərabərdirsə çəkilmir; sağ yan qonşudan alçaq deyilsə hündür olan çəkir
    const pv = shL ? g.cols[i - 1] : null, nx = shR ? g.cols[i + 1] : null, hT = lowTop(c);
    const bo = { shL, shR, bL: shL, bR: shR, noL: !!pv && lowTop(pv) >= hT, yL: pv && lowTop(pv) < hT ? hT : 0, noR: !!nx && lowTop(nx) > hT, yR: 0 };
    // antresol: yanı qonşunun (antresolunun və ya tavana qədər hündür qutusunun) yanı ilə üst-üstə düşürsə çəkilmir
    const to = { bL: shL, bR: shR, shL: !!pv && topOn(pv), shR: !!nx && topOn(nx), noL: !!pv && (topOn(pv) || lowTop(pv) >= H), noR: !!nx && !topOn(nx) && lowTop(nx) >= H };
    // antresol (üst sıra): ayrıca qutu, qapılar aşağı hissənin bölgüsü ilə
    if (g.top && c.tp) { box(nm + ' antresolu', x0, x1, yT, H, dd, to); doors(nm + ' antresol qapısı', 'c' + i + 't', hallTopN(c), fx0, fx1, yT, H, def); }
    if (c.k === 'wd') {
      box(nm, x0, x1, y0, yT, dd, bo); plinth(nm, x0, x1);
      const yd = c.bd ? y0 + c.bd : y0;
      if (c.bd) { A({ name: nm + ' siyirmə üstü rəf', shape: 'rect', w: iw - 2, h: dd - 20, x: cx, y: yd - t / 2, z: (dd - 20) / 2 }); drawers(nm + ' siyirməsi', 1, x0, x1, y0, yd, c, c.n > 1 && c.w > 700 ? c.n : 1, true, [fx0, fx1]); }
      const shelfAt = (nm2, y) => A({ name: nm2, shape: 'rect', w: iw - 2, h: dd - 20, x: cx, y: Math.round(y), z: (dd - 20) / 2 }), rodAt = y => deco({ t: 'rod', x0: x0 + t, x1: x1 - t, y: Math.round(y), z: Math.round((dd - 20) / 2) });
      if (c.in === 'rod' || c.in === 'mix' || c.in === 'rod2') { shelfAt(nm + ' papaq rəfi', yT - 320); rodAt(yT - 320 - 55);
        // iki sıra asılqan: ortada rəf, altında ikinci boru (köynək / pencək); asılqan + rəflər: aşağı ~40% rəflər
        if (c.in === 'rod2') { const ym = yd + (yT - 320 - yd) / 2; shelfAt(nm + ' orta rəf', ym); rodAt(ym - 55); }
        if (c.in === 'mix') { const ym = yd + (yT - yd) * 0.4; shelfAt(nm + ' orta rəf', ym); shelfAt(nm + ' alt rəf', yd + (ym - yd) / 2); } }
      else for (let s = 1; s <= 4; s++) A({ name: nm + ' rəfi ' + s, shape: 'rect', w: iw - 2, h: dd - 20, x: cx, y: Math.round(yd + s * (yT - t - yd) / 5), z: (dd - 20) / 2 });
      doors(nm + ' qapısı', 'c' + i + 'd', c.n, fx0, fx1, yd, yT, def);
    } else if (c.k === 'nic') {
      // yanlar, üst, alt (sokol üstündə) — arxalıq seçimə görə
      box(nm, x0, x1, y0, yT, dd, Object.assign({ noBack: true }, bo)); plinth(nm, x0, x1);
      const zb0 = c.back === 'slat' ? 2 * t : t, yU = c.uc ? Math.max(y0 + 600, yT - c.uc) : yT, hasB = c.bb !== 'none' && c.bb !== 'cons' && c.bb !== 'pouf', yS = hasB ? Math.min(c.bh, yU - 400) : y0 + t, nb = w > 650 ? 2 : 1;
      if (c.uc) { A({ name: nm + ' üst dolabın altı', shape: 'rect', w: iw, h: dd, x: cx, y: yU, z: dd / 2 }); doors(nm + ' üst dolab qapısı', 'c' + i + 'u', nb, fx0, fx1, yU, yT, def); }
      if (hasB) { A({ name: nm + ' oturacağı', shape: 'rect', w: iw, h: dd, x: cx, y: yS - t, z: dd / 2 });
        if (c.bb === 'drw') drawers(nm + ' oturacaq siyirməsi', 1, x0, x1, y0, yS, c, nb, true, [fx0, fx1]);
        else if (c.bb === 'door') doors(nm + ' oturacaq qapısı', 'c' + i + 'e', nb, fx0, fx1, y0, yS, def);
        else { const ns = yS - y0 > 330 ? 1 : 0; for (let s = 1; s <= ns; s++) A({ name: nm + ' ayaqqabı rəfi ' + s, shape: 'rect', w: iw - 2, h: dd - 40, x: cx, y: Math.round(y0 + s * (yS - y0) / (ns + 1)), z: (dd - 40) / 2 + 20 }); }
        if (c.cush) soft(nm + ' oturacaq döşəyi', 'cushion', cx, yS, iw - 10, 60, dd - 30, (dd - 30) / 2 + 15); }
      // pufik: nişin altında parça ilə üzlənmiş yumşaq oturacaq (LDSP oturacaq yoxdur)
      const pTop = c.bb === 'pouf' ? y0 + t + Math.max(250, Math.min(c.bh, yU - 400) - y0 - t) : 0;
      if (c.bb === 'pouf') soft(nm + ' pufiki', 'pouf', cx, y0 + t, iw - 10, pTop - y0 - t, Math.min(dd - 20, 450), Math.min(dd - 20, 450) / 2 + 20);
      if (c.bb === 'cons') { const yc = clamp(c.bh, y0 + 300, yU - 300), ch = 200;
        A({ name: nm + ' konsolun üstü', shape: 'rect', w: iw, h: dd - zb0, x: cx, y: yc - t, z: zb0 + (dd - zb0) / 2 });
        A({ name: nm + ' konsolun altı', shape: 'rect', w: iw, h: dd - zb0, x: cx, y: yc - ch, z: zb0 + (dd - zb0) / 2 });
        drawers(nm + ' konsol siyirməsi', 1, x0, x1, yc - ch + t, yc - t, c, 1, false, [fx0, fx1]); }
      // asılqan rəfi (qarmaqların üstündə) və arxalıq
      const ySh = c.sh ? Math.min(yU - 280, Math.max(yS + 900, 1750)) : 0;
      if (c.sh) A({ name: nm + ' asılqan rəfi', shape: 'rect', w: iw - 2, h: Math.min(320, dd - 20), x: cx, y: ySh, z: zb0 + Math.min(320, dd - 20) / 2 });
      // arxalıq üst lövhənin (və ya üst dolabın altının) altında bitir
      const bY0 = hasB ? yS + (c.cush ? 60 : 0) : y0 + t, bY1 = c.uc ? yU : yT - t, bh = bY1 - bY0;
      // qarmaqlar (arxalığın önündə, bərabər aralıqla) və güzgü (oturacaqla qarmaqlar arasında)
      { const zb = c.back === 'slat' ? 2 * t : t, top = c.sh ? ySh : bY1, yh = Math.round(Math.min(top - 90, Math.max(bY0 + 700, 1750)));
        for (let k = 0; k < c.nh; k++) deco({ t: 'hook', x: Math.round((x0 + t + (k + 0.5) * iw / c.nh) * 10) / 10, y: yh, z: zb });
        if (c.mir && c.back !== 'soft') { const m0 = Math.max(bY0, pTop, c.bb === 'cons' ? clamp(c.bh, y0 + 300, yU - 300) : 0) + 200, m1 = (c.nh ? yh - 140 : top - 150), mh = Math.round(Math.min(1200, m1 - m0) / 10) * 10, mw = Math.round(Math.min(700, iw - 80) / 10) * 10;
          if (mh >= 300 && mw >= 250) deco({ t: 'mirror', x: cx, y: Math.round(m0 + (m1 - m0 - mh) / 2), w: mw, h: mh, z: zb, name: nm + ' güzgüsü' }); } }
      if (c.back === 'slat') { const rw = 40, rg = 20, n = Math.max(1, Math.floor((iw + rg) / (rw + rg))), s0 = (iw - (n * rw + (n - 1) * rg)) / 2;
        A({ name: nm + ' reyka arxalığı', shape: 'rect', w: iw, h: bh, orient: 'front', mat: g.bmat || 'back', x: cx, y: bY0, z: t / 2, edge: 0 });
        for (let r = 0; r < n; r++) A({ name: 'Reyka ' + (i + 1) + '.' + (r + 1), shape: 'rect', w: rw, h: bh, orient: 'front', mat: g.wmat || 'body', x: Math.round((x0 + t + s0 + r * (rw + rg) + rw / 2) * 10) / 10, y: bY0, z: t + t / 2 }); }
      else { A(Object.assign({ name: nm + ' arxalığı', shape: 'rect', w: iw, h: bh, orient: 'front', mat: 'facade', x: cx, y: bY0, z: t / 2, edge: 0 }, c.back === 'groove' ? { cnc: { p: 'lineV', f: 0 }, fac: true } : {}));
        if (c.back === 'soft') { const z0 = c.sh ? ySh : bY1, sY = Math.max(bY0, pTop), top0 = Math.min(z0, sY + 1400), m = w > 750 ? 2 : 1, rows = Math.max(1, Math.round((top0 - sY) / 380)), ph = (top0 - sY) / rows, pw = iw / m;
          for (let r = 0; r < rows; r++) for (let q = 0; q < m; q++) soft('Yumşaq panel ' + (i + 1) + '.' + (r * m + q + 1), 'panel', x0 + t + q * pw + pw / 2, sY + r * ph + 2, pw - 4, ph - 4, 40, t + 20); } }
    } else if (c.k === 'drw') {
      const yh = Math.min(H, y0 + c.h); box(nm, x0, x1, y0, yh, dd, bo); plinth(nm, x0, x1);
      drawers(nm + ' siyirməsi', c.n, x0, x1, y0, yh, c, 1, true, [fx0, fx1]);
    } else {
      box(nm, x0, x1, y0, yT, dd, bo); plinth(nm, x0, x1);
      for (let s = 1; s <= c.ns; s++) A({ name: nm + ' rəfi ' + s, shape: 'rect', w: iw - 2, h: dd - 20, r: c.rnd ? Math.min(150, Math.round((dd - 20) / 2)) : 0, x: cx, y: Math.round(y0 + s * (yT - t - y0) / (c.ns + 1)), z: (dd - 20) / 2 });
    }
  });
}
function hallDeco(g) { const out = []; if (!g || g.t !== 'hall') return out; hallPanels(Object.assign({}, g, hallNorm(g, null, g.v)), () => {}, o => out.push(o)); return out; }
// asılqan borusu, qarmaqlar, yumşaq panellər (m²), oturacaq döşəyi, LED — hesab üçün
function hallInfo(g) {
  const r = { rod: 0, hooks: 0, led: 0 }, t = 18; if (!g || !Array.isArray(g.cols)) return r;
  g.cols.forEach(c => { const iw = c.w - 2 * t;
    if (c.k === 'wd' && c.in !== 'shelf') r.rod += c.in === 'rod2' ? 2 * iw : iw;
    if (c.k === 'nic') { r.hooks += c.nh; if (c.led) r.led += iw; } });
  r.led = Math.round(r.led / 100) / 10; return r;
}
const HALL_V = {
  classic: { ft: 'velur', fc: '#8b8f94', label: 'Klassik: güzgülü qapılar + işıqlı niş', H: 2600, top: 450, cols: [{ k: 'wd', w: 1000, n: 2, bd: 320 }, { k: 'nic', w: 500, back: 'plain', bb: 'drw', bh: 460, nh: 0, uc: 380, led: true }, { k: 'wd', w: 500, n: 1, bd: 320 }],
    dr: { c0d0: { s: 'alu', gl: 'mirror', pc: 'white', pw: 45 }, c0d1: { s: 'alu', gl: 'mirror', pc: 'white', pw: 45 } }, dsty: 'xonca', dpat: 'classic' },
  hooks: { ft: 'velur', fc: '#8b8f94', label: 'Asılqanlı niş + güzgülü qapı', H: 2600, top: 500, cols: [{ k: 'wd', w: 900, n: 2, bd: 380 }, { k: 'wd', w: 450, n: 1, bd: 380 }, { k: 'nic', w: 900, back: 'plain', bb: 'drw', bh: 470, nh: 4, led: false }],
    dr: { c1d0: { s: 'alu', gl: 'mirror', pc: 'white', pw: 45 } }, dsty: 'xonca', dpat: 'frame' },
  reed: { ft: 'bukle', fc: '#d9d4cb', label: 'Daraqlı antresol + asma konsol', H: 2700, top: 450, cols: [{ k: 'wd', w: 1000, n: 2, in: 'rod' }, { k: 'nic', w: 700, back: 'plain', bb: 'cons', bh: 800, nh: 0, led: true, dc: true }],
    dr: { c0t0: { s: 'cnc', o: '' }, c0t1: { s: 'cnc', o: '' }, c1t0: { s: 'cnc', o: '' }, c1t1: { s: 'cnc', o: '' } }, dsty: 'flat', dpat: 'reedFull' },
  soft: { ft: 'velur', fc: '#8b8f94', label: 'Yumşaq panelli niş + komod', H: 2400, top: 400, cols: [{ k: 'nic', w: 600, back: 'soft', bb: 'door', bh: 450, nh: 4, sh: true, led: false }, { k: 'drw', w: 450, h: 900, n: 4 }],
    smat: 'ldsp-grey', dr: {}, dsty: 'flat' },
  mirror: { ft: 'bukle', fc: '#a99880', label: 'Güzgülü qapı + yivli niş', H: 2600, top: 450, cols: [{ k: 'wd', w: 550, n: 1, bd: 430 }, { k: 'nic', w: 1100, back: 'groove', bb: 'drw', bh: 430, nh: 4, led: false }],
    dr: { c0d0: { s: 'alu', gl: 'mirror', pc: 'white', pw: 45 } }, dsty: 'xonca', dpat: 'frame' },
  slatDark: { ft: 'velur', fc: '#5c6066', label: 'Reyka divar + boz dolab', H: 2700, top: 450, cols: [{ k: 'wd', w: 1000, n: 2, bd: 320 }, { k: 'nic', w: 650, back: 'slat', bb: 'pouf', bh: 450, nh: 4, led: true, tp: false }],
    wmat: 'ldsp-walnut', bmat: 'ldsp-black', dr: {}, dsty: 'flat' },
  slatLight: { ft: 'bukle', fc: '#d9d4cb', label: 'Reyka + oturacaq + güzgü (açıq palıd)', H: 2600, top: 0, cols: [{ k: 'wd', w: 550, n: 1 }, { k: 'nic', w: 750, back: 'slat', bb: 'open', bh: 450, nh: 2, led: true }, { k: 'drw', w: 600, h: 600, n: 2 }],
    wmat: 'ldsp-sonoma', bmat: 'ldsp-sonoma', dr: { c0d0: { s: 'glass', gl: 'mirror' } }, dsty: 'flat' },
  round: { ft: 'velur', fc: '#c9a43a', label: 'Oval rəflər + güzgülü dolab + rəngli niş', H: 2600, top: 0, cols: [{ k: 'opn', w: 350, ns: 4, rnd: true }, { k: 'wd', w: 1000, n: 2 }, { k: 'nic', w: 650, back: 'soft', bb: 'door', bh: 450, nh: 3, uc: 450, led: false }],
    smat: 'ldsp-craft', dr: { c1d0: { s: 'glass', gl: 'mirror' }, c1d1: { s: 'glass', gl: 'mirror' } }, dsty: 'flat' },
  slatHooks: { ft: 'bukle', fc: '#8b8f94', label: 'Reyka + asılqan rəfi + ayaqqabılıq', H: 2700, top: 500, cols: [{ k: 'wd', w: 900, n: 2, bd: 350 }, { k: 'nic', w: 650, back: 'slat', bb: 'open', bh: 480, nh: 0, sh: true, led: true, tp: false }],
    wmat: 'ldsp-walnut', bmat: 'ldsp-walnut', dr: {}, dsty: 'flat' },
};
// şablon → material və tutacaq
const HALL_TPL = { classic: { facade: 'ldsp-white', body: 'ldsp-white', handle: { id: 'bar-128', fin: 'gold' } }, hooks: { facade: 'ldsp-white', body: 'ldsp-white', handle: { id: 'bar-160', fin: 'black' } },
  reed: { facade: 'ldsp-cream', body: 'ldsp-cream', handle: { id: 'bar-896', fin: 'black' } }, soft: { facade: 'ldsp-white', body: 'ldsp-white', handle: { id: 'push' } },
  mirror: { facade: 'ldsp-white', body: 'ldsp-white', handle: { id: 'bar-160', fin: 'black' } }, slatDark: { facade: 'ldsp-anthr', body: 'ldsp-anthr', handle: { id: 'bar-896', fin: 'black' } },
  slatLight: { facade: 'ldsp-sonoma', body: 'ldsp-sonoma', handle: { id: 'push' } }, round: { facade: 'ldsp-white', body: 'ldsp-sonoma', handle: { id: 'bar-128', fin: 'black' } },
  slatHooks: { facade: 'ldsp-grey', body: 'ldsp-grey', handle: { id: 'bar-896', fin: 'black' } } };
const HALL_KIND = { hallClassic: 'classic', hallHooks: 'hooks', hallReed: 'reed', hallSoft: 'soft', hallMirror: 'mirror', hallSlatDark: 'slatDark', hallSlatLight: 'slatLight', hallRound: 'round', hallSlatHooks: 'slatHooks' };
/* Qarderoblar (yataq otağı): 30 müasir model — giriş dolabının sütunlu qurucusu ilə (sütun: qapılı dolab, niş, komod, açıq rəf; antresol).
   [ad, açıqlama, {H, D, top, cols, dr, dsty, dpat, gold, ...}, [fasad, korpus, tutacaq, rəng]] */
const AM = (pc, pw) => ({ s: 'alu', gl: 'mirror', pc, pw: pw || 45 }), AG = (gl, pc, pw) => ({ s: 'alu', gl, pc, pw: pw || 20 }), GM = { s: 'glass', gl: 'mirror' };
const drAll = (keys, d) => Object.fromEntries(keys.map(k => [k, Object.assign({}, d)]));
const WR_DEF = [
  ['WhiteGold', 'Ağ, qızılı uzun tutacaq, 4 qapı', 'Tavana qədər 4 qapı, antresol, asılqan + rəflər, qızılı 896 mm tutacaq',
    { H: 2700, top: 450, cols: [{ k: 'wd', w: 900, n: 2, in: 'rod' }, { k: 'wd', w: 900, n: 2, in: 'mix' }] }, ['ldsp-white', 'ldsp-white', 'bar-896', 'gold']],
  ['Cashmere', 'Kaşemir, tutacaqsız, 6 qapı', 'Krem (kaşemir) 3 sütun, push-to-open, altda siyirmələr, antresol',
    { H: 2700, top: 450, cols: [{ k: 'wd', w: 800, n: 2, in: 'rod' }, { k: 'wd', w: 800, n: 2, in: 'shelf', bd: 300 }, { k: 'wd', w: 800, n: 2, in: 'rod2' }] }, ['ldsp-cream', 'ldsp-cream', 'push']],
  ['Fluted', 'Rifli (daraq) qapılar, qoz', 'Bütün qapılar daraq frezli, qoz dekor, uzun qara tutacaq',
    { H: 2600, top: 450, cols: [{ k: 'wd', w: 900, n: 2, in: 'rod' }, { k: 'wd', w: 900, n: 2, in: 'mix' }, { k: 'wd', w: 450, n: 1, in: 'shelf' }], dsty: 'xonca', dpat: 'reedFull' }, ['ldsp-walnut', 'ldsp-walnut', 'bar-640', 'black']],
  ['MirrorOak', 'Güzgülü orta qapılar + palıd', 'Kənarlarda Halifax palıd, ortada şampan profilli güzgü qapılar',
    { H: 2600, top: 450, cols: [{ k: 'wd', w: 800, n: 2, in: 'rod' }, { k: 'wd', w: 900, n: 2, in: 'mix' }, { k: 'wd', w: 800, n: 2, in: 'rod' }], dr: { c1d0: AM('champ'), c1d1: AM('champ') } }, ['ldsp-halifax', 'ldsp-halifax', 'bar-320', 'black']],
  ['Graphite', 'Qrafit şüşə vitrin + antrasit', 'Ortada qara profilli qrafit şüşə qapılar (rəflər görünür), yanlarda antrasit',
    { H: 2700, top: 450, cols: [{ k: 'wd', w: 900, n: 2, in: 'rod' }, { k: 'wd', w: 900, n: 2, in: 'shelf' }, { k: 'wd', w: 900, n: 2, in: 'rod2' }], dr: { c1d0: AG('graphite', 'black'), c1d1: AG('graphite', 'black') } }, ['ldsp-anthr', 'ldsp-anthr', 'edge-400', 'black']],
  ['Bronze', 'Bürünc şüşə + kaşemir', 'Bürünc tonlu şüşə, şampan profil, krem gövdə, altda siyirmələr',
    { H: 2600, top: 450, cols: [{ k: 'wd', w: 800, n: 2, in: 'rod' }, { k: 'wd', w: 900, n: 2, in: 'shelf', bd: 300 }, { k: 'wd', w: 800, n: 2, in: 'rod' }], dr: { c1d0: AG('bronze', 'champ'), c1d1: AG('bronze', 'champ') } }, ['ldsp-cream', 'ldsp-cream', 'bar-448', 'champagne']],
  ['Vanity', 'Makiyaj masalı qarderob', 'Ortada güzgülü, işıqlı niş və siyirməli asma konsol (makiyaj masası), yanlarda dolablar',
    { H: 2600, top: 450, cols: [{ k: 'wd', w: 900, n: 2, in: 'rod' }, { k: 'nic', w: 1000, back: 'plain', bb: 'cons', bh: 760, nh: 0, uc: 450, mir: true, led: true }, { k: 'wd', w: 900, n: 2, in: 'mix' }] }, ['ldsp-white', 'ldsp-white', 'knob-30', 'gold']],
  ['TvNiche', 'TV nişli qarderob, venge', 'Ortada yivli arxalıqlı TV nişi, altında siyirmələr, işıqlı; yanlarda dolablar',
    { H: 2600, top: 450, cols: [{ k: 'wd', w: 800, n: 2, in: 'rod' }, { k: 'nic', w: 1100, back: 'groove', bb: 'drw', bh: 500, nh: 0, uc: 500, led: true, cush: false }, { k: 'wd', w: 800, n: 2, in: 'shelf' }] }, ['ldsp-wenge', 'ldsp-wenge', 'bar-320', 'black']],
  ['OpenEnds', 'Oval açıq rəfli uclar', 'İki kənarda oval künclü açıq rəflər, ortada 4 qapı — ağ + Sonoma',
    { H: 2400, top: 0, cols: [{ k: 'opn', w: 350, ns: 5, rnd: true }, { k: 'wd', w: 900, n: 2, in: 'rod' }, { k: 'wd', w: 900, n: 2, in: 'mix' }, { k: 'opn', w: 350, ns: 5, rnd: true }] }, ['ldsp-white', 'ldsp-sonoma', 'bar-160', 'black']],
  ['Arch', 'Tağlı xonça, adaçayı yaşıl', 'Tağlı CNC naxış, Sage Green, bürünc knopkalar',
    { H: 2600, top: 450, cols: [{ k: 'wd', w: 900, n: 2, in: 'rod' }, { k: 'wd', w: 900, n: 2, in: 'mix' }], dsty: 'xonca', dpat: 'arch' }, ['egg-U638', 'egg-U638', 'knob-30', 'brass']],
  ['Neoclassic', 'Neoklassik: ağ + qızılı patina', 'Oval künclü ikiqat xonça, qızılı patina, antresol, qızılı knopka',
    { H: 2800, top: 500, cols: [{ k: 'wd', w: 900, n: 2, in: 'rod' }, { k: 'wd', w: 900, n: 2, in: 'mix' }, { k: 'wd', w: 900, n: 2, in: 'rod' }], dsty: 'xonca', dpat: 'neoRound', gold: true }, ['ldsp-white', 'ldsp-white', 'knob-35', 'gold']],
  ['Shaker', 'Shaker çərçivəli, kaşemir boz', 'Çərçivəli (shaker) qapılar, Cashmere Grey, bürünc reylinq',
    { H: 2600, top: 450, cols: [{ k: 'wd', w: 800, n: 2, in: 'rod' }, { k: 'wd', w: 800, n: 2, in: 'shelf', bd: 300 }], dsty: 'xonca', dpat: 'shaker' }, ['egg-U702', 'egg-U702', 'bar-160', 'brass']],
  ['BlackGold', 'Qara mat + qızılı profil', 'Qara qapılar, tavandan döşəməyə qızılı uzun tutacaq, iki sıra asılqan',
    { H: 2700, top: 450, cols: [{ k: 'wd', w: 900, n: 2, in: 'rod2' }, { k: 'wd', w: 900, n: 2, in: 'mix' }] }, ['ldsp-black', 'ldsp-black', 'bar-896', 'gold']],
  ['Japandi', 'Japandi: palıd + krem, açıq niş', 'Krem qapılar, palıd gövdə, ortada işıqlı açıq niş, dəri tutacaqlar',
    { H: 2400, top: 0, cols: [{ k: 'wd', w: 800, n: 2, in: 'rod' }, { k: 'nic', w: 600, back: 'plain', bb: 'drw', bh: 450, nh: 0, uc: 0, led: true, cush: false }, { k: 'wd', w: 800, n: 2, in: 'mix' }] }, ['ldsp-cream', 'ldsp-halifax', 'leather-128', 'black']],
  ['Chevron', 'Ziqzaq (yolka), Artisan palıd', 'Yolka naxışlı CNC qapılar, Artisan palıd, tutacaqsız',
    { H: 2600, top: 450, cols: [{ k: 'wd', w: 900, n: 2, in: 'rod' }, { k: 'wd', w: 900, n: 2, in: 'mix' }], dsty: 'xonca', dpat: 'chevron' }, ['ldsp-artisan', 'ldsp-artisan', 'push']],
  ['RibsBeige', 'Sıx rifli, bej', 'Sıx rifli fasadlar, Camè Beige, qızılı qısa tutacaq, antresol',
    { H: 2700, top: 450, cols: [{ k: 'wd', w: 800, n: 2, in: 'rod' }, { k: 'wd', w: 800, n: 2, in: 'mix' }, { k: 'wd', w: 450, n: 1, in: 'shelf' }], dsty: 'xonca', dpat: 'ribs' }, ['egg-U216', 'egg-U216', 'bar-128', 'gold']],
  ['DrawerTower', 'Ortada siyirməli komod', 'Ortada 5 siyirməli komod və üstündə açıq rəf, yanlarda iki dolab',
    { H: 2400, top: 0, cols: [{ k: 'wd', w: 900, n: 2, in: 'rod' }, { k: 'drw', w: 600, h: 1000, n: 5 }, { k: 'wd', w: 900, n: 2, in: 'mix' }] }, ['ldsp-grey', 'ldsp-white', 'bar-192', 'black']],
  ['Kids', 'Uşaq otağı: rəngli, oxu künclü', 'Mentol qapılar, oval rəflər, yumşaq oturacaqlı oxu nişi',
    { H: 2400, top: 0, cols: [{ k: 'opn', w: 350, ns: 4, rnd: true }, { k: 'wd', w: 800, n: 2, in: 'mix' }, { k: 'nic', w: 800, back: 'soft', bb: 'door', bh: 450, nh: 3, uc: 450, led: true, cush: true }], ft: 'velur', fc: '#d6a7a1' }, ['egg-U636', 'ldsp-white', 'knob-30', 'white']],
  ['MirrorFull', 'Tam güzgülü 3 qapı + siyirmələr', '3 güzgülü qapı (ağ profil), altda siyirmələr, antresol',
    { H: 2600, top: 450, cols: [{ k: 'wd', w: 1350, n: 3, in: 'mix', bd: 300 }], dr: { c0d0: AM('white'), c0d1: AM('white'), c0d2: AM('white') } }, ['ldsp-white', 'ldsp-white', 'edge-300', 'white']],
  ['Smoky', 'Tonlu şüşə, qara profil', 'Bütün qapılar tonlu şüşə, nazik qara profil — paltar butik kimi görünür',
    { H: 2600, top: 450, cols: [{ k: 'wd', w: 900, n: 2, in: 'rod' }, { k: 'wd', w: 900, n: 2, in: 'shelf' }, { k: 'wd', w: 900, n: 2, in: 'rod2' }], dr: drAll(['c0d0', 'c0d1', 'c1d0', 'c1d1', 'c2d0', 'c2d1'], AG('tinted', 'black')) }, ['ldsp-anthr', 'ldsp-black', 'edge-400', 'black']],
  ['GreyWalnut', 'Boz + qoz kombinasiya', 'Boz qapılar, qoz gövdə və açıq rəflər, kənar profil tutacaq',
    { H: 2600, top: 450, cols: [{ k: 'wd', w: 900, n: 2, in: 'rod' }, { k: 'opn', w: 450, ns: 5 }, { k: 'wd', w: 900, n: 2, in: 'mix' }] }, ['ldsp-grey', 'ldsp-walnut', 'edge-300', 'black']],
  ['Concrete', 'Beton + qara, loft üslub', 'Beton dekor qapılar, qara gövdə, uzun qara tutacaq',
    { H: 2600, top: 450, cols: [{ k: 'wd', w: 900, n: 2, in: 'rod' }, { k: 'wd', w: 900, n: 2, in: 'mix' }, { k: 'wd', w: 450, n: 1, in: 'shelf' }] }, ['ldsp-concrete', 'ldsp-black', 'bar-896', 'black']],
  ['Grid', 'Dörd kvadrat xonça, krem', 'Dörd kvadrat CNC naxış, krem, qızılı knopka, antresol',
    { H: 2700, top: 450, cols: [{ k: 'wd', w: 800, n: 2, in: 'rod' }, { k: 'wd', w: 800, n: 2, in: 'mix' }], dsty: 'xonca', dpat: 'grid' }, ['ldsp-cream', 'ldsp-cream', 'knob-30', 'gold']],
  ['Diamond', 'Romb çərçivə, Pearl Grey', 'Çərçivə + romb naxış, inci boz, şampan tutacaq',
    { H: 2600, top: 450, cols: [{ k: 'wd', w: 900, n: 2, in: 'rod' }, { k: 'wd', w: 900, n: 2, in: 'mix' }], dsty: 'xonca', dpat: 'neoDiamond' }, ['egg-U763', 'egg-U763', 'bar-160', 'champagne']],
  ['Wave', 'Dalğalı xətlər, ağ', 'Dalğa naxışlı CNC fasadlar, ağ, tutacaqsız, oval açıq uc',
    { H: 2400, top: 0, cols: [{ k: 'wd', w: 900, n: 2, in: 'rod' }, { k: 'wd', w: 900, n: 2, in: 'mix' }, { k: 'opn', w: 350, ns: 4, rnd: true }], dsty: 'xonca', dpat: 'wave' }, ['ldsp-white', 'ldsp-white', 'push']],
  ['SoftBench', 'Geyim otağı: yumşaq oturacaq', 'Ortada yumşaq panelli niş, oturacaq qutusu, qarmaqlar; yanlarda dolablar',
    { H: 2600, top: 450, cols: [{ k: 'wd', w: 900, n: 2, in: 'rod' }, { k: 'nic', w: 900, back: 'soft', bb: 'door', bh: 450, nh: 4, sh: true, led: true, cush: true }, { k: 'wd', w: 900, n: 2, in: 'mix' }], ft: 'bukle', fc: '#d9d4cb' }, ['ldsp-cream', 'ldsp-cream', 'bar-320', 'champagne']],
  ['SlatNiche', 'Reyka nişli + güzgü', 'Qoz reyka arxalıqlı işıqlı niş, güzgü, siyirmə; antrasit qapılar',
    { H: 2600, top: 450, cols: [{ k: 'wd', w: 900, n: 2, in: 'rod' }, { k: 'nic', w: 800, back: 'slat', bb: 'drw', bh: 450, nh: 0, mir: true, led: true, cush: false }, { k: 'wd', w: 900, n: 2, in: 'mix' }], wmat: 'ldsp-walnut', bmat: 'ldsp-black' }, ['ldsp-anthr', 'ldsp-anthr', 'bar-896', 'black']],
  ['DoubleRod', 'Praktik: iki sıra asılqan + rəflər', 'Köynək/pencək üçün iki sıra asılqan, rəfli bölmə, uzun paltar bölməsi',
    { H: 2600, top: 450, cols: [{ k: 'wd', w: 900, n: 2, in: 'rod2' }, { k: 'wd', w: 600, n: 1, in: 'shelf' }, { k: 'wd', w: 900, n: 2, in: 'rod' }] }, ['ldsp-white', 'ldsp-white', 'bar-160', 'chrome']],
  ['Compact', 'Kompakt: 2 qapı + siyirmə', 'Kiçik otaq üçün: 2 qapı, altda siyirmə, yanında açıq rəf',
    { H: 2200, top: 0, cols: [{ k: 'wd', w: 1000, n: 2, in: 'rod', bd: 250 }, { k: 'opn', w: 300, ns: 4 }] }, ['ldsp-sonoma', 'ldsp-sonoma', 'bar-128', 'black']],
  ['LuxGold', 'Lüks: güzgü + qızılı profil + vitrin', 'Kənarlarda qızılı profilli güzgü qapılar, ortada şəffaf şüşə vitrin, krem',
    { H: 2700, top: 500, cols: [{ k: 'wd', w: 900, n: 2, in: 'rod' }, { k: 'wd', w: 900, n: 2, in: 'shelf' }, { k: 'wd', w: 900, n: 2, in: 'rod' }], dr: { c0d0: AM('gold'), c0d1: AM('gold'), c1d0: AG('clear', 'gold'), c1d1: AG('clear', 'gold'), c2d0: AM('gold'), c2d1: AM('gold') } }, ['ldsp-cream', 'ldsp-cream', 'bar-448', 'gold']],
];
WR_DEF.forEach(([id, label, , g, T]) => { const v = 'wr' + id; HALL_V[v] = Object.assign({ ft: 'velur', fc: '#8b8f94', label, D: 600, dr: {}, dsty: 'flat' }, g);
  HALL_TPL[v] = { facade: T[0], body: T[1], handle: T[3] ? { id: T[2], fin: T[3] } : { id: T[2] } }; HALL_KIND['wr' + id] = v; });
const WR_KINDS = WR_DEF.map(d => 'wr' + d[0]);
WR_DEF.forEach(([id, label, desc]) => { PRESETS['wr' + id] = { label: 'Qarderob: ' + label, desc, free: true, make: () => freeTpl('wr' + id) }; });
/* Moydadır (vanna otağı tumbası): daş üstlük (mərmər / keramoqranit / kvars) + çanaq (üstə qoyulan / alttan / inteqrə);
   tumba — siyirmə, qapı, açıq rəf; asma, ayaqlı, sokollu və ya metal konsol; yanında penal / rəf; güzgü, kran, LED — 3D bəzək.
   Koordinat: x — soldan, y — döşəmədən, z — divardan (0) önə. */
const VAN_STONE = { carrara: ['Carrara (ağ, boz damar)', '#ecebe7', '#8d9095'], calacatta: ['Calacatta gold (ağ, qızılı damar)', '#f3f0ea', '#b39257'],
  statuario: ['Statuario (ağ, iri boz damar)', '#f6f5f2', '#6a6d72'], marquina: ['Nero Marquina (qara, ağ damar)', '#1e1e20', '#e6e4df'],
  grey: ['Pietra grey (tünd boz)', '#5a5c5f', '#cfcfcd'], emperador: ['Emperador (qəhvəyi)', '#6a4a37', '#d8c2a3'], travertine: ['Travertin (bej, laylı)', '#d9c8ab', '#b59d78'],
  crema: ['Crema marfil (krem)', '#e8dcc7', '#c6b08c'], verde: ['Verde (yaşıl mərmər)', '#2f4a3f', '#d2dbd2'], white: ['Ağ (damarsız)', '#f3f2ef', ''], concrete: ['Beton görünüşlü', '#9d9b96', ''] };
const VAN_TOP = { marble: { name: 'Mərmər', t: 20, price: 280 }, kgr: { name: 'Keramoqranit', t: 12, price: 170 }, quartz: { name: 'Kvars (aqlomerat)', t: 20, price: 300 } };
const VAN_BT = { vessel: 'Üstə qoyulan çanaq', under: 'Alttan quraşdırılan çanaq', integ: 'İnteqrə çanaq (daşın özündən)' };
const VAN_BTP = { vessel: ['Çanaq üstə qoyulan (keramika) + klik-klak drenaj', 150], under: ['Çanaq alttan quraşdırılan (keramika) + sifon', 120], integ: ['İnteqrə çanaq (daşdan yığma) + gizli drenaj', 250] };
const VAN_BS = { round: 'Dairəvi', oval: 'Oval', rect: 'Düzbucaqlı', square: 'Kvadrat' };
// çanağın ölçüsü: [en, dərinlik, hündürlük]
const VAN_BDIM = { vessel: { round: [420, 420, 150], oval: [520, 360, 140], rect: [500, 360, 130], square: [400, 400, 120] },
  under: { round: [400, 400, 180], oval: [500, 370, 190], rect: [480, 340, 180], square: [380, 380, 170] },
  integ: { round: [400, 400, 120], oval: [520, 360, 130], rect: [560, 340, 110], square: [400, 380, 110] } };
const VAN_BC = { white: ['Ağ', '#f6f6f3'], black: ['Mat qara', '#232325'], grey: ['Boz', '#9a9c9e'], beige: ['Bej', '#d8c9b0'], stone: ['Üstlüyün daşı', ''] };
const VAN_MT = { wall: 'Asma (divardan)', legs: 'Ayaqlı', plinth: 'Döşəmədə (sokollu)', frame: 'Metal konsol (çərçivə)' };
const VAN_FR = { drw: 'Siyirmələr', door: 'Qapılar', drwOpen: 'Siyirmə + altda açıq rəf', open: 'Açıq rəflər', none: 'Tumbasız (yalnız üstlük)' };
const VAN_SH = { rect: 'Düz', rad: 'Yumru künclü üstlük', pill: 'Kapsul (iki ucu yumru)', endL: 'Sol ucu yumru', endR: 'Sağ ucu yumru' };
const VAN_SD = { none: 'Yoxdur', shelf: 'Açıq rəf (üstlüyün altında)', drw: 'Siyirmə sütunu (üstlüyün altında)', door: 'Qapılı sütun (üstlüyün altında)', tall: 'Hündür penal (qapılı)', tallG: 'Hündür penal (rifli şüşə qapı)', tallO: 'Hündür açıq rəf' };
const VAN_MIR = { none: 'Yoxdur', round: 'Dairə', arch: 'Tağlı', pill: 'Kapsul (oval)', rect: 'Düzbucaqlı' };
const VAN_FC = { deck: 'Üstlükdə', wall: 'Divardan' };
const VAN_DEF = { W: 900, H: 450, D: 480, mt: 'wall', TH: 850, lh: 250, leg: 'taper', lf: 'gold', pl: 80, fr: 'drw', nd: 2, nc: 0, sh: 'rect', stk: 'marble', stc: 'carrara', tt: 0, ap: 0, bsh: 0,
  bt: 'vessel', bs: 'oval', bc: 'white', nb: 1, fc: 'deck', ff: 'chrome', mir: 'round', mled: false, led: false, sd: 'none', sp: 'R', sw: 350, th2: 1600, mf: 'black' };
function vanNorm(g0, S, v) {
  const V = Object.assign({}, VAN_DEF, VAN_V[v] || {}), q = k => g0[k] === undefined ? V[k] : g0[k], pick = (k, M) => M[q(k)] ? q(k) : V[k], b = k => { const x = q(k); return !!(+x || x === true); };
  const o = { W: clamp(num(q('W')), 400, 3000), H: clamp(num(q('H')), 120, 900), D: clamp(num(q('D')), 300, 700), mt: pick('mt', VAN_MT), TH: clamp(num(q('TH')), 500, 1100), lh: clamp(num(q('lh')), 60, 700),
    leg: LEG_BY[q('leg')] ? q('leg') : V.leg, lf: LEG_FIN[q('lf')] ? q('lf') : V.lf, pl: clamp(num(q('pl')), 0, 200), fr: pick('fr', VAN_FR), nd: clamp(int(q('nd')), 1, 4), nc: clamp(int(q('nc')), 0, 4),
    sh: pick('sh', VAN_SH), stk: pick('stk', VAN_TOP), stc: pick('stc', VAN_STONE), ap: clamp(num(q('ap')), 0, 250), bsh: clamp(num(q('bsh')), 0, 300),
    bt: pick('bt', VAN_BT), bs: pick('bs', VAN_BS), bc: pick('bc', VAN_BC), nb: clamp(int(q('nb')), 1, 2), fc: pick('fc', VAN_FC), ff: LEG_FIN[q('ff')] ? q('ff') : V.ff,
    mir: pick('mir', VAN_MIR), mled: b('mled'), led: b('led'), sd: pick('sd', VAN_SD), sp: q('sp') === 'L' ? 'L' : 'R', sw: clamp(num(q('sw')), 200, 700), th2: clamp(num(q('th2')), 800, 2400),
    mf: LEG_FIN[q('mf')] ? q('mf') : V.mf };
  penDrNorm(Object.assign({}, V, g0), o);
  o.tt = num(q('tt')) >= 10 ? clamp(num(q('tt')), 10, 60) : VAN_TOP[o.stk].t;
  if (o.sh !== 'rect' && o.sh !== 'rad') o.ap = 0;   // yumru ucda bort əyilmir
  if (o.ap && o.ap < o.tt + 20) o.ap = 0;            // bort üstlükdən ən azı 20 mm hündür olmalıdır
  if (o.mt === 'frame') { if (o.fr !== 'drw') o.fr = 'none'; if (o.sh === 'pill' || o.sh === 'endL' || o.sh === 'endR') o.sh = 'rad'; if (['shelf', 'drw', 'door'].includes(o.sd)) o.sd = 'none'; }
  if (o.fr === 'none' && o.mt !== 'frame') { o.mt = 'wall'; if (['shelf', 'drw', 'door'].includes(o.sd)) o.sd = 'none'; }
  if (o.nb === 2 && o.W < 1100) o.nb = 1;
  return o;
}
// ümumi ölçülər: üstlüyün hündürlüyü, tumbanın altı, dərinlik, zonalar
function vanGeo(g) {
  const t = 18, tt = g.tt, D = g.D, W = g.W, ap = g.ap, apIn = ap ? ap - tt : 0, inSide = ['shelf', 'drw', 'door'].includes(g.sd);
  const TH = g.mt === 'legs' && g.fr !== 'none' ? g.lh + g.H + tt : g.mt === 'plinth' && g.fr !== 'none' ? g.pl + g.H + tt : g.TH;
  const yU = TH - tt, y0 = yU - g.H, zf = ap ? D - tt - 3 : D - 15, dc = zf - t;
  const round = g.sh === 'pill' ? 'LR' : g.sh === 'endL' ? 'L' : g.sh === 'endR' ? 'R' : '', r = Math.round(dc / 2);
  let cx0 = ap ? tt + 2 : 0, cx1 = ap ? W - tt - 2 : W;
  if (g.mt === 'frame') { cx0 = 35; cx1 = W - 35; }
  if (round.includes('L')) cx0 = Math.round(D / 2); if (round.includes('R')) cx1 = W - Math.round(D / 2);
  let b0 = cx0, b1 = cx1, s0 = 0, s1 = 0;
  if (inSide) { if (g.sp === 'R') { s0 = cx1 - g.sw; s1 = cx1; b1 = s0; } else { s0 = cx0; s1 = cx0 + g.sw; b0 = s1; } }
  return { t, tt, D, W, ap, apIn, TH, yU, y0, zf, dc, round, r, cx0, cx1, b0, b1, s0, s1, inSide };
}
function vanBasins(g, G) {
  G = G || vanGeo(g);
  // alttan / inteqrə çanaq tumbanın üst plankaları (ön və arxa, 70 mm) arasına sığmalıdır
  const inside = g.bt !== 'vessel' && g.fr !== 'none' && g.mt !== 'frame', bw = G.b1 - G.b0, n = g.nb, d0 = VAN_BDIM[g.bt][g.bs], w = Math.round(clamp(d0[0], 250, bw / n - 80)), d = Math.round(clamp(d0[1], 220, inside ? G.dc - 150 : G.D - 130)), h = d0[2];
  const deck = g.fc === 'deck', zb = d / 2 + (deck ? 95 : 35), zfr = G.D - 55 - d / 2, zc = inside ? Math.round(Math.max(G.dc / 2, d / 2 + 75)) : Math.round(Math.max(zb, Math.min(zfr, G.D / 2 + 25)));
  return Array.from({ length: n }, (_, i) => ({ x: Math.round(G.b0 + bw * (2 * i + 1) / (2 * n)), z: zc, w: g.bs === 'round' ? Math.min(w, d) : w, d: g.bs === 'round' ? Math.min(w, d) : g.bs === 'square' ? Math.min(w, d) : d, h }));
}
function vanPanels(g, F, Dc) {
  const deco = typeof Dc === 'function' ? Dc : () => {};
  const G = vanGeo(g), { t, tt, D, W, TH, yU, y0, zf, dc } = G, A = F, r1 = v => Math.round(v * 10) / 10;
  const stone = VAN_STONE[g.stc] || VAN_STONE.carrara, sfp = { stk: g.stk, stc: g.stc, st: tt };
  const B = vanBasins(g, G);
  // daş üstlük: çanaq / kran üçün deşiklər (üstlüyün mərkəzinə görə)
  const holes = [];
  B.forEach(q => {
    if (g.bt === 'vessel') holes.push({ x: q.x - W / 2, z: q.z - D / 2, w: 50, d: 50, s: 'round' });
    else holes.push({ x: q.x - W / 2, z: q.z - D / 2, w: q.w - (g.bt === 'under' ? 50 : 0), d: q.d - (g.bt === 'under' ? 50 : 0), s: g.bs === 'oval' ? 'oval' : g.bs === 'round' ? 'round' : 'rect' });
    if (g.fc === 'deck') holes.push({ x: q.x - W / 2, z: Math.round(q.z - q.d / 2 - (g.bt === 'vessel' ? 45 : 50)) - D / 2, w: 35, d: 35, s: 'round' });
  });
  const rTop = g.sh === 'pill' ? D / 2 : g.sh === 'rad' ? 40 : 0;
  A(Object.assign({ name: 'Daş üstlük', shape: 'stone', w: W, h: D, r: rTop, orient: 'flat', x: W / 2, y: yU, z: D / 2, holes, miter: G.ap ? (W + 2 * D) / 1000 : 0 }, sfp, G.round === 'L' || G.round === 'R' ? { half: G.round } : {}));
  if (G.ap) { const ah = G.ap - tt;
    A(Object.assign({ name: 'Daş bort (ön)', shape: 'stone', w: W, h: ah, orient: 'front', x: W / 2, y: yU - ah, z: D - tt / 2 }, sfp));
    [tt / 2, W - tt / 2].forEach((x, i) => A(Object.assign({ name: 'Daş bort (' + (i ? 'sağ' : 'sol') + ' yan)', shape: 'stone', w: D - tt, h: ah, orient: 'side', x, y: yU - ah, z: (D - tt) / 2 }, sfp))); }
  if (g.bsh) A(Object.assign({ name: 'Daş arxa bort', shape: 'stone', w: W, h: g.bsh, orient: 'front', x: W / 2, y: TH, z: tt / 2 }, sfp));
  // çanaqlar
  B.forEach((q, i) => A({ name: 'Çanaq' + (B.length > 1 ? ' ' + (i + 1) : ''), shape: 'basin', bt: g.bt, bs: g.bs, bc: g.bt === 'integ' ? 'stone' : g.bc, bcol: g.bt === 'integ' || g.bc === 'stone' ? stone[1] : VAN_BC[g.bc][1],
    w: q.w, h: q.d, bh: q.h, x: q.x, y: g.bt === 'vessel' ? TH : yU - q.h, z: q.z }));
  // kran, güzgü — yalnız 3D bəzək
  B.forEach(q => { if (g.fc === 'wall') deco({ t: 'faucet', ft: 'wall', x: q.x, y: Math.round(TH + (g.bt === 'vessel' ? q.h : 0) + 150), z: 0, reach: q.z, fin: g.ff });
    else deco({ t: 'faucet', ft: g.bt === 'vessel' ? 'tall' : 'deck', x: q.x, y: TH, z: Math.round(q.z - q.d / 2 - (g.bt === 'vessel' ? 45 : 50)), reach: g.bt === 'vessel' ? q.d / 2 + 30 : q.d / 2 - 10, fin: g.ff }); });
  if (g.mir !== 'none') { const mz = (g.nb === 2 ? B : [{ x: (G.b0 + G.b1) / 2 }]), cw = (G.b1 - G.b0) / mz.length, yb = TH + g.bsh + (g.fc === 'wall' ? 420 : 260);
    mz.forEach((q, i) => { let w, h; if (g.mir === 'round') { w = h = Math.round(clamp(cw - 150, 450, 800) / 10) * 10; } else if (g.mir === 'arch') { w = Math.round(clamp(cw - 150, 400, 700) / 10) * 10; h = Math.round(w * 1.45 / 10) * 10; }
      else if (g.mir === 'pill') { w = Math.round(clamp(cw - 200, 380, 600) / 10) * 10; h = Math.round(Math.min(1100, w * 1.7) / 10) * 10; } else { w = Math.round(clamp(cw - 100, 450, 1400) / 10) * 10; h = 800; }
      deco({ t: 'mirror', sh: g.mir, x: Math.round(q.x), y: Math.round(yb), w, h, z: 3, led: g.mled, name: 'Güzgü' + (mz.length > 1 ? ' ' + (i + 1) : '') + ' (' + VAN_MIR[g.mir].toLowerCase() + ')' }); }); }
  // asma qutu / tumba: yanlar, alt, üstdə ön və arxa planka (çanaq üçün ortası açıq), arxa HDF
  const box = (pre, x0, x1, ya, yb2, d, o) => { const w = x1 - x0, ys = g.mt === 'plinth' && !(o && o.hang) ? 0 : ya;
    A({ name: pre + ' sol yan', shape: 'rect', w: d, h: yb2 - ys, orient: 'side', x: x0 + t / 2, y: ys, z: d / 2 });
    A({ name: pre + ' sağ yan', shape: 'rect', w: d, h: yb2 - ys, orient: 'side', x: x1 - t / 2, y: ys, z: d / 2 });
    A({ name: pre + ' altı', shape: 'rect', w: w - 2 * t, h: d, x: x0 + w / 2, y: ya, z: d / 2 });
    if (o && o.top) A({ name: pre + ' üstü', shape: 'rect', w: w - 2 * t, h: d, x: x0 + w / 2, y: yb2 - t, z: d / 2 });
    else [d - 35, 35].forEach((zz, k) => A({ name: pre + ' üst planka (' + (k ? 'arxa' : 'ön') + ')', shape: 'rect', w: w - 2 * t, h: 70, x: x0 + w / 2, y: yb2 - t, z: zz }));
    A({ name: pre + ' arxası', shape: 'rect', w: w - 2, h: yb2 - ya - 2, orient: 'front', mat: 'back', x: x0 + w / 2, y: ya + 1, z: -2, edge: 0, note: o && o.pipe ? 'Su və kanalizasiya boruları üçün deşik yerində açılır' : undefined });
    if (g.mt === 'plinth' && !(o && o.hang) && g.pl > 0) A({ name: pre + ' sokolu', shape: 'rect', w: w - 2 * t, h: g.pl, orient: 'front', x: x0 + w / 2, y: 0, z: d - 30 - t / 2, edge: 0.4 });
    if (g.mt === 'legs' && !(o && o.hang)) { const L0 = LEG_BY[g.leg] || LEGS[0], ld = L0.d, n = w > 1300 ? 3 : 2;
      for (let k = 0; k < n; k++) [d - 40, 40].forEach(zz => A({ name: pre + ' ayağı', shape: 'leg', leg: g.leg, fin: g.lf, w: ld, h: g.lh, x: r1(x0 + 40 + k * (w - 80) / (n - 1)), y: 0, z: zz })); } };
  // siyirmələr: fasad + qutu; sifon üçün qutunun arxasında U-kəsik; çanaq tumbaya girirsə yuxarı qutu alçalır (yer qalmırsa — saxta fasad)
  const intr = g.bt === 'vessel' ? 0 : Math.max(...B.map(q => q.h)) + 15;
  const drawers = (pre, x0, x1, fy0, fy1, n, m, pipe, ytop) => { const yT = ytop || yU; const dh = (fy1 - fy0) / n, dw = (x1 - x0) / m, iw = x1 - x0 - 2 * t, sw = (iw - (m - 1) * t) / m, sl = Math.max(250, Math.floor((dc - 30) / 50) * 50);
    // arakəsmə qutunun altı ilə üstünün arasında (asma qutuda — öz altının üstündən başlayır, üstünə girmir)
    const yP = ytop ? fy0 + t : Math.max(y0 + t, fy0), hP = Math.min(Math.round(fy1 - fy0 - 2 * t), Math.floor(yT - t - yP));
    for (let q = 1; q < m; q++) A({ name: pre + ' arakəsməsi ' + q, shape: 'rect', w: dc - 20, h: hP, orient: 'side', x: r1(x0 + t + q * (sw + t) - t / 2), y: yP, z: (dc - 20) / 2 });
    for (let j = 0; j < n; j++) for (let k = 0; k < m; k++) {
      const top = j === n - 1, nm2 = pre + (n * m > 1 ? ' ' + ((n - 1 - j) * m + k + 1) : ''), zy0 = fy0 + j * dh, by = Math.round(Math.max(zy0, y0 + t) + 15);
      let bh = clamp(Math.round((dh - (j ? 0 : t) - 60) / 10) * 10, 60, 250);
      if (top) bh = Math.min(bh, Math.floor((yT - t - (pipe ? intr : 0) - 15 - by) / 10) * 10);
      const fo = { name: nm2, shape: 'rect', w: Math.round(dw - 3), h: Math.round(dh - 3), orient: 'front', mat: 'facade', x: r1(x0 + k * dw + dw / 2), y: r1(zy0 + 1.5), z: zf - t / 2, fac: true };
      if (bh < 70) { A(Object.assign(fo, { name: pre + ' — saxta fasad (çanaq önü)' + (m > 1 ? ' ' + (k + 1) : '') })); continue; }
      const bw = sw - 26, bx0 = x0 + t + k * (sw + t) + 13, z1 = dc, z0 = dc - sl;
      [bx0 + t / 2, bx0 + bw - t / 2].forEach(xx => A({ name: nm2 + ': qutu yanı', shape: 'rect', w: sl, h: bh, orient: 'side', x: r1(xx), y: by, z: (z0 + z1) / 2, edge: 0.4 }));
      A({ name: nm2 + ': qutu önü', shape: 'rect', w: Math.round(bw - 2 * t), h: bh, orient: 'front', x: r1(bx0 + bw / 2), y: by, z: z1 - t / 2, edge: 0.4 });
      A({ name: nm2 + ': qutu arxası' + (pipe ? ' (U-kəsik)' : ''), shape: 'rect', w: Math.round(bw - 2 * t), h: bh, orient: 'front', x: r1(bx0 + bw / 2), y: by, z: z0 + t / 2, edge: 0.4, note: pipe ? 'Sifon borusu üçün ortada U-kəsik ~180 mm enində' : undefined });
      A({ name: nm2 + ': qutu dibi', shape: 'rect', w: Math.round(bw - 2), h: sl - 2, mat: 'back', x: r1(bx0 + bw / 2), y: by - 4, z: (z0 + z1) / 2, edge: 0 });
      A(Object.assign(fo, { hw: 'drawer', sl })); } };
  const doors = (pre, x0, x1, fy0, fy1, n) => { const dw = (x1 - x0) / n;
    for (let j = 0; j < n; j++) A({ name: pre + (n > 1 ? ' ' + (j + 1) : ''), shape: 'rect', w: Math.round(dw - 3), h: Math.round(fy1 - fy0 - 3), orient: 'front', mat: 'facade', x: r1(x0 + j * dw + dw / 2), y: r1(fy0 + 1.5), z: zf - t / 2, hw: 'door', hinge: n === 1 ? (g.sp === 'L' ? 'R' : 'L') : j < n / 2 ? 'L' : 'R', fac: true }); };
  const fy1 = yU - G.apIn - 2, fy0b = g.mt === 'plinth' ? Math.max(y0, g.pl) : y0;
  // metal konsol: 4 dirək, üstdə və altda çərçivə, altda rəf, önündə dəsmal borusu
  if (g.mt === 'frame') { const pr = METAL_BY['20x20'], a = pr.a, xs = [25, W - 25], zs = [25, D - 25], yr = yU - a, yl = 150;
    xs.forEach(x => zs.forEach(z => A({ name: 'Konsol dirəyi', shape: 'tube', prof: '20x20', axis: 'y', w: yU, x, y: 0, z, fin: g.mf })));
    [yr, yl].forEach(yy => { zs.forEach(z => A({ name: 'Konsol tiri (uzununa)', shape: 'tube', prof: '20x20', axis: 'x', w: W - 50 - a, x: W / 2, y: yy, z, fin: g.mf }));
      xs.forEach(x => A({ name: 'Konsol tiri (eninə)', shape: 'tube', prof: '20x20', axis: 'z', w: D - 50 - a, x, y: yy, z: D / 2, fin: g.mf })); });
    A({ name: 'Konsolun alt rəfi', shape: 'rect', w: W - 50 - a, h: D - 50 - a, x: W / 2, y: yl + a, z: D / 2, edge: -1 });
    deco({ t: 'bar', x0: 25, x1: W - 25, y: 420, z: D - 25 + 40, fin: g.mf });
    if (g.fr === 'drw') { const x0 = 25 + a / 2 + 2, x1 = W - 25 - a / 2 - 2, yb = yU - a; box('Asma siyirmə qutusu', x0, x1, yb - g.H, yb, dc, { hang: true, pipe: true, top: true }); drawers('Siyirmə', x0, x1, yb - g.H, yb - 2, 1, x1 - x0 > 1000 ? 2 : 1, true, yb); }
    return; }
  if (g.fr === 'none') {   // tumbasız: daş üstlük gizli kronşteynlə divara, altında asma rəf
    A({ name: 'Asma rəf (gizli kronşteyn)', shape: 'rect', w: Math.round(G.b1 - G.b0 - 40), h: Math.round(D - 80), x: (G.b0 + G.b1) / 2, y: Math.round(TH - 470), z: Math.round((D - 80) / 2), edge: -1 });
    if (g.led) deco({ t: 'led', x0: G.b0 + 30, x1: G.b1 - 30, y: yU - 2, z: D - 40 });
  } else {
    // əsas tumba
    const bx0 = G.b0, bx1 = G.b1, bwid = bx1 - bx0;
    box('Tumba', bx0, bx1, y0, yU, dc, { pipe: true });
    if (g.fr === 'drw') drawers('Siyirmə', bx0, bx1, fy0b, fy1, g.nd, g.nc || (bwid > 1500 ? 3 : bwid > 1000 ? 2 : 1), true);
    else if (g.fr === 'door') { const n = g.nc || (bwid <= 500 ? 1 : bwid <= 1100 ? 2 : bwid <= 1600 ? 3 : 4);
      A({ name: 'Tumba rəfi (sifonun önündə)', shape: 'rect', w: Math.round(bwid - 2 * t - 2), h: Math.round(dc / 2 - 10), x: (bx0 + bx1) / 2, y: Math.round(y0 + (yU - y0) * 0.42), z: Math.round(dc - dc / 4 - 10) });
      doors('Tumba qapısı', bx0, bx1, fy0b, fy1, n); }
    else if (g.fr === 'drwOpen') { const hd = clamp(Math.round((fy1 - fy0b) * 0.5), 150, 280), ym = fy1 - hd - 1.5;
      A({ name: 'Tumba ara panel (siyirmə altı)', shape: 'rect', w: Math.round(bwid - 2 * t), h: dc, x: (bx0 + bx1) / 2, y: Math.round(ym - t), z: dc / 2 });
      drawers('Siyirmə', bx0, bx1, ym, fy1, 1, g.nc || (bwid > 1100 ? 2 : 1), true); }
    else A({ name: 'Tumba rəfi (sifonun önündə)', shape: 'rect', w: Math.round(bwid - 2 * t - 2), h: Math.round(dc / 2 - 10), x: (bx0 + bx1) / 2, y: Math.round((y0 + yU) / 2), z: Math.round(dc - dc / 4 - 10) });
    if (g.led) deco({ t: 'led', x0: bx0 + 30, x1: bx1 - 30, y: y0 - 2, z: dc - 40 });
    // yumru uclar: yarımdairə açıq rəflər (alt, orta), arası nazik dirək yoxdur — rəflər tumbanın yanına bərkidilir
    if (G.round) [['L', bx0], ['R', bx1]].forEach(([s, xe]) => { if (!G.round.includes(s)) return; const rr = G.r;
      [y0, Math.round((y0 + yU) / 2) - t / 2].forEach((yy, k) => A({ name: 'Yumru uc rəfi (' + (s === 'L' ? 'sol' : 'sağ') + ') ' + (k + 1), shape: 'dshape', w: dc, h: rr, orient: 'flat', rot: s === 'R' ? 90 : -90, x: r1(s === 'R' ? xe + rr / 2 : xe - rr / 2), y: yy, z: dc / 2 })); });
    // yan bölmə (eyni üstlüyün altında)
    if (G.inSide) { const pre = 'Yan bölmə'; box(pre, G.s0, G.s1, y0, yU, dc, {});
      if (g.sd === 'shelf') A({ name: pre + ' rəfi', shape: 'rect', w: Math.round(G.s1 - G.s0 - 2 * t - 2), h: dc - 20, x: (G.s0 + G.s1) / 2, y: Math.round((y0 + yU) / 2), z: (dc - 20) / 2 });
      else if (g.sd === 'drw') drawers('Yan siyirmə', G.s0, G.s1, fy0b, fy1, Math.max(2, Math.min(4, Math.round((fy1 - fy0b) / 170))), 1, false);
      else { A({ name: pre + ' rəfi', shape: 'rect', w: Math.round(G.s1 - G.s0 - 2 * t - 2), h: dc - 20, x: (G.s0 + G.s1) / 2, y: Math.round((y0 + yU) / 2), z: (dc - 20) / 2 }); doors(pre + ' qapısı', G.s0, G.s1, fy0b, fy1, 1); } }
  }
  // hündür penal / açıq rəf: tumbanın yanında, ayrıca (10 mm ara)
  if (/^tall/.test(g.sd)) { const pw = g.sw, pd = Math.min(350, dc), pb = g.mt === 'wall' || g.mt === 'frame' || g.fr === 'none' ? (g.mt === 'frame' ? 150 : Math.min(y0, TH - 470)) : g.mt === 'legs' ? g.lh : g.pl,
      x0 = g.sp === 'R' ? W + 10 : -10 - pw, x1 = x0 + pw, pre = g.sd === 'tallO' ? 'Hündür rəf' : 'Penal', ya = g.mt === 'plinth' ? g.pl : pb, ph = g.mt === 'plinth' ? g.th2 - ya : g.th2;   // sokolda: th2 — ümumi hündürlük
    box(pre, x0, x1, ya, ya + ph, pd, { top: true });
    const yS = penalDrw(A, { pre, cx: (x0 + x1) / 2, iw: pw - 2 * t, fcx: (x0 + x1) / 2, fw: pw - 3, ya, top: ya + ph, n: g.pdn, dh: g.pdh, d: pd, zf: pd + t / 2, t }), ph2 = ya + ph - yS;
    const ns = Math.max(2, Math.round(ph2 / 380) - 1);
    for (let s = 1; s <= ns; s++) A({ name: pre + ' rəfi ' + s, shape: 'rect', w: Math.round(pw - 2 * t - 2), h: pd - 20, x: (x0 + x1) / 2, y: Math.round(yS + s * ph2 / (ns + 1)), z: (pd - 20) / 2 });
    if (g.sd !== 'tallO') { const zfp = pd + t / 2, o = { name: pre + ' qapısı', shape: 'rect', w: Math.round(pw - 3), h: Math.round(ph2 - 3), orient: 'front', mat: 'facade', x: (x0 + x1) / 2, y: yS + 1.5, z: zfp, hw: 'door', hinge: g.sp === 'R' ? 'R' : 'L', fac: true };
      if (g.sd === 'tallG') Object.assign(o, { dst: 'alu', gl: 'fluted', pfc: g.ff === 'gold' || g.ff === 'brass' ? 'gold' : 'black', pfw: 20 }); A(o); } }
}
function vanDeco(g) { const out = []; if (!g || g.t !== 'van') return out; vanPanels(Object.assign({}, g, vanNorm(g, null, g.v)), () => {}, o => out.push(o)); return out; }
// şablonlar (30): material, tutacaq — VAN_TPL
const VAN_V = {
  float: { label: 'Asma, 2 siyirmə, Carrara + oval çanaq', W: 900, H: 460, fr: 'drw', nd: 2, stc: 'carrara', bt: 'vessel', bs: 'oval', mir: 'round', mled: true, led: true },
  floatOak: { label: 'Palıd: siyirmə + açıq rəf, Calacatta keramoqranit bortlu', W: 1000, H: 520, fr: 'drwOpen', stk: 'kgr', stc: 'calacatta', ap: 100, bt: 'under', bs: 'rect', mir: 'arch', mled: true },
  reed: { label: 'Daraq fasad, qara Marquina, qızılı kran', W: 800, H: 520, fr: 'door', stc: 'marquina', bt: 'vessel', bs: 'round', bc: 'black', ff: 'gold', mir: 'arch', dsty: 'xonca', dpat: 'reedFull' },
  pill: { label: 'Kapsul: iki ucu yumru açıq rəflər', W: 1200, H: 480, fr: 'drw', nd: 2, sh: 'pill', stc: 'travertine', bt: 'vessel', bs: 'round', bc: 'beige', ff: 'brass', mir: 'pill' },
  pillLegs: { label: 'Kapsul, qızılı ayaqlı', W: 1200, H: 500, mt: 'legs', lh: 330, leg: 'round', lf: 'gold', fr: 'door', sh: 'pill', stc: 'calacatta', bt: 'under', bs: 'oval', ff: 'gold', mir: 'round' },
  console: { label: 'Qızılı metal konsol + ağ mərmər', W: 900, D: 500, mt: 'frame', fr: 'none', mf: 'gold', sh: 'rad', stc: 'statuario', bt: 'vessel', bs: 'oval', ff: 'gold', mir: 'arch' },
  consoleDrw: { label: 'Qara konsol + asma siyirmə, qara mərmər', W: 1000, D: 500, H: 180, mt: 'frame', fr: 'drw', mf: 'black', stc: 'marquina', bt: 'vessel', bs: 'square', bc: 'white', ff: 'black', fc: 'wall', mir: 'rect' },
  kgrApron: { label: 'Keramoqranit 150 mm bort + inteqrə çanaq', W: 1000, H: 450, fr: 'drw', nd: 1, stk: 'kgr', stc: 'statuario', ap: 150, bt: 'integ', bs: 'rect', ff: 'black', mir: 'round', mled: true, led: true },
  double: { label: 'İkiqat çanaq 1400, 4 siyirmə', W: 1400, H: 500, fr: 'drw', nd: 2, nb: 2, stc: 'carrara', bt: 'under', bs: 'oval', mir: 'arch' },
  doubleVessel: { label: 'İkiqat üstə qoyulan çanaq 1600, palıd', W: 1600, H: 480, fr: 'drw', nd: 2, nc: 3, nb: 2, stk: 'quartz', stc: 'white', bt: 'vessel', bs: 'square', ff: 'black', mir: 'rect', led: true },
  tallL: { label: 'Tumba + rifli şüşə qapılı penal (sol)', W: 800, H: 500, fr: 'drw', nd: 2, sd: 'tallG', sp: 'L', sw: 350, th2: 1600, stk: 'kgr', stc: 'carrara', ap: 60, bt: 'under', bs: 'rect', mir: 'rect' },
  tallR: { label: 'Tumba + hündür açıq rəf (sağ)', W: 800, H: 480, fr: 'door', sd: 'tallO', sp: 'R', sw: 300, th2: 1500, stc: 'crema', bt: 'vessel', bs: 'round', mir: 'round' },
  sideShelf: { label: 'Tumba + yan açıq rəf (bir üstlük)', W: 1200, H: 480, fr: 'drw', nd: 2, sd: 'shelf', sp: 'R', sw: 300, stc: 'grey', bt: 'vessel', bs: 'rect', bc: 'white', ff: 'black', mir: 'rect' },
  sideDrw: { label: 'Qapılı tumba + yan siyirmə sütunu', W: 1200, H: 750, fr: 'door', sd: 'drw', sp: 'L', sw: 400, mt: 'plinth', pl: 80, stk: 'quartz', stc: 'white', bt: 'under', bs: 'rect', mir: 'rect' },
  classic: { label: 'Klassik: xonçalı qapılar, ceyran ayaq', W: 1000, H: 640, mt: 'legs', lh: 190, leg: 'cabriole', lf: 'gold', fr: 'door', stc: 'calacatta', ap: 0, bt: 'under', bs: 'oval', ff: 'gold', mir: 'arch', dsty: 'xonca', dpat: 'neoRound', gold: true },
  retro: { label: 'Retro: konus ayaq, 3 siyirmə, travertin', W: 800, H: 600, mt: 'legs', lh: 230, leg: 'taper', lf: 'gold', fr: 'drw', nd: 3, stc: 'travertine', bt: 'vessel', bs: 'round', bc: 'beige', ff: 'brass', mir: 'round' },
  plinth: { label: 'Döşəmədə, sokollu, 3 siyirmə, kvars', W: 1000, H: 730, mt: 'plinth', pl: 100, fr: 'drw', nd: 3, stk: 'quartz', stc: 'carrara', bt: 'under', bs: 'rect', mir: 'rect' },
  arch: { label: 'Tağlı xonça qapılar, adaçayı yaşıl', W: 900, H: 540, fr: 'door', stc: 'white', bt: 'under', bs: 'oval', ff: 'brass', mir: 'arch', dsty: 'xonca', dpat: 'arch' },
  ribs: { label: 'Sıx rifli siyirmələr, travertin, kapsul güzgü', W: 1000, H: 480, fr: 'drw', nd: 2, stc: 'travertine', bt: 'vessel', bs: 'oval', bc: 'beige', ff: 'brass', mir: 'pill', dsty: 'xonca', dpat: 'ribs', led: true },
  mini: { label: 'Mini (qonaq WC) 500, bir qapı', W: 500, H: 450, D: 400, fr: 'door', stc: 'carrara', bt: 'vessel', bs: 'square', mir: 'round' },
  miniOpen: { label: 'Mini açıq rəfli, qoz + dairə çanaq', W: 600, H: 400, D: 420, fr: 'open', stc: 'grey', bt: 'vessel', bs: 'round', ff: 'black', mir: 'round' },
  wave: { label: 'Dalğalı xətli siyirmələr, krem', W: 900, H: 480, fr: 'drw', nd: 2, stc: 'crema', bt: 'under', bs: 'oval', ff: 'gold', mir: 'arch', dsty: 'xonca', dpat: 'wave' },
  chevron: { label: 'Ziqzaq (yolka) qapılar, Emperador', W: 900, H: 520, fr: 'door', stc: 'emperador', bt: 'vessel', bs: 'round', bc: 'black', ff: 'black', mir: 'round', dsty: 'xonca', dpat: 'chevron' },
  open: { label: 'Spa: açıq rəflər, ayaqlı, palıd', W: 1000, H: 520, mt: 'legs', lh: 310, leg: 'square', lf: 'oak', fr: 'open', stc: 'travertine', bt: 'vessel', bs: 'rect', bc: 'white', ff: 'black', mir: 'rect' },
  endR: { label: 'Sağ ucu yumru rəfli, 2 siyirmə', W: 1100, H: 480, fr: 'drw', nd: 2, sh: 'endR', stc: 'statuario', bt: 'vessel', bs: 'oval', ff: 'gold', mir: 'round', mled: true },
  slab: { label: 'Monolit daş + asma rəf (tumbasız)', W: 1000, D: 480, fr: 'none', stk: 'kgr', stc: 'concrete', ap: 160, bt: 'integ', bs: 'rect', ff: 'black', fc: 'wall', mir: 'rect', mled: true, led: true },
  lux: { label: 'Lüks 1800: iki inteqrə çanaq, bort, LED', W: 1800, H: 480, fr: 'drw', nd: 2, nc: 3, nb: 2, stk: 'kgr', stc: 'calacatta', ap: 120, bt: 'integ', bs: 'rect', ff: 'gold', mir: 'round', mled: true, led: true },
  grid: { label: 'Dörd kvadrat qapılar, boz mərmər', W: 800, H: 540, fr: 'door', stc: 'grey', bt: 'vessel', bs: 'round', bc: 'white', ff: 'chrome', mir: 'pill', dsty: 'xonca', dpat: 'grid' },
  verde: { label: 'Yaşıl mərmər + qızılı, dairəvi xonça', W: 900, H: 500, fr: 'door', stc: 'verde', bt: 'vessel', bs: 'oval', bc: 'white', ff: 'gold', mir: 'arch', dsty: 'xonca', dpat: 'circle', gold: true },
  hairpin: { label: 'Hairpin ayaqlı, 1 siyirmə, beton görünüş', W: 900, H: 220, mt: 'legs', lh: 620, leg: 'hairpin', lf: 'black', fr: 'drw', nd: 1, stc: 'concrete', bt: 'vessel', bs: 'round', bc: 'grey', ff: 'black', mir: 'round' },
};
// şablon → fasad / korpus materialı, tutacaq
const VAN_TPL = { float: ['ldsp-white', 'ldsp-white', { id: 'push' }], floatOak: ['ldsp-sonoma', 'ldsp-sonoma', { id: 'push' }], reed: ['ldsp-walnut', 'ldsp-walnut', { id: 'knob-30', fin: 'gold' }],
  pill: ['ldsp-cream', 'ldsp-cream', { id: 'push' }], pillLegs: ['ldsp-white', 'ldsp-white', { id: 'knob-30', fin: 'gold' }], console: ['ldsp-sonoma', 'ldsp-sonoma', { id: 'push' }],
  consoleDrw: ['ldsp-walnut', 'ldsp-walnut', { id: 'bar-128', fin: 'black' }], kgrApron: ['ldsp-anthr', 'ldsp-anthr', { id: 'push' }], double: ['ldsp-white', 'ldsp-white', { id: 'bar-160', fin: 'gold' }],
  doubleVessel: ['ldsp-artisan', 'ldsp-artisan', { id: 'push' }], tallL: ['ldsp-white', 'ldsp-white', { id: 'bar-128', fin: 'black' }], tallR: ['ldsp-walnut', 'ldsp-walnut', { id: 'knob-30', fin: 'black' }],
  sideShelf: ['ldsp-halifax', 'ldsp-halifax', { id: 'bar-160', fin: 'black' }], sideDrw: ['ldsp-grey', 'ldsp-grey', { id: 'bar-128', fin: 'chrome' }], classic: ['ldsp-white', 'ldsp-white', { id: 'knob-30', fin: 'gold' }],
  retro: ['ldsp-walnut', 'ldsp-walnut', { id: 'knob-30', fin: 'gold' }], plinth: ['ldsp-anthr', 'ldsp-anthr', { id: 'bar-160', fin: 'black' }], arch: ['egg-U604', 'egg-U604', { id: 'knob-30', fin: 'brass' }],
  ribs: ['ldsp-craft', 'ldsp-craft', { id: 'push' }], mini: ['ldsp-white', 'ldsp-white', { id: 'knob-30', fin: 'chrome' }], miniOpen: ['ldsp-walnut', 'ldsp-walnut', { id: 'push' }],
  wave: ['ldsp-cream', 'ldsp-cream', { id: 'knob-30', fin: 'gold' }], chevron: ['ldsp-wenge', 'ldsp-wenge', { id: 'push' }], open: ['ldsp-sonoma', 'ldsp-sonoma', { id: 'push' }],
  endR: ['ldsp-white', 'ldsp-sonoma', { id: 'push' }], slab: ['ldsp-walnut', 'ldsp-walnut', { id: 'push' }], lux: ['ldsp-black', 'ldsp-black', { id: 'push' }],
  grid: ['ldsp-grey', 'ldsp-grey', { id: 'knob-30', fin: 'chrome' }], verde: ['ldsp-white', 'ldsp-white', { id: 'knob-30', fin: 'gold' }], hairpin: ['ldsp-halifax', 'ldsp-halifax', { id: 'bar-128', fin: 'black' }] };
const VAN_KIND = Object.fromEntries(Object.keys(VAN_V).map(k => ['van' + k[0].toUpperCase() + k.slice(1), k]));
// moydadır şablonları → PRESETS (izahı parametrlərdən)
Object.keys(VAN_KIND).forEach(k => { const v = VAN_KIND[k], g = Object.assign({}, VAN_DEF, VAN_V[v]), st = VAN_TOP[g.stk].name + ' ' + VAN_STONE[g.stc][0].replace(/ \(.*$/, '');
  PRESETS[k] = { label: VAN_V[v].label, desc: [VAN_MT[g.mt], g.fr === 'drw' ? g.nd * (g.nc || 1) > 1 ? 'siyirmələr' : 'siyirmə' : VAN_FR[g.fr].toLowerCase(), st + (g.ap ? ', ' + g.ap + ' mm bort' : ''), VAN_BT[g.bt].toLowerCase() + (g.nb > 1 ? ' ×2' : '')].join(' · '), free: true, make: () => freeTpl(k) }; });
/* Trümo (güzgülü makiyaj masası): LDSP üstlük, siyirməli tumba(lar), ortada diz yeri (+ mərkəzi siyirmə), güzgü (divarda və ya lövhədə, üçqanadlı),
   Hollywood lampaları, LED, üstündə rəf qüllələri, yanında hündür penal (güzgü qapılı), altında pufik.
   Koordinat: x — soldan, y — döşəmədən, z — divardan (0) önə. Standart: üstlük 750 mm, dərinlik 400–450, diz yeri ən azı 500 en və 600 hündürlük. */
const TRU_MT = { floor: 'Döşəmədə (tumbalar yerə)', legs: 'Ayaqlı', wall: 'Asma (divardan)', frame: 'Metal karkas' };
const TRU_PED = { L: 'Solda tumba', R: 'Sağda tumba', LR: 'İki tumba', none: 'Tumbasız' };
const TRU_PK = { drw: 'Siyirmələr', mix: 'Siyirmə + qapı', door: 'Qapı', open: 'Açıq rəflər' };
const TRU_MIR = { none: 'Yoxdur', rect: 'Düzbucaqlı', round: 'Dairə', oval: 'Oval (ellips)', blob: 'Dalğalı (asimmetrik)', arch: 'Tağlı', pill: 'Kapsul (oval)', tri: 'Üç qanadlı (trilyaj)' };
// yazı masası (penalın o biri tərəfində) və penalın bölgüsü — forma bu seçimləri özü yazır (api sətrinə toxunulmur)
const TRU_DSU = { gable: 'Yan dayaq (panel)', ped: 'Siyirməli tumba', wall: 'Asma (divardan)' };
const TRU_DSF = { none: 'Yoxdur', plank: 'Düz asma rəf', round: 'Yumru künclü rəf', box: 'Yanlı qutu rəf' };
const TRU_DSA = { far: 'Kənarda', center: 'Ortada', near: 'Penalın yanında' };
const TRU_TSP = { one: 'Bir qapı', two: 'Aşağı + yuxarı qapı' };
const TRU_MM = { wall: 'Divarda', board: 'Lövhədə (masaya bərkidilir)' };
const TRU_SUP = { none: 'Yoxdur', shelf: 'Yanlarda açıq rəflər', cab: 'Yanlarda qapılı dolabçalar', bridge: 'Rəflər + üstdə körpü rəf' };
const TRU_TC = { none: 'Yoxdur', L: 'Solda', R: 'Sağda' };
const TRU_TK = { mirror: 'Güzgü qapılı', door: 'Qapılı', glass: 'Şüşə qapılı (vitrin)', open: 'Açıq rəflər' };
const TRU_DEF = { W: 1200, D: 450, TH: 750, H: 300, mt: 'floor', lh: 180, leg: 'taper', lf: 'gold', pl: 60, ped: 'R', pk: 'drw', pw: 400, nd: 3, cd: true, cdh: 120, tk: false, rad: false,
  mir: 'rect', mm: 'wall', mw: 0, mh: 0, mled: false, bulb: false, led: false, ff: 'gold', sup: 'none', sw2: 300, sh2: 700, sd2: 250, tc: 'none', tw: 450, th2: 2000, tk2: 'mirror',
  pouf: true, ft: 'velur', fc: '#d9d4cb', mf: 'gold', tpd: 0, tsp: 'one', tlh: 0, tns: 0,
  drp: '', drmat: '', dk: false, dw: 1200, dd: 0, dth: 0, dsu: 'gable', dpw: 400, dnd: 3, dcd: true, dcdh: 120, dsf: 'plank', dsn: 1, dsl: 800, dsd: 200, dsy: 450, dsg: 320, dsa: 'far' };
function truNorm(g0, S, v) {
  const V = Object.assign({}, TRU_DEF, TRU_V[v] || {}), q = k => g0[k] === undefined ? V[k] : g0[k], pick = (k, M) => M[q(k)] ? q(k) : V[k], b = k => { const x = q(k); return !!(+x || x === true); };
  const o = { W: clamp(num(q('W')), 600, 2400), D: clamp(num(q('D')), 300, 650), TH: clamp(num(q('TH')), 600, 850), H: clamp(num(q('H')), 150, 600), mt: pick('mt', TRU_MT), lh: clamp(num(q('lh')), 80, 600),
    leg: LEG_BY[q('leg')] ? q('leg') : V.leg, lf: LEG_FIN[q('lf')] ? q('lf') : V.lf, pl: clamp(num(q('pl')), 0, 150), ped: pick('ped', TRU_PED), pk: pick('pk', TRU_PK), pw: clamp(num(q('pw')), 250, 600),
    nd: clamp(int(q('nd')), 1, 5), cd: b('cd'), cdh: clamp(num(q('cdh')), 80, 200), tk: b('tk'), rad: b('rad'), mir: pick('mir', TRU_MIR), mm: pick('mm', TRU_MM), mw: clamp(num(q('mw')), 0, 2000), mh: clamp(num(q('mh')), 0, 1600),
    mled: b('mled'), bulb: b('bulb'), led: b('led'), ff: LEG_FIN[q('ff')] ? q('ff') : V.ff, sup: pick('sup', TRU_SUP), sw2: clamp(num(q('sw2')), 180, 500), sh2: clamp(num(q('sh2')), 300, 1300), sd2: clamp(num(q('sd2')), 150, 400),
    tc: pick('tc', TRU_TC), tw: clamp(num(q('tw')), 300, 700), th2: clamp(num(q('th2')), 1200, 2600), tk2: pick('tk2', TRU_TK), pouf: b('pouf'),
    ft: FAB_BY[q('ft')] ? q('ft') : V.ft, fc: /^#[0-9a-f]{6}$/i.test(q('fc') || '') ? String(q('fc')).toLowerCase() : V.fc, mf: LEG_FIN[q('mf')] ? q('mf') : V.mf,
    tpd: num(q('tpd')) > 0 ? clamp(num(q('tpd')), 250, 700) : 0, tsp: pick('tsp', TRU_TSP), tlh: num(q('tlh')) > 0 ? clamp(num(q('tlh')), 300, 1500) : 0, tns: clamp(int(q('tns')), 0, 8),
    dk: b('dk'), dw: clamp(num(q('dw')), 600, 2400), dd: num(q('dd')) > 0 ? clamp(num(q('dd')), 400, 800) : 0, dth: num(q('dth')) > 0 ? clamp(num(q('dth')), 600, 850) : 0, dsu: pick('dsu', TRU_DSU),
    dpw: clamp(num(q('dpw')), 300, 600), dnd: clamp(int(q('dnd')), 1, 5), dcd: b('dcd'), dcdh: clamp(num(q('dcdh')), 80, 200), dsf: pick('dsf', TRU_DSF), dsn: clamp(int(q('dsn')), 1, 5),
    drp: q('drp') === 'flat' || CNC_IDS.includes(q('drp')) ? q('drp') : '', drmat: typeof q('drmat') === 'string' && (!S || S.materials.some(m => m.id === q('drmat'))) ? String(q('drmat')).slice(0, 40) : '',
    dsl: clamp(num(q('dsl')), 300, 2400), dsd: clamp(num(q('dsd')), 120, 400), dsy: clamp(num(q('dsy')), 150, 1200), dsg: clamp(num(q('dsg')), 200, 600), dsa: pick('dsa', TRU_DSA) };
  penDrNorm(Object.assign({}, V, g0), o);
  if (o.dk && o.tc === 'none') o.tc = 'R';                                  // masa penalın o biri tərəfindədir: penal yoxdursa sağda qoyulur
  if (o.dsl > o.dw) o.dsl = o.dw;
  if (o.dsu === 'ped' && o.dw < o.dpw + 500) { o.dpw = Math.max(300, Math.floor((o.dw - 500) / 10) * 10); if (o.dw < o.dpw + 500) o.dsu = 'gable'; }
  if (o.ped === 'LR' && o.W < 2 * o.pw + 500) o.pw = Math.max(250, Math.floor((o.W - 500) / 2 / 10) * 10);
  if (o.ped !== 'none' && o.ped !== 'LR' && o.W < o.pw + 450) o.pw = Math.max(250, Math.floor((o.W - 450) / 10) * 10);
  if (o.sup !== 'none' && o.W - 2 * o.sw2 < 400) o.sw2 = Math.max(180, Math.floor((o.W - 400) / 2 / 10) * 10);
  if (o.mir === 'tri') o.mm = 'wall';
  return o;
}
// ümumi ölçülər: üstlüyün altı, tumbaların yeri, diz yeri, güzgü zonası
function truGeo(g) {
  const t = 18, W = g.W, D = g.D, TH = g.TH, yU = TH - t, yP = yU - (g.tk ? t : 0), dc = D - 20 - t, zf = dc + t / 2;
  const fr = g.mt === 'frame', a = fr ? (METAL_BY['20x20'] || { a: 20 }).a : 0, i0 = fr ? 25 + a / 2 + 2 : 0, i1 = fr ? W - 25 - a / 2 - 2 : W;
  const y0 = g.mt === 'floor' ? 0 : g.mt === 'legs' ? g.lh : yP - g.H;      // tumbanın altı
  const peds = []; if (g.ped === 'L' || g.ped === 'LR') peds.push({ s: 'L', x0: i0, x1: i0 + g.pw }); if (g.ped === 'R' || g.ped === 'LR') peds.push({ s: 'R', x0: i1 - g.pw, x1: i1 });
  const gable = g.mt === 'floor' && !peds.length;
  let kx0 = i0, kx1 = i1; peds.forEach(p => { if (p.s === 'L') kx0 = p.x1; else kx1 = p.x0; });
  if (!peds.length && g.mt === 'legs') { kx0 = 40 + t; kx1 = W - 40 - t; }
  if (gable) { kx0 = g._ng === 'L' ? 0 : t; kx1 = g._ng === 'R' ? W : W - t; }   // _ng: penala söykənən tərəf (yazı masası) — orada yan dayaq yoxdur
  const yT = fr ? yP - a : yP, cd = g.cd || (g.mt === 'wall' && !peds.length), apron = !peds.length && g.mt === 'legs', ah = cd ? g.cdh + 30 : 100;
  const cdy = cd ? yT - g.cdh - 3 : yT, kneeH = Math.round(apron ? yP - ah : cdy);
  const m0 = g.sup !== 'none' ? g.sw2 : 0, mx0 = m0, mx1 = W - m0;      // güzgü zonası (rəf qüllələrinin arası)
  return { t, W, D, TH, yU, yP, yT, dc, zf, y0, peds, apron, ah, gable, kx0, kx1, kneeW: Math.round(kx1 - kx0), kneeH, cd, cdy, mx0, mx1, fr, a };
}
// güzgülər: ölçü və yer (3D bəzək + şüşə sifarişi)
function truMirrors(g, G) {
  G = G || truGeo(g); if (g.mir === 'none') return [];
  const area = G.mx1 - G.mx0, cx = (G.mx0 + G.mx1) / 2, r10 = v => Math.round(v / 10) * 10, yb0 = G.TH + (g.mm === 'board' ? 70 : 150);
  let w, h;
  if (g.mir === 'round') w = h = r10(clamp(area - 150, 400, 900));
  else if (g.mir === 'arch') { w = r10(clamp(area - 150, 400, 800)); h = r10(Math.min(1300, w * 1.45)); }
  else if (g.mir === 'pill') { w = r10(clamp(area - 200, 380, 650)); h = r10(Math.min(1200, w * 1.75)); }
  else if (g.mir === 'oval') { w = r10(clamp(area - 150, 400, 800)); h = r10(Math.min(1200, w * 1.35)); }
  else if (g.mir === 'blob') { w = r10(clamp(area - 150, 450, 950)); h = r10(Math.min(1100, w * 0.92)); }
  else if (g.mir === 'tri') { w = r10(clamp(area * 0.45, 380, 650)); h = r10(Math.min(1000, w * 1.6)); }
  else { w = r10(clamp(area - 120, 400, 1400)); h = r10(clamp(w * 0.75, 600, 1000)); }
  if (g.mw) w = Math.min(g.mw, g.mir === 'tri' ? area / 2 : area); if (g.mh) h = g.mh; if (g.mir === 'round' && g.mw) h = w;
  const out = [{ sh: g.mir === 'tri' ? 'rect' : g.mir, x: Math.round(cx), y: Math.round(yb0), w: Math.round(w), h: Math.round(h), z: 3, name: 'Güzgü (' + TRU_MIR[g.mir].toLowerCase() + ')' }];
  if (g.mir === 'tri') { const ww = Math.round(w / 2), hh = Math.round(h * 0.85), A = 0.45, yb = Math.round(yb0 + (h - hh) / 2);
    out[0].name = 'Güzgü: orta qanad';
    [-1, 1].forEach(s => { const xe = cx + s * w / 2; out.push({ sh: 'rect', x: Math.round(xe + s * (ww / 2) * Math.cos(A)), y: yb, w: ww, h: hh, z: Math.round(3 + (ww / 2) * Math.sin(A)), ry: -s * A, name: 'Güzgü: ' + (s < 0 ? 'sol' : 'sağ') + ' qanad' }); }); }
  return out;
}
// penal və yazı masasının yeri (trümonun koordinatında): masa varsa penal aralıqsız, masa onun o biri tərəfində
function truDesk(g) {
  const pg = g.dk ? 0 : 10, R = g.tc === 'R', px0 = g.tc === 'none' ? null : R ? g.W + pg : -pg - g.tw, px1 = px0 === null ? null : px0 + g.tw;
  if (!g.dk || g.tc === 'none') return { pg, px0, px1, desk: null };
  const x0 = R ? px1 + pg : px0 - pg - g.dw;
  return { pg, px0, px1, desk: { x0, x1: x0 + g.dw, near: R ? 'L' : 'R', far: R ? 'R' : 'L', D: g.dd || g.D, TH: g.dth || g.TH } };
}
function truPanels(g, F, Dc) {
  const deco = typeof Dc === 'function' ? Dc : () => {};
  const G = truGeo(g), { t, W, D, TH, yU, yP, dc, zf } = G, A = F, r1 = v => Math.round(v * 10) / 10;
  // üstlük (qalınlaşdırılmış: altında ön və yan zolaqlar — 36 mm görünüş)
  A({ name: 'Üstlük', shape: 'rect', w: W, h: D, r: g.rad ? 60 : 0, orient: 'flat', x: W / 2, y: yU, z: D / 2, edge: 2 });
  if (g.tk) { A({ name: 'Üstlük qalınlaşdırma (ön)', shape: 'rect', w: W, h: 80, x: W / 2, y: yP, z: D - 40, edge: 2 });
    [40, W - 40].forEach((x, i) => A({ name: 'Üstlük qalınlaşdırma (' + (i ? 'sağ' : 'sol') + ')', shape: 'rect', w: 80, h: D - 80, x, y: yP, z: (D - 80) / 2, edge: 2 })); }
  // tumba: yanlar, alt, üst plankalar, arxa HDF; döşəmədə — sokol, ayaqlıda — ayaqlar
  const box = (pre, x0, x1, ya, yb, d, o) => { const w = x1 - x0, ys = g.mt === 'floor' && !(o && o.hang) ? 0 : ya;
    A({ name: pre + ' sol yan', shape: 'rect', w: d, h: yb - ys, orient: 'side', x: x0 + t / 2, y: ys, z: d / 2 });
    A({ name: pre + ' sağ yan', shape: 'rect', w: d, h: yb - ys, orient: 'side', x: x1 - t / 2, y: ys, z: d / 2 });
    A({ name: pre + ' altı', shape: 'rect', w: w - 2 * t, h: d, x: x0 + w / 2, y: ya, z: d / 2 });
    if (o && o.top) A({ name: pre + ' üstü', shape: 'rect', w: w - 2 * t, h: d, x: x0 + w / 2, y: yb - t, z: d / 2 });
    else [d - 40, 40].forEach((zz, k) => A({ name: pre + ' üst planka (' + (k ? 'arxa' : 'ön') + ')', shape: 'rect', w: w - 2 * t, h: 80, x: x0 + w / 2, y: yb - t, z: zz }));
    A({ name: pre + ' arxası', shape: 'rect', w: w - 2, h: yb - ya - 2, orient: 'front', mat: 'back', x: x0 + w / 2, y: ya + 1, z: -2, edge: 0 });
    if (g.mt === 'floor' && !(o && o.hang) && g.pl > 0) A({ name: pre + ' sokolu', shape: 'rect', w: w - 2 * t, h: g.pl, orient: 'front', x: x0 + w / 2, y: 0, z: d - 30 - t / 2, edge: 0.4 });
    if (g.mt === 'legs' && !(o && o.hang)) { const L0 = LEG_BY[g.leg] || LEGS[0], ld = L0.d;
      [x0 + 40, x1 - 40].forEach(xx => [d - 40, 40].forEach(zz => A({ name: pre + ' ayağı', shape: 'leg', leg: g.leg, fin: g.lf, w: ld, h: g.lh, x: r1(xx), y: 0, z: zz }))); } };
  const drawer = (nm, x0, x1, fy0, fy1, yMin, zMin, inner) => { const dw = x1 - x0, dh = fy1 - fy0, sl = Math.max(zMin ? 150 : 250, Math.floor((dc - Math.max(30, zMin || 0)) / 50) * 50), bw = dw - (inner ? 0 : 2 * t) - 26,   // inner: x0..x1 — yanların arasındakı boşluq (mərkəzi siyirmə), yoxsa tumbanın çöl eni
    bh = clamp(Math.round((fy1 - Math.max(fy0 + 20, (yMin || 0) + t + 12) - 35) / 10) * 10, 50, 250), by = Math.round(Math.max(fy0 + 20, (yMin || 0) + t + 12)), bx = x0 + dw / 2, z0 = dc - sl, z1 = dc;
    [bx - bw / 2 + t / 2, bx + bw / 2 - t / 2].forEach(xx => A({ name: nm + ': qutu yanı', shape: 'rect', w: sl, h: bh, orient: 'side', x: r1(xx), y: by, z: (z0 + z1) / 2, edge: 0.4 }));
    A({ name: nm + ': qutu önü', shape: 'rect', w: Math.round(bw - 2 * t), h: bh, orient: 'front', x: r1(bx), y: by, z: z1 - t / 2, edge: 0.4 });
    A({ name: nm + ': qutu arxası', shape: 'rect', w: Math.round(bw - 2 * t), h: bh, orient: 'front', x: r1(bx), y: by, z: z0 + t / 2, edge: 0.4 });
    A({ name: nm + ': qutu dibi', shape: 'rect', w: Math.round(bw - 2), h: sl - 2, mat: 'back', x: r1(bx), y: by - 4, z: (z0 + z1) / 2, edge: 0 }); return sl; };
  const front = (nm, x0, x1, fy0, fy1, o) => A(Object.assign({ name: nm, shape: 'rect', w: Math.round(x1 - x0 - 3), h: Math.round(fy1 - fy0 - 3), orient: 'front', mat: 'facade', x: r1((x0 + x1) / 2), y: r1(fy0 + 1.5), z: zf, fac: true }, o || {}));
  // metal karkas: 4 dirək, üstdə çərçivə, altda tir
  if (G.fr) { const xs = [25, W - 25], zs = [25, D - 25];
    xs.forEach(x => zs.forEach(z => A({ name: 'Karkas dirəyi', shape: 'tube', prof: '20x20', axis: 'y', w: yP, x, y: 0, z, fin: g.mf })));
    [yP - G.a, 150].forEach(yy => { zs.forEach(z => A({ name: 'Karkas tiri (uzununa)', shape: 'tube', prof: '20x20', axis: 'x', w: W - 50 - G.a, x: W / 2, y: yy, z, fin: g.mf }));
      xs.forEach(x => A({ name: 'Karkas tiri (eninə)', shape: 'tube', prof: '20x20', axis: 'z', w: D - 50 - G.a, x, y: yy, z: D / 2, fin: g.mf })); }); }
  // tumbalar
  G.peds.forEach(p => { const pre = 'Tumba (' + (p.s === 'L' ? 'sol' : 'sağ') + ')', ya = G.y0 + (g.mt === 'floor' ? g.pl : 0), hang = G.fr || g.mt === 'wall', yb = G.fr ? yP - G.a : yP, yb0 = hang ? yb - (G.fr ? g.H : yP - G.y0) : ya;
    box(pre, p.x0, p.x1, yb0, yb, dc, hang ? { hang: true } : null);
    const fy0 = yb0, fy1 = yb - 2, hh = fy1 - fy0, x0 = p.x0, x1 = p.x1, hinge = p.s === 'L' ? 'L' : 'R', yMin = yb0;
    const pk = g.pk === 'mix' && hh < 450 ? 'drw' : g.pk;   // alçaq asma tumbada qapı + siyirmə sığmır; siyirmə ən azı 110 mm
    if (pk === 'drw' || pk === 'mix') { const n = pk === 'mix' ? 1 : Math.min(g.nd, Math.max(1, Math.floor(hh / 110))), top = pk === 'mix' ? clamp(Math.round(hh * 0.3), 150, 220) : 0;
      if (pk === 'mix') { A({ name: pre + ' ara panel', shape: 'rect', w: Math.round(x1 - x0 - 2 * t), h: dc, x: (x0 + x1) / 2, y: Math.round(fy1 - top - t), z: dc / 2 });
        const nm = pre + ': siyirmə'; const sl = drawer(nm, x0, x1, fy1 - top, fy1, fy1 - top - t); front(nm, x0, x1, fy1 - top, fy1, { hw: 'drawer', sl });
        A({ name: pre + ' rəfi', shape: 'rect', w: Math.round(x1 - x0 - 2 * t - 2), h: dc - 20, x: (x0 + x1) / 2, y: Math.round(fy0 + (hh - top) / 2), z: (dc - 20) / 2 });
        front(pre + ' qapısı', x0, x1, fy0, fy1 - top - 1.5, { hw: 'door', hinge }); }
      else { const dh = hh / n; for (let j = 0; j < n; j++) { const nm = pre + ': siyirmə ' + (n - j), a0 = fy0 + j * dh, a1 = a0 + dh, sl = drawer(nm, x0, x1, a0, a1, j ? 0 : yMin); front(nm, x0, x1, a0, a1, { hw: 'drawer', sl }); } } }
    else { const ns = Math.max(1, Math.round(hh / 260) - 1);
      for (let s = 1; s <= ns; s++) A({ name: pre + ' rəfi ' + s, shape: 'rect', w: Math.round(x1 - x0 - 2 * t - 2), h: dc - 20, x: (x0 + x1) / 2, y: Math.round(fy0 + s * hh / (ns + 1)), z: (dc - 20) / 2 });
      if (pk === 'door') front(pre + ' qapısı', x0, x1, fy0, fy1, { hw: 'door', hinge }); } });
  // tumbasız: döşəmədə — yan dayaqlar; ayaqlı — çərçivə (царга) + 4 ayaq
  if (G.gable) [0, W - t].forEach((x, i) => { if (g._ng !== (i ? 'R' : 'L')) A({ name: 'Yan dayaq (' + (i ? 'sağ' : 'sol') + ')', shape: 'rect', w: dc + t, h: yP, orient: 'side', x: x + t / 2, y: 0, z: (dc + t) / 2 }); });   // siyirmə fasadı yanların arasındadır — yanlar fasadın ön üzünə qədər
  if (G.apron) { const L0 = LEG_BY[g.leg] || LEGS[0], ld = L0.d, ah = G.ah, ya = yP - ah;
    [[D - 40 - t / 2, 'ön'], [40 + t / 2, 'arxa']].filter(([, nm]) => nm === 'arxa' ? !G.cd || dc - 40 - t - 5 >= 250 : !G.cd).forEach(([zz, nm]) => A({ name: 'Çərçivə (' + nm + ')', shape: 'rect', w: W - 80, h: ah, orient: 'front', x: W / 2, y: ya, z: zz, edge: nm === 'ön' ? 0.4 : 0 }));   // arxa çərçivə siyirmənin relsinə yer qoymursa çıxarılır
    [40 + t / 2, W - 40 - t / 2].forEach((xx, i) => A({ name: 'Çərçivə (' + (i ? 'sağ' : 'sol') + ' yan)', shape: 'rect', w: D - 80 - 2 * t, h: ah, orient: 'side', x: xx, y: ya, z: D / 2 }));
    [40 + t + ld / 2, W - 40 - t - ld / 2].forEach(xx => [D - 40 - t - ld / 2, 40 + t + ld / 2].forEach(zz => A({ name: 'Masa ayağı', shape: 'leg', leg: g.leg, fin: g.lf, w: ld, h: ya, x: r1(xx), y: 0, z: r1(zz) }))); }
  // diz yerinin arxa paneli (tumbaları bağlayır, masa yırğalanmır)
  if (!G.fr && (G.peds.length || G.gable) && G.kneeW > 100) { const yb = G.cd && G.kneeW > 250 ? G.yT - g.cdh - 32 : yP, hb = Math.round(Math.min(350, yb - (G.gable ? 200 : G.y0 + 50)));
    if (hb > 60) A({ name: 'Arxa panel (diz yeri)', shape: 'rect', w: G.kneeW, h: hb, orient: 'front', x: (G.kx0 + G.kx1) / 2, y: Math.round(yb - hb), z: t / 2 + 20 }); }   // alt kənarı görünür — kromka
  // mərkəzi siyirmə (diz yerinin üstündə): tumba yoxdursa — üstlükdən asılan yan panellər
  if (G.cd && G.kneeW > 250) { let x0 = G.kx0, x1 = G.kx1; const hp = g.cdh + 30, yT = G.yT;
    const needL = !G.gable && !G.apron && !G.peds.some(p => p.s === 'L'), needR = !G.gable && !G.apron && !G.peds.some(p => p.s === 'R');
    if (needL) { A({ name: 'Mərkəzi siyirmə: yan panel (sol)', shape: 'rect', w: dc, h: hp, orient: 'side', x: x0 + t / 2, y: yT - hp, z: dc / 2 }); x0 += t; }
    if (needR) { A({ name: 'Mərkəzi siyirmə: yan panel (sağ)', shape: 'rect', w: dc, h: hp, orient: 'side', x: x1 - t / 2, y: yT - hp, z: dc / 2 }); x1 -= t; }
    if (G.gable || needL || needR) { const ad = G.gable ? dc + t : dc; A({ name: 'Mərkəzi siyirmə: alt panel', shape: 'rect', w: Math.round(x1 - x0), h: ad, x: (x0 + x1) / 2, y: Math.round(yT - hp), z: ad / 2 });
      if (!G.peds.length && !G.gable) A({ name: 'Mərkəzi siyirmə: arxa planka (divara / üstlüyə bərkidilir)', shape: 'rect', w: Math.round(x1 - x0), h: hp - t, orient: 'front', x: (x0 + x1) / 2, y: Math.round(yT - hp + t), z: t / 2, edge: 0 }); }
    const nm = 'Mərkəzi siyirmə', y1 = yT - 2, y0 = y1 - g.cdh, sl = drawer(nm, x0, x1, y0, y1, 0, G.apron ? 40 + t + 4 : !G.peds.length && !G.gable && (needL || needR) ? t + 5 : 0, true); front(nm, G.kx0, G.kx1, y0, y1 + 1, { hw: 'drawer', sl }); }
  if (g.led && G.kneeW > 100) deco({ t: 'led', x0: G.kx0 + 30, x1: G.kx1 - 30, y: (G.cd ? G.cdy : yP) - 2, z: dc - 40 });
  // üstündə rəf qüllələri (güzgünün yanlarında)
  if (g.sup !== 'none') { const sd = Math.min(g.sd2, D - 60), hh = g.sh2, ns = Math.max(1, Math.round(hh / 230) - 1);
    [[0, g.sw2, 'sol'], [W - g.sw2, W, 'sağ']].forEach(([x0, x1, s]) => { const pre = 'Üst rəf (' + s + ')', w = x1 - x0;
      A({ name: pre + ' sol yan', shape: 'rect', w: sd, h: hh, orient: 'side', x: x0 + t / 2, y: TH, z: sd / 2 });
      A({ name: pre + ' sağ yan', shape: 'rect', w: sd, h: hh, orient: 'side', x: x1 - t / 2, y: TH, z: sd / 2 });
      A({ name: pre + ' üstü', shape: 'rect', w: w - 2 * t, h: sd, x: x0 + w / 2, y: TH + hh - t, z: sd / 2 });
      A({ name: pre + ' arxası', shape: 'rect', w: w - 2, h: hh - 2, orient: 'front', mat: 'back', x: x0 + w / 2, y: TH + 1, z: -2, edge: 0 });
      for (let k = 1; k <= ns; k++) A({ name: pre + ' rəfi ' + k, shape: 'rect', w: Math.round(w - 2 * t - 2), h: sd - 20, x: x0 + w / 2, y: Math.round(TH + k * hh / (ns + 1)), z: (sd - 20) / 2 });
      if (g.sup === 'cab') A({ name: pre + ' qapısı', shape: 'rect', w: Math.round(w - 3), h: Math.round(hh - 3), orient: 'front', mat: 'facade', x: x0 + w / 2, y: TH + 1.5, z: sd + t / 2, hw: 'door', hinge: s === 'sol' ? 'L' : 'R', fac: true }); });
    if (g.sup === 'bridge') A({ name: 'Üst körpü rəfi', shape: 'rect', w: W - 2 * g.sw2, h: sd, x: W / 2, y: TH + hh - t, z: sd / 2, edge: 2 }); }
  // güzgü: lövhədə — arxasında LDSP lövhə (çərçivə kimi görünür), divarda — yalnız güzgü
  const M = truMirrors(g, G);
  if (g.mm === 'board' && M.length) { const m = M[0], b0 = 60, bw = Math.min(m.w + 2 * b0, 2 * Math.min(m.x - G.mx0, G.mx1 - m.x)), bh = Math.min(m.h + 70 + b0, (g.sup === 'bridge' ? g.sh2 - t - 10 : 1600));   // lövhə rəf qüllələrinə və penala keçmir
    A({ name: 'Güzgü lövhəsi (arxalıq)', shape: 'rect', w: Math.round(bw), h: Math.round(bh), r: m.sh === 'rect' ? 0 : 0, orient: 'front', mat: 'facade', x: m.x, y: TH, z: t / 2 + 2, edge: 2 });
    M.forEach(q => { q.z = t + 5; }); }
  M.forEach(q => deco(Object.assign({ t: 'mirror', led: g.mled, fin: g.ff }, q)));
  // Hollywood lampaları: güzgünün yanlarında (və tağsız güzgüdə üstündə), ~170 mm aralıqla
  if (g.bulb && M.length) { const m = M[0], step = 170, ny = Math.max(3, Math.round(m.h / step)), nx = m.sh === 'rect' ? Math.max(g.mir === 'tri' ? 3 : 2, Math.round(m.w / step) - 1) : 0, zz = (m.z || 3) + 20;
    if (g.mir !== 'tri') for (let k = 0; k < ny; k++) [-1, 1].forEach(s => deco({ t: 'bulb', x: Math.round(m.x + s * (m.w / 2 + 45)), y: Math.round(m.y + 60 + k * (m.h - 120) / Math.max(1, ny - 1)), z: zz }));
    for (let k = 0; k < nx; k++) deco({ t: 'bulb', x: Math.round(m.x - m.w / 2 + (k + 1) * m.w / (nx + 1)), y: Math.round(m.y + m.h + 45), z: zz }); }
  // yanında hündür penal (güzgü qapılı — tam boy güzgü)
  if (g.tc !== 'none') { const K = truDesk(g), pw = g.tw, pd = g.tpd || Math.min(400, D), ya = g.mt === 'floor' ? g.pl : 0, ph = g.th2 - ya, x0 = K.px0, x1 = K.px1, pre = g.tk2 === 'open' ? 'Hündür rəf' : 'Penal', cx = (x0 + x1) / 2;   // th2 — penalın ümumi hündürlüyü (sokol daxil)
    box(pre, x0, x1, ya, ya + ph, pd, { top: true, hang: g.mt !== 'floor' });
    const yS = penalDrw(A, { pre, cx, iw: pw - 2 * t, fcx: cx, fw: pw - 3, ya, top: ya + ph, n: g.pdn, dh: g.pdh, d: pd, zf: pd + t / 2, t }), yE = ya + ph;
    // bölgü: bir qapı və ya aşağı + yuxarı qapı (ara panel adətən masa / trümo üstlüyü hündürlüyündə)
    const lo = yS + 300, hi = yE - 400, two = g.tsp === 'two' && lo <= hi, yM = two ? Math.round(clamp(ya + (g.tlh || Math.max(TH, K.desk ? K.desk.TH : 0) - ya), lo, hi)) : 0;
    const shelves = (a, b, n) => { for (let s = 1; s <= n; s++) A({ name: pre + ' rəfi' + (two ? (a < yM ? ' (aşağı)' : ' (yuxarı)') : '') + ' ' + s, shape: 'rect', w: Math.round(pw - 2 * t - 2), h: pd - 20, x: cx, y: Math.round(a + s * (b - a) / (n + 1)), z: (pd - 20) / 2 }); };
    if (two) { A({ name: pre + ' ara panel', shape: 'rect', w: Math.round(pw - 2 * t), h: pd, x: cx, y: yM - t, z: pd / 2 });
      if (yM - t - yS > 600) shelves(yS, yM - t, 1); shelves(yM, yE, g.tns || Math.max(2, Math.round((yE - yM) / 350) - 1)); }
    else { const ph2 = yE - yS; shelves(yS, yE, g.tns || Math.max(3, Math.round(ph2 / 350) - 1)); }
    if (g.tk2 !== 'open') { const door = (a, b, nm) => { const o = { name: pre + ' qapısı' + nm, shape: 'rect', w: Math.round(pw - 3), h: Math.round(b - a - 3), orient: 'front', mat: 'facade', x: cx, y: a + 1.5, z: pd + t / 2, hw: 'door', hinge: g.tc === 'R' ? 'R' : 'L', fac: true };
        if (g.tk2 === 'mirror') Object.assign(o, { dst: 'alu', gl: 'mirror', pfc: g.ff === 'gold' || g.ff === 'brass' ? 'gold' : g.ff === 'chrome' ? 'silver' : 'black', pfw: 20 });
        if (g.tk2 === 'glass') Object.assign(o, { dst: 'alu', gl: 'fluted', pfc: g.ff === 'gold' || g.ff === 'brass' ? 'gold' : 'black', pfw: 20 }); A(o); };
      if (two) { door(yS, yM, ' (aşağı)'); door(yM, yE, ' (yuxarı)'); } else door(yS, yE, ''); } }
  // yazı masası: penalın o biri tərəfində, trümonun öz qaydası ilə qurulur (üstlük, mərkəzi siyirmə, tumba / yan dayaq) və yerinə sürüşdürülür
  const K = truDesk(g);
  if (K.desk) { const k = K.desk, dx = k.x0, sub = Object.assign({}, g, { W: g.dw, D: k.D, TH: k.TH, mt: g.dsu === 'wall' ? 'wall' : 'floor', ped: g.dsu === 'ped' ? k.far : 'none', pk: 'drw', nd: g.dnd, pw: g.dpw,
      cd: g.dcd || g.dsu === 'wall', cdh: g.dcdh, mir: 'none', sup: 'none', tc: 'none', dk: false, pouf: false, bulb: false, mled: false, rad: false, _ng: g.dsu === 'gable' ? k.near : '' });
    truPanels(sub, o => A(Object.assign({}, o, { name: 'Masa: ' + o.name, x: r1(o.x + dx) })), d => deco(Object.assign({}, d, d.x !== undefined ? { x: d.x + dx } : {}, d.x0 !== undefined ? { x0: d.x0 + dx, x1: d.x1 + dx } : {})));
    // masanın üstündə divar rəfləri: forma, sayı, uzunluğu, dərinliyi, hündürlüyü, aralığı, yeri
    if (g.dsf !== 'none') { const L = Math.min(g.dsl, g.dw), sd = Math.min(g.dsd, k.D - 40), base = k.TH + g.dsy, pre = 'Masa üstü rəf';
      const sx0 = g.dsa === 'center' ? (k.x0 + k.x1 - L) / 2 : (g.dsa === 'far') === (k.far === 'R') ? k.x1 - L : k.x0, sx1 = sx0 + L, scx = r1((sx0 + sx1) / 2);
      if (g.dsf === 'box') { const n = Math.max(2, g.dsn), hs = (n - 1) * g.dsg + t;
        [sx0 + t / 2, sx1 - t / 2].forEach((x, i) => A({ name: pre + ' (qutu) ' + (i ? 'sağ' : 'sol') + ' yan', shape: 'rect', w: sd, h: hs, orient: 'side', x: r1(x), y: Math.round(base), z: sd / 2, edge: 2 }));
        for (let j = 0; j < n; j++) A({ name: pre + ' (qutu) ' + (j === 0 ? 'altı' : j === n - 1 ? 'üstü' : 'rəfi ' + j), shape: 'rect', w: Math.round(L - 2 * t), h: sd, x: scx, y: Math.round(base + j * g.dsg), z: sd / 2, edge: 2,
          note: j ? undefined : 'Divara gizli kronşteynlə və ya ankerlə bərkidilir' }); }
      else for (let j = 0; j < g.dsn; j++) A({ name: pre + (g.dsn > 1 ? ' ' + (j + 1) : ''), shape: 'rect', w: Math.round(L), h: sd, r: g.dsf === 'round' ? Math.round(Math.min(80, sd / 2)) : 0, x: scx, y: Math.round(base + j * g.dsg), z: sd / 2, edge: 2,
        note: j ? undefined : 'Divara gizli kronşteynlə bərkidilir' }); } }
  // pufik: diz yerinə sığırsa altında, sığmırsa önündə
  if (g.pouf) { const pw = Math.round(clamp(G.kneeW - 80, 380, 520)), ph = 450, pd = 380, fits = G.kneeW >= 460 && G.kneeH >= ph + 40, x = Math.round((G.kx0 + G.kx1) / 2);
    A({ name: 'Pufik', shape: 'soft', sk: 'pouf', w: pw, h: ph, sd: pd, x, y: 0, z: fits ? Math.round(D - pd / 2 - 10) : Math.round(D + pd / 2 + 120), ft: g.ft, fc: g.fc }); }
}
function truDeco(g) { const out = []; if (!g || g.t !== 'tru') return out; truPanels(Object.assign({}, g, truNorm(g, null, g.v)), () => {}, o => out.push(o)); return out; }
// şablonlar (30)
const TRU_V = {
  classic: { label: 'Klassik: sağda 3 siyirmə, düz güzgü, pufik', W: 1200, ped: 'R', nd: 3, mir: 'rect', ff: 'gold' },
  hollywood: { label: 'Hollywood: lampalı güzgü, iki tumba', W: 1400, ped: 'LR', nd: 3, mir: 'rect', bulb: true, mm: 'board', ff: 'chrome' },
  hollyCompact: { label: 'Hollywood kompakt: 1000, lampalı güzgü', W: 1000, ped: 'L', nd: 3, pw: 350, mir: 'rect', bulb: true, ff: 'chrome' },
  roundGold: { label: 'Dairə güzgü, qızılı ayaq, mərkəzi siyirmə', W: 1000, mt: 'legs', lh: 250, leg: 'taper', lf: 'gold', ped: 'none', cd: true, mir: 'round', mled: true, ff: 'gold' },
  archGreen: { label: 'Tağlı güzgü, adaçayı yaşıl, xonça', W: 1100, ped: 'R', nd: 3, cd: false, mir: 'arch', ff: 'brass', dsty: 'xonca', dpat: 'arch' },
  pillLed: { label: 'Kapsul LED güzgü, asma konsol', W: 1000, mt: 'wall', H: 220, ped: 'none', cd: true, cdh: 130, mir: 'pill', mled: true, led: true, ff: 'black', pouf: true },
  float: { label: 'Asma: sol tumba + diz yeri, LED', W: 1200, mt: 'wall', H: 380, ped: 'L', nd: 2, mir: 'rect', mled: true, led: true, ff: 'black' },
  floatDouble: { label: 'Asma: iki tumba, uzun güzgü', W: 1600, mt: 'wall', H: 360, ped: 'LR', nd: 2, mir: 'rect', mled: true, led: true, ff: 'black' },
  trilyaj: { label: 'Trilyaj: üç qanadlı güzgü, klassik', W: 1300, mt: 'legs', lh: 160, leg: 'cabriole', lf: 'gold', ped: 'LR', pw: 400, nd: 2, cd: false, mir: 'tri', ff: 'gold', dsty: 'xonca', dpat: 'neoRound', gold: true },
  trilyajModern: { label: 'Trilyaj müasir: üç qanad, ağ', W: 1100, ped: 'R', nd: 3, mir: 'tri', ff: 'chrome' },
  shelves: { label: 'Güzgünün yanlarında açıq rəflər', W: 1400, ped: 'R', nd: 3, sup: 'shelf', sw2: 280, sh2: 800, mir: 'rect', ff: 'black' },
  cabinets: { label: 'Yanlarda qapılı dolabçalar + güzgü', W: 1400, ped: 'LR', pw: 400, nd: 3, sup: 'cab', sw2: 320, sh2: 900, mir: 'rect', mm: 'board', ff: 'gold' },
  bridge: { label: 'Rəf qüllələri + körpü rəf, LED', W: 1600, ped: 'LR', pw: 400, nd: 3, sup: 'bridge', sw2: 300, sh2: 1000, mir: 'rect', mled: true, ff: 'black', led: true },
  tallMirror: { label: 'Yanında tam boy güzgülü penal', W: 1100, ped: 'L', nd: 3, mir: 'round', tc: 'R', tw: 450, th2: 2000, tk2: 'mirror', ff: 'gold' },
  tallGlass: { label: 'Rifli şüşə vitrinli penal + trümo', W: 1100, ped: 'R', nd: 3, mir: 'arch', tc: 'L', tw: 400, th2: 1900, tk2: 'glass', ff: 'black' },
  mini: { label: 'Mini 800: bir siyirmə, dairə güzgü', W: 800, D: 400, mt: 'legs', lh: 200, leg: 'hairpin', lf: 'black', ped: 'none', cd: true, mir: 'round', ff: 'black' },
  miniPink: { label: 'Mini qız otağı: çəhrayı, lampalı güzgü', W: 900, D: 400, ped: 'R', pw: 350, nd: 3, mir: 'rect', bulb: true, ff: 'gold', fc: '#e8c8c8' },
  console: { label: 'Qızılı metal karkas + asma siyirmə', W: 1100, mt: 'frame', H: 140, ped: 'none', cd: true, mf: 'gold', mir: 'arch', ff: 'gold' },
  consoleBlack: { label: 'Qara metal karkas, iki asma tumba', W: 1300, mt: 'frame', H: 260, ped: 'LR', pw: 350, nd: 2, mf: 'black', mir: 'rect', mled: true, ff: 'black' },
  retro: { label: 'Retro: konus ayaq, 2 tumba, dairə güzgü', W: 1200, mt: 'legs', lh: 180, leg: 'taper', lf: 'oak', ped: 'LR', pw: 350, nd: 2, mir: 'round', ff: 'brass' },
  ribs: { label: 'Rifli siyirmələr, kapsul güzgü', W: 1200, ped: 'R', nd: 3, cd: false, mir: 'pill', ff: 'brass', dsty: 'xonca', dpat: 'ribs' },
  wave: { label: 'Dalğalı xonça, krem, tağlı güzgü', W: 1100, ped: 'L', nd: 3, cd: false, mir: 'arch', ff: 'gold', dsty: 'xonca', dpat: 'wave' },
  mixDoor: { label: 'Siyirmə + qapılı tumba, iki tərəf', W: 1400, ped: 'LR', pk: 'mix', pw: 420, mir: 'rect', ff: 'black' },
  openSides: { label: 'Açıq rəfli tumba, palıd, sadə', W: 1100, ped: 'R', pk: 'open', mir: 'round', ff: 'black' },
  thick: { label: 'Qalın üstlük 36 mm, yumru künc, 4 siyirmə', W: 1300, ped: 'R', nd: 4, pw: 450, tk: true, rad: true, mir: 'rect', mled: true, ff: 'chrome' },
  gable: { label: 'Yan dayaqlı sadə masa + mərkəzi siyirmə', W: 1000, mt: 'floor', ped: 'none', cd: true, mir: 'rect', ff: 'black', pouf: false },
  lux: { label: 'Lüks 1800: iki tumba, rəflər, lampalı güzgü', W: 1800, ped: 'LR', pw: 450, nd: 4, sup: 'shelf', sw2: 300, sh2: 900, mir: 'rect', bulb: true, mm: 'board', ff: 'gold', led: true },
  desk: { label: 'Trümo + penal + yazı masası (tam divar)', W: 1100, D: 500, ped: 'none', cd: true, cdh: 120, mir: 'blob', mw: 720, ff: 'gold', pouf: true,
    tc: 'R', tw: 420, th2: 2500, tk2: 'door', tsp: 'two', tpd: 500, dk: true, dw: 1300, dsu: 'gable', dcd: true, dsf: 'plank', dsn: 1, dsl: 700, dsd: 180, dsy: 600, dsa: 'far', dsty: 'xonca', dpat: 'frame', drp: 'flat' },
  deskPed: { label: 'Trümo + penal + masa tumbalı, LED güzgü, qutu rəf', W: 1000, D: 480, ped: 'L', nd: 3, cd: false, mir: 'oval', mled: true, ff: 'black', pouf: true,
    tc: 'L', tw: 450, th2: 2400, tk2: 'door', tsp: 'two', tpd: 480, dk: true, dw: 1400, dd: 600, dsu: 'ped', dpw: 400, dnd: 3, dcd: true, dsf: 'box', dsn: 3, dsl: 900, dsd: 250, dsy: 400, dsg: 300, dsa: 'center' },
  corner: { label: 'Penal + trümo + rəflər (tam divar)', W: 1300, ped: 'R', nd: 3, sup: 'shelf', sw2: 260, sh2: 800, mir: 'arch', tc: 'L', tw: 500, th2: 2100, tk2: 'door', ff: 'gold' } };
const TRU_TPL = { classic: ['ldsp-white', 'ldsp-white', { id: 'knob-30', fin: 'gold' }], hollywood: ['ldsp-white', 'ldsp-white', { id: 'bar-128', fin: 'chrome' }], hollyCompact: ['ldsp-black', 'ldsp-black', { id: 'push' }],
  roundGold: ['ldsp-sonoma', 'ldsp-sonoma', { id: 'knob-30', fin: 'gold' }], archGreen: ['egg-U604', 'egg-U604', { id: 'knob-30', fin: 'brass' }], pillLed: ['ldsp-walnut', 'ldsp-walnut', { id: 'push' }],
  float: ['ldsp-cream', 'ldsp-artisan', { id: 'push' }], floatDouble: ['ldsp-anthr', 'ldsp-anthr', { id: 'push' }], trilyaj: ['ldsp-white', 'ldsp-white', { id: 'knob-30', fin: 'gold' }],
  trilyajModern: ['ldsp-white', 'ldsp-white', { id: 'bar-128', fin: 'chrome' }], shelves: ['ldsp-halifax', 'ldsp-halifax', { id: 'bar-128', fin: 'black' }], cabinets: ['ldsp-cream', 'ldsp-cream', { id: 'knob-30', fin: 'gold' }],
  bridge: ['ldsp-craft', 'ldsp-white', { id: 'push' }], tallMirror: ['ldsp-white', 'ldsp-white', { id: 'knob-30', fin: 'gold' }], tallGlass: ['ldsp-walnut', 'ldsp-walnut', { id: 'bar-128', fin: 'black' }],
  mini: ['ldsp-artisan', 'ldsp-artisan', { id: 'push' }], miniPink: ['egg-U325', 'ldsp-white', { id: 'knob-30', fin: 'gold' }], console: ['ldsp-white', 'ldsp-white', { id: 'push' }],
  consoleBlack: ['ldsp-wotan', 'ldsp-wotan', { id: 'bar-128', fin: 'black' }], retro: ['ldsp-walnut', 'ldsp-walnut', { id: 'knob-30', fin: 'gold' }], ribs: ['ldsp-craft', 'ldsp-craft', { id: 'push' }],
  wave: ['ldsp-cream', 'ldsp-cream', { id: 'knob-30', fin: 'gold' }], mixDoor: ['ldsp-grey', 'ldsp-white', { id: 'bar-128', fin: 'black' }], openSides: ['ldsp-sonoma', 'ldsp-sonoma', { id: 'push' }],
  thick: ['ldsp-white', 'ldsp-sonoma', { id: 'bar-160', fin: 'chrome' }], gable: ['ldsp-halifax', 'ldsp-anthr', { id: 'push' }], lux: ['ldsp-white', 'ldsp-white', { id: 'bar-160', fin: 'gold' }],
  corner: ['ldsp-cream', 'ldsp-white', { id: 'knob-30', fin: 'gold' }], desk: ['ldsp-cream', 'ldsp-cream', { id: 'bar-160', fin: 'gold' }], deskPed: ['ldsp-white', 'ldsp-sonoma', { id: 'push' }] };
const TRU_KIND = Object.fromEntries(Object.keys(TRU_V).map(k => ['tru' + k[0].toUpperCase() + k.slice(1), k]));
Object.keys(TRU_KIND).forEach(k => { const v = TRU_KIND[k], g = Object.assign({}, TRU_DEF, TRU_V[v]);
  PRESETS[k] = { label: TRU_V[v].label, desc: [TRU_MT[g.mt], g.ped === 'none' ? (g.cd || g.mt === 'wall' ? 'mərkəzi siyirmə' : 'tumbasız') : TRU_PED[g.ped].toLowerCase() + ' (' + TRU_PK[g.pk].toLowerCase() + ')', 'güzgü: ' + TRU_MIR[g.mir].toLowerCase() + (g.bulb ? ', lampalı' : g.mled ? ', LED' : ''), g.W + ' mm'].join(' · '), free: true, make: () => freeTpl(k) }; });
// ===== Çamaşırxana: paltaryuyan və quruducu üçün dolablar (üstlük, alt və üst dolablar, sütun, podium, penal) =====
const LAU_LAY = { side: 'Yan-yana (üstlüyün altında)', stack: 'Üst-üstə (sütunda)', raised: 'Yan-yana, podiumda', one: 'Yalnız paltaryuyan' };
const LAU_POS = { L: 'Solda', R: 'Sağda' };
const LAU_BK = { door: 'Qapılı', drw: 'Siyirməli', bsk: 'Çirkli paltar səbəti', mix: 'Siyirmə + qapı', open: 'Açıq rəflər' };
const LAU_UP = { cab: 'Qapılı dolablar', mix: 'Dolab + maşınların üstündə açıq rəf', open: 'Açıq rəflər', none: 'Yoxdur' };
const LAU_TALL = { none: 'Yoxdur', L: 'Solda', R: 'Sağda', K: 'Küncdə (yan rəflərin yanında)' };   // K — yalnız yan divarda rəf olanda
const LAU_RK = { cab: 'Alt dolablar', empty: 'Boş qalır' };   // maşınlarla penal / divar arasında qalan yer
const LAU_TK = { iron: 'Ütü taxtası + süpürgə', broom: 'Süpürgə / tozsoran', shelf: 'Rəflər (məişət kimyası)' };
const LAU_TDO = { door: 'Qapılı (standart)', none: 'Qapısız (açıq rəflər)' };
const LAU_SW = { none: 'Yoxdur', L: 'Sol divarda', R: 'Sağ divarda' };   // L-forma: yan divarda asma açıq rəflər
const LAU_CO = { door: 'Qapılı dolab', open: 'Açıq rəflər' };              // sütunun üstü (quruducudan yuxarı)
const LAU_DRY = { none: 'Yoxdur', rail: 'Asılqan barı', rack: 'Açılan divar quruducusu' };
const LAU_DEF = { W: 2400, H: 2400, D: 650, TH: 920, pl: 100, aw: 600, ah: 850, ad: 600, lay: 'side', pos: 'L', bk: 'door', sink: false, up: 'cab', ug: 550, ud: 350, dry: 'none',
  tall: 'none', tw: 500, tk: 'iron', ph: 0, cov: false, ps: true, led: false, thk: true, ff: 'chrome', co: 'door', sw: 'none', sl: 1200, sd: 300, sy: 1100, sg: 100, nwx: 0, ch: 0, rk: 'cab', pdr: false, pdh: 150 };
function lauNorm(g0, S, v) {
  const V = Object.assign({}, LAU_DEF, LAU_V[v] || {}), q = k => g0[k] === undefined ? V[k] : g0[k], pick = (k, M) => M[q(k)] ? q(k) : V[k], b = k => { const x = q(k); return !!(+x || x === true); };
  const o = { W: clamp(num(q('W')), 650, 6000), H: clamp(num(q('H')), 1800, 3000), D: clamp(num(q('D')), 450, 750), TH: clamp(num(q('TH')), 850, 1300), pl: clamp(num(q('pl')), 0, 150),
    aw: clamp(num(q('aw')), 550, 700), ah: clamp(num(q('ah')), 600, 1000), ad: clamp(num(q('ad')), 400, 700), lay: pick('lay', LAU_LAY), pos: pick('pos', LAU_POS), bk: pick('bk', LAU_BK), sink: b('sink'),
    up: pick('up', LAU_UP), ug: clamp(num(q('ug')), 350, 900), ud: clamp(num(q('ud')), 250, 450), dry: pick('dry', LAU_DRY), tall: pick('tall', LAU_TALL), tw: clamp(num(q('tw')), 350, 800), tk: pick('tk', LAU_TK), tdo: q('tdo') === 'none' ? 'none' : 'door',
    ph: clamp(num(q('ph')), 0, 600), cov: b('cov'), ps: b('ps'), led: b('led'), thk: b('thk'), ff: LEG_FIN[q('ff')] ? q('ff') : V.ff,
    co: pick('co', LAU_CO), sw: pick('sw', LAU_SW), sl: clamp(num(q('sl')), 400, 3000), sd: clamp(num(q('sd')), 200, 450), sy: clamp(num(q('sy')), 300, 1800), sg: clamp(num(q('sg')), 0, 600), rk: pick('rk', LAU_RK) };
  o.sy = Math.min(o.sy, o.H - 400);
  if (o.tall === 'K' && o.sw === 'none') o.tall = 'L';   // künc yalnız yan divarda rəf olanda var
  // maşın yerinin eni (0 — avtomatik: maşın + 20, qalan dar yer maşın yerinə verilir) və sütunun üst dolabının hündürlüyü (0 — quruducudan tavana qədər)
  const nwx = num(q('nwx')), ch = num(q('ch'));
  o.nwx = nwx > 0 ? clamp(Math.round(nwx), o.aw + 15, 1200) : 0; o.ch = ch > 0 ? clamp(Math.round(ch), 250, 1500) : 0;
  // sütunda maşınların arasında siyirmə (istəyə görə): çəkilən rəfin yerinə keçir, quruducu siyirmənin üstündəki altlığa qoyulur
  o.pdr = b('pdr'); o.pdh = Math.round(clamp(num(q('pdh')), 100, 300) / 10) * 10; if (o.pdr) o.ps = false;
  penDrNorm(Object.assign({}, V, g0), o);
  const t = 18, nm = o.lay === 'side' || o.lay === 'raised' ? 2 : 1, nw0 = o.nwx || o.aw + 20, need = o.lay === 'stack' ? nw0 + 2 * t : nm * nw0 + (nm + 1) * t;
  o.W = Math.max(o.W, need + (o.sw !== 'none' ? o.sd + o.sg : 0) + (o.tall !== 'none' ? o.tw : 0) * 0); if (o.lay === 'raised' && o.ph < 200) o.ph = 300;
  if (o.lay === 'stack') { if (o.ph > 0 && o.ph < 100) o.ph = 100; o.H = Math.max(o.H, Math.ceil((o.ph + 2 * o.ah + lauGap(o) + 30 + t + 2) / 10) * 10); }   // sütun: iki maşın sığmalıdır
  return o;
}
// sütunda paltaryuyanla quruducu arasındakı məsafə: siyirmə (hündürlüyü + altlıq + 15), çəkilən rəf (60) və ya yalnız dəst (15)
const lauGap = g => g.pdr ? g.pdh + 18 + 15 : g.ps ? 60 : 15;
// ölçülər: maşın yerləri, alt dolablar, üstlük, üst dolablar, sütun, penal
function lauGeo(g) {
  const t = 18, W = g.W, H = g.H, D = g.D, tt = g.thk ? 2 * t : t, stack = g.lay === 'stack', raised = g.lay === 'raised', nm = stack || g.lay === 'one' ? 1 : 2;
  // yan divarda rəflər (L-forma): divar boyu eninin başından sd + sg mm götürür
  const sw = g.sw && g.sw !== 'none' ? g.sw : '', so = sw ? g.sd + g.sg : 0, fixW = g.nwx > 0, dc0 = D - 20 - t;
  let nw = fixW ? g.nwx : g.aw + 20, xa = sw === 'L' ? so : 0, xb = sw === 'R' ? W - so : W, tall = null, corner = false;
  const blockMin = stack ? nw + 2 * t : nm * nw + (nm + 1) * t;
  if (g.tall === 'K' && sw) {   // penal küncdə: yan divardan başlayır, rəflər penalın qapısı açılsın deyə irəli çəkilir
    if (W - g.tw >= blockMin) { corner = true; if (sw === 'L') { tall = { x0: 0, x1: g.tw }; xa = g.tw; } else { tall = { x0: W - g.tw, x1: W }; xb = W - g.tw; } } }
  else if (g.tall !== 'none' && g.tall !== 'K' && xb - xa - g.tw >= blockMin) { if (g.tall === 'L') { tall = { x0: xa, x1: xa + g.tw }; xa += g.tw; } else { tall = { x0: xb - g.tw, x1: xb }; xb -= g.tw; } }
  const tallMiss = g.tall !== 'none' && !tall;
  const side = sw ? { L: sw === 'L', x0: sw === 'L' ? 0 : W - g.sd, x1: sw === 'L' ? g.sd : W, y0: g.sy, z0: corner ? Math.round(dc0 + g.tw + 20) : 0, z1: corner ? Math.max(g.sl, Math.round(dc0 + g.tw + 320)) : g.sl } : null;   // z1 — divar boyu son nöqtə (küncdə rəflər ən azı 300 mm qalır)
  const ph = raised ? Math.max(200, g.ph) : stack ? g.ph : 0;
  const TH = raised ? ph + g.ah + 20 + tt : Math.max(g.TH, g.ah + 20 + tt);
  const L = g.pos === 'L', outerT = tall && (corner ? sw : g.tall) === g.pos ? 0 : t;   // penal maşınların yanındadırsa onun yanı kifayətdir
  const avail = xb - xa, keepEmpty = g.rk === 'empty';
  if (fixW) nw = Math.max(g.aw + 15, Math.min(nw, stack ? avail - 2 * t : (avail - outerT - t - (nm - 1) * t) / nm));   // əl ilə verilən en sığmırsa daralır
  let bw = stack ? nw + 2 * t : outerT + nm * nw + (nm - 1) * t, rest = avail - bw, innerT = 0;
  // avtomatik: maşın yeri maşının enindən 20 mm geniş olur; yalnız 100 mm-dən dar qalan yer maşın yerinə verilir (100–300 mm boşluq qalır — süpürgə, ütü taxtası üçün).
  // Əl ilə verilən endə maşın yeri dəyişmir: qalan yer alt dolab (300+ mm) və ya boşluq olur
  if (!fixW && rest < 100) { if (!stack) { innerT = t; rest -= t; } nw += Math.max(0, rest) / nm; bw = avail; rest = 0; }
  const nb = rest >= 300 && !keepEmpty ? Math.max(1, Math.ceil(rest / 650)) : 0;
  if (!stack && !nb && rest > 0.5) { innerT = t; bw += t; rest -= t; }   // yanında dolab yoxdursa maşın yerinin öz yan paneli
  const bx0 = L ? xa : xb - bw, bx1 = bx0 + bw, niches = [];
  if (stack) niches.push({ x0: bx0 + t, x1: bx1 - t });
  else { let x = bx0 + (L ? outerT : innerT); for (let i = 0; i < nm; i++) { niches.push({ x0: x, x1: x + nw }); x += nw + t; } }
  const rx0 = L ? bx1 : xa, rx1 = L ? xb : bx0;
  const bases = Array.from({ length: nb }, (_, i) => ({ x0: rx0 + i * rest / nb, x1: rx0 + (i + 1) * rest / nb }));
  const sinkI = g.sink && nb ? (L ? 0 : nb - 1) : -1;
  // 300 mm-dən dar qalan yer boş qalmasın: dar açıq rəf ("Boş qalır" seçilməyibsə). Divar tərəfində penal yoxdursa öz yan paneli olur
  const wallX = L ? rx1 : rx0, byTall = !!tall && (L ? Math.abs(tall.x0 - xb) < 0.5 : Math.abs(tall.x1 - xa) < 0.5), fillP = byTall ? 0 : t;
  const fill = !nb && !keepEmpty && rest - fillP >= 80 ? { x0: L ? rx0 : rx0 + fillP, x1: L ? rx1 - fillP : rx1, px: fillP ? (L ? rx1 - t / 2 : rx0 + t / 2) : null } : null;
  // sütun: paltaryuyan altda, quruducu üstdə; yuxarıda dolab
  const dry0 = ph + g.ah + lauGap(g), csMin = Math.round(dry0 + g.ah + 30), cs0 = g.ch > 0 ? Math.max(csMin, Math.round(H - g.ch)) : csMin, cs = cs0 - csMin < 100 ? csMin : cs0;   // 100 mm-dən az açıq yer işə yaramır: üst dolab quruducunun üstünə enir
  // üstlük: sütundan başqa hər yerdə
  const tops = stack ? (nb ? [{ x0: rx0, x1: rx1 }] : []) : nb || rest < 300 ? [{ x0: xa, x1: xb }] : [{ x0: bx0, x1: bx1 }];
  // üst dolablar
  const yu0 = TH + g.ug, uh = H - yu0, ups = [];
  const split = (x0, x1, open) => { const n = Math.max(1, Math.ceil((x1 - x0) / 900)); for (let i = 0; i < n; i++) ups.push({ x0: x0 + i * (x1 - x0) / n, x1: x0 + (i + 1) * (x1 - x0) / n, open }); };
  if (g.up !== 'none' && uh >= 300) {
    if (stack) { if (nb) split(rx0, rx1, g.up === 'open'); }
    else if (g.up === 'mix' && nb) { if (L) { split(bx0, bx1, true); split(rx0, rx1, false); } else { split(rx0, rx1, false); split(bx0, bx1, true); } }
    else split(xa, xb, g.up === 'open'); }
  return { t, W, H, D, TH, tt, dc: D - 20 - t, nm, nw, xa, xb, tall, tallMiss, corner, side, ph, outerT, innerT, bx0, bx1, niches, rx0, rx1, rest: Math.max(0, Math.round(rest)), fill, bases, sinkI, dry0, csMin, cs, tops, yu0, uh, ups, stack, raised, L };
}
function lauPanels(g, F, Dc) {
  const deco = typeof Dc === 'function' ? Dc : () => {};
  const G = lauGeo(g), { t, W, H, D, TH, tt, dc } = G, A = F, r1 = v => Math.round(v * 10) / 10, zf = dc + t / 2;
  const box = (pre, x0, x1, ya, yb, d, o) => { const w = x1 - x0;
    A({ name: pre + ' sol yan', shape: 'rect', w: d, h: yb, orient: 'side', x: r1(x0 + t / 2), y: 0, z: d / 2 });
    A({ name: pre + ' sağ yan', shape: 'rect', w: d, h: yb, orient: 'side', x: r1(x1 - t / 2), y: 0, z: d / 2 });
    A({ name: pre + ' altı', shape: 'rect', w: Math.round(w - 2 * t), h: d, x: r1(x0 + w / 2), y: ya, z: d / 2 });
    if (o && o.top) A({ name: pre + ' üstü', shape: 'rect', w: Math.round(w - 2 * t), h: d, x: r1(x0 + w / 2), y: yb - t, z: d / 2 });
    else [d - 40, 40].forEach((zz, k) => A({ name: pre + ' üst planka (' + (k ? 'arxa' : 'ön') + ')', shape: 'rect', w: Math.round(w - 2 * t), h: 80, x: r1(x0 + w / 2), y: yb - t, z: zz }));
    A(Object.assign({ name: pre + ' arxası', shape: 'rect', w: Math.round(w - 2), h: Math.round(yb - ya - 2), orient: 'front', mat: 'back', x: r1(x0 + w / 2), y: ya + 1, z: -2, edge: 0 }, o && o.note ? { note: o.note } : {}));
    if (g.pl > 0 && ya > 0) A({ name: pre + ' sokolu', shape: 'rect', w: Math.round(w - 2 * t), h: ya, orient: 'front', x: r1(x0 + w / 2), y: 0, z: d - 30 - t / 2, edge: 0.4 }); };
  const shelf = (pre, x0, x1, y, d) => A({ name: pre, shape: 'rect', w: Math.round(x1 - x0 - 2 * t - 2), h: d - 20, x: r1((x0 + x1) / 2), y: Math.round(y), z: (d - 20) / 2 });
  const front = (nm, x0, x1, fy0, fy1, z, o) => A(Object.assign({ name: nm, shape: 'rect', w: Math.round(x1 - x0 - 3), h: Math.round(fy1 - fy0 - 3), orient: 'front', mat: 'facade', x: r1((x0 + x1) / 2), y: r1(fy0 + 1.5), z, fac: true }, o || {}));
  const doors = (pre, x0, x1, fy0, fy1, z, hinge) => { const n = x1 - x0 > 620 ? 2 : 1, dw = (x1 - x0) / n;
    for (let j = 0; j < n; j++) front(pre + ' qapısı' + (n > 1 ? ' ' + (j + 1) : ''), x0 + j * dw, x0 + (j + 1) * dw, fy0, fy1, z, { hw: 'door', hinge: n > 1 ? (j ? 'R' : 'L') : hinge }); };
  const drawer = (nm, x0, x1, fy0, fy1, d, yMin) => { const dw = x1 - x0, sl = Math.max(250, Math.min(550, Math.floor((d - 30) / 50) * 50)), bw = dw - 2 * t - 26, by = Math.round(Math.max(fy0 + 20, (yMin || 0) + t + 12)), bh = clamp(Math.round((fy1 - by - 35) / 10) * 10, 50, 250), bx = x0 + dw / 2, z0 = d - sl, z1 = d;
    [bx - bw / 2 + t / 2, bx + bw / 2 - t / 2].forEach(xx => A({ name: nm + ': qutu yanı', shape: 'rect', w: sl, h: bh, orient: 'side', x: r1(xx), y: by, z: (z0 + z1) / 2, edge: 0.4 }));
    A({ name: nm + ': qutu önü', shape: 'rect', w: Math.round(bw - 2 * t), h: bh, orient: 'front', x: r1(bx), y: by, z: z1 - t / 2, edge: 0.4 });
    A({ name: nm + ': qutu arxası', shape: 'rect', w: Math.round(bw - 2 * t), h: bh, orient: 'front', x: r1(bx), y: by, z: z0 + t / 2, edge: 0.4 });
    A({ name: nm + ': qutu dibi', shape: 'rect', w: Math.round(bw - 2), h: sl - 2, mat: 'back', x: r1(bx), y: by - 4, z: (z0 + z1) / 2, edge: 0 }); return sl; };
  // alt dolablar
  const yb0 = g.pl, ybT = TH - tt;
  G.bases.forEach((q, i) => { const sink = i === G.sinkI, pre = sink ? 'Çanaq altı dolab' : 'Alt dolab ' + (i + 1), fy0 = yb0, fy1 = ybT - 2, hh = fy1 - fy0, hinge = G.L ? 'R' : 'L';
    box(pre, q.x0, q.x1, yb0, ybT, dc, sink ? { note: 'Su və kanalizasiya boruları üçün deşik yerində açılır' } : null);
    const k = sink ? 'sink' : g.bk;
    if (k === 'sink') doors(pre, q.x0, q.x1, fy0, fy1, zf, hinge);
    else if (k === 'door') { shelf(pre + ' rəfi', q.x0, q.x1, fy0 + hh / 2, dc); doors(pre, q.x0, q.x1, fy0, fy1, zf, hinge); }
    else if (k === 'open') { shelf(pre + ' rəfi 1', q.x0, q.x1, fy0 + hh / 3, dc); shelf(pre + ' rəfi 2', q.x0, q.x1, fy0 + 2 * hh / 3, dc); }
    else if (k === 'bsk') { const n = hh > 700 ? 2 : 1, dh = hh / n;
      for (let j = 0; j < n; j++) { const a0 = fy0 + j * dh, a1 = a0 + dh, nm = pre + ': çəkilən səbət' + (n > 1 ? ' ' + (n - j) : '');
        if (j) A({ name: pre + ' ara panel', shape: 'rect', w: Math.round(q.x1 - q.x0 - 2 * t), h: dc, x: r1((q.x0 + q.x1) / 2), y: Math.round(a0 - t / 2), z: dc / 2 });
        front(nm, q.x0, q.x1, a0, a1, zf, { hw: 'drawer', sl: Math.min(500, Math.floor((dc - 30) / 50) * 50), note: 'Çirkli paltar səbəti (2 bölməli) relsə bərkidilir' }); } }
    else if (k === 'mix') { const top = clamp(Math.round(hh * 0.22), 150, 200), nm = pre + ': siyirmə';
      A({ name: pre + ' ara panel', shape: 'rect', w: Math.round(q.x1 - q.x0 - 2 * t), h: dc, x: r1((q.x0 + q.x1) / 2), y: Math.round(fy1 - top - t), z: dc / 2 });
      const sl = drawer(nm, q.x0, q.x1, fy1 - top, fy1, dc, fy1 - top - t); front(nm, q.x0, q.x1, fy1 - top, fy1, zf, { hw: 'drawer', sl });
      shelf(pre + ' rəfi', q.x0, q.x1, fy0 + (hh - top) / 2, dc); doors(pre, q.x0, q.x1, fy0, fy1 - top - 1.5, zf, hinge); }
    else { const n = hh > 760 ? 4 : 3, dh = hh / n; for (let j = 0; j < n; j++) { const nm = pre + ': siyirmə ' + (n - j), a0 = fy0 + j * dh, a1 = a0 + dh, sl = drawer(nm, q.x0, q.x1, a0, a1, dc, j ? 0 : yb0); front(nm, q.x0, q.x1, a0, a1, zf, { hw: 'drawer', sl }); } } });
  // maşın yerləri: yan panellər, arakəsmə, podium, sütun
  const appl = (k, q, y) => deco({ t: 'appl', k, x: r1((q.x0 + q.x1) / 2), y: Math.round(y), z: Math.round(g.cov && G.stack ? Math.min(dc - 10, g.ad + 60) : Math.min(D - 20, g.ad + 60)), w: g.aw - 3, h: g.ah, d: g.ad, fin: g.ff });
  const pedestal = (pre, q) => { const yT = G.ph - 2 * t;
    A({ name: pre + ' üstü (1-ci qat)', shape: 'rect', w: Math.round(q.x1 - q.x0), h: dc, x: r1((q.x0 + q.x1) / 2), y: yT, z: dc / 2, edge: 2 });
    A({ name: pre + ' üstü (2-ci qat)', shape: 'rect', w: Math.round(q.x1 - q.x0), h: dc, x: r1((q.x0 + q.x1) / 2), y: yT + t, z: dc / 2, edge: 2 });
    if (yT - g.pl > 140) { A({ name: pre + ' altı', shape: 'rect', w: Math.round(q.x1 - q.x0), h: dc, x: r1((q.x0 + q.x1) / 2), y: g.pl, z: dc / 2 });
      A({ name: pre + ' arxası', shape: 'rect', w: Math.round(q.x1 - q.x0 - 2), h: Math.round(yT - g.pl - 2), orient: 'front', mat: 'back', x: r1((q.x0 + q.x1) / 2), y: g.pl + 1, z: -2, edge: 0 });
      if (g.pl > 0) A({ name: pre + ' sokolu', shape: 'rect', w: Math.round(q.x1 - q.x0), h: g.pl, orient: 'front', x: r1((q.x0 + q.x1) / 2), y: 0, z: dc - 30 - t / 2, edge: 0.4 });
      // fasad yanların arasındadır (vkladnoy): yanların ön kənarı ilə bərabər, qutu 22 mm qısa
      const nm = pre + ': siyirmə', sl = drawer(nm, q.x0 - t, q.x1 + t, g.pl, yT - 2, dc - t - 4, g.pl); front(nm, q.x0 + 0.5, q.x1 - 0.5, g.pl + t, yT, dc - t / 2 - 2, { hw: 'drawer', sl }); }
    else A({ name: pre + ' ön planka', shape: 'rect', w: Math.round(q.x1 - q.x0), h: Math.round(yT), orient: 'front', x: r1((q.x0 + q.x1) / 2), y: 0, z: zf, mat: 'facade', fac: true }); };
  if (G.stack) { const q = G.niches[0], x0 = q.x0 - t, x1 = q.x1 + t, pre = 'Sütun';
    if (G.cs > G.csMin + 1) A({ name: pre + ' rəfi (quruducunun üstü)', shape: 'rect', w: Math.round(q.x1 - q.x0 - 2), h: dc - 20, x: r1((q.x0 + q.x1) / 2), y: G.csMin, z: (dc - 20) / 2,
      note: 'Quruducu ilə üst dolab arasında açıq yer: ' + Math.round(G.cs - G.csMin - t) + ' mm' });
    [x0 + t / 2, x1 - t / 2].forEach((x, i) => A({ name: pre + ' ' + (i ? 'sağ' : 'sol') + ' yanı', shape: 'rect', w: dc, h: H, orient: 'side', x: r1(x), y: 0, z: dc / 2 }));
    A({ name: pre + ' üstü', shape: 'rect', w: Math.round(q.x1 - q.x0), h: dc, x: r1((q.x0 + q.x1) / 2), y: H - t, z: dc / 2 });
    if (G.ph > 0) pedestal('Sütun podiumu', q);
    appl('washer', q, G.ph); appl('dryer', q, G.dry0);
    if (g.pdr) { const y0 = G.ph + g.ah + 10, yP = G.dry0 - t, inset = !!g.cov, d = inset ? dc - t - 4 : dc, nm = pre + ': siyirmə (maşınların arası)';
      A({ name: pre + ': quruducunun altlığı', shape: 'rect', w: Math.round(q.x1 - q.x0), h: dc, x: r1((q.x0 + q.x1) / 2), y: Math.round(yP), z: dc / 2,
        note: 'Quruducu bu panelin üstündə durur: yanlara təsdiqlə və künc bərkidicisi ilə möhkəm bərkidin, quruducunun ayaqlarını sürüşməz altlığa qoyun' });
      const sl = drawer(nm, q.x0 - t, q.x1 + t, y0, yP - 2, d, 0);
      front(nm, inset ? q.x0 + 2 : q.x0, inset ? q.x1 - 2 : q.x1, y0, yP - (inset ? 2 : 0), inset ? dc - t / 2 - 2 : zf, { hw: 'drawer', sl, note: 'Paltaryuyan titrəyir: siyirmənin qutusu maşına toxunmamalıdır, tam açılan və yumşaq bağlanan bələdçi' }); }
    if (g.ps) A({ name: pre + ': çəkilən rəf (maşınların arası)', shape: 'rect', w: Math.round(q.x1 - q.x0 - 30), h: Math.min(dc - 40, 450), x: r1((q.x0 + q.x1) / 2), y: Math.round(G.ph + g.ah + 20), z: Math.round(dc - Math.min(dc - 40, 450) / 2 - 10), edge: 2 });
    const top = H - G.cs;
    if (top >= 250) { A({ name: pre + ' ara panel', shape: 'rect', w: Math.round(q.x1 - q.x0), h: dc, x: r1((q.x0 + q.x1) / 2), y: G.cs, z: dc / 2 });
      A({ name: pre + ' üst dolab arxası', shape: 'rect', w: Math.round(x1 - x0 - 2), h: Math.round(top - 2), orient: 'front', mat: 'back', x: r1((x0 + x1) / 2), y: G.cs + 1, z: -2, edge: 0 });
      if (g.co === 'open') { const ns = Math.max(0, Math.round(top / 330) - 1); for (let s2 = 1; s2 <= ns; s2++) shelf(pre + ' üst açıq rəfi' + (ns > 1 ? ' ' + s2 : ''), x0, x1, G.cs + s2 * top / (ns + 1), dc); }
      else { if (top > 600) shelf(pre + ' üst dolab rəfi', x0, x1, G.cs + top / 2, dc);
        doors(pre + ' üst dolab', x0, x1, G.cs, H, zf, G.L ? 'L' : 'R'); } }
    if (g.cov) { const y1 = top >= 250 ? G.cs - 1.5 : H; const dw = (x1 - x0) / 2;
      [0, 1].forEach(j => front(pre + ' qapısı (maşınlar) ' + (j + 1), x0 + j * dw, x0 + (j + 1) * dw, G.ph > 0 ? G.ph : 0, y1, zf, { hw: 'door', hinge: j ? 'R' : 'L', note: 'Quruducu üçün havalandırma: qapının altında və üstündə 20–30 mm boşluq və ya barmaqlıq' })); } }
  else {
    const ys = TH - tt, oX = G.L ? G.bx0 : G.bx1 - t, iX = G.L ? G.bx1 - t : G.bx0;
    if (G.outerT) A({ name: 'Yan panel (maşın yeri)', shape: 'rect', w: dc + t, h: ys, orient: 'side', x: r1(oX + t / 2), y: 0, z: (dc + t) / 2 });
    if (G.innerT) A({ name: 'Yan panel (maşın yeri, o biri tərəf)', shape: 'rect', w: dc + t, h: ys, orient: 'side', x: r1(iX + t / 2), y: 0, z: (dc + t) / 2 });
    G.niches.slice(1).forEach((q, i) => A({ name: 'Maşınlar arası arakəsmə', shape: 'rect', w: dc, h: ys, orient: 'side', x: r1(q.x0 - t / 2), y: 0, z: dc / 2 }));
    G.niches.forEach((q, i) => A({ name: 'Üstlük altı planka (maşın yeri' + (G.niches.length > 1 ? ' ' + (i + 1) : '') + ')', shape: 'rect', w: Math.round(q.x1 - q.x0), h: 100, x: r1((q.x0 + q.x1) / 2), y: Math.round(ys - t), z: 60, edge: 0 }));
    G.niches.forEach((q, i) => { if (G.raised) pedestal('Podium' + (G.niches.length > 1 ? ' ' + (i + 1) : ''), q); appl(G.nm === 2 && i === (G.L ? 1 : 0) ? 'dryer' : 'washer', q, G.ph); }); }
  // dar açıq rəf: maşın yeri ilə penal / divar arasında (sütunda tam hündürlük, yan-yana düzülüşdə üstlüyün altında)
  if (G.fill) { const f = G.fill, ya = G.stack ? g.pl : yb0, yb = G.stack ? H : ybT, w = f.x1 - f.x0, cx = r1((f.x0 + f.x1) / 2), pre = 'Dar açıq rəf';
    if (f.px != null) A({ name: pre + ' yan paneli', shape: 'rect', w: dc, h: Math.round(yb), orient: 'side', x: r1(f.px), y: 0, z: dc / 2 });
    A({ name: pre + ' altı', shape: 'rect', w: Math.round(w - 2), h: dc, x: cx, y: ya, z: dc / 2 });
    if (G.stack) A({ name: pre + ' üstü', shape: 'rect', w: Math.round(w - 2), h: dc, x: cx, y: H - t, z: dc / 2 });
    A({ name: pre + ' arxası', shape: 'rect', w: Math.round(w - 2), h: Math.round(yb - ya - 2), orient: 'front', mat: 'back', x: cx, y: ya + 1, z: -2, edge: 0 });
    if (g.pl > 0 && ya > 0) A({ name: pre + ' sokolu', shape: 'rect', w: Math.round(w - 2), h: ya, orient: 'front', x: cx, y: 0, z: dc - 30 - t / 2, edge: 0.4 });
    const top = G.stack ? H - t : yb, ns = Math.max(1, Math.round((top - ya - t) / 350) - 1);
    for (let k = 1; k <= ns; k++) A({ name: pre + ' rəfi' + (ns > 1 ? ' ' + k : ''), shape: 'rect', w: Math.round(w - 2), h: dc - 20, x: cx, y: Math.round(ya + t + k * (top - ya - t) / (ns + 1)), z: (dc - 20) / 2,
      note: k === 1 ? 'Yuyucu vasitələr, dəsmal üçün; rəflər yan panellərə rəf tutucusu ilə taxılır' : undefined }); }
  // üstlük
  G.tops.forEach(q => { const w = q.x1 - q.x0;
    A({ name: 'Üstlük', shape: 'rect', w: Math.round(w), h: D, orient: 'flat', x: r1((q.x0 + q.x1) / 2), y: TH - t, z: D / 2, edge: 2, note: G.sinkI >= 0 ? 'Çanaq üçün kəsik yerində çanağın şablonu ilə açılır' : undefined });
    if (g.thk) A({ name: 'Üstlük qalınlaşdırma (ön)', shape: 'rect', w: Math.round(w), h: 80, x: r1((q.x0 + q.x1) / 2), y: TH - 2 * t, z: D - 40, edge: 2 }); });
  if (G.sinkI >= 0) { const q = G.bases[G.sinkI], cx = r1((q.x0 + q.x1) / 2), sw = Math.round(Math.min(q.x1 - q.x0 - 120, 500)), sd = Math.round(Math.min(D - 170, 430)), zc = Math.round(D / 2 + 15);
    deco({ t: 'sink', x: cx, y: TH, z: zc, w: sw, d: sd });
    deco({ t: 'faucet', ft: 'deck', x: cx, y: TH, z: Math.round(zc - sd / 2 - 45), reach: Math.round(sd / 2 - 10), fin: g.ff }); }
  // üst dolablar / açıq rəflər
  G.ups.forEach((u, i) => { const pre = (u.open ? 'Üst açıq rəf ' : 'Üst dolab ') + (i + 1), d = g.ud, ya = G.yu0, yb = H, w = u.x1 - u.x0;
    [u.x0 + t / 2, u.x1 - t / 2].forEach((x, k) => A({ name: pre + ' ' + (k ? 'sağ' : 'sol') + ' yanı', shape: 'rect', w: d, h: Math.round(yb - ya), orient: 'side', x: r1(x), y: ya, z: d / 2 }));
    A({ name: pre + ' üstü', shape: 'rect', w: Math.round(w - 2 * t), h: d, x: r1((u.x0 + u.x1) / 2), y: yb - t, z: d / 2 });
    A({ name: pre + ' altı', shape: 'rect', w: Math.round(w - 2 * t), h: d, x: r1((u.x0 + u.x1) / 2), y: ya, z: d / 2 });
    A({ name: pre + ' arxası', shape: 'rect', w: Math.round(w - 2), h: Math.round(yb - ya - 2), orient: 'front', mat: 'back', x: r1((u.x0 + u.x1) / 2), y: ya + 1, z: -2, edge: 0 });
    const ns = Math.max(1, Math.round(G.uh / 350) - 1); for (let s = 1; s <= ns; s++) shelf(pre + ' rəfi' + (ns > 1 ? ' ' + s : ''), u.x0, u.x1, ya + s * G.uh / (ns + 1), d);
    if (!u.open) doors(pre, u.x0, u.x1, ya, yb, d + t / 2, (u.x0 + u.x1) / 2 < W / 2 ? 'L' : 'R');
    if (g.led) deco({ t: 'led', x0: Math.round(u.x0 + 30), x1: Math.round(u.x1 - 30), y: ya - 2, z: d - 40 }); });
  // qurutma: maşınların üstündə (sütunda — alt dolabların üstündə)
  if (g.dry !== 'none') { const x0 = G.stack ? G.rx0 : G.bx0, x1 = G.stack ? G.rx1 : G.bx1;
    if (x1 - x0 > 300) { const yTop = G.ups.length ? G.yu0 : Math.min(H - 200, TH + 900);
      if (g.dry === 'rail') deco({ t: 'bar', x0: Math.round(x0 + 40), x1: Math.round(x1 - 40), y: Math.round(yTop - 60), z: Math.round(Math.min(g.ud, 300) / 2 + 40), fin: g.ff });
      else deco({ t: 'rack', x: r1((x0 + x1) / 2), y: Math.round(Math.max(TH + 150, yTop - 520)), w: Math.round(Math.min(900, x1 - x0 - 100)), h: 420, d: 380, fin: g.ff }); } }
  // yan divarda asma açıq rəflər (L-forma): divara perpendikulyar dikmələr, rəflər divar boyunca
  if (G.side) { const q = G.side, pre = (q.L ? 'Sol' : 'Sağ') + ' divar rəfi', sd = q.x1 - q.x0, cx = r1((q.x0 + q.x1) / 2), y0 = q.y0, hh = H - y0, len = q.z1 - q.z0, nc = Math.max(1, Math.round(len / 600)), cw = (len - (nc + 1) * t) / nc;
    for (let k = 0; k <= nc; k++) A({ name: pre + ': dikmə ' + (k + 1), shape: 'rect', w: Math.round(sd), h: Math.round(hh), orient: 'front', x: cx, y: Math.round(y0), z: r1(q.z0 + t / 2 + k * (cw + t)), edge: k === 0 && !q.z0 ? 0.4 : 2 });
    const ns = Math.max(2, Math.round(hh / 330));
    for (let c2 = 0; c2 < nc; c2++) { const zc = r1(q.z0 + t + c2 * (cw + t) + cw / 2);
      for (let s2 = 0; s2 <= ns; s2++) { const y = s2 === ns ? H - t : y0 + s2 * (hh - t) / ns; A({ name: pre + (s2 === 0 ? ' altı' : s2 === ns ? ' üstü' : ' rəfi ' + s2) + (nc > 1 ? ' (' + (c2 + 1) + '-ci bölmə)' : ''), shape: 'rect', w: Math.round(sd - 2), h: Math.round(cw), x: cx, y: Math.round(y), z: zc, edge: 2,
        note: s2 === 0 && c2 === 0 ? 'Divara gizli kronşteynlə bərkidilir; altı boşdur — ütü taxtası, səbət üçün' : undefined }); } } }
  // hündür penal
  if (G.tall) { const q = G.tall, pre = G.corner ? 'Künc penalı' : 'Penal', ya = g.pl, hinge = G.corner ? (G.side.L ? 'L' : 'R') : g.tall === 'L' ? 'L' : 'R';
    box(pre, q.x0, q.x1, ya, H, dc, { top: true });
    const yS = penalDrw(A, { pre, cx: (q.x0 + q.x1) / 2, iw: q.x1 - q.x0 - 2 * t, fcx: (q.x0 + q.x1) / 2, fw: q.x1 - q.x0 - 3, ya, top: H, n: g.pdn, dh: g.pdh, d: dc, zf, t });
    const ns = Math.max(3, Math.round((H - yS) / 360) - 1), ys = g.tk === 'shelf' ? Array.from({ length: ns }, (_, k) => yS + (k + 1) * (H - yS) / (ns + 1)) : [H - 450, H - 220];
    ys.forEach((y, k) => shelf(pre + ' rəfi ' + (k + 1), q.x0, q.x1, y, dc));
    if (g.tk !== 'shelf' && H - 450 - (yS + 900) > 420) A({ name: pre + ': asma lövhə (süpürgə / tozsoran qarmaqları)', shape: 'rect', w: Math.round(q.x1 - q.x0 - 2 * t - 4), h: 400, orient: 'front', x: r1((q.x0 + q.x1) / 2), y: Math.round(yS + 900), z: t / 2 + 2, edge: 0 });
    if (g.tdo !== 'none') doors(pre, q.x0, q.x1, yS, H - 2, zf, hinge); }
}
function lauDeco(g) { const out = []; if (!g || g.t !== 'lau') return out; lauPanels(Object.assign({}, g, lauNorm(g, null, g.v)), () => {}, o => out.push(o)); return out; }
// şablonlar
const LAU_V = {
  lshape: { label: 'L-forma: açıq sütun (paltaryuyan + quruducu), tozsoran yeri, yan divarda açıq rəflər', W: 1600, H: 2400, D: 650, lay: 'stack', pos: 'R', ps: false, co: 'open', up: 'none',
    tall: 'L', tw: 450, tk: 'broom', tdo: 'none', sw: 'L', sl: 1200, sd: 300, sy: 1100, sg: 100 },
  sideL: { label: 'Yan-yana: paltaryuyan + quruducu solda, qapılı dolablar', W: 2400, pos: 'L', bk: 'door', up: 'cab' },
  sideR: { label: 'Yan-yana sağda, siyirməli dolablar', W: 2400, pos: 'R', bk: 'drw', up: 'cab' },
  sideSink: { label: 'Yan-yana + çanaq (əl yuma), üst dolablar', W: 2600, pos: 'L', bk: 'door', sink: true, up: 'cab' },
  sideBasket: { label: 'Yan-yana + çirkli paltar səbətləri', W: 2400, pos: 'L', bk: 'bsk', up: 'cab', dry: 'rail' },
  sideMix: { label: 'Yan-yana, maşınların üstündə açıq rəf + asılqan barı', W: 2600, pos: 'R', bk: 'mix', up: 'mix', dry: 'rail', led: true },
  sideOpen: { label: 'Açıq rəflər, qurutma barı (skandinav)', W: 2200, pos: 'L', bk: 'open', up: 'open', dry: 'rail' },
  sideIron: { label: 'Yan-yana + ütü taxtalı penal', W: 3000, pos: 'L', bk: 'drw', up: 'cab', tall: 'R', tk: 'iron' },
  sideRack: { label: 'Yan-yana + açılan divar quruducusu', W: 2400, pos: 'R', bk: 'door', sink: true, up: 'none', dry: 'rack' },
  stackL: { label: 'Üst-üstə sütun solda + tezgah, çanaq', W: 2000, lay: 'stack', pos: 'L', bk: 'door', sink: true, up: 'cab' },
  stackR: { label: 'Üst-üstə sütun sağda + siyirmələr', W: 1800, lay: 'stack', pos: 'R', bk: 'drw', up: 'cab' },
  stackOnly: { label: 'Dar yer: yalnız sütun (700 mm)', W: 700, lay: 'stack', pos: 'L', up: 'none' },
  stackHidden: { label: 'Gizli sütun: maşınlar qapı arxasında', W: 700, D: 700, lay: 'stack', pos: 'L', cov: true, up: 'none' },
  stackHiddenWide: { label: 'Gizli sütun + səbətli tezgah', W: 1700, D: 700, lay: 'stack', pos: 'R', cov: true, bk: 'bsk', up: 'cab' },
  stackBroom: { label: 'Sütun + süpürgə penalı + tezgah', W: 2400, lay: 'stack', pos: 'L', bk: 'door', up: 'cab', tall: 'R', tk: 'broom', tw: 450 },
  stackPed: { label: 'Sütun podiumda (siyirmə) + çanaq', W: 2000, lay: 'stack', pos: 'R', ph: 300, bk: 'drw', sink: true, up: 'cab' },
  raised: { label: 'Podiumda (əyilmədən), altında siyirmələr', W: 2400, lay: 'raised', ph: 400, pos: 'L', bk: 'drw', up: 'cab', H: 2500 },
  raisedSink: { label: 'Podiumda + çanaq, açıq rəf', W: 2600, lay: 'raised', ph: 350, pos: 'R', bk: 'door', sink: true, up: 'mix', dry: 'rail', H: 2500 },
  oneSink: { label: 'Kompakt: paltaryuyan + çanaq (1300)', W: 1300, lay: 'one', pos: 'L', bk: 'door', sink: true, up: 'cab' },
  oneBath: { label: 'Vanna otağında: paltaryuyan + səbət', W: 1300, lay: 'one', pos: 'R', bk: 'bsk', up: 'open' },
  lux: { label: 'Lüks 3200: maşınlar, çanaq, səbətlər, ütü penalı', W: 3200, pos: 'L', bk: 'bsk', sink: true, up: 'cab', tall: 'R', tk: 'iron', tw: 550, led: true, dry: 'rail' },
  sage: { label: 'Adaçayı yaşıl, latun tutacaq, çanaq', W: 2600, pos: 'R', bk: 'mix', sink: true, up: 'cab', ff: 'brass' },
  black: { label: 'Qara-ağac: sütun + açıq rəflər', W: 2200, lay: 'stack', pos: 'L', bk: 'drw', up: 'open', dry: 'rail', ff: 'black' }
};
const LAU_TPL = { lshape: ['egg-U702', 'egg-U702', { id: 'push' }], sideL: ['ldsp-white', 'ldsp-white', { id: 'bar-128', fin: 'chrome' }], sideR: ['ldsp-grey', 'ldsp-white', { id: 'bar-160', fin: 'black' }], sideSink: ['ldsp-cream', 'ldsp-white', { id: 'knob-30', fin: 'gold' }],
  sideBasket: ['ldsp-white', 'ldsp-sonoma', { id: 'push' }], sideMix: ['ldsp-sonoma', 'ldsp-white', { id: 'bar-128', fin: 'black' }], sideOpen: ['ldsp-white', 'ldsp-sonoma', { id: 'push' }],
  sideIron: ['ldsp-white', 'ldsp-white', { id: 'bar-128', fin: 'chrome' }], sideRack: ['ldsp-cream', 'ldsp-cream', { id: 'knob-30', fin: 'chrome' }], stackL: ['ldsp-white', 'ldsp-white', { id: 'bar-128', fin: 'chrome' }],
  stackR: ['ldsp-grey', 'ldsp-grey', { id: 'bar-160', fin: 'black' }], stackOnly: ['ldsp-white', 'ldsp-white', { id: 'push' }], stackHidden: ['ldsp-sonoma', 'ldsp-white', { id: 'push' }],
  stackHiddenWide: ['ldsp-white', 'ldsp-white', { id: 'bar-128', fin: 'chrome' }], stackBroom: ['ldsp-cream', 'ldsp-white', { id: 'knob-30', fin: 'gold' }], stackPed: ['ldsp-white', 'ldsp-white', { id: 'bar-160', fin: 'chrome' }],
  raised: ['ldsp-white', 'ldsp-white', { id: 'bar-128', fin: 'chrome' }], raisedSink: ['ldsp-sonoma', 'ldsp-sonoma', { id: 'bar-128', fin: 'black' }], oneSink: ['ldsp-white', 'ldsp-white', { id: 'bar-128', fin: 'chrome' }],
  oneBath: ['ldsp-walnut', 'ldsp-white', { id: 'push' }], lux: ['ldsp-white', 'ldsp-white', { id: 'bar-160', fin: 'gold' }], sage: ['egg-U604', 'ldsp-white', { id: 'knob-30', fin: 'brass' }],
  black: ['ldsp-anthr', 'ldsp-walnut', { id: 'bar-160', fin: 'black' }] };
const LAU_KIND = Object.fromEntries(Object.keys(LAU_V).map(k => ['lau' + k[0].toUpperCase() + k.slice(1), k]));
Object.keys(LAU_KIND).forEach(k => { const v = LAU_KIND[k], g = Object.assign({}, LAU_DEF, LAU_V[v]);
  PRESETS[k] = { label: LAU_V[v].label, desc: [LAU_LAY[g.lay] + ' · ' + LAU_POS[g.pos].toLowerCase(), g.sink ? 'çanaq' : '', g.tall !== 'none' ? 'penal (' + LAU_TK[g.tk].toLowerCase() + ')' : '', g.sw && g.sw !== 'none' ? 'L-forma: ' + LAU_SW[g.sw].toLowerCase() + ' rəflər' : '', g.W + ' mm'].filter(Boolean).join(' · '), free: true, make: () => freeTpl(k) }; });
// ===== Yataq otağı: yatağın sağında və solunda tumbalar (siyirməli, qapılı, nişli, asma, ayaqlı), başlıq paneli, rəf =====
const BED_SIDE = { LR: 'Hər iki tərəfdə', L: 'Yalnız solda', R: 'Yalnız sağda' };
const BED_TY = { drw: 'Siyirmələr', door: 'Qapı + rəf', niche: 'Siyirmə + açıq niş', open: 'Açıq rəflər' };
const BED_FO = { full: 'Fasad üstün önünü örtür (standart)', under: 'Fasad üstün altında (üstün kənarı görünür)' };
const BED_MT = { floor: 'Döşəmədə (sokollu)', legs: 'Ayaqlı', wall: 'Asma (divardan)' };
const BED_HB = { none: 'Yoxdur', panel: 'LDSP panel', soft: 'Yumşaq panellər', slat: 'Reyka (şaquli)' };
const BED_HBW = { bed: 'Yalnız yatağın arxasında', full: 'Bütün divar (tumbalarla birlikdə)' };
const BED_DEF = { bw: 1600, bl: 2000, mh: 550, gap: 20, bed: true, side: 'LR', nw: 450, nh: 550, nd: 400, ty: 'drw', nn: 2, mt: 'floor', pl: 60, lh: 150, leg: 'taper', lf: 'gold', bh: 250,
  hb: 'none', hbW: 'bed', hbH: 1200, sh: false, shd: 200, shy: 1500, led: false, ft: 'velur', fc: '#c9b9a3', ff: 'gold' };
function bedNorm(g0, S, v) {
  const V = Object.assign({}, BED_DEF, BED_V[v] || {}), q = k => g0[k] === undefined ? V[k] : g0[k], pick = (k, M) => M[q(k)] ? q(k) : V[k], b = k => { const x = q(k); return !!(+x || x === true); };
  const o = { bw: clamp(num(q('bw')), 800, 2200), bl: clamp(num(q('bl')), 1800, 2200), mh: clamp(num(q('mh')), 300, 750), gap: clamp(num(q('gap')), 0, 300), bed: b('bed'), side: pick('side', BED_SIDE),
    nw: clamp(num(q('nw')), 300, 800), nh: clamp(num(q('nh')), 300, 900), nd: clamp(num(q('nd')), 250, 550), ty: pick('ty', BED_TY), nn: clamp(int(q('nn')), 1, 4), mt: pick('mt', BED_MT),
    pl: clamp(num(q('pl')), 0, 150), lh: clamp(num(q('lh')), 80, 400), leg: LEG_BY[q('leg')] ? q('leg') : V.leg, lf: LEG_FIN[q('lf')] ? q('lf') : V.lf, bh: clamp(num(q('bh')), 150, 600),
    hb: pick('hb', BED_HB), hbW: pick('hbW', BED_HBW), hbH: clamp(num(q('hbH')), 700, 2600), sh: b('sh'), shd: clamp(num(q('shd')), 120, 350), shy: clamp(num(q('shy')), 900, 2400), led: b('led'),
    ft: FAB_BY && FAB_BY[q('ft')] ? q('ft') : V.ft, fc: /^#[0-9a-f]{6}$/i.test(String(q('fc'))) ? q('fc') : V.fc, ff: LEG_FIN[q('ff')] ? q('ff') : V.ff, fo: q('fo') === 'under' ? 'under' : 'full' };
  if (o.pl > 0 && o.pl < 30) o.pl = 30;   // sokol 30 mm-dən alçaq kəsilmir
  if (o.mt === 'legs') o.nh = Math.max(o.nh, o.lh + 180);
  if (o.mt === 'wall') o.bh = Math.min(o.bh, o.nh - 100);
  o.hbH = Math.max(o.hbH, o.nh + 300); o.shy = Math.max(o.shy, (o.hb !== 'none' ? o.hbH : o.nh) + 150);
  return o;
}
// ölçülər: tumbalar, yatağın yeri, başlıq, rəf
function bedGeo(g) {
  const t = 18, L = g.side !== 'R', R = g.side !== 'L', zo = g.hbW === 'full' && (g.hb === 'panel' || g.hb === 'slat') ? (g.hb === 'panel' ? t : 20) + 6 : 0;
  const bx0 = L ? g.nw + g.gap : 0, bx1 = bx0 + g.bw, W = bx1 + (R ? g.gap + g.nw : 0), stands = [];
  if (L) stands.push({ s: 'L', x0: 0, x1: g.nw }); if (R) stands.push({ s: 'R', x0: W - g.nw, x1: W });
  const y0 = g.mt === 'legs' ? g.lh : g.mt === 'wall' ? g.nh - g.bh : 0, yT = g.nh - t, yb = g.mt === 'floor' ? g.pl : y0;
  const hx0 = g.hbW === 'full' ? 0 : bx0, hx1 = g.hbW === 'full' ? W : bx1;
  const hy0 = g.hb === 'soft' ? Math.max(g.mh - 50, g.hbW === 'full' ? g.nh + 20 : 0) : g.hb === 'panel' && g.hbW === 'bed' ? Math.max(0, g.mh - 250) : 0;
  const hd = g.hb === 'soft' ? 50 : g.hb === 'slat' ? 20 : g.hb === 'panel' ? t : 0, zb = g.hb === 'none' ? 0 : hd;
  const H = Math.max(g.nh, g.hb !== 'none' ? g.hbH : 0, g.sh ? g.shy + t : 0, g.bed ? g.mh + 300 : 0), D = Math.max(g.nd + zo, g.bed ? zb + g.bl + 60 : 0);
  return { t, W, H, D, L, R, zo, bx0, bx1, stands, y0, yT, yb, hx0, hx1, hy0, hd, zb, hh: yT - yb };
}
function bedPanels(g, F, Dc) {
  const deco = typeof Dc === 'function' ? Dc : () => {};
  const G = bedGeo(g), { t, zo, y0, yT, yb } = G, A = F, r1 = v => Math.round(v * 10) / 10, d = g.nd, zf = zo + d + t / 2, zc = zo + d / 2;
  const drawer = (nm, x0, x1, fy0, fy1, yMin) => { const dw = x1 - x0, sl = Math.max(250, Math.min(500, Math.floor((d - 30) / 50) * 50)), bw = dw - 2 * t - 26, by = Math.round(Math.max(fy0 + 20, (yMin || 0) + t + 12)), bh = clamp(Math.round((fy1 - by - 35) / 10) * 10, 50, 250), bx = x0 + dw / 2, z0 = zo + d - sl, z1 = zo + d;
    [bx - bw / 2 + t / 2, bx + bw / 2 - t / 2].forEach(xx => A({ name: nm + ': qutu yanı', shape: 'rect', w: sl, h: bh, orient: 'side', x: r1(xx), y: by, z: (z0 + z1) / 2, edge: 0.4 }));
    A({ name: nm + ': qutu önü', shape: 'rect', w: Math.round(bw - 2 * t), h: bh, orient: 'front', x: r1(bx), y: by, z: z1 - t / 2, edge: 0.4 });
    A({ name: nm + ': qutu arxası', shape: 'rect', w: Math.round(bw - 2 * t), h: bh, orient: 'front', x: r1(bx), y: by, z: z0 + t / 2, edge: 0.4 });
    A({ name: nm + ': qutu dibi', shape: 'rect', w: Math.round(bw - 2), h: sl - 2, mat: 'back', x: r1(bx), y: by - 4, z: (z0 + z1) / 2, edge: 0 }); return sl; };
  const front = (nm, x0, x1, fy0, fy1, o) => A(Object.assign({ name: nm, shape: 'rect', w: Math.round(x1 - x0 - 3), h: Math.round(fy1 - fy0 - 3), orient: 'front', mat: 'facade', x: r1((x0 + x1) / 2), y: r1(fy0 + 1.5), z: zf, fac: true }, o || {}));
  const shelf = (nm, x0, x1, y) => A({ name: nm, shape: 'rect', w: Math.round(x1 - x0 - 2 * t - 2), h: d - 20, x: r1((x0 + x1) / 2), y: Math.round(y), z: zo + (d - 20) / 2 });
  const mid = (nm, x0, x1, y) => A({ name: nm, shape: 'rect', w: Math.round(x1 - x0 - 2 * t), h: d, x: r1((x0 + x1) / 2), y: Math.round(y), z: zc });
  G.stands.forEach(q => { const pre = 'Tumba (' + (q.s === 'L' ? 'sol' : 'sağ') + ')', w = q.x1 - q.x0, cx = (q.x0 + q.x1) / 2, sy = g.mt === 'floor' ? 0 : y0;
    [q.x0 + t / 2, q.x1 - t / 2].forEach((x, k) => A({ name: pre + ' ' + (k ? 'sağ' : 'sol') + ' yanı', shape: 'rect', w: d, h: Math.round(yT - sy), orient: 'side', x: r1(x), y: sy, z: zc }));
    A({ name: pre + ' altı', shape: 'rect', w: Math.round(w - 2 * t), h: d, x: r1(cx), y: yb, z: zc });
    A({ name: pre + ' üstü', shape: 'rect', w: Math.round(w), h: d, x: r1(cx), y: yT, z: zc, edge: 2 });
    A({ name: pre + ' arxası', shape: 'rect', w: Math.round(w - 2), h: Math.round(yT + t - yb - 2), orient: 'front', mat: 'back', x: r1(cx), y: yb + 1, z: zo - 2, edge: 0, note: g.mt === 'wall' ? 'Asma tumba: divara 2 asma qarmaq (və ya gizli kronşteyn) ilə bərkidilir' : undefined });
    if (g.mt === 'floor' && g.pl > 0) A({ name: pre + ' sokolu', shape: 'rect', w: Math.round(w - 2 * t), h: g.pl, orient: 'front', x: r1(cx), y: 0, z: zo + d - 30 - t / 2, edge: 0.4 });
    if (g.mt === 'legs') { const L0 = LEG_BY[g.leg] || LEGS[0]; [q.x0 + 40, q.x1 - 40].forEach(xx => [zo + d - 40, zo + 40].forEach(zz => A({ name: pre + ' ayağı', shape: 'leg', leg: g.leg, fin: g.lf, w: L0.d, h: g.lh, x: r1(xx), y: 0, z: zz }))); }
    // ex: fasad üst panelin önünü də örtür (standart) — fasadın üstü tumbanın üstü ilə bir səviyyədə
    const ex = g.fo === 'under' ? 0 : t, fy0 = yb, fy1 = yT, hh = fy1 - fy0, hinge = q.s, ty = g.ty === 'niche' && hh < 300 ? 'drw' : g.ty, nn = ty !== g.ty ? 1 : g.nn;   // alçaq tumbada niş yerinə bir siyirmə
    if (ty === 'drw') { const n = clamp(nn, 1, Math.max(1, Math.floor(hh / 110))), dh = hh / n;
      const fdh = (hh + ex) / n;   // fasadlar bərabər; qutular korpusun içində qalır
      for (let j = 0; j < n; j++) { const nm = pre + ': siyirmə' + (n > 1 ? ' ' + (n - j) : ''), a0 = fy0 + j * fdh, a1 = a0 + fdh, sl = drawer(nm, q.x0, q.x1, a0, Math.min(a1, fy1), j ? 0 : yb); front(nm, q.x0, q.x1, a0, a1, { hw: 'drawer', sl }); } }
    else if (ty === 'door') { if (hh > 280) shelf(pre + ' rəfi', q.x0, q.x1, fy0 + hh / 2); front(pre + ' qapısı', q.x0, q.x1, fy0, fy1 + ex, { hw: 'door', hinge }); }
    else if (ty === 'niche') { const top = clamp(Math.round(hh * 0.4), 120, 200), nm = pre + ': siyirmə';
      mid(pre + ' ara panel', q.x0, q.x1, fy1 - top - t);
      const sl = drawer(nm, q.x0, q.x1, fy1 - top, fy1, fy1 - top - t); front(nm, q.x0, q.x1, fy1 - top, fy1 + ex, { hw: 'drawer', sl });
      if (g.mt !== 'wall' && hh - top > 120) A({ name: pre + ' önü (niş altı planka)', shape: 'rect', w: Math.round(w - 3), h: Math.round(t + 2), orient: 'front', mat: 'facade', x: r1(cx), y: yb, z: zf, fac: true, edge: 2 }); }
    else { const ns = hh > 380 ? 2 : 1; for (let s = 1; s <= ns; s++) shelf(pre + ' rəfi' + (ns > 1 ? ' ' + s : ''), q.x0, q.x1, fy0 + s * hh / (ns + 1)); }
    if (g.led && g.mt === 'wall') deco({ t: 'led', x0: Math.round(q.x0 + 30), x1: Math.round(q.x1 - 30), y: y0 - 2, z: zo + d - 40 }); });
  // başlıq
  const hw = G.hx1 - G.hx0, hcx = (G.hx0 + G.hx1) / 2, hH = g.hbH - G.hy0;
  if (g.hb === 'panel') { const n = Math.max(1, Math.ceil(hw / 2750)); for (let i = 0; i < n; i++) A({ name: 'Yataq başlığı paneli' + (n > 1 ? ' ' + (i + 1) : ''), shape: 'rect', w: Math.round(hw / n), h: Math.round(hH), orient: 'front', mat: 'facade', x: r1(G.hx0 + (i + 0.5) * hw / n), y: G.hy0, z: t / 2, edge: 2, note: 'Divara gizli asqı (ziqzaq profil) və ya ankerlə bərkidilir' }); }
  else if (g.hb === 'soft') { const n = Math.max(2, Math.round(hw / 450)), pw = hw / n;
    for (let i = 0; i < n; i++) A({ name: 'Yumşaq başlıq paneli ' + (i + 1), shape: 'soft', sk: 'panel', w: Math.round(pw - 4), h: Math.round(hH), sd: 50, x: r1(G.hx0 + (i + 0.5) * pw), y: G.hy0, z: 25, ft: g.ft, fc: g.fc }); }
  else if (g.hb === 'slat') { const sw = 40, step = 60, n = Math.max(3, Math.floor((hw + step - sw) / step)), x0 = hcx - ((n - 1) * step) / 2;
    for (let i = 0; i < n; i++) A({ name: 'Başlıq reykası ' + (i + 1), shape: 'rect', w: sw, h: Math.round(hH), orient: 'front', mat: 'facade', x: r1(x0 + i * step), y: G.hy0, z: 10, edge: 2 }); }
  if (g.led && g.hb !== 'none') deco({ t: 'led', x0: Math.round(G.hx0 + 30), x1: Math.round(G.hx1 - 30), y: Math.round(g.hbH + 2), z: Math.max(10, G.hd - 10) });
  // yatağın üstündə rəf
  if (g.sh) { const x0 = g.hbW === 'full' && g.hb !== 'none' ? G.hx0 : G.bx0, x1 = g.hbW === 'full' && g.hb !== 'none' ? G.hx1 : G.bx1, zs = G.zb, w = x1 - x0, n = Math.max(1, Math.ceil(w / 2750));
    for (let i = 0; i < n; i++) A({ name: 'Yatağın üstündə rəf' + (n > 1 ? ' ' + (i + 1) : ''), shape: 'rect', w: Math.round(w / n), h: g.shd, x: r1(x0 + (i + 0.5) * w / n), y: g.shy, z: r1(zs + g.shd / 2), edge: 2, note: 'Gizli rəf tutacağı (ştır) ilə divara bərkidilir' });
    if (g.led) deco({ t: 'led', x0: Math.round(x0 + 30), x1: Math.round(x1 - 30), y: g.shy - 2, z: Math.round(zs + g.shd - 40) }); }
  // yataq (yalnız görüntü)
  if (g.bed) deco({ t: 'bed', x: r1((G.bx0 + G.bx1) / 2), y: 0, z: r1(G.zb + g.bl / 2), w: g.bw, l: g.bl, h: g.mh, fc: g.fc, hb: g.hb === 'none' });
}
function bedDeco(g) { const out = []; if (!g || g.t !== 'bed') return out; bedPanels(Object.assign({}, g, bedNorm(g, null, g.v)), () => {}, o => out.push(o)); return out; }
// şablonlar
const BED_V = {
  classic: { label: 'Klassik: 2 siyirməli tumbalar (sokollu)', ty: 'drw', nn: 2 },
  drw3: { label: '3 siyirməli hündür tumbalar', ty: 'drw', nn: 3, nh: 650, nw: 500 },
  one: { label: 'Bir siyirmə + açıq niş', ty: 'niche', nh: 550 },
  door: { label: 'Qapılı tumbalar (rəfli)', ty: 'door', nh: 560 },
  open: { label: 'Açıq rəfli tumbalar (skandinav)', ty: 'open', nw: 400, nh: 500 },
  legsGold: { label: 'Qızılı ayaqlı, siyirmə + niş', ty: 'niche', mt: 'legs', lh: 200, leg: 'taper', lf: 'gold', nh: 560 },
  legsRetro: { label: 'Retro: konus ayaq, 2 siyirmə', ty: 'drw', nn: 2, mt: 'legs', lh: 180, leg: 'taper', lf: 'oak', nh: 580 },
  hairpin: { label: 'Loft: hairpin ayaq, 1 siyirmə', ty: 'drw', nn: 1, mt: 'legs', lh: 300, leg: 'hairpin', lf: 'black', nh: 560 },
  float: { label: 'Asma tumbalar, 1 siyirmə (push)', ty: 'drw', nn: 1, mt: 'wall', bh: 200 },
  floatLed: { label: 'Asma + altında LED işıq', ty: 'drw', nn: 1, mt: 'wall', bh: 220, led: true },
  floatNiche: { label: 'Asma: siyirmə + açıq niş', ty: 'niche', mt: 'wall', bh: 300, nh: 600 },
  hbPanel: { label: 'Bütün divar başlıq paneli + asma tumbalar', ty: 'drw', nn: 1, mt: 'wall', bh: 220, hb: 'panel', hbW: 'full', hbH: 1200, led: true },
  hbPanelBed: { label: 'Yatağın arxasında panel + 2 siyirməli tumbalar', ty: 'drw', nn: 2, hb: 'panel', hbW: 'bed', hbH: 1150 },
  hbSoft: { label: 'Yumşaq başlıq + tumbalar', ty: 'drw', nn: 2, hb: 'soft', hbW: 'bed', hbH: 1250, ft: 'velur', fc: '#c9b9a3' },
  hbSoftFull: { label: 'Yumşaq panellər bütün divar + asma tumbalar', ty: 'drw', nn: 1, mt: 'wall', bh: 220, hb: 'soft', hbW: 'full', hbH: 1300, ft: 'velur', fc: '#8b8f94' },
  hbSlat: { label: 'Reyka başlıq + ayaqlı tumbalar', ty: 'niche', mt: 'legs', lh: 160, leg: 'round', lf: 'black', hb: 'slat', hbW: 'bed', hbH: 1300 },
  shelf: { label: 'Yatağın üstündə rəf + LED', ty: 'drw', nn: 2, sh: true, shy: 1300, led: true },
  hbShelf: { label: 'Başlıq paneli + rəf + LED (tam dəst)', ty: 'drw', nn: 2, mt: 'wall', bh: 300, nh: 600, hb: 'panel', hbW: 'full', hbH: 1100, sh: true, shy: 1500, led: true },
  king: { label: 'Geniş yataq 1800 + enli tumbalar 550', bw: 1800, nw: 550, ty: 'drw', nn: 2 },
  single: { label: 'Tək yataq 1200, bir tumba solda', bw: 1200, side: 'L', ty: 'drw', nn: 2 },
  oneR: { label: 'Bir tumba sağda (divar tərəfi boş)', side: 'R', ty: 'niche' },
  kids: { label: 'Uşaq otağı: 900 yataq, açıq rəfli tumba', bw: 900, side: 'R', nw: 400, nh: 500, ty: 'open', mh: 450 },
  xonca: { label: 'Klassik xonçalı, ceyran ayaq', ty: 'drw', nn: 2, mt: 'legs', lh: 140, leg: 'cabriole', lf: 'gold', nh: 600, dsty: 'xonca', dpat: 'neoRound', gold: true },
  wide: { label: 'Komod tipli 600 enli tumbalar (3 siyirmə)', nw: 600, nh: 700, nd: 450, ty: 'drw', nn: 3 }
};
const BED_TPL = { classic: ['ldsp-white', 'ldsp-white', { id: 'bar-128', fin: 'gold' }], drw3: ['ldsp-sonoma', 'ldsp-sonoma', { id: 'bar-128', fin: 'black' }], one: ['ldsp-cream', 'ldsp-cream', { id: 'knob-30', fin: 'gold' }],
  door: ['ldsp-walnut', 'ldsp-walnut', { id: 'knob-30', fin: 'brass' }], open: ['ldsp-white', 'ldsp-sonoma', { id: 'push' }], legsGold: ['ldsp-white', 'ldsp-white', { id: 'knob-30', fin: 'gold' }],
  legsRetro: ['ldsp-walnut', 'ldsp-walnut', { id: 'knob-30', fin: 'brass' }], hairpin: ['ldsp-craft', 'ldsp-anthr', { id: 'push' }], float: ['ldsp-white', 'ldsp-white', { id: 'push' }],
  floatLed: ['ldsp-artisan', 'ldsp-artisan', { id: 'push' }], floatNiche: ['ldsp-grey', 'ldsp-grey', { id: 'push' }], hbPanel: ['ldsp-halifax', 'ldsp-white', { id: 'push' }],
  hbPanelBed: ['ldsp-wotan', 'ldsp-white', { id: 'bar-128', fin: 'black' }], hbSoft: ['ldsp-cream', 'ldsp-cream', { id: 'knob-30', fin: 'gold' }], hbSoftFull: ['ldsp-white', 'ldsp-white', { id: 'push' }],
  hbSlat: ['ldsp-walnut', 'ldsp-anthr', { id: 'push' }], shelf: ['ldsp-sonoma', 'ldsp-white', { id: 'bar-128', fin: 'black' }], hbShelf: ['ldsp-craft', 'ldsp-white', { id: 'push' }],
  king: ['ldsp-grey', 'ldsp-grey', { id: 'bar-160', fin: 'chrome' }], single: ['ldsp-white', 'ldsp-white', { id: 'bar-128', fin: 'chrome' }], oneR: ['ldsp-sonoma', 'ldsp-sonoma', { id: 'push' }],
  kids: ['egg-U325', 'ldsp-white', { id: 'knob-30', fin: 'white' }], xonca: ['ldsp-white', 'ldsp-white', { id: 'knob-30', fin: 'gold' }], wide: ['ldsp-anthr', 'ldsp-anthr', { id: 'bar-160', fin: 'black' }] };
const BED_KIND = Object.fromEntries(Object.keys(BED_V).map(k => ['bed' + k[0].toUpperCase() + k.slice(1), k]));
Object.keys(BED_KIND).forEach(k => { const v = BED_KIND[k], g = Object.assign({}, BED_DEF, BED_V[v]);
  PRESETS[k] = { label: BED_V[v].label, desc: [BED_SIDE[g.side], BED_TY[g.ty].toLowerCase() + (g.ty === 'drw' ? ' (' + g.nn + ')' : ''), BED_MT[g.mt].toLowerCase(), g.hb !== 'none' ? 'başlıq: ' + BED_HB[g.hb].toLowerCase() : '', 'tumba ' + g.nw + '×' + g.nh + '×' + g.nd + ' mm', 'yataq ' + g.bw].filter(Boolean).join(' · '), free: true, make: () => freeTpl(k) }; });
// ===== Qarderob otağı: divarlar boyu açıq sistem (rəflər, asılqanlar, şalvarlıq, siyirmələr, ayaqqabı rəfləri), istəyə görə ada və güzgü =====
const WIC_SHP = { I: 'Bir divar', L: 'L-forma (arxa + sol)', U: 'U-forma (üç divar)', II: 'Paralel (iki üzbəüz divar)' };
const WIC_COL = { rod: 'Uzun asılqan (palto, don)', rod2: 'İki sıra asılqan', trs: 'Köynək + şalvarlıq', shelf: 'Rəflər', drw: 'Siyirmələr + rəflər', shoe: 'Ayaqqabı rəfləri', mir: 'Güzgü + aksesuar', cor: 'Künc rəfləri' };
const WIC_DR = { none: 'Açıq (qapısız)', hinged: 'Petləli qapılar', glass: 'Şüşə qapılar (alüminium profil)' };
const WIC_ISL = { none: 'Yoxdur', drw: 'Siyirməli ada', glass: 'Ada, şüşə üstlük (vitrin)' };
const WIC_DEF = { RW: 2600, RD: 2400, H: 2600, D: 550, pl: 80, shp: 'U', bk: [], lf: [], rt: [], dr: 'none', led: false, back: false, isl: 'none', iw: 1200, puf: false, ff: 'chrome', ft: 'velur', fc: '#d9d4cb' };
const wicCols = (a) => (Array.isArray(a) ? a : []).filter(isObj).slice(0, 10).map(q => ({ k: WIC_COL[q.k] ? q.k : 'shelf', w: clamp(num(q.w), 0, 1200) }));
function wicNorm(g0, S, v) {
  const V = Object.assign({}, WIC_DEF, WIC_V[v] || {}), q = k => g0[k] === undefined ? V[k] : g0[k], pick = (k, M) => M[q(k)] ? q(k) : V[k], b = k => { const x = q(k); return !!(+x || x === true); };
  const o = { RW: clamp(num(q('RW')), 900, 6000), RD: clamp(num(q('RD')), 900, 6000), H: clamp(num(q('H')), 1800, 3000), D: clamp(num(q('D')), 300, 700), pl: clamp(num(q('pl')), 0, 150), shp: pick('shp', WIC_SHP),
    bk: wicCols(q('bk')), lf: wicCols(q('lf')), rt: wicCols(q('rt')), dr: pick('dr', WIC_DR), led: b('led'), back: b('back'), isl: pick('isl', WIC_ISL), iw: clamp(num(q('iw')), 600, 2000), puf: b('puf'),
    ff: LEG_FIN[q('ff')] ? q('ff') : V.ff, ft: FAB_BY[q('ft')] ? q('ft') : V.ft, fc: /^#[0-9a-f]{6}$/i.test(q('fc') || '') ? String(q('fc')).toLowerCase() : V.fc };
  if (!o.bk.length && o.shp !== 'II') o.bk = [{ k: 'rod2', w: 0 }, { k: 'shelf', w: 0 }];
  if ((o.shp === 'L' || o.shp === 'U' || o.shp === 'II') && !o.lf.length) o.lf = [{ k: 'rod', w: 0 }];
  if ((o.shp === 'U' || o.shp === 'II') && !o.rt.length) o.rt = [{ k: 'shelf', w: 0 }];
  // divarlar sütunlara çatmalıdır (hər sütun ən azı 300 mm), ortada keçid qalmalıdır
  const need = a => 18 + a.length * 318, nc = o.shp === 'U' ? 2 : o.shp === 'L' ? 1 : 0;
  if (o.shp !== 'II') o.RW = Math.max(o.RW, need(o.bk) + nc * (o.D + 18));
  if (o.shp === 'U' || o.shp === 'II') o.RW = Math.max(o.RW, 2 * o.D + 600);
  if (o.shp === 'L' || o.shp === 'U') o.RD = Math.max(o.RD, o.D + Math.max(450, need(o.lf), o.shp === 'U' ? need(o.rt) : 0));
  if (o.shp === 'II') o.RD = Math.max(o.RD, need(o.lf), need(o.rt));
  return o;
}
// divarlar: uzunluq, başlanğıc, sütunların eni (0 — qalan yer bərabər bölünür); künclərdə arxa divarda künc sütunu
function wicGeo(g) {
  const t = 18, D = g.D, RW = g.RW, RD = g.RD, W = [], L = g.shp === 'L' || g.shp === 'U', R = g.shp === 'U', side = g.shp === 'II';
  const run = (id, len, cols, corL, corR) => { const list = cols.map((q, i) => Object.assign({ i }, q)); if (corL) list.unshift({ k: 'cor', w: D, auto: true }); if (corR) list.push({ k: 'cor', w: D, auto: true });
    const inner = len - t, fixed = list.reduce((a, q) => a + (q.w > 0 ? q.w + t : 0), 0), nAuto = list.filter(q => !(q.w > 0)).length;
    let aw = nAuto ? (inner - fixed) / nAuto - t : 0;
    if (nAuto && aw < 250) aw = 250;
    if (nAuto && aw > 950) { const m = Math.ceil((aw + t) / (950 + t)); const L2 = []; list.forEach(q => { if (q.w > 0) L2.push(q); else for (let r = 0; r < m; r++) L2.push(Object.assign({}, q, { sub: r })); }); list.length = 0; L2.forEach(q => list.push(q)); aw = (inner - fixed) / (nAuto * m) - t; }
    let x = t; const need = list.reduce((a, q) => a + (q.w > 0 ? q.w : aw) + t, 0), fixC = list.reduce((a, q) => a + (q.auto ? q.w : 0), 0);
    let eq = 0; if (need > inner + 0.5) eq = (inner - list.length * t - fixC) / list.filter(q => !q.auto).length;   // eni çatmırsa — sütunlar bərabər bölünür
    const cs = list.map(q => { const w = q.auto ? q.w : eq ? eq : (q.w > 0 ? q.w : aw), c = { k: q.k, x0: x, x1: x + w, auto: !!q.auto, i: q.auto ? -1 : q.i }; x += w + t; return c; });
    W.push({ id, len, cols: cs }); };
  if (g.shp !== 'II') run('bk', RW, g.bk, L, R);
  const sl = side ? RD : RD - D;
  if (L || side) run('lf', sl, g.lf);
  if (R || side) run('rt', sl, g.rt);
  // ada: otağın ortasında boş yerdə
  const fx0 = L || side ? D : 0, fx1 = R || side ? RW - D : RW, fz0 = side ? 0 : D, fz1 = RD, iw = Math.min(g.iw, fx1 - fx0 - 1200), idp = 600;
  const isl = g.isl !== 'none' && iw >= 600 && fz1 - fz0 >= idp + 1200 ? { x: (fx0 + fx1) / 2, z: (fz0 + fz1) / 2 + (side ? 0 : 100), w: Math.round(iw / 10) * 10, d: idp, h: 900 } : null;
  return { t, D, RW, RD, H: g.H, walls: W, free: { x0: fx0, x1: fx1, z0: fz0, z1: fz1 }, pass: Math.round(fx1 - fx0), isl };
}
function wicPanels(g, F, Dc) {
  const deco = typeof Dc === 'function' ? Dc : () => {};
  const G = wicGeo(g), { t, D, RW, RD, H } = G, r1 = v => Math.round(v * 10) / 10, pl = g.pl;
  G.walls.forEach(Wl => {
    // yerli koordinat: x — divar boyu, z — divardan otağa; dünya koordinatına çevrilir (yan divarlar 90° fırlanır)
    const tr = (x, z) => Wl.id === 'bk' ? [x, z, 0] : Wl.id === 'lf' ? [z, RD - x, 90] : [RW - z, (g.shp === 'II' ? 0 : D) + x, -90];
    const A = o => { const [x, z, rot] = tr(o.x, o.z); F(Object.assign({}, o, { x: r1(x), z: r1(z) }, rot ? { rot } : {})); };
    const dc = (o) => { const [x, z, rot] = tr(o.x, o.z); deco(Object.assign({}, o, { x: r1(x), z: r1(z), ry: rot })); };
    const wn = { bk: 'Arxa divar', lf: 'Sol divar', rt: 'Sağ divar' }[Wl.id], zf = D + t / 2;
    const shelf = (nm, c, y, d) => A({ name: nm, shape: 'rect', w: Math.round(c.x1 - c.x0 - 2), h: (d || D) - 10, orient: 'flat', x: (c.x0 + c.x1) / 2, y: Math.round(y), z: ((d || D) - 10) / 2 });
    const rod = (c, y, nm) => dc({ t: 'rod', x: (c.x0 + c.x1) / 2, y: Math.round(y), z: Math.round(D / 2), L: Math.round(c.x1 - c.x0), name: nm });
    // dik yanlar (sütunlar arası)
    const xs = [0].concat(Wl.cols.map(c => c.x1));
    xs.forEach((x, i) => A({ name: wn + ': yan ' + (i + 1), shape: 'rect', w: D, h: H, orient: 'side', x: x + t / 2, y: 0, z: D / 2 }));
    Wl.cols.forEach((c, ci) => { const w = c.x1 - c.x0, pre = wn + ', sütun ' + (ci + 1), cx = (c.x0 + c.x1) / 2;
      A({ name: pre + ': üst', shape: 'rect', w: Math.round(w), h: D, orient: 'flat', x: cx, y: H - t, z: D / 2 });
      A({ name: pre + ': alt', shape: 'rect', w: Math.round(w), h: D, orient: 'flat', x: cx, y: pl, z: D / 2 });
      if (pl > 0) A({ name: pre + ': sokol', shape: 'rect', w: Math.round(w), h: pl, orient: 'front', x: cx, y: 0, z: D - 30 - t / 2, edge: 0.4 });
      if (g.back || c.k === 'mir') A({ name: pre + ': arxa', shape: 'rect', w: Math.round(w + t - 2), h: H - 2, orient: 'front', mat: 'back', x: cx, y: 1, z: -2, edge: 0 });
      const y0 = pl + t, yTop = H - t, hat = yTop - 330;     // papaq rəfi
      const k = c.k;
      if (k === 'rod' || k === 'rod2' || k === 'trs') { shelf(pre + ': papaq rəfi', c, hat); rod(c, hat - 60, pre); }
      if (k === 'rod') { if (hat - 60 - 1700 > y0 + 300) shelf(pre + ': ayaqqabı rəfi', c, y0 + 220, D); }
      if (k === 'rod2') { const y2 = Math.round((hat + y0) / 2); shelf(pre + ': orta rəf', c, y2, D); rod(c, y2 - 60, pre + ' (aşağı)'); }
      if (k === 'trs') { const yb = y0 + 250, hh = 700; dc({ t: 'trs', x: cx, y: yb, z: Math.round(D / 2), L: Math.round(w - 10), h: hh, d: Math.round(D - 60), name: pre + ': şalvarlıq' });
        shelf(pre + ': şalvarlıq üstü rəf', c, yb + hh + 20); }
      if (k === 'shelf' || k === 'cor') { const n = Math.max(2, Math.round((yTop - y0) / 340) - 1); for (let s = 1; s <= n; s++) shelf(pre + ': rəf ' + s, c, y0 + s * (yTop - y0) / (n + 1)); }
      if (k === 'shoe') { const top = Math.min(1500, yTop - 500), n = Math.max(3, Math.floor((top - y0) / 200));
        for (let s = 1; s <= n; s++) { const y = y0 + s * (top - y0) / (n + 1); shelf(pre + ': ayaqqabı rəfi ' + s, c, y, D);
          A({ name: pre + ': ayaqqabı saxlayıcı ' + s, shape: 'rect', w: Math.round(w - 2), h: 40, orient: 'front', x: cx, y: Math.round(y + t), z: D - 20 - t / 2, edge: 2 }); }
        const n2 = Math.max(1, Math.round((yTop - top) / 340) - 1); for (let s = 1; s <= n2; s++) shelf(pre + ': rəf ' + s, c, top + s * (yTop - top) / (n2 + 1)); }
      if (k === 'drw') { const nd = 4, dh = 200, ytop = y0 + nd * dh, sl = Math.max(250, Math.min(500, Math.floor((D - 60) / 50) * 50)), zb = D - t - 2;
        for (let j = 0; j < nd; j++) { const a0 = y0 + j * dh, nm = pre + ': siyirmə ' + (nd - j), bw = w - 26, bh = 130, by = a0 + 25;
          [c.x0 + 13 + t / 2, c.x1 - 13 - t / 2].forEach(xx => A({ name: nm + ': qutu yanı', shape: 'rect', w: sl, h: bh, orient: 'side', x: xx, y: by, z: zb - sl / 2, edge: 0.4 }));
          A({ name: nm + ': qutu arxası', shape: 'rect', w: Math.round(bw - 2 * t), h: bh, orient: 'front', x: cx, y: by, z: zb - sl + t / 2, edge: 0.4 });
          A({ name: nm + ': qutu dibi', shape: 'rect', w: Math.round(bw - 2), h: sl - 2, orient: 'flat', mat: 'back', x: cx, y: by - 4, z: zb - sl / 2, edge: 0 });   // altdan mismarlanır — qutunun çöl ölçüsü − 2
          A({ name: nm, shape: 'rect', w: Math.round(w - 3), h: dh - 3, orient: 'front', mat: 'facade', x: cx, y: a0 + 1.5, z: D - t / 2 - 1, hw: 'drawer', sl, fac: true }); }
        shelf(pre + ': siyirmə üstü', c, ytop + 2);
        const n = Math.max(2, Math.round((yTop - ytop) / 340) - 1); for (let s = 1; s <= n; s++) shelf(pre + ': rəf ' + s, c, ytop + s * (yTop - ytop) / (n + 1)); }
      if (k === 'mir') { const mh = Math.min(1700, yTop - y0 - 500), mw = Math.round(Math.min(w - 60, 600));
        dc({ t: 'mirror', x: cx, y: y0 + 200, z: 4, w: mw, h: Math.round(mh), name: pre + ': güzgü' });
        shelf(pre + ': aksesuar rəfi', c, y0 + 120, D); shelf(pre + ': üst rəf', c, Math.max(y0 + 200 + mh + 40, hat), D);
        dc({ t: 'belt', x: c.x0 + 40, y: y0 + 700, z: Math.round(D / 2), name: pre + ': kəmər asqısı' }); }
      if (g.led) dc({ t: 'led', x: cx, y: yTop - 2, z: D - 30, L: Math.round(w - 40) });
      // qapılar: açıq sistemdə yoxdur; seçilsə — hər sütuna 1 və ya 2 qapı (bütöv hündürlük, sokolun üstündən)
      // 2300 mm-dən hündür qapı əyilir — üstdən antresol qapısı ilə bölünür
      if (g.dr !== 'none' && c.k !== 'cor') { const n = w > 620 ? 2 : 1, dw = w / n, ys = H - pl > 2300 ? H - 520 : 0, rows = ys ? [[pl, ys, ''], [ys, H, ' (antresol)']] : [[pl, H, '']];
        rows.forEach(([ya, yb, sfx]) => { for (let j = 0; j < n; j++) { const x0 = c.x0 - (j === 0 ? t / 2 : 0) + j * dw, x1 = c.x0 + (j + 1) * dw + (j === n - 1 ? t / 2 : 0);
          const o = { name: pre + ': qapı' + (n > 1 ? ' ' + (j + 1) : '') + sfx, shape: 'rect', w: Math.round(x1 - x0 - 3), h: Math.round(yb - ya - 3), orient: 'front', mat: 'facade', x: (x0 + x1) / 2, y: ya + 1.5, z: zf, hw: 'door', hinge: n > 1 ? (j ? 'R' : 'L') : (ci % 2 ? 'R' : 'L'), fac: true };
          if (g.dr === 'glass') Object.assign(o, { dst: 'alu', gl: 'bronze', pfc: g.ff === 'gold' || g.ff === 'brass' ? 'gold' : g.ff === 'chrome' ? 'silver' : 'black', pfw: 20 });
          A(o); } }); } }); });
  // ada
  if (G.isl) { const I = G.isl, x0 = I.x - I.w / 2, x1 = I.x + I.w / 2, z0 = I.z - I.d / 2, z1 = I.z + I.d / 2, h = I.h, F0 = o => F(o);
    [x0 + t / 2, x1 - t / 2].forEach((x, i) => F0({ name: 'Ada: yan ' + (i + 1), shape: 'rect', w: I.d, h: h - t, orient: 'side', x: r1(x), y: 0, z: r1(I.z) }));
    F0({ name: 'Ada: orta arakəsmə', shape: 'rect', w: Math.round(I.w - 2 * t), h: h - 2 * t - pl, orient: 'front', x: r1(I.x), y: pl + t, z: r1(I.z), edge: 0 });
    F0({ name: 'Ada: alt', shape: 'rect', w: Math.round(I.w - 2 * t), h: I.d - 2 * t - 4, orient: 'flat', x: r1(I.x), y: pl, z: r1(I.z) });
    if (pl > 0) [z0 + 30 + t / 2, z1 - 30 - t / 2].forEach((zz, i) => F0({ name: 'Ada: sokol ' + (i + 1), shape: 'rect', w: Math.round(I.w - 2 * t), h: pl, orient: 'front', x: r1(I.x), y: 0, z: r1(zz), edge: 0.4 }));
    if (g.isl === 'glass') { F0({ name: 'Ada: üstlük çərçivəsi', shape: 'rect', w: I.w, h: I.d, orient: 'flat', x: r1(I.x), y: h - t, z: r1(I.z), edge: 2, note: 'Ortası şüşə üçün frezlə açılır (kənardan 80 mm)' });
      deco({ t: 'iglass', x: r1(I.x), y: h, z: r1(I.z), w: I.w - 160, d: I.d - 160, name: 'Ada: şüşə üstlük (bərkidilmiş, 6 mm)' }); }
    else F0({ name: 'Ada: üstlük', shape: 'rect', w: I.w, h: I.d, orient: 'flat', x: r1(I.x), y: h - t, z: r1(I.z), edge: 2 });
    const nc = I.w > 900 ? 2 : 1, cw = (I.w - 2 * t) / nc, nd = 3, dh = (h - t - pl) / nd, sl = 250;
    [1, -1].forEach(s => { for (let c = 0; c < nc; c++) { const cx = x0 + t + (c + 0.5) * cw;
      for (let j = 0; j < nd; j++) { const a0 = pl + j * dh, nm = 'Ada (' + (s > 0 ? 'ön' : 'arxa') + '): siyirmə ' + (c * nd + nd - j);
        F0(Object.assign({ name: nm, shape: 'rect', w: Math.round(cw - 3), h: Math.round(dh - 3), orient: 'front', mat: 'facade', x: r1(cx), y: r1(a0 + 1.5), z: r1(I.z + s * (I.d / 2 - t / 2)), hw: 'drawer', sl, fac: true }, s < 0 ? { rot: 180 } : {}));
        const bw = cw - 26, by = a0 + 25, zc = I.z + s * (I.d / 2 - t - sl / 2 - 2);
        [cx - bw / 2 + t / 2, cx + bw / 2 - t / 2].forEach(xx => F0({ name: nm + ': qutu yanı', shape: 'rect', w: sl - 20, h: 100, orient: 'side', x: r1(xx), y: Math.round(by), z: r1(zc), edge: 0.4 }));
        F0({ name: nm + ': qutu dibi', shape: 'rect', w: Math.round(bw - 2), h: sl - 22, orient: 'flat', mat: 'back', x: r1(cx), y: Math.round(by - 4), z: r1(zc), edge: 0 }); } } }); }
  // pufik
  if (g.puf && !G.isl) { const f = G.free; F({ name: 'Pufik', shape: 'soft', sk: 'pouf', w: 500, h: 450, sd: 500, x: r1((f.x0 + f.x1) / 2), y: 0, z: r1((f.z0 + f.z1) / 2 + 150), ft: g.ft, fc: g.fc }); }
}
function wicDeco(g) { const out = []; if (!g || g.t !== 'wic') return out; wicPanels(Object.assign({}, g, wicNorm(g, null, g.v)), () => {}, o => out.push(o)); return out; }
// şablonlar
const WC = (k, w) => ({ k, w: w || 0 });
const WIC_V = {
  iMini: { label: 'Kiçik: bir divar, 2000 mm', shp: 'I', RW: 2000, RD: 1500, bk: [WC('rod2'), WC('shelf', 500), WC('rod')] },
  iShoes: { label: 'Bir divar: asılqan, şalvarlıq, ayaqqabı', shp: 'I', RW: 2800, RD: 1600, bk: [WC('shoe', 600), WC('rod2'), WC('trs', 800), WC('drw', 600)] },
  iLed: { label: 'Bir divar, LED işıqlı, qoz', shp: 'I', RW: 3000, RD: 1800, led: true, bk: [WC('rod'), WC('drw', 600), WC('rod2'), WC('shelf', 500)] },
  lClassic: { label: 'L-forma: asılqanlar + rəflər', shp: 'L', RW: 2400, RD: 2000, bk: [WC('rod2'), WC('drw', 600)], lf: [WC('rod'), WC('shelf', 500)] },
  lTrouser: { label: 'L-forma: şalvarlıq, siyirmə, ayaqqabı', shp: 'L', RW: 2600, RD: 2200, bk: [WC('trs', 800), WC('drw', 600), WC('rod2')], lf: [WC('shoe', 600), WC('rod')] },
  lMirror: { label: 'L-forma, güzgü sütunu ilə', shp: 'L', RW: 2600, RD: 2400, bk: [WC('rod2'), WC('mir', 600), WC('drw', 600)], lf: [WC('rod'), WC('shelf', 500)] },
  uClassic: { label: 'U-forma: üç divar boyu', shp: 'U', RW: 2600, RD: 2400, bk: [WC('drw', 600)], lf: [WC('rod2'), WC('shoe', 600)], rt: [WC('rod'), WC('shelf', 500)] },
  uHisHer: { label: 'U-forma: kişi və qadın tərəfi', shp: 'U', RW: 3000, RD: 2800, bk: [WC('mir', 600), WC('drw', 700)], lf: [WC('rod2'), WC('trs', 800), WC('shelf', 450)], rt: [WC('rod'), WC('rod2'), WC('shoe', 600)] },
  uIsland: { label: 'U-forma + siyirməli ada', shp: 'U', RW: 3400, RD: 3200, isl: 'drw', bk: [WC('drw', 700), WC('shelf', 600)], lf: [WC('rod2'), WC('trs', 800), WC('shoe', 600)], rt: [WC('rod'), WC('rod2'), WC('shelf', 500)] },
  uLux: { label: 'Lüks: U-forma, şüşə ada, LED, güzgü', shp: 'U', RW: 3800, RD: 3400, isl: 'glass', led: true, ff: 'gold', bk: [WC('shelf', 600), WC('mir', 700), WC('shelf', 600)], lf: [WC('rod'), WC('rod2'), WC('trs', 800), WC('shoe', 600)], rt: [WC('rod2'), WC('drw', 700), WC('rod'), WC('shoe', 600)] },
  uGlass: { label: 'U-forma, şüşə qapılı', shp: 'U', RW: 2800, RD: 2600, dr: 'glass', ff: 'black', bk: [WC('shelf', 600), WC('drw', 600)], lf: [WC('rod2'), WC('rod')], rt: [WC('shoe', 600), WC('rod2')] },
  uPouf: { label: 'U-forma + ortada pufik', shp: 'U', RW: 2800, RD: 2600, puf: true, bk: [WC('drw', 600), WC('mir', 600)], lf: [WC('rod2'), WC('shoe', 600)], rt: [WC('rod'), WC('trs', 800)] },
  iiCorridor: { label: 'Paralel: keçid kimi iki divar', shp: 'II', RW: 2000, RD: 2800, lf: [WC('rod2'), WC('drw', 600), WC('rod')], rt: [WC('shelf', 500), WC('rod2'), WC('shoe', 600)] },
  iiDoors: { label: 'Paralel, petləli qapılı', shp: 'II', RW: 2200, RD: 3000, dr: 'hinged', lf: [WC('rod2'), WC('rod2'), WC('drw', 600)], rt: [WC('rod'), WC('shelf', 500), WC('shoe', 600)] },
  iiLux: { label: 'Paralel, LED, şalvarlıq və ada', shp: 'II', RW: 3000, RD: 3200, led: true, isl: 'drw', iw: 1000, lf: [WC('rod2'), WC('trs', 800), WC('rod')], rt: [WC('shoe', 600), WC('drw', 600), WC('rod2')] },
  lCompact: { label: 'Kiçik L-forma (1800 × 1600)', shp: 'L', RW: 1800, RD: 1600, bk: [WC('rod2')], lf: [WC('shelf', 450)] },
  uKids: { label: 'Uşaq: alçaq asılqanlar, rəflər', shp: 'U', RW: 2400, RD: 2200, H: 2400, bk: [WC('shelf', 600)], lf: [WC('rod2'), WC('drw', 600)], rt: [WC('rod2'), WC('shoe', 500)] },
  lBlack: { label: 'Qara-qoz, L-forma, LED', shp: 'L', RW: 3000, RD: 2400, led: true, ff: 'black', bk: [WC('rod'), WC('drw', 600), WC('rod2')], lf: [WC('shoe', 600), WC('trs', 800)] }
};
const WIC_TPL = { iMini: ['ldsp-white', 'ldsp-white', { id: 'bar-128', fin: 'chrome' }], iShoes: ['ldsp-sonoma', 'ldsp-sonoma', { id: 'bar-128', fin: 'black' }], iLed: ['ldsp-walnut', 'ldsp-walnut', { id: 'push' }],
  lClassic: ['ldsp-white', 'ldsp-white', { id: 'bar-160', fin: 'chrome' }], lTrouser: ['ldsp-sonoma', 'ldsp-white', { id: 'bar-128', fin: 'black' }], lMirror: ['ldsp-cream', 'ldsp-cream', { id: 'knob-30', fin: 'gold' }],
  uClassic: ['ldsp-white', 'ldsp-white', { id: 'bar-128', fin: 'chrome' }], uHisHer: ['ldsp-grey', 'ldsp-white', { id: 'bar-160', fin: 'black' }], uIsland: ['ldsp-walnut', 'ldsp-white', { id: 'bar-160', fin: 'gold' }],
  uLux: ['ldsp-walnut', 'ldsp-walnut', { id: 'bar-160', fin: 'gold' }], uGlass: ['ldsp-anthr', 'ldsp-anthr', { id: 'bar-160', fin: 'black' }], uPouf: ['ldsp-cream', 'ldsp-white', { id: 'knob-30', fin: 'gold' }],
  iiCorridor: ['ldsp-white', 'ldsp-white', { id: 'push' }], iiDoors: ['ldsp-sonoma', 'ldsp-sonoma', { id: 'bar-160', fin: 'black' }], iiLux: ['ldsp-craft', 'ldsp-craft', { id: 'bar-128', fin: 'black' }],
  lCompact: ['ldsp-white', 'ldsp-white', { id: 'push' }], uKids: ['ldsp-white', 'ldsp-white', { id: 'knob-30', fin: 'chrome' }], lBlack: ['ldsp-anthr', 'ldsp-walnut', { id: 'bar-160', fin: 'black' }] };
const WIC_KIND = Object.fromEntries(Object.keys(WIC_V).map(k => ['wic' + k[0].toUpperCase() + k.slice(1), k]));
Object.keys(WIC_KIND).forEach(k => { const v = WIC_KIND[k], g = Object.assign({}, WIC_DEF, WIC_V[v]);
  PRESETS[k] = { label: WIC_V[v].label, desc: [WIC_SHP[g.shp], g.RW + ' × ' + g.RD + ' mm otaq', WIC_DR[g.dr].toLowerCase(), g.isl !== 'none' ? 'ada' : ''].filter(Boolean).join(' · '), free: true, make: () => freeTpl(k) }; });
// ===== Mağaza: divar boyu rəf sistemi (müxtəlif sütunlar) + kassa piştaxtası + ortada adalar (qondola, masa, vitrin) =====
const SHOP_COL = { sh: 'Açıq rəflər', base: 'Alt dolab + üst rəflər', gls: 'Alt dolab + şüşə qapılı vitrin', rail: 'Paltar asılqanı', rail2: 'İki sıra asılqan', slat: 'Ekonom panel (qarmaqlı)', shoe: 'Maili rəflər (ayaqqabı, çörək)', cube: 'Kub nişlər', drw: 'Siyirmələr + rəflər', mir: 'Güzgü', cor: 'Künc rəfləri' };
const SHOP_CNT = { none: 'Yoxdur', std: 'Sadə kassa piştaxtası', bar: 'Üst barlı piştaxta', vit: 'Şüşə vitrinli piştaxta' };
const SHOP_CPOS = { entr: 'Girişin yanında', back: 'Arxa rəflərin önündə (satıcı arxada)' };
const SHOP_ISL = { none: 'Yoxdur', gon: 'İkitərəfli stelaj (qondola)', table: 'Nümayiş masası', vit: 'Şüşə vitrin' };
const SHOP_DEF = { RW: 5000, RD: 4500, H: 2400, D: 400, pl: 100, shp: 'U', bk: [], lf: [], rt: [], back: true, led: false, cnt: 'std', cpos: 'entr', cw: 1400, isl: 'none', ni: 1, il: 1800, ih: 1400, puf: false, ff: 'chrome', ft: 'velur', fc: '#d9d4cb' };
const shopCols = (a) => (Array.isArray(a) ? a : []).filter(isObj).slice(0, 12).map(q => ({ k: SHOP_COL[q.k] && q.k !== 'cor' ? q.k : 'sh', w: clamp(num(q.w), 0, 1200) }));
function shopNorm(g0, S, v) {
  const V = Object.assign({}, SHOP_DEF, SHOP_V[v] || {}), q = k => g0[k] === undefined ? V[k] : g0[k], pick = (k, M) => M[q(k)] ? q(k) : V[k], b = k => { const x = q(k); return !!(+x || x === true); };
  const o = { RW: clamp(num(q('RW')), 1200, 12000), RD: clamp(num(q('RD')), 1200, 12000), H: clamp(num(q('H')), 1800, 3200), D: clamp(num(q('D')), 250, 700), pl: clamp(num(q('pl')), 0, 150), shp: pick('shp', WIC_SHP),
    bk: shopCols(q('bk')), lf: shopCols(q('lf')), rt: shopCols(q('rt')), back: b('back'), led: b('led'), cnt: pick('cnt', SHOP_CNT), cpos: pick('cpos', SHOP_CPOS), cw: clamp(num(q('cw')), 800, 3000),
    isl: pick('isl', SHOP_ISL), ni: clamp(int(q('ni')), 1, 6), il: clamp(num(q('il')), 600, 4000), ih: clamp(num(q('ih')), 700, 1800), puf: b('puf'),
    ff: LEG_FIN[q('ff')] ? q('ff') : V.ff, ft: FAB_BY[q('ft')] ? q('ft') : V.ft, fc: /^#[0-9a-f]{6}$/i.test(q('fc') || '') ? String(q('fc')).toLowerCase() : V.fc };
  if (!o.bk.length && o.shp !== 'II') o.bk = [{ k: 'sh', w: 0 }, { k: 'sh', w: 0 }];
  if ((o.shp === 'L' || o.shp === 'U' || o.shp === 'II') && !o.lf.length) o.lf = [{ k: 'sh', w: 0 }];
  if ((o.shp === 'U' || o.shp === 'II') && !o.rt.length) o.rt = [{ k: 'sh', w: 0 }];
  const need = a => 18 + a.length * 318, nc = o.shp === 'U' ? 2 : o.shp === 'L' ? 1 : 0;
  if (o.shp !== 'II') o.RW = Math.max(o.RW, need(o.bk) + nc * (o.D + 18));
  if (o.shp === 'U' || o.shp === 'II') o.RW = Math.max(o.RW, 2 * o.D + 900);
  if (o.shp === 'L' || o.shp === 'U') o.RD = Math.max(o.RD, o.D + Math.max(900, need(o.lf), o.shp === 'U' ? need(o.rt) : 0));
  if (o.shp === 'II') o.RD = Math.max(o.RD, need(o.lf), need(o.rt));
  if (o.isl === 'gon' && o.ih > 1800) o.ih = 1800;
  if (o.isl === 'table' || o.isl === 'vit') o.ih = clamp(o.ih, 700, 1000);
  return o;
}
// ölçülər: divarlar (qarderob otağı ilə eyni bölgü), kassa və adaların yeri
function shopGeo(g) {
  const W = wicGeo(Object.assign({}, g, { isl: 'none' })), f = W.free, A = 900;   // keçid
  const cd = g.cnt === 'vit' ? 600 : 650, ch = g.cnt === 'bar' ? 1100 : 950;
  let cnt = null, zx0 = f.x0 + A, zx1 = f.x1 - A, zz0 = f.z0 + A, zz1 = f.z1 - 1100;
  if (g.cnt !== 'none') {
    if (g.cpos === 'back') { const cw = Math.min(g.cw, f.x1 - f.x0 - 2 * 600); if (cw >= 800 && f.z1 - f.z0 >= 1000 + cd + 1200) { cnt = { x: (f.x0 + f.x1) / 2, z: f.z0 + 1000 + cd / 2, rot: 0, w: Math.round(cw), d: cd, h: ch }; zz0 = cnt.z + cd / 2 + A; } }
    else { const cw = Math.min(g.cw, f.z1 - f.z0 - 600 - 300); if (cw >= 800 && f.x1 - f.x0 >= 900 + cd + 1200) { cnt = { x: f.x1 - 900 - cd / 2, z: f.z1 - 600 - cw / 2, rot: -90, w: Math.round(cw), d: cd, h: ch }; zx1 = cnt.x - cd / 2 - A; } }
  }
  const idp = g.isl === 'gon' ? 718 : g.isl === 'table' ? 800 : g.isl === 'vit' ? 550 : 0;
  // adalar: girişdəki kassa ya eni (x), ya da uzunluğu (z) kəsir — hansında çox ada sığırsa
  const lay1 = (x0, x1, z0, z1, rot) => { const out = []; if (!idp) return out; const il = Math.min(g.il, rot ? z1 - z0 : x1 - x0), span = rot ? x1 - x0 : z1 - z0, n = Math.min(g.ni, Math.floor((span + 1000) / (idp + 1000)));
    if (il >= 600 && n > 0) { const gap = n > 1 ? (span - n * idp) / (n - 1) : 0, a = n > 1 ? (rot ? x0 : z0) : ((rot ? x0 + x1 : z0 + z1) - idp) / 2;
      for (let i = 0; i < n; i++) { const p = Math.round(a + idp / 2 + i * (idp + gap)); out.push({ x: rot ? p : (x0 + x1) / 2, z: rot ? (z0 + z1) / 2 : p, rot: rot ? 90 : 0, w: Math.round(il / 10) * 10, d: idp, h: g.ih, k: g.isl }); } } return out; };
  const score = q => q.length * 1e5 + (q[0] ? q[0].w : 0), lay = (x0, x1, z0, z1) => { const a = lay1(x0, x1, z0, z1, 0), b = lay1(x0, x1, z0, z1, 90); return score(b) > score(a) + 300 ? b : a; };
  let isl = lay(zx0, zx1, zz0, zz1), zone = { x0: zx0, x1: zx1, z0: zz0, z1: zz1 };
  if (cnt && cnt.rot) { const zb = cnt.z - cnt.w / 2 - A, alt = lay(f.x0 + A, f.x1 - A, zz0, zb);
    if (score(alt) > score(isl)) { isl = alt; zone = { x0: f.x0 + A, x1: f.x1 - A, z0: zz0, z1: zb }; } }
  return Object.assign({}, W, { cnt, isl, zone, nIsl: isl.length });
}
const nrot = a => { let r = ((a % 360) + 360) % 360; if (r > 180) r -= 360; return r; };
function shopPanels(g, F, Dc) {
  const deco = typeof Dc === 'function' ? Dc : () => {};
  const G = shopGeo(g), { t, D, RW, RD, H } = G, r1 = v => Math.round(v * 10) / 10, pl = g.pl;
  // yerli çərçivə (x, z) → dünya: θ dərəcə Y ətrafında (three.js ilə eyni), (ux, uz) — mərkəz
  const frame = (ux, uz, th) => { const a = th * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), tr = (x, z) => [ux + x * c + z * s, uz - x * s + z * c];
    return { A: o => { const [x, z] = tr(o.x, o.z), rot = nrot((o.rot || 0) + th); const p = Object.assign({}, o, { x: r1(x), z: r1(z) }); if (rot) p.rot = rot; else delete p.rot; F(p); },
      dc: o => { const [x, z] = tr(o.x, o.z); deco(Object.assign({}, o, { x: r1(x), z: r1(z), ry: nrot((o.ry || 0) + th) })); } }; };
  G.walls.forEach(Wl => {
    const fr = Wl.id === 'bk' ? frame(0, 0, 0) : Wl.id === 'lf' ? frame(0, RD, 90) : frame(RW, g.shp === 'II' ? 0 : D, -90), A = fr.A, dc = fr.dc;
    const wn = { bk: 'Arxa divar', lf: 'Sol divar', rt: 'Sağ divar' }[Wl.id], zf = D + t / 2;
    const shelf = (nm, c, y, d) => A({ name: nm, shape: 'rect', w: Math.round(c.x1 - c.x0 - 2), h: (d || D) - 10, orient: 'flat', x: (c.x0 + c.x1) / 2, y: Math.round(y), z: ((d || D) - 10) / 2 });
    const shelves = (pre, c, a, b, step, nm) => { const n = Math.max(1, Math.round((b - a) / step) - 1); for (let s = 1; s <= n; s++) shelf(pre + ': ' + (nm || 'rəf') + ' ' + s, c, a + s * (b - a) / (n + 1)); return n; };
    const rod = (c, y, nm) => dc({ t: 'rod', x: (c.x0 + c.x1) / 2, y: Math.round(y), z: Math.round(Math.max(D / 2, 150)), L: Math.round(c.x1 - c.x0), name: nm });
    const doors = (pre, c, ci, y0, y1, glass) => { const w = c.x1 - c.x0, n = w > 620 ? 2 : 1, dw = w / n;
      for (let j = 0; j < n; j++) { const x0 = c.x0 - (j === 0 ? t / 2 : 0) + j * dw, x1 = c.x0 + (j + 1) * dw + (j === n - 1 ? t / 2 : 0);
        const o = { name: pre + (glass ? ': vitrin qapısı' : ': qapı') + (n > 1 ? ' ' + (j + 1) : ''), shape: 'rect', w: Math.round(x1 - x0 - 3), h: Math.round(y1 - y0 - 3), orient: 'front', mat: 'facade', x: (x0 + x1) / 2, y: Math.round(y0 + 1.5), z: zf, hw: 'door', hinge: n > 1 ? (j ? 'R' : 'L') : (ci % 2 ? 'R' : 'L'), fac: true };
        if (glass) Object.assign(o, { dst: 'alu', gl: 'clear', pfc: g.ff === 'gold' || g.ff === 'brass' ? 'gold' : g.ff === 'black' ? 'black' : 'silver', pfw: 20 });
        A(o); } };
    const xs = [0].concat(Wl.cols.map(c => c.x1));
    xs.forEach((x, i) => A({ name: wn + ': yan ' + (i + 1), shape: 'rect', w: D, h: H, orient: 'side', x: x + t / 2, y: 0, z: D / 2 }));
    Wl.cols.forEach((c, ci) => { const w = c.x1 - c.x0, pre = wn + ', sütun ' + (ci + 1), cx = (c.x0 + c.x1) / 2, k = c.k, y0 = pl + t, yTop = H - t, BH = 850;
      A({ name: pre + ': üst', shape: 'rect', w: Math.round(w), h: D, orient: 'flat', x: cx, y: H - t, z: D / 2 });
      A({ name: pre + ': alt', shape: 'rect', w: Math.round(w), h: D, orient: 'flat', x: cx, y: pl, z: D / 2 });
      if (pl > 0) A({ name: pre + ': sokol', shape: 'rect', w: Math.round(w), h: pl, orient: 'front', x: cx, y: 0, z: D - 30 - t / 2, edge: 0.4 });
      if (g.back || k === 'mir' || k === 'slat') A({ name: pre + ': arxa', shape: 'rect', w: Math.round(w + t - 2), h: H - 2, orient: 'front', mat: 'back', x: cx, y: 1, z: -2, edge: 0 });
      if (k === 'sh' || k === 'cor') shelves(pre, c, y0, yTop, 360);
      if (k === 'base' || k === 'gls') { shelf(pre + ': alt dolabın rəfi', c, Math.round((y0 + BH) / 2)); A({ name: pre + ': alt dolabın üstü', shape: 'rect', w: Math.round(w), h: D, orient: 'flat', x: cx, y: BH, z: D / 2 });
        shelves(pre, c, BH + t, yTop, 360); doors(pre, c, ci, pl, BH + t, false); if (k === 'gls') doors(pre, c, ci, BH + t, H, true); }
      if (k === 'rail' || k === 'rail2') { const hat = yTop - 340; shelf(pre + ': üst rəf', c, hat); rod(c, hat - 60, pre);
        if (k === 'rail2') { const y2 = Math.round((hat + y0) / 2); shelf(pre + ': orta rəf', c, y2); rod(c, y2 - 60, pre + ' (aşağı)'); }
        else if (hat - 60 - 1500 > y0 + 200) shelf(pre + ': alt rəf (çanta, ayaqqabı)', c, y0 + 250); }
      if (k === 'slat') { const ya = y0 + 300, yb = yTop - 200;
        A({ name: pre + ': ekonom panel (yivli)', shape: 'rect', w: Math.round(w - 2), h: Math.round(yb - y0), orient: 'front', mat: 'body', x: cx, y: y0, z: t / 2 + 1, edge: 1, note: 'Hər 100 mm-dən üfüqi yiv (T-profil) — qarmaqlar üçün' });
        dc({ t: 'slat', x: cx, y: y0, z: t + 1, w: Math.round(w - 2), h: Math.round(yb - y0) });
        for (let yy = ya; yy <= yb - 200; yy += 300) for (let xx = c.x0 + 100; xx <= c.x1 - 100; xx += 200) { dc({ t: 'hook', x: Math.round(xx), y: Math.round(yy), z: t + 1 }); }
        shelf(pre + ': üst rəf', c, yb + 20, Math.min(D, 300)); }
      if (k === 'shoe') { const n = Math.max(3, Math.floor((yTop - y0) / 260) - 1);
        for (let s = 1; s <= n; s++) { const y = y0 + s * (yTop - y0) / (n + 1); shelf(pre + ': maili rəf ' + s, c, y);
          A({ name: pre + ': saxlayıcı plank ' + s, shape: 'rect', w: Math.round(w - 2), h: 40, orient: 'front', x: cx, y: Math.round(y + t), z: D - 20 - t / 2, edge: 2 }); } }
      if (k === 'cube') { const n = Math.max(2, Math.round((yTop - y0) / 380) - 1), m = Math.max(1, Math.round(w / 380)), ys = [y0];
        for (let s = 1; s <= n; s++) { const y = Math.round(y0 + s * (yTop - y0) / (n + 1)); shelf(pre + ': rəf ' + s, c, y); ys.push(y + t); }
        ys.push(yTop + t); if (m > 1) for (let r = 0; r <= n; r++) for (let j = 1; j < m; j++) { const xx = c.x0 + j * w / m, a0 = ys[r], a1 = ys[r + 1] - t;
          if (a1 - a0 > 40) A({ name: pre + ': arakəsmə ' + (r + 1) + '.' + j, shape: 'rect', w: D - 10, h: Math.round(a1 - a0), orient: 'side', x: r1(xx), y: a0, z: (D - 10) / 2 }); } }
      if (k === 'drw') { const nd = 4, dh = 200, ytop = y0 + nd * dh, zb = D - t - 2, sl = Math.max(150, Math.min(500, Math.floor((zb - 4) / 50) * 50));
        for (let j = 0; j < nd; j++) { const a0 = y0 + j * dh, nm = pre + ': siyirmə ' + (nd - j), bw = w - 26, bh = 130, by = a0 + 25;
          [c.x0 + 13 + t / 2, c.x1 - 13 - t / 2].forEach(xx => A({ name: nm + ': qutu yanı', shape: 'rect', w: sl, h: bh, orient: 'side', x: xx, y: by, z: zb - sl / 2, edge: 0.4 }));
          A({ name: nm + ': qutu arxası', shape: 'rect', w: Math.round(bw - 2 * t), h: bh, orient: 'front', x: cx, y: by, z: zb - sl + t / 2, edge: 0.4 });
          A({ name: nm + ': qutu dibi', shape: 'rect', w: Math.round(bw - 2), h: sl - 2, orient: 'flat', mat: 'back', x: cx, y: by - 4, z: zb - sl / 2, edge: 0 });   // altdan mismarlanır — qutunun çöl ölçüsü − 2
          A({ name: nm, shape: 'rect', w: Math.round(w - 3), h: dh - 3, orient: 'front', mat: 'facade', x: cx, y: a0 + 1.5, z: D - t / 2 - 1, hw: 'drawer', sl, fac: true }); }
        shelf(pre + ': siyirmə üstü', c, ytop + 2); shelves(pre, c, ytop + 2 + t, yTop, 360); }
      if (k === 'mir') { const mh = Math.min(1800, yTop - y0 - 300), mw = Math.round(Math.min(w - 60, 700));
        dc({ t: 'mirror', x: cx, y: y0 + 150, z: 4, w: mw, h: Math.round(mh), name: pre + ': güzgü' }); shelf(pre + ': üst rəf', c, Math.min(yTop - 120, y0 + 150 + mh + 40), Math.min(D, 300)); }
      if (g.led && k !== 'mir') dc({ t: 'led', x: cx, y: yTop - 2, z: Math.max(D - 30, 20), L: Math.round(w - 40) }); }); });
  // kassa piştaxtası: yerli çərçivədə müştəri tərəfi +z, satıcı tərəfi −z
  if (G.cnt) { const C = G.cnt, fr = frame(C.x, C.z, C.rot), A = fr.A, dc = fr.dc, w = C.w, d = C.d, vit = g.cnt === 'vit', bar = g.cnt === 'bar', hb = vit ? C.h - 300 : 950, iw = w - 2 * t;
    [-1, 1].forEach((s, i) => A({ name: 'Kassa: yan ' + (i + 1), shape: 'rect', w: d, h: hb - t, orient: 'side', x: s * (w / 2 - t / 2), y: 0, z: 0 }));
    A({ name: vit ? 'Kassa: vitrinin dibi' : 'Kassa: üstlük', shape: 'rect', w, h: bar ? d - t : d, orient: 'flat', x: 0, y: hb - t, z: bar ? -t / 2 : 0, edge: 2 });
    A({ name: 'Kassa: ön panel (müştəri tərəfi)', shape: 'rect', w: Math.round(iw), h: Math.round((bar ? C.h - t : hb - t) - 1), orient: 'front', x: 0, y: 0, z: d / 2 - t / 2, edge: 1 });
    if (bar) A({ name: 'Kassa: üst bar', shape: 'rect', w, h: 300, orient: 'flat', x: 0, y: C.h - t, z: d / 2 - 150 + 40, edge: 2 });
    A({ name: 'Kassa: alt', shape: 'rect', w: Math.round(iw), h: d - t - 2, orient: 'flat', x: 0, y: pl, z: -t / 2 - 1 });
    if (pl > 0) A({ name: 'Kassa: sokol', shape: 'rect', w: Math.round(iw), h: pl, orient: 'front', x: 0, y: 0, z: -d / 2 + 40 + t / 2, edge: 0.4 });
    const bw = 450, xd = w / 2 - t - bw - t / 2, sl = Math.max(250, Math.min(500, Math.floor((d - 2 * t - 20) / 50) * 50)), nd = 3, dh = (hb - t - pl - t) / nd;
    A({ name: 'Kassa: arakəsmə', shape: 'rect', w: d - 2 * t - 2, h: Math.round(hb - 2 * t - pl), orient: 'side', x: r1(xd), y: pl + t, z: 0 });
    A({ name: 'Kassa: rəf', shape: 'rect', w: Math.round(xd - t / 2 - (-w / 2 + t) - 2), h: d - t - 2 - 60, orient: 'flat', x: r1((-w / 2 + t + xd - t / 2) / 2), y: Math.round((pl + hb) / 2), z: -t / 2 - 1 + 30 });
    for (let j = 0; j < nd; j++) { const a0 = pl + t + j * dh, nm = 'Kassa: siyirmə ' + (nd - j), cx = xd + t / 2 + bw / 2, zb = -d / 2 + t + 2;
      A({ name: nm, shape: 'rect', w: bw - 3, h: Math.round(dh - 3), orient: 'front', mat: 'facade', x: r1(cx), y: r1(a0 + 1.5), z: -d / 2 + t / 2, rot: 180, hw: 'drawer', sl, fac: true });
      [cx - bw / 2 + 13 + t / 2, cx + bw / 2 - 13 - t / 2].forEach(xx => A({ name: nm + ': qutu yanı', shape: 'rect', w: sl, h: 100, orient: 'side', x: r1(xx), y: Math.round(a0 + 25), z: zb + sl / 2, edge: 0.4 }));
      A({ name: nm + ': qutu dibi', shape: 'rect', w: bw - 28, h: sl - 2, orient: 'flat', mat: 'back', x: r1(cx), y: Math.round(a0 + 21), z: zb + sl / 2, edge: 0 }); }
    if (vit) { dc({ t: 'vbox', x: 0, y: hb, z: 0, w, d, h: 300, name: 'Kassa vitrini' }); if (g.led) dc({ t: 'led', x: 0, y: C.h - 6, z: 0, L: w - 60 }); } }
  // adalar
  G.isl.forEach((I, ii) => { const fr = frame(I.x, I.z, I.rot || 0), A = fr.A, dc = fr.dc, w = I.w, d = I.d, h = I.h, nm0 = (G.isl.length > 1 ? 'Ada ' + (ii + 1) : 'Ada');
    if (I.k === 'gon') { const nb = Math.max(1, Math.ceil((w - t) / (1000 + t))), bw = (w - t) / nb - t, hd = d / 2 - t / 2 - 2;
      for (let s = 0; s <= nb; s++) A({ name: nm0 + ': yan ' + (s + 1), shape: 'rect', w: d, h, orient: 'side', x: r1(-w / 2 + t / 2 + s * (bw + t)), y: 0, z: 0 });
      for (let j = 0; j < nb; j++) { const cx = -w / 2 + t + bw / 2 + j * (bw + t), pre = nm0 + ', bölmə ' + (j + 1);
        A({ name: pre + ': üst', shape: 'rect', w: Math.round(bw), h: d, orient: 'flat', x: r1(cx), y: h - t, z: 0 });
        A({ name: pre + ': orta arakəsmə', shape: 'rect', w: Math.round(bw), h: h - t - pl, orient: 'front', x: r1(cx), y: pl, z: 0, edge: 0 });
        [1, -1].forEach(sd => { const zc = sd * (t / 2 + 1 + hd / 2), tag = sd > 0 ? 'ön' : 'arxa';
          A({ name: pre + ' (' + tag + '): alt', shape: 'rect', w: Math.round(bw), h: Math.round(hd), orient: 'flat', x: r1(cx), y: pl, z: r1(zc) });
          if (pl > 0) A({ name: pre + ' (' + tag + '): sokol', shape: 'rect', w: Math.round(bw), h: pl, orient: 'front', x: r1(cx), y: 0, z: r1(sd * (d / 2 - 30 - t / 2)), edge: 0.4 });
          const n = Math.max(2, Math.round((h - pl - t) / 330) - 1); for (let s = 1; s <= n; s++) A({ name: pre + ' (' + tag + '): rəf ' + s, shape: 'rect', w: Math.round(bw - 2), h: Math.round(hd), orient: 'flat', x: r1(cx), y: Math.round(pl + t + s * (h - 2 * t - pl) / (n + 1)), z: r1(zc) }); }); } }
    else if (I.k === 'table') { [-1, 1].forEach((s, i) => A({ name: nm0 + ': ayaq-yan ' + (i + 1), shape: 'rect', w: d - 40, h: h - t, orient: 'side', x: s * (w / 2 - 60 - t / 2), y: 0, z: 0 }));
      A({ name: nm0 + ': üstlük', shape: 'rect', w, h: d, orient: 'flat', x: 0, y: h - t, z: 0, edge: 2 });
      A({ name: nm0 + ': alt rəf', shape: 'rect', w: Math.round(w - 120 - 2 * t - 2), h: d - 80, orient: 'flat', x: 0, y: 250, z: 0 });
      A({ name: nm0 + ': bağlayıcı', shape: 'rect', w: Math.round(w - 120 - 2 * t - 2), h: 120, orient: 'front', x: 0, y: h - t - 120, z: 0, edge: 0.4 }); }
    else { const hb = h - 300;
      [-1, 1].forEach((s, i) => A({ name: nm0 + ': yan ' + (i + 1), shape: 'rect', w: d, h: hb - t, orient: 'side', x: s * (w / 2 - t / 2), y: 0, z: 0 }));
      [-1, 1].forEach((s, i) => A({ name: nm0 + ': ön panel ' + (i + 1), shape: 'rect', w: Math.round(w - 2 * t), h: hb - t - 1, orient: 'front', x: 0, y: 0, z: s * (d / 2 - t / 2), edge: 1 }));
      A({ name: nm0 + ': vitrinin dibi', shape: 'rect', w, h: d, orient: 'flat', x: 0, y: hb - t, z: 0, edge: 2 });
      dc({ t: 'vbox', x: 0, y: hb, z: 0, w, d, h: 300, name: nm0 + ': şüşə vitrin' }); if (g.led) dc({ t: 'led', x: 0, y: h - 6, z: 0, L: w - 60 }); } });
  if (g.puf && !G.isl.length) { const z = G.zone; [-1, 1].forEach((s, i) => F({ name: 'Pufik ' + (i + 1), shape: 'soft', sk: 'pouf', w: 450, h: 430, sd: 450, x: r1((z.x0 + z.x1) / 2 + s * 400), y: 0, z: r1((z.z0 + z.z1) / 2), ft: g.ft, fc: g.fc })); }
}
function shopDeco(g) { const out = []; if (!g || g.t !== 'shop') return out; shopPanels(Object.assign({}, g, shopNorm(g, null, g.v)), () => {}, o => out.push(o)); return out; }
const SC = (k, w) => ({ k, w: w || 0 });
const SHOP_V = {
  clothes: { label: 'Geyim butiki (U-forma)', shp: 'U', RW: 6000, RD: 5500, D: 500, bk: [SC('rail2'), SC('mir', 700), SC('rail2')], lf: [SC('rail'), SC('sh', 600), SC('rail')], rt: [SC('rail'), SC('cube', 800), SC('rail')], isl: 'table', ni: 1, il: 1600, ih: 800, cnt: 'std', cpos: 'entr' },
  clothesMini: { label: 'Kiçik geyim mağazası (bir divar)', shp: 'I', RW: 4000, RD: 3500, D: 500, bk: [SC('rail'), SC('slat', 800), SC('rail2'), SC('mir', 600)], cnt: 'std', cpos: 'entr', cw: 1200 },
  clothesLux: { label: 'Lüks butik: LED, güzgü, pufik', shp: 'U', RW: 5500, RD: 5000, D: 550, led: true, ff: 'gold', puf: true, bk: [SC('rail'), SC('cube', 900), SC('mir', 700), SC('cube', 900), SC('rail')], lf: [SC('rail'), SC('rail'), SC('drw', 700)], rt: [SC('rail2'), SC('shoe', 700), SC('rail')], cnt: 'bar', cpos: 'entr' },
  men: { label: 'Kişi geyimi: kostyum, köynək', shp: 'U', RW: 6500, RD: 6000, D: 550, bk: [SC('rail'), SC('cube', 800), SC('rail')], lf: [SC('rail2'), SC('drw', 700), SC('rail2')], rt: [SC('rail'), SC('shoe', 700), SC('mir', 600)], isl: 'table', ni: 2, il: 1400, ih: 800, cnt: 'std', cpos: 'entr' },
  kids: { label: 'Uşaq geyimi', shp: 'L', RW: 5000, RD: 4500, H: 2200, D: 450, bk: [SC('rail2'), SC('cube', 800), SC('rail2')], lf: [SC('sh'), SC('rail2')], isl: 'table', ni: 1, il: 1400, ih: 700, cnt: 'std', cpos: 'entr' },
  shoes: { label: 'Ayaqqabı mağazası', shp: 'U', RW: 5000, RD: 4500, D: 350, puf: true, bk: [SC('shoe'), SC('shoe'), SC('shoe'), SC('shoe')], lf: [SC('shoe'), SC('shoe'), SC('shoe')], rt: [SC('shoe'), SC('shoe'), SC('mir', 600)], cnt: 'std', cpos: 'entr' },
  shoesIsl: { label: 'Ayaqqabı + nümayiş masaları', shp: 'U', RW: 6000, RD: 5500, D: 350, led: true, bk: [SC('shoe'), SC('shoe'), SC('base', 900), SC('shoe'), SC('shoe')], lf: [SC('shoe'), SC('shoe'), SC('shoe')], rt: [SC('shoe'), SC('shoe'), SC('shoe')], isl: 'table', ni: 2, il: 1400, ih: 700, cnt: 'bar', cpos: 'entr' },
  market: { label: 'Market: divar rəfləri + 2 stelaj', shp: 'U', RW: 6000, RD: 6000, H: 2200, D: 450, pl: 100, bk: [SC('sh'), SC('sh'), SC('sh'), SC('sh'), SC('sh')], lf: [SC('sh'), SC('sh'), SC('sh'), SC('sh')], rt: [SC('sh'), SC('sh'), SC('sh')], isl: 'gon', ni: 2, il: 2800, ih: 1500, cnt: 'std', cpos: 'entr', cw: 1600 },
  miniMarket: { label: 'Mini market (iki divar + stelaj)', shp: 'II', RW: 3600, RD: 6000, H: 2200, D: 400, lf: [SC('sh'), SC('sh'), SC('sh'), SC('sh')], rt: [SC('sh'), SC('sh'), SC('shoe'), SC('sh')], isl: 'gon', ni: 1, il: 3000, ih: 1400, cnt: 'none' },
  pharmacy: { label: 'Aptek: vitrin dolablar, piştaxta', shp: 'U', RW: 5000, RD: 5000, H: 2600, D: 450, led: true, bk: [SC('gls'), SC('drw', 600), SC('gls'), SC('drw', 600), SC('gls')], lf: [SC('gls'), SC('sh')], rt: [SC('sh'), SC('gls')], cnt: 'bar', cpos: 'back', cw: 2400 },
  pharmacyMini: { label: 'Kiçik aptek (bir divar)', shp: 'I', RW: 3600, RD: 3500, H: 2500, D: 400, bk: [SC('gls'), SC('drw', 600), SC('gls'), SC('base')], cnt: 'bar', cpos: 'back', cw: 2000 },
  cosmetics: { label: 'Kosmetika: LED rəflər, vitrin', shp: 'U', RW: 5000, RD: 5000, H: 2600, D: 350, led: true, ff: 'gold', bk: [SC('sh'), SC('gls'), SC('mir', 700), SC('gls'), SC('sh')], lf: [SC('sh'), SC('sh'), SC('sh')], rt: [SC('sh'), SC('sh'), SC('sh')], isl: 'vit', ni: 1, il: 1600, ih: 950, cnt: 'vit', cpos: 'entr' },
  perfume: { label: 'Ətriyyat: şüşə vitrinlər', shp: 'U', RW: 4500, RD: 4500, H: 2600, D: 350, led: true, ff: 'gold', bk: [SC('gls'), SC('gls'), SC('gls')], lf: [SC('gls'), SC('gls')], rt: [SC('gls'), SC('gls')], isl: 'vit', ni: 1, il: 1400, ih: 950, cnt: 'vit', cpos: 'entr', cw: 1200 },
  jewelry: { label: 'Zərgərlik: vitrin piştaxtalar', shp: 'U', RW: 5500, RD: 6000, H: 2600, D: 450, led: true, ff: 'gold', bk: [SC('gls'), SC('gls'), SC('mir', 600), SC('gls'), SC('gls')], lf: [SC('gls'), SC('gls')], rt: [SC('gls'), SC('gls')], isl: 'vit', ni: 2, il: 1600, ih: 950, cnt: 'vit', cpos: 'back', cw: 2400 },
  phone: { label: 'Telefon və aksesuar', shp: 'U', RW: 4500, RD: 4500, H: 2500, D: 350, led: true, bk: [SC('slat'), SC('slat'), SC('gls'), SC('slat')], lf: [SC('slat'), SC('slat')], rt: [SC('slat'), SC('slat')], isl: 'vit', ni: 1, il: 1600, ih: 950, cnt: 'vit', cpos: 'back', cw: 1800 },
  electronics: { label: 'Elektronika: rəflər + stelaj', shp: 'U', RW: 6000, RD: 5500, D: 500, led: true, bk: [SC('sh'), SC('sh'), SC('base'), SC('sh'), SC('sh')], lf: [SC('slat'), SC('sh'), SC('sh')], rt: [SC('sh'), SC('sh'), SC('slat')], isl: 'gon', ni: 1, il: 2400, ih: 1300, cnt: 'bar', cpos: 'entr', cw: 1600 },
  books: { label: 'Kitab mağazası', shp: 'U', RW: 6000, RD: 5500, D: 300, bk: [SC('sh'), SC('sh'), SC('sh'), SC('sh'), SC('sh')], lf: [SC('sh'), SC('sh'), SC('sh'), SC('sh')], rt: [SC('sh'), SC('sh'), SC('sh'), SC('sh')], isl: 'table', ni: 2, il: 1600, ih: 800, cnt: 'std', cpos: 'entr' },
  stationery: { label: 'Dəftərxana və oyuncaq', shp: 'U', RW: 5000, RD: 5000, H: 2200, D: 400, bk: [SC('cube'), SC('slat'), SC('cube'), SC('slat')], lf: [SC('sh'), SC('cube'), SC('sh')], rt: [SC('slat'), SC('sh'), SC('cube')], isl: 'gon', ni: 1, il: 2000, ih: 1300, cnt: 'std', cpos: 'entr' },
  bakery: { label: 'Çörək və şirniyyat', shp: 'I', RW: 4000, RD: 4000, H: 2400, D: 450, bk: [SC('shoe'), SC('shoe'), SC('base', 800), SC('shoe'), SC('shoe')], cnt: 'vit', cpos: 'back', cw: 2400 },
  tea: { label: 'Çay-qəhvə, ədviyyat', shp: 'U', RW: 4500, RD: 4500, D: 350, led: true, bk: [SC('cube'), SC('cube'), SC('base', 900), SC('cube')], lf: [SC('sh'), SC('sh')], rt: [SC('sh'), SC('cube')], cnt: 'bar', cpos: 'back', cw: 2000 },
  household: { label: 'Təsərrüfat malları', shp: 'U', RW: 6000, RD: 6000, H: 2400, D: 450, bk: [SC('sh'), SC('slat'), SC('sh'), SC('slat'), SC('sh')], lf: [SC('sh'), SC('sh'), SC('slat')], rt: [SC('slat'), SC('sh'), SC('sh')], isl: 'gon', ni: 2, il: 2600, ih: 1500, cnt: 'std', cpos: 'entr' },
  textile: { label: 'Ev tekstili: kub nişlər', shp: 'U', RW: 6000, RD: 5500, D: 450, bk: [SC('cube'), SC('cube'), SC('cube'), SC('cube')], lf: [SC('cube'), SC('cube'), SC('cube')], rt: [SC('cube'), SC('cube'), SC('cube')], isl: 'table', ni: 2, il: 1600, ih: 800, cnt: 'std', cpos: 'entr' },
  bags: { label: 'Çanta və aksesuar', shp: 'U', RW: 5500, RD: 5000, D: 400, led: true, ff: 'black', bk: [SC('cube'), SC('sh'), SC('mir', 600), SC('sh'), SC('cube')], lf: [SC('cube'), SC('cube')], rt: [SC('cube'), SC('cube')], isl: 'vit', ni: 1, il: 1400, ih: 950, cnt: 'bar', cpos: 'entr', cw: 1200 },
  optics: { label: 'Optika (eynək)', shp: 'U', RW: 4500, RD: 4500, H: 2500, D: 300, led: true, ff: 'black', bk: [SC('gls'), SC('sh'), SC('mir', 600), SC('sh'), SC('gls')], lf: [SC('sh'), SC('sh')], rt: [SC('sh'), SC('sh')], isl: 'vit', ni: 1, il: 1400, ih: 950, cnt: 'vit', cpos: 'back', cw: 1600 }
};
const SHOP_TPL = { clothes: ['ldsp-white', 'ldsp-sonoma', { id: 'bar-128', fin: 'black' }], clothesMini: ['ldsp-white', 'ldsp-white', { id: 'push' }], clothesLux: ['ldsp-walnut', 'ldsp-walnut', { id: 'bar-160', fin: 'gold' }],
  men: ['ldsp-anthr', 'ldsp-walnut', { id: 'bar-160', fin: 'black' }], kids: ['ldsp-white', 'ldsp-white', { id: 'knob-30', fin: 'chrome' }], shoes: ['ldsp-white', 'ldsp-grey', { id: 'push' }], shoesIsl: ['ldsp-craft', 'ldsp-craft', { id: 'bar-128', fin: 'black' }],
  market: ['ldsp-white', 'ldsp-white', { id: 'push' }], miniMarket: ['ldsp-grey', 'ldsp-grey', { id: 'push' }], pharmacy: ['ldsp-white', 'ldsp-white', { id: 'bar-128', fin: 'chrome' }], pharmacyMini: ['ldsp-white', 'ldsp-white', { id: 'bar-128', fin: 'chrome' }],
  cosmetics: ['ldsp-white', 'ldsp-cream', { id: 'bar-128', fin: 'gold' }], perfume: ['ldsp-anthr', 'ldsp-anthr', { id: 'bar-128', fin: 'gold' }], jewelry: ['ldsp-walnut', 'ldsp-walnut', { id: 'bar-128', fin: 'gold' }],
  phone: ['ldsp-white', 'ldsp-white', { id: 'push' }], electronics: ['ldsp-anthr', 'ldsp-grey', { id: 'push' }], books: ['ldsp-walnut', 'ldsp-sonoma', { id: 'push' }], stationery: ['ldsp-white', 'ldsp-white', { id: 'push' }],
  bakery: ['ldsp-craft', 'ldsp-sonoma', { id: 'bar-128', fin: 'black' }], tea: ['ldsp-walnut', 'ldsp-craft', { id: 'bar-128', fin: 'black' }], household: ['ldsp-grey', 'ldsp-white', { id: 'push' }], textile: ['ldsp-cream', 'ldsp-white', { id: 'push' }],
  bags: ['ldsp-anthr', 'ldsp-walnut', { id: 'bar-128', fin: 'black' }], optics: ['ldsp-white', 'ldsp-anthr', { id: 'bar-128', fin: 'black' }] };
const SHOP_KIND = Object.fromEntries(Object.keys(SHOP_V).map(k => ['shop' + k[0].toUpperCase() + k.slice(1), k]));
Object.keys(SHOP_KIND).forEach(k => { const v = SHOP_KIND[k], g = Object.assign({}, SHOP_DEF, SHOP_V[v]);
  PRESETS[k] = { label: SHOP_V[v].label, desc: [WIC_SHP[g.shp], g.RW + ' × ' + g.RD + ' mm', g.cnt !== 'none' ? SHOP_CNT[g.cnt].toLowerCase() : '', g.isl !== 'none' ? SHOP_ISL[g.isl].toLowerCase() : ''].filter(Boolean).join(' · '), free: true, make: () => freeTpl(k) }; });
/* Kupe qarderob şablonları: [id, ad, izah, en, hündürlük, qapı sayı, [fasad, korpus], profil rəngi, profil eni, qapılar (j → kupe qapı seçimi)] */
const KL = (o) => Object.assign({ fill: 'ldsp' }, o || {}), KM = (mt, o) => Object.assign({ fill: 'mirror' }, mt ? { mt } : {}, o || {}), KG = (glass, o) => Object.assign({ fill: 'glass', glass }, o || {});
const kAlt = (a, b) => j => j % 2 ? b : a, kMid = (out, mid) => (j, n) => (n % 2 ? j === (n - 1) / 2 : j === n / 2 - 1 || j === n / 2) ? mid : out, kAll = d => () => d;
const kEdge = (edge, mid) => (j, n) => j === 0 || j === n - 1 ? edge : mid;
const KUPE_DEF = [
  ['MirrorMid', 'Ortası güzgü, Halifax palıd', 'Kənar qapılar Halifax palıd, ortada gümüşü güzgü — ən çox sifariş olunan', 2400, 2600, 3, ['ldsp-halifax', 'ldsp-cream'], '', 20, kMid(KL(), KM())],
  ['FullMirror', 'Tam güzgü, gümüşü profil', 'İki qapı tam güzgü — kiçik otağı böyük göstərir', 1800, 2600, 2, ['ldsp-white', 'ldsp-white'], 'silver', 20, kAll(KM())],
  ['BronzeGold', 'Bürünc güzgü + qızılı profil', 'Bütün qapılar bürünc tonlu güzgü, nazik qızılı profil — lüks görünüş', 2400, 2600, 3, ['ldsp-walnut', 'ldsp-cream'], 'gold', 20, kAll(KM('bronze'))],
  ['Graphite', 'Qrafit güzgü, qara profil', 'Qrafit (tünd) güzgü qapılar, qara profil, antrasit korpus — modern minimal', 2700, 2600, 3, ['ldsp-anthr', 'ldsp-anthr'], 'black', 20, kAll(KM('graphite'))],
  ['Smoky', 'Tonlu şüşə, qara profil', 'Tonlu şüşə qapılar, qara profil, qara korpus — içi zərif görünür (butik üslub)', 2400, 2600, 3, ['ldsp-black', 'ldsp-black'], 'black', 20, kAll(KG('tinted'))],
  ['Satin', 'Satin şüşə, ağ profil', 'Yumşaq mat satin şüşə, ağ profil — skandinav, işıqlı', 1800, 2600, 2, ['ldsp-white', 'ldsp-white'], 'white', 20, kAll(KG('satin'))],
  ['Fluted', 'Rifli şüşə, şampan profil', 'Rifli (zolaqlı) şüşə, şampan profil, Sonoma palıd korpus — trend 2025', 2400, 2600, 3, ['ldsp-sonoma', 'ldsp-sonoma'], 'champ', 20, kAll(KG('fluted'))],
  ['Lacobel', 'Lakobel (rəngli şüşə)', 'Parlaq rəngli şüşə (lakobel) qapılar, ağ profil — asan silinir', 2400, 2600, 3, ['ldsp-cream', 'ldsp-white'], 'white', 20, kAll(KG('lacobel'))],
  ['SplitTop', 'Altı LDSP, üstü güzgü', 'Hər qapı 2 hissə: aşağıda Kaşemir LDSP, yuxarıda güzgü', 2400, 2600, 3, ['ldsp-cream', 'ldsp-white'], 'champ', 20, kAll(KL({ ins: 'h2', fill2: 'mirror' }))],
  ['TopStripBronze', 'Üstdə bürünc güzgü zolaq', 'LDSP qapılar, yuxarıda bürünc güzgü zolaq, qızılı profil', 2400, 2600, 3, ['egg-U216', 'ldsp-cream'], 'gold', 20, kAll(KL({ ins: 'top', fill2: 'mirror', mt2: 'bronze' }))],
  ['Center3', 'Ortası böyük güzgü, qızılı', 'Hər qapıda ortada böyük güzgü, alt-üst LDSP, qızılı profil', 2400, 2600, 3, ['ldsp-walnut', 'ldsp-cream'], 'gold', 20, kAll(KL({ ins: 'c3', fill2: 'mirror' }))],
  ['Center3Smoke', 'Qara + tonlu şüşə orta', 'Qara LDSP, ortası tonlu şüşə, qara enli profil', 2400, 2600, 3, ['ldsp-black', 'ldsp-anthr'], 'black', 45, kAll(KL({ ins: 'c3', fill2: 'glass', glass2: 'tinted' }))],
  ['Thirds', 'Üç hissə: güzgü / qoz / güzgü', 'Qapı 3 bərabər hissə: aşağı və yuxarı güzgü, ortası qoz', 2400, 2600, 3, ['ldsp-walnut', 'ldsp-cream'], 'bronze', 20, kAll(KM('', { ins: 'h3', fill2: 'ldsp' }))],
  ['Checker', 'Şahmat: LDSP + güzgü', 'Qapılar 4 hissə, qonşu qapıda yerləri dəyişir — şahmat effekti', 2400, 2600, 3, ['ldsp-grey', 'ldsp-white'], 'silver', 20, kAlt(KL({ ins: 'h4', fill2: 'mirror' }), KM('', { ins: 'h4', fill2: 'ldsp' }))],
  ['TwoToneStripes', 'İki rəngli zolaqlar', '5 zolaq: ağ və boz LDSP növbə ilə, ağ profil', 1800, 2600, 2, ['ldsp-white', 'ldsp-white'], 'white', 20, kAll(KL({ ins: 'h5', fill2: 'ldsp', matId2: 'ldsp-grey' }))],
  ['RibsMirror', 'Sıx zolaqlar: güzgü + qara', '9 nazik zolaq: güzgü və qara LDSP növbə ilə, qara profil', 2400, 2600, 3, ['ldsp-black', 'ldsp-anthr'], 'black', 20, kAll(KM('', { ins: 'ribs', fill2: 'ldsp' }))],
  ['RibsGold', 'Sıx zolaqlar: krem + bürünc', '9 zolaq: krem LDSP və bürünc güzgü, qızılı profil', 2400, 2600, 3, ['ldsp-cream', 'ldsp-cream'], 'gold', 20, kAll(KL({ ins: 'ribs', fill2: 'mirror', mt2: 'bronze' }))],
  ['TwoTone', 'İki rəng: antrasit + Sonoma', 'Qapı yarıbayarı: aşağı antrasit, yuxarı Sonoma palıd, qara enli profil', 2400, 2600, 3, ['ldsp-anthr', 'ldsp-white'], 'black', 45, kAll(KL({ ins: 'h2', fill2: 'ldsp', matId2: 'ldsp-sonoma' }))],
  ['ConcreteGraphite', 'Beton + qrafit güzgü', 'Kənarlarda beton dekor, ortada qrafit güzgü — loft üslub', 2400, 2600, 3, ['ldsp-concrete', 'ldsp-anthr'], 'black', 20, kMid(KL(), KM('graphite'))],
  ['Marble', 'Mərmər dekor + qızılı', 'Mərmər görünüşlü LDSP qapılar, qızılı profil', 2400, 2600, 3, ['ldsp-marble', 'ldsp-white'], 'gold', 20, kMid(KL(), KM('bronze'))],
  ['Wide4', '4 qapı: LDSP / güzgü / güzgü / LDSP', 'Geniş divar üçün 4 qapı, ortadakı ikisi güzgü', 3200, 2600, 4, ['ldsp-sonoma', 'ldsp-white'], '', 20, kEdge(KL(), KM())],
  ['Wide5', '5 qapı, növbəli güzgü', 'Bütün divar boyu 5 qapı: LDSP və güzgü növbə ilə', 4000, 2600, 5, ['ldsp-artisan', 'ldsp-white'], 'champ', 20, kAlt(KL(), KM())],
  ['Compact', 'Kompakt: 2 qapı, güzgü + LDSP', 'Kiçik otaq: 1500 mm, bir qapı güzgü, biri Sonoma', 1500, 2400, 2, ['ldsp-sonoma', 'ldsp-white'], '', 20, kAlt(KL(), KM())],
  ['Kids', 'Uşaq otağı: mentol + ağ', 'Mentol və ağ zolaqlar (3 hissə), ağ profil — güzgüsüz, təhlükəsiz', 1800, 2400, 2, ['egg-U636', 'ldsp-white'], 'white', 20, kAll(KL({ ins: 'h3', fill2: 'ldsp', matId2: 'ldsp-white' }))],
  ['Scandi', 'Skandinav: palıd + satin şüşə', 'Craft palıd, ortası satin şüşə, ağ profil', 2400, 2600, 3, ['ldsp-craft', 'ldsp-white'], 'white', 20, kAll(KL({ ins: 'c3', fill2: 'glass', glass2: 'satin' }))],
  ['LoftFrosted', 'Loft: beton + matlı şüşə', '4 hissəli qapılar: beton və matlı şüşə, qara enli profil', 2400, 2600, 3, ['ldsp-concrete', 'ldsp-black'], 'black', 45, kAll(KL({ ins: 'h4', fill2: 'glass', glass2: 'frosted' }))],
  ['Champagne', 'Şampan: krem + bürünc zolaq', 'Cashmere boz LDSP, üstdə bürünc güzgü, şampan profil', 2700, 2700, 3, ['egg-U702', 'ldsp-cream'], 'champ', 20, kAll(KL({ ins: 'top', fill2: 'mirror', mt2: 'bronze' }))],
  ['WhiteMirror', 'Ağ + güzgü, enli ağ profil', 'Ağ LDSP qapılar, ortası güzgü, enli ağ profil — təmiz, işıqlı', 2400, 2600, 3, ['egg-W1000', 'ldsp-white'], 'white', 45, kMid(KL(), KM())],
  ['WalnutGold', 'Qoz + bürünc güzgü orta', 'Qoz qapılar, ortadakı qapı bürünc güzgü (orta hissəsi böyük), qızılı profil', 2400, 2600, 3, ['ldsp-walnut', 'ldsp-cream'], 'gold', 20, kMid(KL(), KL({ ins: 'c3', fill2: 'mirror', mt2: 'bronze' }))],
  ['BlackGold', 'Qara + qızılı enli profil', 'Qara mat qapılar, ortada bürünc güzgü 3 hissə, enli qızılı profil', 2400, 2700, 3, ['ldsp-black', 'ldsp-black'], 'gold', 45, kMid(KL(), KM('bronze', { ins: 'h3', fill2: 'ldsp' }))],
  ['PearlPattern', 'İnci boz + naxışlı şüşə', 'Pearl Grey LDSP, ortası naxışlı şüşə, bürünc profil', 2400, 2600, 3, ['egg-U763', 'ldsp-white'], 'bronze', 20, kAll(KL({ ins: 'c3', fill2: 'glass', glass2: 'pattern' }))]
];
const KUPE_SECS = { 2: [{ shelves: 5 }, { rod: true, shelves: 1, gap: 380 }], 3: [{ shelves: 5 }, { rod: true, shelves: 1, gap: 380 }, { rod: true, shelves: 1, gap: 380, drawers: 2 }],
  4: [{ shelves: 5 }, { rod: true, shelves: 1, gap: 380 }, { rod: true, shelves: 1, gap: 380 }, { shelves: 3, drawers: 3 }],
  5: [{ shelves: 5 }, { rod: true, shelves: 1, gap: 380 }, { shelves: 6 }, { rod: true, shelves: 1, gap: 380 }, { shelves: 5 }] };
const KUPE_KINDS = KUPE_DEF.map(d => 'kp' + d[0]);
KUPE_DEF.forEach(([id, label, desc, W, H, N, T, kpc, kpw, door]) => {
  TPL_LOOK['kp' + id] = [T[0], T[1]];
  PRESETS['kp' + id] = { label: 'Kupe: ' + label, desc, make: () => {
    const mods = {}; for (let j = 0; j < N; j++) mods['kupe:' + j] = clone(door(j, N));
    return Object.assign({ W, H, D: 600, top: 'between', bottom: 'between', plinth: { type: 'panel', h: 80 }, backType: 'dvp', doors: { type: 'sliding', count: N }, drawerType: 'internal', antresol: 0,
      sections: KUPE_SECS[N].map(o => sec(o)), mods }, kpc ? { kpc, kpw } : {}); } };
});
// şablonun bütün dekorları (fasad, korpus, kupe qapı hissələri) — materiallara əlavə üçün
function tplDecors(kind, c) {
  const L = tplLook(kind), out = L ? [L.facade, L.body] : [];
  Object.entries((c && c.mods) || {}).forEach(([k, m]) => { if (/^kupe:/.test(k) && m) out.push(m.matId, m.matId2); });
  return out.filter(id => id && decorById(id));
}
const PRESET_GROUPS = [
  { id: 'wardrobe', label: 'Qarderob və şkaflar', desc: 'Kupe, petləli, künc', kinds: ['kupe', 'hinged', 'corner', 'cornerDiag'] },
  { id: 'kitchen', label: 'Mətbəx', desc: 'Alt, üst, künc və penal modullar', kinds: ['base', 'baseDrawers', 'sink', 'cornerBase', 'cornerWall', 'cornerAnt', 'wall', 'wallHood', 'wallAnt', 'wallFtop', 'tall'] },
  { id: 'balcony', label: 'Balkon: kombi şkafı', desc: 'Kombini örtən 2–3 qapılı şkaflar', kinds: ['kombi2', 'kombi3', 'kombi2d'] },
  { id: 'storage', label: 'Komod və rəflər', desc: 'Siyirməli və açıq', kinds: ['drawers', 'open'] },
  { id: 'kupeM', label: 'Kupe qarderob: müasir modellər', desc: 'Sürüşən qapılar: güzgü, bürünc/qrafit güzgü, şüşə, zolaqlı, iki rəngli, rəngli profil', kinds: KUPE_KINDS },
  { id: 'wardrobeM', label: 'Qarderob: müasir modellər', desc: 'Güzgü, şüşə vitrin, rifli, xonça, makiyaj masalı, TV nişli', kinds: WR_KINDS },
  { id: 'hall', label: 'Giriş (dəhliz) dolabları', desc: 'Dolab, oturacaq, asılqan, reyka, güzgü', kinds: Object.keys(HALL_KIND).filter(k => /^hall/.test(k)) },
  { id: 'bath', label: 'Vanna otağı: moydadır', desc: 'Mərmər / keramoqranit üstlük, çanaq, asma, ayaqlı, konsol, yan penal', kinds: Object.keys(VAN_KIND) },
  { id: 'trumo', label: 'Trümo (güzgülü makiyaj masası)', desc: 'Siyirməli tumba, diz yeri, güzgü (lampalı, LED, trilyaj), rəflər, penal, pufik', kinds: Object.keys(TRU_KIND) },
  { id: 'shop', label: 'Mağaza', desc: 'Geyim, ayaqqabı, market, aptek, kosmetika, zərgərlik, telefon, kitab, çörək… — divar rəfləri, kassa piştaxtası, stelaj, vitrin', kinds: Object.keys(SHOP_KIND) },
  { id: 'wardroom', label: 'Qarderob otağı (gardirob)', desc: 'Ayrıca otaqda açıq sistem: rəflər, asılqanlar, şalvarlıq, siyirmələr, ayaqqabı rəfləri, ada', kinds: Object.keys(WIC_KIND) },
  { id: 'laundry', label: 'Çamaşırxana (paltaryuyan, quruducu)', desc: 'Yan-yana və üst-üstə maşınlar, podium, çanaq, səbətlər, ütü taxtalı penal, qurutma', kinds: Object.keys(LAU_KIND) },
  { id: 'bedroom', label: 'Yataq otağı: tumbalar', desc: 'Yatağın sağında və solunda tumbalar: siyirməli, qapılı, nişli, asma, ayaqlı; başlıq paneli (LDSP, yumşaq, reyka), rəf, LED', kinds: Object.keys(BED_KIND) },
  { id: 'living', label: 'Qonaq otağı və ofis', desc: 'TV stend, masa, resepşn', kinds: ['tvWall', 'tvSym', 'slatWall', 'tvstand', 'table', 'round', 'reception'] },
  { id: 'desk', label: 'Yazı masaları', desc: 'Laminat və metal karkaslı', kinds: ['deskLam', 'deskLamPed', 'deskLamPed2', 'deskLamL', 'deskLamTop', 'deskLamTower', 'deskMetU', 'deskMetTrap', 'deskMetX', 'deskMetShelf', 'deskMetTop', 'deskMetPed', 'deskMetL', 'deskMetHyb', 'deskMetHyb2'] },
  { id: 'metal', label: 'Metal (loft)', desc: 'Metal karkas + taxta rəf', kinds: ['loft', 'loftBook', 'loftWall', 'loftLadder', 'loftTower', 'loftSlats', 'loftCorner', 'loftHall', 'loftStepCab', 'loftTetris', 'loftHoney', 'loftSlatStep'] },
  { id: 'custom', label: 'Sıfırdan', desc: 'Özünüz qurun', kinds: ['blank', 'free'] }
];
function isFreeKind(k) { return !!(PRESETS[k] && PRESETS[k].free); }
function fpanel(o) { return Object.assign({ id: uid(), name: 'Panel', shape: 'rect', w: 600, h: 400, r: 0, R1: 600, R2: 900, ang: 90, mat: 'body', x: 0, y: 0, z: 0, orient: 'flat', rot: 0, edge: -1 }, o || {}); }
// Parametrik nümunələr: en/hündürlük/dərinlik dəyişəndə panellər yenidən qurulur
const GEN = {
  van: { label: 'Moydadır', def: { W: 900, H: 460, D: 480 }, v: Object.fromEntries(Object.entries(VAN_V).map(([k, x]) => [k, x.label])),
    vdef: Object.fromEntries(Object.entries(VAN_V).map(([k, x]) => { const o = Object.assign({ dsty: 'flat', dpat: 'classic', gold: false }, VAN_DEF, x); delete o.label; return [k, o]; })) },
  shop: { label: 'Mağaza', def: { W: 5000, H: 2400, D: 4500 }, v: Object.fromEntries(Object.entries(SHOP_V).map(([k, x]) => [k, x.label])),
    vdef: Object.fromEntries(Object.entries(SHOP_V).map(([k, x]) => { const o = Object.assign({ dsty: 'flat', dpat: 'classic', gold: false }, clone(SHOP_DEF), clone(x)); delete o.label; return [k, o]; })) },
  wic: { label: 'Qarderob otağı', def: { W: 2600, H: 2600, D: 2400 }, v: Object.fromEntries(Object.entries(WIC_V).map(([k, x]) => [k, x.label])),
    vdef: Object.fromEntries(Object.entries(WIC_V).map(([k, x]) => { const o = Object.assign({ dsty: 'flat', dpat: 'classic', gold: false }, clone(WIC_DEF), clone(x)); delete o.label; return [k, o]; })) },
  lau: { label: 'Çamaşırxana', def: { W: 2400, H: 2400, D: 650 }, v: Object.fromEntries(Object.entries(LAU_V).map(([k, x]) => [k, x.label])),
    vdef: Object.fromEntries(Object.entries(LAU_V).map(([k, x]) => { const o = Object.assign({ dsty: 'flat', dpat: 'classic', gold: false }, LAU_DEF, x); delete o.label; return [k, o]; })) },
  bed: { label: 'Yataq tumbaları', def: { W: 2560, H: 1200, D: 2100 }, v: Object.fromEntries(Object.entries(BED_V).map(([k, x]) => [k, x.label])),
    vdef: Object.fromEntries(Object.entries(BED_V).map(([k, x]) => { const o = Object.assign({ dsty: 'flat', dpat: 'classic', gold: false }, BED_DEF, x); delete o.label; return [k, o]; })) },
  tru: { label: 'Trümo', def: { W: 1200, H: 300, D: 450 }, v: Object.fromEntries(Object.entries(TRU_V).map(([k, x]) => [k, x.label])),
    vdef: Object.fromEntries(Object.entries(TRU_V).map(([k, x]) => { const o = Object.assign({ dsty: 'flat', dpat: 'classic', gold: false }, TRU_DEF, x); delete o.label; return [k, o]; })) },
  hall: { label: 'Dolab (sütunlu)', def: { W: 2000, H: 2600, D: 550 }, v: Object.fromEntries(Object.entries(HALL_V).map(([k, x]) => [k, x.label])),
    vdef: Object.fromEntries(Object.entries(HALL_V).map(([k, x]) => [k, Object.assign({ W: x.cols.reduce((a, c) => a + c.w, 0), H: x.H, D: x.D || (k === 'soft' ? 450 : 550), top: x.top, cols: clone(x.cols), dr: clone(x.dr), dsty: x.dsty || 'flat', dpat: x.dpat || 'classic', ft: x.ft, fc: x.fc, share: true }, x.wmat ? { wmat: x.wmat, bmat: x.bmat } : {}, x.smat ? { smat: x.smat } : {})])) },
  tv: { label: 'TV stend', def: { W: 1800, H: 450, D: 400 }, v: { oval: 'Oval uclu', flat: 'Düz, 2 qapılı', wall: 'Asma (divardan)', tower: 'Qüllə ilə', arc: 'Yarımdairə ön', legs: 'Ayaqlı (retro)', media: 'TV divarı: reyka + vitrin + penal', sym: 'TV divarı: simmetrik (rəflər + üst dolab)' },
    vdef: { media: Object.assign({ W: 3800, H: 2700, D: 400 }, TVM_DEF), sym: Object.assign({ W: 3600, H: 2600, D: 450 }, TVS_DEF) } },
  table: { label: 'Masa', def: { W: 1600, H: 750, D: 900 }, v: { oval: 'Oval, yan dayaqlı', rect: 'Düz, yan dayaqlı', round: 'Dairəvi', legs: 'Ayaqlı (4 ayaq)', dshape: 'Yarımoval (iş masası)' } },
  loft: { label: 'Metal (loft) rəf', def: { W: 1000, H: 1800, D: 350, n: 5, prof: '25x25', fprof: '25x25', fin: 'black', bpat: 'none', spat: 'none', bmat: 'Ø8', bscope: 'full', bsc: 'full', ssc: 'full', nb: 2, tk: 'none', sfit: 'inside', fmode: 'full', cover: false, cb: [] },
    v: { rack: 'Stelaj (4 dirək)', rackX: 'Stelaj, X bərkitməli', book: 'Kitab rəfi (yan nərdivan)', cabinet: 'Stelaj + alt dolab', hanger: 'Asılqanlı stelaj', wall: 'Divar rəfi (konsollu)', tv: 'Loft TV stend', ladder: 'Nərdivan yanlı rəf', tower: 'Dar qüllə + siyirmə', slats: 'Şaquli millərlə rəf', corner: 'Künc rəfi (dörddəbir)', hall: 'Dəhliz: dolab + asılqan', stepcab: 'Pilləli rəf + alt dolablar', tetris: 'Tetris rəf (arakəsmə)', honey: 'Pətək rəf (altıbucaq)', slatstep: 'Millər + pilləli rəflər' },
    vdef: { rack: { bpat: 'none', spat: 'none', fr: { f: true, b: true, m: false, s: true } }, rackX: { bpat: 'x', spat: 'x', bsc: 'full', ssc: 'full', fr: { f: true, b: true, m: false, s: true } }, tv: { W: 1600, H: 550, D: 400, n: 3, bpat: 'none', spat: 'none', fr: { f: true, b: true, m: false, s: true } }, hanger: { W: 1200, H: 1800, D: 450, n: 2, bpat: 'none', spat: 'x', fr: { f: true, b: true, m: false, s: true } }, wall: { W: 1000, H: 900, D: 250, n: 3 }, book: { W: 800, H: 1800, D: 300, n: 5, bpat: 'x', spat: 'none', fr: { f: false, b: false, m: false, s: true } }, cabinet: { W: 1000, H: 2000, D: 400, n: 5, bpat: 'none', spat: 'x', bsc: 'level', ssc: 'level', fr: { f: true, b: true, m: false, s: true } },
      ladder: { W: 700, H: 1600, D: 350, n: 5, bmat: '20x20' }, tower: { W: 500, H: 1800, D: 350, n: 5, bmat: '20x20' }, slats: { W: 900, H: 1800, D: 350, n: 5, bmat: '15x15' },
      corner: { W: 600, H: 1800, D: 600, n: 5, bmat: '20x4' }, hall: { W: 700, H: 1900, D: 400, n: 3, fin: 'gold' }, stepcab: { W: 1000, H: 2000, D: 350, n: 5 },
      tetris: { W: 1800, H: 2200, D: 350, n: 5 }, honey: { W: 1600, H: 2200, D: 300, n: 5, bmat: '20x20' }, slatstep: { W: 1200, H: 1900, D: 350, n: 5, fin: 'gold', bmat: '15x15' } } },
  slat: { label: 'Reyka panel', def: { W: 600, H: 2700, D: 40 }, v: { wall: 'Divar reyka paneli' } },
  rec: { label: 'Resepşn', def: { W: 2000, H: 1100, D: 750 }, v: { arc: 'Yarımdairəvi', straight: 'Düz, yumru künclü' } },
  desk: { label: 'Yazı masası', def: { W: 1200, H: 750, D: 600, side: 'R', nd: 3, tw: 400, L2: 1200, ht: 1500, n: 2, mod: true, tk: 'none', prof: '40x20', fprof: '40x20', fin: 'black', ws: 0 },
    v: { lam: 'Sadə: 2 yan + arxa panel', lamPed: 'Tumbalı (siyirmələr)', lamPed2: 'İki tumbalı (ofis)', lamL: 'Künc (L)', lamTop: 'Üst rəfli (nadstroyka)', lamTower: 'Yanında rəf qülləsi',
      mU: 'Loft: düzbucaqlı ayaq', mTrap: 'Loft: trapesiya ayaq', mX: 'Loft: X ayaq', mShelf: 'Loft: yanında rəf', mTop: 'Loft: üst rəfli', mPed: 'Loft: siyirməli tumba', mL: 'Loft: künc (L)', mHyb: 'Tumba + qoşa metal ayaq', mHyb2: 'Tumba + üstdən keçən ayaq' },
    vdef: { lam: { W: 1200, D: 600 }, lamPed: { W: 1200, D: 600, nd: 3, tw: 400 }, lamPed2: { W: 1600, D: 700, nd: 3, tw: 400 }, lamL: { W: 1600, D: 600, L2: 1200, tk: 'front' }, lamTop: { W: 1200, D: 600, ht: 1500, n: 1 },
      lamTower: { W: 1500, D: 600, ht: 1500, n: 4, tw: 400 }, mU: { W: 1200, D: 600 }, mTrap: { W: 1200, D: 600 }, mX: { W: 1200, D: 600 }, mShelf: { W: 1200, D: 600, n: 2, tw: 400 },
      mTop: { W: 1200, D: 600, ht: 1500, n: 2 }, mPed: { W: 1200, D: 600, nd: 3, tw: 400 }, mL: { W: 1600, D: 600, L2: 1300, tk: 'front' }, mHyb: { W: 1200, D: 600, nd: 3, tw: 400, side: 'L' }, mHyb2: { W: 1200, D: 600, nd: 3, tw: 400, side: 'L' } } } };
// Hazır loft dizaynları (Axça Loft tipli standart rəflər) — hamısı ölçüyə görə yenidən qurulur
function loftDesign(v, o) {
  const { g, W, H, D, n, pr, fr, a, b, fa, fb, st, bm, bt, T, X, shelf, F } = o, t0 = 18, gapMin = st + fb + 80;
  let pn = 0; const post = (x, z, h, y0) => T('Dirək ' + (++pn), 'y', h, x, y0 || 0, z);
  // sütunlar: sərhədlərdə ön/arxa dirək; sütunun daxili eni dirəklərin arasındadır
  const cols = k => { const xs = Array.from({ length: k + 1 }, (_, i) => W * i / k); return xs.slice(0, -1).map((x, c) => [c ? x + a / 2 : a, c === k - 1 ? W - a : xs[c + 1] - a / 2]); };
  const posts = (k, h) => { for (let i = 0; i <= k; i++) { const x = i === 0 ? a / 2 : i === k ? W - a / 2 : W * i / k; post(x, b / 2, h); post(x, D - b / 2, h); } };
  // səviyyələr: kəsrlərdən, bir-birinə çox yaxın olanlar atılır
  const lvls = (fr0, y0, top) => { const out = []; fr0.forEach(f => { const y = Math.round(y0 + f * (top - y0)); if (!out.length || y - out[out.length - 1] >= gapMin) out.push(y); else if (f === 1) out[out.length - 1] = y; }); if (out[out.length - 1] !== top && top - out[out.length - 1] >= gapMin) out.push(top); else out[out.length - 1] = top; return out; };
  let rk = 0; const shelfC = ([x0, x1], y, nm) => { rk++; T('Çərçivə ön ' + rk, 'x', x1 - x0, (x0 + x1) / 2, y - fb, D - fa / 2, fr); T('Çərçivə arxa ' + rk, 'x', x1 - x0, (x0 + x1) / 2, y - fb, fa / 2, fr); shelf(nm || 'Rəf', x1 - x0, D, (x0 + x1) / 2, y, D / 2, 0); };
  const topRails = (h) => { T('Üst çərçivə ön', 'x', W - 2 * a, W / 2, h - fb, D - fa / 2, fr); T('Üst çərçivə arxa', 'x', W - 2 * a, W / 2, h - fb, fa / 2, fr); [a / 2, W - a / 2].forEach((x, i) => T('Üst çərçivə yan ' + (i ? 'B' : 'A'), 'z', D - 2 * b, x, h - fb, D / 2, fr)); };
  // sütun içində laminat qutu (kub) / dolab
  const sides = ([x0, x1], yA, yB, nm, dz) => { const hh = yB - yA; if (hh < 60) return; [x0 + t0 / 2, x1 - t0 / 2].forEach((x, i) => F({ name: nm + ' ' + (i ? 'B' : 'A'), shape: 'rect', w: D - (dz || 0), h: hh, orient: 'side', x, y: yA, z: (D - (dz || 0)) / 2, mat: 'facade' })); };
  const cabinet = (rg, yA, yB, nd) => { const [x0, x1] = rg, hh = yB - yA; if (hh < 150) return; sides(rg, yA, yB, 'Dolab yanı', t0 + 2);
    F({ name: 'Dolab arxası', shape: 'rect', w: x1 - x0 - 2 * t0, h: hh, orient: 'front', x: (x0 + x1) / 2, y: yA, z: t0 / 2, mat: 'body', edge: 0 });
    const dw = (x1 - x0 - 4) / nd; for (let i = 0; i < nd; i++) F({ name: 'Dolab qapısı', shape: 'rect', w: dw - 3, h: hh - 4, orient: 'front', x: x0 + 2 + dw * (i + 0.5), y: yA + 2, z: D - t0 / 2, mat: 'facade', hw: 'door', hinge: i < nd / 2 ? 'L' : 'R' }); };
  const y0 = loftY0(g, fb);
  if (v === 'ladder' || v === 'tower' || v === 'slats') {
    // tək sütun, dirəklər üst rəfdən yuxarı çıxır (ladder/tower), yanlarda pillə, X və ya millər
    const ext = v === 'slats' ? 0 : 90, top = H - st - ext, lv = lvls(Array.from({ length: n }, (_, i) => i / (n - 1)), y0, top), rg = cols(1)[0];
    posts(1, v === 'slats' ? top : H); lv.forEach((y, k) => shelfC(rg, y, k === lv.length - 1 ? 'Üst səth' : 'Rəf'));
    [a / 2, W - a / 2].forEach((x, i) => lv.forEach((y, k) => T('Çərçivə yan ' + (k + 1) + (i ? 'B' : 'A'), 'z', D - 2 * b, x, y - fb, D / 2, fr)));
    if (ext) [a / 2, W - a / 2].forEach((x, i) => T('Üst tutacaq ' + (i ? 'B' : 'A'), 'z', D - 2 * b, x, H - fb, D / 2, fr));
    const gaps = lv.slice(0, -1).map((y, k) => [y + st, lv[k + 1] - fb]);
    if (v === 'ladder') gaps.forEach(([ya, yb], k) => { if (yb - ya >= 60) [a / 2, W - a / 2].forEach((x, i) => X('Yan pillə ' + (i ? 'B' : 'A') + ' ' + (k + 1), 'side', D - 2 * b, yb - ya, x, ya, D / 2, 'horz', false, yb - ya > 300 ? 2 : 1)); });
    if (v === 'tower') { gaps.forEach(([ya, yb], k) => { if (yb - ya >= 60 && k > 0) [a / 2, W - a / 2].forEach((x, i) => X('Bərkitmə yan ' + (i ? 'B' : 'A') + ' ' + (k + 1), 'side', D - 2 * b, yb - ya, x, ya, D / 2, 'x', false)); });
      if (gaps.length) { const [ya, yb] = gaps[0], [x0, x1] = rg, hh = yb - ya; if (hh >= 120) {
        F({ name: 'Siyirmə fasadı', shape: 'rect', w: x1 - x0 - 4, h: hh - 4, orient: 'front', x: (x0 + x1) / 2, y: ya + 2, z: D - t0 / 2, mat: 'facade' });
        [x0 + 13 + t0 / 2, x1 - 13 - t0 / 2].forEach((x, i) => F({ name: 'Siyirmə yanı ' + (i ? 'B' : 'A'), shape: 'rect', w: D - t0 - 12, h: Math.min(hh - 30, 180), orient: 'side', x, y: ya + 8, z: 10 + (D - t0 - 12) / 2, mat: 'body' }));
        F({ name: 'Siyirmə arxası', shape: 'rect', w: x1 - x0 - 26 - 2 * t0, h: Math.min(hh - 30, 180), orient: 'front', x: (x0 + x1) / 2, y: ya + 8, z: 10 + t0 / 2, mat: 'body', edge: 0 });
        F({ name: 'Siyirmə dibi', shape: 'rect', w: x1 - x0 - 26 - 2 * t0, h: D - 2 * t0 - 12, x: (x0 + x1) / 2, y: ya + 8, z: 10 + t0 + (D - 2 * t0 - 12) / 2, mat: 'body', edge: 0 }); } } }
    if (v === 'slats') { const pitch = 60, ns = Math.max(2, Math.round((D - 2 * b) / pitch) - 1), yA = lv[0] + st, hh = top - fb - yA;
      if (hh > 60) { [a / 2, W - a / 2].forEach((x, i) => X('Yan millər ' + (i ? 'B' : 'A'), 'side', D - 2 * b, hh, x, yA, D / 2, 'vert', false, ns));
        const w2 = Math.round(W * 0.38), nf = Math.max(2, Math.round(w2 / pitch) - 1); X('Ön millər', 'front', w2, top + st, W - a / 2 - w2 / 2, 0, D + bt / 2, 'vert', false, nf); } }
    return;
  }
  if (v === 'corner') {
    // künc: arxa divar (x) və sol divar (z) boyunca iki çərçivə, dörddəbir dairə rəflər
    const R = Math.min(W, D), top = H - st, lv = lvls(Array.from({ length: n }, (_, i) => i / (n - 1)), y0, top);
    post(a / 2, b / 2, H); post(R - a / 2, b / 2, H); post(a / 2, R - b / 2, H);
    lv.forEach((y, k) => { T('Çərçivə arxa ' + (k + 1), 'x', R - 2 * a, R / 2, y - fb, b + fa / 2, fr); T('Çərçivə yan ' + (k + 1), 'z', R - 2 * b, a + fa / 2, y - fb, R / 2, fr);
      F({ name: k === lv.length - 1 ? 'Üst səth' : 'Rəf', shape: 'ring', R1: 0, R2: Math.round(R - Math.max(a, b) - 2), ang: 90, rot: 45, x: a, y, z: b, mat: 'facade', tk: 'none' }); });
    lv.slice(0, -1).forEach((y, k) => { const ya = y + st, hh = lv[k + 1] - fb - ya; if (hh < 60) return;
      X('Bərkitmə arxa ' + (k + 1), 'front', R - 2 * a, hh, R / 2, ya, b / 2, 'x', false); X('Bərkitmə yan ' + (k + 1), 'side', R - 2 * b, hh, a / 2, ya, R / 2, 'x', false); });
    return;
  }
  if (v === 'hall') {
    const ext = 160, top = H - st - ext, yC = Math.max(y0 + gapMin, Math.round(Math.min(900, H * 0.47))), rg = cols(1)[0];
    posts(1, H); shelfC(rg, y0, 'Dolab altı'); shelfC(rg, yC, 'Dolab üstü'); if (top - yC >= gapMin) shelfC(rg, top, 'Üst səth');
    [a / 2, W - a / 2].forEach((x, i) => [y0, yC, top].forEach((y, k) => T('Çərçivə yan ' + (k + 1) + (i ? 'B' : 'A'), 'z', D - 2 * b, x, y - fb, D / 2, fr)));
    topRails(H); cabinet(rg, y0 + st, yC - fb, 2);
    const ry = Math.round(top - Math.min(260, (top - yC) * 0.3)); if (ry - yC > 300) { [a / 2, W - a / 2].forEach((x, i) => T('Asılqan dayağı ' + (i ? 'B' : 'A'), 'z', D - 2 * b, x, ry, D / 2, fr)); T('Asılqan borusu', 'x', W - 2 * a, W / 2, ry, D / 2, fr); }
    return;
  }
  // çox sütunlu: pilləli rəflər, kublar, dolablar, pətək, millər
  const top = H - st, k = v === 'tetris' ? Math.max(2, Math.round(W / 600)) : v === 'honey' ? Math.max(2, Math.round(W / 540)) : 2, rgs = cols(k);
  posts(k, top);
  const pat = { tetris: [[0, 0.27, 0.52, 0.78, 1], [0, 0.14, 0.4, 0.66, 1], [0, 0.3, 0.56, 0.82, 1]], stepcab: [[0, 0.4, 0.62, 0.84, 1], [0, 0.3, 0.5, 0.72, 0.9, 1]], slatstep: [[0, 0.24, 0.48, 0.73, 1], [0, 0.12, 0.36, 0.6, 0.85, 1]] };
  rgs.forEach((rg, c) => {
    let lv;
    if (v === 'honey') { const cw = rg[1] - rg[0], hc = Math.max(gapMin + 40, Math.round(cw * 1.05)), fs = []; for (let y = y0 + (c % 2 ? hc / 2 : 0); y < top - gapMin / 2; y += hc) fs.push((y - y0) / (top - y0)); if (c % 2) fs.unshift(0); fs.push(1); lv = lvls(fs, y0, top);
      lv.slice(0, -1).forEach((y, i) => { const ya = y + st, yb = lv[i + 1] - fb, hh = yb - ya; if (hh >= Math.max(60, hc * 0.6)) X('Pətək ' + (c + 1) + '.' + (i + 1), 'front', rg[1] - rg[0], hh, (rg[0] + rg[1]) / 2, ya, D - b / 2, 'hex', false); }); }
    else lv = lvls(pat[v][c % pat[v].length], y0, top);
    lv.forEach((y, i) => shelfC(rg, y, i === lv.length - 1 ? 'Üst səth' : 'Rəf'));
    if (v === 'tetris' && lv.length > 3) { const i = c % 2 ? 2 : 1; sides(rg, lv[i] + st, lv[i + 1] - fb, 'Kub yanı'); }
    if (v === 'stepcab' && lv.length > 2) cabinet(rg, lv[0] + st, lv[1] - fb, c ? 2 : 1);
  });
  if (v === 'slatstep') { const pitch = 55, yA = 0, hh = top - fb; [a / 2, W / 2, W - a / 2].forEach((x, i) => { const ns = Math.max(2, Math.round((D - 2 * b) / pitch) - 1); X('Millər ' + (i + 1), 'side', D - 2 * b, hh - yA, x, yA + (i === 1 ? 0 : 0), D / 2, 'vert', false, ns); }); }
}
// ================= Yazı masaları (laminat və metal karkaslı) =================
// Standartlar (internetdəki nümunələrə görə): hündürlük 750 (720–780), dərinlik 500–700 (adətən 600), en 1000–1600; tumba 400 enində, 3 siyirmə;
// diz üçün boşluq ən azı 600 mm; laminat korpus 18 mm, üst 18 və ya qalınlaşdırılmış 36 mm; metal: ayaq və çərçivə (царга) 40×20
const DESK_KIND = { deskLam: 'lam', deskLamPed: 'lamPed', deskLamPed2: 'lamPed2', deskLamL: 'lamL', deskLamTop: 'lamTop', deskLamTower: 'lamTower',
  deskMetU: 'mU', deskMetTrap: 'mTrap', deskMetX: 'mX', deskMetShelf: 'mShelf', deskMetTop: 'mTop', deskMetPed: 'mPed', deskMetL: 'mL', deskMetHyb: 'mHyb', deskMetHyb2: 'mHyb2' };
const DESK_METAL = ['mU', 'mTrap', 'mX', 'mShelf', 'mTop', 'mPed', 'mL', 'mHyb', 'mHyb2'];
const DESK_SIDED = ['lamPed', 'lamL', 'lamTower', 'mShelf', 'mPed', 'mL', 'mHyb', 'mHyb2'];
const SLIDES = [250, 300, 350, 400, 450, 500, 550, 600];
// diz üçün boşluğun eni (ayaqların / tumbanın arasında)
function deskKnee(g) {
  const t = 18, pr = METAL_BY[g.prof] || METAL_BY['40x20'], a = Math.max(pr.a, (METAL_BY[g.fprof] || pr).a), ix = 30, W = g.W, tw = g.tw || 400;
  return { lam: W - 2 * t, lamTop: W - 2 * t, lamL: W - 2 * t, lamPed: W - tw - t, lamTower: W - tw - t, lamPed2: W - 2 * tw, mU: W - 2 * ix - 2 * a, mTrap: W - 2 * ix - 2 * a, mX: W - 2 * ix - 2 * a, mTop: W - 2 * ix - 2 * a,
    mShelf: W - 2 * ix - tw - a, mPed: W - 2 * ix - 2 * a - tw - 3, mL: Math.max(W, g.D + 400) - g.D - a, mHyb: W - 20 - tw - ix - 60 - a, mHyb2: W - 20 - tw - ix - 60 - a }[g.v] || W;
}
function deskPanels(g, F) {
  const W0 = g.v === 'lamL' || g.v === 'mL' ? Math.max(g.W, g.D + 400) : g.W, kn = deskKnee(g);
  // tumbalar (ayaqlar) bir-birinə girməsin: diz yeri 100 mm-dən azdırsa masa enlənir (600-dən az olanda onsuz da xəbərdarlıq var)
  const t = 18, v = g.v, W = kn < 100 ? Math.ceil((W0 - kn + 100) / 10) * 10 : W0, H = Math.max(450, num(g.H)), D = g.D, metal = DESK_METAL.includes(v);
  const tk = g.tk === 'front' || g.tk === 'perim' ? g.tk : 'none', tt = tk === 'none' ? t : 2 * t, yT = H - tt, P = [], add = o => { P.push(o); return o; };
  const mh = clamp(Math.round(yT * 0.42), 200, 420), tw = clamp(num(g.tw, 400), 300, Math.max(300, W - 500)), L2 = Math.max(clamp(num(g.L2, 1200), 600, 3000), D + 300), ht = Math.max(clamp(num(g.ht, 1500), 900, 2600), H + 300);
  const R = (name, w, h, x, y, z, o) => add(Object.assign({ name, shape: 'rect', w, h, x, y, z, mat: 'body', edge: -1 }, o));
  const sideP = (name, x, z0, z1, y0, y1, o) => R(name, z1 - z0, y1 - y0, x, y0, (z0 + z1) / 2, Object.assign({ orient: 'side' }, o));
  const frontP = (name, x0, x1, y0, y1, z, o) => R(name, x1 - x0, y1 - y0, (x0 + x1) / 2, y0, z, Object.assign({ orient: 'front' }, o));
  const flatP = (name, x0, x1, z0, z1, y, o) => R(name, x1 - x0, z1 - z0, (x0 + x1) / 2, y, (z0 + z1) / 2, o);
  const topP = (name, x0, x1, z0, z1) => flatP(name, x0, x1, z0, z1, yT, Object.assign({ mat: 'facade', tk }, metal ? { scr: 8 } : {}));
  // arxa panel (diz qabağı, «царга»): ayaqları örtür və masanı bərkidir
  const modOn = g.mod === undefined ? true : !!(+g.mod || g.mod === true), modesty = (x0, x1) => { if (modOn && x1 - x0 > 100) frontP('Arxa panel', x0, x1, yT - mh, yT, 40 + t / 2); };
  // tumba: x0..x1 xaricdən, döşəmədən yTop-a qədər; ownTop — öz qapağı var (metal masada çərçivənin altında)
  const ped = (x0, x1, z0, z1, yTop, ownTop) => {
    const pl = 60, zf = z1 - t, hs = ownTop ? yTop - t : yTop;
    sideP('Tumba yanı', x0 + t / 2, z0, zf, 0, hs); sideP('Tumba yanı', x1 - t / 2, z0, zf, 0, hs);
    if (ownTop) flatP('Tumba üstü', x0, x1, z0, zf, yTop - t, { edge: 0.4 });
    flatP('Tumba altı', x0 + t, x1 - t, z0, zf, pl, { edge: 0.4 });
    frontP('Tumba sokolu', x0 + t, x1 - t, 0, pl, zf - 30 - t / 2, { edge: 0.4 });
    frontP('Tumba arxası', x0 + t, x1 - t, pl + t, hs, z0 + t / 2, { edge: 0.4 });
    const gap = 3, y0f = pl + 2, y1f = yTop - 2, n = Math.max(1, Math.min(int(g.nd || 3), Math.floor((y1f - y0f + gap) / (110 + gap)))), fh = (y1f - y0f - (n - 1) * gap) / n;
    const bx0 = x0 + t + 13, bx1 = x1 - t - 13, zb = zf - 2, lim = zb - (z0 + t) - 8, sl = SLIDES.filter(q => q <= lim).pop() || Math.max(100, Math.floor(lim / 10) * 10);
    for (let i = 0; i < n; i++) {
      const fy = y0f + i * (fh + gap), by = Math.max(fy + 15, pl + t + 8), bh = Math.max(50, Math.min(200, fy + fh - 20 - by));
      frontP('Siyirmə fasadı', x0 + 1.5, x1 - 1.5, fy, fy + fh, z1 - t / 2, { mat: 'facade', hw: 'drawer', sl });
      sideP('Siyirmə yanı', bx0 + t / 2, zb - sl, zb, by, by + bh, { edge: 0.4 }); sideP('Siyirmə yanı', bx1 - t / 2, zb - sl, zb, by, by + bh, { edge: 0.4 });
      frontP('Siyirmə ön/arxa', bx0 + t, bx1 - t, by, by + bh, zb - t / 2, { edge: 0.4 }); frontP('Siyirmə ön/arxa', bx0 + t, bx1 - t, by, by + bh, zb - sl + t / 2, { edge: 0.4 });
      flatP('Siyirmə dibi', bx0 + 1, bx1 - 1, zb - sl + 1, zb - 1, by - 4, { mat: 'back', edge: 0 });   // altdan mismarlanır — qutunun çöl ölçüsü − 2
    }
  };
  if (!metal) {
    if (v === 'lam' || v === 'lamTop') { sideP('Sol yan', t / 2, 0, D, 0, yT); sideP('Sağ yan', W - t / 2, 0, D, 0, yT); topP('Üst', 0, W, 0, D); modesty(t, W - t); }
    if (v === 'lamPed') { sideP('Sol yan', t / 2, 0, D, 0, yT); ped(W - tw, W, 0, D, yT); topP('Üst', 0, W, 0, D); modesty(t, W - tw); }
    if (v === 'lamPed2') { ped(0, tw, 0, D, yT); ped(W - tw, W, 0, D, yT); topP('Üst', 0, W, 0, D); modesty(tw, W - tw); }
    if (v === 'lamTop') {
      // üst hissə (nadstroyka): masanın arxa kənarında, yanlar masanın üstündə dayanır
      const sd = clamp(260, 160, D - 250), yA = H, yB = ht - t, cells = W >= 1100 ? [[t, W / 2 - t / 2], [W / 2 + t / 2, W - t]] : [[t, W - t]];
      sideP('Üst hissə yanı', t / 2, 0, sd, yA, yB); sideP('Üst hissə yanı', W - t / 2, 0, sd, yA, yB); flatP('Üst hissə qapağı', 0, W, 0, sd, yB);
      if (cells.length > 1) sideP('Üst hissə arakəsməsi', W / 2, 0, sd, yA, yB);
      const n = Math.max(0, Math.min(int(g.n || 1), Math.floor((yB - yA) / 170) - 1));
      cells.forEach(([c0, c1]) => { for (let i = 1; i <= n; i++) flatP('Üst hissə rəfi', c0, c1, 0, sd, yA + i * (yB - yA) / (n + 1)); });
    }
    if (v === 'lamTower') {
      // yanında rəf qülləsi: masanın üstü qüllənin yanına söykənir
      const x0 = W - tw, yB = ht - t, pl = 60, n = Math.max(1, Math.min(int(g.n || 4), Math.floor((yB - pl - t) / 200) - 1));
      sideP('Qüllə yanı', x0 + t / 2, 0, D, 0, yB); sideP('Qüllə yanı', W - t / 2, 0, D, 0, yB); flatP('Qüllə qapağı', x0, W, 0, D, yB);
      flatP('Qüllə altı', x0 + t, W - t, 0, D, pl); frontP('Qüllə sokolu', x0 + t, W - t, 0, pl, D - 30 - t / 2, { edge: 0.4 });
      for (let i = 1; i <= n; i++) flatP('Qüllə rəfi', x0 + t, W - t, 0, D - 10, pl + t + i * (yB - pl - t) / (n + 1));
      sideP('Sol yan', t / 2, 0, D, 0, yT); topP('Üst', 0, x0, 0, D); modesty(t, x0);
    }
    if (v === 'lamL') {
      // künc masa: əsas üst divar boyu (x), yan qanad sağ divar boyu (z) irəli çıxır
      topP('Üst (əsas)', 0, W, 0, D); topP('Üst (qanad)', W - D, W, D, L2);
      sideP('Sol yan', t / 2, 0, D, 0, yT); sideP('Künc yan', W - t / 2, 0, D, 0, yT);
      sideP('Qanad arxa paneli', W - t / 2, D, L2 - t, yT - mh, yT); frontP('Qanad ucu', W - D, W, 0, yT, L2 - t / 2);
      modesty(t, W - t);
    }
  } else {
    const pr = METAL_BY[g.prof] && !METAL_BY[g.prof].rod && !METAL_BY[g.prof].strip ? METAL_BY[g.prof] : METAL_BY['40x20'], fr0 = METAL_BY[g.fprof] && !METAL_BY[g.fprof].rod && !METAL_BY[g.fprof].strip ? METAL_BY[g.fprof] : pr, fr = fr0.a <= Math.min(pr.a, pr.b) ? fr0 : pr;
    const a = pr.a, b = pr.b, fa = fr.a, fb = fr.b, fin = LEG_FIN[g.fin] ? g.fin : 'black', ws = g.ws || 0, ix = 30, iz = 30;
    const T = (name, axis, len, x, y, z, P0, o) => add(Object.assign({ name, shape: 'tube', prof: (P0 || pr).id, ws, fin, axis, w: len, x, y, z }, o));
    const X = (name, w, h, x, y, z, pat, flip, o) => add(Object.assign({ name, shape: 'brace', prof: pr.id, pat, nb: 1, flip, fin, orient: 'side', w, h, x, y, z }, o));
    const xL = ix + a / 2, xR = W - ix - a / 2, zB = iz + b / 2, zF = D - iz - b / 2, yR = yT - fb;
    // düzbucaqlı (O) ayaq: 2 dirək + üstdə və altda yan profil
    const oframe = (xc, nm, bottom) => { T(nm + ' dirəyi', 'y', yT, xc, 0, zB); T(nm + ' dirəyi', 'y', yT, xc, 0, zF); T(nm + ' üst profili', 'z', zF - zB - b, xc, yR, D / 2, fr); if (bottom !== false) T(nm + ' alt profili', 'z', zF - zB - b, xc, 0, D / 2, fr); };
    // üstün altında uzununa çərçivə («царга»): arxa və ön
    const rails = (x0, x1, z0, z1, nm) => { if (x1 - x0 < 20) return; T((nm || 'Çərçivə') + ' arxa', 'x', x1 - x0, (x0 + x1) / 2, yR, z0, fr); T((nm || 'Çərçivə') + ' ön', 'x', x1 - x0, (x0 + x1) / 2, yR, z1, fr); };
    if (v === 'mU' || v === 'mTop' || v === 'mPed') { oframe(xL, 'Sol ayaq'); oframe(xR, 'Sağ ayaq'); rails(xL + a / 2, xR - a / 2, zB, zF); topP('Üst', 0, W, 0, D); }
    if (v === 'mTrap' || v === 'mX') {
      const c = Math.max(a, fa) / 2;
      [[ix + c, 'Sol ayaq'], [W - ix - c, 'Sağ ayaq']].forEach(([xc, nm]) => {
        const zt0 = iz, zt1 = D - iz, span = zt1 - zt0; T(nm + ' üst profili', 'z', span, xc, yR, D / 2, fr);
        if (v === 'mX') X(nm + ' (X)', span, yR, xc, 0, D / 2, 'x', false, { feet: 2 });
        else { const lf = clamp(Math.round(span * 0.5), 140, span - 120), zb0 = D / 2 - lf / 2, zb1 = D / 2 + lf / 2, yb = pr.b, hh = yR - yb;
          T(nm + ' altı', 'z', lf, xc, 0, D / 2, pr, { feet: 2 });
          X(nm + ' maili', zb0 - zt0, hh, xc, yb, (zt0 + zb0) / 2, 'half', true); X(nm + ' maili', zt1 - zb1, hh, xc, yb, (zb1 + zt1) / 2, 'half', false); } });
      rails(ix + c + fa / 2, W - ix - c - fa / 2, iz + 60, D - iz - 60); topP('Üst', 0, W, 0, D);
    }
    if (v === 'mShelf') {
      // yanında rəf: sağda 4 dirəkli rəf (n rəf), solda O ayaq
      const xI = W - ix - tw + a / 2, sx0 = xI + a / 2, sx1 = xR - a / 2;
      oframe(xL, 'Sol ayaq'); oframe(xI, 'Rəf ayağı (daxili)'); oframe(xR, 'Rəf ayağı (bayır)');
      rails(xL + a / 2, xI - a / 2, zB, zF); rails(sx0, sx1, zB, zF, 'Rəf üst çərçivəsi'); topP('Üst', 0, W, 0, D);
      const st = 18, yLo = Math.max(110, fb + 70), yHi = yR - 120 - st, n = Math.max(1, Math.min(int(g.n || 2), Math.floor((yHi - yLo) / 180) + 1));
      for (let i = 0; i < n; i++) { const y = n === 1 ? yLo : yLo + i * (yHi - yLo) / (n - 1);
        T('Rəf çərçivəsi arxa', 'x', sx1 - sx0, (sx0 + sx1) / 2, y - fb, zB, fr); T('Rəf çərçivəsi ön', 'x', sx1 - sx0, (sx0 + sx1) / 2, y - fb, zF, fr);
        flatP('Rəf', sx0, sx1, iz, D - iz, y, { mat: 'facade', scr: 4 }); }
    }
    if (v === 'mTop') {
      // üst rəflər: masanın üstündə arxa kənarda 4 dirəkli çərçivə
      const sd = clamp(260, 180, D - 200), z0 = iz + b / 2, z1 = iz + sd - b / 2, st = 18, n = Math.max(1, Math.min(int(g.n || 2), Math.floor((ht - H) / 220)));
      [xL, xR].forEach(x => { T('Üst dirək', 'y', ht - H, x, H, z0); T('Üst dirək', 'y', ht - H, x, H, z1); });
      for (let i = 1; i <= n; i++) { const y = i === n ? ht - st : H + i * (ht - st - H) / n;
        T('Üst rəf çərçivəsi arxa', 'x', xR - xL - a, W / 2, y - fb, z0, fr); T('Üst rəf çərçivəsi ön', 'x', xR - xL - a, W / 2, y - fb, z1, fr);
        if (i === n) [xL, xR].forEach(x => T('Üst rəf yan profili', 'z', z1 - z0 - b, x, y - fb, (z0 + z1) / 2, fr));
        flatP('Üst rəf', xL + a / 2, xR - a / 2, iz, iz + sd, y, { mat: 'facade', scr: 4 }); }
    }
    if (v === 'mPed') { const x1 = xR - Math.max(a, fa) / 2 - 3; ped(x1 - tw, x1, iz, D - iz, yR - 3, true); }
    if (v === 'mHyb') {
      // bir tərəfdə laminat tumba (öz qapağı ilə, üst onun üstündə), o biri tərəfdə qoşa düzbucaqlı metal ayaq
      const gp = 60, x2 = xL + gp; oframe(xL, 'Qoşa ayaq (bayır)'); oframe(x2, 'Qoşa ayaq (daxili)');
      [zB, zF].forEach(z => { T('Ayaq bağlayıcısı', 'x', gp - a, xL + gp / 2, yR, z, fr); T('Ayaq bağlayıcısı', 'x', gp - a, xL + gp / 2, 0, z, fr); });
      ped(W - 20 - tw, W - 20, 20, D - 40, yT, true); topP('Üst', 0, W, 0, D);
    }
    if (v === 'mHyb2') {
      // qoşa ayaq masanın üstündən keçir: dirəklər üstün ön və arxa kənarından kənarda, üst iki profilin arasına girir
      const gp = 60, x2 = xL + gp, zb = -b / 2, zf = D + b / 2;
      [[xL, 'Qoşa ayaq (bayır)'], [x2, 'Qoşa ayaq (daxili)']].forEach(([xc, nm]) => {
        T(nm + ' dirəyi', 'y', H + fb, xc, 0, zb); T(nm + ' dirəyi', 'y', H + fb, xc, 0, zf);
        T(nm + ' alt profili', 'z', D, xc, 0, D / 2, fr); T(nm + ' üst altı profili', 'z', D, xc, yR, D / 2, fr); T(nm + ' üstdən keçən profil', 'z', D, xc, H, D / 2, fr); });
      [zb, zf].forEach(z => { T('Ayaq bağlayıcısı', 'x', gp - a, xL + gp / 2, H, z, fr); T('Ayaq bağlayıcısı', 'x', gp - a, xL + gp / 2, 0, z, fr); });
      ped(W - 20 - tw, W - 20, 20, D - 40, yT, true); topP('Üst', 0, W, 0, D);
    }
    if (v === 'mL') {
      // künc: 6 dirək — sol uc, arxa-sağ künc, qanad ucu (2), daxili künc
      const zE = L2 - iz - b / 2, xI = W - D + ix + a / 2;
      oframe(xL, 'Sol ayaq');
      T('Künc dirəyi', 'y', yT, xR, 0, zB); T('Qanad ucu dirəyi', 'y', yT, xR, 0, zE); T('Qanad ucu dirəyi', 'y', yT, xI, 0, zE); T('Daxili künc dirəyi', 'y', yT, xI, 0, zF);
      T('Çərçivə arxa', 'x', xR - xL - a, (xL + xR) / 2, yR, zB, fr); T('Çərçivə ön', 'x', xI - xL - a, (xL + xI) / 2, yR, zF, fr);
      T('Çərçivə sağ', 'z', zE - zB - b, xR, yR, (zB + zE) / 2, fr); T('Qanad çərçivəsi', 'z', zE - zF - b, xI, yR, (zF + zE) / 2, fr);
      T('Qanad ucu üst profili', 'x', xR - xI - a, (xI + xR) / 2, yR, zE, fr); T('Qanad ucu alt profili', 'x', xR - xI - a, (xI + xR) / 2, 0, zE, fr);
      topP('Üst (əsas)', 0, W, 0, D); topP('Üst (qanad)', W - D, W, D, L2);
    }
  }
  // sol tərəf seçilibsə — güzgü əksi (x → W − x)
  if (g.side === 'L' && DESK_SIDED.includes(v)) P.forEach(o => { o.x = W - o.x; if (o.shape === 'brace' && o.orient === 'front' && (o.pat === 'half' || o.pat === 'xcut')) o.flip = !o.flip; if (o.hw === 'door') o.hinge = o.hinge === 'L' ? 'R' : 'L'; });
  P.forEach(o => F(o));
}
const LOFT_KIND = { loftBook: 'book', loftWall: 'wall', loftLadder: 'ladder', loftTower: 'tower', loftSlats: 'slats', loftCorner: 'corner', loftHall: 'hall', loftStepCab: 'stepcab', loftTetris: 'tetris', loftHoney: 'honey', loftSlatStep: 'slatstep' };
// hazır dizaynlar: öz quruluşu var, çərçivə/örtük/ucuz variant seçimləri onlara aid deyil
const LOFT_FIXED = ['ladder', 'tower', 'slats', 'corner', 'hall', 'stepcab', 'tetris', 'honey', 'slatstep'];
// Loft rəflərinin səviyyələri: bərabər və ya fərdi aralıqlar (aralıq = rəfin üstündən yuxarı rəfin profilinin altına qədər, aşağıdan yuxarı).
// Sonuncu aralıq həmişə qalan hündürlükdür; boş/0 yazılan aralıqlar qalanı bərabər bölür; sığmırsa fərdi aralıqlar kiçildilir
// alt rəfin yerdən hündürlüyü (rəfin altına qədər): 0 = standart (TV stenddə 80, qalanlarda 100); profil döşəmədən aşağı düşə bilməz
function loftY0(g, fb) { const d = g.v === 'tv' ? 80 : 100, v = num(g.y0, 0); return v > 0 ? clamp(v, fb || 0, Math.max(fb || 0, Math.min(1000, g.H - 300))) : d; }
const LOFT_SHAPE = { rect: 'Düz', arch: 'Tağ (yuxarısı qövs)', cap: 'Kapsul (yanları yumru)' };
// forma ölçüləri: tağın hündürlüyü (ah — dirəklərin üstündə) və kapsulun yumru hissəsinin radiusu (R — rəflər onun arasında)
function loftShape(g) {
  const pr = METAL_BY[g.prof] || METAL_BY['25x25'], a = pr.a, shp = (g.v === 'rack' || g.v === 'rackX') && LOFT_SHAPE[g.shape] ? g.shape : 'rect';
  if (shp === 'arch') { const xs = [a / 2].concat((Array.isArray(g.cols) ? g.cols : []).filter(x => x > a + 100 && x < g.W - a - 100).sort((p, q) => p - q), [g.W - a / 2]);
    let bw = Infinity; for (let i = 0; i + 1 < xs.length; i++) bw = Math.min(bw, xs[i + 1] - xs[i]);
    return { shp, ah: Math.round(num(g.ah, 0) > 0 ? clamp(num(g.ah), 50, g.H * 0.45) : clamp(bw / 2, 50, g.H * 0.35)), R: 0 }; }
  if (shp === 'cap') return { shp, ah: 0, R: Math.round(Math.min((g.D - pr.b) / 2, g.H * 0.3)) };
  return { shp, ah: 0, R: 0 };
}
function loftLevels(g, st, fb) {
  const SH = loftShape(g), H = g.H - SH.ah - (SH.R ? SH.R - st : 0), v = g.v, y0 = Math.max(loftY0(g, fb), SH.R ? SH.R + fb : 0), top = H - st, step = st + fb, gmin = 80, ymin = SH.R ? SH.R + fb : fb;
  if (v === 'hanger') return { lv: [y0 + 50, top], gaps: [], squeezed: false };
  if ((v === 'rack' || v === 'rackX') && Array.isArray(g.ys)) {
    const ys = [...new Set(g.ys.map(x => Math.round(num(x))))].filter(x => x >= ymin && x <= top - step - 40).sort((p, q) => p - q), lv = ys.concat([top]);
    return { lv, gaps: lv.slice(1).map((y, i) => y - lv[i] - step), squeezed: false };
  }
  const nMax = Math.max(2, Math.floor((top - y0) / (step + gmin)) + 1), nn = Math.max(2, Math.min(clamp(int(g.n || 5), 2, 10), nMax)), k = nn - 1, avail = top - y0 - k * step;
  if (g.gmode !== 'custom') { const gp = avail / k; return { lv: Array.from({ length: nn }, (_, i) => y0 + i * (top - y0) / k), gaps: Array.from({ length: k }, () => gp), squeezed: false }; }
  const src = Array.isArray(g.gaps) ? g.gaps : [], cabH = g.v === 'cabinet' && num(g.ch, 0) > 0 ? num(g.ch, 0) : 0;
  let fixed = Array.from({ length: k - 1 }, (_, i) => { const x = i === 0 && cabH ? cabH : num(src[i], 0); return x >= gmin ? x : 0; });
  let nAuto = 1 + fixed.filter(x => !x).length, sumF = fixed.reduce((a, x) => a + x, 0), share = (avail - sumF) / nAuto, squeezed = false;
  if (share < gmin) { squeezed = true; const room = Math.max(0, avail - nAuto * gmin), kf = sumF > 0 ? Math.min(1, room / sumF) : 0; fixed = fixed.map(x => x ? Math.max(gmin, x * kf) : 0); sumF = fixed.reduce((a, x) => a + x, 0); share = (avail - sumF) / nAuto; }
  const gaps = fixed.map(x => x || share).concat([share]), lv = [y0]; gaps.forEach((gp, i) => lv.push(i === gaps.length - 1 ? top : lv[i] + st + gp + fb));
  return { lv, gaps, squeezed };
}
// alt dolabın dərinliyi (rəfin arxasından qapının ön üzünə qədər): 0 = rəfin tam dərinliyi
function loftCabDepth(g) { const pr = METAL_BY[g.prof] || METAL[0], D = g.D, cd = num(g.cd, 0); return cd > 0 ? clamp(cd, pr.b + 150, D) : D; }
// nümunədəki qapı və siyirmə fasadlarına seçilən material (MDF) və «xonça» CNC naxışı tətbiq olunur
const FAC_NAME = /^(Dolab qapısı|Qapı \d+|Siyirmə fasadı)$/;
function genPanels(g) {
  const P = genPanels0(g);
  P.forEach(p => { if (p.shape !== 'rect' || p.orient !== 'front' || !(p.hw === 'door' || p.hw === 'drawer' || FAC_NAME.test(p.name) || ((g.t === 'van' || g.t === 'tru' || g.t === 'lau' || g.t === 'bed' || g.t === 'wic' || g.t === 'shop') && p.fac))) return;
    p.fac = true; if (g.dmat) { p.mat = g.dmat; if (/^mdf/.test(g.dmat)) p.edge = 0; }
    if (g.dsty === 'xonca' && !p.dst) p.cnc = { p: CNC_IDS.includes(g.dpat) ? g.dpat : 'classic', f: clamp(num(g.df), 0, 300), gold: !!g.gold };
    // siyirmələr ayrıca: öz rəngi (drmat) və öz naxışı (drp: düz və ya CNC naxışı), qalan fasadlardan asılı olmadan
    if (p.hw === 'drawer' && !p.dst) { if (g.drmat) { p.mat = g.drmat; p.edge = /^mdf/.test(g.drmat) ? 0 : p.edge; }
      if (g.drp === 'flat') delete p.cnc; else if (CNC_IDS.includes(g.drp)) p.cnc = { p: g.drp, f: clamp(num(g.df), 0, 300), gold: !!g.gold }; }
    // moydadır / trümo: qapılara güzgü (çöldə / içəridə) və ya pəncərə — bütün qapılara birdən
    if ((g.t === 'van' || g.t === 'tru' || g.t === 'lau' || g.t === 'bed' || g.t === 'wic' || g.t === 'shop') && g.gz && p.hw === 'door' && !p.dst) normGlaze(Object.assign({}, g), p); });
  return P;
}
function genPanels0(g) {
  const W = clamp(num(g.W), 300, 6000), H = clamp(num(g.H), g.t === 'desk' ? 450 : 150, 2600), D = clamp(num(g.D), 150, 2000), v = g.v, t = 18, P = [], rad = d => d * Math.PI / 180;
  const F = o => P.push(fpanel(o));
  if (g.t === 'slat') { slatPanels(Object.assign({}, g, slatNorm(g)), 0, clamp(num(g.W), 60, 6000), clamp(num(g.H), 300, 3200), F); return P; }
  if (g.t === 'hall') { hallPanels(Object.assign({}, g, hallNorm(g, null, v)), F); return P; }
  if (g.t === 'van') { vanPanels(Object.assign({}, g, vanNorm(g, null, v)), F); return P; }
  if (g.t === 'tru') { truPanels(Object.assign({}, g, truNorm(g, null, v)), F); return P; }
  if (g.t === 'lau') { lauPanels(Object.assign({}, g, lauNorm(g, null, v)), F); return P; }
  if (g.t === 'bed') { bedPanels(Object.assign({}, g, bedNorm(g, null, v)), F); return P; }
  if (g.t === 'wic') { wicPanels(Object.assign({}, g, wicNorm(g, null, v)), F); return P; }
  if (g.t === 'shop') { shopPanels(Object.assign({}, g, shopNorm(g, null, v)), F); return P; }
  if (g.t === 'tv' && v === 'sym') { tvSymPanels(Object.assign({}, g, tvSymNorm(g), { D }), F); return P; }
  if (g.t === 'tv' && v === 'media') { tvMediaPanels(Object.assign({}, g, { W, H: clamp(num(g.H), 1500, 3200), D }), F); return P; }
  if (g.t === 'tv') {
    if (v === 'oval' || v === 'arc') {
      const r = v === 'oval' ? D / 2 : 0, pl = 50;
      if (v === 'arc') { F({ name: 'Üst panel', shape: 'dshape', w: W, h: D, x: W / 2, y: H - t, z: D / 2 }); F({ name: 'Alt panel', shape: 'dshape', w: W, h: D, x: W / 2, y: pl, z: D / 2 }); }
      else { F({ name: 'Üst panel', shape: 'rect', w: W, h: D, r, x: W / 2, y: H - t, z: D / 2 }); F({ name: 'Alt panel', shape: 'rect', w: W, h: D, r, x: W / 2, y: pl, z: D / 2 }); }
      const xs = v === 'oval' ? [r, W / 2, W - r] : [t / 2, W / 3, 2 * W / 3, W - t / 2];
      xs.forEach((x, i) => F({ name: 'Arakəsmə ' + (i + 1), shape: 'rect', w: v === 'oval' ? D - 20 : D / 2, h: H - pl - 2 * t, orient: 'side', x, y: pl + t, z: v === 'oval' ? D / 2 : D / 4 + 5 }));
      F({ name: 'Sokol', shape: 'rect', w: W - (v === 'oval' ? D : W * 0.3), h: pl, orient: 'front', x: W / 2, y: 0, z: D - 70 });
      if (v === 'arc') F({ name: 'Arxa panel', shape: 'rect', w: W, h: H - pl - 2 * t, orient: 'front', x: W / 2, y: pl + t, z: t / 2, mat: 'body' });
    } else {
      const y0 = v === 'wall' ? 350 : v === 'legs' ? 180 : 0, pl = v === 'flat' ? 60 : 0, Hc = H - (v === 'wall' ? 0 : y0), Wt = v === 'tower' ? W - 450 : W;
      const x0 = v === 'tower' ? 450 : 0, base = y0 + pl;
      if (v === 'wall' && H > 700) { /* asma: H — korpusun hündürlüyü */ }
      const top = v === 'wall' ? y0 + Math.min(H, 600) : H, hb = top - base;
      F({ name: 'Sol yan', shape: 'rect', w: D, h: hb, orient: 'side', x: x0 + t / 2, y: base, z: D / 2 });
      F({ name: 'Sağ yan', shape: 'rect', w: D, h: hb, orient: 'side', x: x0 + Wt - t / 2, y: base, z: D / 2 });
      F({ name: 'Üst', shape: 'rect', w: Wt - 2 * t, h: D, x: x0 + Wt / 2, y: top - t, z: D / 2 });
      F({ name: 'Alt', shape: 'rect', w: Wt - 2 * t, h: D, x: x0 + Wt / 2, y: base, z: D / 2 });
      const n = Wt > 1500 ? 3 : 2, cw = (Wt - 2 * t - (n - 1) * t) / n;
      for (let i = 1; i < n; i++) F({ name: 'Arakəsmə ' + i, shape: 'rect', w: D - 20, h: hb - 2 * t, orient: 'side', x: x0 + t + i * (cw + t) - t / 2, y: base + t, z: D / 2 - 10 });
      for (let i = 0; i < n; i++) { const cx = x0 + t + i * (cw + t) + cw / 2;
        if (i === 1 && n === 3) F({ name: 'Rəf (orta)', shape: 'rect', w: cw - 2, h: D - 40, x: cx, y: base + hb / 2, z: D / 2 - 20 });
        else F({ name: 'Qapı ' + (i + 1), shape: 'rect', w: cw + t - 3, h: hb - 3, orient: 'front', mat: 'facade', x: cx, y: base + 1.5, z: D + 9, hw: 'door', hinge: i < (n - 1) / 2 ? 'L' : 'R' }); }
      F({ name: 'Arxa', shape: 'rect', w: Wt - 2, h: hb - 2, orient: 'front', mat: 'body', x: x0 + Wt / 2, y: base + 1, z: -t / 2, edge: 0 });
      if (pl) F({ name: 'Sokol', shape: 'rect', w: Wt - 2 * t, h: pl, orient: 'front', x: x0 + Wt / 2, y: 0, z: D - 50, edge: 0 });
      if (v === 'legs') [[x0 + 60, 60], [x0 + Wt - 60, 60], [x0 + 60, D - 60], [x0 + Wt - 60, D - 60]].forEach(([x, z], i) => F({ name: 'Ayaq ' + (i + 1), shape: 'leg', leg: 'taper', fin: 'oak', w: 45, h: y0, x, z, y: 0 }));
      if (v === 'tower') {
        const th = Math.max(H + 600, 1500);
        F({ name: 'Qüllə sol yan', shape: 'rect', w: D, h: th, orient: 'side', x: t / 2, y: 0, z: D / 2 });
        F({ name: 'Qüllə sağ yan', shape: 'rect', w: D, h: th, orient: 'side', x: 450 - t / 2, y: 0, z: D / 2 });
        F({ name: 'Qüllə üstü', shape: 'rect', w: 450 - 2 * t, h: D, x: 225, y: th - t, z: D / 2 });
        F({ name: 'Qüllə altı', shape: 'rect', w: 450 - 2 * t, h: D, x: 225, y: 0, z: D / 2 });
        for (let i = 1; i <= 3; i++) F({ name: 'Qüllə rəfi ' + i, shape: 'rect', w: 450 - 2 * t, h: D - 20, x: 225, y: Math.round(th * i / 4), z: D / 2 - 10 });
      }
    }
  } else if (g.t === 'table') {
    const ty = H - t;
    if (v === 'oval' || v === 'rect' || v === 'dshape') {
      const sh = v === 'oval' ? 'oval' : v === 'dshape' ? 'dshape' : 'rect';
      F({ name: 'Masa üstü', shape: sh, w: W, h: D, r: v === 'rect' ? 30 : 0, x: W / 2, y: ty, z: D / 2, edge: 2 });
      const dx = v === 'oval' ? W * 0.28 : v === 'dshape' ? W / 2 - 120 : W / 2 - 100, dd = v === 'oval' ? D * 0.66 : v === 'dshape' ? D * 0.4 : D - 100;
      const dz = v === 'dshape' ? dd / 2 + 40 : D / 2;
      [W / 2 - dx, W / 2 + dx].forEach((x, i) => F({ name: i ? 'Sağ dayaq' : 'Sol dayaq', shape: 'rect', w: Math.round(dd), h: ty, orient: 'side', x: Math.round(x), y: 0, z: Math.round(dz) }));
      F({ name: 'Bağlayıcı panel', shape: 'rect', w: Math.round(2 * dx - t), h: Math.min(400, ty * 0.55), orient: 'front', x: W / 2, y: Math.round(ty - Math.min(400, ty * 0.55)), z: Math.round(v === 'dshape' ? 40 + t : D / 2 - dd / 4) });
    } else if (v === 'round') {
      const d = Math.min(W, D);
      F({ name: 'Masa üstü', shape: 'circle', w: d, h: d, x: d / 2, y: ty, z: d / 2, edge: 2 });
      F({ name: 'Ayaq dayağı 1', shape: 'rect', w: Math.round(d * 0.55), h: ty, orient: 'front', x: d / 2, y: 0, z: d / 2 });
      F({ name: 'Ayaq dayağı 2', shape: 'rect', w: Math.round(d * 0.55), h: ty, orient: 'side', x: d / 2, y: 0, z: d / 2 });
    } else {
      F({ name: 'Masa üstü', shape: 'rect', w: W, h: D, r: 20, x: W / 2, y: ty, z: D / 2, edge: 2 });
      F({ name: 'Çərçivə (ön)', shape: 'rect', w: W - 200, h: 80, orient: 'front', x: W / 2, y: ty - 80, z: 100 + t / 2, edge: 0 });
      F({ name: 'Çərçivə (arxa)', shape: 'rect', w: W - 200, h: 80, orient: 'front', x: W / 2, y: ty - 80, z: D - 100 - t / 2, edge: 0 });
      [[80, 80], [W - 80, 80], [80, D - 80], [W - 80, D - 80]].forEach(([x, z], i) => F({ name: 'Ayaq ' + (i + 1), shape: 'leg', leg: 'taper', fin: 'oak', w: 55, h: ty, x, z, y: 0 }));
    }
  } else if (g.t === 'loft') {
    // dirək profili (pr) və rəfin altındakı çərçivə profili (fr) ayrıca; bərkitmə: naxış, material, bütöv və ya hər mərtəbədə
    const pr = METAL_BY[g.prof] || METAL_BY['25x25'], fr = METAL_BY[g.fprof] || pr, a = pr.a, b = pr.b, fa = fr.a, fb = fr.b, fin = g.fin || 'black';
    const tk = g.tk === 'front' || g.tk === 'perim' ? g.tk : 'none', st = tk === 'none' ? 18 : 36, n = Math.max(2, Math.min(10, Math.round(g.n || 5)));
    const bm = METAL_BY[g.bmat] ? g.bmat : 'Ø8', bpat = BRACE_PAT[g.bpat] ? g.bpat : 'none', spat = BRACE_PAT[g.spat] ? g.spat : 'none', nb = g.nb || 2;
    const cover = g.sfit !== 'notch' && !!g.cover && g.fix !== 'direct', cpUser = METAL_BY[g.cprof] && !METAL_BY[g.cprof].rod && !METAL_BY[g.cprof].strip ? METAL_BY[g.cprof] : null;
    const cp = cpUser || [fr, pr].concat(METAL.filter(m => !m.rod && !m.strip)).find(m => m.b >= st) || fr;
    const frm = loftFrame(g);
    const perB = (g.bsc || g.bscope) === 'level', perS = (g.ssc || g.bscope) === 'level', inside = g.sfit !== 'notch', sidesOnly = g.fmode === 'sides', bt = METAL_BY[bm].rod ? METAL_BY[bm].a : Math.min(METAL_BY[bm].a, METAL_BY[bm].b);
    const T = (name, axis, len, x, y, z, P0) => F({ name, shape: 'tube', prof: (P0 || pr).id, ws: g.ws || 0, fin, axis, w: Math.round(len), x: Math.round(x * 2) / 2, y: Math.round(y * 2) / 2, z: Math.round(z * 2) / 2 });
    const X = (name, orient, w, h, x, y, z, pat, flip, nb1) => F({ name, shape: 'brace', prof: bm, pat, nb: nb1 || nb, flip, fin, orient, w: Math.round(w), h: Math.round(h), x, y: Math.round(y), z });
    const shelf = (name, w, d, x, y, z, cn) => F({ name, shape: 'rect', w, h: d, cn, x, y, z, mat: 'facade', edge: -1, tk });
    if (v === 'wall') {
      // divar rəfi: divara bərkidilən şaquli dirəklər + konsollar, rəflər konsolların üstündə
      const y0 = 900, xs = W > 1200 ? [80, W / 2, W - 80] : [80, W - 80];
      const nw = Math.min(n, Math.max(1, Math.floor((H - 150 - st) / (st + fb + 80)) + 1)), lv = Array.from({ length: nw }, (_, i) => y0 + 150 + i * (H - 150 - st) / Math.max(1, nw - 1));
      xs.forEach((x, i) => T('Divar dirəyi ' + (i + 1), 'y', H, x, y0, b / 2));
      lv.forEach((y, k) => { xs.forEach((x, i) => T('Konsol ' + (k + 1) + '.' + (i + 1), 'z', D - b - 10, x, y - fb, b + (D - b - 10) / 2, fr));
        shelf('Rəf', W, D - b, W / 2, y, b + (D - b) / 2, 0); });
      return P;
    }
    if (LOFT_FIXED.includes(v)) { loftDesign(v, { g, W, H, D, n, pr, fr, a, b, fa, fb, st, bm, bt, T, X, shelf, F }); return P; }
    const y0 = loftY0(g, fb), SH = loftShape(g), lv = loftLevels(g, st, fb).lv, top = v === 'hanger' ? H - st : lv[lv.length - 1], Hb = H - SH.ah;
    if (v === 'hanger') { lv.length = 0; lv.push(y0 + 50, top); }
    // forma: əyilmiş çərçivələr dirəklərin profilindən (BX), barmaqlıq bərkitmə materialından
    const BX = (name, orient, w, h, x, y, z, pat, P0, nb1) => F({ name, shape: 'brace', prof: P0.id, ws: P0 === pr ? g.ws || 0 : 0, pat, nb: nb1 || 1, flip: false, fin, orient, w: Math.round(w), h: Math.round(h), x: Math.round(x * 2) / 2, y: Math.round(y), z: Math.round(z * 2) / 2 });
    const shapeGen = xs => {
      if (SH.shp === 'cap') xs.forEach((x, i) => { BX('Kapsul çərçivə ' + (i + 1), 'side', D - b, H, x, 0, D / 2, 'cap', pr);
        const end = i === 0 || i === xs.length - 1; if (g.grill === 'all' || (g.grill === 'mid' && !end) || (g.grill === 'ends' && end)) BX('Barmaqlıq ' + (i + 1), 'side', D - b, H, x, 0, D / 2, 'grill', METAL_BY[bm], g.gn || 5); });
      if (SH.shp === 'arch') for (let i = 0; i + 1 < xs.length; i++) pz.forEach((z, j) => BX('Tağ ' + (i + 1) + (j ? 'B' : 'A'), 'front', xs[i + 1] - xs[i], SH.ah, (xs[i] + xs[i + 1]) / 2, Hb, z, 'arch', pr));
      // sokl: alt rəfin altı ön tərəfdən lövhə ilə bağlanır (hər aralıqda)
      if (g.base === 'front' && SH.shp !== 'cap' && v !== 'hanger') { const hb = lv[0] - fb; if (hb >= 40) for (let i = 0; i + 1 < xs.length; i++) F({ name: 'Sokl ' + (i + 1), shape: 'rect', w: Math.round(xs[i + 1] - xs[i] - a), h: Math.round(hb), orient: 'front', x: (xs[i] + xs[i + 1]) / 2, y: 0, z: Math.round(D - Math.max(fa, 18) / 2), mat: 'body' }); }
    };
    const pz = [b / 2, D - b / 2], px = [a / 2, W - a / 2];
    const cols = (v === 'rack' || v === 'rackX') && Array.isArray(g.cols) ? g.cols.filter(x => x > a + 100 && x < W - a - 100) : [];
    // eskizdən əlavə metal: ara dirək (iki rəf arasında, ön və arxa), çəp xətt (profil), dairə / oval (əyilmiş çubuq) — arxa müstəvidə
    const X2 = (name, w, h, x, y, pat, flip, P0) => F({ name, shape: 'brace', prof: P0.id, pat, nb: 1, flip, fin, orient: 'front', w: Math.round(w), h: Math.round(h), x: Math.round(x * 2) / 2, y: Math.round(y), z: Math.round(fa / 2) });
    const segsGen = () => (v === 'rack' || v === 'rackX') && Array.isArray(g.segs) && g.segs.forEach((q, i) => {
      if (q.t === 'v') {
        let lo = 0, hi = lv[lv.length - 1] - fb;
        lv.forEach(L => { if (L <= q.y0 + 60) lo = Math.max(lo, L + st); });
        lv.forEach(L => { if (L - fb >= q.y1 - 60 && L - fb < hi && L - fb > lo) hi = L - fb; });
        if (hi - lo < 80 || q.x < a || q.x > W - a) return;
        pz.forEach((z, j) => T('Ara metal ' + (i + 1) + (j ? 'B' : 'A'), 'y', hi - lo, q.x, lo, z));
      } else if (q.t === 'd') {
        const w0 = Math.abs(q.x1 - q.x0), h0 = Math.abs(q.y1 - q.y0); if (w0 < 20 && h0 < 20) return;
        const lowX = q.y0 <= q.y1 ? q.x0 : q.x1, pat = h0 < 20 ? 'horz' : w0 < 20 ? 'vert' : 'half', flip = pat === 'half' && lowX > Math.min(q.x0, q.x1) + 0.5;
        X2('Metal xətt ' + (i + 1), Math.max(20, w0), Math.max(20, h0), (q.x0 + q.x1) / 2, h0 < 20 ? Math.max(0, (q.y0 + q.y1) / 2 - 10) : Math.min(q.y0, q.y1), pat, flip, fr);
      } else if (q.t === 'r') X2('Metal çərçivə ' + (i + 1), q.x1 - q.x0, q.y1 - q.y0, (q.x0 + q.x1) / 2, q.y0, 'frame', false, fr);
      else if (q.t === 'o') X2((q.rx === q.ry ? 'Metal dairə ' : 'Metal oval ') + (i + 1), 2 * q.rx, 2 * q.ry, q.cx, q.cy - q.ry, 'ring', false, METAL_BY[bm]);
      // tağ: iki ucu dirəklərdə (və ya ara metalda), zirvəsi yuxarıdakı rəfin altında — üstü düz rəf, altında qövs
      else if (q.t === 'a') X2('Metal tağ ' + (i + 1), q.x1 - q.x0, q.h, (q.x0 + q.x1) / 2, q.y, 'arch', false, fr);
    });
    if (cols.length) {
      // ara dirəklər: stelaj aralıqlara bölünür — hər aralığın öz çərçivəsi və rəf lövhəsi (rəflər dirəklərin arasında)
      const cx = [a / 2].concat(cols, [W - a / 2]);
      if (SH.shp !== 'cap') cx.forEach((x, i) => pz.forEach((z, j) => T('Dirək ' + (i * 2 + j + 1), 'y', SH.shp === 'arch' ? Hb : cover || g.fix === 'direct' ? H : top, x, 0, z)));
      shapeGen(cx);
      lv.forEach((y, k) => {
        const yt = y - fb, top1 = k === lv.length - 1;
        for (let i = 0; i + 1 < cx.length; i++) {
          const x0 = cx[i] + a / 2, x1 = cx[i + 1] - a / 2, w = x1 - x0, xm = (x0 + x1) / 2, nm = (k + 1) + '.' + (i + 1);
          if (frm.f) T('Çərçivə ön ' + nm, 'x', w, xm, yt, D - fa / 2, fr);
          if (frm.b) T('Çərçivə arxa ' + nm, 'x', w, xm, yt, fa / 2, fr);
          if (frm.m) T('Çərçivə orta ' + nm, 'x', w, xm, yt, D / 2, fr);
          shelf(top1 ? 'Üst səth' : 'Rəf', w, D, xm, y, D / 2, 0);
        }
        if (frm.s || frm.m) cx.forEach((x, i) => T('Çərçivə yan ' + (k + 1) + '.' + (i + 1), 'z', D - 2 * b, x, yt, D / 2, fr));
        if (cover) [a - cp.a / 2, W - a + cp.a / 2].forEach((x, i) => T('Yan örtük ' + (k + 1) + (i ? 'B' : 'A'), 'z', D - 2 * b, x, Math.max(0, y + st - cp.b), D / 2, cp));   // döşəmədən aşağı düşmür
      });
      const gs = [[lv[0] + st, top - fb]];
      if (bpat !== 'none') for (let i = 0; i + 1 < cx.length; i++) gs.forEach(([ya, yb]) => { if (yb - ya >= 60) X('Bərkitmə arxa ' + (i + 1), 'front', cx[i + 1] - cx[i] - a, yb - ya, (cx[i] + cx[i + 1]) / 2, ya, -bt / 2, bpat, false); });
      if (spat !== 'none') gs.forEach(([ya, yb]) => { if (yb - ya >= 60) px.forEach((x, i) => X('Bərkitmə yan ' + (i ? 'B' : 'A'), 'side', D - b, yb - ya, i ? W + bt / 2 : -bt / 2, ya, D / 2, spat, false)); });
      segsGen();
      return P;
    }
    if (SH.shp !== 'cap') px.forEach((x, i) => pz.forEach((z, j) => T('Dirək ' + (i * 2 + j + 1), 'y', SH.shp === 'arch' ? Hb : inside && (cover || g.fix === 'direct') ? H : top, x, 0, z)));
    shapeGen(px);
    lv.forEach((y, k) => {
      const yt = y - fb, last = lv.length - 1, fF = frm.f, fB = frm.b;
      if (fF) T('Çərçivə ön ' + (k + 1), 'x', W - 2 * a, W / 2, yt, D - fa / 2, fr);
      if (fB) T('Çərçivə arxa ' + (k + 1), 'x', W - 2 * a, W / 2, yt, fa / 2, fr);
      // yan profil: rəf dirəklərin arasındadırsa və ön/arxa yoxdursa (və ya örtük varsa) — dirəyin daxili üzünə qaynaqlanır, rəf onun üstünə oturur
      const sides = frm.s || frm.m, innerS = inside && (!(fF && fB) || cover);
      if (sides) { if (innerS) [a + fa / 2, W - a - fa / 2].forEach((x, i) => T('Çərçivə yan ' + (k + 1) + (i ? 'B' : 'A'), 'z', D, x, yt, D / 2, fr));
        else px.forEach((x, i) => T('Çərçivə yan ' + (k + 1) + (i ? 'B' : 'A'), 'z', D - 2 * b, x, yt, D / 2, fr)); }
      // orta profil: rəfin ortasından, soldan sağa — uclar yan profillərə qaynaqlanır
      if (frm.m) { const x0 = innerS ? a + fa : a; T('Çərçivə orta ' + (k + 1), 'x', W - 2 * x0, W / 2, yt, D / 2, fr); }
      const top1 = k === last;
      // yan örtük: rəfin yan kənarını gizlədən profil — dirəklərin arasında, üstü rəflə eyni səviyyədə
      if (cover) [a - cp.a / 2, W - a + cp.a / 2].forEach((x, i) => T('Yan örtük ' + (k + 1) + (i ? 'B' : 'A'), 'z', D - 2 * b, x, Math.max(0, y + st - cp.b), D / 2, cp));   // döşəmədən aşağı düşmür
      if (inside) shelf(top1 ? 'Üst səth' : 'Rəf', W - 2 * a, D, W / 2, y, D / 2, 0);
      else shelf(top1 ? 'Üst səth' : 'Rəf', W, D, W / 2, y, D / 2, top1 ? 0 : Math.max(a, b) + 1);
    });
    // bərkitmə: arxa və yanlar ayrı-ayrı — bütöv (rəflərin yanından keçir, ona görə bayır üzə qaynaqlanır) və ya hər iki rəf arasında (dirəklərin müstəvisində)
    const gapsOf = per => per ? lv.slice(0, -1).map((y, k) => [y + st, lv[k + 1] - fb]) : [[lv[0] + st, top - fb]];
    const sideX = per => per || inside ? px : [-bt / 2, W + bt / 2];
    if (bpat !== 'none') gapsOf(perB).forEach(([ya, yb], k) => { const hh = yb - ya; if (hh < 60) return;
      if (perB) X('Bərkitmə arxa ' + (k + 1), 'front', W - 2 * a, hh, W / 2, ya, Math.max(2, bm === 'Ø6' ? 3 : pr.b / 4), bpat, k % 2 === 1 && bpat !== 'xcut');
      else X('Bərkitmə arxa', 'front', W - a, hh, W / 2, ya, -bt / 2, bpat, false); });
    if (spat !== 'none') gapsOf(perS).forEach(([ya, yb], k) => { const hh = yb - ya; if (hh < 60) return;
      sideX(perS).forEach((x, i) => X('Bərkitmə yan ' + (i ? 'B' : 'A') + (perS ? ' ' + (k + 1) : ''), 'side', perS || inside ? D - 2 * b : D - b, hh, x, ya, D / 2, spat, perS && k % 2 === 1 && spat !== 'xcut')); });
    // nöqtədən nöqtəyə bərkitmə: üz + haradan (0 = döşəmə, 1.. = rəf) + haraya
    const node = i => i <= 0 ? 0 : lv[Math.min(i, lv.length) - 1] - fb / 2;
    // ua/ub: həmin üzdəki hansı dirək (0 — kiçik x/z tərəfi, 1 — böyük); eyni səviyyə — üfüqi xətt
    (g.cb || []).forEach((q, i) => { if (q.u1 !== undefined) { // istənilən iki nöqtə (dizayner siçanla seçib)
        const w0 = Math.abs(q.u2 - q.u1), h0 = Math.abs(q.y2 - q.y1); if (w0 < 20 && h0 < 20) return;
        const nm = 'Bərkitmə ' + ({ back: 'arxa', front: 'ön', left: 'sol', right: 'sağ' })[q.f] + ' (xüsusi ' + (i + 1) + ')';
        const pat = h0 < 20 ? 'horz' : w0 < 20 ? 'vert' : q.p === 'x' ? 'x' : 'half', lowU = q.y1 <= q.y2 ? q.u1 : q.u2, fl = pat === 'half' && lowU > Math.min(q.u1, q.u2) + 0.5;
        const cu = (q.u1 + q.u2) / 2, W1 = Math.max(20, w0), H1 = Math.max(20, h0), Y1 = h0 < 20 ? Math.max(0, (q.y1 + q.y2) / 2 - 10) : Math.min(q.y1, q.y2);
        if (q.f === 'back' || q.f === 'front') X(nm, 'front', W1, H1, cu, Y1, q.f === 'back' ? -bt / 2 : D + bt / 2, pat, fl, 1);
        else X(nm, 'side', W1, H1, q.f === 'left' ? (inside ? a / 2 : -bt / 2) : (inside ? W - a / 2 : W + bt / 2), Y1, cu, pat, fl, 1);
        return; }
      const y1 = node(q.a), y2 = node(q.b), hz = Math.abs(y2 - y1) < 1, ya = Math.min(y1, y2), hh = Math.abs(y2 - y1);
      if (hz ? q.ua === q.ub : (hh < 60 || (q.p !== 'x' && q.ua === q.ub))) return;
      const nm = 'Bərkitmə ' + ({ back: 'arxa', front: 'ön', left: 'sol', right: 'sağ' })[q.f] + ' (xüsusi ' + (i + 1) + ')';
      const lowU = y1 <= y2 ? q.ua : q.ub, pat = hz ? 'horz' : q.p === 'x' ? 'x' : 'half', fl = lowU === 1, H1 = hz ? 20 : hh, Y1 = hz ? Math.max(0, y1 - 10) : ya;
      if (q.f === 'back' || q.f === 'front') X(nm, 'front', W - a, H1, W / 2, Y1, q.f === 'back' ? -bt / 2 : D + bt / 2, pat, fl, 1);
      else X(nm, 'side', inside ? D - 2 * b : D - b, H1, q.f === 'left' ? (inside ? a / 2 : -bt / 2) : (inside ? W - a / 2 : W + bt / 2), Y1, D / 2, pat, fl, 1); });
    segsGen();
    if (v === 'hanger') { const ry = top - 260; px.forEach((x, i) => T('Asılqan dayağı ' + (i ? 'B' : 'A'), 'z', D - 2 * b, x, ry, D / 2, fr)); T('Asılqan borusu', 'x', W - 2 * a, W / 2, ry, D / 2, fr); }
    if (v === 'cabinet' && lv.length > 2) {
      // dolabın dərinliyi (arxadan qapının üzünə qədər) rəfdən az ola bilər — qapı içəri çəkilir; hündürlüyü = 1-ci aralıq
      // dolab üstdəki rəfə qədər qalxır; yalnız altında dolaba toxunan profil varsa onun altında dayanır (yoxsa qapı ilə rəf arasında boşluq görünür)
      const cd = loftCabDepth(g), innerS = inside && (!(frm.f && frm.b) || cover), hit = (frm.f && cd > D - fa) || (frm.b && fa > b) || ((frm.s || frm.m) && innerS) || (frm.m && cd > D / 2 - fa / 2);
      const yA = lv[0] + st, yB = lv[1] - (hit ? fb : 0), hh = yB - yA, inW = W - 2 * a, t0 = 18, sd2 = cd - b - t0 - 2;
      F({ name: 'Dolab yan A', shape: 'rect', w: sd2, h: hh, orient: 'side', x: a + t0 / 2, y: yA, z: b + sd2 / 2, mat: 'facade' });
      F({ name: 'Dolab yan B', shape: 'rect', w: sd2, h: hh, orient: 'side', x: W - a - t0 / 2, y: yA, z: b + sd2 / 2, mat: 'facade' });
      F({ name: 'Dolab arxası', shape: 'rect', w: inW - 2 * t0, h: hh, orient: 'front', x: W / 2, y: yA, z: b + t0 / 2, mat: 'body', edge: 0 });
      [0, 1].forEach(i => F({ name: 'Dolab qapısı', shape: 'rect', w: inW / 2 - 3, h: hh - 4, orient: 'front', x: a + inW / 4 + i * inW / 2, y: yA + 2, z: cd - t0 / 2, mat: 'facade', hw: 'door', hinge: i ? 'R' : 'L' }));
    }
  } else if (g.t === 'desk') {
    deskPanels(g, F);
  } else if (g.t === 'rec') {
    if (v === 'straight') {
      F({ name: 'Ön panel', shape: 'rect', w: W, h: H, orient: 'front', mat: 'facade', x: W / 2, y: 0, z: D - t / 2 });
      F({ name: 'Piştaxta', shape: 'rect', w: W + 60, h: 320, r: 60, mat: 'facade', x: W / 2, y: H, z: D - 130 });
      F({ name: 'İş masası', shape: 'rect', w: W - 2 * t, h: D - t, x: W / 2, y: 732, z: (D - t) / 2 });
      [t / 2, W - t / 2].forEach((x, i) => F({ name: i ? 'Sağ yan' : 'Sol yan', shape: 'rect', w: D - t, h: H, orient: 'side', x, y: 0, z: (D - t) / 2 }));
    } else {
      const a = 100, R = Math.max(500, W / (2 * Math.sin(rad(a / 2)))), cx = W / 2, cz = -R * Math.cos(rad(a / 2)) + D;
      F({ name: 'Ön əyri panel', shape: 'curve', R2: Math.round(R), ang: a, h: H, mat: 'facade', x: Math.round(cx), y: 0, z: Math.round(cz) });
      F({ name: 'Piştaxta (üst)', shape: 'ring', R1: Math.round(R - 140), R2: Math.round(R + 160), ang: a + 6, mat: 'facade', x: Math.round(cx), y: H, z: Math.round(cz) });
      F({ name: 'İş masası', shape: 'ring', R1: Math.round(Math.max(60, R - D + 50)), R2: Math.round(R - t), ang: a, x: Math.round(cx), y: 732, z: Math.round(cz) });
      [90 - a / 2, 90 + a / 2].forEach((th, i) => { const rr = R - (D - 50) / 2 - t / 2; F({ name: i ? 'Sağ yan dayaq' : 'Sol yan dayaq', shape: 'rect', w: Math.round(D - 50 - t), h: H, orient: 'side', rot: Math.round(90 - th), x: Math.round(cx + rr * Math.cos(rad(th))), y: 0, z: Math.round(cz + rr * Math.sin(rad(th))) }); });
    }
  }
  return P;
}
/* sərbəst modulun hissələri (dəstlər): adının ilk sözü eyni olan panellər — «Tumba», «Penal», «Vitrin», «Reyka» …
   hissəni bütöv böyüdüb-kiçiltmək: yalnız o hissənin panelləri dəyişir, qalan hissələr yerində qalır */
const grpKey = fp => String(fp.name || '').trim().split(/\s+/)[0].replace(/[^\p{L}\p{N}-]/gu, '');
function fpExt(fp, t) {   // panelin tutduğu yer: [x0,x1],[y0,y1],[z0,z1] — qalınlıq (t) daxil
  const P = v => [v, v], h = (t || 18) / 2; if (fp.shape !== 'rect' || +fp.rot) return { x: P(fp.x), y: P(fp.y), z: P(fp.z) };
  if (fp.orient === 'front') return { x: [fp.x - fp.w / 2, fp.x + fp.w / 2], y: [fp.y, fp.y + fp.h], z: [fp.z - h, fp.z + h] };
  if (fp.orient === 'side') return { x: [fp.x - h, fp.x + h], y: [fp.y, fp.y + fp.h], z: [fp.z - fp.w / 2, fp.z + fp.w / 2] };
  return { x: [fp.x - fp.w / 2, fp.x + fp.w / 2], y: [fp.y, fp.y + 2 * h], z: [fp.z - fp.h / 2, fp.z + fp.h / 2] };
}
function fpThick(cab, fp, S) { const id = fp.mat === 'body' ? cab.body : fp.mat === 'facade' ? cab.facade : fp.mat === 'back' ? cab.back : fp.mat; const m = S && S.materials ? S.materials.find(q => q.id === id) : null; return m && m.t > 0 ? m.t : 18; }
function freeGroups(cab, S) {
  const ps = (cab && cab.panels) || [], m = new Map(), ext = fp => fpExt(fp, fpThick(cab, fp, S));
  ps.forEach(fp => { const k = grpKey(fp); if (!k) return; if (!m.has(k)) m.set(k, []); m.get(k).push(fp); });
  const all = ps.map(ext), bx = a => ({ x0: Math.min(...a.map(e => e.x[0])), x1: Math.max(...a.map(e => e.x[1])), y0: Math.min(...a.map(e => e.y[0])), y1: Math.max(...a.map(e => e.y[1])), z0: Math.min(...a.map(e => e.z[0])), z1: Math.max(...a.map(e => e.z[1])) });
  if (!ps.length) return [];
  const B = bx(all), cx = (B.x0 + B.x1) / 2, out = [];
  const E = ps.map(fp => ({ fp, e: ext(fp) }));
  m.forEach((list, key) => { if (list.length < 2 || list.length === ps.length) return; const b = bx(list.map(ext)), W = Math.round(b.x1 - b.x0), H = Math.round(b.y1 - b.y0), D = Math.round(b.z1 - b.z0);
    if (W < 20 && H < 20) return;
    // hansı ucu yerində qalsın: başqa hissəyə bitişik olan ucu (tumba — vitrinə, penal — vitrinə); ikisi də bitişikdirsə — kompozisiyanın ortasına yaxın ucu
    const own = new Set(list), yo = e => Math.min(e.y[1], b.y1) - Math.max(e.y[0], b.y0) > 1, tL = E.some(q => !own.has(q.fp) && yo(q.e) && Math.abs(q.e.x[1] - b.x0) < 3), tR = E.some(q => !own.has(q.fp) && yo(q.e) && Math.abs(q.e.x[0] - b.x1) < 3);
    out.push({ key, n: list.length, ids: list.map(fp => fp.id), box: b, W, H, D, ax: tL && !tR ? 'L' : tR && !tL ? 'R' : (b.x0 + b.x1) / 2 <= cx ? 'R' : 'L' }); });
  return out;
}
// ölçünü hissəyə tətbiq et: kənarlara yaxın (≤ e) nöqtələr ucla birlikdə sürüşür, içəridəkilər mütənasib yayılır
function grpMap(a0, a1, n0, n1, e) {
  const L = a1 - a0, Ln = n1 - n0, ee = Math.min(e, L / 3, Ln / 3);
  return v => v <= a0 + ee ? n0 + (v - a0) : v >= a1 - ee ? n1 - (a1 - v) : n0 + ee + (v - a0 - ee) * ((Ln - 2 * ee) / Math.max(1, L - 2 * ee));
}
function freeGroupResize(cab, key, dim, ax, S) {
  const g = freeGroups(cab, S).find(q => q.key === key); if (!g) return { ok: false, msg: 'Hissə tapılmadı' };
  const b = g.box, ex = (k, r) => dim[k] === undefined || dim[k] === '' || Math.abs(num(dim[k]) - g[k]) < 0.6 ? r : Math.max(60, num(dim[k]));
  g.W = b.x1 - b.x0; g.H = b.y1 - b.y0; g.D = b.z1 - b.z0;
  const W = ex('W', g.W), H = ex('H', g.H), D = ex('D', g.D);
  const a = ax || g.ax, dx = W - g.W, nx0 = a === 'L' ? b.x0 : a === 'R' ? b.x0 - dx : b.x0 - dx / 2;
  const mx = g.W > 1 ? grpMap(b.x0, b.x1, nx0, nx0 + W, 40) : v => v + (nx0 - b.x0), my = g.H > 1 ? grpMap(b.y0, b.y1, b.y0, b.y0 + H, 40) : v => v, mz = g.D > 1 ? grpMap(b.z0, b.z1, b.z0, b.z0 + D, 40) : v => v;
  const ids = new Set(g.ids), kx = g.W > 1 ? W / g.W : 1, ser = new Map();
  // eyni ölçülü, bərabər addımla düzülən qapılar (siyirmələr): hamısı bərabər qalır, aralarındakı boşluq dəyişmir
  { const bk = new Map(); cab.panels.forEach(fp => { if (!ids.has(fp.id) || fp.shape !== 'rect' || +fp.rot || fp.orient === 'flat') return; const k = fp.orient + '|' + Math.round(fp.w) + '|' + Math.round(fp.y) + '|' + Math.round(fp.h) + '|' + Math.round(fp.z); if (!bk.has(k)) bk.set(k, []); bk.get(k).push(fp); });
    bk.forEach(L => { if (L.length < 2) return; L.sort((u, v) => u.x - v.x); const pt = (L[L.length - 1].x - L[0].x) / (L.length - 1), fr = L[0].orient === 'front'; if ((fr && (pt < L[0].w - 0.5 || pt - L[0].w > 12)) || (!fr && L.some(q => q.x - b.x0 < 30 || b.x1 - q.x < 30)) || L.some((q, i) => Math.abs(q.x - L[0].x - i * pt) > 1)) return; L.forEach(q => ser.set(q.id, fr ? pt - q.w : null)); }); }
  cab.panels.forEach(fp => { if (!ids.has(fp.id)) return; if (ser.has(fp.id) && g.W > 1) { const gp = ser.get(fp.id), Y = [fp.y, fp.y + fp.h].map(my); fp.x = Math.round((nx0 + (fp.x - b.x0) * kx) * 10) / 10; fp.y = Y[0]; fp.h = Math.max(20, Y[1] - Y[0]);
      if (gp === null) { const Z = [fp.z - fp.w / 2, fp.z + fp.w / 2].map(mz); fp.z = (Z[0] + Z[1]) / 2; fp.w = Math.max(20, Z[1] - Z[0]); } else { fp.w = Math.max(20, Math.round(((fp.w + gp) * kx - gp) * 10) / 10); fp.z = Math.round(mz(fp.z) * 10) / 10; } return; }
    const t = fpThick(cab, fp, S), e = fpExt(fp, t), X = e.x.map(mx), Y = e.y.map(my), Z = e.z.map(mz), c = A => (A[0] + A[1]) / 2;
    if (fp.shape !== 'rect' || +fp.rot) { fp.x = X[0]; fp.y = Y[0]; fp.z = Z[0]; return; }
    if (fp.orient === 'front') { fp.x = c(X); fp.w = Math.max(20, X[1] - X[0]); fp.y = Y[0]; fp.h = Math.max(20, Y[1] - Y[0]); fp.z = c(Z); }
    else if (fp.orient === 'side') { fp.x = c(X); fp.y = Y[0]; fp.h = Math.max(20, Y[1] - Y[0]); fp.z = c(Z); fp.w = Math.max(20, Z[1] - Z[0]); }
    else { fp.x = c(X); fp.w = Math.max(20, X[1] - X[0]); fp.y = c(Y) - t / 2; fp.z = c(Z); fp.h = Math.max(20, Z[1] - Z[0]); }
    ['x', 'y', 'z', 'w', 'h'].forEach(k => { fp[k] = Math.round(fp[k] * 10) / 10; }); });
  return { ok: true, key, W, H, D };
}
// TV divarı (nümunədən, əl ilə dəyişilməyib): hissənin ölçüsü nümunənin öz parametrinə yazılır — qapılar, LED, reyka düzgün qalır
// ===== Şablonda əl düzəlişləri: ayar dəyişib panellər yenidən qurulanda əl ilə edilənlər qalır =====
// Əsas: c.genBase — panellərin son dəfə qurulduğu ayarlar. Köhnə panellər bu ayarın panelləri ilə müqayisə olunur (ad + sıra):
// əlavə edilən panel qalır, silinən silinir, yeri / ölçüsü dəyişən panel yeni yerinə eyni fərqlə köçür, rəng kimi seçimlər qalır.
const REGEN_NUM = ['x', 'y', 'z', 'w', 'h', 'rot', 'r', 'R1', 'R2', 'ang'], REGEN_SKIP = { id: 1, usr: 1, own: 1 };
function genSync(c) { c.panels = genPanels(c.gen); c.genBase = clone(c.gen); return c; }
function regenKeep(old, baseGen, newGen, S) {
  if (!isObj(baseGen)) return null;
  const nw = genPanels(newGen).map(p => normFreePanel(p, S)), base = genPanels(baseGen).map(p => normFreePanel(p, S)), occ = L => { const n = {}; return L.map(p => { n[p.name] = (n[p.name] || 0) + 1; return p.name + '#' + n[p.name]; }); };
  const oK = occ(old || []), bK = occ(base), nK = occ(nw), bMap = new Map(bK.map((k, i) => [k, base[i]])), oSet = new Set(oK), nMap = new Map(nK.map((k, i) => [k, nw[i]]));
  let edits = 0, lost = 0; const drop = new Set(), added = [];
  bK.forEach(k => { if (!oSet.has(k)) { edits++; if (nMap.has(k)) drop.add(nMap.get(k)); else lost++; } });   // istifadəçi silib
  (old || []).forEach((o, i) => { const k = oK[i], b = bMap.get(k);
    if (o.own || !b) { added.push(clone(o)); edits++; return; }   // istifadəçi əlavə edib
    const fs = new Set(Object.keys(o).concat(Object.keys(b))), d = [...fs].filter(f => !REGEN_SKIP[f] && JSON.stringify(o[f]) !== JSON.stringify(b[f]));
    if (!d.length) return; edits++;
    const q = nMap.get(k); if (!q || drop.has(q)) { lost++; return; }
    d.forEach(f => { if (REGEN_NUM.includes(f) && typeof o[f] === 'number' && typeof b[f] === 'number' && typeof q[f] === 'number') q[f] = Math.round((q[f] + o[f] - b[f]) * 10) / 10;
      else if (o[f] === undefined) delete q[f]; else q[f] = clone(o[f]); });
    if (o.usr) q.usr = clone(o.usr); });
  return { panels: nw.filter(p => !drop.has(p)).concat(added), edits, lost };
}
// ===== Qələm: şablonun ön görünüşündə düzbucaqlı çəkilir, ora qapı / siyirmə / rəf / arakəsmə / qutu / panel qoyulur =====
// Koordinatlar build-in koordinatıdır (öndən görünüş: x soldan, y döşəmədən); panellərə keçəndə b.origin əlavə olunur.
const FREE_ADD = { door: 'Qapı', drawer: 'Siyirmə', shelf: 'Rəf', part: 'Arakəsmə', box: 'Açıq qutu (korpus)', panel: 'Düz panel' };
// boş yer: nöqtənin solunda / sağında ən yaxın şaquli detal, altında / üstündə ən yaxın üfüqi detal (fasad və arxalıqlar sayılmır)
function freeOpening(b, x, y) {
  const ps = b.parts.filter(p => p.box && !p.hidden && p.group !== 'free-f' && p.mat !== 'back' && !p.soft && !p.leg && !p.metal), t = b.t || 18;
  let x0 = 0, x1 = b.W, y0 = 0, y1 = b.H, L = null, R = null, B = null, T = null;
  ps.forEach(p => { const q = p.box, vert = q.sx <= q.sy && q.sx <= q.sz, hor = q.sy <= q.sx && q.sy <= q.sz;
    if (vert && y >= q.y - 1 && y <= q.y + q.sy + 1) { if (q.x + q.sx <= x + 1 && q.x + q.sx >= x0) { x0 = q.x + q.sx; L = p; } if (q.x >= x - 1 && q.x <= x1) { x1 = q.x; R = p; } }
    if (hor && x >= q.x - 1 && x <= q.x + q.sx + 1) { if (q.y + q.sy <= y + 1 && q.y + q.sy >= y0) { y0 = q.y + q.sy; B = p; } if (q.y >= y - 1 && q.y <= y1) { y1 = q.y; T = p; } } });
  // dərinlik yanlara görə (yan yoxdursa — alt / üst panelə görə): üst dolabın yanı tezgahdan dayazdır
  const sides = L || R ? [L, R].filter(Boolean) : [B, T].filter(Boolean), z1 = sides.length ? Math.max(...sides.map(p => p.box.z + p.box.sz)) : b.D;
  let z0 = sides.length ? Math.min(...sides.map(p => p.box.z)) : 0;
  // nöqtənin arxasındakı lövhə (arxalıq, reyka, asma lövhə): yeni detal onun önündən başlayır
  b.parts.forEach(p => { const q = p.box; if (!q || p.hidden || p.group === 'free-f' || p.soft || p.leg) return;
    if (q.sz <= q.sx && q.sz <= q.sy && x >= q.x && x <= q.x + q.sx && y >= q.y && y <= q.y + q.sy && q.z + q.sz > z0 && q.z + q.sz < z1 - 100) z0 = q.z + q.sz; });
  const cover = b.parts.filter(p => p.box && !p.hidden && p.group === 'free-f' && x >= p.box.x - 1 && x <= p.box.x + p.box.sx + 1 && y >= p.box.y - 1 && y <= p.box.y + p.box.sy + 1).map(p => p.key);
  return { x0, x1, y0, y1, z0, z1, d: z1 - z0, t, walls: { L: !!L, R: !!R, B: !!B, T: !!T }, cover };
}
// çəkilən düzbucaqlının kənarları yaxındakı detal kənarlarına yapışır (tol — mm)
function freeSnapRect(b, r, tol) {
  const xs = [0, b.W], ys = [0, b.H];
  b.parts.forEach(p => { if (!p.box || p.hidden || p.mat === 'back') return; xs.push(p.box.x, p.box.x + p.box.sx); ys.push(p.box.y, p.box.y + p.box.sy); });
  const sn = (v, L) => { let best = v, d = tol; L.forEach(u => { const e = Math.abs(u - v); if (e < d) { d = e; best = u; } }); return Math.round(best * 10) / 10; };
  const o = { x0: sn(Math.min(r.x0, r.x1), xs), x1: sn(Math.max(r.x0, r.x1), xs), y0: sn(Math.min(r.y0, r.y1), ys), y1: sn(Math.max(r.y0, r.y1), ys) };
  return o;
}
function freeRectAdd(c0, S, r0, kind, n, opt) {
  if (!isObj(c0) || !isFreeKind(c0.kind)) return { ok: false, msg: 'Bu şkafda qələm işləmir' };
  if (!FREE_ADD[kind]) return { ok: false, msg: 'Nə əlavə ediləcəyi seçilməyib' };
  opt = opt || {}; n = clamp(int(n || 1), 1, kind === 'door' ? 2 : 6);
  const c = clone(c0), b = build(c, S), o = b.origin || { x: 0, y: 0, z: 0 }, t = matById(S, c.body).t || 18, tf = matById(S, c.facade).t || 18;
  const r = { x0: Math.min(r0.x0, r0.x1), x1: Math.max(r0.x0, r0.x1), y0: Math.min(r0.y0, r0.y1), y1: Math.max(r0.y0, r0.y1) }, w = r.x1 - r.x0, h = r.y1 - r.y0;
  if (w < 60 || h < 60) return { ok: false, msg: 'Düzbucaqlı çox kiçikdir — ən azı 60 × 60 mm çəkin' };
  const cx = (r.x0 + r.x1) / 2, cy = (r.y0 + r.y1) / 2, op = freeOpening(b, cx, cy);
  // dərinlik: boş yerin yanlarına görə; yan yoxdursa — şkafın dərinliyi
  const zb = op.d >= 100 ? op.z0 : 0, zf = op.d >= 100 ? op.z1 : b.D, d = zf - zb;
  const tag = FREE_ADD[kind], nm0 = tag + ' (çəkilmiş)', same = c.panels.filter(p => p.name.indexOf(nm0) === 0).length, P = [];
  const F = (q, bx) => P.push(fpanel(Object.assign(q, { x: Math.round((q.x + o.x) * 10) / 10, y: Math.round((q.y + o.y) * 10) / 10, z: Math.round((q.z + o.z) * 10) / 10, own: 1 })));
  const nm = k => nm0 + ' ' + (same + k);
  const inside = (x0, x1) => ({ x0: Math.max(x0, op.x0), x1: Math.min(x1, op.x1) });
  if (kind === 'door') {   // fasad: çəkilən yeri örtür, 3 mm ara; şkafın önündə
    const dw = w / n;
    for (let k = 0; k < n; k++) F({ name: nm(k + 1), shape: 'rect', orient: 'front', mat: 'facade', fac: true, hw: 'door', hinge: n > 1 ? (k ? 'R' : 'L') : (opt.hinge === 'R' ? 'R' : cx > b.W / 2 ? 'R' : 'L'),
      w: Math.round(dw - 3), h: Math.round(h - 3), x: r.x0 + k * dw + dw / 2, y: r.y0 + 1.5, z: zf + tf / 2 }, null);
  } else if (kind === 'drawer') {   // siyirmələr: fasad + qutu (yanlar, ön, arxa, dib) boş yerin içində
    const iw = inside(r.x0, r.x1), bw0 = iw.x1 - iw.x0;
    if (bw0 < 150) return { ok: false, msg: 'Siyirmə üçün yer dardır — boş yerin eni ' + fmt(Math.round(bw0)) + ' mm' };
    if (op.y0 > r.y0 + 30 || op.y1 < r.y1 - 30) return { ok: false, msg: 'Düzbucaqlı rəfin üstündən keçir — siyirməni bir boş yerin içində çəkin və ya əvvəlcə rəfi silin' };
    if (d < 250) return { ok: false, msg: 'Siyirmə üçün dərinlik azdır (' + fmt(Math.round(d)) + ' mm)' };
    const sl = Math.max(250, Math.min(550, Math.floor((d - 30) / 50) * 50)), dh = h / n, bw = bw0 - 26;
    for (let k = 0; k < n; k++) { const a0 = r.y0 + k * dh, a1 = a0 + dh, N = nm(n - k), bh = clamp(Math.round((dh - 60) / 10) * 10, 50, 250), by = Math.round(Math.max(a0 + 20, op.y0 + 12)), bx = (iw.x0 + iw.x1) / 2, z0 = zf - sl;
      F({ name: N, shape: 'rect', orient: 'front', mat: 'facade', fac: true, hw: 'drawer', sl, w: Math.round(w - 3), h: Math.round(dh - 3), x: cx, y: a0 + 1.5, z: zf + tf / 2 });
      [bx - bw / 2 + t / 2, bx + bw / 2 - t / 2].forEach(xx => F({ name: N + ': qutu yanı', shape: 'rect', orient: 'side', w: sl, h: bh, x: xx, y: by, z: z0 + sl / 2, edge: 0.4 }));
      F({ name: N + ': qutu önü', shape: 'rect', orient: 'front', w: Math.round(bw - 2 * t), h: bh, x: bx, y: by, z: zf - t / 2, edge: 0.4 });
      F({ name: N + ': qutu arxası', shape: 'rect', orient: 'front', w: Math.round(bw - 2 * t), h: bh, x: bx, y: by, z: z0 + t / 2, edge: 0.4 });
      F({ name: N + ': qutu dibi', shape: 'rect', orient: 'flat', mat: 'back', w: Math.round(bw - 2), h: sl - 2, x: bx, y: by - 4, z: z0 + sl / 2, edge: 0 }); }
  } else if (kind === 'shelf') {   // rəflər: boş yerin bütün enində, çəkilən hündürlükdə bərabər
    const iw = inside(r.x0, r.x1), sw = iw.x1 - iw.x0 - 2;
    if (sw < 60) return { ok: false, msg: 'Rəf üçün yer dardır' };
    for (let k = 1; k <= n; k++) F({ name: nm(k), shape: 'rect', orient: 'flat', w: Math.round(sw), h: Math.round(Math.max(60, d - 20)), x: (iw.x0 + iw.x1) / 2, y: Math.round(r.y0 + k * (h - t) / (n + 1)), z: zb + Math.max(60, d - 20) / 2, edge: 2 });
  } else if (kind === 'part') {   // arakəsmələr: boş yerin bütün hündürlüyündə, çəkilən endə bərabər
    const y0 = Math.max(r.y0, op.y0), y1 = Math.min(r.y1, op.y1);
    for (let k = 1; k <= n; k++) F({ name: nm(k), shape: 'rect', orient: 'side', w: Math.round(Math.max(60, d)), h: Math.round(y1 - y0), x: r.x0 + k * w / (n + 1), y: y0, z: zb + Math.max(60, d) / 2, edge: 2 });
  } else if (kind === 'box') {   // açıq qutu: iki yan, alt, üst, arxa — sonra içinə qapı, rəf çəkmək olar
    const dd = clamp(int(opt.d || (op.d >= 100 ? d : b.D)), 100, 1200);
    [r.x0 + t / 2, r.x1 - t / 2].forEach((x, k) => F({ name: nm(1) + (k ? ' sağ yan' : ' sol yan'), shape: 'rect', orient: 'side', w: dd, h: Math.round(h), x, y: r.y0, z: zb + dd / 2 }));
    F({ name: nm(1) + ' altı', shape: 'rect', orient: 'flat', w: Math.round(w - 2 * t), h: dd, x: cx, y: r.y0, z: zb + dd / 2 });
    F({ name: nm(1) + ' üstü', shape: 'rect', orient: 'flat', w: Math.round(w - 2 * t), h: dd, x: cx, y: r.y1 - t, z: zb + dd / 2 });
    F({ name: nm(1) + ' arxası', shape: 'rect', orient: 'front', mat: 'back', w: Math.round(w - 2), h: Math.round(h - 2), x: cx, y: r.y0 + 1, z: zb - 2, edge: 0 });
  } else F({ name: nm(1), shape: 'rect', orient: 'front', w: Math.round(w), h: Math.round(h), x: cx, y: r.y0, z: zf + t / 2, edge: 2 });   // düz panel (planka, dekor)
  // köhnə fasadlar: düzbucaqlının içində qalan qapı / siyirmə əvəz olunur, yarısı içəridə olan qəbul olunmur
  const rm = new Set(), ov = (q, a) => Math.max(0, Math.min(q.x + q.sx, a.x1) - Math.max(q.x, a.x0)) * Math.max(0, Math.min(q.y + q.sy, a.y1) - Math.max(q.y, a.y0));
  let replaced = 0;
  if (kind === 'door' || kind === 'drawer' || kind === 'panel') {
    const bad = []; b.parts.filter(p => p.box && !p.hidden && p.group === 'free-f' && p.fp && p.free && p.free.plane === 'xy').forEach(p => { const a = ov(p.box, r), A = p.box.sx * p.box.sy;
      if (a > A * 0.6) { const fp0 = c.panels.find(q => q.id === p.fp); if (fp0) { rm.add(fp0.id); replaced++; c.panels.forEach(q => { if (q.name.indexOf(fp0.name + ':') === 0) rm.add(q.id); }); } }
      else if (a > 100 && Math.min(p.box.x + p.box.sx, r.x1) - Math.max(p.box.x, r.x0) > 5 && Math.min(p.box.y + p.box.sy, r.y1) - Math.max(p.box.y, r.y0) > 5) bad.push(p.name); });
    if (bad.length) return { ok: false, msg: 'Düzbucaqlı «' + bad[0] + '» fasadının bir hissəsini örtür — bütün fasadı örtün (əvəz olunur) və ya yanında çəkin' }; }
  c.panels = c.panels.filter(q => !rm.has(q.id)).concat(P);
  // yeni detallar mövcud detallara girməməlidir
  { const b2 = build(normCabinet(c, S), S), ids = new Set(P.map(q => q.id)), A = b2.parts.filter(p => p.box && !p.hidden && !p.soft && !p.leg && !p.metal);
    const hit = []; A.filter(p => ids.has(p.fp)).forEach(p => A.forEach(q => { if (ids.has(q.fp) || hit.length) return; const u = p.box, v = q.box;
      if (Math.min(u.x + u.sx, v.x + v.sx) - Math.max(u.x, v.x) > 1 && Math.min(u.y + u.sy, v.y + v.sy) - Math.max(u.y, v.y) > 1 && Math.min(u.z + u.sz, v.z + v.sz) - Math.max(u.z, v.z) > 1) hit.push(q.name); }));
    if (hit.length) return { ok: false, msg: FREE_ADD[kind] + ' «' + hit[0] + '» detalına dəyir — başqa yerdə və ya kiçik çəkin' }; }
  const lbl = { door: n > 1 ? n + ' qapı' : 'Qapı', drawer: n > 1 ? n + ' siyirmə' : 'Siyirmə', shelf: n > 1 ? n + ' rəf' : 'Rəf', part: n > 1 ? n + ' arakəsmə' : 'Arakəsmə', box: 'Açıq qutu', panel: 'Panel' }[kind];
  return { ok: true, cab: normCabinet(c, S), added: P.map(p => p.id), replaced, msg: lbl + ' əlavə olundu (' + fmt(Math.round(w)) + ' × ' + fmt(Math.round(h)) + ' mm)' + (replaced ? ', köhnə ' + replaced + ' fasad götürüldü' : '') };
}
function tvGroupParam(g, key, f, v, ax) {
  if (!g || g.t !== 'tv' || g.v !== 'media' || g.edited) return null;
  const inner = g.side === 'L' ? 'R' : 'L', outer = inner === 'L' ? 'R' : 'L';   // vitrin/penal tərəfi: daxili (TV-yə yaxın) uc sabit
  const o = {};
  if (key === 'Tumba') { if (f === 'W' && ax === outer) o.tl = v; else if (f === 'H') o.th = v; else if (f === 'D') o.D = v; else return null; }
  else if ((key === 'Penal' || key === 'Vitrin') && f === 'W' && ax === inner) { const k = key === 'Penal' ? 'cw' : 'vw'; o[k] = v; o.W = g.W + (v - g[k]); }
  else if (key === 'Reyka' && f === 'W' && ax === outer) { o.sw = v; o.W = g.W + (v - g.sw); }
  else return null;
  return o;
}
function freeTpl(kind) { const c = freeTpl0(kind); if (c.gen) c.genBase = clone(c.gen); return c; }
function freeTpl0(kind) {
  const base = { W: 1000, H: 800, D: 600, top: 'between', bottom: 'between', plinth: { type: 'none', h: 0 }, backType: 'none', doors: { type: 'none', count: 0 }, drawerType: 'internal', antresol: 0, sections: [sec({ shelves: 0 })] };
  const P = [];
  const gt = { tvstand: 'tv', tvWall: 'tv', tvSym: 'tv', slatWall: 'slat', table: 'table', reception: 'rec', loft: 'loft' }[kind] || (LOFT_KIND[kind] ? 'loft' : DESK_KIND[kind] ? 'desk' : HALL_KIND[kind] ? 'hall' : VAN_KIND[kind] ? 'van' : TRU_KIND[kind] ? 'tru' : LAU_KIND[kind] ? 'lau' : BED_KIND[kind] ? 'bed' : WIC_KIND[kind] ? 'wic' : SHOP_KIND[kind] ? 'shop' : null);
  if (gt === 'van') { const v0 = VAN_KIND[kind], gen = Object.assign({ t: 'van', v: v0 }, GEN.van.def, clone(GEN.van.vdef[v0])), T0 = VAN_TPL[v0] || VAN_TPL.float, G0 = vanGeo(Object.assign({}, gen, vanNorm(gen, null, v0)));
    return Object.assign(base, { facade: T0[0], body: T0[1], handle: clone(T0[2]) }, { W: gen.W, H: Math.round(G0.TH), D: gen.D, gen, panels: genPanels(gen) }); }
  if (gt === 'tru') { const v0 = TRU_KIND[kind], gen = Object.assign({ t: 'tru', v: v0 }, GEN.tru.def, clone(GEN.tru.vdef[v0])), T0 = TRU_TPL[v0] || TRU_TPL.classic;
    return Object.assign(base, { facade: T0[0], body: T0[1], handle: clone(T0[2]) }, { W: gen.W, H: gen.TH, D: gen.D, gen, panels: genPanels(gen) }); }
  if (gt === 'shop') { const v0 = SHOP_KIND[kind], gen = Object.assign({ t: 'shop', v: v0 }, GEN.shop.def, clone(GEN.shop.vdef[v0])), T0 = SHOP_TPL[v0] || SHOP_TPL.clothes, n0 = shopNorm(gen, null, v0);
    return Object.assign(base, { facade: T0[0], body: T0[1], handle: clone(T0[2]) }, { W: n0.RW, H: n0.H, D: n0.RD, gen, panels: genPanels(gen) }); }
  if (gt === 'wic') { const v0 = WIC_KIND[kind], gen = Object.assign({ t: 'wic', v: v0 }, GEN.wic.def, clone(GEN.wic.vdef[v0])), T0 = WIC_TPL[v0] || WIC_TPL.uClassic, n0 = wicNorm(gen, null, v0);
    return Object.assign(base, { facade: T0[0], body: T0[1], handle: clone(T0[2]) }, { W: n0.RW, H: n0.H, D: n0.RD, gen, panels: genPanels(gen) }); }
  if (gt === 'lau') { const v0 = LAU_KIND[kind], gen = Object.assign({ t: 'lau', v: v0 }, GEN.lau.def, clone(GEN.lau.vdef[v0])), T0 = LAU_TPL[v0] || LAU_TPL.sideL, n0 = lauNorm(gen, null, v0);
    return Object.assign(base, { facade: T0[0], body: T0[1], handle: clone(T0[2]) }, { W: n0.W, H: n0.H, D: n0.D, gen, panels: genPanels(gen) }); }
  if (gt === 'bed') { const v0 = BED_KIND[kind], gen = Object.assign({ t: 'bed', v: v0 }, GEN.bed.def, clone(GEN.bed.vdef[v0])), T0 = BED_TPL[v0] || BED_TPL.classic, G0 = bedGeo(bedNorm(gen, null, v0));
    return Object.assign(base, { facade: T0[0], body: T0[1], handle: clone(T0[2]) }, { W: G0.W, H: G0.H, D: G0.D, gen, panels: genPanels(gen) }); }
  if (gt === 'hall') { const v0 = HALL_KIND[kind], gen = Object.assign({ t: 'hall', v: v0 }, GEN.hall.def, GEN.hall.vdef[v0]); gen.cols = clone(gen.cols); gen.dr = clone(gen.dr);
    return Object.assign(base, clone(HALL_TPL[v0]), { W: gen.W, H: gen.H, D: gen.D, gen, panels: genPanels(gen) }); }
  if (gt) { const v0 = kind === 'tvWall' ? 'media' : kind === 'tvSym' ? 'sym' : LOFT_KIND[kind] || DESK_KIND[kind] || Object.keys(GEN[gt].v)[0]; const gen = Object.assign({ t: gt, v: v0 }, GEN[gt].def, (GEN[gt].vdef || {})[v0] || {}); return Object.assign(base, gt === 'loft' || gt === 'desk' ? { facade: 'ldsp-sonoma' } : {}, kind === 'tvWall' ? { facade: 'ldsp-cream', body: 'ldsp-white', handle: { id: 'push' } } : kind === 'tvSym' ? { facade: 'ldsp-white', body: 'ldsp-white', handle: { id: 'bar-128', fin: 'gold' } } : kind === 'slatWall' ? { facade: 'ldsp-artisan', body: 'ldsp-black' } : kind === 'deskMetHyb' || kind === 'deskMetHyb2' ? { facade: 'ldsp-grey', body: 'ldsp-grey', handle: { id: 'knob-30', fin: 'black' } } : {}, { gen, panels: genPanels(gen) }); }
  if (kind === 'round') {
    P.push(fpanel({ name: 'Üst', shape: 'circle', w: 800, h: 800, x: 400, y: 432, z: 400, edge: 2 }));
    P.push(fpanel({ name: 'Alt rəf (dayaqlar üçün xaç yarıq)', shape: 'circle', w: 700, h: 700, x: 400, y: 80, z: 400 }));
    P.push(fpanel({ name: 'Dayaq 1 (üstdən yarıyadək yarıq 18)', shape: 'rect', w: 600, h: 432, orient: 'front', x: 400, y: 0, z: 400 }));
    P.push(fpanel({ name: 'Dayaq 2 (altdan yarıyadək yarıq 18)', shape: 'rect', w: 600, h: 432, orient: 'side', x: 400, y: 0, z: 400 }));
  } else {
    P.push(fpanel({ name: 'Panel 1', shape: 'rect', w: 1000, h: 500, x: 500, y: 700, z: 250 }));
  }
  return Object.assign(base, { panels: P });
}
function normFreePanel(p, S) {
  const o = Object.assign(fpanel(), isObj(p) ? p : {});
  if (!FREE_SHAPES[o.shape]) o.shape = 'rect';
  if (!FREE_ORIENT[o.orient]) o.orient = 'flat';
  o.name = String(o.name || 'Panel').slice(0, 40);
  o.w = clamp(num(o.w, 600), 20, 6000); o.h = clamp(num(o.h, 400), 20, 6000);
  if (o.shape === 'circle') o.h = o.w;
  o.r = clamp(num(o.r), 0, Math.min(o.w, o.h) / 2);
  o.R2 = clamp(num(o.R2, 900), 60, 6000); o.R1 = clamp(num(o.R1, 600), 0, o.R2 - 20); o.ang = clamp(num(o.ang, 90), 5, 300);
  if (!(o.mat === 'body' || o.mat === 'facade' || o.mat === 'back' || (S && S.materials.some(m => m.id === o.mat)))) o.mat = 'body';
  // furnitura işarəsi: siyirmə fasadı (rels + tutacaq) və ya qapı (petlə + tutacaq); metal üçün ayaq sayı və şurup
  if (o.hw === 'drawer' || o.hw === 'door') { o.sl = clamp(int(o.sl || 450), 100, 800); if (o.hw === 'door') o.hinge = o.hinge === 'R' ? 'R' : 'L'; } else { delete o.hw; delete o.sl; }
  if (!o.hw || !['top', 'center', 'bottom'].includes(o.hp)) delete o.hp;   // tutacağın yeri (yoxdursa — avto)
  // qapının növü: şüşə / alüminium profil + şüşə; açılış: yuxarı (qaldırıcı) və ya aşağı (qapaq dayağı)
  if (o.hw === 'door' && o.shape === 'rect' && o.orient === 'front') {
    if (!['glass', 'alu'].includes(o.dst)) delete o.dst; if (!['up', 'down'].includes(o.op)) delete o.op;
    if (o.dst) { o.gl = GLASS_IDS.includes(o.gl) ? o.gl : (o.dst === 'glass' ? 'clear' : 'frosted'); if (o.dst === 'alu') { o.pfc = PROF_COLORS.some(q => q[0] === o.pfc) ? o.pfc : 'silver'; o.pfw = +o.pfw === 45 ? 45 : 20; } else { delete o.pfc; delete o.pfw; } delete o.cnc; }
    else { delete o.gl; delete o.pfc; delete o.pfw; }
    normGlaze(o.dst ? {} : o, o);
  } else { delete o.dst; delete o.op; delete o.gl; delete o.pfc; delete o.pfw; normGlaze({}, o); }
  if (o.feet !== undefined) o.feet = clamp(int(o.feet), 0, 8);
  o.scr = clamp(int(o.scr || 0), 0, 50); if (!o.scr) delete o.scr;
  ['x', 'y', 'z'].forEach(k => { o[k] = clamp(num(o[k]), -5000, 12000); });
  o.rot = clamp(num(o.rot), -360, 360);
  o.edge = +o.edge === -1 ? -1 : (+o.edge === 0 || EDGE_TH.includes(+o.edge)) ? +o.edge : -1;
  if (o.shape === 'ring' || o.shape === 'curve' || o.shape === 'leg' || o.shape === 'tube') o.orient = 'flat';
  if (o.shape === 'soft') { o.orient = 'front'; o.sk = SOFT_K[o.sk] ? o.sk : 'pouf'; o.sd = clamp(num(o.sd, o.sk === 'panel' ? 40 : o.sk === 'cushion' ? 60 : 400), 10, 1500);
    o.ft = FAB_BY[o.ft] ? o.ft : 'velur'; o.fc = /^#[0-9a-f]{6}$/i.test(o.fc || '') ? o.fc.toLowerCase() : '#8b8f94'; o.edge = 0; o.mat = 'body'; delete o.hw; delete o.cnc; delete o.fac; }
  else { delete o.sk; delete o.sd; delete o.ft; delete o.fc; }
  o.leg = LEG_BY[o.leg] ? o.leg : 'taper'; o.fin = LEG_FIN[o.fin] ? o.fin : (o.shape === 'tube' || o.shape === 'brace' ? 'black' : LEG_BY[o.leg].fin);
  if (o.shape === 'tube' || o.shape === 'brace') { o.prof = METAL_BY[o.prof] ? o.prof : (o.shape === 'brace' ? '20x4' : '25x25'); o.ws = isTubeM(METAL_BY[o.prof]) && parseFloat(o.ws) > 0 ? metalWall(o.prof, o.ws) : 0; o.axis = ['x', 'y', 'z'].includes(o.axis) ? o.axis : 'y'; o.w = clamp(o.w, 20, 6000); }
  if (o.shape === 'brace' && o.orient === 'flat') o.orient = 'front';
  o.pat = (BRACE_PAT[o.pat] && o.pat !== 'none') || GEN_PAT.includes(o.pat) ? o.pat : 'x'; o.nb = clamp(int(o.nb || 1), 1, 12); o.flip = !!o.flip;
  o.tk = ['front', 'perim'].includes(o.tk) && o.shape === 'rect' && o.orient === 'flat' ? o.tk : 'none';
  o.cn = clamp(num(o.cn), 0, 80);
  // fasad (qapı / siyirmə üzü) işarəsi və CNC «xonça» naxışı — yalnız öndən baxan düz panel
  if (o.fac) o.fac = true; else delete o.fac;
  if (o.rp !== 'round' || o.shape !== 'rect' || o.orient !== 'front') delete o.rp;   // yarımdairə reyka (önü yumru)
  if (typeof o.note === 'string' && o.note) o.note = o.note.slice(0, 120); else delete o.note;   // kəsim siyahısında qeyd (məs. sifon üçün U-kəsik)
  // daş üstlük (mərmər / keramoqranit / kvars): qalınlıq, rəng, deşiklər (çanaq, kran), 45° bort
  if (o.shape === 'stone') { o.stk = VAN_TOP[o.stk] ? o.stk : 'marble'; o.stc = VAN_STONE[o.stc] ? o.stc : 'carrara'; o.st = clamp(num(o.st, VAN_TOP[o.stk].t), 6, 80);
    o.holes = Array.isArray(o.holes) ? o.holes.filter(isObj).slice(0, 8).map(q => ({ x: clamp(num(q.x), -3000, 3000), z: clamp(num(q.z), -1000, 1000), w: clamp(num(q.w, 50), 20, 1200), d: clamp(num(q.d, 50), 20, 1200), s: ['rect', 'oval', 'round'].includes(q.s) ? q.s : 'round' })) : [];
    o.miter = clamp(num(o.miter), 0, 20); if (!['L', 'R'].includes(o.half)) delete o.half; o.edge = 0; o.mat = 'body'; delete o.hw; delete o.cnc; delete o.fac; }
  else { delete o.stk; delete o.stc; delete o.st; delete o.holes; delete o.miter; delete o.half; }
  if (o.shape === 'basin') { o.orient = 'flat'; o.bt = VAN_BT[o.bt] ? o.bt : 'vessel'; o.bs = VAN_BS[o.bs] ? o.bs : 'oval'; o.bc = VAN_BC[o.bc] ? o.bc : 'white';
    o.bcol = /^#[0-9a-f]{6}$/i.test(o.bcol || '') ? o.bcol.toLowerCase() : (VAN_BC[o.bc][1] || '#f6f6f3'); o.bh = clamp(num(o.bh, 140), 40, 400); o.edge = 0; o.mat = 'body'; delete o.hw; delete o.cnc; delete o.fac; }
  else { delete o.bt; delete o.bs; delete o.bc; delete o.bcol; delete o.bh; }
  if (isObj(o.cnc) && o.shape === 'rect' && o.orient === 'front') o.cnc = { p: CNC_IDS.includes(o.cnc.p) ? o.cnc.p : 'classic', f: clamp(num(o.cnc.f), 0, 300), gold: !!o.cnc.gold }; else delete o.cnc;
  o.id = typeof o.id === 'string' && o.id ? o.id.slice(0, 40) : uid();
  return o;
}
// Panelin müstəvidəki konturu: u — en, v — dərinlik/hündürlük; düzbucaqlı, dairə, oval, yarımoval — mərkəzə görə; qövs və əyri — dairənin mərkəzinə görə
function freeOutline(p, t) {
  const pts = [], w = p.w / 2, h = p.h / 2, rad = d => d * Math.PI / 180;
  if (p.shape === 'circle' || p.shape === 'oval') { const N = 72; for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2; pts.push([w * Math.cos(a), (p.shape === 'circle' ? w : h) * Math.sin(a)]); } }
  else if (p.shape === 'dshape') { const N = 48; pts.push([-w, -h]); for (let i = 0; i <= N; i++) { const a = Math.PI - i / N * Math.PI; pts.push([w * Math.cos(a), -h + 2 * h * Math.sin(a)]); } }
  else if (p.shape === 'ring' || p.shape === 'curve') {
    const R2 = p.R2, R1 = p.shape === 'curve' ? Math.max(1, R2 - t) : p.R1, a0 = rad(90 - p.ang / 2), a1 = rad(90 + p.ang / 2), N = Math.max(12, Math.round(p.ang / 3));
    for (let i = 0; i <= N; i++) { const a = a0 + (a1 - a0) * i / N; pts.push([R2 * Math.cos(a), R2 * Math.sin(a)]); }
    for (let i = N; i >= 0; i--) { const a = a0 + (a1 - a0) * i / N; pts.push([R1 * Math.cos(a), R1 * Math.sin(a)]); }
  } else {
    const r = Math.min(p.r, w, h), cn = Math.min(p.cn || 0, w / 2, h / 2);
    // dörd küncündə dirək üçün kvadrat kəsik
    if (cn > 0.5) return [[-w + cn, -h], [w - cn, -h], [w - cn, -h + cn], [w, -h + cn], [w, h - cn], [w - cn, h - cn], [w - cn, h], [-w + cn, h], [-w + cn, h - cn], [-w, h - cn], [-w, -h + cn], [-w + cn, -h + cn]];
    if (r < 0.5) return [[-w, -h], [w, -h], [w, h], [-w, h]];
    const N = 10, c = [[w - r, -h + r, -90], [w - r, h - r, 0], [-w + r, h - r, 90], [-w + r, -h + r, 180]];
    c.forEach(([cx, cy, a0]) => { for (let i = 0; i <= N; i++) { const a = rad(a0 + 90 * i / N); pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } });
  }
  return pts;
}
const polyLen = (pts, closed) => { let s = 0; for (let i = 1; i < pts.length; i++) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (closed && pts.length > 2) s += Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]); return s; };
// müstəvi nöqtəsini (u, v, d — qalınlıq istiqaməti) şkafın koordinatına
function freeXf(F) {
  const cs = Math.cos(F.rot), sn = Math.sin(F.rot);
  return (u, v, d) => {
    let x, y, z;
    if (F.plane === 'xz') { x = u; y = d; z = v; } else if (F.plane === 'xy') { x = u; y = v; z = d; } else { x = d; y = v; z = u; }
    return [F.c.x + x * cs + z * sn, F.c.y + y, F.c.z - x * sn + z * cs];
  };
}
// daş üstlüyün forması: düzbucaqlı (yumru künclü / kapsul) və ya bir ucu yarımdairə
function vanStoneOutline(fp) {
  if (!fp.half || fp.orient !== 'flat') return freeOutline({ shape: 'rect', w: fp.w, h: fp.h, r: fp.r || 0 });
  const w = fp.w / 2, h = fp.h / 2, R = h, pts = [], N = 24;
  if (fp.half === 'R') { pts.push([-w, -h]); for (let i = 0; i <= N; i++) { const a = -Math.PI / 2 + Math.PI * i / N; pts.push([w - R + R * Math.cos(a), R * Math.sin(a)]); } pts.push([-w, h]); }
  else { for (let i = 0; i <= N; i++) { const a = Math.PI / 2 + Math.PI * i / N; pts.push([-w + R + R * Math.cos(a), R * Math.sin(a)]); } pts.push([w, -h], [w, h]); }
  return pts;
}
// Laminat (qalın) arxa divar sərbəst / nümunə şkaflarında: istəyə görə arxadan üstə vurulmur, yanların, altın və üstün ARASINA oturur;
// içindəki rəf və arakəsmələr arxa qalınlığı qədər qısalır. Ümumi ölçü dəyişmir. Yanlar tapılmasa — arxa olduğu kimi qalır.
function backInsetFree(cab, S, bodyM, facM, backM) {
  const list = cab.panels || [];
  if (cab.backIn === false || !list.length) return list;
  const tOf = fp => (fp.mat === 'body' ? bodyM : fp.mat === 'facade' ? facM : fp.mat === 'back' ? backM : matById(S, fp.mat)).t;
  const plain = fp => fp.shape === 'rect' && !(+fp.rot) && !fp.hw && (!fp.tk || fp.tk === 'none');
  const out = list.map(fp => fp);
  const ov = (a0, a1, b0, b1) => Math.max(0, Math.min(a1, b1) - Math.max(a0, b0));
  list.forEach((bp, bi) => {
    if (!(bp.orient === 'front' && plain(bp) && (bp.mat === 'back' || /arxası/i.test(bp.name)))) return;
    const tb = tOf(bp); if (tb < 8) return;
    const bx0 = bp.x - bp.w / 2, bx1 = bp.x + bp.w / 2, by0 = bp.y, by1 = bp.y + bp.h;
    const sides = list.filter(s => s !== bp && s.orient === 'side' && plain(s) && ov(s.y, s.y + s.h, by0, by1) > 0.5 * bp.h);
    const near = (s, e) => { const ts = tOf(s); return s.x + ts / 2 >= e - 25 && s.x - ts / 2 <= e + 25; };
    const Ls = sides.filter(s => near(s, bx0)).sort((p, q) => q.x - p.x)[0], Rs = sides.filter(s => near(s, bx1)).sort((p, q) => p.x - q.x)[0];
    if (!Ls || !Rs || Ls === Rs) return;
    const ix0 = Ls.x + tOf(Ls) / 2, ix1 = Rs.x - tOf(Rs) / 2, zr = Math.max(Ls.z - Ls.w / 2, Rs.z - Rs.w / 2);
    if (ix1 - ix0 < 60 || bp.z > zr + 15) return;
    if (bp.w <= ix1 - ix0 + 1 && bp.z - tb / 2 >= zr - 0.5) return;   // artıq içəridədir
    const hz = list.filter(h => h !== bp && h.orient === 'flat' && plain(h) && ov(h.x - h.w / 2, h.x + h.w / 2, ix0, ix1) > 0.5 * (ix1 - ix0));
    const bot = hz.filter(h => Math.abs(h.y - by0) <= 30).sort((p, q) => q.y - p.y)[0], top = hz.filter(h => Math.abs(h.y + tOf(h) - by1) <= 30 || Math.abs(h.y - by1) <= 30).sort((p, q) => p.y - q.y)[0];
    const iy0 = bot ? bot.y + tOf(bot) : by0, iy1 = top ? top.y : by1;
    if (iy1 - iy0 < 60) return;
    out[bi] = Object.assign({}, bp, { w: r05(ix1 - ix0 - 1), h: r05(iy1 - iy0 - 1), x: (ix0 + ix1) / 2, y: iy0 + 0.5, z: zr + tb / 2, note: 'Laminat arxa — yanların, alt və üstün arasına oturur, konfirmatla bərkidilir' });
    const zf = zr + tb;
    list.forEach((p, i) => {
      if (p === bp || p === Ls || p === Rs || p === bot || p === top || !plain(p) || p.mat === 'back') return;
      if (p.orient === 'flat' && p.y > iy0 - 1 && p.y < iy1 && p.x > ix0 && p.x < ix1) {
        const r = p.z - p.h / 2, f = p.z + p.h / 2; if (r < zf && f - zf > 50) out[i] = Object.assign({}, out[i], { h: r05(f - zf), z: (f + zf) / 2 });
      } else if (p.orient === 'side' && p.x > ix0 && p.x < ix1 && ov(p.y, p.y + p.h, iy0, iy1) > 0) {
        const r = p.z - p.w / 2, f = p.z + p.w / 2; if (r < zf && f - zf > 50) out[i] = Object.assign({}, out[i], { w: r05(f - zf), z: (f + zf) / 2 });
      }
    });
  });
  return out;
}
function buildFree(cab, S) {
  const warn = [], W1 = m => { if (!warn.includes(m)) warn.push(m); };
  const bodyM = matById(S, cab.body), facM = matById(S, cab.facade), backM = matById(S, cab.back);
  const parts = [], hw = { handleList: {}, pushOpen: 0, cncArea: 0, plinthClips: 0, hingesGlass: 0, hingesAlu: 0, hinges: 0, hingeKinds: { full: 0, half: 0, inset: 0 }, slides: {}, handles: 0, legs: 0, rodLen: 0, rods: 0, supports: 0, confirmat: 0, backScrews: 0, kupeDoors: 0, kupeRail: 0 };
  const rad = d => d * Math.PI / 180;
  const legsPos = [], strips = [];
  backInsetFree(cab, S, bodyM, facM, backM).forEach(fp => {
    if (fp.shape === 'soft') {   // parça: önü fp.w × fp.h, dərinliyi fp.sd; x — mərkəz, y — alt, z — mərkəz
      const w = fp.w, h = fp.h, d = fp.sd, loop = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
      const F = { loop, plane: 'xy', depth: d, c: { x: fp.x, y: fp.y + h / 2, z: fp.z }, rot: rad(fp.rot) };
      const area = 2 * (w * h + w * d + h * d) / 1e6 * (fp.sk === 'panel' ? 0.6 : 1) * 1.3, sq = w * h / 1e6;   // panel: arxası parçasız
      parts.push({ key: 'fp:' + fp.id, fp: fp.id, name: fp.name, soft: { k: fp.sk, t: fp.ft, c: fp.fc, w, h, d, area: Math.round(area * 100) / 100 }, noCut: true, mat: 'body', L: r05(Math.max(w, h)), Wd: r05(Math.min(w, h)), edges: [0, 0, 0, 0], free: F, group: 'free',
        box: { x: fp.x - w / 2, y: fp.y, z: fp.z - d / 2, sx: w, sy: h, sz: d } });
      const S2 = hw.soft || (hw.soft = { fab: {}, pouf: 0, cush: 0, panelM2: 0 }), fk = fp.ft + '|' + fp.fc;
      S2.fab[fk] = Math.round(((S2.fab[fk] || 0) + area) * 100) / 100;
      if (fp.sk === 'pouf') S2.pouf++; else if (fp.sk === 'cushion') S2.cush++; else S2.panelM2 = Math.round((S2.panelM2 + sq) * 100) / 100;
      if (fp.sk === 'pouf' && (h < 300 || h > 550)) W1(fp.name + ': oturacaq hündürlüyü ' + fmt(h) + ' mm — rahat oturmaq üçün 420–480 mm');
      return;
    }
    if (fp.shape === 'leg') {
      const d = Math.min(fp.w, 200), N = 24, loop = []; for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2; loop.push([d / 2 * Math.cos(a), d / 2 * Math.sin(a)]); }
      const F = { loop, plane: 'xz', depth: fp.h, c: { x: fp.x, y: fp.y + fp.h / 2, z: fp.z }, rot: rad(fp.rot) };
      parts.push({ key: 'fp:' + fp.id, fp: fp.id, name: fp.name, leg: { style: fp.leg, fin: fp.fin, h: fp.h, d }, noCut: true, mat: 'body', L: fp.h, Wd: d, edges: [0, 0, 0, 0], free: F, group: 'free',
        box: { x: fp.x - d / 2, y: fp.y, z: fp.z - d / 2, sx: d, sy: fp.h, sz: d } });
      legsPos.push({ fp: fp.id, style: fp.leg, fin: fp.fin, h: fp.h });
      return;
    }
    if (fp.shape === 'stone' || fp.shape === 'basin') {
      const V2 = hw.van || (hw.van = { top: {}, cut: 0, miter: 0, basin: {} }), bxOf = F => { const xf = freeXf(F), P3 = []; F.loop.forEach(([u, v]) => { P3.push(xf(u, v, -F.depth / 2), xf(u, v, F.depth / 2)); });
        const mn = [0, 1, 2].map(i => Math.min(...P3.map(q => q[i]))), mx = [0, 1, 2].map(i => Math.max(...P3.map(q => q[i]))); return { x: mn[0], y: mn[1], z: mn[2], sx: mx[0] - mn[0], sy: mx[1] - mn[1], sz: mx[2] - mn[2] }; };
      if (fp.shape === 'basin') {   // çanaq: w — en, h — dərinlik (z), bh — hündürlük; y — altı
        const w = fp.w, d = fp.h, h = fp.bh, loop = fp.bs === 'oval' || fp.bs === 'round' ? freeOutline({ shape: 'oval', w, h: d }) : freeOutline({ shape: 'rect', w, h: d, r: Math.min(40, w / 4, d / 4) });
        const F = { loop, plane: 'xz', depth: h, c: { x: fp.x, y: fp.y + h / 2, z: fp.z }, rot: 0 };
        parts.push({ key: 'fp:' + fp.id, fp: fp.id, name: fp.name, basin: { bt: fp.bt, bs: fp.bs, bc: fp.bc, col: fp.bcol, w, d, h }, noCut: true, mat: 'body', L: r05(w), Wd: r05(d), edges: [0, 0, 0, 0], free: F, group: 'van', box: bxOf(F) });
        V2.basin[fp.bt] = (V2.basin[fp.bt] || 0) + 1;
        return;
      }
      const st = fp.st, plane = fp.orient === 'front' ? 'xy' : fp.orient === 'side' ? 'zy' : 'xz', loop = vanStoneOutline(fp);
      const F = { loop, plane, depth: st, c: { x: fp.x, y: fp.y + (plane === 'xz' ? st / 2 : fp.h / 2), z: fp.z }, rot: 0 };
      if (plane === 'xz' && fp.holes.length) F.holes = fp.holes.map(q => (q.s === 'rect' ? freeOutline({ shape: 'rect', w: q.w, h: q.d, r: Math.min(30, q.w / 4, q.d / 4) }) : freeOutline({ shape: 'oval', w: q.w, h: q.d })).map(([u, v]) => [u + q.x, v + q.z]));
      const S0 = VAN_STONE[fp.stc] || VAN_STONE.carrara, area = Math.round(fp.w * fp.h / 1e4) / 100;
      parts.push({ key: 'fp:' + fp.id, fp: fp.id, name: fp.name, stone: { k: fp.stk, c: fp.stc, col: S0[1], vein: S0[2], t: st, area }, noCut: true, mat: 'body', L: r05(fp.w), Wd: r05(fp.h), edges: [0, 0, 0, 0], free: F, group: 'stone', box: bxOf(F),
        ops: { note: VAN_TOP[fp.stk].name + ' ' + fmt(st) + ' mm, ' + S0[0] + (fp.holes.length ? '; ' + fp.holes.length + ' deşik' : '') + (fp.miter ? '; ön və yan kənar 45° birləşmə (bort)' : '') } });
      V2.top[fp.stk] = Math.round(((V2.top[fp.stk] || 0) + area) * 100) / 100; V2.cut += fp.holes.length; V2.miter = Math.round((V2.miter + fp.miter) * 100) / 100;
      if (fp.w > 3000 || (fp.stk === 'marble' && fp.w > 2700)) W1(fp.name + ': ' + fmt(fp.w) + ' mm — daş lövhəyə sığmır, birləşmə (tikiş) olacaq');
      return;
    }
    if (fp.shape === 'tube' || fp.shape === 'brace') {
      const pr = METAL_BY[fp.prof] || METAL[0], L = fp.w, a = pr.a, bb = pr.b;
      let F, box;
      if (fp.shape === 'brace') {
        // X bərkitmə: w × h düzbucaqlının iki diaqonalı (zolaq), öndən (xy) və ya yandan (zy) müstəvidə
        const hh = fp.h, plane = fp.orient === 'side' ? 'zy' : 'xy';
        F = { loop: [[-L / 2, -hh / 2], [L / 2, -hh / 2], [L / 2, hh / 2], [-L / 2, hh / 2]], plane, depth: a, c: { x: fp.x, y: fp.y + hh / 2, z: fp.z }, rot: rad(fp.rot), brace: true };
      } else if (fp.axis === 'y') F = { loop: [[-a / 2, -L / 2], [a / 2, -L / 2], [a / 2, L / 2], [-a / 2, L / 2]], plane: 'xy', depth: bb, c: { x: fp.x, y: fp.y + L / 2, z: fp.z }, rot: rad(fp.rot) };
      else if (fp.axis === 'x') F = { loop: [[-L / 2, -bb / 2], [L / 2, -bb / 2], [L / 2, bb / 2], [-L / 2, bb / 2]], plane: 'xy', depth: a, c: { x: fp.x, y: fp.y + bb / 2, z: fp.z }, rot: rad(fp.rot) };
      else F = { loop: [[-L / 2, -bb / 2], [L / 2, -bb / 2], [L / 2, bb / 2], [-L / 2, bb / 2]], plane: 'zy', depth: a, c: { x: fp.x, y: fp.y + bb / 2, z: fp.z }, rot: rad(fp.rot) };
      const xf = freeXf(F), P3 = []; F.loop.forEach(([u, v]) => { P3.push(xf(u, v, -F.depth / 2), xf(u, v, F.depth / 2)); });
      const mn = [0, 1, 2].map(i => Math.min(...P3.map(q => q[i]))), mx = [0, 1, 2].map(i => Math.max(...P3.map(q => q[i])));
      const bars = fp.shape === 'brace' ? braceBars(fp.pat, L, fp.h, fp.nb, fp.flip) : null;
      if (bars) F.bars = bars;
      const blen = bars ? bars.reduce((s2, q) => s2 + Math.hypot(q[2] - q[0], q[3] - q[1]), 0) : 0;
      if (fp.scr) hw.metalScrews = (hw.metalScrews || 0) + fp.scr;
      parts.push({ key: 'fp:' + fp.id, fp: fp.id, name: fp.name, noCut: true, mat: 'body', L: r05(bars ? blen : L), Wd: bb, edges: [0, 0, 0, 0], free: F, group: 'metal',
        metal: BENT_PAT[fp.pat] && bars ? { prof: pr.id, ws: isTubeM(pr) ? metalWall(pr.id, fp.ws) : 0, len: r05(blen), qty: 1, segs: [[r05(blen), 1]], fin: fp.fin, axis: fp.axis, brace: true, pat: fp.pat, bent: true, floor: fp.pat === 'cap' ? 2 : 0 } : { prof: pr.id, ws: isTubeM(pr) ? metalWall(pr.id, fp.ws) : 0, len: bars ? Math.hypot(bars[0][2] - bars[0][0], bars[0][3] - bars[0][1]) : L, qty: bars ? bars.length : 1, segs: bars ? barSegs(bars) : null, fin: fp.fin, axis: fp.axis, brace: !!bars, pat: fp.pat, floor: Number.isFinite(fp.feet) ? fp.feet : (fp.shape === 'tube' && fp.axis === 'y' && fp.y <= 1 ? 1 : 0) },
        box: { x: mn[0], y: mn[1], z: mn[2], sx: mx[0] - mn[0], sy: mx[1] - mn[1], sz: mx[2] - mn[2] } });
      return;
    }
    const M = fp.mat === 'body' ? bodyM : fp.mat === 'facade' ? facM : fp.mat === 'back' ? backM : matById(S, fp.mat), t = M.t;
    const loop = freeOutline(fp, t), curve = fp.shape === 'curve', ring = fp.shape === 'ring';
    const plane = curve || ring || fp.orient === 'flat' ? 'xz' : fp.orient === 'front' ? 'xy' : 'zy';
    const thick = fp.tk && fp.tk !== 'none';
    const depth = curve ? fp.h : thick ? 2 * t : t;
    const vert = plane !== 'xz';
    const c = { x: fp.x, y: fp.y + (vert ? fp.h / 2 : depth / 2), z: fp.z };
    const F = { loop, plane, depth, c, rot: rad(fp.rot), curve };
    const xf = freeXf(F), P3 = [];
    loop.forEach(([u, v]) => { P3.push(xf(u, v, -depth / 2), xf(u, v, depth / 2)); });
    const mn = [0, 1, 2].map(i => Math.min(...P3.map(q => q[i]))), mx = [0, 1, 2].map(i => Math.max(...P3.map(q => q[i])));
    let L, Wd;
    const us = loop.map(q => q[0]), vs = loop.map(q => q[1]);
    if (curve) { L = (fp.R2 - t / 2) * rad(fp.ang); Wd = fp.h; }
    else { L = Math.max(...us) - Math.min(...us); Wd = Math.max(...vs) - Math.min(...vs); }
    // düzbucaqlı panel: uzunluq (U) — uzun tərəf; damarlı lövhədə damar uzun tərəf boyunca gedir (yan, reyka, hündür qapı — şaquli)
    if (fp.shape === 'rect' && !(fp.r > 0) && !(fp.cn > 0) && Wd > L) { const q = L; L = Wd; Wd = q; }
    const eth = fp.edge === -1 ? S.edge.front : fp.edge;
    const clen = curve ? 2 * L : polyLen(loop, true);
    const kind = { rect: fp.r > 0 ? 'yumru künclü R' + fmt(fp.r) : '', circle: 'dairə Ø' + fmt(fp.w), oval: 'oval ' + fmt(fp.w) + '×' + fmt(fp.h), dshape: 'yarımoval ' + fmt(fp.w) + '×' + fmt(fp.h),
      ring: 'qövs R' + fmt(fp.R1) + '–R' + fmt(fp.R2) + ', ' + fmt(fp.ang) + '°', curve: 'əyilən panel R' + fmt(fp.R2) + ', ' + fmt(fp.ang) + '° — flex material / əymə' }[fp.shape];
    const ops = {};
    if (kind) ops.shape = { name: kind, cnc: fp.shape !== 'rect' && fp.shape !== 'curve' };
    if (fp.shape === 'rect' && fp.cn > 0) ops.shape = { name: '4 küncdə ' + fmt(fp.cn) + '×' + fmt(fp.cn) + ' kəsik (metal dirək üçün)', cnc: false };
    // qalınlaşdırma: altdan kənarlara eyni materialdan zolaq yapışdırılır — görünən qalınlıq 2t, kromka enli
    const wide = thick ? Math.round(2 * t + 4) : 0, sw = Math.max(30, Math.min(S.thickW || 80, Math.floor(Wd / 3))), cn = fp.cn || 0;
    let clenT = clen;
    if (thick) {
      ops.thick = { t: 2 * t, mode: fp.tk, sw };
      if (fp.tk === 'front') clenT = L - 2 * cn; // yalnız ön kənar qalın görünür, digər kənarlar adi kromka
      const mk = (nm, len) => strips.push({ key: 'fp:' + fp.id + ':tk' + strips.length, stripOf: fp.id, hidden: true, name: nm, mat: fp.mat === 'facade' ? 'facade' : 'body', matId: fp.mat !== 'body' && fp.mat !== 'facade' ? fp.mat : undefined, L: r05(len), Wd: sw, edges: [0, 0, 0, 0] });
      mk('Qalınlaşdırma zolağı (ön)', L - 2 * cn);
      if (fp.tk === 'perim') { mk('Qalınlaşdırma zolağı (arxa)', L - 2 * cn); if (Wd - 2 * sw >= 40) { mk('Qalınlaşdırma zolağı (yan)', Wd - 2 * sw); mk('Qalınlaşdırma zolağı (yan)', Wd - 2 * sw); } }
    }
    if (eth) ops.contour = { th: eth, len: r05(thick && fp.tk === 'front' ? clenT : clen), wide: thick ? wide : 0 };
    if (eth && thick && fp.tk === 'front') ops.contour2 = { th: eth, len: r05(clen - clenT) };
    if (fp.note) ops.note = fp.note;
    if (/gizli kronşteyn/i.test((fp.note || '') + ' ' + fp.name)) hw.hidBrk = (hw.hidBrk || 0) + (L > 1000 ? 3 : 2);   // gizli rəf kronşteyni: hər rəfə 2, uzun rəfə 3
    if (fp.rp === 'round') ops.note = 'Ön üz yarımdairə frezlənir (R ' + fmt(Math.min(fp.w / 2, 18)) + ' mm), uzununa ' + fmt(r05(L)) + ' mm';
    const part = { key: 'fp:' + fp.id, fp: fp.id, name: fp.name, ...(fp.rp ? { rp: fp.rp } : {}), mat: fp.mat === 'facade' ? 'facade' : fp.mat === 'back' ? 'back' : 'body', L: r05(L), Wd: r05(Wd), edges: [0, 0, 0, 0], contour: eth ? { th: eth, len: thick && fp.tk === 'front' ? clenT : clen, wide: thick ? wide : 0 } : null, contour2: eth && thick && fp.tk === 'front' ? { th: eth, len: clen - clenT } : null,
      box: { x: mn[0], y: mn[1], z: mn[2], sx: mx[0] - mn[0], sy: mx[1] - mn[1], sz: mx[2] - mn[2] }, free: F, group: fp.mat === 'facade' || fp.fac || fp.hw ? 'free-f' : 'free' };
    if (fp.mat !== 'body' && fp.mat !== 'facade' && fp.mat !== 'back') part.matId = fp.mat;
    // CNC «xonça» naxışı: kənar məsafə 0 = parametrlərdəki standart; kiçik fasadda kiçilir
    if (fp.cnc && fp.shape === 'rect' && fp.orient === 'front') { const c = fp.cnc, lines = CNC_LINES.includes(c.p), fit = (Math.min(part.box.sx, part.box.sy) - 80) / 2;
      let f = c.f > 0 ? c.f : (lines ? 0 : S.frameW);
      if (!lines && f > fit) { f = Math.max(0, Math.floor(fit)); if (f >= 15) W1(fp.name + ': CNC naxışı fasada sığmır — kənar məsafə ' + fmt(f) + ' mm-ə endirildi'); }
      if (!lines && f < 15) W1(fp.name + ': fasad CNC naxışı üçün çox kiçikdir');
      else { ops.cnc = { p: c.p, name: CNC_NAME[c.p], f, s: cncStepOf(c.p, c.s, S), gold: c.gold || undefined }; hw.cncArea = (hw.cncArea || 0) + part.box.sx * part.box.sy / 1e6; if (c.gold) hw.patinaArea = (hw.patinaArea || 0) + part.box.sx * part.box.sy / 1e6; } }
    // siyirmə / qapı furniturası: rels (dərinliyə görə), petlə, tutacaq — adi şkaflardakı kimi hesaba düşür
    if (fp.hw) {
      part.fhw = fp.hw; if (fp.hw === 'door') part.hinge = fp.hinge; if (fp.hw === 'drawer') part.fsl = fp.sl; if (fp.op) part.fop = fp.op;
      if (fp.hw === 'drawer') { const sk = 'Y' + fp.sl; hw.slides[sk] = (hw.slides[sk] || 0) + 1; hw.boxConf = (hw.boxConf || 0) + 8; }
      else { const nH = fp.op === 'down' || fp.op === 'up' ? 2 : fp.h <= 900 ? 2 : fp.h <= 1600 ? 3 : fp.h <= 2000 ? 4 : 5, pos = Array.from({ length: nH }, (_, i) => r05(100 + i * ((fp.op ? fp.w : fp.h) - 200) / (nH - 1)));
        if (fp.op === 'up') { hw.kacc = hw.kacc || {}; hw.kacc.liftHK = (hw.kacc.liftHK || 0) + 1; part.lift = true; if (fp.h > 900) W1(fp.name + ': yuxarı açılan qapı ' + fmt(fp.h) + ' mm hündürdür — qaldırıcı mexanizm adətən 900 mm-ə qədərdir'); }
        else {
          if (fp.op === 'down') { hw.kacc = hw.kacc || {}; hw.kacc.flap = (hw.kacc.flap || 0) + 1; if (fp.h > 700) W1(fp.name + ': aşağı açılan qapı ' + fmt(fp.h) + ' mm hündürdür — qapaq dayağı adətən 600–700 mm-ə qədərdir'); }
          if (fp.dst === 'glass') hw.hingesGlass = (hw.hingesGlass || 0) + nH; else if (fp.dst === 'alu') hw.hingesAlu = (hw.hingesAlu || 0) + nH; else { hw.hinges += nH; hw.hingeKinds.full += nH; }
          ops.hinges = { side: fp.op === 'down' ? 'B' : fp.hinge, pos, edge: S.hingeEdge || 22, d: 35 }; }
        if (fp.dst) { const pf = fp.dst === 'alu' ? { c: fp.pfc || 'silver', w: fp.pfw === 45 ? 45 : 20 } : null, ded = pf ? (pf.w === 45 ? S.aluDeduct + 50 : S.aluDeduct) : 0, dw = fp.w, dh = fp.h;
          part.noCut = true; part.style = fp.dst; part.glass = fp.gl; if (pf) part.prof = pf; delete part.contour; delete part.contour2; delete ops.contour; delete ops.contour2;
          part.order = { kind: fp.dst, glass: fp.gl, w: dw, h: dh, gw: r05(dw - ded), gh: r05(dh - ded), prof: pf ? 2 * (dw + dh) / 1000 : 0, pc: pf ? pf.c : undefined, pw: pf ? pf.w : undefined }; }
        else if (fp.gz && fp.hw === 'door') doorGlaze(part, fp, fp.w, fp.h, hw, ops, W1); }
      const hd = normHandle(cab.handle, cab.handle); if (fp.hp && !hd.none) hd.pos = fp.hp;
      const hk = fp.hw === 'door' && fp.op === 'up' ? 'lift' : fp.hw === 'door' && fp.op === 'down' ? 'flap' : fp.hw, hopen = fp.hw === 'door' ? (fp.hinge === 'L' ? 'R' : 'L') : 'C';
      if (!hd.none) { let pl = placeHandle(hd, hk, (fp.rot ? fp.w : part.box.sx), part.box.sy, hopen, (cab.elev || 0) + part.box.y, cab);
        // uzun tutacaq kiçik fasada (antresol, siyirmə) sığmırsa — eyni növün sığan ən böyük ölçüsü
        if (pl && pl.fits === false) { const M0 = HANDLE_BY[hd.id]; HANDLES.filter(h => h.t === M0.t && h.len < M0.len).sort((a2, b2) => b2.len - a2.len).some(h => { const p2 = placeHandle(Object.assign({}, hd, { id: h.id }), hk, (fp.rot ? fp.w : part.box.sx), part.box.sy, hopen, (cab.elev || 0) + part.box.y, cab); if (p2 && p2.fits) { pl = p2; hd.id = h.id; return true; } return false; }); }
        if (pl) { part.handle = pl; hw.handles++;
          if (pl.none) { hw.pushOpen++; ops.handle = { name: pl.m.name, none: true }; }
          else { const k = hd.id + '|' + hd.fin + (hd.fin === 'custom' ? hd.col : ''), e = hw.handleList[k] || (hw.handleList[k] = { id: hd.id, fin: hd.fin, col: hd.col, q: 0 }); e.q++;
            ops.handle = { name: pl.m.name, fin: (FIN_BY[hd.fin] || {}).name, holes: pl.holes.map(([u, v]) => [r05(u), r05(v)]), edge: pl.m.edge, full: pl.m.full, inset: pl.m.t === 'inset', len: pl.len, th: pl.m.th, pos: pl.pos, u: r05(pl.u) };
            if (!pl.fits) W1(fp.name + ': «' + pl.m.name + '» tutacağı fasaddan uzundur — kiçik ölçü seçin'); } } }
      if (Object.keys(ops).length) part.ops = ops;
    }
    if (fp.scr) hw.metalScrews = (hw.metalScrews || 0) + fp.scr;
    if (Object.keys(ops).length) part.ops = ops;
    // düzbucaqlı korpus paneli: kromka tərəf-tərəf hesablanır (gizli kənarlara vurulmur) — aşağıda, bütün panellər qurulandan sonra
    if (eth && fp.shape === 'rect' && !(fp.r > 0) && !(cn > 0) && !thick && !curve && !part.noCut && fp.mat !== 'facade' && !fp.fac && !fp.hw && fp.ek !== 'all') part.eAuto = { th: eth, t, top: DRAWER_BOX_RE.test(fp.name) };
    if (curve && t > 10) W1(fp.name + ': ' + fmt(t) + ' mm panel əyilmir — flex MDF / əyilən fanera, ya da kerf (yarıq) kəsimi lazımdır');
    if (fp.y < 0) W1(fp.name + ': döşəmədən aşağıdadır');
    hw.confirmat += vert || curve ? 4 : 0;
    parts.push(part);
  });
  if (!parts.length) W1('Hələ panel yoxdur — «Panellər» bölməsindən əlavə edin');
  // metal rəf: rəfin əyilməsi və borunun aşırımı
  if (cab.gen && cab.gen.t === 'loft') {
    const g = cab.gen, pr = METAL_BY[g.prof] || METAL[0], st = facM.t, kC = g.v === 'tetris' ? Math.max(2, Math.round(g.W / 600)) : g.v === 'honey' ? Math.max(2, Math.round(g.W / 540)) : ['stepcab', 'slatstep'].includes(g.v) ? 2 : 1, span = Math.round(g.W / kC - pr.a);
    if (g.v === 'book' && span > (st >= 25 ? 1100 : 900)) W1('Kitab rəfi: rəflər yalnız yanlardan söykənir — ' + fmt(span) + ' mm aşırımda ' + fmt(st) + ' mm rəf əyilə bilər; ön/arxa çərçivə əlavə edin və ya eni azaldın');
    if (span > (pr.b >= 40 ? 2000 : pr.b >= 30 ? 1500 : 1200)) W1('Metal ' + pr.id + ' çərçivə ' + fmt(span) + ' mm aşırımda yük altında əyilə bilər — daha qalın profil seçin (40×20 və ya 40×40)');
    if (g.H > 1600 && g.D < 300 && g.v !== 'wall') W1('Hündür və dayaz stelaj aşa bilər — divara bərkidin (anker/bucaq)');
    if (g.v !== 'wall' && (g.cb || []).length && !g.edited) { const nL = (cab.panels || []).filter(q => /^(Rəf|Üst səth)$/.test(q.name)).length, cl = i => Math.min(i, nL), ok1 = q => cl(q.a) !== cl(q.b) ? (q.p === 'x' || q.ua !== q.ub) : q.ua !== q.ub, want = g.cb.filter(ok1).length, got = (cab.panels || []).filter(q => /xüsusi/.test(q.name)).length;
      if (g.cb.some(q => !ok1(q))) W1('Nöqtədən nöqtəyə bərkitmədə iki nöqtə eyni yerdə və ya eyni dirəkdədir — həmin bərkitmə qurulmadı');
      if (got < want) W1((want - got) + ' xüsusi bərkitmə çox qısadır (60 mm-dən az) — qurulmadı; daha uzaq nöqtə seçin'); }
    if (g.cover && g.sfit !== 'notch') { const st2 = g.tk && g.tk !== 'none' ? 36 : facM.t; if (![METAL_BY[g.fprof], METAL_BY[g.prof]].concat(METAL).some(m => m && !m.rod && !m.strip && m.b >= st2)) W1('Yan örtük profili rəfdən nazikdir — rəfin kənarı tam gizlənmir'); }
    { const fr0 = loftFrame(g), inside0 = g.sfit !== 'notch';
      if (g.fix === 'direct' && g.v !== 'wall') { W1('Ucuz variant: rəflər profilsiz, birbaşa 4 dirəyə şurupla bərkidilir (hər küncdə 2 şurup) — ağır yük üçün deyil' + (span > 800 ? ', ' + fmt(span) + ' mm aşırımda rəf əyilə bilər' : ''));
        if ((g.bpat || 'none') === 'none' && (g.spat || 'none') === 'none' && !(g.cb || []).length) W1('Profilsiz stelaj yırğalana bilər — arxaya və ya yanlara bərkitmə (X, katanka) qoyun və ya divara bərkidin'); }
      else if (g.v !== 'wall' && !fr0.f && !fr0.b && !fr0.m && !fr0.s && !(inside0 && g.cover)) W1('Rəfin altında heç bir profil yoxdur və yan kənar da metalla örtülməyib — rəf heç nəyə bərkidilməyib');
      if (g.v !== 'wall' && !fr0.f && !fr0.b && !fr0.m && !fr0.s && inside0 && g.cover) W1('Rəf yalnız yan kənarlardakı metala şurupla bərkidilir — ' + fmt(span) + ' mm aşırımda ağır yük qoyulmasın');
      if (g.cover && inside0 && METAL_BY[g.cprof] && METAL_BY[g.cprof].b < (g.tk && g.tk !== 'none' ? 36 : facM.t)) W1('Yan örtük profili (' + g.cprof + ') rəfdən nazikdir — rəfin kənarı tam gizlənmir; ' + (g.tk && g.tk !== 'none' ? '36 mm rəf üçün 40×40 və ya 60×30' : '18 mm rəf üçün 20×20') + ' seçin'); }
    if ((loftFrame(g).s && !loftFrame(g).f && !loftFrame(g).b) && g.v !== 'wall' && span > 800) W1('Rəfin altında ön/arxa profil yoxdur — ' + fmt(span) + ' mm enində rəf yalnız yanlardan söykənir; 700–800 mm-dən enlidə ağır yük qoyulmasın və ya çərçivə əlavə edin');
    if (g.gmode === 'custom' && !LOFT_FIXED.includes(g.v) && g.v !== 'wall' && loftLevels(g, g.tk && g.tk !== 'none' ? 36 : 18, (METAL_BY[g.fprof] || pr).b).squeezed) W1('Fərdi aralıqlar hündürlüyə sığmır — hər biri kiçildildi; aralıqları azaldın və ya hündürlüyü artırın');
    if (st !== 18) W1('Rəf materialı ' + fmt(st) + ' mm-dir — nümunə 18 mm üçün qurulub, hündürlükləri yoxlayın');
    const nS = (cab.panels || []).filter(q => /^(Rəf|Üst səth)$/.test(q.name)).length;
    if (!g.edited && !['hanger', 'hall', 'tetris', 'honey', 'stepcab', 'slatstep'].includes(g.v) && nS && nS < g.n) W1('Bu hündürlüyə ən çox ' + nS + ' rəf sığır (rəflər arası ən azı 80 mm boşluq) — ' + g.n + ' əvəzinə ' + nS + ' qoyuldu');
  }
  // reyka: say, uzunluq, ara — sexdə kəsim üçün
  if (cab.gen && (cab.gen.t === 'slat' || (cab.gen.t === 'tv' && cab.gen.v === 'media' && cab.gen.slat)) && !cab.gen.edited) {
    const g = cab.gen, sw = g.t === 'slat' ? g.W : tvMediaZones(g).sw, L = slatLayout(g, sw), H = slatSpan(g, g.H).len;
    W1('Reyka: ' + L.n + ' əd. × ' + fmt(L.rw) + ' mm, uzunluğu ' + fmt(H) + ' mm (cəmi ' + dec1(L.n * H / 1000) + ' m); aralar ' + dec1(L.gap) + ' mm' + (L.edge > 0.5 ? ', kənarlarda ' + dec1(L.edge) + ' mm' : ''));
    if (H > 2800) W1('Reyka ' + fmt(H) + ' mm-dir — laminat lövhə 2800 mm-dir; MDF / masiv reyka və ya birləşmə lazımdır');
    if (L.gap > 3 * L.rw) W1('Reykalar arası boşluq reykadan çox enlidir — görünüş seyrək olacaq');
  }
  if (cab.gen && cab.gen.t === 'hall') { const I = hallInfo(cab.gen), K = hw.kacc = hw.kacc || {};
    if (I.rod > 0) { hw.rodLen += I.rod; hw.rods += cab.gen.cols.filter(c => c.k === 'wd' && c.in === 'rod').length; }
    if (I.hooks) K.hook = (K.hook || 0) + I.hooks;
    hallDeco(cab.gen).filter(d => d.t === 'mirror').forEach((d, j) => strips.push({ key: 'hall:mir' + j, hidden: true, noCut: true, name: d.name, mat: 'body', L: d.h, Wd: d.w, edges: [0, 0, 0, 0], order: { kind: 'glass', loose: true, glass: 'mirror', w: d.w, h: d.h, gw: d.w, gh: d.h, prof: 0 } }));
    if (I.led > 0) { hw.acc = hw.acc || {}; hw.acc.led = (hw.acc.led || 0) + I.led; K.psu = (K.psu || 0) + Math.max(1, Math.ceil(I.led / 5)); }
    if (!cab.gen.edited) { W1('Hündür dolab yuxarıdan divara bərkidilməlidir');
      cab.gen.cols.forEach((c, i) => { if (c.k === 'wd' && c.w / c.n > 600) W1((i + 1) + '-ci dolab: qapı eni ' + fmt(c.w / c.n) + ' mm — 600 mm-dən enli qapı ağır olur, qapı sayını artırın');
        if (c.k === 'nic' && c.w > 1200) W1((i + 1) + '-ci niş ' + fmt(c.w) + ' mm enlidir — oturacaq və rəflər əyilə bilər, ortadan dayaq qoyun'); });
      if (cab.gen.H > 2800 && cab.gen.cols.some(c => c.k === 'nic' && c.back === 'slat')) W1('Reyka ' + fmt(cab.gen.H) + ' mm-dən uzundur — laminat lövhə 2800 mm-dir'); } }
  if (cab.gen && cab.gen.t === 'van') { const g = Object.assign({}, cab.gen, vanNorm(cab.gen, null, cab.gen.v)), G = vanGeo(g), dcs = vanDeco(cab.gen);
    dcs.filter(d => d.t === 'mirror').forEach((d, j) => strips.push({ key: 'van:mir' + j, hidden: true, noCut: true, name: d.name, mat: 'body', L: d.h, Wd: d.w, edges: [0, 0, 0, 0], order: { kind: 'glass', loose: true, glass: 'mirror', w: d.w, h: d.h, gw: d.w, gh: d.h, prof: 0 } }));
    const led = dcs.reduce((a, d) => a + (d.t === 'led' ? (d.x1 - d.x0) / 1000 : d.t === 'mirror' && d.led ? (d.sh === 'round' ? Math.PI * d.w : 2 * (d.w + d.h)) / 1000 : 0), 0);
    if (led > 0) { hw.acc = hw.acc || {}; hw.acc.led = Math.round(((hw.acc.led || 0) + led) * 10) / 10; hw.kacc = hw.kacc || {}; hw.kacc.psu = (hw.kacc.psu || 0) + Math.max(1, Math.ceil(led / 5)); }
    if (!cab.gen.edited) {
      if (G.TH < 780 || G.TH > 930) W1('Üstlüyün hündürlüyü ' + fmt(G.TH) + ' mm — rahat hündürlük 800–900 mm');
      if (g.mt === 'wall' || g.fr === 'none') W1('Asma tumba divara ankerlə (montaj relsi və ya gizli kronşteyn) bərkidilir — divar dolu olmalıdır');
      if (g.bt !== 'vessel' && g.fr !== 'none' && G.dc < 400) W1('Tumbanın dərinliyi ' + fmt(G.dc) + ' mm — alttan / inteqrə çanaq üçün dar; çanaq kiçildildi, dərinliyi artırın');
      if (g.mt === 'legs' && G.TH - g.H - g.tt < 100) W1('Ayaq çox qısadır — altını təmizləmək üçün ən azı 100 mm');
      W1('Kran, sifon və su boruları ayrıca seçilir — üstlükdə deşiklər çanaq və kranın ölçüsünə görə yerində yoxlanır'); } }
  if (cab.gen && cab.gen.t === 'shop') { const g = Object.assign({}, cab.gen, shopNorm(cab.gen, null, cab.gen.v)), G = shopGeo(g), dcs = shopDeco(cab.gen), A2 = hw.acc = hw.acc || {}, K = hw.kacc = hw.kacc || {};
    dcs.filter(d => d.t === 'rod').forEach(d => { hw.rodLen += d.L / 1000; hw.rods += 1; });
    const nh = dcs.filter(d => d.t === 'hook').length; if (nh) K.hook = (K.hook || 0) + nh;
    const led = dcs.reduce((a, d) => a + (d.t === 'led' ? d.L / 1000 : 0), 0); if (led > 0) { A2.led = Math.round(((A2.led || 0) + led) * 10) / 10; K.psu = (K.psu || 0) + Math.max(1, Math.ceil(led / 5)); }
    dcs.filter(d => d.t === 'mirror').forEach((d, j) => strips.push({ key: 'shop:mir' + j, hidden: true, noCut: true, name: d.name, mat: 'body', L: d.h, Wd: d.w, edges: [0, 0, 0, 0], order: { kind: 'glass', loose: true, glass: 'mirror', w: d.w, h: d.h, gw: d.w, gh: d.h, prof: 0 } }));
    dcs.filter(d => d.t === 'vbox').forEach((d, j) => [['üstü', d.w, d.d], ['önü', d.w, d.h], ['arxası (sürüşən 2 hissə)', d.w, d.h], ['yanı', d.d, d.h], ['yanı', d.d, d.h]].forEach(([nm, a, b2], q) =>
      strips.push({ key: 'shop:vb' + j + '-' + q, hidden: true, noCut: true, name: d.name + ': şüşə ' + nm, mat: 'body', L: a, Wd: b2, edges: [0, 0, 0, 0], order: { kind: 'glass', loose: true, glass: 'clear', w: a, h: b2, gw: a, gh: b2, prof: 0 } })));
    if (!cab.gen.edited) {
      if (g.cnt !== 'none' && !G.cnt) W1('Kassa piştaxtası üçün yer çatmır — otağı böyüdün və ya piştaxtanı qısaldın');
      if (g.isl !== 'none' && G.nIsl < g.ni) W1(G.nIsl ? 'Ortaya ' + G.nIsl + ' ada sığır (' + g.ni + ' deyil) — aralarda ən azı 900–1000 mm keçid saxlanılır' : 'Ada üçün yer çatmır — ətrafında ən azı 900 mm keçid qalmalıdır');
      if (G.walls.some(w => w.cols.some(c => c.x1 - c.x0 > 1000))) W1('Sütun 1000 mm-dən enlidir — rəf əyilə bilər; sütunu ikiyə bölün');
      W1('Rəflər divara bərkidilir (hər yan yuxarıdan bucaqlıqla)' + (g.back ? '' : '; arxa panel yoxdur — divar düz və rənglənmiş olmalıdır')); } }
  if (cab.gen && cab.gen.t === 'wic') { const g = Object.assign({}, cab.gen, wicNorm(cab.gen, null, cab.gen.v)), G = wicGeo(g), dcs = wicDeco(cab.gen), A2 = hw.acc = hw.acc || {}, K = hw.kacc = hw.kacc || {};
    dcs.filter(d => d.t === 'rod').forEach(d => { hw.rodLen += d.L / 1000; hw.rods += 1; });
    const ntr = dcs.filter(d => d.t === 'trs').length, nb = dcs.filter(d => d.t === 'belt').length; if (ntr) A2.trouser = (A2.trouser || 0) + ntr; if (nb) A2.belt = (A2.belt || 0) + nb;
    const led = dcs.reduce((a, d) => a + (d.t === 'led' ? d.L / 1000 : 0), 0); if (led > 0) { A2.led = Math.round(((A2.led || 0) + led) * 10) / 10; K.psu = (K.psu || 0) + Math.max(1, Math.ceil(led / 5)); }
    dcs.filter(d => d.t === 'mirror').forEach((d, j) => strips.push({ key: 'wic:mir' + j, hidden: true, noCut: true, name: d.name, mat: 'body', L: d.h, Wd: d.w, edges: [0, 0, 0, 0], order: { kind: 'glass', loose: true, glass: 'mirror', w: d.w, h: d.h, gw: d.w, gh: d.h, prof: 0 } }));
    dcs.filter(d => d.t === 'iglass').forEach((d, j) => strips.push({ key: 'wic:gl' + j, hidden: true, noCut: true, name: d.name, mat: 'body', L: d.w, Wd: d.d, edges: [0, 0, 0, 0], order: { kind: 'glass', loose: true, glass: 'clear', w: d.w, h: d.d, gw: d.w, gh: d.d, prof: 0 } }));
    if (!cab.gen.edited) {
      if (G.pass < 700 && g.shp !== 'I') W1('Otağın ortasında keçid ' + fmt(G.pass) + ' mm qalır — rahat gəzmək üçün ən azı 800 mm lazımdır; otağın enini artırın və ya dərinliyi azaldın');
      if (g.isl !== 'none' && !G.isl) W1('Ada üçün yer çatmır — ətrafında ən azı 600 mm keçid qalmalıdır');
      if (G.walls.some(w => w.cols.some(c => c.x1 - c.x0 > 1000))) W1('Sütun 1000 mm-dən enlidir — rəf əyilə bilər; sütunu ikiyə bölün');
      if (G.walls.some(w => w.cols.some(c => c.x1 - c.x0 < 300))) W1('Bəzi sütunlar 300 mm-dən dardır — divar uzunluğu sütunlara çatmır');
      W1('Sistem divara bərkidilir (hər yan yuxarıdan bucaqlıqla)' + (g.back ? '' : '; arxa panel yoxdur — divar düz və rənglənmiş olmalıdır')); } }
  if (cab.gen && cab.gen.t === 'bed') { const g = Object.assign({}, cab.gen, bedNorm(cab.gen, null, cab.gen.v)), G = bedGeo(g), dcs = bedDeco(cab.gen);
    const led = dcs.reduce((a, d) => a + (d.t === 'led' ? (d.x1 - d.x0) / 1000 : 0), 0);
    if (led > 0) { const K = hw.kacc = hw.kacc || {}; hw.acc = hw.acc || {}; hw.acc.led = Math.round(((hw.acc.led || 0) + led) * 10) / 10; K.psu = (K.psu || 0) + Math.max(1, Math.ceil(led / 5)); }
    if (!cab.gen.edited) {
      if (g.bed && Math.abs(g.nh - g.mh) > 150) W1('Tumbanın üstü (' + fmt(g.nh) + ' mm) döşəyin üstündən (' + fmt(g.mh) + ' mm) ' + (g.nh > g.mh ? 'xeyli hündürdür' : 'xeyli alçaqdır') + ' — rahatlıq üçün fərq 100 mm-dən çox olmasın');
      if (g.gap < 10 && g.bed) W1('Yataqla tumba arasında boşluq ' + fmt(g.gap) + ' mm — yataq örtüyü və çarpayının çərçivəsi üçün ən azı 10–30 mm saxlayın');
      if (g.mt === 'wall') W1('Asma tumbalar divara gizli kronşteyn və ya asma qarmaqla bərkidilir — gips divarda gücləndirmə lazımdır');
      if (g.bed) W1('Yataq (çarpayı və döşək) hesaba daxil deyil — 3D-də ölçü üçün göstərilir'); } }
  if (cab.gen && cab.gen.t === 'lau') { const g = Object.assign({}, cab.gen, lauNorm(cab.gen, null, cab.gen.v)), G = lauGeo(g), dcs = lauDeco(cab.gen), K = hw.kacc = hw.kacc || {}, inc = (k, n) => { if (n > 0) K[k] = (K[k] || 0) + n; };
    inc('basket', g.bk === 'bsk' ? G.bases.reduce((a, q, i) => a + (i === G.sinkI ? 0 : (G.TH - G.tt - g.pl > 702 ? 2 : 1)), 0) : 0);
    inc('lauSink', G.sinkI >= 0 ? 1 : 0); inc('ironBoard', G.tall && g.tk === 'iron' ? 1 : 0); inc('dryRail', dcs.filter(d => d.t === 'bar').length); inc('dryRack', dcs.filter(d => d.t === 'rack').length);
    inc('stackKit', G.stack && !g.pdr ? 1 : 0); inc('antiVib', dcs.filter(d => d.t === 'appl').length);
    const led = dcs.reduce((a, d) => a + (d.t === 'led' ? (d.x1 - d.x0) / 1000 : 0), 0);
    if (led > 0) { hw.acc = hw.acc || {}; hw.acc.led = Math.round(((hw.acc.led || 0) + led) * 10) / 10; K.psu = (K.psu || 0) + Math.max(1, Math.ceil(led / 5)); }
    if (!cab.gen.edited) {
      if (G.D - 20 < g.ad + 30) W1('Dərinlik ' + fmt(G.D) + ' mm — maşın (' + fmt(g.ad) + ' mm) fasadlardan önə çıxır; arxada şlanq və boru üçün ən azı 30 mm lazımdır, dərinliyi ' + fmt(g.ad + 50) + ' mm edin');
      if (G.niches.some(q => q.x1 - q.x0 < g.aw + 10)) W1('Maşın yeri dardır — maşının enindən ən azı 10–20 mm geniş olmalıdır');
      W1('Paltaryuyan və quruducu hesaba daxil deyil; su, kanalizasiya və torpaqlanmış rozetka yerində hazırlanır' + (G.stack ? '. Quruducu paltaryuyanın üstünə istehsalçının dəsti ilə qoyulur' : '') + (G.raised || G.ph > 0 ? '. Podiumun üstü iki qatdır (36 mm), podium döşəməyə və divara bərkidilir' : '') + (G.ups.length || G.tall || G.stack ? '. Üst dolablar, sütun və penal divara bərkidilir' : ''));
      if (g.cov && G.stack && G.dc - 10 < g.ad + 40) W1('Maşınları qapı arxasında gizlətmək üçün dərinlik azdır — ən azı ' + fmt(g.ad + 90) + ' mm olmalıdır (maşının qapısı və şlanqlar)');
      if (g.cov && G.stack) W1('Maşınlar qapı arxasındadır: quruducu üçün havalandırma (qapının altında və üstündə boşluq və ya barmaqlıq) lazımdır');
      } }
  if (cab.gen && cab.gen.t === 'tru') { const g = Object.assign({}, cab.gen, truNorm(cab.gen, null, cab.gen.v)), G = truGeo(g), dcs = truDeco(cab.gen);
    dcs.filter(d => d.t === 'mirror').forEach((d, j) => strips.push({ key: 'tru:mir' + j, hidden: true, noCut: true, name: d.name, mat: 'body', L: d.h, Wd: d.w, edges: [0, 0, 0, 0], order: { kind: 'glass', loose: true, glass: 'mirror', w: d.w, h: d.h, gw: d.w, gh: d.h, prof: 0 } }));
    const led = dcs.reduce((a, d) => a + (d.t === 'led' ? (d.x1 - d.x0) / 1000 : d.t === 'mirror' && d.led ? (d.sh === 'round' || d.sh === 'oval' || d.sh === 'blob' ? Math.PI * (d.w + d.h) / 2 : 2 * (d.w + d.h)) / 1000 : 0), 0), nb = dcs.filter(d => d.t === 'bulb').length;
    if (led > 0) { hw.acc = hw.acc || {}; hw.acc.led = Math.round(((hw.acc.led || 0) + led) * 10) / 10; hw.kacc = hw.kacc || {}; hw.kacc.psu = (hw.kacc.psu || 0) + Math.max(1, Math.ceil(led / 5)); }
    if (nb) { hw.kacc = hw.kacc || {}; hw.kacc.bulb = (hw.kacc.bulb || 0) + nb; }
    if (!cab.gen.edited) {
      if (G.TH < 700 || G.TH > 800) W1('Üstlüyün hündürlüyü ' + fmt(G.TH) + ' mm — trümo üçün rahat hündürlük 730–770 mm');
      if (G.kneeW < 500) W1('Diz yeri ' + fmt(G.kneeW) + ' mm enlidir — oturmaq üçün ən azı 500–600 mm lazımdır; tumbanı daraldın və ya eni artırın');
      if (G.kneeH < 580) W1('Diz yerinin hündürlüyü ' + fmt(G.kneeH) + ' mm — ən azı 600 mm olmalıdır (mərkəzi siyirməni alçaldın)');
      if (g.D < 350) W1('Dərinlik ' + fmt(g.D) + ' mm — kosmetika və güzgü üçün dar, adətən 400–450 mm');
      if (g.mt === 'wall') W1('Asma trümo divara ankerlə (montaj relsi) bərkidilir — divar dolu olmalıdır');
      if (g.sup !== 'none' || g.mm === 'board') W1('Üstdəki rəflər / güzgü lövhəsi arxadan divara bərkidilməlidir (aşmasın)');
      if (g.tc !== 'none') W1('Hündür penal yuxarıdan divara bərkidilməlidir');
      const Kd = truDesk(g).desk; if (Kd) { if (g.dw < 800) W1('Yazı masasının eni ' + fmt(g.dw) + ' mm — işləmək üçün ən azı 800–900 mm lazımdır');
        if (Kd.D < 500) W1('Yazı masasının dərinliyi ' + fmt(Kd.D) + ' mm — kompüter üçün 550–600 mm tövsiyə olunur');
        if (g.dsf !== 'none') W1('Masa üstü rəflər divara bərkidilir — divar dolu olmalıdır'); }
      if (g.bulb) W1('Hollywood lampaları 220 V-dur: elektrik xətti və açar güzgünün arxasından yerində çəkilir'); } }
  if (cab.gen && cab.gen.t === 'tv' && cab.gen.v === 'sym') { const g = cab.gen, led = tvSymLed(g), Z = tvSymZones(g);
    if (led > 0) { hw.acc = hw.acc || {}; hw.acc.led = (hw.acc.led || 0) + led; hw.kacc = hw.kacc || {}; hw.kacc.psu = (hw.kacc.psu || 0) + Math.max(1, Math.ceil(led / 5)); }
    if (!g.edited) { W1('Hündür hissələr (kənar dolablar, rəflər) yuxarıdan divara bərkidilməlidir');
      if (Z.cw < 1300) W1('Orta (TV) hissə ' + fmt(Z.cw) + ' mm-dir — 55″ televizor üçün ən azı 1300 mm lazımdır; ümumi eni artırın və ya yanları daraldın');
      if (Z.oc * 2 + Z.tw * 2 + 400 > g.W) W1('Ümumi en hissələrə sığmır — orta hissə 400 mm-ə endirildi'); } }
  // TV divarı: LED (metrlə), asma tumba və hündür hissələr divara bərkidilir
  if (cab.gen && cab.gen.t === 'tv' && cab.gen.v === 'media') {
    const g = cab.gen, led = tvMediaLed(g), Z = tvMediaZones(g);
    if (led > 0) { hw.acc = hw.acc || {}; hw.acc.led = (hw.acc.led || 0) + led; hw.kacc = hw.kacc || {}; hw.kacc.psu = (hw.kacc.psu || 0) + Math.max(1, Math.ceil(led / 5)); }
    if (!g.edited) {
      W1('Asma tumba divara asqı (kronşteyn / metal reyka) ilə bərkidilir; vitrin və penal yuxarıdan divara bərkidilməlidir');
      if (g.panel && Z.pw < 1300) W1('TV zonası ' + fmt(Z.pw) + ' mm-dir — 55″ televizor üçün ən azı 1300 mm lazımdır; ümumi eni artırın və ya yan hissələri daraldın');
      if (g.tl > Z.sw + Z.pw) W1('Tumba ' + fmt(g.tl) + ' mm yerləşmir — ' + fmt(Z.sw + Z.pw) + ' mm-ə qədər qısaldıldı');
      if (g.panel && g.py < g.ty + g.th) W1('TV paneli tumbanın üstünə düşür — panelin aşağı ucunu tumbadan yuxarı qaldırın');
      if (g.py + g.ph > g.H) W1('TV paneli ümumi hündürlükdən çıxır — panelin hündürlüyünü azaldın');
      if (g.nd > 0 && g.tl / g.nd > 900) W1('Tumba qapısı ' + fmt(Math.round(g.tl / g.nd)) + ' mm enlidir — qapı sayını artırın (600–800 mm məsləhətdir)');
    }
  }
  // yazı masası: erqonomika (hündürlük, diz boşluğu, dərinlik), üstün əyilməsi, siyirmə dərinliyi
  if (cab.gen && cab.gen.t === 'desk') {
    const g = cab.gen, knee = Math.round(deskKnee(g)), metal = DESK_METAL.includes(g.v), thin = !g.tk || g.tk === 'none', pr = METAL_BY[g.prof] || METAL_BY['40x20'];
    { const f0 = METAL_BY[g.fprof]; if (metal && f0 && f0.a > Math.min(pr.a, pr.b)) W1('Çərçivə profili (' + g.fprof + ') ayaq profilindən (' + pr.id + ') enlidir — künclərdə birləşmir; çərçivə üçün ayaq profili götürüldü'); }
    if (g.H < 700 || g.H > 800) W1('Yazı masasının standart hündürlüyü 750 mm-dir (720–780) — ' + fmt(g.H) + ' mm seçilib' + (g.H < 700 ? '; uşaq masası üçün uyğundur' : ''));
    if (knee < 600) W1('Diz üçün boşluq ' + fmt(knee) + ' mm-dir — rahat oturmaq üçün ən azı 600 mm lazımdır; eni artırın və ya tumbanı/rəfi daraldın');
    if (g.D < 500) W1('Dərinlik ' + fmt(g.D) + ' mm-dir — monitor və klaviatura üçün 550–600 mm tövsiyə olunur');
    const span = metal ? (['mShelf', 'mPed'].includes(g.v) ? knee : g.W - 60 - 2 * pr.a) : (['lam', 'lamTop', 'lamL'].includes(g.v) ? g.W - 36 : knee);
    if (span > 1400 && thin) W1('Üst ' + fmt(facM.t) + ' mm, dayaqlar arası ' + fmt(Math.round(span)) + ' mm — ağırlıq altında əyilə bilər; «Üstün qalınlığı: 36 mm» seçin və ya ortaya dayaq qoyun');
    const sl = Math.min(...(cab.panels || []).filter(q => q.hw === 'drawer').map(q => q.sl));
    if (Number.isFinite(sl) && sl < 250) W1('Siyirmə üçün dərinlik azdır — ' + fmt(sl) + ' mm rels; standart rels ən azı 250 mm');
    if ((g.v === 'lamL' || g.v === 'mL') && g.W < g.D + 400) W1('Künc masada əsas hissənin eni ən azı dərinlik + 400 mm olmalıdır — en ' + fmt(g.D + 400) + ' mm götürüldü');
    if (g.v === 'lamTower' || g.v === 'lamTop' || g.v === 'mTop') W1('Hündür hissəni divara bərkidin (bucaq / anker) — aşmasın');
  }
  // başlanğıc nöqtə: konstruksiyanın sol-arxa-alt küncü
  const mnx = parts.length ? Math.min(...parts.map(p => p.box.x)) : 0, mnz = parts.length ? Math.min(...parts.map(p => p.box.z)) : 0, mny = Math.min(0, ...parts.map(p => p.box.y));
  parts.forEach(p => { p.box.x -= mnx; p.box.z -= mnz; p.box.y -= mny; p.free.c = { x: p.free.c.x - mnx, y: p.free.c.y - mny, z: p.free.c.z - mnz }; });
  const W = Math.max(100, ...parts.map(p => p.box.x + p.box.sx)), H = Math.max(100, ...parts.map(p => p.box.y + p.box.sy)), D = Math.max(10, ...parts.map(p => p.box.z + p.box.sz));
  if (parts.length) W1('Sərbəst konstruksiya: furnitura təxminidir, birləşmələri yerində yoxlayın');
  // list ölçüsündən uzun detal: xəbərdarlıq (sərbəst paneli özü bölmək olar — «Hissələr» və ya panelin eni)
  parts.forEach(p => { if (p.noCut || p.metal || !(p.L > 0)) return; const M = p.matId ? matById(S, p.matId) : p.mat === 'facade' ? facM : p.mat === 'back' ? matById(S, cab.back) : p.mat && p.mat !== 'body' ? matById(S, p.mat) : bodyM; if (!M || M.full) return;
    const uL = M.L - 2 * S.trim, uW = M.W - 2 * S.trim, fit = M.grain ? (p.L <= uL && p.Wd <= uW) : ((p.L <= uL && p.Wd <= uW) || (p.L <= uW && p.Wd <= uL));
    if (!fit) W1(p.name + ' ' + fmt(p.L) + '×' + fmt(p.Wd) + ' mm — list (' + fmt(M.L) + '×' + fmt(M.W) + ') ölçüsündən böyükdür: iki hissəyə bölün (birləşmə arakəsmənin üstünə düşsün) və ya böyük list seçin'); });
  freeEdges(parts, !(cab.elev > 0));
  strips.forEach(p => parts.push(p));
  return { cab, W, H, D, Dtot: D, extF: 0, extB: 0, Wtot: W, Htot: H, trim: { l: 0, r: 0, top: 0 }, t: bodyM.t, tf: facM.t, tb: backM.t, P: 0, Y0: 0, pt: 'none', bottom: 'between', top: 'between',
    innerBot: 0, innerTop: H, mainTop: H, antY: null, partD: D, shelfD: D, zPartFront: D, backInset: 0, zone: 0, secs: [], parts, rods: [], kupe: [], doorsInfo: [],
    hw: Object.assign(hw, { legs: legsPos.length }), legs: [], freeLegs: legsPos, warn, isKupe: false, isHinged: false, isFree: true, origin: { x: mnx, y: mny, z: mnz }, mats: { body: bodyM, facade: facM, back: backM } };
}
// Sərbəst / şablon siyirmə: qutunun hissələri hansı fasada aiddir (3D-də fasadla birlikdə açılır) — { qutu hissəsinin key: fasadın key }
const DRAWER_BOX3D = /qutu (yan|arx|ön|dib)|Siyirmə (yan|ön\/arx|arx|dib)/i;   // ad 40 hərfdə kəsilə bilər — «qutu yan»
function drawerBoxOwner(parts) {
  const out = {}, fr = parts.filter(p => !p.hidden && p.free && p.fhw === 'drawer' && p.free.plane === 'xy' && !p.free.rot);
  if (fr.length) parts.forEach(q => { if (q.hidden || !q.free || q.fhw || !DRAWER_BOX3D.test(q.name || '')) return; const Q = q.box;
    const f = fr.find(f0 => { const F = f0.box; return Q.x >= F.x - 30 && Q.x + Q.sx <= F.x + F.sx + 30 && Q.y >= F.y - 40 && Q.y + Q.sy <= F.y + F.sy + 10 && Q.z + Q.sz <= F.z + 1 && Q.z >= F.z - (f0.fsl || 600) - 80; });
    if (f) out[q.key] = f.key; });
  return out;
}
// Siyirmə qutusunun hissələri: kromka yalnız üst kənara
const DRAWER_BOX_RE = /qutu (yan|arx|ön)|Siyirmə (yan|ön\/arx|arx)/i;
// Sərbəst korpus panellərinin kromkası tərəf-tərəf: kənar başqa panelin üzünə (birləşmə) və ya döşəməyə dayanırsa — görünmür, kromka vurulmur.
// edges: [U1, U2, Q1, Q2] — U uzun tərəflər (L), Q qısa tərəflər (Wd); hamısı görünürsə kontur kromka qalır
function freeEdges(parts, onFloor) {
  const AX = ['x', 'y', 'z'], SZ = { x: 'sx', y: 'sy', z: 'sz' }, others = parts.filter(q => q.box && !q.soft && !q.noCut && q.mat !== 'facade' && !q.fhw && q.group !== 'free-f');   // fasad (qapı, siyirmə) kənarı örtmür — açanda görünür
  parts.forEach(p => {
    const A = p.eAuto; delete p.eAuto; if (!A) return;
    const B = p.box, dims = AX.map(a => B[SZ[a]]), k = AX[dims.indexOf(Math.min(...dims))];
    if (Math.abs(B[SZ[k]] - A.t) > 0.6) return;                 // döndərilmiş (oxa paralel olmayan) panel — kontur qalır
    const inP = AX.filter(a => a !== k);
    if (Math.abs(Math.max(B[SZ[inP[0]]], B[SZ[inP[1]]]) - p.L) > 1 || Math.abs(Math.min(B[SZ[inP[0]]], B[SZ[inP[1]]]) - p.Wd) > 1) return;
    const ov = (a0, a1, b0, b1) => Math.max(0, Math.min(a1, b1) - Math.max(a0, b0));
    const hidden = (a, hi) => {
      const b = inP.find(q => q !== a), c = hi ? B[a] + B[SZ[a]] : B[a];
      if (a === 'y' && !hi && onFloor && B.y < 0.6) return true;
      const segs = [];
      others.forEach(q => { if (q === p) return; const Q = q.box, face = hi ? Q[a] : Q[a] + Q[SZ[a]];
        if (Math.abs(face - c) > 1.6) return;
        if (ov(B[k], B[k] + B[SZ[k]], Q[k], Q[k] + Q[SZ[k]]) < 0.8 * B[SZ[k]]) return;
        const s0 = Math.max(B[b], Q[b]), s1 = Math.min(B[b] + B[SZ[b]], Q[b] + Q[SZ[b]]); if (s1 > s0) segs.push([s0, s1]); });
      segs.sort((u, v) => u[0] - v[0]); let cov = 0, end = -Infinity; segs.forEach(([s0, s1]) => { if (s1 <= end) return; cov += s1 - Math.max(s0, end); end = s1; });
      return cov >= 0.9 * B[SZ[b]];
    };
    const e = [0, 0, 0, 0]; let long = null;
    inP.forEach((a, i) => {
      const b = inP[1 - i], len = B[SZ[b]], isLong = long === null ? Math.abs(len - p.L) <= Math.abs(len - p.Wd) : !long; if (long === null) long = isLong;
      [false, true].forEach(hi => { const vis = A.top ? (a === 'y' && hi) : !hidden(a, hi); if (vis) e[(isLong ? 0 : 2) + (hi ? 1 : 0)] = A.th; });
    });
    if (A.top && !inP.includes('y')) { e.fill(0); e[0] = A.th; }   // üfüqi qutu hissəsi (olmamalıdır) — bir uzun kənar
    if (e.every(v => v === A.th)) return;                       // hər tərəf görünür — kontur kromka (əvvəlki kimi)
    p.edges = e; delete p.contour; delete p.contour2; if (p.ops) { delete p.ops.contour; delete p.ops.contour2; if (!Object.keys(p.ops).length) delete p.ops; }
  });
}
// Sərbəst konstruksiyanın çertyoju: yuxarıda öndən görünüş, altda yuxarıdan (plan)
function freePrims(b, opt) {
  b = Object.assign({}, b, { parts: b.parts.filter(p => !p.hidden) });
  const P = [], dims = [], W = b.W, H = b.H, D = b.D, gap = Math.max(160, H * 0.12), hgt = H + gap + D;
  const hull = pts => { const a = pts.slice().sort((p, q) => p[0] - q[0] || p[1] - q[1]); if (a.length < 3) return a; const cr = (o, p, q) => (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0]); const lo = [], up = [];
    a.forEach(p => { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); });
    for (let i = a.length - 1; i >= 0; i--) { const p = a[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
    return lo.slice(0, -1).concat(up.slice(0, -1)); };
  const order = b.parts.map((p, i) => i).sort((i, j) => (b.parts[j].box.z + b.parts[j].box.sz) - (b.parts[i].box.z + b.parts[i].box.sz)).reverse();
  // öndən görünüşdə fasadların arxasında tam gizlənən detallar (siyirmə qutusu, tumbanın arxası) — ölçü yazısı yazılmır
  const fronts = b.parts.filter(q => q.group === 'free-f' && q.free && q.free.plane === 'xy');
  const hiddenFront = p => p.group !== 'free-f' && fronts.length > 0 && [0.1, 0.3, 0.5, 0.7, 0.9].every(fx => [0.1, 0.3, 0.5, 0.7, 0.9].every(fy => { const x = p.box.x + p.box.sx * fx, y = p.box.y + p.box.sy * fy;
    return fronts.some(q => q !== p && q.box.z >= p.box.z + p.box.sz - 0.6 && x >= q.box.x - 0.6 && x <= q.box.x + q.box.sx + 0.6 && y >= q.box.y - 4 && y <= q.box.y + q.box.sy + 4); }));
  // öndən: arxadakılar əvvəl çəkilir
  order.forEach(i => {
    const p = b.parts[i], F = p.free, xf = freeXf(F), pts = [];
    if (p.metal && p.metal.brace) { const xf2 = freeXf(F), pm = METAL_BY[p.metal.prof] || METAL[0];
      // əyilmiş çərçivə (tağ, kapsul) və dekor çərçivə profildən — qalın çəkilir
      if (['arch', 'cap', 'frame'].includes(p.metal.pat) && !pm.rod && !pm.strip) { const col = (LEG_FIN[p.metal.fin] || {}).color || 'metal';
        (F.bars || []).forEach(q => { const du = q[2] - q[0], dv = q[3] - q[1], L = Math.hypot(du, dv) || 1, nu = -dv / L * pm.a / 2, nv = du / L * pm.a / 2, ex = du / L * pm.a / 2, ey = dv / L * pm.a / 2, pts = [];
          [[q[0] - ex + nu, q[1] - ey + nv], [q[2] + ex + nu, q[3] + ey + nv], [q[2] + ex - nu, q[3] + ey - nv], [q[0] - ex - nu, q[1] - ey - nv]].forEach(([u, v]) => [-F.depth / 2, F.depth / 2].forEach(w => { const r = xf2(u, v, w); pts.push([r[0], r[1] + D + gap]); }));
          const h = hull(pts); P.push({ t: 'poly', pts: h.concat([h[0]]), fill: col, stroke: 'none' }); });
      } else (F.bars || []).forEach(q => { const a = xf2(q[0], q[1], 0), c = xf2(q[2], q[3], 0); P.push({ t: 'line', x1: a[0], y1: a[1] + D + gap, x2: c[0], y2: c[1] + D + gap, stroke: 'line', sw: 1.6 }); }); P.push({ t: 'rect', x: p.box.x, y: p.box.y + D + gap, w: Math.max(1, p.box.sx), h: p.box.sy, fill: 'none', stroke: 'none', part: p.key }); return; }
    if (p.leg) { const sil = legSil(p.leg.style, p.leg.h, p.leg.d), cx = F.c.x, y0 = F.c.y - p.leg.h / 2 + D + gap; const LF = LEG_FIN[p.leg.fin] || {}; P.push({ t: 'poly', pts: sil.map(([x, y]) => [cx + x, y0 + y]).concat([[cx + sil[0][0], y0 + sil[0][1]]]), fill: LF.color || 'metal', stroke: 'line', sw: 0.8 }); P.push({ t: 'rect', x: p.box.x, y: p.box.y + D + gap, w: p.box.sx, h: p.box.sy, fill: 'none', stroke: 'none', part: p.key }); return; }
    F.loop.forEach(([u, v]) => { const a = xf(u, v, -F.depth / 2), c = xf(u, v, F.depth / 2); pts.push([a[0], a[1] + D + gap], [c[0], c[1] + D + gap]); });
    const hl = opt && ((opt.part && opt.part === p.key) || (opt.hl && opt.hl.includes(p.key))), qf = opt && (opt.qpart && opt.qpart === p.key ? 'qpart' : opt.qmod && opt.qmod.includes(p.key) ? 'qmod' : null);
    const h = hull(pts); P.push({ t: 'poly', pts: h.concat([h[0]]), fill: qf ? qf : hl ? 'sel' : p.soft ? p.soft.c : p.stone ? p.stone.col : p.basin ? (p.basin.col || '#f6f6f3') : p.metal ? ((LEG_FIN[p.metal.fin] || {}).color || 'metal') : p.style === 'glass' || p.style === 'alu' ? 'glass' : p.group === 'free-f' ? 'front' : 'board', stroke: hl ? 'acc' : 'line', sw: hl ? 2 : 1 });
    if (p.style === 'alu' && F.plane === 'xy' && p.prof) { const pw = p.prof.w || 20; P.push({ t: 'rect', x: p.box.x + pw, y: p.box.y + D + gap + pw, w: Math.max(1, p.box.sx - 2 * pw), h: Math.max(1, p.box.sy - 2 * pw), fill: 'none', stroke: 'line', sw: 0.8 }); }
    if (p.lift || (p.ops && p.ops.hinges) && F.plane === 'xy') { const hs = p.lift ? 'T' : p.ops.hinges.side, bx = p.box, yb = bx.y + D + gap, cx = bx.x + bx.sx / 2, cy = yb + bx.sy / 2;
      const tip = hs === 'L' ? [bx.x, cy] : hs === 'R' ? [bx.x + bx.sx, cy] : hs === 'B' ? [cx, yb] : [cx, yb + bx.sy], ends = hs === 'L' || hs === 'R' ? [[bx.x + bx.sx - (hs === 'R' ? bx.sx : 0), yb], [bx.x + bx.sx - (hs === 'R' ? bx.sx : 0), yb + bx.sy]] : [[bx.x, hs === 'B' ? yb + bx.sy : yb], [bx.x + bx.sx, hs === 'B' ? yb + bx.sy : yb]];
      if (!(opt && opt.compact)) P.push({ t: 'poly', pts: [ends[0], tip, ends[1]], fill: 'none', stroke: 'door', sw: 0.7, dash: [5, 4] }); }
    P.push({ t: 'rect', x: p.box.x, y: p.box.y + D + gap, w: Math.max(p.box.sx, 1), h: Math.max(p.box.sy, 1), fill: 'none', stroke: 'none', part: p.key });
    // siyirmə/qapı tutacağı (öndən görünüşdə xətt)
    if (p.handle && !p.handle.none && !p.handle.off && F.plane === 'xy') { const pl = p.handle, hx = p.box.x + pl.u, hy = p.box.y + pl.v + D + gap, hl = Math.max(20, pl.len || 30), hz = pl.orient === 'h';
      P.push({ t: 'line', x1: hz ? hx - hl / 2 : hx, y1: hz ? hy : hy - hl / 2, x2: hz ? hx + hl / 2 : hx, y2: hz ? hy : hy + hl / 2, stroke: 'line', sw: 2.2 }); }
    if (p.ops && p.ops.cnc && F.plane === 'xy') cncPaths(p.ops.cnc, p.box.sx, p.box.sy).forEach(pp => P.push({ t: 'poly', pts: (pp.closed ? pp.pts.concat([pp.pts[0]]) : pp.pts).map(([u, v]) => [p.box.x + u, p.box.y + v + D + gap]), stroke: 'door', sw: 0.9, fill: 'none' }));
    if (!(opt && opt.compact) && (!opt || opt.partDims !== false) && p.box.sx > 160 && p.box.sy > 60 && !hiddenFront(p)) P.push({ t: 'text', x: p.box.x + p.box.sx / 2, y: p.box.y + D + gap + (p.handle && !p.handle.none ? p.box.sy * 0.25 : p.box.sy / 2 - 6), s: fmt(p.L) + '×' + fmt(p.Wd), size: 10, fill: 'muted', anchor: 'middle', fitW: p.box.sx, fitH: p.box.sy });
  });
  // yuxarıdan
  P.push({ t: 'line', x1: 0, y1: D + gap / 2, x2: W, y2: D + gap / 2, stroke: 'line', sw: 0.6, dash: [6, 5] });
  if (!(opt && opt.compact)) { P.push({ t: 'text', x: 0, y: D + gap * 0.72, s: 'öndən', size: 11, fill: 'muted' }); P.push({ t: 'text', x: 0, y: D + gap * 0.22, s: 'yuxarıdan', size: 11, fill: 'muted' }); }
  b.parts.map((p, i) => i).sort((i, j) => (b.parts[i].box.y + b.parts[i].box.sy) - (b.parts[j].box.y + b.parts[j].box.sy)).forEach(i => {
    const p = b.parts[i], F = p.free, xf = freeXf(F);
    const hl = opt && ((opt.part && opt.part === p.key) || (opt.hl && opt.hl.includes(p.key)));
    let pts;
    if (F.plane === 'xz') pts = F.loop.map(([u, v]) => { const a = xf(u, v, 0); return [a[0], D - a[2]]; });
    else { const all = []; F.loop.forEach(([u, v]) => { [-1, 1].forEach(sg => { const a = xf(u, v, sg * F.depth / 2); all.push([a[0], D - a[2]]); }); }); pts = hull(all); }
    P.push({ t: 'poly', pts: pts.concat([pts[0]]), fill: hl ? 'sel' : p.group === 'free-f' ? 'front' : 'board', stroke: hl ? 'acc' : 'line', sw: hl ? 2 : 0.9 });
    P.push({ t: 'rect', x: p.box.x, y: D - p.box.z - p.box.sz, w: Math.max(p.box.sx, 1), h: Math.max(p.box.sz, 1), fill: 'none', stroke: 'none', part: p.key });
  });
  dims.push({ side: 'top', a: 0, b: W, at: hgt, s: fmt(Math.round(W)), lvl: 0 });
  dims.push({ side: 'left', a: D + gap, b: D + gap + H, at: 0, s: fmt(Math.round(H)), lvl: 0 });
  dims.push({ side: 'right', a: 0, b: D, at: W, s: fmt(Math.round(D)), lvl: 0 });
  return { prims: P, dims, w: W, h: hgt, x0: 0, plan: true };
}
/* ================= Canlı göstəriş: müştəriyə gedən ayarlar ================= */
// Müştəri 3D-ni görmək üçün ölçü ayarlarını alır, amma qiymətləri, anbarı və sexin daxili məlumatını yox.
// Müştəri tərəfi normSettings işlədir: silinən sahələr standart dəyərlərlə dolur, şəkil dəyişmir.
const LIVE_DROP = ['hw', 'legPrices', 'metalPrices', 'handlePrices', 'wtPrices', 'hwBrandP', 'laborPct', 'delivery', 'live', 'qaliq'];
const LIVE_DROP_IN = { edge: ['prices', 'pThin', 'pThick', 'wideK'], worktop: ['cut', 'joint', 'plinthM', 'endCap', 'apronM2'] };
function liveSafeSettings(S) {
  const o = JSON.parse(JSON.stringify(S || {}));
  LIVE_DROP.forEach(k => delete o[k]);
  Object.keys(LIVE_DROP_IN).forEach(k => { if (o[k] && typeof o[k] === 'object') LIVE_DROP_IN[k].forEach(q => delete o[k][q]); });
  (o.materials || []).forEach(m => { if (m && typeof m === 'object') { m.price = 0; m.m2 = 0; } });
  o.shop = { name: String((S && S.shop && S.shop.name) || '') };
  // ehtiyat: adında «price» olan hər sahə (gələcəkdə əlavə olunanlar da) silinir
  const scrub = x => { if (Array.isArray(x)) x.forEach(scrub); else if (x && typeof x === 'object') Object.keys(x).forEach(k => { if (/price/i.test(k) && k !== 'price') delete x[k]; else scrub(x[k]); }); };
  scrub(o);
  return o;
}
/* ================= CNC üçün DXF (R12, mm) ================= */
// Laylar: CUT — kontur, DRILL — deşiklər, HINGE — petlə kasası Ø35, HANDLE — tutacaq deşikləri, GROOVE — kanal, CNC — fasad frezi, TEXT — yazılar, SHEET — list
// R12 DXF mətni: fayl tam ASCII olur, ə ş ı ğ ö ü ç kimi hərflər AutoCAD-in \U+XXXX yazılışı ilə gedir
// (UTF-8 baytları R12-də kod səhifəsinə görə oxunur və «É™» kimi pozulurdu)
function dxfStr(s) {
  return Array.from(String(s == null ? '' : s).replace(/[\r\n\t]+/g, ' ')).map(ch => { const c = ch.codePointAt(0);
    return c < 32 ? '' : c < 127 ? ch : c <= 0xFFFF ? '\\U+' + c.toString(16).toUpperCase().padStart(4, '0') : '?'; }).join('');
}
function partGeom(r, S) {
  const p = r.sample || {}, o = r.ops || {}, L = r.cL, W = r.cW, out = { contour: [], circles: [], lines: [], polys: [] };
  const sub = v => { const m = S.edge.sub || 'none'; return m === 'all' ? (+v || 0) : m === 'thick' && v >= 1 ? v : 0; };
  const du = p.contour ? sub(p.contour.th) : sub((p.edges || [])[2]), dv = p.contour ? sub(p.contour.th) : sub((p.edges || [])[0]);
  if (p.free && !p.free.curve && p.free.loop) {
    const us = p.free.loop.map(q => q[0]), vs = p.free.loop.map(q => q[1]), u0 = Math.min(...us), v0 = Math.min(...vs), su = L / ((Math.max(...us) - u0) || 1), sv = W / ((Math.max(...vs) - v0) || 1);
    out.polys.push({ layer: 'CUT', pts: p.free.loop.map(([u, v]) => [(u - u0) * su, (v - v0) * sv]), closed: true });
  } else out.contour = partOutline(L, W, o);
  (o.holes || []).forEach(h => out.circles.push({ layer: 'DRILL', x: h.u - du, y: h.v - dv, r: h.d / 2 }));
  const face = p.box && p.box.sx !== undefined ? (() => { const ax = partAxes(p), dw = p.box.sx, dh = p.box.sy; return (px, py) => { const uv = ax.uAx === 'y' ? [py, px] : [px, dh - py]; return [uv[0] - du, uv[1] - dv]; }; })() : null;
  if (o.hinges && face) o.hinges.pos.forEach(py => { const dw = p.box.sx, px = o.hinges.side === 'L' ? o.hinges.edge : dw - o.hinges.edge, [x, y] = face(px, py); out.circles.push({ layer: 'HINGE', x, y, r: (o.hinges.d || 35) / 2 }); });
  if (o.handle && o.handle.holes && face) o.handle.holes.forEach(([hu, hv]) => { const [x, y] = face(hu, hv); out.circles.push({ layer: 'HANDLE', x, y, r: 2.5 }); });
  if (o.vents && face) o.vents.forEach(v => { const m = 5; out.polys.push({ layer: 'CUT', pts: [[v.x + m, v.y + m], [v.x + v.w - m, v.y + m], [v.x + v.w - m, v.y + v.h - m], [v.x + m, v.y + v.h - m]].map(([a, c]) => face(a, c)), closed: true }); });
  if (o.cnc && face) cncPaths(o.cnc, p.box.sx, p.box.sy).forEach(pp => out.polys.push({ layer: 'CNC', pts: pp.pts.map(([px, py]) => face(px, py)), closed: pp.closed }));
  if (o.groove) { const yv = W - o.groove.off; out.lines.push({ layer: 'GROOVE', a: [0, yv], b: [L, yv] }, { layer: 'GROOVE', a: [0, yv - o.groove.w], b: [L, yv - o.groove.w] }); }
  return out;
}
// detalın (u, v) nöqtəsi DXF-də (detalın öz qutusunda): v=0 (ön kənar) yuxarıda — ekrandakı şəkil (y aşağı) CAD-ə (y yuxarı) köçür.
// Çevrilmiş detal həmin şəklin 90° fırlanmasıdır (saat əqrəbinin əksinə): üzü dəyişmir, ön kənar solda qalır.
// Əvvəl çevrilmiş detal güzgü əksi kimi düşürdü — deşiklər, petlə kasaları qarşı tərəfə gedirdi.
function dxfXf(L, W, rot) { return rot ? (u, v) => [v, u] : (u, v) => [u, W - v]; }
// opt: byCab — kəsim siyahısının rejimi (proqramdakı kimi, nömrələr eyni olsun);
//      lay  — kəsim xəritəsi (list rejimi üçün): [{ matId, boards: [{ L, W, name, q, pieces: [{ n, x, y, r }] }] }].
//             Verilibsə DXF xəritədəki düzülüşü (kerf, kənar, çevirmə, əl ilə düzəlişlər, anbar qalıqları) eynilə çəkir;
//             verilməyibsə (və ya material xəritədə yoxdursa) — mühərrik yenidən düzür (opt.nest — kerf/trim/...).
function dxfExport(project, S, mode, opt) {
  opt = opt || {};
  const cut = cutList(project, S, opt.byCab), E = [], f = v => (Math.round(v * 1000) / 1000).toString();
  const LAY = { CUT: 7, DRILL: 1, HINGE: 3, HANDLE: 6, GROOVE: 5, CNC: 4, TEXT: 8, SHEET: 8 };
  const ent = (type, layer, kv) => { E.push('0', type, '8', layer); kv.forEach(([k, v]) => E.push(String(k), typeof v === 'number' ? f(v) : k === 1 ? dxfStr(v) : String(v))); };   // kod 1 — mətn
  const line = (layer, a, b) => ent('LINE', layer, [[10, a[0]], [20, a[1]], [30, 0], [11, b[0]], [21, b[1]], [31, 0]]);
  const circle = (layer, c, r) => ent('CIRCLE', layer, [[10, c[0]], [20, c[1]], [30, 0], [40, r]]);
  const text = (c, h, s) => ent('TEXT', 'TEXT', [[10, c[0]], [20, c[1]], [30, 0], [40, h], [1, String(s).replace(/[\r\n]/g, ' ')]]);
  // detalı yerləşdir: (u, v) -> X, Y (dxfXf); rot — 90° fırlanma. Hər iki halda şəkil eyni üzdür, ona görə qövs istiqaməti eynidir
  const place = (r, ox, oy, rot) => {
    const L = r.cL, W = r.cW, xf = dxfXf(L, W, rot), T = (u, v) => { const q = xf(u, v); return [ox + q[0], oy + q[1]]; };
    const g = partGeom(r, S);
    let cur = null;
    g.contour.forEach(c => {
      if (c[0] === 'M') cur = [c[1], c[2]];
      else if (c[0] === 'L') { line('CUT', T(cur[0], cur[1]), T(c[1], c[2])); cur = [c[1], c[2]]; }
      else { const [, cx, cy, rr, a0, a1] = c, e0 = [cx + rr * Math.cos(a0), cy + rr * Math.sin(a0)], e1 = [cx + rr * Math.cos(a1), cy + rr * Math.sin(a1)], C = T(cx, cy);
        const ang = q => { const P = T(q[0], q[1]); return Math.atan2(P[1] - C[1], P[0] - C[0]) * 180 / Math.PI; };
        if (cur && Math.hypot(cur[0] - e0[0], cur[1] - e0[1]) > 0.01) line('CUT', T(cur[0], cur[1]), T(e0[0], e0[1]));
        const s0 = ang(e1), s1 = ang(e0); ent('ARC', 'CUT', [[10, C[0]], [20, C[1]], [30, 0], [40, rr], [50, s0], [51, s1]]); cur = e1; }
    });
    if (g.contour.length && cur) { const st = g.contour[0]; if (Math.hypot(cur[0] - st[1], cur[1] - st[2]) > 0.01) line('CUT', T(cur[0], cur[1]), T(st[1], st[2])); }
    g.polys.forEach(pl => { for (let i = 1; i < pl.pts.length; i++) line(pl.layer, T(...pl.pts[i - 1]), T(...pl.pts[i])); if (pl.closed && pl.pts.length > 2) line(pl.layer, T(...pl.pts[pl.pts.length - 1]), T(...pl.pts[0])); });
    g.circles.forEach(c => circle(c.layer, T(c.x, c.y), c.r));
    g.lines.forEach(l => line(l.layer, T(...l.a), T(...l.b)));
    const ctr = T(L / 2, W / 2), th = Math.max(8, Math.min(30, Math.min(L, W) / 8));
    text([ctr[0] - th * 3, ctr[1]], th, r.no + '. ' + r.name);
    text([ctr[0] - th * 3, ctr[1] - th * 1.6], th * 0.7, fmt(r.cL) + 'x' + fmt(r.cW) + (r.ops && r.ops.groove ? ' kanal ' + fmt(r.ops.groove.w) + 'x' + fmt(r.ops.groove.d) : ''));
  };
  if (mode === 'sheets') {
    const lay = Array.isArray(opt.lay) ? opt.lay : null, nests = {};
    const nestOf = gi => nests[gi] || (nests[gi] = packMaterial(cut.groups[gi], S, opt.nest));
    let oy = 0;
    cut.groups.forEach((g, gi) => {
      const M = g.mat, byNo = {}; g.rows.forEach(r => { byNo[r.no] = r; });
      const pc2 = (n, x, y, rot) => { const r = byNo[n]; return r ? { r, x: +x || 0, y: +y || 0, rot: !!rot, h: rot ? r.cL : r.cW } : null; };
      const Lg = lay && lay.find(x => x && x.matId === M.id && Array.isArray(x.boards));
      let boards;
      if (Lg) boards = Lg.boards.map((b, bi) => ({ L: +b.L > 0 ? +b.L : M.L, W: +b.W > 0 ? +b.W : M.W, q: !!b.q, name: String(b.name || 'List ' + (bi + 1)), pieces: (b.pieces || []).map(p => pc2(p.n, p.x, p.y, p.r)).filter(Boolean) }));
      else { const N = nestOf(gi); if (!N) return; boards = N.sheets.map((sh, si) => ({ L: M.L, W: M.W, q: false, name: 'List ' + (si + 1) + ' / ' + N.sheets.length, pieces: sh.placed.map(p => pc2(p.no, p.x, p.y, p.rot)).filter(Boolean) })); }
      boards = boards.filter(b => b.pieces.length);
      if (!boards.length) return;
      const H = Math.max(...boards.map(b => b.W)), nq = boards.filter(b => b.q).length;
      let ox = 0;
      text([0, oy + H + 60], 40, M.name + ' ' + fmt(M.t) + ' mm — ' + (boards.length - nq) + ' list' + (nq ? ' + ' + nq + ' qalıq' : ''));
      boards.forEach(b => {
        [[0, 0, b.L, 0], [b.L, 0, b.L, b.W], [b.L, b.W, 0, b.W], [0, b.W, 0, 0]].forEach(([a, c, d, e]) => line('SHEET', [ox + a, oy + c], [ox + d, oy + e]));
        text([ox, oy - 50], 30, b.name);
        // xəritədə y aşağı gedir (yuxarı kənardan), DXF-də yuxarı — şəkil xəritədəki kimi görünsün deyə çevrilir
        b.pieces.forEach(p => place(p.r, ox + p.x, oy + b.W - p.y - p.h, p.rot));
        ox += b.L + 300;
      });
      oy += H + 500;
    });
  } else {
    let ox = 0, oy = 0, rowH = 0; const maxW = 6000;
    cut.groups.forEach(g => {
      text([0, oy + 40], 40, g.mat.name + ' ' + fmt(g.mat.t) + ' mm'); oy += 120;
      g.rows.forEach(r => { for (let q = 0; q < r.qty; q++) { if (ox + r.cL > maxW && ox > 0) { ox = 0; oy += rowH + 80; rowH = 0; } place(r, ox, oy, false); ox += r.cL + 80; rowH = Math.max(rowH, r.cW); } });
      ox = 0; oy += rowH + 300; rowH = 0;
    });
  }
  const layers = Object.keys(LAY).map(n => ['0', 'LAYER', '2', n, '70', '0', '62', String(LAY[n]), '6', 'CONTINUOUS']).flat();
  return ['0', 'SECTION', '2', 'HEADER', '9', '$ACADVER', '1', 'AC1009', '9', '$DWGCODEPAGE', '3', 'ANSI_1252', '9', '$INSUNITS', '70', '4', '0', 'ENDSEC',
    '0', 'SECTION', '2', 'TABLES', '0', 'TABLE', '2', 'LAYER', '70', String(Object.keys(LAY).length), ...layers, '0', 'ENDTAB', '0', 'ENDSEC',
    '0', 'SECTION', '2', 'ENTITIES', ...E, '0', 'ENDSEC', '0', 'EOF'].join('\r\n');
}
// Mətbəx modullarının standartları (mm). H — korpus + ayaq (səthsiz), D — qapı daxil
const KSTD = {
  base: { name: 'alt modul', W: [150, 200, 300, 400, 450, 500, 600, 800, 900, 1000, 1200], H: [820, 850, 870], D: [560, 580, 600], Wr: [150, 1200], Hr: [760, 920], Dr: [450, 650], elev: [0, 0] },
  wall: { name: 'üst modul', W: [150, 200, 300, 400, 450, 500, 600, 800, 900, 1000, 1200], H: [360, 580, 720, 920], D: [300, 320, 350], Wr: [150, 1200], Hr: [280, 1000], Dr: [250, 400], elev: [1300, 2100], elevStd: [1400, 1450, 1500] },
  tall: { name: 'penal', W: [400, 450, 500, 600], H: [2070, 2170, 2370], D: [560, 580, 600], Wr: [300, 1300], Hr: [1800, 3000], Dr: [450, 650], elev: [0, 0] },
  ftop: { name: 'soyuducu üstü qutu', W: [600, 650, 696, 700], H: [200, 250, 300], D: [560, 580, 600], Wr: [300, 1300], Hr: [100, 1300], Dr: [250, 700], elev: [1000, 2800], elevStd: [1850, 1900, 1950] },
  ant: { name: 'antresol', W: [300, 400, 450, 500, 600, 800, 900], H: [300, 350, 400, 450], D: [320, 580], Wr: [150, 1300], Hr: [150, 900], Dr: [250, 650], elev: [1700, 3000], elevStd: [2140, 2170, 2200] } };
const kitchenOf = c => { const P0 = PRESETS[c && c.kind]; return P0 && P0.kitchen ? P0.kitchen : null; };
function kitchenWarn(cab, warn, hw, W, D) {
  const kt = kitchenOf(cab), K = kt && KSTD[kt]; if (!K) return warn;
  const nm = 'Mətbəx ' + K.name;
  (cab.kfix || []).forEach(k => warn.push(nm + ': ' + { W: 'en', H: 'hündürlük', D: 'dərinlik', elev: 'asılma hündürlüyü' }[k] + ' standart həddə gətirildi (' + (k === 'elev' ? K.elev : K[k + 'r']).join('–') + ' mm)'));
  if (!isCornerKind(cab.kind) && !K.W.includes(Math.round(cab.W))) warn.push(nm + ': en ' + cab.W + ' mm qeyri-standartdır — adətən ' + K.W.join(', ') + ' mm');
  if (!K.H.includes(Math.round(cab.H)) && kt !== 'base') warn.push(nm + ': hündürlük adətən ' + K.H.join(' / ') + ' mm');
  if (kt === 'base' && cab.worktop && cab.worktop.on) { const tot = cab.H + cab.worktop.t; if (tot < 840 || tot > 930) warn.push(nm + ': səthlə birlikdə ' + tot + ' mm — rahat iş hündürlüyü 850–910 mm'); }
  if (kt === 'wall' && cab.elev && cab.elev < 1400) warn.push(nm + ': səthdən məsafə azdır — üst modulun altı adətən döşəmədən 1400–1500 mm (səthdən 550–650 mm)');
  if (cab.worktop && cab.worktop.on) hw.worktop = (hw.worktop || 0) + W;
  return warn;
}
// qapının əlavələri (bütün qapı növləri üçün): zamok (sərbəst kənarda), fasadın rəngi
/* Qapıya güzgü və ya şüşə pəncərə — bütün petləli qapılarda (şkaf, mətbəx, dəhliz, TV, sərbəst panel qapıları).
   gz: 'mir' — LDSP/MDF qapının üzünə güzgü yapışdırılır: gzs 'out' (çöldə — standart) | 'in' (içəridə), gzm — kənardan boşluq (mm; yoxdursa çöldə 0, içəridə 60 — petlə kasası), gzt — tonu
       'win' — qapıda pəncərə frezlənir, arxadan şüşə və ya güzgü qoyulur: gzf — çərçivənin eni (70), gzg — şüşənin növü (şəffaf), gzn — pəncərə sayı (1 | 2 üst-üstə) */
const GZ_TYPES = [['', 'Yoxdur'], ['mir', 'Güzgü yapışdırılır'], ['win', 'Pəncərə (şüşə / güzgü)']];
const GZ_SIDE = [['out', 'Çöldə (standart)'], ['in', 'İçəridə']];
const GZ_IN_MIN = 60, GZ_WIN_F = 70, GZ_WIN_RB = 10;   // içəridə: petlə kasasından boşluq; pəncərə çərçivəsi; şüşə pəncərədən hər tərəfə 10 mm böyük (arxadan tutqacla)
function normGlaze(m, r) {
  const keys = ['gz', 'gzs', 'gzm', 'gzt', 'gzf', 'gzg', 'gzn'], src = {}; keys.forEach(k => { src[k] = m[k]; delete r[k]; });
  if (src.gz !== 'mir' && src.gz !== 'win') return r;
  r.gz = src.gz;
  if (src.gz === 'mir') { if (src.gzs === 'in') r.gzs = 'in'; if (src.gzm !== undefined && src.gzm !== '' && src.gzm !== null && isFinite(+src.gzm)) r.gzm = clamp(num(src.gzm), 0, 400); if (src.gzt && KUPE_MT[src.gzt]) r.gzt = src.gzt; }
  else { if (num(src.gzf) > 0) r.gzf = clamp(num(src.gzf), 30, 400); if (GLASS_IDS.includes(src.gzg) && src.gzg !== 'clear') r.gzg = src.gzg; if (+src.gzn === 2) r.gzn = 2; }
  return r;
}
function glazeOf(g) {
  if (!g || !g.gz) return null;
  return g.gz === 'mir' ? { t: 'mir', side: g.gzs === 'in' ? 'in' : 'out', m: g.gzm !== undefined ? g.gzm : g.gzs === 'in' ? GZ_IN_MIN : 0, mt: g.gzt || '' }
    : { t: 'win', f: g.gzf || GZ_WIN_F, gl: g.gzg || 'clear', n: g.gzn === 2 ? 2 : 1 };
}
function doorGlaze(p, g, dw, dh, hw, ops, W1) {
  const G = glazeOf(g); if (!G) return;
  hw.kacc = hw.kacc || {};
  if (G.t === 'mir') {
    const e = Math.max(G.m, 1), w = r05(dw - 2 * e), h = r05(dh - 2 * e);
    if (w < 60 || h < 60) { if (W1) W1(p.name + ': güzgü üçün yer qalmır — kənar boşluğu azaldın'); return; }
    p.mirror = ops.mirror = { side: G.side, x0: r05(e), y0: r05(e), w, h, mt: G.mt };
    p.gorders = [{ kind: 'mir', glass: 'mirror', gcol: G.mt ? KUPE_MT[G.mt].toLowerCase() : undefined, w: dw, h: dh, gw: w, gh: h, prof: 0, side: G.side }];
    hw.kacc.mirGlue = (hw.kacc.mirGlue || 0) + 1;
  } else {
    const f = Math.min(G.f, (Math.min(dw, dh) - 60) / 2), n = G.n, ww = r05(dw - 2 * f), wh = r05((dh - (n + 1) * f) / n);
    if (f < 30 || ww < 60 || wh < 60) { if (W1) W1(p.name + ': qapı pəncərə üçün çox kiçikdir'); return; }
    p.wins = ops.wins = Array.from({ length: n }, (_, i) => ({ x0: r05(f), y0: r05(f + i * (wh + f)), w: ww, h: wh, gl: G.gl, gw: r05(ww + 2 * GZ_WIN_RB), gh: r05(wh + 2 * GZ_WIN_RB) }));
    p.gorders = p.wins.map(q => ({ kind: 'win', glass: G.gl, w: dw, h: dh, gw: q.gw, gh: q.gh, prof: 0 }));
    delete ops.cnc;   // pəncərəli qapıda CNC naxışı açılmır
    hw.kacc.winCut = (hw.kacc.winCut || 0) + n; hw.kacc.glassClip = (hw.kacc.glassClip || 0) + n * 8;
  }
  p.glaze = G;
}
function doorExtras(dp, md, hw, hinge, dw, dh, cab) {
  if (md.col) { dp.col = md.col; dp.colName = md.colName || ''; }
  if (md.lock && LOCK_BY[md.lock.t]) {
    const t = md.lock.t, free = hinge === 'L' ? dw - 22 : 22, wall = cab && (cab.krole === 'wall' || cab.krole === 'ant');
    const v = md.lock.y > 0 ? clamp(md.lock.y, 30, dh - 30) : r05(wall ? Math.min(120, dh / 2) : Math.max(dh / 2, dh - 120));
    dp.lock = { t, u: r05(free), v, d: t === 'cam' ? 19 : 0, name: LOCK_BY[t].name, side: hinge === 'L' ? 'R' : 'L', auto: !(md.lock.y > 0) };
    dp.ops = Object.assign({}, dp.ops || {}, { lock: dp.lock });
    hw.locks = hw.locks || {}; hw.locks[t] = (hw.locks[t] || 0) + 1;
  }
}
// ── Qapılar rejimi: bütün qapıların siyahısı + yoxlama qaydaları ──
// hər qapı: harada (şkaf / mətbəx: alt, üst, penal…), ölçü, görünüş, petlə, zamok və problemlər (fix — bir toxunuşla düzəliş)
const DOOR_KIT = { base: 'Alt modullar', wall: 'Üst modullar', tall: 'Penallar', ant: 'Antresollar', ftop: 'Soyuducu üstü' };
// ── Qapıların rəngi birdən: bütün mebel növlərində (şkaf, mətbəx, generatorlar) — qrup üzrə (alt / üst / antresol / penal / digər)
const FAC_GROUPS = [['all', 'Hamısı'], ['base', 'Alt modullar'], ['wall', 'Üst modullar'], ['ant', 'Antresollar'], ['tall', 'Penallar'], ['cab', 'Digər mebellər']];
function facGroupOf(c) {
  const k = kitchenOf(c);
  if (k === 'base' || k === 'wall' || k === 'ant') return k;
  if (k === 'tall' || k === 'ftop') return 'tall';
  return /penal/i.test(String((c && c.name) || '')) ? 'tall' : 'cab';
}
// qrupdakı şkafların fasadı = v; qapıların, siyirmə fasadlarının, dekor panellərin ayrıca rəngi silinir (hamısı eyni olsun)
// opt.deco — dekor yan panellər, plankalar və fasad rəngli digər hissələr də dəyişir; yoxsa (standart) yalnız qapılar və siyirmə üzləri,
// qalanları köhnə rəngdə saxlanır (yan panel / «bakavin» qapı ilə dəyişmir)
function setDoorColor(project, S, grp, v, opt) {
  const out = { n: 0, doors: 0, kept: 0 }; if (!project || !Array.isArray(project.cabinets) || !(S.materials || []).some(m => m.id === v)) return out;
  const deco = !!(opt && opt.deco), isF = q => q.group === 'door' || q.name === 'Siyirmə fasadı' || (q.group === 'drawer' && q.mat === 'facade'), isD = q => q.group === 'trim' || /^side:/.test(q.key || '');
  project.cabinets.forEach((c, i) => {
    if (grp !== 'all' && facGroupOf(c) !== grp) return;
    let parts = []; try { parts = build(c, S).parts; } catch (e) { /* yox */ }
    const F0 = c.facade, M = c.mods || {};
    parts.filter(q => q.key && (isF(q) || (deco && isD(q)))).forEach(q => { const m = M[q.key]; if (!m) return; if (m.matId || m.col) out.doors++; delete m.matId; delete m.col; delete m.colName; if (!Object.keys(m).length) delete M[q.key]; });
    // dekor yan panel və plankalar köhnə rəngdə qalır (öz rəngi verilməyibsə)
    if (!deco && F0 && F0 !== v) parts.filter(q => q.key && isD(q) && q.mat === 'facade' && !q.matId).forEach(q => { M[q.key] = Object.assign({}, M[q.key], { matId: F0 }); out.kept++; });
    if (Object.keys(M).length) c.mods = M;
    c.facade = v;
    if (c.gen && c.gen.dmat) c.gen.dmat = '';
    if (Array.isArray(c.panels)) c.panels.forEach(fp => { if (!fp) return; const door = fp.fac || fp.hw === 'door' || fp.hw === 'drawer';
      if (door) { if (fp.mat !== 'facade' && fp.mat !== 'body' && fp.mat !== 'back') { fp.mat = 'facade'; out.doors++; } }
      else if (deco && fp.facPin) { fp.mat = 'facade'; delete fp.facPin; }
      else if (fp.mat === 'facade' && !deco && F0 && F0 !== v && (S.materials || []).some(m => m.id === F0)) { fp.mat = F0; fp.facPin = true; out.kept++; } });
    project.cabinets[i] = normCabinet(c, S); out.n++;
  });
  // mətbəx qurucusu yenidən quranda da bu rənglər qalsın
  const C = project.kit && project.kit.col;
  if (C && out.n) {
    const old = C.fac;
    if (grp === 'all') { C.fac = v; C.facU = ''; C.facT = ''; }
    else if (grp === 'base') { if (!C.facU) C.facU = old; if (!C.facT) C.facT = old; C.fac = v; }
    else if (grp === 'wall') C.facU = v;
    else if (grp === 'tall') C.facT = v;
  }
  return out;
}
function doorHingeN(h, w, rec) { const n = h <= 900 ? 2 : h <= 1600 ? 3 : h <= 2000 ? 4 : 5; return rec && w > 500 && h > 1000 && h <= 2000 ? n + 1 : n; }
function doorCheck(project, S) {
  const out = [], cabs = (project && project.cabinets) || [];
  cabs.forEach((c, ci) => {
    let b; try { b = build(c, S); } catch (e) { return; }
    const kit = kitchenOf(c), mat0 = b.mats ? b.mats.facade : matById(S, c.facade), MD = c.mods || {};
    const horiz = b.parts.filter(p => p.group !== 'door' && p.box && p.box.sx > p.box.sy * 3 && p.box.sz > 80 && /Rəf|korpusun üstü|Antresol alt/.test(p.name));
    // sərbəst panellərdən (dəhliz, TV divarı, öz forması) qapılar da — onları panelin öz ayarında dəyişirlər
    const doors = b.parts.filter(p => p.group === 'door' || (p.fhw === 'door' && p.box));
    doors.forEach((p, di) => {
      const md = (p.key && MD[p.key]) || {}, mat = p.matId ? matById(S, p.matId) : mat0, w = r05(p.dim ? p.dim.w : p.box.sx < 40 && p.box.sz > p.box.sx ? p.box.sz : p.box.sx), h = r05(p.dim ? p.dim.h : p.box.sy), style = p.style || 'flat';
      const fr = p.fhw === 'door', oh = fr && p.ops && p.ops.hinges;
      const hg = fr ? (oh ? { n: oh.pos.length, pos: oh.pos, side: oh.side } : null) : p.hinges, iss = [], E = (lvl, msg, fix) => iss.push({ lvl, msg, fix: fix || null });
      const appl = c.appl === 'dw' || c.appl === 'wm';
      const cnc = p.ops && p.ops.cnc, hd = p.handle, lk = p.lock;
      // 1) ölçü
      if (w < 100 || h < 100) E('err', 'Qapı çox kiçikdir (' + fmt(w) + '×' + fmt(h) + ' mm) — ən azı 100×100 mm');
      if (!appl && !p.lift && w > 700) E('err', 'Qapı eni ' + fmt(w) + ' mm — 700 mm-dən enli qapı petlədən sallanar; qapı sayını artırın');
      else if (!appl && !p.lift && w > 600) E('warn', 'Qapı eni ' + fmt(w) + ' mm — 600 mm-dən enli qapı ağır olur');
      if (h > 2400) E('err', 'Qapı hündürlüyü ' + fmt(h) + ' mm — 2400 mm-dən hündür qapı əyilir; antresolla bölün');
      else if (h > 2000 && style === 'flat' && (mat.t || 18) < 18) E('warn', 'Hündür qapı (' + fmt(h) + ' mm) nazik materialdan — əyilə bilər');
      if (p.lift && h > 900) E('warn', 'Qaldırıcı mexanizmli qapı ' + fmt(h) + ' mm — qaldırıcılar adətən 900 mm-ə qədər qapı götürür');
      if (!p.lift && !appl && kit === 'wall' && w > h * 1.4) E('info', 'Enli, alçaq üst qapı — yuxarı açılan (qaldırıcı) mexanizm daha rahatdır');
      if (p.sizeMod) { const a = p.auto || {}; E('info', 'Ölçü əl ilə dəyişdirilib (avtomatik: ' + fmt(a.w) + '×' + fmt(a.h) + ')', { t: 'resetSize' });
        if ((b.warn || []).some(x => /qonşu fasada dəyir|şkafdan kənara/.test(x) && x.includes(fmt(p.box.sx) + '×' + fmt(p.box.sy)))) E('err', 'Əl ilə yazılan ölçü qonşu fasada və ya şkafdan kənara çıxır', { t: 'resetSize' }); }
      // 2) petlələr
      if (hg && !p.lift && !appl) {
        const need = doorHingeN(h, w), rec = doorHingeN(h, w, 1), pos = hg.pos || [];
        if (hg.n < need) E('err', 'Petlə azdır: ' + hg.n + ' ədəd — ' + fmt(h) + ' mm qapıya ən azı ' + need + ' lazımdır', { t: 'hingeN', n: need });
        else if (hg.n < rec) E('warn', 'Enli qapı (' + fmt(w) + ' mm) ağırdır — ' + rec + ' petlə tövsiyə olunur (indi ' + hg.n + ')', { t: 'hingeN', n: rec });
        if (pos.some(v => v < 40 || v > h - 40)) E('warn', 'Petlə qapının kənarına çox yaxındır (40 mm-dən az)', { t: 'hingeAuto' });
        for (let k = 1; k < pos.length; k++) if (pos[k] - pos[k - 1] < 70) { E('err', 'İki petlə bir-birinə çox yaxındır (' + fmt(pos[k] - pos[k - 1]) + ' mm)', { t: 'hingeAuto' }); break; }
        // petlənin platası yan panelə vurulur — sabit rəf / üfüqi panel həmin hündürlükdə olmasın
        const hx = hg.side === 'L' ? p.box.x : p.box.x + p.box.sx;
        const hitAt = y => horiz.some(q => q.box.x - 25 < hx && q.box.x + q.box.sx + 25 > hx && y + 25 > q.box.y && y - 25 < q.box.y + q.box.sy && q.box.z + q.box.sz > b.D - 60);
        const hi = pos.findIndex(v => hitAt(p.box.y + v));
        if (hi >= 0) { const np = pos.slice(); let ok = false;
          for (const dv of [50, -50, 80, -80, 120, -120]) { const v = np[hi] = r05(pos[hi] + dv); if (v >= 40 && v <= h - 40 && !hitAt(p.box.y + v) && np.every((q, k) => k === hi || Math.abs(q - v) >= 70)) { ok = true; break; } }
          E('warn', 'Petlə (qapının altından ' + fmt(pos[hi]) + ' mm) rəfin səviyyəsinə düşür — petlənin platası rəfə dəyir', ok ? { t: 'hingePos', pos: np.slice().sort((a, z) => a - z) } : null); }
      }
      // 3) şüşə və profil
      if (style === 'glass') { if (h > 1600 || w > 600) E('warn', 'Çərçivəsiz şüşə qapı ' + fmt(w) + '×' + fmt(h) + ' — böyük və ağırdır, alüminium çərçivə tövsiyə olunur', { t: 'style', v: 'alu' });
        if (w * h / 1e6 * 2.5 * 4 > 12) E('info', 'Şüşə qapının çəkisi ~' + (w * h / 1e6 * 10).toFixed(1) + ' kq — şüşə petləsi ən azı ' + doorHingeN(h, w) + ' ədəd'); }
      if (style === 'alu' && p.order) { const pw = p.order.pw || 20;
        if (p.order.gw < 80 || p.order.gh < 80) E('err', 'Profil çərçivəsi içində şüşəyə yer qalmır (' + fmt(p.order.gw) + '×' + fmt(p.order.gh) + ')', pw === 45 ? { t: 'profW', v: 20 } : null);
        else if (pw === 45 && w < 300) E('warn', 'Enli (45 mm) profil dar qapıda ağır görünür — nazik profil seçin', { t: 'profW', v: 20 });
        if (h > 2200) E('warn', 'Alüminium profilli qapı ' + fmt(h) + ' mm — ortadan arakəsmə (impost) lazımdır'); }
      if ((p.glass === 'mirror' || p.glass === 'lacobel') && style === 'glass') E('info', (p.glass === 'mirror' ? 'Güzgü' : 'Lakobel') + ' çərçivəsiz qapıda arxadan qorunma plyonkası ilə sifariş verin');
      // 3b) güzgü / pəncərə
      const G = p.glaze, hh = hd && !hd.none && !hd.off && Array.isArray(hd.holes) ? hd.holes : [];
      if (G && G.t === 'mir' && p.mirror) { const M = p.mirror, inM = (u, v) => u > M.x0 - 8 && u < M.x0 + M.w + 8 && v > M.y0 - 8 && v < M.y0 + M.h + 8;
        if (M.side === 'in' && M.x0 < 45) E('err', 'İçəridəki güzgü petlə kasasının yerinə düşür — kənardan ən azı 45 mm boşluq lazımdır (indi ' + fmt(M.x0) + ')', { t: 'gzm', v: GZ_IN_MIN });
        if (hh.some(([u, v]) => inM(u, v))) { const e = Math.min(...hh.map(([u]) => Math.min(u, w - u))), need = Math.ceil((e + 20) / 5) * 5;
          E('info', 'Tutacaq ' + (M.side === 'in' ? 'şurupları içəridəki güzgüyə' : 'güzgünün üstünə') + ' düşür — güzgüdə ' + hh.length + ' deşik açılır (sifarişdə yazılıb); istəsəniz güzgünü tutacaqdan uzaqlaşdırın', need < w / 2 - 40 ? { t: 'gzm', v: need } : null); }
        if (M.side === 'out' && lk && inM(lk.u, lk.v)) E('warn', 'Zamok güzgünün üstünə düşür — güzgüdə Ø' + (lk.d || 19) + ' deşik açılmalıdır');
        if (M.side === 'out') E('info', 'Güzgü qapının çöl üzünə neytral silikonla yapışdırılır; qapının çəkisi ~' + (M.w * M.h / 1e6 * 10).toFixed(1) + ' kq artır'); }
      if (G && G.t === 'win' && p.wins) { const f = p.wins[0].x0, inW = (u, v) => p.wins.some(q => u > q.x0 - 5 && u < q.x0 + q.w + 5 && v > q.y0 - 5 && v < q.y0 + q.h + 5);
        if (f < 45) E('err', 'Pəncərənin çərçivəsi dardır (' + fmt(f) + ' mm) — petlə kasası və zamok üçün ən azı 45 mm, tövsiyə 70 mm', { t: 'gzf', v: GZ_WIN_F });
        if (hh.some(([u, v]) => inW(u, v))) E('err', 'Tutacaq pəncərənin (şüşənin) üstünə düşür — tutacağı çərçivəyə köçürün', { t: 'handleEdge', v: Math.max(15, Math.round(f / 2)) });
        if (lk && inW(lk.u, lk.v)) E('err', 'Zamok pəncərənin yerinə düşür — çərçivəni enləşdirin', { t: 'gzf', v: Math.max(GZ_WIN_F, 60) });
        if ((mat.t || 18) < 16) E('warn', 'Pəncərəli qapı nazik materialdan (' + fmt(mat.t) + ' mm) — çərçivə zəif olur, 18 mm tövsiyə olunur');
        if (md.style === 'cnc') E('info', 'Pəncərəli qapıda xonça (CNC) naxışı açılmır'); }
      // 4) xonça
      if (md.style === 'cnc' && !cnc && p.key && !(G && G.t === 'win')) E('err', 'Qapı xonça üçün çox kiçikdir — xonça açılmayacaq', { t: 'style', v: 'flat' });
      if (cnc) { const want = md.cnc && md.cnc.f > 0 ? md.cnc.f : 0;
        if (want && cnc.f < want - 0.5) E('warn', 'Xonça qapıya sığmadı — kənar məsafə ' + fmt(want) + ' → ' + fmt(cnc.f) + ' mm endirildi', { t: 'cncF', v: cnc.f });
        if (w < 250) E('warn', 'Dar qapıda (' + fmt(w) + ' mm) naxışlı xonça xırda görünür — sadə çərçivə seçin');
        if ((mat.t || 18) < 16) E('err', 'Xonça üçün fasad ən azı 16 mm olmalıdır (indi ' + fmt(mat.t) + ' mm)');
        if (!isMdf(mat)) E('info', 'Xonça adətən MDF üzərində freze olunur — fasad materialı: ' + (mat.name || '')); }
      // 5) zamok
      if (lk) {
        if (style === 'glass' && lk.t === 'cam') E('err', 'Çərçivəsiz şüşədə Ø19 deşik açılmır — şüşə qapı kilidi seçin', { t: 'lock', v: 'glass' });
        if (style !== 'glass' && lk.t === 'glass') E('warn', 'Şüşə qapı kilidi taxta qapıya uyğun deyil — mebel kilidi seçin', { t: 'lock', v: 'cam' });
        if (style === 'alu' && lk.t === 'cam') E('warn', 'Alüminium profildə Ø19 deşik üçün profil eni azdır — elektron və ya maqnit kilid seçin', { t: 'lock', v: 'magnet' });
        if (hd && !hd.none && !hd.off && hd.v >= 0 && Math.abs(lk.v - hd.v) < (hd.orient === 'h' ? 20 : (hd.len || 0) / 2) + 30) E('err', 'Zamok tutacağa dəyir (zamok ' + fmt(lk.v) + ', tutacaq ' + fmt(hd.v) + ' mm)', { t: 'lockAuto' });
        if (lk.t === 'push' && hd && !hd.none) E('info', 'Basmalı kilid tutacaqsız (push-open) qapılarda istifadə olunur');
      }
      // 6) tutacaq
      if (hd && !hd.off && !hd.none && hd.fits === false) E('err', 'Tutacaq qapıdan uzundur', hd.orient === 'v' ? { t: 'handleH' } : null);
      if (!appl && !p.lift && (!hd || hd.off) && !(c.gola) && !(c.elev > 0 && (c.fdrop || c.golaU))) E('info', 'Tutacaq yoxdur — push-open və ya gola profil olmalıdır');
      const sig = [style, fmt(w), fmt(h), p.col || mat.id, cnc ? cnc.p + (cnc.gold ? '*' : '') : '', p.glass || '', p.prof ? p.prof.c + p.prof.w : '', (p.edges || []).join('.'), hd && hd.m ? hd.m.id || hd.m.name : hd && hd.none ? 'push' : '-', lk ? lk.t : '', G ? G.t + (G.side || '') + (G.m != null ? G.m : '') + (G.f || '') + (G.gl || '') + (G.n || '') + (G.mt || '') : ''].join('|');
      out.push({ ci, cab: c.name, cid: c.id, kit, grp: kit ? 'kitchen' : 'cab', zone: kit ? (DOOR_KIT[kit] || 'Mətbəx') : 'Şkaflar', key: fr ? null : p.key || null, pkey: fr ? p.key : null, free: fr, di, name: p.name, w, h, style, mat: mat.name, matId: mat.id, col: p.col || null, colName: p.colName || '',
        hinge: p.hinge || p.hingeLoc || null, hingeN: hg ? hg.n : 0, hingePos: hg ? hg.pos : [], lift: !!p.lift, appl, cnc: cnc ? cnc.p : null, gold: !!(cnc && cnc.gold), glass: p.glass || null, prof: p.prof || null, glaze: G || null, mirror: p.mirror || null, wins: p.wins || null,
        hood: c.kind === 'wallHood' || c.krole === 'hood' || /aspirator/i.test(c.name || ''), lock: lk ? lk.t : null, handle: hd && hd.m ? hd.m.name : hd && hd.none ? 'push-open' : null, edges: p.edges, absY: r05((c.elev || 0) + p.box.y), absTop: r05((c.elev || 0) + p.box.y + p.box.sy), corner: !p.key && !fr, sig, issues: iss });
    });
  });
  // mətbəx: üst modulların qapılarının altı, alt modulların qapılarının üstü bir xəttdə olsun
  [['wall', 'absY', 'aşağı kənarı', 'Üst modulların qapıları'], ['base', 'absTop', 'yuxarı kənarı', 'Alt modulların qapıları']].forEach(([k, f, nm, lbl]) => {
    const L = out.filter(d => d.kit === k && !d.appl && !d.hood); if (L.length < 2) return;
    const cnt = {}; L.forEach(d => { cnt[d[f]] = (cnt[d[f]] || 0) + 1; });
    const main = +Object.keys(cnt).sort((a, z) => cnt[z] - cnt[a])[0];
    L.forEach(d => { if (Math.abs(d[f] - main) > 2) d.issues.push({ lvl: 'warn', msg: lbl + ' bir xəttdə deyil: bu qapının ' + nm + ' ' + fmt(d[f]) + ' mm, digərlərinin ' + fmt(main) + ' mm', fix: null }); });
  });
  out.forEach(d => { d.lvl = d.issues.some(x => x.lvl === 'err') ? 'err' : d.issues.some(x => x.lvl === 'warn') ? 'warn' : 'ok'; });
  return out;
}
// Məntiqi yoxlama: çəkilən şkafda konstruktiv səhvlər — hər birinin 3D-də yeri (şkafın öz koordinatında), səviyyəsi və mümkün düzəlişi
function logicIssues(c, b, S) {
  const out = [], add = (lvl, msg, at, fix, anchor, key) => out.push({ lvl, msg, at, fix: fix || null, anchor: anchor || '', key: key || null });
  if (!b || !b.parts || isFreeKind(c.kind)) return out;
  const t = b.t || 18, span = t <= 16 ? 800 : t < 22 ? 900 : 1100, front = q => q.box.z + q.box.sz;
  const secOf = x => (b.secs || []).find(sc => x >= sc.x0 - 1 && x <= sc.x0 + sc.w + 1);
  // 1) uzun rəf əyilir
  const longSh = new Map();
  b.parts.forEach(q => { if (!q.box || !/^sh:/.test(q.key || '') || q.box.sx <= span) return; const sc = secOf(q.box.x + q.box.sx / 2); const k = sc ? sc.i : -1; if (!longSh.has(k)) longSh.set(k, []); longSh.get(k).push(q); });
  longSh.forEach((L, si) => { const q = L[0];
    add('warn', (si >= 0 ? 'Bölmə ' + (si + 1) + ': ' : '') + 'rəf ' + fmt(Math.round(q.box.sx)) + ' mm uzundur — ' + fmt(t) + ' mm material ' + span + ' mm-dən uzun olanda yük altında ortadan əyilir. Bölməni ortadan dikmə ilə bölün.',
      [q.box.x + q.box.sx / 2, q.box.y + q.box.sy, front(q)], si >= 0 ? { t: 'split', si, label: 'Bölməni ikiyə böl' } : null, 'sec' + si, q.key); });
  // 2) asılqan borusu uzun / dərinlik az
  (b.secs || []).forEach(sc => { if (!sc.rod) return; const mid = [sc.x0 + sc.w / 2, sc.rod.y, (b.D || 0) / 2];
    if (sc.w > 1000) add('warn', 'Bölmə ' + (sc.i + 1) + ': asılqan borusu ' + fmt(Math.round(sc.w)) + ' mm — 1000 mm-dən uzun boru paltarın ağırlığından əyilir. Ortadan tutucu qoyun və ya bölməni bölün.', mid, { t: 'split', si: sc.i, label: 'Bölməni ikiyə böl' }, 'rod' + sc.i);
    if ((b.D || 0) < 530) add('err', 'Bölmə ' + (sc.i + 1) + ': asılqan üçün dərinlik ' + fmt(Math.round(b.D)) + ' mm — çiyinlik 450–500 mm enindədir, qapı bağlanmaz. Ən azı 550 mm olmalıdır.', mid, c.depthMode === 'total' || !c.depthMode ? { t: 'D', v: 580, label: 'Dərinliyi 580 mm et' } : null, 'rod' + sc.i); });
  // 3) rəflər çox sıx (əşya sığmır)
  (b.secs || []).forEach(sc => { const ys = (sc.shelves || []).slice().sort((a, z) => a - z); if (ys.length < 2) return; let mn = 1e9, at = 0;
    for (let k = 1; k < ys.length; k++) { const g = ys[k] - ys[k - 1] - t; if (g < mn) { mn = g; at = ys[k]; } }
    if (mn < 150 && mn >= 80) add('warn', 'Bölmə ' + (sc.i + 1) + ': rəflər arası cəmi ' + fmt(Math.round(mn)) + ' mm — əl və əşya rahat sığmır (ən azı 150–200 mm).', [sc.x0 + sc.w / 2, at, b.D || 0],
      sc.s && sc.s.mode !== 'manual' && sc.s.shelves > 1 ? { t: 'shelves', si: sc.i, n: sc.s.shelves - 1, label: 'Rəf sayını ' + (sc.s.shelves - 1) + ' et' } : null, 'gap' + sc.i); });
  // 4) hündür, dayaz, yerdə duran şkaf aşa bilər
  if (!(c.elev > 0) && !kitchenOf(c) && b.H > 1500 && b.D > 0 && b.H / b.D > 5.5) add('warn', 'Hündür və dayaz şkaf (' + fmt(b.H) + ' × ' + fmt(b.D) + ' mm) — öndən yük düşəndə aşa bilər. Mütləq divara bərkidin (anker bucağı).', [b.W / 2, b.H - 40, b.D], null, 'tip');
  // 5) qapısız açıq bölmədə siyirmə yoxdursa problem yoxdur; qapı enli bölmədə tək qapı — doorCheck-də
  return out;
}
// qapı qruplaşdırması: eyni ölçü + görünüş + material
function doorGroups(list) { const m = new Map(); list.forEach(d => { const g = m.get(d.sig) || (m.set(d.sig, { sig: d.sig, doors: [], d }), m.get(d.sig)); g.doors.push(d); }); return [...m.values()]; }
function isCornerKind(k) { return typeof k === 'string' && /^corner/.test(k); }
function buildCorner(cab, S) {
  const warn = [], W1 = m => { if (!warn.includes(m)) warn.push(m); };
  const K = cab.corner, bodyM = matById(S, cab.body), facM = matById(S, cab.facade), backM = matById(S, cab.back);
  const t = bodyM.t, tf = facM.t, tb = backM.t, FR = S.edge.front, FA = S.edge.facade, TH = S.edge.thin;
  const diag = K.type === 'diag';
  // dərinlik qapı və arxalıq daxil yazılır (digər modullar kimi) — korpusun öz dərinliyi ondan çıxılır
  const dSub = (cab.doors.type === 'hinged' ? tf + 1 : 0) + (cab.backType === 'dvp' ? tb : 0);
  let W = cab.W, H = cab.H, D = Math.max(150, cab.D - dSub), W2 = K.W2, D2 = diag ? D : (K.D2 > 0 ? Math.max(150, K.D2 - dSub) : D);
  if (W < D2 + 150) { W = D2 + 150; W1('A divarı üzrə en B qanadının dərinliyindən ən azı 150 mm böyük olmalıdır — ' + fmt(W) + ' mm götürüldü'); }
  if (W2 < D + 150) { W2 = D + 150; W1('B divarı üzrə en A qanadının dərinliyindən ən azı 150 mm böyük olmalıdır — ' + fmt(W2) + ' mm götürüldü'); }
  const pt = cab.plinth.type, P = pt === 'none' ? 0 : cab.plinth.h, ys0 = pt === 'legs' ? P : 0, sb = 50;
  const hasDoors = cab.doors.type === 'hinged', gap = S.doorGap, set = S.shelfSetback, fold = !!K.fold && !diag && hasDoors;
  const parts = [], hw = { handleList: {}, pushOpen: 0, cncArea: 0, plinthClips: 0, hingesGlass: 0, hingesAlu: 0, hingesFold: 0, hinges: 0, slides: {}, handles: 0, legs: 0, rodLen: 0, rods: 0, supports: 0, confirmat: 0, backScrews: 0, kupeDoors: 0, kupeRail: 0 };
  const add = p => { p.edges = p.edges || [0, 0, 0, 0]; parts.push(p); return p; };
  const rot = (name, mat, w, h, d, cx, cy, cz, r, extra) => { const c = Math.abs(Math.cos(r)), sn = Math.abs(Math.sin(r)), ex = w * c + d * sn, ez = w * sn + d * c;
    return add(Object.assign({ name, mat, L: h, Wd: w, rot: r, c: { x: cx, y: cy, z: cz }, dim: { w, h, d }, box: { x: cx - ex / 2, y: cy - h / 2, z: cz - ez / 2, sx: ex, sy: h, sz: ez } }, extra || {})); };
  const sideH = H - ys0, yb = P, yt = H - t, inH = yt - yb - t;
  // yan panellər
  add({ name: 'Yan panel', mat: 'body', L: sideH, Wd: D, edges: [FR, 0, 0, 0], box: { x: W - t, y: ys0, z: 0, sx: t, sy: sideH, sz: D } });
  add({ name: 'Yan panel', mat: 'body', L: sideH, Wd: D2, edges: [FR, 0, 0, 0], box: { x: 0, y: ys0, z: W2 - t, sx: D2, sy: sideH, sz: t } });
  hw.confirmat += 8;
  const rodW = diag ? 'none' : K.rod, part = rodW !== 'none';
  const pent = (name, y, th, cut, extra) => {
    const p = add(Object.assign({ name, mat: 'body', L: W - t, Wd: W2 - t, edges: [0, 0, 0, 0], box: { x: 0, y, z: 0, sx: W - t, sy: th, sz: W2 - t } }, extra || {}));
    p.ops = { notches: [{ c: 1, du: W - t - D + cut, dv: W2 - t - D + cut, diag: true }], note: 'diaqonal kənara kromka ' + fmt(Math.hypot(W - t - D + cut, W2 - t - D + cut)) + ' mm' };
    return p;
  };
  // L detal: A qanadı (arxa divar boyu, dərinlik dA) və B qanadı (yan divar boyu, dərinlik dB)
  // joint: A — A tam uzunluqda, B ona söykənir; B — əksinə; cnc — bir parça L (künc kəsiyi CNC-də)
  const J = K.joint || 'A';
  const twoL = (nm, y, dA, dB, edges, extra, jj) => {
    const j = jj || J;
    if (j === 'cnc' && W - t - dB > 20 && W2 - t - dA > 20) {
      const du = W - t - dB, dv = W2 - t - dA;
      const p = add(Object.assign({ name: nm + ' (bütöv L, CNC)', mat: 'body', L: W - t, Wd: W2 - t, edges: [0, 0, 0, 0], box: { x: 0, y, z: 0, sx: W - t, sy: t, sz: W2 - t } }, extra || {}));
      p.ops = { notches: [{ c: 1, du: r05(du), dv: r05(dv) }], note: 'L-forma, bir parça: iç künc kəsiyi ' + fmt(r05(du)) + '×' + fmt(r05(dv)) + ' mm' + (edges[0] ? ', ön kənarlara kromka ' + fmt(r05(du + dv)) + ' mm' : '') };
      hw.cncArea += (W - t) * (W2 - t) / 1e6;
      return;
    }
    if (j === 'B') {
      add(Object.assign({ name: nm + ' (B qanadı)', mat: 'body', L: W2 - t, Wd: dB, edges, box: { x: 0, y, z: 0, sx: dB, sy: t, sz: W2 - t } }, extra || {}));
      if (W - t - dB > 20) add(Object.assign({ name: nm + ' (A qanadı)', mat: 'body', L: W - t - dB, Wd: dA, edges, box: { x: dB, y, z: 0, sx: W - t - dB, sy: t, sz: dA } }, extra || {}));
      return;
    }
    add(Object.assign({ name: nm + ' (A qanadı)', mat: 'body', L: W - t, Wd: dA, edges, box: { x: 0, y, z: 0, sx: W - t, sy: t, sz: dA } }, extra || {}));
    if (W2 - t - dA > 20) add(Object.assign({ name: nm + ' (B qanadı)', mat: 'body', L: W2 - t - dA, Wd: dB, edges, box: { x: 0, y, z: dA, sx: dB, sy: t, sz: W2 - t - dA } }, extra || {}));
  };
  if (diag) { pent('Alt panel', yb, t, 0); pent('Üst panel', yt, t, 0); }
  else { twoL('Alt panel', yb, D, D2, [FR, 0, 0, 0]); twoL('Üst panel', yt, D, D2, [FR, 0, 0, 0]); }
  // arakəsmə (asılqan olan qanadları ayırır)
  if (part) add({ name: 'Arakəsmə', mat: 'body', L: inH, Wd: D2, edges: [FR, 0, 0, 0], box: { x: 0, y: yb + t, z: D, sx: D2, sy: inH, sz: t } });
  // rəflər və asılqan
  const rods = [];
  const hatY = yt - 380 - t, hasHat = hatY > yb + 900;
  // rəflər sığmırsa (alçaq künc şkafı) — sayı azalır, xəbərdarlıq
  const ysFor = n0 => { const nMax = Math.max(0, Math.floor(inH / (t + 40)) - 1), n = Math.min(n0, nMax); if (n < n0) W1('Hündürlük azdır: ' + n0 + ' rəf sığmır — ' + n + ' rəf qoyuldu');
    return Array.from({ length: n }, (_, k) => yb + t + inH * (k + 1) / (n + 1) - t / 2); };
  if (diag) ysFor(K.shelves).forEach(y => { pent('Rəf', y, t, 15); hw.supports += 6; });
  else {
    const zB0 = part ? D + t : D - set;
    const wingA = rodW === 'A' || rodW === 'both', wingB = rodW === 'B' || rodW === 'both';
    const lA = wingA ? (hasHat ? [hatY] : []) : ysFor(K.shelves), lB = wingB ? (hasHat ? [hatY] : []) : ysFor(K.shelves);
    if (!part && !wingA && !wingB) ysFor(K.shelves).forEach(y => { twoL('Rəf', y, D - set, D2 - set, [FR, 0, 0, 0]); hw.supports += 10; });   // L rəf: birləşmə qaydası panellərdəki kimi
    else {   // arakəsməli (asılqan) — qanadlar ayrı
      lA.forEach(y => { add({ name: 'Rəf', mat: 'body', L: W - t, Wd: D - set, edges: [FR, 0, 0, 0], box: { x: 0, y, z: 0, sx: W - t, sy: t, sz: D - set } }); hw.supports += 6; });
      lB.forEach(y => { if (W2 - t - zB0 > 60) { add({ name: 'Rəf', mat: 'body', L: W2 - t - zB0, Wd: D2 - set, edges: [FR, 0, 0, 0], box: { x: 0, y, z: zB0, sx: D2 - set, sy: t, sz: W2 - t - zB0 } }); hw.supports += 4; } });
    }
    const ry = hasHat ? hatY - 60 : yt - 70;
    if (wingA) rods.push({ a: [part ? 0 : D2, ry, D / 2], b: [W - t, ry, D / 2] });
    if (wingB) rods.push({ a: [D2 / 2, ry, part ? D + t : D], b: [D2 / 2, ry, W2 - t] });
    rods.forEach(r => { const l = Math.hypot(r.b[0] - r.a[0], r.b[2] - r.a[2]); hw.rods++; hw.rodLen += l / 1000; });
    if (!part && K.shelves > 0) W1('Künc tərəfdə rəflərin ucu divara bərkidilmiş planka və ya künc tutucusu ilə saxlanır');
  }
  // arxa divar (iki hissə)
  if (cab.backType !== 'none') {
    // list ölçüsünə sığmayan arxalıq şaquli zolaqlara bölünür (birləşmə yeri arakəsmə/rəf üstünə düşür)
    const BM = matById(S, cab.back), bL = BM.L - 2 * S.trim, bW = BM.W - 2 * S.trim, fitsB = (h, w) => (h <= bL && w <= bW) || (h <= bW && w <= bL);
    const backWing = (len, wingB) => {
      const hh = H - P; let k = 1; while (k < 8 && !fitsB(hh, len / k - 1)) k++;
      if (k > 1) W1('Künc şkafın arxa divarı list ölçüsünə sığmır — ' + k + ' hissəyə bölündü (birləşmə yerinə planka qoyun)');
      const w = (len - (k - 1) * 2) / k;
      for (let i = 0; i < k; i++) { const o = i * (w + 2);
        add({ name: 'Arxa divar', mat: 'back', L: r05(hh), Wd: r05(w), box: wingB ? { x: -tb, y: P, z: o, sx: tb, sy: hh, sz: w } : { x: o, y: P, z: -tb, sx: w, sy: hh, sz: tb } }); }
    };
    backWing(W, false); backWing(W2, true);
    hw.backScrews += Math.round((W + W2) / 100) * 2;
  }
  // sokol / ayaqlar
  if (pt === 'panel' && P > 0) {
    if (diag) {
      const ax = W - t, az = D - sb, bx = D - sb, bz = W2 - t, len = Math.hypot(ax - bx, az - bz), r = Math.atan2(bz - az, bx - ax);
      rot('Sokol (ön)', 'body', len, P, t, (ax + bx) / 2, P / 2, (az + bz) / 2, Math.atan2(W2 - D, W - D), { edges: [S.edge.plinth !== undefined ? S.edge.plinth : TH, 0, 0, 0] });
      void r;
    } else {
      add({ name: 'Sokol (ön)', mat: 'body', L: W - t - (D2 - sb - t), Wd: P, edges: [S.edge.plinth !== undefined ? S.edge.plinth : TH, 0, 0, 0], box: { x: D2 - sb - t, y: 0, z: D - sb - t, sx: W - t - (D2 - sb - t), sy: P, sz: t } });
      add({ name: 'Sokol (ön)', mat: 'body', L: W2 - t - (D - sb), Wd: P, edges: [S.edge.plinth !== undefined ? S.edge.plinth : TH, 0, 0, 0], box: { x: D2 - sb - t, y: 0, z: D - sb, sx: t, sy: P, sz: W2 - t - (D - sb) } });
    }
    hw.plinthClips += 6;
  } else if (pt === 'legs' && P > 0) hw.legs += diag ? 5 : 6;
  // qapılar
  const doors = [];
  if (hasDoors) {
    const UB = cab.elev > 0 ? (cab.golaU > 0 ? cab.golaU : cab.fdrop > 0 ? -cab.fdrop : 0) : 0, dh = H - P - gap - UB, dy = P + UB + gap / 2 + dh / 2;
    if (UB > 0) hw.golaU = (hw.golaU || 0) + (W + W2 - 2 * D) / 1000;
    if (diag) {
      const Ld = Math.hypot(W - D, W2 - D), k = K.dD > 0 ? K.dD : (Ld > 650 ? 2 : 1), nx = (W2 - D) / Ld, nz = (W - D) / Ld, r = Math.atan2(nx, nz);
      const A = [W, D], B = [D, W2];
      for (let j = 0; j < k; j++) { const f = (j + 0.5) / k, cx = B[0] + (A[0] - B[0]) * f + nx * (tf / 2 + 1), cz = B[1] + (A[1] - B[1]) * f + nz * (tf / 2 + 1);
        doors.push(rot('Qapı', 'facade', Ld / k - gap, dh, tf, cx, dy, cz, r, { group: 'door', edges: [FA, FA, FA, FA], hingeLoc: k === 1 ? 'R' : (j === 0 ? 'L' : 'R') })); }
    } else {
      // qatlanan qapı: hər qanadda bir qapı; B qapısı divar ucundan (adi petlə), A qapısı B-yə küncdə (90° künc petləsi), tutacaq A-nın sərbəst ucunda
      // ayrı qapılar: iç küncdə L planka (fasad materialından) — qapılar açılanda bir-birinə dəyməsin
      // ayrı qapılar: hər qapının künc ucu o birinin üzündən ən azı CL0 qədər kənarda — hansı açılsa da dəyməsin.
      // planka seçilməyibsə həmin ~2 sm aralıq dar bağlayıcı planka ilə örtülür (yoxsa küncdə yarıq qalır, içərisi görünür)
      const CL0 = tf + 1 + 2, pk0 = K.cplank > 0 ? K.cplank : CL0, auto = !(K.cplank > 0);
      const pk = fold ? 0 : Math.min(pk0, Math.max(0, W - D2 - 150), Math.max(0, W2 - D - tf - 1 - 150));
      if (pk > 0) {
        const nm = auto ? 'Künc bağlayıcı planka' : 'Künc planka';
        rot(nm + ' (A qanadı)', 'facade', pk - gap / 2, dh, tf, D2 + (pk - gap / 2) / 2, dy, D + tf / 2 + 1, 0, { group: 'trim', edges: [FA, FA, FA, FA], cplank: auto ? 'auto' : 'user' });
        rot(nm + ' (B qanadı)', 'facade', pk - gap / 2, dh, tf, D2 + tf / 2 + 1, dy, D + tf + 1 + (pk - gap / 2) / 2, Math.PI / 2, { group: 'trim', edges: [FA, FA, FA, FA], cplank: auto ? 'auto' : 'user' });
        hw.confirmat += 4;
      }
      const CL = fold || pk > 0 ? 0 : CL0;
      const sA = D2 + pk + CL, runA = W - sA, kA = fold ? 1 : K.dA >= 0 ? K.dA : Math.max(1, Math.round(runA / 450));
      const sB = D + tf + 1 + pk + CL, runB = W2 - sB, kB = fold ? 1 : K.dB >= 0 ? K.dB : Math.max(1, Math.round(runB / 450));
      // i — küncdən sayılan qapı; avtomatik: tək qapı kənardan, cüt qapılar ortadan açılır
      const side = (hs, k, i) => (hs[i] === 'c' || hs[i] === 'o') ? hs[i] : (k === 1 ? 'o' : i < k / 2 ? 'c' : 'o');
      const boards = [];   // petlə plankası: qapının petlə kənarı yan panelə düşmürsə, içəridə 100 mm planka (petlə ona vurulur)
      const needB = (wing, s0, s1, sd, len) => { const at = sd === 'c' ? s0 : s1; if (Math.abs(at - len) < 1) return;   // kənar yan paneldədir
        boards.push({ wing, a: sd === 'c' ? s0 : s1 - t, b: sd === 'c' ? s0 + t : s1 }); };
      for (let i = 0; i < kA; i++) { const w = runA / kA, s0 = sA + w * i, sd = fold ? 'c' : side(K.hA || '', kA, i);
        doors.push(rot('Qapı (A qanadı)', 'facade', w - gap, dh, tf, s0 + w / 2, dy, D + tf / 2 + 1, 0, Object.assign({ group: 'door', edges: [FA, FA, FA, FA], hingeLoc: sd === 'c' ? 'L' : 'R', wingIdx: i, wing: 'A', hside: sd }, fold ? { fold: 'leaf' } : {})));
        if (!fold) needB('A', s0, s0 + w, sd, W); }
      for (let i = 0; i < kB; i++) { const w = runB / kB, s0 = sB + w * i, sd = fold ? 'o' : side(K.hB || '', kB, i);
        doors.push(rot('Qapı (B qanadı)', 'facade', w - gap, dh, tf, D2 + tf / 2 + 1, dy, s0 + w / 2, Math.PI / 2, Object.assign({ group: 'door', edges: [FA, FA, FA, FA], hingeLoc: sd === 'c' ? 'R' : 'L', wingIdx: i, wing: 'B', hside: sd }, fold ? { fold: 'main' } : {})));
        if (!fold) needB('B', s0, s0 + w, sd, W2); }
      // eyni tikişdə iki qapı petlələnirsə — bir planka, tikişin ortasında
      const BD = Math.min(100, D - 20, D2 - 20), merged = [];
      boards.forEach(q => { const m = merged.find(o => o.wing === q.wing && o.a < q.b + 1 && q.a < o.b + 1); if (m) { const c = (Math.min(m.a, q.a) + Math.max(m.b, q.b)) / 2; m.a = c - t / 2; m.b = c + t / 2; } else merged.push(Object.assign({}, q)); });
      merged.forEach(q => {
        const bx = q.wing === 'A' ? { x: q.a, y: yb + t, z: D - BD, sx: t, sy: inH, sz: BD } : { x: D2 - BD, y: yb + t, z: q.a, sx: BD, sy: inH, sz: t };
        add({ name: 'Petlə plankası (' + q.wing + ' qanadı)', mat: 'body', L: inH, Wd: BD, edges: [FR, 0, 0, 0], box: bx, hingeBoard: true });
        hw.confirmat += 4;
        // rəflər planka yerində ön kənardan kəsilir
        parts.forEach(p => { if (!/^Rəf/.test(p.name)) return; const b = p.box;
          if (b.x < bx.x + bx.sx && b.x + b.sx > bx.x && b.z < bx.z + bx.sz && b.z + b.sz > bx.z) (p._cut || (p._cut = [])).push({ x0: bx.x - 1, x1: bx.x + bx.sx + 1, z0: bx.z - 1, z1: bx.z + bx.sz + 1 }); });
      });
    }
    doors.forEach(d => { if (d.dim.w > 600) W1('Qapı eni ' + Math.round(d.dim.w) + ' mm — 600 mm-dən enli qapı ağır olur, qapı sayını artırın'); });
  }
  // sağ künc: güzgü
  if (K.side === 'right') parts.forEach(p => {
    p.box.x = W - p.box.x - p.box.sx;
    if (p.c) { p.c.x = W - p.c.x; p.rot = -p.rot; }
    if (p.hingeLoc) p.hingeLoc = p.hingeLoc === 'L' ? 'R' : 'L';
    if (p.ops && p.ops.notches) { const ax = partAxes(p); p.ops.notches.forEach(n => { if (ax.uAx === 'x') n.c ^= 1; else if (ax.vAx === 'x') n.c ^= 2; }); }
  });
  rods.forEach(r => { if (K.side === 'right') { r.a[0] = W - r.a[0]; r.b[0] = W - r.b[0]; } });
  parts.forEach(p => { if (p.ops && p.ops.notches) { const ax = partAxes(p); p.ops.notches.forEach(n => { n.name = cornerName(ax, n.c); }); } });
  parts.forEach(p => { if (!p._cut) return; const b = p.box, ax = partAxes(p);
    const uv = (x, z) => { const P = { x, z }; return [P[ax.uAx] - b[ax.uAx], ax.vAx === 'x' ? x - b.x : (b.z + b.sz) - z]; };
    p.ops = p.ops || {}; p.ops.rcuts = p._cut.map(c => { if (K.side === 'right') c = { x0: W - c.x1, x1: W - c.x0, z0: c.z0, z1: c.z1 };
      const a = uv(c.x0, c.z0), q = uv(c.x1, c.z1); return { u0: r05(Math.min(a[0], q[0])), u1: r05(Math.max(a[0], q[0])), v0: r05(Math.min(a[1], q[1])), v1: r05(Math.max(a[1], q[1])), why: 'petlə plankası' }; });
    delete p._cut; });
  // petlələr və tutacaqlar
  doors.forEach(d => {
    const w = d.dim.w, h = d.dim.h, nH = h <= 1000 ? 2 : h <= 1500 ? 3 : h <= 2000 ? 4 : 5, o = Math.min(S.hingeOffset, h / 4);
    const pos = Array.from({ length: nH }, (_, i) => r05(o + (h - 2 * o) * i / (nH - 1)));
    d.hinge = d.hingeLoc; d.hinges = { side: d.hinge, pos, n: nH, edge: S.hingeEdge, d: 35, custom: false };
    d.ops = { hinges: { side: d.hinge, pos, edge: S.hingeEdge, d: 35 } };
    if (d.fold === 'leaf') { d.hinges.fold = true; d.ops.hinges.fold = true; d.ops.hinges.note = '90° künc petləsi — qonşu qapıya bərkidilir (qatlanan qapı)'; hw.hingesFold += nH; } else hw.hinges += nH;
    if (d.fold === 'main') return;   // qatlanan qapının əsas qapısı tutacaqsızdır — A qapısının tutacağı ilə açılır
    if (cab.elev > 0 && (cab.fdrop > 0 || cab.golaU > 0)) { d.handle = { none: true, off: true }; return; }   // altdan tutulur
    const hd = normHandle(cab.handle);
    if (hd.none) return;
    const pl = placeHandle(hd, 'door', w, h, d.hinge === 'L' ? 'R' : 'L', (cab.elev || 0) + d.c.y - h / 2, cab);
    if (!pl) return;
    d.handle = pl; hw.handles++;
    if (pl.none) { hw.pushOpen++; d.ops.handle = { name: pl.m.name, none: true }; return; }
    const kk = hd.id + '|' + hd.fin + (hd.fin === 'custom' ? hd.col : ''), e = hw.handleList[kk] || (hw.handleList[kk] = { id: hd.id, fin: hd.fin, col: hd.col, q: 0 }); e.q++;
    d.ops.handle = { name: pl.m.name, fin: (FIN_BY[hd.fin] || {}).name, holes: pl.holes.map(([u, v]) => [r05(u), r05(v)]), edge: pl.m.edge, full: pl.m.full, inset: pl.m.t === 'inset', len: pl.len, th: pl.m.th, pos: pl.pos, u: r05(pl.u) };
  });
  parts.forEach(p => { p.L = r05(p.L); p.Wd = r05(p.Wd); });
  for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; if (!(p.L > 0 && p.Wd > 0 && p.box.sx > 0 && p.box.sy > 0 && p.box.sz > 0)) { parts.splice(i, 1); W1('Bəzi detallar bu ölçüyə sığmır — ölçüləri yoxlayın'); } }
  const bT = cab.backType === 'dvp' ? tb : 0, Dt = D + (hasDoors ? tf + 1 : 0) + bT, D2t = D2 + (hasDoors ? tf + 1 : 0) + bT;
  const DtF = Dt, D2tF = D2t; // plan: digər modullar kimi ümumi dərinliklə
  let foot = diag ? [[0, 0], [W, 0], [W, DtF], [D + (hasDoors ? tf : 0), W2], [0, W2]] : [[0, 0], [W, 0], [W, DtF], [D2tF, DtF], [D2tF, W2], [0, W2]];
  if (K.side === 'right') foot = foot.map(([x, z]) => [W - x, z]);
  return { cab, W, H, D, Dtot: Dt, extF: hasDoors ? tf + 1 : 0, extB: bT, Wtot: W, Htot: H, trim: { l: 0, r: 0, top: 0 }, t, tf, tb, P, Y0: P, pt, bottom: 'between', top: 'between',
    innerBot: yb + t, innerTop: yt, mainTop: yt, antY: null, partD: D, shelfD: D - set, zPartFront: D, backInset: 0, zone: 0, secs: [], parts, rods: [], cornerRods: rods, kupe: [], doorsInfo: [],
    worktopL: cornerWorktop(cab, K, W, W2, D, D2, diag, hasDoors ? tf + 1 : 0, cab.backType === 'dvp' ? tb : 0),
    hw, warn: (cab.worktop && cab.worktop.on ? (hw.worktop = (hw.worktop || 0) + W2 - D) : 0, kitchenWarn(cab, warn, hw, W, D)), isKupe: false, isHinged: hasDoors, isCorner: true, corner: Object.assign({}, K, { W2, D2 }), foot, mats: { body: bodyM, facade: facM, back: backM } };
}
// künc şkafının iş səthi (3D): L-forma — iki düzbucaqlı (A qanadı arxa divar boyu, B qanadı yan divar boyu), diaqonalda — bir düzbucaqlı + üçbucaq yox, sadə: iki hissə də arxa divara qədər
function cornerWorktop(cab, K, W, W2, D, D2, diag, front, back) {
  if (!(cab.worktop && cab.worktop.on)) return null;
  const wt = cab.worktop, ov = wt.over || 0, x0 = -back, z0 = -back, zf = D + front + ov, xf = (diag ? D : D2) + front + ov;
  let boxes = [{ x: x0, z: z0, sx: W - x0, sz: zf - z0 }];
  if (W2 > zf + 1) boxes.push({ x: x0, z: zf, sx: xf - x0, sz: W2 - zf });
  if (K.side === 'right') boxes = boxes.map(q => Object.assign({}, q, { x: W - q.x - q.sx }));
  return { t: wt.t, col: wt.col, boxes };
}
// Künc şkafının üstdən görünüşü (plan): x sağa, y yuxarı = divardan uzaqlaşdıqca aşağı
function cornerPrims(b) {
  const P = [], dims = [], K = b.corner, W = b.W, W2 = K.W2, right = K.side === 'right', hgt = Math.max(W2, b.Dtot) + 0;
  const Y = z => hgt - z;
  P.push({ t: 'poly', pts: b.foot.concat([b.foot[0]]).map(([x, z]) => [x, Y(z)]), fill: 'inner', stroke: 'line', sw: 1.2 });
  b.parts.forEach(p => {
    if (p.rot !== undefined) {
      const c = Math.cos(p.rot), s = Math.sin(p.rot), w = p.dim.w / 2, d = p.dim.d / 2;
      const pts = [[-w, -d], [w, -d], [w, d], [-w, d], [-w, -d]].map(([x, z]) => [p.c.x + x * c + z * s, Y(p.c.z - x * s + z * c)]);
      P.push({ t: 'poly', pts, fill: p.group === 'door' ? 'front' : 'board', stroke: p.group === 'door' ? 'door' : 'line', sw: 1 });
      return;
    }
    if (!/Yan panel|Arakəsmə|Sokol/.test(p.name)) return;
    P.push({ t: 'rect', x: p.box.x, y: Y(p.box.z + p.box.sz), w: p.box.sx, h: p.box.sz, fill: /Sokol/.test(p.name) ? 'none' : 'board', stroke: 'line', sw: /Sokol/.test(p.name) ? 0.6 : 1, dash: /Sokol/.test(p.name) ? [4, 3] : null });
  });
  (b.cornerRods || []).forEach(r => P.push({ t: 'line', x1: r.a[0], y1: Y(r.a[2]), x2: r.b[0], y2: Y(r.b[2]), stroke: 'metal', sw: 3, cap: 'round' }));
  // divarlar
  const wx = right ? W : 0;
  P.push({ t: 'line', x1: 0, y1: hgt + 6, x2: W, y2: hgt + 6, stroke: 'ink', sw: 4 });
  P.push({ t: 'line', x1: wx + (right ? 6 : -6), y1: hgt, x2: wx + (right ? 6 : -6), y2: hgt - W2, stroke: 'ink', sw: 4 });
  P.push({ t: 'text', x: W / 2, y: hgt - 40, s: 'A divarı', size: 12, fill: 'muted', anchor: 'middle' });
  P.push({ t: 'text', x: right ? W - 90 : 90, y: hgt - W2 / 2 - 60, s: 'B divarı', size: 12, fill: 'muted', anchor: 'middle', rot: -90 });
  dims.push({ side: 'top', a: 0, b: W, at: hgt, s: String(Math.round(W)), lvl: 0 });
  dims.push({ side: right ? 'right' : 'left', a: hgt - W2, b: hgt, at: wx, s: String(Math.round(W2)), lvl: 0 });
  dims.push({ side: right ? 'left' : 'right', a: hgt - b.D, b: hgt, at: right ? 0 : W, s: fmt(b.D), lvl: 0 });
  if (K.type === 'L') dims.push({ side: 'bottom', a: right ? W - K.D2 : 0, b: right ? W : K.D2, at: hgt - W2, s: fmt(K.D2), lvl: 0 });
  return { prims: P, dims, w: W, h: hgt, x0: 0, plan: true };
}
// Otaq planı: şkafların divarlar boyunca yeri (künc x=0,z=0; A divarı x oxu, B divarı z oxu)
/* ---------- Ölçülmüş otaq: divarlar (daxili üzlə), künclər, divardakı obyektlər ---------- */
// divarlar saat əqrəbi istiqamətində (üstdən baxanda) gedir; A divarı x oxu boyu, otaq onun +z tərəfindədir.
// x — divarın başlanğıcından (otaqdan divara baxanda sol küncdən), y — döşəmədən; ang — divarın sonundakı daxili künc bucağı
const PLAN_OBJ = {
  window: { name: 'Pəncərə', W: 1200, H: 1400, y: 850, D: 250, g: 'open' },
  door: { name: 'Qapı', W: 900, H: 2100, y: 0, D: 0, g: 'open' },
  opening: { name: 'Keçid (arka)', W: 1000, H: 2100, y: 0, D: 0, g: 'open' },
  column: { name: 'Kalon', W: 400, H: 0, y: 0, D: 400, g: 'build' },
  beam: { name: 'Rigel', W: 1500, H: 300, y: -1, D: 300, g: 'build' },
  radiator: { name: 'Radiator', W: 800, H: 550, y: 150, D: 100, g: 'build' },
  pipe: { name: 'Boru (stoyak)', W: 110, H: 0, y: 0, D: 80, g: 'build' },
  gas: { name: 'Qaz borusu / sayğac', W: 250, H: 300, y: 1500, D: 120, g: 'build' },
  socket: { name: 'Rozetka', W: 80, H: 80, y: 300, D: 0, g: 'point' },
  switch: { name: 'İşıq açarı', W: 80, H: 80, y: 900, D: 0, g: 'point' },
  light: { name: 'İşıq çıxışı', W: 100, H: 100, y: 2000, D: 0, g: 'point' },
  water: { name: 'Su çıxışı', W: 60, H: 60, y: 500, D: 0, g: 'point' },
  drain: { name: 'Kanalizasiya', W: 110, H: 110, y: 300, D: 0, g: 'point' },
  gasp: { name: 'Qaz çıxışı (kran)', W: 60, H: 60, y: 600, D: 0, g: 'point' },
  vent: { name: 'Ventilyasiya', W: 200, H: 200, y: 2300, D: 0, g: 'point' },
};
const PLAN_NAMES = 'ABCDEFGHIJKLMNOP';
function normPlan(PL) {
  PL = isObj(PL) ? PL : {};
  const def = [[3600, 90], [3000, 90], [3600, 90], [3000, 90]].map(([L, ang]) => ({ L, ang }));
  const walls = (Array.isArray(PL.walls) && PL.walls.length ? PL.walls : def).slice(0, 16).filter(isObj)
    .map(w => ({ L: clamp(Math.round(num(w.L, 3000)), 100, 30000), ang: clamp(Math.round(num(w.ang, 90) * 100) / 100, 5, 355), s: w.s === 'R' ? 'R' : 'L' }));
  if (!walls.length) walls.push({ L: 3000, ang: 90, s: 'L' });
  const H = clamp(Math.round(num(PL.H, 2700)), 2000, 6000), n = walls.length;
  const objs = (Array.isArray(PL.objs) ? PL.objs : []).filter(o => isObj(o) && PLAN_OBJ[o.t]).slice(0, 150).map(o0 => {
    const T0 = PLAN_OBJ[o0.t], w = clamp(int(o0.w, 0), -1, n - 1), L = w >= 0 ? walls[w].L : 30000;
    const W = clamp(Math.round(num(o0.W, T0.W)), 20, Math.max(20, L)), Hh = clamp(Math.round(num(o0.H, T0.H)), 0, H);
    const o = { id: typeof o0.id === 'string' && o0.id ? o0.id.slice(0, 24) : uid(), t: o0.t, w, x: clamp(Math.round(num(o0.x, Math.max(0, (L - W) / 2))), 0, Math.max(0, L - W)),
      y: clamp(Math.round(num(o0.y, T0.y < 0 ? H - (Hh || T0.H) : T0.y)), 0, H), W, H: Hh, D: clamp(Math.round(num(o0.D, T0.D)), 0, 3000) };
    if (w < 0) { o.px = clamp(Math.round(num(o0.px, 1000)), -30000, 30000); o.pz = clamp(Math.round(num(o0.pz, 1000)), -30000, 30000); }
    if (o.t === 'door') { o.hinge = o0.hinge === 'R' ? 'R' : 'L'; o.open = o0.open === 'out' ? 'out' : 'in'; }
    if (o.t === 'socket') o.n = clamp(int(o0.n, 1), 1, 6);
    if (typeof o0.lab === 'string' && o0.lab) o.lab = o0.lab.slice(0, 60);
    if (o.t === 'pipe') o.dir = o0.dir === 'h' ? 'h' : 'v';
    return o;
  });
  const a0 = Math.round(((num(PL.a0) % 360 + 540) % 360 - 180) * 100) / 100;
  return { on: !!PL.on, H, walls, closed: PL.closed !== false, rect: PL.rect !== false, a0, objs, upY: clamp(Math.round(num(PL.upY, 1500)), 1000, 2400) };
}
// divarların həndəsəsi: hər divar üçün p0, p1, istiqamət d, otağa baxan normal n
function planGeom(plan) {
  const a0 = (plan.a0 || 0) * Math.PI / 180, out = []; let x = 0, z = 0, dx = Math.cos(a0), dz = Math.sin(a0);
  plan.walls.forEach((w, i) => {
    const p0 = [x, z], p1 = [x + dx * w.L, z + dz * w.L], n = [-dz, dx];
    out.push({ i, name: PLAN_NAMES[i], L: w.L, ang: w.ang, s: w.s, p0, p1, d: [dx, dz], n, rot: Math.atan2(-dz, dx) });
    x = p1[0]; z = p1[1];
    const t = (180 - w.ang) * Math.PI / 180, ndx = dx * Math.cos(t) + n[0] * Math.sin(t), ndz = dz * Math.cos(t) + n[1] * Math.sin(t), q = Math.hypot(ndx, ndz);
    dx = ndx / q; dz = ndz / q;
  });
  const gap = Math.hypot(x, z), poly = out.map(w => w.p0);
  const xs = out.flatMap(w => [w.p0[0], w.p1[0]]), zs = out.flatMap(w => [w.p0[1], w.p1[1]]);
  return { walls: out, gap, end: [x, z], poly, box: { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) } };
}
// otağı bağla: son divar başlanğıca qayıdacaq uzunluq və künclər hesablanır
function planClose(plan) {
  const n = plan.walls.length; if (n < 3) return plan;
  const P2 = clone(plan); P2.walls = P2.walls.slice(0, n - 1);
  const G = planGeom(P2), last = G.walls[G.walls.length - 1], E2 = G.end, v = [-E2[0], -E2[1]], L = Math.hypot(v[0], v[1]);
  if (L < 100) return plan;
  const ang = (a, b) => Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1]) * 180 / Math.PI;
  const vd = [v[0] / L, v[1] / L], t1 = ang(last.d, vd), t2 = ang(vd, G.walls[0].d);
  const a1 = Math.round((180 - t1) * 100) / 100, a2 = Math.round((180 - t2) * 100) / 100;
  if (a1 < 5 || a1 > 355 || a2 < 5 || a2 > 355 || L > 30000) return plan;   // bu formada bağlamaq olmur (divarlar kəsişir)
  const out = clone(plan);
  out.walls[n - 2].ang = a1; out.walls[n - 1].L = Math.round(L); out.walls[n - 1].ang = a2;
  return out;
}
// əllə çəkilmiş künc nöqtələrindən divarlar: uzunluq, künc bucağı və A divarının istiqaməti (a0)
// nöqtələr istənilən istiqamətdə çəkilə bilər — otaq içəridə qalsın deyə lazım olanda sıra çevrilir
function planFromPoints(pts, closed, base) {
  let P0 = pts.map(q => [Math.round(q[0]), Math.round(q[1])]).filter((q, i, a) => i === 0 || Math.hypot(q[0] - a[i - 1][0], q[1] - a[i - 1][1]) >= 100);
  if (closed && P0.length > 2 && Math.hypot(P0[0][0] - P0[P0.length - 1][0], P0[0][1] - P0[P0.length - 1][1]) < 100) P0.pop();
  if (P0.length < 2) return null;
  if (closed && P0.length < 3) closed = false;
  let area = 0; for (let i = 0; i < P0.length; i++) { const a = P0[i], b = P0[(i + 1) % P0.length]; area += a[0] * b[1] - b[0] * a[1]; }
  let flipped = false;
  // saat əqrəbinin əksinə çəkilibsə sıra çevrilir; birinci çəkilən divar yenə A olsun deyə ikinci nöqtədən başlanır
  if (closed && area < 0) { P0 = [P0[1], P0[0]].concat(P0.slice(2).reverse()); flipped = true; }
  const n = P0.length, segs = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) { const a = P0[i], b = P0[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]); segs.push({ L, d: [(b[0] - a[0]) / L, (b[1] - a[1]) / L] }); }
  const ang = (a, b) => Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1]) * 180 / Math.PI;
  const old = base && Array.isArray(base.walls) ? base.walls : [];
  const walls = segs.map((sg, i) => { const nx = segs[(i + 1) % segs.length]; const a = closed || i < segs.length - 1 ? 180 - ang(sg.d, nx.d) : 90;
    return { L: Math.round(sg.L), ang: Math.round(a * 100) / 100, s: old[i] && old[i].s === 'R' ? 'R' : 'L' }; });
  const out = Object.assign({}, base || {}, { walls, closed: !!closed, a0: Math.round(Math.atan2(segs[0].d[1], segs[0].d[0]) * 18000 / Math.PI) / 100, rect: false });
  out.objs = ((base && base.objs) || []).filter(o => o.w < walls.length);
  return { plan: normPlan(out), flipped, origin: P0[0] };
}
const segX = (a0, a1, b0, b1) => Math.min(a1, b1) - Math.max(a0, b0);
// qabarıq çoxbucaqlıların kəsişməsi (ayırıcı ox üsulu); toxunma sayılmır
function polyHit(A, B, eps) {
  for (const P0 of [A, B]) for (let i = 0; i < P0.length; i++) {
    const a = P0[i], b = P0[(i + 1) % P0.length], ax = -(b[1] - a[1]), az = b[0] - a[0];
    let mn1 = Infinity, mx1 = -Infinity, mn2 = Infinity, mx2 = -Infinity;
    A.forEach(p => { const v = p[0] * ax + p[1] * az; mn1 = Math.min(mn1, v); mx1 = Math.max(mx1, v); });
    B.forEach(p => { const v = p[0] * ax + p[1] * az; mn2 = Math.min(mn2, v); mx2 = Math.max(mx2, v); });
    const q = Math.hypot(ax, az) || 1; if ((Math.min(mx1, mx2) - Math.max(mn1, mn2)) / q <= (eps || 1)) return false;
  }
  return true;
}
function computePlanLayout(project, S) {
  const plan = project.plan, G = planGeom(plan), builds = project.cabinets.map(c => build(c, S));
  const runs = G.walls.map(() => ({ low: 0, up: 0, ant: 0 })), items = [], warn = [], info = [];
  const isAnt = c => kitchenOf(c) === 'ant';
  const lvlOf = (c, b) => (isAnt(c) ? 'ant' : c.elev > 0 ? 'up' : 'low');
  // antresol sırası: hər divarda ən aşağı antresolun altı; ondan hündür penal (tavana qədər) bu sırada da yer tutur
  const antMin = G.walls.map((g, wi) => { const v = project.cabinets.filter(c => c.pw === wi && isAnt(c)).map(c => c.elev || 0); return v.length ? Math.min(...v) : Infinity; });
  project.cabinets.forEach((c, i) => {
    const b = builds[i], W = b.Wtot, Dt = b.Dtot, Ht = b.Htot + (b.worktop ? b.worktop.t : 0) + (c.elev || 0);
    const foot = b.foot && isCornerKind(c.kind) ? b.foot : [[0, 0], [W, 0], [W, Dt], [0, Dt]];
    let it;
    if (c.pw < 0 || c.pw >= G.walls.length) {
      const rot = (c.prot || 0) * Math.PI / 180;
      it = { i, wall: 'F', wi: -1, off: 0, s: 0, W, D: Dt, elev: c.elev, rot, x: c.px, z: c.pz, foot, y0: c.elev || 0, y1: Ht };
    } else {
      // penal kimi hündür şkaf (asma şkafların zonasına çatır) hər iki sırada yer tutur
      const g = G.walls[c.pw], tallC = !(c.elev > 0) && Ht > plan.upY, tallA = tallC && Ht > antMin[c.pw] + 1, lv = tallA ? 'all' : tallC ? 'both' : lvlOf(c, b), r = runs[c.pw];
      const keys = tallA ? ['low', 'up', 'ant'] : tallC ? ['low', 'up'] : [lv];
      const pin = c.pin && c.pin.wi === c.pw ? Math.round((c.pin.c - W / 2) * 2) / 2 : null;
      const flow = Math.max(...keys.map(k => r[k]));
      let off;
      if (pin !== null) {
        // sabitlənib: yeri dəyişmir; qabağındakı şkaflar ona girirsə — xəbərdarlıq
        off = pin;
        if (flow > off + 0.5) warn.push('Sabitlənmiş «' + c.name + '» ilə qabağındakı şkaf bir-birinə girir — ' + fmt(Math.round(flow - off)) + ' mm');
      } else off = flow + c.pgap;
      keys.forEach(k => { r[k] = off + W; });
      const sp = g.s === 'R' ? g.L - off - W : off;
      it = { i, wall: g.name, wi: g.i, off, flow, pinned: pin !== null, s: sp, L: g.L, W, D: Dt, elev: c.elev, rot: g.rot, x: g.p0[0] + g.d[0] * sp, z: g.p0[1] + g.d[1] * sp, foot, y0: c.elev || 0, y1: Ht, lv };
    }
    const cs = Math.cos(it.rot), sn = Math.sin(it.rot), xl0 = isCornerKind(c.kind) ? 0 : b.xl || 0;
    // sol planka / yan panel şkafın 0 nöqtəsindən solda qurulur: ayaq izi [0, Wtot] qalır, şkafın öz başlanğıcı xl qədər sağa
    if (xl0) { it.x += xl0 * cs; it.z -= xl0 * sn; it.foot = it.foot.map(([x, z]) => [x - xl0, z]); it.xl = xl0; }
    it.world = it.foot.map(([x, z]) => [it.x + x * cs + z * sn, it.z - x * sn + z * cs]);
    items.push(it);
  });
  const nm = it => '№' + (it.i + 1) + ' şkaf';
  G.walls.forEach((g, wi) => { const r = runs[wi], u = Math.max(r.low, r.up, r.ant); if (u > g.L + 0.5) warn.push(g.name + ' divarına sığmır: şkaflar ' + fmt(u) + ' mm, divar ' + fmt(g.L) + ' mm'); });
  if (plan.closed && G.walls.length >= 3 && G.gap > 5) warn.push('Otaq bağlanmır: son divarın ucu başlanğıcdan ' + fmt(Math.round(G.gap)) + ' mm aralıdır — ölçüləri yoxlayın və ya «Otağı bağla» basın');
  // divardakı obyektlərlə toqquşma (pəncərə, qapı, kalon, radiator, boru …) və şkafın arxasında qalan nöqtələr
  items.forEach(it => {
    if (it.wi < 0) return;
    plan.objs.forEach(o => {
      if (o.w !== it.wi) return;
      const T0 = PLAN_OBJ[o.t], oh = o.H || plan.H, ox = segX(it.s, it.s + it.W, o.x, o.x + o.W), oy = segX(it.y0, it.y1, o.y, o.y + oh);
      if (ox <= 1 || oy <= 1) return;
      if (T0.g !== 'point' && (project.cabinets[it.i].obst || []).some(q => q.type === o.t)) return;   // şkaf bu maneənin ətrafında kəsilib
      if (T0.g === 'point') info.push(T0.name + ' ' + it.wall + ' divarında ' + nm(it) + 'ın arxasında qalır (soldan ' + fmt(o.x) + ' mm, yerdən ' + fmt(o.y) + ' mm)');
      else if (o.t === 'window' && oy <= 50) info.push(nm(it) + ' pəncərə altlığına ' + fmt(Math.round(oy)) + ' mm çatır — səthi altlığa uyğun kəsin');
      else warn.push(nm(it) + ' (' + project.cabinets[it.i].name + ') ' + it.wall + ' divarında ' + T0.name.toLowerCase() + ' ilə üst-üstə düşür — ' + fmt(Math.round(ox)) + ' mm');
    });
  });
  // şkafların bir-birinə girməsi (xüsusən künclərdə); asma və alt şkaf hündürlükcə kəsişmirsə sayılmır
  for (let a = 0; a < items.length; a++) for (let b2 = a + 1; b2 < items.length; b2++) {
    const A = items[a], B = items[b2];
    if (segX(A.y0, A.y1, B.y0, B.y1) <= 1) continue;
    if (isCornerKind(project.cabinets[A.i].kind) || isCornerKind(project.cabinets[B.i].kind)) continue;
    if (polyHit(A.world, B.world, 1)) warn.push(nm(A) + ' ilə ' + nm(B) + ' bir-birinə girir' + (A.wi >= 0 && B.wi >= 0 && A.wi !== B.wi ? ' (küncdə) — birinə «əvvəldən boşluq» verin' : ''));
  }
  const usedA = runs[0] ? Math.max(runs[0].low, runs[0].up) : 0;
  return { plan: true, isL: false, side: 'left', items, runs, usedA, usedB: 0, A: G.walls[0] ? G.walls[0].L : 0, B: 0, warn, info, geom: G, builds };
}

// ===== Mağaza rəfləri: seçilmiş divarı boş yerlərə görə modullarla avtomatik doldurmaq =====
// Boş yer: divarın uzunluğu − (başlanğıc/son boşluq) − qapı/keçid/pəncərə/kalon/radiator − divarda (və küncdə qonşu divarda) duran şkaflar.
// Hər boş hissəyə modullar düzülür: "bərabər" rejimdə hissə tam doldurulur (en modula ən yaxın olan bölgü ilə), "sabit" rejimdə eni dəqiq modul, qalıq boş qalır.
const SHELF_KINDS = { loft: 'Metal stelaj (loft)', open: 'LDSP açıq rəf' };
function shelfCab(kind, w, o, S) {
  let c;
  if (kind === 'loft') { c = newCabinet('loft', S); Object.assign(c.gen, { W: w, H: o.H, D: o.D, n: clamp(o.n + 1, 2, 10) }); genSync(c); }
  else { c = newCabinet('open', S); Object.assign(c, { W: w, H: o.H, D: o.D, sections: [sec({ shelves: clamp(o.n - 1, 0, 30) })] }); }
  return c;
}
function planFreeSegs(project, S, wi, o) {
  const plan = project.plan, G = planGeom(plan), g = G.walls[wi], R = computePlanLayout(project, S);
  const H = o.H, D = o.D, blocks = [];
  // şkaflar (istənilən divarda): divarın önündəki D zolağına düşən hissəsi
  R.items.forEach(it => {
    if (segX(0, H, it.y0, it.y1) <= 1) return;
    const ts = it.world.map(P => (P[0] - g.p0[0]) * g.d[0] + (P[1] - g.p0[1]) * g.d[1]), ns = it.world.map(P => (P[0] - g.p0[0]) * g.n[0] + (P[1] - g.p0[1]) * g.n[1]);
    if (Math.max(...ns) <= 1 || Math.min(...ns) >= D - 1) return;
    blocks.push([Math.min(...ts), Math.max(...ts), 'cab']);
  });
  plan.objs.forEach(ob => {
    if (ob.w !== wi) return;
    const T0 = PLAN_OBJ[ob.t]; if (!T0 || T0.g === 'point') return;
    const oh = ob.H || plan.H, oy = ob.y < 0 ? plan.H - oh : ob.y;
    if (segX(0, H, oy, oy + oh) <= 1) return;
    blocks.push([ob.x, ob.x + ob.W, ob.t]);
  });
  const a = Math.max(0, o.gapA || 0), b = g.L - Math.max(0, o.gapB || 0);
  const bl = blocks.map(q => [Math.max(a, q[0]), Math.min(b, q[1])]).filter(q => q[1] > q[0]).sort((x, y) => x[0] - y[0]);
  const segs = []; let cur = a;
  bl.forEach(([x0, x1]) => { if (x0 > cur) segs.push([cur, x0]); cur = Math.max(cur, x1); });
  if (b > cur) segs.push([cur, b]);
  return { segs: segs.filter(q => q[1] - q[0] >= 1), blocks, L: g.L, g };
}
function shelfFit(len, o) {
  const mod = o.modW, min = Math.max(200, Math.round(mod * 0.5));
  if (len < min) return [];
  if (o.equal) {
    // modula ən yaxın en (nisbətcə): 5500/1000 → 6 × 916, 1130/800 → 1 × 1130
    let n = 1, best = Infinity;
    for (let k = 1; k <= Math.floor(len / min); k++) { const d = Math.abs(Math.log(len / k / mod)); if (d < best - 1e-9) { best = d; n = k; } }
    const w = Math.floor(len / n);
    if (w < min) return [];
    return Array.from({ length: n }, () => w);
  }
  return Array.from({ length: Math.floor(len / mod) }, () => mod);
}
// «köhnə rəfləri əvəz et»: bu divarda duran stelaj / açıq rəflər çıxarılır, yerinə yeniləri düzülür
const isShelfCab = c => c.kind === 'loft' || c.kind === 'open';
function shelfBase(project, wi, o) {
  if (!o.replace) return { project, removed: 0 };
  const keep = project.cabinets.filter(c => !(c.pw === wi && isShelfCab(c)));
  return { project: Object.assign({}, project, { cabinets: keep }), removed: project.cabinets.length - keep.length };
}
function planShelfPlan(project, S, wi, o) {
  const B0 = shelfBase(project, wi, o); project = B0.project;
  const F = planFreeSegs(project, S, wi, o), mods = [];
  F.segs.forEach(([x0, x1]) => { let t = x0; shelfFit(x1 - x0, o).forEach(w => { mods.push({ s: t, w }); t += w; }); });
  const used = mods.reduce((q, m) => q + m.w, 0), free = F.segs.reduce((q, s2) => q + s2[1] - s2[0], 0);
  return { mods, segs: F.segs, blocks: F.blocks, used, free, left: free - used, L: F.L, removed: B0.removed };
}
// rəfləri layihəyə əlavə edir: divardakı şkafların sırası və «əvvəldən boşluq»ları yenidən hesablanır ki, hər biri öz yerində dursun
function planShelfFill(project, S, wi, o) {
  const p = clone(shelfBase(project, wi, o).project), plan = p.plan, G = planGeom(plan), g = G.walls[wi];
  const pl = planShelfPlan(p, S, wi, Object.assign({}, o, { replace: false }));
  pl.removed = project.cabinets.length - p.cabinets.length;
  if (!pl.mods.length) return { project: p, added: [], plan: pl };
  const R = computePlanLayout(p, S), want = new Map();
  R.items.forEach(it => { if (it.wi === wi) want.set(p.cabinets[it.i], it.off); });
  const added = [];
  pl.mods.forEach((m, k) => {
    const c = normCabinet(shelfCab(o.kind, m.w, o, S), S);
    c.name = (o.name || 'Rəf') + ' ' + (k + 1); c.pw = wi; c.pgap = 0; c.elev = 0;
    const W = build(c, S).Wtot;
    want.set(c, g.s === 'R' ? g.L - m.s - W : m.s);
    added.push(c);
  });
  // yuva: divarın şkaflarının indekslərı + sonda yeni yerlər; ardıcıllıq — divar boyu (off) artan
  const slots = p.cabinets.map((c, i) => (want.has(c) ? i : -1)).filter(i => i >= 0);
  added.forEach((_, k) => slots.push(p.cabinets.length + k));
  const list = p.cabinets.concat(added.map(() => null));
  const order = [...want.keys()].sort((x, y) => want.get(x) - want.get(y));
  slots.forEach((si, k) => { list[si] = order[k]; });
  p.cabinets = list;
  // «əvvəldən boşluq»: computePlanLayout-un qaydası ilə (hündür şkaf hər iki sırada yer tutur)
  const run = { low: 0, up: 0 };
  p.cabinets.forEach(c => {
    if (!want.has(c)) return;
    const b = build(c, S), Ht = b.Htot + (b.worktop ? b.worktop.t : 0) + (c.elev || 0), tall = !(c.elev > 0) && Ht > plan.upY, lv = c.elev > 0 ? 'up' : 'low', W = b.Wtot;
    const start = tall ? Math.max(run.low, run.up) : run[lv];
    c.pgap = Math.max(0, Math.round((want.get(c) - start) * 2) / 2);
    const end = start + c.pgap + W;
    if (tall) run.low = run.up = end; else run[lv] = end;
  });
  return { project: p, added: added.map(c => c.id), plan: pl };
}
/* ================= Mətbəx qurucusu: düz, L, U, ada — kolon / riger / boru avtomatik kəsilir =================
   Qaydalar (NKBA və praktika): iş səthi 850–910 mm; üst modullar səthdən 450–650 mm yuxarı; iş üçbucağının hər tərəfi 1,2–2,7 m,
   cəmi ≤ 7 m; moykanın bir yanında ≥ 600, o birində ≥ 450 mm səth; moyka ilə plitə arasında ≥ 600 mm iş zonası (ideal 900);
   plitənin yanında ≥ 300 mm səth, soyuducudan ≥ 150 mm; qabyuyan moykanın yanında; aspirator qazda 650–750, elektrikdə 550–650 mm. */
// mətbəx avadanlığı (görüntü) və rəngləri
const KAPP = { led: 'LED işıq', fridge: 'Soyuducu', oven: 'Duxovka', mw: 'Mikrodalğalı', hob: 'Plitə', sink: 'Moyka', dw: 'Qabyuyan', wm: 'Paltaryuyan', hood: 'Aspirator' };
const KAPP_COL = { inox: { name: 'Paslanmaz polad', c: '#c4c8cd' }, black: { name: 'Qara', c: '#2b2c2f' }, white: { name: 'Ağ', c: '#f1f1ef' } };
// İş səthi (dəzgah üstü) növləri: qalınlıq, təxmini qiymət (₼ / 1 m, 600 mm eni), xüsusiyyətlər 1–3 (su, istilik, cızılma, ləkə), tikişsiz birləşmə, hesab (list / metr)
const WT_TYPES = {
  lam28: { name: 'Laminat (DSP) 28 mm', t: 28, price: 25, p: { water: 1, heat: 1, scratch: 2, stain: 2 }, seam: false, bill: 'sheet', note: 'ən ucuz; kəsikləri germetiklə qorunmalıdır' },
  lam38: { name: 'Laminat (DSP) 38 mm', t: 38, price: 32, p: { water: 2, heat: 1, scratch: 2, stain: 2 }, seam: false, bill: 'sheet', note: 'ən çox istifadə olunan; isti qab birbaşa qoyulmur' },
  compact: { name: 'Kompakt plastik 12 mm', t: 12, price: 120, p: { water: 3, heat: 2, scratch: 2, stain: 3 }, seam: false, bill: 'm', note: 'nazik, suya tam davamlı; moyka altdan quraşdırıla bilər' },
  acryl: { name: 'Akril daş (süni daş) 40 mm', t: 40, price: 230, p: { water: 3, heat: 1, scratch: 1, stain: 2 }, seam: true, bill: 'm', note: 'tikişsiz birləşir, cızıqlar cilalanır; istidən qorunmalıdır' },
  quartz: { name: 'Kvars aqlomerat 30 mm', t: 30, price: 320, p: { water: 3, heat: 2, scratch: 3, stain: 3 }, seam: false, bill: 'm', note: 'ən davamlı; ölçü ilə sexdə kəsilir' },
  granite: { name: 'Qranit (təbii daş) 30 mm', t: 30, price: 280, p: { water: 2, heat: 3, scratch: 3, stain: 1 }, seam: false, bill: 'm', note: 'istiyə ən davamlı; məsamələri ildə bir dəfə hopdurulur' },
  wood: { name: 'Bərk ağac (massiv) 40 mm', t: 40, price: 140, p: { water: 1, heat: 1, scratch: 1, stain: 1 }, seam: false, bill: 'm', note: 'isti görünüş; yağ ilə qulluq tələb edir' },
  steel: { name: 'Paslanmaz polad 40 mm', t: 40, price: 380, p: { water: 3, heat: 3, scratch: 1, stain: 3 }, seam: true, bill: 'm', note: 'peşəkar mətbəx; cızıqlar görünür' },
};
const WT_PROPS = { water: 'Suya davamlı', heat: 'İstiyə davamlı', scratch: 'Cızılmaya davamlı', stain: 'Ləkə tutmur' };
function wtPrice(S, k) { const T = WT_TYPES[k] || WT_TYPES.lam38, ov = (S.wtPrices || {})[k]; return typeof ov === 'number' && ov >= 0 ? ov : k === 'lam38' && S.hw && typeof S.hw.worktopM === 'number' ? S.hw.worktopM : T.price; }
const KIT_WT = [['#d9d4cb', 'Açıq daş'], ['#f2f0ec', 'Ağ'], ['#ecebe7', 'Carrara mərmər'], ['#e8dcc7', 'Krem'], ['#d9c8ab', 'Travertin'], ['#9b9a95', 'Beton'], ['#5a5c5f', 'Tünd boz'], ['#3a3b3d', 'Qara daş'], ['#1e1e20', 'Nero qara'], ['#b48a5f', 'Palıd'], ['#7d6a58', 'Qoz']];
const KIT_DEF = { shape: 'line', walls: [0], runs: [], wt: 870, baseD: 580, upper: { on: true, H: 720, gap: 550, D: 320 },
  sink: { W: 780, at: -1 }, dw: 450, wm: { type: 'none', W: 600, H: 850 }, hob: { W: 600, gas: true, at: -1 },
  oven: { place: 'hob', W: 595, H: 595, D: 560, y: 0 }, mw: { place: 'none', W: 595, H: 380, D: 400, y: 0, stack: 1 },
  hood: { type: 'built', W: 600, clr: 0 },
  fridge: { type: 'built', W: 600, H: 1780, D: 550, gL: 30, gR: 30, gT: 50, box: 'side', to: 'line', doors: 1, side: 'start' },
  penal: { n: 0, W: 600, at: 'next' }, corner: 900, island: { on: false, L: 1800, D: 900, aisle: 1100 }, col: { fac: '', facU: '', facT: '', body: '', wt: '#d9d4cb', app: 'inox' }, extra: { sokl: true, sb: 50, pmat: 'facade', btop: 'rails', panel: true, fill: true, tac: false, tacType: 'flat', tacH: 60, light: false }, replace: true };
// cihazın altındakı modulun eni: cihazdan kiçik olmayan ən yaxın standart en
const KIT_STD = [300, 400, 450, 500, 600, 800, 900, 1000, 1200];
const kitStd = w => KIT_STD.find(x => x >= w - 0.5) || Math.ceil(w / 50) * 50;
// sabit yer (mətbəx qurucusu): xəttin solundan (L) və ya sağından (R) v mm — cihazın mərkəzinə (c) və ya yaxın kənarına (e)
// src: pt — yuxarıda yazılan çıxışın ölçüsü (moyka — su / kanalizasiya, plitə — ventilyasiya / rozetka / qaz), man — əl ilə yazılan ölçü
function kitPinN(x, to0) { x = isObj(x) ? x : {}; return { on: !!x.on, ref: x.ref === 'R' ? 'R' : 'L', v: clamp(num(x.v, 0), 0, 30000), to: ['c', 'e'].includes(x.to) ? x.to : to0, src: x.src === 'man' ? 'man' : 'pt' }; }
function kitPinA(pin, W, U) { if (!pin || !pin.on) return null; const a = pin.ref === 'L' ? (pin.to === 'c' ? pin.v - W / 2 : pin.v) : (pin.to === 'c' ? U - pin.v - W / 2 : U - pin.v - W); return Math.round(a * 2) / 2; }
function normKitchen(o) {
  o = isObj(o) ? o : {};
  const u = isObj(o.upper) ? o.upper : {}, sk = isObj(o.sink) ? o.sink : {}, hb = isObj(o.hob) ? o.hob : {}, fr = isObj(o.fridge) ? o.fridge : {}, is = isObj(o.island) ? o.island : {};
  const ov = isObj(o.oven) ? o.oven : { place: o.oven }, mw = isObj(o.mw) ? o.mw : {}, hd = isObj(o.hood) ? o.hood : {};
  const shape = ['line', 'L', 'U'].includes(o.shape) ? o.shape : 'line', m = shape === 'U' ? 3 : shape === 'L' ? 2 : 1;
  const ftype = ['built', 'free', 'none'].includes(fr.type) ? fr.type : 'built', gas = hb.gas !== false;
  // soyuducunun yazılan ölçüsü — xalis (cihazın) ölçüsüdür; yanlardan 30 + 30, üstdən 50 mm boşluq (havalandırma, qapı)
  const gd = ftype === 'built' ? { gL: 30, gR: 30, gT: 50, W: 600, H: 1780, D: 550 } : { gL: 30, gR: 30, gT: 50, W: 600, H: 1850, D: 650 };
  return { shape, walls: (Array.isArray(o.walls) ? o.walls : []).slice(0, m).map(w => clamp(int(w, 0), 0, 15)), runs: (Array.isArray(o.runs) ? o.runs : []).slice(0, m).map(v => clamp(num(v, 0), 0, 30000)),
    wt: clamp(num(o.wt, 870), 760, 960), baseD: clamp(num(o.baseD, 580), 450, 650),
    upper: { on: u.on !== false, H: clamp(num(u.H, 720), 300, 1000), gap: clamp(num(u.gap, 550), 400, 800), D: clamp(num(u.D, 320), 250, 400) },
    // antresol: üst modulların və penalların üstündə; H 0 — tavana qədər; dərinlik üst modul və ya penal kimi; tutacaq və ya bas-aç
    ant: (() => { const a = isObj(o.ant) ? o.ant : {}; return { on: !!a.on, H: num(a.H, 0) > 0 ? clamp(num(a.H), 150, 900) : 0, depth: a.depth === 'tall' ? 'tall' : 'upper', handle: a.handle === 'push' ? 'push' : 'same' }; })(),
    sink: { W: clamp(num(sk.W, 780), 300, 1200), at: num(sk.at, -1) >= 0 ? num(sk.at) : -1, pin: kitPinN(sk.pin, 'c') },
    dw: [0, 450, 600].includes(int(o.dw, 450)) ? int(o.dw, 450) : 450, dwPin: kitPinN(o.dwPin, 'e'), variant: clamp(int(o.variant, 0), 0, 59),
    // paltaryuyan: quraşdırılan (fasadlı) və ya sərbəst (səthin altında); su / kanalizasiyaya yaxın
    wm: (() => { const w = isObj(o.wm) ? o.wm : {}, type = ['built', 'free'].includes(w.type) ? w.type : 'none'; return { type, W: [450, 600].includes(int(w.W, 600)) ? int(w.W, 600) : 600, H: clamp(num(w.H, type === 'built' ? 820 : 850), 600, 950) }; })(), wmPin: kitPinN(o.wmPin, 'e'),
    hob: { W: clamp(num(hb.W, 600), 300, 1200), gas, at: num(hb.at, -1) >= 0 ? num(hb.at) : -1, pin: kitPinN(hb.pin, 'c') },
    oven: { place: ['hob', 'tall', 'none'].includes(ov.place) ? ov.place : 'hob', W: clamp(num(ov.W, 595), 450, 900), H: clamp(num(ov.H, 595), 350, 900), D: clamp(num(ov.D, 560), 300, 650), pin: kitPinN(ov.pin, 'e'), y: num(ov.y) > 0 ? clamp(num(ov.y), 250, 1400) : 0 },
    mw: { place: ['none', 'upper', 'tall'].includes(mw.place) ? mw.place : 'none', W: clamp(num(mw.W, 595), 400, 900), H: clamp(num(mw.H, 380), 250, 600), D: clamp(num(mw.D, 400), 250, 600), pin: kitPinN(mw.pin, 'e'), y: num(mw.y) > 0 ? clamp(num(mw.y), 300, 1900) : 0, stack: mw.stack === 0 || mw.stack === false || mw.stack === '0' ? 0 : 1 },
    hood: { type: ['built', 'chimney', 'incline', 'none'].includes(hd.type) ? hd.type : 'built', W: clamp(num(hd.W, 600), 400, 1200), clr: num(hd.clr, 0) > 0 ? clamp(num(hd.clr), 400, 1000) : (gas ? 700 : 600), align: hd.align === 'line' ? 'line' : 'clr' },   // align: line — aspirator modulunun altı üst modullarla bir xətdə
    fridge: { type: ftype, W: clamp(num(fr.W, gd.W), 400, 1200), H: clamp(num(fr.H, gd.H), 800, 2400), D: clamp(num(fr.D, gd.D), 400, 900),
      gL: clamp(num(fr.gL, gd.gL), 0, 300), gR: clamp(num(fr.gR, gd.gR), 0, 300), gT: clamp(num(fr.gT, gd.gT), 0, 600),
      box: ['open', 'top', 'side'].includes(fr.box) ? fr.box : 'side', to: fr.to === 'ceil' ? 'ceil' : 'line', doors: int(fr.doors) === 2 ? 2 : 1, side: fr.side === 'end' ? 'end' : 'start', pin: kitPinN(fr.pin, 'e') },
    // əlavə penal (rəfli, iki qapı): sayı, eni, yeri — soyuducu / duxovka penalının yanında və ya xəttin o biri başında
    penal: (() => { const q = isObj(o.penal) ? o.penal : {}; return { n: clamp(int(q.n, 0), 0, 4), W: clamp(num(q.W, 600), 300, 1000), at: q.at === 'other' ? 'other' : 'next' }; })(),
    // gola profil (tutacaqsız): alt modulların fasadları üstdən G mm qısa, profil səthin altında; üst modul və penallar — bas-aç və ya adi tutacaq
    gola: (() => { const g = isObj(o.gola) ? o.gola : {}; return { on: !!g.on, G: clamp(num(g.G, 30), 20, 50), up: ['same', 'drop', 'short', 'gola'].includes(g.up) ? g.up : 'push', ud: clamp(num(g.ud, 20), 10, 40), col: ['steel', 'black', 'white', 'gold'].includes(g.col) ? g.col : 'steel' }; })(),
    // mətbəx aksesuarları: firma ('' — Parametrlərdəki), damperli petlə, üst modulda qaldırıcı, zibil qabı, qabquruducu, qaşıq qabı, künc mexanizmi, relinq, LED
    acc: (() => { const q = isObj(o.acc) ? o.acc : {}, on = k => q[k] !== false; return { brand: HW_BRANDS[q.brand] ? q.brand : '', grill: on('grill'), tray: on('tray'), soft: on('soft'), lift: q.lift === 'none' ? 'none' : 'HK', bin: on('bin'), dryer: on('dryer'), cutlery: on('cutlery'), corner: on('corner'), rail: on('rail'), led: on('led') }; })(),
    corner: clamp(num(o.corner, 900), 800, 1200),
    wtType: WT_TYPES[o.wtType] ? o.wtType : 'lam38',   // iş səthinin növü
    apron: { on: !!(isObj(o.apron) && o.apron.on) },
    drN: [2, 3, 4].includes(+o.drN) ? +o.drN : 3,
    sinkCorner: !!o.sinkCorner,   // moyka L-küncündə (künc moyka modulu)   // siyirməli modulda siyirmə sayı (hamısında eyni)
    // vitrin və açıq rəflər: şüşə qapı — üst sıranın uclarında / hamısında; açıq rəf — üst sıranın sərbəst ucunda (divara / penala söykənmir)
    vitr: (() => { const v = isObj(o.vitr) ? o.vitr : {}; return { glass: ['ends', 'all'].includes(v.glass) ? v.glass : 'none', open: v.open === 'ends' ? 'ends' : 'none' }; })(),   // fartuk paneli (səth ilə üst modul arası)
    // işıqlandırma: üst modulların altı (acc.led), içi, üstü (tavana), sokol; açar növü
    light: (() => { const l = isObj(o.light) ? o.light : {}; return { inside: !!l.inside, top: !!l.top, plinth: !!l.plinth, sw: ['sensor', 'wall'].includes(l.sw) ? l.sw : 'sensor' }; })(),
    // künc modulları: alt — L-forma və ya diaqonal; üst — L-forma, diaqonal və ya boş (kor) künc
    cornerT: ['L', 'diag'].includes(o.cornerT) ? o.cornerT : 'L', cornerUp: ['L', 'diag', 'blind'].includes(o.cornerUp) ? o.cornerUp : 'L',
    island: { on: !!is.on, L: clamp(num(is.L, 1800), 600, 4000), D: clamp(num(is.D, 900), 500, 1200), aisle: clamp(num(is.aisle, 1100), 800, 2000) },
    // rənglər: fasad (alt), üst modulların fasadı ('' — alt ilə eyni), korpus ('' — şablonun), səth, avadanlıq
    col: (() => { const c0 = isObj(o.col) ? o.col : {}, id = v => typeof v === 'string' && /^[a-z0-9-]{2,40}$/.test(v) ? v : ''; return { fac: id(c0.fac), facU: id(c0.facU), facT: id(c0.facT), body: id(c0.body), wt: typeof c0.wt === 'string' && /^#[0-9a-f]{6}$/i.test(c0.wt) ? c0.wt.toLowerCase() : '#d9d4cb', app: KAPP_COL[c0.app] ? c0.app : 'inox' }; })(),
    // sokol (divar boyu bir parça), açıq yanlara dekor panel, kiçik boşluqlara doldurucu planka
    // divara söykənən sərbəst ucda montaj boşluğu (mm): divar əyri / ölçü dəqiq ola bilər — modullar divara qədər deyil, boşluq planka ilə bağlanır
    wallGap: clamp(num(o.wallGap, 20), 0, 100),
    extra: (() => { const x = isObj(o.extra) ? o.extra : {}; return { sokl: x.sokl !== false, sb: clamp(num(x.sb, 50), 0, 150), pmat: x.pmat === 'body' ? 'body' : 'facade', btop: x.btop === 'full' ? 'full' : 'rails', panel: x.panel !== false, fill: x.fill !== false, tac: !!x.tac, tacType: ['flat', 'karniz', 'ceil'].includes(x.tacType) ? x.tacType : 'flat', tacH: clamp(num(x.tacH, 60), 20, 400), light: !!x.light }; })(),
    replace: o.replace !== false };
}
// otaq planı yoxdursa: düzbucaqlı otaq (A divarı mətbəx boyu)
function kitchenRoom(A, B, H) { return normPlan({ on: true, H: H || 2700, walls: [[A, 90], [B, 90], [A, 90], [B, 90]].map(([L, ang]) => ({ L: clamp(num(L, 3000), 1000, 30000), ang })) }); }
// otaq obyektinin sıraya təsiri: 'block' — modul qoyulmur, 'cut' — modul kəsilir (kolon/boru/riger), null — təsir etmir
function kitObjEffect(ob, T0, row, K, plan) {
  if (!T0 || T0.g === 'point') return null;
  const oh = ob.H || plan.H, y0 = ob.y, y1 = y0 + oh, zone = row === 'low' ? [0, K.wt] : [K.uElev, K.uTop], dep = row === 'low' ? K.baseD : K.upper.D;
  if (segX(zone[0], zone[1], y0, y1) <= 1) return null;
  if (ob.t === 'door' || ob.t === 'opening') return 'block';
  if (ob.t === 'window') return row === 'low' ? (y0 < K.wt - 50 ? 'block' : null) : 'block';
  if (ob.t === 'radiator') return 'block';
  if (ob.t === 'gas') return 'block';   // qaz sayğacına giriş açıq qalmalıdır
  if (ob.t === 'beam') return 'cut';
  // kolon / boru: modulun dərinliyinin çox hissəsini tutursa — o yerə modul qoyulmur, yoxsa kəsilir
  return ob.D >= dep - 150 ? 'block' : 'cut';
}
// Variant v (0–29): tərəf (soyuducu xəttin başında / sonunda) × moyka / plitə / qabyuyan / paltaryuyanın 5 ən yaxşı fərqli düzülüşü × boş yerlərin bölünməsi (600 / enli 800–1000 / dar 400–450)
const KV_SIDE = 15, KV_FILL = 3, KV_MODS = [[600, 300, 900], [800, 300, 1000], [450, 300, 600]];
const kvDecode = v => ({ flip: Math.floor(v / KV_SIDE) === 1, rank: Math.floor((v % KV_SIDE) / KV_FILL), fill: v % KV_FILL });
// çıxışa / sabit yerə qoyula bilməyən modul varsa və soyuducu sabit deyilsə — soyuducunu o biri uca keçirib yoxlayır (variant 0)
function kitchenPlan(project, S, o0, X) {
  X = X || {};
  const o = normKitchen(Object.assign({}, KIT_DEF, o0)), fx = X.fixed || [], v0 = X.variant != null ? X.variant : o.variant;
  const canFlip = o.fridge.type !== 'none' && !o.fridge.pin.on && !fx.some(f => f.role === 'fridge');
  const side = (o1, flip) => flip ? Object.assign({}, o0 || {}, { fridge: Object.assign({}, o1.fridge, { side: o1.fridge.side === 'end' ? 'start' : 'end' }) }) : o0;
  const miss = q => q.ok ? q.warn.filter(w => /^Alınmadı/.test(w)).length : 99;
  const relax = v0 >= 2 * KV_SIDE, vb = v0 % (2 * KV_SIDE), v = (canFlip ? vb : vb % KV_SIDE) + (relax ? 2 * KV_SIDE : 0), d = kvDecode(vb);
  // məcburi variant: sabit moyka / plitə və çıxışlar nəzərə alınmadan düzülür (sonra nə qədər dəyişdiyi göstərilir)
  const oR = relax ? Object.assign({}, o0 || {}, { sink: Object.assign({}, o.sink, { pin: Object.assign({}, o.sink.pin, { on: false }) }), hob: Object.assign({}, o.hob, { pin: Object.assign({}, o.hob.pin, { on: false }) }) }) : o0;
  const sideR = (o1, flip) => { const b = side(o1, flip) === o0 ? oR : Object.assign({}, oR || {}, { fridge: Object.assign({}, o1.fridge, { side: o1.fridge.side === 'end' ? 'start' : 'end' }) }); return b; };
  let r = kitchenPlan0(project, S, relax ? sideR(o, d.flip) : side(o, d.flip), { rank: d.rank, fill: d.fill, fixed: fx, relax, ref: o });
  if (v === 0 && canFlip && r.ok && miss(r)) {
    const r2 = kitchenPlan0(project, S, side(o, true), { rank: 0, fill: 0, fixed: fx, ref: o });
    if (miss(r2) < miss(r)) { r2.info.push('Soyuducu xəttin ' + (o.fridge.side === 'end' ? 'başına' : 'sonuna') + ' keçirildi — çıxışlar (su, kanalizasiya, qaz) o biri tərəfdədir'); r = r2; }
  }
  if (r.ok) r.variant = v;
  return r;
}
// gola: alt sıra — profil (fasad qısa), üst / antresol / penal — bas-aç (seçimə görə)
function kitGola(c, md, o) {
  const tall = ['fridge', 'ovenTall', 'mwTall', 'penal'].includes(md.role) || md.row === 'tall';
  if (md.row === 'low' && !tall && !['fridge', 'wmf'].includes(c.appl)) { c.handle = { id: 'gola', fin: o.gola.col }; c.gola = o.gola.G; }
  else if (md.row === 'up') {
    // üst modul: bas-aç / adi tutacaq / qapı aşağı düşür / korpus qısa (qapı yerində) / altında gola profil
    const u = o.gola.up, d = o.gola.ud;
    if (u === 'push') c.handle = { none: true };
    else if (u === 'drop') c.fdrop = d;
    else if (u === 'short') { c.fdrop = d; c.H = Math.max(150, c.H - d); c.elev += d; }
    else if (u === 'gola') c.golaU = o.gola.G;
  } else if (o.gola.up !== 'same') c.handle = { none: true };
}
// ===== Montaj vərəqəsi: hər divar üçün modulların yeri (soldan), asma relsinin hündürlüyü və uzunluğu, səth, ayaq, çıxışlar =====
// asma relsi: üst modulların (və antresolun) yuxarısından 15 mm aşağı, hər asma modula 2 asma mexanizmi (künc moduluna 3)
function kitMount(project, S) {
  const plan = project.plan; if (!plan || !plan.on) return null;
  const R = computePlanLayout(project, S), G = R.geom, out = [];
  const PN = i => String.fromCharCode(65 + i);
  G.walls.forEach((g, wi) => {
    const its = R.items.filter(it => it.wi === wi); if (!its.length) return;
    const row = lv => its.filter(it => lv.includes(it.lv)).sort((a, b) => a.s - b.s).map(it => { const c = project.cabinets[it.i]; return { no: it.i + 1, s: Math.round(it.s), W: Math.round(it.W), name: c.name, y0: Math.round(it.y0), y1: Math.round(it.y1), tall: it.lv === 'both' || it.lv === 'all' }; });
    const low = row(['low', 'both', 'all']), up = row(['up']), ant = row(['ant']);
    // künc modulunun qanadı (sonrakı divardakı künc modulu bu divarın sonunda)
    const nw = (wi + 1) % G.walls.length; R.items.filter(it => it.wi === nw && nw !== wi && isCornerKind(project.cabinets[it.i].kind) && Math.abs(it.s) < 1).forEach(it => { const c = project.cabinets[it.i], W2 = Math.round((c.corner && c.corner.W2) || 0); if (!W2) return;
      const e = { no: it.i + 1, s: Math.round(g.L - W2), W: W2, name: c.name, y0: Math.round(it.y0), y1: Math.round(it.y1), wing: true }; (it.lv === 'up' ? up : it.lv === 'ant' ? ant : low).push(e); });
    [low, up, ant].forEach(L => L.sort((a, b) => a.s - b.s));
    const rails = (L) => { const segs = []; L.forEach(q => { const last = segs[segs.length - 1]; if (last && q.s - last.b < 60 && Math.abs(q.y1 - last.top) < 5) { last.b = q.s + q.W; last.n++; } else segs.push({ a: q.s, b: q.s + q.W, top: q.y1, n: 1 }); });
      return segs.map(q => ({ a: q.a, b: q.b, L: q.b - q.a, y: q.top - 15, n: q.n })); };
    const lowTop = low.filter(q => !q.tall).reduce((m, q) => Math.max(m, q.y1), 0);
    const pts = (plan.objs || []).filter(q => q.w === wi && ['water', 'drain', 'gasp', 'vent', 'socket', 'pipe', 'column', 'window', 'door'].includes(q.t)).map(q => ({ t: q.t, x: Math.round(q.x), W: Math.round(q.W), y: Math.round(q.y || 0), H: Math.round(q.H || 0), lab: q.lab || (PLAN_OBJ[q.t] || {}).name || q.t }));
    out.push({ wi, name: PN(wi), L: Math.round(g.L), H: plan.H, low, up, ant, railUp: rails(up), railAnt: rails(ant), wt: lowTop, pts });
  });
  const hang = project.cabinets.filter(c => c.elev > 0 && ['wall', 'ant'].includes(kitchenOf(c))).reduce((a, c) => a + (isCornerKind(c.kind) ? 3 : 2) * (c.qty || 1), 0);
  return { walls: out, hang, railM: Math.round(out.reduce((a, w) => a + w.railUp.concat(w.railAnt).reduce((b, r) => b + r.L, 0), 0) / 100) / 10 };
}
// ===== Açılış yoxlaması: qapı (petləli) və siyirmə açılanda divara, başqa şkafa dəyirmi (otaq planında) =====
// qapı ~95° açılır (tutacaqla birlikdə), siyirmə tam çəkilir; eyni hündürlükdə olan şkaf / divar ilə kəsişmə — xəbərdarlıq və həll
function pipXZ(p, poly) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1] + 1e-12) + a[0]) c = !c; } return c; }
function kitCollide(project, S, only) {
  const plan = project.plan; if (!plan || !plan.on) return [];
  const R = computePlanLayout(project, S), G = R.geom, room = G.walls.map(g => g.p0), out = [];
  const items = R.items.filter(it => it.wi >= 0 || it.wi === -1);
  const W = (it, lx, lz) => { const cs = Math.cos(it.rot), sn = Math.sin(it.rot); return [it.x + lx * cs + lz * sn, it.z - lx * sn + lz * cs]; };
  const hitAt = (it, P, y0, y1) => { if (!pipXZ(P, room)) return { what: 'wall' };
    for (const o of items) { if (o === it || o.y1 <= y0 + 5 || o.y0 >= y1 - 5) continue; if (pipXZ(P, o.world)) return { what: 'cab', o }; }
    return null; };
  items.forEach(it => {
    if (only !== undefined && it.i !== only) return;
    const c = project.cabinets[it.i], b = R.builds[it.i]; if (!b || c.appl) return;
    const elev = c.elev || 0, res = [];
    b.parts.forEach(p => {
      const bx = p.box; if (!bx) return;
      const zf = bx.z + bx.sz, y0 = elev + bx.y, y1 = y0 + bx.sy;
      if (p.group === 'door' && !p.lift && !isCornerKind(c.kind)) {
        const L = p.hinge === 'L', sgn = L ? 1 : -1, hx = L ? bx.x + 2 : bx.x + bx.sx - 2, w = bx.sx - 2, t = bx.sz;
        let hit = null;
        // 15°…90°: qapının ön üzü, sərbəst ucu və tutacaq; 90°-də qapının qalınlığı petlə tərəfə çıxır (divara bitişik petlə — planka lazımdır)
        for (let a = 15; a <= 90 && !hit; a += 15) { const ar = a * Math.PI / 180, ux = sgn * Math.cos(ar), uz = Math.sin(ar), nx = -sgn * Math.sin(ar), nz = Math.cos(ar);
          const pts = [[hx + ux * w * 0.5, zf + uz * w * 0.5], [hx + ux * w, zf + uz * w], [hx + ux * (w - 40) + nx * 30, zf + uz * (w - 40) + nz * 30]].concat(a === 90 ? [[hx - sgn * (t - 2), zf + w * 0.5]] : []);
          for (const q of pts) { hit = hitAt(it, W(it, q[0], q[1]), y0, y1); if (hit) { hit.a = a; break; } } }
        if (hit) res.push({ kind: 'door', key: p.key, hinge: p.hinge, hit, name: p.name });
      } else if (p.dr && (p.name === 'Siyirmə fasadı' || p.name === 'Siyirmə ön paneli')) {
        const ext = Math.max(250, (p.Lr || b.D - 60)) + 30;
        let hit = null;
        for (const fx of [0.05, 0.5, 0.95]) for (const fz of [0.4, 1]) { if (hit) break; const P = W(it, bx.x + bx.sx * fx, zf + ext * fz); hit = hitAt(it, P, y0, y1); }
        if (hit && !res.some(q => q.kind === 'drawer')) res.push({ kind: 'drawer', key: p.key, hit, name: p.name });
      }
    });
    res.forEach(q => {
      const whom = q.hit.what === 'wall' ? 'divara' : '«' + project.cabinets[q.hit.o.i].name + '» şkafına';
      const msg = '№' + (it.i + 1) + ' «' + c.name + '»: ' + (q.kind === 'door' ? 'qapı ' + (q.hit.a < 90 ? 'tam açılmır — ' + q.hit.a + '°-də ' : '90°-yə açılanda ') + whom + ' dəyir' : 'siyirmə çəkiləndə ' + whom + ' dəyir');
      out.push({ i: it.i, kind: q.kind, key: q.key, hinge: q.hinge, msg, what: q.hit.what });
    });
  });
  return out;
}
// həll: qapının petləsini o biri tərəfə keçirmək kömək edirsə — keçir; olmasa planka (50 mm) təklif
function kitCollideFix(project, S, w, how) {
  const p = clone(project), c = p.cabinets[w.i]; if (!c) return null;
  if (how === 'flip') c.hingeFlip = !c.hingeFlip;
  else { const side = w.kind === 'door' ? (w.hinge === 'L' ? 'l' : 'r') : 'l'; c.trim = Object.assign({ l: 0, r: 0, top: 0, mat: 'facade', back: true }, c.trim || {}); c.trim[side] = (c.trim[side] || 0) + 50; }
  p.cabinets[w.i] = normCabinet(c, S);
  return p;
}
// İdeal düzülüş: yalnız otaq ölçüləri və cihazlar — su, kanalizasiya, qaz, ventilyasiya, rozetka nəzərə alınmadan (sabit yerlər də yox)
// ən yaxşı düzülüş seçilir və hər cihaz üçün çıxışların tövsiyə olunan yeri yazılır (ustaya vermək üçün)
// hündürlüklər: su 500–600, kanalizasiya 300–450, alt rozetkalar 100–300 (qonşu modulda), səth üstü — səthdən 150–200, aspirator — 2000–2100 və ya üst modulların üstü
const KIDEAL_PT = ['water', 'drain', 'gasp', 'vent', 'socket'];
function kitIdeal(project, S, o0) {
  const P0 = clone(project); if (!P0.plan || !P0.plan.on) return { ok: false, msg: 'Otaq planı yoxdur' };
  P0.plan = normPlan(Object.assign({}, P0.plan, { objs: (P0.plan.objs || []).filter(q => !KIDEAL_PT.includes(q.t)) }));
  const off = q => Object.assign({}, q || {}, { pin: Object.assign({}, (q || {}).pin || {}, { on: false }) });
  const o1 = normKitchen(Object.assign({}, KIT_DEF, o0)); ['sink', 'hob', 'fridge', 'oven', 'mw'].forEach(k => { o1[k] = off(o1[k]); }); o1.dwPin = off(o1.dwPin); o1.wmPin = off(o1.wmPin);
  let best = null;
  for (let v = 0; v < 2 * KV_SIDE; v++) { const r = kitchenPlan(P0, S, Object.assign({}, o1, { variant: v }), { variant: v }); if (!r.ok) continue; const sc = r.warn.length * 10 + (r.tri && r.tri.sum ? r.tri.sum / 10000 : 0); if (!best || sc < best.sc - 1e-9) best = { r, sc, v }; }
  if (!best) return { ok: false, msg: 'Bu ölçülərə mətbəx sığmır' };
  const pl = best.r, o = pl.o, K = pl.K, H = P0.plan.H, pts = [];
  const low = pl.mods.filter(m => m.row !== 'up' && m.row !== 'ant'), byW = wi => low.filter(m => m.wi === wi).sort((a, b) => a.s - b.s);
  const add = (t, md, dx, y, lab) => { const c = Math.round(md.s + md.W / 2 + dx); pts.push({ t, w: md.wi, c, y: Math.round(y), lab }); };
  // qonşu modul (cihazın rozetkası arxasında deyil, yanındakı şkafda olur): moyka, qabyuyan, paltaryuyan, plitə olmayan tərəf üstün
  const nb = md => { const L = byW(md.wi), i = L.indexOf(md), bad = ['sink', 'dw', 'wm', 'hob', 'corner', 'fridge'], c = [L[i - 1], L[i + 1]].filter(Boolean); return c.find(q => !bad.includes(q.role)) || c.find(q => q.role !== 'sink') || null; };
  const lowY = 200, wtY = o.wt + 180, sink = pl.mods.find(m => m.role === 'sink') || (m0 => m0 ? { wi: m0.wi, s: 0, W: 600, role: 'sink' } : null)(pl.mods.find(m => m.role === 'corner' && m.sinkC)), hob = pl.mods.find(m => m.role === 'hob');
  if (sink) { add('drain', sink, 0, 400, 'Moyka — kanalizasiya'); add('water', sink, -100, 550, 'Moyka — isti və soyuq su (150 mm aralı)'); }
  if (hob) {
    if (o.hood.type !== 'none') add('vent', hob, 0, Math.min(H - 150, K.uElev + K.uH + 150), 'Aspirator — ventilyasiya (hava kanalı)');
    if (o.hob.gas) { const n = nb(hob); if (n) add('gasp', n, (n.s < hob.s ? 1 : -1) * Math.max(0, n.W / 2 - 100), 600, 'Plitə — qaz kranı (qonşu modulda, əl çatan yerdə)'); else add('gasp', hob, 0, 600, 'Plitə — qaz kranı'); }
    else { const n = nb(hob); add('socket', n || hob, 0, lowY, 'Elektrik plitə — güc xətti 32 A (ayrıca xətt)'); }
    if (o.hood.type !== 'none') add('socket', hob, 150, Math.min(H - 150, Math.max(2000, K.uElev + K.uH + 50)), 'Aspirator rozetkası');
  }
  pl.mods.forEach(md => {
    if (md.role === 'dw') { const n = nb(md); add('socket', n || md, 0, lowY, n ? 'Qabyuyan rozetkası (qonşu modulda)' : 'Qabyuyan rozetkası'); }
    if (md.role === 'wm') { const n = nb(md); add('water', md, -(md.W / 2 - 80), 600, 'Paltaryuyan — su krantı'); add('drain', md, md.W / 2 - 80, 500, 'Paltaryuyan — kanalizasiya'); add('socket', n || md, n ? 0 : 150, lowY, n ? 'Paltaryuyan rozetkası (qonşu modulda)' : 'Paltaryuyan rozetkası'); }
    if (md.role === 'fridge' && o.fridge.type !== 'none') add('socket', md, 0, o.fridge.type === 'built' || o.fridge.box !== 'open' ? o.fridge.H + o.fridge.gT + 120 : lowY, 'Soyuducu rozetkası' + (o.fridge.type === 'built' || o.fridge.box !== 'open' ? ' (üst qutuda)' : ''));
    if (md.role === 'ovenTall') add('socket', md, 0, lowY, 'Duxovka rozetkası (penalın altında, ayrıca xətt)');
    if (md.role === 'mwTall' || md.role === 'mwUpper') add('socket', md, 0, md.role === 'mwUpper' ? K.uElev + K.uH - 100 : 1650, 'Mikrodalğalı rozetkası');
  });
  { const lt = o.light || {}, u0 = pl.mods.find(m => m.role === 'wall'); if (u0 && ((o.acc && o.acc.led) || lt.inside || lt.top || lt.plinth)) add('socket', u0, 0, Math.min(H - 100, K.uElev + K.uH + 80), 'LED qida bloku rozetkası (üst modulun üstündə)'); }
  if (hob && o.oven.place === 'hob' && !hob.noOven) { const n = nb(hob); add('socket', n || hob, n ? 0 : 150, lowY + 100, 'Duxovka rozetkası (qonşu modulda, ayrıca xətt)'); }
  if (o.oven.place === 'tall' && o.mw.place === 'tall') { const t = pl.mods.find(m => m.role === 'ovenTall'); if (t) add('socket', t, 0, 1650, 'Mikrodalğalı rozetkası'); }
  // səth üstü rozetkalar: moyka ilə plitə arasındakı iş zonasında və boş səthlərdə (moyka / plitənin kənarından ≥ 200 mm)
  pl.runs.forEach(r => { const L = byW(r.wi); let seg = null; const segs = [];
    L.forEach(m => { const ok = ['base', 'drawers', 'narrow', 'cargo', 'dw', 'wm'].includes(m.role), a = m.s, b = m.s + m.W;
      if (ok) { if (seg && Math.abs(seg.b - a) < 2) seg.b = b; else { seg = { a, b }; segs.push(seg); } } else seg = null; });
    segs.forEach(g => { const a = g.a + 150, b = g.b - 150; if (b - a < 0) return; const n = Math.max(1, Math.min(3, Math.round((b - a) / 1200))); for (let k = 0; k < n; k++) pts.push({ t: 'socket', w: r.wi, c: Math.round(a + (b - a) * (k + 0.5) / n), y: Math.round(wtY), lab: 'Səth üstü rozetka (ikili)' }); }); });
  const objs = pts.map(p => { const W = PLAN_OBJ[p.t].W; return { t: p.t, w: p.w, x: Math.max(0, p.c - Math.round(W / 2)), W, y: p.y, lab: p.lab }; });
  // sıra vacibdir: planlayıcı moyka üçün ilk kanalizasiyanı / suyu, plitə üçün ilk ventilyasiyanı / rozetkanı götürür
  const ord = q => /^Moyka/.test(q.lab) ? 0 : /^(Aspirator — |Plitə|Elektrik plitə)/.test(q.lab) ? 1 : 2;
  objs.sort((a, b) => ord(a) - ord(b));
  return { ok: true, plan: pl, variant: best.v, objs, o: o1 };
}
// bütün fərqli variantlar (eyni düzülüşlər bir dəfə), ən çox 10; əvvəl az xəbərdarlıqlılar, sabitlər hamısında yerindədir
function kitchenVariants(project, S, o0, X) {
  X = X || {};
  let fixed = X.fixed, proj = project;
  if (X.keep) { const kf = kitFixed(project, S, o0); if (!kf.ok) return []; fixed = kf.fixed; proj = kf.project; }
  const o = normKitchen(Object.assign({}, KIT_DEF, o0)), canFlip = o.fridge.type !== 'none' && !o.fridge.pin.on && !(fixed || []).some(f => f.role === 'fridge');
  const out = [], seen = new Set(), anyRef = o.sink.pin.on || o.hob.pin.on || (proj.plan && proj.plan.objs || []).some(q => ['water', 'drain', 'vent', 'socket'].includes(q.t));
  const vs = []; for (let v = 0; v < (canFlip ? 2 * KV_SIDE : KV_SIDE); v++) vs.push(v);
  if (anyRef) for (let v = 0; v < (canFlip ? 2 * KV_SIDE : KV_SIDE); v += KV_FILL) vs.push(2 * KV_SIDE + v);   // məcburi: sabit yerlər pozulmaqla
  for (const v of vs) {
    const r = kitchenPlan(proj, S, o0, { variant: v, fixed }); if (!r.ok || r.variant !== v) continue;
    const sig = r.mods.filter(m => m.row !== 'ant').map(m => m.role + '@' + Math.round(m.u / 50) + ':' + Math.round(m.W / 50) + (m.row === 'up' ? 'u' : '')).join('|');
    if (seen.has(sig)) continue; seen.add(sig);
    // saxlanılan şkaflar şəkildə də görünsün
    r.keepMods = (fixed || []).map(f => { const q = r.runs.find(z => (f.a + f.b) / 2 >= z.u0 - 1e-6 && (f.a + f.b) / 2 <= z.u1 + 1e-6); return q ? { role: f.role || 'keep', name: 'Sabitlənib', wi: q.wi, s: q.r0 + f.a - q.u0, W: f.b - f.a, row: f.row === 'up' ? 'up' : 'low', krow: f.row, kept: true } : null; }).filter(Boolean);
    out.push({ v, plan: r });
  }
  // qruplar: ideal → alternativ (tolerans içində sürüşmə) → məcburi (sabit yer / çıxış pozulur); hər qrupda xəbərdarlığı az olan əvvəl, soyuducu başda / sonda növbə ilə
  const CAT = { ideal: 0, alt: 1, forced: 2 }, srt = L => L.sort((a, b) => a.plan.warn.length - b.plan.warn.length || a.v - b.v);
  const mixSides = L => { const A = srt(L.filter(x => x.v % (2 * KV_SIDE) < KV_SIDE)), B = srt(L.filter(x => x.v % (2 * KV_SIDE) >= KV_SIDE)), m = []; while (A.length || B.length) { if (A.length) m.push(A.shift()); if (B.length) m.push(B.shift()); } return m; };
  const g = { ideal: mixSides(out.filter(x => x.plan.cat === 'ideal')), alt: mixSides(out.filter(x => x.plan.cat === 'alt')), forced: mixSides(out.filter(x => x.plan.cat === 'forced')) };
  const pick = [].concat(g.ideal.slice(0, 5), g.alt.slice(0, 3), g.forced.slice(0, 2)), rest = [].concat(g.ideal.slice(5), g.alt.slice(3), g.forced.slice(2));
  while (pick.length < 10 && rest.length) pick.push(rest.shift());
  const cur = out.find(x => x.v === (X.cur != null ? X.cur : o.variant)); if (cur && !pick.includes(cur)) pick[pick.length ? pick.length - 1 : 0] = cur;
  return pick.sort((a, b) => CAT[a.plan.cat] - CAT[b.plan.cat] || a.plan.warn.length - b.plan.warn.length || a.v - b.v);
}
// qurulmuş mətbəxdə sabitlənmiş şkaflar: saxlanılır, qalanı yenidən düzülür (u — mətbəx xətti boyu, mm)
function kitFixed(project, S, o0) {
  const pl0 = kitchenPlan0(project, S, o0, {}); if (!pl0.ok) return pl0;
  const walls = pl0.walls, p = clone(project);
  const L = computePlanLayout(p, S), fixed = [];
  L.items.forEach(it => {
    const c = p.cabinets[it.i]; if (!c.pin || !walls.includes(it.wi)) return;
    const r = pl0.runs.find(q => q.wi === it.wi && it.s >= q.r0 - 1 && it.s + it.W <= q.r1 + 1); if (!r) return;
    const a = r.u0 + it.s - r.r0;
    fixed.push({ a: Math.round(a * 2) / 2, b: Math.round((a + it.W) * 2) / 2, row: it.lv === 'both' || it.lv === 'all' ? 'tall' : it.lv === 'up' ? 'up' : it.lv === 'ant' ? 'ant' : 'low', all: it.lv === 'all' || undefined, role: kitRoleOf(c), id: c.id });
  });
  p.cabinets = p.cabinets.filter(c => !(walls.includes(c.pw) || (c.kis && c.pw < 0)) || (c.pin && walls.includes(c.pw)));
  return { ok: true, fixed, project: p, walls };
}
const KSEARCH = new Map();
function kitchenPlan0(project, S, o0, X) {
  X = X || {}; const R = kitRules(S), FX = X.fixed || [];
  const o = normKitchen(Object.assign({}, KIT_DEF, o0)), warn = [], info = [];
  const plan = project.plan; if (!plan || !plan.on) return { ok: false, msg: 'Əvvəlcə otaq planı lazımdır' };
  const G = planGeom(plan), nW = G.walls.length, m = o.shape === 'U' ? 3 : o.shape === 'L' ? 2 : 1;
  const walls = o.walls.length === m ? o.walls : Array.from({ length: m }, (_, k) => ((o.walls[0] || 0) + k) % nW);
  if (walls.some(w => w >= nW)) return { ok: false, msg: 'Planda belə divar yoxdur' };
  for (let k = 0; k + 1 < m; k++) if (walls[k + 1] !== (walls[k] + 1) % nW) return { ok: false, msg: 'L / U mətbəxin divarları ardıcıl olmalıdır (künc onların arasındadır)' };
  if (m > 1) for (let k = 0; k + 1 < m; k++) { const a = G.walls[walls[k + 1]].ang; if (Math.abs(plan.walls[walls[k]].ang - 90) > 5) warn.push(PLAN_NAMES[walls[k]] + '–' + PLAN_NAMES[walls[k + 1]] + ' küncü 90° deyil (' + fmt(plan.walls[walls[k]].ang) + '°) — künc modulu yerində ölçülüb düzəldilməlidir'); }
  const K = Object.assign({}, o, { uElev: o.wt + o.upper.gap }); K.uTop = K.uElev + o.upper.H;
  if (K.uTop > plan.H) { K.uTop = plan.H - 20; warn.push('Üst modullar tavana sığmır — hündürlüyü ' + fmt(K.uTop - K.uElev) + ' mm götürüldü'); }
  const uH = K.uTop - K.uElev, tallH = Math.min(plan.H - 20, o.upper.on ? K.uTop : 2170), ceilH = Math.min(3000, plan.H - 20);
  const antElev = o.upper.on ? K.uTop : tallH, antH = o.ant.on ? (o.ant.H > 0 ? Math.min(o.ant.H, ceilH - antElev) : ceilH - antElev) : 0;
  // divar hissələri (s — divarın başlanğıcından, mm): ilk divar küncə qədər sonda, son divar küncdən başlayır
  const runs = walls.map((wi, k) => { const L = G.walls[wi].L, len = o.runs[k] > 0 ? Math.min(o.runs[k], L) : L;
    if (m === 1) return { wi, r0: 0, r1: len }; if (k === 0) return { wi, r0: L - len, r1: L }; if (k === m - 1) return { wi, r0: 0, r1: len }; return { wi, r0: 0, r1: L }; });
  let cum = 0; runs.forEach(r => { r.u0 = cum; cum += r.r1 - r.r0; r.u1 = cum; });
  const U = cum, toWall = u => { for (const r of runs) if (u <= r.u1 + 1e-6) return { wi: r.wi, s: r.r0 + (u - r.u0), run: r }; const r = runs[runs.length - 1]; return { wi: r.wi, s: r.r1, run: r }; };
  const runOf = u => runs.find(r => u >= r.u0 - 1e-6 && u <= r.u1 + 1e-6) || runs[runs.length - 1];
  // sabit yerlər (aşağı sıra): künclər, bloklar
  const low = [], up = [], cutObs = [];
  const occ = (row, a, b, what) => row.push({ a, b, what });
  const corners = [], cornersU = [];
  for (let k = 0; k + 1 < m; k++) {
    const W2 = Math.min(o.corner, runs[k].r1 - runs[k].r0), W1 = Math.min(o.corner, runs[k + 1].r1 - runs[k + 1].r0);
    if (W2 < o.baseD + 150 || W1 < o.baseD + 150) return { ok: false, msg: 'Küncdə yer azdır — hər divar boyu ən azı ' + fmt(o.baseD + 150) + ' mm lazımdır' };
    // küncdə kolon / boru / qapı …: künc modulu qoyulmur — künc boş qalır (kor zona), xətlər maneənin kənarında bitir
    const Lk = runs[k].r1, hitsK = plan.objs.filter(ob => ob.w === runs[k].wi && ob.x + ob.W > Lk - W2 + 1 && kitObjEffect(ob, PLAN_OBJ[ob.t], 'low', K, plan)),
      hitsN = plan.objs.filter(ob => ob.w === runs[k + 1].wi && ob.x < runs[k + 1].r0 + W1 - 1 && kitObjEffect(ob, PLAN_OBJ[ob.t], 'low', K, plan));
    if (hitsK.length || hitsN.length) {
      const aK = Math.min(Lk - o.baseD, ...hitsK.map(ob => ob.x)), bN = Math.max(runs[k + 1].r0 + o.baseD, ...hitsN.map(ob => ob.x + ob.W));
      occ(low, runs[k].u1 - (Lk - aK), runs[k + 1].u0 + (bN - runs[k + 1].r0), 'deadcorner');
      info.push(PLAN_NAMES[runs[k].wi] + '–' + PLAN_NAMES[runs[k + 1].wi] + ' küncündə ' + hitsK.concat(hitsN).map(ob => PLAN_OBJ[ob.t].name.toLowerCase()).join(', ') + ' var — künc modulu qoyulmadı, künc boş qalır (doldurucu ilə bağlanır)');
    } else {
      corners.push({ k, a: runs[k].u1 - W2, b: runs[k + 1].u0 + W1, W: W1, W2, wi: runs[k + 1].wi });
      occ(low, runs[k].u1 - W2, runs[k + 1].u0 + W1, 'corner');
    }
    // üst sıra: künc modulu (L / diaqonal, hər divar boyu Wu) və ya boş künc — əvvəlki divarın üst modulu küncə qədər, sonrakı dərinlik + 30 mm-dən
    { const antD = o.ant.on && o.ant.depth === 'tall' ? o.baseD : o.upper.D, Wu = Math.max(o.cornerUp === 'diag' ? 600 : 600, antD + 300), aU = runs[k].u1 - Wu, bU = runs[k + 1].u0 + Wu;
      const blockU = ob => kitObjEffect(ob, PLAN_OBJ[ob.t], 'up', K, plan), hitU = plan.objs.some(ob => (ob.w === runs[k].wi && ob.x + ob.W > runs[k].r1 - Wu + 1 && blockU(ob)) || (ob.w === runs[k + 1].wi && ob.x < runs[k + 1].r0 + Wu - 1 && blockU(ob)));
      if (o.upper.on && o.cornerUp !== 'blind' && !hitU && runs[k].r1 - runs[k].r0 >= Wu + 250 && runs[k + 1].r1 - runs[k + 1].r0 >= Wu + 250 && !FX.some(f => f.row === 'up' && f.b > aU && f.a < bU)) {
        occ(up, aU, bU, 'ucorner'); cornersU.push({ k, a: aU, b: bU, W: Wu, W2: Wu, wi: runs[k + 1].wi }); }
      else occ(up, runs[k + 1].u0, runs[k + 1].u0 + o.upper.D + 30, 'ucorner'); }
  }
  plan.objs.forEach(ob => {
    const T0 = PLAN_OBJ[ob.t]; if (!T0) return;
    runs.forEach(r => {
      if (ob.w !== r.wi) return;
      const a = Math.max(r.r0, ob.x), b = Math.min(r.r1, ob.x + ob.W); if (b - a <= 0) return;
      const ua = r.u0 + a - r.r0, ub = r.u0 + b - r.r0;
      [['low', low], ['up', up]].forEach(([row, arr]) => {
        const ef = kitObjEffect(ob, T0, row, K, plan);
        if (row === 'low' && ob.t === 'window' && !ef && ob.y < K.wt) { const t1 = 'Pəncərə altlığı (yerdən ' + fmt(ob.y) + ' mm) səthdən ' + fmt(K.wt - ob.y) + ' mm aşağıdır — səthi altlığa uyğun kəsin və ya altlığı düzəldin'; if (!info.includes(t1)) info.push(t1); }
        if (ef === 'block') occ(arr, ua - (ob.t === 'door' ? 0 : 0), ub, ob.t);
        else if (ef === 'cut') cutObs.push({ ob, row, a: ua, b: ub });
      });
    });
  });
  // montaj boşluğu: xəttin divara söykənən sərbəst ucunda (künc yox) o.wallGap mm boş saxlanılır — sonra doldurucu planka ilə bağlanır (yerində divara uyğun kəsilir)
  const wallGaps = [];
  if (o.wallGap >= 1) {
    const wallAt = (wi, end) => { const ang = end ? plan.walls[wi].ang : plan.walls[(wi - 1 + nW) % nW].ang; return Math.abs(ang - 180) > 5; };   // 180° — divar düz davam edir (künc yoxdur)
    const r0 = runs[0], r1 = runs[runs.length - 1], g = o.wallGap;
    const kept = (a, b) => FX.some(f => f.a < b - 1e-6 && f.b > a + 1e-6);   // əvvəlki quruluşdan sabitlənmiş şkaf divara söykənir — o uc toxunulmur
    if (r0.r0 <= 1 && wallAt(r0.wi, false) && r0.u1 - r0.u0 > 2 * g + 150 && !kept(r0.u0, r0.u0 + g)) wallGaps.push({ a: r0.u0, b: r0.u0 + g });
    if (r1.r1 >= G.walls[r1.wi].L - 1 && wallAt(r1.wi, true) && r1.u1 - r1.u0 > 2 * g + 150 && !kept(r1.u1 - g, r1.u1)) wallGaps.push({ a: r1.u1 - g, b: r1.u1 });
    wallGaps.forEach(q => { occ(low, q.a, q.b, 'wallgap'); occ(up, q.a, q.b, 'wallgap'); });
  }
  const uS = wallGaps.some(q => q.a < 1e-6) ? o.wallGap : 0, uE = wallGaps.some(q => q.b > U - 1e-6) ? U - o.wallGap : U;   // montaj boşluğundan sonrakı uclar
  // kəsilən maneələr (aşağı sıra): duxovka, qabyuyan, penal tam dərinlik istəyir; moyka boru (stoyak) üstünə düşə bilər
  const cutLow = () => cutObs.filter(q => q.row === 'low');
  const deepOK = (a, b, pipeOK) => !cutLow().some(q => a < q.b + 20 && b > q.a - 20 && !(pipeOK && q.ob.t === 'pipe') && !(pipeOK && q.ob.t === 'column' && q.ob.D <= 100) && q.ob.t !== 'beam');
  const free = (row, a, b) => a >= -1e-6 && b <= U + 1e-6 && !row.some(q => a < q.b - 1e-6 && b > q.a + 1e-6) && runOf(a) === runOf(Math.max(a, b - 1));
  // yer tap: pref-ə ən yaxın, sərt şərtlər + yumşaq cərimə (10 mm addım)
  const place = (W, pref, hard, soft, row) => {
    let best = null; const R0 = row || low, A = [];
    for (let a = 0; a + W <= U + 1e-6; a += 10) A.push(a);
    // qonşu modulun kənarına bitişik yerlər də yoxlanır (10 mm addımla kiçik boşluq qalmasın)
    A.push(U - W); R0.forEach(q => { A.push(q.b, q.a - W); });
    A.forEach(a => { if (a < -1e-6 || a + W > U + 1e-6) return;
      const b = a + W; if (!free(R0, a, b) || (hard && !hard(a, b))) return;
      const touch = a < 1e-6 || b > U - 1e-6 || R0.some(q => Math.abs(q.b - a) < 1e-6 || Math.abs(q.a - b) < 1e-6);
      // 1–150 mm-lik boşluq qalmasın (oraya modul sığmır, planka penala / küncə qoyulmur)
      const gl = Math.min(a, ...R0.filter(q => q.b <= a + 1e-6).map(q => a - q.b)), gr = Math.min(U - b, ...R0.filter(q => q.a >= b - 1e-6).map(q => q.a - b)), sliver = g => g > 0.5 && g < 150;
      const sc = Math.abs((a + b) / 2 - pref) + (soft ? soft(a, b) : 0) - (touch ? 15 : 0) + (sliver(gl) ? 2000 : 0) + (sliver(gr) ? 2000 : 0);
      if (!best || sc < best.sc - 1e-9) best = { a, b, sc };
    });
    return best;
  };
  const slots = [];
  const addSlot = (a, b, role, row) => { const sl = { a, b, role, row }; slots.push(sl); occ(low, a, b, role); if (row === 'tall') occ(up, a, b, role); return sl; };
  // 1) soyuducu (və istəsə duxovka penalı) — xəttin başında və ya sonunda; divara söykənirsə qapı üçün 50 mm
  const startWall = m === 1 ? runs[0].r0 <= 1 : true, endWall = true;
  let fridge = null, ovenT = null;
  const atStart = o.fridge.side === 'start', tB = (matById(S, (S.def || {}).body || 'ldsp-white') || { t: 18 }).t, F = o.fridge;
  // soyuducunun yeri: cihaz + boşluqlar (+ yan panellər — penal və ya yan qutu)
  // soyuducu sütununun eni hər rejimdə eynidir (quraşdırılan, yan panelli, yalnız üst qutu, açıq) — rejim dəyişəndə xətt sürüşməsin
  const fOut = Math.round((F.W + F.gL + F.gR + 2 * tB) * 2) / 2;
  const tallList = [];
  if (F.type !== 'none') tallList.push({ role: 'fridge', W: fOut });
  if (o.oven.place === 'tall') tallList.push({ role: 'ovenTall', W: Math.max(600, kitStd(o.oven.W + 5)) });
  else if (o.mw.place === 'tall') tallList.push({ role: 'mwTall', W: Math.max(600, kitStd(o.mw.W + 5)) });
  const tallOther = [];   // əlavə penallar xəttin o biri başında
  for (let i = 0; i < o.penal.n; i++) (o.penal.at === 'other' ? tallOther : tallList).push({ role: 'penal', W: o.penal.W });
  const pinTxt = (n, q) => { const k = q === o.sink.pin ? 'sink' : q === o.hob.pin ? 'hob' : null; if (k && q.src !== 'man' && pinPt[k] !== null) return n + ' (' + (k === 'sink' ? 'su / kanalizasiya' : 'ventilyasiya / rozetka / qaz') + ' çıxışına görə)'; return n + ' (' + (q.ref === 'L' ? 'soldan ' : 'sağdan ') + fmt(q.v) + ' mm)'; };
  // qurulmuş mətbəxdən saxlanılan (sabitlənmiş) şkaflar: yerləri tutulur, onlar üçün yeni modul qoyulmur
  const FXres = [];
  FX.forEach(f => {
    if (['fridge', 'ovenTall', 'mwTall', 'penal'].includes(f.role)) { const L0 = tallList.some(t => t.role === f.role) ? tallList : tallOther, i = L0.findIndex(t => t.role === f.role); if (i >= 0) L0.splice(i, 1); if (f.role === 'penal') { addSlot(f.a, f.b, 'penal', 'tall').keep = true; return; } const r = addSlot(f.a, f.b, f.role, 'tall'); r.keep = true; if (f.role === 'fridge') fridge = r; else ovenT = r; return; }
    if (f.row === 'low' && f.role === 'wm') { const r = addSlot(f.a, f.b, 'wm', 'low'); r.keep = true; return; }
    if (f.row === 'low' && ['sink', 'hob', 'dw'].includes(f.role)) { FXres.push({ a: f.a, b: f.b, what: 'fxres' }); return; }   // aşağıda — moyka / plitə axtarışında (penallar bu yerə qoyulmur)
    if (f.row === 'ant') return;   // antresol sırası — aşağıda
    if (f.row === 'tall') { occ(low, f.a, f.b, 'keep'); occ(up, f.a, f.b, 'keep'); } else if (f.row === 'up') occ(up, f.a, f.b, f.role === 'hood' ? 'hood' : 'keep'); else occ(low, f.a, f.b, 'keepc');
  });
  // sabit hündür modullar (soyuducu, duxovka / mikrodalğalı penalı): istifadəçinin yazdığı yerə (sığmırsa — xəbərdarlıq, adi qaydada)
  // çıxışlar (erkən): sabit moyka / plitə ölçünü buradan götürür
  const ptE = types => { let best = null; plan.objs.forEach(ob => { if (!types.includes(ob.t)) return; runs.forEach(r => { if (ob.w !== r.wi) return; const x = ob.x + ob.W / 2; if (x < r.r0 || x > r.r1) return; const u = r.u0 + x - r.r0; if (best === null) best = u; }); }); return best; };
  const pinPt = { sink: ptE(['drain']) !== null ? ptE(['drain']) : ptE(['water']), hob: ptE(['vent']) !== null ? ptE(['vent']) : (!o.hob.gas && ptE(['socket']) !== null) ? ptE(['socket']) : ptE(['gasp']) };
  // sabit moyka / plitənin mərkəzi (mətbəx xətti boyu): çıxışdan (yazılıbsa) və ya əl ilə ölçüdən
  const pinC = (key, W, oo) => { const pn = (oo || o)[key].pin; if (!pn || !pn.on) return null; if (pn.src !== 'man' && pinPt[key] !== null) return pinPt[key]; const a = kitPinA(pn, W, U); return a === null ? null : a + W / 2; };
  // istifadəçinin yazdığı moyka / plitə yeri penallardan önəmlidir: penallar o yerə qoyulmur (sonra yer yenə boşalır — moyka / plitə axtarışı üçün)
  const resv = FXres.slice(), resvFull = []; FXres.forEach(q => low.push(q));
  if (!FX.some(f => f.role === 'sink' || f.role === 'hob')) { const sw0 = kitStd(Math.max(450, o.sink.W)), hw0 = o.oven.place === 'hob' ? Math.max(600, kitStd(Math.max(o.hob.W, o.oven.W + 5))) : kitStd(Math.max(450, o.hob.W));
    // sabit yer — ideal yer ± tolerans: modul hara sürüşsə də nöqtə ± R.edge həmişə onun içindədir, penallar o hissəyə qoyulmur
    [['sink', sw0, 0], ['hob', hw0, 150]].forEach(([key, w, m]) => { const c = pinC(key, w); if (c === null) return; const e = Math.min(R.edge, w / 2), q = { a: c - e - m, b: c + e + m, what: 'pinres' }; if (q.a >= -0.5 && q.b <= U + 0.5) { low.push(q); resv.push(q); } resvFull.push({ a: Math.max(0, c - w + e - m), b: Math.min(U, c + w - e + m), what: 'pinres' }); }); }   // plitənin yanında penal / soyuducu ən azı 150 mm aralı
  const tallPin = { fridge: F.pin, ovenTall: o.oven.pin, mwTall: o.mw.pin }, tallName = { fridge: 'soyuducu', ovenTall: 'duxovka penalı', mwTall: 'mikrodalğalı penalı' };
  tallList.slice().forEach(t => {
    let pa = kitPinA(tallPin[t.role], t.W, U); if (pa === null) return;
    if (pa >= -0.5 && pa < uS) pa = uS; else if (pa + t.W <= U + 0.5 && pa + t.W > uE) pa = uE - t.W;   // divara qədər yazılıb — montaj boşluğundan sonra
    if (pa >= -0.5 && pa + t.W <= U + 0.5 && free(low, pa, pa + t.W) && free(up, pa, pa + t.W) && deepOK(pa, pa + t.W)) { const r = addSlot(pa, pa + t.W, t.role, 'tall'); r.pin = true; if (t.role === 'fridge') fridge = r; else ovenT = r; tallList.splice(tallList.indexOf(t), 1); }
    else warn.push('Alınmadı: ' + pinTxt(tallName[t.role], tallPin[t.role]) + ' — ' + (pa < 0 || pa + t.W > U ? 'xəttin kənarından çıxır' : 'həmin yeri maneə və ya başqa modul tutur') + ', adi qaydada qoyuldu');
  });
  // qalan (sabit olmayan) penallar sabit moykanın / plitənin bütün tolerans zonasına da qoyulmur
  resvFull.forEach(q => { low.push(q); resv.push(q); });
  { let edge = atStart ? uS : uE;
    tallList.forEach(t => {
      let a = atStart ? edge : edge - t.W;
      // qonşu modulla arada 1–150 mm qalırsa — penal ona söykənir, kiçik boşluq divar tərəfdə qalır (orada planka penala qoyulur)
      { const nx = atStart ? Math.min(...low.filter(q => q.a >= a + t.W - 1e-6).map(q => q.a)) - (a + t.W) : a - Math.max(...low.filter(q => q.b <= a + 1e-6).map(q => q.b)), sh = atStart ? nx : -nx;
        if (nx > 0.5 && nx < 150 && !(t.role === 'fridge' && F.type === 'free' && F.box !== 'side') && free(low, a + sh, a + sh + t.W) && free(up, a + sh, a + sh + t.W) && deepOK(a + sh, a + sh + t.W)) a += sh; }
      const ok = free(low, a, a + t.W) && free(up, a, a + t.W) && deepOK(a, a + t.W);
      let sl = ok ? { a, b: a + t.W } : place(t.W, atStart ? edge + t.W / 2 : edge - t.W / 2, (x, y) => free(up, x, y) && deepOK(x, y));
      if (!sl) { warn.push((t.role === 'fridge' ? 'Soyuducu' : t.role === 'ovenTall' ? 'Duxovka penalı' : t.role === 'penal' ? 'Əlavə penal' : 'Mikrodalğalı penalı') + ' üçün yer tapılmadı'); return; }
      const r = addSlot(sl.a, sl.b, t.role, 'tall'); if (t.role === 'fridge') fridge = r; else if (t.role !== 'penal') ovenT = r;
      edge = atStart ? sl.b : sl.a;
    }); }
  { let edge = atStart ? uE : uS;   // əlavə penallar — o biri başda
    tallOther.forEach(t => {
      let a = atStart ? edge - t.W : edge;
      { const nx = !atStart ? Math.min(...low.filter(q => q.a >= a + t.W - 1e-6).map(q => q.a)) - (a + t.W) : a - Math.max(...low.filter(q => q.b <= a + 1e-6).map(q => q.b)), sh = !atStart ? nx : -nx;
        if (nx > 0.5 && nx < 150 && !(t.role === 'fridge' && F.type === 'free' && F.box !== 'side') && free(low, a + sh, a + sh + t.W) && free(up, a + sh, a + sh + t.W) && deepOK(a + sh, a + sh + t.W)) a += sh; }
      const ok = free(low, a, a + t.W) && free(up, a, a + t.W) && deepOK(a, a + t.W);
      const sl = ok ? { a, b: a + t.W } : place(t.W, atStart ? edge - t.W / 2 : edge + t.W / 2, (x, y) => free(up, x, y) && deepOK(x, y));
      if (!sl) { warn.push('Əlavə penal üçün yer tapılmadı'); return; }
      addSlot(sl.a, sl.b, 'penal', 'tall'); edge = atStart ? sl.a : sl.b;
    }); }
  // penalın yanında 1–150 mm qalıbsa (künc / divar / başqa penal ilə arada) — üst sırada da o yer saxlanır, planka penala bütün hündürlüyə qoyulur
  slots.filter(sl => sl.row === 'tall' && !sl.keep && sl.role !== 'penal' && !(sl.role === 'fridge' && F.type === 'free' && F.box !== 'side')).forEach(sl => {
    const r = runOf(sl.a), others = low.filter(q => !(Math.abs(q.a - sl.a) < 1e-6 && Math.abs(q.b - sl.b) < 1e-6) && q.what !== 'pinres');
    const L0 = Math.max(r.u0, ...others.filter(q => q.b <= sl.a + 1e-6).map(q => q.b)), R0 = Math.min(r.u1, ...others.filter(q => q.a >= sl.b - 1e-6).map(q => q.a));
    if (sl.a - L0 > 0.5 && sl.a - L0 < 150 && free(up, L0, sl.a)) occ(up, L0, sl.a, 'tallfill');
    if (R0 - sl.b > 0.5 && R0 - sl.b < 150 && free(up, sl.b, R0)) occ(up, sl.b, R0, 'tallfill');
  });
  // üst künc modulu ilə penal arasında 250 mm-dən az qalıbsa — künc modulu penala qədər enlənir
  cornersU.forEach(c => { const uc = up.find(q => q.what === 'ucorner' && Math.abs(q.a - c.a) < 1e-6 && Math.abs(q.b - c.b) < 1e-6);
    slots.filter(sl => sl.row === 'tall').forEach(sl => {
      if (sl.a > c.b + 1e-6 && sl.a - c.b < 250) { c.W += sl.a - c.b; c.b = sl.a; }
      if (sl.b < c.a - 1e-6 && c.a - sl.b < 250) { c.W2 += c.a - sl.b; c.a = sl.b; } });
    if (uc) { uc.a = c.a; uc.b = c.b; } });
  // əlavə penal: yanında 1–150 mm-lik boşluq qalıbsa (oraya modul sığmır) — penal enlənir
  slots.filter(sl => sl.role === 'penal' && !sl.keep).forEach(sl => {
    const grow = (side) => { const others = low.filter(q => !(Math.abs(q.a - sl.a) < 1e-6 && Math.abs(q.b - sl.b) < 1e-6));
      const g = side < 0 ? Math.min(sl.a - runOf(sl.a).u0, ...others.filter(q => q.b <= sl.a + 1e-6).map(q => sl.a - q.b)) : Math.min(runOf(sl.a).u1 - sl.b, ...others.filter(q => q.a >= sl.b - 1e-6).map(q => q.a - sl.b));
      if (!(g > 0.5 && g < 150)) return; const na = side < 0 ? sl.a - g : sl.a, nb = side < 0 ? sl.b : sl.b + g;
      if (!up.filter(q => !(Math.abs(q.a - sl.a) < 1e-6 && Math.abs(q.b - sl.b) < 1e-6)).every(q => !(na < q.b - 1e-6 && nb > q.a + 1e-6))) return;
      [low, up].forEach(row => row.forEach(q => { if (Math.abs(q.a - sl.a) < 1e-6 && Math.abs(q.b - sl.b) < 1e-6) { q.a = na; q.b = nb; } })); sl.a = na; sl.b = nb; };
    grow(-1); grow(1);
  });
  resv.forEach(q => { const i = low.indexOf(q); if (i >= 0) low.splice(i, 1); });
  // su / kanalizasiya nöqtəsi — moyka onun yanında; ventilyasiya — aspirator onun yanında
  const pointU = types => { let best = null; plan.objs.forEach(ob => { if (!types.includes(ob.t)) return; runs.forEach(r => { if (ob.w !== r.wi) return; const x = ob.x + ob.W / 2; if (x < r.r0 || x > r.r1) return; const u = r.u0 + x - r.r0; if (!best) best = u; }); }); return best; };
  const drainP = pointU(['drain']), waterP = pointU(['water']), water = drainP !== null ? drainP : waterP !== null ? waterP : pointU(['pipe']), vent = pointU(['vent']), gasP = o.hob.gas ? pointU(['gasp']) : null;
  const fromF = f => atStart ? f * U : (1 - f) * U;
  const sPt0 = drainP !== null ? { u: drainP, n: 'kanalizasiya' } : waterP !== null ? { u: waterP, n: 'su / kanalizasiya çıxışı' } : null, sPt = X.relax ? null : sPt0;
  // plitə: əsasən aspiratorun hava xəttinə (ventilyasiya), elektrik plitə — rozetkaya; qaz çıxışı ən az vacibdir (kranı adətən moyka şkafındadır, şlanqla uzanır) — yalnız yumşaq üstünlük
  const sockP = !o.hob.gas ? pointU(['socket']) : null, hPt0 = vent !== null ? { u: vent, n: 'ventilyasiya' } : sockP !== null ? { u: sockP, n: 'rozetka' } : null, hPt = X.relax ? null : hPt0;
  // dayanacaq: hündür modul, blok (qapı, kolon …), moyka/plitə və xəttin ucu; künc, qabyuyan və adi modul səth sayılır
  const stoppers = () => low.filter(q => q.what !== 'corner' && q.what !== 'dw' && q.what !== 'wm' && q.what !== 'ucorner' && q.what !== 'keepc');
  const counterAt = (x, dir, extra) => { let best = dir > 0 ? U - x : x; stoppers().concat(extra || []).forEach(q => { if (dir > 0 && q.a >= x - 1e-6) best = Math.min(best, q.a - x); if (dir < 0 && q.b <= x + 1e-6) best = Math.min(best, x - q.b); }); return Math.max(0, best); };
  const wP = u => { const w0 = toWall(u), g = G.walls[w0.wi]; return [g.p0[0] + g.d[0] * w0.s + g.n[0] * o.baseD, g.p0[1] + g.d[1] * w0.s + g.n[1] * o.baseD]; };
  const dist = (p1, p2) => Math.hypot(p1[0] - p2[0], p1[1] - p2[1]);
  const nearCorner = (a, b) => corners.some(c => a < c.b + 100 && b > c.a - 100);
  // 2–3) moyka + qabyuyan + plitə birlikdə: bütün variantlar qaydalara görə xallanır, ən yaxşısı seçilir
  let sW = kitStd(Math.max(450, o.sink.W)), hW = o.oven.place === 'hob' ? Math.max(600, kitStd(Math.max(o.hob.W, o.oven.W + 5))) : kitStd(Math.max(450, o.hob.W));
  const dwW = o.dw;
  if (o.hob.W > hW || o.sink.W > sW) warn.push('Cihaz modula sığmır — ölçünü yoxlayın');
  const fS = FX.find(f => f.role === 'sink' && f.row === 'low'), fH = FX.find(f => f.role === 'hob' && f.row === 'low'), fD = FX.find(f => f.role === 'dw' && f.row === 'low');
  if (fS) sW = fS.b - fS.a; if (fH) hW = fH.b - fH.a;
  // qabyuyan: saxlanılan və ya sabit yeri yazılıb — əvvəlcədən qoyulur (moykanın yanında olmaya da bilər)
  let dwFix = null;
  if (fD) { dwFix = addSlot(fD.a, fD.b, 'dw', 'low'); dwFix.keep = true; }
  // paltaryuyan: saxlanılan və ya sabit yeri yazılıb — əvvəlcədən (moyka axtarışı onu nəzərə alsın)
  const wmOn = o.wm.type !== 'none', wmW = o.wm.W; let wmSl = slots.find(q => q.role === 'wm') || null;
  if (wmOn && !wmSl) { const wa = kitPinA(o.wmPin, wmW, U); if (wa !== null) { if (wa >= -0.5 && wa + wmW <= U + 0.5 && free(low, wa, wa + wmW) && deepOK(wa, wa + wmW)) { wmSl = addSlot(wa, wa + wmW, 'wm', 'low'); wmSl.pin = true; } else warn.push('Alınmadı: ' + pinTxt('paltaryuyan', o.wmPin) + ' — ' + (wa < 0 || wa + wmW > U ? 'xəttin kənarından çıxır' : 'həmin yeri maneə və ya başqa modul tutur') + ', adi qaydada qoyuldu'); } }
  if (dwW && !dwFix) { const da = kitPinA(o.dwPin, dwW, U); if (da !== null) { if (da >= -0.5 && da + dwW <= U + 0.5 && free(low, da, da + dwW) && deepOK(da, da + dwW)) { dwFix = addSlot(da, da + dwW, 'dw', 'low'); dwFix.pin = true; } else warn.push('Alınmadı: ' + pinTxt('qabyuyan', o.dwPin) + ' — ' + (da < 0 || da + dwW > U ? 'xəttin kənarından çıxır' : 'həmin yeri maneə və ya başqa modul tutur') + ', adi qaydada qoyuldu'); } }
  const winUp = up.filter(q => q.what === 'window');
  const fridgeC = fridge ? wP((fridge.a + fridge.b) / 2) : null;
  const sinkPref = o.sink.at >= 0 ? o.sink.at : water !== null ? water : null, hobPref = o.hob.at >= 0 ? o.hob.at : hPt ? hPt.u : gasP !== null ? gasP : null;
  const step = U > 4500 ? 20 : 10;
  const sPinC = pinC('sink', sW), hPinC = pinC('hob', hW), sPinC0 = sPinC === null ? null : sPinC - sW / 2, hPinC0 = hPinC === null ? null : hPinC - hW / 2;
  const score = (sk, dwI, hb, wmI) => {
    let pen = 0;
    const ex = [sk, hb];
    // moykanın yanında səth (qabyuyan səth sayılır)
    const sl = counterAt(sk.a, -1, [hb]), sr = counterAt(sk.b, 1, [hb]), smin = Math.min(sl, sr), smax = Math.max(sl, sr);
    if (smin < 450) pen += (450 - smin) * 2; if (smax < 600) pen += (600 - smax) * 2;
    // plitənin yanında səth
    const hl = counterAt(hb.a, -1, [sk]), hr = counterAt(hb.b, 1, [sk]);
    [hl, hr].forEach(v => { if (v < 300) pen += (300 - v) * 5; else if (v < 400) pen += (400 - v); });
    // iş zonası: moyka ilə plitə arasında (aralarında dayanacaq yoxdursa)
    const [L1, R1] = hb.a >= sk.b ? [sk.b, hb.a] : [hb.b, sk.a];
    const between = stoppers().some(q => q.a >= L1 - 1e-6 && q.b <= R1 + 1e-6);
    // arada hündür modul / maneə varsa — iş zonası moykanın o biri yanındakı səthdir (bir az cərimə ilə)
    const prep = between ? smax : R1 - L1; if (between) pen += 250;
    if (prep < 600) pen += (600 - prep) * 3; else if (prep < 900) pen += (900 - prep) * 0.6;
    // iş üçbucağı
    if (fridgeC) { const sc = wP((sk.a + sk.b) / 2), hc = wP((hb.a + hb.b) / 2), legs = [dist(fridgeC, sc), dist(sc, hc), dist(hc, fridgeC)], sum = legs[0] + legs[1] + legs[2];
      legs.forEach(l => { if (l < 1200) pen += (1200 - l) * 0.5; else if (l > 2700) pen += (l - 2700) * 0.5; }); if (sum > 7000) pen += sum - 7000; }
    // su / ventilyasiya nöqtəsi, istifadəçinin yeri
    const scc = (sk.a + sk.b) / 2, hcc = (hb.a + hb.b) / 2;
    if (sinkPref !== null) pen += Math.abs(scc - sinkPref) * (o.sink.at >= 0 ? 5 : sPt ? 2 : 0.8); else pen += Math.abs(scc - fromF(0.4)) * 0.05;
    if (sPinC !== null) pen += Math.abs(scc - sPinC) * 10; if (hPinC !== null) pen += Math.abs(hcc - hPinC) * 8;   // sabit yerin ortasından sürüşmə — cərimə (ən yaxşısı tam ortada)
    if (hobPref !== null) pen += Math.abs(hcc - hobPref) * (o.hob.at >= 0 ? 5 : hPt ? 1.5 : 0.4);
    if (winUp.some(q => hb.a < q.b && hb.b > q.a)) pen += 2500;
    if (nearCorner(hb.a, hb.b)) pen += 400; if (nearCorner(sk.a, sk.b)) pen += 150;
    // qırıntı: 150-dən dar boşluq (doldurucu) və 300-dən dar (dar modul)
    const occd = low.concat([sk, hb].concat(dwI ? [dwI] : [], wmI ? [wmI] : [])).sort((x, y) => x.a - y.a); let c0 = 0;
    occd.forEach(q => { const g = q.a - c0; if (g > 1 && g < 150) pen += 120; else if (g >= 150 && g < 300) pen += 40; c0 = Math.max(c0, q.b); }); { const g = U - c0; if (g > 1 && g < 150) pen += 120; else if (g >= 150 && g < 300) pen += 40; }
    return pen;
  };
  const fridgeOK = (a, b) => !fridge || b <= fridge.a - 150 || a >= fridge.b + 150;
  const rng = W => { const a = []; for (let x = 0; x + W <= U + 1e-6; x += step) a.push(x); return a; };
  const wmNeed = wmOn && !wmSl;
  const search = (SA, HA, all) => { let best = null, top = all ? [] : null; const tight = SA.length < 60 || HA.length < 60;
    SA.forEach(sa => {
      const sk = cSink ? { a: cSink.a, b: cSink.b } : { a: sa, b: sa + sW }; if (!cSink && (sk.a < -0.5 || sk.b > U + 0.5 || !free(low, sk.a, sk.b) || !deepOK(sk.a, sk.b, true))) return;
      const dwOpts = dwW && !dwFix ? [{ a: sk.b, b: sk.b + dwW }, { a: sk.a - dwW, b: sk.a }].filter(d => d.a >= -0.5 && d.b <= U + 0.5 && free(low, d.a, d.b) && deepOK(d.a, d.b)) : [null];
      if (!dwOpts.length || (tight && dwOpts[0] !== null)) dwOpts.push(null);   // yer darsa (sabit plitə / moyka) — qabyuyan yanında olmayan variant da (sonra ən yaxın yerə)
      // paltaryuyan: moyka / qabyuyan blokunun yanında (su xəttinə yaxın); sığmırsa — sonra ən yaxın boş yerə (cərimə ilə)
      const wetOpts = []; dwOpts.forEach(dwI => { if (!wmNeed) { wetOpts.push([dwI, null]); return; }
        const a0 = Math.min(sk.a, dwI ? dwI.a : sk.a), b0 = Math.max(sk.b, dwI ? dwI.b : sk.b);
        const ws = [{ a: b0, b: b0 + wmW }, { a: a0 - wmW, b: a0 }].filter(q => q.a >= -0.5 && q.b <= U + 0.5 && free(low, q.a, q.b) && deepOK(q.a, q.b));
        ws.forEach(q => wetOpts.push([dwI, q])); if (!ws.length || tight) wetOpts.push([dwI, null]); });   // paltaryuyan yanında olmasa da (sonra ən yaxın yerə, cərimə ilə)
      wetOpts.forEach(([dwI, wmI]) => {
        const busy = [sk].concat(dwI ? [dwI] : [], wmI ? [wmI] : []);
        HA.forEach(ha => {
          const hb = { a: ha, b: ha + hW };
          if (hb.a < -0.5 || hb.b > U + 0.5 || !free(low, hb.a, hb.b) || busy.some(q => hb.a < q.b - 1e-6 && hb.b > q.a + 1e-6) || (!fH && !fridgeOK(hb.a, hb.b)) || (o.oven.place === 'hob' && !fH && !deepOK(hb.a, hb.b))) return;
          if (wmI && hb.a < wmI.b + 50 && hb.b > wmI.a - 50) return;   // paltaryuyan plitənin yanında olmasın
          const sc = score(sk, dwI, hb, wmI) + (dwW && !dwI && !dwFix ? 800 : 0) + (wmNeed && !wmI ? 600 : 0);
          if (all) { top.push({ sc, sk, dwI, hb, wmI }); if (top.length > 400) { top.sort((x, y) => x.sc - y.sc); top.length = 120; } }
          else if (!best || sc < best.sc) best = { sc, sk, dwI, hb, wmI };
        });
      });
    });
    if (!all) return best;
    // ən yaxşı 3 fərqli düzülüş (moyka / plitə 300 mm-dən çox fərqli və ya qabyuyan o biri tərəfdə)
    top.sort((x, y) => x.sc - y.sc); const out = [];
    const dwSide = q => (q.dwI ? (q.dwI.a >= q.sk.b - 1 ? 'R' : 'L') : '-');
    const wmSide = q => (q.wmI ? (q.wmI.a >= q.sk.b - 1 ? 'R' : 'L') : '-');
    for (const c of top) { if (out.some(q => Math.abs(q.sk.a - c.sk.a) < 200 && Math.abs(q.hb.a - c.hb.a) < 200 && dwSide(q) === dwSide(c) && wmSide(q) === wmSide(c))) continue; out.push(c); if (out.length >= 5) break; }
    return out; };
  // sabit moyka / plitə: istifadəçinin yazdığı yer dəqiq; yazılmayıbsa — çıxışın (kanalizasiya / su, qaz / ventilyasiya) üstü, ±100 mm
  // çıxış modulun içində: ideal — mərkəzdə; olmasa modulun sol / sağ kənarından ən azı R.edge mm içəridə (ümumi ayarlar)
  const near = (c, W) => { const e = Math.min(R.edge, W / 2), lo = c - W + e, hi = c - e, a0 = Math.round((c - W / 2) * 2) / 2, out = [a0]; for (let d = 10; a0 - d >= lo - 1e-6 || a0 + d <= hi + 1e-6; d += 10) { if (a0 - d >= lo - 1e-6) out.push(a0 - d); if (a0 + d <= hi + 1e-6) out.push(a0 + d); } return out; };
  const sFix0 = sPinC0, hFix0 = hPinC0;
  // künc moyka: moyka künc modulundadır (su çıxışına ən yaxın künc), axtarışda moyka yeri — künc
  const cSink = o.sinkCorner && !fS && corners.length ? corners.slice().sort((p, q) => (sPt ? Math.abs((p.a + p.b) / 2 - sPt.u) - Math.abs((q.a + q.b) / 2 - sPt.u) : 0))[0] : null;
  const SA = cSink ? [cSink.a] : fS ? [fS.a] : sFix0 !== null ? near(sFix0 + sW / 2, sW) : sPt ? near(sPt.u, sW) : null, HA = fH ? [fH.a] : hFix0 !== null ? near(hFix0 + hW / 2, hW) : hPt ? near(hPt.u, hW) : null;
  const sWhy = sFix0 !== null ? pinTxt('moyka', o.sink.pin) : sPt ? 'moyka ' + sPt.n + 'nın üstünə' : '', hWhy = hFix0 !== null ? pinTxt('plitə', o.hob.pin) : hPt ? 'plitə ' + hPt.n + 'nın qarşısına' : '';
  // ən yaxşı 3 variant bir dəfə hesablanır (eyni girişlə ikinci dəfə — yaddaşdan)
  const skey = JSON.stringify([U, low, cutObs.map(q => [q.a, q.b, q.ob.t, q.row]), fridge && [fridge.a, fridge.b], SA, HA, sW, hW, dwW, dwFix && dwFix.a, sinkPref, hobPref, R.edge, o.oven.place, wmNeed && wmW, corners.map(c => [c.a, c.b]), cSink && cSink.a, winUp.map(q => [q.a, q.b])]);
  let cands = KSEARCH.get(skey);
  if (!cands) { cands = search(SA || rng(sW), HA || rng(hW), true); KSEARCH.set(skey, cands); if (KSEARCH.size > 24) KSEARCH.delete(KSEARCH.keys().next().value); }
  let best = cands[X.rank || 0] || cands[0] || null, pinS = !!SA && !!best, pinH = !!HA && !!best;
  const nVar = cands.length;
  const SAll = fS ? [fS.a] : rng(sW), HAll = fH ? [fH.a] : rng(hW);   // saxlanılan moyka / plitə heç vaxt yerindən oynamır
  if (!best && (SA || HA)) {
    // ikisi birlikdə alınmadısa — biri yerində qalsın (istifadəçinin yazdığı sabit yer çıxışdan önəmlidir)
    if (SA && HA) { const sFirst = sFix0 !== null || hFix0 === null;
      const tryS = () => { const b = search(SA, HAll); if (b) { pinS = true; warn.push('Alınmadı: ' + hWhy + ' — moyka, qabyuyan, soyuducu və ya maneə ilə toqquşur'); } return b; };
      const tryH = () => { const b = search(SAll, HA); if (b) { pinH = true; warn.push('Alınmadı: ' + sWhy + ' — başqa modul və ya maneə ilə toqquşur'); } return b; };
      best = sFirst ? (tryS() || tryH()) : (tryH() || tryS()); }
    if (!best) { best = search(SAll, HAll); if (!(fS && fH)) warn.push('Alınmadı: ' + [SA ? sWhy : '', HA ? hWhy : ''].filter(Boolean).join(', ') + ' — xəttdən çıxır və ya maneə, soyuducu, başqa modul var; adi qaydada qoyuldu'); }
  }
  let sink = null, dw = null, hob = null;
  if (best && cSink) { cSink.sink = true; sink = { a: cSink.a, b: cSink.b, role: 'sink', row: 'low', corner: true }; }
  if (best) { if (!cSink) sink = addSlot(best.sk.a, best.sk.b, 'sink', 'low'); if (fS) sink.keep = true; else if (pinS) sink.pin = true; if (best.dwI) dw = addSlot(best.dwI.a, best.dwI.b, 'dw', 'low'); else if (dwFix) dw = dwFix; else if (dwW) warn.push('Qabyuyan moykanın yanına sığmadı — çıxarıldı'); hob = addSlot(best.hb.a, best.hb.b, 'hob', 'low'); if (fH) hob.keep = true; else if (pinH) hob.pin = true; if (best.wmI && !wmSl) wmSl = addSlot(best.wmI.a, best.wmI.b, 'wm', 'low'); }
  else {
    // saxlanılan (sabitlənmiş) moyka / plitə — yerində qalır, yeni modul qoyulmur
    if (fS) { sink = addSlot(fS.a, fS.b, 'sink', 'low'); sink.keep = true; }
    if (fH) { hob = addSlot(fH.a, fH.b, 'hob', 'low'); hob.keep = true; if (fH.noOven) hob.noOven = true; }
    const s2 = sink ? null : place(sW, fromF(0.4), (a, b) => deepOK(a, b, true)) || place(sW, fromF(0.4)); if (s2) sink = addSlot(s2.a, s2.b, 'sink', 'low'); else if (!sink) warn.push('Moyka üçün yer tapılmadı');
    let h2 = hob ? null : place(hW, fromF(0.8), (a, b) => fridgeOK(a, b) && (o.oven.place !== 'hob' || deepOK(a, b)));
    if (!hob && !h2 && o.oven.place === 'hob') { h2 = place(hW, fromF(0.8), fridgeOK); if (h2) warn.push('Plitənin altında duxovka üçün tam dərinlikli yer yoxdur (kolon / boru) — altına siyirmə qoyuldu, duxovkanı penala keçirin'); }
    if (h2) { hob = addSlot(h2.a, h2.b, 'hob', 'low'); if (o.oven.place === 'hob' && !deepOK(h2.a, h2.b)) hob.noOven = true; } else if (!hob) warn.push('Plitə üçün yer tapılmadı');
    if (dwW && !dwFix) warn.push('Qabyuyan üçün yer tapılmadı');
  }
  if (gasP !== null && hob && hFix0 === null && Math.abs((hob.a + hob.b) / 2 - gasP) > 300) info.push('Plitə qaz çıxışından ' + fmt(Math.round(Math.abs((hob.a + hob.b) / 2 - gasP))) + ' mm aralıdır — şlanq / boru uzadılmalıdır');
  // sabit yer ilə çıxış bir-birinə uyğun gəlmirsə — biri səhv yazılıb ola bilər
  if (sink && sPt && sFix0 !== null && Math.abs((sink.a + sink.b) / 2 - sPt.u) > 300) warn.push('Moykanın sabit yeri ' + sPt.n + 'dan ' + fmt(Math.round(Math.abs((sink.a + sink.b) / 2 - sPt.u))) + ' mm aralıdır — ölçülərdən biri səhv ola bilər (sabit yer üstün tutuldu)');
  else if (water !== null && sink && Math.abs((sink.a + sink.b) / 2 - water) > 300) info.push('Moyka ' + (sPt ? sPt.n : 'boru') + 'dan ' + fmt(Math.round(Math.abs((sink.a + sink.b) / 2 - water))) + ' mm aralıdır — boru uzadılmalıdır');
  if (hob && hPt && hFix0 !== null && Math.abs((hob.a + hob.b) / 2 - hPt.u) > 300) warn.push('Plitənin sabit yeri ' + hPt.n + 'dan ' + fmt(Math.round(Math.abs((hob.a + hob.b) / 2 - hPt.u))) + ' mm aralıdır — ölçülərdən biri səhv ola bilər (sabit yer üstün tutuldu)');
  // qabyuyan moykanın yanına sığmadısa — su xəttinə ən yaxın boş yerə
  if (dwW && !dw && sink) { const wp0 = sPt ? sPt.u : (sink.a + sink.b) / 2, d2 = place(dwW, wp0, (a, b) => deepOK(a, b) && !(hob && a < hob.b + 50 && b > hob.a - 50));
    if (d2) { dw = addSlot(d2.a, d2.b, 'dw', 'low'); const k = warn.indexOf('Qabyuyan moykanın yanına sığmadı — çıxarıldı'); if (k >= 0) warn.splice(k, 1); info.push('Qabyuyan moykanın yanına sığmadı — ' + fmt(Math.round(Math.abs((d2.a + d2.b) / 2 - wp0))) + ' mm aralı qoyuldu'); } }
  // paltaryuyan: su / kanalizasiya xəttinə (yoxdursa moykaya) ən yaxın boş yer, tam dərinlik, plitədən aralı
  if (wmOn && !wmSl) {
    const wp = sPt ? sPt.u : sink ? (sink.a + sink.b) / 2 : fromF(0.4), w2 = place(wmW, wp, (a, b) => deepOK(a, b) && !(hob && a < hob.b + 50 && b > hob.a - 50));
    if (w2) { wmSl = addSlot(w2.a, w2.b, 'wm', 'low'); const dd = Math.abs((w2.a + w2.b) / 2 - wp); if (dd > 1200) info.push('Paltaryuyan ' + (sPt ? sPt.n : 'moyka') + 'dan ' + fmt(Math.round(dd)) + ' mm aralıdır — şlanq uzadılmalıdır'); }
    else warn.push('Paltaryuyan üçün yer tapılmadı (' + fmt(wmW) + ' mm boş, tam dərin yer lazımdır)');
  }
  if (wmOn && o.wm.H > o.wt - WT_TYPES[o.wtType].t + (o.wm.type === 'built' ? 10 : 0)) warn.push('Paltaryuyan ' + fmt(o.wm.H) + ' mm hündürdür, səthin altı ' + fmt(o.wt - WT_TYPES[o.wtType].t) + ' mm — ' + (o.wm.type === 'free' ? 'üst qapağı çıxarılan (≈820 mm) model seçin və ya səthi qaldırın' : 'quraşdırılan model seçin (≈820 mm)'));
  const wet = [sink, dw, wmSl].filter(Boolean);
  // 4) boş yerlər — saxlama modulları (plitənin yanı siyirməli), dar yer — dar modul, 150-dən az — doldurucu
  const lowMods = [];
  slots.forEach(sl => lowMods.push(sl));
  const gaps = (row, lo, hi) => { const occd = row.filter(q => q.b > lo && q.a < hi).sort((x, y) => x.a - y.a), g = []; let c = lo; occd.forEach(q => { if (q.a > c + 1e-6) g.push([c, q.a]); c = Math.max(c, q.b); }); if (hi > c + 1e-6) g.push([c, hi]); return g; };
  const split = (len, mod, min, max) => { if (len < min) return []; let n = Math.max(1, Math.round(len / mod)); while (len / n > max) n++; while (n > 1 && len / n < min) n--; const w = Math.floor(len / n / 5) * 5, out = Array(n).fill(w); out[n - 1] = Math.round((len - w * (n - 1)) * 2) / 2; return out; };
  const fillers = [];
  runs.forEach(r => gaps(low, r.u0, r.u1).forEach(([a, b]) => {
    const len = b - a;
    if (len < 150) { if (len >= 1) fillers.push({ a, b, row: 'low' }); return; }
    const nar = w => (R.narrowFill === 'cargo' && w >= ACC.cargo.minW ? 'cargo' : 'narrow');   // dar alt modul: kargo və ya qapılı (ümumi ayarlar)
    if (len < 300) { lowMods.push({ a, b, role: nar(len), row: 'low' }); return; }
    const FM = KV_MODS[X.fill || 0];
    let t = a; split(len, FM[0], FM[1], FM[2]).forEach(w => { const nearHob = hob && (Math.abs(t - hob.b) < 1 || Math.abs(t + w - hob.a) < 1); lowMods.push({ a: t, b: t + w, role: w < R.narrowW ? nar(w) : nearHob && R.hobSide === 'drawers' ? 'drawers' : 'base', row: 'low' }); t += w; });
  }));
  wallGaps.forEach(q => fillers.push({ a: q.a, b: q.b, row: 'low', wall: true }));
  corners.forEach(c => { if (FX.some(f => f.role === 'corner' && f.a < c.b && f.b > c.a)) return; lowMods.push({ a: c.a, b: c.b, role: 'corner', row: 'low', corner: c }); });
  // 5) üst sıra: aspirator üstü plitənin üstündə, qalanı üst modullar
  const upMods = [];
  if (o.upper.on) cornersU.forEach(c => upMods.push({ a: c.a, b: c.b, role: 'cornerUp', row: 'up', corner: c }));   // üst künc modulu
  if (o.upper.on) {
    if (hob && !FX.some(f => f.role === 'hood' || f.role === 'hoodFree')) {
      // aspirator plitənin ortasına: daxili — şkafda (modul), divar / maili — modulsuz boş yer, yoxdursa — üstündə modul qoyulmur (buxar)
      const hw = o.hood.type === 'built' ? Math.max(hob.b - hob.a, o.hood.W) : Math.max(o.hood.W, hob.b - hob.a), c0 = (hob.a + hob.b) / 2, run = runOf(c0);
      let a = Math.max(run.u0, Math.min(run.u1 - hw, c0 - hw / 2)), b = a + hw;
      if (!free(up, a, b)) { a = hob.a; b = hob.b; }
      if (free(up, a, b)) { upMods.push({ a, b, role: o.hood.type === 'built' ? 'hood' : 'hoodFree', row: 'up' }); occ(up, a, b, 'hood'); }
      else info.push('Plitənin üstündə pəncərə / maneə var — aspirator yeri saxlanmadı');
      if (o.hood.type === 'none') warn.push('Plitənin üstündə aspirator yoxdur — buxar və yağ üst modulları korlayır');
      if (o.hood.type === 'built' && o.hood.align === 'line' && K.uElev - o.wt < o.hood.clr - 50) info.push('Aspirator modulu üst modullarla bir xətdədir: altı plitədən ' + fmt(K.uElev - o.wt) + ' mm (tövsiyə ' + fmt(o.hood.clr) + ' mm) — aspiratorun təlimatına baxın');
    }
    runs.forEach(r => gaps(up, r.u0, r.u1).forEach(([a, b]) => { const len = b - a; if (len < 250) { if (len < 1) return;
      // dar yer daxili aspirator modulunun yanındadırsa — modul enlənir (planka və antresolda boşluq qalmasın)
      const hm = upMods.find(q => q.role === 'hood' && (Math.abs(q.b - a) < 1 || Math.abs(q.a - b) < 1)); if (hm && hm.b - hm.a + len <= 1200) { if (Math.abs(hm.b - a) < 1) hm.b = b; else hm.a = a; occ(up, a, b, 'hood'); return; }
      // iki penal arasında (planka qoyulacaq üst modul yoxdur) — dar üst modul (150–250 mm, bir qapı)
      { const TQ = ['fridge', 'ovenTall', 'mwTall', 'penal', 'keep'], lq = up.find(q => Math.abs(q.b - a) < 1), rq = up.find(q => Math.abs(q.a - b) < 1), isT = q => q && TQ.includes(q.what);
        if (len >= 150 && (isT(lq) || isT(rq)) && (isT(lq) || !lq) && (isT(rq) || !rq)) { upMods.push({ a, b, role: 'wall', row: 'up' }); return; } }
      fillers.push({ a, b, row: 'up' }); return; } let t = a; const FU = KV_MODS[X.fill || 0]; split(len, FU[0], 250, FU[2]).forEach(w => { upMods.push({ a: t, b: t + w, role: 'wall', row: 'up' }); t += w; }); }));
    wallGaps.forEach(q => fillers.push({ a: q.a, b: q.b, row: 'up', wall: true }));
    // mikrodalğalı üst modulda: eni çatan modul (plitəyə yaxın, aspiratorun yanında yox)
    if (o.mw.place === 'upper' && !FX.some(f => f.role === 'mwUpper')) {
      const mwp = kitPinA(o.mw.pin, 0, U), need = Math.max(400, o.mw.W - 35 + 2 * tB), hc =   // quraşdırılan cihazın nişi çərçivədən ~35 mm dardır; sabit yer yazılıbsa — ona ən yaxın
        mwp !== null ? mwp : hob ? (hob.a + hob.b) / 2 : U / 2;
      const cand = upMods.filter(q => q.role === 'wall' && q.b - q.a >= need - 0.5 && !(hob && Math.abs(q.a - hob.b) < 1) && !(hob && Math.abs(q.b - hob.a) < 1)).sort((x, y) => Math.abs((x.a + x.b) / 2 - hc) - Math.abs((y.a + y.b) / 2 - hc));
      // eni çatan modul yoxdursa — yan-yana üst modulları birləşdirib yenidən bölür (biri mikrodalğalı üçün)
      if (!cand.length) { const ws = upMods.filter(q => q.role === 'wall').sort((x, y) => x.a - y.a), grp = []; ws.forEach(q => { const g0 = grp[grp.length - 1]; if (g0 && Math.abs(g0.b - q.a) < 1 && runOf(g0.a) === runOf(q.a)) { g0.b = q.b; g0.items.push(q); } else grp.push({ a: q.a, b: q.b, items: [q] }); });
        const gg = grp.filter(g0 => g0.b - g0.a >= need + 250 - 0.5 || Math.abs(g0.b - g0.a - need) < 150).sort((x, y) => Math.abs((x.a + x.b) / 2 - hc) - Math.abs((y.a + y.b) / 2 - hc))[0];
        if (gg) { gg.items.forEach(q => upMods.splice(upMods.indexOf(q), 1)); const len = gg.b - gg.a, mwW = len - Math.ceil(need / 10) * 10 < 250 ? len : Math.ceil(need / 10) * 10, left = Math.abs(gg.a - hc) <= Math.abs(gg.b - hc);
          const ma = left ? gg.a : gg.b - mwW, mm = { a: ma, b: ma + mwW, role: 'wall', row: 'up' }; upMods.push(mm); cand.push(mm);
          let t = left ? ma + mwW : gg.a; const restB = left ? gg.b : ma; if (restB - t >= 1) split(restB - t, 600, 250, 900).forEach(w => { upMods.push({ a: t, b: t + w, role: 'wall', row: 'up' }); t += w; }); } }
      if (cand.length) cand[0].role = 'mwUpper'; else warn.push('Mikrodalğalı üçün üst modul tapılmadı (ən azı ' + fmt(need) + ' mm en lazımdır)');
      if (uH < o.mw.H + 2 * tB + 10 + 100) warn.push('Mikrodalğalı üst modula sığmır: hündürlük ' + fmt(uH) + ' mm');
    }
  }
  // 5b) antresol: üst modulların, aspirator modulunun və penalların üstündə (eyni enlə); tavana qədər penal və divar aspiratoru üstündə yoxdur
  const antMods = [];
  if (o.ant.on) {
    if (antH < 150) warn.push('Antresol üçün yer yoxdur: üst modullardan tavana ' + fmt(Math.max(0, Math.round(ceilH - antElev))) + ' mm qalır');
    else {
      const fxA = FX.filter(f => f.row === 'ant'), freeA = (a, b) => !fxA.some(f => a < f.b - 1e-6 && b > f.a + 1e-6);
      upMods.filter(q => ['wall', 'mwUpper', 'hood'].includes(q.role)).forEach(q => { let a = q.a;
        // penal dərinliyində antresol küncdə: əvvəlki divarın antresolu küncə qədər dərindir — bu divarınkı ondan sonra başlayır
        if (o.ant.depth === 'tall') runs.forEach((r, k) => { if (k > 0 && Math.abs(q.a - (r.u0 + o.upper.D + 30)) < 1) a = r.u0 + o.baseD + 30; });
        if (q.b - a >= 150 && freeA(a, q.b)) antMods.push({ a, b: q.b, role: 'ant', row: 'ant' }); });
      upMods.filter(q => q.role === 'cornerUp').forEach(q => { if (freeA(q.a, q.b)) antMods.push({ a: q.a, b: q.b, role: 'cornerAnt', row: 'ant', corner: q.corner }); });   // künc antresolu
      slots.filter(sl => sl.row === 'tall' && (sl.role !== 'fridge' || ((F.type === 'built' || (F.type === 'free' && F.box !== 'open')) && F.to !== 'ceil'))).forEach(sl => { if (freeA(sl.a, sl.b)) antMods.push({ a: sl.a, b: sl.b, role: 'ant', row: 'ant', over: 'tall', overD: sl.role === 'fridge' && F.type === 'free' && F.box === 'side' ? Math.max(o.baseD, Math.min(650, F.D + 20)) : o.baseD }); });   // penalın üstündə — penalın dərinliyi
      // üst sırada doldurucu planka olan dar yer antresolda boş qalmasın: yanındakı (penal üstü olmayan) antresol uzanır
      antMods.sort((x, y) => x.a - y.a);
      fillers.filter(f => f.row === 'up' && !f.wall).forEach(f => { const L0 = antMods.find(q => Math.abs(q.b - f.a) < 1 && q.over !== 'tall' && runOf(q.a) === runOf(f.a)), R0 = antMods.find(q => Math.abs(q.a - f.b) < 1 && q.over !== 'tall' && runOf(q.a) === runOf(f.a));
        if (L0) L0.b = f.b; else if (R0) R0.a = f.a; });
    }
  }
  if (wallGaps.length) info.push('Montaj boşluğu: ' + wallGaps.map(q => PLAN_NAMES[toWall(q.a).wi] + ' divarının ' + (q.a < 1e-6 ? 'başında' : 'sonunda')).join(', ') + ' ' + fmt(o.wallGap) + ' mm boş saxlanıldı — modullar divara söykənmir, boşluq planka ilə bağlanır (planka yerində divara uyğun kəsilir)');
  fillers.filter(f => !f.wall).forEach(f => info.push('Doldurucu planka ' + fmt(Math.round(f.b - f.a)) + ' mm — ' + PLAN_NAMES[toWall(f.a).wi] + ' divarı, soldan ' + fmt(Math.round(toWall(f.a).s)) + ' mm (' + (f.row === 'up' ? 'üst' : 'alt') + ' sıra)'));
  // 6) modullar → şkaf təsviri
  const NAME = { penal: 'Penal ' + fmt(o.penal.W) + ' (rəfli)', fridge: F.type === 'built' ? 'Soyuducu penalı' : F.box === 'side' ? 'Soyuducu qutusu' : F.box === 'top' ? 'Soyuducu üstü qutu' : 'Soyuducu yeri', ovenTall: o.mw.place === 'tall' ? 'Duxovka + mikrodalğalı penalı' : 'Duxovka penalı', mwTall: 'Mikrodalğalı penalı', mwUpper: 'Üst modul (mikrodalğalı)', sink: 'Moyka altı', dw: 'Qabyuyan yeri', wm: o.wm.type === 'free' ? 'Paltaryuyan yeri (sərbəst)' : 'Paltaryuyan yeri', hob: o.oven.place === 'hob' ? 'Plitə altı (duxovka)' : 'Plitə altı', drawers: 'Siyirməli modul', base: 'Alt modul', narrow: 'Dar modul', cargo: 'Kargo modulu', corner: 'Künc modulu', hood: 'Aspirator modulu', hoodFree: o.hood.type === 'none' ? 'Plitə üstü (boş)' : 'Aspirator yeri (' + (o.hood.type === 'chimney' ? 'divar' : 'maili') + ')', wall: 'Üst modul' };
  const mods = lowMods.filter(md => !md.keep).concat(upMods, antMods).sort((x, y) => x.a - y.a || (x.row === 'up') - (y.row === 'up')).map(md => {
    if (md.role === 'corner' || md.role === 'cornerUp' || md.role === 'cornerAnt') return { role: md.role, sinkC: md.role === 'corner' && !!md.corner.sink, wi: md.corner.wi, s: 0, W: md.corner.W, W2: md.corner.W2, row: md.row, name: md.role === 'corner' ? NAME.corner : md.role === 'cornerUp' ? 'Üst künc modulu' : 'Künc antresolu', u: md.a, ub: md.b };
    const w0 = toWall(md.a + 0.5), W = Math.round((md.b - md.a) * 2) / 2;
    return { role: md.role, wi: w0.wi, s: Math.round((w0.run.r0 + md.a - w0.run.u0) * 2) / 2, W, row: md.row, name: md.noOven ? 'Plitə altı' : md.role === 'ant' ? 'Antresol' : NAME[md.role], u: md.a, ub: md.b, noOven: md.noOven || undefined, pin: md.pin || undefined, over: md.over || undefined, overD: md.overD || undefined };
  });
  // 7) ada
  const island = [];
  if (o.island.on) {
    // ada: yan divarlardakı modullardan keçid qədər aralı, otağın dərinliyinə sığmalıdır (arxasında ≥ 800 mm keçid)
    const gi = m > 2 ? 1 : 0, wI = walls[gi], g = G.walls[wI], r = runs[gi], zf = o.baseD + o.island.aisle + o.island.D;
    let x0 = r.r0, x1 = r.r1; const side = o.baseD + o.island.aisle;
    if (m >= 2 && gi === 0) x1 = Math.min(x1, g.L - side);
    if (m > 2) { x0 = Math.max(x0, side); x1 = Math.min(x1, g.L - side); }
    const L = Math.min(o.island.L, x1 - x0), depth = plan.walls[(wI + 1) % nW].L, mid = (x0 + x1) / 2;
    if (L < 600) warn.push('Ada üçün yer yoxdur — yan modullardan ' + fmt(o.island.aisle) + ' mm keçid qalmır (ada qoyulmadı)');
    else if (depth < zf + 800) warn.push('Ada otağın dərinliyinə sığmır: ' + fmt(zf + 800) + ' mm lazımdır, otaq ' + fmt(depth) + ' mm (ada qoyulmadı)');
    else { let t = 0; split(L, 600, 300, 900).forEach((w, i) => { island.push({ role: i % 2 ? 'base' : 'drawers', name: 'Ada ' + (i + 1), W: w, s1: mid + L / 2 - t, zf, g }); t += w; }); }
    if (island.length && o.island.D > o.baseD) info.push('Ada: səth ' + fmt(o.island.D) + ' mm — arxadan ' + fmt(o.island.D - o.baseD) + ' mm çıxıntı (bar oturacağı üçün ≥ 250 mm)');
    if (o.island.aisle < 1000) warn.push('Ada ilə mətbəx arasında keçid ' + fmt(o.island.aisle) + ' mm — ən azı 1000 mm (iki nəfər üçün 1200) olmalıdır');
  }
  // 8) erqonomika
  const ctr = sl => { if (!sl) return null; const w0 = toWall((sl.a + sl.b) / 2), g = G.walls[w0.wi]; return [g.p0[0] + g.d[0] * w0.s + g.n[0] * o.baseD, g.p0[1] + g.d[1] * w0.s + g.n[1] * o.baseD]; };
  const P3 = { fridge: ctr(fridge), sink: ctr(sink), hob: ctr(hob) }, tri = {};
  if (P3.fridge && P3.sink && P3.hob) {
    const d = (p, q) => Math.round(Math.hypot(p[0] - q[0], p[1] - q[1]));
    tri.fs = d(P3.fridge, P3.sink); tri.sh = d(P3.sink, P3.hob); tri.hf = d(P3.hob, P3.fridge); tri.sum = tri.fs + tri.sh + tri.hf;
    [['soyuducu–moyka', tri.fs], ['moyka–plitə', tri.sh], ['plitə–soyuducu', tri.hf]].forEach(([n, v]) => { if (v < 1200) warn.push('İş üçbucağı: ' + n + ' ' + fmt(v) + ' mm — çox yaxın (tövsiyə 1200–2700)'); else if (v > 2700) warn.push('İş üçbucağı: ' + n + ' ' + fmt(v) + ' mm — çox uzaq (tövsiyə 1200–2700)'); });
    if (tri.sum > 7000) warn.push('İş üçbucağının cəmi ' + fmt(tri.sum) + ' mm — 7 m-dən çox, gediş-gəliş yorucu olur');
  }
  // moyka/plitə yanında səth və iş zonası (yekun)
  if (sink) { const L1 = counterAt(sink.a, -1), R1 = counterAt(sink.b, 1), mx = Math.max(L1, R1), mn = Math.min(L1, R1); if (mn < 450 || mx < 600) warn.push('Moykanın yanında səth azdır: ' + fmt(Math.round(L1)) + ' / ' + fmt(Math.round(R1)) + ' mm (bir tərəfdə ≥ 600, o birində ≥ 450 mm)'); }
  if (hob) { const L1 = counterAt(hob.a, -1), R1 = counterAt(hob.b, 1); if (Math.min(L1, R1) < 300) warn.push('Plitənin yanında səth azdır: ' + fmt(Math.round(L1)) + ' / ' + fmt(Math.round(R1)) + ' mm (hər tərəfdə ≥ 300 mm — qazan sapı, yanğın)'); }
  if (sink && hob) { const [L1, R1] = hob.a >= sink.b ? [sink.b, hob.a] : [hob.b, sink.a], between = stoppers().some(q => q.a >= L1 - 1e-6 && q.b <= R1 + 1e-6 && q !== sink && q !== hob);
    if (between) info.push('Moyka ilə plitə arasında hündür modul / maneə var — iş zonası digər tərəfdədir'); else if (R1 - L1 < 600) warn.push('Moyka ilə plitə arasında iş zonası ' + fmt(Math.round(R1 - L1)) + ' mm — ən azı 600 mm (ideal 900–1200)'); }
  if (hob && winUp.some(q => hob.a < q.b && hob.b > q.a)) warn.push('Plitə pəncərənin altındadır — pərdə yanğın təhlükəsi, aspirator qoymaq olmur');
  if (o.upper.gap < 450) warn.push('Üst modullar səthə çox yaxındır (' + fmt(o.upper.gap) + ' mm) — ən azı 450 mm');
  if (o.wt < 850 || o.wt > 910) warn.push('İş səthi ' + fmt(o.wt) + ' mm — rahat hündürlük 850–910 mm (dirsəkdən 100–150 mm aşağı)');
  if (hob && o.hood.type !== 'none') { const lo = o.hob.gas ? 650 : 550, hi = o.hob.gas ? 750 : 650; if (o.hood.clr < lo || o.hood.clr > hi) warn.push('Aspirator plitədən ' + fmt(o.hood.clr) + ' mm yuxarıdadır — ' + (o.hob.gas ? 'qazda' : 'elektrikdə') + ' ' + lo + '–' + hi + ' mm olmalıdır'); }
  if (hob && o.hood.type === 'built' && o.upper.on && K.uTop - (o.wt + o.hood.clr) < 150) warn.push('Aspirator modulu üçün hündürlük azdır — aspiratoru alçaldın və ya üst modulları hündür edin');
  if (F.type !== 'none' && F.box !== 'top' && F.H + F.gT + (F.type === 'built' ? 118 : 0) > (F.to === 'ceil' ? plan.H - 20 : tallH)) warn.push('Soyuducu (' + fmt(F.H) + ' mm) penala sığmır — penalı tavana qədər edin və ya ölçünü yoxlayın');
  if (U < 1500) warn.push('Mətbəx çox qısadır (' + fmt(U) + ' mm) — bir nəfər üçün ən azı 1500 mm iş yeri lazımdır');
  cutObs.forEach(({ ob, row }) => { const T0 = PLAN_OBJ[ob.t]; const s0 = T0.name + ' ' + PLAN_NAMES[ob.w] + ' divarında (soldan ' + fmt(ob.x) + ' mm)'; if (!info.includes(s0 + ' — modullar onun ətrafında kəsilir')) info.push(s0 + ' — modullar onun ətrafında kəsilir'); });
  // variantın növü: ideal — moyka / plitə tam yazılan yerdə (sabit yer və ya çıxış), alternativ — tolerans içində sürüşüb, məcburi — sabit yer / çıxış pozulub
  const ref = X.ref || o, sRefC = pinC('sink', sW, ref), hRefC = pinC('hob', hW, ref), sRef = sRefC !== null ? sRefC : sPt0 ? sPt0.u : null, hRef = hRefC !== null ? hRefC : hPt0 ? hPt0.u : null;
  const dev = { sink: sink && sRef !== null ? Math.round(Math.abs((sink.a + sink.b) / 2 - sRef)) : null, hob: hob && hRef !== null ? Math.round(Math.abs((hob.a + hob.b) / 2 - hRef)) : null };
  const tolS = (sink ? sink.b - sink.a : sW) / 2 - R.edge, tolH = (hob ? hob.b - hob.a : hW) / 2 - R.edge;
  const forced = warn.some(w => /^Alınmadı/.test(w)) || (dev.sink !== null && dev.sink > tolS + 0.5) || (dev.hob !== null && dev.hob > tolH + 0.5) || (sRef !== null && !sink) || (hRef !== null && !hob);
  const cat = forced ? 'forced' : (dev.sink || 0) < 1 && (dev.hob || 0) < 1 ? 'ideal' : 'alt';
  return { ok: true, o, nVar, cat, dev, K: { wt: o.wt, baseH: o.wt - WT_TYPES[o.wtType].t, uElev: K.uElev, uH, tallH, ceilH, tB, antElev, antH }, walls, runs, U, mods, island, slots: { fridge, sink, dw, hob, ovenT }, tri, warn, info, fillers };
}
// nişli şkaf: zonalar aşağıdan yuxarı — { h (təmiz hündürlük, son zona — qalan), kind: 'drawers'|'niche'|'box', door, n }
// zonalar arasında sabit rəf; qapı zonaları (dz) mütləq hündürlüklə; alt panel yoxdursa (nicheFloor) niş döşəmədən başlayır
const KIT_OVEN_Y = 500, KIT_MW_Y = 1000, KIT_MW_UP = 1400;   // KIT_MW_UP — mikrodalğalı ayrıca yuxarıda seçiləndə standart   // penalda: duxovkanın və ayrıca mikrodalğalının altı (döşəmədən), standart
function kitNiche(c, S, zones) {
  c.sections = [sec({ mode: 'manual', items: [], doors: -1, shelves: 0 })]; c.doors = { type: 'hinged', count: 0 };
  let b = build(normCabinet(clone(c), S), S);
  const t = b.t, zb = c.nicheFloor ? b.innerBot - t : b.innerBot, zt = b.mainTop, items = [], dz = [];
  let y = zb;
  c.__zr = [];
  zones.forEach((z, i) => {
    const last = i === zones.length - 1, y1 = last ? zt : y + z.h;
    c.__zr.push([y, y1]);
    if (z.kind === 'drawers' && z.n > 0 && y1 - y > 60) items.push({ type: 'drawer', from: 'bottom', at: Math.round(y - b.innerBot + (c.nicheFloor ? t : 0)), count: z.n, h: Math.floor((y1 - y) / z.n) });
    else if (z.door) dz.push({ y0: r05(y), y1: r05(y1), k: z.k || (c.W > 650 ? 2 : 1) });
    if (!last) { items.push({ type: 'shelf', from: 'bottom', at: Math.round(y1 - b.innerBot) }); y = y1 + t; }
  });
  c.sections[0].items = items; c.sections[0].dz = dz;   // boş siyahı — nişlərdə qapı yoxdur
  return c;
}
// bir modul üçün şkaf(lar): [{ c, dx }] — dx: modulun başlanğıcından sürüşmə
// modul + rənglər + avadanlığın görüntüsü (kapp): seçilən cihazlar mebeldə boş qalmasın
const BTOP_KEEP = ['sink', 'hob', 'dw', 'wm'];
function kitchenCabs(md, K, o, S) {
  const r = kitchenCabs0(md, K, o, S), C = o.col, F = o.fridge, has = id => !!id && (S.materials || []).some(m => m.id === id), T = K.tB || 18;
  r.forEach(({ c }) => {
    const up = md.row === 'up' || md.row === 'ant', tk = kitchenOf(c), fac = up && has(C.facU) ? C.facU : (tk === 'tall' || tk === 'ftop') && has(C.facT) ? C.facT : has(C.fac) ? C.fac : null;
    if (fac) c.facade = fac; if (has(C.body)) c.body = C.body;
    // alt modulların üstü: 2 planka (standart) və ya bütöv list (moyka, plitə, maşın yerləri həmişə plankalı — çanaq / plitə / cihaz altına düşür)
    if (kitchenOf(c) === 'base' && c.top === 'rails' && o.extra && o.extra.btop === 'full' && !BTOP_KEEP.includes(md.role)) c.top = 'between';
    if (c.worktop) c.worktop = Object.assign({}, c.worktop, { col: C.wt, t: WT_TYPES[o.wtType].t, type: o.wtType });
    const zr = c.__zr || [], appR = ['fridge', 'ovenTall', 'mwTall', 'mwUpper', 'hob', 'sink', 'dw', 'wm', 'hood'].includes(md.role), bb = appR && c.appl !== 'fridge' ? build(normCabinet(clone(Object.assign({}, c, { __zr: undefined })), S), S) : null, D = bb ? bb.D : c.D, zTop = bb ? bb.mainTop : Infinity, inW = c.W - 2 * T - 4, A = [], add = q => A.push(Object.assign({ col: C.app }, q, { x: Math.round((c.W - q.w) / 2) }));
    delete c.__zr; const zm = c.__zm; delete c.__zm;
    // nişdəki cihaz: ön üzü korpusun önü ilə bir səviyyədə, eni nişə sığır
    const inNiche = (t, z, a, extra) => { if (!z) return; const w = Math.min(a.W, inW), d = Math.min(a.D, D - 4); add(Object.assign({ t, y: Math.round(z[0] + 2), w, h: Math.min(a.H, Math.min(z[1], zTop) - z[0] - 2), d, z: Math.max(0, D - d) }, extra || {})); };
    const role = md.role;
    if (role === 'fridge' && F.type !== 'none') {
      const w = Math.min(F.W, c.appl ? c.W : inW), fz = q => Object.assign({ t: 'fridge', w, h: F.type === 'built' && zr[0] ? Math.min(F.H, Math.min(zr[0][1], zTop) - zr[0][0] - 2) : F.H, d: F.D, doors: F.type === 'built' ? F.doors : 2 }, q);
      if (F.type === 'built') { if (zr[0]) add(fz({ y: Math.round(zr[0][0]), z: Math.max(0, D - 2 - F.D), hid: true })); }
      else if (c.appl === 'fridge') add(fz({ y: 0, z: Math.max(0, D - F.D) }));
      else if (c.elev > 0) add(fz({ y: -Math.round(c.elev), z: 0 }));
      else if (zr[0]) add(fz({ y: Math.round(zr[0][0]), z: Math.max(0, D - F.D) }));
    }
    if (role === 'ovenTall') { inNiche('oven', zr[1], o.oven); if (o.mw.place === 'tall') inNiche('mw', zr[zm || 2], o.mw); }
    if (role === 'mwTall') inNiche('mw', zr[1], o.mw);
    if (role === 'mwUpper') inNiche('mw', zr[0], o.mw);
    if (role === 'hob') { const w = Math.min(o.hob.W, c.W - 20); add({ t: 'hob', top: true, y: 0, w, h: 6, d: 500, z: Math.max(0, Math.round((D - 500) / 2)), gas: o.hob.gas, col: 'black' });
      if (o.oven.place === 'hob' && !md.noOven) inNiche('oven', zr[zr.length - 1], o.oven); }
    if (role === 'sink') { const w = Math.min(o.sink.W, c.W - 40); add({ t: 'sink', top: true, y: 0, w, h: 4, d: 480, z: Math.max(0, Math.round((D - 480) / 2)), col: 'inox' }); }
    if (role === 'wm') { const free = c.appl === 'wmf', P0 = free ? 0 : (c.plinth && c.plinth.h > 0 ? c.plinth.h : 100); add({ t: 'wm', y: P0, w: Math.min(c.W - 4, 598), h: Math.min(o.wm.H, K.baseH - P0 - (free ? 0 : 10)), d: Math.min(560, D - 2), z: Math.max(0, D - 2 - 560), hid: !free }); }
    if (role === 'dw') { const P0 = c.plinth && c.plinth.h > 0 ? c.plinth.h : 100; add({ t: 'dw', y: P0, w: c.W - 4, h: Math.max(300, K.baseH - P0 - 20), d: Math.min(550, D - 2), z: Math.max(0, D - 2 - 550), hid: true }); }
    if (role === 'hood') { const w = Math.min(o.hood.W, c.W - 2 * T); add({ t: 'hood', k: 'built', y: -40, w, h: 40, d: Math.max(200, D - 40), z: 10 }); }   // teleskopik aspiratorun qabağı modulun altından görünür
    if (A.length) c.kapp = A;
  });
  return r;
}
function kitchenCabs0(md, K, o, S) {
  const kind = { fridge: 'tall', ovenTall: 'tall', mwTall: 'tall', penal: 'tall', sink: 'sink', dw: 'base', hob: 'base', drawers: 'baseDrawers', base: 'base', narrow: 'base', cargo: 'base', wm: 'base', corner: 'cornerBase', cornerUp: 'cornerWall', cornerAnt: 'cornerAnt', hood: 'wallHood', mwUpper: 'wall', wall: 'wall', ant: 'wallAnt' }[md.role];
  const R = kitRules(S);
  if (!kind) return [];   // divar / maili aspirator yeri — modul yoxdur
  const F = o.fridge, t = K.tB || 18;
  // üst künc modulu və künc antresolu: L-forma (və ya diaqonal) — iki divar boyu, asma (ayaqsız, səthsiz)
  if (md.role === 'cornerUp' || md.role === 'cornerAnt') {
    const ant = md.role === 'cornerAnt', c = newCabinet(ant ? 'cornerAnt' : 'cornerWall', S);
    c.name = ant ? 'Künc antresolu' : 'Üst künc modulu' + (o.cornerUp === 'diag' ? ' (diaqonal)' : ' (L)');
    c.W = md.W; c.D = ant ? (o.ant.depth === 'tall' ? o.baseD : o.upper.D) : o.upper.D; c.H = ant ? K.antH : K.uH; c.elev = ant ? K.antElev : K.uElev;
    c.corner = Object.assign({}, c.corner, { type: o.cornerUp === 'diag' && !ant ? 'diag' : 'L', side: 'left', W2: md.W2, shelves: ant ? (K.antH > 500 ? 1 : 0) : 2, fold: true });
    c.plinth = { type: 'none', h: 0 };
    if (ant ? o.ant.handle === 'push' : (o.gola && o.gola.on && o.gola.up === 'push')) c.handle = { none: true };
    return [{ c, dx: 0 }];
  }
  if (md.row === 'ant') {
    const a = newCabinet('wallAnt', S); a.name = 'Antresol'; a.W = md.W; a.D = md.over === 'tall' ? (md.overD || o.baseD) : o.ant.depth === 'tall' ? o.baseD : o.upper.D; a.elev = K.antElev; a.H = K.antH; if (md.over === 'tall') a.kantT = true;
    a.sections = [sec({ shelves: K.antH > 500 ? 1 : 0 })]; if (o.ant.handle === 'push') a.handle = { none: true };   // bas-aç: tutacaqsız, push-to-open
    return [{ c: a, dx: 0 }];
  }
  let c = newCabinet(kind, S); c.name = md.name;
  if (md.row === 'up') {
    c.W = md.W; c.D = o.upper.D;
    if (md.role === 'hood') { c.elev = o.hood.align === 'line' ? K.uElev : Math.min(K.uElev + K.uH - 150, o.wt + o.hood.clr); c.H = Math.max(150, K.uElev + K.uH - c.elev); c.sections = [sec({ shelves: o.hood.align === 'line' && c.H > 500 ? 1 : 0, doors: 1 })]; c.name = 'Aspirator modulu ' + fmt(o.hood.W) + ' (altı kəsilir)'; }
    else { c.H = K.uH; c.elev = K.uElev; }
    if (md.role === 'wall' && o.acc && o.acc.lift === 'HK' && md.W <= 1200 && c.H <= 900) { c.klift = 'HK'; c.sections.forEach(sc => { sc.doors = 1; }); }   // qapı qaldırıcı mexanizmlə yuxarı açılır
    if (md.role === 'mwUpper') kitNiche(c, S, [{ h: o.mw.H + 10, kind: 'niche' }, { kind: 'box', door: true }]);
    return [{ c, dx: 0 }];
  }
  if (md.role === 'fridge') {
    const topH = F.to === 'ceil' ? K.ceilH : K.tallH;
    if (F.type === 'free' && F.box === 'open') { c.appl = 'fridge'; c.W = md.W; c.H = F.H; c.D = o.baseD; c.name = 'Soyuducu yeri (sərbəst) ' + fmt(F.W) + '×' + fmt(F.H); return [{ c, dx: 0 }]; }
    if (F.type === 'free' && F.box === 'top') {
      // soyuducu üstü qutu — penalın üst hissəsi kimi: penal dərinliyində, üstü penallarla bir xətdə (tavana qədər seçilibsə — tavana)
      const w = newCabinet('wallFtop', S); w.name = 'Soyuducu üstü qutu'; w.W = md.W; w.D = o.baseD; w.elev = F.H + F.gT; w.H = topH - w.elev;
      if (topH - w.elev < 120) return [];
      return [{ c: w, dx: 0 }];
    }
    // penal (quraşdırılan) və ya yan panelli qutu (sərbəst, alt paneli yoxdur — soyuducu döşəmədə)
    c.W = md.W; c.H = topH; c.D = Math.max(o.baseD, F.type === 'free' ? Math.min(650, F.D + 20) : o.baseD); c.backType = 'none';
    if (F.type === 'free') { c.plinth = { type: 'none', h: 0 }; c.bottom = 'between'; c.nicheFloor = true; c.name = 'Soyuducu qutusu (yan panel + üst)'; }
    else c.name = 'Soyuducu penalı (niş ' + fmt(F.W + F.gL + F.gR) + '×' + fmt(F.H + F.gT) + ')';
    kitNiche(c, S, [{ h: F.H + F.gT, kind: 'niche', door: F.type === 'built', k: F.doors }, { kind: 'box', door: true }]);
    return [{ c, dx: 0 }];
  }
  if (md.role === 'penal') {   // əlavə penal: rəflər, en 450-dən çoxdursa iki qapı
    c.W = md.W; c.H = K.tallH; c.D = o.baseD; c.name = 'Penal ' + fmt(md.W) + ' (rəfli)';
    c.sections = [sec({ shelves: Math.max(3, Math.round((K.tallH - 200) / 380)), doors: md.W > 450 ? 2 : 1 })];
    return [{ c, dx: 0 }];
  }
  if (md.role === 'ovenTall' || md.role === 'mwTall') {
    c.W = md.W; c.H = K.tallH; c.D = o.baseD; c.backType = 'none';
    const b0 = build(normCabinet(clone(c), S), S), zb = b0.innerBot, zones = [];
    // cihazların yeri (altı, döşəmədən): standart — duxovka 500, mikrodalğalı onun düz üstündə; ayrıca mikrodalğalı penalında 1000; müştəri istəsə — o.oven.y / o.mw.y (yalnız ayrıca penalda)
    const top = b0.mainTop, room = (top - zb) - 150, t0 = b0.t || 18;
    if (md.role === 'ovenTall') {
      const need = o.oven.H + 5 + t0 + (o.mw.place === 'tall' ? o.mw.H + 10 + t0 : 0);
      const oy = Math.round(clamp((o.oven.y || KIT_OVEN_Y) - t0 - 2, zb + 150, Math.max(zb + 150, zb + room - need)));
      zones.push(R.tallDr ? { h: oy - zb, kind: 'drawers', n: oy - zb > 450 ? 2 : 1 } : { h: oy - zb, kind: 'box', door: true }, { h: o.oven.H + 5, kind: 'niche' });   // penalın altı: siyirmə (ümumi ayarlar)
      // mikrodalğalı: standart — duxovkanın düz üstündə (arada yalnız rəf, birlikdə qalxıb-enir); seçimlə — yuxarıda, arada qapılı rəf (o.mw.stack = 0, hündürlüyü o.mw.y)
      if (o.mw.place === 'tall') { const nx = oy + t0 + o.oven.H + 5 + t0, ms = o.mw.stack ? nx : Math.round(clamp((o.mw.y || KIT_MW_UP) - 2, nx, Math.max(nx, zb + room - o.mw.H - 10))), gh = ms - nx - t0;
        if (gh >= 100) zones.push({ h: gh, kind: 'box', door: true });
        c.__zm = zones.length; zones.push({ h: o.mw.H + 10, kind: 'niche' }); }
    } else { const my = Math.round(clamp((o.mw.y || KIT_MW_Y) - t0 - 2, zb + 150, Math.max(zb + 150, zb + room - o.mw.H - 10))); zones.push({ h: my - zb, kind: 'box', door: true }, { h: o.mw.H + 10, kind: 'niche' }); }
    zones.push({ kind: 'box', door: true });
    kitNiche(c, S, zones);
    return [{ c, dx: 0 }];
  }
  c.W = md.W; c.H = K.baseH; c.D = o.baseD;
  if (md.role === 'corner') { c.W = md.W; c.corner = Object.assign({}, c.corner, { side: 'left', W2: md.W2, type: o.cornerT === 'diag' ? 'diag' : 'L' }); if (o.cornerT === 'diag') c.name = 'Künc modulu (diaqonal)';
    if (md.sinkC) { c.name = 'Künc moyka modulu' + (o.cornerT === 'diag' ? ' (diaqonal)' : ''); c.ksink = true; c.kapp = [{ t: 'sink', x: 40, y: K.baseH + 3, z: 40, w: Math.min(o.sink.W, md.W - 120), h: 200, d: 460, col: 'inox' }]; c.corner.shelves = 0; } }
  if (md.role === 'dw') { c.appl = 'dw'; c.backType = 'none'; c.sections = [sec({ shelves: 0, doors: 1 })]; c.name = 'Qabyuyan yeri ' + md.W; }
  if (md.role === 'wm') { c.appl = o.wm.type === 'free' ? 'wmf' : 'wm'; c.backType = 'none'; c.sections = [sec({ shelves: 0, doors: 1 })]; c.name = (o.wm.type === 'free' ? 'Paltaryuyan yeri (sərbəst) ' : 'Paltaryuyan yeri ') + md.W; if (o.wm.type === 'free') c.plinth = { type: 'none', h: 0 }; }
  if (md.role === 'sink') c.name = 'Moyka altı (moyka ' + fmt(o.sink.W) + ')';
  if (md.role === 'hob') {
    c.name = (o.oven.place === 'hob' && !md.noOven ? 'Plitə + duxovka altı' : 'Plitə altı') + ' (plitə ' + fmt(o.hob.W) + ')';
    if (o.oven.place === 'hob' && !md.noOven) { c.backType = 'none'; kitNiche(c, S, [{ h: Math.max(0, (K.baseH - 100 - t) - (o.oven.H + 5) - t - 18), kind: 'drawers', n: 1 }, { kind: 'niche' }]); }
    else c.sections = R.hobUnder === 'base' ? [sec({ shelves: 1, doors: 1 })] : [sec({ shelves: 0, drawers: o.drN, fill: true })];   // plitənin altı: siyirmə və ya adi (ümumi ayarlar)
  }
  if (md.role === 'narrow') c.sections = [sec({ shelves: 2, doors: 1 })];
  if (md.role === 'cargo') { c.sections = [sec({ mode: 'manual', shelves: 0, doors: 1, items: [{ type: 'acc', acc: 'cargo', from: 'bottom', at: 0, count: 1, h: Math.max(300, K.baseH - 100 - 2 * t - 40) }] })]; c.name = 'Kargo modulu'; }
  if (c.worktop) c.worktop = Object.assign({}, c.worktop, { on: true });
  return [{ c, dx: 0 }];
}
// plan obyektləri → şkafın maneələri (kolon, boru, riger) — şkafın öz koordinatında
function kitchenObst(c, b, wi, sp, plan) {
  const ob = [], elev = c.elev || 0, top = elev + b.Htot;
  plan.objs.forEach(q => {
    if (q.w !== wi || !['column', 'pipe', 'beam'].includes(q.t)) return;
    const oh = q.H || plan.H, y0 = q.y, y1 = y0 + oh;
    if (segX(elev, top, y0, y1) <= 1) return;
    if (segX(sp, sp + b.Wtot, q.x, q.x + q.W) <= 0.5) return;
    if (q.t === 'beam') ob.push({ id: uid(), type: 'beam', x: Math.round(q.x - sp), w: q.W, d: q.D, y: Math.max(0, Math.round(y0 - elev)) });
    else if (q.t === 'pipe') ob.push({ id: uid(), type: 'pipe', x: Math.round(q.x + q.W / 2 - sp), w: q.W, d: q.D });
    else ob.push({ id: uid(), type: 'column', x: Math.round(q.x - sp), w: q.W, d: q.D });
  });
  return ob;
}
// doldurucu plankalar (kiçik boşluq — qonşu modulun yan plankası) və açıq yanlara dekor panel; modul → { tl, tr, pl, pr }
function kitchenExt(pl, o, plan, G, S) {
  const X = new Map(), mods = pl.mods, F = o.fridge, ft = (S.materials.find(m => m.id === o.col.fac) || matById(S, 'ldsp-white') || { t: 18 }).t || 18;
  const tallR = ['fridge', 'ovenTall', 'mwTall', 'penal'], noCab = md => md.role === 'hoodFree' || (md.role === 'fridge' && F.type === 'none');   // sərbəst soyuducunun yeri də tutulmuş sayılır (panel onun boşluğuna girməsin)
  const rows = md => md.role === 'keep' ? (md.krow === 'tall' ? ['low', 'up'].concat(md.kall ? ['ant'] : []) : [md.krow]) : md.role === 'corner' ? ['low'] : md.role === 'cornerUp' ? ['up'] : md.role === 'cornerAnt' ? ['ant'] : tallR.includes(md.role) && !noCab(md) ? (md.role === 'fridge' && F.to === 'ceil' && !(F.type === 'free' && F.box === 'open') ? ['low', 'up', 'ant'] : ['low', 'up']) : [md.row === 'up' || md.row === 'ant' ? md.row : 'low'];   // keep — saxlanılan sabit şkaf (yalnız qonşu kimi)
  const get = md => X.get(md) || (X.set(md, { tl: 0, tr: 0, pl: 0, pr: 0 }), X.get(md));
  // 1) doldurucu: boşluğun solundakı modula sağ planka, yoxdursa sağdakına sol planka
  // yan-yana boşluqlar (doldurucu + divar ucundakı montaj boşluğu) bir planka olur — yoxsa doldurucu «divara söykənmir» sayılıb heç bir modula verilmirdi
  const fills = (pl.fillers || []).map(f => Object.assign({}, f)).sort((x, y) => (x.row === 'up' ? 1 : 0) - (y.row === 'up' ? 1 : 0) || x.a - y.a).reduce((A, f) => { const q = A[A.length - 1]; if (q && (q.row === 'up') === (f.row === 'up') && Math.abs(q.b - f.a) < 1 && (q.wall || f.wall)) { q.b = Math.max(q.b, f.b); q.wall = true; } else A.push(f); return A; }, []);
  if (o.extra.fill) fills.forEach(f => {
    const r = pl.runs.find(q => (f.a + f.b) / 2 >= q.u0 - 1e-6 && (f.a + f.b) / 2 <= q.u1 + 1e-6); if (!r) return;
    const a = r.r0 + f.a - r.u0, b = r.r0 + f.b - r.u0, row = f.row === 'up' ? 'up' : 'low';
    // planka yalnız modul ilə divar / başqa modul arasında (maneə yanında yox); hündür penala qoyulmur — o biri sırada yer boş olmaya bilər
    const nb = md => md.wi === r.wi && !noCab(md) && rows(md).includes(row), ok = md => nb(md) && !['corner', 'cornerUp', 'cornerAnt'].includes(md.role) && md.role !== 'keep' && !tallR.includes(md.role), L = G.walls[r.wi].L;
    const L0 = mods.find(md => ok(md) && Math.abs(md.s + md.W - a) < 1), R0 = mods.find(md => ok(md) && Math.abs(md.s - b) < 1);
    // küncdəki qonşu divarın künc modulunun qanadı bu divarın ucunu tutur (W2) — o da «qonşu» sayılır
    const ri = pl.runs.indexOf(r), cw = md => md.W2 > 0 && ((md.role === 'corner' && row === 'low') || (md.role === 'cornerUp' && row === 'up'));
    const wingR = ri >= 0 && ri + 1 < pl.runs.length && mods.some(md => cw(md) && md.wi === pl.runs[ri + 1].wi && md.s < 1 && Math.abs(L - md.W2 - b) < 1);
    const wingL = ri > 0 && mods.some(md => cw(md) && md.wi === pl.runs[ri - 1].wi && Math.abs(md.s + md.W - G.walls[md.wi].L) < 1 && Math.abs(md.W2 - a) < 1);
    const wallR = b >= L - 1 || wingR || mods.some(md => nb(md) && Math.abs(md.s - b) < 1), wallL = a <= 1 || wingL || mods.some(md => nb(md) && Math.abs(md.s + md.W - a) < 1);
    if (L0 && wallR) get(L0).tr = Math.max(get(L0).tr, Math.round(b - a)); else if (R0 && wallL) get(R0).tl = Math.max(get(R0).tl, Math.round(b - a));
    else {   // iki penal arasında (o biri sırada da boşdur) — planka penala, bütün hündürlüyə
      const other = row === 'low' ? 'up' : 'low', othFree = !mods.some(md => md.wi === r.wi && !tallR.includes(md.role) && rows(md).includes(other) && md.s < b - 1 && md.s + md.W > a + 1);
      const okT = md => nb(md) && tallR.includes(md.role) && !(md.role === 'fridge' && F.type === 'free' && F.box !== 'side'), LT = mods.find(md => okT(md) && Math.abs(md.s + md.W - a) < 1), RT = mods.find(md => okT(md) && Math.abs(md.s - b) < 1);
      if (othFree && LT && (wallR || RT)) get(LT).tr = Math.max(get(LT).tr, Math.round(b - a)); else if (othFree && RT && wallL) get(RT).tl = Math.max(get(RT).tl, Math.round(b - a));
    }
  });
  // penala planka qoyulubsa — üstündəki antresol da eyni plankanı alır (xətt bir olsun)
  mods.filter(md => tallR.includes(md.role) && X.get(md) && (X.get(md).tl || X.get(md).tr)).forEach(md => { const e = X.get(md), an = mods.find(q => q.row === 'ant' && q.wi === md.wi && Math.abs(q.s - md.s) < 1 && Math.abs(q.W - md.W) < 1); if (an) { const g = get(an); g.tl = Math.max(g.tl, e.tl || 0); g.tr = Math.max(g.tr, e.tr || 0); } });
  if (!o.extra.panel) return X;
  // 2) açıq yan: divara, qonşu modula (künc qanadı, küncdəki qonşu divar, hündür penal) söykənmirsə — dekor panel
  const ivs = (wi, row) => { const out = [];
    mods.forEach(md => { if (noCab(md)) return;
      if (md.wi === wi && rows(md).includes(row)) { const e = X.get(md) || {}; out.push([md.s - (e.tl || 0), md.s + md.W + (e.tr || 0)]); }
      if (((md.role === 'corner' && row === 'low') || (md.role === 'cornerUp' && row === 'up') || (md.role === 'cornerAnt' && row === 'ant')) && md.W2) { const wp = pl.runs.findIndex(q => q.wi === md.wi); if (wp > 0 && pl.runs[wp - 1].wi === wi) out.push([G.walls[wi].L - md.W2, G.walls[wi].L]); } });
    return out; };
  const depth = row => row === 'up' ? o.upper.D : row === 'ant' ? (o.ant.depth === 'tall' ? o.baseD : o.upper.D) : o.baseD;
  const zone = row => row === 'up' ? [o.wt + o.upper.gap, plan.H] : row === 'ant' ? [pl.K.antElev || plan.H, plan.H] : [0, o.wt];
  mods.forEach(md => { if (noCab(md) || ['corner', 'cornerUp', 'cornerAnt'].includes(md.role) || md.role === 'keep') return;
    const rs = rows(md), e = X.get(md) || {}, g = G.walls[md.wi], L = g.L, ri = pl.runs.findIndex(q => q.wi === md.wi);
    [['l', md.s - (e.tl || 0)], ['r', md.s + md.W + (e.tr || 0)]].forEach(([side, x]) => {
      if (x <= 1 || x >= L - 1) return;   // divar
      if (x < ft + 1 || x > L - ft - 1) return;   // divara qədər panel qalınlığından az yer var
      if (rs.some(row => ivs(md.wi, row).some(([a, b]) => side === 'l' ? b <= x + 0.5 && x - b < ft + 0.5 && x - b >= 5 : a >= x - 0.5 && a - x < ft + 0.5 && a - x >= 5))) return;   // qonşuya qədər panel sığmır
      const busy = rs.some(row => { if (ivs(md.wi, row).some(([a, b]) => side === 'l' ? Math.abs(b - x) < 5 || (a < x - 2 && b > x - 2) : Math.abs(a - x) < 5 || (a < x + 2 && b > x + 2))) return true;
        // küncdəki qonşu divarın modulları bu divarın ucunu tutur
        if (side === 'r' && ri >= 0 && ri + 1 < pl.runs.length && x >= L - depth(row) - 30) return ivs(pl.runs[ri + 1].wi, row).some(([a]) => a <= depth(row) + 30);
        if (side === 'l' && ri > 0 && x <= depth(row) + 30) { const pw = pl.runs[ri - 1].wi; return ivs(pw, row).some(([, b]) => b >= G.walls[pw].L - depth(row) - 30); }
        return false; });
      // hündür penal: yalnız heç bir sırada qonşusu yoxdursa
      if (rs.length > 1 ? rs.some(row => ivs(md.wi, row).some(([a, b]) => side === 'l' ? Math.abs(b - x) < 2 : Math.abs(a - x) < 2)) : busy) return;
      // panel qapı / pəncərə / radiator / kolon tərəfə 20 mm çıxır — orada maneə varsa qoyulmur
      const z0 = Math.min(...rs.map(row => zone(row)[0])), z1 = Math.max(...rs.map(row => zone(row)[1]));
      if (plan.objs.some(q => q.w === md.wi && PLAN_OBJ[q.t] && PLAN_OBJ[q.t].g !== 'point' && segX(q.x, q.x + q.W, side === 'l' ? x - ft - 5 : x, side === 'l' ? x : x + ft + 5) > 0 && segX(z0, z1, q.y, q.y + (q.H || plan.H)) > 1)) return;
      get(md)[side === 'l' ? 'pl' : 'pr'] = 1;
    });
  });
  return X;
}
function kitchenApply(project, S, o0, X) {
  X = X || {};
  let p = clone(project), fixed = [];
  const pl0 = kitchenPlan(p, S, o0); if (!pl0.ok) return pl0;
  const o = pl0.o, walls = pl0.walls, plan = p.plan, G = planGeom(plan);
  let removed = 0;
  // «görünüşü dəyişdir»: sabitlənmiş şkaflar saxlanılır, qalanları yenidən düzülür
  if (X.keep) { const kf = kitFixed(p, S, o0); if (!kf.ok) return kf; removed = p.cabinets.length - kf.project.cabinets.length; p = kf.project; fixed = kf.fixed; }
  else if (o.replace) { const keep = p.cabinets.filter(c => !(walls.includes(c.pw) || (c.kis && c.pw < 0))); removed = p.cabinets.length - keep.length; p.cabinets = keep; }
  const pl = kitchenPlan(p, S, o0, { fixed }), K = pl.K;
  if (!pl.ok) return pl;
  const R = computePlanLayout(p, S), want = new Map();
  R.items.forEach(it => { if (walls.includes(it.wi)) want.set(p.cabinets[it.i], { wi: it.wi, off: it.off }); });
  const keepMods = fixed.map(f => { const r = pl.runs.find(q => (f.a + f.b) / 2 >= q.u0 - 1e-6 && (f.a + f.b) / 2 <= q.u1 + 1e-6); return r ? { role: 'keep', krow: f.row, kall: f.all, wi: r.wi, s: r.r0 + f.a - r.u0, W: f.b - f.a, row: f.row === 'up' ? 'up' : 'low' } : null; }).filter(Boolean);
  const added = [], spans = [], EXT = kitchenExt(keepMods.length ? Object.assign({}, pl, { mods: pl.mods.concat(keepMods) }) : pl, o, plan, G, S);
  pl.mods.forEach(md => kitchenCabs(md, K, o, S).forEach(({ c: c0, dx }) => {
    let c = c0; c.pw = md.wi; c.pgap = 0; c.kis = true; c.krole = md.role; if (md.noOven) c.knoOven = true;
    if (c.krole === 'drawers') c.sections = [sec({ shelves: 0, drawers: o.drN, fill: true })];   // bütün siyirməli modullarda eyni say — fasad xətləri bir səviyyədə
    if (o.gola.on) kitGola(c, md, o);
    const ex = EXT.get(md);
    if (ex && (!c.appl || c.appl === 'dw' || c.appl === 'wm' || c.appl === 'wmf') && !isCornerKind(c.kind)) { if (ex.tl || ex.tr) c.trim = Object.assign({}, c.trim || {}, { l: ex.tl || 0, r: ex.tr || 0 }); if ((ex.pl || ex.pr) && !c.appl) c.sidePanel = ex.pl && ex.pr ? 'both' : ex.pl ? 'l' : 'r'; }
    c = normCabinet(c, S);
    const b = build(c, S), g = G.walls[md.wi], W = b.Wtot, s0 = md.s + dx - (b.xl || 0);   // s0 — ayaq izinin başlanğıcı (sol planka / panel daxil)
    c.obst = kitchenObst(c, b, md.wi, s0 + (b.xl || 0), plan); if (!c.obst.length) delete c.obst; c = normCabinet(c, S);
    want.set(c, { wi: md.wi, off: g.s === 'R' ? g.L - s0 - W : s0 }); if (md.pin) c.__pin = true; added.push(c); spans.push({ c, wi: md.wi, s0, W, R: g.s === 'R', xl: b.xl || 0 });
  }));
  // mətbəx aksesuarları (seçilən firma ilə hesaba düşür): moyka altında zibil qabı, üstündə qabquruducu, siyirmədə qaşıq qabı, küncdə mexanizm, relinq, LED
  { const A = o.acc || {}, put = (c, k, q) => { if (!c) return; c.kacc = Object.assign({}, c.kacc || {}, { [k]: q }); };
    const low = spans.filter(q => !(q.c.elev > 0)), ups = spans.filter(q => q.c.elev > 0 && kitchenOf(q.c) !== 'ant'), sk = low.find(q => q.c.krole === 'sink' || q.c.ksink);
    if (A.bin && sk) put(sk.c, 'bin', 1);
    if (A.tray && sk) put(sk.c, 'tray', 1);
    // isti verən quraşdırılan texnika: sokolda hava barmaqlığı (soyuducu penalı, duxovka penalı, plitə altında duxovka)
    if (A.grill) spans.filter(q => !(q.c.elev > 0) && ((q.c.krole === 'fridge' && o.fridge.type === 'built') || q.c.krole === 'ovenTall' || q.c.krole === 'mwTall' || (q.c.krole === 'hob' && o.oven.place === 'hob' && !q.c.knoOven))).forEach(q => put(q.c, 'grill', 1));
    if (A.dryer && sk) { const cx = sk.s0 + sk.W / 2, u = ups.find(q => q.wi === sk.wi && q.c.krole === 'wall' && cx >= q.s0 - 1 && cx <= q.s0 + q.W + 1); put(u && u.c, 'dryer', 1); }
    if (A.cutlery) { const dr = low.filter(q => q.c.krole === 'drawers' || (q.c.krole === 'hob' && (q.c.sections || []).some(sc => sc.drawers > 0))).sort((a, b) => (sk ? Math.abs(a.s0 - sk.s0) - Math.abs(b.s0 - sk.s0) : a.s0 - b.s0))[0]; put(dr && dr.c, 'cutlery', 1); }
    if (A.corner) low.filter(q => q.c.krole === 'corner' && !q.c.ksink).forEach(q => put(q.c, 'corner', 1));
    if (A.rail && sk) { const m = low.filter(q => ['base', 'drawers', 'narrow', 'cargo', 'dw', 'wm', 'sink', 'hob'].includes(q.c.krole)).reduce((a, q) => a + q.W, 0) / 1000; if (m >= 0.5) put(sk.c, 'rail', Math.min(3, Math.round(m * 0.5 * 2) / 2)); }
    if (A.led && ups.length) { const m = ups.reduce((a, q) => a + q.W, 0) / 1000; put(ups[0].c, 'led', Math.round(m * 10) / 10); }
    // işıqlandırma: hər zona üçün metr, qida bloku (60 W ≈ 5 m lent), açar (zona başına bir)
    const Lt = o.light || {}, upW = ups.filter(q => q.c.krole !== 'hood').reduce((a, q) => a + q.W, 0) / 1000, lowW = low.reduce((a, q) => a + q.W, 0) / 1000, anchor = (sk || low[0] || ups[0] || {}).c;
    const zones = { led: A.led && ups.length ? upW : 0, ledIn: Lt.inside && ups.length ? upW : 0, ledTop: Lt.top && ups.length ? upW : 0, ledPl: Lt.plinth ? lowW : 0 };
    if (anchor) { Object.keys(zones).forEach(k => { if (k !== 'led' && zones[k] > 0) put(anchor, k, Math.round(zones[k] * 10) / 10); });
      const tot = Object.values(zones).reduce((a, v) => a + v, 0), nz = Object.values(zones).filter(v => v > 0).length;
      if (tot > 0) { put(anchor, 'psu', Math.max(1, Math.ceil(tot / 5))); if (Lt.sw !== 'wall') put(anchor, 'lsw', nz); } }
    // vitrin (şüşə qapı) və açıq rəflər — üst sıranın uclarında
    { const V = o.vitr || {}, wallL = wi => (G.walls[wi] || { L: 0 }).L, tallAt = (wi, x) => spans.some(q => q.wi === wi && (q.c.krole === 'fridge' || q.c.krole === 'ovenTall' || q.c.krole === 'mwTall' || q.c.krole === 'penal' || q.c.krole === 'cornerUp') && (Math.abs(q.s0 + q.W - x) < 2 || Math.abs(q.s0 - x) < 2));
      const byW = {}; ups.filter(q => q.c.krole === 'wall' || q.c.krole === 'cornerUp' || q.c.krole === 'mwUpper' || q.c.krole === 'hood').forEach(q => { (byW[q.wi] = byW[q.wi] || []).push(q); });
      Object.keys(byW).forEach(wi => { const L = byW[wi].sort((a, b) => a.s0 - b.s0), segs = []; L.forEach(q => { const g = segs[segs.length - 1]; if (g && Math.abs(g[g.length - 1].s0 + g[g.length - 1].W - q.s0) < 2) g.push(q); else segs.push([q]); });
        segs.forEach(g => { const ends = [g[0], g[g.length - 1]].filter((q, i, A) => A.indexOf(q) === i && q.c.krole === 'wall');
          const free = q => { const a = q.s0, b = q.s0 + q.W, first = q === g[0], last = q === g[g.length - 1]; return (first && a > 2 && !tallAt(+wi, a)) || (last && b < wallL(+wi) - 2 && !tallAt(+wi, b)); };
          ends.forEach(q => { if (V.open === 'ends' && free(q) && q.W <= 600) { q.c.sections.forEach(sc => { sc.doors = 0; }); delete q.c.klift; q.c.name = 'Açıq rəf (üst)'; q.c.kopen = true; } });
          g.filter(q => q.c.krole === 'wall' && !q.c.kopen && (V.glass === 'all' || (V.glass === 'ends' && ends.includes(q)))).forEach(q => { q.c.kglass = 'alu'; }); }); }); }
    // görüntü: üst modulların altında işıq zolağı
    if (A.led) ups.filter(q => q.c.krole === 'wall' || q.c.krole === 'mwUpper').forEach(q => { q.c.kapp = (q.c.kapp || []).concat([{ t: 'led', x: 20, y: -12, z: Math.max(0, (q.c.D || 320) - 80), w: Math.max(20, q.c.W - 40), h: 12, d: 24 }]); }); }
  // divar / maili aspirator: modulu yoxdur — görüntüsü altındakı plitə modulunun üstündə (şkafın öz koordinatında)
  pl.mods.filter(md => md.role === 'hoodFree' && (o.hood.type === 'chimney' || o.hood.type === 'incline')).forEach(md => {
    const hc = md.s + md.W / 2, sp = spans.find(q => q.wi === md.wi && !(q.c.elev > 0) && hc >= q.s0 - 0.5 && hc <= q.s0 + q.W + 0.5); if (!sp) return;
    const lc = hc - sp.s0 - (sp.xl || 0), y = Math.round(o.wt + o.hood.clr), w = o.hood.W;
    sp.c.kapp = (sp.c.kapp || []).concat([{ t: 'hood', k: o.hood.type, x: Math.round(lc - w / 2), y, z: 0, w, h: Math.max(200, Math.round(plan.H - y - 20)), d: o.hood.type === 'incline' ? 380 : 500, col: o.col.app }]);
    const i = added.indexOf(sp.c), n = normCabinet(sp.c, S); if (i >= 0) added[i] = n; want.set(n, want.get(sp.c)); if (n !== sp.c) want.delete(sp.c); sp.c = n;
  });
  // yuva: hər divarın şkafları divar boyu (off) artan sırada; köhnə yerlər + sonda yenilər
  const slotsI = p.cabinets.map((c, i) => (want.has(c) ? i : -1)).filter(i => i >= 0);
  added.forEach((_, k) => slotsI.push(p.cabinets.length + k));
  const list = p.cabinets.concat(added.map(() => null));
  const order = [...want.keys()].sort((x, y) => want.get(x).wi - want.get(y).wi || want.get(x).off - want.get(y).off);
  slotsI.forEach((si, k) => { list[si] = order[k]; });
  p.cabinets = list;
  const runs = {}, antMinA = {};
  p.cabinets.forEach(c => { if (want.has(c) && kitchenOf(c) === 'ant') { const wi = want.get(c).wi; antMinA[wi] = Math.min(antMinA[wi] === undefined ? Infinity : antMinA[wi], c.elev || 0); } });
  G.walls.forEach((g, wi) => { if (antMinA[wi] === undefined) antMinA[wi] = Infinity; });
  p.cabinets.forEach(c => {
    if (!want.has(c)) return;
    const w = want.get(c), r = runs[w.wi] || (runs[w.wi] = { low: 0, up: 0, ant: 0 }), b = build(c, S), Ht = b.Htot + (b.worktop ? b.worktop.t : 0) + (c.elev || 0), tall = !(c.elev > 0) && Ht > plan.upY;
    const tallA = tall && Ht > antMinA[w.wi] + 1, keys = tallA ? ['low', 'up', 'ant'] : tall ? ['low', 'up'] : [kitchenOf(c) === 'ant' ? 'ant' : c.elev > 0 ? 'up' : 'low'];
    const start = Math.max(...keys.map(k => r[k]));
    c.pgap = Math.max(0, Math.round((w.off - start) * 2) / 2);
    const end = start + c.pgap + b.Wtot;
    keys.forEach(k => { r[k] = end; });
    if (c.__pin) { c.pin = { wi: w.wi, c: Math.round((w.off + b.Wtot / 2) * 2) / 2 }; delete c.__pin; }
  });
  // ada: otağın ortasında, fasadlar mətbəxə baxır
  pl.island.forEach(is => {
    let c = kitchenCabs({ role: is.role, name: is.name, W: is.W, row: 'low' }, K, o, S)[0].c; c.D = o.baseD; c.kis = true; c.krole = is.role;
    const g = is.g, x = g.p0[0] + g.d[0] * is.s1 + g.n[0] * is.zf, z = g.p0[1] + g.d[1] * is.s1 + g.n[1] * is.zf;
    c.pw = -1; c.px = Math.round(x); c.pz = Math.round(z); c.prot = Math.round((g.rot * 180 / Math.PI + 180 + 360) % 360);
    if (o.island.D > o.baseD) c.worktop = Object.assign({}, c.worktop || {}, { on: true, back: Math.round(o.island.D - o.baseD) });   // bar oturacağı üçün arxadan çıxıntı
    p.cabinets.push(normCabinet(c, S)); added.push(p.cabinets[p.cabinets.length - 1]);
  });
  if (o.extra.sokl) p.kplinth = { sb: o.extra.sb, mat: o.extra.pmat }; else delete p.kplinth;
  if (o.extra.tac) p.ktac = normKtac(Object.assign({}, p.ktac || {}, { type: o.extra.tacType, h: o.extra.tacH, mat: o.extra.pmat })); else delete p.ktac;
  if (o.extra.light) p.klight = normKlight(Object.assign({}, p.klight || {}, { mat: o.extra.pmat })); else delete p.klight;
  p.kit = o;
  // açılış: qapı divara / şkafa dəyirsə və petləni o biri tərəfə keçirmək kömək edirsə — keçirilir (yalnız yeni şkaflar)
  { const ids = new Set(added.map(c => c.id)); let C = kitCollide(p, S);
    C.filter(w => w.kind === 'door' && ids.has(p.cabinets[w.i].id)).map(w => w.i).filter((v, k, A) => A.indexOf(v) === k).forEach(i => {
      const before = C.filter(w => w.i === i).length, c0 = p.cabinets[i]; p.cabinets[i] = normCabinet(Object.assign({}, c0, { hingeFlip: !c0.hingeFlip }), S);
      const after = kitCollide(p, S, i).length; if (after >= before) p.cabinets[i] = c0; else C = C.filter(w => w.i !== i).concat(kitCollide(p, S, i)); }); }
  const L = computePlanLayout(p, S);
  return { ok: true, project: p, added: added.map(c => c.id), removed, plan: pl, layoutWarn: L.warn };
}
// ===== Mətbəx səthi: divar boyu bir parça (künc birləşməsi, uzun sıra hissələrə), moyka / plitə kəsikləri, listlərə yerləşdirmə =====
const WT_FILLER = 300, WT_KEEP = 150;
// ===== Mətbəx sokolu: ayaq üstündəki modulların altında divar boyu bir parça (künc birləşməsi, açıq ucda yan parça, uzun sıra hissələrə) =====
// ===== Qurulmuş mətbəx modulunun xüsusiyyətləri (soyuducu, duxovka, plitə …) sonradan dəyişmək =====
const KROLES = ['fridge', 'ovenTall', 'mwTall', 'penal', 'mwUpper', 'sink', 'dw', 'wm', 'hob', 'hood', 'drawers', 'base', 'narrow', 'cargo', 'corner', 'cornerUp', 'cornerAnt', 'wall', 'ant'];
const KMOD_ROLES = ['fridge', 'ovenTall', 'mwTall', 'penal', 'mwUpper', 'sink', 'dw', 'wm', 'hob', 'hood', 'base', 'drawers', 'narrow', 'cargo', 'ant'];
const KBASE_ROLES = ['base', 'drawers', 'narrow', 'cargo'], KBASE_NAME = { base: 'Alt modul', drawers: 'Siyirməli modul', narrow: 'Dar modul', cargo: 'Kargo modulu' };
// modulun növü: saxlanıbsa o, yoxsa (köhnə layihə) adından
function kitRoleOf(c) {
  if (!c) return null;
  if (KROLES.includes(c.krole)) return c.krole;
  if (!c.kis) return null;
  const n = String(c.name || '');
  if (/^Soyuducu/.test(n)) return 'fridge';
  if (/^Duxovka/.test(n)) return 'ovenTall';
  if (/^Penal \d/.test(n)) return 'penal';
  if (/^Mikrodalğalı penalı/.test(n)) return 'mwTall';
  if (/^Üst modul \(mikrodalğalı/.test(n)) return 'mwUpper';
  if (/^Qabyuyan/.test(n)) return 'dw';
  if (/^Paltaryuyan/.test(n)) return 'wm';
  if (/^Moyka/.test(n)) return 'sink';
  if (/^Plitə/.test(n)) return 'hob';
  if (/^Aspirator modulu/.test(n)) return 'hood';
  if (/^Siyirməli modul/.test(n)) return 'drawers';
  if (/^Dar modul/.test(n)) return 'narrow';
  if (/^Kargo/.test(n)) return 'cargo';
  if (/^Alt modul/.test(n)) return 'base';
  if (/^Antresol/.test(n)) return 'ant';
  return null;
}
// modulun ayarları: layihədə saxlananlar (yoxsa verilən ilkin), köhnə soyuducunun növü adından
function kitModOpts(project, c, base) {
  const o = normKitchen(Object.assign({}, KIT_DEF, base || {}, project.kit || {}));
  if (!project.kit && c && kitRoleOf(c) === 'fridge') {
    const n = String(c.name || ''), F = o.fridge, fz = (c.kapp || []).find(q => q.t === 'fridge');
    if (/sərbəst/.test(n)) { F.type = 'free'; F.box = 'open'; } else if (/qutusu/.test(n)) { F.type = 'free'; F.box = 'side'; } else if (/üstü qutu/.test(n)) { F.type = 'free'; F.box = 'top'; } else F.type = 'built';
    if (fz) { F.W = fz.w; F.D = fz.d; if (F.type !== 'built') F.H = fz.h; }
  }
  return o;
}
function kitModNoOven(c, o) { return c.krole ? !!c.knoOven : /^Plitə altı/.test(String(c.name || '')) && o.oven.place === 'hob'; }
// modulun lazımi eni (qurucudakı kimi)
function kitModW(role, o, noOven, S) {
  const tB = (matById(S, (S.def || {}).body || 'ldsp-white') || { t: 18 }).t, F = o.fridge;
  if (role === 'fridge') return Math.round((F.W + F.gL + F.gR + 2 * tB) * 2) / 2;
  if (role === 'ovenTall') return Math.max(600, kitStd(o.oven.W + 5));
  if (role === 'penal') return o.penal.W;
  if (role === 'mwTall') return Math.max(600, kitStd(o.mw.W + 5));
  if (role === 'dw') return o.dw || 450;
  if (role === 'wm') return o.wm.W || 600;
  if (role === 'sink') return kitStd(Math.max(450, o.sink.W));
  if (role === 'hob') return o.oven.place === 'hob' && !noOven ? Math.max(600, kitStd(Math.max(o.hob.W, o.oven.W + 5))) : kitStd(Math.max(450, o.hob.W));
  return 0;
}
// i-ci şkafı yeni ayarlarla yenidən qurur: yeri (divar, sıra, boşluq), materialları, yan paneli saxlanır
function kitchenModRebuild(project, S, i, o0, opt) {
  opt = opt || {};
  const c0 = project.cabinets[i], role0 = kitRoleOf(c0), role = opt.role && KBASE_ROLES.includes(opt.role) && KBASE_ROLES.includes(role0) ? opt.role : role0;
  if (!c0 || !KMOD_ROLES.includes(role)) return { ok: false, msg: 'Bu modulun xüsusi ayarı yoxdur' };
  const prev = kitModOpts(project, c0, opt.base), o = normKitchen(Object.assign({}, KIT_DEF, o0));
  // köhnə antresol: penalın üstündədirsə (qeydi yoxdursa yerindən tapılır) — penal dərinliyi
  let antOver = role === 'ant' && c0.kantT ? 'tall' : undefined, antD;
  if (role === 'ant' && project.plan && project.plan.on) { const L = computePlanLayout(project, S), me = L.items.find(x => x.i === i), tb = me && L.items.find(x => x.wi === me.wi && (x.lv === 'both' || (x.lv === 'up' && kitRoleOf(project.cabinets[x.i]) === 'fridge')) && x.s < me.s + me.W - 1 && x.s + x.W > me.s + 1); if (tb) { antOver = 'tall'; antD = Math.max(o.baseD, project.cabinets[tb.i].D); } }
  const noOven0 = kitModNoOven(c0, prev), noOven = opt.noOven === undefined ? noOven0 : !!opt.noOven;
  const plan = project.plan, H = plan && plan.on ? plan.H : 2700, tB = (matById(S, (S.def || {}).body || 'ldsp-white') || { t: 18 }).t;
  const uElev = o.wt + o.upper.gap, uTop = Math.min(uElev + o.upper.H, H - 20);
  const tallH0 = Math.min(H - 20, o.upper.on ? uTop : 2170), ceilH0 = Math.min(3000, H - 20), antElev = o.upper.on ? uTop : tallH0;
  const K = { wt: o.wt, baseH: o.wt - WT_TYPES[o.wtType].t, uElev, uH: uTop - uElev, tallH: tallH0, ceilH: ceilH0, tB, antElev, antH: Math.max(150, o.ant.H > 0 ? Math.min(o.ant.H, ceilH0 - antElev) : ceilH0 - antElev) };
  // en: cihazın ölçüsü dəyişibsə yenidən hesablanır, yoxsa əl ilə verilmiş en qalır
  const w0 = kitModW(role, prev, noOven0, S), w1 = kitModW(role, o, noOven, S), W = w1 && w1 !== w0 ? w1 : c0.W;
  const r = kitchenCabs({ role, W, over: antOver, overD: antD, row: role === 'ant' ? 'ant' : c0.elev > 0 && role !== 'fridge' ? 'up' : 'low', name: role !== role0 ? KBASE_NAME[role] : c0.name, noOven }, K, o, S);
  if (!r.length) return { ok: false, msg: 'Bu seçimlə modul qalmır — lazım deyilsə × ilə silin' };
  let c = r[0].c;
  ['id', 'pw', 'pgap', 'px', 'pz', 'prot', 'body', 'facade', 'back', 'handle', 'obst', 'pin', 'kacc', 'gola'].forEach(k => { if (c0[k] !== undefined && !(k === 'handle' && role === 'ant')) c[k] = clone(c0[k]); });   // antresolun açılışı ayardan (bas-aç / tutacaq)
  if (!c.appl) { if (c0.trim) c.trim = clone(c0.trim); if (c0.sidePanel) c.sidePanel = c0.sidePanel; }
  c.kis = true; c.krole = role; if (noOven && role === 'hob') c.knoOven = true; else delete c.knoOven;
  if (role === 'hob') { const hd = (c0.kapp || []).filter(q => q.t === 'hood' && q.k && q.k !== 'built'); if (hd.length) c.kapp = (c.kapp || []).concat(clone(hd)); }   // divar / maili aspiratorun görüntüsü
  c = normCabinet(c, S);
  const p = clone(project); p.cabinets[i] = c; p.kit = o;
  const L = plan && plan.on ? computePlanLayout(p, S) : null;
  return { ok: true, project: p, cab: c, W, warn: L ? L.warn : [] };
}
// ===== Mətbəx modulunun sürətli qurulması: qapı sayı, açılış tərəfi, rəf, aksesuar, boş yerə uzatmaq =====
const KQ_DOOR_ROLES = ['base', 'drawers', 'narrow', 'wall', 'sink', 'penal', 'ant'], KQ_GROW_ROLES = KQ_DOOR_ROLES;   // cihaz modulları (qabyuyan, plitə …) cihazın enindədir — uzadılmır
const KQ_ACC = { low: ['bin', 'tray', 'cutlery', 'cargo'], up: ['dryer'], corner: ['corner'] };
const KQ_STD_NAME = { 'Alt modul': 1, 'Siyirməli modul': 1, 'Dar modul': 1, 'Üst modul': 1, 'Açıq rəf (üst)': 1, 'Açıq rəf (alt)': 1 };
// modulun sağında / solunda (divar boyu, həndəsi) boş yer: qonşu şkaflar (künc qonşusu daxil), divarın ucu, pəncərə / qapı kimi maneələr
function kitModGaps(project, S, i) {
  const plan = project.plan, c = project.cabinets[i];
  if (!plan || !plan.on || !c || !(c.pw >= 0) || isCornerKind(c.kind)) return null;
  const R = computePlanLayout(project, S), it = R.items.find(x => x.i === i); if (!it || it.wi < 0) return null;
  const g = R.geom.walls[it.wi], a = it.s, b = it.s + it.W, D = it.D, bl = [];
  R.items.forEach(q => {
    if (q.i === i || segX(it.y0, it.y1, q.y0, q.y1) <= 1) return;
    const ts = q.world.map(P => (P[0] - g.p0[0]) * g.d[0] + (P[1] - g.p0[1]) * g.d[1]), ns = q.world.map(P => (P[0] - g.p0[0]) * g.n[0] + (P[1] - g.p0[1]) * g.n[1]);
    if (Math.max(...ns) <= 1 || Math.min(...ns) >= D - 1) return;
    bl.push([Math.min(...ts), Math.max(...ts)]);
  });
  plan.objs.forEach(o => {
    const T0 = PLAN_OBJ[o.t]; if (o.w !== it.wi || !T0 || T0.g === 'point' || ['column', 'pipe', 'beam'].includes(o.t)) return;   // kolon / boru / riger — modul onların ətrafında kəsilir
    if (segX(it.y0, it.y1, o.y, o.y + (o.H || plan.H)) <= 1) return;
    bl.push([o.x, o.x + o.W]);
  });
  const wg = project.kit ? num(project.kit.wallGap, 20) : 0;
  let lo = wg, hi = g.L - wg, lb = 'wall', rb = 'wall';
  bl.forEach(([x0, x1]) => { if (x1 <= a + 1 && x1 > lo) { lo = x1; lb = 'cab'; } if (x0 >= b - 1 && x0 < hi) { hi = x0; rb = 'cab'; } });
  const fl = v => Math.max(0, Math.floor(v * 2) / 2);
  return { L: fl(a - lo), R: fl(hi - b), lb, rb, wi: it.wi, R0: R, it, g };
}
// divardakı şkafların yerləri saxlanılır (biri enlənəndə qabaqdakılar sürüşmür): hər şkafın «əvvəldən boşluğu» yenidən hesablanır
function kitRelayWall(p, wi, R0, target, Wt) {
  const runs = { low: 0, up: 0, ant: 0 };
  R0.items.filter(q => q.wi === wi).sort((x, y) => x.i - y.i).forEach(q => {
    const c = p.cabinets[q.i], W = Wt.has(q.i) ? Wt.get(q.i) : q.W, keys = q.lv === 'all' ? ['low', 'up', 'ant'] : q.lv === 'both' ? ['low', 'up'] : [q.lv];
    const want = target.has(q.i) ? target.get(q.i) : q.off;
    if (q.pinned) { c.pin = Object.assign({}, c.pin, { c: r05(want + W / 2) }); keys.forEach(k => { runs[k] = want + W; }); return; }
    const flow = Math.max(...keys.map(k => runs[k])), pg = Math.max(0, r05(want - flow));
    c.pgap = pg; keys.forEach(k => { runs[k] = flow + pg + W; });
  });
}
// side: 'L' / 'R' (həndəsi: divara baxanda sol / sağ), mm: nə qədər (yoxdursa — bütün boş yer)
function kitModGrow(project, S, i, side, mm) {
  const c00 = project.cabinets[i]; if (!c00 || (c00.krole && !KQ_GROW_ROLES.includes(kitRoleOf(c00)))) return { ok: false, msg: 'Cihaz modulu cihazın enindədir — uzadılmır' };
  const G0 = kitModGaps(project, S, i); if (!G0) return { ok: false, msg: 'Bu modulu uzatmaq olmur' };
  const free = side === 'L' ? G0.L : G0.R, d = Math.min(free, mm === undefined || mm === null ? free : Math.max(0, num(mm)));
  if (d < 1) return { ok: false, msg: side === 'L' ? 'Solda boş yer yoxdur' : 'Sağda boş yer yoxdur' };
  const { it, g, R0 } = G0, p = clone(project); let c = p.cabinets[i];
  const W1 = r05(c.W + d); if (W1 > 3000) return { ok: false, msg: 'Modul çox enli olur' };
  c.W = W1;
  if (side === 'L') {   // şkafın öz 0 nöqtəsi sola sürüşür — içindəki kəsiklər, cihaz görüntüləri yerində qalsın
    (c.obst || []).forEach(q => { q.x = Math.round(q.x + d); });
    (c.kapp || []).forEach(q => { if (typeof q.x === 'number') q.x = Math.round(q.x + d); });
  }
  (c.kapp || []).forEach(q => { if (q.t === 'led') q.w = Math.max(20, q.w + d); });
  if (c.klift && W1 > 1200) { delete c.klift; c.sections.forEach(s => { s.doors = 2; }); }   // qaldırıcı 1200 mm-ə qədər
  if (!c.klift && c.sections.length === 1 && c.sections[0].doors === 1 && W1 > 600 && !(c.sections[0].drawers > 0 && c.sections[0].fill)) c.sections[0].doors = 2;   // enli modula iki qapı
  const W0 = project.cabinets[i].W; c = p.cabinets[i] = normCabinet(c, S);
  const dd = r05(c.W - W0), capped = dd < d - 0.6;   // modulun ən böyük eni (məs. 1200) — qalan boşluq qalır
  if (dd < 1) return { ok: false, msg: 'Modul artıq ən böyük enindədir (' + fmt(c.W) + ' mm)' };
  if (capped && side === 'L') { (c.obst || []).forEach(q => { q.x = Math.round(q.x - (d - dd)); }); (c.kapp || []).forEach(q => { if (typeof q.x === 'number') q.x = Math.round(q.x - (d - dd)); }); }
  if (capped) (c.kapp || []).forEach(q => { if (q.t === 'led') q.w = Math.max(20, q.w - (d - dd)); });
  const s1 = side === 'L' ? it.s - dd : it.s, Wt1 = it.W + dd, off1 = g.s === 'R' ? g.L - s1 - Wt1 : s1;
  kitRelayWall(p, G0.wi, R0, new Map([[i, off1]]), new Map([[i, Wt1]]));
  if (c.obst || p.plan.objs.some(o => o.w === G0.wi && ['column', 'pipe', 'beam'].includes(o.t))) {   // maneənin üstünə çıxıbsa — kəsik yenidən
    const b = build(c, S), ob = kitchenObst(c, b, G0.wi, s1 + (b.xl || 0), p.plan); if (ob.length) c.obst = ob; else delete c.obst; p.cabinets[i] = normCabinet(c, S);
  }
  const L = computePlanLayout(p, S);
  return { ok: true, project: p, d: dd, W: c.W, capped, left: capped ? r05(free - dd) : 0, warn: L.warn };
}
// modulun indiki qurulması (panel üçün)
function kitQuickInfo(project, S, i) {
  const c = project.cabinets[i]; if (!c || !c.kis) return null;
  const role = kitRoleOf(c), b = build(c, S), up = c.elev > 0, corner = isCornerKind(c.kind), sc = c.sections || [];
  const drw = sc.length > 0 && sc.every(s => s.drawers > 0 && s.fill), nD = b.doorsInfo.length;
  const door = c.klift ? 'lift' : drw ? 'drw' : nD === 0 ? 'open' : nD === 1 ? 1 : 2;
  const doorEdit = KQ_DOOR_ROLES.includes(role) && !c.appl && !(c.kapp || []).some(q => !q.top && q.t !== 'led' && q.t !== 'hood') && !sc.some(s => s.mode === 'manual' && (s.items || []).length);
  const accKeys = corner ? KQ_ACC.corner : up ? KQ_ACC.up : KQ_ACC.low.filter(k => !(k === 'cargo' && role === 'cargo'));
  const gaps = !c.krole || KQ_GROW_ROLES.includes(role) ? kitModGaps(project, S, i) : null;
  return { role, up, corner, door, doorEdit, nD, drN: drw ? sc[0].drawers : 0, glass: !!c.kglass, hinge: nD === 1 && !c.klift ? b.doorsInfo[0].hinge : null,
    shelves: drw || !sc.length ? null : sc[0].shelves, shelvesEdit: !drw && sc.length > 0 && !corner && !sc.some(s => s.mode === 'manual'), acc: Object.assign({}, c.kacc || {}), accKeys,
    gapL: gaps ? gaps.L : 0, gapR: gaps ? gaps.R : 0, gapLb: gaps ? gaps.lb : '', gapRb: gaps ? gaps.rb : '', canGrow: !!gaps };
}
// bir seçim: k — door / drN / glass / hinge / shelves / acc; qaytarır { ok, project, cab }
function kitQuick(project, S, i, k, v) {
  let p = clone(project), c = p.cabinets[i]; if (!c || !c.kis) return { ok: false, msg: 'Mətbəx modulu deyil' };
  const role = kitRoleOf(c), up = c.elev > 0, std = !!KQ_STD_NAME[c.name], low = !up;
  const shelvesDef = up ? Math.max(1, Math.round((c.H - 100) / 300)) : 1;
  if (k === 'door') {
    const sc0 = c.sections[0] || sec({}), sh = sc0.drawers > 0 && sc0.fill ? shelvesDef : sc0.shelves;
    if (v === 'drw') {
      if (!low) return { ok: false, msg: 'Siyirmə yalnız alt modulda olur' };
      c.sections = [sec({ shelves: 0, drawers: num(project.kit && project.kit.drN, 3) || 3, fill: true })];
      delete c.klift; delete c.kopen; delete c.kglass; if (KBASE_ROLES.includes(role)) { c.krole = 'drawers'; if (std) c.name = KBASE_NAME.drawers; }
    } else if (v === 'lift') {
      if (!up) return { ok: false, msg: 'Qaldırıcı yalnız üst modulda olur' };
      c.sections = [sec(Object.assign({}, sc0, { id: sc0.id, doors: 1, drawers: 0, fill: false, shelves: sh }))]; c.klift = 'HK'; delete c.kopen; if (std) c.name = 'Üst modul';
    } else {
      const n = v === 'open' ? 0 : clamp(int(v), 1, 2);
      c.sections = c.sections.map(s => sec(Object.assign({}, s, { doors: n, drawers: s.drawers > 0 && s.fill ? 0 : s.drawers, fill: s.drawers > 0 && s.fill ? false : s.fill, shelves: s.drawers > 0 && s.fill ? shelvesDef : s.shelves })));
      delete c.klift;
      if (n === 0) { c.kopen = true; delete c.kglass; if (std) c.name = up ? 'Açıq rəf (üst)' : 'Açıq rəf (alt)'; } else { delete c.kopen; if (std) c.name = up ? 'Üst modul' : KBASE_NAME[role === 'drawers' ? 'base' : role] || c.name; }
      if (role === 'drawers') c.krole = 'base';
    }
  } else if (k === 'drN') c.sections = c.sections.map(s => Object.assign({}, s, { drawers: clamp(int(v), 1, 6) }));
  else if (k === 'glass') { if (v && v !== '0') c.kglass = 'alu'; else delete c.kglass; }
  else if (k === 'hinge') { const b = build(c, S); if (b.doorsInfo.length !== 1) return { ok: false, msg: 'Bir qapılı modulda seçilir' }; if (b.doorsInfo[0].hinge !== v) c.hingeFlip = !c.hingeFlip; }
  else if (k === 'shelves') c.sections = c.sections.map(s => Object.assign({}, s, { shelves: clamp(int(v), 0, 10) }));
  else if (k === 'acc') { if (!HW_ITEMS[v]) return { ok: false, msg: 'Belə aksesuar yoxdur' }; const a = Object.assign({}, c.kacc || {}); if (a[v] > 0) delete a[v]; else a[v] = 1; c.kacc = a; }
  else return { ok: false, msg: 'Naməlum seçim' };
  c = p.cabinets[i] = normCabinet(c, S);
  return { ok: true, project: p, cab: c };
}
function kitchenPlinth(project, S) {
  const KP = project.kplinth, plan = project.plan; if (!KP || !plan || !plan.on || !project.cabinets.length) return null;
  const R = computePlanLayout(project, S), G = R.geom, cabs = project.cabinets, B = R.builds, sb = KP.sb;
  const fl = R.items.filter(it => { const c = cabs[it.i], b = B[it.i]; return c.kis && !(c.elev > 0) && (!c.appl || c.appl === 'dw' || c.appl === 'wm') && !c.nicheFloor && b.pt === 'legs' && b.P > 0 && !(c.plinth && c.plinth.front); });   // qabyuyanın önündə də sokol (fasadın altında)
  if (!fl.length) return null;
  const pieces = [], warn = []; let corners = 0, joins = 0;
  const matOf = ci => (KP.mat === 'body' ? B[ci].mats.body : B[ci].mats.facade), maxL = ci => Math.max(600, (matOf(ci).L || 2750) - 20);
  const runs = [];
  G.walls.forEach((g, wi) => {
    const pr = P2 => [(P2[0] - g.p0[0]) * g.d[0] + (P2[1] - g.p0[1]) * g.d[1], (P2[0] - g.p0[0]) * g.n[0] + (P2[1] - g.p0[1]) * g.n[1]];
    const iv = []; fl.forEach(it => { if (it.wi < 0) return; const q = it.world.map(pr), ts = q.map(v => v[0]), ns = q.map(v => v[1]);
      if (Math.min(...ns) > 60 || Math.max(...ns) < 100 || Math.max(...ts) < 1 || Math.min(...ts) > g.L - 1) return;
      iv.push({ a: Math.max(0, Math.min(...ts)), b: Math.min(g.L, Math.max(...ts)), it, own: it.wi === wi }); });
    if (!iv.some(q => q.own)) return;
    iv.sort((p, q) => p.a - q.a);
    let cur = null; const out = [];
    iv.forEach(q => { if (cur && q.a - cur.b <= WT_FILLER) { cur.b = Math.max(cur.b, q.b); cur.items.push(q); } else { cur = { a: q.a, b: q.b, items: [q] }; out.push(cur); } });
    out.filter(r => r.items.some(q => q.own)).forEach(r => { const own = r.items.filter(q => q.own);
      const zp = Math.min(...own.map(q => q.it.D)) - sb, h = Math.min(...own.map(q => B[q.it.i].P)) - 2;
      // açıq ucda dekor yan panel varsa sokol onun içində bitir
      const first = own.reduce((m, q) => q.a < m.a ? q : m), last = own.reduce((m, q) => q.b > m.b ? q : m), sp = q => cabs[q.it.i].sidePanel, ft = q => B[q.it.i].mats.facade.t;
      let a = r.a, b = r.b; const endA = a <= 5 ? 'wall' : 'free', endB = b >= g.L - 5 ? 'wall' : 'free';
      if (endA === 'free' && Math.abs(first.a - a) < 1 && (sp(first) === 'l' || sp(first) === 'both')) a += ft(first);
      if (endB === 'free' && Math.abs(last.b - b) < 1 && (sp(last) === 'r' || sp(last) === 'both')) b -= ft(last);
      runs.push({ wi, g, a, b, zp, h, endA: endA === 'free' && a > r.a ? 'panel' : endA, endB: endB === 'free' && b < r.b ? 'panel' : endB, items: own, pr }); });
  });
  // künc: uzun sıra o birinin sokol xəttinə qədər gedir (+ qalınlıq), qısası onun xəttindən başlayır
  const nW = G.walls.length;
  runs.forEach(A => { if (A.endB !== 'wall') return; const Bq = runs.find(r => r.wi === (A.wi + 1) % nW && r.endA === 'wall' && r !== A); if (!Bq) return;
    const t0 = matOf(A.items[0].it.i).t; if (A.b - A.a >= Bq.b - Bq.a) { A.b = A.g.L - Bq.zp + t0; Bq.a = A.zp; } else { Bq.a = A.zp - t0; A.b = A.g.L - Bq.zp; }
    A.endB = Bq.endA = 'corner'; corners++; });
  // hissələr: şkafların sərhədində bölünür; açıq ucda yan parça (divara qədər)
  runs.forEach(r => {
    const ci0 = r.items[0].it.i, t0 = matOf(ci0).t, L = maxL(ci0), cands = [...new Set(r.items.flatMap(q => [q.a, q.b]).map(Math.round))].sort((p, q) => p - q);
    const W2 = (s0, d) => [r.g.p0[0] + r.g.d[0] * s0 + r.g.n[0] * d, r.g.p0[1] + r.g.d[1] * s0 + r.g.n[1] * d], own = x => (r.items.find(q => x >= q.a - 1 && x <= q.b + 1) || r.items[0]).it.i;
    let s0 = r.a; const segs = [];
    while (r.b - s0 > L + 0.5) { let cut = null; cands.forEach(x => { if (x > s0 + 300 && x <= s0 + L && r.b - x >= 150) cut = x; }); if (cut === null) cut = s0 + L; segs.push([s0, cut]); s0 = cut; joins++; }
    segs.push([s0, r.b]);
    segs.forEach(([p0, p1]) => { const len = Math.round(p1 - p0); if (len < 20) return;
      pieces.push({ kind: 'front', ci: own(p0 + 1), wi: r.wi, len, h: Math.round(r.h), t: t0, a: W2(p0, r.zp - t0 / 2), b: W2(p1, r.zp - t0 / 2), rot: r.g.rot }); });
    [['endA', r.a, 1], ['endB', r.b, -1]].forEach(([e, x, dir]) => { if (r[e] !== 'free') return; const len = Math.round(r.zp - t0 - 10); if (len < 50) return;
      const xs = x + dir * t0 / 2; pieces.push({ kind: 'side', ci: own(x), wi: r.wi, len, h: Math.round(r.h), t: t0, a: W2(xs, 10), b: W2(xs, r.zp - t0), rot: r.g.rot + Math.PI / 2 }); corners++; });
  });
  // ada: önü, arxası və iki yanı (qapalı çərçivə)
  const free = fl.filter(it => it.wi < 0);
  if (free.length) { const byRot = {}; free.forEach(it => { (byRot[Math.round(it.rot * 1000)] = byRot[Math.round(it.rot * 1000)] || []).push(it); });
    Object.values(byRot).forEach(gr => { const r0 = gr[0].rot, d = [Math.cos(r0), -Math.sin(r0)], n = [Math.sin(r0), Math.cos(r0)], P2 = gr.flatMap(it => it.world.map(w => [w[0] * d[0] + w[1] * d[1], w[0] * n[0] + w[1] * n[1]]));
      const a = Math.min(...P2.map(v => v[0])), b = Math.max(...P2.map(v => v[0])), n0 = Math.min(...P2.map(v => v[1])), n1 = Math.max(...P2.map(v => v[1])), ci = gr[0].i, t0 = matOf(ci).t, h = Math.min(...gr.map(it => B[it.i].P)) - 2;
      const at = (u, v) => [d[0] * u + n[0] * v, d[1] * u + n[1] * v], fz = n1 - sb - t0 / 2, bz = n0 + sb + t0 / 2;
      if (b - a > maxL(ci) || fz - bz < 100) { warn.push('Ada sokolu: ölçü uyğun deyil — yerində kəsin'); return; }
      pieces.push({ kind: 'front', ci, wi: -1, len: Math.round(b - a - 2 * sb), h, t: t0, a: at(a + sb, fz), b: at(b - sb, fz), rot: r0 }, { kind: 'front', ci, wi: -1, len: Math.round(b - a - 2 * sb), h, t: t0, a: at(a + sb, bz), b: at(b - sb, bz), rot: r0 });
      [a + sb + t0 / 2, b - sb - t0 / 2].forEach(u => pieces.push({ kind: 'side', ci, wi: -1, len: Math.round(fz - bz - t0), h, t: t0, a: at(u, bz + t0 / 2), b: at(u, fz - t0 / 2), rot: r0 + Math.PI / 2 }));
      corners += 4; }); }
  const clips = pieces.reduce((s0, pc) => s0 + (pc.kind === 'front' ? Math.ceil(pc.len / 500) + 1 : 2), 0);
  return { pieces, corners, joins, clips, total: pieces.reduce((s0, pc) => s0 + pc.len, 0), mat: KP.mat, warn };
}
// ── Mətbəx tacı (üst modulların və penalların üstündə) və alt işıq plankası (üst modulların altında) ──
// divar boyu bir parça: künc birləşməsi, açıq ucda divara qayıdış, dərinlik dəyişəndə (üst modul → penal) pillə
const KTAC_TYPES = [['flat', 'Düz planka'], ['karniz', 'Karniz (planka + üst qapaq)'], ['ceil', 'Tavana qədər']];
function normKtac(x) { if (!isObj(x)) return null; return { type: ['flat', 'karniz', 'ceil'].includes(x.type) ? x.type : 'flat', h: clamp(num(x.h, 60), 20, 400), over: clamp(num(x.over, 0), 0, 60), cap: clamp(num(x.cap, 30), 0, 80), mat: x.mat === 'body' ? 'body' : 'facade', ret: x.ret !== false }; }
function normKlight(x) { if (!isObj(x)) return null; return { h: clamp(num(x.h, 40), 20, 150), mat: x.mat === 'body' ? 'body' : 'facade', back: clamp(num(x.back, 0), 0, 40) }; }
function kitchenStrips(project, S, mode) {
  const KT = mode === 'light' ? project.klight : project.ktac, plan = project.plan; if (!KT || !plan || !plan.on || !project.cabinets.length) return null;
  const R = computePlanLayout(project, S), G = R.geom, cabs = project.cabinets, B = R.builds, warn = [];
  const upR = ['wall', 'hood', 'cornerUp', 'ant', 'cornerAnt', 'ftop'], tallR = ['fridge', 'ovenTall', 'mwTall', 'penal', 'tall'];
  const ok0 = it => { const c = cabs[it.i]; return c && c.kis && !(c.appl && c.appl !== 'dw' && c.appl !== 'wm') && it.y1 > plan.upY; };
  let cand = R.items.filter(ok0);
  if (mode === 'light') cand = cand.filter(it => it.y0 > plan.upY - 400 && it.y0 > 900 && !tallR.includes(cabs[it.i].krole));
  if (!cand.length) return null;
  // xətt: ən çox rast gələn üst (tac) və ya alt (işıq) səviyyəsi; ondan fərqli modul sıranı kəsir
  const key = it => Math.round(mode === 'light' ? it.y0 : it.y1), cnt = {}; cand.forEach(it => { cnt[key(it)] = (cnt[key(it)] || 0) + 1; });
  const T = +Object.keys(cnt).sort((a, z) => cnt[z] - cnt[a] || z - a)[0];
  const fl = cand.filter(it => Math.abs(key(it) - T) <= 3);
  const matOf = ci => (KT.mat === 'body' ? B[ci].mats.body : B[ci].mats.facade), maxL = ci => Math.max(600, (matOf(ci).L || 2750) - 20);
  const over = mode === 'light' ? -(KT.back || 0) : KT.over;
  let h = mode === 'light' ? KT.h : KT.type === 'ceil' ? plan.H - T - 3 : KT.h;
  if (mode !== 'light' && KT.type === 'ceil') { if (h < 15) return { pieces: [], warn: ['Tavana qədər boşluq yoxdur (' + fmt(plan.H - T) + ' mm) — tac lazım deyil'], T, h: 0, total: 0, corners: 0, joins: 0, mode }; if (h > 450) warn.push('Tavana qədər ' + fmt(h) + ' mm qalır — bu qədər hündür tac əvəzinə antresol qoymaq daha yaxşıdır'); }
  if (mode !== 'light' && KT.type !== 'ceil' && T + h > plan.H - 3) { h = Math.max(15, plan.H - 3 - T); warn.push('Tac tavana dəyir — hündürlüyü ' + fmt(h) + ' mm-ə endirildi'); }
  const y = mode === 'light' ? T - h : T;
  const runs = [];
  G.walls.forEach((g, wi) => {
    const pr = P2 => [(P2[0] - g.p0[0]) * g.d[0] + (P2[1] - g.p0[1]) * g.d[1], (P2[0] - g.p0[0]) * g.n[0] + (P2[1] - g.p0[1]) * g.n[1]];
    const iv = []; fl.forEach(it => { if (it.wi < 0) return; const q = it.world.map(pr), ts = q.map(v => v[0]), ns = q.map(v => v[1]);
      if (Math.min(...ns) > 60 || Math.max(...ns) < 100 || Math.max(...ts) < 1 || Math.min(...ts) > g.L - 1) return;
      // künc modulunun o biri divardakı qanadı: bu divar boyu yalnız öz dərinliyi qədər
      iv.push({ a: Math.max(0, Math.min(...ts)), b: Math.min(g.L, Math.max(...ts)), it, own: it.wi === wi, D: it.D }); });
    if (!iv.some(q => q.own)) return;
    iv.sort((p, q) => p.a - q.a);
    let cur = null; const out = [];
    iv.forEach(q => { if (cur && q.a - cur.b <= 60) { cur.b = Math.max(cur.b, q.b); cur.items.push(q); } else { cur = { a: q.a, b: q.b, items: [q] }; out.push(cur); } });
    out.filter(r => r.items.some(q => q.own)).forEach(r => {
      // dərinlik hissələri (eyni dərinlikli qonşular birləşir)
      const segs = []; r.items.forEach(q => { const s = segs[segs.length - 1]; if (s && Math.abs(s.D - q.D) < 1 && q.a - s.b <= 60) { s.b = Math.max(s.b, q.b); s.items.push(q); } else segs.push({ a: segs.length ? Math.max(q.a, segs[segs.length - 1].b) : q.a, b: q.b, D: q.D, items: [q] }); });
      const sp = q => cabs[q.it.i].sidePanel, ft = q => B[q.it.i].mats.facade.t;
      const first = r.items[0], last = r.items[r.items.length - 1];
      let a = r.a, b = r.b;
      const endA = a <= 5 ? 'wall' : 'free', endB = b >= g.L - 5 ? 'wall' : 'free';
      // açıq ucda dekor yan panel: tac onun da üstündən keçir
      if (endA === 'free' && (sp(first) === 'l' || sp(first) === 'both')) a -= ft(first);
      if (endB === 'free' && (sp(last) === 'r' || sp(last) === 'both')) b += ft(last);
      segs[0].a = a; segs[segs.length - 1].b = b;
      runs.push({ wi, g, a, b, segs, endA, endB }); });
  });
  const pieces = []; let corners = 0, joins = 0;
  const fz = s => s.D + over;   // tacın ön üzü divardan
  // künc: bir divarın sırası o birinin ön xəttinə qədər uzanır, o biri onun ön üzündən başlayır
  const nW = G.walls.length;
  runs.forEach(A => { if (A.endB !== 'wall') return; const Bq = runs.find(r => r.wi === (A.wi + 1) % nW && r.endA === 'wall' && r !== A); if (!Bq) return;
    const lastA = A.segs[A.segs.length - 1], firstB = Bq.segs[0], t0 = matOf(lastA.items[0].it.i).t;
    lastA.b = A.g.L - fz(firstB) + t0; A.b = lastA.b; firstB.a = fz(lastA); Bq.a = firstB.a; A.endB = Bq.endA = 'corner'; corners++;
    if (mode !== 'light' && KT.type === 'karniz') { A.capB = A.g.L - fz(firstB) - KT.cap; Bq.capA = 0; } });
  runs.forEach(r => {
    const W2 = (s0, d) => [r.g.p0[0] + r.g.d[0] * s0 + r.g.n[0] * d, r.g.p0[1] + r.g.d[1] * s0 + r.g.n[1] * d];
    r.segs.forEach((sg, si) => {
      const ci = sg.items[0].it.i, t0 = matOf(ci).t, L = maxL(ci), z = fz(sg), cands = [...new Set(sg.items.flatMap(q => [q.a, q.b]).map(Math.round))].sort((p, q) => p - q);
      let s0 = sg.a; const cut = [];
      while (sg.b - s0 > L + 0.5) { let c = null; cands.forEach(x => { if (x > s0 + 300 && x <= s0 + L && sg.b - x >= 150) c = x; }); if (c === null) c = s0 + L; cut.push([s0, c]); s0 = c; joins++; }
      cut.push([s0, sg.b]);
      const own = x => (sg.items.find(q => x >= q.a - 1 && x <= q.b + 1) || sg.items[0]).it.i;
      cut.forEach(([p0, p1]) => { const len = Math.round(p1 - p0); if (len < 20) return;
        pieces.push({ kind: 'front', ci: own(p0 + 1), wi: r.wi, len, h: Math.round(h), t: t0, y, a: W2(p0, z - t0 / 2), b: W2(p1, z - t0 / 2), rot: r.g.rot });
        if (mode !== 'light' && KT.type === 'karniz' && KT.cap > 0) { const dep = Math.round(z + KT.cap), isA = si === 0 && p0 === sg.a, isB = si === r.segs.length - 1 && p1 === sg.b;
          // qapaq: açıq ucda yana da çıxır; küncdə biri o birinin qapağına qədər (düz birləşmə)
          const c0 = isA && r.endA === 'free' ? p0 - KT.cap : isA && r.capA !== undefined ? r.capA : p0, c1 = isB && r.endB === 'free' ? p1 + KT.cap : isB && r.capB !== undefined ? r.capB : p1;
          // qapaq da list uzunluğundan uzun olmasın — ön plankanın birləşməsindən 100 mm aralı bölünür
          let q0 = c0; while (c1 - q0 > L + 0.5) { const q1 = q0 + L - 100; pieces.push({ kind: 'cap', ci: own(p0 + 1), wi: r.wi, len: Math.round(q1 - q0), h: t0, t: dep, y: y + h, a: W2(q0, dep / 2), b: W2(q1, dep / 2), rot: r.g.rot }); q0 = q1; joins++; }
          if (c1 - q0 >= 20) pieces.push({ kind: 'cap', ci: own(p0 + 1), wi: r.wi, len: Math.round(c1 - q0), h: t0, t: dep, y: y + h, a: W2(q0, dep / 2), b: W2(c1, dep / 2), rot: r.g.rot }); } });
      // pillə: qonşu hissə daha dərindir — dayaz tərəfdə qayıdış
      const nx = r.segs[si + 1]; if (nx && mode !== 'light') { const zs = Math.min(z, fz(nx)), zd = Math.max(z, fz(nx)), len = Math.round(zd - zs - t0); if (len >= 20) { const x = sg.b + (z < fz(nx) ? -t0 / 2 : t0 / 2);
        pieces.push({ kind: 'side', ci: own(sg.b - 1), wi: r.wi, len, h: Math.round(h), t: t0, y, a: W2(x, zs), b: W2(x, zd - t0), rot: r.g.rot + Math.PI / 2 }); } }
    });
    // açıq uc: divara qədər qayıdış (yalnız tac)
    if (mode !== 'light' && KT.ret) [['endA', r.a, 1, r.segs[0]], ['endB', r.b, -1, r.segs[r.segs.length - 1]]].forEach(([e, x, dir, sg]) => { if (r[e] !== 'free') return; const t0 = matOf(sg.items[0].it.i).t, len = Math.round(fz(sg) - t0); if (len < 50) return;
      const xs = x + dir * t0 / 2; pieces.push({ kind: 'side', ci: sg.items[0].it.i, wi: r.wi, len, h: Math.round(h), t: t0, y, a: W2(xs, 0), b: W2(xs, fz(sg) - t0), rot: r.g.rot + Math.PI / 2 }); corners++; });
  });
  return { pieces, corners, joins, total: pieces.filter(p => p.kind !== 'cap').reduce((s0, pc) => s0 + pc.len, 0), mat: KT.mat, T, h: Math.round(h), y, warn, mode, type: mode === 'light' ? 'light' : KT.type };
}
// mətbəx modullarının açıq yanları (divara, qonşuya, künc qanadına söykənməyən) — yan dekor panel üçün
function kitOpenSides(project, S) {
  const plan = project.plan; if (!plan || !plan.on) return [];
  const R = computePlanLayout(project, S), G = R.geom, cabs = project.cabinets, out = [];
  const its = R.items.filter(it => it.wi >= 0 && cabs[it.i] && cabs[it.i].kis);
  const vOv = (a, b) => Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > 50;
  its.forEach(it => { const c = cabs[it.i]; if (isCornerKind(c.kind) || (c.appl && c.appl !== 'dw' && c.appl !== 'wm')) return;
    const L = G.walls[it.wi].L, sp = c.sidePanel || '', ft = (R.builds[it.i].mats.facade || { t: 18 }).t;
    const has = k => sp === k || sp === 'both', TR = c.trim || {};
    [['l', it.s - (TR.l || 0) - (has('l') ? ft : 0)], ['r', it.s + it.W + (TR.r || 0) + (has('r') ? ft : 0)]].forEach(([side, x]) => {
      if (x <= ft + 1 || x >= L - ft - 1) return;   // divar (və ya panel sığmır)
      const nb = its.some(q => q !== it && q.wi === it.wi && vOv(q, it) && (side === 'l' ? Math.abs(q.s + q.W - x) < ft + 6 || (q.s < x - 2 && q.s + q.W > x - 2) : Math.abs(q.s - x) < ft + 6 || (q.s < x + 2 && q.s + q.W > x + 2)));
      if (nb && !has(side)) return;
      // küncdə o biri divarın modulu bu divarın ucunu tutur
      const wing = its.some(q => q.wi !== it.wi && vOv(q, it) && q.world.some(([px, pz]) => { const g = G.walls[it.wi], t = (px - g.p0[0]) * g.d[0] + (pz - g.p0[1]) * g.d[1], n = (px - g.p0[0]) * g.n[0] + (pz - g.p0[1]) * g.n[1]; return n < it.D + 30 && n > 5 && (side === 'l' ? t < x + 1 && t > x - ft - 40 : t > x - 1 && t < x + ft + 40); }));
      if (wing && !has(side)) return;
      out.push({ i: it.i, side, on: has(side), name: c.name, row: it.y0 > plan.upY - 200 ? 'up' : it.y1 > plan.upY + 300 ? 'tall' : 'low' });
    }); });
  return out;
}
function worktopPlan(project, S) {
  const plan = project.plan; if (!plan || !plan.on || !project.cabinets.length) return null;
  const W0 = S.worktop || { stock: [3000, 4100], wideD: 1200, kerf: 4 }, R = computePlanLayout(project, S), G = R.geom, cabs = project.cabinets, B = R.builds;
  const maxL = Math.max(...W0.stock) - 10, warn = [];
  const wts = [], talls = [];
  R.items.forEach(it => { const b = B[it.i], c = cabs[it.i]; if (c.elev > 0) return;
    // künc şkafının səthi build-də yoxdur — şkafın öz ayarından
    const wt = b.worktop ? { D: b.worktop.D, t: b.worktop.t, col: b.worktop.col, top: b.H + b.worktop.t } : c.worktop && c.worktop.on && isCornerKind(c.kind) ? { D: c.D + (c.worktop.over || 0), t: c.worktop.t, col: c.worktop.col, top: c.H + c.worktop.t } : null;
    if (wt) wts.push({ it, b, c, wt }); else if (it.y1 > plan.upY) talls.push(it); });
  if (!wts.length) return null;
  const wpt = (it, lx, lz) => { const cs = Math.cos(it.rot), sn = Math.sin(it.rot); return [it.x + lx * cs + lz * sn, it.z - lx * sn + lz * cs]; };
  const runs = [];
  // 1) divar boyu: hər divarın önündəki zolağa düşən səthli şkaflar (künc şkafı və küncdəki qonşu şkaf iki divarda da sayılır)
  G.walls.forEach((g, wi) => {
    const pr = P2 => [(P2[0] - g.p0[0]) * g.d[0] + (P2[1] - g.p0[1]) * g.d[1], (P2[0] - g.p0[0]) * g.n[0] + (P2[1] - g.p0[1]) * g.n[1]];
    const band = (it, D0) => { const q = it.world.map(pr), ts = q.map(v => v[0]), ns = q.map(v => v[1]); if (Math.min(...ns) > 60 || Math.max(...ns) < 100 || Math.max(...ts) < 1 || Math.min(...ts) > g.L - 1) return null; return [Math.max(0, Math.min(...ts)), Math.min(g.L, Math.max(...ts)), Math.max(...ns)]; };
    const iv = []; wts.forEach(w => { if (w.it.wi < 0) return; const r = band(w.it); if (r) iv.push({ a: r[0], b: r[1], w, own: w.it.wi === wi }); });
    if (!iv.some(q => q.own)) return;
    iv.sort((p, q) => p.a - q.a);
    const tb = talls.filter(it => it.wi >= 0).map(it => band(it)).filter(Boolean);
    let cur = null; const out = [];
    iv.forEach(q => { if (cur && q.a - cur.b <= WT_FILLER && !tb.some(t => t[0] < q.a + 1 && t[1] > cur.b - 1 && t[1] - t[0] > 1 && segX(t[0], t[1], cur.b - 1, q.a + 1) > 0)) { cur.b = Math.max(cur.b, q.b); cur.items.push(q); } else { cur = { a: q.a, b: q.b, items: [q] }; out.push(cur); } });
    out.filter(r => r.items.some(q => q.own)).forEach(r => {
      const own = r.items.filter(q => q.own).map(q => q.w), D = Math.max(...own.map(w => w.wt.D)), t0 = own[0].wt;
      runs.push({ wi, wall: g.name, L: g.L, a: r.a, b: r.b, D, t: t0.t, col: t0.col || '#d9d4cb', items: r.items, cuts: [], joints: [], endA: r.a <= 5 ? 'wall' : 'free', endB: r.b >= g.L - 5 ? 'wall' : 'free', proj: pr });
    });
    // hündür şkafa söykənən uc — divar kimi (plintus, qapaq yox)
    runs.filter(r => r.wi === wi).forEach(r => tb.forEach(t => { if (Math.abs(t[1] - r.a) < 25) r.endA = 'tall'; if (Math.abs(t[0] - r.b) < 25) r.endB = 'tall'; }));
  });
  // 2) künc: iki divarın sırası küncdə görüşürsə — uzunu küncə qədər gedir, qısası ona söykənir (düz birləşmə)
  const nW = G.walls.length;
  runs.forEach(A => { if (A.endB !== 'wall') return; const wiB = (A.wi + 1) % nW; if (wiB === A.wi || (!plan.closed && wiB === 0 && A.wi === nW - 1)) return;
    const Bq = runs.find(r => r.wi === wiB && r.endA === 'wall'); if (!Bq) return;
    const own = A.b - A.a >= Bq.b - Bq.a ? A : Bq, oth = own === A ? Bq : A;
    if (oth === Bq) { Bq.a = A.D; Bq.endA = 'corner'; } else { A.b = A.L - Bq.D; A.endB = 'corner'; }
    oth.joints.push({ t: 'corner', with: own.wall }); own.cornerOwn = (own.cornerOwn || 0) + 1; });
  // 3) ada / sərbəst şkaflar: eyni istiqamətdə yan-yana duranlar bir səth
  const free = wts.filter(w => w.it.wi < 0).map(w => { const r = w.it.rot, d = [Math.cos(r), -Math.sin(r)], n = [Math.sin(r), Math.cos(r)], q = w.it.world.map(P2 => [P2[0] * d[0] + P2[1] * d[1], P2[0] * n[0] + P2[1] * n[1]]);
    return { w, rot: Math.round(r * 1000), a: Math.min(...q.map(v => v[0])), b: Math.max(...q.map(v => v[0])), n0: Math.min(...q.map(v => v[1])), n1: Math.max(...q.map(v => v[1])), d, n }; }).sort((p, q) => p.rot - q.rot || p.a - q.a);
  const fr = []; free.forEach(f => { const g0 = fr.find(r => r.rot === f.rot && Math.abs(f.a - r.b) <= 5 && segX(r.n0, r.n1, f.n0, f.n1) > 0.5 * (f.n1 - f.n0)); if (g0) { g0.b = f.b; g0.items.push({ w: f.w, own: true }); g0.D = Math.max(g0.D, f.w.wt.D, f.n1 - f.n0); } else fr.push({ rot: f.rot, a: f.a, b: f.b, n0: f.n0, n1: f.n1, D: Math.max(f.w.wt.D, f.n1 - f.n0), items: [{ w: f.w, own: true }], d: f.d, n: f.n }); });
  fr.forEach((r, k) => { const t0 = r.items[0].w.wt; runs.push({ wi: -1, wall: 'Ada' + (fr.length > 1 ? ' ' + (k + 1) : ''), L: 0, a: r.a, b: r.b, D: r.D, t: t0.t, col: t0.col || '#d9d4cb', items: r.items, cuts: [], joints: [], endA: 'free', endB: 'free', island: true, proj: P2 => [P2[0] * r.d[0] + P2[1] * r.d[1], P2[0] * r.n[0] + P2[1] * r.n[1] - r.n0] }); });
  // 4) kəsiklər: moyka və plitə (şablonla dəqiqləşdirilir) — sıranın başlanğıcından mərkəzə qədər, ön kənardan
  runs.forEach(r => r.items.filter(q => q.own).forEach(({ w }) => (w.c.kapp || []).forEach(q => { if (q.t !== 'sink' && q.t !== 'hob') return;
    const P2 = r.proj(wpt(w.it, q.x + q.w / 2, q.z + q.d / 2)), cw = Math.max(200, q.w - 40), cd = Math.max(200, Math.min(q.d - 20, r.D - 100));
    if (P2[0] < r.a - 1 || P2[0] > r.b + 1) return;
    const front = Math.round(r.D - P2[1] - cd / 2);
    r.cuts.push({ t: q.t, at: Math.round(P2[0]), w: Math.round(cw), d: Math.round(cd), front: Math.max(0, front) });
    if (front < 50) warn.push(r.wall + ': ' + KAPP[q.t].toLowerCase() + ' kəsiyi ön kənara çox yaxındır (' + fmt(Math.max(0, front)) + ' mm)'); })));
  // 4b) kolon / boru: səthin arxa kənarında kəsik (səth onların ətrafından keçir) — modulun kəsildiyi kimi, divardan maneənin dərinliyi + 5 mm
  runs.forEach(r => { r.notches = []; if (r.wi < 0) return;
    const wtTop = Math.max(...r.items.filter(q => q.own).map(q => q.w.wt.top));
    (plan.objs || []).forEach(ob => { if (ob.w !== r.wi || !['column', 'pipe'].includes(ob.t)) return;
      const oy0 = ob.y || 0, oy1 = ob.H > 0 ? oy0 + ob.H : (plan.H || 2700); if (oy1 <= wtTop - 60 || oy0 >= wtTop) return;
      if (segX(r.a, r.b, ob.x, ob.x + ob.W) <= 1) return;   // səth kolona yalnız söykənir
      const x0 = Math.max(r.a, ob.x - 5), x1 = Math.min(r.b, ob.x + ob.W + 5), d = Math.round(ob.t === 'pipe' ? ob.D + ob.W / 2 + 5 : ob.D + 5);   // boru: D — divardan borunun mərkəzinə qədər (modulda olduğu kimi)
      if (x1 - x0 < 5) return;
      if (d >= r.D - 50) warn.push(r.wall + ': ' + PLAN_OBJ[ob.t].name.toLowerCase() + ' səthin demək olar bütün enini tutur (' + fmt(d) + ' mm) — səthi orada bölün');
      r.notches.push({ t: ob.t, x0: Math.round(x0), w: Math.round(x1 - x0), d }); }); });
  // 5) uzun sıra hissələrə: birləşmə şkafların sərhədində, kəsiklərdən ≥ 150 mm aralı
  const pieces = [];
  runs.forEach(r => {
    r.len = Math.round(r.b - r.a);
    const keep = x => r.cuts.some(q => x > q.at - q.w / 2 - WT_KEEP && x < q.at + q.w / 2 + WT_KEEP);
    const cands = [...new Set(r.items.filter(q => q.own).flatMap(({ w }) => { const P2 = w.it.world.map(r.proj).map(v => v[0]); return [Math.min(...P2), Math.max(...P2)]; }).map(Math.round))].sort((p, q) => p - q);
    let s0 = r.a; r.pieces = [];
    while (r.b - s0 > maxL + 0.5) {
      let cut = null; cands.forEach(x => { if (x > s0 + 300 && x <= s0 + maxL && r.b - x >= 200 && !keep(x)) cut = x; });
      if (cut === null) { cut = s0 + maxL; while (keep(cut) && cut > s0 + 300) cut -= 10; }
      r.pieces.push([s0, cut]); r.joints.push({ t: 'straight', at: Math.round(cut - r.a) }); s0 = cut;
    }
    r.pieces.push([s0, r.b]);
    r.pieces = r.pieces.map(([p0, p1], k) => { const pc = { run: r.wall, k: k + 1, of: 0, len: Math.round(p1 - p0), D: Math.round(r.D), t: r.t, col: r.col, x0: Math.round(p0 - r.a), cuts: r.cuts.filter(q => q.at >= p0 && q.at < p1).map(q => Object.assign({}, q, { at: Math.round(q.at - p0) })),
      corner: (k === 0 && r.endA === 'corner') || (k === r.pieces.length - 1 && r.endB === 'corner'),
      notches: r.notches.filter(q => q.x0 + q.w > p0 && q.x0 < p1).map(q => { const a0 = Math.max(q.x0, p0), a1 = Math.min(q.x0 + q.w, p1); return { t: q.t, x0: Math.round(a0 - p0), w: Math.round(a1 - a0), d: q.d }; }) }; pieces.push(pc); return pc; });
    r.pieces.forEach(pc => { pc.of = r.pieces.length; });
    r.cuts.forEach(q => { q.at = Math.round(q.at - r.a); });
    r.notches.forEach(q => { q.x0 = Math.round(q.x0 - r.a); });
  });
  // 6) listlərə yerləşdirmə (ən uzundan): 600-lük və ya enli (ada) list; sonra hər list ən qısa uyğun uzunluğa endirilir
  const sheets = [], kf = W0.kerf || 0, sheetD = 600;
  pieces.slice().sort((p, q) => q.len - p.len).forEach(pc => { const wide = pc.D > sheetD + 0.5, Dk = wide ? W0.wideD : sheetD;
    if (pc.D > Dk + 0.5) warn.push(pc.run + ': səthin eni ' + fmt(pc.D) + ' mm listdən (' + fmt(Dk) + ') enlidir');
    const sh = sheets.find(q => q.D === Dk && q.col === pc.col && q.t === pc.t && Math.max(...W0.stock) - q.used >= pc.len + kf);
    if (sh) { sh.pieces.push(pc); sh.used += pc.len + kf; } else sheets.push({ D: Dk, col: pc.col, t: pc.t, pieces: [pc], used: pc.len + kf }); });
  sheets.forEach(q => { q.L = W0.stock.find(L => L >= q.used - kf - 0.5) || Math.max(...W0.stock); q.waste = Math.max(0, Math.round(q.L - q.used + kf)); });
  pieces.forEach(pc => { if (pc.len > Math.max(...W0.stock)) warn.push(pc.run + ': hissə ' + fmt(pc.len) + ' mm ən uzun listdən uzundur'); });
  // 7) plintus (divar tərəfi və divara / penala söykənən uclar), uc qapaqları (açıq uclar), fartuk
  let plinth = 0, caps = 0, apron = 0;
  runs.forEach(r => {
    if (!r.island) { plinth += r.len; ['endA', 'endB'].forEach(e => { if (r[e] === 'wall' || r[e] === 'tall') plinth += r.D; }); }
    caps += ['endA', 'endB'].filter(e => r[e] === 'free').length;
    if (!r.island) { const ups = R.items.filter(it => it.wi === r.wi && cabs[it.i].elev > 0 && segX(it.s, it.s + it.W, r.a, r.b) > 1), wtTop = Math.max(...r.items.filter(q => q.own).map(q => q.w.wt.top));
      const h = W0.apronH > 0 ? W0.apronH : ups.length ? Math.max(0, Math.min(...ups.map(it => it.y0)) - wtTop) : 600; r.apronH = Math.round(h); apron += r.len * h / 1e6;
      // fartuk paneli: listlərə (3000 / 4100) bölünür, rozetka kəsikləri (plandakı rozetkalar fartuk zolağındadırsa)
      const st = Math.max(...W0.stock), n = Math.max(1, Math.ceil(r.len / st)), pl = r.len / n;
      r.apron = { h: r.apronH, bottom: Math.round(wtTop), pieces: Array.from({ length: n }, (_, i) => ({ k: 'F' + (i + 1), x0: Math.round(i * pl), len: Math.round(pl) })),
        holes: (plan.objs || []).filter(ob => ob.w === r.wi && ob.t === 'socket' && ob.y > wtTop && ob.y < wtTop + h && ob.x + ob.W / 2 > r.a && ob.x + ob.W / 2 < r.b).map(ob => ({ at: Math.round(ob.x + ob.W / 2 - r.a), y: Math.round(ob.y - wtTop), w: Math.round(Math.max(70, ob.W)), h: 70, n: ob.n || 1 })) }; }
  });
  const joints = runs.reduce((a, r) => a + r.joints.length, 0), cuts = runs.reduce((a, r) => a + r.cuts.length, 0), notches = pieces.reduce((a, p) => a + p.notches.length, 0);
  return { notches, runs: runs.map(r => ({ wi: r.wi, wall: r.wall, island: !!r.island, a: Math.round(r.a), len: r.len, D: Math.round(r.D), t: r.t, col: r.col, endA: r.endA, endB: r.endB, joints: r.joints, cuts: r.cuts, notches: r.notches, apron: r.apron, pieces: r.pieces, apronH: r.apronH || 0, n: r.items.filter(q => q.own).length })),
    pieces, sheets, joints, cuts, plinth: Math.round(plinth), caps, apron: Math.round(apron * 100) / 100, total: pieces.reduce((a, p) => a + p.len, 0), warn };
}
function computeLayout(project, S) {
  if (project.plan && project.plan.on) return computePlanLayout(project, S);
  const L = project.layout || { type: 'line', side: 'left' }, side = L.side === 'right' ? 'right' : 'left';
  const hasCorner = project.cabinets.some(c => isCornerKind(c.kind));
  const isL = L.type === 'L' || hasCorner;
  const runs = { low: { A: 0, B: 0 }, up: { A: 0, B: 0 } }, items = [];
  const builds = project.cabinets.map(c => build(c, S));
  project.cabinets.forEach((c, i) => {
    if (!isCornerKind(c.kind)) return;
    const b = builds[i], r = runs[c.elev > 0 ? 'up' : 'low'];
    r.A = Math.max(r.A, b.W); r.B = Math.max(r.B, b.corner.W2);
    items.push({ i, wall: 'C', off: 0, W: b.W, D: b.Dtot, elev: c.elev, rot: 0, x: side === 'right' ? -b.W : 0, z: 0, foot: b.foot });
  });
  project.cabinets.forEach((c, i) => {
    if (isCornerKind(c.kind)) return;
    const b = builds[i], r = runs[c.elev > 0 ? 'up' : 'low'], wall = isL ? c.wall : 'A', off = r[wall], W = b.Wtot, Dt = b.Dtot;
    r[wall] += W;
    const it = { i, wall, off, W, D: Dt, elev: c.elev, foot: [[0, 0], [W, 0], [W, Dt], [0, Dt]] };
    if (wall === 'A') Object.assign(it, { rot: 0, x: side === 'right' ? -(off + W) : off, z: 0 });
    else Object.assign(it, side === 'left' ? { rot: Math.PI / 2, x: 0, z: off + W } : { rot: -Math.PI / 2, x: 0, z: off });
    items.push(it);
  });
  items.forEach(it => { const c = Math.cos(it.rot), s = Math.sin(it.rot); it.world = it.foot.map(([x, z]) => [it.x + x * c + z * s, it.z - x * s + z * c]); });
  const usedA = Math.max(runs.low.A, runs.up.A), usedB = Math.max(runs.low.B, runs.up.B);
  const warn = [];
  if (isL && L.A > 0 && usedA > L.A) warn.push('A divarına sığmır: şkaflar ' + fmt(usedA) + ' mm, divar ' + fmt(L.A) + ' mm');
  if (isL && L.B > 0 && usedB > L.B) warn.push('B divarına sığmır: şkaflar ' + fmt(usedB) + ' mm, divar ' + fmt(L.B) + ' mm');
  if (!isL && L.A > 0 && usedA > L.A) warn.push('Divara sığmır: şkaflar ' + fmt(usedA) + ' mm, divar ' + fmt(L.A) + ' mm');
  return { isL, side, items, runs, usedA, usedB, A: L.A, B: L.B, warn };
}

/* ---------- CNC frez naxışları (qapının ön üzü: u soldan, v aşağıdan, mm) ---------- */
const CNC = [
  { id: 'frame', name: 'Sadə çərçivə', g: 'Klassik' },
  { id: 'classic', name: 'Klassik', g: 'Klassik' },
  { id: 'arch', name: 'Tağlı', g: 'Klassik' },
  { id: 'twin', name: 'İki panelli', g: 'Klassik' },
  { id: 'neo', name: 'İkiqat xətt', g: 'Neoklassik' },
  { id: 'neoCorner', name: 'Pilləli künc', g: 'Neoklassik' },
  { id: 'neoOct', name: 'Kəsik künc', g: 'Neoklassik' },
  { id: 'neoTwin', name: 'Neoklassik iki panel', g: 'Neoklassik' },
  { id: 'shaker', name: 'Oval künc', g: 'Modern' },
  { id: 'lineH', name: 'Üfüqi xətlər', g: 'Modern' },
  { id: 'lineV', name: 'Şaquli xətlər', g: 'Modern' },
  { id: 'diamond', name: 'Romb', g: 'Modern' },
];
CNC.push(
  { id: 'gothic', name: 'Sivri tağ (qotik)', g: 'Klassik' },
  { id: 'archBoth', name: 'İki tərəfli tağ', g: 'Klassik' },
  { id: 'archTwin', name: 'Tağlı iki panel', g: 'Klassik' },
  { id: 'panel3', name: 'Üç panelli', g: 'Klassik' },
  { id: 'neoRound', name: 'Oval künc, ikiqat', g: 'Neoklassik' },
  { id: 'neoCross', name: 'Çərçivə + xaç', g: 'Neoklassik' },
  { id: 'neoDiamond', name: 'Çərçivə + romb', g: 'Neoklassik' },
  { id: 'grid', name: 'Dörd kvadrat', g: 'Modern' },
  { id: 'grid3', name: 'Şəbəkə (kvadratlar)', g: 'Modern' },
  { id: 'cross', name: 'Diaqonal X', g: 'Modern' },
  { id: 'circle', name: 'Mərkəzdə dairə', g: 'Modern' },
  { id: 'oval', name: 'Oval', g: 'Modern' },
  { id: 'wave', name: 'Dalğalı xətlər', g: 'Xətli' },
  { id: 'ribs', name: 'Sıx reyka (rifli)', g: 'Xətli' },
  { id: 'chevron', name: 'Ziqzaq (yolka)', g: 'Xətli' },
  { id: 'reed', name: 'Daraq (oval başlı) çərçivədə', g: 'Xətli' },
  { id: 'reedFull', name: 'Daraq (oval başlı) bütöv', g: 'Xətli' });
CNC.filter(c => c.id === 'lineH' || c.id === 'lineV').forEach(c => { c.g = 'Xətli'; });
// xətli naxışlar: çərçivəsiz, kənardan boşluq 0 ola bilər, addım (s) ilə
const CNC_LINES = ['lineH', 'lineV', 'wave', 'ribs', 'chevron', 'reedFull'];
// addımı (s) olan naxışlar; daraq — sıx şaquli reykalar, ucları oval (standart addım 30 mm)
const CNC_STEP = CNC_LINES.concat(['reed']), CNC_REED = ['reed', 'reedFull'];
function cncStepOf(pid, s, S) { s = num(s); if (CNC_REED.includes(pid)) return s >= 18 && s <= 150 ? s : 30; if (pid === 'ribs') return s >= 20 ? s : 35; return s >= 30 ? s : S.cncStep; }
const CNC_IDS = CNC.map(c => c.id), CNC_NAME = Object.fromEntries(CNC.map(c => [c.id, c.name]));
// qapı şüşəsi / profil / zamok / fasad rəngi
const GLASS_TYPES = [['clear', 'Şəffaf'], ['frosted', 'Matlı'], ['tinted', 'Tonlu'], ['bronze', 'Bürünc'], ['graphite', 'Qrafit'], ['satin', 'Satin (yumşaq mat)'], ['fluted', 'Rifli (zolaqlı)'], ['pattern', 'Naxışlı'], ['lacobel', 'Lakobel (rəngli)'], ['mirror', 'Güzgü']];
const GLASS_NAME = Object.fromEntries(GLASS_TYPES), GLASS_IDS = GLASS_TYPES.map(g => g[0]);
const PROF_COLORS = [['silver', 'Gümüşü', '#c4c7cb'], ['black', 'Qara', '#1d1e20'], ['gold', 'Qızılı', '#c9a45c'], ['bronze', 'Bürünc', '#7a5a3a'], ['champ', 'Şampan', '#d8c7a3'], ['white', 'Ağ', '#f2f2ef']];
const PROF_W = [[20, 'Nazik 20 mm'], [45, 'Enli 45 mm']];
const LOCK_TYPES = [['cam', 'Mebel kilidi (açarla, Ø19)', 'lockCam'], ['glass', 'Şüşə qapı kilidi', 'lockGlass'], ['push', 'Basmalı kilid (push-lock)', 'lockPush'], ['rfid', 'Elektron kilid (kart / kod)', 'lockRfid'], ['magnet', 'Uşaq kilidi (maqnitli, gizli)', 'lockMag']];
const LOCK_BY = Object.fromEntries(LOCK_TYPES.map(l => [l[0], { name: l[1], price: l[2] }]));
const LOCK_DEF_P = { lockCam: 6, lockGlass: 9, lockPush: 5, lockRfid: 35, lockMag: 4 };
// fasad rəngləri (boyalı MDF / akril / membran): ad — RAL kodu; öz rəngi də seçilə bilər
const FAC_COLORS = [['#f4f4f0', 'Ağ (RAL 9016)'], ['#efe9dc', 'Fil sümüyü (RAL 1013)'], ['#e6dccb', 'Krem (RAL 9001)'], ['#d7d2c8', 'Açıq boz (RAL 7044)'], ['#a59f94', 'Kaşmir (RAL 7032)'],
  ['#8b8c88', 'Boz (RAL 7037)'], ['#4d5257', 'Antrasit (RAL 7016)'], ['#2a2b2d', 'Qrafit (RAL 7021)'], ['#151515', 'Qara (RAL 9005)'], ['#7b8b6f', 'Zeytun (RAL 6013)'], ['#3f5a4c', 'Yaşıl (RAL 6028)'],
  ['#2f4a63', 'Göy (RAL 5001)'], ['#1f2f45', 'Tünd göy (RAL 5011)'], ['#a7836a', 'Kapuçino (RAL 1019)'], ['#6b4a3a', 'Şokolad (RAL 8017)'], ['#b5543c', 'Terrakota (RAL 3012)'], ['#c9b08a', 'Bej (RAL 1001)'], ['#d9b8b0', 'Toz çəhrayı (RAL 3015)']];
const FAC_COL_NAME = Object.fromEntries(FAC_COLORS);
function cncPaths(c, w, h) {
  const out = [], f = Math.max(0, c.f || 0), d = 15;
  const arc = (pts, cx, cy, r, a0, a1, n) => { for (let i = 0; i <= n; i++) { const t = a0 + (a1 - a0) * i / n; pts.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]); } };
  const P = (pts, closed = true) => out.push({ pts, closed });
  const rect = (x0, y0, x1, y1) => P([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
  const cove = (x0, y0, x1, y1, r) => { const p = [], H = Math.PI / 2; arc(p, x1, y0, r, 2 * H, H, 8); arc(p, x1, y1, r, -H, -2 * H, 8); arc(p, x0, y1, r, 0, -H, 8); arc(p, x0, y0, r, H, 0, 8); P(p); };
  const round = (x0, y0, x1, y1, r) => { const p = [], H = Math.PI / 2; arc(p, x1 - r, y0 + r, r, -H, 0, 8); arc(p, x1 - r, y1 - r, r, 0, H, 8); arc(p, x0 + r, y1 - r, r, H, 2 * H, 8); arc(p, x0 + r, y0 + r, r, 2 * H, 3 * H, 8); P(p); };
  const notch = (x0, y0, x1, y1, r) => P([[x0 + r, y0], [x1 - r, y0], [x1 - r, y0 + r], [x1, y0 + r], [x1, y1 - r], [x1 - r, y1 - r], [x1 - r, y1], [x0 + r, y1], [x0 + r, y1 - r], [x0, y1 - r], [x0, y0 + r], [x0 + r, y0 + r]]);
  const cham = (x0, y0, x1, y1, r) => P([[x0 + r, y0], [x1 - r, y0], [x1, y0 + r], [x1, y1 - r], [x1 - r, y1], [x0 + r, y1], [x0, y1 - r], [x0, y0 + r]]);
  const archR = (x0, y0, x1, y1, rise) => {
    const cw = x1 - x0; rise = Math.min(rise, cw / 2 - 1, (y1 - y0) / 2);
    const R = (cw * cw / 4 + rise * rise) / (2 * rise), mx = (x0 + x1) / 2, cy = y1 - R, a = Math.atan2(y1 - rise - cy, x1 - mx);
    const p = [[x0, y0], [x1, y0]]; arc(p, mx, cy, R, a, Math.PI - a, 24); P(p);
  };
  const x0 = f, y0 = f, x1 = w - f, y1 = h - f, iw = x1 - x0, ih = y1 - y0;
  const rc = Math.min(40, Math.max(12, f * 0.5), iw / 5, ih / 5);
  const two = fn => {
    const ht = (ih - f) * 0.3; if (ht < 80 || ih - f - ht < 80) { fn(x0, y0, x1, y1); return; }
    fn(x0, y1 - ht, x1, y1); fn(x0, y0, x1, y1 - ht - f);
  };
  switch (c.p) {
    case 'frame': rect(x0, y0, x1, y1); break;
    case 'classic': cove(x0, y0, x1, y1, rc); if (iw > 2 * d + 40 && ih > 2 * d + 40) cove(x0 + d, y0 + d, x1 - d, y1 - d, rc); break;
    case 'arch': { const rise = Math.min(iw * 0.28, 160); archR(x0, y0, x1, y1, rise); if (iw > 2 * d + 40) archR(x0 + d, y0 + d, x1 - d, y1 - d, rise); break; }
    case 'twin': two((a, b, c2, e) => cove(a, b, c2, e, Math.min(rc, (c2 - a) / 5, (e - b) / 5))); break;
    case 'neo': rect(x0, y0, x1, y1); if (iw > 40 && ih > 40) rect(x0 + 12, y0 + 12, x1 - 12, y1 - 12); break;
    case 'neoCorner': { const r = Math.min(22, iw / 6, ih / 6); notch(x0, y0, x1, y1, r); if (iw > 2 * r + 60 && ih > 2 * r + 60) rect(x0 + r + 12, y0 + r + 12, x1 - r - 12, y1 - r - 12); break; }
    case 'neoOct': { const r = Math.min(30, iw / 5, ih / 5); cham(x0, y0, x1, y1, r); if (iw > 2 * d + 40 && ih > 2 * d + 40) cham(x0 + d, y0 + d, x1 - d, y1 - d, r * 0.8); break; }
    case 'neoTwin': two((a, b, c2, e) => { rect(a, b, c2, e); if (c2 - a > 40 && e - b > 40) rect(a + 12, b + 12, c2 - 12, e - 12); }); break;
    case 'shaker': round(x0, y0, x1, y1, Math.min(25, iw / 4, ih / 4)); break;
    case 'lineH': case 'lineV': {
      const L = c.p === 'lineH' ? h : w, s = Math.max(30, c.s || 100), n = Math.max(1, Math.round(L / s) - 1), g = L / (n + 1);
      const m = Math.max(0, Math.min(f, (c.p === 'lineH' ? w : h) / 2 - 20));
      for (let i = 1; i <= n; i++) P(c.p === 'lineH' ? [[m, g * i], [w - m, g * i]] : [[g * i, m], [g * i, h - m]], false);
      break;
    }
    case 'diamond': rect(x0, y0, x1, y1); if (iw > 2 * d + 40 && ih > 2 * d + 40) P([[w / 2, y0 + d], [x1 - d, h / 2], [w / 2, y1 - d], [x0 + d, h / 2]]); break;
    case 'gothic': { const g = (a, b, c2, e) => { const cw = c2 - a, rise = Math.min(cw * 0.75, (e - b) / 2), ys = e - rise, mx = (a + c2) / 2, p = [[a, b], [c2, b], [c2, ys]];
        for (let i = 1; i <= 12; i++) { const t = i / 12; p.push([(1 - t) * (1 - t) * c2 + 2 * (1 - t) * t * c2 + t * t * mx, (1 - t) * (1 - t) * ys + 2 * (1 - t) * t * (ys + rise * 0.55) + t * t * e]); }
        for (let i = 1; i <= 12; i++) { const t = i / 12; p.push([(1 - t) * (1 - t) * mx + 2 * (1 - t) * t * a + t * t * a, (1 - t) * (1 - t) * e + 2 * (1 - t) * t * (ys + rise * 0.55) + t * t * ys]); }
        P(p); };
      g(x0, y0, x1, y1); if (iw > 2 * d + 40 && ih > 2 * d + 80) g(x0 + d, y0 + d, x1 - d, y1 - d); break; }
    case 'archBoth': { const rise = Math.min(iw * 0.22, 120, ih / 4), ab = (a, b, c2, e) => { const cw = c2 - a, rs = Math.min(rise, cw / 2 - 1), R = (cw * cw / 4 + rs * rs) / (2 * rs), mx = (a + c2) / 2, A = Math.atan2(e - rs - (e - R), c2 - mx), p = [];
        arc(p, mx, b + R, R, -Math.PI + A, -A, 20); arc(p, mx, e - R, R, A, Math.PI - A, 20); P(p); };
      ab(x0, y0, x1, y1); if (iw > 2 * d + 60 && ih > 2 * d + 2 * rise + 40) ab(x0 + d, y0 + d, x1 - d, y1 - d); break; }
    case 'archTwin': two((a, b, c2, e) => { if (e > y1 - 1) archR(a, b, c2, e, Math.min((c2 - a) * 0.25, 120)); else cove(a, b, c2, e, Math.min(rc, (c2 - a) / 5, (e - b) / 5)); }); break;
    case 'panel3': { const g3 = (ih - 2 * f) / 3; if (g3 < 80) { cove(x0, y0, x1, y1, rc); break; } for (let i = 0; i < 3; i++) { const b = y0 + i * (g3 + f); cove(x0, b, x1, b + g3, Math.min(rc, iw / 5, g3 / 5)); } break; }
    case 'neoRound': { const r = Math.min(30, iw / 4, ih / 4); round(x0, y0, x1, y1, r); if (iw > 2 * d + 40 && ih > 2 * d + 40) round(x0 + 12, y0 + 12, x1 - 12, y1 - 12, Math.max(4, r - 12)); break; }
    case 'neoCross': rect(x0, y0, x1, y1); if (iw > 80 && ih > 80) { rect(x0 + 12, y0 + 12, x1 - 12, y1 - 12); P([[x0 + 12, y0 + 12], [x1 - 12, y1 - 12]], false); P([[x1 - 12, y0 + 12], [x0 + 12, y1 - 12]], false); } break;
    case 'neoDiamond': rect(x0, y0, x1, y1); if (iw > 100 && ih > 100) { rect(x0 + 12, y0 + 12, x1 - 12, y1 - 12); P([[w / 2, y0 + 12 + d], [x1 - 12 - d, h / 2], [w / 2, y1 - 12 - d], [x0 + 12 + d, h / 2]]); } break;
    case 'grid': { const gx = (iw - d) / 2, gy = (ih - d) / 2; if (gx < 50 || gy < 50) { rect(x0, y0, x1, y1); break; } [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([i, j]) => rect(x0 + i * (gx + d), y0 + j * (gy + d), x0 + i * (gx + d) + gx, y0 + j * (gy + d) + gy)); break; }
    case 'grid3': { const st = Math.max(60, c.s || 100), nx = Math.max(1, Math.round((iw + d) / (st + d))), ny = Math.max(1, Math.round((ih + d) / (st + d))), gx = (iw - (nx - 1) * d) / nx, gy = (ih - (ny - 1) * d) / ny;
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) rect(x0 + i * (gx + d), y0 + j * (gy + d), x0 + i * (gx + d) + gx, y0 + j * (gy + d) + gy); break; }
    case 'cross': rect(x0, y0, x1, y1); P([[x0, y0], [x1, y1]], false); P([[x1, y0], [x0, y1]], false); break;
    case 'circle': { rect(x0, y0, x1, y1); const r = Math.min(iw, ih) * 0.32; if (r > 20) { const p = []; arc(p, w / 2, h / 2, r, 0, Math.PI * 2, 48); p.pop(); P(p); } break; }
    case 'oval': { const p = []; for (let i = 0; i < 64; i++) { const t = i / 64 * Math.PI * 2; p.push([w / 2 + iw / 2 * Math.cos(t), h / 2 + ih / 2 * Math.sin(t)]); } P(p);
      if (iw > 2 * d + 40 && ih > 2 * d + 40) { const q = []; for (let i = 0; i < 64; i++) { const t = i / 64 * Math.PI * 2; q.push([w / 2 + (iw / 2 - d) * Math.cos(t), h / 2 + (ih / 2 - d) * Math.sin(t)]); } P(q); } break; }
    case 'reed': case 'reedFull': {   // daraq: hər reyka — ucları yarımdairə olan uzunsov kontur
      const s0 = c.s >= 18 ? Math.min(c.s, 150) : 30, m = Math.max(10, Math.min(f, w / 2 - 20, h / 2 - 20));
      const ax0 = c.p === 'reed' ? x0 : m, ax1 = c.p === 'reed' ? x1 : w - m, ay0 = c.p === 'reed' ? y0 : m, ay1 = c.p === 'reed' ? y1 : h - m, aw = ax1 - ax0;
      if (aw < 20 || ay1 - ay0 < 40) break;
      const n = Math.max(1, Math.round(aw / s0)), g = aw / n, gap = clamp(g * 0.12, 2, 6), r = Math.min((g - gap) / 2, (ay1 - ay0) / 2 - 1);
      for (let i = 0; i < n; i++) { const cx = ax0 + g * (i + 0.5), pts = []; arc(pts, cx, ay0 + r, r, Math.PI, 2 * Math.PI, 10); arc(pts, cx, ay1 - r, r, 0, Math.PI, 10); P(pts); }
      break; }
    case 'wave': case 'ribs': case 'chevron': {
      const s0 = Math.max(c.p === 'ribs' ? 20 : 30, c.s || (c.p === 'ribs' ? 35 : 100)), m = Math.max(0, Math.min(f, w / 2 - 20, h / 2 - 20));
      if (c.p === 'ribs') { const n = Math.max(1, Math.round(w / s0) - 1), g = w / (n + 1); for (let i = 1; i <= n; i++) P([[g * i, m], [g * i, h - m]], false); break; }
      const n = Math.max(1, Math.round(h / s0) - 1), g = h / (n + 1), amp = Math.min(g * 0.35, 25), per = Math.max(60, Math.min(160, w / 4));
      for (let i = 1; i <= n; i++) { const y = g * i, p = []; const steps = Math.max(8, Math.round((w - 2 * m) / (c.p === 'wave' ? 3 : per / 2)));
        for (let k = 0; k <= steps; k++) { const x = m + (w - 2 * m) * k / steps; p.push([x, y + (c.p === 'wave' ? amp * Math.sin((x - m) / per * Math.PI * 2) : (k % 2 ? amp : -amp))]); } P(p, false); }
      break; }
  }
  return out;
}

// Əl ilə yerləşdirmədə elementlərin hündürlükləri. Siyahı yuxarıdan aşağı düzülüb:
// bottom — alt paneldən, top — üst paneldən, below — aşağıdakı elementin üstündən, above — yuxarıdakı elementin altından
/* ---------- Bölmənin hazır düzülüşləri (praktikada işlənən 6 forma) ----------
   Hin — bölmənin iç hündürlüyü (alt paneldən üst panelə/antresola), t — rəf qalınlığı.
   Standartlar: papaq rəfi yuxarıdan 300 mm, asılqan borusu rəfin 60 mm altında, asılqanın altında ən azı 900–1000 mm,
   rəflər arası ~350 mm, siyirmə 180 mm. Nəticə: bölmənin yeni sahələri (mode, items …). */
// Kombi (qaz qazanı) bölməsi: cihazın ölçüsü və yeri, tüstü borusu, havalandırma, alt boru zonası
const KOMBI_DEF = { W: 440, H: 720, D: 340, y: 1300, flue: 'top', fd: 130, fz: 170, vent: 'grille', pd: 150, below: 'none', bn: 2, above: 'none', an: 1 };
const KOMBI_CLR = 150;   // kombinin altında kran və borular üçün boş zona
// kombinin üstündə boş zona: tüstü borusu divara gedirsə boru da bu zonadan keçir
const kombiTopClr = K => K.flue === 'back' ? Math.max(100, K.fd + 60) : 100;
// kombinin yeri: bölmədə ən aşağı / orta / ən yuxarı hündürlük (altındakı və üstündəki siyirmə-rəflər sığmaq şərtilə)
function kombiRange(cab, S, si) {
  const b = build(cab, S), sc = b.secs[si];
  if (!sc || !sc.kz) return null;
  const z = sc.kz, K = sc.kombi, lo = Math.ceil((z.zb + z.needB + KOMBI_CLR) / 10) * 10, hi = Math.floor((z.zt - z.needA - kombiTopClr(K) - K.H) / 10) * 10;
  const ok = hi >= lo, mid = ok ? Math.round((lo + hi) / 20) * 10 : Math.round((z.zb + z.zt - K.H) / 20) * 10;
  return { zb: z.zb, zt: z.zt, low: ok ? lo : mid, high: ok ? hi : mid, mid, ok, y: K.y, below: Math.max(0, Math.round(K.y - z.zb)), above: Math.round(z.zt - K.y - K.H), topClr: kombiTopClr(K) };
}
function normKombi(k) {
  if (!isObj(k) || !k.on) return null;
  return { on: true, W: clamp(num(k.W, KOMBI_DEF.W), 250, 900), H: clamp(num(k.H, KOMBI_DEF.H), 300, 1200), D: clamp(num(k.D, KOMBI_DEF.D), 150, 700), y: clamp(num(k.y, KOMBI_DEF.y), 0, 3000),
    flue: ['top', 'back', 'none'].includes(k.flue) ? k.flue : 'top', fd: clamp(num(k.fd, KOMBI_DEF.fd), 40, 300), fz: clamp(num(k.fz, KOMBI_DEF.fz), 40, 700),
    vent: ['grille', 'none'].includes(k.vent) ? k.vent : 'grille', pd: clamp(num(k.pd, KOMBI_DEF.pd), 0, 500),
    below: ['none', 'drawers', 'shelves'].includes(k.below) ? k.below : 'none', bn: clamp(int(k.bn, KOMBI_DEF.bn), 1, 8),
    above: ['none', 'drawers', 'shelves'].includes(k.above) ? k.above : 'none', an: clamp(int(k.an, KOMBI_DEF.an), 1, 8),
    // əl ilə yerləşdirilən rəflər: bölmənin altından rəfin altına qədər mm (yoxdursa — bərabər aralıqla)
    ...kombiYs(k) };
}
function kombiYs(k) {
  const o = {}, f = a => [...new Set(a.map(v => Math.round(num(v, -1))).filter(v => v >= 0 && v <= 3000))].sort((p, q) => p - q).slice(0, 8);
  if (Array.isArray(k.bys) && k.below === 'shelves') { const a = f(k.bys); if (a.length) { o.bys = a; o.bn = a.length; } }
  if (Array.isArray(k.ays) && k.above === 'shelves') { const a = f(k.ays); if (a.length) { o.ays = a; o.an = a.length; } }
  return o;
}
// kombi bölməsinin bir rəfi: side 'b' (altında) / 'a' (üstündə), j — aşağıdan sıra; act: 'del' | 'set' (v — bölmənin altından mm) | 'move' (v — mm, + yuxarı)
function kombiShelf(cab, S, si, side, j, act, v) {
  const c = clone(cab), s = c.sections[si], K = s && s.kombi;
  if (!K) return { ok: false, msg: 'Kombi bölməsi tapılmadı' };
  const b = build(normCabinet(clone(c), S), S), sc = b.secs[si], z = sc && sc.kz; if (!z) return { ok: false, msg: 'Kombi bölməsi tapılmadı' };
  const t = b.t, nB = sc.shDepN || 0, cur = (side === 'b' ? sc.shelves.slice(0, nB) : sc.shelves.slice(nB)).map(y => Math.round(y - z.zb));
  if (!(j >= 0 && j < cur.length)) return { ok: false, msg: 'Rəf tapılmadı' };
  const key = side === 'b' ? 'bys' : 'ays', kind = side === 'b' ? 'below' : 'above', nk = side === 'b' ? 'bn' : 'an';
  const lo = side === 'b' ? 0 : Math.round(z.zaK - z.zb), hi = Math.round((side === 'b' ? z.ztK : z.zt) - z.zb - t);
  if (act === 'del') {
    cur.splice(j, 1);
    if (cur.length) { K[key] = cur; K[nk] = cur.length; } else { K[kind] = 'none'; delete K[key]; }
    return { ok: true, cab: normCabinet(c, S), msg: cur.length ? 'Rəf silindi' : 'Rəf silindi — kombinin ' + (side === 'b' ? 'altı' : 'üstü') + ' boşdur' };
  }
  let y = Math.round(act === 'move' ? cur[j] + num(v) : num(v));
  if (y < lo || y > hi) return { ok: false, msg: side === 'b' ? 'Kombinin altında rəf ' + fmt(lo) + '–' + fmt(hi) + ' mm arasında ola bilər (kranlar üçün kombidən ' + KOMBI_CLR + ' mm aşağı)' : 'Kombinin üstündə rəf ' + fmt(lo) + '–' + fmt(hi) + ' mm arasında ola bilər' };
  if (cur.some((q, i) => i !== j && Math.abs(q - y) < t + 60)) return { ok: false, msg: 'Yaxında başqa rəf var — rəflər arası ən azı 60 mm olmalıdır' };
  cur[j] = y; K[key] = cur.slice().sort((p, q) => p - q); K[nk] = cur.length;
  const j2 = K[key].indexOf(y);
  return { ok: true, cab: normCabinet(c, S), msg: 'Rəf ' + fmt(y) + ' mm-də', key: 'ks' + side + ':' + s.id + ':' + j2, j: j2 };
}
// Furnitura firmaları (mətbəx): petlə, rels, qaldırıcı mexanizm və mətbəx aksesuarları — model və TƏXMİNİ qiymət (₼), Parametrlərdə dəyişir
// null — bu firmada belə məhsul yoxdur (və ya bilinmir): standart götürülür
const HW_ITEMS = { hinge: ['Petlə', 'əd.'], hingeSoft: ['Petlə damperli (yumşaq bağlanan)', 'əd.'], slide: ['Şarikli rels', 'cüt'], slideUnder: ['Gizli rels, tam açılan, damperli', 'cüt'], liftHK: ['Qaldırıcı mexanizm (qapı yuxarı açılır)', 'əd.'], flap: ['Qapaq dayağı (qapı aşağı açılır)', 'əd.'],
  cargo: ['Kargo (çəkilən səbət)', 'əd.'], corner: ['Künc mexanizmi (karusel / çəkilən)', 'əd.'], bin: ['Zibil qabı (moyka altı, qapıya)', 'əd.'], dryer: ['Qabquruducu (moyka üstü modul)', 'əd.'], cutlery: ['Qaşıq-çəngəl qabı (siyirməyə)', 'əd.'], rail: ['Relinq (fartuk boyu)', 'm'], led: ['LED işıq (üst modulların altı)', 'm'],
  ledIn: ['LED işıq (üst modulların içində)', 'm'], ledPl: ['LED işıq (sokolda, döşəmə tərəfə)', 'm'], ledTop: ['LED işıq (üst modulların üstündə, tavana)', 'm'], psu: ['LED qida bloku 12 V, 60 W', 'əd.'], lsw: ['LED açarı (sensor)', 'əd.'],
  hook: ['Asılqan qarmağı (divara)', 'əd.'], bulb: ['Hollywood lampa (LED, E14) + patron, kabel', 'əd.'], winCut: ['Qapıda pəncərə kəsimi (frez + daxili kromka)', 'əd.'], glassClip: ['Şüşə tutqacı (pəncərəli qapı, arxadan)', 'əd.'], mirGlue: ['Güzgü yapışqanı (neytral silikon / lent) — qapıya', 'əd.'],
  grill: ['Sokolda ventilyasiya barmaqlığı', 'əd.'], basket: ['Çəkilən çamaşır səbəti (2 bölməli, rels ilə)', 'əd.'], lauSink: ['Çamaşırxana çanağı (paslanmaz, üstdən oturan) + sifon', 'əd.'], ironBoard: ['Gizli ütü taxtası (dolab içində, açılan mexanizm)', 'əd.'], dryRail: ['Paltar asılqan barı (paslanmaz) + kronşteyn', 'əd.'], dryRack: ['Açılan divar quruducusu (alüminium)', 'əd.'], stackKit: ['Quruducunu paltaryuyanın üstünə qoyma dəsti (çəkilən rəf ilə)', 'əd.'], antiVib: ['Maşın üçün vibrasiya əleyhinə dayaqlar (4 əd.)', 'dəst'], tray: ['Moyka altı alüminium poddon (sızma qoruyucu)', 'əd.'] };
const HW_BRANDS = {
  std: { name: 'Standart', m: { basket: ['', 45], lauSink: ['', 90], ironBoard: ['', 120], dryRail: ['', 15], dryRack: ['', 40], stackKit: ['', 35], antiVib: ['', 8], hinge: ['', 3], hingeSoft: ['', 5], slide: ['45 mm', 14], slideUnder: ['', 35], liftHK: ['qaz amortizator', 10], flap: ['damperli', 9], cargo: ['', 60], corner: ['karusel 3/4', 90], bin: ['', 25], dryer: ['nerj., 2 yaruslu', 30], cutlery: ['plastik', 8], rail: ['+ qarmaqlar', 12], led: ['profil + lent', 12], ledIn: ['profil + lent', 10], ledPl: ['profil + lent', 10], ledTop: ['lent', 7], psu: ['', 18], hook: ['', 3], bulb: ['', 5], winCut: ['', 8], glassClip: ['', 0.3], mirGlue: ['', 3], lsw: ['əl hərəkəti ilə', 9], grill: ['alüminium', 8], tray: ['eninə görə kəsilir', 25] } },
  samet: { name: 'Samet (Türkiyə)', m: { hinge: ['', 4], hingeSoft: ['damperli', 6], slide: ['', 18], slideUnder: ['Smartslide', 40], liftHK: ['', 35], cargo: ['', 80], corner: ['', 130], bin: ['', 35], dryer: ['', 45], cutlery: ['', 12], rail: ['', 18], led: ['', 15] } },
  gtv: { name: 'GTV (Polşa)', m: { hinge: ['', 3.5], hingeSoft: ['damperli', 5.5], slide: ['', 16], slideUnder: ['Axis Pro', 38], liftHK: ['', 30], cargo: ['', 75], corner: ['', 120], bin: ['', 30], dryer: ['', 40], cutlery: ['', 10], rail: ['', 15], led: ['', 14] } },
  hettich: { name: 'Hettich (Almaniya)', m: { hinge: ['Sensys', 7], hingeSoft: ['Sensys, damperli', 10], slide: ['', 30], slideUnder: ['Actro', 75], liftHK: ['Lift Advanced HK', 110], cargo: ['', 160], corner: ['', 280], bin: ['', 70], dryer: ['', 90], cutlery: ['', 35], rail: ['', 30], led: ['', 25] } },
  blum: { name: 'Blum (Avstriya)', m: { hinge: ['CLIP top', 8], hingeSoft: ['CLIP top BLUMOTION', 12], slide: null, slideUnder: ['MOVENTO', 90], liftHK: ['AVENTOS HK-S', 140], cargo: null, corner: null, bin: null, dryer: null, cutlery: ['ORGA-LINE', 45], rail: null, led: null } },
};
// firmanın məhsulu: ad və qiymət (Parametrlərdə yazılan qiymət üstündür; standartda — köhnə furnitura qiymətləri)
function hwItem(S, brand, k) {
  const B = HW_BRANDS[brand] || HW_BRANDS.std, m0 = B.m[k], useStd = !m0, B2 = useStd ? HW_BRANDS.std : B, m = B2.m[k] || ['', 0];
  const P = S.hw || {}, ov = ((S.hwBrandP || {})[useStd ? 'std' : brand] || {})[k];
  const stdP = { hinge: P.hinge, slide: P.slide, slideUnder: P.slideUnder, cargo: (P.acc || {}).cargo, led: (P.acc || {}).led }[k];
  const price = typeof ov === 'number' ? ov : (B2 === HW_BRANDS.std && typeof stdP === 'number' ? stdP : m[1]);
  return { name: HW_ITEMS[k][0] + (B2 === HW_BRANDS.std ? (m[0] ? ' (' + m[0] + ')' : '') : ' — ' + B2.name.replace(/ \(.*\)/, '') + (m[0] ? ' ' + m[0] : '')), u: HW_ITEMS[k][1], price, std: useStd && brand !== 'std' };
}
// Bölmə aksesuarları: h — tutduğu hündürlük (zona), block — eni tutur (rəf/siyirmə ilə üst-üstə düşməməlidir),
// minW/maxW — bölmənin iç eni (mexanizmin ölçüləri), minD — rəf dərinliyi, price — standart qiymət (₼, Parametrlərdə dəyişir)
const ACC = {
  trouser: { name: 'Şalvarlıq (çəkilən)', h: 700, block: true, minW: 450, maxW: 1000, minD: 450, slide: true, price: 45 },
  lift: { name: 'Asılqan lifti (pantoqraf)', h: 950, block: true, minW: 450, maxW: 1200, minD: 400, price: 85 },
  pullRod: { name: 'Çəkilən asılqan (uzununa)', h: 850, block: true, minW: 0, maxW: 9999, minD: 300, price: 25 },
  tray: { name: 'Aksesuar qabı (zinət, saat)', h: 100, block: true, minW: 300, maxW: 1200, minD: 350, slide: true, price: 25, stack: true },
  basket: { name: 'Metal səbət (çəkilən)', h: 200, block: true, minW: 300, maxW: 900, minD: 400, slide: true, price: 30, stack: true },
  shoe: { name: 'Ayaqqabı rəfi (çəkilən)', h: 220, block: true, minW: 400, maxW: 1000, minD: 350, slide: true, price: 28, stack: true },
  laundry: { name: 'Paltar səbəti (çəkilən)', h: 600, block: true, minW: 400, maxW: 800, minD: 400, slide: true, price: 35 },
  iron: { name: 'Ütü masası (çəkilən)', h: 120, block: true, minW: 400, maxW: 1200, minD: 450, slide: true, price: 90 },
  belt: { name: 'Kəmər / qalstuk asqısı', h: 450, block: false, minW: 0, maxW: 9999, minD: 450, price: 18 },
  mirror: { name: 'Çəkilən güzgü', h: 1100, block: false, minW: 0, maxW: 9999, minD: 400, price: 40 },
  led: { name: 'LED işıq (profil)', h: 20, block: false, minW: 0, maxW: 9999, minD: 0, price: 12, perM: true },
  cargo: { name: 'Kargo (mətbəx, çəkilən səbət)', h: 600, block: true, minW: 150, maxW: 450, minD: 400, slide: true, price: 60 },
};
// petlə platasının yan paneldə tutduğu zona: mərkəzdən ± (plata ~52 mm + ehtiyat)
const HINGE_ZONE = 40;
// bölmədə daxili siyirmə üçün təhlükəsiz zona: ən alt petlənin üstündən başlayır, növbəti petləyə qədər (petləli qapı varsa)
function drawerZone(c, S, si) {
  const b = build(c, S), sc = b.secs[si]; if (!sc || b.isKupe) return { lift: 0, cap: Infinity };
  const ys = b.doorsInfo.filter(d => d.sec === si && d.hinges).flatMap(d => d.hinges.pos.map(v => d.y + v)).sort((a, c2) => a - c2);
  if (!ys.length) return { lift: 0, cap: Infinity };
  const zb = b.innerBot, low = ys.find(y => y + HINGE_ZONE > zb), next = ys.find(y => y > low + 1);
  return { lift: Math.max(0, Math.ceil(low + HINGE_ZONE - zb + 2)), cap: next !== undefined ? Math.floor(next - HINGE_ZONE - zb - 2) : Infinity };
}
const SEC_PRESETS = [
  { id: 'long', name: 'Uzun asılqan', min: 1300 },
  { id: 'double', name: 'İki qat asılqan', min: 1560 },
  { id: 'hangShelf', name: 'Asılqan + rəflər', min: 1700 },
  { id: 'hangDrw', name: 'Asılqan + siyirmə', min: 1500 },
  { id: 'shelves', name: 'Yalnız rəflər', min: 0 },
  { id: 'drwShelf', name: 'Siyirmə + rəflər', min: 600 },
  { id: 'hangShelfDrw', name: 'Asılqan + rəf + siyirmə', min: 1450 },
  { id: 'hangMid', name: 'Rəflər + asılqan ortada', min: 1500 },
  { id: 'hangLow', name: 'Asılqan aşağıda', min: 1500 },
  { id: 'drawersMany', name: 'Çox siyirmə', min: 900 },
  { id: 'shelvesDense', name: 'Sıx rəflər', min: 0 },
  { id: 'shoes', name: 'Ayaqqabılıq', min: 700 },
  { id: 'open', name: 'Boş bölmə', min: 0 },
];
// bütöv şkaf üçün hazır variantlar (bölmə sayına görə): praktikada ən çox işlənən birləşmələr
const CAB_COMBOS = {
  2: [['long', 'shelves'], ['long', 'drwShelf'], ['double', 'shelves'], ['double', 'drwShelf'], ['hangDrw', 'shelves'], ['long', 'double'], ['hangShelf', 'hangShelf'], ['shelves', 'shelves'], ['long', 'long'], ['hangDrw', 'drwShelf'], ['hangMid', 'shelves'], ['hangShelfDrw', 'shelvesDense']],
  3: [['long', 'shelves', 'double'], ['hangDrw', 'shelves', 'hangDrw'], ['double', 'drwShelf', 'long'], ['long', 'shelves', 'long'], ['hangShelf', 'drwShelf', 'hangShelf'], ['shelves', 'long', 'shelves'], ['double', 'shelves', 'double'], ['hangDrw', 'drwShelf', 'long'], ['long', 'hangShelfDrw', 'shelves'], ['shelves', 'shelves', 'shelves'], ['hangMid', 'drawersMany', 'hangMid'], ['long', 'shoes', 'double']],
  4: [['long', 'shelves', 'shelves', 'double'], ['hangDrw', 'shelves', 'shelves', 'hangDrw'], ['double', 'drwShelf', 'drwShelf', 'long'], ['long', 'double', 'shelves', 'drwShelf'], ['shelves', 'long', 'long', 'shelves'], ['hangShelf', 'shelves', 'drwShelf', 'hangShelf'], ['long', 'drawersMany', 'shelves', 'double'], ['double', 'shelves', 'shelves', 'double'], ['shelves', 'shelves', 'shelves', 'shelves'], ['hangMid', 'shelvesDense', 'hangDrw', 'long']],
};
function cabCombos(n) {
  if (n < 2) return [];
  if (CAB_COMBOS[n]) return CAB_COMBOS[n];
  // 5+ bölmə: 3 və 4-lük variantlar təkrarlanır (simmetrik qalsın deyə ortadan güzgü)
  return CAB_COMBOS[3].concat(CAB_COMBOS[4]).map(cb => Array.from({ length: n }, (_, i) => cb[Math.min(i, n - 1 - i) % cb.length])).filter((cb, i, a) => a.findIndex(x => x.join() === cb.join()) === i).slice(0, 12);
}
function secPreset(id, Hin, t, drawerH, zone) {
  const it = (type, from, at, extra) => Object.assign({ id: uid(), type, from, at: Math.max(0, Math.round(at)), count: 1, h: 200 }, extra || {});
  const dh = drawerH > 0 ? drawerH : 180, hat = Hin >= 1700 ? 300 : 0, rodTop = hat ? hat + t + 60 : 60, rodY = Hin - rodTop;
  const top = (hat ? [it('shelf', 'top', hat)] : []).concat([it('rod', 'top', rodTop)]);
  const shelvesFrom = (y0, y1, step) => { const out = []; const n = Math.max(0, Math.floor((y1 - y0) / step)); if (n < 1) return out; const st = (y1 - y0) / (n + 1); for (let k = 1; k <= n; k++) out.push(it('shelf', 'bottom', y0 + st * k)); return out; };
  const base = { mode: 'manual', rod: false, shelves: 0, drawers: 0, fill: false, kombi: null };   // hazır düzülüş kombi bölməsini adi bölməyə çevirir
  // petləli qapı: siyirmələr ən alt petlədən yuxarı başlayır və növbəti petləyə çatmır
  const lift = zone && zone.lift > 0 ? zone.lift : 0, cap = zone && Number.isFinite(zone.cap) ? zone.cap : Infinity;
  const drCount = want => { let k = want; while (k > 1 && lift + k * dh > cap) k--; return lift + k * dh > cap ? 0 : k; };
  const drw = (k) => it('drawer', 'bottom', lift, { count: k, h: dh });
  switch (id) {
    case 'long': return Object.assign(base, { items: top });
    case 'double': { // iki boru: hər birinin altında ən azı ~700 mm (alçaq şkafda papaq rəfi olmur)
      const hat2 = Hin >= 1950 ? 300 : 0, rt = hat2 ? hat2 + t + 60 : 60, items = (hat2 ? [it('shelf', 'top', hat2)] : []).concat([it('rod', 'top', rt)]);
      const hb = Math.min(1000, Math.round((Hin - rt - t + 60) / 2)); return Object.assign(base, { items: items.concat([it('shelf', 'bottom', hb), it('rod', 'bottom', hb - 60)]) }); }
    case 'hangShelf': { const lim = rodY - 1000 - t; let sh = []; for (let y = 350; y <= lim; y += 350) sh.push(it('shelf', 'bottom', y)); if (!sh.length) sh = [it('shelf', 'bottom', Math.max(200, Math.min(350, rodY - 700 - t)))]; return Object.assign(base, { items: top.concat(sh) }); }
    case 'hangDrw': { let cnt = drCount(3); while (cnt > 1 && rodY - (lift + cnt * dh + 10 + t) < 900) cnt--; if (!cnt) return Object.assign(base, { items: top });
      return Object.assign(base, { items: top.concat([drw(cnt), it('shelf', 'bottom', lift + cnt * dh + 10)]) }); }
    case 'shelves': return Object.assign(base, { mode: 'auto', items: [], shelves: Math.max(1, Math.round(Hin / 350) - 1) });
    case 'drwShelf': { const cnt = drCount(Hin >= 1200 ? 3 : 2); if (!cnt) return Object.assign(base, { mode: 'auto', items: [], shelves: Math.max(1, Math.round(Hin / 350) - 1) });
      const y0 = lift + cnt * dh + 10; return Object.assign(base, { items: [drw(cnt), it('shelf', 'bottom', y0)].concat(shelvesFrom(y0 + t, Hin - 120, 350)) }); }
    case 'hangShelfDrw': { // asılqan, altında rəf, ən aşağıda siyirmələr (alçaq şkafda asılqanın altı ~800)
      let k = drCount(2); while (k > 1 && rodY - (lift + k * dh + 10 + t) < 800) k--; const y0 = lift + k * dh + 10, lim = rodY - 800 - t;
      const sh = k ? [it('shelf', 'bottom', y0)] : []; if (lim - (y0 + t) >= 300) sh.push(it('shelf', 'bottom', Math.min(lim, y0 + t + 330)));
      return Object.assign(base, { items: top.concat(k ? [drw(k)] : [], sh) }); }
    case 'hangMid': { // yuxarıda rəflər, ortada asılqan (altında ~900–1000), ən aşağıda rəf
      const r1 = Math.min(300, Math.round(Hin * 0.16)), two = Hin >= 1900, r2 = two ? Math.min(640, Math.round((Hin - 1400) / 2) + 300) : r1, rodAt = r2 + t + 60, hang = Hin >= 1900 ? 1000 : 900, low = Hin - rodAt - hang - t;
      return Object.assign(base, { items: [it('shelf', 'top', r1)].concat(two ? [it('shelf', 'top', r2)] : [], [it('rod', 'top', rodAt)], low >= 150 ? [it('shelf', 'bottom', Math.min(low, 400))] : []) }); }
    case 'hangLow': { // yuxarıda rəflər, asılqan aşağı hissədə (uşaq, şalvar, köynək) — borunun altında ~950
      const rodB = 1000, shelfB = rodB + 60, ups = shelvesFrom(shelfB + t, Hin - 100, 350);
      return Object.assign(base, { items: [it('shelf', 'bottom', shelfB), it('rod', 'bottom', rodB)].concat(ups) }); }
    case 'drawersMany': { const cnt = drCount(Math.max(3, Math.min(6, Math.floor((Math.min(Hin, 1300) - 100 - lift) / dh)))); if (!cnt) return Object.assign(base, { mode: 'auto', items: [], shelves: Math.max(1, Math.round(Hin / 350) - 1) });
      const y0 = lift + cnt * dh + 10;
      return Object.assign(base, { items: [drw(cnt)].concat(Hin - y0 > 250 ? [it('shelf', 'bottom', y0)].concat(shelvesFrom(y0 + t, Hin - 120, 350)) : []) }); }
    case 'shelvesDense': return Object.assign(base, { mode: 'auto', items: [], shelves: Math.max(1, Math.round(Hin / 260) - 1) });
    case 'shoes': { // aşağıda ayaqqabı üçün sıx rəflər (~180 mm), yuxarıda adi rəflər
      const zone = Math.min(Hin * 0.6, 1300), low = shelvesFrom(0, zone, 180), y1 = low.length ? low[low.length - 1].at : 0;
      return Object.assign(base, { items: low.concat(shelvesFrom(y1 + t, Hin - 100, 350)) }); }
    case 'open': return Object.assign(base, { mode: 'auto', items: [], shelves: 0 });
  }
  return null;
}
function resolveItems(items, zb, zt, t) {
  const H = it => it.type === 'shelf' ? t : it.type === 'drawer' || it.type === 'acc' ? it.count * it.h : 0;
  const out = items.map(() => null), n = items.length;
  for (let pass = 0; pass <= n; pass++) {
    let changed = false;
    items.forEach((it, i) => {
      if (out[i]) return;
      const h = H(it);
      let y0 = null;
      if (it.from === 'top') y0 = zt - it.at - h;
      else if (it.from === 'below') { if (i === n - 1) y0 = zb + it.at; else if (out[i + 1]) y0 = out[i + 1][1] + it.at; }
      else if (it.from === 'above') { if (i === 0) y0 = zt - it.at - h; else if (out[i - 1]) y0 = out[i - 1][0] - it.at - h; }
      else y0 = zb + it.at;
      if (y0 !== null) { out[i] = [y0, y0 + h]; changed = true; }
    });
    if (!changed) break;
  }
  // dairəvi istinad qalıbsa — aşağıdan say
  return out.map((o, i) => o || [zb + items[i].at, zb + items[i].at + H(items[i])]);
}
/* ---------- Eskiz: barmaqla çəkilmiş cizgini adi şkafa çevirmək ----------
   Şkaf həmişə əsasdır: hər cizgi bölmə, rəf və ya antresol kimi şkafın özünə yazılır,
   sonra köhnə redaktorların hamısı (bölmə, siyirmə, ölçü, 3D, kəsim) onunla işləyir. */
function secFromBuild(b, sc) {
  const zb = b.innerBot, zt = b.mainTop, items = [];
  sc.shelves.forEach(y => items.push({ type: 'shelf', from: 'bottom', at: Math.round(y - zb) }));
  if (sc.drawerShelf !== null && sc.drawerShelf !== undefined) items.push({ type: 'shelf', from: 'bottom', at: Math.round(sc.drawerShelf - zb) });
  if (sc.drawers.length) items.push({ type: 'drawer', from: 'bottom', at: Math.round(sc.drawers[0].y0 - zb), count: sc.drawers.length, h: Math.floor(sc.drawers[0].hd * 2) / 2 });
  b.rods.filter(r => r.sec === sc.i).forEach(r => items.push({ type: 'rod', from: 'top', at: Math.round(zt - r.y) }));
  return items;
}
// elementlər yuxarıdan aşağı düzülür; nisbi ölçülənlər yerində qalır
function sortSecItems(b, items) {
  if (!items || items.length < 2) return false;
  const zb = b.innerBot, zt = b.mainTop, sp = resolveItems(items, zb, zt, b.t);
  const mid = i => (sp[i][0] + sp[i][1]) / 2;
  const idx = items.map((_, i) => i).sort((a, c) => (mid(c) - mid(a)) || (a - c));
  if (idx.every((j, k) => j === k)) return false;
  const copy = items.slice(), nsp = idx.map(j => sp[j]);
  idx.forEach((j, k) => { items[k] = copy[j]; });
  const r = v => Math.max(0, Math.round(v * 2) / 2);
  items.forEach((it, k) => {
    const [y0, y1] = nsp[k];
    if (it.from === 'below') it.at = r(k < items.length - 1 ? y0 - nsp[k + 1][1] : y0 - zb);
    else if (it.from === 'above') it.at = r(k > 0 ? nsp[k - 1][0] - y1 : zt - y1);
  });
  return true;
}
// hazır düzülüşlü bölməni əl ilə düzülüşə çevirir (görünüş dəyişmir); köhnə detal açarları → yeni açarlar
function secToManual(c, S, si) {
  const s = c.sections[si];
  if (!s || s.mode === 'manual' || s.kombi) return {};
  const b = build(c, S), sc = b.secs[si];
  const shelfKeys = sc.shelves.map((y, k) => 'sh:' + s.id + ':' + k);
  const items = secFromBuild(b, sc);
  items.forEach(it => { it.id = uid(); });
  const shelfItems = items.filter(it => it.type === 'shelf'), map = {};
  shelfKeys.forEach((k, i) => { if (shelfItems[i]) map[k] = 'sh:' + shelfItems[i].id; });
  if (sc.drawerShelf !== null && shelfItems[sc.shelves.length]) map['dsh:' + s.id] = 'sh:' + shelfItems[sc.shelves.length].id;
  c.mods = c.mods || {};
  Object.keys(map).forEach(k => { if (c.mods[k]) { c.mods[map[k]] = c.mods[k]; delete c.mods[k]; } });
  sortSecItems(b, items);
  s.items = items; s.mode = 'manual';
  return map;
}
// barmaq izini (mm nöqtələri) düz xəttə çevirir: üfüqi → rəf/antresol, şaquli → arakəsmə; əyri/qısa → null
function sketchLine(pts) {
  if (!Array.isArray(pts)) return null;
  pts = pts.filter(q => Array.isArray(q) && Number.isFinite(q[0]) && Number.isFinite(q[1]));
  if (pts.length < 2) return null;
  const xs = pts.map(q => q[0]), ys = pts.map(q => q[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), dx = x1 - x0, dy = y1 - y0;
  if (Math.max(dx, dy) < 60) return null;
  const med = a => { const q = a.slice().sort((m, n) => m - n), h = q.length >> 1; return q.length % 2 ? q[h] : (q[h - 1] + q[h]) / 2; };
  if (dy <= dx * 0.47) return { o: 'h', y: Math.round(med(ys)), x0: Math.round(x0), x1: Math.round(x1) };
  if (dx <= dy * 0.47) return { o: 'v', x: Math.round(med(xs)), y0: Math.round(y0), y1: Math.round(y1) };
  // çəp: başlanğıc və son nöqtədən keçən düz xətt; izdən çox uzaqlaşırsa (əyri, cızma-qara) — tanınmır
  const A = pts[0], B = pts[pts.length - 1], L = Math.hypot(B[0] - A[0], B[1] - A[1]);
  if (L < 60) return null;
  const dev = Math.max(...pts.map(q => Math.abs((B[0] - A[0]) * (A[1] - q[1]) - (A[0] - q[0]) * (B[1] - A[1])) / L));
  if (dev > Math.max(25, L * 0.12)) return null;
  return { o: 'd', x1: Math.round(A[0]), y1: Math.round(A[1]), x2: Math.round(B[0]), y2: Math.round(B[1]) };
}
// ön görünüşdə dərin lövhələr (yan, üst/alt, arakəsmə, rəf, antresol, əlavə panel) — xətlərin ucları bunlara yapışır
function skBoards(b) {
  return b.parts.filter(p => p.box && !p.slant && p.mat === 'body' && !p.group && p.box.sz > b.partD * 0.5 && !/planka|Sokol|dayağı|Arxa/i.test(p.name))
    .map(p => ({ key: p.key, xp: p.xp, x0: p.box.x, x1: p.box.x + p.box.sx, y0: p.box.y, y1: p.box.y + p.box.sy }));
}
// nöqtənin olduğu boş xana: dörd tərəfdən ən yaxın lövhə üzləri
function skComp(b, x, y, B) {
  B = B || skBoards(b);
  let x0 = -Infinity, x1 = Infinity, y0 = -Infinity, y1 = Infinity;
  B.forEach(q => {
    if (q.y0 <= y + 0.5 && q.y1 >= y - 0.5) { if (q.x1 <= x + 0.5) x0 = Math.max(x0, q.x1); if (q.x0 >= x - 0.5) x1 = Math.min(x1, q.x0); }
    if (q.x0 <= x + 0.5 && q.x1 >= x - 0.5) { if (q.y1 <= y + 0.5) y0 = Math.max(y0, q.y1); if (q.y0 >= y - 0.5) y1 = Math.min(y1, q.y0); }
  });
  return [x0, x1, y0, y1].every(Number.isFinite) ? { x0, x1, y0, y1 } : null;
}
function xpAdd(c, x1, y1, x2, y2) { c.xp = (c.xp || []).concat([{ id: uid(), x1: r05(x1), y1: r05(y1), x2: r05(x2), y2: r05(y2) }]); }
/* ---------- Metal stelaj eskizi: üfüqi xətt — rəf, şaquli xətt — ara dirək ---------- */
function loftSketchOK(c) { return isObj(c) && isObj(c.gen) && c.gen.t === 'loft' && (c.gen.v === 'rack' || c.gen.v === 'rackX'); }
function loftSk(c) {
  const g = c.gen, pr = METAL_BY[g.prof] || METAL_BY['25x25'], fr = METAL_BY[g.fprof] || pr, st = g.tk === 'front' || g.tk === 'perim' ? 36 : 18, fb = fr.b, SH = loftShape(g);
  const lv = loftLevels(g, st, fb).lv, top = lv[lv.length - 1], cols = (Array.isArray(g.cols) ? g.cols : []).filter(x => x > pr.a + 100 && x < g.W - pr.a - 100).sort((p, q) => p - q);
  return { g, a: pr.a, st, fb, top, lv, SH, ymin: SH.R ? SH.R + fb : fb, cols, segs: Array.isArray(g.segs) ? g.segs : [], minGap: st + fb + 60, minBay: 200 };
}
// öndən görünüşdə (freePrims) öndən çertyoj yuxarı sürüşdürülüb: eskiz koordinatından bu qədər çıxılır
function freeFrontOff(b) { return b.D + Math.max(160, b.H * 0.12); }
function loftSketchBlank(S, W, H, D) {
  const c = newCabinet('loft', S);
  c.name = 'Metal stelaj';
  Object.assign(c.gen, { v: 'rack', W: clamp(num(W), 300, 6000), H: clamp(num(H), 300, 2600), D: clamp(num(D), 150, 2000), ys: [100], cols: [], gmode: 'eq', bpat: 'none', spat: 'none', fr: { f: true, b: true, m: false, s: true }, edited: false });
  genSync(c);
  return normCabinet(c, S);
}
function loftDone(c, S, msg) { c.gen.edited = false; genSync(c); return { ok: true, cab: normCabinet(c, S), msg }; }
function loftShelfOK(K, y, skip) {
  if (y < K.ymin) return K.SH.R ? 'Kapsulun yumru hissəsinə düşür — rəf yerdən ən azı ' + fmt(K.ymin) + ' mm' : 'Rəf yerə çox yaxındır (ən azı ' + fmt(K.fb) + ' mm)';
  if (y > K.top - K.minGap) return 'Üst səthə çox yaxındır — aralıq ən azı ' + fmt(K.minGap) + ' mm olmalıdır';
  if (K.lv.slice(0, -1).some((v, i) => i !== skip && Math.abs(v - y) < K.minGap)) return 'Yaxında başqa rəf var — rəflər arası ən azı ' + fmt(K.minGap) + ' mm olmalıdır';
  // rəf tağın, dairənin və ya çərçivənin içindən keçə bilməz
  const hit = K.segs.find(q => { const [b0, b1] = q.t === 'a' ? [q.y, q.y + q.h] : q.t === 'o' ? [q.cy - q.ry, q.cy + q.ry] : q.t === 'r' ? [q.y0, q.y1] : [1e9, -1e9]; return y + K.st > b0 - K.fb && y < b1 + K.fb; });
  if (hit) return 'Burada ' + ({ a: 'tağ', o: 'dairə / oval', r: 'metal çərçivə' }[hit.t]) + ' var — rəf onun içindən keçə bilməz (əvvəlcə onu silin)';
  return '';
}
function loftPostOK(K, x, skip) {
  const posts = [K.a / 2, K.g.W - K.a / 2].concat(K.cols.filter((v, i) => i !== skip));
  if (posts.some(p => Math.abs(p - x) < K.minBay)) return 'Dirəklər arası ən azı ' + K.minBay + ' mm olmalıdır';
  return '';
}
// nöqtənin olduğu boş xana: yandan dirəklər (ara dirəklər də), aşağıdan rəfin üstü, yuxarıdan növbəti rəfin çərçivəsi
function loftCell(K, x, y) {
  const posts = [K.a / 2].concat(K.cols, [K.g.W - K.a / 2]).sort((p, q) => p - q);
  let x0 = null, x1 = null; for (let i = 0; i + 1 < posts.length; i++) if (x >= posts[i] && x <= posts[i + 1]) { x0 = posts[i] + K.a / 2; x1 = posts[i + 1] - K.a / 2; }
  if (x0 === null) return null;
  let y0 = 0, y1 = K.lv[K.lv.length - 1] - K.fb;
  K.lv.forEach(L => { if (L + K.st <= y + 1) y0 = Math.max(y0, L + K.st); if (L - K.fb >= y - 1) y1 = Math.min(y1, L - K.fb); });
  K.segs.forEach(q => { if (q.t !== 'v') return; if (q.y0 - 60 > y || q.y1 + 60 < y) return; if (q.x <= x) x0 = Math.max(x0, q.x + K.a / 2); else x1 = Math.min(x1, q.x - K.a / 2); });
  return y1 - y0 > 40 && x1 - x0 > 40 ? { x0, x1, y0, y1 } : null;
}
// ucu yaxındakı dirəyə / rəfə yapışır (120 mm) — metal xətt havada qalmasın
function loftSnap(K, x, y) {
  const xs = [K.a / 2, K.g.W - K.a / 2].concat(K.cols), ys = [0].concat(...K.lv.map(L => [L + K.st, L - K.fb]));
  const sx = xs.reduce((b, v) => Math.abs(v - x) < Math.abs(b - x) ? v : b, xs[0]), sy = ys.reduce((b, v) => Math.abs(v - y) < Math.abs(b - y) ? v : b, ys[0]);
  return [Math.abs(sx - x) <= 120 ? sx : Math.round(x / 5) * 5, Math.abs(sy - y) <= 120 ? sy : Math.round(y / 5) * 5];
}
function loftSketchApply(c0, S, ln) {
  if (!loftSketchOK(c0)) return { ok: false, msg: 'Bu eskiz yalnız metal stelajda işləyir' };
  if (!ln) return { ok: false, msg: 'Xətt tanınmadı — düz xətt çəkin' };
  const c = clone(c0), K = loftSk(c), g = c.gen;
  if (ln.o === 'h') {
    const y = Math.round((ln.y - K.st / 2) / 5) * 5, why = loftShelfOK(K, y, -1);   // xətt rəfin ortasından keçir
    if (why) return { ok: false, msg: why };
    g.ys = K.lv.slice(0, -1).concat([y]).sort((p, q) => p - q); g.cols = K.cols;
    return loftDone(c, S, 'Rəf əlavə olundu — yerdən ' + fmt(y) + ' mm');
  }
  // şaquli xətt rəflərin arasındadırsa (bütün hündürlükdə deyil) — ara metal: aşağıdakı rəfin üstündən yuxarıdakının altına
  if (ln.o === 'v' && !(ln.y0 <= Math.max(200, K.lv[0] + 150) && ln.y1 >= K.top - 150)) {
    const x = Math.round(ln.x / 5) * 5;
    if (x < K.a || x > g.W - K.a) return { ok: false, msg: 'Metal stelajın içində olmalıdır' };
    if ([K.a / 2, g.W - K.a / 2].concat(K.cols).some(p => Math.abs(p - x) < K.a + 20)) return { ok: false, msg: 'Dirəyə çox yaxındır — bir az kənarda çəkin' };
    const cell = loftCell(K, x, (ln.y0 + ln.y1) / 2); if (!cell) return { ok: false, msg: 'Burada iki rəf arasında yer yoxdur' };
    g.segs = K.segs.concat([{ t: 'v', x, y0: Math.round(Math.max(ln.y0, cell.y0)), y1: Math.round(Math.min(ln.y1, cell.y1)) }]); g.ys = K.lv.slice(0, -1); g.cols = K.cols;
    return loftDone(c, S, 'Ara metal əlavə olundu — iki rəf arasında, soldan ' + fmt(x) + ' mm');
  }
  if (ln.o === 'd') {
    const [x0, y0] = loftSnap(K, ln.x1, ln.y1), [x1, y1] = loftSnap(K, ln.x2, ln.y2);
    if (Math.hypot(x1 - x0, y1 - y0) < 80) return { ok: false, msg: 'Xətt çox qısadır' };
    if ([x0, x1].some(v => v < -10 || v > g.W + 10) || [y0, y1].some(v => v < -10 || v > g.H + 10)) return { ok: false, msg: 'Xətt stelajdan çıxır' };
    g.segs = K.segs.concat([{ t: 'd', x0, y0, x1, y1 }]); g.ys = K.lv.slice(0, -1); g.cols = K.cols;
    return loftDone(c, S, 'Metal xətt əlavə olundu — ' + fmt(Math.round(Math.hypot(x1 - x0, y1 - y0))) + ' mm');
  }
  // qapalı əyri — dairə / oval: çəkilən ölçüdə, xanaya sığdırılır
  // düzbucaqlı çərçivə (dekor): çəkilən ölçüdə, xanaya sığdırılır
  if (ln.o === 'r') {
    const cell = loftCell(K, (ln.x0 + ln.x1) / 2, (ln.y0 + ln.y1) / 2);
    if (!cell) return { ok: false, msg: 'Çərçivəni rəflər və dirəklər arasındakı boş xanada çəkin' };
    const m = 10, r5 = v => Math.round(v / 5) * 5, x0 = r5(Math.max(ln.x0, cell.x0 + m)), x1 = r5(Math.min(ln.x1, cell.x1 - m)), y0 = r5(Math.max(ln.y0, cell.y0 + m)), y1 = r5(Math.min(ln.y1, cell.y1 - m));
    if (x1 - x0 < 60 || y1 - y0 < 60) return { ok: false, msg: 'Çərçivə çox kiçikdir' };
    g.segs = K.segs.concat([{ t: 'r', x0, y0, x1, y1 }]); g.ys = K.lv.slice(0, -1); g.cols = K.cols;
    return loftDone(c, S, 'Metal çərçivə ' + fmt(x1 - x0) + '×' + fmt(y1 - y0) + ' mm əlavə olundu');
  }
  // tağ (∩): xananın enində (uclar dirəyə yaxındırsa dirəyə yapışır), zirvə yuxarıdakı rəfin altına yaxındırsa ora yapışır
  if (ln.o === 'a') {
    const cell = loftCell(K, (ln.x0 + ln.x1) / 2, Math.min(ln.y1 - 20, (ln.y0 + ln.y1) / 2));
    if (!cell) return { ok: false, msg: 'Tağı rəflər və dirəklər arasındakı boş xanada çəkin' };
    const r5 = v => Math.round(v / 5) * 5, snap = 120;
    let x0 = Math.max(cell.x0, ln.x0), x1 = Math.min(cell.x1, ln.x1), top = Math.min(cell.y1, ln.y1);
    if (x0 - cell.x0 <= snap) x0 = cell.x0; if (cell.x1 - x1 <= snap) x1 = cell.x1; if (cell.y1 - top <= snap) top = cell.y1;
    x0 = r5(x0); x1 = r5(x1); top = r5(top);
    let y = r5(Math.max(cell.y0 + 20, ln.y0));
    if (x1 - x0 < 150) return { ok: false, msg: 'Tağ çox dardır (ən azı 150 mm)' };
    if (top - y < 50) return { ok: false, msg: 'Tağ çox alçaqdır — qövsü daha hündür çəkin' };
    g.segs = K.segs.concat([{ t: 'a', x0, x1, y, h: top - y }]); g.ys = K.lv.slice(0, -1); g.cols = K.cols;
    return loftDone(c, S, 'Tağ ' + fmt(x1 - x0) + ' mm enində, qövsün hündürlüyü ' + fmt(top - y) + ' mm');
  }
  if (ln.o === 'o') {
    const cx0 = (ln.x0 + ln.x1) / 2, cy0 = (ln.y0 + ln.y1) / 2, cell = loftCell(K, cx0, cy0);
    if (!cell) return { ok: false, msg: 'Dairəni rəflər və dirəklər arasındakı boş xanada çəkin' };
    const m = 10; let rx = Math.min((ln.x1 - ln.x0) / 2, (cell.x1 - cell.x0) / 2 - m), ry = Math.min((ln.y1 - ln.y0) / 2, (cell.y1 - cell.y0) / 2 - m);
    if (rx < 40 || ry < 40) return { ok: false, msg: 'Dairə çox kiçikdir' };
    if (!ln.exact && Math.abs(rx - ry) <= Math.max(rx, ry) * 0.12) rx = ry = Math.min(rx, ry);   // əl ilə dairəyə yaxındırsa — düz dairə
    rx = Math.round(rx / 5) * 5; ry = Math.round(ry / 5) * 5;
    const cx = Math.round(Math.max(cell.x0 + rx + m, Math.min(cell.x1 - rx - m, cx0))), cy = Math.round(Math.max(cell.y0 + ry + m, Math.min(cell.y1 - ry - m, cy0)));
    g.segs = K.segs.concat([{ t: 'o', cx, cy, rx, ry }]); g.ys = K.lv.slice(0, -1); g.cols = K.cols;
    return loftDone(c, S, (rx === ry ? 'Dairə Ø' + fmt(2 * rx) : 'Oval ' + fmt(2 * rx) + '×' + fmt(2 * ry)) + ' mm əlavə olundu');
  }
  if (ln.o === 'v') {
    const x = Math.round(ln.x / 5) * 5, why = loftPostOK(K, x, -1);
    if (why) return { ok: false, msg: why };
    if (x <= K.a / 2 || x >= g.W - K.a / 2) return { ok: false, msg: 'Dirək stelajın içində olmalıdır' };
    g.cols = K.cols.concat([x]).sort((p, q) => p - q); g.ys = K.lv.slice(0, -1);
    return loftDone(c, S, 'Ara dirək əlavə olundu — soldan ' + fmt(x) + ' mm');
  }
  return { ok: false, msg: 'Xətt tanınmadı' };
}
// boş xanaya avtomatik dairə / oval (xananın ortasında, kənarlardan 10 mm)
function loftSketchAuto(c0, S, x, y, kind) {
  if (!loftSketchOK(c0)) return { ok: false, msg: 'Bu eskiz yalnız metal stelajda işləyir' };
  const K = loftSk(c0), cell = loftCell(K, x, y); if (!cell) return { ok: false, msg: 'Burada boş xana yoxdur' };
  const w = cell.x1 - cell.x0, h = cell.y1 - cell.y0, r = Math.min(w, h) / 2;
  if (kind === 'arch') return loftSketchApply(c0, S, { o: 'a', x0: cell.x0, x1: cell.x1, y1: cell.y1, y0: cell.y1 - Math.min(w / 2, h * 0.7) });
  if (kind === 'frame') { const ix = Math.max(30, w * 0.12), iy = Math.max(30, h * 0.18); return loftSketchApply(c0, S, { o: 'r', x0: cell.x0 + ix, x1: cell.x1 - ix, y0: cell.y0 + iy, y1: cell.y1 - iy }); }
  return loftSketchApply(c0, S, kind === 'oval' ? { o: 'o', x0: cell.x0, x1: cell.x1, y0: cell.y0, y1: cell.y1, exact: true } : { o: 'o', x0: (cell.x0 + cell.x1) / 2 - r, x1: (cell.x0 + cell.x1) / 2 + r, y0: (cell.y0 + cell.y1) / 2 - r, y1: (cell.y0 + cell.y1) / 2 + r });
}
// toxunulan rəf və ya ara dirək (tol — mm)
function loftSketchHit(c, x, y, tol) {
  if (!loftSketchOK(c)) return null;
  const K = loftSk(c), t = Math.max(tol || 0, 25);
  if (x < -t || x > K.g.W + t) return null;
  let best = null;
  const dSeg = (x0, y0, x1, y1) => { const vx = x1 - x0, vy = y1 - y0, u = Math.max(0, Math.min(1, ((x - x0) * vx + (y - y0) * vy) / (vx * vx + vy * vy || 1))); return Math.hypot(x - x0 - u * vx, y - y0 - u * vy); };
  K.segs.forEach((q, i) => {
    const d = q.t === 'a' ? Math.min(...Array.from({ length: 17 }, (_, k) => { const t0 = Math.PI * k / 16, t1 = Math.PI * (k + 1) / 16, mx = (q.x0 + q.x1) / 2, rx = (q.x1 - q.x0) / 2;
        return dSeg(mx - rx * Math.cos(t0), q.y + q.h * Math.sin(t0), mx - rx * Math.cos(t1), q.y + q.h * Math.sin(t1)); })) : q.t === 'v' ? dSeg(q.x, q.y0, q.x, q.y1) : q.t === 'd' ? dSeg(q.x0, q.y0, q.x1, q.y1) : q.t === 'r' ? Math.min(dSeg(q.x0, q.y0, q.x1, q.y0), dSeg(q.x1, q.y0, q.x1, q.y1), dSeg(q.x1, q.y1, q.x0, q.y1), dSeg(q.x0, q.y1, q.x0, q.y0)) : Math.abs(Math.hypot((x - q.cx) / q.rx, (y - q.cy) / q.ry) - 1) * Math.min(q.rx, q.ry);
    if (d <= Math.max(t, 30) && (!best || d < best.d)) best = { kind: 'seg', i, t: q.t, d: d - 5 };
  });
  K.cols.forEach((cx, i) => { const d = Math.abs(cx - x); if (d <= Math.max(t, K.a) && y >= 0 && y <= K.g.H && (!best || d < best.d)) best = { kind: 'post', i, x: cx, d }; });
  K.lv.forEach((ly, i) => { const d = Math.abs(ly + K.st / 2 - y); if (d <= Math.max(t, K.st) && (!best || d < best.d)) best = { kind: 'shelf', i, y: ly, top: i === K.lv.length - 1, d }; });
  return best;
}
// rəf / dirək: 'del' — sil, 'set' — dəqiq yer (rəf: yerdən mm, dirək: soldan mərkəzə qədər mm)
function loftSketchEdit(c0, S, kind, i, act, v) {
  if (!loftSketchOK(c0)) return { ok: false, msg: 'Bu eskiz yalnız metal stelajda işləyir' };
  const c = clone(c0), K = loftSk(c), g = c.gen;
  if (kind === 'shelf') {
    if (i === K.lv.length - 1) return { ok: false, msg: 'Üst səth stelajın hündürlüyü ilə dəyişir — yuxarıda «Hündürlük»' };
    if (!(i >= 0 && i < K.lv.length - 1)) return { ok: false, msg: 'Rəf tapılmadı' };
    const ys = K.lv.slice(0, -1);
    if (act === 'del') { ys.splice(i, 1); g.ys = ys; g.cols = K.cols; return loftDone(c, S, 'Rəf silindi'); }
    const y = Math.round(num(v)), why = loftShelfOK(K, y, i); if (why) return { ok: false, msg: why };
    ys[i] = y; g.ys = ys.sort((p, q) => p - q); g.cols = K.cols; return loftDone(c, S, 'Rəf yerdən ' + fmt(y) + ' mm');
  }
  if (kind === 'seg' && act === 'set') {
    const q = K.segs[i]; if (!q || q.t !== 'a') return { ok: false, msg: 'Tapılmadı' };
    const top = q.y + q.h, hh = Math.round(num(v)), cell = loftCell(K, (q.x0 + q.x1) / 2, top - 10), lo = cell ? cell.y0 + 20 : 0;
    if (hh < 50) return { ok: false, msg: 'Qövsün hündürlüyü ən azı 50 mm' };
    if (top - hh < lo) return { ok: false, msg: 'Bu xanada ən çox ' + fmt(Math.max(0, top - lo)) + ' mm olar' };
    g.segs = K.segs.map((p2, j) => j === i ? Object.assign({}, p2, { y: top - hh, h: hh }) : p2); g.ys = K.lv.slice(0, -1); g.cols = K.cols;
    return loftDone(c, S, 'Tağın hündürlüyü ' + fmt(hh) + ' mm');
  }
  if (kind === 'seg') { if (!(i >= 0 && i < K.segs.length)) return { ok: false, msg: 'Tapılmadı' }; g.segs = K.segs.filter((q, j) => j !== i); g.ys = K.lv.slice(0, -1); g.cols = K.cols; return loftDone(c, S, 'Silindi'); }
  if (kind === 'post') {
    if (!(i >= 0 && i < K.cols.length)) return { ok: false, msg: 'Dirək tapılmadı' };
    const cols = K.cols.slice();
    if (act === 'del') { cols.splice(i, 1); g.cols = cols; g.ys = K.lv.slice(0, -1); return loftDone(c, S, 'Ara dirək silindi'); }
    const x = Math.round(num(v)), why = loftPostOK(K, x, i); if (why) return { ok: false, msg: why };
    if (x <= K.a / 2 || x >= g.W - K.a / 2) return { ok: false, msg: 'Dirək stelajın içində olmalıdır' };
    cols[i] = x; g.cols = cols.sort((p, q) => p - q); g.ys = K.lv.slice(0, -1); return loftDone(c, S, 'Dirək soldan ' + fmt(x) + ' mm');
  }
  return { ok: false, msg: 'Naməlum' };
}
function sketchOK(c) { return isObj(c) && !isFreeKind(c.kind) && !isCornerKind(c.kind); }
function sketchShelfIn(c, S, si, y, why) {
  const s = c.sections[si], L = 'Bölmə ' + (si + 1);
  if (s.kombi) { why.push(L + ': kombi bölməsi — rəf kombi ayarlarından'); return false; }
  secToManual(c, S, si);
  const b = build(c, S), t = b.t, zb = b.innerBot, zt = b.mainTop;
  if (b.antY !== null && y > zt) { why.push(L + ': antresolun içinə rəf qoyulmur'); return false; }
  const at = Math.round(y - t / 2 - zb);
  if (at < 40 || at + t > zt - zb - 40) { why.push(L + ': rəf alt/üst panelə çox yaxındır'); return false; }
  const sp = resolveItems(s.items, zb, zt, t);
  if (s.items.some((it, i) => it.type === 'shelf' && Math.abs(sp[i][0] - (zb + at)) < 40)) { why.push(L + ': burada rəf artıq var'); return false; }
  s.items.push({ id: uid(), type: 'shelf', from: 'bottom', at });
  sortSecItems(build(c, S), s.items);
  return true;
}
/** Çəkilmiş xətti şkafa tətbiq edir: {ok, cab, msg} — cab yeni (normallaşdırılmış) şkafdır */
function sketchApply(c0, S, ln) {
  if (!sketchOK(c0)) return { ok: false, msg: 'Eskiz yalnız düz şkafda işləyir (künc və sərbəst konstruksiyada yox)' };
  if (!ln || !['h', 'v', 'd'].includes(ln.o)) return { ok: false, msg: 'Xətt tanınmadı — düz xətt çəkin' };
  const c = clone(c0), b = build(c, S), t = b.t, xL = b.secs[0].x0, xR = b.secs[b.secs.length - 1].x1;
  let msg = '';
  const BD = skBoards(b), inner = { x0: xL, x1: xR, y0: b.innerBot, y1: b.innerTop };
  if (ln.o === 'd') {
    // çəp panel: hər uc ən yaxın lövhə üzünə yapışır (80 mm-ə qədər)
    const snap = (x, y) => {
      x = clamp(x, inner.x0, inner.x1); y = clamp(y, inner.y0, inner.y1);
      let best = null;
      BD.forEach(q => { [[clamp(x, q.x0, q.x1), q.y0], [clamp(x, q.x0, q.x1), q.y1], [q.x0, clamp(y, q.y0, q.y1)], [q.x1, clamp(y, q.y0, q.y1)]].forEach(([px, py]) => {
        if (px < inner.x0 - 0.5 || px > inner.x1 + 0.5 || py < inner.y0 - 0.5 || py > inner.y1 + 0.5) return;
        const d = Math.hypot(px - x, py - y); if (d <= 80 && (!best || d < best.d)) best = { d, px, py }; }); });
      return best ? [best.px, best.py] : [x, y];
    };
    const [ax, ay] = snap(ln.x1, ln.y1), [bx2, by2] = snap(ln.x2, ln.y2), len = Math.hypot(bx2 - ax, by2 - ay);
    if (len < 100) return { ok: false, msg: 'Çəp panel çox qısadır' };
    if (Math.abs(by2 - ay) < 0.1 * Math.abs(bx2 - ax) || Math.abs(bx2 - ax) < 0.1 * Math.abs(by2 - ay)) return { ok: false, msg: 'Xətt demək olar düzdür — üfüqi/şaquli çəkin' };
    xpAdd(c, ax, ay, bx2, by2);
    let deg = Math.round(Math.abs(Math.atan2(by2 - ay, bx2 - ax) * 180 / Math.PI)) % 180; if (deg > 90) deg = 180 - deg;
    return { ok: true, cab: normCabinet(c, S), msg: 'Çəp panel: ' + fmt(Math.round(len)) + ' mm, ' + deg + '°' };
  }
  if (ln.o === 'v') {
    if (ln.x <= xL || ln.x >= xR) return { ok: false, msg: 'Xətt şkafın içində deyil' };
    const mid = (ln.y0 + ln.y1) / 2, cov = BD.filter(q => q.x0 <= ln.x + 0.5 && q.x1 >= ln.x - 0.5);
    const below = cov.filter(q => q.y1 <= mid + 0.5), above = cov.filter(q => q.y0 >= mid - 0.5);
    // uc: bitdiyi yerə 120 mm-ə qədər yaxın lövhəyə yapışır, yoxsa ondan sonrakı ilk lövhəyə qədər uzanır
    const lo = below.filter(q => q.y1 <= ln.y0 + 120).reduce((m, q) => !m || q.y1 > m.y1 ? q : m, null), hi = above.filter(q => q.y0 >= ln.y1 - 120).reduce((m, q) => !m || q.y0 < m.y0 ? q : m, null);
    const yb = lo ? lo.y1 : b.innerBot, yt = hi ? hi.y0 : b.innerTop;
    const full = Math.abs(yb - b.innerBot) < 1 && yt >= b.mainTop - 1;
    if (full) {
      if (b.secs.some((sc, i) => i < b.secs.length - 1 && Math.abs(ln.x - (sc.x1 + t / 2)) < 50)) return { ok: false, msg: 'Burada arakəsmə artıq var' };
      if (c.sections.length >= 12) return { ok: false, msg: 'Ən çox 12 bölmə olur' };
      const si = b.secs.findIndex(sc => ln.x > sc.x0 && ln.x < sc.x1);
      if (si < 0) return { ok: false, msg: 'Burada arakəsmə artıq var' };
      const sc = b.secs[si], left = Math.round(ln.x - sc.x0 - t / 2), right = Math.round((sc.w - left - t) * 2) / 2;
      if (left < 100 || right < 100) return { ok: false, msg: 'Bölmə çox dar qalır (100 mm-dən az)' };
      const s0 = c.sections[si], s1 = clone(s0);
      s1.id = uid(); s1.kombi = null;
      (s1.items || []).forEach(it => { it.id = uid(); });
      s0.w = left; s1.w = right;
      c.sections.splice(si + 1, 0, s1);
      // bölünən yerdən keçən əlavə üfüqi panellər də ikiyə bölünür
      if (c.xp) c.xp = c.xp.flatMap(q => q.y1 === q.y2 && Math.min(q.x1, q.x2) < ln.x - t && Math.max(q.x1, q.x2) > ln.x + t ? [Object.assign({}, q, { x1: Math.min(q.x1, q.x2), x2: ln.x - t / 2 }), Object.assign({}, q, { id: uid(), x1: ln.x + t / 2, x2: Math.max(q.x1, q.x2) })] : [q]);
      msg = 'Arakəsmə: ' + fmt(left) + ' + ' + fmt(right) + ' mm';
    } else {
      // yarımçıq arakəsmə: yalnız çəkilən yerə qədər; aradan keçən rəflərdə hissələrə bölünür
      if (yt - yb < 60) return { ok: false, msg: 'Arakəsmə üçün yer azdır' };
      if (BD.some(q => q.y0 < yt - 1 && q.y1 > yb + 1 && q.x0 <= ln.x + 30 && q.x1 >= ln.x - 30 && q.x1 - q.x0 < t * 2)) return { ok: false, msg: 'Burada arakəsmə artıq var' };
      const cuts = cov.filter(q => q.y0 >= yb - 0.5 && q.y1 <= yt + 0.5 && q.x1 - q.x0 > t * 2).sort((m, n) => m.y0 - n.y0);
      let y = yb, nseg = 0;
      cuts.concat([{ y0: yt, y1: yt }]).forEach(q => { if (q.y0 - y >= 60) { xpAdd(c, ln.x, y, ln.x, q.y0); nseg++; } y = Math.max(y, q.y1); });
      if (!nseg) return { ok: false, msg: 'Arakəsmə üçün yer azdır' };
      msg = 'Arakəsmə ' + fmt(Math.round(yt - yb)) + ' mm hündürlükdə' + (nseg > 1 ? ' (' + nseg + ' hissə — rəflərin arasında)' : '');
    }
  } else {
    const span = (Math.min(ln.x1, xR) - Math.max(ln.x0, xL)) / Math.max(1, xR - xL);
    if (span >= 0.7 && b.antY !== null && Math.abs(ln.y - b.antY) < 80) return { ok: false, msg: 'Antresol artıq var — hündürlüyünü ona toxunub dəyişin' };
    if (span >= 0.7 && b.antY === null && c.H >= 1900 && ln.y > c.H - 900 && ln.y < c.H - 200 && c.doors.type !== 'sliding' && c.sections.length > 1) {
      c.antresol = Math.round((c.H - ln.y) / 10) * 10;
      msg = 'Antresol: ' + fmt(c.antresol) + ' mm';
    } else {
      if (ln.y <= b.innerBot + 20 || ln.y >= b.innerTop - 20) return { ok: false, msg: 'Rəf alt/üst panelə çox yaxındır' };
      const mid = (ln.x0 + ln.x1) / 2, cov = BD.filter(q => q.y0 <= ln.y + 0.5 && q.y1 >= ln.y - 0.5);
      const lf = cov.filter(q => q.x1 <= mid + 0.5 && q.x1 <= ln.x0 + 120).reduce((m, q) => !m || q.x1 > m.x1 ? q : m, null), rt = cov.filter(q => q.x0 >= mid - 0.5 && q.x0 >= ln.x1 - 120).reduce((m, q) => !m || q.x0 < m.x0 ? q : m, null);
      if (!lf || !rt) return { ok: false, msg: 'Xətt şkafın içində deyil' };
      // aradan keçən şaquli lövhələrdə hissələrə bölünür; tam bölmə — adi rəf, qalanı əlavə panel
      const cuts = cov.filter(q => q.x0 >= lf.x1 - 0.5 && q.x1 <= rt.x0 + 0.5 && q.y1 - q.y0 > t * 2).sort((m, n) => m.x0 - n.x0);
      const segs = []; let x = lf.x1;
      cuts.concat([{ x0: rt.x0, x1: rt.x0 }]).forEach(q => { if (q.x0 - x >= 60) segs.push([x, q.x0]); x = Math.max(x, q.x1); });
      const why = [], done = [];
      segs.forEach(([a, z]) => {
        const sc = ln.y < b.mainTop - 1 ? b.secs.find(q => Math.abs(q.x0 - a) < 1 && Math.abs(q.x1 - z) < 1) : null;
        if (sc) { if (sketchShelfIn(c, S, sc.i, ln.y, why)) done.push('bölmə ' + (sc.i + 1)); return; }
        if (BD.some(q => q.x0 < z - 1 && q.x1 > a + 1 && Math.abs((q.y0 + q.y1) / 2 - ln.y) < 40 && q.x1 - q.x0 > t * 2)) { why.push('burada rəf artıq var'); return; }
        xpAdd(c, a, ln.y, z, ln.y); done.push(fmt(Math.round(z - a)) + ' mm');
      });
      if (!done.length) return { ok: false, msg: why[0] || 'Rəf qoyulmadı' };
      msg = 'Rəf: ' + done.join(', ') + ' · yerdən ' + fmt(Math.round(ln.y)) + ' mm' + (why.length ? ' · ' + why[0] : '');
    }
  }
  return { ok: true, cab: normCabinet(c, S), msg };
}
/** Bölmənin içində toxunulan yer (y, mm): iki rəf arasındakı boşluq */
function sketchCellAt(b, si, y) {
  const sc = b.secs[si]; if (!sc) return null;
  const zb = b.innerBot, zt = b.mainTop, t = b.t;
  if (b.antY !== null && y > zt) return { ant: true, a: zt, b: b.H };
  let a = zb, c = zt;
  sc.shelves.forEach(sy => { if (sy + t <= y + 0.5) a = Math.max(a, sy + t); else if (sy >= y - 0.5) c = Math.min(c, sy); });
  return { a, b: c, h: c - a };
}
/** Boşluğu doldurmaq: act = drawers | rod | shelves | parts | door | nodoor | empty, n — say, x — toxunulan yer (olmasa bölmənin ortası) */
function sketchCell(c0, S, si, y, act, n, x) {
  if (!sketchOK(c0)) return { ok: false, msg: 'Eskiz yalnız düz şkafda işləyir' };
  let c = clone(c0), s = c.sections[si];
  if (!s) return { ok: false, msg: 'Bölmə tapılmadı' };
  n = clamp(int(n, 1), 1, 12);
  let b = build(c, S);
  const t = b.t, sc0 = b.secs[si];
  x = Number.isFinite(+x) && x !== null && +x >= sc0.x0 - 0.5 && +x <= sc0.x1 + 0.5 ? +x : (sc0.x0 + sc0.x1) / 2;   // nöqtə bölmədən kənardırsa — bölmənin ortası
  const comp = skComp(b, x, y), ant = b.antY !== null && y > b.mainTop;
  if (!comp) return { ok: false, msg: 'Boş yer tapılmadı' };
  const full = !ant && Math.abs(comp.x0 - sc0.x0) < 1 && Math.abs(comp.x1 - sc0.x1) < 1;
  const inComp = q => { const mx = (q.x1 + q.x2) / 2, my = (q.y1 + q.y2) / 2; return mx > comp.x0 + 0.5 && mx < comp.x1 - 0.5 && my > comp.y0 + 0.5 && my < comp.y1 - 0.5; };
  const W = comp.x1 - comp.x0, Hc = comp.y1 - comp.y0;
  if (act === 'parts') {
    const g = (W - n * t) / (n + 1);
    if (g < 80) return { ok: false, msg: n + ' arakəsmə üçün en azdır (' + Math.round(W) + ' mm)' };
    for (let k = 1; k <= n; k++) { const xx = comp.x0 + k * g + (k - 1) * t + t / 2; xpAdd(c, xx, comp.y0, xx, comp.y1); }
    return { ok: true, cab: normCabinet(c, S), msg: n + ' arakəsmə, ' + fmt(Math.round(Hc)) + ' mm hündürlükdə, aralıq ' + fmt(Math.round(g)) + ' mm' };
  }
  if (act === 'door' || act === 'nodoor') {
    // seçilən yerə qapı: bölmənin qapıları zonalara keçir (qalan qapılar yerində qalır)
    if (c.doors.type === 'sliding') return { ok: false, msg: 'Kupe şkafda qapılar bütün hündürlükdədir — petləli qapı üçün yuxarıdan «Petləli» seçin' };
    const DY = b.doorY; let ya = comp.y0 <= b.innerBot + 0.5 ? DY.bot : comp.y0 - t / 2, yb = comp.y1 >= b.innerTop - 0.5 ? DY.top : comp.y1 + t / 2;
    let zx0 = Math.abs(comp.x0 - sc0.x0) < 1 ? undefined : comp.x0 - t / 2, zx1 = Math.abs(comp.x1 - sc0.x1) < 1 ? undefined : comp.x1 + t / 2;
    if (c.doors.type !== 'hinged') { c.sections.forEach(q => { q.dz = []; }); c.doors = { type: 'hinged', count: 0 }; }
    else if (!Array.isArray(s.dz)) doorExplode(c, b, si);   // mövcud qapılar yerində qalır (dəyişiklikləri də)
    let xa = zx0 === undefined ? sc0.xl : zx0, xb = zx1 === undefined ? sc0.xr : zx1;
    // açıq yer: toxunulan nöqtəni örtməyən qonşu qapılar kənara itələnmir — yeni qapı yalnız boş hissəni tutur
    if (act === 'door' && c.doors.type === 'hinged') b.doorsInfo.map(d => doorRect(b, d)).forEach(r => {
      if (!(r.x0 < xb - 1 && r.x1 > xa + 1 && r.y0 < yb - 1 && r.y1 > ya + 1)) return;
      if (x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1) return;   // nöqtə qapının üstündədir — o qapı əvəz olunur
      const opt = [];
      if (x < r.x0) opt.push(['xb', r.x0, (r.x0 - xa) * (yb - ya)]); if (x > r.x1) opt.push(['xa', r.x1, (xb - r.x1) * (yb - ya)]);
      if (y < r.y0) opt.push(['yb', r.y0, (xb - xa) * (r.y0 - ya)]); if (y > r.y1) opt.push(['ya', r.y1, (xb - xa) * (yb - r.y1)]);
      const o = opt.sort((m, q) => q[2] - m[2])[0]; if (!o) return;
      if (o[0] === 'xb') xb = o[1]; else if (o[0] === 'xa') xa = o[1]; else if (o[0] === 'yb') yb = o[1]; else ya = o[1];
    });
    if (xa !== (zx0 === undefined ? sc0.xl : zx0)) zx0 = xa; if (xb !== (zx1 === undefined ? sc0.xr : zx1)) zx1 = xb;
    // bu yerə düşən qapılar (başqa bölmədən uzanan birləşmiş qapı da) götürülür
    let removed = 0;
    c.sections.forEach((q, j) => { if (!Array.isArray(q.dz)) return; const sj = b.secs[j], n0 = q.dz.length;
      q.dz = q.dz.filter(z => !(z.y0 < yb - 1 && z.y1 > ya + 1 && (z.x0 === undefined ? sj.xl : z.x0) < xb - 1 && (z.x1 === undefined ? sj.xr : z.x1) > xa + 1)); removed += n0 - q.dz.length; });
    if (act === 'nodoor') return !removed ? { ok: false, msg: 'Burada qapı yoxdur' } : { ok: true, cab: normCabinet(c, S), msg: 'Qapı götürüldü' };
    const kk = n > 0 ? Math.min(n, 4) : (comp.x1 - comp.x0 <= 600 ? 1 : 2), z = { id: uid(), y0: r05(ya), y1: r05(yb), k: kk };
    if (zx0 !== undefined) z.x0 = r05(zx0); if (zx1 !== undefined) z.x1 = r05(zx1);
    if (yb - ya < 100) return { ok: false, msg: 'Qapı üçün yer azdır' };
    s.dz.push(z);
    const w = ((zx1 === undefined ? sc0.xr : zx1) - (zx0 === undefined ? sc0.xl : zx0)) / kk;
    return { ok: true, cab: normCabinet(c, S), msg: kk + ' qapı: ' + fmt(Math.round(w - DY.gap)) + ' × ' + fmt(Math.round(yb - ya - DY.gap)) + ' mm' };
  }
  if (!full) {
    // antresol və ya yarımçıq arakəsmə ilə bölünmüş xana: rəf əlavə panel kimi
    if (act === 'shelves') {
      const g = (Hc - n * t) / (n + 1);
      if (g < 80) return { ok: false, msg: n + ' rəf üçün yer azdır' };
      for (let k = 1; k <= n; k++) { const yy = comp.y0 + k * g + (k - 1) * t + t / 2; xpAdd(c, comp.x0, yy, comp.x1, yy); }
      return { ok: true, cab: normCabinet(c, S), msg: n + ' rəf, aralıq ' + fmt(Math.round(g)) + ' mm' };
    }
    if (act === 'empty') { const k0 = (c.xp || []).length; c.xp = (c.xp || []).filter(q => !inComp(q)); return { ok: true, cab: normCabinet(c, S), msg: k0 - c.xp.length ? 'Boşaldıldı' : 'Burada əlavə panel yoxdur' }; }
    return { ok: false, msg: ant ? 'Antresolda siyirmə və asılqan olmur — rəf və ya arakəsmə qoyun' : 'Bu hissə yarımçıq arakəsmə ilə bölünüb — siyirmə və asılqan bütün bölmənin enində olur' };
  }
  if (s.kombi) return { ok: false, msg: 'Kombi bölməsi — kombi ayarlarından dəyişin' };
  secToManual(c, S, si); s = c.sections[si];
  b = build(c, S);
  const zb = b.innerBot, zt = b.mainTop, cell = sketchCellAt(b, si, y);
  if (!cell || cell.ant) return { ok: false, msg: 'Boş yer tapılmadı' };
  const A = cell.a, B = cell.b, H = B - A;
  const sp = resolveItems(s.items, zb, zt, t);
  const inCell = (it, i) => it.type !== 'shelf' && (sp[i][0] + sp[i][1]) / 2 > A - 0.5 && (sp[i][0] + sp[i][1]) / 2 < B + 0.5;
  const drop = pred => { s.items = s.items.filter((it, i) => !(inCell(it, i) && pred(it))); };
  let msg;
  if (act === 'empty') { drop(() => true); if (c.xp) c.xp = c.xp.filter(q => !inComp(q)); msg = 'Boşaldıldı'; }
  else if (act === 'drawers') {
    // boşluq kiçikdirsə siyirmələr onu doldurur; böyükdürsə standart hündürlükdə aşağıda, üstünə rəf
    let h = Math.floor(H / n * 2) / 2, shelf = false;
    if (h < 60) return { ok: false, msg: n + ' siyirmə üçün yer azdır (' + Math.round(H) + ' mm)' };
    const std = clamp(num(S.drawerH, 200), 80, 400);
    if (h > Math.max(350, std * 1.6)) { h = std; shelf = H - n * h - t > 150; }
    drop(it => it.type !== 'rod');
    s.items.push({ id: uid(), type: 'drawer', from: 'bottom', at: Math.round(A - zb), count: n, h });
    if (shelf) s.items.push({ id: uid(), type: 'shelf', from: 'bottom', at: Math.round(A + n * h - zb) });
    msg = n + ' siyirmə, hər biri ' + fmt(h) + ' mm' + (shelf ? ', üstündə rəf' : '');
  } else if (act === 'rod') {
    if (H < 400) return { ok: false, msg: 'Asılqan üçün yer azdır (' + Math.round(H) + ' mm)' };
    drop(it => it.type === 'rod');
    s.items.push({ id: uid(), type: 'rod', from: 'top', at: Math.round(zt - (B - 50)) });
    msg = 'Asılqan' + (H < 750 ? ' — altında ' + Math.round(H - 50) + ' mm qalır (qısa paltar üçün)' : '');
  } else if (act === 'shelves') {
    const g = (H - n * t) / (n + 1);
    if (g < 80) return { ok: false, msg: n + ' rəf üçün yer azdır' };
    for (let k = 1; k <= n; k++) s.items.push({ id: uid(), type: 'shelf', from: 'bottom', at: Math.round(A + k * g + (k - 1) * t - zb) });
    msg = n + ' rəf, aralıq ' + fmt(Math.round(g)) + ' mm';
  } else return { ok: false, msg: 'Əməliyyat tanınmadı' };
  sortSecItems(build(c, S), s.items);
  return { ok: true, cab: normCabinet(c, S), msg };
}
/** Basıb saxlayıb sürüşdürmək: arakəsmə sağa-sola, rəf / antresol / əlavə panel yuxarı-aşağı (çəp panel hər tərəfə).
    Həmişə başlanğıc şkafdan (c0) hesablanır; ona bağlı əlavə panellərin ucları və qapı yerləri də onunla gedir. */
function sketchMove(c0, S, key, dx, dy) {
  if (!sketchOK(c0)) return { ok: false, msg: 'Eskiz yalnız düz şkafda işləyir' };
  const c = clone(c0); key = String(key || '');
  { const km = /^ks([ab]):(.+):(\d+)$/.exec(key); if (km) {   // kombi bölməsinin rəfi: 5 mm addımla yuxarı / aşağı
    const si = c.sections.findIndex(x => x.id === km[2]); return si < 0 ? { ok: false, msg: 'Rəf tapılmadı' } : kombiShelf(c, S, si, km[1], +km[3], 'move', Math.round(num(dy) / 5) * 5); } }
  let b = build(c, S), p = b.parts.find(q => q.key === key), m;
  if (!p && /^d?sh:/.test(key)) return { ok: false, msg: 'Rəf tapılmadı' };
  if (!p || !p.box) return { ok: false, msg: 'Detal tapılmadı' };
  if (/^d?sh:/.test(key) && c.sections[p.sec] && c.sections[p.sec].mode !== 'manual') { const map = secToManual(c, S, p.sec); key = map[key] || key; b = build(c, S); p = b.parts.find(q => q.key === key); if (!p) return { ok: false, msg: 'Rəf tapılmadı' }; }
  const t = b.t, bx = Object.assign({}, p.box);
  // ona bağlı lövhələr (ucu bu detalın üzünə dəyən) sərhəd sayılmır — onlar da onunla gedir
  const vert = bx.sx < bx.sy, att = v => vert ? (v.y1 - v.y0 < 2 * t && (Math.abs(v.x0 - (bx.x + bx.sx)) < 1 || Math.abs(v.x1 - bx.x) < 1)) : (v.x1 - v.x0 < 2 * t && (Math.abs(v.y0 - (bx.y + bx.sy)) < 1 || Math.abs(v.y1 - bx.y) < 1));
  const BD = skBoards(b).filter(q => q.key !== key && !(q.xp && att(q)));
  dx = num(dx); dy = num(dy);
  let ddx = 0, ddy = 0, msg = '';
  if ((m = /^a?part:(\d+)$/.exec(key))) {
    const i = +m[1], s0 = c.sections[i], s1 = c.sections[i + 1]; if (!s1) return { ok: false, msg: 'Arakəsmə tapılmadı' };
    const A = b.secs[i], B = b.secs[i + 1];
    let lo = -(A.w - 100), hi = B.w - 100;
    (c.xp || []).forEach(q => { if (q.x1 !== q.x2) return; if (q.x1 > A.x0 && q.x1 < A.x1) lo = Math.max(lo, q.x1 + t / 2 + 50 - A.x1); if (q.x1 > B.x0 && q.x1 < B.x1) hi = Math.min(hi, q.x1 - t / 2 - 50 - B.x0); });
    if (lo > hi) return { ok: false, msg: 'Arakəsmə yerindən tərpənmir' };
    ddx = Math.round(clamp(dx, lo, hi) * 2) / 2;
    s0.w = r05(A.w + ddx); s1.w = r05(B.w - ddx);
    msg = 'Bölmə ' + (i + 1) + ': ' + fmt(s0.w) + ' mm · bölmə ' + (i + 2) + ': ' + fmt(s1.w) + ' mm';
  } else if (/^sh:/.test(key)) {
    const s = c.sections[p.sec], id = key.slice(3), it = s.items.find(q => q.id === id); if (!it) return { ok: false, msg: 'Rəf tapılmadı' };
    const zb = b.innerBot, zt = b.mainTop, sp = resolveItems(s.items, zb, zt, t), i = s.items.indexOf(it), y0 = sp[i][0];
    // qonşu rəf / siyirmə / aksesuarı keçmir (20 mm boşluq qalır)
    let lo = zb, hi = zt - t;
    s.items.forEach((q, j) => { if (j === i || q.type === 'rod') return; const [a2, b2] = sp[j]; if (b2 <= y0 + 0.5) lo = Math.max(lo, b2 + 20); else if (a2 >= y0 + t - 0.5) hi = Math.min(hi, a2 - t - 20); });
    const ny = clamp(y0 + dy, lo, Math.max(lo, hi));
    ddy = Math.round((ny - y0) * 2) / 2;
    Object.assign(it, { from: 'bottom', at: r05(y0 + ddy - zb) });
    sortSecItems(build(c, S), s.items);
    msg = 'Rəf: alt paneldən ' + fmt(it.at) + ' mm';
  } else if ((m = /^xp:(.+)$/.exec(key))) {
    const q = (c.xp || []).find(v => v.id === m[1]); if (!q) return { ok: false, msg: 'Panel tapılmadı' };
    const mx = (q.x1 + q.x2) / 2, my = (q.y1 + q.y2) / 2;
    if (q.x1 === q.x2) {   // yarımçıq arakəsmə: sağa-sola, qonşu lövhələrə 50 mm-dən yaxın getmir
      let L = -Infinity, R = Infinity; BD.forEach(v => { if (v.y0 <= my && v.y1 >= my) { if (v.x1 <= q.x1 - t / 2 + 0.5) L = Math.max(L, v.x1); if (v.x0 >= q.x1 + t / 2 - 0.5) R = Math.min(R, v.x0); } });
      ddx = Math.round(clamp(dx, L + 50 + t / 2 - q.x1, R - 50 - t / 2 - q.x1) * 2) / 2; q.x1 = q.x2 = r05(q.x1 + ddx);
      msg = 'Arakəsmə: soldakı lövhədən ' + fmt(Math.round(q.x1 - t / 2 - L)) + ' mm';
    } else if (q.y1 === q.y2) {   // əlavə rəf: yuxarı-aşağı
      let Bt = -Infinity, Tp = Infinity; BD.forEach(v => { if (v.x0 <= mx && v.x1 >= mx) { if (v.y1 <= q.y1 - t / 2 + 0.5) Bt = Math.max(Bt, v.y1); if (v.y0 >= q.y1 + t / 2 - 0.5) Tp = Math.min(Tp, v.y0); } });
      ddy = Math.round(clamp(dy, Bt + 20 + t / 2 - q.y1, Tp - 20 - t / 2 - q.y1) * 2) / 2; q.y1 = q.y2 = r05(q.y1 + ddy);
      msg = 'Rəf: aşağıdakı lövhədən ' + fmt(Math.round(q.y1 - t / 2 - Bt)) + ' mm';
    } else {   // çəp panel: bütövlükdə, şkafın içində qalır
      const xL = b.secs[0].x0, xR = b.secs[b.secs.length - 1].x1;
      ddx = Math.round(clamp(dx, xL - Math.min(q.x1, q.x2), xR - Math.max(q.x1, q.x2)) * 2) / 2;
      ddy = Math.round(clamp(dy, b.innerBot - Math.min(q.y1, q.y2), b.innerTop - Math.max(q.y1, q.y2)) * 2) / 2;
      q.x1 = r05(q.x1 + ddx); q.x2 = r05(q.x2 + ddx); q.y1 = r05(q.y1 + ddy); q.y2 = r05(q.y2 + ddy);
      msg = 'Çəp panel sürüşdü';
    }
  } else if (/^antb?:/.test(key)) {
    const h0 = c.antresol, h = Math.round(clamp(h0 - dy, 200, c.H - 700));
    ddy = h0 - h; c.antresol = h; msg = 'Antresol: ' + fmt(h) + ' mm';
  } else return { ok: false, msg: 'Bu detal sürüşmür' };
  // bağlı olanlar onunla gedir: əlavə panellərin ucları və qapı yerlərinin sərhədləri
  if (ddx && !/^xp:/.test(key) || (ddx && /^xp:/.test(key) && p.name !== 'Çəp panel')) {
    const f0 = bx.x, f1 = bx.x + bx.sx, cm = bx.x + bx.sx / 2;
    (c.xp || []).forEach(q => { if ('xp:' + q.id === key || q.y1 !== q.y2 || q.y1 < bx.y - 0.5 || q.y1 > bx.y + bx.sy + 0.5) return; ['x1', 'x2'].forEach(k => { if (Math.abs(q[k] - f0) < 1 || Math.abs(q[k] - f1) < 1) q[k] = r05(q[k] + ddx); }); });
    c.sections.forEach(s => (s.dz || []).forEach(z => ['x0', 'x1'].forEach(k => { if (z[k] !== undefined && Math.abs(z[k] - cm) < 1) z[k] = r05(z[k] + ddx); })));
  }
  if (ddy && p.name !== 'Çəp panel') {
    const f0 = /^antb?:/.test(key) ? null : bx.y, f1 = bx.y + bx.sy, cm = bx.y + bx.sy / 2;
    // antresol: yalnız onun alt üzü yerini dəyişir (yuxarıdan ölçülür)
    const faces = /^antb?:/.test(key) ? [bx.y, bx.y + bx.sy] : [f0, f1];
    (c.xp || []).forEach(q => { if ('xp:' + q.id === key || q.x1 !== q.x2) return; if (!/^antb?:/.test(key) && (q.x1 < bx.x - 0.5 || q.x1 > bx.x + bx.sx + 0.5)) return; ['y1', 'y2'].forEach(k => { if (faces.some(f => Math.abs(q[k] - f) < 1)) q[k] = r05(q[k] + ddy); }); });
    c.sections.forEach(s => (s.dz || []).forEach(z => ['y0', 'y1'].forEach(k => { if (Math.abs(z[k] - cm) < 1) z[k] = r05(z[k] + ddy); })));
  }
  return { ok: true, cab: normCabinet(c, S), msg, dx: ddx, dy: ddy, key };
}
/* ---------- Qapılarla iş: xətlə kəsmək, birləşdirmək, götürmək ---------- */
// qapının «yuvası»: qapı + ətrafındakı yarım boşluq (əl ilə dəyişilmiş ölçü nəzərə alınmır — avto ölçü götürülür)
function doorRect(b, d) {
  const g = b.doorY.gap, p = b.parts.find(q => q.key === d.key), w0 = p && p.auto ? p.auto.w : d.w, h0 = p && p.auto ? p.auto.h : d.h;
  const x = d.hinge === 'R' ? d.x - (w0 - d.w) : d.x;
  return { x0: r05(x - g / 2), x1: r05(x + w0 + g / 2), y0: r05(d.y - g / 2), y1: r05(d.y + h0 + g / 2), h: d.hinge, key: d.key, sec: d.sec };
}
// bölmənin qapılarını ayrı-ayrı zonalara çevirir (görünüş dəyişmir); qapı dəyişiklikləri yeni açarlara köçür
function doorExplode(c, b, si) {
  const s = c.sections[si], ds = b.doorsInfo.filter(d => d.sec === si), map = {};
  s.dz = ds.map(d => { const r = doorRect(b, d), id = uid(); map[d.key] = 'door:' + s.id + ':z' + id + ':0'; return { id, x0: r.x0, x1: r.x1, y0: r.y0, y1: r.y1, k: 1, h: r.h }; });
  c.mods = c.mods || {};
  const keep = {}; Object.keys(map).forEach(k => { if (c.mods[k]) keep[map[k]] = c.mods[k]; delete c.mods[k]; });
  Object.assign(c.mods, keep);
  return map;
}
function doorPrep(c0, S) {
  if (!sketchOK(c0)) return { err: 'Eskiz yalnız düz şkafda işləyir' };
  if (c0.doors.type === 'sliding') return { err: 'Kupe qapılar bütün hündürlükdədir — kəsmək və birləşdirmək petləli qapılarda olur' };
  if (c0.doors.type !== 'hinged') return { err: 'Şkafda qapı yoxdur — əvvəlcə boşluğa toxunub qapı qoyun' };
  const c = clone(c0); return { c, b: build(c, S) };
}
const sameR = (z, r) => z.x0 !== undefined && z.x1 !== undefined && Math.abs(z.x0 - r.x0) < 1 && Math.abs(z.x1 - r.x1) < 1 && Math.abs(z.y0 - r.y0) < 1 && Math.abs(z.y1 - r.y1) < 1;
/** Qapının üstündən çəkilən xətt qapını ikiyə bölür: üfüqi — aşağı/yuxarı, şaquli — sol/sağ */
function sketchDoorCut(c0, S, ln) {
  const P0 = doorPrep(c0, S); if (P0.err) return { ok: false, msg: P0.err };
  const { c, b } = P0;
  if (!ln || (ln.o !== 'h' && ln.o !== 'v')) return { ok: false, msg: 'Qapını kəsmək üçün üfüqi və ya şaquli xətt çəkin' };
  const BD = skBoards(b), rs = b.doorsInfo.map(d => doorRect(b, d));
  const hit = rs.filter(r => ln.o === 'h' ? ln.y > r.y0 + 100 && ln.y < r.y1 - 100 && Math.min(ln.x1, r.x1) - Math.max(ln.x0, r.x0) >= 0.5 * (r.x1 - r.x0)
    : ln.x > r.x0 + 100 && ln.x < r.x1 - 100 && Math.min(ln.y1, r.y1) - Math.max(ln.y0, r.y0) >= 0.5 * (r.y1 - r.y0));
  if (!hit.length) return { ok: false, msg: 'Xətt heç bir qapını kəsmir (hər hissə ən azı 100 mm olmalıdır)' };
  const done = [];
  hit.forEach(r => {
    // kəsik yaxındakı rəfin / arakəsmənin ortasına yapışır (50 mm)
    let v = ln.o === 'h' ? ln.y : ln.x;
    BD.forEach(q => { const mid = ln.o === 'h' ? (q.y0 + q.y1) / 2 : (q.x0 + q.x1) / 2, thin = ln.o === 'h' ? q.y1 - q.y0 < 60 : q.x1 - q.x0 < 60;
      const over = ln.o === 'h' ? Math.min(q.x1, r.x1) - Math.max(q.x0, r.x0) > 0 : Math.min(q.y1, r.y1) - Math.max(q.y0, r.y0) > 0;
      if (thin && over && Math.abs(mid - v) < 50 && Math.abs(mid - (ln.o === 'h' ? ln.y : ln.x)) <= Math.abs(v - (ln.o === 'h' ? ln.y : ln.x)) + 50) v = mid; });
    v = r05(v);
    if (v - (ln.o === 'h' ? r.y0 : r.x0) < 100 || (ln.o === 'h' ? r.y1 : r.x1) - v < 100) return;
    const s = c.sections[r.sec];
    if (!s.dz || !s.dz.some(z => sameR(z, r) && z.k === 1)) doorExplode(c, build(c, S), r.sec);
    const i = s.dz.findIndex(z => sameR(z, r)); if (i < 0) return;
    const z = s.dz[i], a = Object.assign({}, z), d = Object.assign({}, z);
    d.id = uid();
    if (ln.o === 'h') { a.y1 = v; d.y0 = v; } else { a.x1 = v; a.h = 'L'; d.x0 = v; d.h = 'R'; }
    s.dz.splice(i, 1, a, d); done.push(r);
  });
  if (!done.length) return { ok: false, msg: 'Kəsik qapının kənarına çox yaxındır (100 mm-dən az qalır)' };
  return { ok: true, cab: normCabinet(c, S), msg: (done.length > 1 ? done.length + ' qapı' : 'Qapı') + ' ' + (ln.o === 'h' ? 'aşağı və yuxarı' : 'sol və sağ') + ' hissəyə bölündü' };
}
/** Seçilən qapıları bir qapı edir — birlikdə düz dördbucaq əmələ gətirməlidirlər */
function sketchDoorMerge(c0, S, keys) {
  const P0 = doorPrep(c0, S); if (P0.err) return { ok: false, msg: P0.err };
  const { c, b } = P0, rs = b.doorsInfo.filter(d => (keys || []).includes(d.key)).map(d => doorRect(b, d));
  if (rs.length < 2) return { ok: false, msg: 'Birləşdirmək üçün ən azı 2 qapı seçin' };
  const U = { x0: Math.min(...rs.map(r => r.x0)), x1: Math.max(...rs.map(r => r.x1)), y0: Math.min(...rs.map(r => r.y0)), y1: Math.max(...rs.map(r => r.y1)) };
  const area = rs.reduce((a, r) => a + (r.x1 - r.x0) * (r.y1 - r.y0), 0), UA = (U.x1 - U.x0) * (U.y1 - U.y0);
  const others = b.doorsInfo.filter(d => !keys.includes(d.key)).map(d => doorRect(b, d)).some(r => r.x0 < U.x1 - 1 && r.x1 > U.x0 + 1 && r.y0 < U.y1 - 1 && r.y1 > U.y0 + 1);
  if (Math.abs(area - UA) > UA * 0.01 || others) return { ok: false, msg: 'Seçilən qapılar yan-yana düz dördbucaq əmələ gətirmir — qonşu qapıları seçin' };
  const secs = [...new Set(rs.map(r => r.sec))];
  secs.forEach(si => doorExplode(c, build(c, S), si));
  secs.forEach(si => { const s = c.sections[si]; s.dz = s.dz.filter(z => !rs.some(r => sameR(z, r))); });
  const host = c.sections[Math.min(...secs)], w = U.x1 - U.x0, h = U.y1 - U.y0;
  host.dz.push({ x0: U.x0, x1: U.x1, y0: U.y0, y1: U.y1, k: 1, h: (U.x0 + U.x1) / 2 < c.W / 2 - 0.01 ? 'L' : 'R' });
  const g = b.doorY.gap;
  return { ok: true, cab: normCabinet(c, S), msg: rs.length + ' qapı bir oldu: ' + fmt(Math.round(w - g)) + ' × ' + fmt(Math.round(h - g)) + ' mm' + (w - g > 600 ? ' — 600 mm-dən enli qapı ağır olur' : '') };
}
/** Seçilən qapıları götürür — həmin yer açıq qalır */
function sketchDoorRemove(c0, S, keys) {
  const P0 = doorPrep(c0, S); if (P0.err) return { ok: false, msg: P0.err };
  const { c, b } = P0, rs = b.doorsInfo.filter(d => (keys || []).includes(d.key)).map(d => doorRect(b, d));
  if (!rs.length) return { ok: false, msg: 'Qapı seçilməyib' };
  [...new Set(rs.map(r => r.sec))].forEach(si => { doorExplode(c, build(c, S), si); const s = c.sections[si]; s.dz = s.dz.filter(z => !rs.some(r => sameR(z, r))); });
  return { ok: true, cab: normCabinet(c, S), msg: rs.length + ' qapı götürüldü — yer açıq qalır' };
}
/** Xəttə toxunanda: rəf (sh:…), arakəsmə (part:i) və ya antresol (ant…) — act: del | rod | at | w | h */
function sketchPart(c0, S, key, act, v) {
  if (!sketchOK(c0)) return { ok: false, msg: 'Eskiz yalnız düz şkafda işləyir' };
  const c = clone(c0);
  key = String(key || '');
  let m = /^a?part:(\d+)$/.exec(key);
  if (m) {
    const i = +m[1], b = build(c, S), s0 = c.sections[i], s1 = c.sections[i + 1];
    if (!s0 || !s1) return { ok: false, msg: 'Arakəsmə tapılmadı' };
    const w0 = b.secs[i].w, w1 = b.secs[i + 1].w;
    if (act === 'del') {
      if (s0.w > 0 || s1.w > 0) s0.w = Math.round((w0 + w1 + b.t) * 2) / 2;
      if (!s0.kombi && s1.kombi) s0.kombi = s1.kombi;
      c.sections.splice(i + 1, 1);
      return { ok: true, cab: normCabinet(c, S), msg: 'Arakəsmə silindi — bölmələr birləşdi (soldakının içi saxlanıldı)' };
    }
    if (act === 'w') {
      const a = Math.round(num(v)), tot = w0 + w1;
      if (!(a >= 100 && tot - a >= 100)) return { ok: false, msg: 'En ' + 100 + '–' + Math.round(tot - 100) + ' mm arası olmalıdır' };
      s0.w = a; s1.w = Math.round((tot - a) * 2) / 2;
      return { ok: true, cab: normCabinet(c, S), msg: 'Bölmə ' + (i + 1) + ': ' + fmt(a) + ' mm · bölmə ' + (i + 2) + ': ' + fmt(s1.w) + ' mm' };
    }
    return { ok: false, msg: 'Əməliyyat tanınmadı' };
  }
  m = /^xp:([\w-]+)$/.exec(key);
  if (m) {
    const q = (c.xp || []).find(v => v.id === m[1]);
    if (!q) return { ok: false, msg: 'Panel tapılmadı' };
    if (act === 'del') { c.xp = c.xp.filter(v => v !== q); if (c.mods) delete c.mods[key]; return { ok: true, cab: normCabinet(c, S), msg: 'Panel silindi' }; }
    return { ok: false, msg: 'Əməliyyat tanınmadı' };
  }
  if (/^(ant|antb):/.test(key) || key === 'antresol') {
    if (act === 'del') { c.antresol = 0; return { ok: true, cab: normCabinet(c, S), msg: 'Antresol silindi' }; }
    if (act === 'h') { const h = Math.round(num(v)); if (!(h >= 200 && h <= c.H - 700)) return { ok: false, msg: 'Antresol 200–' + (c.H - 700) + ' mm arası olmalıdır' }; c.antresol = h; return { ok: true, cab: normCabinet(c, S), msg: 'Antresol: ' + fmt(h) + ' mm' }; }
    return { ok: false, msg: 'Əməliyyat tanınmadı' };
  }
  m = /^(d?sh):([^:]+)(?::(\d+))?$/.exec(key);
  if (!m) return { ok: false, msg: 'Bu detal eskizdə dəyişmir — ona adi qaydada toxunun' };
  let si = c.sections.findIndex(s => s.id === m[2]);
  if (si >= 0) { const map = secToManual(c, S, si); key = map[key] || key; }
  const id = key.slice(3);
  si = c.sections.findIndex(s => s.mode === 'manual' && s.items.some(it => it.id === id && it.type === 'shelf'));
  if (si < 0) return { ok: false, msg: 'Rəf tapılmadı' };
  const s = c.sections[si], it = s.items.find(q => q.id === id), b = build(c, S), zb = b.innerBot, zt = b.mainTop, t = b.t;
  const y0 = resolveItems(s.items, zb, zt, t)[s.items.indexOf(it)][0];
  if (act === 'del') { s.items.splice(s.items.indexOf(it), 1); return { ok: true, cab: normCabinet(c, S), msg: 'Rəf silindi' }; }
  if (act === 'rod') {
    if (y0 < zb + 400) return { ok: false, msg: 'Asılqan üçün aşağıda yer azdır' };
    Object.assign(it, { type: 'rod', from: 'top', at: Math.max(25, Math.round(zt - (y0 + t / 2))) });
    sortSecItems(build(c, S), s.items);
    return { ok: true, cab: normCabinet(c, S), msg: 'Rəf asılqan borusuna çevrildi' };
  }
  if (act === 'at') {
    const a = Math.round(num(v));
    if (!(a >= 0 && a + t <= zt - zb)) return { ok: false, msg: 'Hündürlük 0–' + Math.round(zt - zb - t) + ' mm arası olmalıdır' };
    Object.assign(it, { from: 'bottom', at: a });
    sortSecItems(build(c, S), s.items);
    return { ok: true, cab: normCabinet(c, S), msg: 'Rəf: alt paneldən ' + fmt(a) + ' mm' };
  }
  return { ok: false, msg: 'Əməliyyat tanınmadı' };
}
// ===== Bir neçə detalı birlikdə silmək (Ctrl ilə seçilənlər) =====
// Sərbəst şkaf (şablon): panellər silinir (siyirmənin qutusu kimi «ad:» ilə başlayan detallar da). Bölməli şkaf: rəf, arakəsmə, əlavə panel, antresol.
// Hər silmədən sonra şkaf yenidən qurulur, qalan detallar yerinə görə (açar dəyişə bilər) tapılır.
const PDEL_FAM = k => /^a?part:\d+$/.test(k) ? 'part' : /^xp:/.test(k) ? 'xp' : /^(antb?:|antresol$)/.test(k) ? 'ant' : /^d?sh:/.test(k) ? 'sh' : null;
function partsDelete(c0, S, keys) {
  if (!isObj(c0)) return { ok: false, msg: 'Şkaf yoxdur' };
  keys = [...new Set((Array.isArray(keys) ? keys : []).map(String))];
  if (!keys.length) return { ok: false, msg: 'Detal seçilməyib' };
  let c = clone(c0), n = 0; const skip = [];
  if (isFreeKind(c.kind)) {
    const ids = new Set(keys.filter(k => /^fp:/.test(k)).map(k => k.slice(3))), hit = (c.panels || []).filter(p => ids.has(p.id));
    keys.forEach(k => { if (!/^fp:/.test(k) || !hit.some(p => 'fp:' + p.id === k)) skip.push(k); });
    if (!hit.length) return { ok: false, msg: 'Seçilən detallar silinmir' };
    const names = hit.map(p => p.name + ':'), rest = c.panels.filter(p => !ids.has(p.id) && !names.some(nm => p.name.indexOf(nm) === 0));
    if (!rest.length) return { ok: false, msg: 'Bütün detalları silmək olmaz — şkafın özünü silin' };
    c.panels = rest; n = hit.length; if (c.gen) c.gen.edited = true;
    return { ok: true, cab: normCabinet(c, S), n, skip, msg: n + ' detal silindi' + (skip.length ? ' (' + skip.length + ' detal silinmir)' : '') };
  }
  const b0 = build(c, S), T = [];
  keys.forEach(k => { const f = PDEL_FAM(k), p = b0.parts.find(q => q.key === k); if (!f || !p || !p.box) skip.push(p ? p.name : k); else T.push({ f, p }); });
  if (!T.length) return { ok: false, msg: 'Bu detallar belə silinmir — rəf, arakəsmə, əlavə panel və antresol silinir' };
  // əvvəl rəflər, sonra əlavə panellər, antresol; arakəsmələr sonda — böyük nömrədən kiçiyə: bölmələr birləşəndə soldakıların nömrəsi dəyişmir
  // (bərabər bölünən şkafda arakəsmənin yeri dəyişir, ona görə arakəsmə yerinə görə yox, nömrəsinə görə silinir)
  const ord = { sh: 0, xp: 1, ant: 2, part: 3 }, idx = t => +t.p.key.split(':')[1];
  T.sort((a, q) => ord[a.f] - ord[q.f] || (a.f === 'part' ? (a.p.key[0] === q.p.key[0] ? idx(q) - idx(a) : a.p.key < q.p.key ? -1 : 1) : 0));
  const same = (a, q) => Math.abs(a.x - q.x) < 1.5 && Math.abs(a.y - q.y) < 1.5 && Math.abs(a.sx - q.sx) < 1.5 && Math.abs(a.sy - q.sy) < 1.5;
  let ant = false;
  T.forEach(t => {
    if (t.f === 'ant') { if (ant) { n++; return; } ant = true; }
    const b = build(c, S), q = t.f === 'part' ? b.parts.find(p => p.key === t.p.key) : b.parts.find(p => p.box && PDEL_FAM(p.key || '') === t.f && same(p.box, t.p.box));
    if (!q) { skip.push(t.p.name); return; }
    const r = sketchPart(c, S, q.key, 'del'); if (r && r.ok) { c = r.cab; n++; } else skip.push(t.p.name + (r && r.msg ? ' — ' + r.msg : ''));
  });
  if (!n) return { ok: false, msg: 'Heç bir detal silinmədi' + (skip.length ? ': ' + skip[0] : '') };
  return { ok: true, cab: normCabinet(c, S), n, skip, msg: n + ' detal silindi' + (skip.length ? ' — silinməyənlər: ' + skip.slice(0, 3).join(', ') + (skip.length > 3 ? ' …' : '') : '') };
}
/** Boş eskiz şkafı: yalnız çərçivə, içi boş */
function sketchBlank(S, W, H, D) {
  return normCabinet({ name: 'Eskiz şkaf', W, H, D, depthMode: 'total', doors: { type: 'none', count: 0 }, antresol: 0, sections: [sec({ mode: 'manual', items: [], shelves: 0 })] }, S);
}
// detalı kənarlarından böyüdür/kiçildir: e = {x0, x1, y0, y1, z0, z1} mm (dünya oxları üzrə; qalınlıq oxu dəyişmir)
function extendPart(p, e, W1) {
  if (!p.box || p.slant || !isObj(e)) return false;
  const ax = partAxes(p), bx = p.box, SZ = { x: 'sx', y: 'sy', z: 'sz' };
  let dL = 0, dW = 0;
  const nb = Object.assign({}, bx);
  ['x', 'y', 'z'].forEach(k => {
    if (k === ax.th) return;
    const a = num(e[k + '0']), c = num(e[k + '1']);
    if (!a && !c) return;
    nb[k] -= a; nb[SZ[k]] += a + c;
    if (k === ax.uAx) dL += a + c; else dW += a + c;
  });
  if (!dL && !dW) return false;
  if (['x', 'y', 'z'].some(k => k !== ax.th && nb[SZ[k]] < 10) || p.L + dL < 20 || p.Wd + dW < 20) { if (W1) W1(p.name + ': kənar dəyişikliyi detalı çox kiçildir — nəzərə alınmadı'); return false; }
  Object.assign(bx, nb);
  p.L = r05(p.L + dL); p.Wd = r05(p.Wd + dW); p.sizeMod = true; p.ext = Object.assign({}, e);
  return true;
}
function partAxes(p) {
  const bx = p.box, dims = { x: bx.sx, y: bx.sy, z: bx.sz };
  const th = ['x', 'y', 'z'].reduce((a, k) => dims[k] < dims[a] ? k : a, 'z');
  const rest = ['x', 'y', 'z'].filter(k => k !== th);
  const uAx = Math.abs(dims[rest[0]] - p.L) <= Math.abs(dims[rest[1]] - p.L) ? rest[0] : rest[1];
  const vAx = rest.find(k => k !== uAx);
  const uLabel = { x: 'soldan', y: 'aşağıdan', z: 'arxadan' }[uAx], vLabel = { z: 'öndən', x: 'soldan', y: 'yuxarıdan' }[vAx];
  const v0 = { z: 'ön', x: 'sol', y: 'üst' }[vAx], u0 = { x: 'sol', y: 'alt', z: 'arxa' }[uAx];
  return { th, uAx, vAx, uLabel, vLabel, v0, u0 };
}
function slideName(k) { return (k[0] === 'A' ? 'Gizli rels (altdan) ' : k[0] === 'Y' ? 'Şarikli rels (yandan) ' : 'Siyirmə relsi ') + k.replace(/^[AY]/, '') + ' mm'; }

// ===== Yığım təlimatı: detallar addımlara bölünür, hər detalın harada durduğu sözlə yazılır =====
// Mətn həndəsədən çıxarılır (adlardan yox) — məs. üst panel yanların üstündədirsə "ÜSTÜNƏ", arasındadırsa "ARASINA"
const ASM_STEPS = [
  { id: 'metal', title: 'Metal karkas', dir: [0, 0, 0] },
  { id: 'base', title: 'Alt hissə: sokol və alt panel', dir: [0, 0, 0] },
  { id: 'sides', title: 'Yan panellər', dir: [1, 0, 0] },
  { id: 'top', title: 'Üst hissə', dir: [0, 1, 0] },
  { id: 'parts', title: 'Arakəsmələr', dir: [0, 0, 1] },
  { id: 'antresol', title: 'Antresol', dir: [0, 1, 0] },
  { id: 'inside', title: 'Rəflər, asılqan, aksesuarlar', dir: [0, 0, 1] },
  { id: 'drawers', title: 'Siyirmələr', dir: [0, 0, 1] },
  { id: 'back', title: 'Arxa divar', dir: [0, 0, -1] },
  { id: 'doors', title: 'Qapılar', dir: [0, 0, 1] },
];
function asmStepOf(p) {
  const n = p.name || '';
  if (p.group === 'door' || /qapı|qapağı/i.test(n)) return 'doors';
  if (p.group === 'drawer' || /^Siyirmə (dibi|yanı|ön|arxa|fasadı)/.test(n)) return 'drawers';
  if (p.group === 'metal') return /Asılqan/.test(n) ? 'inside' : 'metal';
  if (/Arxa|arxası|arxa paneli/.test(n)) return 'back';
  if (/Antresol|Aşağı korpusun üstü|\(aşağı korpus\)|\(antresol\)/.test(n)) return 'antresol';
  if (/Sokol|sokolu/.test(n)) return 'base';
  if (/Arakəsmə|Bağlayıcı/.test(n)) return 'parts';
  if (/Rəf|rəfi|Siyirmə dayaq|Asılqan/.test(n)) return 'inside';
  if (/^Alt|altı/.test(n)) return 'base';
  if (/^Üst|üstü|Masa üstü|İş masası|Piştaxta|səth/.test(n)) return 'top';
  if (/[Yy]an|[Dd]ayaq|Künc/.test(n)) return 'sides';
  return 'inside';
}
function assemblyPlan(b, S) {
  const parts = (b.parts || []).filter(p => p.box && !p.leg);
  const st = {}; parts.forEach(p => { (st[asmStepOf(p)] = st[asmStepOf(p)] || []).push(p); });
  const t = b.t || 18, R = v => Math.round(v * 2) / 2;
  const isVert = p => p.box.sy > p.box.sx && p.box.sy > Math.min(p.box.sz, 60) && p.box.sy > 3 * t;
  const sides = (st.sides || []).filter(isVert), verts = sides.concat((st.antresol || []).filter(p => isVert(p) && /yan/i.test(p.name)));
  const sTop = sides.length ? Math.max(...sides.map(q => q.box.y + q.box.sy)) : null, sBot = sides.length ? Math.min(...sides.map(q => q.box.y)) : null;
  // üfüqi detalın yanlara münasibəti: yalnız hündürlükcə ona toxunan yanlar (antresol qutusunun öz yanları var)
  const rel = p => {
    const bx = p.box;
    if (b.isCorner || !verts.length || isVert(p) || bx.sy > bx.sx || bx.sy > 3 * t) return null;   // künc şkafda detallar bucaq altındadır — söz yox, şəkil kifayət
    const near = verts.filter(q => q.box.y - 0.6 <= bx.y + bx.sy && q.box.y + q.box.sy + 0.6 >= bx.y);
    if (!near.length) return null;
    const ov = near.filter(q => q.box.x < bx.x + bx.sx - 0.5 && q.box.x + q.box.sx > bx.x + 0.5);
    if (ov.length) {
      if (bx.y >= Math.min(...ov.map(q => q.box.y + q.box.sy)) - 0.5) return { k: 'on', s: 'yanların ÜSTÜNƏ qoyulur (tam en ' + R(bx.sx) + ' mm, yanları örtür)' };
      if (bx.y + bx.sy <= Math.max(...ov.map(q => q.box.y)) + 0.5) return { k: 'under', s: 'yanlar onun ÜSTÜNDƏ dayanır (tam en ' + R(bx.sx) + ' mm)' };
      return null;
    }
    return { k: 'between', s: 'yanların ARASINA girir (' + R(bx.sx) + ' mm)' };
  };
  const yTxt = p => { const y = p.box.y + p.box.sy; return 'üst üzü yerdən ' + R(y) + ' mm'; };
  const steps = [];
  ASM_STEPS.forEach(D => {
    const ps = st[D.id] || [];
    const extra = [];
    if (D.id === 'inside') {
      (b.rods || []).forEach(r => extra.push({ kind: 'rod', box: { x: r.x0, y: r.y - 12, z: r.z - 12, sx: r.x1 - r.x0, sy: 24, sz: 24 }, s: 'Asılqan borusu ' + R(r.x1 - r.x0 - 4) + ' mm — yerdən ' + R(r.y) + ' mm, 2 tutucu ilə' }));
      (b.secs || []).forEach(sc => (sc.accs || []).forEach(a => { const A = ACC[a.kind]; extra.push({ kind: 'acc', box: { x: a.x0 + 10, y: a.y0, z: a.z0 + 20, sx: a.x1 - a.x0 - 20, sy: a.y1 - a.y0, sz: a.d - 40 }, s: A.name + (a.n > 1 ? ' × ' + a.n : '') + ' — bölmə ' + (sc.i + 1) + ', yerdən ' + R(a.y0) + '–' + R(a.y1) + ' mm' }); }));
    }
    if (D.id === 'doors') (b.kupe || []).forEach((k, j) => extra.push({ kind: 'kupe', box: { x: k.x, y: k.y, z: b.D - 40, sx: k.w, sy: k.h, sz: 20 }, s: 'Kupe qapı ' + (j + 1) + ': ' + R(k.w) + ' × ' + R(k.h) + ' mm — ' + (k.track ? 'ön' : 'arxa') + ' relsə' }));
    if (!ps.length && !extra.length) return;
    const notes = [];
    if (D.id === 'base') {
      if (b.pt === 'metal' && b.P > 0) { const mb = b.parts.filter(p => p.metal && /^mb:/.test(p.key || '')); notes.push('Metal karkas (' + metalName(b.cab.plinth.prof) + ', ' + ((LEG_FIN[b.cab.plinth.fin] || {}).name || '').toLowerCase() + '): ' + mb.filter(p => p.metal.axis === 'y').length + ' ayaq, ' + mb.filter(p => p.metal.axis !== 'y').length + ' tir, hündürlük ' + R(b.P) + ' mm — əvvəl karkası qaynaqla yığın, sonra korpusu üstünə qoyub altdan şurupla bərkidin'); }
      if (b.pt === 'legs' && (b.legs || []).length) notes.push('Ayaqlar: ' + b.legs.length + ' ədəd, hündürlük ' + R(b.legs[0].h) + ' mm — alt panelin altına bərkidilir');
      const sk = ps.find(p => /^Sokol/.test(p.name) && !/dayağı/.test(p.name)), fr = sides.length ? Math.max(...sides.map(q => q.box.z + q.box.sz)) : null;
      if (sk && fr !== null && !b.isCorner) { const g = R(fr - sk.box.z - sk.box.sz); notes.push(g > 0.5 ? 'Sokol yanların ön kənarından ' + g + ' mm içəridə' : 'Sokol yanların ön kənarı ilə bir xətdə'); }
    }
    if (D.id === 'sides' && sides.length) {
      const bot = (st.base || []).filter(p => /^Alt|altı/.test(p.name) && !isVert(p));
      const r0 = bot.length ? rel(bot[0]) : null;
      notes.push('Yanlar ' + (sBot < 1 ? 'yerdən başlayır' : 'yerdən ' + R(sBot) + ' mm-dən başlayır') + (r0 && r0.k === 'between' ? ' — alt panel onların ARASINDADIR' : r0 && r0.k === 'under' ? ' — alt panelin ÜSTÜNDƏ dayanır' : ''));
    }
    if (D.id === 'back') { const m = mountOf(b.cab, S); notes.push(m === 'groove' ? 'Arxa divar yanlardakı KANALA girir — korpusu yığarkən qoyulur' : m === 'confirmat' ? 'Arxa divar LDSP-dir — konfirmatla bərkidilir' : 'Arxa divar arxadan üstə qoyulub mismarlanır' + (b.hw && b.hw.backScrews ? ' (' + b.hw.backScrews + ' mismar)' : '')); }
    if (D.id === 'antresol' && b.cab) notes.push(b.antBox ? 'Antresol AYRICA QUTUDUR — aşağı korpusun üstünə qoyulur və bir-birinə bərkidilir' : 'Antresol ümumi yanlara bərkidilir (ayrıca qutu deyil)');
    // eyni ölçülü detallar birləşir
    const groups = [];
    ps.forEach(p => {
      const key = p.name + '|' + R(p.L) + '|' + R(p.Wd);
      let g = groups.find(x => x.key === key);
      if (!g) { g = { key, name: p.name, L: R(p.L), W: R(p.Wd), qty: 0, keys: [], parts: [] }; groups.push(g); }
      g.qty++; g.keys.push(p.key); g.parts.push(p);
    });
    groups.forEach(g => {
      const p = g.parts[0], r = /^(base|top|antresol|inside)$/.test(D.id) ? rel(p) : null, bits = [];
      if (r) bits.push(r.s);
      if (!isVert(p) && (D.id === 'inside' || D.id === 'antresol' || D.id === 'parts') && g.qty === 1) bits.push(yTxt(p));
      if (!isVert(p) && D.id === 'inside' && g.qty > 1) bits.push('yerdən: ' + g.parts.map(q => R(q.box.y + q.box.sy)).sort((a, c) => a - c).join(', ') + ' mm');
      if (isVert(p) && D.id === 'parts' && !b.isCorner) bits.push('soldan ' + g.parts.map(q => R(q.box.x)).sort((a, c) => a - c).join(', ') + ' mm');
      if (D.id === 'doors' && p.hinges) bits.push('petlə ' + p.hinges.n + ' əd. — altdan ' + p.hinges.pos.map(R).join(', ') + ' mm');
      g.text = bits.join('; ');
    });
    steps.push({ id: D.id, title: D.title, dir: D.dir, groups, extra, notes });
  });
  // Əsas qeydlər: ustanın səhv salmaması üçün ən vacib 3-4 cümlə
  const key = [];
  const topP = (st.top || []).find(p => !isVert(p)), botP = (st.base || []).find(p => /^Alt|altı/.test(p.name) && !isVert(p));
  const tr = topP ? rel(topP) : null;
  if (topP && tr) key.push((/planka/i.test(topP.name) ? 'Üstdə tam panel yoxdur — ' + topP.name.toLowerCase() + ' (ön və arxa)' : topP.name) + ': ' + (tr.k === 'on' ? 'yanların ÜSTÜNDƏ' : tr.k === 'between' ? 'yanların ARASINDA' : tr.s));
  if (botP) { const r = rel(botP); if (r) key.push(botP.name + ': ' + (r.k === 'under' ? 'yanların ALTINDA (yanlar onun üstündə)' : r.k === 'between' ? 'yanların ARASINDA' : r.s)); }
  if ((st.antresol || []).length) { const ap = st.antresol.find(p => !isVert(p)); key.push((b.antBox ? 'Antresol: ayrıca qutu' : 'Antresol: ümumi yanlarda') + (ap ? ', rəfin üst üzü yerdən ' + R(ap.box.y + ap.box.sy) + ' mm' : '')); }
  (b.kombi || []).forEach(k => key.push('Kombi: bölmə ' + (k.sec + 1) + ' — arxa divar yoxdur' + (k.flue === 'top' ? ', üst paneldə Ø' + fmt(k.fd) + ' deşik (tüstü borusu)' : '') + (k.vent === 'grille' ? ', qapıda havalandırma barmaqlığı' : '')));
  if (sides.length) key.push('Yan panel: ' + R(sides[0].L) + ' mm' + (tr && tr.k === 'on' && sTop !== null && Math.abs(sTop - topP.box.y) < 0.6 ? ' (üst panelin qalınlığı qədər qısa — üst panel üstə gəlir)' : ''));
  return { steps, key, W: b.Wtot || b.W, H: b.Htot || b.H, D: b.D };
}




// ERP kəsim hesabatı (hesabat.php formatı): laminant (LDSP, DVP) və MDF ayrı; en/uzunluq — kəsim ölçüsü, band — hansı kənar kromkalıdır
function erpHesabat(project, S) {
  const cut = cutList(project, S, false), out = { items: { laminant: [], mdf: [] }, board: {}, parts: { laminant: 0, mdf: 0 } }, cnt = { laminant: {}, mdf: {} };
  const et = e => { const m = {}; e.forEach((v, i) => { if (v > 0) { const k = String(v).replace('.', ','); m[k] = (m[k] || '') + (i < 2 ? 'U' : 'Q'); } }); return Object.keys(m).map(k => k + 'mm ' + m[k].replace(/UU/, '2U').replace(/QQ/, '2Q')).join(', '); };
  cut.groups.forEach(g => {
    const type = isMdf(g.mat) ? 'mdf' : 'laminant';
    g.rows.forEach(r => {
      const e = rowEdges(r), ops = r.ops ? opsText(r.ops) : '', ek = et(e), rd = v => Math.ceil(v - 0.5);   // .5 aşağı yuvarlanır — detal ölçüdən böyük kəsilməsin
      const q = [r.name, ek ? 'kromka ' + ek : '', ops].filter(Boolean).join(' · ').slice(0, 200);
      out.items[type].push({ mad: g.mat.name, en: rd(r.cW), uz: rd(r.cL), mq: r.qty, q, b: { u1: e[0] > 0, u2: e[1] > 0, q1: e[2] > 0, q2: e[3] > 0 } });
      out.parts[type] += r.qty;
      cnt[type][g.mat.id] = (cnt[type][g.mat.id] || 0) + r.qty;
    });
    if (!out.board[type] || (cnt[type][g.mat.id] || 0) >= out.board[type][2]) out.board[type] = [Math.round(Math.max(g.mat.L, g.mat.W)), Math.round(Math.min(g.mat.L, g.mat.W)), cnt[type][g.mat.id] || 0];
  });
  Object.keys(out.board).forEach(k => { out.board[k] = out.board[k].slice(0, 2); });
  return out;
}
const hasThickBack = (c, S, fpId) => { if (!Array.isArray(c.panels)) return false; const c2 = Object.assign({}, c); delete c2.backIn; const o = backInsetFree(c2, S, matById(S, c.body), matById(S, c.facade), matById(S, c.back)); return o.some((p, i) => p !== c.panels[i] && /arxa/i.test(p.note || '') && (!fpId || p.id === fpId)); };   // laminat arxa içəri sala bilinərmi
const api = { partsDelete, normFreePanel, genSync, regenKeep, FREE_ADD, freeOpening, freeSnapRect, freeRectAdd, freeGroups, freeGroupResize, tvGroupParam, BED_SIDE, BED_TY, BED_MT, BED_FO, BED_HB, BED_HBW, BED_DEF, BED_V, BED_TPL, BED_KIND, bedNorm, bedGeo, bedDeco, SHOP_COL, SHOP_CNT, SHOP_CPOS, SHOP_ISL, SHOP_DEF, SHOP_V, SHOP_TPL, SHOP_KIND, shopNorm, shopGeo, shopDeco, WIC_SHP, WIC_COL, WIC_DR, WIC_ISL, WIC_DEF, WIC_V, WIC_TPL, WIC_KIND, wicNorm, wicGeo, wicDeco, LAU_LAY, LAU_POS, LAU_BK, LAU_UP, LAU_TALL, LAU_TK, LAU_TDO, LAU_DRY, LAU_SW, LAU_CO, PEN_DRN, LAU_DEF, LAU_V, LAU_TPL, LAU_KIND, lauNorm, lauGeo, lauDeco, GZ_TYPES, GZ_SIDE, GZ_IN_MIN, GZ_WIN_F, normGlaze, glazeOf, logicIssues, hasThickBack, cutOvKey, EMBA_DECORS, DECOR_CATS, ALL_DECORS, decorById, TPL_LOOK, tplLook, FAB_TYPES, FAB_COLORS, FAB_BY, SOFT_K, fabPrice, shopExtraRows, drawerBoxOwner, HALL_TPL, HALL_V, HALL_K, HALL_IN, WR_KINDS, KUPE_INS, KUPE_FILL, KUPE_MT, kupeSegs, KUPE_KINDS, tplDecors, HALL_BACK, HALL_BENCH, HALL_COL, HALL_KIND, VAN_V, VAN_TPL, VAN_KIND, TRU_V, TRU_TPL, TRU_KIND, TRU_DEF, TRU_MT, TRU_PED, TRU_PK, TRU_MIR, TRU_MM, TRU_SUP, TRU_TC, TRU_TK, truNorm, truGeo, truMirrors, truDeco, VAN_DEF, VAN_STONE, VAN_TOP, VAN_BT, VAN_BS, VAN_BC, VAN_MT, VAN_FR, VAN_SH, VAN_SD, VAN_MIR, VAN_FC, vanNorm, vanGeo, vanBasins, vanDeco, hallCol, hallInfo, hallDeco, hallKeys, kitOpenSides, KTAC_TYPES, kitchenStrips, normKtac, normKlight, doorCheck, doorGroups, doorHingeN, DOOR_KIT, BTOP_KEEP, isFrontPart, cabWhere, FAC_GROUPS, facGroupOf, setDoorColor, CNC_LINES, CNC_STEP, cncStepOf, GLASS_TYPES, GLASS_NAME, PROF_COLORS, PROF_W, LOCK_TYPES, LOCK_BY, FAC_COLORS, kitMount, WT_TYPES, WT_PROPS, wtPrice, kitCollide, kitCollideFix, HW_ITEMS, HW_BRANDS, hwItem, kitIdeal, kitRules, kitchenVariants, kitFixed, KBASE_ROLES, kitRoleOf, kitModOpts, kitModNoOven, kitchenModRebuild, KMOD_ROLES, kitModGaps, kitModGrow, kitQuickInfo, kitQuick, KQ_ACC, kitchenPlinth, kitchenExt, worktopPlan, computePlanLayout, KAPP, KAPP_COL, KIT_WT, LOFT_SHAPE, loftShape, loftSketchAuto, loftCell, loftCellAt: (c, x, y) => loftSketchOK(c) ? loftCell(loftSk(c), x, y) : null, KIT_DEF, KIT_OVEN_Y, KIT_MW_Y, KIT_MW_UP, normKitchen, kitchenRoom, kitchenPlan, kitchenApply, loftSketchOK, loftSketchBlank, loftSketchApply, loftSketchHit, loftSketchEdit, freeFrontOff, sketchMove, doorRect, sketchDoorCut, sketchDoorMerge, sketchDoorRemove, skComp, skBoards, extendPart, secToManual, sortSecItems, sketchLine, sketchApply, sketchCell, sketchCellAt, sketchPart, sketchBlank, erpHesabat, KOMBI_DEF, normKombi, kombiRange, kombiShelf, kombiTopClr, SHELF_KINDS, planFreeSegs, shelfFit, planShelfPlan, planShelfFill, ASM_STEPS, assemblyPlan, asmStepOf, ACC, SEC_PRESETS, secPreset, cabCombos, drawerZone, HINGE_ZONE, PLAN_OBJ, PLAN_NAMES, normPlan, planGeom, planClose, planFromPoints, polyHit, MDF_FACADES, FAC_NAME, loftY0, loftLevels, loftCabDepth, DESK_KIND, DESK_METAL, DESK_SIDED, deskKnee, metalNest, LOFT_FIXED, LOFT_KIND, loftNodes, loftBrace, loftPoint, loftBrace2, loftFrame, METAL_WALLS, metalWall, metalKg, LDSP_DECORS, ensureDecor, PRESET_GROUPS, TVM_DEF, tvMediaZones, tvMediaLed, TVS_DEF, tvSymZones, tvSymLed, slatSpan, TVD_STY, TVD_OPEN, tvDoorKeys, SLAT_DEF, SLAT_PROF, slatLayout, BRACE_PAT, braceBars, metalName, METAL, METAL_BY, metalPrice, KSTD, kitchenOf, dxfExport, dxfXf, liveSafeSettings, partGeom, GEN, genPanels, legHalf, legSil, LEGS, LEG_BY, LEG_FIN, FREE_SHAPES, FREE_ORIENT, isFreeKind, fpanel, freeOutline, freeXf, JOINS, joinOf, mountOf, EDGE_TH, edgePrice, ePK, STD_KEYS, pickStd, resolveItems, isCornerKind, computeLayout, HANDLES, HANDLE_TYPES, HANDLE_BY, FINISHES, FIN_BY, handlePrice, normHandle, CNC, cncPaths, slideName, opsText, partAxes, partOutline, cornerName, RAILS, STATUSES, DEFAULTS, PRESETS, uid, clone, num, int, clamp, r05, fmt, normSettings, normProject, normCabinet, newCabinet, sec,
  build, cutList, edgeCode, rowEdges, packMaterial, nestAll, costing, frontPrims, sheetPrims, sampleProject, matById, CAT };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Engine = api;
})(typeof window !== 'undefined' ? window : globalThis);
