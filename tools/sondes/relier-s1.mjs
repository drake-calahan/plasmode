// Sonde du sprint S1, tâches S1-2a2 et S1-2a3 (décisions 158 d et 164 f du J3, « Relier deux bras » ; rapports docs/v2/s1/lot-s1-2a2.md et
// lot-s1-2a3.md ; ses fumées : tests/sondes-s1.test.mjs). La règle du jeu est la variante 2, à 1 fois le passage (164 f) ; les relevés de S1-2a2
// (docs/v2/s1/releves/s2a2-*.jsonl) la mesuraient dans la sonde, sous une règle nue à 2 fois : leur bras `regle` est ici `double`, leur `egal`, `regle`.
// Premier mode, --longueurs, sans rien changer aux règles : quelles longueurs de passage les lieux
// offrent-ils, et la borne de 20 cellules (BORNE) ferme-t-elle plus d'un cas utile sur trois ?
//
//   nice -n 19 node tools/sondes/relier-s1.mjs --longueurs [--lieux detour,contact,lampe,dedale] [--graines 1-10] [--duree n] [--sortie f.jsonl]
//
// Le Scripté du lieu joue, sans Relier. La longueur N d'un passage est le nombre de cellules libres du plus court chemin libre entre
// deux bras (chanfrein 5-7 ; ni mur, ni autre souche, ni corps ; un pas en diagonale est fermé si l'un de ses coins l'est). Trois
// natures de cas utiles, une ligne chacun :
//   coupe : au Détour, à chaque annonce du scalpel, si ses cellules ôtées délient un flocon tenu, le plus court passage entre la part
//     qui garde le cœur et la part de ce flocon, hors de la cicatrice (3 cellules autour de la puce) ;
//   doubler : toutes les PERIODE tics, chaque flocon tenu, non vide et hors du départ, dont le bras ne passe que par un endroit : la même
//     mesure, comme si la coupe tombait au milieu de son plus court chemin vers le cœur (le même disque de 3 cellules) ;
//   joindre : aux mêmes tics, chaque paire de flocons tenus, au bout de deux bras : le plus court passage entre les moitiés de ces bras
//     qui sont du côté des flocons.
// n : cette longueur (null : aucun passage, des murs ou une autre souche) ; detour : le chemin dans le corps entre ses deux bouts, en part
// du passage ; permis : la longueur du plus court passage entre les deux mêmes parts dont les bouts ne sont pas « déjà reliés de près »
// (164 f : le chemin par le corps n'est pas plus long que le passage ; 158 d disait deux fois), null si aucun couple de bouts ne passe cette règle.
// serre (natures coupe et doubler) : { n, permis } de même, quand seules tombent les cellules que le scalpel prélève (pour `doubler`, la cellule du
// milieu et ses deux voisines sur le chemin), sans écarter la cicatrice : elle n'interdit que de naître, un passage déjà poussé contre le bras y
// survit (coupe.js, cicatriser) ; absent si le flocon tient encore sans elles.
// Résumé par lieu et nature (resumerLongueurs) : cas (avec un passage), sansPassage, mediane, ouverts (la part des cas à BORNE cellules
// au plus), deuxTiers (la plus petite borne qui en ouvre deux sur trois) ; de même pour `permis` : { cas, mediane, ouverts (parmi tous
// les cas avec un passage), deuxTiers (la plus petite borne qui ouvre deux de ces cas sur trois ; null : aucune) } ; `serre`, les mêmes parts.
//
// Deuxième mode, --tenue : le passage d'un Relier est-il encore ouvert 90 s (TENUE tics) après la jonction ?
//
//   nice -n 19 node tools/sondes/relier-s1.mjs --tenue [--variante 0|1|2|3|4] [--detour f] [--lieux detour,contact] [--graines 1-10] [--duree n] [--sortie f.jsonl]
//
// Le Scripté du lieu joue ; à ses décisions, la sonde ajoute un Relier dès qu'un cas utile (doubler ou joindre, ci-dessus) en permet un que
// la règle accepte (jugerRelier), le plus court d'abord, un seul à la fois et le suivant après la mesure du précédent. Sans jeton libre, elle
// lève la plus vieille épingle ; tant que son Relier est posé, elle ôte au Scripté les commandes qui le viseraient. Les commandes du Scripté qui
// n'ont plus de jeton tombent : cette mesure est celle des boucles, pas de la partie.
//   variante 2 (par défaut), la règle du jeu (164 f) : l'ordre garde son jeton après la jonction ; tant qu'il est posé, les veines des cellules du passage
//     descendent FACTEUR_TENIR (4) fois moins vite, et une cellule qui meurt se repousse ; la sonde le lève après la mesure ;
//   variante 0, la règle nue, celle d'avant : la jonction rend le jeton, et la boucle vit de son flux ;
//   variante 1 : la règle nue, et la même descente pendant 90 s après la jonction ;
//   variantes 3 et 4, hors des décisions : la 1 et la 2, mais la descente lente vaut pour la boucle entière, le
//     passage et le plus court chemin que le corps avait déjà entre ses deux bouts à la jonction (l'ancien bras).
// --detour f : le refus « déjà reliés de près » à f fois le passage (1, la règle ; 0, aucun refus), noté detourMin dans la ligne s'il n'est pas 1.
// Les autres variantes se jouent dans le monde de la sonde (monde.appels, l'état de l'épingle) : le jeu n'en change pas. Une ligne par Relier posé :
// issue (relie, usee, tombe, leve, fin : la partie finit avant), delai (de la pose à la jonction), n, detour (par le corps, en part du
// passage) ; et après la jonction, fermee : à +90 s, ses deux bouts se tiennent par le passage (les cellules du corps à MARGE cellules de lui
// au plus) et par le reste du corps ; passage : par le passage seul, ce que juge la décision 164 f ; ouverte : le premier
// relevé (tous les 50 tics) où elle ne l'est plus, et `par` quoi (absents : jamais) ;
// apres : l'est-elle encore SUITE tics (30 s) après la mesure, la variante passée ? ; mesuree : false si la partie finit avant (hors du compte).
// Résumé (resumerTenue), par lieu et réuni : poses, jonctions, mesurees, fermees, part, passages (la part des passages encore tenus), vie (la
// médiane de `ouverte` ; jamais : TENUE), apres (la part encore fermée 30 s après la mesure), delai médian ; tient : PART_TENUE des passages au moins.
//
// Troisième mode, --utilite : au Détour, graines appariées, un Relier avant chaque prélèvement du scalpel garde-t-il le flocon riche au cœur ?
//
//   nice -n 19 node tools/sondes/relier-s1.mjs --utilite [--bras sans,regle,demi,double,souple] [--variante 0|1|2|3|4] [--sans-parade] [--graines 1-20] [--duree n] [--sortie f.jsonl]
//
// Le Scripté du Détour joue (sa parade d'Appels comprise). `sans` : lui seul. `regle` : dès qu'un scalpel est annoncé, tant que ses cellules
// ôtées délieraient le flocon riche, la sonde pose un Relier entre les deux parts (le plus court des passages que la règle accepte,
// jugerRelier, et qui garderait le flocon une fois ces cellules ôtées ; au plus court, puis en écartant ses bouts de la puce, une cellule à la
// fois, jusqu'à ECART_BOUTS) ; une boucle défaite avant le prélèvement se referme par un Relier neuf. `souple` : de même, sans le refus « déjà
// reliés de près » (monde.travail.reglesRelier, dans le monde de la sonde seulement) ; `demi`, `double` : ce refus à 1,5 fois et à 2 fois le passage (la règle de 158 d). Sans jeton libre, elle lève la plus vieille épingle. Les
// variantes sont celles de --tenue ; un ordre qui garde son jeton se lève LEVEE tics (30 s) après le prélèvement, par la commande [Lever] du
// joueur : son jeton est verrouillé 6 s (164 f ; S1-2a2 le rendait libre après CICATRISE, 360 tics). --sans-parade : un Scripté à qui
// l'annonce est cachée (son champ de la trame vidé) : il ne double plus son bras par ses propres Appels, comme un joueur qui n'y a pas pensé.
// Une ligne par partie : gagnee, ticGagne ; prelevements : [{ tic, tenu (le flocon riche l'était au tic d'avant), delie (les tics où il ne l'est
// plus, jusqu'au prélèvement suivant ou à la fin ; un flocon épuisé ne compte pas) }] ; coupe : la somme des `delie` ; aCouper : les annonces dont
// la coupe délierait le flocon riche au moment de l'annonce ; poses, jonctions, refus (par cause ; `aucun` : pas un passage ;
// `inutile` : il passerait par les cellules que le scalpel prend) ; depense : le S brûlé et bâti (entretien, pouls, faim, cellules neuves) jusqu'à MESURE_S, et en fin de partie.
// Résumé (resumerUtilite), par bras et variante contre `sans`, mêmes graines : médianes de `coupe` (toutes les graines, puis celles où elle
// n'est pas nulle sans Relier), baisse, dépense médiane et la part des graines où elle monte, victoires perdues ; tient : la règle de 164 (f), une victoire perdue au plus.
import { appendFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { mondeDe } from '../../src/jeu/partie.js';
import { ouverte } from '../../src/logique/monde.js';
import { APPELS_NEUTRES } from '../../src/logique/appels.js';
import { jugerRelier, leverEpingle } from '../../src/logique/intention.js';
import { CAUSES_RELIER } from '../../src/logique/trame-format.js';
import { FACTEUR_TENIR } from '../../src/logique/tenir.js';
import { PAS, DIAGONALE, LOIN } from '../../src/logique/distances.js';
import { compterTenus, seuilTenue } from '../../src/logique/tenue.js';
import { jouerScripte, lireLieu } from '../automates/scriptes.mjs';

/** La borne de la décision 158 (d), en cellules libres. */
export const BORNE = 20;
/** « Déjà reliés de près » (164 f) : un chemin par le corps qui ne dépasse pas une fois le passage (158 d disait deux). */
export const FACTEUR_DETOUR = 1;
/** Les lieux où Relier s'ouvre (158 b) ; l'écart entre deux relevés, en tics ; le rayon de la cicatrice d'une coupe, en cellules. */
export const LIEUX = Object.freeze(['detour', 'contact', 'lampe', 'dedale']), PERIODE = 600, CICATRICE = 3;
/** --tenue : le délai de la mesure après la jonction, en tics ; la largeur du passage, en cellules de part et d'autre ; la part demandée (158 d). */
export const TENUE = 900, MARGE = 2, PART_TENUE = 0.8;
const PAS_RELEVE = 50, SUITE = 300;
/** --utilite : le flocon riche du Détour (son numéro du monde) ; la baisse et les victoires perdues admises (164 f) ; le tic où la dépense se compare ; la levée après le prélèvement, en tics. */
export const RICHE = 4, BAISSE = 0.25, PERDUES = 1, MESURE_S = 5400, LEVEE = 300, ECART_BOUTS = 8;
const RELIER = 7, LIBRE = 0, VERROUILLE = 3, VERROU = 60;
/** Les variantes (voir l'en-tête) : la règle nue (la jonction rend le jeton), la descente lente de la sonde, l'ancien bras tenu avec le passage. La 2 est la règle du jeu. */
export const VARIANTES = Object.freeze([{ nue: true }, { nue: true, lente: true }, {}, { nue: true, lente: true, bras: true }, { lente: true, bras: true }]);
/** La variante qui est la règle du jeu (164 f). */
export const REGLE = 2;

// Les distances (chanfrein 5-7) aux cellules `sources` par les cellules où `passe` n'est pas nul : { de, chemin(i) }, LOIN hors d'atteinte ;
// un pas en diagonale est fermé si l'un de ses coins est un mur ou une cellule d'un autre organisme que le joueur (monde.js, ouverte).
// Écrites ici sans rien emprunter à la logique : les essais du Relier y comparent les chemins de la règle (tests/relier-s1.test.mjs).
// `bouts` : des cellules où l'on arrive sans en repartir ; `limite` : le calcul s'arrête à cette distance.
function champ(M, passe, sources, bouts = null, limite = LOIN) {
  const { L, voisin, mur, proprio } = M, de = new Int32Array(M.N).fill(LOIN), seaux = Array.from({ length: 8 }, () => []), clos = i => mur[i] !== 0 || proprio[i] > 1;
  const pas = (i, d) => { const j = i + voisin[d]; return passe[j] && (d < 4 || (!clos(i - (i % L) + (j % L)) && !clos(j - (j % L) + (i % L)))) ? j : -1; };
  let attente = 0;
  for (const i of sources) if (passe[i] && de[i] !== 0) { de[i] = 0; seaux[0].push(i); attente++; }
  for (let t = 0; attente > 0 && t < limite; t++) {
    const seau = seaux[t & 7]; seaux[t & 7] = []; attente -= seau.length;
    for (const i of seau) {
      if (de[i] !== t || (bouts !== null && bouts[i] !== 0 && t > 0)) continue;
      for (let d = 0; d < 8; d++) { const j = pas(i, d), n = t + (d < 4 ? PAS : DIAGONALE); if (j >= 0 && n < de[j]) { de[j] = n; seaux[n & 7].push(j); attente++; } }
    }
  }
  // le plus court chemin de la cellule i jusqu'aux sources (à chaque pas, la voisine d'indice le plus petit)
  const chemin = i => {
    const c = [i];
    while (de[i] > 0) { let s = -1; for (let d = 0; d < 8; d++) { const j = pas(i, d); if (j >= 0 && de[j] + (d < 4 ? PAS : DIAGONALE) === de[i] && (s < 0 || j < s)) s = j; } i = s; c.push(i); }
    return c;
  };
  return { de, chemin };
}

/**
 * Le plus court passage libre entre les cellules `A` et les cellules `B` du corps (voir l'en-tête), les cellules où `interdit` n'est
 * pas nul exclues : { n, chanfrein, chemin } (le chemin d'une cellule de A à une cellule de B, comprises), ou null.
 */
export function passageLibre(M, A, B, interdit = null) {
  const passe = new Uint8Array(M.N);
  for (let i = 0; i < M.N; i++) passe[i] = M.mur[i] === 0 && M.proprio[i] === 0 && (interdit === null || interdit[i] === 0) ? 1 : 0;
  for (const c of A) passe[c] = 1;
  for (const c of B) passe[c] = 1;
  const { de, chemin } = champ(M, passe, B);
  let a = -1;
  for (const c of A) if (de[c] < LOIN && (a < 0 || de[c] < de[a] || (de[c] === de[a] && c < a))) a = c;
  if (a < 0) return null;
  const s = chemin(a);
  return { n: s.length - 2, chanfrein: de[a], chemin: s };
}

// les distances dans le corps de `org` depuis les cellules `sources` (de : LOIN hors d'atteinte), sans les cellules `ote`
function dansLeCorps(M, org, sources, ote = null) {
  const passe = new Uint8Array(M.N);
  for (let a = 0; a < org.n; a++) { const i = org.liste[a]; passe[i] = ote !== null && ote[i] !== 0 ? 0 : 1; }
  return champ(M, passe, sources);
}
/**
 * Les passages entre les parts `A` et `B` du corps de `org`, hors de `zone` : { n, permis, detour } ou null sans aucun passage ; n : le
 * plus court ; detour : le chemin dans le corps entre ses deux bouts, en part du passage (null : aucun, une part détachée) ; permis : le plus
 * court de ceux dont les bouts ne sont pas « déjà reliés de près » (164 f : le chemin par le corps est plus long que le passage),
 * null si aucun ; bouts : les deux cellules de ce passage permis, ou null. `facteur` : combien de fois plus long (1 ; 0 : aucun refus de près).
 */
export function passages(M, org, A, B, zone = null, facteur = FACTEUR_DETOUR) {
  const libre = cs => (zone === null ? cs : cs.filter(i => zone[i] === 0)), a0 = libre(A), b0 = libre(B);
  const court = a0.length && b0.length ? passageLibre(M, a0, b0, zone) : null;
  if (court === null) return null;
  const d = dansLeCorps(M, org, [court.chemin[0]]).de[court.chemin.at(-1)];
  const passe = new Uint8Array(M.N), bouts = new Uint8Array(M.N);
  for (let i = 0; i < M.N; i++) passe[i] = M.mur[i] === 0 && M.proprio[i] === 0 && (zone === null || zone[i] === 0) ? 1 : 0;
  for (const b of b0) { passe[b] = 1; bouts[b] = 1; }
  let permis = null, min = LOIN, extremes = null;
  for (const a of a0) {
    passe[a] = 1;
    const p = champ(M, passe, [a], bouts, min);
    passe[a] = bouts[a];
    if (!b0.some(b => p.de[b] < min)) continue;
    const corps = dansLeCorps(M, org, [a]);
    for (const b of b0) if (p.de[b] < min && corps.de[b] > facteur * p.de[b]) { min = p.de[b]; permis = p.chemin(b).length - 2; extremes = [a, b]; }
  }
  return { n: court.n, permis, detour: d >= LOIN ? null : +(d / court.chanfrein).toFixed(2), bouts: extremes };
}
// les cellules à CICATRICE cellules au plus de la cellule c, à vol d'oiseau
function disque(M, c, r = CICATRICE) {
  const o = new Uint8Array(M.N), x0 = c % M.L, y0 = (c - x0) / M.L;
  for (let y = y0 - r; y <= y0 + r; y++) for (let x = x0 - r; x <= x0 + r; x++) if (x >= 0 && y >= 0 && x < M.L && y < M.H && (x - x0) ** 2 + (y - y0) ** 2 <= r * r) o[y * M.L + x] = 1;
  return o;
}
// les parts du corps quand les cellules `ote` partent : { avec : celle du cœur c, sans : les autres cellules reliées avant }
function parts(M, org, c, ote) {
  const vu = new Uint8Array(M.N), file = [c]; vu[c] = 1;
  while (file.length) { const i = file.pop(); for (let d = 0; d < 8; d++) { const j = i + M.voisin[d]; if (M.proprio[j] === org.id && !vu[j] && !ote[j] && ouverte(M, i, d)) { vu[j] = 1; file.push(j); } } }
  const avec = [], sans = [];
  for (let a = 0; a < org.n; a++) { const i = org.liste[a]; if (ote[i]) continue; if (vu[i]) avec.push(i); else if (M.tDelie[i] < 0) sans.push(i); }
  return { avec, sans };
}

/** Les flocons tenus de `org`, non vides, sans celui de son départ : [{ g, cellules }] (les siennes, reliées au cœur). */
export function floconsTenus(M, org) {
  const compte = new Int32Array(M.etat.gisements.length + 8), G = M.etat.gisements, c = org.etat.coeurs[0]?.cellule ?? -1, L = [];
  if (c < 0) return L;
  compterTenus(M, org, compte);
  for (let g = 1; g < G.length; g++) {
    if (G[g].epuise || compte[g] < seuilTenue(M, g) || M.gisement[c] === g) continue;
    const cellules = []; for (let a = 0; a < org.n; a++) { const i = org.liste[a]; if (M.gisement[i] === g && M.tDelie[i] < 0) cellules.push(i); }
    if (cellules.length > 0) L.push({ g, cellules });
  }
  return L;
}
/** Le passage qui garde au cœur `c` les cellules que la coupe `ote` en délierait, hors du disque `zone` ; undefined si `cellules` tient encore. */
export function passageDeCoupe(M, org, c, cellules, ote, zone, facteur = FACTEUR_DETOUR) {
  const { avec, sans } = parts(M, org, c, ote), perdues = new Set(sans);
  if (cellules.filter(i => !perdues.has(i) && !ote[i]).length > 0) return undefined;
  // (la part du flocon seule : une autre part déliée au même coup ne le garderait pas)
  const d = dansLeCorps(M, org, cellules.filter(i => !ote[i]), ote), siennes = sans.filter(i => d.de[i] < LOIN);
  if (siennes.length === 0) return undefined;
  return passages(M, org, avec, siennes, zone, facteur);
}

const RIEN = Object.freeze({ n: null, permis: null, detour: null, bouts: null });
/** Les cas utiles de l'instant (natures doubler et joindre) : [{ nature, g, h, n, permis, detour, bouts, serre }] (`serre` si `serrer`). */
export function casDeLInstant(M, org, serrer = false, facteur = FACTEUR_DETOUR) {
  const T = floconsTenus(M, org), c = org.etat.coeurs[0]?.cellule ?? -1, cas = [];
  if (T.length === 0) return cas;
  const d = dansLeCorps(M, org, [c]), chemins = [];
  for (const { cellules } of T) { let b = cellules[0]; for (const i of cellules) if (d.de[i] < d.de[b] || (d.de[i] === d.de[b] && i < b)) b = i; chemins.push(d.chemin(b)); }
  T.forEach(({ g, cellules }, k) => {
    const milieu = chemins[k][chemins[k].length >> 1], zone = disque(M, milieu);
    if (zone[c] || cellules.some(i => zone[i])) return;   // (un bras de moins de 3 cellules de part et d'autre : rien à doubler)
    const r = passageDeCoupe(M, org, c, cellules, zone, zone, facteur);
    if (r === undefined) return;
    const cas1 = { nature: 'doubler', g, h: null, ...(r ?? RIEN) }, m = chemins[k].length >> 1;
    if (serrer) cas1.serre = serreDe(M, org, c, cellules, chemins[k].slice(m - 1, m + 2));
    cas.push(cas1);
  });
  for (let a = 0; a < T.length; a++) for (let b = a + 1; b < T.length; b++) {
    const A = chemins[a], B = chemins[b], dansA = new Set(A), dansB = new Set(B), propreA = A.filter(i => !dansB.has(i)), propreB = B.filter(i => !dansA.has(i));
    const moitie = (P, cellules) => [...new Set([...cellules, ...P.slice(0, Math.max(1, P.length >> 1))])];   // (un chemin part du flocon)
    if (propreA.length < 6 || propreB.length < 6) continue;   // (l'un est sur le chemin de l'autre : un seul bras)
    const r = passages(M, org, moitie(propreA, T[a].cellules), moitie(propreB, T[b].cellules), null, facteur);
    cas.push({ nature: 'joindre', g: T[a].g, h: T[b].g, ...(r ?? RIEN) });
  }
  return cas;
}

// (`serre`, voir l'en-tête : les seules cellules `tombent` ôtées, la cicatrice permise)
function serreDe(M, org, c, cellules, tombent) {
  const ote = new Uint8Array(M.N); for (const i of tombent) if (i >= 0 && i !== c) ote[i] = 1;
  const r = passageDeCoupe(M, org, c, cellules, ote, null);
  return r === undefined ? undefined : { n: r?.n ?? null, permis: r?.permis ?? null };
}

/** --longueurs : les cas utiles d'une partie du Scripté (voir l'en-tête), sans rien y changer. */
export function relever(lieu, graine, { duree = null } = {}) {
  const lignes = [], dire = (M, x) => lignes.push({ longueurs: true, lieu, graine, tic: M.tic, nature: x.nature, g: x.g, h: x.h ?? null, n: x.n, permis: x.permis, detour: x.detour, serre: x.serre });
  jouerScripte(lieu, { graine, duree: duree ?? lireLieu(lieu).fin + 10, suivre(P, ev) {
    const M = mondeDe(P), org = M.organismes[1], c = org.etat.coeurs[0]?.cellule ?? -1;
    if (org.n === 0 || c < 0) return;
    if (ev.some(e => e.type === 'annonce' && e.genre === 1)) {
      const A = M.etatJ2.observateur.annonces.filter(a => a.genre === 1 && a.etat === 0).sort((a, b) => b.tAnnonce - a.tAnnonce)[0], ote = new Uint8Array(M.N);
      for (const i of [A.c0, A.c1, A.c2]) if (i >= 0 && i !== c) ote[i] = 1;
      const zone = disque(M, A.c0);
      for (const { g, cellules } of floconsTenus(M, org)) { const r = passageDeCoupe(M, org, c, cellules, ote, zone); if (r !== undefined) dire(M, { nature: 'coupe', g, ...(r ?? RIEN), serre: serreDe(M, org, c, cellules, [A.c0, A.c1, A.c2]) }); }
    }
    if (M.tic % PERIODE === 0) for (const x of casDeLInstant(M, org, true)) dire(M, x);
  } });
  return lignes;
}

// ---- --tenue
// a-t-on un chemin du corps de `org`, de a à b, par les seules cellules où `passe` n'est pas nul ?
const relies = (M, passe, a, b) => passe[a] !== 0 && passe[b] !== 0 && champ(M, passe, [a]).de[b] < LOIN;
/** La boucle du passage `chemin` est-elle fermée ? { passage : ses deux bouts se tiennent par lui ; corps : par le reste du corps }. */
export function boucleDe(M, org, chemin) {
  const { dedans, dehors, a, b } = coteDe(M, org, chemin);
  return { passage: relies(M, dedans, a, b), corps: relies(M, dehors, a, b) };
}
/** L'ancien bras : le plus court chemin du corps entre les bouts du passage `chemin`, hors de lui (vide : aucun). */
export function ancienBras(M, org, chemin) {
  const { dehors, a, b } = coteDe(M, org, chemin), d = champ(M, dehors, [a]);
  return dehors[b] !== 0 && d.de[b] < LOIN ? d.chemin(b) : [];
}
// les cellules du corps le long du passage (dedans) et les autres (dehors), et ses deux bouts
function coteDe(M, org, chemin) {
  const couloir = new Uint8Array(M.N), dedans = new Uint8Array(M.N), dehors = new Uint8Array(M.N), a = chemin[0], b = chemin.at(-1);
  for (const c of chemin) { const x = c % M.L, y = (c - x) / M.L; for (let v = -MARGE; v <= MARGE; v++) for (let u = -MARGE; u <= MARGE; u++) if (x + u >= 0 && y + v >= 0 && x + u < M.L && y + v < M.H) couloir[(y + v) * M.L + x + u] = 1; }
  for (let k = 0; k < org.n; k++) { const i = org.liste[k]; dedans[i] = couloir[i]; dehors[i] = 1; }
  for (const c of chemin.slice(1, -1)) dehors[c] = 0;
  // (le reste du corps : sans les cellules du passage, et sans celles qui le longent à une cellule, hors de ses deux bouts)
  for (const c of chemin.slice(2, -2)) for (let d = 0; d < 8; d++) dehors[c + M.voisin[d]] = 0;
  return { dedans, dehors, a, b };
}
/** Pose la descente lente de Tenir sur les cellules de `lentes` (un ensemble que la sonde tient à jour), dans le monde de la sonde seulement. */
function ralentir(M, lentes) {
  const avant = M.appels ?? APPELS_NEUTRES;
  M.appels = Object.freeze({ ...avant, masqueDescente(m, o, facteur) {
    avant.masqueDescente(m, o, facteur);
    if (o === 1) for (const i of lentes) if (m.proprio[i] === 1) for (let k = 0; k < 4; k++) facteur[4 * i + k] = FACTEUR_TENIR;
  } });
  if (!M.travail.facteurDescente) M.travail.facteurDescente = new Float64Array(4 * M.N);
}

// (S1-2a2 : garderOrdre reprenait ici l'épingle et le jeton que la règle nue rendait à la jonction ; la règle les garde maintenant, 164 f)
/** Rend l'ordre `e` comme la règle nue le faisait à la jonction : l'épingle ôtée (la fonction de [Lever]), son jeton libre au même tic, sans verrou. */
export function lacherOrdre(M, org, e) {
  leverEpingle(M, org, e.n);
  const j = org.etat.jetons.find(q => q.etat === VERROUILLE && q.fin === M.tic + VERROU && q.x < 0); j.etat = LIBRE; j.fin = -1;
}

/** --tenue : les Relier d'une partie (voir l'en-tête). */
export function mesurerTenue(lieu, graine, variante = REGLE, { duree = null, detour = FACTEUR_DETOUR } = {}) {
  const lignes = [], lentes = new Set(), V = VARIANTES[variante];
  let M = null, org = null, cours = null;   // cours : la ligne du Relier en cours ou qui attend sa mesure
  const suites = [], finir = plus => { const l = { tenue: true, lieu, graine, variante, ...(detour === FACTEUR_DETOUR ? {} : { detourMin: detour }), ...cours.ligne, ...plus }; lignes.push(l); if (l.mesuree) suites.push({ l, chemin: cours.chemin, tic: M.tic + SUITE }); cours = null; lentes.clear(); };
  const epingle = () => org.etat.intentions.find(e => e.type === RELIER);
  jouerScripte(lieu, { graine, duree: duree ?? lireLieu(lieu).fin + 10,
    suivre(P, ev) {
      if (M === null) { M = mondeDe(P); org = M.organismes[1]; if (V.lente) ralentir(M, lentes); M.travail.reglesRelier.detour = detour; }
      for (const q of suites) if (q.tic === M.tic) { const b = boucleDe(M, org, q.chemin); q.l.apres = b.passage && b.corps; }
      if (cours === null) return;
      const { ligne } = cours, e = epingle();
      if (e !== undefined) cours.chemin = [...e.chemin];
      if (ligne.pose === null) { if (e !== undefined) { ligne.pose = M.tic; ligne.n = e.chemin.length - 2; cours.epingle = e.n; } else if (ev.some(x => x.type === 'refus' && x.org === 1)) cours = null; return; }
      if (ligne.issue === null) {
        const x = ev.find(q => q.epingle === cours.epingle && ['relie', 'relierTombe', 'epingleUsee'].includes(q.type));
        if (x === undefined) { if (e === undefined) finir({ issue: 'leve' }); return; }
        if (x.type !== 'relie') { finir({ issue: x.type === 'relierTombe' ? 'tombe' : 'usee', cause: x.cause ?? null }); return; }
        ligne.issue = 'relie'; ligne.delai = M.tic - ligne.pose; ligne.n = x.cellules; cours.jonction = M.tic;
        if (V.lente) for (const i of [...cours.chemin, ...(V.bras ? ancienBras(M, org, cours.chemin) : [])]) lentes.add(i);
        if (V.nue) lacherOrdre(M, org, e);
      }
      if (cours.jonction === undefined) return;
      const age = M.tic - cours.jonction;
      if (ligne.ouverte === undefined && age % PAS_RELEVE === 0) { const b = boucleDe(M, org, cours.chemin); if (!(b.passage && b.corps)) { ligne.ouverte = age; ligne.par = b.passage ? 'corps' : 'passage'; } }
      if (age >= TENUE) {
        const b = boucleDe(M, org, cours.chemin);
        if (epingle() !== undefined) lacherOrdre(M, org, epingle());
        finir({ mesuree: true, fermee: b.passage && b.corps, passage: b.passage });
      }
    },
    options: { changer(commandes) {
      if (M === null) return commandes;
      const n = cours === null ? null : cours.epingle, sans = commandes.filter(c => n === null || c.epingle !== n);
      if (cours !== null) return sans;
      const cas = casDeLInstant(M, org, false, detour).filter(x => x.bouts !== null && x.permis <= BORNE).sort((p, q) => p.permis - q.permis);
      const xy = i => [i % M.L, Math.floor(i / M.L)], choix = cas.find(x => jugerRelier(M, org, ...xy(x.bouts[0]), ...xy(x.bouts[1])).cause === 0);
      if (choix === undefined) return sans;
      if (!org.etat.jetons.some(j => j.etat === LIBRE)) { const e = org.etat.intentions.filter(q => q.type !== 5)[0]; return e === undefined ? sans : [{ type: 'rappeler', epingle: e.n }]; }
      const [a, b] = choix.bouts.map(xy), passe = new Uint8Array(M.N), v = jugerRelier(M, org, ...a, ...b);
      for (let k = 0; k < org.n; k++) passe[org.liste[k]] = 1;
      cours = { epingle: null, chemin: null, ligne: { tic: M.tic, nature: choix.nature, g: choix.g, h: choix.h, pose: null, n: v.n, detour: +(champ(M, passe, [v.chemin[0]]).de[v.chemin.at(-1)] / longueur(M, v.chemin)).toFixed(2), issue: null } };
      return [{ type: 'appeler', ordre: 'relier', x: a[0], y: a[1], x2: b[0], y2: b[1] }, ...sans];
    } } });
  if (cours !== null && cours.ligne.pose !== null) finir(cours.ligne.issue === null ? { issue: 'fin' } : { mesuree: false });
  return lignes;
}
// la longueur d'un chemin, en cinquièmes de cellule
const longueur = (M, c) => c.reduce((s, i, k) => s + (k === 0 ? 0 : i % M.L !== c[k - 1] % M.L && Math.floor(i / M.L) !== Math.floor(c[k - 1] / M.L) ? DIAGONALE : PAS), 0);
/** Le résumé des lignes de --tenue, par lieu puis réuni, par variante (voir l'en-tête). */
export function resumerTenue(lignes) {
  const R = [], part = (a, b) => (b === 0 ? null : +(a / b).toFixed(3));
  const min = l => l.detourMin ?? FACTEUR_DETOUR;
  for (const seuil of [...new Set(lignes.map(min))].sort((a, b) => b - a)) for (const v of [...new Set(lignes.map(l => l.variante))].sort()) for (const lieu of [...new Set(lignes.map(l => l.lieu)), 'tous']) {
    const L = lignes.filter(l => l.variante === v && min(l) === seuil && (lieu === 'tous' || l.lieu === lieu)), j = L.filter(l => l.issue === 'relie'), m = j.filter(l => l.mesuree), f = m.filter(l => l.fermee).length;
    R.push({ resume: true, variante: v, ...(seuil === FACTEUR_DETOUR ? {} : { detourMin: seuil }), lieu, poses: L.length, jonctions: j.length, mesurees: m.length, fermees: f, part: part(f, m.length), passages: part(m.filter(l => l.passage).length, m.length),
      apres: part(m.filter(l => l.apres).length, m.filter(l => l.apres !== undefined).length), vie: mediane(m.map(l => l.ouverte ?? TENUE).sort((a, b) => a - b)), delai: mediane(j.map(l => l.delai).sort((a, b) => a - b)), usees: L.filter(l => l.issue === 'usee').length, tombees: L.filter(l => l.issue === 'tombe').length, tient: m.length > 0 && m.filter(l => l.passage).length >= PART_TENUE * m.length });
  }
  return R;
}

// ---- --utilite
export const BRAS = Object.freeze({ sans: null, regle: FACTEUR_DETOUR, demi: 1.5, double: 2, souple: 0 });
/** --utilite : une partie du Détour (voir l'en-tête). */
export function mesurerUtilite(graine, bras, variante = REGLE, { duree = null, parade = true } = {}) {
  const V = VARIANTES[variante], facteur = BRAS[bras], lentes = new Set(), compte = new Int32Array(16);
  const l = { utilite: true, graine, bras, variante, parade, gagnee: false, ticGagne: null, prelevements: [], coupe: 0, aCouper: 0, poses: 0, jonctions: 0, refus: {}, depense: null, depenseFin: 0 };
  let M = null, org = null, cours = null, avant = false;   // cours : { epingle, chemin, jonction } du Relier posé, ou tenu
  const refuser = cause => { l.refus[cause] = (l.refus[cause] ?? 0) + 1; };
  const tenuRiche = () => { compterTenus(M, org, compte); return compte[RICHE] >= seuilTenue(M, RICHE); };
  const depense = () => { const C = org.etat.cumul; return Math.round(C.entretien[0] + C.pompe[0] + C.faim[0] + C.construit[0]); };
  const laAnnonce = () => M.etatJ2.observateur.annonces.filter(a => a.genre === 1 && a.etat === 0 && a.tEffet > M.tic).sort((a, b) => a.tEffet - b.tEffet)[0];
  const coupeDe = a => { const ote = new Uint8Array(M.N), c = org.etat.coeurs[0]?.cellule ?? -1; for (const i of [a.c0, a.c1, a.c2]) if (i >= 0 && i !== c) ote[i] = 1; return { ote, c }; };
  // (undefined : le flocon riche n'est pas tenu, ou la coupe ne le délierait pas)
  const passageUtile = (a, ecart = 0) => { const { ote, c } = coupeDe(a), f = floconsTenus(M, org).find(x => x.g === RICHE); return f === undefined ? undefined : passageDeCoupe(M, org, c, f.cellules, ote, disque(M, a.c0, ecart), facteur ?? FACTEUR_DETOUR); };
  // le passage `chemin` poussé et les cellules de l'annonce ôtées, le cœur atteint-il encore de quoi tenir le flocon riche ?
  const garde = (a, chemin) => {
    const { ote, c } = coupeDe(a), passe = new Uint8Array(M.N);
    for (let k = 0; k < org.n; k++) passe[org.liste[k]] = 1;
    for (const i of chemin) passe[i] = 1;
    for (let i = 0; i < M.N; i++) if (ote[i]) passe[i] = 0;
    const { de } = champ(M, passe, [c]); let n = 0;
    for (let i = 0; i < M.N; i++) if (M.gisement[i] === RICHE && de[i] < LOIN) n++;
    return n >= seuilTenue(M, RICHE);
  };
  jouerScripte('detour', { graine, duree: duree ?? lireLieu('detour').fin + 10,
    suivre(P, ev) {
      if (M === null) { M = mondeDe(P); org = M.organismes[1]; if (V.lente) ralentir(M, lentes); if (facteur !== null) M.travail.reglesRelier.detour = facteur; }
      for (const e of ev) if (e.type === 'lieuGagne') { l.gagnee = true; l.ticGagne = e.tic; }
      if (ev.some(e => e.type === 'annonce' && e.genre === 1) && passageUtile(laAnnonce()) !== undefined) l.aCouper++;
      if (ev.some(e => e.type === 'intervention' && e.genre === 1)) l.prelevements.push({ tic: M.tic, tenu: avant, delie: 0 });
      avant = tenuRiche();
      if (l.prelevements.length > 0 && !avant && !M.etat.gisements[RICHE].epuise) { l.prelevements.at(-1).delie++; l.coupe++; }
      if (M.tic === MESURE_S) l.depense = depense();
      l.depenseFin = depense();
      if (cours === null) return;
      const e = org.etat.intentions.find(x => x.type === RELIER);
      if (e !== undefined) cours.chemin = [...e.chemin];
      if (cours.epingle === null) { if (e !== undefined) { cours.epingle = e.n; cours.pose = M.tic; l.poses++; } else if (ev.some(x => x.type === 'refus' && x.org === 1)) cours = null; return; }
      if (cours.jonction === null) {
        const x = ev.find(q => q.epingle === cours.epingle && ['relie', 'relierTombe', 'epingleUsee'].includes(q.type));
        if (x === undefined) { if (e === undefined) cours = null; return; }
        if (x.type !== 'relie') { cours = null; return; }
        cours.jonction = M.tic; l.jonctions++;
        if (V.lente) for (const i of [...cours.chemin, ...(V.bras ? ancienBras(M, org, cours.chemin) : [])]) lentes.add(i);
        if (V.nue) lacherOrdre(M, org, e);
        return;
      }
      // (l'ordre levé par `changer`, ou tombé : la boucle n'est plus suivie, une autre peut se demander ; la règle nue la laisse vivre 60 tics)
      if (V.nue ? M.tic - cours.jonction >= (V.lente ? TENUE : 60) : e === undefined) { lentes.clear(); cours = null; }
    },
    options: { changer(commandes) {
      if (M === null || facteur === null) return commandes;
      const n = cours === null ? null : cours.epingle, sans = commandes.filter(c => n === null || c.epingle !== n), a = laAnnonce();
      if (cours !== null && cours.jonction !== null && !V.nue && l.prelevements.length > 0 && l.prelevements.at(-1).tic > cours.pose && M.tic - l.prelevements.at(-1).tic >= LEVEE) return [{ type: 'rappeler', epingle: n }, ...sans];
      if (cours !== null || a === undefined) return sans;
      const xy = i => [i % M.L, Math.floor(i / M.L)];
      let choix = null, cause = null;   // (cause : celle du premier essai, au plus court)
      for (let e = 0; e <= ECART_BOUTS && choix === null; e++) {
        const r = passageUtile(a, e);
        if (r === undefined) return sans;
        if (r === null || r.bouts === null) { cause ??= r === null ? 'aucun' : 'pres'; continue; }
        const bouts = r.bouts.map(xy), v = jugerRelier(M, org, ...bouts[0], ...bouts[1]);
        if (v.cause === 0 && garde(a, v.chemin)) choix = { bouts, chemin: v.chemin }; else cause ??= v.cause === 0 ? 'inutile' : NOMS_CAUSES[v.cause];
      }
      if (choix === null) { refuser(cause); return sans; }
      if (!org.etat.jetons.some(j => j.etat === LIBRE)) { const e = org.etat.intentions.filter(x => x.type !== 5)[0]; return e === undefined ? sans : [{ type: 'rappeler', epingle: e.n }]; }
      const [p, q] = choix.bouts;
      cours = { epingle: null, chemin: choix.chemin, jonction: null, pose: null };
      return [{ type: 'appeler', ordre: 'relier', x: p[0], y: p[1], x2: q[0], y2: q[1] }, ...sans];
    }, envelopper: parade ? null : vue => ({ ...vue, annonces: vue.annonces.slice().fill(0) }) } });
  return l;
}
const NOMS_CAUSES = Object.fromEntries(Object.entries(CAUSES_RELIER).map(([n, c]) => [c, n]));
/** Le résumé des lignes de --utilite (voir l'en-tête). */
export function resumerUtilite(lignes) {
  const R = [], med = t => mediane([...t].sort((a, b) => a - b)), rond = x => (x === null ? null : +x.toFixed(3));
  for (const cle of [...new Set(lignes.filter(l => l.bras !== 'sans').map(l => `${l.parade ? 1 : 0} ${l.bras} ${l.variante}`))].sort()) {
    const [p, bras, v] = cle.split(' '), parade = p === '1', sans = new Map(lignes.filter(l => l.bras === 'sans' && l.parade === parade).map(l => [l.graine, l]));
    const P = lignes.filter(l => l.bras === bras && l.variante === Number(v) && l.parade === parade && sans.has(l.graine)).map(l => [sans.get(l.graine), l]);
    const T = P.filter(([a]) => a.coupe > 0), m = (Q, k, c) => med(Q.map(x => x[k][c])), a = m(P, 0, 'coupe'), b = m(P, 1, 'coupe'), at = m(T, 0, 'coupe'), bt = m(T, 1, 'coupe');
    const baisse = a > 0 ? 1 - b / a : null, D = P.filter(([x, y]) => x.depense !== null && y.depense !== null), perdues = P.filter(([x, y]) => x.gagnee && !y.gagnee).map(([x]) => x.graine);
    const ds = m(D, 0, 'depense'), da = m(D, 1, 'depense');
    R.push({ resume: true, parade, bras, variante: Number(v), graines: P.length, coupe: [a, b], baisse: rond(baisse), touchees: T.length, coupeTouchees: [at, bt], baisseTouchees: at > 0 ? rond(1 - bt / at) : null,
      depense: [ds, da], monte: D.filter(([x, y]) => y.depense > x.depense).length, victoires: [P.filter(([x]) => x.gagnee).length, P.filter(([, y]) => y.gagnee).length], perdues,
      poses: P.reduce((s, [, y]) => s + y.poses, 0), jonctions: P.reduce((s, [, y]) => s + y.jonctions, 0), partiesAvec: P.filter(([, y]) => y.jonctions > 0).length,
      tient: baisse !== null && baisse >= BAISSE && da > ds && perdues.length <= PERDUES });
  }
  return R;
}

// (la plus petite borne qui ouvre la part q des `total` cas, dont les longueurs triées sont s ; null : aucune)
const borneDe = (s, q, total) => { const k = Math.ceil(q * total - 1e-9) - 1; return k < s.length ? s[Math.max(0, k)] : null; };
const mediane = s => { const k = s.length >> 1; return s.length === 0 ? null : s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2; };
/** Le résumé des lignes de --longueurs, par lieu et par nature (voir l'en-tête). */
export function resumerLongueurs(lignes) {
  const cles = [...new Set(lignes.map(l => `${l.lieu} ${l.nature}`))];
  return cles.map(cle => {
    const [lieu, nature] = cle.split(' '), L = lignes.filter(l => l.lieu === lieu && l.nature === nature), total = L.filter(l => l.n !== null).length;
    const de = c => L.map(l => l[c]).filter(n => n !== null && n !== undefined).sort((a, b) => a - b), part = s => (total === 0 ? null : +(s.filter(n => n <= BORNE).length / total).toFixed(3));
    const s = de('n'), p = de('permis'), S = L.filter(l => l.serre), ps = S.filter(l => l.serre.permis !== null).map(l => l.serre.permis).sort((a, b) => a - b);
    return { resume: true, lieu, nature, cas: total, sansPassage: L.length - total, mediane: mediane(s), ouverts: part(s), deuxTiers: total === 0 ? null : borneDe(s, 2 / 3, total), max: s.at(-1) ?? null,
      permis: { cas: p.length, mediane: mediane(p), ouverts: part(p), deuxTiers: total === 0 ? null : borneDe(p, 2 / 3, total) },
      serre: { cas: S.length, mediane: mediane(S.filter(l => l.serre.n !== null).map(l => l.serre.n).sort((a, b) => a - b)), permis: ps.length, ouverts: S.length === 0 ? null : +(ps.filter(n => n <= BORNE).length / S.length).toFixed(3) } };
  });
}

function principal(args) {
  const val = (n, d = null) => { const k = args.indexOf(n); return k >= 0 ? args[k + 1] : d; }, [a, b] = val('--graines', '1-10').split('-').map(Number), sortie = val('--sortie');
  const dire = l => { if (sortie !== null) appendFileSync(sortie, JSON.stringify(l) + '\n'); console.log(JSON.stringify(l)); };
  const lieux = val('--lieux', LIEUX.join(',')).split(','), duree = val('--duree') === null ? null : Number(val('--duree'));
  if (!lieux.every(l => LIEUX.includes(l))) throw new RangeError(`relier-s1 : lieux ${lieux} (${LIEUX.join(', ')})`);
  if (!(Number.isInteger(a) && Number.isInteger(b) && a >= 1 && b >= a)) throw new RangeError('relier-s1 : --graines a-b');
  if (args.includes('--longueurs')) {
    const L = [];
    for (const lieu of lieux) for (let g = a; g <= b; g++) for (const l of relever(lieu, g, { duree })) { L.push(l); dire(l); }
    for (const r of resumerLongueurs(L)) dire(r);
    return 0;
  }
  if (args.includes('--tenue')) {
    const L = [], v = Number(val('--variante', String(REGLE))), detour = Number(val('--detour', String(FACTEUR_DETOUR))), ici = val('--lieux') === null ? ['detour', 'contact'] : lieux;
    if (VARIANTES[v] === undefined || !(detour >= 0)) throw new RangeError('relier-s1 : --variante 0 à 4, --detour 0 ou plus');
    for (const lieu of ici) for (let g = a; g <= b; g++) for (const l of mesurerTenue(lieu, g, v, { duree, detour })) { L.push(l); dire(l); }
    for (const r of resumerTenue(L)) dire(r);
    return 0;
  }
  if (args.includes('--utilite')) {
    const L = [], v = Number(val('--variante', String(REGLE))), B = val('--bras', 'sans,regle').split(',');
    if (VARIANTES[v] === undefined || !B.every(x => Object.hasOwn(BRAS, x))) throw new RangeError(`relier-s1 : --variante 0 à 4, --bras ${Object.keys(BRAS).join(', ')}`);
    for (const x of B) for (let g = a; g <= b; g++) { const l = mesurerUtilite(g, x, x === 'sans' ? 0 : v, { duree, parade: !args.includes('--sans-parade') }); L.push(l); dire(l); }
    for (const r of resumerUtilite(L)) dire(r);
    return 0;
  }
  throw new RangeError('usage : node tools/sondes/relier-s1.mjs --longueurs, --tenue ou --utilite (voir l\'en-tête)');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  try { process.exitCode = principal(process.argv.slice(2)); } catch (e) { if (!(e instanceof RangeError)) throw e; console.error(e.message); process.exitCode = 2; }
}
