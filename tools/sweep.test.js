// Bütün şablonlar 3 ölçüdə: qurulur, NaN/sıfır detal yoxdur, detallar bir-birinə girmir, qiymət hesablanır; nümunələrdə əyilmə/yer xəbərdarlığı yoxdur
const E = require('../www/js/engine.js'); const S = E.normSettings({});
const kinds = [].concat(...E.PRESET_GROUPS.map(g => g.kinds || [])).filter((k, i, a) => a.indexOf(k) === i);
const issues = {}; const add = (k, m) => { (issues[m] = issues[m] || []).push(k); };
let n = 0;
for (const k of kinds) {
  let c; try { c = E.normCabinet(E.newCabinet(k, S), S); } catch (e) { add(k, 'yaradılmır: ' + e.message); continue; }
  for (const sc of [1, 0.75, 1.3]) {
    let cc = E.clone(c);
    if (sc !== 1) { if (cc.gen) { cc.gen.W = Math.round(cc.gen.W * sc); cc.gen.H = Math.round(cc.gen.H * (sc > 1 ? 1.05 : 0.9)); cc.panels = E.genPanels(cc.gen); } else { cc.W = Math.round(cc.W * sc); cc.H = Math.round(cc.H * (sc > 1 ? 1.05 : 0.9)); } }
    let b, A; n++;
    try { cc = E.normCabinet(cc, S); b = E.build(cc, S); } catch (e) { add(k + '×' + sc, 'build xətası: ' + e.message); continue; }
    const P = b.parts.filter(p => p.box && !p.hidden);
    for (const p of b.parts) {
      if (p.box && ['x', 'y', 'z', 'sx', 'sy', 'sz'].some(q => !Number.isFinite(p.box[q]))) add(k + '×' + sc + ' ' + p.name, 'NaN ölçü/yer');
      if (!p.noCut && !p.metal && (p.L <= 0 || p.Wd <= 0 || !Number.isFinite(p.L) || !Number.isFinite(p.Wd))) add(k + '×' + sc + ' ' + p.name + ' ' + p.L + 'x' + p.Wd, 'sıfır/mənfi detal');
      if (!p.noCut && !p.metal && p.L > 0 && p.Wd > 0 && Math.min(p.L, p.Wd) < 30 && !/reyka|planka|dayaq|zolaq|profil/i.test(p.name)) add(k + '×' + sc + ' ' + p.name + ' ' + p.L + 'x' + p.Wd, 'çox dar detal (<30)');
      if (p.box && p.box.y < -1 && !p.leg) add(k + '×' + sc + ' ' + p.name + ' y=' + Math.round(p.box.y), 'döşəmənin altında');
    }
    // böyük toqquşmalar (>=20 mm hər oxda)
    for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { const a = P[i].box, q = P[j].box; const o = [Math.min(a.x + a.sx, q.x + q.sx) - Math.max(a.x, q.x), Math.min(a.y + a.sy, q.y + q.sy) - Math.max(a.y, q.y), Math.min(a.z + a.sz, q.z + q.sz) - Math.max(a.z, q.z)];
      const fpOf = p => p.fp && (cc.panels || []).find(f => f.id === p.fp), sk = p => { if (p.rot || p.diag || p.hidden || p.leg || p.metal || p.mat === 'back' || /arx(a|alı)/i.test(p.name)) return true; if (p.free) { const f = fpOf(p); return !f || f.shape !== 'rect' || +f.rot; } return false; }; if (o.every(v => v > 5) && !(/Petlə plankası/.test(P[i].name + P[j].name) && /^Rəf/.test(P[i].name + '|' + P[j].name)) && !(/^Dayaq/.test(P[i].name) && /^Dayaq/.test(P[j].name)) && !sk(P[i]) && !sk(P[j]) && !P[i].deco && !P[j].deco && !P[i].soft && !P[j].soft) add(k + '×' + sc + ': ' + P[i].name + ' × ' + P[j].name + ' (' + o.map(Math.round) + ')', 'toqquşma >5mm'); }
    // nazik (DVP) arxa korpusun içinə girmir — arxadan vurulur
    if (sc === 1) { const isBk = p => p.mat === 'back' || (p.fp && ((cc.panels || []).find(f => f.id === p.fp) || {}).mat === 'back');
      P.filter(isBk).forEach(a => P.forEach(q => { if (q === a || q.group === 'door' || isBk(q) || q.hidden) return; const A = a.box, B = q.box; const o = ['x', 'y', 'z'].map(z => Math.min(A[z] + A['s' + z], B[z] + B['s' + z]) - Math.max(A[z], B[z])); if (o.every(v => v > 0.5) && (b.tb || 3) < 8) add(k + ': ' + a.name + ' × ' + q.name, 'DVP arxa korpusun içinə girir'); })); }
    try { const pj = E.normProject({ name: 't', cabinets: [cc] }, S); const cut = E.cutList(pj, S); const ns = E.nestAll ? E.nestAll(cut, S) : null; const cost = E.costing(pj, S, cut, ns);
      const tot = cost && cost.final; if (!Number.isFinite(+tot) || +tot <= 0) add(k + '×' + sc + ' ' + tot, 'qiymət düz deyil');
      if (sc === 1) { (ns || []).forEach(q => (q.over || []).forEach(o => add(k + ' ' + (o.name || o.no) + ' ' + o.w + 'x' + o.h, 'nümunə lövhəyə sığmır'))); (b.warn || []).forEach(w => { const m = typeof w === 'string' ? w : (w.t || ''); if (/əyilə bilər|yer çatmır|sığmır|toqquş/.test(m)) add(k + ': ' + m.slice(0, 90), 'nümunədə xəbərdarlıq'); }); }
      cut.groups.forEach(g => g.rows.forEach(r => { if (!(r.L > 0 && r.W > 0)) add(k + ' ' + r.name, 'kəsim sətri 0'); })); }
    catch (e) { add(k + '×' + sc, 'hesab xətası: ' + e.message.slice(0, 80)); }
  }
}
for (const [m, l] of Object.entries(issues)) { console.log('■ ümumi yoxlama: ' + m + ' — ' + l.length); console.log('  ' + l.slice(0, 15).join('\n  ')); }
console.log(Object.keys(issues).length ? 'ümumi yoxlama: problem var' : `✓ ümumi yoxlama: ${kinds.length} şablon, ${n} variant — problem yoxdur`);
process.exit(Object.keys(issues).length ? 1 : 0);
