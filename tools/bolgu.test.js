// Bərabər bölgü: qapı varsa çöldən (qapılar eyni), açıqdırsa içdən (gözlər eyni); rəf gözləri eyni; 3D üçün təmiz en; köhnə layihənin ölçüsü dəyişmir
const E = require('../www/js/engine.js'), S = E.normSettings({}), bad = []; let n = 0;
const ok = (c, m) => { n++; if (!c) bad.push(m); }, spread = a => Math.max(...a) - Math.min(...a), cp = o => JSON.parse(JSON.stringify(o));
const doors = b => b.parts.filter(p => p.group === 'door' || p.fhw === 'door').sort((a, c) => a.box.x - c.box.x).map(p => p.box.sx);
const cab = (k, o) => E.normCabinet(Object.assign({ name: 'T', kind: 'cabinet', W: 1800, H: 2200, D: 600, eq: 'auto', plinth: { type: 'panel', h: 80 }, doors: { type: 'hinged' }, sections: Array.from({ length: k }, () => ({ shelves: 3, doors: 1 })) }, o), S);
// 1. adi şkaf: hər say, en, qapı oturuşu
for (const k of [2, 3, 4, 5, 6]) for (const W of [1200, 1507, 1800, 2400, 2733]) for (const fit of [{}, { l: 'in', r: 'in' }, { m: 'in' }, { l: 'in', r: 'in', m: 'in', t: 'in', b: 'in' }, { l: 'in' }]) { const t = [k, W, JSON.stringify(fit)].join(' ');
  const b = E.build(cab(k, { W, fit }), S), d = doors(b); ok(d.length === k && spread(d) <= 0.5, t + ' qapılar ' + d); ok(Math.abs(b.secs[k - 1].ex1 - (W - 18)) < 0.01 && b.secs.every((q, i) => !i || Math.abs(q.ex0 - b.secs[i - 1].ex1 - 18) < 0.01), t + ' bölmələr endə qapanmır');
  const bi = E.build(cab(k, { W, fit, eq: 'in' }), S); ok(spread(bi.secs.map(q => q.w)) <= 0.5, t + ' içdən ' + bi.secs.map(q => q.w));
  const bo = E.build(cab(k, { W, fit, doors: { type: 'none' } }), S); ok(spread(bo.secs.map(q => q.w)) <= 0.5, t + ' açıq şkaf içdən bərabər deyil');
  const old = E.build(cab(k, { W, fit, eq: undefined }), S); ok(JSON.stringify(old.parts.map(p => p.box)) === JSON.stringify(bi.parts.map(p => p.box)), t + ' köhnə layihə dəyişdi'); }
{ const b = E.build(cab(4, { sections: [{ w: 300, doors: 1 }, { doors: 1 }, { doors: 1 }, { doors: 1 }] }), S); ok(b.secs[0].w === 300, 'sabit en dəyişdi'); ok(spread(doors(b).slice(1)) <= 0.5, 'sabitdən qalan qapılar ' + doors(b)); }
{ const b = E.build(cab(3, { drawerType: 'facade', sections: [1, 2, 3].map(() => ({ drawers: 3, shelves: 0, doors: 0 })) }), S), f = b.parts.filter(p => p.group === 'drawer' && p.mat === 'facade').map(p => p.box.sx); ok(f.length === 9 && spread(f) <= 0.5, 'siyirmə fasadları ' + f); }
ok(spread(E.build(cab(3, { doors: { type: 'sliding', count: 3 } }), S).secs.map(q => q.w)) <= 0.5, 'kupe içdən bərabər deyil');
// 2. taclı masa: qapı sayı, oturuş, açıq
const hut = (g, ff) => { const c = E.newCabinet('deskLamHut', S); if (ff !== undefined) { c.ffit = ff; delete c.gen.fs; delete c.gen.fm; if (ff.s === 'in') c.gen.fs = 'in'; if (ff.m === 'in') c.gen.fm = 'in'; } Object.assign(c.gen, g); c.panels = E.genPanels(c.gen); return E.build(E.normCabinet(c, S), S); };
ok(spread(doors(E.build(E.newCabinet('deskLamHut', S), S))) <= 0.5, 'taclı masa standart: ' + doors(E.build(E.newCabinet('deskLamHut', S), S)));
for (const W of [1200, 1500, 1737]) for (const dn of [1, 2, 3, 4, 5]) for (const ff of [{ s: 'in' }, { s: 'over' }, { s: 'in', m: 'in' }, { m: 'in' }]) { const d = doors(hut({ W, dn }, ff)); ok(d.length === dn && spread(d) <= 1, ['hut', W, dn, JSON.stringify(ff), d].join(' ')); }
for (const W of [1200, 1500, 1900]) { const g = E.shelfGaps(hut({ W, dn: 0, us: 0 })).filter(q => q.y0 > 1000); ok(g.length > 1 && spread(g.map(q => q.w)) <= 1, 'hut açıq ' + W + ' ' + g.map(q => q.w)); }
// 3. bütün şablonlar: qapı enləri; ortaq yanlı / kublu açıq rəflər içdən eyni; rəf gözləri; təmiz en ağlabatan; «seçimsiz» gen köhnə qaydada qalır
Object.keys(E.PRESETS).forEach(k => { const c = E.newCabinet(k, S), b = E.build(c, S), rows = {};
  b.parts.filter(p => p.box && !p.hidden && (p.group === 'door' || p.fhw === 'door' || p.fhw === 'drawer') && p.box.sz < 60).forEach(p => { const q = Math.round(p.box.y) + '|' + Math.round(p.box.sy); (rows[q] = rows[q] || []).push(p.box.sx); });
  Object.values(rows).forEach(r => ok(r.length < 2 || spread(r) <= 1.5 || spread(r) > 30, k + ' qapılar ' + r));
  const G = E.shelfGaps(b); G.forEach(q => { ok(q.w === 0 || (q.w >= 60 && q.w <= (q.ax === 'x' ? b.W : 6000) && Math.abs(q.w - (q.w1 - q.w0)) < 0.6), k + ' təmiz en ' + q.w); if (q.ax === 'x') ok(q.w >= q.x1 - q.x0 - 1.5 && q.w <= q.x1 - q.x0 + 30, k + ' en rəfdən uzaq ' + q.w + ' / ' + (q.x1 - q.x0)); });
  if (/^bk/.test(k) && !E.hallFront(c.gen)) { const r = {}; G.forEach(q => { const y = Math.round(q.y0) + '|' + q.h; (r[y] = r[y] || []).push(q.w); }); if (!c.gen.cols.some(q => q.stag) && new Set(c.gen.cols.map(q => q.w + '|' + q.cub)).size === 1) Object.values(r).forEach(a => ok(spread(a) <= 1, k + ' gözlər ' + a)); }
  if (c.gen) { const g0 = cp(c.gen), P = E.genPanels(c.gen); delete g0.eq; const P0 = E.genPanels(g0); ok(P.length === P0.length, k + ' detal sayı dəyişdi'); ok(P.every((p, i) => p.name === P0[i].name && Math.abs(p.y - P0[i].y) <= 40 && Math.abs(p.x - P0[i].x) <= 20), k + ' detal uzağa getdi');
    const ox = L => [Math.min(...L.map(p => p.x - p.w / 2)), Math.max(...L.map(p => p.x + p.w / 2)), Math.max(...L.map(p => p.y))].map(Math.round).join(); ok(ox(P) === ox(P0), k + ' ümumi ölçü dəyişdi ' + ox(P0) + ' → ' + ox(P)); } });
// 4. saxlanıb açılanda seçim qalır
{ const c = E.newCabinet('hinged', S); ok(c.eq === 'auto', 'yeni şkaf auto deyil'); ok(E.normCabinet(cp(c), S).eq === 'auto', 'seçim itdi'); ok(E.normCabinet(Object.assign(cp(c), { eq: 'zzz' }), S).eq === undefined, 'yanlış dəyər');
  const h = E.normCabinet(cp(E.newCabinet('deskLamHut', S)), S); ok(h.gen.eq === 'auto' && h.gen.fs === 'in', 'masa seçimi itdi'); const f = E.normCabinet({ name: 'T', kind: 'cabinet', W: 600, H: 900, D: 500, sections: [{ shelves: 1 }] }, S); ok(!('eq' in f), 'köhnə şkafa seçim yazıldı'); }
if (bad.length) { console.log('✗ ' + bad.length + ' / ' + n + '\n' + bad.slice(0, 40).join('\n')); process.exit(1); } console.log('✓ bərabər bölgü OK — ' + n + ' yoxlama');
