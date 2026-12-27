// PLASMODE v2 — chauffe des chemins rares neufs du corps de l'acte I (cahier du jalon 2, § 7.2, tâche 9 ; J2-43 b).
// Le moteur JavaScript compile une fonction d'après ce qu'il a vu passer ; un chemin jamais pris pendant les premières
// minutes (une coupe étrangère, une entaille, une merci, Dévorer, Épargner, un cœur tué, une Poussée, Rendre) désoptimise
// au premier passage les fonctions du tic qui le portent, et le tic alloue et ralentit le temps qu'elles se recompilent.
// Choix de forme (comme le rodage des structures au J1 et la chauffe de l'évolution, lot E) : une fois par processus, à la
// création ou à la restauration de la première partie (partie.js), chaque chemin se joue au moins une fois sur de petites
// scènes fabriquées, puis quelques tics passent sur elles pour que le tic voie ce qu'il laisse (lysat, cicatrice, reste
// de Poussée, fonte d'une branche rendue, corps délié). Rien n'en reste ailleurs : ses mondes, ses organismes et ses
// événements sont jetés ; la partie a la même empreinte avec ou sans elle (tests/chauffe-corps.test.mjs). Elle ne lit que
// les règles et ne pose aucun point d'appel.

import { creerMonde, avancer, arete, VX, VY, publier } from './monde.js';
import { installerRegles } from './regles.js';
import { creerCorps, naitre, nouveauCoeur } from './corps.js';
import { placerCoeur, composerCorps, partsPromises, COEURS_MAX } from './coeur.js';
import { etapeContacts, REGLAGE_CONTACT, CONTACT } from './contact.js';
import { couperSegment } from './coupe.js';
import { assiegee, evaluerMercis } from './traiter.js';
import { poserGisement } from './sol.js';
import { passeStructures, lireStructures } from './structures/index.js';
import { installerLieu, etapeObjectifs } from './lieux/regle.js';
import { E_PASSE } from './structures/etat.js';
import { sceneDuelMiroir } from './scenes.js';

const compte = { faite: false, coupeEtrangere: 0, entaille: 0, merci: 0, devorer: 0, epargner: 0, coeurTue: 0, poussee: 0, rendre: 0, territoireEgal: 0, siege: 0, promesses: 0, rodageTics: 0, rodageNaissances: 0, rodagePasses: 0 };

/** Ce que la chauffe de ce processus a joué : `{ faite, coupeEtrangere, entaille, merci, devorer, epargner, coeurTue,
 * poussee, rendre, territoireEgal, siege, promesses, rodageTics, rodageNaissances, rodagePasses }` (une copie ; tout à 0 et faite fausse
 * avant elle ; territoireEgal : les cellules libres laissées à personne, à égalité entre deux souches, au dernier tic du
 * territoire ; siege : les relevés d'un corps assiégé ; promesses : les parts lues ; rodage : tics, naissances et passes des structures du rodage du tic). */
export function chauffeCorps() { return { ...compte }; }

/** La chauffe du corps, une fois par processus (les appels suivants ne font rien). */
export function chaufferCorps() {
  if (compte.faite) return;
  compte.faite = true;
  for (const acte of ['devorer', 'epargner']) merciPuisTraiter(acte);
  coupesEtrangeres();
  coeurTue();
  poussee();
  rendre();
  territoireEgal();
  defaites();
  promesses();
  roderTic();
}

// ---------------------------------------------------------------- outils

const executer = (monde, c) => monde.executeurs[c.type](monde, c);

/** Compte les événements du monde, puis les jette. */
function relever(monde) {
  const ev = monde.evenements;
  for (let a = 0; a < ev.length; a++) {
    const e = ev[a];
    switch (e.type) {
      case 'coupe': if (e.attaquant !== undefined && e.attaquant !== e.org) compte.coupeEtrangere++; break;
      case 'entaille': compte.entaille++; break;
      case 'coeurAMerci': compte.merci++; break;
      case 'devore': compte.devorer++; break;
      case 'epargne': compte.epargner++; break;
      case 'coeurPerdu': compte.coeurTue++; break;
      case 'poussee': compte.poussee++; break;
      case 'retracte': compte.rendre++; break;
      default: break;
    }
  }
  ev.length = 0;
}
function jouer(monde, tics) { for (let t = 0; t < tics; t++) { avancer(monde); relever(monde); } }

/**
 * Deux corps au contact (acte I) : le joueur (1) en x 3..9, Azur (2, souche 2) en x 10..16, y 5..9 ; cœurs en (4, 7) et
 * (11, 7) ; tout révélé. Les valeurs posées sont décimales, comme dans une partie.
 */
function deuxCorps() {
  const W = 30, H = 15, monde = creerMonde({ largeur: W, hauteur: H, graine: 2 });
  installerRegles(monde, { structures: false });
  monde.etat.acte = 1;
  const a = creerCorps(monde, { nom: 'joueur', joueur: true, surcharges: { gExploratrice: 0 } });
  const b = creerCorps(monde, { nom: 'azur', surcharges: { gExploratrice: 0 } });
  b.etatJ2.souche = 2;
  for (let y = 5; y <= 9; y++) for (let x = 3; x <= 16; x++) {
    const org = x <= 9 ? a : b, m = x <= 9 ? 1.25 : 2.75, i = y * W + x;
    naitre(monde, org, i, m);
    monde.phi[0][i] = 0.5; monde.provision[0][i] = 0.2 * m;
  }
  placerCoeur(monde, a, 7 * W + 4); placerCoeur(monde, b, 7 * W + 11);
  for (let i = 0; i < monde.N; i++) { a.revele[i] = 1; b.revele[i] = 1; }
  return { monde, a, b, W };
}

// ---------------------------------------------------------------- les chemins

// La merci au pas de contact (six pas de suite où le front du joueur presse la voisine du cœur d'Azur), puis Traiter.
// (décision 71 du cahier du jalon 2 : le point adopté du contact, plus mordant, tue le front d'Azur avant le sixième pas
// de ce montage, et la merci n'était plus jouée ; les six pas se jouent donc à l'échelle du cahier, r0 1, kC 0,1, mordant
// 1, forme d'avant, où la pression dépasse la tenue sans tuer ; le réglage en jeu est rendu ensuite. La chauffe joue le
// chemin, non l'échelle.)
function merciPuisTraiter(acte) {
  const { monde, a, b, W } = deuxCorps(), sK = monde.travail.sK[0];
  const r0 = REGLAGE_CONTACT.r0, kC = REGLAGE_CONTACT.kC, mordant = REGLAGE_CONTACT.mordant, paroiPerte = REGLAGE_CONTACT.paroiPerte;
  REGLAGE_CONTACT.r0 = CONTACT.r0; REGLAGE_CONTACT.kC = CONTACT.kC; REGLAGE_CONTACT.mordant = 1; REGLAGE_CONTACT.paroiPerte = 0;
  try {
    for (let p = 0; p < 6; p++) {
      monde.tic = 1 + 10 * p;
      a.livre.fill(0); b.livre.fill(0);
      for (let y = 5; y <= 9; y++) a.livre[y * W + 9] = 3.5;
      for (let k = 0; k < b.n; k++) sK[b.liste[k]] = 0;
      etapeContacts(monde);
      relever(monde);
    }
  } finally {
    REGLAGE_CONTACT.r0 = r0; REGLAGE_CONTACT.kC = kC; REGLAGE_CONTACT.mordant = mordant; REGLAGE_CONTACT.paroiPerte = paroiPerte;
  }
  monde.tic = 52;
  executer(monde, { type: 'traiter', org: 1, cible: 2, acte });
  relever(monde);
  // le lysat (Dévorer), l'Humeur, les marques à l'étape 15 et une fin de pouls (Épargner)
  jouer(monde, 70);
}

// Une coupe étrangère qui entaille d'abord (arêtes d'Azur de D ≥ 0,5·Dmax), puis tranche au second coup ; la cicatrice.
function coupesEtrangeres() {
  const { monde, a, b, W } = deuxCorps(), Dmax = b.P.Dmax;
  for (let y = 5; y <= 9; y++) {
    const i = y * W + 13;
    for (let k = 0; k < 8; k++) if (VX[k] === 1 && VY[k] === 0) monde.D[arete(monde, i, k)] = 0.75 * Dmax;
  }
  monde.territoire[3 * W + 14] = 1;   // le bout (13,5 ; 3) dans le territoire du joueur
  for (let j = 0; j < a.etat.jetons.length; j++) a.etat.jetons[j].etat = 0;
  const coup = { type: 'couper', org: 1, x0: 13.5, y0: 3, x1: 13.5, y1: 11.5, cible: 2 };
  executer(monde, coup); relever(monde);
  executer(monde, coup); relever(monde);
  jouer(monde, 40);
}

// Un cœur tué hors de Traiter : la cellule du cœur d'Azur coupée, avec un relais promu ; puis celle du relais, sans relais.
function coeurTue() {
  const { monde, b, W } = deuxCorps(), L = W;
  jouer(monde, 12);
  const c = b.etat.coeurs[0].cellule, r = c + 2 * L;
  const H1 = nouveauCoeur(monde.K, r, b.etat.coeurs[0].prochain, 1); H1.tresor[0] = 3.5; b.etat.coeurs.push(H1); monde.tissu[r] = 1;
  b.etat.coeurs[0].tresor[0] = 5.5;
  couperSegment(monde, b, c % L, (c / L) | 0, c % L, (c / L) | 0, 0.5);
  relever(monde);
  const c2 = b.etat.coeurs.length > 0 ? b.etat.coeurs[0].cellule : -1;
  if (c2 >= 0) { couperSegment(monde, b, c2 % L, (c2 / L) | 0, c2 % L, (c2 / L) | 0, 0.5); relever(monde); }
  jouer(monde, 30);
}

// Une Poussée : jeton immobilisé, trésor versé au stock de la cellule du cœur pendant 60 tics, pointes vers l'épingle.
function poussee() {
  const W = 40, H = 30, monde = creerMonde({ largeur: W, hauteur: H, graine: 1 });
  installerRegles(monde, { structures: false });
  monde.etat.acte = 1;
  const a = creerCorps(monde, { nom: 'joueur', joueur: true });
  for (let y = 13; y <= 17; y++) for (let x = 8; x <= 12; x++) naitre(monde, a, y * W + x, 1.25);
  placerCoeur(monde, a, 15 * W + 10);
  a.etat.coeurs[0].tresor[0] = 50.5;
  executer(monde, { type: 'appeler', org: 1, x: 20, y: 15, typeAppel: 'etendue' });
  for (let j = 0; j < a.etat.jetons.length; j++) if (a.etat.jetons[j].etat !== 1) a.etat.jetons[j].etat = 0;
  const n = a.etat.intentions[0].n;
  executer(monde, { type: 'pousser', org: 1, epingle: n });
  relever(monde);
  jouer(monde, 70);
}

// Rendre : un tronc entre deux gisements, cœur à l'ouest, et une branche morte vers le sud, Veine en déclin après trois
// passes (le dessin de J2-06) ; la branche rendue fond pendant quelques secondes.
function rendre() {
  const W = 80, H = 60, monde = creerMonde({ largeur: W, hauteur: H, graine: 1 });
  installerRegles(monde, { structures: {} });
  const org = creerCorps(monde, { nom: 'essai', joueur: true, surcharges: { Dmax: 400 } });
  const vivant = (x, y) => { const i = y * W + x; if (!monde.proprio[i] && !monde.mur[i]) naitre(monde, org, i, 1); return i; };
  const lier = (p, i, D, Q) => {
    const dx = i % W - p % W, dy = ((i / W) | 0) - ((p / W) | 0);
    for (let k = 0; k < 8; k++) if (VX[k] === dx && VY[k] === dy) { const e = arete(monde, p, k); monde.D[e] = D; monde.Qm[0][e] = Q; return e; }
    return -1;
  };
  const veine = (x0, y0, x1, y1, D, Q, sansEmpreinte) => {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1; let p = -1;
    for (let s = 0; s <= n; s++) {
      const i = vivant(Math.round(x0 + (x1 - x0) * s / n), Math.round(y0 + (y1 - y0) * s / n));
      if (p >= 0 && p !== i) { const e = lier(p, i, D, Q); if (sansEmpreinte && e >= 0) monde.empreinte[e] = 0; }
      p = i;
    }
  };
  const grain = (x, y) => {
    poserGisement(monde, { k: 0, x, y, rayon: 2, quantite: 50, richesse: 1.5, odorat: 0 });
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (dx * dx + dy * dy <= 4) vivant(x + dx, y + dy);
  };
  grain(15, 30); grain(55, 30);
  if (org.etat.coeurs.length === 0) org.etat.coeurs.push(nouveauCoeur(monde.K));
  org.etat.coeurs[0].cellule = 30 * W + 15;
  veine(15, 30, 55, 30, 40, 2, false);
  veine(35, 30, 35, 38, 40, 0.05, true);
  for (let k = 0; k < 3; k++) { monde.tic += 10; passeStructures(monde); monde.evenements.length = 0; }
  const S = [], ns = lireStructures(monde, org, S);
  for (let s = 0; s < ns; s++) {
    if (S[s].type !== 'declin') continue;
    executer(monde, { type: 'rendre', org: 1, structure: S[s].id });
    relever(monde);
    break;
  }
  jouer(monde, 40);
}

// Le territoire à égalité (une cellule libre à la même distance de deux souches : à personne), chemin que les autres
// scènes de chauffe ne prennent pas (deux corps collés) : deux corps séparés par un couloir libre de 5 cellules, cœurs à
// la même distance du milieu ; puis les passes du territoire (tics ≡ 1 et 3).
function territoireEgal() {
  const W = 23, H = 13, monde = creerMonde({ largeur: W, hauteur: H, graine: 3 });
  installerRegles(monde, { structures: false });
  monde.etat.acte = 1;
  const a = creerCorps(monde, { nom: 'joueur', joueur: true, surcharges: { gExploratrice: 0 } });
  const b = creerCorps(monde, { nom: 'azur', surcharges: { gExploratrice: 0 } });
  b.etatJ2.souche = 2;
  for (let y = 4; y <= 8; y++) for (let x = 3; x <= 7; x++) {
    for (const [org, xx] of [[a, x], [b, W - 1 - x]]) { const i = y * W + xx; naitre(monde, org, i, 1.25); monde.phi[0][i] = 0.5; monde.provision[0][i] = 0.25; }
  }
  placerCoeur(monde, a, 6 * W + 7); placerCoeur(monde, b, 6 * W + (W - 8));
  jouer(monde, 24);
  for (let i = 0; i < monde.N; i++) if (monde.proprio[i] === 0 && monde.territoire[i] === 0 && monde.travail.marqueTerr !== undefined && egalite(monde, i, W)) compte.territoireEgal++;
}
// (une cellule libre du couloir, à personne, entre deux cellules qui appartiennent l'une au joueur, l'autre à Azur, sur
// sa rangée)
function egalite(monde, i, W) {
  const y = (i / W) | 0, x = i % W, t = monde.territoire;
  let g = 0, d = 0;
  for (let k = x - 1; k >= 0; k--) { const v = t[y * W + k]; if (v !== 0) { g = v; break; } }
  for (let k = x + 1; k < W; k++) { const v = t[y * W + k]; if (v !== 0) { d = v; break; } }
  return g === 1 && d === 2;
}

/**
 * Les défaites d'un lieu (lieux/regle.js, etapeObjectifs : plus de cellule, plus de cœur, fin datée) : la première,
 * souvent tard dans la partie (vers le tic 5 000 de duelMiroir), désoptimisait l'étape (J2-43 b). Chacune est jouée une
 * fois sur un lieu fabriqué, l'étape appelée seule.
 */
function defaites() {
  for (const cas of ['plusDeCellule', 'plusDeCoeur', 'finDatee']) {
    const W = 12, H = 10, monde = creerMonde({ largeur: W, hauteur: H, graine: 3 });
    installerRegles(monde, { structures: false });
    monde.etat.acte = 1;
    const a = creerCorps(monde, { nom: 'joueur', joueur: true });
    if (cas !== 'plusDeCellule') { for (let y = 4; y <= 5; y++) for (let x = 4; x <= 6; x++) naitre(monde, a, y * W + x, 1.25); }
    if (cas === 'finDatee') placerCoeur(monde, a, 4 * W + 5);
    installerLieu(monde, { nom: 'chauffe', fin: cas === 'finDatee' ? monde.tic + 1 : null, objectif: null });
    // (le premier tronc d'un lieu, chemin d'une fois par partie de chercherPremierTronc, joué ici : un tronc « premier »
    // d'une autre souche puis du joueur, publiés à ce tic ; au point du contact de la décision 71, il n'arrive qu'au tic
    // 6 100 de la scène contact et désoptimisait etapeObjectifs, J2-43 b)
    if (cas === 'finDatee') {
      publier(monde, 'structure', { genre: 'premier', org: 2, numero: 1, structure: 'tronc' });
      publier(monde, 'structure', { genre: 'premier', org: 1, numero: 1, structure: 'tronc' });
    }
    etapeObjectifs(monde);
    relever(monde);
  }
}

/**
 * (Décision 203 d du J3) Les parts promises à un second cœur, que la trame lit à chaque tic (coeur.js, partsPromises) : la première, souvent vers le tic 1 500, désoptimisait la lecture
 * (J2-43 b). Une part de trente-six cellules, coupée de son cœur, est lue ici sur chaque chemin : avec un flocon, sans flocon, à quatre cœurs ; vue en entier, à moitié, pas du tout, ou
 * lue par la sienne.
 */
const LECTURES_PROMESSE = 60;
function promesses() {
  for (const cas of ['flocon', 'sansFlocon', 'plein']) {
    const W = 24, H = 12, monde = creerMonde({ largeur: W, hauteur: H, graine: 5 });
    installerRegles(monde, { structures: false }); monde.etat.acte = 1;
    if (cas === 'flocon') poserGisement(monde, { k: 0, x: 15, y: 5, rayon: 1, quantite: 8, richesse: 1.5 });
    const a = creerCorps(monde, { nom: 'joueur', joueur: true }), vues = new Uint8Array(W * H);
    for (let y = 2; y <= 6; y++) for (let x = 2; x <= 6; x++) naitre(monde, a, y * W + x, 1.25);
    for (let y = 3; y <= 8; y++) for (let x = 13; x <= 18; x++) naitre(monde, a, y * W + x, 1.25);
    placerCoeur(monde, a, 4 * W + 4); if (cas === 'plein') for (let k = 1; k < COEURS_MAX; k++) a.etat.coeurs.push(nouveauCoeur(1, 4 * W + 4 + k, 60, 0));
    monde.tic = 9; composerCorps(monde);
    for (let r = 0; r < LECTURES_PROMESSE; r++) {
      if (r % 3 === 1) for (let i = 0; i < vues.length; i++) vues[i] = i % W < 16 ? 1 : 0; else vues.fill(r % 3 === 2 ? 1 : 0);
      compte.promesses += partsPromises(monde, a, r % 4 === 3 ? null : vues);
    }
    relever(monde);
  }
}

/**
 * Rodage du tic (décision 66 du cahier du jalon 2, J2-43 b) : les fonctions appelées une fois par tic (naissances, par
 * exemple) n'étaient compilées par le moteur que vers le tic 2 200 à 2 500 d'une partie, dans la fenêtre du budget
 * (tics 2 000 à 7 000), et la croissance allouait jusque-là à chaque naissance (26 tics de 300 à 400 octets, duelMiroir
 * nourri). Le tic entier, structures comprises, tourne ici RODAGE_TICS tics sur la scène duelMiroir nourrie (deux corps de
 * souches différentes qui croissent et meurent sous leurs gouttes, et se rencontrent) : assez pour que ces fonctions soient
 * compilées avant la première partie, et que plus de 200 naissances y passent (213 sur la graine 2).
 */
const RODAGE_TICS = 2250;
function roderTic() {
  const { monde } = sceneDuelMiroir({ graine: 2, nourri: true }), orgs = monde.organismes.filter(o => o);
  const nees = () => { let n = 0; for (const o of orgs) n += o.etat.nees; return n; }, nees0 = nees();
  jouer(monde, RODAGE_TICS);
  compte.rodageTics += RODAGE_TICS;
  compte.rodageNaissances += nees() - nees0;
  for (const o of orgs) compte.rodagePasses += o.structEtat[E_PASSE];
  siege(monde, orgs[1]);
}

/**
 * Le siège (traiter.js, evaluerMercis et assiegee ; sprint S1, § 2.9) : la merci s'évalue une fois par pas de contact et lit
 * des nombres à virgule (forces, tenue, réserves) ; encore interprétée, elle les met en boîte (768 octets par pas aux
 * tics 601 à 1 011 de Premier contact, tests/alloc-s1.test.mjs). Le rodage du tic la compile, mais sans objectif : le
 * premier pas d'un lieu en siège « sansBreche » la désoptimisait. Elle se joue donc ici, après le rodage et sur son monde
 * (de la forme de celui d'une partie), dans un lieu à cet objectif : le corps visé sur un gisement vide, et nourri d'une
 * seule cellule un pas sur cinq (le siège se rompt avant le sixième pas : aucune merci). Le mot du siège y est une chaîne
 * assemblée, comme celles qu'un lieu lu par JSON ou un instantané restauré portent : une constante du code est d'un autre
 * genre pour le moteur, qui désoptimiserait la comparaison. La seconde moitié se joue sous la donnée `conduite: 1`, où le siège
 * se compte au cœur (décision 162 d, second amendement) : une partie de Premier contact ne prend que ce chemin.
 */
const RELEVES_SIEGE = 1500;
function siege(monde, org) {
  const dernier = org.liste[org.n - 1];
  org.etatJ2.souche = 2;
  installerLieu(monde, { nom: 'chauffe', fin: null, objectif: { type: 'rivale', souche: 2, siege: ['sans', 'Breche'].join(''), breche: { x0: 1, y0: 1, x1: 2, y1: 1 } } });
  for (let a = 0; a < org.n; a++) { const i = org.liste[a]; monde.gisement[i] = 1; for (let k = 0; k < monde.K; k++) monde.reserve[k][i] = 0; }
  for (let r = 0; r < RELEVES_SIEGE; r++) {
    if (2 * r === RELEVES_SIEGE) monde.etatJ2.lieu.conduite = 1;
    monde.reserve[monde.K - 1][dernier] = r % 5 === 4 ? 0.5 : 0;
    evaluerMercis(monde, 0);
    if (assiegee(monde, org)) compte.siege++;
  }
  relever(monde);
}
