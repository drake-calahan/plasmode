// PLASMODE v2 — `npm run verifier-ecran` (cahier du jalon 3, partie 5 § 10.D, J3-100 ; décision 46 du cahier : hors de
// `npm test`, lancé à la tâche 4 de chaque lot de lieu et en Z1). La chaîne de l'automate à l'écran à l'acte II : pour
// chaque lieu de l'acte II livré, graine 1, la politique écran du lieu joue la partie par observer(), les gestes bruités
// de ± 12 px et controle.js (src/interface/automates/ecran.js, option parGestes), au téléphone cible (823 × 707). Les
// seuils du § 10.D, par lieu : chaque commande soumise vient d'une suite de gestes passée par controle.js (aucune
// commande directe, et autant de commandes soumises que jouées, type par type) ; aucun refus « notion fermée » ; la partie
// de la graine 1 se gagne ; et, sur l'ensemble des lieux, chaque commande de l'acte II paraît au moins une fois là où sa
// notion est ouverte. (Lot L2-5, décision 118 a) Dans un lieu, une commande ne compte que si sa notion est ouverte ET si le
// Scripté du lieu la porte (COMMANDES_SCRIPTE_ACTE2 de politiques-ecran.js : une étape ou une option qui l'émet) ; les
// commandes ouvertes et non portées sont dites, et la couverture de toutes se juge sur les six lieux, en Z1.
//
// Lot I2b : aucun lieu de l'acte II n'est livré (données des lots L2 à L7) et aucune politique écran de lieu n'est écrite
// (lots L, tâche 4). `verifierLieux` (le cœur de l'outil, exporté et éprouvé par tests/verifier-ecran.test.mjs) parcourt
// les lieux de l'acte II : un lieu non livré est dit « pas encore livré » ; un lieu livré sans politique écran est un
// manquement (« politique écran absente ») ; un lieu livré avec sa politique (POLITIQUES_ECRAN_ACTE2[nom], une fabrique
// `({ graine, lieu }) => decider`) est joué à la graine 1 par partieEcranActe2, et les seuils du § 10.D s'y appliquent.
// Le couloir des essais de sortie, avec la politique écran de la sortie (tools/couloir-ecran.mjs, données de l'outil),
// ne se joue qu'à la place d'aucun lieu livré (corrections après la contre-épreuve, D1 : la boucle d'avant ne jouait
// jamais un lieu livré). Les commandes de l'acte II dont les gestes manquent (vouer, fermer, ouvrir, Troc, Accepter,
// Tribut, Pacte, Fusionner, ambition, Passer) attendent leurs écrans (lots I3, I4) : leur absence est dite, non comptée
// en échec, tant qu'aucun lieu n'ouvre leur notion.
//
// Usage : node tools/verifier-ecran.mjs [--graine g] [--duree t] [--json]
//   (défaut : graine 1, la durée du lieu + 60 tics ; code 0 si tous les seuils tiennent, 1 sinon)
// (Sprint S1, lot S1-1d, S1-05) node tools/verifier-ecran.mjs --fenetre [--graine g] [--lieux a,b] [--captures dossier] [--json] : les
//   six lieux dans Chromium sans tête, trois tailles, les instants du banc (panneau Pouls ouvert compris) ; code 0 si tout bouton visible est dans la fenêtre, texte compris, et
//   si aucune place du HUD n'en coupe une autre
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { performance } from 'node:perf_hooks';
import { creerPartie, avancerPartie, prendreTrame, rendreTrame, soumettreJoueur, etatPartie, choisirCarte, mondeDe, journal, evenements } from '../src/jeu/partie.js';
import { disposition } from '../src/interface/hud.js';
import { goal } from '../src/logique/lieux/objectifs.js';
import { creerLecteur, EVENEMENTS, RAISONS, EV_LARGEUR, EV_LIGNES } from '../src/interface/lecteur-trame.js';
import { creerControle } from '../src/interface/controle.js';
import { creerCamera, redimensionner, poserBoite } from '../src/interface/camera.js';
import { instantsFenetre } from './banc/fenetre-s1.mjs';
import { creerAutomateEcran } from '../src/interface/automates/ecran.js';
import { creerPolitiqueEcran, COMMANDES_SCRIPTE_ACTE2 } from '../src/interface/automates/politiques-ecran.js';
import { LIEUX_ACTE_II } from '../src/jeu/campagne.js';
import { lieuLivre, lireLieuActe2, LOT_DU_LIEU } from './arene-acte2.mjs';
import { lieuCouloir, creerPolitiqueCouloir } from './couloir-ecran.mjs';

/**
 * Les commandes de l'acte II que J3-100 veut voir paraître (§ 10.D), par libellé, avec la notion qui les ouvre :
 * celles du § 5.3 (retenue, vouer → citerne, fermer et ouvrir → sphincter, deplacerCoeur, accepter → troc, ambition,
 * une aide) ; Troc, Pacte, Tribut et Fusionner : les noms des données des lieux (partie 4 § 3.2, Mer de sel : notions
 * `troc` et `pacte`, aide `tribut` ; § 3.4, Trois cœurs : aide `fusionner`). Passer (`pioche { passer: true }`) n'a pas
 * de notion au cahier (la pioche n'en est pas une) : null, « notion non décidée », non comptée (au directeur).
 * (Avant la contre-épreuve, m3 : `passer: 'troc'`, et les libellés comptés par le type de la commande.)
 */
export const COMMANDES_ACTE2 = Object.freeze({ retenue: 'retenue', vouer: 'citerne', fermer: 'sphincter', ouvrir: 'sphincter', deplacerCoeur: 'deplacerCoeur',
  troc: 'troc', accepter: 'troc', tribut: 'tribut', pacte: 'pacte', fusionner: 'fusionner', ambition: 'ambition', passer: null });
// les actes de traiter qui sont des commandes de l'acte II (partie 2 : traiter { acte: 'troc' | 'tribut' | 'pacte' | 'fusionner' })
const ACTES_ACTE2 = Object.freeze(['troc', 'tribut', 'pacte', 'fusionner']);

/**
 * Le libellé de COMMANDES_ACTE2 de la commande soumise `c`, ou null si elle n'en est pas une : `traiter { acte }` se lit
 * par son acte, `pioche { passer: true }` est Passer, les autres par leur type.
 */
export function libelleCommande(c) {
  if (c.type === 'traiter') return ACTES_ACTE2.includes(c.acte) ? c.acte : null;
  if (c.type === 'pioche') return c.passer === true ? 'passer' : null;
  return Object.hasOwn(COMMANDES_ACTE2, c.type) ? c.type : null;
}

/**
 * Compte dans `refus` ({ notion, autres }) les refus des événements de la vue `vue` (champ des événements, EVENEMENTS.refus :
 * a1 la commande, a2 la raison) : la raison « notion fermée » à part (le seuil « aucun refus notion fermée » du § 10.D).
 */
export function compterRefus(vue, refus) {
  const E = vue.evenements;
  for (let r = 0; r < EV_LIGNES; r++) {
    const b = r * EV_LARGEUR;
    if (E[b] !== EVENEMENTS.refus) continue;
    if (E[b + 2] === RAISONS.notionFermee) refus.notion++; else refus.autres++;
  }
  return refus;
}

/**
 * (Lot L2-5, décision 118 a) Les libellés de COMMANDES_ACTE2 que portent les types de commande `types` (ceux qu'émet le
 * Scripté d'un lieu, COMMANDES_SCRIPTE_ACTE2), dans l'ordre de COMMANDES_ACTE2. `traiter` et `pioche` ne portent aucun
 * libellé par leur seul type (leur acte, leur `passer`) : un Scripté qui en émet dira lesquels à son lot.
 */
export function libellesPortes(types) {
  const t = Array.isArray(types) ? types : [];
  return Object.keys(COMMANDES_ACTE2).filter(l => t.includes(l));
}

/**
 * Les politiques écran des lieux de l'acte II (lots L, tâche 4), fabriques `({ graine, lieu }) => decider(o, sortie)`
 * (décision 96 i) : Le dédale (lot L2, tâche 4), la politique de son Scripté sur la vue observée (creerPolitiqueEcran,
 * politiques-ecran.js ; options par défaut, décision 115 a). Forme d'avant (lot I2b) : aucune. (Lot L3, tâche 4) Carmin, la
 * politique de son Scripté sur la vue observée (options par défaut) ; Carmin n'est pas livré (lot-l3-3.md) : l'outil ne le
 * joue pas tant que sa ligne manque au tableau « Livraisons ».
 */
export const POLITIQUES_ECRAN_ACTE2 = Object.freeze({
  dedale: () => { const p = creerPolitiqueEcran('dedale'); return (o, sortie) => p.decider(o, sortie); },
  carmin: () => { const p = creerPolitiqueEcran('carmin'); return (o, sortie) => p.decider(o, sortie); },
});

/**
 * Une partie de l'acte II jouée par l'automate à l'écran : `source` (données de lieu), `graine`, `decider(o, sortie)` (la
 * politique sur observer()), `duree` (tics ; la fin du lieu + 60 par défaut). La caméra de la page au téléphone cible
 * (823 × 707, disposition du J2), le contrôle avec les notions et les aides du lieu, l'automate par gestes (parGestes).
 * (Sprint S1, lot S1-1a) `suivre(P, evenements)` : appelé après chaque tic, pour une sonde (tools/sondes/usure-s1.mjs).
 * (Lot T3-1) `suivreTrame(vue)` : appelé à chaque trame lue, pour une sonde qui lit l'écran (tools/sondes/bras-t31.mjs).
 * Rend { gagne, ticGagne, issue, avancement, soumises, commandes (par libellé, libelleCommande), jouees, decidees, manques, manquesTypes (lot L3,
 * tâche 4 : les manquées par type), directes, refus, pasCoeur, notions, temps } ; `directes` : les commandes du journal de la partie que le contrôle n'a pas soumises (0 attendu).
 */
export function partieEcranActe2({ source, graine = 1, decider, duree = null, largeur = 823, hauteur = 707, bruit = 12, suivre = null, suivreTrame = null }) {
  const t0 = performance.now(), lieu = structuredClone(source), P = creerPartie(lieu, { graine }), lecteur = creerLecteur();
  const notions = [...(lieu.notions ?? []), ...(lieu.aides ?? [])];
  const camera = creerCamera({ largeur: lieu.largeur, hauteur: lieu.hauteur, j2: true }), boite = lieu.murs.boiteRonde;
  redimensionner(camera, largeur, hauteur, disposition(largeur, hauteur, { j2: true }).marges); poserBoite(camera, { cx: boite.cx, cy: boite.cy, rayon: boite.rayon });
  const soumises = {}, commandes = {}, refus = { notion: 0, autres: 0 };
  let parControle = 0, ticGagne = null, pasCoeur = 0, pioche = null;
  const soumettre = c => {
    soumises[c.type] = (soumises[c.type] ?? 0) + 1; parControle++;
    const l = libelleCommande(c);
    if (l !== null) commandes[l] = (commandes[l] ?? 0) + 1;
    if (c.type === 'pioche') { pioche = c.carte; choisirCarte(P, { carte: c.carte }); } else soumettreJoueur(P, c);
  };
  const controle = creerControle({ camera, soumettre, notions, actes: lieu.actes ?? [] });
  const automate = creerAutomateEcran({ controle, camera, graine, bruit, notions, decider, parGestes: true });
  const fin = duree ?? (lieu.fin ?? 0) + 60;
  evenements(P);
  for (let tic = 0; tic < fin; tic++) {
    const e = etatPartie(P);
    if (e.etat !== 'enCours' && !e.pioche) break;
    avancerPartie(P, 1);
    const publies = evenements(P);
    for (const ev of publies) {
      if (ev.type === 'lieuGagne' && ticGagne === null) ticGagne = ev.tic;
      if (ev.type === 'coeurDeplace' && ev.org === 1 && ev.cause === 'commande') pasCoeur++;
    }
    if (suivre !== null) suivre(P, publies);
    for (let pris = prendreTrame(P); pris; pris = prendreTrame(P)) {
      const vue = lecteur.lire(pris.buffer);
      compterRefus(vue, refus);
      controle.trame(vue); automate.trame(vue); if (suivreTrame !== null) suivreTrame(vue);
      rendreTrame(P, pris.buffer);
    }
    if (etatPartie(P).pioche && pioche !== null) break;
  }
  const issue = etatPartie(P), b = automate.bilan(), g = goal(mondeDe(P), 1);
  return { lieu: lieu.nom, graine, duree: fin, gagne: issue.etat === 'gagne' || ticGagne !== null, ticGagne,
    issue: { etat: issue.etat, cause: issue.cause ?? null, tic: issue.tic ?? null }, avancement: g.avancement ?? null,
    soumises, commandes, jouees: b.jouees, decidees: b.decidees, manques: b.manques.length, manquesTypes: compterTypes(b.manques), directes: journal(P).length - parControle,
    refus, pasCoeur, notions, temps: Math.round(performance.now() - t0) };
}

// (lot L3, tâche 4) les décisions manquées comptées par type de commande ({ remplacer: 5, … })
const compterTypes = manques => { const n = {}; for (const m of manques) n[m.type] = (n[m.type] ?? 0) + 1; return n; };

/** Les seuils du § 10.D sur une partie : la liste des manquements (vide si tout tient). */
export function seuilsPartie(r) {
  const m = [];
  if (r.directes !== 0) m.push(`${r.directes} commande(s) directe(s)`);
  for (const t of new Set([...Object.keys(r.soumises), ...Object.keys(r.jouees)])) {
    if ((r.soumises[t] ?? 0) !== (r.jouees[t] ?? 0)) m.push(`${t} : ${r.soumises[t] ?? 0} soumise(s), ${r.jouees[t] ?? 0} jouée(s) par gestes`);
  }
  if (r.refus.notion !== 0) m.push(`${r.refus.notion} refus « notion fermée »`);
  if (!r.gagne) m.push(`partie non gagnée (${r.issue.etat}${r.issue.cause ? `, ${r.issue.cause}` : ''}, avancement ${r.avancement})`);
  return m;
}

/**
 * Les commandes de l'acte II attendues sur les parties jouées et jamais soumises (le seuil « chaque commande paraît ») :
 * chaque partie porte `notions` et `commandes` (les soumises par libellé, libelleCommande) ; une commande sans notion
 * décidée (Passer) n'est pas jugée. (Lot L2-5, décision 118 a) Dans une partie qui porte `portees` (les libellés que le
 * Scripté de son lieu émet, libellesPortes), une commande n'est attendue que si sa notion y est ouverte ET si elle est
 * portée ; une partie sans `portees` (le couloir des aides) garde la règle d'avant (toute notion ouverte). En Z1 (`z1` :
 * les six lieux joués), la couverture de toutes les commandes : attendue dès que sa notion est ouverte quelque part,
 * portée ou non. Une commande attendue est absente si elle n'est soumise dans aucune partie.
 * (Forme d'avant : `commandesAbsentes(parties)`, la règle d'avant pour toute partie.)
 */
export function commandesAbsentes(parties, { z1 = false } = {}) {
  const absentes = [];
  for (const [libelle, notion] of Object.entries(COMMANDES_ACTE2)) {
    if (notion === null) continue;
    const attendue = parties.some(r => r.notions.includes(notion) && (z1 || !Array.isArray(r.portees) || r.portees.includes(libelle)));
    if (attendue && !parties.some(r => (r.commandes?.[libelle] ?? 0) > 0)) absentes.push(libelle);
  }
  return absentes;
}

/**
 * (Lot L2-5, décision 118 a) Les commandes de l'acte II ouvertes dans une partie d'un lieu dont le Scripté ne les porte
 * pas : non comptées au lieu, elles se jugent en Z1, sur les six lieux.
 */
export function commandesNonPortees(parties) {
  return Object.keys(COMMANDES_ACTE2).filter(l => COMMANDES_ACTE2[l] !== null
    && parties.some(r => Array.isArray(r.portees) && r.notions.includes(COMMANDES_ACTE2[l]) && !r.portees.includes(l)));
}

/**
 * Le cœur de `npm run verifier-ecran` : pour chaque lieu de `lieux` (LIEUX_ACTE_II), dans l'ordre :
 * - non livré (`livre(nom)` faux ; par défaut lieuLivre : données chargeables et ligne au tableau « Livraisons » du
 *   registre des recalages, choix du lot L2) : une ligne « pas encore livré », avec son lot ;
 * - livré sans politique (`politiques[nom]` absente) : un manquement « politique écran absente » ;
 * - livré avec sa politique : `charger(nom)` donne ses données, `politiques[nom]({ graine, lieu: nom })` sa politique,
 *   partieEcranActe2 joue la partie de la graine `graine`, et chaque manquement de seuilsPartie est compté au lieu.
 * Si aucun lieu n'est livré, `substitut` ({ nom, source(), politique() }, le couloir des aides) est joué à leur place.
 * Puis le seuil « chaque commande paraît » sur l'ensemble des parties jouées (commandesAbsentes ; `portees` : les types émis
 * par le Scripté de chaque lieu, COMMANDES_SCRIPTE_ACTE2). Rend { parties, manquements, lignes, sansNotion, nonDecidees,
 * nonPortees, z1 } (les commandes sans notion ouverte, celles sans notion décidée, celles ouvertes et non portées par le
 * Scripté de leur lieu, jugées en Z1 ; z1 : les six lieux joués) ;
 * chaque partie porte `nom` (le lieu, ou celui du substitut) et `substitut` (vrai pour le couloir).
 */
export function verifierLieux({ lieux = LIEUX_ACTE_II, livre = lieuLivre, charger = lireLieuActe2, politiques = POLITIQUES_ECRAN_ACTE2,
  portees = COMMANDES_SCRIPTE_ACTE2, graine = 1, duree = null, substitut = null } = {}) {
  const parties = [], manquements = [], lignes = [];
  let livres = 0;
  for (const nom of lieux) {
    if (!livre(nom)) { lignes.push({ lieu: nom, livre: false, lot: LOT_DU_LIEU[nom] ?? null }); continue; }
    livres++;
    if (typeof politiques[nom] !== 'function') {
      manquements.push(`${nom} : politique écran absente (lot ${LOT_DU_LIEU[nom]}, tâche 4)`);
      lignes.push({ lieu: nom, livre: true, politique: false });
      continue;
    }
    const r = { ...partieEcranActe2({ source: charger(nom), graine, decider: politiques[nom]({ graine, lieu: nom }), duree }), nom, substitut: false,
      portees: libellesPortes(portees[nom]) };
    parties.push(r);
    const m = seuilsPartie(r);
    for (const x of m) manquements.push(`${nom} : ${x}`);
    lignes.push({ lieu: nom, livre: true, politique: true, partie: r, manquements: m });
  }
  if (livres === 0 && substitut !== null) {
    const r = { ...partieEcranActe2({ source: substitut.source(), graine, decider: substitut.politique(), duree }), nom: substitut.nom, substitut: true };
    parties.push(r);
    const m = seuilsPartie(r);
    for (const x of m) manquements.push(`${substitut.nom} : ${x}`);
    lignes.push({ lieu: substitut.nom, substitut: true, partie: r, manquements: m });
  }
  // (lot L2-5, décision 118 a) Z1 : les six lieux de l'acte II joués ; la couverture de toutes les commandes s'y juge
  const z1 = LIEUX_ACTE_II.every(n => parties.some(r => r.nom === n && !r.substitut));
  for (const t of commandesAbsentes(parties, { z1 })) manquements.push(z1 ? `commande ${t} jamais soumise sur les six lieux (Z1)` : `commande ${t} ouverte et jamais soumise`);
  const nonDecidees = Object.keys(COMMANDES_ACTE2).filter(t => COMMANDES_ACTE2[t] === null);
  const sansNotion = Object.keys(COMMANDES_ACTE2).filter(t => COMMANDES_ACTE2[t] !== null && !parties.some(r => r.notions.includes(COMMANDES_ACTE2[t])));
  return { parties, manquements, lignes, sansNotion, nonDecidees, nonPortees: z1 ? [] : commandesNonPortees(parties), z1 };
}

// ---------------------------------------------------------------- (sprint S1, lot S1-1d, critère S1-05) la fenêtre

/**
 * La requête du banc de la fenêtre. « temps=tics » (page.js, creerTempsAffiche ; corrections de S1-1f, m6) : une bulle ou une
 * ligne y dure ses secondes de jeu, non celles du rendu, et le relevé est le même sur une machine lente.
 */
export const requeteFenetre = (lieu, graine = 1) => `mute&touch&banc&campagne=1&lieu=${lieu}&graine=${graine}&vitesse=0&temps=tics&dpr=0.4&automate=scripte`;

/** Le banc de la fenêtre (tools/banc/fenetre-s1.mjs) joué à un lieu, dans Chromium sans tête : ses relevés. */
async function releverFenetre(lieu, { graine = 1, captures = '' } = {}) {
  const sortie = path.join(tmpdir(), `fenetre-s1-${process.pid}-${lieu}.json`), ici = path.dirname(fileURLToPath(import.meta.url));
  const code = await new Promise(ok => spawn(process.execPath, [path.join(ici, 'conteneur.mjs'), path.join(ici, 'banc', 'fenetre-s1.mjs'), '--largeur', '1400', '--hauteur', '966', '--attente', '3000',
    '--requete', requeteFenetre(lieu, graine)], { stdio: ['ignore', 'ignore', 'inherit'],
    env: { ...process.env, LIEU: lieu, SORTIE: sortie, CAPTURES: captures } }).on('exit', ok));
  try { return JSON.parse(readFileSync(sortie, 'utf8')); } catch { throw new Error(`${lieu} : le banc n'a rien relevé (code ${code})`); }
}

/**
 * S1-05 : à chaque lieu, aux trois tailles (1400 × 966, 823 × 707, 369 × 905) et à ses instants (instantsFenetre : début, milieu,
 * feuille ouverte, et le panneau Pouls ouvert, un cran choisi, un cran refusé ; et chaque bulle à sa venue, sur ce panneau), tout bouton visible a sa boîte dans la fenêtre et son
 * texte dans sa boîte, et aucune place du HUD n'en coupe une autre. `relever(lieu)` rend
 * les relevés du banc. Rend { releves, boutons, coupes, manquements } ; `coupes` : les textes coupés, dits et non jugés.
 */
export async function verifierFenetre({ lieux = ['eveil', 'detour', 'contact', 'lampe', 'carmin', 'dedale'], relever = releverFenetre } = {}) {
  const r = { releves: 0, boutons: 0, coupes: [], manquements: [] };
  for (const lieu of lieux) {
    const l = await relever(lieu);
    for (const x of l) {
      const ou = `${lieu}, ${x.instant}, ${x.taille}`;
      r.releves++; r.boutons += x.boutons;
      for (const b of x.hors) r.manquements.push(`${ou} : bouton hors de la fenêtre, « ${b.nom} » (x ${Math.round(b.x)} à ${Math.round(b.x + b.l)})`);
      for (const b of x.debords ?? []) r.manquements.push(`${ou} : texte hors de son bouton, « ${b.nom} » (y ${Math.round(b.texte.haut)} à ${Math.round(b.texte.bas)} pour ${Math.round(b.y)} à ${Math.round(b.y + b.h)})`);
      for (const [a, b, largeur, hauteur] of x.chevauchements) r.manquements.push(`${ou} : ${a} / ${b} : ${largeur} × ${hauteur}`);
      for (const c of x.coupes ?? []) r.coupes.push(`${ou} : ${typeof c === 'string' ? c : JSON.stringify(c)}`);
    }
    // (corrections de S1-1f, m6) les bulles relevées à leur venue s'ajoutent aux instants fixes ; un lieu à [Pouls] en montre une au moins
    const attendus = 3 * instantsFenetre(lieu).length, bulles = l.filter(x => x.instant.startsWith('bulle ')).length, fixes = l.length - bulles;
    if (fixes !== attendus) r.manquements.push(`${lieu} : ${fixes} relevés, ${attendus} attendus`);
    if (bulles === 0 && instantsFenetre(lieu).includes('pouls')) r.manquements.push(`${lieu} : aucune bulle relevée sur le panneau Pouls ouvert`);
  }
  return r;
}

async function principalFenetre({ graine, lieux, captures, json }) {
  const r = await verifierFenetre({ ...(lieux ? { lieux } : {}), relever: lieu => releverFenetre(lieu, { graine, captures }) });
  if (json) console.log(JSON.stringify(r));
  else {
    console.log(`S1-05 : ${r.releves} relevés (graine ${graine}), ${r.boutons} boutons visibles, ${r.manquements.length} manquement(s), ${r.coupes.length} texte(s) coupé(s)`);
    for (const m of r.manquements) console.log(`MANQUEMENT ${m}`);
    for (const c of r.coupes) console.log(`texte coupé : ${c}`);
  }
  return r.manquements.length ? 1 : 0;
}

// une partie en une ligne de texte
const resumePartie = r => `${r.gagne ? `gagnée au tic ${r.ticGagne}` : `${r.issue.etat}, avancement ${r.avancement}`} ; soumises ${JSON.stringify(r.soumises)} ; manquées ${r.manques} ; pas du cœur ${r.pasCoeur} ; refus ${JSON.stringify(r.refus)} ; ${r.temps} ms (sous charge)`;

function principal(args) {
  const o = { graine: 1, duree: null, json: false, fenetre: false, lieux: null, captures: '' };
  for (let a = 0; a < args.length; a++) {
    const v = args[a];
    if (v === '--json') o.json = true;
    else if (v === '--fenetre') o.fenetre = true;
    else if (v === '--lieux' && args[a + 1]) o.lieux = args[++a].split(',');
    else if (v === '--captures' && args[a + 1]) o.captures = path.resolve(args[++a]);
    else if (v === '--graine' && /^\d+$/.test(args[a + 1] ?? '')) o.graine = Number(args[++a]);
    else if (v === '--duree' && /^\d+$/.test(args[a + 1] ?? '')) o.duree = Number(args[++a]);
    else { console.error('usage : node tools/verifier-ecran.mjs [--graine g] [--duree t] [--json] | --fenetre [--graine g] [--lieux a,b] [--captures dossier] [--json]'); return 2; }
  }
  if (o.fenetre) return principalFenetre(o);
  const substitut = { nom: 'couloir', source: () => lieuCouloir(), politique: () => creerPolitiqueCouloir() };
  const { parties, manquements, lignes, sansNotion, nonDecidees, nonPortees } = verifierLieux({ graine: o.graine, duree: o.duree, substitut });
  for (const l of lignes) {
    if (o.json) { const { partie, ...reste } = l; console.log(JSON.stringify(partie ? { ...partie, ...reste } : reste)); continue; }
    if (l.livre === false) console.log(`${l.lieu} : pas encore livré (lot ${l.lot})`);
    else if (l.substitut) console.log(`${l.lieu} (aucun lieu de l'acte II livré ; politique des aides) : ${resumePartie(l.partie)}`);
    else if (!l.politique) console.log(`${l.lieu} : livré, politique écran absente`);
    else console.log(`${l.lieu} (graine ${o.graine}, politique écran du lieu) : ${resumePartie(l.partie)}`);
  }
  if (o.json) console.log(JSON.stringify({ resume: { parties: parties.length, manquements, sansNotion, nonDecidees, nonPortees } }));
  else console.log(`résumé : ${parties.length} partie(s) ; commandes sans notion ouverte (non comptées) : ${sansNotion.join(', ')} ; sans notion décidée (non comptées, au directeur) : ${nonDecidees.join(', ')} ; ouvertes et non portées par le Scripté de leur lieu (jugées en Z1) : ${nonPortees.join(', ')} ; ${manquements.length ? `manquements : ${manquements.join(' ; ')}` : 'tous les seuils tiennent'}`);
  return manquements.length ? 1 : 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) process.exitCode = await principal(process.argv.slice(2));
