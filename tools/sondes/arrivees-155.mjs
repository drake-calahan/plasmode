// Sonde de la décision 155 (f) du J3 (défaut D5 du joueur neuf de S1-1 : « Mon bras s'arrête à deux doigts de l'autre, l'épingle
// s'efface comme si c'était fait » ; sa fumée : tests/sondes-s1.test.mjs) : où en est le corps quand une épingle est atteinte ? Elle
// joue un lieu, sans rien changer à la partie, avec les ordres du joueur neuf (« neuf » : Le détour, ses Appels relevés à la page à la
// graine 11) ou avec le Scripté du lieu, et relève à chaque épingle du joueur atteinte :
//   - occupee : une cellule du joueur est sur la cible (ou, pour un flocon, il en tient le compte : hors ici, genre « prendre ») ;
//   - reliee : elle est au corps relié à un cœur (tDelie −1) ;
//   - trou : les cellules libres jusqu'à la part du corps d'en face (vue-ecran.js, trouPres : ce que l'écran en dit), ou null.
// Un résumé par partie : atteintes, occupees, reliees, trous.
//   nice -n 19 node tools/sondes/arrivees-155.mjs [--joueur neuf|scripte] [--lieux a,b] [--graines a-b] [--detail]
import { fileURLToPath } from 'node:url';
import { avancerPartie, creerPartie, evenements, mondeDe, prendreTrame, rendreTrame, republierTrame, soumettreJoueur } from '../../src/jeu/partie.js';
import { creerLecteur } from '../../src/interface/lecteur-trame.js';
import { trouPres } from '../../src/interface/vue-ecran.js';
import { jouerScripte, lireLieu } from '../automates/scriptes.mjs';

/** Les Appels du joueur neuf au Détour, graine 11 : [tic, x, y] (docs/v2/s1/neuf-s1-1.md, D5). */
export const ORDRES_NEUF = Object.freeze([[0, 39, 35], [0, 80, 33], [300, 80, 38], [600, 37, 32], [660, 94, 63], [900, 18, 61], [900, 61, 68], [1650, 37, 72],
  [1950, 57, 72], [2150, 45, 72], [2450, 39, 73], [2600, 41, 71], [2753, 44, 71], [2753, 42, 71], [2903, 65, 41], [3153, 59, 41], [3453, 52, 41],
  [3453, 50, 41], [3655, 84, 68], [3655, 74, 72], [3955, 78, 73], [3955, 81, 70], [4155, 79, 73], [4155, 79, 72], [4355, 69, 27], [4355, 70, 28]].map(Object.freeze));

/** Les épingles atteintes d'une partie : `{ lieu, graine, joueur, atteintes, occupees, reliees, trous, detail }`. */
export function mesurerArrivees(lieu, graine, { joueur = 'scripte', duree = null } = {}) {
  const lecteur = creerLecteur(), detail = [], source = lireLieu(lieu), fin = duree ?? source.fin;
  const relever = (P, ev) => {
    const la = ev.filter(e => e.type === 'intentionAtteinte' && e.org === 1);
    if (la.length === 0) return;
    const M = mondeDe(P), prise = prendreTrame(P);
    const v = prise === null ? null : lecteur.lire(prise.buffer);
    for (const e of la) {
      const i = e.y * M.L + e.x, t = v === null ? null : trouPres(v, i);
      detail.push({ tic: e.tic, epingle: e.epingle, x: e.x, y: e.y, prendre: M.gisement[i] !== 0, occupee: M.proprio[i] === 1, reliee: M.proprio[i] === 1 && M.tDelie[i] < 0, trou: t === null ? null : t.n });
    }
    if (prise !== null) { rendreTrame(P, prise.buffer); republierTrame(P); }   // (le Scripté lit la même trame après nous)
  };
  if (joueur === 'scripte') jouerScripte(lieu, { graine, source, duree: fin, suivre: relever });
  else {
    const P = creerPartie(source, { graine });
    for (let t = 0, k = 0; t < fin; t++) {
      for (; k < ORDRES_NEUF.length && ORDRES_NEUF[k][0] <= t; k++) soumettreJoueur(P, { type: 'appeler', x: ORDRES_NEUF[k][1], y: ORDRES_NEUF[k][2] });
      if (avancerPartie(P, 1) === 0) break;
      relever(P, evenements(P));
    }
  }
  const compte = c => detail.filter(d => !d.prendre && d[c]).length;
  return { lieu, graine, joueur, atteintes: detail.length, etendues: detail.filter(d => !d.prendre).length, occupees: compte('occupee'), reliees: compte('reliee'), trous: detail.filter(d => d.trou !== null).length, detail };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const A = process.argv.slice(2), de = (c, d) => { const k = A.indexOf(c); return k < 0 ? d : A[k + 1] ?? ''; };
  const joueur = de('--joueur', 'scripte'), lieux = de('--lieux', joueur === 'neuf' ? 'detour' : 'eveil,detour,contact,lampe').split(','), g = de('--graines', joueur === 'neuf' ? '11-11' : '1-10').match(/^(\d+)-(\d+)$/);
  if (!g || !['neuf', 'scripte'].includes(joueur) || !lieux.every(l => ['eveil', 'detour', 'contact', 'lampe'].includes(l)) || (joueur === 'neuf' && lieux.join() !== 'detour')) {
    console.error('usage : node tools/sondes/arrivees-155.mjs [--joueur neuf|scripte] [--lieux a,b] [--graines a-b] [--detail]'); process.exit(2);
  }
  for (const lieu of lieux) for (let graine = +g[1]; graine <= +g[2]; graine++) {
    const { detail, ...r } = mesurerArrivees(lieu, graine, { joueur });
    console.log(JSON.stringify(r));
    if (A.includes('--detail')) for (const d of detail) console.log(JSON.stringify(d));
  }
}
