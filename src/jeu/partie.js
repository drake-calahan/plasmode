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

import { avancer, soumettre, instantane, restaurer, empreinteMonde } from '../logique/monde.js';
import { chargerLieu } from '../logique/lieux/charger.js';
import { installerLieu } from '../logique/lieux/regle.js';
import { sceneReference, creerJoueurPrototype, sceneBarre, sceneDisqueNourri, sceneAppel, sceneDisque } from '../logique/scenes.js';
import { appliquerReglage, REGLAGES } from '../logique/parametres.js';
import { creerEcrivain, ecrireTrame, validerEvenements, evenementsEnAttente } from '../logique/trame.js';
import {
  tailleTrame, GI_LIGNES, TA_LIGNES, EP_LIGNES, JE_LIGNES, CO_LIGNES, VIDE, NUTRIMENTS, REPU_PROVISOIRE, tenuDe, rayonDe,
} from '../logique/trame-format.js';
import { creerLecteur } from '../interface/lecteur-trame.js';
import { tailleCreux, creerEcrivainCreux, lireCreux, enteteCreux, erreur } from './creux.js';

const TAMPONS = 3, PRETS_MAX = 2;
// la file des événements du monde n'est raccourcie qu'au-delà de cette longueur, quand aucun outil ne les lit
const EVENEMENTS_GARDES = 256;
const LIGNES_BILAN = ['revenu', 'entretien', 'pertes', 'echanges', 'surplus', 'arrondi', 'ecart'];

// ---------------------------------------------------------------- construction

const estLieu = s => s !== null && typeof s === 'object' && typeof s.scene !== 'string' && Array.isArray(s.gisements);

// Construit le monde de la source : { monde, nom, graine, joueur (tic() avant chaque tic, ou null) }.
function construire(source, graine, bruitLongueur) {
  if (estLieu(source)) {
    const g = graine ?? 1;
    verifierGraine(g);
    const monde = chargerLieu(source, { graine: g, bruitLongueur: bruitLongueur ?? 0.15 });
    return { monde, nom: source.nom, graine: g, joueur: null };
  }
  if (source === null || typeof source !== 'object' || typeof source.scene !== 'string') throw new TypeError('partie : la source est un lieu ou une scène { scene, ... }');
  const scene = source.scene;
  const g = graine ?? (scene === 'reference' ? 7 : 1);
  verifierGraine(g);
  let monde, joueur = null;
  switch (scene) {
    case 'reference': {
      const r = sceneReference({ graine: g, bruitLongueur: bruitLongueur ?? 0.15, notions: ['appel', 'visee'] });
      monde = r.monde;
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
    case 'disqueNourri': monde = sceneDisqueNourri({ graine: g, bruitLongueur: bruitLongueur ?? 0 }).monde; monde.notions = Object.freeze([]); break;
    default: throw new RangeError(`partie : scène inconnue « ${scene} »`);
  }
  // toutes les scènes de partie : acte I, sans fin datée ni objectif (seules les défaites les arrêtent)
  monde.etat.acte = 1;
  installerLieu(monde, { nom: scene, fin: null, objectif: null });
  return { monde, nom: scene, graine: g, joueur };
}

function verifierGraine(g) { if (!(Number.isInteger(g) && g >= 1)) throw new RangeError(`partie : graine ${g} (un entier ≥ 1)`); }

// la copie d'une commande du joueur, avec org = 1 ; une commande qui n'est pas un objet est gardée telle quelle si c'est un
// texte, un nombre ou un booléen, et devient null sinon (le journal reste enregistrable ; la logique la refuse de même)
function commandeJoueur(c) {
  if (c === null || typeof c !== 'object') return typeof c === 'string' || typeof c === 'number' || typeof c === 'boolean' ? c : null;
  try { return { ...c, org: 1 }; } catch { return { org: 1 }; }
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
    prete: [false, false, false], publie: -1, publieN: 0, publieTic: -1, derniere: -1, suite: false,
    tramesSautees: 0, evenementsReportes: 0, evenementsOublies: 0,
    journal: [], rejeu: [], prochain: 0,   // journal de la partie ; entrées à rejouer (rangées par tic) et la suivante
    rendus: 0, outils: false, pic: monde.organismes[1] ? monde.organismes[1].n : 0,
    creux: null,
  };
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
export function creerPartie(source, { graine, journal = [], bruitLongueur } = {}) {
  verifierJournal(journal);
  const P = nouvellePartie(source, construire(source, graine, bruitLongueur));
  inscrireRejeu(P, journal);
  return P;
}

// ---------------------------------------------------------------- tics et trames

/** Une commande du joueur (§ 3.4, sans org) : effet au prochain tic joué, inscrite au journal. Ne lève jamais. */
export function soumettreJoueur(P, commande) {
  const tic = P.monde.tic, c = commandeJoueur(commande);
  P.journal.push({ tic, commande: c });
  soumettre(P.monde, c);
  return { tic };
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
  for (; joues < n; joues++) {
    if (!auDela && issueDecidee(P)) break;
    const rejeu = P.rejeu;
    while (P.prochain < rejeu.length && rejeu[P.prochain].tic === monde.tic) soumettre(monde, rejeu[P.prochain++].commande);
    if (P.joueur !== null) P.joueur.tic();
    avancer(monde);
    if (org && org.n > P.pic) P.pic = org.n;
    publier(P);
    raccourcirEvenements(P);
  }
  // fin de partie : les événements qui n'ont pas tenu dans la dernière trame partent dans des trames du même état,
  // publiées chaque fois que le lecteur prend la précédente (prendreTrame)
  P.suite = !auDela && issueDecidee(P);
  return joues;
}

/** `{ buffer, tic }` de la trame publiée non prise (celle du dernier tic joué), ou null ; son tampon est prêté au lecteur. */
export function prendreTrame(P) {
  if (P.publie < 0) return null;
  let prets = 0; for (let k = 0; k < TAMPONS; k++) prets += P.prete[k] ? 1 : 0;
  if (prets >= PRETS_MAX) throw new RangeError(`partie : le lecteur tient déjà ${PRETS_MAX} trames (rendreTrame d'abord)`);
  const r = P.publie, tic = P.publieTic;
  P.prete[r] = true; P.publie = -1;
  validerEvenements(P.ecrivain, P.publieN); P.publieN = 0;
  if (P.suite && evenementsEnAttente(P.ecrivain) > 0) publier(P);
  return { buffer: P.tampons[r], tic };
}

/** Rend au jeu un tampon prêté par prendreTrame : il redevient libre. */
export function rendreTrame(P, buffer) {
  const r = P.tampons.indexOf(buffer);
  if (r < 0 || !P.prete[r]) throw new RangeError('partie : ce tampon n\'est pas prêté');
  P.prete[r] = false;
}

// ---------------------------------------------------------------- lectures

/** `{ etat : 'enCours' | 'gagne' | 'perdu', tic (dernier tic joué, −1 avant le premier), cause, pic }`. */
export function etatPartie(P) {
  const L = P.monde.etat.lieu, issue = L ? L.issue : { etat: 'enCours', cause: null };
  return { etat: issue.etat, tic: P.monde.tic - 1, cause: issue.cause, pic: P.pic };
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

const NUMERO_DU_LIEU = { gisementRevele: 'gisement', floconTenu: 'gisement', gisementAtteint: 'numero', gisementEpuise: 'numero' };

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
export function journal(P) { return P.journal.map(e => ({ tic: e.tic, commande: e.commande !== null && typeof e.commande === 'object' ? { ...e.commande } : e.commande })); }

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
  let nom, graine, pic, journalPartie, inst;
  if (sauvegarde instanceof ArrayBuffer) ({ nom, graine } = enteteCreux(sauvegarde));
  else if (sauvegarde && typeof sauvegarde === 'object' && sauvegarde.version === 1) ({ lieu: nom, graine } = sauvegarde);
  else throw erreur('ni un état de partie ni un instantané');
  const nomSource = estLieu(source) ? source.nom : source && source.scene;
  if (nom !== nomSource) throw erreur(`sauvegarde du lieu « ${nom} », la partie est « ${nomSource} »`);
  const b = construire(source, graine, sauvegarde instanceof ArrayBuffer ? undefined : sauvegarde.monde.bruitLongueur);
  if (sauvegarde instanceof ArrayBuffer) {
    const l = lireCreux(b.monde, sauvegarde);
    pic = l.pic; journalPartie = l.journal; inst = l.instantane;
  } else { pic = sauvegarde.pic; journalPartie = sauvegarde.journal; inst = sauvegarde.monde; }
  restaurer(b.monde, inst);
  const P = nouvellePartie(source, b);
  P.pic = pic;
  for (const e of journalPartie) P.journal.push({ tic: e.tic, commande: e.commande });
  inscrireRejeu(P, queue);
  return P;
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
