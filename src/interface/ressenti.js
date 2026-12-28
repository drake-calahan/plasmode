// PLASMODE v2 — le ressenti à l'écran (sprint S1, lot S1-1d ; docs/v2/s1/SPEC.md § 3.3, points 1, 5, 6 et 7) : ce que la
// toile montre par-dessus la peau pour qu'une cause soit vue là où elle agit, et ce que le carnet en dit au même tic. Le
// trait de service de chaque épingle (champ 50), l'épingle usée qui s'efface, la croix et la cause d'une rupture
// (événement `rupture`), « tombe dans N » au contact (champ 21), « affamé 2/3 » (champ 48), l'onde d'une Poussée et le
// glyphe des sites (champ 41). creerRessenti() lit une trame par tic et garde ce qui dure plus d'un tic ; son modèle est
// en cellules, sans caméra. placerRessenti() le pose à l'écran, tracerRessenti() le dessine (lentilles.js les appelle).
import {
  JOUEUR, VIDE, EVENEMENTS, EV_TYPE, EV_A1, EV_A2, EV_A3, EV_LARGEUR, EV_LIGNES, EP_NUMERO, EP_X, EP_Y, EP_TYPE,
  EP_LARGEUR, EP_LIGNES, CO_X, CO_Y, CO_REPU, CO_TRESOR, REPU_PROVISOIRE, CO_LARGEUR, CO_LIGNES, OR_ORDRE, OR_DABORD, OR_SERVIE, OR_TENUES, OR_SANS_PROGRES,
  OR_SEUIL, OR_RESTE, OR_JALON, OR_NB_JALONS, OR_X1, OR_LARGEUR, EC_GENRE, EC_X, EC_Y, EC_ETAT, EC_LARGEUR, EC_LIGNES, GENRES_ECHEANCE, TYPES_EPINGLE,
  SG_LIGNES, ETATS_SITE, CONTACT_SANS_PERTE, PO_ORG, PO_COEUR, PO_EPINGLE, PO_LARGEUR, PO_LIGNES,
  SO_NUMERO, SO_SOUCHE, SO_ETAT, SO_CELLULES, SO_LARGEUR, SO_LIGNES, SO_VIVANT, SO_DEVOREE, SO_FUSIONNEE, VO_RESTE, ACTES_SORT, GENRES_INTENTION,
  IA_GENRE, IA_CIBLE, IA_T_EFFET, IA_LARGEUR, IA_LIGNES, CAUSES_DEPLACEMENT, CAUSES_RUPTURE, coupeurDe,
  BI_SURPLUS, JE_LIBRES, PL_BRAS, PL_SOL_EN_PLAIE, TJ_ETAT, TJ_X, TJ_Y, TJ_LARGEUR, ETATS_TRAJET,
} from './lecteur-trame.js';
import { RAYON_TETE, SOMMET_EPINGLE, RAYON_JALON, SOMMET_JALON } from './selection.js';
import { passageDe, tenirAttire, siteDe, lieuSeparation, fermeur, marcheDuCoeur, departEnSecondes, trouPres, suivreTrou, estReste, coeurCoupe, soucheMontree } from './vue-ecran.js';
import { ajouterBras } from './portee-morsure.js';
import { creerArrets, ARRET_COUPE } from './arret.js';
import { creerFils } from './fil-coupe.js';
import { DEMI_CROIX } from './noms-carte.js';
import { morceauRompu, manqueDeRoute } from './route.js';
import { suivreCroix } from './croix-coupe.js';
import { creerMontre } from './montrer-part.js';
import { conseilDe } from './conseil.js';
import { creerBoucles, organePerdu } from './boucle.js';
import { creerCompteDetour } from './compte-detour.js';
import { teteAppel, detourAppel, traitPousse, creerSuiviBras } from './passage-appel.js';
import { insecable } from './textes/typographie.js';
import { aFaim, COEUR_ATTEND, departCourt, etiquetteDepart, phraseCoupure, phraseFaim, rnd } from './textes/eveil.js';
import { etapeRelier, PASSAGE_OUVERT, PASSAGE_PERDU, texteChuteRelier } from './textes/ordres.js';
import {
  etiquetteRupture, ligneRupture, BOUCLE_PERDUE, ligneBoucle, ligneUsure, ligneMorsureUsee, ligneRelais, COEUR_MORT, SERVICE_ATTENTE, SERVICE_DABORD, serviceTenues, serviceNumero,
  suse, motArret, ligneArret, etiquettesArret, combat, resteDe, resteCourt, siteMaturite, passageFerme, lignePassage, rivaleMorte, ligneRivaleMorte, trouReste, ligneTrou, lignePart, ligneMorsureFinie, ligneChute, SECOND_COEUR, SECOND_NE, SECOND_FONDU, SECOND_PERDU,
  COEUR_SAUTE, ligneSaut, SORT_LEVE, annonceTombee, morsurePrise, morsureSansCible, ligneParee, ligneSansSuite, ligneCoupee, ODEUR_SUIVIE, LIGNE_ODEUR, COEUR_HORS_DE_VUE, LIGNE_HORS_DE_VUE, COEUR_ARRIVE, COEUR_ARRETE, ODEUR_SUIVIE_ROUTE, LIGNE_ODEUR_ROUTE, LIGNE_AUTRE_BRAS, routeCourte, ligneRouteFinie,
} from './textes/ressenti.js';
import { creerGain } from './gain.js';
import { creerSeconds, DUREE_NOMME } from './seconds.js';
import { creerIssues } from './issues.js';
import { creerPression } from './pression.js';
import { creerFinStock } from './fin-stock.js';
import { nomFlocon } from './textes/gain.js';
import { creerVenuesRivale } from './venues-rivale.js';
import { creerParades } from './parer.js';
import { placerGoutte } from './ecarts.js';

/** (Décision 162 f) L'annonce d'une rivale qui n'a pas lieu se dit « parée » à sa place, 3 s (tics) ; (161 k) l'odeur suivie, au flocon, aussi. */
export const DUREE_PAREE = 30;
/**
 * (Décisions 162 g et 163 b) La cause d'une rupture est une Morsure quand une épingle de Morsure est à 6 cellules au plus : la règle l'écrit (contact.js), l'écran la
 * répète. (Décision 184 a) Un combat, lui, ne la lit plus : une Morsure posée ne mord qu'à la fin du pouls, dans son bras ; à 6 cellules, « mordues par toi » était
 * faux 42 fois sur 64.
 */
export const PRES_MORSURE = 6;
/** Les durées, en tics : la croix d'une rupture, le trou devant un bras arrivé et le saut du cœur (3 pouls), l'onde d'une Poussée (1 pouls), l'épingle usée (0,5 s). */
/** (Décision 208 b, 1) Ce qui s'éteint ne le montre que dans ses dernières secondes : son compte, son anneau, le liseré de son trait. */
export const DERNIERES = 100;
export const DUREE_RUPTURE = 180, DUREE_ONDE = 60, DUREE_USURE = 5, DUREE_TROU = 180, DUREE_SAUT = 180;
/** (Décision 172 c, point 5) Un reste d'une rivale se nomme 3 pouls à sa naissance (tics), puis tant qu'il touche ton corps. */
export const DUREE_RESTE = 180;
const POULS = 60;
/** Au plus quatre croix et deux trous à la fois ; une ligne de carnet par cause de rupture en 30 s, et de faim en 60 s ; le liseré dès 15 s sans progrès. */
export const RUPTURES_MAX = 4, TROUS_MAX = 2, SILENCE_RUPTURE = 300, SILENCE_FAIM = 600, SANS_PROGRES = 150;
/**
 * (Décision 190 e) « Rompu ici » ne se dit que d'une rupture qui sépare un morceau d'au moins cinq cellules vivantes. Sur trente parties (vivres, assaut, Le détour, graines 1
 * à 10 ; tools/sondes/rompu-190.mjs), 115 des 181 ruptures en séparaient moins, 82 une seule : le corps passait de 55 à 54 cellules, et l'écran lui disait coupé ce qui n'existait pas.
 */
export const ROMPU_MIN = 5;
/** (Décision 211-6) Une boucle refaite se lit une fois par seconde (tics). */
export const PAS_BOUCLE = 10;
/** « tombe dans N » : N au plus. */
export const TOMBE_MAX = 3;
/**
 * (Décision 155 e) Deux cellules mordues à 8 cellules l'une de l'autre au plus (de colonne et de ligne) sont du même combat : une seule
 * étiquette. Mesuré à Premier contact (joueur neuf, graine 11 ; Scripté, graines 1 et 3) : dès 4, l'anneau de mur n'en garde qu'une ;
 * 8 vaut 70 px à l'écran de 1400 × 966, moins que la largeur de l'étiquette.
 */
export const DISTANCE_COMBAT = 8;
/** Un `delie` sans `rupture` dans ces 10 tics est une séparation sans mort (lot-s1-1c.md, § 5, 2). */
export const APPARIEMENT = 10;
/** (T2b-14) Tics après une coupe d'une rivale qui t'a pris des cellules où la fin de sa suivante dit que c'est la suivante. */
export const APRES_COUPE = 100;
const SITES_JOINTS = 3;
const ORDRE_PRENDRE = 1, ORDRE_MORSURE = 5, FAIM_MORTELLE = 2;

/** L'épingle de numéro `numero` est-elle une Route ? */
function estRoute(vue, numero) {
  for (let b = 0; b < EP_LIGNES * EP_LARGEUR; b += EP_LARGEUR) if (vue.epingles[b + EP_NUMERO] === numero) return vue.epingles[b + EP_TYPE] === TYPES_EPINGLE.route;
  return false;
}
/**
 * Le ressenti d'une partie (`lieu` : ecranDuLieu de page.js, ou null) : `trame(vue)` à chaque trame lue (les événements d'un tic déjà lu ne comptent pas deux fois),
 * `annonces()` les lignes de carnet que la dernière trame a fait naître (`[{ cle, texte }]`), `modele` ce qui est montré :
 * `services` ({ numero, x0, y0, x1, y1, etat: 'plein' | 'attente', dabord, texte, use, mots : son étiquette du plus long au plus court quand quelque chose l'arrête ou qu'elle s'use, décision 183, route : une Route, (x1, y1) son jalon courant, S1-2c1, detour : les cellules où son trait tourne, à plat, ou null, décision 199 b }), `arrets` (arret.js), `ruptures` ({ x, y, texte, dit : la phrase de la souris, T2b-4, coupe : elle dit une coupe et part avec sa part, croix-coupe.js }),
 * `tombes` ({ x, y, texte, court, soi, n, x0, y0, x1, y1 } : un combat, sa cellule la plus pressée et sa boîte, décision 155 e), `coeurs` ({ x, y, texte }), `ondes` ({ x0, y0, x1, y1, age }), `usees` ({ x, y, age }),
 * `gain` (où va le gain et pourquoi il baisse : le modèle de gain.js, décision 194), `restes` ({ x, y, texte, court, taille } : un reste d'une rivale, coupé de son cœur, un seul à la fois, décision 172 c ; `taille`, ses cellules),
 * `trous` ({ x0, y0, x1, y1, x, y, n, texte } : le trou devant un bras arrivé, décision 155 f), `sauts` ({ x0, y0, x1, y1, texte } : le cœur passé sur le plus gros morceau après une rupture, décision 156 a), `sites` ({ x, y, mur, texte }), `sorts` ({ org, souche, x, y, tEffet }, les sorts Dévorer annoncés sur un cœur du joueur), `marques` ({ categorie, fait }, celles que le joueur a gagnées dans le lieu, pour la carte de fin).
 */
export function creerRessenti(lieu = null) {
  const arrets = creerArrets();   // (décision 183) ce qui arrête chaque Appel
  const fils = creerFils();   // (décision 208 b, 3) où s'arrête le trait d'un bras coupé
  const gain = creerGain(lieu ?? undefined);     // (décision 194) où va le gain, et pourquoi il baisse : au panneau Économie, jamais sur la carte
  const seconds = creerSeconds();   // (décision 203 d) les parts détachées, leur compte à rebours et leurs seconds cœurs
  const issues = creerIssues();   // (décision 203 d) pourquoi une annonce d'une rivale est tombée, et comment une Morsure du joueur a fini
  const pression = creerPression();   // (décision 203 d) le cœur d'Azur pressé : le compte, ta force, et pourquoi il retombe
  const venues = creerVenuesRivale(gain.nom);   // (décision 258 b et c) sous un objectif de stock : où elle vient, ce qu'elle te mange, et quelle colonie est partie
  const finStock = creerFinStock(lieu?.objectif ?? null, (v, n) => nomFlocon(gain.nom(v, n)));   // (décision 267 d) la dernière minute d'un objectif de stock : ce qui manque, et ta colonie la plus basse
  const parades = creerParades();   // (décision 215 d) ce que l'écran dit d'une coupe annoncée, aux ciseaux et en bas
  const modele = { gain: gain.modele, pression: pression.etat, venues: venues.modele, fin: finStock.modele, parades: parades.dits, parts: seconds.parts, nes: seconds.nes, butes: seconds.butes, services: [], arrets: arrets.dits, causes: arrets.causes, ruptures: [], montree: { numero: -1, jusqua: 0 }, tombes: [], combats: [], restes: [], coeurs: [], ondes: [], usees: [], trous: [], sauts: [], sites: [], sorts: [], marques: [], parees: [], detour: null };
  const rivales = new Map();    // org → { souche, i : sa dernière cellule vue, tue : sa fin est déjà dite }
  const silences = new Map();   // cause de rupture → tic de sa dernière ligne de carnet
  const boucles = creerBoucles();   // (décision 211-6) deux chemins de ton corps qui n'en font plus qu'un
  const detour = creerCompteDetour(boucles); modele.detour = detour.compte;   // (T2b-11, nº 9) ce que la carte de fin du Détour dira
  const perdus = new Set();   // (212 a) les ordres dont l'écran a déjà dit que leur cœur est sorti de vue
  const attentes = new Int32Array(CO_LIGNES).fill(-1);   // (230 a) la cible de l'ordre dont l'écran a déjà dit que le cœur attend, par rang ; −1, aucune
  const coupures = new Int32Array(CO_LIGNES).fill(-1), coupes = new Int32Array(CO_LIGNES).fill(-1);   // de même, celle dont il a dit que le cœur est coupé de ton corps ; et depuis quel tic il l'est, −1 sinon
  const tues = [];   // les ruptures tues (190 e) des dix derniers tics : { c : la cellule morte, cause, t }
  let finCoupe = -Infinity;   // (215 d) le tic où la fin d'une coupe annoncée s'est dite : une seule par coupe
  let coupeA = -Infinity, coupePar = 0;   // (T2b-14) la dernière coupe d'une rivale qui t'a pris des cellules : son tic, et qui
  let annonces = [], dernierTic = -1, ticRupture = -Infinity, coeursAvant = [], faims = [], enPlace = null, depart = null, ticSecond = -Infinity, derniere = null;   // derniere : la dernière trame lue ; ticSecond : la dernière naissance d'un second cœur du joueur ; enPlace : la phrase vraie d'un cœur affamé qui reste en place, à cette trame ; depart : celle d'un cœur qui part au pouls suivant

  // les cœurs du joueur de la trame, dans l'ordre du champ 11
  function coeursDe(vue) {
    const C = vue.coeurs, l = [];
    for (let r = 0; r < CO_LIGNES; r++) { const b = r * CO_LARGEUR; if (C[b + CO_X] >= 0) l.push({ x: C[b + CO_X], y: C[b + CO_Y], second: (C[b + CO_REPU] & REPU_PROVISOIRE) !== 0 }); }
    return l;
  }
  // (décision 230 a) un cœur envoyé plus loin que ton corps attend à son bout : dit une fois par ordre ; après, sa flèche le dit. (jugement 3) Coupé de ce corps depuis deux secondes, comme un bras
  // (arret.js, ARRET_COUPE), il le dit à la place, une fois par ordre aussi, même si l'attente s'est dite
  function attendre(vue) {
    const T = vue.trajets;
    for (let r = 0; T !== undefined && r < CO_LIGNES; r++) {
      const b = r * TJ_LARGEUR, cible = T[b + TJ_Y] * vue.W + T[b + TJ_X];
      const coupe = coeurCoupe(vue, r); if (coupe === 0) coupes[r] = -1; else if (coupes[r] < 0) coupes[r] = vue.tic;
      if (T[b + TJ_ETAT] === 0) attentes[r] = coupures[r] = -1;
      else if (coupe > 0) { if (coupures[r] !== cible && vue.tic - coupes[r] >= ARRET_COUPE) { attentes[r] = coupures[r] = cible; annonces.push({ cle: 'coeur.coupe', texte: phraseCoupure(coupe), tient: () => coeurCoupe(derniere, r) > 0 }); } }
      else if (T[b + TJ_ETAT] === ETATS_TRAJET.attend && attentes[r] !== cible) { attentes[r] = cible; annonces.push({ cle: 'coeur.attend', texte: `${COEUR_ATTEND}.`, tient: () => derniere.trajets[b + TJ_ETAT] === ETATS_TRAJET.attend }); }
    }
  }
  // la cellule du corps la plus proche de (x, y), ou null sans corps
  function plusProche(vue, x, y) {
    const P = vue.proprio, W = vue.W;
    let mieux = Infinity, cx = -1, cy = -1;
    for (let j = 0, i = 0; j < vue.H; j++) {
      const dy = (j - y) * (j - y);
      if (dy >= mieux) { i += W; continue; }
      for (let k = 0; k < W; k++, i++) if (P[i] === JOUEUR) { const q = (k - x) * (k - x) + dy; if (q < mieux) { mieux = q; cx = k; cy = j; } }
    }
    return cx < 0 ? null : { x: cx, y: cy };
  }

  // (215 d) la coupe d'une rivale s'annonce : sa fin se dit chaque fois, une phrase par coup, la part qui tombe juste après comprise ; une autre cause, une fois en trente secondes
  function finDite(t) { if (t - finCoupe <= APPARIEMENT) return false; finCoupe = t; return true; }
  // (T2b-14) la fin d'une coupe qui n'a pas eu lieu : juste après une vraie, elle dit que c'est la suivante
  const sansCoupe = (t, org, souche, texte, issue) => (org === coupePar && t - coupeA < APRES_COUPE && issue !== 'paree' ? ligneSansSuite(souche, issue) : ligneParee(GENRES_INTENTION.coupeEtrangere, texte, issue));
  function seDit(t, cle, cause) { if (cause === CAUSES_RUPTURE.coupeEtrangere) return finDite(t); if (t - (silences.get(cle) ?? -Infinity) < SILENCE_RUPTURE) return false; silences.set(cle, t); return true; }
  // la croix d'une rupture, à la cellule morte `c`, et sa ligne de carnet ; (215 d) celle d'une coupe annoncée ne fait pas la queue
  function rompu(vue, c, cause) {
    const W = vue.W, t = vue.tic, souche = cause === CAUSES_RUPTURE.usure ? soucheAutour(vue, c) : 0, reste = souche > 0 && resteAutour(vue, c);   // (décisions 163 g et 172 c)
    ticRupture = t;
    modele.ruptures.push({ x: c % W, y: (c - c % W) / W, texte: etiquetteRupture(cause, souche, reste), dit: ligneRupture(cause, souche, reste), t0: t, soi: true, coupe: true, cause, par: 0 });
    if (seDit(t, cause, cause)) annonces.push({ cle: `rupture.${cause}`, texte: conseilDe(vue, ligneRupture(cause, souche, reste)), presse: cause === CAUSES_RUPTURE.coupeEtrangere });
  }
  // (décision 211-6) une boucle perdue : sa croix, qui se touche comme celle d'une rupture, et sa ligne, avec la cause que la règle donne si une cellule s'est détachée là au même tic. La rupture
  // qui se dit déjà dans cette brèche garde sa croix, seule
  function boucle(vue, o) {
    const W = vue.W, t = vue.tic, x = o.c % W;
    if (modele.ruptures.some(r => r.t0 === t && r.soi && boucles.la(r.y * W + r.x))) return;
    const q = tues.find(r => r.t === t && boucles.la(r.c)), souche = q?.cause === CAUSES_RUPTURE.usure ? soucheAutour(vue, q.c) : 0;
    const dit = ligneBoucle(q?.cause ?? 0, souche, souche > 0 && resteAutour(vue, q.c), (vue.porteeLame[o.c] & PL_SOL_EN_PLAIE) !== 0);
    modele.ruptures.push({ x, y: (o.c - x) / W, texte: BOUCLE_PERDUE, dit, t0: t, soi: true, a: o.a, b: o.b });
    if (seDit(t, 'boucle', q?.cause)) annonces.push({ cle: 'rupture.boucle', texte: dit, presse: q?.cause === CAUSES_RUPTURE.coupeEtrangere });
  }
  // les croix des boucles refaites partent, une fois par seconde
  function bouclesRefaites(vue) {
    const L = modele.ruptures; if (vue.tic % PAS_BOUCLE !== 0) return;
    for (let k = L.length - 1; k >= 0; k--) if (L[k].a !== undefined && boucles.refaite(vue, L[k].a, L[k].b)) L.splice(k, 1);
  }
  // une part de `n` cellules séparée sans rupture dite. Après une rupture tue (190 e), elle ne se dit que de cinq cellules au moins : la rupture elle-même si c'est la part qu'elle tenait, le
  // passage fermé sinon (199 b ; avant, une cellule tombée au tic 2731 cachait les 46 séparées au tic 2739, Premier contact, graine 14)
  function separe(vue, n) {
    const W = vue.W, t = vue.tic;
    if (tues.length > 0) {
      if (n < ROMPU_MIN) return;
      const o = tues.find(q => morceauRompu(vue, q.c) >= ROMPU_MIN);
      if (o !== undefined) { rompu(vue, o.c, o.cause); return; }
    }
    const i = lieuSeparation(vue);
    if (i < 0) return;
    const org = fermeur(vue, i), souche = org > 0 ? soucheDe(vue, org) : 0, dit = lignePassage(souche);
    modele.ruptures.push({ x: i % W, y: (i - i % W) / W, texte: passageFerme(souche), dit, t0: t, soi: true, coupe: true });
    if (!(t - (silences.get('passage') ?? -Infinity) < SILENCE_RUPTURE)) { silences.set('passage', t); annonces.push({ cle: 'rupture.passage', texte: dit }); }
  }

  function evenements(vue) {
    const E = vue.evenements, W = vue.W, t = vue.tic;
    let delie = -1, coupeur = 0, pris = 0;   // les cellules de la plus grande part séparée dite à ce pas ; −1 sans annonce ; (215 d) la rivale qui t'a coupé à ce tic, et ce qu'elle t'a pris
    for (let r = 0; r < EV_LIGNES; r++) {
      const b = r * EV_LARGEUR, type = E[b + EV_TYPE], a1 = E[b + EV_A1], a2 = E[b + EV_A2], a3 = E[b + EV_A3];
      if (type === EVENEMENTS.coupe && a1 === JOUEUR && coupeurDe(a3) > JOUEUR) { coupeur = coupeurDe(a3); pris += a2; if (a2 > 0) { coupeA = t; coupePar = coupeur; } }
      else if (type === EVENEMENTS.rupture && a1 === JOUEUR) {
        // (décision 190 e) une cellule du bord qui tombe ne coupe rien : ni croix, ni phrase, ni silence ; elle se retient dix tics, la part qu'elle tient peut grandir
        // (décision 211-6) sauf si ce morceau porte un organe
        if (morceauRompu(vue, a2) < ROMPU_MIN && !organePerdu(vue, a2)) tues.push({ c: a2, cause: a3, t }); else rompu(vue, a2, a3);
      } else if ((type === EVENEMENTS.epingleUsee || type === EVENEMENTS.morsureUsee) && a2 === JOUEUR && a3 >= 0) {
        const x = a3 % W, y = (a3 - x) / W;
        let c = null;
        for (const h of coeursAvant) if (c === null || (h.x - x) ** 2 + (h.y - y) ** 2 < (c.x - x) ** 2 + (c.y - y) ** 2) c = h;
        modele.usees.push({ x, y, age: 0, t0: t });
        const ligne = type === EVENEMENTS.morsureUsee ? ligneMorsureUsee : ligneUsure;   // (décision 154 e)
        const dite = arrets.derniereDite(a1);   // (décision 186 e) ce que son étiquette disait
        annonces.push({ cle: 'usure', texte: ligne(c === null ? 0 : x - c.x, c === null ? 0 : y - c.y, dite, dite === null ? 0 : soucheDe(vue, dite.org)) });
      } else if (type === EVENEMENTS.annonceTombee && a2 >= 0 && vue.revele[a2] === 1) {
        // (décision 162 f) avant, l'étiquette « Coupe d'Azur dans 0 s » disparaissait, et rien ne disait si elle avait coupé
        // (décision 203 d) « parée » seulement si le joueur l'a parée ; sinon ce que la trame montre
        const issue = issues.tombee(vue, a1, a3, a2), souche = rivales.get(a1)?.souche ?? soucheDe(vue, a1), texte = annonceTombee(a3, souche, issue), coupe = a3 === GENRES_INTENTION.coupeEtrangere;
        if (issue === 'paree') parades.paree();
        // (206) la carte ne l'écrit plus : le carnet le dit ; (215 d) la fin d'une coupe annoncée, tout de suite : elle répond au geste, ou à l'annonce qui vient de se dire
        if (texte !== null) { modele.parees.push({ x: a2 % W, y: (a2 - a2 % W) / W, texte, age: 0, t0: t }); annonces.push({ cle: 'paree', texte: coupe ? sansCoupe(t, a1, souche, texte, issue) : ligneParee(a3, texte, issue), presse: coupe }); if (coupe) finCoupe = t; }
      } else if (type === EVENEMENTS.odeurSuivie && a3 >= 0) {
        // (161 k) l'épingle a changé de place toute seule : l'écran dit pourquoi, au flocon où elle est, comme une annonce parée
        // (T2b-1b, 199 f) deux ordres vont au même flocon au même tic : une étiquette, une ligne
        const route = estRoute(vue, a1), texte = route ? ODEUR_SUIVIE_ROUTE : ODEUR_SUIVIE, ligne = route ? LIGNE_ODEUR_ROUTE : LIGNE_ODEUR;
        if (!modele.parees.some(p => p.t0 === t && p.flocon === a2)) {
          modele.parees.push({ x: a3 % W, y: (a3 - a3 % W) / W, texte, age: 0, t0: t, flocon: a2 });
          annonces.push({ cle: 'odeur', texte: ligne });
        }
      } else if (type === EVENEMENTS.coeurHorsDeVue && a3 >= 0) {
        // (212 a) l'ordre qui suivait son cœur l'a perdu de vue : à la dernière case vue, une fois par ordre ; deux ordres au même tic, un seul mot. `a1` : 0, la cible attend son jeton
        if (a1 > 0 ? !perdus.has(a1) : !(t - (silences.get('horsDeVue') ?? -Infinity) < SILENCE_RUPTURE)) {
          if (!modele.parees.some(p => p.t0 === t && p.perdu === true)) {
            modele.parees.push({ x: a3 % W, y: (a3 - a3 % W) / W, texte: COEUR_HORS_DE_VUE, age: 0, t0: t, perdu: true });
            annonces.push({ cle: 'horsDeVue', texte: LIGNE_HORS_DE_VUE });
          }
          silences.set('horsDeVue', t);
        }
        if (a1 > 0) perdus.add(a1);
      } else if (type === EVENEMENTS.relie && a3 >= 0) {
        // (164 f) le passage s'est ouvert, il ne « ferme » pas une boucle : ce qui le tient, au carnet ; le mot de son épingle dit déjà
        // « passage ouvert » à sa place (forme d'avant : la même phrase 3 s sur la carte, la même chose trois fois à l'écran)
        annonces.push({ cle: 'relie', texte: `${PASSAGE_OUVERT}.` });
      } else if (type === EVENEMENTS.relierTombe && a3 >= 0) {
        // (165) sa chute dit sa cause ; son Appel est rendu
        modele.ruptures.push({ x: a3 % W, y: (a3 - a3 % W) / W, texte: PASSAGE_PERDU, dit: texteChuteRelier(a2), t0: t, soi: true });
        annonces.push({ cle: 'relierTombe', texte: texteChuteRelier(a2) });
      } else if (type === EVENEMENTS.intentionAtteinte && a2 === JOUEUR) { if (!routeFinie(vue, a1)) trou(vue, a3); }
      else if (type === EVENEMENTS.poussee && a1 === JOUEUR) onde(vue, a2);
      else if (type === EVENEMENTS.marque && a3 === JOUEUR) modele.marques.push({ categorie: a1, fait: a2 });
      else if (type === EVENEMENTS.coeurSuccede && a3 === JOUEUR) relais(vue, a2 % W, (a2 - a2 % W) / W);
      // (décision 157 m) le second cœur d'une part coupée : sa naissance et ses deux fins
      else if (type === EVENEMENTS.coeurProvisoire && a3 === JOUEUR) { ticSecond = t; annonces.push({ cle: 'second', texte: SECOND_NE, grave: true, tient: () => coeursAvant.some(h => h.second) }); }
      else if (type === EVENEMENTS.coeurFondu && a3 === JOUEUR) annonces.push({ cle: 'second', texte: SECOND_FONDU, grave: true });
      else if (type === EVENEMENTS.coeurPerdu && a3 === JOUEUR && coeursAvant.some(h => h.second && h.y * W + h.x === a2)) annonces.push({ cle: 'second', texte: SECOND_PERDU, grave: true });
      // (décision 230 b) l'ordre d'un cœur du joueur a une fin dite : arrivé, ou plus aucun chemin
      else if (type === EVENEMENTS.coeurArrive) annonces.push({ cle: 'coeur.arrive', texte: COEUR_ARRIVE });
      else if (type === EVENEMENTS.coeurArrete) annonces.push({ cle: 'coeur.arrete', texte: COEUR_ARRETE });
      else if (type === EVENEMENTS.coeurDeplace && a3 === CAUSES_DEPLACEMENT.morceau) saut(vue, a2 % W, (a2 - a2 % W) / W);
      else if (type === EVENEMENTS.delie && a1 === JOUEUR) delie = Math.max(delie, a3);
      else if (type === EVENEMENTS.sortAnnonce && a2 === ACTES_SORT.devorer) sort(vue, a1, a3);
      else if (type === EVENEMENTS.merciLeve && a2 === JOUEUR) leverSorts(vue);
      else if (type === EVENEMENTS.organismeMort && a1 !== JOUEUR) sansSorts(o => o.org !== a1);
    }
    while (tues.length > 0 && t - tues[0].t > APPARIEMENT) tues.shift();
    if (delie >= ROMPU_MIN && t - ticRupture > APPARIEMENT) separe(vue, delie);   // (190 e, 205 e) une part de moins de cinq cellules ne coupe rien. Forme d'avant : une croix pour une cellule
    // (254 b 7) la croix d'une coupe qu'une rivale a faite sait laquelle : « Azur t'a coupé »
    for (const q of modele.ruptures) if (q.t0 === t && q.cause === CAUSES_RUPTURE.coupeEtrangere && t - coupeA <= APPARIEMENT) q.par = rivales.get(coupePar)?.souche ?? soucheDe(vue, coupePar);
    attendre(vue);
    const perdue = boucles.suivre(vue); if (perdue !== null) boucle(vue, perdue); detour.trame(vue, perdue);
    // (215 d) une coupe annoncée a toujours une fin dite : ce qu'elle t'a pris, si rien d'autre ne l'a dite
    if (coupeur > 0 && finDite(t)) { const souche = rivales.get(coupeur)?.souche ?? soucheDe(vue, coupeur); annonces.push({ cle: 'coupee', texte: pris > 0 ? ligneCoupee(souche, pris) : sansCoupe(t, coupeur, souche, annonceTombee(GENRES_INTENTION.coupeEtrangere, souche, ''), ''), presse: true }); }
    while (modele.ruptures.length > RUPTURES_MAX) modele.ruptures.shift();
  }
  // (T2b-11, nº 6) les Routes du joueur à leur dernier jalon, à la trame d'avant : numéro, cellule du jalon d'avant, cellule du dernier. Celle qu'un autre bras vient de finir le dit, au bout du sien
  const finales = new Int32Array(3 * EP_LIGNES).fill(VIDE);
  function suivreRoutes(vue) {
    const E = vue.epingles, O = vue.ordres, W = vue.W;
    for (let r = 0; r < EP_LIGNES; r++) {
      const b = r * OR_LARGEUR, n = O === undefined || E[r * EP_LARGEUR + EP_TYPE] !== TYPES_EPINGLE.route ? 0 : O[b + OR_NB_JALONS], p = b + OR_X1 + 2 * n;
      finales[3 * r] = n > 1 && O[b + OR_JALON] === n ? E[r * EP_LARGEUR + EP_NUMERO] : VIDE;
      if (finales[3 * r] !== VIDE) { finales[3 * r + 1] = O[p - 3] * W + O[p - 4]; finales[3 * r + 2] = O[p - 1] * W + O[p - 2]; }
    }
  }
  function routeFinie(vue, numero) {
    for (let k = 0; k < finales.length; k += 3) if (finales[k] === numero) {
      const m = manqueDeRoute(vue, finales[k + 1], finales[k + 2]);
      if (m.n === 0) return false;   // son bras y est
      if (m.n > 0) modele.parees.push({ x: m.c % vue.W, y: (m.c - m.c % vue.W) / vue.W, texte: routeCourte(m.n), age: 0, t0: vue.tic });
      const p = finales[k + 1], c = finales[k + 2]; annonces.push({ cle: 'route', texte: ligneRouteFinie(m.n), relire: () => ligneRouteFinie(manqueDeRoute(derniere, p, c).n) });
      return true;
    }
    return false;
  }
  // (décision 155 f) un bras est arrivé sur son épingle, qui s'efface : le trou qui reste devant l'autre bras, et quoi faire
  function trou(vue, i) {
    const o = trouPres(vue, i);
    if (o === null || modele.trous.some(q => q.x1 === o.x0 && q.y1 === o.y0 && q.x0 === o.x1 && q.y0 === o.y1)) return;
    const t0 = vue.tic; modele.trous.push({ ...o, texte: trouReste(o.n), dit: ligneTrou(o.n), t0 });
    if (modele.trous.length > TROUS_MAX) modele.trous.shift();
    if (!(vue.tic - (silences.get('trou') ?? -Infinity) < SILENCE_RUPTURE)) { silences.set('trou', vue.tic); const celui = () => modele.trous.find(q => q.t0 === t0); annonces.push({ cle: 'trou', texte: conseilDe(vue, ligneTrou(o.n)), tient: () => celui() !== undefined, relire: () => conseilDe(derniere, celui().dit) }); }
  }
  // chaque trou, à cette trame : son compte suit ; comblé, il part
  function trous(vue) {
    const L = modele.trous;
    for (let k = L.length - 1; k >= 0; k--) {
      const o = suivreTrou(vue, L[k]);
      if (o === null) L.splice(k, 1); else L[k] = { ...o, texte: trouReste(o.n), dit: ligneTrou(o.n), t0: L[k].t0 };
    }
  }
  // le sort Dévorer de la rivale org, s'il vise un cœur du joueur (l'épingle du sort, champ 24)
  function sort(vue, org, tEffet, repris = false) {
    const T = vue.intentionsAutres;
    for (let r = 0; r < IA_LIGNES; r++) {
      const b = r * IA_LARGEUR, x = T[b + 2], y = T[b + 3];
      if (T[b] !== org || T[b + 1] !== GENRES_INTENTION.sort || !(repris || coeursDe(vue).some(c => c.x === x && c.y === y))) continue;
      modele.sorts.push({ org, souche: rivales.get(org)?.souche ?? soucheDe(vue, org), x, y, tEffet });
      return;
    }
  }
  // (décision 194 f) à la première trame d'une partie reprise, l'annonce est déjà passée : les sorts qui dévorent un cœur du joueur (cible positive : trame.md,
  // champ 24) se relisent à leur épingle. Forme d'avant : la plaque Menace manquait, alors que son cœur allait être dévoré ; et (lot T2b-9) elle manquait encore quand ce cœur, en route,
  // avait quitté depuis l'annonce la case de l'épingle : la cible dit déjà que c'est le sien
  function reprendreSorts(vue) {
    const T = vue.intentionsAutres;
    for (let b = 0; b < IA_LIGNES * IA_LARGEUR; b += IA_LARGEUR) if (T[b + IA_GENRE] === GENRES_INTENTION.sort && T[b + IA_CIBLE] === JOUEUR && T[b + IA_T_EFFET] > vue.tic && !modele.sorts.some(s => s.org === T[b])) sort(vue, T[b], T[b + IA_T_EFFET], true);
  }
  // garde les sorts que `tient` retient, et rend si l'un d'eux est parti
  function sansSorts(tient) { const L = modele.sorts, n = L.length; for (let k = n - 1; k >= 0; k--) if (!tient(L[k])) L.splice(k, 1); return L.length < n; }
  // (décision 159 c) une rivale ne presse plus un cœur du joueur : sa merci tombe, et le sort qu'elle avait annoncé quitte le champ 24 ;
  // l'alerte part au même tic, et le carnet le dit. Le sort d'une autre, encore annoncé, reste ; celui d'une rivale morte part sans un mot
  function leverSorts(vue) {
    const T = vue.intentionsAutres, annonce = o => { for (let r = 0; r < IA_LIGNES; r++) if (T[r * IA_LARGEUR] === o.org && T[r * IA_LARGEUR + 1] === GENRES_INTENTION.sort) return true; return false; };
    if (sansSorts(annonce)) annonces.push({ cle: 'sort.leve', texte: SORT_LEVE, grave: true });
  }
  // (décision 163 g) la souche d'une rivale qui touche la cellule i, morte au contact : la première des 8 voisines ; 0 si l'écran n'en montre pas
  function soucheAutour(vue, i) {
    const P = vue.proprio, W = vue.W;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const o = P[i + dy * W + dx]; if (o > JOUEUR && o <= SO_LIGNES) return soucheDe(vue, o); }
    return 0;
  }
  // (décisions 172 c, point 5, et 184 c) plus de cellules grises que de vives autour de i : ce qui l'a le plus usée est un reste, coupé de son cœur
  function resteAutour(vue, i) {
    let n = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const j = i + dy * vue.W + dx, o = vue.proprio[j]; if (o > JOUEUR && o <= SO_LIGNES) n += estReste(vue, j) ? 1 : -1; }
    return n > 0;
  }
  const soucheDe = (vue, org) => { const S = vue.souches; for (let r = 0; r < SO_LIGNES; r++) if (S[r * SO_LARGEUR + SO_NUMERO] === org) return S[r * SO_LARGEUR + SO_SOUCHE]; return soucheMontree(vue); };
  // une rivale que le joueur a vue et qui n'a plus une cellule : une croix là où était la dernière, une fois. Dévorée ou épargnée par
  // le joueur, fusionnée : la feuille, le carnet et la carte de fin le disent déjà
  function finsRivales(vue, neuve) {
    const S = vue.souches, E = vue.evenements, W = vue.W;
    if (!S) return;
    let mortes = 0;
    for (let r = 0; neuve && r < EV_LIGNES; r++) {
      const b = r * EV_LARGEUR, v = rivales.get(E[b + EV_A1]);
      if (v === undefined) continue;
      if (E[b + EV_TYPE] === EVENEMENTS.devore) v.tue = true; else if (E[b + EV_TYPE] === EVENEMENTS.organismeMort) { v.morte = true; mortes++; }
    }
    for (let r = 0; r < SO_LIGNES; r++) {
      const b = r * SO_LARGEUR, org = S[b + SO_NUMERO], e = S[b + SO_ETAT] | 0;
      if (org === VIDE || org === JOUEUR || !(org > 0)) continue;
      let v = rivales.get(org);
      if (v === undefined) rivales.set(org, v = { souche: S[b + SO_SOUCHE], i: -1, tue: false, morte: false });
      if ((e & (SO_DEVOREE | SO_FUSIONNEE)) !== 0) v.tue = true;
      // à Premier contact, l'issue passe avant l'événement organismeMort (décision 153 b) : le reste de la voie, à 0
      else if ((e & SO_VIVANT) === 0 || (v.souche === soucheMontree(vue) && vue.voies && vue.voies[VO_RESTE] === 0 && !(S[b + SO_CELLULES] > 0))) { v.morte = true; mortes++; }
      const i = S[b + SO_CELLULES] > 0 ? vue.proprio.indexOf(org) : -1;
      if (i >= 0) v.i = i;
    }
    if (mortes > 0) for (const v of rivales.values()) {
      if (!v.morte || v.tue || v.i < 0) continue;
      v.tue = true;
      const croix = { x: v.i % W, y: (v.i - v.i % W) / W, texte: rivaleMorte(v.souche), dit: ligneRivaleMorte(v.souche), t0: vue.tic }; modele.ruptures.push(croix);
      annonces.push({ cle: 'rivaleMorte', texte: ligneRivaleMorte(v.souche), grave: true, tient: () => modele.ruptures.includes(croix) });
    }
  }
  // l'onde d'une Poussée : du cœur qui pousse (champ 27) à son épingle (champ 9)
  function onde(vue, numero) {
    const T = vue.poussees, E = vue.epingles, C = vue.coeurs;
    let x = -1, y = -1, c = -1;
    for (let r = 0; r < EP_LIGNES; r++) { const b = r * EP_LARGEUR; if (E[b + EP_NUMERO] !== VIDE && E[b + EP_NUMERO] === numero) { x = E[b + EP_X]; y = E[b + EP_Y]; } }
    for (let r = 0; r < PO_LIGNES; r++) { const b = r * PO_LARGEUR; if (T[b + PO_ORG] === JOUEUR && T[b + PO_EPINGLE] === numero) c = T[b + PO_COEUR]; }
    const o = c >= 0 && c < CO_LIGNES && C[c * CO_LARGEUR + CO_X] >= 0 ? { x: C[c * CO_LARGEUR + CO_X], y: C[c * CO_LARGEUR + CO_Y] } : coeursDe(vue)[0];
    if (x >= 0 && o !== undefined) modele.ondes.push({ x0: o.x, y0: o.y, x1: x, y1: y, age: 0, t0: vue.tic });
  }
  // (décision 156 a) le cœur du joueur arrivé en (x, y) après une rupture, sur le plus gros morceau (coeur.js, morceauCoeurs) : celui de
  // la trame d'avant qui n'est plus à sa place. L'événement ne porte pas l'organisme : un cœur d'une rivale n'est pas parmi les siens
  function saut(vue, x, y) {
    const la = coeursDe(vue), parti = coeursAvant.find(h => !la.some(c => c.x === h.x && c.y === h.y));
    if (parti === undefined || !la.some(c => c.x === x && c.y === y)) return;
    const passe = { x0: parti.x, y0: parti.y, x1: x, y1: y, texte: COEUR_SAUTE, dit: ligneSaut(x - parti.x, y - parti.y), t0: vue.tic }; modele.sauts.push(passe);
    if (!(vue.tic - (silences.get('saut') ?? -Infinity) < SILENCE_RUPTURE)) { silences.set('saut', vue.tic); annonces.push({ cle: 'saut', texte: conseilDe(vue, passe.dit), grave: true, tient: () => modele.sauts.includes(passe), relire: () => conseilDe(derniere, passe.dit) }); }
  }
  // le relais du cœur : celui de la trame d'avant qui n'est plus là, le plus loin de celui qui prend le relais
  function relais(vue, x, y) {
    const la = coeursDe(vue);
    let mort = null;
    for (const h of coeursAvant) {
      if (la.some(c => c.x === h.x && c.y === h.y)) continue;
      if (mort === null || (h.x - x) ** 2 + (h.y - y) ** 2 > (mort.x - x) ** 2 + (mort.y - y) ** 2) mort = h;
    }
    if (mort === null || (mort.x === x && mort.y === y)) return;
    const faim = faims.some(f => f.x === mort.x && f.y === mort.y && f.k >= FAIM_MORTELLE);
    const dit = ligneRelais(mort.x - x, mort.y - y, faim), croix = { x: mort.x, y: mort.y, texte: COEUR_MORT, dit, t0: vue.tic }; modele.ruptures.push(croix);
    annonces.push({ cle: 'relais', texte: dit, grave: true, tient: () => modele.ruptures.includes(croix) });
  }

  // le trait de service de chaque épingle attirante (champ 50, dans l'ordre du champ 9) ; ni Morsure, ni Tenir du corps, ni
  // une épingle dont la part servie n'est pas connue (OR_SERVIE −1)
  function services(vue) {
    const O = vue.ordres, E = vue.epingles, L = modele.services;
    L.length = 0; arrets.suivre(vue);
    if (O === undefined) return;
    let n = 0, premiere = -1;
    for (let r = 0; r < EP_LIGNES; r++) if (E[r * EP_LARGEUR + EP_NUMERO] !== VIDE && O[r * OR_LARGEUR + OR_DABORD] === 1) premiere = r;
    for (let r = 0; r < EP_LIGNES; r++) {
      const e = r * EP_LARGEUR, b = r * OR_LARGEUR, o = O[b + OR_ORDRE], numero = E[e + EP_NUMERO], type = E[e + EP_TYPE];
      if (numero !== VIDE) n++;
      if (numero === VIDE || !(o > 0)) continue;
      // (190 b) tant qu'une autre épingle passe d'abord, le temps de celle-ci ne court pas (intention.js, suspendue ; 154 g) : rien ne dit qu'elle s'éteint
      const x = E[e + EP_X], y = E[e + EP_Y], court = premiere < 0 || premiere === r, dans = court && O[b + OR_SANS_PROGRES] >= SANS_PROGRES && O[b + OR_RESTE] >= 0 ? O[b + OR_RESTE] : null;
      // (décision 154 e) une Morsure n'attire rien : sans trait ni mot de service, elle ne dit que le temps avant de s'user
      if (o === ORDRE_MORSURE) { if (dans !== null) L.push({ numero, x0: x, y0: y, x1: x, y1: y, etat: 'plein', dabord: false, texte: null, use: suse(dans, type), dans, type, garde: null, mot: null, mots: null, motsNus: null, reste: false }); continue; }
      // (158 d, 164 f) un Relier dit ce qu'il a poussé de son passage, puis qu'il est ouvert ; son tracé est sur la carte (trace-ordres.js) :
      // ni trait de service, ni « en attente » une fois ouvert, où il ne pousse plus que ce qui meurt. (183) S'il s'use, une seule étiquette dit les deux
      if (o === TYPES_EPINGLE.relier) {
        const p = passageDe(vue, r), mot = p.n === 0 && !p.ouvert ? null : etapeRelier(p.faites, p.n, p.ouvert);   // (S1-2f) sans passage encore lu, aucun « 0 cellule sur 0 »
        const dit = !p.ouvert && O[b + OR_DABORD] === 1 ? (mot === null ? SERVICE_DABORD : `${SERVICE_DABORD} · ${mot}`) : mot;
        L.push({ numero, rang: r + 1, x0: x, y0: y, x1: x, y1: y, etat: 'plein', dabord: false, texte: dit, nu: dit, use: dans === null ? null : suse(dans, type), dans, type, garde: dit, mot: null, mots: null, motsNus: null, reste: false }); continue;
      }
      if (O[b + OR_SERVIE] < 0) continue;
      if (type === TYPES_EPINGLE.tenir && !tenirAttire(vue, x, y)) continue;
      // (199 b) le trait part du bras qui sert l'Appel, et suit son passage là où une ligne droite s'en écarterait ; avant, de la cellule la plus proche à vol d'oiseau, tout droit
      const suit = teteAppel(vue, r, tete), p = suit ? { x: tete.x, y: tete.y } : plusProche(vue, x, y);
      if (p === null) continue;
      if (suit && suiviBras.repart(vue, r, numero, p.x, p.y)) annonces.push({ cle: 'autreBras', texte: LIGNE_AUTRE_BRAS });
      const pousse = traitPousse(vue, r);   // (211 d) sous une Poussée, le trait est son chemin
      const servie = O[b + OR_SERVIE] > 0, dabord = O[b + OR_DABORD] === 1, arret = modele.arrets.find(a => a.numero === numero) ?? null, mot = arret === null ? null : motArret(arret, vue.tic, soucheDe(vue, arret.org));
      const prend = o === ORDRE_PRENDRE && O[b + OR_TENUES] > 0 && O[b + OR_SEUIL] > 0 ? serviceTenues(Math.min(O[b + OR_TENUES], O[b + OR_SEUIL]), O[b + OR_SEUIL]) : '';
      // (décision 157 l) mise d'abord, une épingle ne se dit plus « en attente », servie ou non
      const garde = dabord ? (prend ? `${SERVICE_DABORD} · ${prend}` : SERVICE_DABORD) : prend || null, texte = garde ?? (servie ? null : SERVICE_ATTENTE);
      L.push({ numero, rang: r + 1, x0: pousse?.x ?? p.x, y0: pousse?.y ?? p.y, x1: x, y1: y, etat: servie ? 'plein' : 'attente', dabord, texte, nu: texte, use: dans === null ? null : suse(dans, type, mot), dans, type, garde, mot, mots: null, motsNus: null, reste: arret !== null && arret.cause === 'usure' && arret.reste, route: o === TYPES_EPINGLE.route, coupe: arret !== null && arret.cause === 'coupe' ? fils.de(vue, numero, x, y, modele.ruptures) : null, rompu: arret !== null && arret.rompu === true, detour: pousse !== null ? pousse.detour : suit ? detourAppel(vue, r, p.x, p.y) : null });
      if (arret !== null && arret.neuf) direArret(vue, arret, x, y);
    }
    // (157 l) dès qu'une épingle attend à côté d'une autre, chacune porte le numéro que disent les feuilles ; `nu`, son mot sans lui, pendant
    // une question, qui écrit déjà le numéro de chaque épingle (S1-2c2, lot-s1-2c1b § 5)
    const rangs = n > 1 && L.some(s => s.etat === 'attente');
    if (rangs) for (const s of L) if (s.rang !== undefined) s.texte = serviceNumero(s.rang, s.texte);
    // (décision 183) ce qui l'arrête et le temps avant qu'elle s'use : une seule étiquette, du plus long au plus court, qui prend la place du mot de service
    for (const s of L) if (s.mot !== null || s.dans !== null) {
      const o = { rang: 0, garde: s.garde, mot: s.mot, use: s.dans, type: s.type };
      s.motsNus = etiquettesArret(o); if (rangs && s.rang !== undefined) o.rang = s.rang; s.mots = etiquettesArret(o);
    }
  }
  const tete = { x: 0, y: 0 }, suiviBras = creerSuiviBras();
  // (décision 183) le carnet le dit une fois par Appel, du côté du cœur le plus proche, comme ligneUsure
  const ditsArret = new Set();
  function direArret(vue, arret, x, y) {
    if (ditsArret.has(arret.numero)) return;
    ditsArret.add(arret.numero);
    // (245 d) elle ne se montre, et ne reste, que tant que cet Appel est arrêté par cela, l'épingle qu'elle nomme sous le même numéro ; forme d'avant : six secondes, après l'attente de son tour, le bras reparti ou non
    // (260 a, 6) et elle dit le temps de l'instant : « une plaie l'arrête encore 0:33 » se lisait quinze secondes trop tard
    const { numero, cause, org, rang } = arret, celui = () => arrets.dits.find(d => d.numero === numero && d.cause === cause && d.org === org && (cause !== 'dabord' || d.rang === rang));
    const ecrire = (v, a) => { let c = null; for (const h of coeursDe(v)) if (c === null || (h.x - x) ** 2 + (h.y - y) ** 2 < (c.x - x) ** 2 + (c.y - y) ** 2) c = h; return ligneArret(a, v.tic, c === null ? 0 : x - c.x, c === null ? 0 : y - c.y, soucheDe(v, org)); };
    annonces.push({ cle: 'arret', texte: ecrire(vue, arret), tient: () => celui() !== undefined, relire: () => ecrire(derniere, celui()) });
  }
  // « tombe dans N » : une étiquette par combat (décision 155 e). Un combat : les cellules de contact qui perdent, des deux côtés, liées
  // de proche en proche à DISTANCE_COMBAT ; il parle quand l'une tombe dans TOMBE_MAX pouls ou moins, à la plus pressée (à terme égal,
  // celle du joueur). Avant, une étiquette par grappe de même propriétaire (voisinage de 8) : jusqu'à sept empilées dans l'anneau de mur
  const mordues = [];
  // (décision 184 a) « mordue » se dit quand la Morsure a pris : la cellule qui mord est dans son bras, tracé à la fin d'un pouls (intention.js,
  // entretenirMorsures). Le tien est dans la trame (champ 53, PL_BRAS). Ceux des rivales (`bras`, un bit par rivale) se refont à ce tic-là de leurs Morsures
  // posées (champ 24, sans échéance), par le calcul de portee-morsure.js, et durent un pouls. Forme d'avant : une Morsure posée à 6 cellules au plus
  let bras = new Uint8Array(0), desBras = false;
  function brasDesRivales(vue, neuve) {
    const T = vue.intentionsAutres;
    if (bras.length !== vue.N) { bras = new Uint8Array(vue.N); desBras = false; }
    if (!neuve || vue.tic % POULS !== POULS - 1) return;
    if (desBras) { bras.fill(0); desBras = false; }
    for (let r = 0; T && r < IA_LIGNES; r++) {
      const b = r * IA_LARGEUR;
      if (T[b] === VIDE || T[b + 1] !== GENRES_INTENTION.morsure || T[b + 5] >= 0 || vue.proprio[T[b + 3] * vue.W + T[b + 2]] !== JOUEUR) continue;
      ajouterBras(vue, T[b], T[b + 2], T[b + 3], bras); desBras = true;
    }
  }
  // (172 c, point 3) ce qui touche, des 8 voisines, une cellule du joueur qui s'use : la rivale (`org`, − 1 : plusieurs), combien de ses cellules grises de plus que
  // de vives (`gris`, 184 c : ce qui use le plus), et si l'une d'elles mord (`mord`) ; ou, pour une cellule d'une rivale, si le joueur la touche (`moi`), et la mord
  const face = { org: 0, gris: 0, moi: false, mord: false };
  function relever(vue, i, moi) {
    const P = vue.proprio, W = vue.W;
    if (!moi) face.org = face.org === 0 || face.org === P[i] ? P[i] : -1;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const j = i + dy * W + dx, o = P[j];
      if (!moi) { if (o === JOUEUR) { face.moi = true; if ((vue.porteeLame[j] & PL_BRAS) !== 0) face.mord = true; } continue; }
      if (!(o > JOUEUR && o <= SO_LIGNES)) continue;
      face.org = face.org === 0 || face.org === o ? o : -1;
      face.gris += estReste(vue, j) ? 1 : -1;
      if ((bras[j] & (1 << o)) !== 0) face.mord = true;
    }
  }
  function tombes(vue) {
    const K = vue.contact, P = vue.proprio, W = vue.W, L = modele.tombes;
    L.length = 0; mordues.length = 0; modele.combats.length = 0;
    for (let i = 0; i < vue.N; i++) if (K[i] > 0 && K[i] !== CONTACT_SANS_PERTE) mordues.push(i);
    // `mordues` se vide combat par combat : [0, fait[ est à un combat déjà dit, [fait, haut[ au combat en cours
    for (let fait = 0, haut = 0; fait < mordues.length; fait = haut) {
      let mieux = mordues[fait], miennes = 0, parElle = false, parToi = false, x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1;
      haut = fait + 1; face.org = 0; face.gris = 0; face.moi = false;
      for (let k = fait; k < haut; k++) {
        const i = mordues[k], x = i % W, y = (i - x) / W, moi = P[i] === JOUEUR;
        face.mord = false; relever(vue, i, moi);
        if (moi) { miennes++; parElle = parElle || face.mord; } else parToi = parToi || face.mord;
        x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
        if (K[i] < K[mieux] || (K[i] === K[mieux] && (moi !== (P[mieux] === JOUEUR) ? moi : i < mieux))) mieux = i;
        for (let q = haut; q < mordues.length; q++) {
          const j = mordues[q], u = j % W;
          if (Math.abs(u - x) <= DISTANCE_COMBAT && Math.abs((j - u) / W - y) <= DISTANCE_COMBAT) { mordues[q] = mordues[haut]; mordues[haut++] = j; }
        }
      }
      const x = mieux % W, soi = P[mieux] === JOUEUR, reste = face.gris > 0 && miennes === haut - fait;
      // (T2b-4, 206) tous les combats, pour la souris ; la carte n'écrivait que ceux où une cellule tombe bientôt
      const dit = { x0, y0, x1, y1, n: K[mieux], soi, miennes, leurs: haut - fait - miennes, souche: face.org > 0 ? soucheDe(vue, face.org) : face.org, reste, contreMoi: face.moi, parElle, parToi };
      modele.combats.push(dit); if (K[mieux] > TOMBE_MAX) continue;
      L.push({ x, y: (mieux - x) / W, texte: combat(dit), court: combat(dit, true), soi, n: K[mieux], x0, y0, x1, y1, reste });
    }
    if (L.length > 1) L.sort((a, b) => a.n - b.n || a.y - b.y || a.x - b.x);
  }
  // (décision 172 c, point 5) les restes gris d'une rivale (estReste), un corps à la fois (8 voisines) : `gris` garde le tic où chaque cellule l'est devenue
  // (− 1 : elle ne l'est pas), `file` le corps en cours. Un seul se nomme : celui qui touche ton corps par le plus de cellules, et il garde le mot tant qu'il
  // le touche ; sinon le plus grand né depuis DUREE_RESTE tics au plus. Son temps ne se dit que si chacune de ses cellules a son terme (champ 21). (Décision 184 f)
  // « Il use encore » ne se dit que si une cellule à toi qui le touche perd. (Décision 203 d) Une part à qui un second cœur est promis a sa marque et son compte à rebours
  // (seconds.js) : elle n'a plus ce nom ni cet anneau, et le compte d'une part que tu as tranchée prend la place du mot
  let gris = new Int32Array(0), vu = new Int32Array(0), file = new Int32Array(0), tour = 0, nomme = -1;
  function restes(vue) {
    const N = vue.N, W = vue.W, P = vue.proprio, K = vue.contact, t = vue.tic, L = modele.restes, dit = seconds.dit(org => soucheDe(vue, org));
    if (gris.length !== N) { gris = new Int32Array(N).fill(-1); vu = new Int32Array(N); file = new Int32Array(N); tour = 0; }
    L.length = 0; tour++;
    let mieux = -1, force = 0, terme = 0, use = false, taille = 0;
    for (let i = 0; i < N; i++) if (estReste(vue, i)) { if (gris[i] < 0 || gris[i] > t) gris[i] = t; } else gris[i] = -1;
    for (let i = 0; i < N; i++) {
      if (gris[i] < 0 || vu[i] === tour) continue;
      let n = 0, ne = 0, touche = 0, ou = i, au = 0, long = 0, garde = false, perd = false, promise = false;
      file[n++] = i; vu[i] = tour;
      for (let k = 0; k < n; k++) {
        const c = file[k]; let moi = 0;
        for (const p of modele.parts) promise = promise || (p.fin === '' && !p.mien && p.y * W + p.x === c);
        ne = Math.max(ne, gris[c]); garde = garde || c === nomme; long = long < 0 || K[c] === 0 || K[c] === CONTACT_SANS_PERTE ? -1 : Math.max(long, K[c]);
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const j = c + dy * W + dx;
          if (P[j] === JOUEUR) { moi++; perd = perd || (K[j] > 0 && K[j] !== CONTACT_SANS_PERTE); } else if (gris[j] >= 0 && vu[j] !== tour && P[j] === P[i]) { vu[j] = tour; file[n++] = j; }
        }
        if (moi > 0) touche++;
        if (moi > au) { au = moi; ou = c; }
      }
      // un corps qui touche passe avant un corps neuf ; celui qui porte déjà le mot, avant les autres qui touchent
      const f = promise ? 0 : touche > 0 ? N + touche + (garde ? N : 0) : t - ne <= DUREE_RESTE ? n : 0;
      if (f > force) { force = f; mieux = garde ? nomme : ou; terme = Math.max(0, long); use = perd; taille = n; }
    }
    nomme = mieux;
    if (dit !== null) { L.push({ ...dit, compte: true }); return; }
    if (mieux < 0) return;
    const s = soucheDe(vue, P[mieux]), x = mieux % W;
    L.push({ x, y: (mieux - x) / W, texte: resteDe(s, terme, use), court: resteCourt(s, use), taille });
  }
  function faim(vue) {
    const T = vue.echeances, L = modele.coeurs;
    L.length = 0; faims = []; enPlace = depart = null;
    for (let r = 0; T !== undefined && r < EC_LIGNES; r++) {
      const b = r * EC_LARGEUR;
      if (T[b + EC_GENRE] !== GENRES_ECHEANCE.faim) continue;
      faims.push({ x: T[b + EC_X], y: T[b + EC_Y], k: T[b + EC_ETAT] });
    }
    // (décision 155 c, h) l'étiquette dit la cause et le départ, avant la marche seulement : à 3 pouls, la flèche de lentilles.js
    // prend le relais, et un cœur qui reste en place n'a rien à dater. Forme d'avant : « affamé 2/3 ».
    // (vu au banc des gestes) un cœur repu ne se dit pas affamé, comme sa flèche (lot U1b, U1-7)
    const C = vue.coeurs, t = vue.tic;
    for (let r = 0; r < CO_LIGNES; r++) {
      const b = r * CO_LARGEUR;
      // (décision 157 m) le second cœur porte son nom tant qu'il bat ; sa faim ne se lit pas comme celle du premier
      // (décision 203 d, 203-5) dix-huit secondes, le temps qu'a duré son compte à rebours ; ensuite son disque le montre. Forme d'avant : son nom toute sa vie
      if (C[b + CO_X] >= 0 && (C[b + CO_REPU] & REPU_PROVISOIRE) !== 0) { if (t - ticSecond <= DUREE_NOMME) L.push({ x: C[b + CO_X], y: C[b + CO_Y], texte: SECOND_COEUR, court: null }); continue; }
      const m = C[b + CO_X] < 0 || (C[b + CO_REPU] & 1) === 1 ? null : marcheDuCoeur(vue, r);
      if (m === null) continue;
      if (m > 0) { const affame = aFaim(C[b + CO_TRESOR], vue.bilan[BI_SURPLUS]), s = departEnSecondes(vue, r) ?? 6 * m; L.push({ x: C[b + CO_X], y: C[b + CO_Y], texte: etiquetteDepart(s, affame), court: affame ? null : departCourt(s) }); }
      // au carnet, une fois par minute au plus : la cause et le remède, ou la cause, le délai et la destination un pouls avant le pas
      // (décision 199 a, 3) la phrase d'un cœur en place dit ton gain de ce pouls : `tient` la relit, et le carnet la tait quand il a changé (avecAnnonces). Forme d'avant : elle attendait son tour, et se lisait à + 3 S
      const dite = m === 1 || m === -1 ? phraseFaim(m, { gain: rnd(vue.bilan[BI_SURPLUS]), affame: aFaim(C[b + CO_TRESOR], vue.bilan[BI_SURPLUS]), libres: vue.jetons[JE_LIBRES], secondes: departEnSecondes(vue, r) }) : null; if (m === -1) enPlace = dite; else if (m === 1) depart = dite;
      if (dite !== null && !(t - (silences.get('faim') ?? -Infinity) < SILENCE_FAIM)) { silences.set('faim', t); annonces.push(m === 1 ? { cle: 'faim', texte: dite, tient: () => depart !== null, relire: () => depart } : { cle: 'faim', texte: dite, tient: () => enPlace === dite }); }
    }
  }
  // (T2b-4, réunion) ce que la carte n'écrit plus se dit au carnet : la fin d'une part que tu as coupée, ou de la tienne, et la cause d'un compte qui retombe, à sa première seconde
  let chutait = false;
  function finsMuettes(vue) {
    for (const p of seconds.finies) { const texte = p.mien || p.coupee ? lignePart(p.mien ? 0 : soucheDe(vue, p.org), p.fin, p.cause) : null; if (texte !== null) annonces.push({ cle: 'part', texte }); }
    const e = pression.etat, debut = e.chute && !chutait; chutait = e.chute;
    if (debut && !(vue.tic - (silences.get('presse') ?? -Infinity) < SILENCE_RUPTURE)) { silences.set('presse', vue.tic); const q = soucheMontree(vue); annonces.push({ cle: 'presse', texte: ligneChute(q, e), tient: () => e.chute, relire: () => ligneChute(q, e) }); }
  }
  // (décision 203 d) ta part détachée : son compte à rebours, ou sa fin
  function part() { const d = seconds.ditMien(); if (d !== null) modele.coeurs.push({ ...d, second: true }); }
  function sites(vue) {
    const L = modele.sites;
    L.length = 0;
    for (let r = 0; r < SG_LIGNES; r++) {
      const s = siteDe(vue, r, site);
      if (s === null || (s.etat !== ETATS_SITE.germe && s.etat !== ETATS_SITE.mur)) continue;
      const mur = s.etat === ETATS_SITE.mur;
      const texte = siteMaturite(mur ? 10 : Math.min(9, s.maturite)); L.push({ numero: r, x: s.x, y: s.y, mur, texte, mot: texte, k: mur ? 10 : s.maturite });
    }
    // deux sites presque au même endroit : deux glyphes, une seule étiquette, celle du plus mûr
    for (const a of L) for (const b of L) if (a !== b && b.texte !== null && a.k < b.k && Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) <= SITES_JOINTS) a.texte = null;
  }
  const site = {};
  const vieillir = (liste, duree, tic) => { for (let k = liste.length - 1; k >= 0; k--) { const o = liste[k]; o.age = tic - o.t0; if (o.age > duree) liste.splice(k, 1); } };

  return {
    trame(vue) {
      annonces = []; derniere = vue;
      if (vue.tic < dernierTic) { finales.fill(VIDE); suiviBras.oublier(); tues.length = 0; perdus.clear(); attentes.fill(-1); modele.ruptures.length = 0; modele.ondes.length = 0; modele.usees.length = 0; modele.trous.length = 0; modele.sauts.length = 0; modele.parees.length = 0; modele.marques.length = 0; modele.sorts.length = 0; silences.clear(); rivales.clear(); parades.oublier(); ticRupture = ticSecond = finCoupe = coupeA = -Infinity; coeursAvant = []; }
      const neuve = vue.tic !== dernierTic, reprise = dernierTic < 0 || vue.tic < dernierTic;
      if (neuve) { issues.trame(vue); for (const o of issues.finies) modele.parees.push({ x: o.x, y: o.y, texte: (o.prise ? morsurePrise : morsureSansCible)(o.n), age: 0, t0: vue.tic, prise: o.prise }); evenements(vue); for (const o of issues.finies) annonces.push({ cle: 'morsureFinie', texte: ligneMorsureFinie(o.prise, o.n) }); parades.trame(vue, soucheDe); annonces.push(...parades.lignes); }
      if (reprise) { reprendreSorts(vue); if (ticSecond < 0) ticSecond = vue.tic; }   // (203 d) une partie reprise nomme d'abord ses seconds cœurs
      finsRivales(vue, neuve);
      while (modele.sorts.length > 0 && modele.sorts[0].tEffet <= vue.tic) modele.sorts.shift();
      dernierTic = vue.tic;
      vieillir(modele.ruptures, DUREE_RUPTURE, vue.tic); vieillir(modele.ondes, DUREE_ONDE, vue.tic); vieillir(modele.usees, DUREE_USURE, vue.tic); vieillir(modele.trous, DUREE_TROU, vue.tic); vieillir(modele.sauts, DUREE_SAUT, vue.tic); vieillir(modele.parees, DUREE_PAREE, vue.tic);
      trous(vue); bouclesRefaites(vue); suivreCroix(vue, modele.ruptures); brasDesRivales(vue, neuve);
      seconds.trame(vue); pression.trame(vue); finsMuettes(vue); services(vue); tombes(vue); restes(vue); gain.trame(vue, neuve); faim(vue); part(); sites(vue); for (const a of venues.trame(vue)) annonces.push(a); finStock.trame(vue);
      coeursAvant = coeursDe(vue); suivreRoutes(vue);
    },
    annonces: () => annonces,
    /** (T2b-15) toucher « 1 bras coupé » : la croix de la part revient ; sa cellule, ou null (montrer-part.js). */
    montrerPart: creerMontre(modele, ROMPU_MIN, DUREE_RUPTURE),
    modele,
  };
}

/**
 * Ce que la page fait de chaque trame lue : le ressenti la lit d'abord, puis ce qu'elle a fait naître se dit au carnet, au même tic
 * (S1-03). Une fonction, pour que l'ordre se vérifie sous Node (contre-s1-1d.md, m3, Y16).
 */
export function direRessenti(ressenti, vue, carnet, temps) {
  ressenti.trame(vue);
  for (const a of ressenti.annonces()) carnet.annoncer(a, temps);
}

// ---------------------------------------------------------------- la pose à l'écran

const ECART_TEXTE = 6, ECART_ALERTES = 6;
/** (T2b-1b) Une croix se touche là où elle est dessinée : ses branches font 7 px, leur trait 3 (croix, plus bas). */
const RAYON_COUTURE = 9;

/**
 * Le modèle `m` posé à l'écran : `{ traits: [{ x0, y0, x1, y1, etat, use, dabord, detour : les coins qu'il contourne, à plat, ou null, décision 199 b }], croix: [{ x, y }], ondes: [{ x, y, r }],
 * usees: [{ x, y, part }], trous: [{ x0, y0, x1, y1 }], sauts: [{ x0, y0, x1, y1 }], glyphes: [{ x, y, r, mur }], restes: [{ x, y, r }], etiquettes: [{ genre, texte, x, y, l, h, alerte }], cachees }`, px de
 * l'écran, étiquettes centrées. Une étiquette se pose au-dessus de son lieu, sinon dessous, à droite, à gauche ; jamais hors
 * de la fenêtre, ni sur une étiquette plus forte (`fortes`, centrées), ni sur le bandeau (`bandeau`, coins haut gauche), ni sur
 * une autre d'ici ; sans place elle est cachée (comptée), son signe reste. `options.sansTombe` : la Solidité allumée écrit
 * déjà les siennes. `options.anneau` : le cercle de l'Objectif (`{ x, y, r }`, ou null) ; le mot de service d'une épingle posée dedans se
 * lit autour de lui, hors des épingles (décision 154 q.5 ; vu sur use-01 : « 5 sur 8 » sous le trait de l'anneau).
 * (Décision 155 e) `options.evites` : les épingles posées ou qui partent et les flocons, en boîtes centrées ; un mot qui n'est pas
 * celui d'une épingle prend d'abord une place qui n'en couvre aucune. L'étiquette d'un combat se pose hors de sa boîte ; sans
 * place, elle se dit en court.
 * (Décision 164 d, h) `options.annonces` : les mots des épingles des rivales et le reste des Poussées, tracés par l'autre toile (annonces.js) ;
 * ils passent toujours. `options.question` : une question écrit le numéro de chaque épingle ; le mot de service se dit alors sans lui.
 * (S1-2c2, lot-s1-2c1b § 5) Le mot d'une épingle prend d'abord, lui aussi, une place hors des autres épingles et des flocons (celui qu'elle
 * désigne ne compte pas) ; la faim d'un cœur ne se colle pas à une rupture : à ECART_ALERTES px au moins, à côté, ou elle attend.
 * (Décision 203 d) `options.azur` : l'anneau du cœur d'Azur que l'autre toile a tracé (`{ r }`), ou null quand elle n'en trace pas (au téléphone).
 * (T2b-1b) `coutures: [{ x, y, px, py, r }]` : les croix d'une rupture de ton corps et les trous devant un bras, leur cellule, leur centre et leur rayon à l'écran (couture.js).
 * (T2b-4, 206) `muets` : les genres de mots que les signes disent (signes.js, MUETS) ; ils ne se posent pas.
 * (Décision 230 e, lot T3-1) `site` : le numéro du site dont la feuille est ouverte (− 1 : aucun) ; `organe` : l'écran conseille un organe. Une maturité ne s'écrit que sur le site touché, et « mûr » sous ce
 * conseil ; leurs ronds restent. Forme d'avant : sur chaque site, jusqu'à neuf « 0 sur 10 » sur ton corps, et sur ton cœur.
 * (Décision 172 c) Les `nTrajet` premières des `evites` sont les segments de la flèche du cœur en marche : sans place libre, un mot couvre un flocon ou
 * une épingle avant de la couvrir.
 */
export function placerRessenti(m, camera, versEcran, { mesurer, echelle = 1, fortes = RIEN, nFortes = fortes.length, bandeau = RIEN, sansTombe = false, anneau = null, azur = null, evites = RIEN, nTrajet = 0, annonces = RIEN, question = false, muets = null, site = -1, organe = false } = {}) {
  const e = echelle > 1 ? echelle : 1, ech = camera.echelle, S = m.services;
  const s = { traits: [], croix: [], ondes: [], usees: [], trous: [], sauts: [], glyphes: [], restes: [], parts: [], nes: [], butes: [], pression: null, etiquettes: [], coutures: [], cachees: 0 };
  K.s = s; K.services = S; K.versEcran = versEcran; K.camera = camera; K.mesurer = mesurer; K.e = e; K.h = Math.round(18 * e); K.L = camera.largeurEcran; K.H = camera.hauteurEcran;
  K.bandeau = bandeau; K.anneau = anneau; K.nTrajet = nTrajet; K.muets = muets;
  FORTES.n = ANNONCES.n = EVITES.n = POSEES.n = 0;
  for (let k = 0; k < nFortes; k++) { const q = fortes[k]; FORTES.ajouter(q.x, q.y, q.l, q.h); }
  for (let k = 0; k < annonces.length; k++) { const q = annonces[k]; ANNONCES.ajouter(q.x, q.y, q.l, q.h); }
  for (let k = 0; k < evites.length; k++) { const q = evites[k]; EVITES.ajouter(q.x, q.y, q.l, q.h); }
  for (let k = 0; k < S.length; k++) {
    const o = S[k];
    // (208 b, 3) un bras coupé de ton cœur : son trait va de l'épingle au bout du bras, puis à la croix de la rupture, où il s'arrête ; la croix se recoud au toucher
    const f = o.coupe ?? null;
    if (f !== null) { const a = versEcran(f.ax, f.ay, PA), b = versEcran(o.x1, o.y1, PB), c = versEcran(f.x, f.y, PC); s.traits.push({ x0: a.x, y0: a.y, x1: b.x, y1: b.y, etat: o.etat, use: false, dabord: false, coupe: true, xc: c.x, yc: c.y }); continue; }
    if (o.route || (o.x0 === o.x1 && o.y0 === o.y1)) continue;   // une Morsure (154 e) n'a pas de trait ; une Route a son chemin (trace-ordres.js)
    const a = versEcran(o.x0, o.y0, PA), b = versEcran(o.x1, o.y1, PB);
    let detour = null;   // (199 b) les coins que le trait contourne, en px, à plat
    if (o.detour) { detour = []; for (let q = 0; q < o.detour.length; q += 2) { const c = versEcran(o.detour[q], o.detour[q + 1], PC); detour.push(c.x, c.y); } }
    s.traits.push({ x0: a.x, y0: a.y, x1: b.x, y1: b.y, etat: o.etat, use: o.use !== null && (muets === null || o.dans <= DERNIERES), dabord: o.dabord, coupe: false, xc: 0.5, yc: 0.5, detour });
  }
  for (let j = 0; j < m.ondes.length; j++) {
    const o = m.ondes[j], a = versEcran(o.x0, o.y0, PA), b = versEcran(o.x1, o.y1, PB), k = Math.min(1, Math.max(0, o.age / DUREE_ONDE));
    s.ondes.push({ x: a.x + k * (b.x - a.x), y: a.y + k * (b.y - a.y), r: Math.round(8 * e) });
  }
  for (let k = 0; k < m.usees.length; k++) { const o = m.usees[k], p = versEcran(o.x, o.y, PA); s.usees.push({ x: p.x, y: p.y, part: 1 - o.age / (DUREE_USURE + 1) }); }
  for (let k = 0; k < m.sites.length; k++) { const o = m.sites[k], p = versEcran(o.x, o.y, PA); s.glyphes.push({ x: p.x, y: p.y, r: Math.max(Math.round(9 * e), 1.6 * ech), mur: o.mur }); }
  // (décision 203 d) les marques des parts détachées, des seconds cœurs des rivales, et du cœur qui a arrêté une coupe : aucun mot ne les couvre s'il a une autre place
  // (T2b-4, réunion) avec les signes, une part et un second cœur ont les leurs (signes.js), et un reste n'en a pas : son gris se voit, son mot est à la souris
  if (m.parts && muets === null) for (let k = 0; k < m.parts.length; k++) { const o = m.parts[k]; if (o.fin === 'ne') s.nes.push(rond(o, rayonMarque(10, e, ech), null)); else s.parts.push(rond(o, rayonMarque(13, e, ech), o)); }
  if (m.nes && muets === null) for (let k = 0; k < m.nes.length; k++) s.nes.push(rond(m.nes[k], rayonMarque(10, e, ech), null));
  if (m.butes) for (let k = 0; k < m.butes.length; k++) s.butes.push(rond(m.butes[k], rayonMarque(14, e, ech), null));
  // le cœur d'Azur : le compte de sa merci en parts, autour de son anneau ; au téléphone, qui n'a pas cet anneau, un cercle à lui, dès qu'un compte ou un second cœur est là, ou qu'il a faim : la carte dit alors de le presser
  // (décision 241 c) avec les signes, son losange porte le compte, et la carte n'a plus d'anneau : une image seule ne dit rien
  const p = m.pression;
  if (p && muets === null && p.x >= 0 && (p.pas > 0 || (azur === null && (m.nes.length > 0 || p.faim)))) { const r = azur !== null ? azur.r : rayonMarque(13, e, ech), q = rond(p, r + 7 * e, null); s.pression = { x: q.x, y: q.y, r, tour: q.r, seul: azur === null, compte: p.compte, pas: p.pas }; }
  // l'ordre de pose est l'ordre de force : (215 d) la parade d'une coupe annoncée, qui n'a que six secondes, la rupture, le saut du cœur, la faim, le trou, l'annonce parée, le combat, l'usure, le reste gris, le site, le service
  const large = Math.max(8, ech);
  if (m.parades) for (let k = 0; k < m.parades.length; k++) { const o = m.parades[k]; etiquette('parade', o.texte, versEcran(o.x, o.y, PA), large, o.alerte, false, null, o.court); }
  for (let k = m.ruptures.length - 1; k >= 0; k--) { const o = m.ruptures[k], p = versEcran(o.x, o.y, PA); s.croix.push({ x: p.x, y: p.y }); if (o.soi === true) s.coutures.push({ x: o.x, y: o.y, px: p.x, py: p.y, r: RAYON_COUTURE * e, boucle: o.a !== undefined }); etiquette('rupture', o.texte, p, 8 * e, true); }
  for (let k = 0; k < S.length; k++) { const f = S[k].coupe ?? null; if (f === null) continue; const x = Math.round(f.x), y = Math.round(f.y); let la = false; for (let j = 0; j < s.coutures.length; j++) la = la || (s.coutures[j].x === x && s.coutures[j].y === y); if (la) continue; const p = versEcran(f.x, f.y, PA); s.coutures.push({ x, y, px: p.x, py: p.y, r: RAYON_COUTURE * e }); }
  if (m.sauts) for (let k = 0; k < m.sauts.length; k++) {
    const o = m.sauts[k], a = versEcran(o.x0, o.y0, PA), b = versEcran(o.x1, o.y1, PB);
    s.sauts.push({ x0: a.x, y0: a.y, x1: b.x, y1: b.y }); etiquette('saut', o.texte, b, large, true);
  }
  for (let k = 0; k < m.coeurs.length; k++) { const o = m.coeurs[k]; if (o.second === true) etiquette('second', o.texte, versEcran(o.x, o.y, PA), rayonMarque(13, e, ech), false, false, null, o.court); else etiquette('faim', o.texte, versEcran(o.x, o.y, PA), large, true, false, null, o.court); }
  if (m.trous) for (let k = 0; k < m.trous.length; k++) {
    const o = m.trous[k], a = versEcran(o.x0, o.y0, PA), b = versEcran(o.x1, o.y1, PB);
    s.trous.push({ x0: a.x, y0: a.y, x1: b.x, y1: b.y }); const p = versEcran(o.x, o.y, PC); s.coutures.push({ x: o.x, y: o.y, px: p.x, py: p.y, r: RAYON_COUTURE * e }); etiquette('trou', o.texte, p, large);
  }
  if (m.parees) for (let k = 0; k < m.parees.length; k++) { const o = m.parees[k]; etiquette('paree', o.texte, versEcran(o.x, o.y, PA), large); }
  let ditReste = false;   // (172 c, point 5) un combat posé qui dit « contre un reste d'Azur » : le reste ne se nomme pas une seconde fois
  if (!sansTombe) for (let k = 0; k < m.tombes.length; k++) {
    const o = m.tombes[k], n = s.etiquettes.length, p = versEcran(o.x, o.y, PA), a = versEcran(o.x0 ?? o.x, o.y0 ?? o.y, PB), b = versEcran(o.x1 ?? o.x, o.y1 ?? o.y, PC), d = Math.max(4, ech / 2);
    COMBAT.x0 = a.x - d; COMBAT.y0 = a.y - d; COMBAT.x1 = b.x + d; COMBAT.y1 = b.y + d;
    etiquette('tombe', o.texte, p, d, o.soi, false, COMBAT, o.court ?? null);
    ditReste = ditReste || (o.reste === true && s.etiquettes.length > n);
  }
  // (décision 183) ce qui arrête une épingle, et le temps avant qu'elle s'use : une seule étiquette, à la place de son mot de service
  for (let k = 0; k < S.length; k++) {
    const o = S[k], T = (question ? o.motsNus : o.mots) ?? null, n = s.etiquettes.length; if (T === null) continue;
    epingle('usure', T[0], o, o.use !== null, T);
    ditReste = ditReste || (o.reste && s.etiquettes.length > n);   // (203 d) lui aussi nomme le reste
  }
  if (m.restes && muets === null) {   // (vu aux captures) son anneau gris montre lequel, même quand le mot n'a pas de place ou que le combat le dit
    for (let k = 0; k < m.restes.length; k++) { const o = m.restes[k], p = versEcran(o.x, o.y, PA); if (o.compte !== true) s.restes.push({ x: p.x, y: p.y, r: Math.max(Math.round(9 * e), 1.6 * ech) }); }
    for (let k = 0; k < m.restes.length; k++) { const o = m.restes[k]; if (!ditReste || o.compte === true) etiquette('reste', o.texte, versEcran(o.x, o.y, PA), o.compte === true ? rayonMarque(13, e, ech) : large, false, false, null, o.court); }
  }
  for (let k = 0; k < m.sites.length; k++) { const q = m.sites[k], t = q.numero === site ? q.mot : organe && q.mur ? q.texte : null; if (t !== null) etiquette('site', t, s.glyphes[k], s.glyphes[k].r); }
  for (let k = 0; k < S.length; k++) { const o = S[k], t = question ? o.nu ?? o.texte : o.texte; if (t && !o.mots) epingle('service', t, o, false); }
  return s;
}

// (Décision 184 g) La pose en cours et son brouillon, repris d'un appel à l'autre. Avant, chaque place essayée faisait ses objets : jusqu'à soixante essais
// par mot, 16 700 octets par image en pleine mêlée contre 9 600 avant la tâche. Seul un mot posé fait un objet.
// Des classes, et non des objets écrits : un objet `{ x: 0.5, y: 0.5 }` prend la forme de tous les `{ x, y }` de l'écran, et V8 met alors en boîte leurs entiers
// (155 octets de plus par redessin d'Éveil, où rien d'ici ne tourne ; tests/ecran-allocations.test.mjs)
class Lieu { constructor() { this.x = 0.5; this.y = 0.5; } }
class Boite { constructor() { this.x = 0.5; this.y = 0.5; this.l = 0.5; this.h = 0.5; } }
class Coins { constructor() { this.x0 = 0.5; this.y0 = 0.5; this.x1 = 0.5; this.y1 = 0.5; } }
const RIEN = Object.freeze([]), PLACES = 12, LIEUX = new Float64Array(2 * PLACES), LARGEURS = new Float64Array(3);
const PA = new Lieu(), PB = new Lieu(), PC = new Lieu(), PD = new Lieu(), PE = new Lieu(), COMBAT = new Coins(), BROUILLON = new Boite();
const K = { muets: null, s: null, services: RIEN, versEcran: null, camera: null, mesurer: null, e: 1, h: 18, L: 0, H: 0, bandeau: RIEN, anneau: null, nTrajet: 0 };
// (Réunion de T2a, décision 186 i) Les rectangles centrés de l'image, à plat (x, y, l, h) : les mots des autres toiles, ce qu'un mot évite, les mots posés. Lus
// en objets, leurs formes diffèrent, et V8 mettait en boîte chacun de leurs nombres à chaque place essayée : 26 370 octets par redessin dans la vraie partie de
// la graine 13, à 2:30 (tests/aides/allocations-melee.mjs)
class Rectangles {
  constructor() { this.t = new Float64Array(4 * 128); this.n = 0; }
  ajouter(x, y, l, h) {
    const b = 4 * this.n++;
    if (b >= this.t.length) { const t = new Float64Array(2 * this.t.length); t.set(this.t); this.t = t; }
    this.t[b] = x; this.t[b + 1] = y; this.t[b + 2] = l; this.t[b + 3] = h;
  }
}
const FORTES = new Rectangles(), ANNONCES = new Rectangles(), EVITES = new Rectangles(), POSEES = new Rectangles();

/** Le rectangle centré `o` coupe-t-il le `k`-ième de `t`, de plus de 1 px dans chaque sens ? */
const coupe = (o, t, k) => Math.abs(o.x - t[4 * k]) < (o.l + t[4 * k + 2]) / 2 - 1 && Math.abs(o.y - t[4 * k + 1]) < (o.h + t[4 * k + 3]) / 2 - 1;
// (décision 203 d) le rayon à l'écran d'une marque de `r` px, une cellule et demie au moins ; la marque posée en `o`, que les mots évitent (`p` : la part, ou null)
const rayonMarque = (r, e, ech) => Math.max(Math.round(r * e), 1.6 * ech);
function rond(o, r, p) {
  const q = K.versEcran(o.x, o.y, PA); EVITES.ajouter(q.x, q.y, 2 * r, 2 * r);
  return p === null ? { x: q.x, y: q.y, r } : { x: q.x, y: q.y, r, part: p.part, secondes: p.secondes, fin: p.fin, mien: p.mien };
}
function coupeUne(o, R, n = R.n) {
  const t = R.t;
  for (let k = 0; k < n; k++) if (coupe(o, t, k)) return true;
  return false;
}
function libre(o) {
  if (o.x - o.l / 2 < 0 || o.x + o.l / 2 > K.L || o.y - o.h / 2 < 0 || o.y + o.h / 2 > K.H) return false;
  if (coupeUne(o, FORTES) || coupeUne(o, ANNONCES)) return false;
  for (let k = 0; k < K.bandeau.length; k++) { const b = K.bandeau[k]; if (o.x + o.l / 2 > b.x && o.x - o.l / 2 < b.x + b.l && o.y + o.h / 2 > b.y && o.y - o.h / 2 < b.y + b.h) return false; }
  return !coupeUne(o, POSEES);
}
// la tête d'une épingle du joueur sous le rectangle centré o
function surEpingle(o) {
  for (let k = 0; k < K.services.length; k++) {
    const q = K.services[k], p = placerGoutte(K.camera, q.x1, q.y1, K.versEcran(q.x1, q.y1, PE));
    if (Math.abs(o.x - p.x) < o.l / 2 + (q.route ? RAYON_JALON * K.e : RAYON_TETE) && o.y + o.h / 2 > p.y - (q.route ? SOMMET_JALON * K.e : SOMMET_EPINGLE) && o.y - o.h / 2 < p.y) return true;
  }
  return false;
}
// (S1-2c2) ce qu'une étiquette couvre, sauf ce que son point `p` désigne : l'épingle dont il est la pointe, le flocon où elle est posée
const designe = (p, t, k) => Math.abs(p.x - t[4 * k]) <= t[4 * k + 2] / 2 && Math.abs(p.y - t[4 * k + 1]) <= t[4 * k + 3] / 2;
function couvre(o, p, lieu, propre) {
  const t = EVITES.t;
  for (let k = 0; k < EVITES.n; k++) if (coupe(o, t, k) && !(propre && k >= K.nTrajet && (designe(p, t, k) || designe(lieu, t, k)))) return true;
  return false;
}
function colle(o) {
  const E = K.s.etiquettes;
  for (let k = 0; k < E.length; k++) { const q = E[k]; if (q.genre === 'rupture' && Math.abs(o.x - q.x) < (o.l + q.l) / 2 && Math.abs(o.y - q.y) < (o.h + q.h) / 2 + ECART_ALERTES * K.e) return true; }
  return false;
}
const lieuDe = (k, dx, dy) => { LIEUX[2 * k] = dx; LIEUX[2 * k + 1] = dy; };
/**
 * Pose un mot : `boite`, ce qu'il désigne quand c'est plus qu'un point (un combat) ; `court`, son texte à l'étroit, ou la liste de ses textes, du plus long au plus
 * court (décision 183) ; `lieu` (163 c), ce que le mot nomme.
 */
function etiquette(genre, texte, p, r, alerte = false, tour = false, boite = null, court = null, lieu = p) {
  const s = K.s, L = K.L, H = K.H, h = K.h, o = BROUILLON;
  if (!texte || p.x < 0 || p.y < 0 || p.x > L || p.y > H || (K.muets !== null && K.muets.has(genre))) return;
  const propre = genre === 'service' || genre === 'usure', haut = (boite ? p.y - boite.y0 : r) + h / 2 + ECART_TEXTE, bas = (boite ? boite.y1 - p.y : r) + h / 2 + ECART_TEXTE;
  const liste = Array.isArray(court), textes = court === null ? 1 : liste ? Math.min(court.length, LARGEURS.length) : 2;
  for (let c = 0; c < textes; c++) LARGEURS[c] = K.mesurer(c === 0 ? texte : liste ? court[c] : court);
  // au rang 0, rien de couvert ; au rang 1, la flèche du cœur reste libre ; au rang 2, tout ce qui reste. (184 g ; 183) Le mot d'un reste gris et celui d'une
  // épingle s'arrêtent au rang 1 : l'anneau, le trait et la feuille disent déjà le reste ou l'épingle, et leurs mots couvraient la pointe de la flèche à 390 × 844
  const dernier = genre === 'reste' || propre ? 1 : 2;
  o.h = h;
  for (let rang = 0; rang <= dernier; rang++) for (let c = 0; c < textes; c++) {
    o.l = LARGEURS[c];
    const droite = (boite ? boite.x1 - p.x : r) + o.l / 2 + ECART_TEXTE, gauche = (boite ? p.x - boite.x0 : r) + o.l / 2 + ECART_TEXTE;
    lieuDe(0, 0, -haut); lieuDe(1, 0, bas); lieuDe(2, droite, 0); lieuDe(3, -gauche, 0); lieuDe(4, 0, -haut - h); lieuDe(5, 0, bas + h);
    lieuDe(6, droite, -h); lieuDe(7, -gauche, -h); lieuDe(8, droite, h); lieuDe(9, -gauche, h);
    lieuDe(10, 0, -haut - 2 * h); lieuDe(11, 0, bas + 2 * h);
    // une étiquette dont le lieu est près d'un bord glisse le long de ce bord plutôt que de se cacher ; la cause d'un Appel arrêté cherche une rangée de plus
    // (décision 183, vu à 390 × 844 : 36 causes sur 754 restaient cachées, dont une plaie seize secondes de suite ; une ensuite)
    for (let k = 0; k < (genre === 'usure' ? PLACES : PLACES - 2); k++) {
      const dx = LIEUX[2 * k], dy = LIEUX[2 * k + 1];
      o.x = Math.round(p.x + dx); o.y = Math.round(p.y + dy);
      if (dx === 0) o.x = Math.round(Math.min(Math.max(o.x, o.l / 2 + 2), L - o.l / 2 - 2));
      if (!libre(o) || (tour && surEpingle(o)) || (rang === 0 && couvre(o, p, lieu, propre)) || (rang === 1 && coupeUne(o, EVITES, K.nTrajet)) || (genre === 'faim' && colle(o))) continue;
      s.etiquettes.push({ genre, texte: c === 0 ? texte : liste ? court[c] : court, x: o.x, y: o.y, l: o.l, h, alerte, ax: lieu.x, ay: lieu.y }); POSEES.ajouter(o.x, o.y, o.l, h);
      return;
    }
  }
  s.cachees++;
}
// le mot d'une épingle, au-dessus de sa tête (154 d ; S1-2c1, une Route : au-dessus de son jalon, plus haut) ; dans l'anneau de l'Objectif, autour de lui
function epingle(genre, texte, o, alerte, court = null) {
  const p = placerGoutte(K.camera, o.x1, o.y1, K.versEcran(o.x1, o.y1, PD)), a = K.anneau;
  if (a !== null && Math.hypot(p.x - a.x, p.y - a.y) < a.r) etiquette(genre, texte, a, a.r, alerte, true, null, court, p);
  else etiquette(genre, texte, p, o.route ? SOMMET_JALON * K.e : Math.max(14, 8 * K.e), alerte, false, null, court);
}

const COULEURS = Object.freeze({
  plein: '#ffe08a', attente: '#c2c8bd', dabord: '#ffd27a', use: '#ff9d3c', azur: '#6cb2ff', rupture: '#ff8a70', onde: '#fff3b0', site: '#a5e88f', reste: '#d3cfe6',
  vide: 'rgba(255, 255, 255, 0.22)', fond: 'rgba(6, 10, 4, 0.88)', fondAlerte: 'rgba(48, 16, 8, 0.94)', texte: '#f2f7ea', texteAlerte: '#ffd9c8', noir: 'rgba(0, 0, 0, 0.75)',
});
const SECONDES = Object.freeze(Array.from({ length: 19 }, (_, k) => String(k)));   // (203 d) le compte à rebours, sans allouer
const PLEIN = [], COUPE = [6, 7], ATTENTE = [3, 7], SITE = [4, 4], TROU = [2, 5], SAUT = [10, 6], RESTE = [5, 4];

function trait(ctx, x0, y0, x1, y1, couleur, epaisseur, tirets) {
  ctx.strokeStyle = couleur; ctx.lineWidth = epaisseur; ctx.setLineDash(tirets); ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
}
// le trait d'un bras coupé : de l'épingle au bout du bras, puis à la croix
function fil(ctx, o, couleur, epaisseur, tirets) { ctx.strokeStyle = couleur; ctx.lineWidth = epaisseur; ctx.setLineDash(tirets); ctx.beginPath(); ctx.moveTo(o.x1, o.y1); ctx.lineTo(o.x0, o.y0); ctx.lineTo(o.xc, o.yc); ctx.stroke(); }
// le trait de service `o`, par les coins de son détour s'il en a (199 b)
function service(ctx, o, couleur, epaisseur, tirets) {
  const D = o.detour;
  ctx.strokeStyle = couleur; ctx.lineWidth = epaisseur; ctx.setLineDash(tirets); ctx.beginPath(); ctx.moveTo(o.x0, o.y0);
  if (D) for (let q = 0; q < D.length; q += 2) ctx.lineTo(D[q], D[q + 1]);
  ctx.lineTo(o.x1, o.y1); ctx.stroke();
}
// le chevron doré d'un trait mis d'abord, vers l'épingle : au milieu du trait, de son dernier tronçon s'il a un détour
function chevron(ctx, o, r) {
  const D = o.detour, n = D ? D.length : 0, xa = n > 0 ? D[n - 2] : o.x0, ya = n > 0 ? D[n - 1] : o.y0, x = (xa + o.x1) / 2, y = (ya + o.y1) / 2, a = Math.atan2(o.y1 - ya, o.x1 - xa);
  ctx.moveTo(x - r * Math.cos(a - 0.7), y - r * Math.sin(a - 0.7)); ctx.lineTo(x, y); ctx.lineTo(x - r * Math.cos(a + 0.7), y - r * Math.sin(a + 0.7));
}
function cercle(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.stroke(); }
function croix(ctx, x, y, r, couleur, epaisseur) {
  ctx.strokeStyle = couleur; ctx.lineWidth = epaisseur; ctx.beginPath();
  ctx.moveTo(x - r, y - r); ctx.lineTo(x + r, y + r); ctx.moveTo(x + r, y - r); ctx.lineTo(x - r, y + r); ctx.stroke();
}
// la `k`-ième croix de la pose toucherait-elle celle d'un bras coupé, ou une plus neuve, déjà tracée ? À moins de `d` px dans les deux sens
function doublee(s, k, d) {
  const o = s.croix[k];
  for (let j = 0; j < s.traits.length; j++) { const q = s.traits[j]; if (q.coupe && Math.abs(q.xc - o.x) < d && Math.abs(q.yc - o.y) < d) return true; }
  for (let j = 0; j < k; j++) { const q = s.croix[j]; if (Math.abs(q.x - o.x) < d && Math.abs(q.y - o.y) < d && !doublee(s, j, d)) return true; }
  return false;
}
// le trait d'un saut et les deux ailes de sa pointe
function saut(ctx, o, r, couleur, epaisseur) {
  const a = Math.atan2(o.y1 - o.y0, o.x1 - o.x0);
  trait(ctx, o.x0, o.y0, o.x1, o.y1, couleur, epaisseur, SAUT);
  for (let d = 0.5; d >= -0.5; d -= 1) trait(ctx, o.x1 - r * Math.cos(a + d), o.y1 - r * Math.sin(a + d), o.x1, o.y1, couleur, epaisseur, PLEIN);
}

/** Un bras coupé de ton cœur (208 b, 3) : son trait orange, de son épingle à la croix, là où il est coupé ; la carte et la page des gestes le tracent. */
export function tracerCoupe(ctx, o, e) { fil(ctx, o, COULEURS.noir, 6 * e, PLEIN); fil(ctx, o, COULEURS.use, 3 * e, COUPE); ctx.setLineDash(PLEIN); croix(ctx, o.xc, o.yc, 7 * e, COULEURS.noir, 6 * e); croix(ctx, o.xc, o.yc, 7 * e, COULEURS.use, 3 * e); }
// (décision 203 d) une part détachée : un cercle qui se vide à mesure que son second cœur approche, les secondes au milieu ; recousue, il se ferme ; perdue, il se barre
function marquePart(ctx, o, e) {
  const c = o.mien ? COULEURS.plein : COULEURS.reste;
  ctx.fillStyle = COULEURS.fond; ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, 2 * Math.PI); ctx.fill();
  if (o.fin === '') {
    ctx.strokeStyle = COULEURS.vide; ctx.lineWidth = 3 * e; cercle(ctx, o.x, o.y, o.r);
    ctx.strokeStyle = c; ctx.lineWidth = 4 * e; ctx.beginPath(); ctx.arc(o.x, o.y, o.r, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * o.part); ctx.stroke();
    ctx.fillStyle = COULEURS.texte; ctx.fillText(insecable(SECONDES[o.secondes] ?? ''), o.x, o.y);
    return;
  }
  ctx.strokeStyle = c; ctx.lineWidth = 3 * e; cercle(ctx, o.x, o.y, o.r);
  if (o.fin === 'perdue') croix(ctx, o, o.r * 0.5, c, 3 * e);
}

// (décision 203 d) le cœur d'Azur : son cercle quand l'autre toile n'en trace pas ; le compte de sa merci autour, une part par pas, dans le sens des aiguilles depuis le haut
const JEU = 0.16;
function marquePression(ctx, o, e) {
  if (o.seul) { ctx.strokeStyle = COULEURS.noir; ctx.lineWidth = 7 * e; cercle(ctx, o.x, o.y, o.r); ctx.strokeStyle = COULEURS.azur; ctx.lineWidth = 3 * e; cercle(ctx, o.x, o.y, o.r); }
  const pas = 2 * Math.PI / (o.pas > 0 ? o.pas : 1);
  for (let k = 0; k < o.pas; k++) for (let q = 0; q < (k < o.compte ? 2 : 1); q++) {
    ctx.strokeStyle = q === 0 ? COULEURS.noir : COULEURS.plein; ctx.lineWidth = (q === 0 ? 7 : 4) * e;
    ctx.beginPath(); ctx.arc(o.x, o.y, o.tour, k * pas - Math.PI / 2 + JEU, (k + 1) * pas - Math.PI / 2 - JEU); ctx.stroke();
  }
}

/** L'anneau d'un reste d'une rivale, coupé de son cœur (172 c, 5) : sur la carte, et à la page des signes (249 c, 6). */
export function tracerReste(ctx, x, y, r, e) {
  ctx.setLineDash(PLEIN); ctx.strokeStyle = COULEURS.noir; ctx.lineWidth = 5 * e; cercle(ctx, x, y, r);
  ctx.setLineDash(RESTE); ctx.strokeStyle = COULEURS.reste; ctx.lineWidth = 2.5 * e; cercle(ctx, x, y, r); ctx.setLineDash(PLEIN);
}
/** (Décision 241 c) Les secondes d'un cœur pressé, autour de son losange et à la page des gestes : `compte` parts sur `pas`, à `r` px. Forme d'avant : les parts vides aussi. */
export function tracerParts(ctx, x, y, r, compte, pas, e) {
  const un = 2 * Math.PI / pas; ctx.setLineDash(PLEIN); ctx.lineCap = 'butt';
  for (let k = 0; k < compte; k++) for (let q = 0; q < 2; q++) { ctx.strokeStyle = q === 0 ? COULEURS.noir : COULEURS.plein; ctx.lineWidth = (q === 0 ? 7 : 4) * e; ctx.beginPath(); ctx.arc(x, y, r, k * un - Math.PI / 2 + JEU, (k + 1) * un - Math.PI / 2 - JEU); ctx.stroke(); }
}

/** Trace la pose `s` (placerRessenti) sur `ctx`, police et alignement déjà réglés ; rien n'est alloué (décision 184 g). */
export function tracerRessenti(ctx, s, e = 1) {
  for (let k = 0; k < s.traits.length; k++) {
    const o = s.traits[k];
    if (o.coupe) { tracerCoupe(ctx, o, e); continue; }
    if (o.use) service(ctx, o, COULEURS.use, 6 * e, PLEIN);   // le liseré de l'épingle qui s'use
    else service(ctx, o, COULEURS.noir, 4 * e, PLEIN);
    if (o.use) service(ctx, o, COULEURS.noir, 3.5 * e, PLEIN);
    service(ctx, o, o.etat === 'plein' ? COULEURS.plein : COULEURS.attente, 2 * e, o.etat === 'plein' ? PLEIN : ATTENTE);
    if (o.dabord) { ctx.setLineDash(PLEIN); ctx.strokeStyle = COULEURS.dabord; ctx.lineWidth = 3 * e; ctx.beginPath(); chevron(ctx, o, 8 * e); ctx.stroke(); }
  }
  // (décision 155 f) le trou devant un bras arrivé : un pointillé doré de bord à bord
  for (let k = 0; k < s.trous.length; k++) { const o = s.trous[k]; trait(ctx, o.x0, o.y0, o.x1, o.y1, COULEURS.noir, 5 * e, TROU); trait(ctx, o.x0, o.y0, o.x1, o.y1, COULEURS.plein, 3 * e, TROU); }
  // (décision 156 a) le cœur passé sur le plus gros morceau : un trait de son ancienne place à la neuve, et sa flèche
  if (s.sauts) for (let k = 0; k < s.sauts.length; k++) { saut(ctx, s.sauts[k], 12 * e, COULEURS.noir, 5 * e); saut(ctx, s.sauts[k], 12 * e, COULEURS.rupture, 3 * e); }
  ctx.setLineDash(PLEIN);
  for (let k = 0; k < s.ondes.length; k++) {
    const o = s.ondes[k];
    ctx.strokeStyle = COULEURS.onde; ctx.lineWidth = 3 * e; cercle(ctx, o.x, o.y, o.r); cercle(ctx, o.x, o.y, o.r / 2);
  }
  for (let k = 0; k < s.glyphes.length; k++) {
    const o = s.glyphes[k];
    ctx.setLineDash(o.mur ? PLEIN : SITE); ctx.strokeStyle = COULEURS.site; ctx.lineWidth = (o.mur ? 3 : 2) * e; cercle(ctx, o.x, o.y, o.r);
  }
  if (s.restes) for (let k = 0; k < s.restes.length; k++) {
    const o = s.restes[k]; tracerReste(ctx, o.x, o.y, o.r, e);
  }
  ctx.setLineDash(PLEIN);
  if (s.parts) for (let k = 0; k < s.parts.length; k++) marquePart(ctx, s.parts[k], e);
  if (s.nes) for (let k = 0; k < s.nes.length; k++) {   // un second cœur d'une rivale : un disque dans son cercle, à sa couleur
    const o = s.nes[k];
    ctx.strokeStyle = COULEURS.noir; ctx.lineWidth = 6 * e; cercle(ctx, o.x, o.y, o.r); ctx.strokeStyle = COULEURS.azur; ctx.lineWidth = 2.5 * e; cercle(ctx, o.x, o.y, o.r);
    ctx.fillStyle = COULEURS.azur; ctx.beginPath(); ctx.arc(o.x, o.y, 4 * e, 0, 2 * Math.PI); ctx.fill();
  }
  if (s.butes) for (let k = 0; k < s.butes.length; k++) { const o = s.butes[k]; ctx.strokeStyle = COULEURS.noir; ctx.lineWidth = 7 * e; cercle(ctx, o.x, o.y, o.r); ctx.strokeStyle = COULEURS.rupture; ctx.lineWidth = 4 * e; cercle(ctx, o.x, o.y, o.r); }
  if (s.pression) marquePression(ctx, s.pression, e);
  for (let k = 0; k < s.usees.length; k++) { const o = s.usees[k]; ctx.strokeStyle = COULEURS.use; ctx.lineWidth = 2 * e; ctx.globalAlpha = Math.max(0.1, o.part); cercle(ctx, o.x, o.y, 8 * e * (2 - o.part)); ctx.globalAlpha = 1; }
  // (232 d) la croix d'une rupture est celle d'un bras coupé : orange, et une seule là où deux se toucheraient. Forme d'avant : rouge, sur l'orange
  for (let k = 0; k < s.croix.length; k++) { const o = s.croix[k]; if (doublee(s, k, 2 * DEMI_CROIX * e)) continue; croix(ctx, o.x, o.y, 7 * e, COULEURS.noir, 6 * e); croix(ctx, o.x, o.y, 7 * e, COULEURS.use, 3 * e); }
  for (let k = 0; k < s.etiquettes.length; k++) {
    const o = s.etiquettes[k];
    ctx.fillStyle = o.alerte ? COULEURS.fondAlerte : COULEURS.fond; ctx.fillRect(o.x - o.l / 2, o.y - o.h / 2, o.l, o.h);
    ctx.fillStyle = o.alerte ? COULEURS.texteAlerte : COULEURS.texte; ctx.fillText(insecable(o.texte), o.x, o.y);
  }
}
export { COULEURS as COULEURS_RESSENTI };
