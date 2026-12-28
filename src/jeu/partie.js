// PLASMODE v2 — la partie (cahier du jalon 1, § 3.3) : le seul passage entre le jeu et la logique. Module pur, testé sous
// Node : il ne lit ni le navigateur ni l'horloge. Il crée la partie (un lieu ou une scène du § 2.2), reçoit les commandes
// du joueur, joue les tics, publie à chaque tic une trame dans l'un de ses 3 tampons (protocole du § 3.1) et rend l'état,
// le journal, la sauvegarde et les mesures.
//
// Protocole des tampons (§ 3.1). Au plus une trame est publiée et non prise. Un tampon est libre s'il n'est ni prêté au
// lecteur ni porteur de cette trame. Chaque tic écrit sa trame dans un tampon libre (le premier par rang), ou à défaut dans
// celui de la trame publiée non prise. Une trame publiée non prise que remplace une plus récente compte comme sautée
// (tramesSautees + 1) ; ses événements, que le lecteur n'a pas validés en la prenant, partent en tête de la suivante
// (evenementsReportes les compte), et son tampon redevient libre. prendreTrame rend toujours la trame du dernier tic joué.
// Le lecteur garde 2 tampons au plus (prendreTrame lève une RangeError s'il en tient déjà 2).

import { avancer, soumettre, retirerCommande, instantane, restaurer, empreinteMonde, copierMondeDans, pointsSimples } from '../logique/monde.js';
import { chargerLieu } from '../logique/lieux/charger.js';
import { installerLieu } from '../logique/lieux/regle.js';
import { prendreAppelDroit } from '../logique/intention.js';
import { sansCoeur } from '../logique/lieux/objectifs.js';
import {
  sceneReference, creerJoueurPrototype, sceneBarre, sceneDisqueNourri, sceneAppel, sceneDisque, sceneContact, sceneDuelMiroir, sceneColonie, sceneGrandCorps, scenePhage, sceneLichen,
} from '../logique/scenes.js';
import { appliquerReglage, REGLAGES } from '../logique/parametres.js';
import { creerEcrivain, ecrireTrame, validerEvenements, evenementsEnAttente } from '../logique/trame.js';
import {
  tailleTrame, PA_REPUBLIEE, FANTOME_SAUVEE, GI_LIGNES, TA_LIGNES, EP_LIGNES, JE_LIGNES, CO_LIGNES, VIDE, NUTRIMENTS, REPU_PROVISOIRE, tenuDe, rayonDe,
  PP_LARGEUR, PP_APERCU, TJ_LARGEUR, TJ_APERCU, RF_NUMERO, RF_APRES, RF_LARGEUR, RF_LIGNES,
} from '../logique/trame-format.js';
import { creerLecteur } from '../interface/lecteur-trame.js';
import { exprimerGenome } from '../logique/evolution/alleles.js';
import { appliquerContre } from '../logique/evolution/glyphes.js';
import { acquisDuPorte } from '../logique/evolution/acquis.js';
import { piocher } from '../logique/evolution/pioche.js';
import { calculerApercusCartes, apercuCarte } from '../logique/evolution/apercus-cartes.js';
import { chaufferEvolution } from '../logique/evolution/chauffe.js';
import { chaufferCorps } from '../logique/chauffe-corps.js';
import { apercuRendre } from '../logique/rendre.js';
import { tailleCreux, creerEcrivainCreux, lireCreux, enteteCreux, erreur } from './creux.js';

const TAMPONS = 3, PRETS_MAX = 2;
// la file des événements du monde n'est raccourcie qu'au-delà de cette longueur, quand aucun outil ne les lit
const EVENEMENTS_GARDES = 256;
const LIGNES_BILAN = ['revenu', 'entretien', 'pertes', 'echanges', 'surplus', 'arrondi', 'ecart'];

// ---------------------------------------------------------------- construction

const estLieu = s => s !== null && typeof s === 'object' && typeof s.scene !== 'string' && Array.isArray(s.gisements);

// Construit le monde de la source : { monde, nom, graine, joueur (tic() avant chaque tic, ou null) }.
// Scènes du J2 (cahier du jalon 2, § 2.2) : contact, duelMiroir, suiteActeII ; options de reference cran, objectif, souche.
/** Fin datée de l'Ouvrage sur la place de référence, en tics (§ 3.10.9 ; décision 77 e du cahier du jalon 2). */
export const FIN_OUVRAGE = 6000;

// (lieu : `heritages`, l'état porté posé avant le premier tic, donc avant le départ pré-simulé du lieu ; `depart` false à
// la restauration, qui ne rejoue pas le départ : J3-11 et J3-18, lot C3)
function construire(source, graine, bruitLongueur, { heritages = null, depart = true } = {}) {
  if (estLieu(source)) {
    const g = graine ?? 1;
    verifierGraine(g);
    const monde = chargerLieu(source, { graine: g, bruitLongueur: bruitLongueur ?? 0.15, heritages, jouerDepart: depart });
    return { monde, nom: source.nom, graine: g, joueur: null };
  }
  if (source === null || typeof source !== 'object' || typeof source.scene !== 'string') throw new TypeError('partie : la source est un lieu ou une scène { scene, ... }');
  const scene = source.scene;
  const g = graine ?? (scene === 'reference' ? 7 : 1);
  verifierGraine(g);
  let monde, joueur = null, acte = 1, objectif = null;
  switch (scene) {
    case 'suiteActeII':
    case 'reference': {
      // option souche 2 : l'organisme suit la règle d'Azur (J2-12) ; option objectif 'ouvrage' (§ 4.8 : la règle de
      // l'Ouvrage est celle de lieux/objectifs.js, lot L ; à la tâche 1 du lot 0a, l'objectif est posé, sans règle)
      if (source.souche !== undefined && source.souche !== 1 && source.souche !== 2) throw new RangeError(`partie : souche ${source.souche} (1 ou 2)`);
      if (source.objectif !== undefined && source.objectif !== 'ouvrage') throw new RangeError(`partie : objectif ${source.objectif} (« ouvrage »)`);
      const r = sceneReference({ graine: g, bruitLongueur: bruitLongueur ?? 0.15, notions: ['appel', 'visee'], souche: source.souche ?? 1 });
      monde = r.monde;
      if (source.objectif === 'ouvrage') objectif = { type: 'ouvrage', n: 9 };
      // suiteActeII (§ 2.2) : la place de référence en acte II (plafonds [120, 60, 0]), avec expressionEnAttente posée au
      // tic 0 (option expression { locus, allele } ; par défaut le locus 0, allèle 1)
      if (scene === 'suiteActeII') {
        acte = 2;
        const x = source.expression ?? { locus: 0, allele: 1 };
        r.org.etatJ2.expressionEnAttente = { locus: x.locus | 0, allele: x.allele | 0 };
      }
      // les crans de J1-28, posés par paramètres : kc = 1 (Calme), 2 (Franc), 4 (Fort)
      if (source.cran !== undefined) {
        if (!REGLAGES.cran.includes(source.cran)) throw new RangeError(`partie : cran ${source.cran} (1, 2 ou 4)`);
        appliquerReglage(r.org.P, 'cran', source.cran, r.org.etat.entretien1); r.org.etat.cran = source.cran;
      }
      if (source.joueur === true) joueur = creerJoueurPrototype(monde, r.org);
      break;
    }
    case 'appel': monde = sceneAppel({ graine: g, bruitLongueur: bruitLongueur ?? 0 }).monde; break;
    case 'disque': {
      const cellules = source.cellules ?? 2000, K = source.K ?? 1;
      if (!(Number.isInteger(cellules) && cellules >= 10) || !(Number.isInteger(K) && K >= 1 && K <= 3)) throw new RangeError('partie : disque { cellules (entier ≥ 10), K (1 à 3) }');
      monde = sceneDisque(cellules, K, {}, {}, g).monde; monde.notions = Object.freeze([]);
      if (bruitLongueur) throw new RangeError('partie : la scène disque est à maille exacte (bruitLongueur 0)');
      break;
    }
    case 'barre': monde = sceneBarre({ graine: g }).monde; break;
    // la scène de mesure du tic de J3-14 (lot C4 du J3) : options cellules (5 000 par défaut) et K (2 par défaut) ;
    // acte I à K = 1, acte II sinon (scenes.js)
    case 'grandCorps': {
      const r = sceneGrandCorps({ graine: g, cellules: source.cellules ?? 5000, K: source.K ?? 2, bruitLongueur: bruitLongueur ?? 0.15 });
      monde = r.monde; monde.notions = Object.freeze([]); acte = monde.etat.acte;
      break;
    }
    case 'disqueNourri': monde = sceneDisqueNourri({ graine: g, bruitLongueur: bruitLongueur ?? 0 }).monde; monde.notions = Object.freeze([]); break;
    case 'contact': {
      const { paroi, morsure, veine, miroir } = source;
      monde = sceneContact({ graine: g, bruitLongueur: bruitLongueur ?? 0.15, paroi, morsure, veine: veine ?? null, miroir: miroir === true }).monde;
      break;
    }
    // option nourri (décision 66 : la fenêtre de J2-43 b dans un monde qui vit) : 10 fois la quantité du cahier sous
    // chaque goutte
    // option disposition (J2-03) : 'base', 'permutee' ou 'tournee' (scenes.js, DISPOSITIONS_DUEL) ; option carmin (J3-20,
    // lot R2 du J3) : l'organisme 2 est Carmin, rivale de la souche 3
    case 'duelMiroir': monde = sceneDuelMiroir({ graine: g, bruitLongueur: bruitLongueur ?? 0.15, nourri: source.nourri ?? false, disposition: source.disposition ?? 'base', souche2: source.souche2 ?? 3, carmin: source.carmin ?? false }).monde; break;
    // la scène de la colonie (J3-05, J3-06 ; J3-19 : la trame de l'acte II écrite dans une partie) : acte II, K = 2 ;
    // options cran (0, 1, 2 ; 2, Piller, par défaut) et delta (1 à 13 ; 6 par défaut)
    case 'colonie': {
      const cran = source.cran ?? 2, delta = source.delta ?? 6;
      if (!(cran === 0 || cran === 1 || cran === 2)) throw new RangeError(`partie : cran ${cran} (0, 1 ou 2)`);
      monde = sceneColonie({ graine: g, cran, delta, bruitLongueur: bruitLongueur ?? 0.15 }).monde;
      acte = 2;
      break;
    }
    // (lot I3) la scène du Phage (partie 2 § 5.6, J3-22), acte II, K = 2, notion sphincter ; option sphincter (faux par
    // défaut) : le site du Sphincter fermé au tic 0 (scenes.js) ; les essais du fantôme des actes de site (J3-96 (a))
    case 'phage':
      monde = scenePhage({ graine: g, sphincter: source.sphincter === true, bruitLongueur: bruitLongueur ?? 0.15 }).monde;
      acte = 2;
      break;
    // (lot R6) la scène du Lichen (lot R3, J3-21), acte II, K = 2 ; options graine, lumiere, gue, notions, souche (4 ou 2) :
    // les essais du fantôme du Troc (J3-27 (3))
    case 'lichen':
      monde = sceneLichen({ graine: g, lumiere: source.lumiere ?? 1, gue: source.gue ?? null, notions: source.notions ?? undefined, souche: source.souche ?? undefined, bruitLongueur: bruitLongueur ?? 0.15 }).monde;
      acte = 2;
      break;
    default: throw new RangeError(`partie : scène inconnue « ${scene} »`);
  }
  // toutes les scènes de partie : acte I (II pour suiteActeII), sans fin datée ni objectif (seules les défaites les
  // arrêtent), sauf l'Ouvrage : son objectif et sa fin datée à 6 000 tics (§ 3.10.9, § 4.8 ; décision 77 e)
  monde.etat.acte = acte;
  installerLieu(monde, { nom: scene, fin: objectif !== null && objectif.type === 'ouvrage' ? FIN_OUVRAGE : null, objectif });
  return { monde, nom: scene, graine: g, joueur };
}

function verifierGraine(g) { if (!(Number.isInteger(g) && g >= 1)) throw new RangeError(`partie : graine ${g} (un entier ≥ 1)`); }

// la copie d'une commande du joueur, avec org = 1 ; une commande qui n'est pas un objet est gardée telle quelle si c'est un
// texte, un nombre ou un booléen, et devient null sinon (le journal reste enregistrable ; la logique la refuse de même)
function commandeJoueur(c) {
  if (c === null || typeof c !== 'object') return typeof c === 'string' || typeof c === 'number' || typeof c === 'boolean' ? c : null;
  try { const d = { ...c, org: 1 }; if (d.jalons !== undefined) d.jalons = pointsSimples(d.jalons); return d; } catch { return { org: 1 }; }
}
// la copie d'une commande du journal (les jalons d'une Route compris : sprint S1, § 2.8)
function copieCommande(c) {
  if (c === null || typeof c !== 'object') return c;
  const d = { ...c };
  if (Array.isArray(d.jalons)) d.jalons = d.jalons.map(p => (Array.isArray(p) ? p.slice() : p));
  return d;
}

function verifierJournal(journal) {
  if (!Array.isArray(journal)) throw new TypeError('partie : le journal est une liste [{ tic, commande }]');
  for (const e of journal) if (!e || typeof e !== 'object' || !(Number.isInteger(e.tic) && e.tic >= 0)) throw new TypeError('partie : entrée de journal invalide (tic entier ≥ 0)');
}

function nouvellePartie(source, b) {
  const { monde } = b, tampons = [];
  for (let r = 0; r < TAMPONS; r++) tampons.push(new ArrayBuffer(tailleTrame(monde.L, monde.H)));
  return {
    source, monde, nom: b.nom, graine: b.graine, joueur: b.joueur,
    tampons, ecrivain: creerEcrivain(monde, tampons), lecteur: creerLecteur(),
    // la prise rendue par prendreTrame, une par tampon (J2-43 b : rien d'alloué par tic) ; un tampon n'est prêté qu'une
    // fois à la fois, sa prise n'est réécrite qu'après rendreTrame
    prises: tampons.map(buffer => ({ buffer, tic: -1 })),
    prete: [false, false, false], publie: -1, publieN: 0, publieTic: -1, derniere: -1, suite: false,
    tramesSautees: 0, evenementsReportes: 0, evenementsOublies: 0,
    journal: [], rejeu: [], prochain: 0,   // journal de la partie ; entrées à rejouer (rangées par tic) et la suivante
    rendus: 0, outils: false, pic: monde.organismes[1] ? monde.organismes[1].n : 0,
    creux: null, bruitLongueur: b.monde.bruitLongueur,
  };
}

// L'état porté de la campagne (§ 3.3, § 3.10.6), appliqué avant le tic 0 ; reglagesForces { cran, curiosite } : fixés au
// tic 0 et verrouillés pour toute la partie (outils seulement).
function appliquerPorte(monde, porte, contres = null) {
  if (porte === undefined || porte === null) return;
  if (typeof porte !== 'object') throw new TypeError('partie : porte est l\'état porté de la campagne (porteePartie)');
  const o1 = monde.organismes[1], az = monde.organismes[2];
  if (o1) {
    // (acte II, lot E2 du J3 : les cases de greffe portées, avant l'expression du génome qui les lit)
    const acteII = monde.etat.acte >= 2;
    if (acteII && Array.isArray(porte.greffes)) o1.greffes.set(porte.greffes);
    // (le génome porté est exprimé d'un coup avant le tic 0 : lot E, evolution/alleles.js)
    if (porte.genome) { o1.genome.set(porte.genome); exprimerGenome(o1); }
    else if (acteII && Array.isArray(porte.greffes)) exprimerGenome(o1);
    if (porte.expressionEnAttente !== undefined) o1.etatJ2.expressionEnAttente = porte.expressionEnAttente === null ? null : { ...porte.expressionEnAttente };
    if (acteII) porterAcquis(o1, porte);
    if (porte.marques) o1.marques.set(porte.marques);
    // (lot E3, décision 136 : « une fusion par acte » ; la fusion faite dans un lieu de l'acte II passe aux suivants)
    if (acteII && porte.fusionFaite === 1) monde.etatJ2.fusionFaite = 1;
    // (J3-43, lot E3b, décision 140 c : le compte des marques depuis la dernière pioche, porté d'un lieu au suivant)
    if (acteII && Number.isInteger(porte.marquesDepuisPioche) && porte.marquesDepuisPioche >= 0) monde.etatJ2.pioches.marquesDepuisPioche = porte.marquesDepuisPioche;
    if (porte.profil) o1.profil.set(porte.profil);
  }
  if (monde.etat.acte >= 2) appliquerRivales(monde, porte, contres);
  else if (az && porte.azur) {
    if (Number.isInteger(porte.azur.humeur)) az.humeur[0] = porte.azur.humeur;
    if (porte.azur.sort === 'epargnee') az.etatJ2.epargnee = true;
  }
  if (Number.isInteger(porte.devoresAPorter)) monde.etatJ2.observateur.devoresAPorter = porte.devoresAPorter;
}
// L'acquis à l'entrée d'un lieu de l'acte II (cahier du J3, partie 3 § 2.3 et § 2.11 ; lot E2) : celui de l'état porté
// (porte.acquis, un entier de 32 bits ; 0 s'il manque, comme dans l'état porté de La lampe ou d'une sauvegarde du J2),
// plus ce que l'état porté porte : les allèles du génome, les cases de greffe et la carte en attente (Choix du lot E2 : la
// carte de la première pioche, choisie à l'acte I où l'acquis ne s'écrit pas, entre dans l'acquis ici). Les greffes
// offertes (bits gratuits) passent telles quelles.
function porterAcquis(o1, porte) {
  o1.acquis[0] = acquisDuPorte(porte.acquis, o1.genome, o1.greffes, o1.etatJ2.expressionEnAttente);
  if (Number.isInteger(porte.greffeOfferte)) o1.greffeOfferte[0] = porte.greffeOfferte;
}
// À l'acte II (cahier du J3, partie 4 § 4 ; lot L1) : chaque rivale reçoit, par sa souche, le sort et l'Humeur portés
// (rivales[souche], ou azur du J2 pour Azur quand l'état porté vient de La lampe) ; une rivale jamais rencontrée (null)
// garde ceux de ses données. Une rivale qui revient (rencontrée avant, quel que soit son sort) reçoit le contre-allèle de
// la famille dominante du joueur, lu dans la table `contres` (partie 2 § 3.7, partie 3 ; J3-26, lot R5 ;
// evolution/glyphes.js, appliquerContre), exprimé aussitôt ; sans table (null, tant que assets/arene/contres.json n'est
// pas livré, lot E7), rien.
function appliquerRivales(monde, porte, contres = null) {
  for (let a = 2; a < monde.organismes.length; a++) {
    const o = monde.organismes[a];
    if (!o || !o.etatJ2 || !o.etatJ2.rivale) continue;
    const s = o.etatJ2.souche;
    const r = porte.rivales ? porte.rivales[s] : s === 2 ? porte.azur : null;
    if (!r) continue;
    if (Number.isInteger(r.humeur)) o.humeur[0] = r.humeur;
    if (r.sort === 'epargnee') o.etatJ2.epargnee = true;
    if (contres !== null && appliquerContre(monde, a, contres) !== null) exprimerGenome(o);
  }
}
const VERROU_FORCE = 0x3fffffff;
function forcerReglages(monde, reglagesForces) {
  if (reglagesForces === undefined || reglagesForces === null) return;
  const org = monde.organismes[1];
  for (const p of ['cran', 'curiosite']) {
    const v = reglagesForces[p];
    if (v === undefined) continue;
    if (!REGLAGES[p].includes(v)) throw new RangeError(`partie : reglagesForces.${p} = ${v} (${REGLAGES[p].join(', ')})`);
    appliquerReglage(org.P, p, v, org.etat.entretien1); org.etat[p] = v; org.etat.verrous[p] = VERROU_FORCE;
  }
}

// range les entrées à rejouer par tic (ordre d'origine gardé à tic égal), les inscrit au journal
function inscrireRejeu(P, entrees) {
  const l = entrees.map((e, a) => ({ tic: e.tic, commande: commandeJoueur(e.commande), a }));
  l.sort((x, y) => x.tic - y.tic || x.a - y.a);
  for (const e of l) { P.rejeu.push({ tic: e.tic, commande: e.commande }); P.journal.push({ tic: e.tic, commande: e.commande }); }
  while (P.prochain < P.rejeu.length && P.rejeu[P.prochain].tic < P.monde.tic) P.prochain++;
}

/**
 * Crée une partie (§ 3.3) : `source`, l'objet d'un lieu (§ 4.2) ou une scène { scene : 'reference' | 'barre' |
 * 'disqueNourri', ... } (§ 2.2) ; graine ≥ 1 (1 par défaut, 7 pour reference) ; journal [{ tic, commande }] à rejouer ;
 * bruitLongueur (0,15 pour un lieu et pour reference, 0 pour les autres scènes). Rien n'est publié avant le premier tic.
 */
export function creerPartie(source, { graine, journal = [], bruitLongueur, porte, reglagesForces, contres = null } = {}) {
  verifierJournal(journal);
  chaufferEvolution();   // (une fois par processus : evolution/chauffe.js, lot E)
  chaufferCorps();       // (une fois par processus : chauffe-corps.js, lot 0a, tâche 9)
  // l'état porté et les réglages forcés, avant le tic 0 : pour un lieu, chargerLieu les pose avant de jouer son départ
  // pré-simulé (J3-11, lot C3 : le départ se joue avec le génome et les héritages de la partie)
  const poser = m => { appliquerPorte(m, porte, contres); forcerReglages(m, reglagesForces); };
  const lieu = estLieu(source);
  const b = construire(source, graine, bruitLongueur, { heritages: lieu ? poser : null });
  if (!lieu) poser(b.monde);
  const P = nouvellePartie(source, b);
  inscrireRejeu(P, journal);
  return P;
}

/**
 * `soumettre` pour l'organisme `org` (§ 3.3) : réservée à src/jeu/automates/ et aux outils. La commande n'entre pas au
 * journal de la partie (celui du joueur) ; elle est au journal du monde. Ne lève jamais.
 */
export function soumettreAutomate(P, org, commande) {
  const tic = P.monde.tic;
  let c = null;
  if (commande !== null && typeof commande === 'object') { try { c = { ...commande, org }; } catch { c = { org }; } }
  soumettre(P.monde, c);
  return { tic };
}

// ---------------------------------------------------------------- tics et trames

/** Une commande du joueur (§ 3.4, sans org) : effet au prochain tic joué, inscrite au journal. Ne lève jamais. */
export function soumettreJoueur(P, commande) {
  const tic = P.monde.tic, c = commandeJoueur(commande);
  P.journal.push({ tic, commande: c });
  soumettre(P.monde, c);
  return { tic };
}

/**
 * (défaut 4 de T2b-2) Reprend une commande du joueur que rien n'a encore jouée : elle quitte la file et le journal ; rend vrai, ou faux si son tic
 * est passé. L'écran l'appelle pour un ordre annulé avant le tic qui l'aurait servi (la pause).
 */
export function retirerJoueur(P, commande) {
  const c = commandeJoueur(commande);
  if (c === null || typeof c !== 'object' || !retirerCommande(P.monde, c)) return false;
  const voulue = JSON.stringify(c), J = P.journal;
  for (let k = J.length - 1; k >= 0 && J[k].tic === P.monde.tic; k--) if (JSON.stringify(J[k].commande) === voulue) { J.splice(k, 1); break; }
  return true;
}

const issueDecidee = P => { const L = P.monde.etat.lieu; return !!L && L.issue.etat !== 'enCours'; };

// écrit la trame du dernier tic joué dans un tampon libre (ou celui de la trame publiée non prise) et la publie
function publier(P) {
  let r = -1;
  for (let k = 0; k < TAMPONS; k++) if (!P.prete[k] && k !== P.publie) { r = k; break; }
  if (r < 0) r = P.publie;
  if (P.publie >= 0) { P.tramesSautees++; P.evenementsReportes += P.publieN; }
  P.publieN = ecrireTrame(P.ecrivain, r);
  P.publie = r; P.publieTic = P.monde.tic - 1; P.derniere = r;
}

// les événements déjà codés dans les trames sont retirés du monde quand aucun outil ne les lit et qu'ils sont nombreux
function raccourcirEvenements(P) {
  const ev = P.monde.evenements, E = P.ecrivain;
  // (sans saut : les lectures et les écritures tournent à chaque tic, aucun chemin neuf au premier raccourci)
  const vider = (P.outils ? 0 : 1) & (ev.length > EVENEMENTS_GARDES ? 1 : 0) & (E.lus === ev.length ? 1 : 0);
  P.evenementsOublies += vider * (ev.length - P.rendus);   // jamais rendus à un outil : comptés (mesuresPartie)
  ev.length = vider === 1 ? 0 : ev.length; E.lus = vider === 1 ? 0 : E.lus; P.rendus = vider === 1 ? 0 : P.rendus;
}

/**
 * Joue au plus n tics (§ 3.3) ; chaque tic publie sa trame. La partie s'arrête après le tic où l'issue devient gagne ou
 * perdu, sauf avec auDela. Rend le nombre de tics joués.
 */
export function avancerPartie(P, n, { auDela = false } = {}) {
  if (!(Number.isInteger(n) && n >= 0)) throw new RangeError(`partie : avancer de ${n} tics (un entier ≥ 0)`);
  const monde = P.monde, org = monde.organismes[1];
  let joues = 0;
  // la pioche de fin de lieu ouverte : la logique est en pause (§ 3.3, etatPartie) ; un choix du journal à ce tic est
  // rejoué d'abord (choisirCarte, lot E)
  if (piocheOuverte(P)) { rejouerPioche(P); if (piocheOuverte(P)) return 0; }
  for (; joues < n; joues++) {
    if (!auDela && issueDecidee(P)) break;
    const rejeu = P.rejeu;
    while (P.prochain < rejeu.length && rejeu[P.prochain].tic === monde.tic) soumettre(monde, rejeu[P.prochain++].commande);
    if (P.joueur !== null) P.joueur.tic();
    avancer(monde);
    if (org && org.n > P.pic) P.pic = org.n;
    publier(P);
    raccourcirEvenements(P);
    // une pioche passable ouverte à ce tic (au milieu d'un lieu de l'acte II ou à sa fin, J3-43) : la logique se met en
    // pause après lui. (La première pioche, état 1, s'ouvre avec lieuGagne, où la partie s'arrête déjà sauf auDela : la
    // garder hors de ce test garde les empreintes du J2 rejouées auDela, J2-46.)
    if (monde.etatJ2 !== undefined && monde.etatJ2.pioche.etat === 3) { joues++; break; }
  }
  // fin de partie : les événements qui n'ont pas tenu dans la dernière trame partent dans des trames du même état,
  // publiées chaque fois que le lecteur prend la précédente (prendreTrame)
  P.suite = !auDela && issueDecidee(P);
  return joues;
}

/** `{ buffer, tic }` de la trame publiée non prise (celle du dernier tic joué), ou null ; son tampon est prêté au lecteur.
 * L'objet rendu est celui du tampon, réutilisé : son `tic` vaut jusqu'à rendreTrame de ce tampon. */
export function prendreTrame(P) {
  if (P.publie < 0) return null;
  let prets = 0; for (let k = 0; k < TAMPONS; k++) prets += P.prete[k] ? 1 : 0;
  if (prets >= PRETS_MAX) throw new RangeError(`partie : le lecteur tient déjà ${PRETS_MAX} trames (rendreTrame d'abord)`);
  const r = P.publie, tic = P.publieTic;
  P.prete[r] = true; P.publie = -1;
  validerEvenements(P.ecrivain, P.publieN); P.publieN = 0;
  if (P.suite && evenementsEnAttente(P.ecrivain) > 0) publier(P);
  const prise = P.prises[r]; prise.tic = tic;
  return prise;
}

/**
 * Publie une trame de l'état courant sans jouer de tic (§ 3.3), champ 31 « republiée » à 1. Le champ 22 est composé par
 * masques : bits 0 à 2 et 11 (FANTOME_SAUVEE) de fantome.bits, bits 3 à 10 de carte.bits ; le champ 31 reçoit fantome.entiers[1..3] et
 * fantome.reels. Sans allocation. Rien avant le premier tic.
 */
export function republierTrame(P, { fantome = null, carte = null } = {}) {
  if (P.derniere < 0 && P.monde.tic === 0) return;
  const E = P.ecrivain;
  E.republiee = 1;
  publier(P);
  E.republiee = 0;
  const v = E.places[P.publie], fa = v.fantome, N = fa.length;
  if (fantome !== null || carte !== null) {
    const fb = fantome !== null ? fantome.bits : null, cb = carte !== null ? carte.bits : null;
    for (let i = 0; i < N; i++) fa[i] = (fb !== null ? fb[i] & (7 | FANTOME_SAUVEE) : 0) | (cb !== null ? cb[i] & 0x7f8 : 0);
    v.fantomeSale = true;
  }
  if (fantome !== null) {
    const pa = v.pause, af = v.additionFantome, fe = fantome.entiers, fr = fantome.reels;
    for (let c = 1; c < pa.length; c++) pa[c] = fe[c]; pa[PA_REPUBLIEE] = 1;
    for (let c = 0; c < af.length; c++) af[c] = fr[c];
    // champ 45 (apercuActe, lot I2) : l'aperçu de l'acte de l'acte II, s'il y en a un (fantome.js) ; 0 sinon (ecrireJ3)
    const aa = v.apercuActe, fa2 = fantome.acte;
    if (fa2 !== undefined) for (let c = 0; c < aa.length; c++) aa[c] = fa2[c];
    // champ 56 (décision 182 c), la ligne de l'aperçu : le chemin de la Poussée qu'il joue, ou ce qui le bouche
    const cp = v.cheminsPoussee, ch = fantome.chemin;
    if (ch !== undefined) for (let c = 0; c < PP_LARGEUR; c++) cp[PP_APERCU * PP_LARGEUR + c] = ch[c];
    // champ 60 (décision 230 a), la ligne de l'aperçu : le trajet du cœur qu'on va envoyer
    const tj = v.trajets, tr = fantome.trajet;
    if (tr !== undefined) for (let c = 0; c < TJ_LARGEUR; c++) tj[TJ_APERCU * TJ_LARGEUR + c] = tr[c];
    // champ 57 (décision 218), l'aperçu de la Lame : ce qu'il annonce, et les chemins qui resteraient
    const re = fantome.repas;
    if (re !== undefined && re.phrase !== 0) {
      const t = v.repas, s = v.repasFlocons; v.repasPhrase[0] = re.phrase;
      for (let i = 0; i < N; i++) t[i] |= re.pas[i];
      for (let r = 0; r < RF_LIGNES; r++) s[RF_LARGEUR * r + RF_APRES] = apresDe(re, s[RF_LARGEUR * r + RF_NUMERO]);
    }
  }
}

// la cellule où commencerait, après la coupe, le chemin du flocon g ; −1 s'il ne nourrit plus ce cœur
function apresDe(re, g) { for (let r = 0; r < re.n; r++) if (re.numeros[r] === g) return re.cellules[r]; return -1; }

/** Rend au jeu un tampon prêté par prendreTrame : il redevient libre. */
export function rendreTrame(P, buffer) {
  const r = P.tampons.indexOf(buffer);
  if (r < 0 || !P.prete[r]) throw new RangeError('partie : ce tampon n\'est pas prêté');
  P.prete[r] = false;
}

// ---------------------------------------------------------------- lectures

// (ouverte : état 1, la première pioche ; état 3, une pioche passable de l'acte II, J3-43, lot E3b)
const piocheOuverte = P => { const J = P.monde.etatJ2; return !!J && !!J.pioche && (J.pioche.etat === 1 || J.pioche.etat === 3); };

/** `{ etat : 'enCours' | 'gagne' | 'perdu', tic (dernier tic joué, −1 avant le premier), cause, pic, pioche }`. */
export function etatPartie(P) {
  const L = P.monde.etat.lieu, issue = L ? L.issue : { etat: 'enCours', cause: null };
  return { etat: issue.etat, tic: P.monde.tic - 1, cause: issue.cause, pic: P.pic, pioche: piocheOuverte(P) };
}

/**
 * `choisirCarte(partie, { carte } | { passer : true } | { focus })` (§ 3.3) : pendant la pause de la pioche, s'inscrit au
 * journal au tic de la pause et republie la trame. Souche à la tâche 1 du lot 0a : le choix lui-même (evolution/pioche.js)
 * est celui du lot E ; hors pioche, rien. Rend true si la pioche était ouverte.
 */
export function choisirCarte(P, choix) {
  if (!piocheOuverte(P)) return false;
  const c = choix !== null && typeof choix === 'object' ? { ...choix } : {};
  const commande = { type: 'pioche', ...c, org: 1 };
  P.journal.push({ tic: P.monde.tic, commande });
  appliquerChoix(P, commande);
  // la carte en focus : son aperçu de Plasticité aux bits 3 à 10 du champ 22 (evolution/apercus-cartes.js)
  const f = P.monde.etatJ2.pioche.focus;
  if (f >= 0) { const bits = P.bitsCarte ??= { bits: new Uint16Array(P.monde.N) }; apercuCarte(P.monde, f, bits.bits); republierTrame(P, { carte: bits }); }
  else republierTrame(P);
  return true;
}

// un choix de la pioche, appliqué aussitôt (pendant la pause, aucun tic ne joue) : le focus, puis une carte ou passer,
// par la règle de la pioche (evolution/pioche.js) ; les aperçus de carte sont recalculés
function appliquerChoix(P, c) {
  const m = P.monde, Pi = m.etatJ2.pioche;
  if (Number.isInteger(c.focus) && c.focus >= -1 && c.focus < Pi.cartes.length) Pi.focus = c.focus;
  if (c.carte !== undefined || c.passer !== undefined) piocher(m, c);
  calculerApercusCartes(m);
}

// au rejeu : les choix de la pioche inscrits au tic de la pause, dans l'ordre du journal
function rejouerPioche(P) {
  const rejeu = P.rejeu, m = P.monde;
  while (P.prochain < rejeu.length && rejeu[P.prochain].tic === m.tic && piocheOuverte(P)) {
    const c = rejeu[P.prochain++].commande;
    if (c !== null && typeof c === 'object' && c.type === 'pioche') appliquerChoix(P, c); else soumettre(m, c);
  }
}

/**
 * Le sort d'une rivale à la fin d'un lieu : 'epargnee', 'fusionnee', et, quand elle n'a plus une cellule ou plus un cœur vivant (décision 176 du J3 :
 * elle est vaincue ainsi, avec ses cellules), 'devoree' ou 'eteinte' ; sinon null. Azur (porteePartie) et les rivales de l'acte II (campagne.js).
 */
export function sortRivale(m, o) {
  if (o.etatJ2.epargnee) return 'epargnee';
  if (o.etatJ2.fusionnee === true) return 'fusionnee';
  if (o.n === 0 || sansCoeur(o)) return o.etatJ2.touchees > 0 && m.etatJ2.observateur.devoresAPorter > 0 ? 'devoree' : 'eteinte';
  return null;
}
/**
 * L'état à porter au lieu suivant (§ 3.3) : `{ genome, expressionEnAttente, marques, profil, azur : { sort, humeur },
 * devoresAPorter }` ; sort ∈ { null, 'devoree', 'eteinte', 'epargnee' } (dévorée : Azur touchée n'a plus de cellule après
 * un Dévorer du joueur, devoresAPorter > 0 ; éteinte, décision 91 a, J2-53 : Azur n'a plus de cellule sans Dévorer — faim,
 * Morsures hors Traiter ; décision 176 du J3 : ou plus un cœur vivant). La règle est sortRivale.
 */
export function porteePartie(P) {
  const m = P.monde, o1 = m.organismes[1], az = m.organismes[2], x = o1 ? o1.etatJ2.expressionEnAttente : null;
  return {
    genome: o1 ? Array.from(o1.genome) : [],
    expressionEnAttente: x === null || x === undefined ? null : { ...x },
    marques: o1 ? Array.from(o1.marques) : [],
    profil: o1 ? Array.from(o1.profil) : [],
    azur: { sort: az ? sortRivale(m, az) : null, humeur: az ? az.humeur[0] : 0 },
    devoresAPorter: m.etatJ2.observateur.devoresAPorter,
    // (acte II, lot E2 du J3 : l'acquis, les cases de greffe et les greffes offertes passent au lieu suivant ; absents à
    // l'acte I, où ils ne s'écrivent pas et où l'état porté enregistré des journaux du J2 n'en a pas, J2-45)
    // (lot E3, décision 136 : fusionFaite, 0 ou 1, passe aussi d'un lieu de l'acte II au suivant)
    ...(m.etat.acte >= 2 && o1 ? { acquis: o1.acquis[0], greffes: Array.from(o1.greffes), greffeOfferte: o1.greffeOfferte[0], fusionFaite: (m.etatJ2.fusionFaite | 0) !== 0 ? 1 : 0 } : {}),
  };
}

// ---------------------------------------------------------------- jumelle (§ 3.3)

/** Le monde jumeau de la partie : alloué une fois, à la taille de la maille (la même source, la même graine). */
export function creerJumelle(P) {
  // (sans le départ pré-simulé du lieu : la jumelle reçoit l'état de la partie par copierDans, lot C3)
  const b = construire(P.source, P.graine, P.bruitLongueur, { depart: false });
  return { monde: b.monde, region: new Uint8Array(b.monde.N) };
}

/**
 * Copie l'état de la partie dans la jumelle, en place (copierMondeDans : .set() de chaque champ déclaré), sans allocation.
 * Avec region (masque Uint8 × N non nul), φ est figé hors de la région par l'option bordFige du solveur (transport.js).
 */
export function copierDans(J, P, options) {
  // (options lu sans déstructuration : un objet par défaut serait une allocation par copie)
  const region = options !== undefined && options !== null && options.region !== undefined ? options.region : null;
  copierMondeDans(J.monde, P.monde);
  let actif = 0;
  if (region !== null) { for (let i = 0; i < region.length; i++) actif |= region[i]; if (actif !== 0) J.region.set(region); }
  J.monde.travail.bordFige = actif !== 0 ? J.region : J.monde.appels.bordFige;
  return J;
}

/** Joue nTics tics de la jumelle, sans trame ni événement gardé (monde.evenements vidé à chaque tic). */
export function avancerJumelle(J, nTics) {
  const m = J.monde;
  for (let t = 0; t < nTics; t++) { avancer(m); m.evenements.length = 0; }
  return nTics;
}

/** Le tableau de la dernière trame (§ 3.3), lu par le lecteur (jamais du monde), sauf pic ; null avant le premier tic. */
export function tableau(P) {
  if (P.derniere < 0) return null;
  const v = P.lecteur.lire(P.tampons[P.derniere]), N = v.N;
  let cellules = 0; for (let i = 0; i < N; i++) cellules += v.proprio[i] === 1 ? 1 : 0;
  const flocons = [], taches = [], epingles = [], attentes = [], fins = [];
  for (let r = 0; r < GI_LIGNES; r++) {
    const g = v.gisements, o = 7 * r; if (g[o] === VIDE) continue;
    flocons.push({ numero: g[o], x: g[o + 1], y: g[o + 2], reste: g[o + 3], resteInitial: g[o + 4], debit: g[o + 5], tenu: tenuDe(g[o + 6]) === 1, rayon: rayonDe(g[o + 6]) });
  }
  for (let r = 0; r < TA_LIGNES; r++) {
    const t = v.taches, o = 5 * r; if (t[o] === VIDE) continue;
    taches.push({ numero: t[o], cx: t[o + 1], cy: t[o + 2], rayon: t[o + 3], classe: t[o + 4] });
  }
  for (let r = 0; r < EP_LIGNES; r++) {
    const e = v.epingles, o = 5 * r; if (e[o] === VIDE) continue;
    epingles.push({ numero: e[o], x: e[o + 1], y: e[o + 2], type: e[o + 3], t0: e[o + 4] });
  }
  let verrouilles = 0;
  for (let j = 0; j < JE_LIGNES; j++) {
    const J = v.jetons, o = 1 + 4 * j;
    if (J[o] >= 0) { verrouilles++; fins.push(J[o]); }
    if (J[o + 1] >= 0) attentes.push({ x: J[o + 1], y: J[o + 2], type: J[o + 3] });
  }
  const co = v.coeurs;
  const coeur = co[0] === VIDE ? null : {
    x: co[0], y: co[1], tresor: [co[2], co[3], co[4]], plafond: [co[5], co[6], co[7]],
    repu: [(co[8] & 1) !== 0, (co[8] & 2) !== 0, (co[8] & 4) !== 0], provisoire: (co[8] & REPU_PROVISOIRE) !== 0, faim: co[9],
    cible: co[10] < 0 ? null : { x: co[10], y: co[11] },
  };
  const bilan = {};
  for (let k = 0; k < 3; k++) {
    const b = {}; for (let c = 0; c < 7; c++) b[LIGNES_BILAN[c]] = v.bilan[7 * k + c];
    b.lignes = Array.from(v.lignes.subarray(8 * k, 8 * k + 8));
    bilan[NUTRIMENTS[k]] = b;
  }
  const ob = v.objectif;
  return {
    tic: v.tic, pouls: v.pouls, cellules, pic: P.pic, flocons, taches, coeur, epingles,
    jetons: { libres: v.jetons[0], pris: epingles.length, verrouilles, fins, attentes },
    delie: { n: v.delieN, x: v.delieX }, bilan,
    objectif: { id: ob[0], progres: ob[1], cible: ob[2], finTics: ob[3] },
  };
}

const NUMERO_DU_LIEU = { gisementRevele: 'gisement', floconTenu: 'gisement', odeurSuivie: 'gisement', gisementAtteint: 'numero', gisementEpuise: 'numero' };

/**
 * Tous les événements publiés depuis l'appel précédent, complets ({ tic, type, ... }), dans l'ordre ; les gisements y
 * portent leur numéro dans le lieu (gisement, et numero pour gisementAtteint et gisementEpuise : numéro du monde − 1).
 * Garde des événements pour les outils : dès le premier appel, plus rien n'est retiré du monde avant d'avoir été rendu.
 * Tant qu'aucun appel n'a eu lieu (la page n'en fait aucun), la file du monde, déjà codée dans les trames, est vidée dès
 * qu'elle dépasse 256 événements, pour ne pas grandir sans fin : un premier appel tardif rend exactement la fin de la file,
 * ce qui suit le dernier vidage (au plus 256 événements plus ceux d'un tic), et `evenementsOublies(P)` compte ce qui n'a
 * jamais été rendu (essai : tests/partie.test.mjs). Un outil qui veut tout appelle evenements() avant le premier tic
 * (l'arène le fait).
 */
export function evenements(P) {
  P.outils = true;
  const ev = P.monde.evenements, E = P.ecrivain, sortie = [];
  for (let a = P.rendus; a < ev.length; a++) {
    const e = { ...ev[a] }, champ = NUMERO_DU_LIEU[e.type];
    if (champ !== undefined) { e[champ] = e[champ] - 1; if (champ === 'numero') e.gisement = e.numero; }
    sortie.push(e);
  }
  // ce qui est rendu et déjà codé dans les trames quitte le monde
  const retires = Math.min(ev.length, E.lus);
  if (retires > 0) { ev.copyWithin(0, retires); ev.length -= retires; E.lus -= retires; }
  P.rendus = ev.length;
  return sortie;
}

/** Copie du journal [{ tic, commande }]. */
export function journal(P) { return P.journal.map(e => ({ tic: e.tic, commande: copieCommande(e.commande) })); }

/** `{ version : 1, lieu, graine, monde : instantane(monde), journal, pic }`. */
export function instantanePartie(P) {
  return { version: 1, lieu: P.nom, graine: P.graine, monde: instantane(P.monde), journal: journal(P), pic: P.pic };
}

/** Le nombre d'octets que copierEtat écrit au plus (fixe pour une maille). */
export function tailleEtat(P) { return tailleCreux(P.monde); }

/** Écrit l'état au format creux (§ 3.8) dans `tampon` (ArrayBuffer d'au moins tailleEtat octets), sans allocation. */
export function copierEtat(P, tampon) {
  if (P.creux === null) P.creux = { ecrivain: creerEcrivainCreux(P.monde), entete: { nom: P.nom, graine: P.graine, tic: 0, pic: 0 } };
  const e = P.creux.entete;
  e.tic = P.monde.tic; e.pic = P.pic;
  return P.creux.ecrivain.ecrire(e, P.journal, tampon);
}

/**
 * Une partie qui reprend au tic de la sauvegarde (un tampon écrit par copierEtat, ou un instantané de instantanePartie),
 * puis inscrit `queue` ([{ tic, commande }]) au journal, à rejouer. Une sauvegarde d'un autre lieu est refusée (Error
 * nommée ErreurSauvegarde).
 */
export function restaurerPartie(source, sauvegarde, { queue = [] } = {}) {
  verifierJournal(queue);
  chaufferEvolution();
  chaufferCorps();
  let nom, graine, pic, journalPartie, inst;
  if (sauvegarde instanceof ArrayBuffer) ({ nom, graine } = enteteCreux(sauvegarde));
  else if (sauvegarde && typeof sauvegarde === 'object' && sauvegarde.version === 1) ({ lieu: nom, graine } = sauvegarde);
  else throw erreur('ni un état de partie ni un instantané');
  const nomSource = estLieu(source) ? source.nom : source && source.scene;
  if (nom !== nomSource) throw erreur(`sauvegarde du lieu « ${nom} », la partie est « ${nomSource} »`);
  // (la restauration ne rejoue pas le départ pré-simulé du lieu : l'instantané le porte, J3-18 point 4)
  const b = construire(source, graine, sauvegarde instanceof ArrayBuffer ? undefined : sauvegarde.monde.bruitLongueur, { depart: false });
  if (sauvegarde instanceof ArrayBuffer) {
    const l = lireCreux(b.monde, sauvegarde);
    pic = l.pic; journalPartie = l.journal; inst = l.instantane;
  } else { pic = sauvegarde.pic; journalPartie = sauvegarde.journal; inst = sauvegarde.monde; }
  restaurer(b.monde, inst);
  if (source.appelDroit === 1) prendreAppelDroit(b.monde);   // (décision 199 b : une sauvegarde d'avant n'a pas les passages de ses Appels)
  const P = nouvellePartie(source, b);
  P.pic = pic;
  for (const e of journalPartie) P.journal.push({ tic: e.tic, commande: e.commande });
  inscrireRejeu(P, queue);
  return P;
}

/**
 * L'aperçu de Rétracter du joueur pour la structure `structure` (identifiant, comme 'VD1', ou numéro porté par une seule
 * structure visible ; rendre.js, apercuRendre) : `sortie` (Float64Array(4)) = [cellules de la branche aval, sa matière en
 * S, ce que Rétracter en rend en 3 pouls (r80), ce que la branche laissée rendrait (r60)]. Rend false, sortie à 0, quand
 * rendre refuserait. Lu par la page, hors de la trame (cahier du jalon 2, § 0.10, décision 57, proposition B) : ne change
 * rien à la partie ; la structure est celle que la page désigne.
 */
export function apercuRetracter(P, structure, sortie) { return apercuRendre(P.monde, 1, structure, sortie); }

const APERCU_RENDRE = new Float64Array(4);
/** `{ r80, r60 }` de apercuRetracter pour les conseils du carnet de l'acte I (grandeurs) ; `{ r80: null, r60: null }` quand rendre refuserait. */
export function grandeursRetracter(P, structure) {
  return apercuRetracter(P, structure, APERCU_RENDRE) ? { r80: APERCU_RENDRE[2], r60: APERCU_RENDRE[3] } : { r80: null, r60: null };
}

/** empreinteMonde du monde de la partie. */
export function empreintePartie(P) { return empreinteMonde(P.monde); }

/** `{ tramesSautees, evenementsReportes, structuresTronquees }`. */
export function mesuresPartie(P) {
  return { tramesSautees: P.tramesSautees, evenementsReportes: P.evenementsReportes, structuresTronquees: P.ecrivain.structuresTronquees };
}

/** Pour les outils : le nombre d'événements retirés du monde sans avoir jamais été rendus par evenements() (voir sa note). */
export function evenementsOublies(P) {
  return P.evenementsOublies;
}

/** Le monde de la partie, pour les outils de mesure (arène, morceaux, perf) ; interdit à l'interface et à la peau. */
export function mondeDe(P) { return P.monde; }
