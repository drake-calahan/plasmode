// I5-carmin-b (cahier du jalon 3, décision 145 h, suite 21 de la décision 146) : l'écran de Carmin après la contre-épreuve
// d'I5-carmin et les points D1 à D8 de son rapport.
//   (1) m1 de contre-i5-carmin : la bulle de la Citerne ne s'ouvre pas sur un site mûr qui n'est pas du joueur (a3 = 2) ;
//   (2) m2 de contre-i5-carmin : la règle de la page (acte II, grammaire d'U1, bulles, lieuEcran, portrait U1) est une
//       fonction de page.js (reglesPage), éprouvée ici, que principal.js appelle ;
//   (3) D1 : la page fait décider le Scripté sur la trame du tic 0, comme l'arène (decideAuChargement de page.js, appelé
//       par principal.js) ; la sonde carmin-page-i5 joue la page : ses commandes du tic 1 sont celles de l'arène ;
//   (4) D5 : Carmin a sa couleur, un rouge carmin, distinct du bleu d'Azur et de l'or du joueur (la peau, souche 3) ;
//   (5) D6 : la Lampe de l'observateur ne prend jamais le panneau Menace tant qu'un raid est annoncé ou en cours ;
//   (6) la barre d'objectif ne montre que le stock rapporté à 100 P ; les colonies restent en pastilles ;
//   (7) D8 : la grammaire d'U1 en portrait à Carmin : les panneaux Objectif (100 P, 60 P) et Menace au-dessus du disque,
//       sans chevauchement ; le portrait de l'acte I ne change pas (décision 128) ;
//   (8) D4 : les bancs passent la graine de leur requête (tools/banc/seance-banc.mjs, lu par les trois bancs) ;
//   (9) D1 de L3-4, voie P2 : [Remplacer] sur la feuille de l'épingle, même quand un jeton est libre (controle.js, la
//       feuille du HUD) ; l'automate à l'écran le joue quand un jeton est libre (ecran.js) ;
//  (10) D3 : la logique écrit etat.lieu.lampeEvitee à la chute de la lampe qui brûle (forme gisement) : 1 si plus de la
//       moitié des cellules du joueur qui étaient dans le disque annoncé en sont sorties ; la clé n'est écrite que si le
//       joueur avait des cellules dans le disque à l'annonce (les journaux du J2 gardent leurs empreintes) ; la campagne
//       la porte de La lampe à Carmin.
//  (Corrections après contre-i5-carmin-b) (9 d) : sans la notion appel, la feuille de l'épingle au HUD n'offre pas
//       [Remplacer] (m2, X8) ; (10 c) : lampeZone compte tout le disque annoncé, et un disque de n0 pair dont la moitié
//       tout juste reste donne 0 (m1, A11 ; m2, X11) ; (11) : fumée de tools/sondes/lampe-evitee-i5b.mjs, la porte
//       lampeEvitee mesurée sur des parties réelles de La lampe (M1).
// Mutations qui doivent faire échouer ces essais : la condition « site du joueur » de la bulle Citerne ôtée ; principal.js
// sans reglesPage ; le tic 0 sans décision ; la branche carmin du shader ôtée ; la Lampe avant l'épingle du raid ; la barre
// lue d'OA_PROGRES ; le portrait sans panneaux ; un banc qui pose graine 2 ; [Remplacer] sans attente de cible ; l'automate
// qui glisse au lieu du bouton quand un jeton est libre ; lampeEvitee à 1 quand la moitié reste ; la clé écrite sans
// cellule dans le disque ; (après contre-i5-carmin-b) le HUD qui offre [Remplacer] sans la notion appel ; le disque compté
// au rayon 0.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { creerRencontres } from '../src/interface/rencontres.js';
import { creerLecteur, ETATS_SITE, EVENEMENTS, GENRES_INTENTION, GENRES_ANNONCE } from '../src/interface/lecteur-trame.js';
import { disposition, modeleHud, marqueurMenace, feuilleDe, creerHud } from '../src/interface/hud.js';
import { creerEcranJ2 } from '../src/interface/ecran-j2.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../src/interface/camera.js';
import { creerControle } from '../src/interface/controle.js';
import { creerAutomateEcran } from '../src/interface/automates/ecran.js';
import { LIEUX_CAMPAGNE, LIEUX_ACTE_I } from '../src/jeu/campagne.js';
import { creerPartie, avancerPartie, prendreTrame, rendreTrame } from '../src/jeu/partie.js';
import { ecranDuLieu, creerSeance } from '../src/jeu/page.js';
import { jouerScripte } from '../tools/automates/scriptes.mjs';
import { jouerPage } from '../tools/sondes/carmin-page-i5.mjs';
import { configurerObservateur, effetsDates, accumuler, finDeRonde } from '../src/logique/observateur.js';
import { mourir } from '../src/logique/corps.js';
import { mondeDessin, vivant, coeur } from './aides-structures.mjs';
import { fabriquerTrame } from './aides/fabrique-trame.mjs';
import { trameEveil, goutte, segment } from './aides/eveil-trame.mjs';
import { creerDocument, role, visible } from './aides/dom.mjs';

const RACINE = new URL('..', import.meta.url).pathname;
const lire = f => JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8'));
const source = f => readFileSync(new URL(f, import.meta.url), 'utf8');
const CARMIN = lire('../src/logique/lieux/carmin.json');
const NOTIONS = [...CARMIN.notions, ...(CARMIN.aides ?? [])];
const R = LIEUX_CAMPAGNE.indexOf('carmin');
const CARTE = ['############', '#1111......#', '#1111......#', '#11........#', '#..........#', '#..........#', '#..........#', '############'];
const coupe = (a, b) => Math.max(0, Math.min(a.x + a.l, b.x + b.l) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

test('I5-carmin-b (1), m1 : la bulle de la Citerne ne s\'ouvre pas sur un site mûr d\'une rivale (a3 = 2), elle s\'ouvre sur celui du joueur', () => {
  // (refondu, lot T2b-14 : la bulle se tait quand le site n'attend plus sa carte ; il est donc dans la trame, mûr. Forme d'avant : la trame sans `j3`, l'événement seul)
  const vue = org => creerLecteur().lire(fabriquerTrame({ carte: CARTE, tic: 2400, evenements: [{ type: EVENEMENTS.siteMur, a1: 0, a2: 1, a3: org }], j3: { sitesOrgane: [[0, 0, 2, 3, 10, 0, ETATS_SITE.mur]] } }));
  const rivale = creerRencontres({ vues: 0, lieu: 'carmin', notions: NOTIONS });
  rivale.trame(vue(2), 1, {});
  assert.notEqual(rivale.bulle()?.id, 'citerne', 'le site mûr de Carmin n\'ouvre pas la bulle de la Citerne');
  const joueur = creerRencontres({ vues: 0, lieu: 'carmin', notions: NOTIONS });
  joueur.trame(vue(1), 1, {});
  assert.equal(joueur.bulle()?.id, 'citerne');
});

test('I5-carmin-b (2), m2 : la règle de la page (reglesPage de page.js) — acte II, U1, bulles, lieuEcran, portrait U1 — lue par principal.js', async () => {
  const { reglesPage } = await import('../src/jeu/page.js');
  assert.equal(typeof reglesPage, 'function');
  // le J1 : la grammaire d'U1 (paysage), ni bulles ni lieuEcran (ce sont des J2)
  assert.deepEqual({ ...reglesPage({ j2: false, rang: -1 }) }, { acteII: false, u1: true, rencontres: false, lieuEcran: false, portraitU1: false });
  for (let r = 0; r < LIEUX_CAMPAGNE.length; r++) {
    // (refondu au lot S1-1d, SPEC S1 § 3.5 : Le dédale aussi. Forme d'avant : « u1 = !acteII || n === 'carmin' »)
    const n = LIEUX_CAMPAGNE[r], acteII = r >= LIEUX_ACTE_I.length, u1 = !acteII || n === 'carmin' || n === 'dedale';
    assert.deepEqual({ ...reglesPage({ j2: true, rang: r }) }, { acteII, u1, rencontres: u1, lieuEcran: u1, portraitU1: acteII && u1 }, n);
  }
  assert.equal(reglesPage({ j2: true, rang: R }).portraitU1, true, 'Carmin : la grammaire d\'U1 aussi en portrait (D8)');
  // (refondu au lot S1-1d ; forme d'avant : « .u1, false, 'Le dédale garde l'écran de son I5' »)
  assert.equal(reglesPage({ j2: true, rang: LIEUX_CAMPAGNE.indexOf('dedale') }).u1, true, 'Le dédale à la grammaire d\'U1 (S1 § 3.5)');
  // principal.js lit cette règle, et elle seule (forme d'avant : « const U1 = !J2 || !acteII || grammaireU1(LIEUX_CAMPAGNE[rangJ2]); »)
  const p = source('../src/jeu/principal.js');
  assert.match(p, /const regles = reglesPage\(\{ j2: J2, rang: rangJ2 \}\)/);
  assert.match(p, /const acteII = regles\.acteII;/);
  assert.match(p, /const U1 = regles\.u1;/);
  assert.match(p, /const rencontres = regles\.rencontres \?/);
  assert.match(p, /const lieuEcran = regles\.lieuEcran \? ecranDuLieu\(lieu\) : null;/);
  assert.doesNotMatch(p, /grammaireU1\(/, 'la règle n\'est plus écrite dans la page');
  // (refondu à la tâche S1-2c1 : la disposition reçoit aussi les places de la barre d'ordres et si [Carnet] se montre ; forme d'avant :
  // « /hud\.disposer\(w, h, \{ u1: U1, portraitU1: regles\.portraitU1 \}\)/ »)
  assert.match(p, /hud\.disposer\(w, h, \{ u1: U1, portraitU1: regles\.portraitU1, barre, carnetPage: carnetMontre\(rangJ2\) \}\)/);
});

test('I5-carmin-b (3), D1 : la page fait décider le Scripté sur la trame du tic 0, comme l\'arène — mêmes commandes au tic 1', async () => {
  const { decideAuChargement, creerConseil } = await import('../src/jeu/page.js');
  assert.equal(typeof decideAuChargement, 'function');
  const P = creerPartie(CARMIN, { graine: 2 });
  avancerPartie(P, 1);
  const T = prendreTrame(P), v0 = creerLecteur().lire(T.buffer.slice(0));
  rendreTrame(P, T.buffer);
  assert.equal(v0.tic, 0);
  const C = creerConseil('carmin');
  assert.equal(decideAuChargement(C, v0), true, 'un Scripté, la trame du tic 0 : il décide');
  assert.equal(decideAuChargement(null, v0), false, 'sans Scripté, rien');
  assert.equal(decideAuChargement(C, { ...v0, tic: 600 }), false, 'une partie reprise plus tard : la boucle décide, pas le chargement');
  // principal.js : après la création du conseil et de decider(), la décision du chargement (forme d'avant : aucune ; la
  // page jouait le tic 0 au chargement sans décision, D1 d'I5-carmin)
  const p = source('../src/jeu/principal.js');
  assert.match(p, /if \(decideAuChargement\(conseil, vue\)\) decider\(\);/);
  assert.ok(p.indexOf('if (decideAuChargement(conseil, vue)) decider();') > p.indexOf('function decider()'));
  // la sonde de la page (carmin-page-i5, Scripté de page.js) contre l'arène (tools/automates/scriptes.mjs) : les commandes
  // soumises au tic 1, sur la trame du tic 0, sont les mêmes
  const page = jouerPage(2, { fin: 3 }).commandes.filter(c => c.tic === 1).map(c => c.commande);
  const arene = jouerScripte('carmin', { graine: 2, duree: 3 }).journal.filter(c => c.tic === 1).map(({ commande }) => { const { org, ...c } = commande; void org; return c; });
  assert.ok(arene.length > 0, 'l\'arène décide au tic 0');
  assert.deepEqual(page, arene);
});

test('I5-carmin-b (4), D5 : la peau peint Carmin (souche 3) d\'un rouge carmin, distinct du bleu d\'Azur et de l\'or du joueur', () => {
  const r = source('../src/render.js');
  const vec = s => s.split(',').map(Number);
  const m = r.match(/if\(souche > 2\.5 && souche < 3\.5\)\{ cD = vec3\(([^)]+)\); cM = vec3\(([^)]+)\); cH = vec3\(([^)]+)\); \}/);
  assert.ok(m, 'une palette pour la souche 3 (Carmin) dans COMPOSE_PEAU_FS');
  const az = r.match(/if\(souche > 1\.5 && souche < 2\.5\)\{ cD = vec3\(([^)]+)\); cM = vec3\(([^)]+)\);/);
  const [cD, cM, cH] = [m[1], m[2], m[3]].map(vec), azur = vec(az[2]), joueur = [1.0, 0.6, 0.05];
  // la teinte (degrés) d'une couleur RVB
  const teinte = ([R, G, B]) => {
    const M = Math.max(R, G, B), n = Math.min(R, G, B), d = M - n;
    if (d === 0) return 0;
    const h = M === R ? ((G - B) / d) % 6 : M === G ? (B - R) / d + 2 : (R - G) / d + 4;
    return (h * 60 + 360) % 360;
  };
  const ecart = (a, b) => { const d = Math.abs(teinte(a) - teinte(b)) % 360; return Math.min(d, 360 - d); };
  // le carmin : rouge dominant, un peu de bleu, presque pas de vert ; sa teinte entre 330° et 360°
  assert.ok(cM[0] >= 0.7 && cM[1] <= 0.2 && cM[2] > cM[1] && cM[2] <= 0.4, `cM ${cM}`);
  assert.ok(teinte(cM) >= 330, `teinte ${teinte(cM).toFixed(0)}°`);
  assert.ok(ecart(cM, azur) >= 90, `loin du bleu d'Azur : ${ecart(cM, azur).toFixed(0)}°`);
  assert.ok(ecart(cM, joueur) >= 40, `loin de l'or du joueur : ${ecart(cM, joueur).toFixed(0)}°`);
  assert.ok(cD.every((c, k) => c <= cM[k]) && cH.every((c, k) => c >= cM[k]), 'sombre, moyen, chaud dans l\'ordre');
});

test('I5-carmin-b (5), D6 : la Lampe ne prend pas le panneau Menace tant qu\'un raid est annoncé ou en cours ; sans raid, elle le prend', () => {
  const e = ecranDuLieu(CARMIN);
  const LAMPE = [GENRES_ANNONCE.lampe, 3600, 5400, 6000, 0, 6, 4, 0, 0, 0, 0, 0], ALLUMEE = [GENRES_ANNONCE.lampe, 1800, 3600, 4200, 0, 6, 4, 0, 0, 0, 0, 1];
  const vue = (tic, j2) => creerLecteur().lire(fabriquerTrame({ carte: CARTE, tic, j2: { observateur: [8, 1, 1, 5399, 300, 12, 40, 0], ...j2 } }));
  // une lampe annoncée, sans raid : la Lampe (refondu au lot T3-6 : celle qui s'allume au tic 5 400 ne s'allume qu'à la fin du lieu, 5 399, et ne prend plus le panneau ; forme d'avant : LAMPE au tic 4 000)
  assert.equal(marqueurMenace(vue(2000, { annonces: [[GENRES_ANNONCE.lampe, 1800, 3600, 4200, 0, 6, 4, 0, 0, 0, 0, 0]] }), e.menaces).genre, 'lampe');
  // un raid annoncé (l'épingle de genre 10 de la rivale) : le raid, la lampe annoncée ou allumée n'y change rien
  for (const a of [LAMPE, ALLUMEE]) {
    const m = marqueurMenace(vue(4000, { annonces: [a], intentionsAutres: [[2, GENRES_INTENTION.raid, 5, 5, 0, 4180]] }), e.menaces);
    assert.equal(m.genre, 'raid', JSON.stringify(m));
    assert.match(m.titre, /^Raid · 0:18$/);
  }
  // en cours (l'effet passé, l'épingle encore là) : « Raid en cours », pas la Lampe
  const enCours = marqueurMenace(vue(4300, { annonces: [ALLUMEE], intentionsAutres: [[2, GENRES_INTENTION.raid, 5, 5, 0, 4180]] }), e.menaces);
  assert.equal(enCours.genre, 'raid');
  // le Scalpel garde sa place (la décision ne parle que de la Lampe)
  const sc = marqueurMenace(vue(4000, { annonces: [[GENRES_ANNONCE.prelevement, 3900, 4100, 4200, 0, 6, 4, 3, 0, 0, 0, 0]], intentionsAutres: [[2, GENRES_INTENTION.raid, 5, 5, 0, 4180]] }), e.menaces);
  assert.equal(sc.genre, 'scalpel');
});

// une trame de Carmin : 10 cellules du joueur à 2 P (CP_STOCK), un cœur de 12 P ; les colonies 7 et 8 vues (N 80 et 50) ;
// l'objectif de type stock au champ 44, son progrès logique 457 (la moitié stock, la moitié colonies)
function vueStock({ colonies = [80, 50], stock = 2, tresorP = 12, tic = 600, progres = 457 } = {}) {
  const gis = [{ numero: 0, x: 8, y: 2, reste: 100, rayon: 2 }, { numero: 7, x: 8, y: 5, reste: 0, rayon: 2, tenu: true }, { numero: 8, x: 4, y: 5, reste: 0, rayon: 2, tenu: true }];   // (T3-6, décision 279 d : tenues ; forme d'avant : sans `tenu`)
  return creerLecteur().lire(fabriquerTrame({
    carte: CARTE, tic, revele: true, gisements: gis, coeurs: [{ x: 1, y: 1, tresor: [10, tresorP, 0], plafond: [120, 60, 0] }],
    j3: { cellulesP: () => [0, 0, stock], retenue: [null, ...colonies.map(n => [1, 4, n, 80, -1, 4])], objectifActe: [7, progres, 0, 75, 0, 0, 0, 5400] },   // (décision 267 ; avant, 90, et 100 et 7 200 avant la 263)
    // (refondu au lot S1-1d, S1-06 : la grandeur du champ 49 ; forme d'avant : sans `s1`, la somme refaite par l'écran)
    s1: { budget: [0, 0, 0, 10 * stock + tresorP] },
  }));
}
function modele(v, { largeur = 823, hauteur = 707, portraitU1 = false } = {}) {
  const d = disposition(largeur, hauteur, { j2: true, u1: true, portraitU1 }), c = creerCamera({ largeur: v.W, hauteur: v.H, j2: true });
  redimensionner(c, largeur, hauteur); poserBoite(c, { cx: v.W / 2, cy: v.H / 2, rayon: Math.min(v.W, v.H) / 2 - 2 });
  return modeleHud({ vue: v, etat: {}, camera: c, disposition: d, notions: NOTIONS, lieuEcran: ecranDuLieu(CARMIN) }, undefined);
}

// (décision 267 b, lot T3-6 : le but est 75 P. Formes d'avant, à 90 P (263) : 356, 356, 578 ; à 100 P : 320, 320, 520, et 10 × (100 − manque) pour la vraie partie)
test('I5-carmin-b (6) : la barre d\'objectif ne montre que le stock rapporté à 75 P ; les colonies restent en pastilles', () => {
  // 10 × 2 P + 12 P = 32 P sur 75 : 42,7 % (forme d'avant : la barre lisait OA_PROGRES, 0,5·S/100 + 0,5·N/60, ici 457)
  const p = modele(vueStock()).bandeau.panneau;
  assert.equal(p.progres, 427);
  assert.deepEqual({ ...p.pastilles }, { faites: 1, total: 2 });
  // les colonies ne bougent pas la barre ; le stock, si
  assert.equal(modele(vueStock({ colonies: [90, 90], progres: 900 })).bandeau.panneau.progres, 427);
  assert.equal(modele(vueStock({ stock: 4 })).bandeau.panneau.progres, 693);
  // au-delà de 75 P, pleine ; sans P, vide
  assert.equal(modele(vueStock({ stock: 20 })).bandeau.panneau.progres, 1000);
  assert.equal(modele(vueStock({ stock: 0, tresorP: 0 })).bandeau.panneau.progres, 0);
  // à 0:00 d'une vraie partie : la barre dit le stock de la goutte, rien d'autre (le chiffre est au rapport, écart au
  // directeur : la goutte porte déjà du P, la barre ne part pas de 0 %)
  const P = creerPartie(CARMIN, { graine: 1 });
  avancerPartie(P, 1);
  const T = prendreTrame(P), v = creerLecteur().lire(T.buffer.slice(0));
  rendreTrame(P, T.buffer);
  const r = modele(v).bandeau.panneau, manque = Number(r.etape.match(/(\d+) P/)[1]);
  assert.ok(Math.abs(r.progres - 1000 * (75 - manque) / 75) <= 12, `${r.etape} : ${r.progres / 10} %`);
});

test('I5-carmin-b (7), D8 : la grammaire d\'U1 en portrait à Carmin — Objectif (75 P, 60 P) et Menace au-dessus du disque, sans chevauchement ; l\'acte I inchangé', () => {
  const L = 369, H = 905, avant = disposition(L, H, { j2: true, u1: true }), d = disposition(L, H, { j2: true, u1: true, portraitU1: true });
  assert.equal(avant.panneaux, false, 'le portrait de l\'acte I garde sa disposition (décision 128)');
  assert.equal(d.panneaux, true);
  assert.equal(d.u1, false, 'le reste d\'U1 (Économie, carnet, légende) reste au paysage');
  // le paysage ne change pas avec l'option
  assert.deepEqual(disposition(1400, 966, { j2: true, u1: true, portraitU1: true }).places, disposition(1400, 966, { j2: true, u1: true }).places);
  const P = d.places, O = P.objectif, M = P.menace, D = d.disque;
  for (const [n, q] of [['objectif', O], ['menace', M]]) {
    assert.ok(q.x >= 0 && q.x + q.l <= L, `${n} dans la largeur : ${JSON.stringify(q)}`);
    assert.ok(q.y >= 120, `${n} sous les étages et les puces des nutriments (y 120) : ${JSON.stringify(q)}`);
    assert.ok(q.y + q.h <= D.cy - D.rayon, `${n} au-dessus du disque : ${JSON.stringify(q)} ; disque ${JSON.stringify(D)}`);
    assert.ok(q.l >= 160 && q.h >= 120, `${n} assez grand pour quatre lignes : ${JSON.stringify(q)}`);
    for (const a of ['addition', 'tresor', 'alterne']) assert.equal(coupe(q, P[a]), 0, `${n} ∩ ${a}`);
  }
  assert.equal(coupe(O, M), 0, 'Objectif ∩ Menace');
  assert.ok(P.feuille.h >= 160, `la feuille garde de quoi lire : ${P.feuille.h} px`);
  assert.equal(d.marges.haut, D.cy - D.rayon);
  // le modèle au portrait : le panneau Objectif dit 75 P (90 avant la décision 267, 100 avant la 263) et 60 P ; le panneau Menace a son titre
  const m = modele(vueStock(), { largeur: L, hauteur: H, portraitU1: true }), p = m.bandeau.panneau;
  assert.ok(p, 'le panneau Objectif');
  assert.match(p.but, /75 P/);
  assert.match(p.condition, /60\u00a0P/);   // (T3-6, vu à 390 × 844 : « P » passait seul à la ligne ; forme d'avant : une espace simple)
  // la page (DOM) : comme principal.js, hud.disposer puis ecranJ2.disposer ; le panneau Objectif montré, la classe u1 de
  // l'objectif et de la menace
  const document = creerDocument(), controle = { bouton: () => true, etat: () => ({}) };
  const hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle });
  // (forme d'abord écrite : « { u1: false, portraitU1: true } » aux deux appels — erreur de l'essai lui-même : principal.js
  // passe { u1: U1, portraitU1 } avec U1 = reglesPage(…).u1, vrai à Carmin, comme la disposition ci-dessus)
  hud.disposer(L, H, { u1: true, portraitU1: true });
  const dj = ecran.disposer(L, H, { u1: true, portraitU1: true });
  assert.equal(dj.panneaux, true);
  const v = vueStock({ tic: 0 }), c = creerCamera({ largeur: v.W, hauteur: v.H, j2: true });
  redimensionner(c, L, H, dj.marges); poserBoite(c, { cx: v.W / 2, cy: v.H / 2, rayon: 4 });
  const mm = modeleHud({ vue: v, etat: {}, camera: c, disposition: dj, notions: NOTIONS, lieuEcran: ecranDuLieu(CARMIN) });
  hud.image(mm); ecran.image(mm, v, c, {});
  const ob = role(document.body, 'objectif'), me = role(document.body, 'menace');
  assert.ok(visible(ob));
  assert.match(ob.className, /\bu1\b/);
  assert.match(ob.textContent, /75 P/);
  assert.match(ob.textContent, /60\u00a0P/);
  assert.match(me.className, /\bu1\b/);
  // (refondu à la tâche S1-2c2, décision 164 h : l'écran écrit une espace insécable avant « : », « ? » et « ! » ; forme d'avant : /Carmin : raids dans 6:00/)
  // (refondu au lot T3-6 : la Menace dit la coupe, plus le raid qui ne vient pas ; forme d'avant : /Carmin\u00a0: raids dans 6:00/)
  assert.match(me.textContent, /Carmin veut te couper/);
});

test('I5-carmin-b (7 b), D8 : en portrait sous les panneaux d\'U1, les boutons que le HUD place (Lentille, −, +, temps) descendent avec le disque, comme Pouls et Lame', () => {
  // vu sur la capture carmin-369-g26-02-debut.png de ce lot : hud.disposer (sans j2) laissait Lentille, −, + et Pause à
  // y 449, sur le disque descendu à 264 ; Pouls et Lame (ecran-j2.js, avec j2) étaient à 641
  const L = 369, H = 905, j2 = disposition(L, H, { j2: true, u1: true, portraitU1: true }), hud = disposition(L, H, { u1: true, portraitU1: true });
  const bas = j2.disque.cy + j2.disque.rayon;
  for (const n of ['lentille', 'moins', 'plus', 'temps', 'pause', 'vitesse']) {
    assert.deepEqual(hud.places[n], j2.places[n], n);
    assert.ok(hud.places[n].y >= bas, `${n} sous le disque : ${JSON.stringify(hud.places[n])}, disque jusqu'à ${bas}`);
  }
  assert.deepEqual(hud.disque, j2.disque);
  assert.deepEqual(hud.marges, j2.marges);
  // sans portraitU1, le HUD du portrait ne change pas
  assert.deepEqual(disposition(L, H, { u1: true }).places, disposition(L, H, { u1: true, portraitU1: false }).places);
});

test('I5-carmin-b (8), D4 : les bancs passent la graine de leur requête (tools/banc/seance-banc.mjs)', async () => {
  const { graineDeRequete, seanceBanc } = await import('../tools/banc/seance-banc.mjs');
  assert.equal(graineDeRequete('?mute&touch&banc&campagne=1&lieu=carmin&graine=26&automate=scripte'), 26);
  assert.equal(graineDeRequete('mute&banc&lieu=detour&graine=7'), 7);
  assert.equal(graineDeRequete('mute&banc&lieu=detour'), 1, 'sans graine dans la requête : celle de la page (lireAdresse, 1)');
  assert.throws(() => graineDeRequete('graine=x'), RangeError);
  const lieux = Object.fromEntries([...LIEUX_ACTE_I, 'dedale', 'carmin'].map(n => [n, lire(`../src/logique/lieux/${n}.json`)]));
  const s = seanceBanc({ requete: '?banc&lieu=carmin&graine=26', lieux, lieu: 'carmin' });
  assert.equal(s.graine, 26);
  assert.equal(s.seul, '26', 'la clé « seul » de la session porte la graine (creerSeance({ bloc, seul }))');
  assert.equal(s.bloc, Buffer.from(creerSeance({ lieux, lieu: 'carmin', graine: 26, titre: true }).bloc()).toString('base64'));
  // rejoué comme la page : la séance du bloc et de « seul » joue la graine 26
  const t = creerSeance({ lieux, bloc: new Uint8Array(Buffer.from(s.bloc, 'base64')).buffer, titre: true, seul: Number(s.seul) });
  assert.equal(t.rang(), R);
  // les trois bancs la lisent (formes d'avant : « graine: 2 » écrit dans chacun ; ui-u1 posait le rang dans « seul »)
  for (const f of ['ui-u1-captures.mjs', 'dedale-l25.mjs', 'i5-carmin-captures.mjs']) {
    const b = source(`../tools/banc/${f}`);
    assert.match(b, /seanceBanc\(\{ requete: await lire\('location\.search'\)/, f);
    assert.doesNotMatch(b, /graine: 2, titre: true/, f);
  }
});

// le banc du contrôle au J2 : la goutte au centre et un bras, une épingle (3) sur le sol en (60, 40), un jeton libre
const CORPS = [...goutte(52, 52), ...segment(55, 52, 66, 52)];
function bancControle(notions = ['appel', 'cran', 'poussee']) {
  const camera = creerCamera({ largeur: 104, hauteur: 104 });
  redimensionner(camera, 823, 707);
  poserBoite(camera, { cx: 52, cy: 52, rayon: 50 });
  const soumis = [];
  const ctl = creerControle({ camera, notions, soumettre: c => soumis.push(c) });
  ctl.trame(creerLecteur().lire(trameEveil({ corps: CORPS, epingles: [{ numero: 3, x: 60, y: 40, t0: 100 }], jetons: { libres: 1 }, tic: 300 })));
  let t = 1000;
  const p = (phase, q) => ctl.gestes.pointeur({ phase, id: 1, x: q.x, y: q.y, t, genre: 'doigt', bouton: 0 });
  const attendre = ms => { t += ms; ctl.image(t, ms / 1000); };
  return {
    ctl, soumis, ecran: (x, y) => versEcran(camera, x + 0.5, y + 0.5),
    toucher(q) { p('bas', q); attendre(50); p('haut', q); attendre(50); },
    glisser(a, c) { p('bas', a); for (let k = 1; k <= 5; k++) { attendre(30); p('bouge', { x: a.x + (c.x - a.x) * k / 5, y: a.y + (c.y - a.y) * k / 5 }); } p('haut', c); attendre(20); },
  };
}

test('I5-carmin-b (9), P2 : [Remplacer] sur la feuille de l\'épingle, un jeton libre — le prochain toucher donne la cible, remplacer est soumis, pas un Appel', () => {
  const b = bancControle();
  b.toucher(b.ecran(60, 40));
  assert.equal(b.ctl.etat().feuille?.genre, 'epingle');
  assert.equal(b.ctl.bouton('remplacerEpingle'), true);
  assert.equal(b.ctl.etat().feuille.cible, 'attente', 'la feuille attend la cible');
  b.toucher(b.ecran(80, 40));
  assert.equal(b.soumis.length, 1, JSON.stringify(b.soumis));
  const c = b.soumis[0];
  assert.equal(c.type, 'remplacer');
  assert.equal(c.epingle, 3);
  assert.ok(Math.abs(c.x - 80) <= 3 && Math.abs(c.y - 40) <= 3, JSON.stringify(c));
  assert.equal(b.ctl.etat().feuille, null, 'la feuille se ferme');
  assert.equal(b.ctl.etat().remplacements, 1);
  // un glisser pendant l'attente l'annule, sans commande
  const g = bancControle();
  g.toucher(g.ecran(60, 40)); g.ctl.bouton('remplacerEpingle');
  g.glisser(g.ecran(55, 52), g.ecran(80, 40));
  assert.notEqual(g.ctl.etat().feuille?.cible, 'attente');
  assert.equal(g.soumis.filter(x => x.type === 'remplacer').length, 0);
  // sans la notion appel, ou une épingle levée : refusé
  const s = bancControle(['cran']);
  s.toucher(s.ecran(60, 40));
  assert.equal(s.ctl.bouton('remplacerEpingle'), false);
  // la feuille de l'épingle au HUD : [Lever], puis [Remplacer]
  const v = creerLecteur().lire(trameEveil({ corps: CORPS, epingles: [{ numero: 3, x: 60, y: 40, t0: 100 }], jetons: { libres: 1 }, tic: 300 }));
  const f = feuilleDe(v, { genre: 'epingle', numero: 3, x: 60, y: 40, leve: false }, { notions: ['appel', 'cran', 'poussee'] });
  // forme d'abord écrite : […, ['poussee', 'Poussée ici']] — erreur de l'essai lui-même (le libellé de la feuille J2 de poussee
  // n'est pas l'objet de ce lot) ; le libellé de poussee est lu dans feuilleDe tel quel, l'ordre et [Remplacer] restent exigés
  assert.deepEqual(f.decisions.map(x => x.nom), ['lever', 'remplacerEpingle', 'poussee']);
  assert.equal(f.decisions[1].texte, 'Remplacer');
  const att = feuilleDe(v, { genre: 'epingle', numero: 3, x: 60, y: 40, leve: false, cible: 'attente' }, { notions: ['appel'] });
  assert.ok(att.pourquoi.some(l => /nouvelle cible/.test(l)), att.pourquoi.join(' | '));
});

test('I5-carmin-b (9 b), P2 : l\'automate à l\'écran joue un Remplacer décidé quand un jeton est libre par [Remplacer] (forme d\'avant : un glisser, devenu un Appel)', () => {
  const W = 12, H = 8;
  const camera = creerCamera({ largeur: W, hauteur: H });
  redimensionner(camera, 823, 707);
  poserBoite(camera, { cx: 6, cy: 4, rayon: 5 });
  const soumis = [], notions = ['appel', 'retenue'];
  const controle = creerControle({ camera, notions, soumettre: c => soumis.push(c) });
  const decider = (o, sortie) => { sortie.length = 0; sortie.push({ type: 'remplacer', epingle: 3, x: 8, y: 2 }); return 1; };
  const automate = creerAutomateEcran({ controle, camera, graine: 1, bruit: 12, notions, decider, parGestes: true });
  const vue = creerLecteur().lire(fabriquerTrame({ carte: CARTE, tic: 659, revele: true, gisements: [{ numero: 0, x: 8, y: 2, reste: 104.25, rayon: 2 }],
    coeurs: [{ x: 1, y: 1, tresor: [40, 12, 0], plafond: [120, 60, 0] }], epingles: [{ numero: 3, x: 6, y: 5 }], jetons: { libres: 1 } }));
  controle.trame(vue);
  automate.trame(vue);
  assert.deepEqual(automate.bilan().jouees, { remplacer: 1 }, JSON.stringify(automate.bilan()));
  assert.equal(soumis.length, 1, JSON.stringify(soumis));
  assert.equal(soumis[0].type, 'remplacer');
  assert.equal(soumis[0].epingle, 3);
  assert.ok(automate.gestes().some(e => e.genre === 'bouton' && e.nom === 'remplacerEpingle'));
});

test('I5-carmin-b (9 c), P2 : sans jeton libre aussi, l\'automate à l\'écran joue un Remplacer sur le corps par [Remplacer] (forme d\'avant : la question du glisser, manquée sur le corps)', () => {
  // la graine 6 de tools/sondes/carmin-ecran-l34.mjs : 5 Remplacer manqués, jetons 0 libre, cible (20, 32) sur le corps ; le
  // toucher d'une cellule du joueur ouvrait sa feuille, aucune question ne venait
  const W = 12, H = 8;
  const camera = creerCamera({ largeur: W, hauteur: H });
  redimensionner(camera, 823, 707);
  poserBoite(camera, { cx: 6, cy: 4, rayon: 5 });
  const soumis = [], notions = ['appel', 'retenue'];
  const controle = creerControle({ camera, notions, soumettre: c => soumis.push(c) });
  const decider = (o, sortie) => { sortie.length = 0; sortie.push({ type: 'remplacer', epingle: 3, x: 3, y: 2 }); return 1; };
  const automate = creerAutomateEcran({ controle, camera, graine: 1, bruit: 12, notions, decider, parGestes: true });
  // un gisement sous le corps (le flocon de la cible), comme à la graine 6
  const vue = creerLecteur().lire(fabriquerTrame({ carte: CARTE, tic: 659, revele: true, gisements: [{ numero: 0, x: 8, y: 2, reste: 104.25, rayon: 2 }, { numero: 1, x: 3, y: 2, reste: 50, rayon: 1 }],
    coeurs: [{ x: 1, y: 1, tresor: [40, 12, 0], plafond: [120, 60, 0] }], epingles: [{ numero: 3, x: 6, y: 5 }], jetons: { libres: 0, pris: 3 } }));
  controle.trame(vue);
  automate.trame(vue);
  assert.deepEqual(automate.bilan().jouees, { remplacer: 1 }, JSON.stringify(automate.bilan()));
  assert.equal(soumis.filter(c => c.type === 'remplacer').length, 1, JSON.stringify(soumis));
  assert.equal(soumis[0].epingle, 3);
  assert.ok(automate.gestes().some(e => e.genre === 'bouton' && e.nom === 'remplacerEpingle'));
});

// un bloc de 480 cellules du joueur, un cœur, le gisement visé du monde (numéro 1) au bord du bloc : la lampe qui brûle
// (`pair`, essai (10 c) : une case du disque laissée vide, (24, 14), et une cellule posée hors du disque, (40, 10) ; le
// corps garde 480 cellules, donc le niveau du laborantin et l'annonce, et le disque en porte 48)
function lampeDessin({ dansLeDisque = true, pair = false } = {}) {
  const d = mondeDessin({ L: 80, H: 60 });
  for (let a = 0; a < 480; a++) { const x = 20 + (a % 20), y = 10 + ((a / 20) | 0); if (!(pair && x === 24 && y === 14)) vivant(d, x, y); }
  if (pair) vivant(d, 40, 10);
  coeur(d, 30, 22);
  const m = d.monde, gx = dansLeDisque ? 24 : 70, gy = dansLeDisque ? 14 : 50;
  for (let y = gy - 2; y <= gy + 2; y++) for (let x = gx - 2; x <= gx + 2; x++) if ((x - gx) ** 2 + (y - gy) ** 2 <= 4) m.gisement[y * m.L + x] = 1;
  m.etat.lieu = { nom: 'lampe' };
  configurerObservateur(m, { type: 'laborantin', plafond: 1, seuilNiveau: 6, lampe: { forme: 'gisement', gisement: 0, rayon: 4, duree: 600, cicatrice: 600 } }, { vigilanceDepart: 8, refLieu: 2000 });
  return { m, org: d.org, gx, gy };
}
function jusqueChute(m, avant = null) {
  m.tic = 1799; effetsDates(m); accumuler(m); finDeRonde(m);
  for (m.tic = 1800; m.tic < 3599; m.tic++) { if (avant && m.tic === 1900) avant(m); effetsDates(m); accumuler(m); }
  effetsDates(m); accumuler(m); finDeRonde(m);
}
const dansDisque = (m, org, gx, gy) => { const r = []; for (let k = 0; k < org.n; k++) { const i = org.liste[k], x = i % m.L, y = (i / m.L) | 0; if ((x - gx) ** 2 + (y - gy) ** 2 <= 16 && !org.etat.coeurs.some(h => h.cellule === i)) r.push(i); } return r; };

test('I5-carmin-b (10), D3 : la logique écrit etat.lieu.lampeEvitee à la chute de la lampe — 1 si plus de la moitié des cellules du disque annoncé en sont sorties', () => {
  // restée : les cellules du disque y sont encore à la chute → 0 (la clé écrite : il y avait des cellules)
  const a = lampeDessin();
  assert.ok(dansDisque(a.m, a.org, a.gx, a.gy).length > 30);
  jusqueChute(a.m);
  assert.equal(a.m.etat.lieu.lampeEvitee, 0);
  // évitée : 100 tics après l'annonce, toutes les cellules du disque meurent, sauf 5 → 1
  const b = lampeDessin();
  const n0 = dansDisque(b.m, b.org, b.gx, b.gy).length;
  jusqueChute(b.m, m => { const D = dansDisque(m, b.org, b.gx, b.gy); for (const i of D.slice(5)) mourir(m, b.org, i); });
  assert.ok(n0 > 30);
  assert.equal(b.m.etat.lieu.lampeEvitee, 1);
  // la moitié tout juste restée n'est pas « plus de la moitié sorties » → 0
  const c = lampeDessin();
  const n = dansDisque(c.m, c.org, c.gx, c.gy).length;
  jusqueChute(c.m, m => { const D = dansDisque(m, c.org, c.gx, c.gy); for (const i of D.slice(Math.ceil(n / 2))) mourir(m, c.org, i); });
  assert.equal(c.m.etat.lieu.lampeEvitee, 0, `${n} cellules, ${Math.ceil(n / 2)} restées`);
  // aucune cellule du joueur dans le disque à l'annonce : la clé n'est pas écrite (l'empreinte des journaux du J2 ne
  // change pas : le joueur n'y est jamais sous la lampe), et l'état du J2 revient au neutre après la chute
  const e = lampeDessin({ dansLeDisque: false });
  jusqueChute(e.m);
  assert.equal('lampeEvitee' in e.m.etat.lieu, false);
  assert.equal(e.m.etatJ2.lampeZone, 0);
  assert.equal(b.m.etatJ2.lampeZone, 0, 'remise à 0 à la chute');
});

test('I5-carmin-b (10 b), D3 : la campagne porte lampeEvitee de La lampe (acte I) au lieu suivant, quand le monde l\'écrit', async () => {
  const { porterDe } = await import('../src/jeu/campagne.js');
  assert.equal(typeof porterDe, 'function', 'porterDe : la porte d\'un lieu fini (exportée pour cet essai)');
  const lampe = lire('../src/logique/lieux/lampe.json');
  const P = creerPartie(lampe, { graine: 1 });
  avancerPartie(P, 1);
  const { mondeDe } = await import('../src/jeu/partie.js');
  const m = mondeDe(P);
  assert.equal(porterDe({ rang: 3, porte: null }, P).lampeEvitee, undefined, 'sans clé écrite, la porte de l\'acte I ne change pas');
  m.etat.lieu.lampeEvitee = 1;
  assert.equal(porterDe({ rang: 3, porte: null }, P).lampeEvitee, 1);
});

// Corrections après contre-i5-carmin-b (m1 et m2) : les mutations A11 (« lampeEvitee à 1 quand la moitié reste », `<`
// changé en `<=`), X8 (le HUD offre [Remplacer] sans la notion appel) et X11 (le disque compté au rayon 0) survivaient à
// (9), (10) et (10 b). Ces essais s'ajoutent ; (9) et (10) restent tels quels.
test('I5-carmin-b (10 c), m1 et m2 de contre-i5-carmin-b : lampeZone compte tout le disque annoncé (rayon 4) ; n0 pair, la moitié tout juste restée → 0, un de moins → 1', () => {
  // le disque entier : 49 cellules du joueur (rayon 4, aucun cœur dedans), et lampeZone les compte toutes à l'annonce
  const a = lampeDessin();
  const n = dansDisque(a.m, a.org, a.gx, a.gy).length;
  let zone = -1;
  jusqueChute(a.m, m => { zone = m.etatJ2.lampeZone; });
  assert.equal(n, 49);
  assert.equal(zone, n, 'lampeZone à l\'annonce : toutes les cellules du disque, hors cœur');
  // n0 pair : le disque dessiné avec une case vide (n0 = 48) ; 24 restées (2·n1 = n0) n'est pas « plus de la
  // moitié sorties » → 0
  const pair = (reste) => {
    const c = lampeDessin({ pair: true });
    const n0 = dansDisque(c.m, c.org, c.gx, c.gy).length;
    let z = -1;
    jusqueChute(c.m, m => { z = m.etatJ2.lampeZone; const D = dansDisque(m, c.org, c.gx, c.gy); for (const i of D.slice(reste)) mourir(m, c.org, i); });
    return { n0, z, cle: c.m.etat.lieu.lampeEvitee, n1: dansDisque(c.m, c.org, c.gx, c.gy).length };
  };
  const moitie = pair(24);
  assert.equal(moitie.n0, 48);
  assert.equal(moitie.z, 48);
  assert.equal(moitie.n1, 24);
  assert.equal(moitie.cle, 0, '24 restées sur 48 : la moitié tout juste, pas « plus de la moitié sorties »');
  const sous = pair(23);
  assert.equal(sous.n1, 23);
  assert.equal(sous.cle, 1, '23 restées sur 48 : plus de la moitié sorties');
});

test('I5-carmin-b (9 d), m2 de contre-i5-carmin-b : sans la notion appel, la feuille de l\'épingle au HUD n\'offre pas [Remplacer]', () => {
  const v = creerLecteur().lire(trameEveil({ corps: CORPS, epingles: [{ numero: 3, x: 60, y: 40, t0: 100 }], jetons: { libres: 1 }, tic: 300 }));
  const nom = notions => feuilleDe(v, { genre: 'epingle', numero: 3, x: 60, y: 40, leve: false }, { notions }).decisions.map(x => x.nom);
  assert.deepEqual(nom(['cran']), ['lever']);
  assert.deepEqual(nom(['cran', 'poussee']), ['lever', 'poussee']);
  assert.deepEqual(nom(['appel', 'cran']), ['lever', 'remplacerEpingle']);
});

// M1 de contre-i5-carmin-b : la porte lampeEvitee mesurée sur des parties réelles de La lampe (tools/sondes/lampe-evitee-i5b.mjs,
// décisions 78 f et 86 j : sa fumée vit ici). Le Scripté de l'arène, avec sa parade, graine 1 : la partie, la lampe qui
// brûle (annonce, chute, comptes du disque), la clé que la logique écrit, la porte et la page qui en sortent, et les
// lectures proposées au directeur (C1, a, b, ab), calculées par la sonde sans toucher la logique.
test('I5-carmin-b (11), M1 de contre-i5-carmin-b : fumée de tools/sondes/lampe-evitee-i5b.mjs — La lampe jouée, la porte lampeEvitee et la page du jour 7 qui en sortent', async () => {
  const { execFileSync } = await import('node:child_process');
  const sortie = execFileSync(process.execPath, [RACINE + 'tools/sondes/lampe-evitee-i5b.mjs', '--graines', '1-1', '--json'], { encoding: 'utf8' });
  const lignes = sortie.trim().split('\n').map(l => JSON.parse(l));
  assert.equal(lignes.length, 2);
  const [p, r] = lignes;
  assert.equal(p.graine, 1);
  assert.equal(p.parade, true);
  assert.equal(p.issue, 'gagne');
  assert.ok(p.lampes.length >= 1, JSON.stringify(p));
  for (const l of p.lampes) {
    assert.ok(l.tAnnonce < l.tEffet && l.tEffet <= p.ticFin, JSON.stringify(l));
    assert.ok(l.n0 >= 0 && l.nMax >= l.n1 && l.nMax >= 0 && l.dMin >= 0, JSON.stringify(l));
  }
  // la page suit la porte ; la porte suit la clé (0 sans clé) ; la clé suit la lecture que le code tient (C1, lot I5-carmin-b)
  assert.equal(p.page, p.porte === 1 ? 'evitee' : 'restee');
  assert.equal(p.porte ?? 0, p.cle ?? 0);
  assert.equal(p.cle, p.lectures.C1);
  for (const c of ['C1', 'a', 'b', 'ab']) assert.ok([0, 1, null].includes(p.lectures[c]), c);
  assert.equal(r.resume, true);
  assert.equal(r.graines, 1);
  assert.equal(r.gagnees, 1);
  assert.equal(r.cleEcrite, p.cle === null ? 0 : 1);
});
