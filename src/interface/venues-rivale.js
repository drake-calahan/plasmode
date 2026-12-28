// PLASMODE v2 — où elle vient, ce qu'elle te mange, et quelle colonie est partie (décision 258 b et c du J3, cahier § 0.140 ; lot T3-6 ; champ 62). Sur vingt défaites à Carmin, dix avaient la même cause : elle prenait
// un flocon, ou coupait une colonie, sans un mot. Au plus une ligne à la fois : ta colonie partie d'abord, au tic même, et elle presse ; puis ce qu'elle mange ; puis où elle vient ; de deux, la tienne, puis la
// plus proche. Une ligne que son temps rend fausse s'en va (`tient`). Sous un objectif de stock seulement : ailleurs, pas une ligne (258 e).
import { OBJECTIFS, OA_TYPE, RI_SOUCHE, VN_NUMERO, VN_ETAT, VN_TIENS, VN_COTE, VN_LARGEUR, VN_LIGNES, TENU_MIN, CN_NUMERO, CN_ETAT, CN_LARGEUR, CN_LIGNES, ETATS_VENUE, ETATS_COLONIE } from './lecteur-trame.js';
import { DUREE_LIGNE } from './carnet.js';
import { ligneVient, ligneMange, lignePartie, lignePlusieurs } from './textes/venues.js';

/** En tics. La même venue, le même repas ne se redisent pas avant une minute, et il faut qu'elle soit partie entre-temps ; un ralentissement de trois secondes ne fait pas taire une ligne ; la carte dit « vient » vingt
 * secondes : ensuite, elle attend au bord, et le mot serait faux. */
export const SILENCE_VENUE = 600, PATIENCE_VENUE = 30, DUREE_VIENT = 200;
const LIGNE = 10 * DUREE_LIGNE, NOMBRE = 64, JAMAIS = -1e6;

/** L'objectif du lieu est-il un stock (champ 44) ? */
export const sousStock = vue => vue.objectifActe !== undefined && (vue.objectifActe[OA_TYPE] | 0) === OBJECTIFS.stock;

/**
 * Le suivi d'une partie : `trame(vue)` à chaque trame lue rend les lignes nées à ce tic (une au plus) ; `nom(vue, numero)` : celui d'un flocon ou d'une colonie (gain.js). `modele` :
 *   colonies   { numero, nom, partie : la trame l'a comptée, et ne la compte plus, morte : tu n'y as plus une cellule }, une par colonie du lieu, dans l'ordre de leurs numéros ;
 *   ici        le flocon de la dernière ligne, tant qu'elle est vraie, pour la carte : { numero (−1 : aucun), mange, souche, tienne : ton corps y a assez de cases pour qu'un Appel s'y refuse (« déjà là », 154 f) }.
 */
export function creerVenuesRivale(nom) {
  const modele = { colonies: [], ici: { numero: -1, mange: false, souche: 0, tienne: false } };
  // par flocon : le dernier tic où elle y venait ou y était (`la`), où elle y venait (`vues`), où elle y mangeait (`mangees`) ; celui où chacune des deux lignes s'est dite ; et si cette venue, ou ce repas, reste à dire
  const la = new Int32Array(NOMBRE), vues = new Int32Array(NOMBRE), mangees = new Int32Array(NOMBRE), dits = new Int32Array(NOMBRE), repas = new Int32Array(NOMBRE), arrive = new Uint8Array(NOMBRE), mord = new Uint8Array(NOMBRE);
  let tic = -1, libre = -Infinity, neuf = true; const lignes = [];   // (reprise d'une trame à l'autre)
  function vider() { for (const T of [la, vues, mangees, dits, repas]) T.fill(JAMAIS); arrive.fill(0); mord.fill(0); modele.colonies.length = 0; modele.ici.numero = -1; libre = -Infinity; neuf = true; }
  vider();

  // ce que la trame dit de chaque colonie ; la ligne de celles qui viennent de partir, vraie tant qu'aucune n'est revenue ; ou null
  function colonies(vue) {
    const C = vue.colonies, L = modele.colonies; let n = 0, parties = null;
    for (let r = 0; r < CN_LIGNES; r++) {
      const b = r * CN_LARGEUR; if (C[b + CN_NUMERO] < 0) continue;
      const o = L[n] ?? (L[n] = { numero: C[b + CN_NUMERO], nom: nom(vue, C[b + CN_NUMERO]), comptee: false, partie: false, morte: false, fois: 0 }), e = C[b + CN_ETAT]; n++;
      if (e === ETATS_COLONIE.reliee) { o.comptee = true; o.partie = false; o.morte = false; continue; }
      o.morte = e === ETATS_COLONIE.sans;
      if (o.comptee) { o.comptee = false; o.partie = true; o.fois++; (parties ??= []).push(o); }
    }
    if (parties === null) return null;
    const fois = parties.map(o => o.fois);
    return { cle: 'colonie', texte: parties.length > 1 ? lignePlusieurs(parties.length) : lignePartie(parties[0].nom, parties[0].morte), presse: true, tient: () => parties.every((o, k) => o.partie && o.fois === fois[k]) };
  }

  // où elle en est, flocon par flocon ; `muet` : une partie reprise, ce qui dure ne se redit pas
  function suivre(vue, muet) {
    const V = vue.venues;
    for (let b = 0; b < VN_LIGNES * VN_LARGEUR; b += VN_LARGEUR) {
      const g = V[b + VN_NUMERO]; if (g < 0 || g >= NOMBRE) continue;
      if (tic - la[g] > PATIENCE_VENUE) arrive[g] = 1; la[g] = tic; if (g === modele.ici.numero) modele.ici.tienne = V[b + VN_TIENS] >= TENU_MIN;
      if (V[b + VN_ETAT] === ETATS_VENUE.dessus) { if (tic - mangees[g] > PATIENCE_VENUE) mord[g] = 1; mangees[g] = tic; } else vues[g] = tic;
      if (muet) { arrive[g] = 0; if (mangees[g] === tic) mord[g] = 0; }
    }
  }

  // la ligne d'une venue : celle qui presse le plus parmi celles qui restent à dire, ou null
  function venue(vue) {
    const V = vue.venues, souche = vue.rivale[RI_SOUCHE]; let mieux = -1, rang = 0;
    for (let b = 0; b < VN_LIGNES * VN_LARGEUR; b += VN_LARGEUR) {
      const g = V[b + VN_NUMERO], tien = V[b + VN_TIENS] > 0, mange = V[b + VN_ETAT] === ETATS_VENUE.dessus; if (g < 0 || g >= NOMBRE || (!tien && V[b + VN_COTE] !== 1)) continue;
      if ((mange ? mord : arrive)[g] === 0 || tic - (mange ? repas : dits)[g] < SILENCE_VENUE) continue;
      const p = (mange ? 8 : V[b + VN_ETAT] === ETATS_VENUE.bord ? 2 : 1) + (tien ? 4 : 0); if (p > rang) { rang = p; mieux = b; }
    }
    if (mieux < 0) return null;
    const g = V[mieux + VN_NUMERO], mange = V[mieux + VN_ETAT] === ETATS_VENUE.dessus, T = mange ? mangees : vues; (mange ? repas : dits)[g] = tic; arrive[g] = 0; if (mange) mord[g] = 0;
    modele.ici.numero = g; modele.ici.mange = mange; modele.ici.souche = souche; modele.ici.tienne = V[mieux + VN_TIENS] >= TENU_MIN;
    return { cle: 'venue', texte: (mange ? ligneMange : ligneVient)(souche, nom(vue, g), V[mieux + VN_TIENS] > 0), tient: () => tic - T[g] <= PATIENCE_VENUE };
  }

  function trame(vue) {
    const i = modele.ici; lignes.length = 0; if (vue.tic < tic) vider(); const lue = vue.tic === tic; tic = vue.tic;
    if (lue || vue.venues === undefined || !sousStock(vue)) { if (!lue) i.numero = -1; return lignes; }
    const partie = colonies(vue); if (partie !== null && !neuf) { libre = tic + LIGNE; lignes.push(partie); }
    if (vue.rivale[RI_SOUCHE] > 0) { suivre(vue, neuf); const v = tic >= libre ? venue(vue) : null; if (v !== null) { libre = tic + LIGNE; lignes.push(v); } }
    if (i.numero >= 0 && (i.mange ? tic - mangees[i.numero] > PATIENCE_VENUE : tic - vues[i.numero] > PATIENCE_VENUE || tic - dits[i.numero] >= DUREE_VIENT)) i.numero = -1;
    neuf = false; return lignes;
  }
  return { trame, modele };
}
