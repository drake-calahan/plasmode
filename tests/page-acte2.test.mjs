// I5-dédale (cahier du jalon 3, partie 5 § 4.5 et J3-99, la part du Dédale ; lot I5-dédale) : la campagne à l'écran pour
// Le dédale, le premier lieu de l'acte II livré. La séance de la page (src/jeu/page.js) joue Le dédale seul au banc
// (&lieu=dedale), comme un lieu de l'acte I :
//   (1) l'adresse admet les lieux de l'acte II livrés à l'écran (LIEUX_ECRAN_ACTE_II : Le dédale), et refuse les autres ;
//   (2) la carte de titre : « Acte II · Jour 13 · Le dédale », la question du lieu, la page du jour 13 (textes/campagne.js),
//       et les notions ouvertes du lieu (l'aide des gestes les lit : Déplacer le cœur) ;
//   (3) la carte de fin : défaite, [Rejouer] seul ; victoire, [Rejouer] seul aussi, tant que L'étau n'est pas livré à
//       l'écran (Choix d'I5-dédale) ; la cause est celle de la partie ;
//   (4) le bloc de la séance : celui de l'acte II (72 octets) au rang du Dédale, relu par creerSeance({ bloc }) au même
//       rang, à la même carte de titre ; un lieu de l'acte I garde le bloc du J2 (58 octets).
//   (5) (reprise après la contre-épreuve, m1 de contre-i5-dedale.md) la sauvegarde de la page : un lieu de l'acte I se
//       sauve (périodiquement, à l'entrée, à la page cachée), un lieu de l'acte II non (Choix C5 d'I5-dédale) ; principal.js
//       lit cette règle (sauvegardeLieu), qui n'est plus écrite dans la page seule.
// Le reste de J3-99 (la carte de fin de l'acte II, la reprise, le passage de La lampe à Carmin) vient avec I5-etau (§ 7.1).
// Mutations qui doivent faire échouer ces essais : [Continuer] offert après Le dédale ; le bloc du J2 au rang 8 ; la carte
// de titre lue au rang de LIEUX_ACTE_I ; la sauvegarde gardée à l'acte II.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lireAdresse, creerSeance, LIEUX_ECRAN_ACTE_II } from '../src/jeu/page.js';
import { LIEUX_ACTE_I, LIEUX_CAMPAGNE, TAILLE_BLOC_CAMPAGNE, TAILLE_BLOC_CAMPAGNE_II } from '../src/jeu/campagne.js';
import { pageDuLieu } from '../src/interface/textes/campagne.js';
import { jouerScripte } from '../tools/automates/scriptes.mjs';

const lire = nom => JSON.parse(readFileSync(new URL(`../src/logique/lieux/${nom}.json`, import.meta.url), 'utf8'));
const LIEUX = Object.fromEntries([...LIEUX_ACTE_I, 'dedale'].map(n => [n, lire(n)]));
const R = LIEUX_CAMPAGNE.indexOf('dedale');

test('I5-dédale (1) : l\'adresse admet Le dédale, livré à l\'écran, et refuse les lieux de l\'acte II qui ne le sont pas', () => {
  // (refondu à l'ouverture de Carmin, T3-6 § 21 ; forme d'avant : `['dedale']`, et Carmin refusé hors banc)
  assert.deepEqual([...LIEUX_ECRAN_ACTE_II], ['carmin', 'dedale']);
  assert.equal(lireAdresse('?banc&lieu=dedale').lieu, 'dedale');
  // (refondu au lot I5-carmin : Carmin, pas livré, se joue seul au banc, LIEUX_BANC_ACTE_II, et reste refusé hors banc ;
  // forme d'avant :
  //     for (const l of ['carmin', 'merdesel', 'fievre', 'troiscoeurs', 'etau']) assert.throws(() => lireAdresse(`?banc&lieu=${l}`), RangeError, l);)
  for (const l of ['merdesel', 'fievre', 'troiscoeurs', 'etau']) assert.throws(() => lireAdresse(`?banc&lieu=${l}`), RangeError, l);
  assert.equal(lireAdresse('?banc&lieu=carmin').lieu, 'carmin');
  assert.equal(lireAdresse('?lieu=carmin').lieu, 'carmin');
  for (const l of ['merdesel', 'fievre', 'troiscoeurs', 'etau']) assert.throws(() => lireAdresse(`?lieu=${l}`), RangeError, `${l} hors banc`);
  assert.equal(lireAdresse('?banc&lieu=lampe').lieu, 'lampe', 'l\'acte I inchangé');
});

test('I5-dédale (2) : la carte de titre du Dédale — titre, question, page du jour 13, notions ouvertes', () => {
  const S = creerSeance({ lieux: LIEUX, lieu: 'dedale', titre: true });
  assert.equal(S.etat(), 'titre');
  assert.equal(S.rang(), R);
  const t = S.carteTitre();
  assert.equal(t.rang, R);
  assert.equal(t.lieu, 'dedale');
  assert.equal(t.titre, 'Acte II · Jour 13 · Le dédale');
  assert.equal(t.question, 'Que vaut un chemin qui ne mène nulle part ?');
  assert.deepEqual(t.page, pageDuLieu(R));
  assert.ok(t.page.texte.length > 0);
  assert.deepEqual(t.boutons, ['commencer']);
  assert.ok(t.notions.includes('deplacerCoeur'));
  assert.deepEqual(t.notions, [...LIEUX.dedale.notions, ...LIEUX.dedale.aides]);
  // la partie est celle du Dédale (maille 124 × 124), graine donnée, sans état porté
  assert.equal(S.partie().monde.L, 124);
  S.commencer();
  assert.equal(S.etat(), 'jeu');
  // un lieu de l'acte I : ses notions aussi (Le détour)
  assert.deepEqual(creerSeance({ lieux: LIEUX, lieu: 'detour', titre: true }).carteTitre().notions, [...LIEUX.detour.notions, ...(LIEUX.detour.aides ?? [])]);
});

test('I5-dédale (3) : la carte de fin du Dédale — [Rejouer] seul, à la victoire comme à la défaite ; la cause de la partie', () => {
  const perdue = jouerScripte('dedale', { graine: 1, duree: 7300, options: { autoCoupe: true } });
  assert.equal(perdue.issue.etat, 'perdu');
  const S = creerSeance({ lieux: LIEUX, lieu: 'dedale', partie: perdue.P });
  const c = S.issue();
  assert.equal(c.genre, 'lieu');
  assert.equal(c.victoire, false);
  assert.equal(c.cause, 'plusDeCoeur');
  assert.equal(c.rang, R);
  assert.deepEqual(c.boutons, ['rejouer']);
  S.rejouer();
  assert.equal(S.etat(), 'jeu');
  assert.equal(S.rang(), R, '[Rejouer] reste au Dédale');
  const gagnee = jouerScripte('dedale', { graine: 1, duree: 7300 });
  assert.equal(gagnee.issue.etat, 'gagne');
  const V = creerSeance({ lieux: LIEUX, lieu: 'dedale', partie: gagnee.P });
  // la pioche de la victoire s'ouvre : elle se ferme d'abord (passée)
  const cv = V.issue() ?? (V.soumettre({ type: 'pioche', carte: 0 }), V.issue());
  assert.equal(cv.victoire, true);
  assert.equal(cv.cause, 'objectif');
  assert.deepEqual(cv.boutons, ['rejouer'], 'L\'étau n\'est pas livré à l\'écran : pas de [Continuer]');
  assert.throws(() => V.continuer(), RangeError);
});

test('I5-dédale (4) : le bloc de la séance au Dédale est celui de l\'acte II, relu au même rang et à la même carte de titre ; l\'acte I garde le sien', () => {
  const S = creerSeance({ lieux: LIEUX, lieu: 'dedale', graine: 7, titre: true });
  const b = S.bloc();
  assert.equal(b.byteLength, TAILLE_BLOC_CAMPAGNE_II);
  assert.equal(b[0], R);
  const T = creerSeance({ lieux: LIEUX, bloc: b, titre: true, seul: 7 });
  assert.equal(T.rang(), R);
  assert.equal(T.graineSeule(), 7);
  assert.deepEqual(T.carteTitre().titre, S.carteTitre().titre);
  assert.equal(creerSeance({ lieux: LIEUX, lieu: 'detour' }).bloc().byteLength, TAILLE_BLOC_CAMPAGNE);
});

test('I5-dédale (5) : la sauvegarde de la page — un lieu de l\'acte I se sauve, un lieu de l\'acte II non (Choix C5)', async () => {
  // (import dans l'essai : avant le code de la reprise, page.js n'exporte pas sauvegardeLieu, et seul cet essai échoue)
  const { sauvegardeLieu } = await import('../src/jeu/page.js');
  assert.equal(typeof sauvegardeLieu, 'function');
  assert.deepEqual(LIEUX_CAMPAGNE.map((_, r) => sauvegardeLieu(r)), LIEUX_CAMPAGNE.map((_, r) => r < LIEUX_ACTE_I.length));
  assert.equal(sauvegardeLieu(R), false, 'Le dédale ne se sauve pas');
  assert.equal(sauvegardeLieu(0), true, 'Éveil se sauve');
  assert.equal(sauvegardeLieu(LIEUX_ACTE_I.length - 1), true, 'La lampe se sauve');
  // la règle lue par principal.js (la page elle-même n'a pas d'essai sous Node : m1 de la contre-épreuve)
  const principal = readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8');
  assert.match(principal, /const sauveLieu = !J2 \|\| sauvegardeLieu\(rangJ2\), sauverLieu = sauverPeriodique && sauveLieu;/);
  assert.match(principal, /const cacher = \(\) => \{ if \(FIL \|\| !sauveLieu\) return;/);
  // (lot L2-5, décision 119 e ; mineur de la seconde contre-épreuve) les deux lectures de sauverLieu : la sauvegarde
  // périodique (après chaque tic) et la sauvegarde d'entrée du lieu
  assert.match(principal, /\n {4}if \(sauverLieu\) enreg\.apresTic\(P\);\n/);
  assert.match(principal, /\n {4}if \(J2 && sauverLieu\) enreg\.sauver\(P\)\.catch\(\(\) => \{\}\);\n/);
  assert.equal(principal.match(/enreg\.apresTic\(/g)?.length, 1, 'une seule sauvegarde périodique');
  assert.equal(principal.match(/enreg\.sauver\(P\)/g)?.length, 2, 'la sauvegarde d\'entrée et le crochet de banc sauver(), seuls');
});

// Décision 119 (e) (lot L2-5 ; C5 adopté) : le crochet de banc `sauver()` refuse à l'acte II au lieu d'écrire un bloc
// illisible (lot-i5-dedale.md § 7, point 6) : refusSauver de page.js dit le refus (le mode fil, puis l'acte II), et
// principal.js le lit. Forme d'avant : `sauver: () => (FIL ? Promise.reject(new Error('fil : pas de sauvegarde en mode fil
// (lot C4)')) : enreg.sauver(P).then(() => enreg.derniere()))`, qui sauvait Le dédale dans le bloc du J2.
// Mutations qui doivent faire échouer l'essai : le refus de l'acte II ôté ; sauver() qui ne lit plus refusSauver.
test('I5-dédale (5 b), décision 119 e : le crochet de banc sauver() refuse à l\'acte II, au lieu d\'écrire un bloc illisible', async () => {
  const { refusSauver } = await import('../src/jeu/page.js');
  assert.equal(typeof refusSauver, 'function');
  assert.equal(refusSauver({ j2: true, rang: R }), 'acte II : pas de sauvegarde (Choix C5, décision 119 e)');
  for (const r of LIEUX_ACTE_I.keys()) assert.equal(refusSauver({ j2: true, rang: r }), null, `rang ${r} : l'acte I se sauve`);
  assert.equal(refusSauver({ j2: false, rang: 0 }), null, 'le banc du J1');
  assert.equal(refusSauver({ fil: true, j2: true, rang: 1 }), 'fil : pas de sauvegarde en mode fil (lot C4)');
  assert.equal(refusSauver({ fil: true, j2: true, rang: R }), 'fil : pas de sauvegarde en mode fil (lot C4)');
  const principal = readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8');
  assert.match(principal, /sauver: \(\) => \{ const refus = refusSauver\(\{ fil: FIL, j2: J2, rang: rangJ2 \}\); return refus \? Promise\.reject\(new Error\(refus\)\) : enreg\.sauver\(P\)\.then\(\(\) => enreg\.derniere\(\)\); \},/);
});

test('E3, décision 97 (d) : creerSeance({ bloc }) relit un bloc de l\'acte II de la version 1 (72 octets, avant E3) au même rang et à la même carte de titre', async () => {
  const C = await import('../src/jeu/campagne.js');
  const S = creerSeance({ lieux: LIEUX, lieu: 'dedale', graine: 7, titre: true });
  const b2 = S.bloc();
  // la version 1 : les 72 premiers octets, l'octet de version à 1 (forme du bloc écrit avant E3)
  const b1 = b2.slice(0, C.TAILLE_BLOC_CAMPAGNE_II_V1);
  b1[TAILLE_BLOC_CAMPAGNE] = 1;
  assert.equal(b1.byteLength, 72);
  const T = creerSeance({ lieux: LIEUX, bloc: b1, titre: true, seul: 7 });
  assert.equal(T.rang(), R);
  assert.deepEqual(T.carteTitre().titre, S.carteTitre().titre);
});

// Décision 144 (d) (lot L3, tâche 4 ; essai d'abord) : « Dès que Carmin est livré, la campagne passe de La lampe à Carmin
// (rang 4), puis s'arrête sur la carte « à suivre » tant que La fièvre manque ; aucun rang ne saute un lieu non livré. Le
// Dédale reste jouable seul (?lieu=dedale). » La séance lit les lieux de l'acte II livrés à l'écran (`livres`, par défaut
// LIEUX_ECRAN_ACTE_II de page.js ; chaque lot I5 y ajoute son lieu) :
//   (a) La lampe gagnée : la carte « Fin de l'acte I » offre [Continuer] seulement si le rang 4 (Carmin) est livré à
//       l'écran et que ses données sont là ; [Continuer] mène à la carte de titre de Carmin, avec l'état porté (le bloc de
//       l'acte II, relu au rang 4). Sans Carmin livré, [Rejouer l'acte] seul — et
//       Le dédale, livré, n'est pas atteint (aucun rang ne saute Carmin) ;
//   (b) un lieu de l'acte II gagné dans la campagne, quand le rang suivant n'est pas livré à l'écran (ou que ses données
//       manquent) : la carte « à suivre » (`aSuivre`, [Rejouer] seul) ; joué seul au banc (?lieu=dedale), pas de carte « à
//       suivre » (essai I5-dédale (3), inchangé).
// La lampe se gagne par le journal de la campagne de graine 1 (tests/donnees/j2-campagne-g1.json), son entrée relue d'un
// bloc au rang 3. Mutations : [Continuer] offert après La lampe sans Carmin livré ; [Continuer] vers Le dédale (un rang
// sauté) ; `aSuivre` ôté ; la carte « à suivre » au Dédale joué seul.
test('Décision 144 (d) : la campagne passe de La lampe à Carmin dès qu\'il est livré à l\'écran, puis s\'arrête sur la carte « à suivre » ; aucun rang ne saute un lieu non livré', async () => {
  const { avancerPartie, etatPartie } = await import('../src/jeu/partie.js');
  const C = await import('../src/jeu/campagne.js');
  const d = JSON.parse(readFileSync(new URL('./donnees/j2-campagne-g1.json', import.meta.url), 'utf8'));
  const lampe = d.lieux.find(b => b.rang === LIEUX_ACTE_I.length - 1);
  assert.equal(lampe.lieu, 'lampe');
  // (refonte du lot S1-1a : le journal gelé se joue sur les données d'avant S1 ; forme d'avant : `{ ...LIEUX, carmin: … }`)
  const { sansS1 } = await import('../tools/moteurs/lieux-s1.js');
  const TOUS = { ...LIEUX, lampe: sansS1(LIEUX.lampe), carmin: lire('carmin') };
  // l'entrée de La lampe dans la campagne de graine 1 : un bloc du J2 au rang 3, l'état porté du journal de la campagne
  const bloc3 = new Uint8Array(TAILLE_BLOC_CAMPAGNE);
  C.ecrireBlocCampagne({ rang: lampe.rang, graine: 1, essais: 0, porte: lampe.porte }, new DataView(bloc3.buffer), 0);
  const S = creerSeance({ lieux: TOUS, bloc: bloc3, journal: r => (r === lampe.rang ? lampe.journal : []), livres: [] });
  assert.equal(S.rang(), lampe.rang);
  for (let n = 0; n < 2000 && S.issue() === null; n++) { if (S.ticsPermis(10) > 0) avancerPartie(S.partie(), 10); else S.image({ intervalle: 16.7, rendu: 4 }); }
  assert.equal(etatPartie(S.partie()).etat, 'gagne', 'La lampe gagnée par le journal');
  const P = S.partie();
  // Carmin pas livré : [Rejouer l'acte] seul, comme au J2 (forme d'avant : sans `livres`, Carmin ne l'étant pas encore par défaut)
  assert.equal(S.carte().genre, 'acte');
  assert.deepEqual(S.carte().boutons, ['rejouerActe']);
  assert.throws(() => S.continuer(), RangeError);
  // par défaut, depuis l'ouverture de Carmin (T3-6 § 21) : [Continuer] d'abord
  assert.deepEqual(creerSeance({ lieux: TOUS, bloc: bloc3, partie: P }).issue().boutons, ['continuer', 'rejouerActe']);
  // Le dédale livré seul : aucun rang ne saute Carmin
  const D = creerSeance({ lieux: TOUS, bloc: bloc3, partie: P, livres: ['dedale'] });
  assert.deepEqual(D.issue().boutons, ['rejouerActe'], 'Le dédale livré ne se joue pas après La lampe : Carmin manque');
  // Carmin livré à l'écran, mais ses données absentes : pas de [Continuer]
  const sansDonnees = creerSeance({ lieux: LIEUX, bloc: bloc3, partie: P, livres: ['carmin', 'dedale'] });
  assert.deepEqual(sansDonnees.issue().boutons, ['rejouerActe']);
  // Carmin livré à l'écran, ses données là : [Continuer] puis [Rejouer l'acte] ; [Continuer] mène à Carmin
  const K = creerSeance({ lieux: TOUS, bloc: bloc3, partie: P, livres: ['carmin', 'dedale'] });
  const c = K.issue();
  assert.equal(c.genre, 'acte');
  assert.deepEqual(c.boutons, ['continuer', 'rejouerActe']);
  assert.equal(K.etat(), 'finActe');
  K.continuer();
  assert.equal(K.etat(), 'titre');
  assert.equal(K.rang(), LIEUX_CAMPAGNE.indexOf('carmin'));
  assert.equal(K.rang(), 4);
  assert.equal(K.carteTitre().lieu, 'carmin');
  assert.equal(K.partie().nom, 'carmin');
  assert.equal(K.graineSeule(), null, 'Carmin dans la campagne, pas joué seul');
  assert.equal(K.partie().graine, C.graineDuLieu(1, 4));
  assert.ok(K.campagne().porte && K.campagne().porte.genome, 'l\'état porté passe');
  // le bloc de Carmin est celui de l'acte II, relu au rang 4 avec les mêmes lieux livrés
  const b4 = K.bloc();
  assert.equal(b4.byteLength, TAILLE_BLOC_CAMPAGNE_II);
  const T = creerSeance({ lieux: TOUS, bloc: b4, titre: true, livres: ['carmin', 'dedale'] });
  assert.equal(T.rang(), 4);
  assert.equal(T.carteTitre().titre, K.carteTitre().titre);
  // (b) la carte « à suivre » : Le dédale gagné dans la campagne (bloc de l'acte II au rang 8, sans `seul`), L'étau (rang 9)
  // non livré à l'écran ; puis livré mais sans ses données
  const gagnee = jouerScripte('dedale', { graine: 1, duree: 7300 });
  assert.equal(gagnee.issue.etat, 'gagne');
  const b8 = creerSeance({ lieux: LIEUX, lieu: 'dedale' }).bloc();
  for (const livres of [['dedale'], ['dedale', 'etau']]) {
    const V = creerSeance({ lieux: LIEUX, bloc: b8, partie: gagnee.P, livres });
    assert.equal(V.rang(), R);
    assert.equal(V.graineSeule(), null);
    const cv = V.issue() ?? (V.soumettre({ type: 'pioche', carte: 0 }), V.issue());
    assert.equal(cv.victoire, true);
    assert.equal(cv.aSuivre, true, `livrés ${livres.join(', ')} : la carte « à suivre »`);
    assert.deepEqual(cv.boutons, ['rejouer']);
    assert.throws(() => V.continuer(), RangeError);
  }
  // joué seul (?lieu=dedale) : pas de carte « à suivre »
  const seul = creerSeance({ lieux: LIEUX, lieu: 'dedale', partie: gagnee.P });
  const cs = seul.issue() ?? (seul.soumettre({ type: 'pioche', carte: 0 }), seul.issue());
  assert.equal(cs.aSuivre, false);
  // une défaite n'est jamais « à suivre »
  const perdue = jouerScripte('dedale', { graine: 1, duree: 7300, options: { autoCoupe: true } });
  const cp = creerSeance({ lieux: LIEUX, bloc: b8, partie: perdue.P }).issue();
  assert.equal(cp.victoire, false);
  assert.equal(cp.aSuivre, false);
});
