// CNC DXF: çevrilmiş detal güzgü əksi deyil, list rejimi kəsim xəritəsini (qalıqlar daxil) eynilə çəkir; canlı göstərişdə qiymət getmir
const E = require('../www/js/engine.js');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('■ dxf:', m); } };
const near = (a, b) => Math.abs(a - b) < 1e-6;

/* 1) çevrilmə: çevrilmiş şəkil = çevrilməmiş şəklin 90° fırlanması (güzgü yox) */
{
  const L = 600, W = 400, n = E.dxfXf(L, W, false), r = E.dxfXf(L, W, true);
  for (const [u, v] of [[50, 37], [0, 0], [600, 400], [123, 321], [599, 1]]) {
    const a = n(u, v), b = r(u, v), ccw = [W - a[1], a[0]];   // qutunun içində saat əqrəbinin əksinə 90°
    ok(near(b[0], ccw[0]) && near(b[1], ccw[1]), `çevrilmiş nöqtə (${u},${v}) fırlanma deyil: ${b} ≠ ${ccw}`);
    ok(b[0] >= 0 && b[0] <= W && b[1] >= 0 && b[1] <= L, `çevrilmiş nöqtə qutudan çıxır: ${b}`);
  }
  // üz eynidir: hər iki çevrilmənin determinantı eyni işarəlidir
  const det = f => { const o = f(0, 0), x = f(1, 0), y = f(0, 1); return (x[0] - o[0]) * (y[1] - o[1]) - (x[1] - o[1]) * (y[0] - o[0]); };
  ok(Math.sign(det(n)) === Math.sign(det(r)), 'çevrilmiş detal başqa üzdən çəkilir (güzgü)');
}

/* DXF oxuyucu: varlıqlar (0/8/kod-dəyər) */
function ents(dxf) {
  const t = dxf.split('\r\n'), out = []; let cur = null, inE = false;
  for (let i = 0; i + 1 < t.length; i += 2) {
    const k = t[i].trim(), v = t[i + 1];
    if (k === '2' && v === 'ENTITIES') { inE = true; continue; }
    if (!inE) continue;
    if (k === '0') { if (v === 'ENDSEC') break; cur = { type: v }; out.push(cur); continue; }
    if (cur) cur[k] = isNaN(+v) ? v : +v;
  }
  return out;
}
const S = E.normSettings({}), p = E.sampleProject(S), cut = E.cutList(p, S);
const g = cut.groups[0], M = g.mat, row = g.rows.find(r => r.cL !== r.cW && r.cL <= 900 && r.cW <= 500) || g.rows[0];

/* 2) xəritə verilməyəndə köhnə kimi: mühərrikin düzülüşü */
{
  const d = E.dxfExport(p, S, 'sheets'), es = ents(d), N = E.nestAll(cut, S);
  const sheets = N.reduce((a, n) => a + n.sheets.length, 0);
  ok(es.filter(e => e.type === 'LINE' && e[8] === 'SHEET').length === sheets * 4, 'mühərrik rejimində list sayı uyğun deyil');
  ok(/EOF$/.test(d), 'DXF tam deyil');
}

/* 3) xəritə verilir: qalıq lövhəsi öz ölçüsü ilə, detal xəritədəki yerində (y çevrilir), çevrilmiş detal fırlanmış */
{
  const QL = 1200, QW = 1000, x = 40, y = 30;
  const lay = [{ matId: M.id, boards: [
    { L: QL, W: QW, q: true, name: 'Qalıq Q-0007', pieces: [{ n: row.no, x, y, r: 1 }] },
    { L: M.L, W: M.W, name: 'List 1', pieces: [{ n: row.no, x: 10, y: 10, r: 0 }] } ] }];
  const es = ents(E.dxfExport(p, S, 'sheets', { lay }));
  const sh = es.filter(e => e.type === 'LINE' && e[8] === 'SHEET');
  const restN = E.nestAll(cut, S).slice(1).reduce((a, n) => a + n.sheets.length, 0);
  ok(sh.length === 8 + restN * 4, 'xəritədəki 2 lövhə + qalan materialların listləri çəkilməyib: ' + sh.length / 4);
  const xs = sh.slice(0, 4).flatMap(e => [e[10], e[11]]), ys = sh.slice(0, 4).flatMap(e => [e[20], e[21]]);
  ok(Math.max(...xs) - Math.min(...xs) === QL && Math.max(...ys) - Math.min(...ys) === QW, 'qalıq lövhəsinin ölçüsü səhvdir');
  ok(es.some(e => e.type === 'TEXT' && String(e[1]).includes('Q-0007')), 'qalığın adı yazılmayıb');
  ok(es.some(e => e.type === 'TEXT' && /1 list \+ 1 qal(ı|\\U\+0131)q/.test(String(e[1]))), 'başlıqda list və qalıq sayı yoxdur');
  // birinci lövhədəki çevrilmiş detalın CUT konturu: en = cW, hündürlük = cL; xəritədə yuxarıdan y → DXF-də aşağıdan QW - y - cL
  const cutL = es.filter(e => e.type === 'LINE' && e[8] === 'CUT' && Math.max(e[10], e[11]) <= QL && Math.max(e[20], e[21]) <= QW && Math.min(e[20], e[21]) >= 0);
  const cx = cutL.flatMap(e => [e[10], e[11]]), cy = cutL.flatMap(e => [e[20], e[21]]);
  ok(cutL.length > 0, 'çevrilmiş detal çəkilməyib');
  ok(near(Math.min(...cx), x) && near(Math.max(...cx), x + row.cW), 'çevrilmiş detalın eni / yeri səhvdir');
  ok(near(Math.min(...cy), QW - y - row.cL) && near(Math.max(...cy), QW - y), 'çevrilmiş detal xəritədəki hündürlükdə deyil');
  // xəritədə olmayan material — mühərrik düzür (boş qalmır)
  const others = cut.groups.length - 1, d2 = ents(E.dxfExport(p, S, 'sheets', { lay: [] }));
  ok(d2.filter(e => e.type === 'LINE' && e[8] === 'SHEET').length >= (others + 1) * 4, 'xəritədə olmayan materiallar itib');
}

/* 4) canlı göstəriş: qiymətlər və qalıq anbarı müştəriyə getmir, ölçü ayarları qalır */
{
  const S2 = E.normSettings({ kerf: 4.4, doorGap: 2.5, laborPct: 37, delivery: 4321, wtPrices: { lam38: 777.77 }, edge: { pThin: 0.913, pThick: 1.917 },
    worktop: { cut: 61.6, joint: 62.6, plinthM: 63.6, endCap: 64.6, apronM2: 65.6 } });
  S2.materials[0].price = 98765; S2.hwBrandP = { std: { hinge: 55.55 } }; S2.shop = { name: 'Sex', phone: '+994000000000' };
  S2.qaliq = { seq: 3, items: [{ id: 'Q-0001', src: 'Başqa Müştəri · LDSP list 1', L: 900, W: 400 }] };
  const o = E.liveSafeSettings(S2), j = JSON.stringify(o);
  ['98765', '777.77', '0.913', '1.917', '4321', '61.6', '62.6', '63.6', '64.6', '65.6', '55.55', 'Başqa Müştəri', '+994000000000'].forEach(v => ok(!j.includes(v), 'müştəriyə gedir: ' + v));
  ok(!('laborPct' in o) && !('qaliq' in o) && !('hwBrandP' in o), 'gizli sahələr qalıb');
  const n = E.normSettings(JSON.parse(j));
  ok(n.kerf === 4.4 && n.doorGap === 2.5 && n.materials.length === S2.materials.length && n.materials[0].L === S2.materials[0].L && n.materials[0].color === S2.materials[0].color, 'ölçü ayarları itib (müştəri 3D-ni düz görməz)');
  ok(o.shop.name === 'Sex', 'sexin adı itib');
  ok(S2.laborPct === 37 && S2.qaliq.items.length === 1, 'əsl ayarlar dəyişdirilib');
}

console.log(bad ? `dxf: ${bad} problem` : 'dxf: hamısı qaydasındadır');
process.exit(bad ? 1 : 0);
