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
// 1 ter. garde-manger (décision 63 d du J3 ; patch SF6 de essais/lampe-3), avec parade, de la première annonce d'une lampe
//    qui brûle (point d'attente posé) à l'extinction, puis après elle tant qu'aucun gisement qu'il a appelé n'est vu
//    tenu : le premier gisement révélé non tenu (ordre de la trame) à 20 cellules au plus du point d'attente, hors du
//    disque de la lampe (r + 2), non épinglé et non appelé par lui depuis moins de 600 tics, reçoit un Appel de
//    gisement ; sans jeton libre, l'épingle la plus ancienne (t0) qui n'est pas au point d'attente est rappelée d'abord
//    (aucune : il attend). Elle se joue avant la tenue ;
// 1 bis. tenue (décision 88 b), après l'étape 4 : le corps à plus de 4 cellules du centre de la tache riche et aucune
//    épingle à ce centre, un jeton libre la rappelle (Appel d'étendue) ; la lampe tombe en dehors de la paillasse et le
//    corps qui s'en est éloigné y revient ;
// 2. intentionAtteinte : le jeton va au gisement révélé non tenu le plus riche hors des secteurs annoncés et non appelé
//    depuis moins de 600 tics (décision 83 b), F6 compris s'il est révélé (classe de quantité, puis à richesse égale la
//    plus grande quantité, puis le plus petit numéro). (S1-1e, décision 154 o.4) Une épingle usée rend aussi un jeton dû : le
//    gisement qu'elle visait n'est plus « appelé depuis moins de 600 tics », et le jeton reste dû tant qu'aucun Appel n'est parti ;
// 3. annonce de lampe (champ 26, genre 2, vue pour la première fois) : rappeler l'épingle dont la cible est dans un
//    secteur annoncé (l'octant autour du centre de l'annonce, comme observateur.js) ;
// 4. première annonce de lampe vue (décision 88 b ; avec `avance` à 'lampe' : la première fin de pouls où la fin de la
//    première lampe vue est passée, décision 83 a), ou tic 4 200 sans lampe : regler garde 0,8, puis Appel d'étendue au centre de la tache riche (F3, son centre vu au
//    tic 0). Avec `avance` à 0, cette étape a été jouée au tic 0 ; avec `avance` à 5 400, elle se joue sur la trame du
//    tic 5 399 (effet au tic 5 400). Sans jeton libre, son Appel remplace l'épingle la plus ancienne (remplacer ;
//    Choix : dans les trois variantes) ;
// 5. coeurRepu et jeton libre après l'étape 4 : pousser sur l'épingle la plus proche de la tache riche parmi celles qui avancent
//    (S1-1e : trait de service plein, sans « s'use dans N ») ; aucune : il attend ;
// Une épingle est au point d'un Appel à 3 cellules près (S1-1e : le doigt la pose à côté ; au point exact avant) ;
// Décision 89 (b), la lampe qui brûle (annonce dont la cellule visée, AN_C0, est ≥ 0 ; AN_CIBLE est alors son rayon r, AN_CX
// et AN_CY son centre) : avec parade, la cible des étapes 1 bis, 4 et 5 est le point d'attente (sur le segment du départ du
// corps, barycentre de ses cellules au tic 0, au centre, à r + 2 cellules du centre) jusqu'à l'extinction de la première
// lampe vue ; à l'extinction, les épingles posées au point d'attente sont rappelées, et la cible devient le point au-delà
// (r + 2 cellules après le centre, sur le même axe), que la tenue rappelle tant que le gisement révélé le plus proche du
// centre (à 10 cellules au plus) n'est pas tenu et qu'aucune épingle n'y est ; jusqu'à l'extinction, l'étape 2 écarte les
// gisements du disque, et l'étape 3 rappelle les épingles du disque. Sans parade, rien ne change ;
// 6. pioche ouverte (champ 30) : la carte 0 (Choix : la trame ne porte pas les chiffres d'arène à 600 s, au directeur),
//    sur la première trame où elle est ouverte, quel que soit le tic.
import {
  AN_GENRE, AN_T_ANNONCE, AN_FIN, AN_CIBLE, AN_CX, AN_CY, AN_LARGEUR, AN_LIGNES, EP_NUMERO, EP_X, EP_Y, EP_T0, EP_LARGEUR, EP_LIGNES,
  GENRES_ANNONCE, VIDE, PI_ETAT, AN_C0, GI_NUMERO, GI_X, GI_Y, GI_TENU_RAYON, GI_LARGEUR, GI_LIGNES, tenuDe,
} from '../lecteur-trame.js';
import {
  decide, jetonsLibres, tacheProche, gisementLePlusRiche, creerSuivi, suivreAtteintes, finDecision, epingleLaPlusProche, repu,
  centreTache, centreGisement, appelOuRemplacement, lever, useesDepuis, MOYENNE, PETITE, RICHE, GESTE2,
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
  return {
    curiosite, avance, parade, debut: false, suivi: creerSuivi(), riche: null, etape4: false, annonces: [], finLampe: -1, repuAvant: false, pousserEnAttente: false, pioche: false, appels: [],
    // décision 89 (b) : départ du corps ; lampe qui brûle (centre, rayon), point d'attente, point au-delà, extinction passée
    depart: null, disque: null, attente: null, audela: null, eteinte: false,
    // décision 63 (d) du J3 : le garde-manger — gisements appelés (x, y, tic à la suite), un d'eux vu tenu
    gm: [], gmFait: false,
    // S1-1e : les jetons revenus d'une épingle usée, pas encore rejoués
    dus: 0,
  };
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
    if (A[b + AN_C0] >= 0) { const dx = x - A[b + AN_CX], dy = y - A[b + AN_CY], r = A[b + AN_CIBLE]; if (dx * dx + dy * dy <= r * r) return true; continue; }
    if ((A[b + AN_CIBLE] >> octant(x - A[b + AN_CX], y - A[b + AN_CY])) & 1) return true;
  }
  return false;
}

// La cible des étapes 1 bis, 4 et 5 : la tache riche ; avec parade et une lampe qui brûle, le point d'attente jusqu'à
// l'extinction, puis le point au-delà (décision 89 b)
function cible(memoire) {
  if (!memoire.parade || memoire.attente === null) return memoire.riche;
  return memoire.eteinte ? memoire.audela : memoire.attente;
}

// Décision 89 (b) : la lampe qui brûle vue pour la première fois (ligne b de l'annonce) : centre, rayon, points d'attente
// et au-delà sur l'axe du départ au centre (sans départ, ou départ au centre : l'axe (0, 1))
function voirDisque(memoire, A, b) {
  const cx = A[b + AN_CX], cy = A[b + AN_CY], r = A[b + AN_CIBLE];
  memoire.disque = { x: cx, y: cy, r };
  let ux = 0, uy = 1;
  if (memoire.depart !== null) {
    const dx = cx - memoire.depart.x, dy = cy - memoire.depart.y, n = Math.hypot(dx, dy);
    if (n > 0) { ux = dx / n; uy = dy / n; }
  }
  const k = r + 2;
  memoire.attente = { x: Math.round(cx - k * ux), y: Math.round(cy - k * uy) };
  memoire.audela = { x: Math.round(cx + k * ux), y: Math.round(cy + k * uy) };
}

// (S1-1e) L'épingle de la colonne e est-elle celle d'un Appel posé en (x, y) ? (à GESTE2 près : le doigt la pose à côté)
const pres = (a, b, x, y) => (a - x) * (a - x) + (b - y) * (b - y) <= GESTE2;
const au = (E, e, x, y) => pres(E[e + EP_X], E[e + EP_Y], x, y);
// Une épingle est-elle posée en (x, y) ?
function epinglee(vue, x, y) {
  const E = vue.epingles;
  for (let p = 0; p < EP_LIGNES; p++) { const e = p * EP_LARGEUR; if (E[e + EP_NUMERO] !== VIDE && au(E, e, x, y)) return true; }
  return false;
}

// Décision 89 (b) : le gisement révélé le plus proche du centre de la lampe (10 cellules au plus) est-il tenu ? (aucun : non)
function visTenu(vue, d) {
  const G = vue.gisements; let bb = -1, bd = 101;
  for (let r = 0; r < GI_LIGNES; r++) {
    const b = r * GI_LARGEUR; if (G[b + GI_NUMERO] < 0) continue;
    const dx = G[b + GI_X] - d.x, dy = G[b + GI_Y] - d.y, dd = dx * dx + dy * dy;
    if (dd < bd) { bd = dd; bb = b; }
  }
  return bb >= 0 && tenuDe(G[bb + GI_TENU_RAYON]) === 1;
}

/** L'étape 1 ter, le garde-manger (décision 63 d du J3) ; rend le nombre de jetons libres. */
function gardeManger(vue, sortie, memoire, libres) {
  const G = vue.gisements, at = memoire.attente, dq = memoire.disque, gm = memoire.gm;
  for (let r = 0; r < GI_LIGNES; r++) {
    const b = r * GI_LARGEUR; if (G[b + GI_NUMERO] < 0) continue;
    const gx = G[b + GI_X], gy = G[b + GI_Y];
    if (tenuDe(G[b + GI_TENU_RAYON]) === 1) {
      for (let q = 0; q < gm.length; q += 3) if (gm[q] === gx && gm[q + 1] === gy) memoire.gmFait = true;
      continue;
    }
    if (Math.hypot(gx - at.x, gy - at.y) > 20 || Math.hypot(gx - dq.x, gy - dq.y) <= dq.r + 2) continue;
    let k = -1; for (let q = 0; q < gm.length; q += 3) if (gm[q] === gx && gm[q + 1] === gy) k = q;
    if (k >= 0 && vue.tic - gm[k + 2] < APPEL_VAIN) continue;
    if (epinglee(vue, gx, gy)) continue;
    if (libres <= 0) {
      const E = vue.epingles; let pm = -1, t0 = 0;
      for (let p = 0; p < EP_LIGNES; p++) {
        const e = p * EP_LARGEUR;
        if (E[e + EP_NUMERO] === VIDE || au(E, e, at.x, at.y)) continue;
        if (pm < 0 || E[e + EP_T0] < t0) { pm = p; t0 = E[e + EP_T0]; }
      }
      if (pm < 0) break;
      const n = E[pm * EP_LARGEUR + EP_NUMERO]; lever(memoire.suivi, n); sortie.push({ type: 'rappeler', epingle: n }); libres++;
    }
    if (k >= 0) gm[k + 2] = vue.tic; else gm.push(gx, gy, vue.tic);
    sortie.push({ type: 'appeler', x: gx, y: gy, typeAppel: 'gisement' }); libres--;
    break;
  }
  return libres;
}

/** L'étape 4 : garde 0,8 puis l'Appel de la cible (ou le remplacement de l'épingle la plus ancienne). */
function avancer(vue, sortie, memoire, libres) {
  memoire.etape4 = true;
  sortie.push({ type: 'regler', parametre: 'garde', valeur: GARDE_FAIBLE });
  if (memoire.riche === null) return libres;
  const cb = cible(memoire);
  const c = appelOuRemplacement(vue, memoire.suivi, cb.x, cb.y, 'etendue', libres, true);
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
  // (S1-1e) une épingle usée : le gisement qu'elle visait n'est plus un Appel vain, et son jeton reste dû jusqu'à un Appel
  for (const u of useesDepuis(vue, memoire.suivi)) {
    const a = memoire.appels;
    memoire.dus++;
    for (let k = a.length - 3; k >= 0; k -= 3) if (pres(a[k], a[k + 1], u.x, u.y)) a.splice(k, 3);
  }
  const atteintes = suivreAtteintes(vue, memoire.suivi);
  // 1. tic 0
  if (!memoire.debut) {
    memoire.debut = true;
    // décision 89 (b) : le départ, barycentre des cellules du corps (distance 0)
    let sx = 0, sy = 0, sn = 0;
    for (let i = 0; i < vue.W * vue.H; i++) if (distances[i] === 0) { sx += i % vue.W; sy += (i / vue.W) | 0; sn++; }
    if (sn > 0) memoire.depart = { x: sx / sn, y: sy / sn };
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
  // 0. extinction de la première lampe qui brûle (décision 89 b, avec parade) : les épingles du point d'attente rappelées
  if (memoire.parade && memoire.attente !== null && !memoire.eteinte && vue.tic + 1 >= memoire.finLampe) {
    memoire.eteinte = true;
    const E = vue.epingles, { x, y } = memoire.attente;
    for (let p = 0; p < EP_LIGNES; p++) {
      const e = p * EP_LARGEUR, n = E[e + EP_NUMERO];
      if (n === VIDE || !au(E, e, x, y)) continue;
      lever(memoire.suivi, n); sortie.push({ type: 'rappeler', epingle: n }); libres++;
    }
  }
  // 1 ter. garde-manger (décision 63 d du J3)
  if (memoire.parade && memoire.attente !== null && (!memoire.eteinte || !memoire.gmFait)) libres = gardeManger(vue, sortie, memoire, libres);
  // 1 bis. tenue (décision 88 b) : le corps loin de la cible (la tache riche) et aucune épingle à ce point ; après
  // l'extinction d'une lampe qui brûle (décision 89 b), le point au-delà tant que le gisement visé n'est pas tenu
  const cb = memoire.riche === null ? null : cible(memoire);
  if (memoire.etape4 && cb !== null && libres > 0 && !epinglee(vue, cb.x, cb.y)
    && (memoire.parade && memoire.eteinte ? !visTenu(vue, memoire.disque) : distances[cb.y * vue.W + cb.x] > TENUE_DISTANCE)) {
    sortie.push({ type: 'appeler', x: cb.x, y: cb.y, typeAppel: 'etendue' }); libres--;
  }
  // 2. intentionAtteinte : le gisement le plus riche hors des secteurs annoncés (sans parade : sans les écarter)
  // (décision 89 b : après l'extinction d'une lampe qui brûle, rien n'est plus écarté que les Appels vains)
  const ecarte = memoire.parade && !memoire.eteinte ? (x, y) => dansSecteur(vue, x, y) || vain(memoire, vue.tic, x, y) : (x, y) => vain(memoire, vue.tic, x, y);
  for (let k = Math.max(atteintes, memoire.dus); k > 0 && libres > 0; k--) {
    // (décision 83 b : pas un gisement appelé depuis moins de APPEL_VAIN tics ; atteint sans être tenu, il rendait le jeton à
    // chaque pouls)
    const g = gisementLePlusRiche(vue, sortie, ecarte);
    if (g < 0) break;
    const c = centreGisement(vue, g); memoire.appels.push(c.x, c.y, vue.tic); sortie.push({ type: 'appeler', x: c.x, y: c.y, typeAppel: 'gisement' }); libres--;
    if (memoire.dus > 0) memoire.dus--;
  }
  // 3. une annonce de lampe neuve : rappeler les épingles des secteurs annoncés (sans parade : aucune)
  const A = vue.annonces;
  for (let r = 0; r < AN_LIGNES; r++) {
    const b = r * AN_LARGEUR;
    if (A[b + AN_GENRE] !== GENRES_ANNONCE.lampe) continue;
    const t = A[b + AN_T_ANNONCE];
    // (décision 83 a : la fin de la première lampe vue ; une lampe par ronde, la plus lointaine reculait à chaque annonce)
    if (memoire.finLampe < 0) { memoire.finLampe = A[b + AN_FIN]; if (A[b + AN_C0] >= 0) voirDisque(memoire, A, b); }
    if (memoire.annonces.includes(t)) continue;
    memoire.annonces.push(t);
    if (!memoire.parade) continue;
    const E = vue.epingles;
    for (let p = 0; p < EP_LIGNES; p++) {
      const e = p * EP_LARGEUR, n = E[e + EP_NUMERO];
      if (n === VIDE) continue;
      if (A[b + AN_C0] >= 0) { const dx = E[e + EP_X] - A[b + AN_CX], dy = E[e + EP_Y] - A[b + AN_CY], r = A[b + AN_CIBLE]; if (dx * dx + dy * dy > r * r) continue; }
      else if (!((A[b + AN_CIBLE] >> octant(E[e + EP_X] - A[b + AN_CX], E[e + EP_Y] - A[b + AN_CY])) & 1)) continue;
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
    const cp = cible(memoire), p = epingleLaPlusProche(vue, cp.x, cp.y, true);
    if (p >= 0) { sortie.push({ type: 'pousser', epingle: vue.epingles[p * EP_LARGEUR + EP_NUMERO] }); libres--; memoire.pousserEnAttente = false; }
  }
  return finDecision(memoire.suivi, sortie);
}
