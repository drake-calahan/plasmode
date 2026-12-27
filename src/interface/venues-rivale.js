// PLASMODE v2 — où elle vient, ce qu'elle te mange, et quelle colonie est partie (décision 258 b et c du J3, cahier § 0.140 ; lot T3-6 ; champ 62). Sur vingt défaites à Carmin, dix avaient la même cause : elle prenait
// un flocon, ou coupait une colonie, sans un mot. Au plus une ligne à la fois : ta colonie partie d'abord, au tic même, et elle presse ; puis ce qu'elle mange ; puis où elle vient ; de deux, la tienne, puis la
// plus proche. Une ligne que son temps rend fausse s'en va (`tient`). Sous un objectif de stock seulement : ailleurs, pas une ligne (258 e).
import { OBJECTIFS, OA_TYPE, RI_SOUCHE, VN_NUMERO, VN_ETAT, VN_TIENS, VN_COLONIE, VN_COTE, VN_LARGEUR, VN_LIGNES, CN_NUMERO, CN_ETAT, CN_LARGEUR, CN_LIGNES, ETATS_VENUE, ETATS_COLONIE } from './lecteur-trame.js';
import { DUREE_LIGNE } from './carnet.js';
import { ligneVient, ligneMange, lignePartie, lignePlusieurs } from './textes/venues.js';

/** En tics : la même venue, le même repas ne se redisent pas avant une minute ; un ralentissement de trois secondes ne fait pas taire une ligne. */
export const SILENCE_VENUE = 600, PATIENCE_VENUE = 30;
const LIGNE = 10 * DUREE_LIGNE, NOMBRE = 64;

/** L'objectif du lieu est-il un stock (champ 44) ? */
export const sousStock = vue => vue.objectifActe !== undefined && (vue.objectifActe[OA_TYPE] | 0) === OBJECTIFS.stock;

/**
 * Le suivi d'une partie : `trame(vue)` à chaque trame lue rend les lignes nées à ce tic (une au plus) ; `nom(vue, numero)` : celui d'un flocon ou d'une colonie (gain.js). `modele` :
 *   colonies   { numero, nom, partie : la trame l'a comptée, et ne la compte plus, morte : tu n'y as plus une cellule }, une par colonie du lieu, dans l'ordre de leurs numéros ;
 *   ici        le flocon de la dernière ligne, tant qu'elle est vraie, pour la carte : { numero (−1 : aucun), mange, souche }.
 */
export function creerVenuesRivale(nom) {
  const modele = { colonies: [], ici: { numero: -1, mange: false, souche: 0 } };
  const vues = new Int32Array(NOMBRE), mangees = new Int32Array(NOMBRE), dits = new Int32Array(NOMBRE), repas = new Int32Array(NOMBRE);   // par flocon : le dernier tic où elle y venait, où elle y mangeait ; celui où chacune de ces lignes s'est dite
  let tic = -1, libre = -Infinity, neuf = true;
  const JAMAIS = -1e6; const vider = () => { for (const T of [vues, mangees, dits, repas]) T.fill(JAMAIS); modele.colonies.length = 0; modele.ici.numero = -1; libre = -Infinity; neuf = true; };
  vider();

  // ce que la trame dit de chaque colonie ; combien viennent de partir, et la dernière
  function colonies(vue) {
    const C = vue.colonies, L = modele.colonies; let n = 0, parties = 0, derniere = null;
    for (let r = 0; r < CN_LIGNES; r++) {
      const b = r * CN_LARGEUR; if (C[b + CN_NUMERO] < 0) continue;
      const o = L[n] ?? (L[n] = { numero: C[b + CN_NUMERO], nom: nom(vue, C[b + CN_NUMERO]), comptee: false, partie: false, morte: false }), e = C[b + CN_ETAT]; n++;
      if (e === ETATS_COLONIE.reliee) { o.comptee = true; o.partie = false; o.morte = false; continue; }
      o.morte = e === ETATS_COLONIE.sans;
      if (o.comptee) { o.comptee = false; o.partie = true; parties++; derniere = o; }
    }
    return parties === 0 ? null : { cle: 'colonie', texte: parties > 1 ? lignePlusieurs(parties) : lignePartie(derniere.nom, derniere.morte), presse: true };
  }

  // la ligne d'une venue : celle qui presse le plus parmi celles qui ne se sont pas dites depuis une minute, ou null
  function venue(vue) {
    const V = vue.venues, souche = vue.rivale[RI_SOUCHE]; let mieux = -1, rang = 0;
    for (let r = 0; r < VN_LIGNES; r++) {
      const b = r * VN_LARGEUR, g = V[b + VN_NUMERO]; if (g < 0 || g >= NOMBRE) continue;
      const tien = V[b + VN_TIENS] > 0, mange = V[b + VN_ETAT] === ETATS_VENUE.dessus, avant = mangees[g]; if (mange) mangees[g] = vue.tic; else vues[g] = vue.tic;
      if (!tien && V[b + VN_COTE] !== 1) continue;
      if (mange && neuf) repas[g] = vue.tic;                                              // une partie reprise : ce qui dure ne se redit pas
      if (mange ? vue.tic - avant <= PATIENCE_VENUE && repas[g] >= 0 : vue.tic - mangees[g] <= PATIENCE_VENUE) continue;   // elle y est encore, ou vient d'en partir
      if (vue.tic - (mange ? repas : dits)[g] < SILENCE_VENUE) continue;
      const p = (mange ? 8 : V[b + VN_ETAT] === ETATS_VENUE.bord ? 2 : 1) + (tien ? 4 : 0); if (p > rang) { rang = p; mieux = b; }
    }
    if (mieux < 0) return null;
    const g = V[mieux + VN_NUMERO], mange = V[mieux + VN_ETAT] === ETATS_VENUE.dessus, T = mange ? mangees : vues; (mange ? repas : dits)[g] = vue.tic;
    modele.ici.numero = g; modele.ici.mange = mange; modele.ici.souche = souche;
    return { cle: 'venue', texte: (mange ? ligneMange : ligneVient)(souche, nom(vue, g), V[mieux + VN_COLONIE] === 1, V[mieux + VN_TIENS] > 0), tient: () => tic - T[g] <= PATIENCE_VENUE };
  }

  function trame(vue) {
    const lignes = []; if (vue.tic < tic) vider(); const lue = vue.tic === tic; tic = vue.tic;
    if (lue || vue.venues === undefined || !sousStock(vue)) { if (!lue) modele.ici.numero = -1; return lignes; }
    const partie = colonies(vue); if (partie !== null) { libre = tic + LIGNE; if (!neuf) lignes.push(partie); }
    if (vue.rivale[RI_SOUCHE] > 0) { const v = tic >= libre || neuf ? venue(vue) : suivre(vue); if (v !== null && !neuf) { libre = tic + LIGNE; lignes.push(v); } }
    const i = modele.ici; if (i.numero >= 0 && tic - (i.mange ? mangees : vues)[i.numero] > PATIENCE_VENUE) i.numero = -1;
    neuf = false; return lignes;
  }
  // une autre ligne a la place : où elle en est se note quand même
  function suivre(vue) { const V = vue.venues; for (let b = 0; b < VN_LIGNES * VN_LARGEUR; b += VN_LARGEUR) { const g = V[b + VN_NUMERO]; if (g >= 0 && g < NOMBRE) (V[b + VN_ETAT] === ETATS_VENUE.dessus ? mangees : vues)[g] = vue.tic; } return null; }
  return { trame, modele };
}
