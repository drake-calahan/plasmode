// La mesure de la dentelle du second contradicteur (tools/banc/dentelle-moi.mjs, fonction __moi copiée telle quelle), hors ligne,
// sur des captures de la v2 décodées (tools/banc/dentelle-decode.py), avec la carte des classes de la v2 (la sienne : classes.mjs),
// plus le détail par classe que demande la directive du 6 décembre (23 h) : tissu et troncs séparément.
//   La logique est déterministe, la force entière des arêtes ne dépend que de D et les ondes d'affichage sont fixes (graine 1) :
//   on rejoue le scénario tic par tic jusqu'au tic de chaque capture, puis on calcule la classe de chaque pixel de la toile
//   (vue par défaut, celle de __v2.vue()) : −1 hors du corps, 0 tissu, 1 veine (D < 200), 2 tronc (200 ≤ D < 1000), 3 tronc franc.
//   PROPAGER=1.5 (la règle du verdict) : la marge du masque (jusqu'à 1,45 cellule hors des cellules vivantes) prend la classe de la
//   cellule vivante la plus proche, à moins de 1,5 cellule.
// Par classe (mêmes définitions que __moi) : pixels dorés de la classe (R − B > 25,5 et R > 30,6), leur luminance moyenne, la part
// des très clairs (luminance > 0,75), la largeur médiane des brins (2 × distance de chanfrein 3-4 au fond, sur l'axe des brins,
// /3), et les trous (4-connexes, non dorés, sans contact avec le bord, 4 px ≤ aire ≤ 10 cellules) qui vont à la classe de la
// majorité de leurs pixels : part = aire des trous / (matière de la classe + aire des trous), aire médiane pondérée par l'aire.
// usage : PROPAGER=1.5 node tools/banc/dentelle-classes.mjs sortie.json fichier.WxH.rgba:tic ...
import { readFileSync, writeFileSync } from 'node:fs';
import { Peau } from '../../src/v2/peau.js';
import { creerScenario, NEUF_GRAINS } from '../../src/v2/scenario.js';
const src = readFileSync(new URL('./dentelle-moi.mjs', import.meta.url), 'utf8');
const a0 = src.indexOf('const ANALYSE = `') + 'const ANALYSE = `'.length, b0 = src.indexOf('};`;', a0) + 2;
globalThis.window = globalThis; (0, eval)(src.slice(a0, b0));

// le détail par groupe de classes, aux définitions de __moi (seuil d'aire amin, plafond pcel cellules)
export function parClasses(px, w, h, cl, cellPx, amin = 4, pcel = 10) {
  const N = w * h, M = new Uint8Array(N), L = new Float32Array(N);
  for (let i = 0; i < N; i++) { const r = px[4 * i], g = px[4 * i + 1], b = px[4 * i + 2]; L[i] = (0.3 * r + 0.5 * g + 0.2 * b) / 255; if (r - b > 25.5 && r > 30.6) M[i] = 1; }
  const Dt = new Int32Array(N), BIG = 1 << 28;
  for (let i = 0; i < N; i++) Dt[i] = M[i] ? BIG : 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!Dt[i]) continue; let d = Dt[i];
    if (x > 0) d = Math.min(d, Dt[i - 1] + 3); if (y > 0) { d = Math.min(d, Dt[i - w] + 3); if (x > 0) d = Math.min(d, Dt[i - w - 1] + 4); if (x < w - 1) d = Math.min(d, Dt[i - w + 1] + 4); } Dt[i] = d; }
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) { const i = y * w + x; if (!Dt[i]) continue; let d = Dt[i];
    if (x < w - 1) d = Math.min(d, Dt[i + 1] + 3); if (y < h - 1) { d = Math.min(d, Dt[i + w] + 3); if (x < w - 1) d = Math.min(d, Dt[i + w + 1] + 4); if (x > 0) d = Math.min(d, Dt[i + w - 1] + 4); } Dt[i] = d; }
  const K = 4, mat = new Float64Array(K), lum = new Float64Array(K), clair = new Float64Array(K), ep = [[], [], [], []];
  for (let i = 0; i < N; i++) if (M[i] && cl[i] >= 0) { const c = cl[i]; mat[c]++; lum[c] += L[i]; if (L[i] > 0.75) clair[c]++; }
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (!M[i] || cl[i] < 0) continue; const d = Dt[i];
    if (d >= Dt[i - 1] && d >= Dt[i + 1] && d >= Dt[i - w] && d >= Dt[i + w]) ep[cl[i]].push(2 * d / 3); }
  const lab = new Int32Array(N), pile = new Int32Array(N); let sp = 0;
  const pousser = i => { if (!M[i] && lab[i] === 0) { lab[i] = -1; pile[sp++] = i; } };
  for (let x = 0; x < w; x++) { pousser(x); pousser((h - 1) * w + x); } for (let y = 0; y < h; y++) { pousser(y * w); pousser(y * w + w - 1); }
  while (sp > 0) { const i = pile[--sp], x = i % w; if (x > 0) pousser(i - 1); if (x < w - 1) pousser(i + 1); if (i >= w) pousser(i - w); if (i < N - w) pousser(i + w); }
  const trous = []; let n = 0;
  for (let i0 = 0; i0 < N; i0++) {
    if (M[i0] || lab[i0] !== 0) continue;
    n++; let aire = 0; const votes = new Int32Array(K + 1); sp = 0; lab[i0] = n; pile[sp++] = i0;
    while (sp > 0) { const i = pile[--sp], x = i % w; aire++; votes[cl[i] + 1]++;
      if (x > 0 && !M[i - 1] && lab[i - 1] === 0) { lab[i - 1] = n; pile[sp++] = i - 1; }
      if (x < w - 1 && !M[i + 1] && lab[i + 1] === 0) { lab[i + 1] = n; pile[sp++] = i + 1; }
      if (i >= w && !M[i - w] && lab[i - w] === 0) { lab[i - w] = n; pile[sp++] = i - w; }
      if (i < N - w && !M[i + w] && lab[i + w] === 0) { lab[i + w] = n; pile[sp++] = i + w; } }
    let bc = 0, bv = -1; for (let c = 0; c <= K; c++) if (votes[c] > bv) { bv = votes[c]; bc = c; }
    trous.push({ aire, classe: bc - 1 });
  }
  const cap = pcel > 0 ? pcel * cellPx : Infinity, med = v => { if (!v.length) return 0; const s = v.slice().sort((p, q) => p - q); return +s[Math.floor(0.5 * s.length)].toFixed(2); };
  const groupe = ids => {
    const m = ids.reduce((s, c) => s + mat[c], 0), l = ids.reduce((s, c) => s + lum[c], 0), cc = ids.reduce((s, c) => s + clair[c], 0);
    const g = trous.filter(t => ids.includes(t.classe) && t.aire >= amin && t.aire <= cap), aT = g.reduce((s, t) => s + t.aire, 0);
    const tailles = g.map(t => t.aire).sort((p, q) => p - q); let acc = 0, pond = 0; for (const t of tailles) { acc += t; if (acc >= aT / 2) { pond = t; break; } }
    return { matiere: m, lumMoy: m ? +(l / m).toFixed(3) : 0, partClaire: m ? +(cc / m).toFixed(4) : 0, epMed: med([].concat(...ids.map(c => ep[c]))),
      trous: g.length, aireTrous: aT, part: +(aT / Math.max(1, m + aT)).toFixed(4), pond };
  };
  return { tissu: groupe([0]), veines: groupe([1]), troncs: groupe([2, 3]), franc: groupe([3]), tout: groupe([0, 1, 2, 3]) };
}

if (process.argv[1] && process.argv[1].endsWith('dentelle-classes.mjs')) {
  const [sortie, ...args] = process.argv.slice(2);
  const travaux = args.map(s => { const [f, t] = s.split(':'); return { f, tic: +t }; }).sort((p, q) => p.tic - q.tic);
  const CELL = 8, sc = creerScenario(NEUF_GRAINS); sc.scripte = true; const M = sc.monde;
  const peau = new Peau({ W: M.W, H: M.H, cell: CELL });
  const DISQUE = [(NEUF_GRAINS.centre[0] + 0.5) * CELL, (NEUF_GRAINS.centre[1] + 0.5) * CELL, (NEUF_GRAINS.rayon + 0.5) * CELL];
  const DXk = [1, 0, 1, -1], DYk = [0, 1, 1, 1], res = {};
  for (const { f, tic } of travaux) {
    while (M.tick < tic) sc.tic();
    if (M.tick !== tic) throw new Error('tic dépassé ' + M.tick + ' > ' + tic);
    peau.tic(M, true);
    const W = M.W, P = peau, cl = new Int8Array(M.W * M.H).fill(-1), dmax = new Float32Array(M.W * M.H), nCel = [0, 0, 0, 0];
    for (let a = 0; a < M.n; a++) { const i = M.list[a]; for (let k = 0; k < 4; k++) { const d = M.D[4 * i + k]; if (!(d >= P.R.Dvis) || Math.floor(P.aretes[4 * i + k]) < 1) continue; const j = i + DXk[k] + W * DYk[k]; if (d > dmax[i]) dmax[i] = d; if (d > dmax[j]) dmax[j] = d; } }
    for (let a = 0; a < M.n; a++) { const i = M.list[a]; const d = dmax[i]; cl[i] = d >= 1000 ? 3 : d >= 200 ? 2 : d > 0 ? 1 : 0; nCel[cl[i]]++; }
    const m = f.match(/\.(\d+)x(\d+)\.rgba$/), w = +m[1], h = +m[2];
    const z = Math.min(w, h) / (2 * DISQUE[2] + 36), vx = DISQUE[0], vy = DISQUE[1], out = new Int8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const X = vx + (x + 0.5 - w / 2) / z, Y = vy + (y + 0.5 - h / 2) / z, l = P.versLogique(X, Y), cx = Math.floor(l[0] / CELL), cy = Math.floor(l[1] / CELL);
      out[y * w + x] = cx >= 0 && cy >= 0 && cx < W && cy < M.H ? cl[cy * W + cx] : -1;
    }
    if (process.env.PROPAGER) {
      const R = Math.round(Number(process.env.PROPAGER) * 8 * z), dist = new Int16Array(w * h).fill(-1), file = new Int32Array(w * h); let t0 = 0, t1 = 0;
      for (let i = 0; i < w * h; i++) if (out[i] >= 0) { dist[i] = 0; file[t1++] = i; }
      while (t0 < t1) { const i = file[t0++], x = i % w, d = dist[i]; if (d >= R) continue;
        for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i >= w ? i - w : -1, i < w * h - w ? i + w : -1]) if (j >= 0 && dist[j] < 0) { dist[j] = d + 1; out[j] = out[i]; file[t1++] = j; } }
    }
    const px = new Uint8Array(readFileSync(f)), cellPx = (8 * z) ** 2;
    const r = window.__moi(px, w, h, out, cellPx, [4, 9], [10, 32, 0]);
    r.nCel = nCel; r.tic = tic; r.z = +z.toFixed(5);
    r.classes = parClasses(px, w, h, out, cellPx, 4, 10);
    res[f.split('/').pop().replace(/\.\d+x\d+\.rgba$/, '')] = r;
    console.error('fait', f.split('/').pop(), 'tic', tic, 'nCel', nCel.join(','));
  }
  writeFileSync(sortie, JSON.stringify(res));
}
