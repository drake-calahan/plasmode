// PLASMODE v2 — le ressenti à l'écran (sprint S1, lot S1-1d ; docs/v2/s1/SPEC.md § 3.3, points 1, 5, 6 et 7) : ce que la
// toile montre par-dessus la peau pour qu'une cause soit vue là où elle agit, et ce que le carnet en dit au même tic. Le
// trait de service de chaque épingle (champ 50), l'épingle usée qui s'efface, la croix et la cause d'une rupture
// (événement `rupture`), « tombe dans N » au contact (champ 21), « affamé 2/3 » (champ 48), l'onde d'une Poussée et le
// glyphe des sites (champ 41). creerRessenti() lit une trame par tic et garde ce qui dure plus d'un tic ; son modèle est
// en cellules, sans caméra. placerRessenti() le pose à l'écran, tracerRessenti() le dessine (lentilles.js les appelle).
import {
  JOUEUR, VIDE, EVENEMENTS, EV_TYPE, EV_A1, EV_A2, EV_A3, EV_LARGEUR, EV_LIGNES, EP_NUMERO, EP_X, EP_Y, EP_TYPE,
  EP_LARGEUR, EP_LIGNES, CO_X, CO_Y, CO_REPU, CO_TRESOR, REPU_PROVISOIRE, CO_LARGEUR, CO_LIGNES, OR_ORDRE, OR_DABORD, OR_SERVIE, OR_TENUES, OR_SANS_PROGRES,
  OR_SEUIL, OR_RESTE, OR_LARGEUR, EC_GENRE, EC_X, EC_Y, EC_ETAT, EC_LARGEUR, EC_LIGNES, GENRES_ECHEANCE, TYPES_EPINGLE,
  SG_LIGNES, ETATS_SITE, CONTACT_SANS_PERTE, PO_ORG, PO_COEUR, PO_EPINGLE, PO_LARGEUR, PO_LIGNES,
  SO_NUMERO, SO_SOUCHE, SO_ETAT, SO_CELLULES, SO_LARGEUR, SO_LIGNES, SO_VIVANT, SO_DEVOREE, SO_FUSIONNEE, VO_RESTE, ACTES_SORT, GENRES_INTENTION,
  IA_LARGEUR, IA_LIGNES, CAUSES_DEPLACEMENT, CAUSES_RUPTURE, TYPE_MORSURE, GI_NUMERO, GI_X, GI_Y, GI_DEBIT, GI_TENU_RAYON, GI_LARGEUR, GI_LIGNES,
  BI_REVENU, BI_ENTRETIEN, BI_SURPLUS, TB_ENTRETIEN_VEINES, TB_ENTRETIEN_TISSU, tenuDe, rayonDe,
} from './lecteur-trame.js';
import { RAYON_TETE, SOMMET_EPINGLE, RAYON_JALON, SOMMET_JALON } from './selection.js';
import { tenirAttire, siteDe, lieuSeparation, marcheDuCoeur, trouPres, suivreTrou, estReste } from './vue-ecran.js';
import { insecable } from './textes/typographie.js';
import { aFaim, departCourt, etiquetteDepart, phraseFaim } from './textes/eveil.js';
import {
  etiquetteRupture, ligneRupture, ligneUsure, ligneMorsureUsee, ligneRelais, COEUR_MORT, SERVICE_ATTENTE, SERVICE_DABORD, serviceTenues, serviceNumero,
  suse, combat, resteDe, resteCourt, siteMaturite, PASSAGE_FERME, LIGNE_PASSAGE, rivaleMorte, ligneRivaleMorte, trouReste, ligneTrou, SECOND_COEUR, SECOND_NE, SECOND_FONDU, SECOND_PERDU,
  COEUR_SAUTE, ligneSaut, SORT_LEVE, annonceParee, floconVideGain, ligneFloconVide, corpsGrandi, veinesEpaissies,
} from './textes/ressenti.js';

/** (Décision 162 f) L'annonce d'une rivale qui n'a pas lieu se dit « parée » à sa place, 3 s (tics). */
export const DUREE_PAREE = 30;
/** (Décision 162 g) Un combat est une Morsure quand une épingle de Morsure, posée et non annoncée, est à 6 cellules au plus d'une de ses cellules. */
export const PRES_MORSURE = 6;
/** Les durées, en tics : la croix d'une rupture, le trou devant un bras arrivé et le saut du cœur (3 pouls), l'onde d'une Poussée (1 pouls), l'épingle usée (0,5 s). */
export const DUREE_RUPTURE = 180, DUREE_ONDE = 60, DUREE_USURE = 5, DUREE_TROU = 180, DUREE_SAUT = 180;
/** (Décision 172 c, point 5) Un reste d'une rivale se nomme 3 pouls à sa naissance (tics), puis tant qu'il touche ton corps. */
export const DUREE_RESTE = 180;
/**
 * (Décision 172 c, point 4) Pourquoi le gain baisse : un flocon vide reste écrit 30 s à l'Économie, un corps qui a grandi 2 pouls (tics) ; un flocon vide compte ce qu'il donnait au plus dans les
 * PASSE derniers pouls ; un corps qui a grandi, sur deux pouls. Une baisse de moins de 2 S pour un flocon, de 3 S de gain pour un corps, ne se dit pas.
 */
export const DUREE_GAIN = 300, DUREE_GRANDI = 120, PASSE = 10, PERTE_FLOCON = 2, BAISSE_GAIN = 3, POULS = 60;
/** Au plus quatre croix et deux trous à la fois ; une ligne de carnet par cause de rupture en 30 s, et de faim en 60 s ; le liseré dès 15 s sans progrès. */
export const RUPTURES_MAX = 4, TROUS_MAX = 2, SILENCE_RUPTURE = 300, SILENCE_FAIM = 600, SANS_PROGRES = 150;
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
const SOUCHE_AZUR = 2, SITES_JOINTS = 3;
const ORDRE_PRENDRE = 1, ORDRE_MORSURE = 5, FAIM_MORTELLE = 2;

/**
 * Le ressenti d'une partie : `trame(vue)` à chaque trame lue (les événements d'un tic déjà lu ne comptent pas deux fois),
 * `annonces()` les lignes de carnet que la dernière trame a fait naître (`[{ cle, texte }]`), `modele` ce qui est montré :
 * `services` ({ numero, x0, y0, x1, y1, etat: 'plein' | 'attente', dabord, texte, use, route : une Route, (x1, y1) son jalon courant, S1-2c1 }), `ruptures` ({ x, y, texte }),
 * `tombes` ({ x, y, texte, court, soi, n, x0, y0, x1, y1 } : un combat, sa cellule la plus pressée et sa boîte, décision 155 e), `coeurs` ({ x, y, texte }), `ondes` ({ x0, y0, x1, y1, age }), `usees` ({ x, y, age }),
 * `gain` ({ texte, t0 } : pourquoi le gain baisse, '' sinon, décision 172 c, point 4), `restes` ({ x, y, texte, court } : un reste d'une rivale, coupé de son cœur, un seul à la fois, décision 172 c),
 * `trous` ({ x0, y0, x1, y1, x, y, n, texte } : le trou devant un bras arrivé, décision 155 f), `sauts` ({ x0, y0, x1, y1, texte } : le cœur passé sur le plus gros morceau après une rupture, décision 156 a), `sites` ({ x, y, mur, texte }), `sorts` ({ org, souche, x, y, tEffet }, les sorts Dévorer annoncés sur un cœur du joueur), `marques` ({ categorie, fait }, celles que le joueur a gagnées dans le lieu, pour la carte de fin).
 */
export function creerRessenti() {
  const modele = { gain: { texte: '', t0: 0, flocon: false }, services: [], ruptures: [], tombes: [], restes: [], coeurs: [], ondes: [], usees: [], trous: [], sauts: [], sites: [], sorts: [], marques: [], parees: [] };
  const rivales = new Map();    // org → { souche, i : sa dernière cellule vue, tue : sa fin est déjà dite }
  const silences = new Map();   // cause de rupture → tic de sa dernière ligne de carnet
  let annonces = [], dernierTic = -1, ticRupture = -Infinity, coeursAvant = [], faims = [];

  // les cœurs du joueur de la trame, dans l'ordre du champ 11
  function coeursDe(vue) {
    const C = vue.coeurs, l = [];
    for (let r = 0; r < CO_LIGNES; r++) { const b = r * CO_LARGEUR; if (C[b + CO_X] >= 0) l.push({ x: C[b + CO_X], y: C[b + CO_Y], second: (C[b + CO_REPU] & REPU_PROVISOIRE) !== 0 }); }
    return l;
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

  function evenements(vue) {
    const E = vue.evenements, W = vue.W, t = vue.tic;
    let delie = false;
    for (let r = 0; r < EV_LIGNES; r++) {
      const b = r * EV_LARGEUR, type = E[b + EV_TYPE], a1 = E[b + EV_A1], a2 = E[b + EV_A2], a3 = E[b + EV_A3];
      if (type === EVENEMENTS.rupture && a1 === JOUEUR) {
        ticRupture = t;
        const souche = a3 === CAUSES_RUPTURE.usure ? soucheAutour(vue, a2) : 0, reste = souche > 0 && resteAutour(vue, a2);   // (décisions 163 g et 172 c)
        modele.ruptures.push({ x: a2 % W, y: (a2 - a2 % W) / W, texte: etiquetteRupture(a3, souche, reste), t0: t });
        if (!(t - (silences.get(a3) ?? -Infinity) < SILENCE_RUPTURE)) { silences.set(a3, t); annonces.push({ cle: `rupture.${a3}`, texte: ligneRupture(a3, souche, reste) }); }
      } else if ((type === EVENEMENTS.epingleUsee || type === EVENEMENTS.morsureUsee) && a2 === JOUEUR && a3 >= 0) {
        const x = a3 % W, y = (a3 - x) / W;
        let c = null;
        for (const h of coeursAvant) if (c === null || (h.x - x) ** 2 + (h.y - y) ** 2 < (c.x - x) ** 2 + (c.y - y) ** 2) c = h;
        modele.usees.push({ x, y, age: 0, t0: t });
        const ligne = type === EVENEMENTS.morsureUsee ? ligneMorsureUsee : ligneUsure;   // (décision 154 e)
        annonces.push({ cle: 'usure', texte: ligne(c === null ? 0 : x - c.x, c === null ? 0 : y - c.y) });
      } else if (type === EVENEMENTS.annonceTombee && a2 >= 0 && vue.revele[a2] === 1) {
        // (décision 162 f) avant, l'étiquette « Coupe d'Azur dans 0 s » disparaissait, et rien ne disait si elle avait coupé
        const texte = annonceParee(a3, rivales.get(a1)?.souche ?? soucheDe(vue, a1));
        if (texte !== null) modele.parees.push({ x: a2 % W, y: (a2 - a2 % W) / W, texte, age: 0, t0: t });
      } else if (type === EVENEMENTS.intentionAtteinte && a2 === JOUEUR) trou(vue, a3);
      else if (type === EVENEMENTS.poussee && a1 === JOUEUR) onde(vue, a2);
      else if (type === EVENEMENTS.marque && a3 === JOUEUR) modele.marques.push({ categorie: a1, fait: a2 });
      else if (type === EVENEMENTS.coeurSuccede && a3 === JOUEUR) relais(vue, a2 % W, (a2 - a2 % W) / W);
      // (décision 157 m) le second cœur d'une part coupée : sa naissance et ses deux fins
      else if (type === EVENEMENTS.coeurProvisoire && a3 === JOUEUR) annonces.push({ cle: 'second', texte: SECOND_NE });
      else if (type === EVENEMENTS.coeurFondu && a3 === JOUEUR) annonces.push({ cle: 'second', texte: SECOND_FONDU });
      else if (type === EVENEMENTS.coeurPerdu && a3 === JOUEUR && coeursAvant.some(h => h.second && h.y * W + h.x === a2)) annonces.push({ cle: 'second', texte: SECOND_PERDU });
      else if (type === EVENEMENTS.coeurDeplace && a3 === CAUSES_DEPLACEMENT.morceau) saut(vue, a2 % W, (a2 - a2 % W) / W);
      else if (type === EVENEMENTS.delie && a1 === JOUEUR) delie = true;
      else if (type === EVENEMENTS.sortAnnonce && a2 === ACTES_SORT.devorer) sort(vue, a1, a3);
      else if (type === EVENEMENTS.merciLeve && a2 === JOUEUR) leverSorts(vue);
      else if (type === EVENEMENTS.organismeMort && a1 !== JOUEUR) sansSorts(o => o.org !== a1);
    }
    if (delie && t - ticRupture > APPARIEMENT) {
      const i = lieuSeparation(vue);
      if (i >= 0) {
        modele.ruptures.push({ x: i % W, y: (i - i % W) / W, texte: PASSAGE_FERME, t0: t });
        if (!(t - (silences.get('passage') ?? -Infinity) < SILENCE_RUPTURE)) { silences.set('passage', t); annonces.push({ cle: 'rupture.passage', texte: LIGNE_PASSAGE }); }
      }
    }
    while (modele.ruptures.length > RUPTURES_MAX) modele.ruptures.shift();
  }
  // (décision 155 f) un bras est arrivé sur son épingle, qui s'efface : le trou qui reste devant l'autre bras, et quoi faire
  function trou(vue, i) {
    const o = trouPres(vue, i);
    if (o === null || modele.trous.some(q => q.x1 === o.x0 && q.y1 === o.y0 && q.x0 === o.x1 && q.y0 === o.y1)) return;
    modele.trous.push({ ...o, texte: trouReste(o.n), t0: vue.tic });
    if (modele.trous.length > TROUS_MAX) modele.trous.shift();
    if (!(vue.tic - (silences.get('trou') ?? -Infinity) < SILENCE_RUPTURE)) { silences.set('trou', vue.tic); annonces.push({ cle: 'trou', texte: ligneTrou(o.n) }); }
  }
  // chaque trou, à cette trame : son compte suit ; comblé, il part
  function trous(vue) {
    const L = modele.trous;
    for (let k = L.length - 1; k >= 0; k--) {
      const o = suivreTrou(vue, L[k]);
      if (o === null) L.splice(k, 1); else L[k] = { ...o, texte: trouReste(o.n), t0: L[k].t0 };
    }
  }
  // le sort Dévorer de la rivale org, s'il vise un cœur du joueur (l'épingle du sort, champ 24)
  function sort(vue, org, tEffet) {
    const T = vue.intentionsAutres;
    for (let r = 0; r < IA_LIGNES; r++) {
      const b = r * IA_LARGEUR, x = T[b + 2], y = T[b + 3];
      if (T[b] !== org || T[b + 1] !== GENRES_INTENTION.sort || !coeursDe(vue).some(c => c.x === x && c.y === y)) continue;
      modele.sorts.push({ org, souche: rivales.get(org)?.souche ?? soucheDe(vue, org), x, y, tEffet });
      return;
    }
  }
  // garde les sorts que `tient` retient, et rend si l'un d'eux est parti
  function sansSorts(tient) { const L = modele.sorts, n = L.length; for (let k = n - 1; k >= 0; k--) if (!tient(L[k])) L.splice(k, 1); return L.length < n; }
  // (décision 159 c) une rivale ne presse plus un cœur du joueur : sa merci tombe, et le sort qu'elle avait annoncé quitte le champ 24 ;
  // l'alerte part au même tic, et le carnet le dit. Le sort d'une autre, encore annoncé, reste ; celui d'une rivale morte part sans un mot
  function leverSorts(vue) {
    const T = vue.intentionsAutres, annonce = o => { for (let r = 0; r < IA_LIGNES; r++) if (T[r * IA_LARGEUR] === o.org && T[r * IA_LARGEUR + 1] === GENRES_INTENTION.sort) return true; return false; };
    if (sansSorts(annonce)) annonces.push({ cle: 'sort.leve', texte: SORT_LEVE });
  }
  // (décision 163 g) la souche d'une rivale qui touche la cellule i, morte au contact : la première des 8 voisines ; 0 si l'écran n'en montre pas
  function soucheAutour(vue, i) {
    const P = vue.proprio, W = vue.W;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const o = P[i + dy * W + dx]; if (o > JOUEUR && o <= SO_LIGNES) return soucheDe(vue, o); }
    return 0;
  }
  // (décision 172 c, point 5) aucune cellule vivante d'une rivale autour de i : ce qui l'a usée est un reste, coupé de son cœur
  function resteAutour(vue, i) {
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const j = i + dy * vue.W + dx, o = vue.proprio[j]; if (o > JOUEUR && o <= SO_LIGNES && !estReste(vue, j)) return false; }
    return true;
  }
  const soucheDe = (vue, org) => { const S = vue.souches; for (let r = 0; r < SO_LIGNES; r++) if (S[r * SO_LARGEUR + SO_NUMERO] === org) return S[r * SO_LARGEUR + SO_SOUCHE]; return SOUCHE_AZUR; };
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
      else if ((e & SO_VIVANT) === 0 || (v.souche === SOUCHE_AZUR && vue.voies && vue.voies[VO_RESTE] === 0 && !(S[b + SO_CELLULES] > 0))) { v.morte = true; mortes++; }
      const i = S[b + SO_CELLULES] > 0 ? vue.proprio.indexOf(org) : -1;
      if (i >= 0) v.i = i;
    }
    if (mortes > 0) for (const v of rivales.values()) {
      if (!v.morte || v.tue || v.i < 0) continue;
      v.tue = true;
      modele.ruptures.push({ x: v.i % W, y: (v.i - v.i % W) / W, texte: rivaleMorte(v.souche), t0: vue.tic });
      annonces.push({ cle: 'rivaleMorte', texte: ligneRivaleMorte(v.souche) });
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
    modele.sauts.push({ x0: parti.x, y0: parti.y, x1: x, y1: y, texte: COEUR_SAUTE, t0: vue.tic });
    if (!(vue.tic - (silences.get('saut') ?? -Infinity) < SILENCE_RUPTURE)) { silences.set('saut', vue.tic); annonces.push({ cle: 'saut', texte: ligneSaut(x - parti.x, y - parti.y) }); }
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
    modele.ruptures.push({ x: mort.x, y: mort.y, texte: COEUR_MORT, t0: vue.tic });
    annonces.push({ cle: 'relais', texte: ligneRelais(mort.x - x, mort.y - y, faim) });
  }

  // le trait de service de chaque épingle attirante (champ 50, dans l'ordre du champ 9) ; ni Morsure, ni Tenir du corps, ni
  // une épingle dont la part servie n'est pas connue (OR_SERVIE −1)
  function services(vue) {
    const O = vue.ordres, E = vue.epingles, L = modele.services;
    L.length = 0;
    if (O === undefined) return;
    let n = 0;
    for (let r = 0; r < EP_LIGNES; r++) {
      const e = r * EP_LARGEUR, b = r * OR_LARGEUR, o = O[b + OR_ORDRE];
      if (E[e + EP_NUMERO] !== VIDE) n++;
      if (E[e + EP_NUMERO] === VIDE || !(o > 0)) continue;
      const x = E[e + EP_X], y = E[e + EP_Y];
      const sUse = O[b + OR_SANS_PROGRES] >= SANS_PROGRES && O[b + OR_RESTE] >= 0;
      const use = sUse ? suse(O[b + OR_RESTE], E[e + EP_TYPE]) : null, useCourt = sUse ? suse(O[b + OR_RESTE], E[e + EP_TYPE], true) : null;   // (décision 172 c, point 3)
      // (décision 154 e) une Morsure n'attire rien : sans trait ni mot de service, elle ne dit que le temps avant de s'user
      if (o === ORDRE_MORSURE) { if (use !== null) L.push({ numero: E[e + EP_NUMERO], x0: x, y0: y, x1: x, y1: y, etat: 'plein', dabord: false, texte: null, use, useCourt }); continue; }
      if (O[b + OR_SERVIE] < 0) continue;
      if (E[e + EP_TYPE] === TYPES_EPINGLE.tenir && !tenirAttire(vue, x, y)) continue;
      const p = plusProche(vue, x, y);
      if (p === null) continue;
      const servie = O[b + OR_SERVIE] > 0, dabord = O[b + OR_DABORD] === 1;
      const prend = o === ORDRE_PRENDRE && O[b + OR_TENUES] > 0 && O[b + OR_SEUIL] > 0 ? serviceTenues(Math.min(O[b + OR_TENUES], O[b + OR_SEUIL]), O[b + OR_SEUIL]) : '';
      // (décision 157 l) mise d'abord, une épingle ne se dit plus « en attente », servie ou non
      const texte = dabord ? (prend ? `${SERVICE_DABORD} · ${prend}` : SERVICE_DABORD) : !servie ? SERVICE_ATTENTE : prend || null;
      L.push({ numero: E[e + EP_NUMERO], rang: r + 1, x0: p.x, y0: p.y, x1: x, y1: y, etat: servie ? 'plein' : 'attente', dabord, texte, nu: texte, use, useCourt, route: o === TYPES_EPINGLE.route });
    }
    // (157 l) dès qu'une épingle attend à côté d'une autre, chacune porte le numéro que disent les feuilles ; `nu`, son mot sans lui, pendant
    // une question, qui écrit déjà le numéro de chaque épingle (S1-2c2, lot-s1-2c1b § 5)
    if (n > 1 && L.some(s => s.etat === 'attente')) for (const s of L) if (s.rang !== undefined) s.texte = serviceNumero(s.rang, s.texte);
  }
  // « tombe dans N » : une étiquette par combat (décision 155 e). Un combat : les cellules de contact qui perdent, des deux côtés, liées
  // de proche en proche à DISTANCE_COMBAT ; il parle quand l'une tombe dans TOMBE_MAX pouls ou moins, à la plus pressée (à terme égal,
  // celle du joueur). Avant, une étiquette par grappe de même propriétaire (voisinage de 8) : jusqu'à sept empilées dans l'anneau de mur
  const mordues = [], miennesPosees = [], siennesPosees = [];
  // (162 g) les Morsures posées, les tiennes (champ 9) et les siennes (champ 24, sans échéance) ; (172 c, point 3) chacune ne mord que les cellules d'en face
  function releverMorsures(vue) {
    const E = vue.epingles, T = vue.intentionsAutres;
    miennesPosees.length = 0; siennesPosees.length = 0;
    for (let r = 0; r < EP_LIGNES; r++) { const b = r * EP_LARGEUR; if (E[b + EP_NUMERO] !== VIDE && E[b + EP_TYPE] === TYPE_MORSURE) miennesPosees.push(E[b + EP_X], E[b + EP_Y]); }
    for (let r = 0; T && r < IA_LIGNES; r++) { const b = r * IA_LARGEUR; if (T[b] !== VIDE && T[b + 1] === GENRES_INTENTION.morsure && T[b + 5] < 0) siennesPosees.push(T[b + 2], T[b + 3]); }
  }
  const presDe = (morsures, x, y) => { for (let k = 0; k < morsures.length; k += 2) if (Math.abs(morsures[k] - x) <= PRES_MORSURE && Math.abs(morsures[k + 1] - y) <= PRES_MORSURE) return true; return false; };
  // (172 c, point 3) ce qui touche, des 8 voisines, une cellule du joueur qui s'use : la rivale (`org`, − 1 : plusieurs), et si l'une d'elles tient à un cœur
  // (`vif`) ; ou, pour une cellule d'une rivale, si le joueur la touche (`moi`)
  const face = { org: 0, vif: false, moi: false };
  function relever(vue, i, moi) {
    const P = vue.proprio, W = vue.W;
    if (!moi) face.org = face.org === 0 || face.org === P[i] ? P[i] : -1;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const j = i + dy * W + dx, o = P[j];
      if (!moi) { if (o === JOUEUR) face.moi = true; continue; }
      if (!(o > JOUEUR && o <= SO_LIGNES)) continue;
      face.org = face.org === 0 || face.org === o ? o : -1;
      if (!estReste(vue, j)) face.vif = true;
    }
  }
  function tombes(vue) {
    const K = vue.contact, P = vue.proprio, W = vue.W, L = modele.tombes;
    L.length = 0; mordues.length = 0;
    let proche = false;
    for (let i = 0; i < vue.N; i++) if (K[i] > 0 && K[i] !== CONTACT_SANS_PERTE) { mordues.push(i); proche = proche || K[i] <= TOMBE_MAX; }
    if (!proche) return;
    releverMorsures(vue);
    // `mordues` se vide combat par combat : [0, fait[ est à un combat déjà dit, [fait, haut[ au combat en cours
    for (let fait = 0, haut = 0; fait < mordues.length; fait = haut) {
      let mieux = mordues[fait], miennes = 0, parElle = false, parToi = false, x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1;
      haut = fait + 1; face.org = 0; face.vif = false; face.moi = false;
      for (let k = fait; k < haut; k++) {
        const i = mordues[k], x = i % W, y = (i - x) / W, moi = P[i] === JOUEUR;
        relever(vue, i, moi);
        if (moi) { miennes++; parElle = parElle || presDe(siennesPosees, x, y); } else parToi = parToi || presDe(miennesPosees, x, y);
        x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
        if (K[i] < K[mieux] || (K[i] === K[mieux] && (moi !== (P[mieux] === JOUEUR) ? moi : i < mieux))) mieux = i;
        for (let q = haut; q < mordues.length; q++) {
          const j = mordues[q], u = j % W;
          if (Math.abs(u - x) <= DISTANCE_COMBAT && Math.abs((j - u) / W - y) <= DISTANCE_COMBAT) { mordues[q] = mordues[haut]; mordues[haut++] = j; }
        }
      }
      if (K[mieux] > TOMBE_MAX) continue;
      const x = mieux % W, soi = P[mieux] === JOUEUR, reste = miennes > 0 && face.org !== 0 && !face.vif && miennes === haut - fait;
      const dit = { n: K[mieux], soi, miennes, leurs: haut - fait - miennes, souche: face.org > 0 ? soucheDe(vue, face.org) : face.org, reste, contreMoi: face.moi, parElle, parToi };
      L.push({ x, y: (mieux - x) / W, texte: combat(dit), court: combat(dit, true), soi, n: K[mieux], x0, y0, x1, y1, reste });
    }
    if (L.length > 1) L.sort((a, b) => a.n - b.n || a.y - b.y || a.x - b.x);
  }
  // (décision 172 c, point 5) les restes gris d'une rivale (estReste), un corps à la fois (8 voisines) : `gris` garde le tic où chaque cellule l'est devenue
  // (− 1 : elle ne l'est pas), `file` le corps en cours. Un seul se nomme : celui qui touche ton corps par le plus de cellules, et il garde le mot tant qu'il
  // le touche ; sinon le plus grand né depuis DUREE_RESTE tics au plus. Son temps ne se dit que si chacune de ses cellules a son terme (champ 21)
  let gris = new Int32Array(0), vu = new Int32Array(0), file = new Int32Array(0), tour = 0, nomme = -1;
  function restes(vue) {
    const N = vue.N, W = vue.W, P = vue.proprio, K = vue.contact, t = vue.tic, L = modele.restes;
    if (gris.length !== N) { gris = new Int32Array(N).fill(-1); vu = new Int32Array(N); file = new Int32Array(N); tour = 0; }
    L.length = 0; tour++;
    let mieux = -1, force = 0, terme = 0;
    for (let i = 0; i < N; i++) if (estReste(vue, i)) { if (gris[i] < 0 || gris[i] > t) gris[i] = t; } else gris[i] = -1;
    for (let i = 0; i < N; i++) {
      if (gris[i] < 0 || vu[i] === tour) continue;
      let n = 0, ne = 0, touche = 0, ou = i, au = 0, long = 0, garde = false;
      file[n++] = i; vu[i] = tour;
      for (let k = 0; k < n; k++) {
        const c = file[k]; let moi = 0;
        ne = Math.max(ne, gris[c]); garde = garde || c === nomme; long = long < 0 || K[c] === 0 || K[c] === CONTACT_SANS_PERTE ? -1 : Math.max(long, K[c]);
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const j = c + dy * W + dx;
          if (P[j] === JOUEUR) moi++; else if (gris[j] >= 0 && vu[j] !== tour && P[j] === P[i]) { vu[j] = tour; file[n++] = j; }
        }
        if (moi > 0) touche++;
        if (moi > au) { au = moi; ou = c; }
      }
      // un corps qui touche passe avant un corps neuf ; celui qui porte déjà le mot, avant les autres qui touchent
      const f = touche > 0 ? N + touche + (garde ? N : 0) : t - ne <= DUREE_RESTE ? n : 0;
      if (f > force) { force = f; mieux = garde ? nomme : ou; terme = Math.max(0, long); }
    }
    nomme = mieux;
    if (mieux < 0) return;
    const s = soucheDe(vue, P[mieux]), x = mieux % W;
    L.push({ x, y: (mieux - x) / W, texte: resteDe(s, terme), court: resteCourt(s) });
  }
  // (décision 172 c, point 4) les PASSE derniers pouls : le bilan, la taille du corps, et ce que chaque flocon tenu donnait. Un flocon épuisé (événement
  // gisementEpuise) attend la fin du pouls, où le revenu dit s'il a baissé avec lui
  let passe = [], vides = [], depart = -1, premier = -1;
  function gain(vue, neuve) {
    const G = vue.gisements, B = vue.bilan, E = vue.evenements, t = vue.tic, c = coeursDe(vue)[0], g = modele.gain;
    if (premier < 0) { premier = t; if (t < POULS && c !== undefined) depart = floconSous(G, c); }
    if (g.texte !== '' && t - g.t0 > (g.flocon ? DUREE_GAIN : DUREE_GRANDI)) g.texte = '';
    if (!neuve) return;
    if (t % POULS === POULS - 1) {
      let n = 0; for (let i = 0; i < vue.N; i++) if (vue.proprio[i] === JOUEUR) n++;
      const debits = new Map();
      for (let r = 0; r < GI_LIGNES; r++) { const b = r * GI_LARGEUR; if (G[b + GI_NUMERO] !== VIDE && tenuDe(G[b + GI_TENU_RAYON]) > 0) debits.set(G[b + GI_NUMERO], G[b + GI_DEBIT]); }
      const la = { revenu: B[BI_REVENU], entretien: B[BI_ENTRETIEN], surplus: B[BI_SURPLUS], n, debits, veines: vue.tableauBord[TB_ENTRETIEN_VEINES], tissu: vue.tableauBord[TB_ENTRETIEN_TISSU] };
      if (!vides.reduce((dit, numero) => direVide(vue, numero, la, c) || dit, false)) direGrandi(t, la);
      vides = []; passe.push(la); if (passe.length > PASSE) passe.shift();
    }
    for (let r = 0; r < EV_LIGNES; r++) { const b = r * EV_LARGEUR; if (E[b + EV_TYPE] === EVENEMENTS.gisementEpuise) vides.push(E[b + EV_A1]); }
  }
  // le numéro du flocon où est le point c, ou − 1
  function floconSous(G, c) {
    for (let r = 0; r < GI_LIGNES; r++) { const b = r * GI_LARGEUR; if (G[b + GI_NUMERO] !== VIDE && Math.hypot(G[b + GI_X] - c.x, G[b + GI_Y] - c.y) <= rayonDe(G[b + GI_TENU_RAYON])) return G[b + GI_NUMERO]; }
    return -1;
  }
  function direVide(vue, numero, la, c) {
    const G = vue.gisements;
    let donnait = 0, revenu = 0;
    for (const p of passe) { donnait = Math.max(donnait, p.debits.get(numero) ?? 0); revenu = Math.max(revenu, p.revenu); }
    const s = Math.round(Math.min(donnait, revenu - la.revenu));
    if (s < PERTE_FLOCON) return false;
    let dx = 0, dy = 0;
    if (c !== undefined && floconSous(G, c) !== numero) for (let r = 0; r < GI_LIGNES; r++) { const b = r * GI_LARGEUR; if (G[b + GI_NUMERO] === numero) { dx = G[b + GI_X] - c.x; dy = G[b + GI_Y] - c.y; } }
    modele.gain.texte = floconVideGain(numero === depart, dx, dy, s); modele.gain.t0 = vue.tic; modele.gain.flocon = true;
    annonces.push({ cle: 'gain', texte: ligneFloconVide(numero === depart, dx, dy, s) });
    return true;
  }
  // le gain baisse et le revenu n'y est pour rien : l'Entretien a monté (la moitié de la baisse au moins), et la trame dit ce que coûtent les veines et le
  // tissu (champ 29) : le plus fort des deux est nommé, s'ils expliquent à eux deux la moitié de la hausse au moins ; sinon rien (forme d'avant, vue aux
  // captures : « ton corps a grandi de 2 cellules : Entretien − 2 S », quand c'étaient ses veines)
  function direGrandi(t, la) {
    const p = passe[passe.length - 2];
    if (p === undefined || (modele.gain.texte !== '' && modele.gain.flocon)) return;   // un flocon vide, encore écrit, compte plus
    const baisse = p.surplus - la.surplus, s = Math.round(p.entretien - la.entretien), veines = la.veines - p.veines, tissu = la.tissu - p.tissu;
    if (baisse < BAISSE_GAIN || 2 * s < baisse || 2 * (veines + tissu) < s || (tissu >= veines && la.n <= p.n)) return;
    modele.gain.texte = veines > tissu ? veinesEpaissies(s) : corpsGrandi(la.n - p.n, s); modele.gain.t0 = t; modele.gain.flocon = false;
  }
  function faim(vue) {
    const T = vue.echeances, L = modele.coeurs;
    L.length = 0; faims = [];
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
      if (C[b + CO_X] >= 0 && (C[b + CO_REPU] & REPU_PROVISOIRE) !== 0) { L.push({ x: C[b + CO_X], y: C[b + CO_Y], texte: SECOND_COEUR, court: null }); continue; }
      const m = C[b + CO_X] < 0 || (C[b + CO_REPU] & 1) === 1 ? null : marcheDuCoeur(vue, r);
      if (m === null) continue;
      if (m > 0) { const affame = aFaim(C[b + CO_TRESOR], vue.bilan[BI_SURPLUS]); L.push({ x: C[b + CO_X], y: C[b + CO_Y], texte: etiquetteDepart(m, affame), court: affame ? null : departCourt(m) }); }
      // au carnet, une fois par minute au plus : la cause et le remède, ou la cause, le délai et la destination un pouls avant le pas
      if ((m === 1 || m === -1) && !(t - (silences.get('faim') ?? -Infinity) < SILENCE_FAIM)) { silences.set('faim', t); annonces.push({ cle: 'faim', texte: phraseFaim(m) }); }
    }
  }
  function sites(vue) {
    const L = modele.sites;
    L.length = 0;
    for (let r = 0; r < SG_LIGNES; r++) {
      const s = siteDe(vue, r, site);
      if (s === null || (s.etat !== ETATS_SITE.germe && s.etat !== ETATS_SITE.mur)) continue;
      const mur = s.etat === ETATS_SITE.mur;
      L.push({ x: s.x, y: s.y, mur, texte: siteMaturite(mur ? 10 : Math.min(9, s.maturite)), k: mur ? 10 : s.maturite });
    }
    // deux sites presque au même endroit : deux glyphes, une seule étiquette, celle du plus mûr
    for (const a of L) for (const b of L) if (a !== b && b.texte !== null && a.k < b.k && Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) <= SITES_JOINTS) a.texte = null;
  }
  const site = {};
  const vieillir = (liste, duree, tic) => { for (let k = liste.length - 1; k >= 0; k--) { const o = liste[k]; o.age = tic - o.t0; if (o.age > duree) liste.splice(k, 1); } };

  return {
    trame(vue) {
      annonces = [];
      if (vue.tic < dernierTic) { modele.ruptures.length = 0; modele.ondes.length = 0; modele.usees.length = 0; modele.trous.length = 0; modele.sauts.length = 0; modele.parees.length = 0; modele.marques.length = 0; modele.sorts.length = 0; modele.gain.texte = ''; passe = []; vides = []; premier = -1; depart = -1; silences.clear(); rivales.clear(); ticRupture = -Infinity; coeursAvant = []; }
      const neuve = vue.tic !== dernierTic;
      if (neuve) evenements(vue);
      finsRivales(vue, neuve);
      while (modele.sorts.length > 0 && modele.sorts[0].tEffet <= vue.tic) modele.sorts.shift();
      dernierTic = vue.tic;
      vieillir(modele.ruptures, DUREE_RUPTURE, vue.tic); vieillir(modele.ondes, DUREE_ONDE, vue.tic); vieillir(modele.usees, DUREE_USURE, vue.tic); vieillir(modele.trous, DUREE_TROU, vue.tic); vieillir(modele.sauts, DUREE_SAUT, vue.tic); vieillir(modele.parees, DUREE_PAREE, vue.tic);
      trous(vue);
      services(vue); tombes(vue); restes(vue); gain(vue, neuve); faim(vue); sites(vue);
      coeursAvant = coeursDe(vue);
    },
    annonces: () => annonces,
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
const coupent = (o, q) => Math.abs(o.x - q.x) < (o.l + q.l) / 2 - 1 && Math.abs(o.y - q.y) < (o.h + q.h) / 2 - 1;

/**
 * Le modèle `m` posé à l'écran : `{ traits: [{ x0, y0, x1, y1, etat, use, dabord }], croix: [{ x, y }], ondes: [{ x, y, r }],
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
 * (Décision 172 c) Les `nTrajet` premières des `evites` sont les segments de la flèche du cœur en marche : sans place libre, un mot couvre un flocon ou
 * une épingle avant de la couvrir.
 */
export function placerRessenti(m, camera, versEcran, { mesurer, echelle = 1, fortes = [], nFortes = fortes.length, bandeau = [], sansTombe = false, anneau = null, evites = [], nTrajet = 0, annonces = [], question = false } = {}) {
  const e = echelle > 1 ? echelle : 1, h = Math.round(18 * e), L = camera.largeurEcran, H = camera.hauteurEcran, ech = camera.echelle;
  const s = { traits: [], croix: [], ondes: [], usees: [], trous: [], sauts: [], glyphes: [], restes: [], etiquettes: [], cachees: 0 };
  const P = (x, y) => versEcran(x, y);
  const libre = o => {
    if (o.x - o.l / 2 < 0 || o.x + o.l / 2 > L || o.y - o.h / 2 < 0 || o.y + o.h / 2 > H) return false;
    for (let k = 0; k < nFortes; k++) if (coupent(o, fortes[k])) return false;
    for (const a of annonces) if (coupent(o, a)) return false;
    for (const b of bandeau) if (o.x + o.l / 2 > b.x && o.x - o.l / 2 < b.x + b.l && o.y + o.h / 2 > b.y && o.y - o.h / 2 < b.y + b.h) return false;
    for (const q of s.etiquettes) if (coupent(o, q)) return false;
    return true;
  };
  // la tête d'une épingle du joueur sous le rectangle centré o
  const surEpingle = o => m.services.some(q => { const p = P(q.x1, q.y1); return Math.abs(o.x - p.x) < o.l / 2 + (q.route ? RAYON_JALON * e : RAYON_TETE) && o.y + o.h / 2 > p.y - (q.route ? SOMMET_JALON * e : SOMMET_EPINGLE) && o.y - o.h / 2 < p.y; });
  // (S1-2c2) ce qu'une étiquette couvre, sauf ce que son point `p` désigne : l'épingle dont il est la pointe, le flocon où elle est posée
  const designe = (p, q) => Math.abs(p.x - q.x) <= q.l / 2 && Math.abs(p.y - q.y) <= q.h / 2;
  const couvre = (o, p, lieu, propre) => evites.some((q, k) => coupent(o, q) && !(propre && k >= nTrajet && (designe(p, q) || designe(lieu, q))));
  const surTrajet = o => { for (let k = 0; k < nTrajet; k++) if (coupent(o, evites[k])) return true; return false; };
  const colle = o => s.etiquettes.some(q => q.genre === 'rupture' && Math.abs(o.x - q.x) < (o.l + q.l) / 2 && Math.abs(o.y - q.y) < (o.h + q.h) / 2 + ECART_ALERTES * e);
  // `boite` : ce qu'elle désigne quand c'est plus qu'un point (un combat) ; `court` : son texte à l'étroit
  const etiquette = (genre, texte, p, r, alerte = false, tour = false, boite = null, court = null, lieu = p) => {   // `lieu` (163 c) : ce que le mot nomme
    if (!texte || p.x < 0 || p.y < 0 || p.x > L || p.y > H) return;
    const propre = genre === 'service' || genre === 'usure';
    // au rang 0, rien de couvert ; au rang 1, la flèche du cœur reste libre ; au rang 2, tout ce qui reste
    for (const rang of [0, 1, 2]) for (const t of court === null ? [texte] : [texte, court]) {
      const o = { genre, texte: t, x: 0, y: 0, l: mesurer(t), h, alerte, ax: lieu.x, ay: lieu.y };
      const haut = (boite ? p.y - boite.y0 : r) + h / 2 + ECART_TEXTE, bas = (boite ? boite.y1 - p.y : r) + h / 2 + ECART_TEXTE;
      const droite = (boite ? boite.x1 - p.x : r) + o.l / 2 + ECART_TEXTE, gauche = (boite ? p.x - boite.x0 : r) + o.l / 2 + ECART_TEXTE;
      const places = [[0, -haut], [0, bas], [droite, 0], [-gauche, 0], [0, -haut - h], [0, bas + h], [droite, -h], [-gauche, -h], [droite, h], [-gauche, h]];
      // une étiquette dont le lieu est près d'un bord glisse le long de ce bord plutôt que de se cacher
      for (const [dx, dy] of places) {
        o.x = Math.round(p.x + dx); o.y = Math.round(p.y + dy);
        if (dx === 0) o.x = Math.round(Math.min(Math.max(o.x, o.l / 2 + 2), L - o.l / 2 - 2));
        if (libre(o) && !(tour && surEpingle(o)) && (rang === 2 || (rang === 1 ? !surTrajet(o) : !couvre(o, p, lieu, propre))) && !(genre === 'faim' && colle(o))) { s.etiquettes.push(o); return; }
      }
    }
    s.cachees++;
  };
  // le mot d'une épingle, au-dessus de sa tête (154 d ; S1-2c1, une Route : au-dessus de son jalon, plus haut) ; dans l'anneau de l'Objectif, autour de lui
  const epingle = (genre, texte, o, alerte, court = null) => {
    const p = P(o.x1, o.y1);
    if (anneau !== null && Math.hypot(p.x - anneau.x, p.y - anneau.y) < anneau.r) etiquette(genre, texte, anneau, anneau.r, alerte, true, null, court, p);
    else etiquette(genre, texte, p, o.route ? SOMMET_JALON * e : Math.max(14, 8 * e), alerte, false, null, court);
  };
  for (const o of m.services) {
    if (o.route || (o.x0 === o.x1 && o.y0 === o.y1)) continue;   // une Morsure (154 e) n'a pas de trait ; une Route a son chemin (trace-ordres.js)
    const a = P(o.x0, o.y0), b = P(o.x1, o.y1);
    s.traits.push({ x0: a.x, y0: a.y, x1: b.x, y1: b.y, etat: o.etat, use: o.use !== null, dabord: o.dabord });
  }
  for (const o of m.ondes) {
    const a = P(o.x0, o.y0), b = P(o.x1, o.y1), k = Math.min(1, Math.max(0, o.age / DUREE_ONDE));
    s.ondes.push({ x: a.x + k * (b.x - a.x), y: a.y + k * (b.y - a.y), r: Math.round(8 * e) });
  }
  for (const o of m.usees) { const p = P(o.x, o.y); s.usees.push({ x: p.x, y: p.y, part: 1 - o.age / (DUREE_USURE + 1) }); }
  for (const o of m.sites) { const p = P(o.x, o.y); s.glyphes.push({ x: p.x, y: p.y, r: Math.max(Math.round(9 * e), 1.6 * ech), mur: o.mur }); }
  // l'ordre de pose est l'ordre de force : la rupture, le saut du cœur, la faim, le trou, l'annonce parée, le combat, l'usure, le reste gris, le site, le service
  for (let k = m.ruptures.length - 1; k >= 0; k--) { const o = m.ruptures[k], p = P(o.x, o.y); s.croix.push({ x: p.x, y: p.y }); etiquette('rupture', o.texte, p, 8 * e, true); }
  for (const o of m.sauts ?? []) { const a = P(o.x0, o.y0), b = P(o.x1, o.y1); s.sauts.push({ x0: a.x, y0: a.y, x1: b.x, y1: b.y }); etiquette('saut', o.texte, b, Math.max(8, ech), true); }
  for (const o of m.coeurs) etiquette('faim', o.texte, P(o.x, o.y), Math.max(8, ech), true, false, null, o.court);
  for (const o of m.trous ?? []) { const a = P(o.x0, o.y0), b = P(o.x1, o.y1); s.trous.push({ x0: a.x, y0: a.y, x1: b.x, y1: b.y }); etiquette('trou', o.texte, P(o.x, o.y), Math.max(8, ech)); }
  for (const o of m.parees ?? []) etiquette('paree', o.texte, P(o.x, o.y), Math.max(8, ech));
  let ditReste = false;   // (172 c, point 5) un combat posé qui dit « contre un reste d'Azur » : le reste ne se nomme pas une seconde fois
  if (!sansTombe) for (const o of m.tombes) {
    const n = s.etiquettes.length, p = P(o.x, o.y), a = P(o.x0 ?? o.x, o.y0 ?? o.y), b = P(o.x1 ?? o.x, o.y1 ?? o.y), d = Math.max(4, ech / 2);
    etiquette('tombe', o.texte, p, d, o.soi, false, { x0: a.x - d, y0: a.y - d, x1: b.x + d, y1: b.y + d }, o.court ?? null);
    ditReste = ditReste || (o.reste === true && s.etiquettes.length > n);
  }
  for (const o of m.services) if (o.use !== null) epingle('usure', o.use, o, true, o.useCourt ?? null);
  // (vu aux captures) son anneau gris montre lequel, même quand le mot n'a pas de place ou que le combat le dit
  for (const o of m.restes ?? []) { const p = P(o.x, o.y); s.restes.push({ x: p.x, y: p.y, r: Math.max(Math.round(9 * e), 1.6 * ech) }); }
  if (!ditReste) for (const o of m.restes ?? []) etiquette('reste', o.texte, P(o.x, o.y), Math.max(8, ech), false, false, null, o.court);
  for (let k = 0; k < m.sites.length; k++) etiquette('site', m.sites[k].texte, s.glyphes[k], s.glyphes[k].r);
  for (const o of m.services) { const t = question ? o.nu ?? o.texte : o.texte; if (t) epingle('service', t, o, false); }
  return s;
}

const COULEURS = Object.freeze({
  plein: '#ffe08a', attente: '#c2c8bd', dabord: '#ffd27a', use: '#ff9d3c', rupture: '#ff8a70', onde: '#fff3b0', site: '#a5e88f', reste: '#d3cfe6',
  fond: 'rgba(6, 10, 4, 0.88)', fondAlerte: 'rgba(48, 16, 8, 0.94)', texte: '#f2f7ea', texteAlerte: '#ffd9c8', noir: 'rgba(0, 0, 0, 0.75)',
});
const PLEIN = [], ATTENTE = [3, 7], SITE = [4, 4], TROU = [2, 5], SAUT = [10, 6], RESTE = [5, 4];

/** Trace la pose `s` (placerRessenti) sur `ctx`, police et alignement déjà réglés. */
export function tracerRessenti(ctx, s, e = 1) {
  const trait = (o, couleur, epaisseur, tirets) => { ctx.strokeStyle = couleur; ctx.lineWidth = epaisseur; ctx.setLineDash(tirets); ctx.beginPath(); ctx.moveTo(o.x0, o.y0); ctx.lineTo(o.x1, o.y1); ctx.stroke(); };
  for (const o of s.traits) {
    if (o.use) trait(o, COULEURS.use, 6 * e, PLEIN);   // le liseré de l'épingle qui s'use
    else trait(o, COULEURS.noir, 4 * e, PLEIN);
    if (o.use) trait(o, COULEURS.noir, 3.5 * e, PLEIN);
    trait(o, o.etat === 'plein' ? COULEURS.plein : COULEURS.attente, 2 * e, o.etat === 'plein' ? PLEIN : ATTENTE);
    if (o.dabord) {   // un chevron doré au milieu du trait, vers l'épingle
      const x = (o.x0 + o.x1) / 2, y = (o.y0 + o.y1) / 2, a = Math.atan2(o.y1 - o.y0, o.x1 - o.x0), r = 8 * e;
      ctx.setLineDash(PLEIN); ctx.strokeStyle = COULEURS.dabord; ctx.lineWidth = 3 * e; ctx.beginPath();
      ctx.moveTo(x - r * Math.cos(a - 0.7), y - r * Math.sin(a - 0.7)); ctx.lineTo(x, y); ctx.lineTo(x - r * Math.cos(a + 0.7), y - r * Math.sin(a + 0.7)); ctx.stroke();
    }
  }
  // (décision 155 f) le trou devant un bras arrivé : un pointillé doré de bord à bord
  for (const o of s.trous) { trait(o, COULEURS.noir, 5 * e, TROU); trait(o, COULEURS.plein, 3 * e, TROU); }
  // (décision 156 a) le cœur passé sur le plus gros morceau : un trait de son ancienne place à la neuve, et sa flèche
  for (const o of s.sauts ?? []) {
    const a = Math.atan2(o.y1 - o.y0, o.x1 - o.x0), r = 12 * e, aile = d => ({ x0: o.x1 - r * Math.cos(a + d), y0: o.y1 - r * Math.sin(a + d), x1: o.x1, y1: o.y1 });
    for (const [c, l] of [[COULEURS.noir, 5], [COULEURS.rupture, 3]]) { trait(o, c, l * e, SAUT); trait(aile(0.5), c, l * e, PLEIN); trait(aile(-0.5), c, l * e, PLEIN); }
  }
  ctx.setLineDash(PLEIN);
  for (const o of s.ondes) {
    ctx.strokeStyle = COULEURS.onde; ctx.lineWidth = 3 * e;
    ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, 2 * Math.PI); ctx.stroke();
    ctx.beginPath(); ctx.arc(o.x, o.y, o.r / 2, 0, 2 * Math.PI); ctx.stroke();
  }
  for (const o of s.glyphes) {
    ctx.setLineDash(o.mur ? PLEIN : SITE); ctx.strokeStyle = COULEURS.site; ctx.lineWidth = (o.mur ? 3 : 2) * e;
    ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, 2 * Math.PI); ctx.stroke();
  }
  for (const o of s.restes ?? []) for (const [c, l] of [[COULEURS.noir, 5], [COULEURS.reste, 2.5]]) {
    ctx.setLineDash(c === COULEURS.noir ? PLEIN : RESTE); ctx.strokeStyle = c; ctx.lineWidth = l * e; ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, 2 * Math.PI); ctx.stroke();
  }
  ctx.setLineDash(PLEIN);
  for (const o of s.usees) { ctx.strokeStyle = COULEURS.use; ctx.lineWidth = 2 * e; ctx.globalAlpha = Math.max(0.1, o.part); ctx.beginPath(); ctx.arc(o.x, o.y, 8 * e * (2 - o.part), 0, 2 * Math.PI); ctx.stroke(); ctx.globalAlpha = 1; }
  for (const o of s.croix) {
    const r = 7 * e;
    for (const [c, l] of [[COULEURS.noir, 6], [COULEURS.rupture, 3]]) {
      ctx.strokeStyle = c; ctx.lineWidth = l * e; ctx.beginPath();
      ctx.moveTo(o.x - r, o.y - r); ctx.lineTo(o.x + r, o.y + r); ctx.moveTo(o.x + r, o.y - r); ctx.lineTo(o.x - r, o.y + r); ctx.stroke();
    }
  }
  for (const o of s.etiquettes) {
    ctx.fillStyle = o.alerte ? COULEURS.fondAlerte : COULEURS.fond; ctx.fillRect(o.x - o.l / 2, o.y - o.h / 2, o.l, o.h);
    ctx.fillStyle = o.alerte ? COULEURS.texteAlerte : COULEURS.texte; ctx.fillText(insecable(o.texte), o.x, o.y);
  }
}
export { COULEURS as COULEURS_RESSENTI };
