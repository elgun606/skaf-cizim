// Tac: sadə / bəzəkli / karniz; qapı ilə bərabər, önə, arxada; sol, sağ, arxa tərəf — tək şkaf və mətbəx
const E = require('../www/js/engine.js');
let bad = 0, n = 0; const seen = new Set();
const ok = (c, m) => { n++; if (!c) { bad++; const k = m.replace(/[\d.,-]+/g, '#'); if (!seen.has(k) && seen.size < 25) { seen.add(k); console.log('■ tac:', m); } } };
const S = E.normSettings({}), near = (a, b, e) => Math.abs(a - b) <= (e || 0.6);
// 1) tək şkaf: bütün növ × yer × tərəf
const kinds = [['şkaf', { W: 1200, H: 2200, D: 600, doors: { type: 'hinged' }, sections: [{ shelves: 3 }, { shelves: 2 }] }], ['kupe', { W: 2000, H: 2400, D: 650, doors: { type: 'sliding' }, sections: [{ shelves: 3 }, { shelves: 3 }] }], ['açıq', { W: 800, H: 1800, D: 350, doors: { type: 'none' }, sections: [{ shelves: 4 }] }]];
kinds.forEach(([kn, o]) => ['flat', 'mold', 'karniz'].forEach(type => ['door', 'fwd', 'back'].forEach(pos => [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([sl, sr]) => [0, 1].forEach(bk => [0, 80].forEach(fb => {
  const tag = [kn, type, pos, 'sol' + sl, 'sağ' + sr, 'arxa' + bk, fb].join(' ');
  const c = E.normCabinet(Object.assign({}, o, { trim: { l: 40, r: 0, top: 70, mat: 'facade', back: true, tac: { type, pos, sl: !!sl, sr: !!sr, bk: !!bk, over: pos === 'fwd' ? 25 : 0, prof: 'dentil', fb } } }), S), b = E.build(c, S), b0 = E.build(E.normCabinet(Object.assign({}, o), S), S);
  const P = k => b.parts.find(p => p.key === k), T = c.trim, md = b.parts.filter(p => p.mold), zd = b.D + b.extF, zt = pos === 'back' ? b.D : pos === 'fwd' ? zd + 25 : zd, ts = b.mats.facade.t, hb = type === 'mold' ? fb : T.top;
  ok(JSON.stringify(E.normCabinet(c, S).trim) === JSON.stringify(c.trim), tag + ': ikinci normallaşdırma dəyişir');
  ok(b.D === b0.D && b.H === b0.H, tag + ': korpusun ölçüsü dəyişib');
  ok(!!P('trim:top') === hb >= 15, tag + ': ön planka'); if (hb >= 15) { const f = P('trim:top').box; ok(near(f.z + f.sz, zt), tag + ': tacın ön üzü ' + (f.z + f.sz) + ' ≠ ' + zt); ok(near(f.sx, b.W + 40) && near(f.sy, hb), tag + ': ön planka ölçüsü'); }
  ok(!!P('trim:top:l') === (!!sl && hb >= 15) && !!P('trim:top:r') === (!!sr && hb >= 15), tag + ': yan tac'); ['l', 'r'].forEach(k => { const q = P('trim:top:' + k); if (q) ok(near(q.box.z, 0) && near(q.box.sz, zt - ts), tag + ': yan tac divara çatmır'); });
  ok(!!P('trim:top:b') === !!bk, tag + ': arxa tac');
  if (type === 'karniz') { const q = P('trim:cap'); ok(q && near(q.box.y, b.H + T.top) && near(q.box.sz, zt + T.tac.cap), tag + ': qapaq'); }
  if (type === 'mold') { ok(md.length === 1 + sl + sr, tag + ': profil sayı ' + md.length); ok(T.top === T.tac.h + T.tac.fb, tag + ': ümumi hündürlük');
    const fr = md.find(p => near(p.mold.a[1], p.mold.b[1])); ok(near(fr.box.z + fr.box.sz, zt - ts + T.tac.pw), tag + ': profilin çıxıntısı'); ok(near(fr.L, b.W + 40 + (sl ? T.tac.pw - ts : 0) + (sr ? T.tac.pw - ts : 0), 1), tag + ': ön profil uzunluğu ' + fr.L);
    ok(fr.mold.m0 === (sl ? 1 : 0) && fr.mold.m1 === (sr ? 1 : 0), tag + ': 45° uclar'); ok(near(b.Htot, b.H + T.top), tag + ': ümumi hündürlük Htot'); }
  // hissələr bir-birinə girmir
  const tp = b.parts.filter(p => p.group === 'trim' && p.box.y >= b.H - 0.1 && !p.mold); tp.forEach((p, i) => tp.slice(i + 1).forEach(q => { const h = ['x', 'y', 'z'].every(k => Math.min(p.box[k] + p.box['s' + k], q.box[k] + q.box['s' + k]) - Math.max(p.box[k], q.box[k]) > 0.6); ok(!h, tag + ': ' + p.name + ' və ' + q.name + ' üst-üstə'); }));
  const cut = E.cutList({ cabinets: [c] }, S), cl = JSON.stringify(cut.groups.map(g => g.rows.map(r => r.name))); ok(!/Bəzəkli/.test(cl), tag + ': profil lövhə kəsiminə düşüb'); ok(!!cut.tacp === (type === 'mold'), tag + ': profil siyahısı');
  if (cut.tacp) { ok(near(cut.tacp.rows.reduce((s, r) => s + r.qty, 0), md.length), tag + ': siyahıda hissə sayı'); ok(E.costing({ cabinets: [c] }, S, cut, E.nestAll(cut, S)).hwl.some(l => /tac «Dişli/i.test(l.name) && l.q > 0), tag + ': furniturada yoxdur'); }
}))))));
// köhnə tac (yalnız hündürlük) olduğu kimi qalır
{ const c = E.normCabinet({ W: 1000, H: 2000, D: 600, doors: { type: 'hinged' }, trim: { l: 0, r: 0, top: 60 } }, S), b = E.build(c, S), q = b.parts.filter(p => /^trim:/.test(p.key || '')); ok(!c.trim.tac && q.length === 1 && q[0].box.sy === 60, 'köhnə tac dəyişib'); }
// 2) mətbəx: künclər, pillələr, açıq uclar
let kits = 0; const D2 = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
[[3600, 3000, 'line', [0]], [3600, 3000, 'L', [0, 1]], [4200, 3200, 'U', [0, 1, 2]], [5200, 3000, 'line', [0]]].forEach(([A, B, shape, walls]) => E.KMOLD.forEach(M => ['door', 'fwd', 'back'].forEach(pos => [[1, 1], [0, 1], [0, 0]].forEach(([sl, sr]) => [0, 60, 'fill'].forEach(fb => {
  const tag = [shape, M.id, pos, sl, sr, fb].join(' '), r = E.kitchenApply(E.normProject({ cabinets: [], plan: E.kitchenRoom(A, B, 2700) }, S), S, { shape, walls, runs: shape === 'line' ? [3000] : undefined, extra: { tac: true, tacType: 'mold', tacProf: M.id, tacPos: pos, tacH: M.h } }); if (r.ok === false) return; kits++;
  let p = E.normProject(r.project, S); ok(p.ktac.prof === M.id && p.ktac.pos === pos && p.ktac.pw === M.pw, tag + ': ayar'); Object.assign(p.ktac, { sl: !!sl, sr: !!sr, fb: fb === 'fill' ? 0 : fb, fill: fb === 'fill' }); p = E.normProject(p, S);
  const K = E.kitchenStrips(p, S, 'tac'), m = K.pieces.filter(q => q.kind === 'mold'); ok(m.length, tag + ': profil yoxdur'); if (!m.length) return;
  ok(m.every(q => q.len <= p.ktac.bar + 0.6 && q.len > 15), tag + ': uzunluq ' + m.map(q => q.len)); ok(m.every(q => near(D2(q.a, q.b), q.base, 1) && q.len >= Math.round(q.base) - 1), tag + ': ölçü yeri');
  ok(m.every(q => q.y + q.h <= 2697.5), tag + ': tavandan çıxır'); if (fb === 'fill') ok(m.every(q => near(q.y + q.h, 2697, 1)), tag + ': tavana çatmır');
  ok(!K.pieces.some(q => q.kind === 'front') === (fb === 0), tag + ': altlıq planka');
  // 45°-li uclar cüt-cüt görüşür
  const E1 = m.flatMap(q => [[q.a, q.m0], [q.b, q.m1]]).filter(q => q[1]); E1.forEach(([pt, v], i) => ok(E1.some(([p2, v2], j) => j !== i && v2 === v && D2(pt, p2) < 1.5), tag + ': 45° ucun qarşılığı yoxdur ' + pt.map(Math.round)));
  if (shape !== 'line') ok(E1.filter(q => q[1] < 0).length >= 2 * (walls.length - 1), tag + ': iç künc ' + E1.length);
  const cut = E.cutList(p, S); ok(cut.tacp && near(cut.tacp.total, m.reduce((s, q) => s + q.len, 0), 1), tag + ': kəsim siyahısı');
})))));
ok(kits > 100, 'mətbəx az quruldu: ' + kits);
console.log('tac: ' + (bad ? bad + ' problem' : 'problem yoxdur') + ' (' + n + ' yoxlama, ' + kits + ' mətbəx)'); process.exit(bad ? 1 : 0);
