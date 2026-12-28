// Aide des essais de la décision 215 (d) du J3 (lot T2b-9) : une petite scène où Azur annonce une coupe sur un de tes bras, et un tic de la règle seule.
import { creerMonde } from '../../src/logique/monde.js';
import { installerRegles } from '../../src/logique/regles.js';
import { creerCorps, naitre, mourir } from '../../src/logique/corps.js';
import { placerCoeur, composerCorps } from '../../src/logique/coeur.js';
import { poserGisement } from '../../src/logique/sol.js';
import { installerLieu } from '../../src/logique/lieux/regle.js';
import { deciderRivales, suivreAnnonces } from '../../src/logique/rivales/rivale.js';
import { creerEcrivain, ecrireTrame } from '../../src/logique/trame.js';
import { creerLecteur } from '../../src/interface/lecteur-trame.js';
import { tailleTrame } from '../../src/logique/trame-format.js';

export const W = 90, H = 50, T0 = 12, ix = (x, y) => y * W + x;
const OBJECTIF = { type: 'rivale', souche: 2, siege: 'sansBreche', breche: { x0: 80, y0: 1, x1: 80, y1: 2 } };
/**
 * Ton corps (23 à 27, 4 à 8), ton cœur en (25, 6), et deux bras d'une cellule de large vers deux flocons qu'Azur voit : l'un descend en x = 25, l'autre en x = 45, une part de toi au bout de
 * chacun. Azur (4 à 8, 23 à 27), son cœur en (6, 25), tend un bras en y = 25 jusqu'à x = 22 : sa pointe est à deux cases du trait (27, 24) (23, 24). `cote` : un doigt de plus, qui finit
 * en (20, 22), trop loin du trait. `deux` : un second bras d'elle, par en bas, jusqu'à ton bras de x = 45. `reste` : il manque (19, 25), sa pointe est coupée de son cœur. `coeur` : le sien, ailleurs.
 */
export function scene({ conduite = 1, cote = false, deux = false, reste = false, coeur = [6, 25] } = {}) {
  const monde = creerMonde({ largeur: W, hauteur: H, graine: 1, notions: ['coupe'] });
  installerRegles(monde, { structures: false }); monde.etat.acte = 1;
  const joueur = creerCorps(monde, { nom: 'joueur', joueur: true }), azur = creerCorps(monde, { nom: 'azur' });
  azur.etatJ2.souche = 2; azur.etatJ2.rivale = true;
  const bloc = (org, x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (monde.proprio[ix(x, y)] === 0) naitre(monde, org, ix(x, y), 1); };
  poserGisement(monde, { k: 0, x: 25, y: 40, rayon: 1, quantite: 200, richesse: 1.5 }); poserGisement(monde, { k: 0, x: 45, y: 40, rayon: 1, quantite: 200, richesse: 1.5 });
  bloc(joueur, 23, 4, 27, 8); bloc(joueur, 25, 9, 25, 41); bloc(joueur, 28, 6, 45, 6); bloc(joueur, 45, 7, 45, 41); bloc(joueur, 21, 34, 29, 42); bloc(joueur, 41, 34, 49, 42);
  bloc(azur, 4, 23, 8, 27); bloc(azur, 9, 25, 22, 25); if (cote) bloc(azur, 20, 22, 20, 24);
  if (deux) { bloc(azur, 6, 28, 6, 45); bloc(azur, 7, 45, 36, 45); bloc(azur, 36, 25, 36, 44); bloc(azur, 37, 25, 42, 25); }
  placerCoeur(monde, joueur, ix(25, 6)); placerCoeur(monde, azur, ix(...coeur));
  if (reste) mourir(monde, azur, ix(19, 25));
  azur.revele.fill(1); joueur.revele.fill(1); monde.etat.gisementsReveles[1] = monde.etat.gisementsReveles[2] = 3;
  installerLieu(monde, { nom: 'contact', fin: 7200, objectif: OBJECTIF }); if (conduite !== null) monde.etatJ2.lieu.conduite = conduite;
  monde.tic = 9; composerCorps(monde); monde.tic = T0;
  return { monde, joueur, azur, dits: [] };
}
/** Un tic de la règle seule, dans l'ordre du jeu : les corps (≡ 9), le suivi des annonces, la décision (≡ 2). Rien d'autre ne vit ni ne meurt. */
export function pas(s) {
  const m = s.monde; m.evenements.length = 0;
  if (m.tic % 10 === 9) composerCorps(m);
  suivreAnnonces(m); if (m.tic % 10 === 2) deciderRivales(m, null);
  s.dits.push(...m.evenements.map(e => ({ ...e, tic: m.tic }))); m.tic++;
}
/** Jusqu'au tic `tic`, exclu. */
export const jusque = (s, tic) => { while (s.monde.tic < tic) pas(s); return s; };
/** La trame de ce monde, lue comme la page la lit. */
export const lire = m => { const t = new ArrayBuffer(tailleTrame(m.L, m.H)); ecrireTrame(creerEcrivain(m, [t]), 0); return creerLecteur().lire(t); };
