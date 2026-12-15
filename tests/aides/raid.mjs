// Aide des essais du raid de Carmin (lot R9 du J3 ; cahier du J3, partie 2 § 2.8 et § 2.9 ; J3-34).
//
// jouerRaid joue sceneRaid (src/logique/scenes.js) et relève, tic par tic, ce que les six points de J3-34 (a) lisent :
// les événements (avec leur tic), la matière par nutriment après chaque tic, les jetons de Carmin juste avant l'étape
// des rivales, ses épingles, sa feuille, et, sur demande, les champs 17 et 24 de la trame écrite après chaque tic.
// Une étape « sonde » est glissée juste avant l'étape des rivales (même tic, état figé de la décision) : elle relève les
// jetons de Carmin et le pont qu'elle devrait viser selon la règle du § 2.8, recalculé ici à part de carmin.js
// (pontAttendu) ; elle n'écrit rien dans le monde (instrument d'essai, comme les étapes tenues des scènes).
// jouerParadeRaid joue les parts « à l'annonce » et « au raid » des parades (§ 2.9 ; décision 14, sans soin) par des
// commandes du joueur soumises avant le tic où elles prennent effet.
import { avancer, matiere, soumettre } from '../../src/logique/monde.js';
import { sceneRaid, PLAN_RAID } from '../../src/logique/scenes.js';
import { lireStructures } from '../../src/logique/structures/index.js';
import { preparerEstimateurs, invaliderEstimateurs, distanceRivale } from '../../src/logique/rivales/estimateurs.js';
import { LIBRE } from '../../src/logique/intention.js';
import * as F from '../../src/logique/trame-format.js';
import { creerEcrivain, ecrireTrame, validerEvenements } from '../../src/logique/trame.js';
import { creerLecteur } from '../../src/interface/lecteur-trame.js';

export const CARMIN = 2, JOUEUR = 1;
const PORTEE = 60;

// ----------------------------------------------------------------------------------------------------------------------
// La règle du pont visé (§ 2.8), écrite ici à part de carmin.js, avec les Choix du lot R9 (lot-r9.md § 4) :
// les Ponts visibles du joueur (lireStructures, isole ≥ 1) ; pour chacun, sa cellule la plus proche de Carmin (le plus
// petit d_r des cellules à ≤ 2 d'elle, euclidienne ; départage par indice), à portée si ce d_r ≤ 60 ; son côté isolé :
// les cellules du joueur que la recherche depuis ses cœurs non provisoires (8 voisines, pas ouverts) n'atteint plus
// quand les cellules du pont et leurs 8 voisines du joueur sont ôtées (un cœur ôté reste du côté relié : décision 139 c,
// ci-dessous) ; s'il en a, la matière de gisement de ce côté (la
// somme des restes des gisements distincts que ses cellules touchent, 8 au plus) ; le pont visé : la plus grande
// matière, départagée par le plus petit numéro de structure, et qui sert au moins un gisement.
// ----------------------------------------------------------------------------------------------------------------------
export function pontAttendu(monde) {
  const J = monde.organismes[JOUEUR], L = monde.L, S = [], ns = lireStructures(monde, J, S);
  preparerEstimateurs(monde, CARMIN);
  let best = null;
  const ouvert = (i, d) => (monde.mur[i + monde.pasX[d]] | monde.mur[i + monde.pasY[d]]) === 0;
  for (let s = 0; s < ns; s++) {
    const P = S[s];
    if (P.type !== 'pont' || !(P.a.isole >= 1) || P.nCellules === 0) continue;
    let mi = -1, md = Infinity;
    for (const v of P.cellules) {
      const vx = v % L, vy = (v - vx) / L;
      let dv = Infinity;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        if (dx * dx + dy * dy > 4) continue;
        const X = vx + dx, Y = vy + dy; if (X < 1 || Y < 1 || X >= L - 1 || Y >= monde.H - 1) continue;
        dv = Math.min(dv, distanceRivale(monde, Y * L + X));
      }
      if (dv < md || (dv === md && v < mi)) { md = dv; mi = v; }
    }
    if (!(md <= PORTEE)) continue;
    const ote = new Set();
    for (const c of P.cellules) { ote.add(c); for (let d = 0; d < 8; d++) { const j = c + monde.voisin[d]; if (monde.proprio[j] === JOUEUR) ote.add(j); } }
    const vu = new Set(), file = [];
    for (const h of J.etat.coeurs) if (h.provisoire !== 1 && h.cellule >= 0 && monde.proprio[h.cellule] === JOUEUR && !ote.has(h.cellule) && !vu.has(h.cellule)) { vu.add(h.cellule); file.push(h.cellule); }
    // (décision 139 c, lot R9c : un cœur dans l'anneau reste du côté relié ; la recherche part, à sa place, des cellules
    // non ôtées du joueur les plus proches de lui, en pas à travers ses cellules ôtées. Forme d'avant : le cœur ôté était
    // sauté, et rien ne partait de lui.)
    for (const h of J.etat.coeurs) {
      if (h.provisoire === 1 || h.cellule < 0 || monde.proprio[h.cellule] !== JOUEUR || !ote.has(h.cellule)) continue;
      let couche = [h.cellule]; const vus = new Set(couche), graines = [];
      while (couche.length && !graines.length) {
        const suite = [];
        for (const i of couche) for (let d = 0; d < 8; d++) {
          const j = i + monde.voisin[d]; if (monde.proprio[j] !== JOUEUR || vus.has(j) || !ouvert(i, d)) continue;
          vus.add(j); if (ote.has(j)) suite.push(j); else graines.push(j);
        }
        couche = suite;
      }
      for (const j of graines) if (!vu.has(j)) { vu.add(j); file.push(j); }
    }
    for (let a = 0; a < file.length; a++) {
      const i = file[a];
      for (let d = 0; d < 8; d++) { const j = i + monde.voisin[d]; if (monde.proprio[j] === JOUEUR && !ote.has(j) && !vu.has(j) && ouvert(i, d)) { vu.add(j); file.push(j); } }
    }
    const gis = []; let isolees = 0, mat = 0;
    for (let a = 0; a < J.n; a++) {
      const i = J.liste[a]; if (vu.has(i) || ote.has(i)) continue;
      isolees++;
      const g = monde.gisement[i]; if (g === 0 || gis.includes(g) || gis.length >= 8) continue;
      gis.push(g); mat += monde.etat.gisements[g].reste;
    }
    if (isolees === 0 || gis.length === 0) continue;
    if (best === null || mat > best.matiere || (mat === best.matiere && P.numero < best.numero)) best = { numero: P.numero, cellule: mi, matiere: mat, gisements: gis.slice().sort((x, y) => x - y), reach: md };
  }
  invaliderEstimateurs(monde);
  return { pont: best, ponts: S.slice(0, ns).filter(p => p.type === 'pont' && p.a.isole >= 1).length };
}

/**
 * Joue sceneRaid(o) jusqu'au tic `jusqua` (ou jusqu'à raidFini + 1 si `arret`), et relève : evs [{ tic, e }], mat[k][t]
 * (matière après le tic t), avant[t] (à l'étape sonde des tics ≡ 2 : jetons libres de Carmin, pont attendu), epingles[t]
 * (épingles de Carmin après le tic : [n, type, cellule]), cibleMorsure[t] ([n, propriétaire après le tic de la cible de
 * chaque Morsure de Carmin du tic t − 1]), feuille[t] (genre de sa feuille après le tic), trame[t] (si `trame` :
 * lignes du champ 24 de Carmin et lignes du champ 17, après le tic). `parade` : jouerParadeRaid à chaque tic (`lecture` de
 * la contre-Poussée : 'front' ou 'litterale'). `monter(s)` :
 * un montage de la scène avant le premier tic (état déclaré seulement).
 */
export function jouerRaid({ jusqua = 1100, arret = true, trame = false, parade = null, lecture = 'front', sonde = true, monter = null, ...o } = {}) {
  const s = sceneRaid({ parade: parade ?? 'aucune', ...o }), { monde, carmin } = s;
  if (monter !== null) monter(s);
  const R = { s, evs: [], mat: [[], []], depart: [matiere(monde, 0), matiere(monde, 1)], avant: new Map(), epingles: [], cibleMorsure: [], feuille: [], trame: [], tA: -1, fini: -1 };
  if (sonde) {
    const rang = monde.etapes.findIndex(e => e.nom === 'rivales');
    monde.etapes.splice(rang, 0, { nom: 'sondeRaid', periode: 10, phase: 2, fonction: m => {
      const libres = carmin.etat.jetons.filter(j => j.etat === LIBRE).length;
      R.avant.set(m.tic, { libres, phase: carmin.etatJ2.raid.phase, tresorS: carmin.etat.coeurs[0].tresor[0], retenue: Array.from(carmin.retenue),
        attendu: carmin.etatJ2.raid.phase === 0 && libres >= 3 ? pontAttendu(m) : null });
    } });
  }
  let E = null, lecteur = null, tampon = null;
  if (trame) { tampon = new ArrayBuffer(F.tailleTrame(monde.L, monde.H)); E = creerEcrivain(monde, [tampon]); lecteur = creerLecteur(); }
  const etatParade = { numero: 0, lecture };
  while (monde.tic < jusqua) {
    const t = monde.tic, n0 = monde.evenements.length;
    if (parade !== null) jouerParadeRaid(monde, s, parade, R, etatParade);
    avancer(monde);
    for (const e of monde.evenements.slice(n0)) {
      R.evs.push({ tic: t, e });
      if (e.type === 'raidAnnonce' && R.tA < 0) R.tA = t;
      if (e.type === 'raidFini' && R.fini < 0) R.fini = t;
    }
    for (let k = 0; k < 2; k++) R.mat[k][t] = matiere(monde, k);
    R.epingles[t] = carmin.etat.intentions.map(x => [x.n, x.type, x.y * monde.L + x.x]);
    // le propriétaire, après le tic, de la cible de chaque Morsure de Carmin du tic d'avant (une Morsure prend fin
    // d'elle-même quand sa cible n'est plus au joueur : intention.js, entretenirMorsures)
    R.cibleMorsure[t] = (R.epingles[t - 1] ?? []).filter(x => x[1] === 5).map(x => [x[0], monde.proprio[x[2]]]);
    R.feuille[t] = carmin.etatJ2.feuille.genre;
    if (trame) {
      validerEvenements(E, ecrireTrame(E, 0));
      const v = lecteur.lire(tampon), ia = v.intentionsAutres, l24 = [], l17 = [];
      for (let r = 0; r < F.IA_LIGNES; r++) { const b = F.IA_LARGEUR * r; if (ia[b] === CARMIN) l24.push(Array.from(ia.subarray(b, b + F.IA_LARGEUR))); }
      const ev = v.evenements;
      for (let r = 0; r < F.EV_LIGNES && ev[F.EV_LARGEUR * r] !== 0; r++) l17.push(Array.from(ev.subarray(F.EV_LARGEUR * r, F.EV_LARGEUR * r + F.EV_LARGEUR)));
      R.trame[t] = { l24, l17, rel: Array.from(v.relations.subarray(19 * (CARMIN - 2), 19 * (CARMIN - 1))) };
    }
    // (avec la trame, la liste des événements n'est pas vidée : l'écrivain lit à partir de son dernier rang lu)
    if (!trame) monde.evenements.length = 0;
    if (arret && R.fini >= 0 && t > R.fini) break;
  }
  return R;
}

// la cellule de org2 révélée à org1, la plus proche (euclidienne) de (x, y) ; départage par indice ; −1 sans
function plusProche(monde, org1, org2, x, y, rayon = 12) {
  const L = monde.L; let b = -1, bd = Infinity;
  for (let dy = -rayon; dy <= rayon; dy++) for (let dx = -rayon; dx <= rayon; dx++) {
    const X = x + dx, Y = y + dy; if (X < 1 || Y < 1 || X >= L - 1 || Y >= monde.H - 1) continue;
    const i = Y * L + X, d = dx * dx + dy * dy; if (monde.proprio[i] !== org2.id || org1.revele[i] === 0) continue;
    if (d < bd || (d === bd && i < b)) { bd = d; b = i; }
  }
  return b;
}

// la cellule ni mur ni à org la plus proche (euclidienne) de (x, y) ; départage par indice ; −1 sans
function plusProcheLibre(monde, org, x, y, rayon = 12) {
  const L = monde.L; let b = -1, bd = Infinity;
  for (let dy = -rayon; dy <= rayon; dy++) for (let dx = -rayon; dx <= rayon; dx++) {
    const X = x + dx, Y = y + dy; if (X < 1 || Y < 1 || X >= L - 1 || Y >= monde.H - 1) continue;
    const i = Y * L + X, d = dx * dx + dy * dy; if (monde.mur[i] !== 0 || monde.proprio[i] === org.id) continue;
    if (d < bd || (d === bd && i < b)) { bd = d; b = i; }
  }
  return b;
}

/**
 * Les parts « à l'annonce » et « au raid » de la parade (§ 2.9, sans soin : décision 14 du cahier, « Appel de gisement
 * sur la colonie servie, puis Poussée », et contre-Morsure). Soumises avant le tic où elles jouent :
 * - contre-Poussée (contrePoussee, deux, complete), deux lectures (etat.lecture) :
 *   'litterale' (la lettre de la décision 14) : au tic t_A + 1, un Appel de gisement du joueur sur le centre du gisement
 *   de P de la salle est (la colonie que le pont sert) ; au tic t_A + 180, la Poussée vers cette épingle. Sur sceneRaid,
 *   le joueur couvre déjà ce gisement : l'épingle est atteinte aussitôt (intention.js, poserEpingle) et la Poussée est
 *   refusée (refus 7, « intention inconnue » ; graine 1, tic 782 : lot-r9.md) ;
 *   'front' (défaut, Choix du lot R9, au directeur) : au tic t_A + 180, un Appel du joueur (type selon la cible) sur la
 *   cellule ni mur ni au joueur la plus proche de l'épingle du raid (euclidienne ; départage par indice), puis, au même
 *   tic et dans cet ordre, la Poussée vers cette épingle (son numéro : numeroIntention + 1) ;
 * - contre-Morsure (contreMorsure, deux, cuirasseMorsure, complete) : au tic t_A + 240, une Morsure du joueur sur la cellule de
 *   Carmin révélée au joueur la plus proche de l'épingle du raid.
 * t_A est lu sur l'événement raidAnnonce (R.tA, relevé par jouerRaid au tic de l'annonce).
 */
export function jouerParadeRaid(monde, s, parade, R, etat) {
  const t = monde.tic, tA = R.tA; if (tA < 0) return;
  const poussee = parade === 'contrePoussee' || parade === 'deux' || parade === 'complete', morsure = parade === 'contreMorsure' || parade === 'deux' || parade === 'cuirasseMorsure' || parade === 'complete';
  if (etat.lecture === 'litterale') {
    if (poussee && t === tA + 1) { soumettre(monde, { type: 'appeler', org: JOUEUR, x: PLAN_RAID.est.x, y: PLAN_RAID.est.y, typeAppel: 'gisement' }); etat.attendre = true; }
    else if (poussee && etat.attendre && t === tA + 2) { etat.numero = s.joueur.etat.numeroIntention; etat.attendre = false; }
    if (poussee && t === tA + 180 && etat.numero > 0) soumettre(monde, { type: 'pousser', org: JOUEUR, epingle: etat.numero });
  } else if (poussee && t === tA + 180) {
    const Rd = s.carmin.etatJ2.raid, c = plusProcheLibre(monde, s.joueur, Rd.cibleX, Rd.cibleY);
    if (c >= 0) {
      soumettre(monde, { type: 'appeler', org: JOUEUR, x: c % monde.L, y: (c - (c % monde.L)) / monde.L });
      etat.numero = s.joueur.etat.numeroIntention + 1;
      soumettre(monde, { type: 'pousser', org: JOUEUR, epingle: etat.numero });
    }
  }
  if (morsure && t === tA + 240) {
    const Rd = s.carmin.etatJ2.raid, c = plusProche(monde, s.joueur, s.carmin, Rd.cibleX, Rd.cibleY);
    if (c >= 0) soumettre(monde, { type: 'mordre', org: JOUEUR, cible: CARMIN, x: c % monde.L, y: (c - (c % monde.L)) / monde.L });
  }
}

/**
 * Les lignes de la parade de réponse (lot R9c, décision 139 (b)) : sur sceneRaid({ tenu: true, nordOuvert: true }) sans
 * parade posée, le joueur ne commence à parer qu'à l'annonce. Les lignes de PARADES_RAID, sauf 'cuirasseMorsure' (la
 * Cuirasse n'est pas une commande du joueur : la scène la pose ; jouée en réponse, la ligne serait 'contreMorsure').
 */
export const PARADES_REPONSE = Object.freeze(['aucune', 'contrePoussee', 'contreMorsure', 'deux', 'secondChemin', 'complete']);
/** Les trois Appels d'étendue de la réponse « second chemin » : au-dessus de la salle ouest, au milieu, au-dessus de la salle est. */
export const APPELS_SECOND_CHEMIN = Object.freeze([[PLAN_RAID.ouest.x, 4], [(PLAN_RAID.ouest.x + PLAN_RAID.est.x) / 2, 4], [PLAN_RAID.est.x, 4]]);

/**
 * La parade de réponse (lot R9c, décision 139 (b), Choix R9c-3) : 'secondChemin' et 'complete' prennent le couloir nord
 * par trois Appels d'étendue du joueur (APPELS_SECOND_CHEMIN, y = 4, le milieu du couloir) soumis au tic t_A + 1 (ses 3
 * jetons) ; les parts « à l'annonce » et « au raid » de 'contrePoussee', 'contreMorsure', 'deux' et 'complete' sont
 * celles de jouerParadeRaid (elles commencent déjà après l'annonce ; 'complete' y joue 'deux').
 */
export function jouerReponseRaid(monde, s, reponse, R, etat) {
  if (!PARADES_REPONSE.includes(reponse)) throw new RangeError(`jouerReponseRaid : ${reponse} (${PARADES_REPONSE.join(', ')})`);
  const t = monde.tic, tA = R.tA; if (tA < 0) return;
  if ((reponse === 'secondChemin' || reponse === 'complete') && t === tA + 1) {
    for (const [x, y] of APPELS_SECOND_CHEMIN) soumettre(monde, { type: 'appeler', org: JOUEUR, x, y, typeAppel: 'etendue' });
  }
  const p = reponse === 'complete' ? 'deux' : reponse;
  if (p !== 'aucune' && p !== 'secondChemin') jouerParadeRaid(monde, s, p, R, etat);
}

/** Les événements d'un type, avec leur tic. */
export const evsDe = (R, type) => R.evs.filter(x => x.e.type === type);
