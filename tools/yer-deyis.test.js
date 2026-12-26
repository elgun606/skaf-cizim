// Modulların yerini dəyişmək (kitSwap) və «yer hansı moduldan götürülsün» (kitRoomTake: planka, boşluq): üst-üstə düşmə yox, qalanlar yerində
const E = require('../www/js/engine.js'), S = E.normSettings({}); let n = 0; const bad = [], H = {}, F = {}; const ok = (c, m) => { n++; if (!c && bad.length < 9) bad.push(m); };
const V = []; for (const A of [3600, 5000]) for (const ant of ['', 'sep', 'side']) for (const f of ['none', 'built', 'free']) V.push({ A, ant, f, shape: 'line', wm: 1 });
V.push({ A: 4200, ant: 'sep', f: 'built', shape: 'L', wm: 1 }, { A: 4200, ant: '', f: 'free', shape: 'L' }, { A: 4000, ant: 'side', f: 'none', shape: 'U' }, { A: 5000, ant: 'sep', f: 'none', shape: 'line', gola: 1, wm: 1 }, { A: 4600, ant: '', f: 'none', shape: 'L', back: 1, wm: 1 }, { A: 5000, ant: '', f: 'none', shape: 'line', col: 1, wm: 1 });
const sum = C => C.reduce((t, q) => t + q.mm, 0), key = q => (q.keys || [q.lv]).slice().sort().join(), foot = (L, p, id) => L.items.find(q => p.cabinets[q.i].id === id);
const { fork } = require('child_process'), K = 3, part = process.argv[2];
if (part === undefined) { let left = K, code = 0; for (let k = 0; k < K; k++) fork(__filename, [String(k)]).on('exit', c => { code = code || c; if (!--left) process.exit(code); }); } else run(V.filter((_, i) => i % K === +part));
function run(V) {
  for (const v of V) {
    const plan = E.kitchenRoom(v.A, 3300, 2700); if (v.col) plan.objs.push({ id: 'k', t: 'column', w: 0, x: 1500, W: 250, D: 150, y: 0, H: 0 });
    const r = E.kitchenApply(E.normProject({ cabinets: [], plan }, S), S, { shape: v.shape, walls: v.shape === 'U' ? [0, 1, 2] : v.shape === 'L' ? [0, 1] : [0], fridge: { type: v.f }, penal: { n: 1 }, dw: 450, wm: { type: v.wm ? 'built' : 'none' }, gola: { on: !!v.gola }, ant: { on: !!v.ant, H: 300, join: v.ant || 'sep' }, wtDep: v.back ? 650 : 0 }); if (!r.ok) continue;
    const p = r.project, nm = JSON.stringify(v), L0 = E.computePlanLayout(p, S), c0 = E.kitClashes(p, S), J = JSON.stringify(p);
    for (let a = 0; a < p.cabinets.length; a++) for (let b = a + 1; b < p.cabinets.length; b++) {
      const A = p.cabinets[a], B = p.cabinets[b], I = E.kitSwapInfo(p, S, A.id, B.id); if (!I || !I.ok) { ok(E.isCornerKind(A.kind) || E.isCornerKind(B.kind) || key(foot(L0, p, A.id)) !== key(foot(L0, p, B.id)), nm + ' səbəbsiz imtina ' + A.name + ' / ' + B.name); continue; }
      if (I.kind !== 'place') { const x = E.kitSwap(p, S, A.id, B.id), m = nm + ' ' + A.name + ' ↔ ' + B.name + ' ' + I.kind; H[I.kind] = (H[I.kind] || 0) + 1; if (!x.ok) { F[I.kind + ': ' + x.msg] = (F[I.kind + ': ' + x.msg] || 0) + 1; ok(I.kind === 'move', m + ' ' + x.msg); continue; }
        const P = x.project, L1 = E.computePlanLayout(P, S), C1 = E.kitClashes(P, S); ok(C1.length <= c0.length && sum(C1) <= sum(c0) + 1, m + ' üst-üstə'); ok(P.cabinets.length === p.cabinets.length, m + ' modul itdi');
        if (I.kind === 'fill') { L0.items.forEach(q => { const z = foot(L1, P, p.cabinets[q.i].id); ok(Math.abs(z.s - q.s) < 1 && Math.abs(z.W - q.W) < 1, m + ' yer dəyişdi'); }); ok(!!P.cabinets.find(c => c.id === A.id).kblind === !!A.kblind, m + ' künc itdi'); }
        else { const T = (foot(L0, p, A.id).keys || []).includes('up') ? A : B, X = T === A ? B : A, dir = Math.sign(foot(L0, p, X.id).s - foot(L0, p, T.id).s); ok(Math.sign(foot(L1, P, X.id).s - foot(L1, P, T.id).s) === -dir, m + ' penal keçmədi'); ok(P.cabinets.every(z => { const y = p.cabinets.find(q => q.id === z.id); return y.W === z.W || ['wall', 'ant'].includes(E.kitRoleOf(z)); }), m + ' alt modulun eni dəyişdi');
          const hb = (L, Q) => { const a = L.items.find(q => E.kitRoleOf(Q.cabinets[q.i]) === 'hob'), b = L.items.find(q => E.kitRoleOf(Q.cabinets[q.i]) === 'hood'); return a && b ? Math.abs(a.s + a.W / 2 - b.s - b.W / 2) : 0; }; ok(hb(L1, P) <= hb(L0, p) + 1, m + ' aspirator plitədən sürüşdü');
          const N2 = E.normProject(E.clone(P), S); ok(Math.max(0, ...E.computePlanLayout(N2, S).items.map((q, i) => Math.abs(q.s - L1.items[i].s))) < 0.6, m + ' saxlananda dəyişir'); }
        continue; }
      const std = E.kitSwap(p, S, A.id, B.id), M = [['std', std]]; if (!I.same) { if (I.can && I.std !== 'shift') M.push(['shift', E.kitSwap(p, S, A.id, B.id, { how: 'shift' })]); if (I.fill) M.push(['fill', E.kitSwap(p, S, A.id, B.id, { how: 'fill' })]); if (I.std !== 'pick') M.push(['pick', E.kitSwap(p, S, A.id, B.id, { how: 'pick' })]); }
      M.forEach(([t, x]) => { const m = nm + ' ' + A.name + ' [' + A.W + '] ↔ ' + B.name + ' [' + B.W + '] ' + t + '/' + (x.how || ''); H[t + ':' + (I.same ? 'eyni' : 'fərqli')] = (H[t + ':' + (I.same ? 'eyni' : 'fərqli')] || 0) + 1;
        if (!x.ok) { F[t + ': ' + x.msg] = (F[t + ': ' + x.msg] || 0) + 1; if (I.same || x.how === 'shift' || (t === 'std' && I.std === 'shift')) ok(false, m + ' → ' + x.msg); return; }
        const P = x.project, L1 = E.computePlanLayout(P, S), C1 = E.kitClashes(P, S), fa = foot(L0, p, A.id), fb = foot(L0, p, B.id), na = foot(L1, P, A.id), nb = foot(L1, P, B.id);
        ok(C1.length <= c0.length && sum(C1) <= sum(c0) + 1, m + ' üst-üstə'); if (x.how === 'fill') { ok(L0.items.every((q, i) => Math.abs(q.s - L1.items[i].s) < 1 && Math.abs(q.W - L1.items[i].W) < 1), m + ' yer dəyişdi'); ok(P.cabinets.find(c => c.id === A.id).krole === B.krole, m + ' içi dəyişmədi'); return; } ok(na.wi === fb.wi && nb.wi === fa.wi, m + ' divar');
        const a1 = P.cabinets.find(c => c.id === A.id), b1 = P.cabinets.find(c => c.id === B.id); ok(a1.W === A.W && b1.W === B.W && a1.kind === A.kind && a1.appl === A.appl && b1.krole === B.krole, m + ' modulun özü dəyişdi');
        const ord = (L, Q, w, k) => L.items.filter(q => q.wi === w && (q.keys || [q.lv]).includes(k)).sort((x, y) => x.s - y.s).map(q => Q.cabinets[q.i].id), sw = id => id === A.id ? B.id : id === B.id ? A.id : id;
        if (I.same || x.how === 'shift') for (const w of new Set([fa.wi, fb.wi])) (fa.keys || [fa.lv]).forEach(k => ok(ord(L0, p, w, k).map(sw).join() === ord(L1, P, w, k).join(), m + ' sıra pozuldu ' + k));
        if (I.same) L0.items.forEach(q => { const id = p.cabinets[q.i].id, z = foot(L1, P, sw(id)); ok(z && Math.abs(z.s - q.s) < 1 && Math.abs(z.W - q.W) < 1, m + ' yer dəyişdi ' + p.cabinets[q.i].name); });
        else { const e = (L, w) => { const I2 = L.items.filter(z => z.wi === w && (z.keys || [z.lv]).includes((fa.keys || [fa.lv])[0])); return Math.max(...I2.map(z => z.s + z.W)); }; if (x.how === 'shift') ok(Math.abs(e(L0, fa.wi) - e(L1, fa.wi)) < 1, m + ' sıranın ucu tərpəndi'); }
        const N2 = E.normProject(E.clone(P), S); ok(Math.max(0, ...E.computePlanLayout(N2, S).items.map((q, i) => Math.abs(q.s - L1.items[i].s))) < 0.6, m + ' saxlananda dəyişir');
        if (I.same) { const bk = E.kitSwap(P, S, A.id, B.id); ok(bk.ok && JSON.stringify(E.computePlanLayout(bk.project, S).items.map(q => [bk.project.cabinets[q.i].id, q.s, q.W])) === JSON.stringify(L0.items.map(q => [p.cabinets[q.i].id, q.s, q.W])), m + ' geri qayıtmır'); } }); }
    // planka və boşluq: yer başqa moduldan
    p.cabinets.forEach((c, i) => { if (E.isCornerKind(c.kind) || c.appl === 'fridge' || !(c.pw >= 0)) return; for (const sd of ['L', 'R']) for (const what of ['plank', 'gap']) for (const mm of [40, 90]) {
      const w0 = (c.trim || {})[sd.toLowerCase()] || 0, q = what === 'gap' ? { mm } : { w: w0 + mm }, X = E.kitRoomInfo(p, S, c.id, sd, q, what); if (!X) continue; const m = nm + ' ' + c.name + ' [' + c.W + '] ' + sd + ' ' + what + ' ' + mm, D = []; if (X.sg) D.push(X.sg);
      for (const s of ['L', 'R']) { const W = E.kitWInfo(p, S, c.id, X.W, s, 0); if (W) W.rows.forEach(k => W.row[k].seq.filter(z => z.cut).slice(0, 2).forEach(z => { if (W.rows.length === 1) D.push({ side: s, pick: { [z.id]: 'cut' }, free: {} }); })); }
      H[what + (X.sg ? ' təklif' : ' təklifsiz')] = (H[what + (X.sg ? ' təklif' : ' təklifsiz')] || 0) + 1;
      D.forEach((d, j) => { const x = E.kitRoomTake(p, S, c.id, sd, q, what, d); if (!x.ok) { F[what + ': ' + x.msg.replace(/\d+/g, '#')] = (F[what + ': ' + x.msg.replace(/\d+/g, '#')] || 0) + 1; ok(j > 0 || !X.sg, m + ' təklif → ' + x.msg); return; }
        const P = x.project, L1 = E.computePlanLayout(P, S), C1 = E.kitClashes(P, S), z = P.cabinets.find(y => y.id === c.id); ok(C1.length <= c0.length && sum(C1) <= sum(c0) + 1, m + ' üst-üstə'); ok(z.W === c.W, m + ' özü daraldı');
        if (what === 'plank') { ok(Math.abs(z.trim[sd.toLowerCase()] - (w0 + mm)) < 0.6, m + ' planka ' + z.trim[sd.toLowerCase()]); const g = E.kitSideFree(P, L1, foot(L1, P, c.id))[sd].mm; ok(g < 1 || d.free && Object.values(d.free).some(Boolean) || foot(L1, P, c.id).keys.length > 1, m + ' yanında ' + g + ' qaldı'); }
        else { const g = E.kitSideFree(P, L1, foot(L1, P, c.id))[sd].mm; ok(Math.abs(g - mm) < 1.1, m + ' boşluq ' + g); } }); } });
    ok(JSON.stringify(p) === J, nm + ' orijinal dəyişdi');
  }
  console.log(JSON.stringify(H), JSON.stringify(F)); console.log(bad.length ? 'XƏTA ' + bad.length + '/' + n + '\n' + bad.join('\n') : 'OK yer-deyis ' + n); process.exit(bad.length ? 1 : 0);
}
