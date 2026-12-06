// Peau, passe 4 : le halo garde la matière dorée près de la matière. Sur l'image finale (halo compris), combien de pixels dorés sont
// à plus de 1,5 cellule de toute matière ? (consigne du 6 décembre : « presque aucun pixel doré au-delà de 1,5 cellule de la matière »)
//   matière   la matière seule sur fond noir (le mode des outils, sans gélose, halo ni grains) : luminance > 0,06, comme C4 ;
//   doré      sur l'image finale : R − B > 0,10 et R > 0,12 (la règle de C3 et des verdicts) ;
//   loin      un pixel doré dont la distance euclidienne (transformée exacte, en pixels) au pixel de matière le plus proche
//             dépasse 1,5 cellule (1,5 × 8 × zoom pixels) ; on compte dans la boîte ronde (le verre a son compte dans C4).
// Partie de référence ; à chaque instant la peau repart de zéro et s'installe 4 s, puis chaque phase du pouls demandée.
//   powershell -ExecutionPolicy Bypass -File tools\banc.ps1 -Script tools\banc\peau-halo.mjs -Page v2.html
//     -Requete "mute&touch&dpr=2.6&instants=300" -Largeur 839 -Hauteur 802
//   options : instants (défaut 300,577), phases (défaut 0.25,0.8), cellules (le seuil, défaut 1,5), regler (réglages du pilote)
// Captures : shots/peau-halo-<profil>-<agents>-<t>-<phase × 100>.jpg : l'image finale, et en magenta les pixels dorés loin de la matière.
import { outils } from './peau-outils.mjs';

// injecté dans la page : saisit l'image (matière seule, puis finale) au moment où la page l'envoie à toBlob, juste après son rendu
const MESURE = `window.__halo = async function(nom, seuil){
  const V = window.__v2, P = V.peau.P, c = document.querySelector('canvas'), orig = c.toBlob;
  const saisir = async (seule, n) => {
    let px = null; const avant = P.matiere[3]; P.matiere[3] = seule ? 1 : 0;
    c.toBlob = function(cb, type, q){ const t = document.createElement('canvas'); t.width = c.width; t.height = c.height; const g = t.getContext('2d'); g.drawImage(c, 0, 0); px = g.getImageData(0, 0, t.width, t.height).data; return orig.call(c, cb, type, q); };
    try { await V.capture(n); } finally { c.toBlob = orig; P.matiere[3] = avant; }
    return px;
  };
  const ms = await saisir(true, nom + '-seule'), im = await saisir(false, nom + '-image');
  const w = c.width, h = c.height, N = w*h, z = V.ren.view[2], INF = 1e20;
  // distance au carré à la matière la plus proche : Felzenszwalb et Huttenlocher, colonnes puis lignes
  const D = new Float64Array(N);
  for(let i = 0; i < N; i++){ const o = 4*i; D[i] = (0.3*ms[o] + 0.5*ms[o + 1] + 0.2*ms[o + 2])/255 > 0.06 ? 0 : INF; }
  const n0 = Math.max(w, h), f = new Float64Array(n0), d = new Float64Array(n0), v = new Int32Array(n0), zz = new Float64Array(n0 + 1);
  const ligne = n => { let k = 0; v[0] = 0; zz[0] = -INF; zz[1] = INF;
    for(let q = 1; q < n; q++){ let s; for(;;){ const p = v[k]; s = ((f[q] + q*q) - (f[p] + p*p))/(2*q - 2*p); if(s <= zz[k] && k > 0) k--; else break; }
      if(s <= zz[k]){ v[k] = q; zz[k + 1] = INF; continue; } k++; v[k] = q; zz[k] = s; zz[k + 1] = INF; }
    k = 0; for(let q = 0; q < n; q++){ while(zz[k + 1] < q) k++; const p = v[k]; d[q] = (q - p)*(q - p) + f[p]; } };
  for(let x = 0; x < w; x++){ for(let y = 0; y < h; y++) f[y] = D[y*w + x]; ligne(h); for(let y = 0; y < h; y++) D[y*w + x] = d[y]; }
  for(let y = 0; y < h; y++){ for(let x = 0; x < w; x++) f[x] = D[y*w + x]; ligne(w); for(let x = 0; x < w; x++) D[y*w + x] = d[x]; }
  // la boîte ronde (la vue entière la centre) : rayon (42 + 0,5) cellules
  const cx = w/2 - 0.5, cy = h/2 - 0.5, R = 42.5*8*z - 2, r = seuil*8*z, r1 = 8*z;
  let dores = 0, loin = 0, loin1 = 0, dmax = 0, matiere = 0;
  const out = new Uint8ClampedArray(im);
  for(let y = 0; y < h; y++) for(let x = 0; x < w; x++){
    const i = y*w + x, o = 4*i;
    if(D[i] === 0) matiere++;
    if((x - cx)*(x - cx) + (y - cy)*(y - cy) > R*R) continue;
    if(!(im[o] - im[o + 2] > 25.5 && im[o] > 30.6)) continue;
    dores++; const dd = Math.sqrt(D[i]);
    if(dd > r1) loin1++;
    if(dd > r){ loin++; out[o] = 255; out[o + 1] = 0; out[o + 2] = 255; }
    if(dd > dmax && D[i] < INF) dmax = dd;
  }
  const t = document.createElement('canvas'); t.width = w; t.height = h; t.getContext('2d').putImageData(new ImageData(out, w, h), 0, 0);
  const b = await new Promise(ok => t.toBlob(ok, 'image/jpeg', 0.9));
  await fetch('/__shot/' + nom, { method: 'POST', body: b });
  return JSON.stringify({ toile: [w, h], pixelsParUnite: +z.toFixed(3), seuilPx: +r.toFixed(1), matiere, dores, loin, partLoin: +(loin/Math.max(1, dores)).toFixed(5),
    loinUneCellule: loin1, partLoinUneCellule: +(loin1/Math.max(1, dores)).toFixed(5), distanceMax: +(dmax/(8*z)).toFixed(2) });
};`;

export default async (a) => {
  const { ev, pret, erreurs, resume, aller } = outils(a);
  if (!(await pret())) return { erreurs: await erreurs() };
  await a.eval(MESURE);
  const q = new URLSearchParams(await a.eval('location.search'));
  const instants = (q.get('instants') || '300,577').split(',').map(Number);
  const phases = (q.get('phases') || '0.25,0.8').split(',').map(Number);
  const seuil = Number(q.get('cellules') || 1.5);
  await ev('__v2.recommencer(true)');
  // &regler=halo=0.8 : réglages du pilote (clé=valeur séparées par des virgules), pour un essai
  const reg = {};
  for (const kv of (q.get('regler') || '').split(',').filter(x => x.includes('='))) { const [k, v] = kv.split('='); reg[k] = Number(v); }
  if (Object.keys(reg).length) await ev(`__v2.regler(${JSON.stringify(reg)})`);
  const info = await ev('(({ profil, agents, toile, piste, finesse }) => ({ profil, agents, toile, piste, finesse }))(__v2.info())');
  const phase = async p => { const n = await ev(`Math.round((((${p} - __v2.peau.phase) % 1 + 1) % 1) * 360)`); if (n > 0) await ev(`__v2.avancer(${n} / 60)`); return ev('+__v2.peau.phase.toFixed(3)'); };
  const out = { info, seuilCellules: seuil, regler: reg, instants: {} };
  for (const t of instants) {
    await aller(t, 4);
    await ev('__v2.vue()');
    const etat = await resume();
    for (const p of phases) {
      const ph = await phase(p);
      const nom = `peau-halo-${info.profil}-${info.agents}-${t}-${Math.round(p * 100)}`;
      out.instants[`${t}-${p}`] = { tic: await ev('__v2.monde.tick'), cellules: etat.cellules, phase: ph, ...JSON.parse(await a.eval(`window.__halo(${JSON.stringify(nom)}, ${seuil})`)) };
    }
  }
  out.erreurs = await erreurs();
  return out;
};
