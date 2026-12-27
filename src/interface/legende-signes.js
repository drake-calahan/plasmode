// PLASMODE v2 — « Les signes » à la page des gestes (décision 206 b, 5 du cahier du J3 ; lot T2b-4) : une ligne par signe, son dessin, son nom et ce qu'il dit. Les dessins sont ceux de
// la carte, tracés par les mêmes fonctions (dessins-signes.js, ressenti.js) : une image refaite à part finirait par mentir.
import { COULEURS_SIGNES as C, tracerPastille, tracerFleche, tracerEpingle } from './dessins-signes.js';
import { tracerCoupe, tracerParts } from './ressenti.js';
import { tracerTache, POINTILLE_REPERE, COULEUR_AZUR } from './lentilles.js';
import { tracerVignette } from './filet-coeur.js';
import { SIGNES_TITRE, legendeSignes } from './textes/signes.js';
import { insecable } from './textes/typographie.js';

const L = 48, H = 40, FIN = 2, rond = (nom, couleur, part = -1) => c => tracerPastille(c, nom, L / 2, H / 2, 8.5, couleur, false, part, 1), losange = (nom, couleur, r = 8.5, part = -1) => c => tracerPastille(c, nom, L / 2, H / 2, r, couleur, true, part, 1);
const VIGNETTES = Object.freeze({
  anneau: rond('barre', C.orange, 0.6), avance: c => tracerFleche(c, L / 2, H / 2, 1, 0, 30, C.or, false, 1), recule: c => tracerFleche(c, L / 2, H / 2, 1, 0, 30, C.bleu, true, 1),
  attend: rond('goutte', C.or), passe: rond('pause', C.or), bloque: rond('barre', C.or), finit: rond('machoires', C.orange), coupe: c => tracerCoupe(c, { x1: 4, y1: 8, x0: 18, y0: 14, xc: L - 14, yc: H - 14 }, 1),
  ciseaux: losange('ciseaux', C.rouge, 10), mord: losange('machoires', C.rouge, 10), coeurAzur: losange('coeur', C.bleu), mange: losange('mange', C.bleu),
  nait: losange('creux', C.gris, 8.5, 0.6), second: rond('creux', C.or), secondAzur: losange('creux', C.bleu), presse: c => { tracerPastille(c, 'coeur', L / 2, H / 2, 5, C.bleu, true, -1, 1); tracerParts(c, L / 2, H / 2, 15, 4, 6, 1); }, ordreAzur: c => tracerEpingle(c, L / 2, H / 2 + 14, 28, 1, C.bleu, 1), odeur: c => tracerTache(c, L / 2, H / 2, 18, 2),
  coeurPerdu: c => { for (const [epais, couleur] of [[7, C.noir], [3, COULEUR_AZUR]]) { c.setLineDash(POINTILLE_REPERE); c.strokeStyle = couleur; c.lineWidth = epais; c.beginPath(); c.arc(L / 2, H / 2, 13, 0, 2 * Math.PI); c.stroke(); } c.setLineDash([]); },
  repas: c => tracerVignette(c, L, H),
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
