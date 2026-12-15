// Dentelle : combien la matière a de trous, sur l'image telle qu'on la voit (halo compris), pour la v2 (v2.html) comme pour la
// v1 (index.html, l'état de tools/banc/fumee.mjs : boîte I, intro passée, 5 s de jeu), à la même définition.
//   v2, téléphone 262 144 : node tools/conteneur.mjs tools/banc/peau-dentelle.mjs --page v2.html --requete "mute&touch&dpr=2.6" --largeur 839 --hauteur 802
//   v2, ordinateur        : node tools/conteneur.mjs tools/banc/peau-dentelle.mjs --page v2.html --requete "mute" --largeur 1280 --hauteur 720
//   v1, téléphone         : node tools/conteneur.mjs tools/banc/peau-dentelle.mjs --page index.html --requete "mute&touch&dpr=2.6" --largeur 839 --hauteur 802
//   v1, ordinateur        : node tools/conteneur.mjs tools/banc/peau-dentelle.mjs --page index.html --requete "mute" --largeur 1280 --hauteur 720
//   options de la requête (v2) : instants (défaut 300,577), phases (défaut 0.25), regler (réglages du pilote, clé=valeur séparées par des virgules)
// La mesure (la même pour les deux pages) :
//   matière   un pixel doré : R − B > 0,10 et R > 0,12 (la règle des verdicts des passes 2 et 3), sur l'image finale ;
//   trou      une plage de pixels non dorés (4-connexes) qui ne touche pas le bord de l'image par des pixels non dorés : elle est
//             entourée de matière ; on ne compte que les plages d'au moins `amin` pixels (4 : le bruit du JPEG n'en fait pas) ;
//   enveloppe v2 : les pixels qui montrent une cellule vivante (versLogique du pixel tombe dans une cellule vivante) ; v1 : la
//             matière et ses trous (il n'y a pas de cellules) ;
//   grandeurs part des trous = aire des trous / aire de l'enveloppe ; trous par cellule = nombre de trous / nombre de cellules
//             vivantes (v2) ou / (aire de l'enveloppe ÷ aire d'une cellule de la v2 à cette définition, (8 × zoom)² pixels) (v1).
//             En v2, un trou va à la classe de la cellule que montrent la plupart de ses pixels : tissu (aucune veine montrée),
//             veine, tronc (veine de conductance ≥ 200) ; « veines » compte veines et troncs. On donne aussi, pour la v2, la part
//             des trous rapportée à la matière et ses trous (la définition de la v1).
// Captures : shots/dentelle-<v1|v2>-<profil>[-<agents>-<t>].jpg (l'image mesurée) et -trous.jpg (matière en or, trous en cyan).
import { outils } from './peau-outils.mjs';

// le cœur de la mesure, injecté dans la page : px (RGBA, lignes de haut en bas), classe (Int8Array : −1 hors de l'enveloppe, sinon
// la classe de la cellule montrée ; null : l'enveloppe est la matière et ses trous)
export const ANALYSE = `window.__trous = function(px, w, h, classe, nClasses, amin, cellulePx){
  const N = w*h, M = new Uint8Array(N);
  for(let i = 0; i < N; i++){ const r = px[4*i], b = px[4*i + 2]; M[i] = (r - b > 25.5 && r > 30.6) ? 1 : 0; }
  // fond : les pixels non dorés reliés au bord
  const lab = new Int32Array(N).fill(0), pile = new Int32Array(N);
  let sp = 0;
  const pousser = i => { if(!M[i] && lab[i] === 0){ lab[i] = -1; pile[sp++] = i; } };
  for(let x = 0; x < w; x++){ pousser(x); pousser((h - 1)*w + x); }
  for(let y = 0; y < h; y++){ pousser(y*w); pousser(y*w + w - 1); }
  while(sp > 0){ const i = pile[--sp], x = i % w; if(x > 0) pousser(i - 1); if(x < w - 1) pousser(i + 1); if(i >= w) pousser(i - w); if(i < N - w) pousser(i + w); }
  // les trous : plages non dorées restantes
  const trous = [];
  let n = 0;
  for(let i0 = 0; i0 < N; i0++){
    if(M[i0] || lab[i0] !== 0) continue;
    n++; let aire = 0; const votes = new Int32Array(nClasses + 1); sp = 0; lab[i0] = n; pile[sp++] = i0;
    while(sp > 0){
      const i = pile[--sp], x = i % w; aire++;
      votes[classe ? classe[i] + 1 : 1]++;
      const v = [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i >= w ? i - w : -1, i < N - w ? i + w : -1];
      for(const j of v) if(j >= 0 && !M[j] && lab[j] === 0){ lab[j] = n; pile[sp++] = j; }
    }
    let bc = 0, bv = -1; for(let c = 0; c <= nClasses; c++) if(votes[c] > bv){ bv = votes[c]; bc = c; }
    trous.push({ aire, classe: bc - 1 });
  }
  const garde = trous.filter(t => t.aire >= amin);
  // par classe : aire de l'enveloppe, de la matière, des trous, nombre de trous
  const K = nClasses, env = new Float64Array(K), mat = new Float64Array(K), aT = new Float64Array(K), nT = new Float64Array(K);
  let corps = 0, matTot = 0, envTot = 0;
  const grand = new Uint8Array(n + 1); for(let k = 0; k < trous.length; k++) grand[k + 1] = trous[k].aire >= amin ? 1 : 0;
  for(let i = 0; i < N; i++){
    const estTrou = !M[i] && lab[i] > 0 && grand[lab[i]];
    if(M[i] || estTrou) corps++;
    if(M[i]) matTot++;
    const c = classe ? classe[i] : (M[i] || estTrou ? 0 : -1);
    if(c < 0) continue;
    envTot++; env[c]++; if(M[i]) mat[c]++;
  }
  for(const t of garde){ if(t.classe >= 0){ aT[t.classe] += t.aire; nT[t.classe]++; } }
  const tailles = garde.map(t => t.aire).sort((u, v) => u - v), med = tailles.length ? tailles[tailles.length >> 1] : 0;
  return { env: Array.from(env), mat: Array.from(mat), aireTrous: Array.from(aT), nTrous: Array.from(nT), envTot, matTot, corps,
    trousTot: garde.length, aireTrousTot: garde.reduce((s, t) => s + t.aire, 0), trousHors: garde.filter(t => t.classe < 0).length,
    medianeTrou: med, cellulePx, lab, M };
};`;

// image du résultat : matière en or, trous en cyan, enveloppe (v2) en gris sombre
export const IMAGE = `window.__imageTrous = function(r, w, h, classe){
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'), im = g.createImageData(w, h), grand = new Uint8Array(r.lab.length);
  for(let i = 0; i < w*h; i++){
    const o = 4*i; let col = [0, 0, 0];
    if(classe && classe[i] >= 0) col = [40, 40, 48];
    if(r.M[i]) col = [255, 190, 60];
    else if(r.lab[i] > 0) col = [0, 220, 255];
    im.data[o] = col[0]; im.data[o + 1] = col[1]; im.data[o + 2] = col[2]; im.data[o + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  return c;
};`;

// classe de la cellule que montre chaque pixel de la toile (v2) : −1 morte, 0 tissu, 1 veine, 2 tronc (D ≥ 200)
export const CLASSE = `(() => {
    const V = window.__v2, M = V.monde, P = V.peau, R = V.ren, C = P.cell, z = R.view[2], vx = R.view[0], vy = R.view[1];
    const W = M.W, cl = new Int8Array(M.W*M.H).fill(-1), DXk = [1, 0, 1, -1], DYk = [0, 1, 1, 1], dmax = new Float32Array(M.W*M.H);
    for(let a = 0; a < M.n; a++){ const i = M.list[a]; for(let k = 0; k < 4; k++){ const d = M.D[4*i + k]; if(!(d >= P.R.Dvis) || Math.floor(P.aretes[4*i + k]) < 1) continue; const j = i + DXk[k] + W*DYk[k]; if(d > dmax[i]) dmax[i] = d; if(d > dmax[j]) dmax[j] = d; } }
    for(let a = 0; a < M.n; a++){ const i = M.list[a]; cl[i] = dmax[i] >= 200 ? 2 : dmax[i] > 0 ? 1 : 0; }
    const c = document.querySelector('canvas'), w = c.width, h = c.height, out = new Int8Array(w*h);
    for(let y = 0; y < h; y++) for(let x = 0; x < w; x++){
      const X = vx + (x + 0.5 - w/2)/z, Y = vy + (y + 0.5 - h/2)/z, l = P.versLogique(X, Y), cx = Math.floor(l[0]/C), cy = Math.floor(l[1]/C);
      out[y*w + x] = cx >= 0 && cy >= 0 && cx < W && cy < M.H ? cl[cy*W + cx] : -1;
    }
    return out;
  })()`;
// nombre de cellules vivantes de chaque classe (tissu, veine, tronc)
export const NCEL = `(() => { const V = window.__v2, M = V.monde, P = V.peau, W = M.W, DXk = [1, 0, 1, -1], DYk = [0, 1, 1, 1], dmax = new Float32Array(M.W*M.H);
        for(let a = 0; a < M.n; a++){ const i = M.list[a]; for(let k = 0; k < 4; k++){ const d = M.D[4*i + k]; if(!(d >= P.R.Dvis) || Math.floor(P.aretes[4*i + k]) < 1) continue; const j = i + DXk[k] + W*DYk[k]; if(d > dmax[i]) dmax[i] = d; if(d > dmax[j]) dmax[j] = d; } }
        const n = [0, 0, 0]; for(let a = 0; a < M.n; a++){ const i = M.list[a]; n[dmax[i] >= 200 ? 2 : dmax[i] > 0 ? 1 : 0]++; } return n; })()`;
// saisit les pixels de la toile au moment où la page l'envoie à toBlob (juste après son rendu), mesure les trous et dépose l'image
// des trous (shots/<nom>-trous.jpg). appel : une expression qui fait la capture ; classeExpr : CLASSE ou 'null'
export const saisir = (a, appel, nom, classeExpr, nClasses, amin, cellulePx) => a.eval(`(async () => {
    const c = document.querySelector('canvas'), orig = c.toBlob;
    let px = null;
    c.toBlob = function(cb, type, qual){ const t = document.createElement('canvas'); t.width = c.width; t.height = c.height; const g = t.getContext('2d'); g.drawImage(c, 0, 0); px = g.getImageData(0, 0, t.width, t.height).data; return orig.call(c, cb, type, qual); };
    try { await ${appel}; } finally { c.toBlob = orig; }
    const w = c.width, h = c.height, classe = ${classeExpr};
    const r = window.__trous(px, w, h, classe, ${nClasses}, ${amin}, ${cellulePx});
    const im = window.__imageTrous(r, w, h, classe);
    const b = await new Promise(ok => im.toBlob(ok, 'image/jpeg', 0.9));
    await fetch('/__shot/${nom}-trous', { method: 'POST', body: b });
    delete r.lab; delete r.M;
    r.toile = [w, h];
    return JSON.stringify(r);
  })()`).then(JSON.parse);
// la mesure de la v2 sur l'image présente (capture nom) : par classe (tissu, veines, troncs) et en tout
export async function mesurerV2(a, ev, nom, amin = 4) {
  const arr = x => +x.toFixed(4);
  const cellulePx = (8 * (await ev('__v2.ren.view[2]'))) ** 2;
  const r = await saisir(a, `__v2.capture("${nom}")`, nom, CLASSE, 3, amin, cellulePx);
  const nCel = await ev(NCEL);
  const cl = (k, nom2) => ({ classe: nom2, cellules: nCel[k], enveloppe: r.env[k], trous: r.nTrous[k], aireTrous: r.aireTrous[k],
    partTrous: arr(r.aireTrous[k] / Math.max(1, r.env[k])), trousParCellule: arr(r.nTrous[k] / Math.max(1, nCel[k])) });
  const veines = { classe: 'veines (veine et tronc)', cellules: nCel[1] + nCel[2], enveloppe: r.env[1] + r.env[2], trous: r.nTrous[1] + r.nTrous[2], aireTrous: r.aireTrous[1] + r.aireTrous[2] };
  veines.partTrous = arr(veines.aireTrous / Math.max(1, veines.enveloppe)); veines.trousParCellule = arr(veines.trous / Math.max(1, veines.cellules));
  const nTot = nCel[0] + nCel[1] + nCel[2], tT = r.nTrous[0] + r.nTrous[1] + r.nTrous[2], aTT = r.aireTrous[0] + r.aireTrous[1] + r.aireTrous[2];
  return { tic: await ev('__v2.monde.tick'), phase: await ev('+__v2.peau.phase.toFixed(3)'), cellulePx: arr(cellulePx), toile: r.toile,
    total: { cellules: nTot, enveloppe: r.envTot, trous: tT, aireTrous: aTT, partTrous: arr(aTT / Math.max(1, r.envTot)), trousParCellule: arr(tT / Math.max(1, nTot)),
      partTrousCorps: arr(r.aireTrousTot / Math.max(1, r.corps)), trousHorsEnveloppe: r.trousHors, medianeTrou: r.medianeTrou },
    tissu: cl(0, 'tissu'), veines, troncs: cl(2, 'troncs (D ≥ 200)') };
}

export default async (a) => {
  const { ev, erreurs } = outils(a);
  for (let i = 0; i < 40 && !(await a.eval('!!(window.__v2 || window.__g)')); i++) await a.sleep(250);
  const v2 = await a.eval('!!window.__v2');
  await a.eval(ANALYSE); await a.eval(IMAGE);
  const q = new URLSearchParams(await a.eval('location.search'));
  const amin = Number(q.get('amin') || 4);
  const arr = x => +x.toFixed(4);
  if (!v2) {
    // la v1, dans l'état de fumee.mjs
    await a.sleep(1500);
    await a.eval('window.__noBlurPause = true; window.__g.start(0); window.__g.skipIntro(); 1');
    await a.eval('window.__g.advance(5).then(() => 1)');
    await a.sleep(1500);
    const info = JSON.parse(await a.eval('JSON.stringify(window.__g.info())'));
    const toile = JSON.parse(await a.eval('JSON.stringify([document.querySelector("canvas").width, document.querySelector("canvas").height])'));
    // aire d'une cellule de la v2 à cette définition : le zoom de la v2 cadre la boîte ronde (2 × 340 + 36 unités) dans le plus petit
    // côté de la toile
    const zV2 = Math.min(toile[0], toile[1]) / 716, cellulePx = (8 * zV2) ** 2;
    const nom = `dentelle-v1-${info.prof}`;
    const r = await saisir(a, `window.__g.shot("${nom}")`, nom, 'null', 1, amin, cellulePx);
    const cellules = r.envTot / cellulePx;
    return { page: 'v1', info, toile, cellulePx: arr(cellulePx), enveloppe: r.envTot, matiere: r.matTot, trous: r.trousTot, aireTrous: r.aireTrousTot,
      partTrous: arr(r.aireTrousTot / Math.max(1, r.envTot)), trousParCellule: arr(r.trousTot / Math.max(1e-9, cellules)), medianeTrou: r.medianeTrou, erreurs: await erreurs() };
  }
  const { pret, aller } = outils(a);
  if (!(await pret())) return { erreurs: await erreurs() };
  const instants = (q.get('instants') || '300,577').split(',').map(Number);
  const phases = (q.get('phases') || '0.25').split(',').map(Number);
  const reg = Object.fromEntries((q.get('regler') || '').split(',').filter(kv => kv.includes('=')).map(kv => [kv.split('=')[0], Number(kv.split('=')[1])]));
  await ev('__v2.recommencer(true)');
  if (Object.keys(reg).length) await ev(`__v2.regler(${JSON.stringify(reg)})`);
  const info = await ev('__v2.info()');
  delete info.erreurs; delete info.carte;
  const phase = async p => { const n = await ev(`Math.round((((${p} - __v2.peau.phase) % 1 + 1) % 1) * 360)`); if (n > 0) await ev(`__v2.avancer(${n} / 60)`); return ev('+__v2.peau.phase.toFixed(3)'); };
  const out = { page: 'v2', info, instants: {} };
  for (const t of instants) {
    await aller(t, 4);
    for (const p of phases) {
      await phase(p);
      await ev('__v2.vue()');
      const nom = `dentelle-v2-${info.profil}-${info.agents}-${t}` + (phases.length > 1 ? `-${Math.round(p * 100)}` : '');
      out.instants[`${t}-${p}`] = await mesurerV2(a, ev, nom, amin);
    }
  }
  out.erreurs = await erreurs();
  return out;
};
