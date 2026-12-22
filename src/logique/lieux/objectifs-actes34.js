// PLASMODE v2 — les objectifs neufs des actes III et IV (cahier du J4, § 4.3) ; lot L11, tâche 2 : le type 20 `revele`
// du Noir. Les autres types (21 à 28) viennent avec leurs lieux (L12 à L17).
//
// Appelé par objectifs.js (declarerObjectif, preparerObjectif, evaluerObjectif, avancementDe, estimerAvancement) par un
// renvoi d'une ligne chacun, comme objectifs-acte2.js ; vérifié par charger-actes34.js (verifierObjectifActes34). Toutes
// les mesures se font à l'évaluation (tic ≡ 0 mod 10), sur le corps compté de objectifs-acte2.js (marquerCorps). Aucune
// ne nomme une notion (J4-44).
//
// `revele` : { gisements: [numéros du lieu], n, calcites: [numéros du lieu], dCalibre }. Vrai quand au moins n gisements
// de la liste sont révélés à l'organisme 1 (gisementsReveles, sol.js : une révélation ne s'oublie pas) et que chaque
// calcite est tenue (règle de tenuVivant : 8 cellules du corps compté sur le gisement, gisement non vide) et atteinte par
// un chemin du corps compté depuis un cœur dont chaque arête a D ≥ dCalibre (lecture de ce lot, au directeur : une cellule
// de la calcite atteinte suffit, comme polesTenus de l'acte II) ; tenu 60 tics (la suite des évaluations tenues, `suite`
// de objectifs-acte2.js). Défaites : celles du lieu (finDatee, plusDeCoeur, plusDeCellule), aucune propre au type.
// Avancement (Choix de ce lot, au directeur) : 0,45·min(1, vus/n) + 0,45·reliées/nc + 0,1·min(1, tenus/60) (nc = 0 : le
// deuxième terme vaut 0,45), en millièmes, 999 au plus avant la victoire.
import { marquerCorps, travail } from './objectifs-acte2.js';

/** Les types des actes III et IV qui ont leur règle, et leurs champs copiés du lieu par declarerActes34. */
export const TYPES_ACTES_34 = Object.freeze({ revele: ['n', 'dCalibre'] });
/** La tenue de `revele`, en tics (§ 4.3). */
export const TENUE_REVELE = 60;
const MAX_AV = 0.999, TENU_MIN = 8;

export const estActes34 = type => Object.prototype.hasOwnProperty.call(TYPES_ACTES_34, type);

/** L'objectif déclaré d'un type des actes III et IV, copié des données. */
export function declarerActes34(o) {
  const r = { type: o.type, exclus: [] };
  for (const c of TYPES_ACTES_34[o.type]) r[c] = o[c];
  r.gisements = o.gisements.slice(); r.calcites = o.calcites.slice();
  return r;
}

/** À l'entrée du lieu : la suite tenue à 0 (tenus, debut), les comptes de la ligne d'objectif à 0 (vus, reliees). */
export function preparerActes34(monde, L) {
  const E = L.etatObjectif;
  E.tenus = 0; E.debut = -1; E.vus = 0; E.reliees = 0;
}

/**
 * Les mesures de `revele` pour l'organisme `o` : { vus, n, reliees, nc } — vus, les gisements de la liste révélés à o ;
 * reliees, les calcites tenues et atteintes au calibre. Ne change rien au monde (les tableaux de travail seulement).
 */
export function mesuresRevele(monde, ob, o = 1) {
  const org = monde.organismes[o], R = monde.etat.gisementsReveles, bit = 1 << (o - 1);
  let vus = 0;
  for (const g of ob.gisements) if (((R[g + 1] ?? 0) & bit) !== 0) vus++;
  let reliees = 0;
  if (org && org.n > 0 && ob.calcites.length > 0) {
    marquerCorps(monde, org);
    const X = travail(monde), G = monde.etat.gisements, cG = X.compteG;
    let ok = 0;   // les calcites tenues (8 cellules du corps compté, gisement non vide), un bit par rang de la liste
    for (let a = 0; a < ob.calcites.length; a++) { const g = ob.calcites[a] + 1; if (cG[g] >= TENU_MIN && !G[g].epuise && G[g].reste > 0) ok |= 1 << a; }
    if (ok !== 0) {
      marquerCorps(monde, org, ob.dCalibre);
      const file = X.file, gis = monde.gisement;
      let atteint = 0;
      for (let i = 0; i < X.n; i++) { const g = gis[file[i]] - 1; const a = ob.calcites.indexOf(g); if (a >= 0) atteint |= 1 << a; }
      for (let a = 0; a < ob.calcites.length; a++) if ((ok & atteint & (1 << a)) !== 0) reliees++;
    }
  }
  return { vus, n: ob.n, reliees, nc: ob.calcites.length };
}

// le compteur de suite : tenus = tic − premier tic tenu de la suite ; 0 dès qu'une évaluation manque (objectifs-acte2.js)
function suite(E, tient, tic) {
  if (tient) { if (E.debut < 0) E.debut = tic; E.tenus = tic - E.debut; }
  else { E.debut = -1; E.tenus = 0; }
}

const avancementMesures = (m, tenus) => 0.45 * Math.min(1, m.vus / m.n) + (m.nc > 0 ? 0.45 * m.reliees / m.nc : 0.45) + 0.1 * Math.min(1, tenus / TENUE_REVELE);

/**
 * L'évaluation (tic ≡ 0) d'un objectif des actes III et IV : range le progrès (millièmes, 999 au plus avant la victoire)
 * et les comptes de la ligne dans L.etatObjectif ; rend 1 (victoire) ou 0.
 */
export function evaluerActes34(monde, L, org) {
  const o = L.objectif, E = L.etatObjectif, tic = monde.tic;
  let issue = 0;
  const m = mesuresRevele(monde, o, org.id);
  suite(E, m.vus >= m.n && m.reliees === m.nc, tic);
  E.vus = m.vus; E.reliees = m.reliees;
  if (E.tenus >= TENUE_REVELE) issue = 1;
  const progres = issue === 1 ? 1000 : Math.min(999, Math.max(0, Math.floor(1000 * avancementMesures(m, E.tenus))));
  if (E.progres !== progres || E.depuis < 0) E.depuis = tic;
  E.progres = progres; E.compte++;
  return issue;
}

/** L'avancement de goal() (dans [0 ; 0,999] avant l'issue) : le progrès de la dernière évaluation, en millièmes. */
export function avancementActes34(monde, L, ob) {
  if (L === null || ob !== L.objectif) return 0;
  return Math.min(MAX_AV, L.etatObjectif.progres / 1000);
}

/** L'avancement estimé pour l'expert : celui de la dernière évaluation (aucune commande n'a encore d'estimation). */
export function estimerActes34(monde, L, ob) { return avancementActes34(monde, L, ob); }

/**
 * La ligne d'objectif chiffrée de goal() (§ 4.3) pour l'organisme o, mesurée maintenant : « Gisements vus 4 / 6 ·
 * calcites reliées 1 / 2 ». Lue par l'écran (partie 5) ; null sans objectif des actes III et IV.
 */
export function ligneObjectifActes34(monde, o = 1) {
  const L = monde.etat.lieu ?? null, ob = L !== null ? L.objectif : null;
  if (ob === null || !estActes34(ob.type)) return null;
  const m = mesuresRevele(monde, ob, o);
  return `Gisements vus ${m.vus} / ${m.n} · calcites reliées ${m.reliees} / ${m.nc}`;
}

/**
 * (Lot L11, tâche 5 ; Choix de ce lot, au directeur : le cahier, § 3.3, prévoyait un champ 73 lieuJ4) Les 8 colonnes du
 * champ 44 (objectifActe) pour un objectif des actes III et IV, écrites après colonnesObjectifActe (qui les laisse à 0
 * hors des types 7 à 12) : type (`code`, 20 pour `revele`), millièmes, tenus (tics de la suite tenue), n, gisements de la
 * liste révélés (OA_VUS), calcites reliées (OA_RELIEES), 100 × taille de la liste + nombre de calcites (OA_LISTE), tic de
 * fin. Les comptes sont ceux de la dernière évaluation (L.etatObjectif, tic ≡ 0 mod 10). Rien sinon. Sans allocation.
 */
export function colonnesObjectifActes34(L, code, sortie, o0) {
  if (L === null || L === undefined || L.objectif === null || L.objectif === undefined || !estActes34(L.objectif.type)) return;
  const o = L.objectif, E = L.etatObjectif;
  sortie[o0] = code; sortie[o0 + 1] = E.progres; sortie[o0 + 2] = E.tenus; sortie[o0 + 3] = o.n; sortie[o0 + 4] = E.vus;
  sortie[o0 + 5] = E.reliees; sortie[o0 + 6] = 100 * o.gisements.length + o.calcites.length; sortie[o0 + 7] = L.fin;
}
