// Mesure de la dentelle du contradicteur (indépendante de tools/banc/peau-dentelle.mjs), la même pour la v1 et la v2, sur l'image
// finale telle qu'elle sort de la toile (halo compris), à la même définition.
//   matière : pixel doré, R − B > 0,10 et R > 0,12 (règle des verdicts) ; on donne aussi une matière « vive » (luminance > 0,25).
//   trou    : composante 4-connexe de pixels non dorés qui ne rejoint pas le bord de l'image (entourée de matière), d'aire
//             amin ≤ aire ≤ plafond. Plafonds : 600 px, 2000 px et sans plafond (à 823 × 707 ; mis à l'échelle de l'aire d'une
//             cellule de la v2 pour les autres définitions) : un plafond écarte les grandes boucles du réseau (le fond enfermé
//             entre deux veines), qui ne sont pas des trous de dentelle.
//   enveloppe : matière + trous retenus (la même définition pour v1 et v2).
//   part des trous = aire des trous / aire de l'enveloppe ; trous par cellule = nombre de trous / (aire de l'enveloppe / aire d'une
//             cellule de la v2 à cette définition) ; v2 : aussi trous par cellule vivante de la classe.
//   v2, classes : la cellule vivante sous le pixel (versLogique) : tissu (aucune veine montrée), veine (D < 200), tronc (D ≥ 200),
//             tronc franc (D ≥ 1000) ; un trou va à la classe de la majorité de ses pixels.
//   tons : couleur moyenne et luminance des pixels dorés, part des pixels dorés très clairs (luminance > 0,75), largeur des brins
//             (distance au fond, médiane, sur les pixels dorés : transformée de distance de chanfrein 3-4).
import { outils } from './peau-outils.mjs';

const ANALYSE = `window.__moi = function(px, w, h, classe, cellPx, amins, plafondsCel){
  const N = w*h, M = new Uint8Array(N), V = new Uint8Array(N);
  let sr = 0, sg = 0, sb = 0, sl = 0, nG = 0, clair = 0; const lums = [];
  for(let i = 0; i < N; i++){ const r = px[4*i], g = px[4*i+1], b = px[4*i+2], l = (0.3*r + 0.5*g + 0.2*b)/255;
    if(r - b > 25.5 && r > 30.6){ M[i] = 1; nG++; sr += r; sg += g; sb += b; sl += l; if(l > 0.75) clair++; if((i % 7) === 0) lums.push(l); }
    if(l > 0.25 && r > b) V[i] = 1; }
  lums.sort((a, b) => a - b);
  const pc = f => lums.length ? +lums[Math.min(lums.length - 1, Math.floor(f*lums.length))].toFixed(3) : 0;
  // largeur des brins : distance de chanfrein (3-4) au plus proche pixel non doré, sur les pixels dorés
  const Dt = new Int32Array(N); const BIG = 1 << 28;
  for(let i = 0; i < N; i++) Dt[i] = M[i] ? BIG : 0;
  for(let y = 0; y < h; y++) for(let x = 0; x < w; x++){ const i = y*w + x; if(!Dt[i]) continue; let d = Dt[i];
    if(x > 0) d = Math.min(d, Dt[i-1] + 3); if(y > 0){ d = Math.min(d, Dt[i-w] + 3); if(x > 0) d = Math.min(d, Dt[i-w-1] + 4); if(x < w-1) d = Math.min(d, Dt[i-w+1] + 4); } Dt[i] = d; }
  for(let y = h-1; y >= 0; y--) for(let x = w-1; x >= 0; x--){ const i = y*w + x; if(!Dt[i]) continue; let d = Dt[i];
    if(x < w-1) d = Math.min(d, Dt[i+1] + 3); if(y < h-1){ d = Math.min(d, Dt[i+w] + 3); if(x < w-1) d = Math.min(d, Dt[i+w+1] + 4); if(x > 0) d = Math.min(d, Dt[i+w-1] + 4); } Dt[i] = d; }
  // épaisseur locale : 2 × distance au fond sur l'axe des brins (maxima locaux de la distance)
  const ep = [];
  for(let y = 1; y < h-1; y++) for(let x = 1; x < w-1; x++){ const i = y*w + x; if(!M[i]) continue; const d = Dt[i];
    if(d >= Dt[i-1] && d >= Dt[i+1] && d >= Dt[i-w] && d >= Dt[i+w]) ep.push(2*d/3); }
  ep.sort((a, b) => a - b);
  const epc = f => ep.length ? +ep[Math.min(ep.length - 1, Math.floor(f*ep.length))].toFixed(2) : 0;
  // fond : non doré relié au bord
  const lab = new Int32Array(N), pile = new Int32Array(N); let sp = 0;
  const pousser = i => { if(!M[i] && lab[i] === 0){ lab[i] = -1; pile[sp++] = i; } };
  for(let x = 0; x < w; x++){ pousser(x); pousser((h-1)*w + x); } for(let y = 0; y < h; y++){ pousser(y*w); pousser(y*w + w - 1); }
  while(sp > 0){ const i = pile[--sp], x = i % w; if(x > 0) pousser(i-1); if(x < w-1) pousser(i+1); if(i >= w) pousser(i-w); if(i < N-w) pousser(i+w); }
  const K = 4, trous = []; let n = 0;
  for(let i0 = 0; i0 < N; i0++){
    if(M[i0] || lab[i0] !== 0) continue;
    n++; let aire = 0; const votes = new Int32Array(K + 1); sp = 0; lab[i0] = n; pile[sp++] = i0;
    while(sp > 0){ const i = pile[--sp], x = i % w; aire++; votes[(classe ? classe[i] : 0) + 1]++;
      if(x > 0 && !M[i-1] && lab[i-1] === 0){ lab[i-1] = n; pile[sp++] = i-1; }
      if(x < w-1 && !M[i+1] && lab[i+1] === 0){ lab[i+1] = n; pile[sp++] = i+1; }
      if(i >= w && !M[i-w] && lab[i-w] === 0){ lab[i-w] = n; pile[sp++] = i-w; }
      if(i < N-w && !M[i+w] && lab[i+w] === 0){ lab[i+w] = n; pile[sp++] = i+w; } }
    let bc = 0, bv = -1; for(let c = 0; c <= K; c++) if(votes[c] > bv){ bv = votes[c]; bc = c; }
    trous.push({ aire, classe: bc - 1 });
  }
  // matière par classe
  const matC = new Float64Array(K), matTot = nG;
  if(classe){ for(let i = 0; i < N; i++) if(M[i] && classe[i] >= 0) matC[classe[i]]++; }
  const res = { toile: [w, h], cellPx: +cellPx.toFixed(1), matiere: nG, vive: 0, couleur: nG ? [+(sr/nG).toFixed(1), +(sg/nG).toFixed(1), +(sb/nG).toFixed(1)] : null,
    lumMoy: nG ? +(sl/nG).toFixed(3) : 0, lumP: [pc(0.1), pc(0.5), pc(0.9)], partClaire: +(clair/Math.max(1, nG)).toFixed(4),
    epaisseurPx: [epc(0.25), epc(0.5), epc(0.75), epc(0.9)], epaisseurCel: [+(epc(0.5)/Math.sqrt(cellPx)).toFixed(3)], mesures: {} };
  for(let i = 0; i < N; i++) if(V[i]) res.vive++;
  res.plusGrands = trous.map(t => t.aire).sort((a, b) => b - a).slice(0, 12);
  res.trousBruts = trous.length;
  for(const amin of amins) for(const pcel of plafondsCel){
    const cap = pcel > 0 ? pcel*cellPx : Infinity;
    const g = trous.filter(t => t.aire >= amin && t.aire <= cap);
    const aT = g.reduce((s, t) => s + t.aire, 0);
    const tailles = g.map(t => t.aire).sort((a, b) => a - b);
    const q = f => tailles.length ? tailles[Math.min(tailles.length - 1, Math.floor(f*tailles.length))] : 0;
    // pondéré par l'aire : la taille du trou où tombe un pixel de trou pris au hasard
    let acc = 0, mPond = 0; for(const t of tailles){ acc += t; if(acc >= aT/2){ mPond = t; break; } }
    const env = matTot + aT;
    const r = { trous: g.length, aireTrous: aT, enveloppe: env, part: +(aT/Math.max(1, env)).toFixed(4), parCellule: +(g.length/Math.max(1e-9, env/cellPx)).toFixed(4),
      aireMediane: q(0.5), aireP90: q(0.9), aireMedianePonderee: mPond };
    if(classe){
      r.classes = [];
      for(let c = 0; c < K; c++){ const gc = g.filter(t => t.classe === c); const a = gc.reduce((s, t) => s + t.aire, 0), e = matC[c] + a;
        r.classes.push({ c, trous: gc.length, aireTrous: a, matiere: matC[c], part: +(a/Math.max(1, e)).toFixed(4), parCellule: +(gc.length/Math.max(1e-9, e/cellPx)).toFixed(4) }); }
      r.horsCorps = g.filter(t => t.classe < 0).length;
    }
    res.mesures[amin + '-' + (pcel > 0 ? pcel : 'inf')] = r;
  }
  return res;
};`;

// classe de chaque pixel (v2) : −1 hors du corps, 0 tissu, 1 veine (D < 200), 2 tronc (200 ≤ D < 1000), 3 tronc franc (D ≥ 1000)
const CLASSE = `(() => {
  const V = window.__v2, M = V.monde, P = V.peau, R = V.ren, C = P.cell, z = R.view[2], vx = R.view[0], vy = R.view[1];
  const W = M.W, cl = new Int8Array(M.W*M.H).fill(-1), DXk = [1, 0, 1, -1], DYk = [0, 1, 1, 1], dmax = new Float32Array(M.W*M.H);
  for(let a = 0; a < M.n; a++){ const i = M.list[a]; for(let k = 0; k < 4; k++){ const d = M.D[4*i + k]; if(!(d >= P.R.Dvis) || Math.floor(P.aretes[4*i + k]) < 1) continue; const j = i + DXk[k] + W*DYk[k]; if(d > dmax[i]) dmax[i] = d; if(d > dmax[j]) dmax[j] = d; } }
  const nCel = [0, 0, 0, 0];
  for(let a = 0; a < M.n; a++){ const i = M.list[a]; const d = dmax[i]; cl[i] = d >= 1000 ? 3 : d >= 200 ? 2 : d > 0 ? 1 : 0; nCel[cl[i]]++; }
  const c = document.querySelector('canvas'), w = c.width, h = c.height, out = new Int8Array(w*h);
  for(let y = 0; y < h; y++) for(let x = 0; x < w; x++){
    const X = vx + (x + 0.5 - w/2)/z, Y = vy + (y + 0.5 - h/2)/z, l = P.versLogique(X, Y), cx = Math.floor(l[0]/C), cy = Math.floor(l[1]/C);
    out[y*w + x] = cx >= 0 && cy >= 0 && cx < W && cy < M.H ? cl[cy*W + cx] : -1;
  }
  window.__nCel = nCel;
  return out;
})()`;

const SAISIR = (appel, classeExpr, cellPx, nom) => `(async () => {
  const c = document.querySelector('canvas'), orig = c.toBlob; let px = null;
  c.toBlob = function(cb, type, qual){ const t = document.createElement('canvas'); t.width = c.width; t.height = c.height; const g = t.getContext('2d'); g.drawImage(c, 0, 0); px = g.getImageData(0, 0, t.width, t.height).data; return orig.call(c, cb, type, qual); };
  try { await ${appel}; } finally { c.toBlob = orig; }
  const classe = ${classeExpr};
  const r = window.__moi(px, c.width, c.height, classe, ${cellPx}, [4, 9], [10, 32, 0]);
  r.nCel = window.__nCel || null; window.__nCel = null;
  return JSON.stringify(r);
})()`;

export default async (a) => {
  const { ev, erreurs } = outils(a);
  for (let i = 0; i < 40 && !(await a.eval('!!(window.__v2 || window.__g)')); i++) await a.sleep(250);
  const v2 = await a.eval('!!window.__v2');
  await a.eval(ANALYSE);
  const q = new URLSearchParams(await a.eval('location.search'));
  if (!v2) {
    // la v1 : boîte « niveau » (défaut 0, la boîte I), intro passée, puis chaque durée de jeu demandée (cumulée)
    const niveau = Number(q.get('niveau') || 0), durees = (q.get('durees') || '5').split(',').map(Number);
    await a.sleep(1500);
    await a.eval(`window.__noBlurPause = true; window.__g.start(${niveau}); window.__g.skipIntro(); 1`);
    const toile = JSON.parse(await a.eval('JSON.stringify([document.querySelector("canvas").width, document.querySelector("canvas").height])'));
    const zV2 = Math.min(toile[0], toile[1]) / 716, cellPx = (8 * zV2) ** 2;
    const out = { page: 'v1', niveau, toile, cellPx: +cellPx.toFixed(1), etats: {} };
    let fait = 0;
    for (const d of durees) {
      await a.eval(`window.__g.advance(${d - fait}).then(() => 1)`); fait = d;
      await a.sleep(1500);
      const info = JSON.parse(await a.eval('JSON.stringify(window.__g.info())'));
      const nom = `moi-v1-${info.prof}-n${niveau}-${d}`;
      out.etats[d] = { info, ...JSON.parse(await a.eval(SAISIR(`window.__g.shot("${nom}")`, 'null', cellPx, nom))) };
    }
    out.erreurs = await erreurs();
    return out;
  }
  const { pret, aller } = outils(a);
  if (!(await pret())) return { erreurs: await erreurs() };
  const instants = (q.get('instants') || '300,577').split(',').map(Number);
  const phases = (q.get('phases') || '0.25,0.8').split(',').map(Number);
  await ev('__v2.recommencer(true)');
  const info = await ev('(({ profil, agents, toile, piste }) => ({ profil, agents, toile, piste }))(__v2.info())');
  const phase = async p => { const n = await ev(`Math.round((((${p} - __v2.peau.phase) % 1 + 1) % 1) * 360)`); if (n > 0) await ev(`__v2.avancer(${n} / 60)`); return ev('+__v2.peau.phase.toFixed(3)'); };
  const out = { page: 'v2', info, instants: {} };
  for (const t of instants) {
    await aller(t, 4);
    for (const p of phases) {
      const ph = await phase(p);
      await ev('__v2.vue()');
      const cellPx = (8 * (await ev('__v2.ren.view[2]'))) ** 2;
      const nom = `moi-v2-${info.profil}-${info.agents}-${t}-${Math.round(p * 100)}`;
      out.instants[`${t}-${p}`] = { tic: await ev('__v2.monde.tick'), phase: ph, ...JSON.parse(await a.eval(SAISIR(`__v2.capture("${nom}")`, CLASSE, cellPx, nom))) };
    }
  }
  out.erreurs = await erreurs();
  return out;
};
