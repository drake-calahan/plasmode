// Tâche S1-2c2 (décisions 168 c et d, 169 b du cahier du J3, § 0.50 et § 0.51) : l'écran avoue avant l'ordre ce qu'il ne fera pas, ou ce qu'il
// coûtera. Relevé avant : au contact d'Azur, 43 Morsures sur 100 ne prenaient rien en 15 s, et l'aperçu ne le disait qu'en chiffres
// (docs/v2/s1/lot-164.md) ; « Azur a faim » se lisait au panneau Objectif, pas dans sa feuille ; « Déplacement : 27 pas · coût 0 S » taisait
// les deux minutes quarante d'une marche de faim ; la ligne du sort ne disait plus qu'un cœur affamé s'échappe (165-2).
// 1 et 2. Le fantôme d'une Morsure, fini à un pouls comme les autres, continue jusqu'à 15 s et dit au champ 45 le S qu'elle prendra.
// 3 et 4. Les mots, à la place des chiffres d'abord. 5. La feuille d'Azur. 6 et 7. Le prix et la durée d'un déplacement ; le sort.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-s2c2.mjs.
import './aides/attente-avant-278.mjs';   // (décision 278 a, lot T2b-28) ses parties se rejouent sous l'usure où elles ont été vues ; à importer en premier
import './aides/contact-avant-253.mjs';   // (décision 253 a) ses parties se rejouent sur le lieu où elles ont été vues ; à importer en premier
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as F from '../src/logique/trame-format.js';
import { COMMANDES } from '../src/logique/commandes.js';
import { avancer, soumettre } from '../src/logique/monde.js';
import { creerPartie, avancerPartie, creerJumelle, copierDans, mondeDe, empreintePartie, prendreTrame, rendreTrame } from '../src/jeu/partie.js';
import { FANTOME, lancerFantome, avancerFantome, resultatFantome, annulerFantome, ecrireFantome } from '../src/jeu/fantome.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import * as HUD from '../src/interface/hud.js';
import { creerCamera, redimensionner, poserBoite } from '../src/interface/camera.js';
import { creerRessenti } from '../src/interface/ressenti.js';
import { descriptionEveil } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';
import { vueDe } from './aides/viser-163.mjs';
import { CORPS, AZUR } from './aides/ordres-s2c1.mjs';

const lire = chemin => JSON.parse(readFileSync(new URL(chemin, import.meta.url), 'utf8'));
const TAILLES = [[1400, 966], [823, 707], [390, 844]], net = t => (t ?? '').replaceAll('\u00a0', ' ');
const conforme = t => { const m = relever(net(t)); assert.deepEqual(m, [], decrireManques(t, m)); };
// (refondu à la décision 182 (a) du J3, lot T2b-1a : la Poussée fait son chemin, elle n'aide plus une Morsure ; forme d'avant : « Elle tient ici : ajoute une Poussée »)
const TIENT = 'Elle tient ici : mords un bras plus fin', { disposition, modeleHud, texteFantome, CELLULE_PRISE = NaN } = HUD;

// ---------------------------------------------------------------- 168 (c)

/**
 * Premier contact, le journal de l'essai D2 (sous `conduite: 1`), au tic `tic` : ton corps touche Azur. (refondu, lot T2b-1c, décision 199 b : le journal est refait, l'Appel
 * va droit et le cœur ne marche que sur ordre, comme dans le lieu livré ; ton corps touche Azur vers le tic 2 400. Formes d'avant : `coeurFixe: 0`, le cœur de ce jour-là marchant de
 * lui-même, lot T2b-1a ; et le lieu livré, sans cette donnée)
 */
function partieAu(tic) { const P = creerPartie(lire('../src/logique/lieux/contact.json'), { graine: 1, journal: lire('./donnees/s1-2c2-merci-g1.json').journal }); avancerPartie(P, tic, { auDela: true }); return P; }
const lecteur = creerLecteur();
function trameDuFantome(P, F0) {
  for (let q = prendreTrame(P); q; q = prendreTrame(P)) rendreTrame(P, q.buffer);
  ecrireFantome(P, F0); const q = prendreTrame(P), v = lecteur.lire(q.buffer), r = { acte: Array.from(v.apercuActe), addition: Array.from(v.additionFantome), bits: Array.from(v.fantome), statut: v.pause[1] }; rendreTrame(P, q.buffer); return r;
}
/** Le S que la Morsure prend en `duree` tics (`c` null : celui des Morsures déjà parties), dans une copie où les rivales ne décident plus rien, comme le fantôme. */
function pris(P, c, duree) {
  const J = creerJumelle(P), m = J.monde; copierDans(J, P); for (const e of m.etapes) if (e.nom === 'rivales') { e.periode = 1 << 30; e.phase = -1; }
  const S = () => m.organismes[1].etatJ2.evolution.morsure, avant = S(); if (c !== null) soumettre(m, { ...c, org: 1 });
  for (let t = 0; t < duree; t++) { avancer(m); m.evenements.length = 0; } return S() - avant;
}

test('168 (c) : le fantôme d\'une Morsure finit à un pouls comme avant, puis continue jusqu\'à 15 s et dit au champ 45 le S qu\'elle prendra', () => {
  assert.equal(FANTOME.prise, 150, 'quinze secondes');
  let vus = [0, 0];
  // (le journal de l'essai D2 est refait depuis la décision 161 k, même outil et même graine : les deux Morsures étaient en 51, 59 et 50, 59 ; et de nouveau à la
  // réunion de T2a, décision 186 i, sous la conduite d'Azur de 171 : elles étaient aux tics 1 470 et 1 500, en 54, 57 et 53, 57 ; et après 199 b : 1 440 et 1 560, en 55, 59 et 54, 59 ;
  // et sous la Lame à portée, décision 224 a : 2 760 et 3 840, en 69, 75)
  for (const [tic, x, y] of [[2760, 69, 75], [4200, 69, 75]]) {
    const P = partieAu(tic), avant = empreintePartie(P), c = { type: 'mordre', cible: 2, x, y }, S = pris(P, c, 150);
    const G = lancerFantome(P, c, { mode: 'complet' }); assert.equal(G.refus, 0, `tic ${tic} : la Morsure part`);
    let n = 0; while (!avancerFantome(G, 0).fini) n++;
    assert.equal(G.joues, FANTOME.tics, 'fini à un pouls'); const R = JSON.stringify(resultatFantome(G)), T = trameDuFantome(P, G);
    assert.deepEqual([T.statut, T.acte], [2, [0, 0, 0, 0, 0, 0, 0, 0]], 'l\'aperçu est là ; ce qu\'elle prendra en 15 s ne se sait pas encore');
    for (let k = 0; k < 400 && trameDuFantome(P, G).acte[F.AA_Y] === 0; k++) assert.equal(avancerFantome(G, 0).fini, true, 'l\'aperçu reste fini');
    // (mutation M3, survivante de la première passe : le mot venait au bout d'un pouls, avant que la Morsure ait fini de prendre)
    assert.equal(G.jumelle.monde.tic - mondeDe(P).tic, FANTOME.prise, 'dit au bout des quinze secondes, pas avant');
    const U = trameDuFantome(P, G);
    assert.deepEqual(U.acte, [COMMANDES.mordre, 2, Math.round(1000 * S), 0, 0, 150, 0, 0], `tic ${tic} : ${S} S`);
    assert.deepEqual([JSON.stringify(resultatFantome(G)), U.addition, U.bits, U.statut], [R, T.addition, T.bits, 2], 'l\'aperçu chiffré ne bouge pas');
    assert.equal(empreintePartie(P), avant, 'la partie n\'a pas bougé'); vus[S > 0 ? 0 : 1]++; annulerFantome(G);
    assert.deepEqual(trameDuFantome(P, G).acte, [0, 0, 0, 0, 0, 0, 0, 0], 'annulé, plus rien');
  }
  assert.deepEqual(vus, [1, 1], 'l\'essai a vu une Morsure qui prend et une qui ne prend rien');
});

// (décision 189 a) L'écran dit « portée en calcul » tant que ce champ est vide : il doit finir par se remplir, même quand la Morsure ferait prendre moins que sans
// elle (une autre mord déjà, et la nouvelle lui prend son S). Aucun cas vu sur 215 secondes Morsures de cette partie ; la jumelle est donc retouchée ici.
test('189 (a) : une Morsure qui prendrait moins que rien annonce 0 S : l\'aperçu n\'est jamais « en calcul » pour toujours', () => {
  const P = partieAu(2760), G = lancerFantome(P, { type: 'mordre', cible: 2, x: 69, y: 75 }, { mode: 'complet' });
  while (!avancerFantome(G, 0).fini); G.jumelle.monde.organismes[1].etatJ2.evolution.morsure -= 50;
  for (let k = 0; k < 400 && G.suite; k++) avancerFantome(G, 0);
  assert.equal(G.suite, false, 'il a fini'); assert.deepEqual(trameDuFantome(P, G).acte, [COMMANDES.mordre, 2, 0, 0, 0, 150, 0, 0]); annulerFantome(G);
});

test('168 (c) : le S pris avant l\'ordre ne compte pas : une seconde Morsure annonce ce qu\'elle prendra, elle', () => {
  // (mutation M4, survivante de la première passe : aucune partie de l'essai précédent n'avait encore mordu)
  // (refondu avec le journal de la décision 161 k : tic 1470, en 51, 59 puis en 57, 58, où la seconde ne prenait rien ; ici elle prend ; et avec celui de la
  // décision 186 i : tic 2500, en 67, 38 puis en 68, 37 ; et avec celui de 199 b : tic 1 790, en 53, 59 puis, 100 tics plus loin, en 53, 57)
  // (la première mord encore ici : ce qu'elle prend pendant ces quinze secondes n'est pas à la seconde. Forme d'avant : S = pris(P, b, 150), la première ne prenant plus rien)
  const P = partieAu(2760), c = { type: 'mordre', cible: 2, x: 69, y: 75 }; soumettre(mondeDe(P), { ...c, org: 1 }); avancerPartie(P, 120, { auDela: true });
  const deja = mondeDe(P).organismes[1].etatJ2.evolution.morsure; assert.ok(deja > 0.1, `la première a pris ${deja} S`);
  const b = { type: 'mordre', cible: 2, x: 68, y: 78 }, S = pris(P, b, 150) - pris(P, null, 150), G = lancerFantome(P, b, { mode: 'complet' }); assert.equal(G.refus, 0, 'la seconde part'); assert.ok(S > 1, `elle prend ${S} S`);
  for (let k = 0; k < 400 && trameDuFantome(P, G).acte[F.AA_Y] === 0; k++) avancerFantome(G, 0);
  assert.equal(trameDuFantome(P, G).acte[F.AA_K1], Math.round(1000 * S), `${S} S, sans les ${deja} S d'avant`); annulerFantome(G);
});

// (S1-2c3, contre-s1-2c2.md, m1, E2 : la remise à zéro au lancement n'avait pas d'essai ; sans elle, le premier aperçu dit d'une Morsure ce qu'une autre prenait)
test('168 (c) : un aperçu ne dit jamais la prise de l\'aperçu précédent : ni une autre Morsure, tant que la sienne n\'est pas sue, ni une coupe', () => {
  const P = partieAu(2760), c = { type: 'mordre', cible: 2, x: 69, y: 75 }, G = lancerFantome(P, c, { mode: 'complet' });
  for (let k = 0; k < 400 && trameDuFantome(P, G).acte[F.AA_Y] === 0; k++) avancerFantome(G, 0);
  assert.equal(trameDuFantome(P, G).acte[F.AA_Y], 150, 'la première sait la sienne'); annulerFantome(G);
  for (const d of [{ type: 'mordre', cible: 2, x: 68, y: 74 }, { type: 'couper', x0: 67, y0: 73, x1: 70, y1: 76, cible: 2 }]) {
    const H = lancerFantome(P, d, { mode: 'complet' }); assert.equal(H.refus, 0, d.type);
    assert.deepEqual([...trameDuFantome(P, H).acte], [0, 0, 0, 0, 0, 0, 0, 0], `${d.type} : au lancement, rien n'est encore su`); annulerFantome(H);
  }
});

test('168 (c) : seule une Morsure continue ; un autre acte s\'arrête à un pouls, et une Morsure refusée garde sa raison', () => {
  const P = partieAu(1500);
  for (const c of [{ type: 'couper', x0: 80, y0: 55, x1: 80, y1: 58, cible: 2 }, { type: 'appeler', x: 60, y: 60, typeAppel: 'etendue' }]) {
    const G = lancerFantome(P, c, { mode: 'complet' }); for (let k = 0; k < 200; k++) avancerFantome(G, 0);
    assert.equal(G.jumelle.monde.tic, mondeDe(P).tic + FANTOME.tics, `${c.type} : un pouls`); assert.equal(trameDuFantome(P, G).acte[F.AA_Y], 0); annulerFantome(G);
  }
  const G = lancerFantome(P, { type: 'mordre', cible: 9, x: 50, y: 59 }, { mode: 'complet' }); assert.notEqual(G.refus, 0);
  for (let k = 0; k < 400; k++) avancerFantome(G, 0);
  const a = trameDuFantome(P, G).acte; assert.deepEqual([a[F.AA_CODE], a[F.AA_Y], a[F.AA_RAISON]], [COMMANDES.mordre, 0, G.refus]); annulerFantome(G);
});

/** Azur collée au bout du bras, le jeu arrêté sur l'aperçu fini de `c`, la prise annoncée en S (null : pas encore sue). */
function apercu(prise, c = { type: 'mordre', cible: 2, x: AZUR[0][0], y: AZUR[0][1] }, plus = {}, tics = 150) {
  return vueDe(descriptionEveil({ corps: CORPS, etrangers: AZUR, epingles: [], jetons: { libres: 1 }, coeurs: [{ x: 52, y: 52 }], gisements: [], taches: [], tic: 300, ...plus,
    j2: { ...codeAzur((plus.corps ?? CORPS).length, AZUR.length), pause: [1, 2, 1000, COMMANDES[c.type]], additionFantome: [23, -8, -1, -2, 12, 0, 0, 0] }, j3: { apercuActe: prise === null ? [0, 0, 0, 0, 0, 0, 0, 0] : [COMMANDES.mordre, 2, Math.round(1000 * prise), 0, 0, tics, 0, 0] } }));
}
const MORDRE = { type: 'mordre', cible: 2, x: AZUR[0][0], y: AZUR[0][1] };

test('168 (c) : l\'aperçu qui annonce moins qu\'une cellule prise en 15 s le dit en mots, avant ses chiffres ; sinon, ou tant qu\'il ne le sait pas, les chiffres seuls', () => {
  const chiffres = texteFantome(apercu(null), MORDRE); assert.ok(!chiffres.includes(TIENT)); assert.match(net(chiffres), /^Morsure · effet : /);   // (refondu à la décision 172 (c), point 1 : ce que l'acte change, et lui seul ; forme d'avant : « Morsure · Revenu … »)
  // (première écriture : « Morsure · Elle tient ici : ajoute une Poussée », que le lexique refuse, une phrase au milieu d'une ligne)
  for (const S of [0, CELLULE_PRISE - 0.01]) {
    const t = texteFantome(apercu(S), MORDRE); assert.equal(net(t), `${TIENT}\n${net(chiffres)}`, `${S} S`); conforme(t);
  }
  // (mutations M6 et M7, survivantes de la première passe : le nombre de tics à zéro, « pas encore su », et le seuil lui-même)
  assert.equal(CELLULE_PRISE, 0.3, 'une cellule rend 0,385 S au médian (docs/v2/s1/releves/s2c2-morsures.jsonl)');
  for (const S of [CELLULE_PRISE, 0.39, 1, 3]) assert.equal(texteFantome(apercu(S), MORDRE), chiffres, `${S} S : elle prend`);
  assert.equal(texteFantome(apercu(0, MORDRE, {}, 0), MORDRE), chiffres, 'zéro tic joué : ce qu\'elle prendra ne se sait pas encore');
  const pousser = { type: 'pousser', epingle: 3 }; assert.ok(!texteFantome(apercu(0), pousser).includes(TIENT), 'l\'aperçu d\'une autre commande');
});

test('168 (c) : aux trois tailles, ces mots sont ceux du panneau de l\'aperçu, là où étaient les chiffres', () => {
  const pres = { type: 'mordre', cible: 2, x: AZUR[0][0], y: AZUR[0][1] };
  // ton corps doit la toucher là, sans quoi l'écran dit « Trop loin pour mordre » (164 b) : un bras de plus jusqu'à elle
  const bras = []; for (let x = 52; x <= AZUR[0][0]; x++) for (let y = 52; y <= AZUR[0][1]; y++) if (x === AZUR[0][0] - 1 || y === 52) bras.push([x, y]);
  const corps = [...CORPS, ...bras.filter(([x, y]) => !CORPS.some(c => c[0] === x && c[1] === y) && !AZUR.some(c => c[0] === x && c[1] === y))];
  for (const [L, H] of TAILLES) {
    const v = apercu(0, pres, { corps }), c = creerCamera({ largeur: v.W, hauteur: v.H, j2: true }), d = disposition(L, H, { j2: true, u1: true }); redimensionner(c, L, H, d.marges); poserBoite(c, { cx: 52, cy: 52, rayon: 50 });
    const m = modeleHud({ vue: v, etat: { fantome: pres }, camera: c, disposition: d, notions: ['morsure'] });
    assert.ok(net(m.fantome?.texte).startsWith(`${TIENT}\nMorsure · `), `${L} × ${H} : ${m.fantome?.texte}`);
  }
});

// ---------------------------------------------------------------- 168 (d)

/** Le modèle de la page à cette taille, Azur vue, ses vivres `[reste, flocons, faim, coeur]`. */
function modele([L, H], etat, { vivres, notions = ['morsure'], plus = {} } = {}) {
  const v = vueDe(descriptionEveil({ corps: CORPS, etrangers: AZUR, epingles: [], jetons: { libres: 1 }, coeurs: [{ x: 52, y: 52, tresor: [0, 0, 0], plafond: [60, 0, 0], faim: 3 }], gisements: [], taches: [], tic: 300,
    ...(vivres ? { s1: { vivres: [74, 70, ...vivres] } } : {}), ...plus, j2: { ...codeAzur(CORPS.length, AZUR.length), ...plus.j2 } }));
  const c = creerCamera({ largeur: v.W, hauteur: v.H, j2: true }), d = disposition(L, H, { j2: true, u1: true }); redimensionner(c, L, H, d.marges); poserBoite(c, { cx: 52, cy: 52, rayon: 50 });
  return modeleHud({ vue: v, etat, camera: c, disposition: d, notions });
}
// (refondu, décision 244 : « elle cherche un flocon » ne se dit que si aucun ne nourrit son cœur ; forme d'avant : dès qu'elle a faim, 39 S sous elle ou pas)
test('168 (d) : « Azur a faim » se lit en tête de « Pourquoi » dans sa feuille, aux trois tailles ; repue, ou sans son cœur en vue, rien', () => {
  const feuille = { genre: 'rivale', org: 2, x: AZUR[0][0], y: AZUR[0][1] };
  for (const taille of TAILLES) {
    const f = vivres => modele(taille, { feuille }, { vivres }).feuille.pourquoi.map(net), ou = taille.join(' × ');
    const faim = f([0, 0, 1, 0]), repue = f([520, 1, 0, 0]);
    assert.equal(faim[0], 'Azur a faim : elle cherche un flocon.', ou); conforme(faim[0]);
    assert.deepEqual(faim.slice(1), repue, `${ou} : le reste de la feuille ne change pas`); assert.ok(!repue.join(' ').includes('a faim'), ou);
    assert.ok(!f(undefined).join(' ').includes('a faim'), `${ou} : d'une trame sans ses vivres`); assert.ok(!f([39, 1, 1, 0]).join(' ').includes('a faim'), `${ou} : il en mange un`); assert.ok(!f([0, 0, 0, 0]).join(' ').includes('a faim'), `${ou} : rien ne le nourrit, elle n'a pas encore faim`); assert.ok(!f([0, 0, 1, -1]).join(' ').includes('a faim'), `${ou} : son cœur n'est pas vu`);
  }
});

// ---------------------------------------------------------------- 169 (b)

// (refondu à la tâche S1-2f, décision 186 a : la durée est celle de l'ordre à l'arrivée, mesurée dans la jumelle, et non plus « pas × rythme du
// premier pas » ; la fiche dit ce que tu as ; les pas restants d'un pouls ne s'y écrivent plus. Formes d'avant : dit(pas, rythme, prix d'un pas),
// « 27 pas · gratuit, environ 2 min 40 », « 27 pas · gratuit, 27 s », « 3 pas · 6 S, 3 s », « 59 pas · gratuit, environ 5 min 50 », « … · 26 pas restants »)
test('169 (b), 186 (a) : la fiche du cœur dit le prix et la durée du moment : « gratuit · environ 2 min 40 », « gratuit · 27 s », « 6 S, tu en as 12 · 3 s »', () => {
  const dit = (pas, duree, prix, taille = TAILLES[0], restants = -1) => {
    const j3 = { apercuActe: [COMMANDES.deplacerCoeur, 60 * 104 + 60, pas, restants, 1, duree, 1000 * prix, 0] };
    return net(modele(taille, { feuille: { genre: 'coeur', rang: 0, cible: 'choisie' }, fantome: { type: 'deplacerCoeur', coeur: 0, x: 60, y: 60 } }, { notions: ['deplacerCoeur'], plus: { j3, j2: { pause: [1, 2, 1000, COMMANDES.deplacerCoeur] } } }).feuille.pourquoi.at(-1));
  };
  const T = /tu en as (\d+)/.exec(dit(3, 30, 6))?.[1];
  for (const taille of TAILLES) {
    assert.equal(dit(27, 1620, 0, taille), 'Déplacement du cœur 1 : 27 pas · gratuit · environ 2 min 40');
    assert.equal(dit(27, 270, 0, taille), 'Déplacement du cœur 1 : 27 pas · gratuit · 27 s');
    assert.equal(dit(3, 30, 6, taille), `Déplacement du cœur 1 : 3 pas · 6 S, tu en as ${T} · 3 s`);
  }
  assert.equal(dit(30, 1790, 0), 'Déplacement du cœur 1 : 30 pas · gratuit · environ 3 min'); assert.equal(dit(11, 660, 0), 'Déplacement du cœur 1 : 11 pas · gratuit · environ 1 min 10');
  // (refondu à la décision 197 a : gratuit jusqu'au bout ; forme d'avant : « gratuit tant qu'il a faim · plus de 3 min »)
  assert.equal(dit(59, 1800, 0), 'Déplacement du cœur 1 : 59 pas · gratuit · plus de 3 min'); assert.equal(dit(9, 540, 0), 'Déplacement du cœur 1 : 9 pas · gratuit · 54 s');
  assert.equal(dit(27, 1620, 0, TAILLES[1], 26), 'Déplacement du cœur 1 : 27 pas · gratuit · environ 2 min 40', 'les pas restants d\'un pouls (J3-88) sont dits par la durée');
  assert.equal(dit(12, 120, 24), `Déplacement du cœur 1 : 12 pas · 24 S, tu en as ${T} · 12 s`); for (const t of [dit(27, 1620, 0), dit(3, 30, 6)]) conforme(t);
});

test('169 (b) : le sort annoncé sur ton cœur dit « ou éloigne-le » là où il peut partir, et rien de plus ailleurs', () => {
  const sort = tic => ({ corps: CORPS, etrangers: AZUR, epingles: [], coeurs: [{ x: 52, y: 52 }], gisements: [], taches: [], tic, j2: { ...codeAzur(CORPS.length, AZUR.length), intentionsAutres: [[2, F.GENRES_INTENTION.sort, 52, 52, 1, 360]] } });
  const r = creerRessenti(), v = vueDe(descriptionEveil({ ...sort(300), evenements: [{ type: 'sortAnnonce', a1: 2, a2: F.ACTES_SORT.devorer, a3: 360 }] })); r.trame(v);
  const de = notions => net(modeleHud({ vue: v, etat: {}, camera: creerCamera({ largeur: 104, hauteur: 104 }), disposition: disposition(1400, 966, { j2: true, u1: true }), notions, sorts: r.modele.sorts }).menace.ligne);
  assert.equal(de(['coupe', 'deplacerCoeur']), 'Dégage-le : tranche à la Lame ce qui le presse, ou éloigne-le.'); assert.equal(de(['coupe']), 'Dégage-le : tranche à la Lame ce qui le presse.'); conforme(de(['deplacerCoeur']));
});
