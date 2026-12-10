// PLASMODE v2 — le Scripté de La lampe (cahier du jalon 2, § 4.5, Choix ; § 0.7, décisions 25 et 26 a ; lot L, tâche
// 5 ; § 0.23, décision 88 b), options `curiosite` (1 par défaut ; 0 : le Scripté forcé à la Curiosité 0), `avance`
// ('annonce' par défaut : l'étape 4 à la première annonce de lampe vue ; 'lampe' : à la fin de la première lampe, le défaut
// d'avant la décision 88 ; 0 ou 5 400 : les deux variantes de la ligne « Quand avancer » de J2-41) et `parade` (true par
// défaut ; false : le joueur sans parade de J2-15, qui n'écarte pas les secteurs annoncés à l'étape 2 et ne rappelle pas
// ses épingles à l'étape 3). Il lit la trame à chaque fin de pouls (et celle du tic 0 ; scripte.js) et répond, dans cet
// ordre :
// 1. tic 0 : Curiosité réglée à son option si elle n'est pas 1 ; Appel d'étendue au centre de F1 (la tache moyenne la plus
//    proche), puis de F5 (la petite tache la plus proche). Avec `avance` à 0, l'étape 4 se joue au tic 0 à la place du
//    second Appel : Appel d'étendue au centre de F1, puis garde à 0,8 et Appel d'étendue au centre de la tache riche ; pas
//    d'Appel sur F5 ; la Curiosité reste à 1 ;
// 1 bis. tenue (décision 88 b), après l'étape 4 : le corps à plus de 4 cellules du centre de la tache riche et aucune
//    épingle à ce centre, un jeton libre la rappelle (Appel d'étendue) ; la lampe tombe en dehors de la paillasse et le
//    corps qui s'en est éloigné y revient ;
// 2. intentionAtteinte : le jeton va au gisement révélé non tenu le plus riche hors des secteurs annoncés et non appelé
//    depuis moins de 600 tics (décision 83 b), F6 compris s'il est révélé (classe de quantité, puis à richesse égale la
//    plus grande quantité, puis le plus petit numéro) ;
// 3. annonce de lampe (champ 26, genre 2, vue pour la première fois) : rappeler l'épingle dont la cible est dans un
//    secteur annoncé (l'octant autour du centre de l'annonce, comme observateur.js) ;
// 4. première annonce de lampe vue (décision 88 b ; avec `avance` à 'lampe' : la première fin de pouls où la fin de la
//    première lampe vue est passée, décision 83 a), ou tic 4 200 sans lampe : regler garde 0,8, puis Appel d'étendue au centre de la tache riche (F3, son centre vu au
//    tic 0). Avec `avance` à 0, cette étape a été jouée au tic 0 ; avec `avance` à 5 400, elle se joue sur la trame du
//    tic 5 399 (effet au tic 5 400). Sans jeton libre, son Appel remplace l'épingle la plus ancienne (remplacer ;
//    Choix : dans les trois variantes) ;
// 5. coeurRepu et jeton libre après l'étape 4 : pousser sur l'épingle la plus proche de la tache riche ;
// 6. pioche ouverte (champ 30) : la carte 0 (Choix : la trame ne porte pas les chiffres d'arène à 600 s, au directeur),
//    sur la première trame où elle est ouverte, quel que soit le tic.
import {
  AN_GENRE, AN_T_ANNONCE, AN_FIN, AN_CIBLE, AN_CX, AN_CY, AN_LARGEUR, AN_LIGNES, EP_NUMERO, EP_X, EP_Y, EP_LARGEUR, EP_LIGNES,
  GENRES_ANNONCE, VIDE, PI_ETAT,
} from '../lecteur-trame.js';
import {
  decide, jetonsLibres, tacheProche, gisementLePlusRiche, creerSuivi, suivreAtteintes, finDecision, epingleLaPlusProche, repu,
  centreTache, centreGisement, appelOuRemplacement, lever, MOYENNE, PETITE, RICHE,
} from './scripte.js';

/** La Garde Faible (étape 4) ; le tic de l'étape 4 sans lampe ; les valeurs de l'option avance. */
export const GARDE_FAIBLE = 0.8, TIC_SANS_LAMPE = 4200, AVANCES = Object.freeze(['annonce', 'lampe', 0, 5400]);

/** Décision 88 (b) : la distance d'écran (5 par cellule) au-delà de laquelle la tenue rappelle la tache riche. */
export const TENUE_DISTANCE = 20;

/** L'octant (0 à 7) du vecteur (dx, dy), la règle d'observateur.js : floor(θ/45°), θ = atan2(dy, dx) dans [0°, 360°). */
export function octant(dx, dy) {
  if (dy > 0 || (dy === 0 && dx > 0)) {
    if (dx > 0) return dy < dx ? 0 : 1;
    return dy > -dx ? 2 : 3;
  }
  if (dy === 0 && dx === 0) return 0;
  if (dx < 0) return -dy < -dx ? 4 : 5;
  return -dy > dx ? 6 : 7;
}

/**
 * La mémoire neuve du Scripté de La lampe ; options : `curiosite` (0, 1, 2 ; 1 par défaut), `avance` (AVANCES ; 'annonce'
 * par défaut), `parade` (booléen ; true par défaut).
 */
export function creerMemoireLampe({ curiosite = 1, avance = 'annonce', parade = true } = {}) {
  if (![0, 1, 2].includes(curiosite)) throw new RangeError(`politiqueLampe : curiosite ${curiosite} (0, 1 ou 2)`);
  if (!AVANCES.includes(avance)) throw new RangeError(`politiqueLampe : avance ${avance} ('annonce', 'lampe', 0 ou 5400)`);
  if (typeof parade !== 'boolean') throw new RangeError(`politiqueLampe : parade ${parade} (true ou false)`);
  return { curiosite, avance, parade, debut: false, suivi: creerSuivi(), riche: null, etape4: false, annonces: [], finLampe: -1, repuAvant: false, pousserEnAttente: false, pioche: false, appels: [] };
}

/** Décision 83 (b) : le délai (tics) avant de rappeler un gisement déjà appelé (étape 2). */
export const APPEL_VAIN = 600;
// Le gisement de centre (x, y) a-t-il été appelé il y a moins de APPEL_VAIN tics ? (memoire.appels : x, y, tic à la suite)
function vain(memoire, tic, x, y) {
  const a = memoire.appels;
  for (let k = a.length - 3; k >= 0; k -= 3) if (a[k] === x && a[k + 1] === y) return tic - a[k + 2] < APPEL_VAIN;
  return false;
}

// Le point (x, y) est-il dans un secteur d'une lampe annoncée ou en cours (fin à venir) ?
function dansSecteur(vue, x, y) {
  const A = vue.annonces;
  for (let r = 0; r < AN_LIGNES; r++) {
    const b = r * AN_LARGEUR;
    if (A[b + AN_GENRE] !== GENRES_ANNONCE.lampe || !(A[b + AN_FIN] > vue.tic)) continue;
    if ((A[b + AN_CIBLE] >> octant(x - A[b + AN_CX], y - A[b + AN_CY])) & 1) return true;
  }
  return false;
}

/** L'étape 4 : garde 0,8 puis l'Appel de la tache riche (ou le remplacement de l'épingle la plus ancienne). */
function avancer(vue, sortie, memoire, libres) {
  memoire.etape4 = true;
  sortie.push({ type: 'regler', parametre: 'garde', valeur: GARDE_FAIBLE });
  if (memoire.riche === null) return libres;
  const c = appelOuRemplacement(vue, memoire.suivi, memoire.riche.x, memoire.riche.y, 'etendue', libres, true);
  if (c === null) return libres;
  sortie.push(c);
  return c.type === 'appeler' ? libres - 1 : libres;
}

/**
 * Remplit `sortie` (vidée d'abord) des commandes du Scripté de La lampe pour la trame lue dans `vue`, avec `distances` la
 * distance d'écran de ses cellules et `memoire` (creerMemoireLampe) ; rend leur nombre.
 */
export function politiqueLampe(vue, distances, sortie, memoire) {
  sortie.length = 0;
  // 6. la pioche ouverte : sur la première trame où elle l'est
  if (vue.pioche[PI_ETAT] === 1) {
    if (memoire.pioche) return 0;
    memoire.pioche = true;
    sortie.push({ type: 'pioche', carte: 0 });
    return 1;
  }
  if (!decide(vue.tic)) return 0;
  let libres = jetonsLibres(vue);
  const atteintes = suivreAtteintes(vue, memoire.suivi);
  // 1. tic 0
  if (!memoire.debut) {
    memoire.debut = true;
    const t3 = tacheProche(vue, distances, RICHE, sortie, false);
    if (t3 >= 0) memoire.riche = centreTache(vue, t3);
    if (memoire.curiosite !== 1 && memoire.avance !== 0) sortie.push({ type: 'regler', parametre: 'curiosite', valeur: memoire.curiosite });
    const t1 = tacheProche(vue, distances, MOYENNE, sortie, true);
    if (t1 >= 0 && libres > 0) { const c = centreTache(vue, t1); sortie.push({ type: 'appeler', x: c.x, y: c.y, typeAppel: 'etendue' }); libres--; }
    if (memoire.avance === 0) { libres = avancer(vue, sortie, memoire, libres); return finDecision(memoire.suivi, sortie); }
    const t5 = tacheProche(vue, distances, PETITE, sortie, true);
    if (t5 >= 0 && libres > 0) { const c = centreTache(vue, t5); sortie.push({ type: 'appeler', x: c.x, y: c.y, typeAppel: 'etendue' }); libres--; }
    memoire.repuAvant = repu(vue);
    return finDecision(memoire.suivi, sortie);
  }
  // 1 bis. tenue (décision 88 b) : le corps loin du centre de la tache riche et aucune épingle à ce centre
  if (memoire.etape4 && memoire.riche !== null && libres > 0 && distances[memoire.riche.y * vue.W + memoire.riche.x] > TENUE_DISTANCE) {
    const E = vue.epingles, { x, y } = memoire.riche;
    let vise = false;
    for (let p = 0; p < EP_LIGNES && !vise; p++) {
      const e = p * EP_LARGEUR;
      vise = E[e + EP_NUMERO] !== VIDE && E[e + EP_X] === x && E[e + EP_Y] === y;
    }
    if (!vise) { sortie.push({ type: 'appeler', x, y, typeAppel: 'etendue' }); libres--; }
  }
  // 2. intentionAtteinte : le gisement le plus riche hors des secteurs annoncés (sans parade : sans les écarter)
  const ecarte = memoire.parade ? (x, y) => dansSecteur(vue, x, y) || vain(memoire, vue.tic, x, y) : (x, y) => vain(memoire, vue.tic, x, y);
  for (let k = 0; k < atteintes && libres > 0; k++) {
    // (décision 83 b : pas un gisement appelé depuis moins de APPEL_VAIN tics ; atteint sans être tenu, il rendait le jeton à
    // chaque pouls)
    const g = gisementLePlusRiche(vue, sortie, ecarte);
    if (g < 0) break;
    const c = centreGisement(vue, g); memoire.appels.push(c.x, c.y, vue.tic); sortie.push({ type: 'appeler', x: c.x, y: c.y, typeAppel: 'gisement' }); libres--;
  }
  // 3. une annonce de lampe neuve : rappeler les épingles des secteurs annoncés (sans parade : aucune)
  const A = vue.annonces;
  for (let r = 0; r < AN_LIGNES; r++) {
    const b = r * AN_LARGEUR;
    if (A[b + AN_GENRE] !== GENRES_ANNONCE.lampe) continue;
    const t = A[b + AN_T_ANNONCE];
    // (décision 83 a : la fin de la première lampe vue ; une lampe par ronde, la plus lointaine reculait à chaque annonce)
    if (memoire.finLampe < 0) memoire.finLampe = A[b + AN_FIN];
    if (memoire.annonces.includes(t)) continue;
    memoire.annonces.push(t);
    if (!memoire.parade) continue;
    const E = vue.epingles;
    for (let p = 0; p < EP_LIGNES; p++) {
      const e = p * EP_LARGEUR, n = E[e + EP_NUMERO];
      if (n === VIDE || !((A[b + AN_CIBLE] >> octant(E[e + EP_X] - A[b + AN_CX], E[e + EP_Y] - A[b + AN_CY])) & 1)) continue;
      lever(memoire.suivi, n);
      sortie.push({ type: 'rappeler', epingle: n });
    }
  }
  // 4. la première annonce de lampe vue (avance 'lampe' : sa fin ; tic 4 200 sans lampe ; ou le tic 5 400 de la variante)
  if (!memoire.etape4) {
    const suivant = vue.tic + 1;
    const pret = memoire.avance === 5400 ? suivant >= 5400
      : memoire.finLampe >= 0 ? memoire.avance === 'annonce' || suivant >= memoire.finLampe : suivant >= TIC_SANS_LAMPE;
    if (pret) libres = avancer(vue, sortie, memoire, libres);
  }
  // 5. coeurRepu et jeton libre après l'étape 4 : pousser vers la tache riche
  const rp = repu(vue);
  if (rp && !memoire.repuAvant) memoire.pousserEnAttente = true;
  if (!rp) memoire.pousserEnAttente = false;
  memoire.repuAvant = rp;
  if (memoire.etape4 && memoire.pousserEnAttente && libres > 0 && memoire.riche !== null) {
    const p = epingleLaPlusProche(vue, memoire.riche.x, memoire.riche.y);
    if (p >= 0) { sortie.push({ type: 'pousser', epingle: vue.epingles[p * EP_LARGEUR + EP_NUMERO] }); libres--; memoire.pousserEnAttente = false; }
  }
  return finDecision(memoire.suivi, sortie);
}
