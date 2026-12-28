// PLASMODE v2 — « Les signes » à la page des gestes (décision 206 b, 5 du cahier du J3 ; lot T2b-4) : une ligne par signe, son dessin, son nom et ce qu'il dit. Les dessins sont ceux de
// la carte, tracés par les mêmes fonctions (dessins-signes.js, ressenti.js) : une image refaite à part finirait par mentir.
import { COULEURS_SIGNES as C, tracerPastille, tracerFleche, tracerEpingle } from './dessins-signes.js';
import { tracerCoupe, tracerParts, tracerReste } from './ressenti.js';
import { tracerTache } from './lentilles.js';
import { hacherSol } from './plaies.js';
import { tracerVignette } from './filet-coeur.js';
import { SIGNES_TITRE, legendeSignes } from './textes/signes.js';
import { insecable } from './textes/typographie.js';

const L = 48, H = 40, FIN = 2, rond = (nom, couleur, part = -1) => c => tracerPastille(c, nom, L / 2, H / 2, 8.5, couleur, false, part, 1), losange = (nom, couleur, r = 8.5, part = -1) => c => tracerPastille(c, nom, L / 2, H / 2, r, couleur, true, part, 1);
function tache(c, couleur, points, bord) { c.beginPath(); c.moveTo(points[0][0], points[0][1]); for (let k = 1; k < points.length; k++) c.lineTo(points[k][0], points[k][1]); c.closePath(); c.fillStyle = couleur; c.fill(); c.strokeStyle = bord; c.lineWidth = 1.5; c.lineJoin = 'round'; c.stroke(); }
// (260 d) un sol fermé, sur une maille de 6 cases de large : le tracé de la carte, à 6 px la case
const SOL_FERME = [1, 2, 3, 4, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 25, 26, 27, 28], CADRE = { marges: { gauche: 0, droite: 0, haut: 0, bas: 0 }, largeurEcran: L, hauteurEcran: H, cx: 3, cy: 2.5, echelle: 6 };
const VIGNETTES = Object.freeze({
  anneau: rond('creux', C.or, 0.6), avance: c => tracerFleche(c, L / 2, H / 2, 1, 0, 30, C.or, false, 1), recule: c => tracerFleche(c, L / 2, H / 2, 1, 0, 30, C.bleu, true, 1),
  finit: rond('machoires', C.orange), coupe: c => tracerCoupe(c, { x1: 4, y1: 8, x0: 18, y0: 14, xc: L - 14, yc: H - 14 }, 1),
  ciseaux: losange('ciseaux', C.rouge, 10), mord: losange('machoires', C.rouge, 10), coeurAzur: losange('coeur', C.bleu),
  nait: losange('creux', C.bleu, 8.5, 0.6), second: rond('creux', C.or), presse: c => { tracerPastille(c, 'coeur', L / 2, H / 2, 5, C.bleu, true, -1, 1); tracerParts(c, L / 2, H / 2, 15, 4, 6, 1); }, ordreAzur: c => tracerEpingle(c, L / 2, H / 2 + 14, 28, C.bleu, 1.2), odeur: c => tracerTache(c, L / 2, H / 2, 18, 2),
  coeurPerdu: losange('creux', C.bleu),
  repas: c => tracerVignette(c, L, H),
  // (249 c, 6) la pierre et la chair sont de la peau (le processeur graphique) : une forme à leur couleur, et pour le reste l'anneau que la carte lui met
  mur: c => { tache(c, '#39424f', [[5, 30], [9, 12], [22, 6], [37, 10], [43, 25], [34, 35], [15, 36]], '#93a5bb'); c.beginPath(); c.moveTo(22, 6); c.lineTo(19, 21); c.lineTo(5, 30); c.moveTo(19, 21); c.lineTo(34, 35); c.stroke(); },
  plaie: c => hacherSol(c, SOL_FERME, SOL_FERME.length, 6, CADRE, 1, C.plaie),
  grise: c => { tache(c, '#1d3140', [[7, 24], [14, 11], [27, 8], [40, 15], [38, 29], [22, 34]], '#2f4c60'); tracerReste(c, L / 2, H / 2, 12, 1); },
});

/** Le titre et les lignes d'un lieu, à mettre dans la page. `creer(tag, classe, role, parent)` : celui de l'écran (ecran-j2.js). */
export function pageDesSignes(creer, notions) {
  const titre = creer('h3', null, 'signes-titre'), lignes = creer('div', 'lignes'); titre.textContent = insecable(SIGNES_TITRE);
  for (const s of legendeSignes(notions)) {
    const l = creer('div', null, 'signe', lignes), dessin = VIGNETTES[s.cle]; l.setAttribute('data-signe', s.cle); l.style.cssText = 'max-width:32em;min-height:40px;margin:0 auto 6px;text-align:left;display:flex;align-items:center;gap:12px';
    if (dessin !== undefined) {
      const t = creer('canvas', null, null, l); t.width = FIN * L; t.height = FIN * H; t.setAttribute('aria-hidden', 'true'); t.style.cssText = `flex:none;width:${L}px;height:${H}px`;
      const c = t.getContext('2d'); if (c) { c.scale(FIN, FIN); dessin(c); }
    }
    creer('span', null, null, l).textContent = insecable(`${s.nom} : ${s.dit}`);
  }
  return [titre, lignes];
}
