// J3-81 (b) et J3-90, les données lues par le Scripté d'un lieu de l'acte II (cahier du jalon 3, partie 4 § 8.1 ; partie
// 5 § 5.2 ; lot L2, tâche 4 : Le dédale, politique écran). Points éprouvés :
//   (1) J3-81 (b) : chaque lieu de l'acte II qui a sa politique écran (LIEUX_ECRAN_ACTE2) déclare LU dans
//       src/interface/automates/politique-<lieu>.js ; chaque entrée nomme un champ de la trame (numéro et nom de
//       trame-format.js), des colonnes exportées par lecteur-trame.js, et le champ est porté par une ligne de la table des
//       grandeurs affichées (GRANDEURS_AFFICHEES de l'acte II, ou GRANDEURS_J2, les grandeurs du J2 qui « restent »,
//       partie 5 § 5.2) dont le chemin est une clé de la sortie d'observer() ;
//   (2) J3-90, Le dédale, graine 1, partie réelle (jusqu'à la victoire) : la vue lue par le Scripté est enveloppée d'un
//       relevé (comme J2-52, tests/scriptes.test.mjs) ; chaque clé lue est une partie d'un champ de LU (tic, W, H et N :
//       l'en-tête), chaque champ de LU est lu au moins une fois (LU n'en dit pas plus que le jeu n'en lit), et la grandeur
//       qui le montre est dans observer() du même tic ; la politique écran du lieu (creerPolitiqueEcran('dedale'), qui ne
//       reçoit que observer()) rend, à chaque tic de décision, les mêmes commandes que le Scripté (24 décisions, la
//       partie gagnée au tic 5 770, mesuré au lot ; depuis la décision 164 g, 11 à la graine 1 et 12 à la graine 2, jouées toutes deux).
// Mutations qui doivent faire échouer ces essais : une entrée de LU ôtée (tableauBord) ; un champ de LU faux ; la ligne
// `apercus` ôtée de GRANDEURS_J2 ; la vue observée sans le tableau de bord ou sans le trésor du cœur (vue-observee.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as LT from '../src/interface/lecteur-trame.js';
import { disposition } from '../src/logique/trame-format.js';
import { GRANDEURS_AFFICHEES, GRANDEURS_J2 } from '../src/interface/grandeurs-affichees.js';
import { observer } from '../src/interface/observer.js';
import { LIEUX_ECRAN_ACTE2, creerPolitiqueEcran } from '../src/interface/automates/politiques-ecran.js';
import { donneesDe } from '../tools/sondes/usure-s1.mjs';
import { jouerScripte } from '../tools/automates/scriptes.mjs';

const D = disposition(8, 8);
const champDe = Object.fromEntries(D.champs.flatMap(c => c.parties.map(p => [p.nom, c.numero])));
for (const k of ['tic', 'W', 'H', 'N']) champDe[k] = 1;   // l'en-tête, lu par le lecteur
const GRANDEURS = [...GRANDEURS_AFFICHEES, ...GRANDEURS_J2];
// la grandeur affichée qui porte un champ : la première ligne qui le nomme et qui a un chemin
const grandeurDe = champ => GRANDEURS.find(g => g.champs.includes(champ) && g.chemin !== null) ?? null;
// la clé de premier niveau de la sortie d'observer() (« acte2.bandeau.tresor » : acte2)
const cle = chemin => chemin.split('.')[0];
// (M1 de contre-l3-4.md) la valeur du chemin entier dans la sortie d'observer() : « acte2.feuille.gisement » n'est non nul
// que la feuille du gisement ouverte (la condition de la ligne), quand `cle` n'en gardait que « acte2 », toujours présent
const valeurDe = (o, chemin) => chemin.split('.').reduce((v, k) => (v === undefined || v === null ? v : v[k]), o);

test('J3-81 (b) : GRANDEURS_J2, les grandeurs du J2 qui restent — figée, ids uniques, chaque champ dans la trame, un chemin par ligne', () => {
  assert.ok(Object.isFrozen(GRANDEURS_J2) && GRANDEURS_J2.length >= 1);
  const ids = GRANDEURS_J2.map(g => g.id);
  assert.equal(new Set([...ids, ...GRANDEURS_AFFICHEES.map(g => g.id)]).size, ids.length + GRANDEURS_AFFICHEES.length, 'ids uniques, aussi avec l\'acte II');
  for (const g of GRANDEURS_J2) {
    assert.ok(Object.isFrozen(g), g.id);
    for (const c of g.champs) assert.ok(D.champs.some(x => x.numero === c), `${g.id} : champ ${c}`);
    assert.equal(typeof g.chemin, 'string', g.id);
  }
});

for (const lieu of LIEUX_ECRAN_ACTE2) {
  test(`J3-81 (b), ${lieu} : LU — chaque champ lu est dans la trame (numéro et nom), ses colonnes sont exportées par le lecteur, et une grandeur affichée le porte, montrée par observer()`, async () => {
    const { LU } = await import(`../src/interface/automates/politique-${lieu}.js`);
    assert.ok(Array.isArray(LU) && LU.length >= 1, `politique-${lieu}.js exporte LU`);
    const P = await import('../src/jeu/partie.js');
    const { lireLieuActe2 } = await import('../tools/arene-acte2.mjs');
    const partie = P.creerPartie(lireLieuActe2(lieu), { graine: 1 });
    P.avancerPartie(partie, 1);
    const o = observer(LT.creerLecteur().lire(P.prendreTrame(partie).buffer), { j2: true });
    for (const l of LU) {
      const c = D.champs.find(x => x.numero === l.champ);
      assert.ok(c, `${lieu} : champ ${l.champ}`);
      assert.equal(c.nom, l.nom, `${lieu} : le champ ${l.champ} s'appelle ${c.nom}`);
      for (const k of l.colonnes) assert.equal(typeof LT[k], 'number', `${lieu}, ${l.nom} : la colonne ${k} n'est pas exportée par lecteur-trame.js`);
      const g = grandeurDe(l.champ);
      assert.ok(g, `${lieu} : le champ ${l.champ} (${l.nom}) n'est porté par aucune grandeur affichée`);
      assert.ok(o[cle(g.chemin)] !== undefined, `${lieu} : observer() n'a pas « ${g.chemin} » (champ ${l.champ})`);
    }
  });
}

test('J3-90, Le dédale, graine 1 : chaque clé lue par le Scripté est un champ de LU, chaque champ de LU est lu, sa grandeur est dans observer() du même tic ; la politique écran, sur observer() seul, décide comme le Scripté', async () => {
  const { LU } = await import('../src/interface/automates/politique-dedale.js');
  const champsLU = new Set(LU.map(l => l.champ));
  // (refondu à la tâche S1-2a3, décision 164 g ; forme d'avant : la graine 1 seule, « assert.ok(vrai.size >= 20, …) » sur elle, 24 décisions au lot
  // L2.) Le Scripté redonne l'ordre chaque fois que son cœur atteint sa cible ; affamé, il y va d'un pas par pouls, l'atteint
  // moins souvent, et la graine 1 n'a plus que 11 décisions.
  // Le seuil de 20 ne bouge pas : la graine 2 se joue en plus, sous les mêmes vérifications, et il se lit sur les deux parties.
  let decisions = 0;
  for (const graine of [1, 2]) {
    const lus = new Map(), vus = new Map(), ombre = new Map(), pe = creerPolitiqueEcran('dedale'), sortie = [];
    const r = jouerScripte('dedale', { graine, options: { envelopper: (vue, tic) => {
      const o = observer(vue, { j2: true });
      vus.set(tic, o);
      const n = pe.decider(o, sortie);
      if (n > 0) ombre.set(tic, JSON.stringify(sortie.slice(0, n)));
      return new Proxy(vue, { get(c, k) { if (typeof k === 'string') { const s = lus.get(tic) ?? new Set(); s.add(k); lus.set(tic, s); } return c[k]; } });
    } } });
    assert.equal(r.issue.etat, 'gagne', `graine ${graine} : ${JSON.stringify(r.issue)}`);
    const vusChamps = new Set();
    for (const [tic, cles] of lus) {
      for (const k of cles) {
        const c = champDe[k];
        assert.ok(c !== undefined && champsLU.has(c), `tic ${tic} : « ${k} » (champ ${c}) lu, absent de LU`);
        vusChamps.add(c);
        // (lot L2-5, décision 118 h ; m-2 de contre-l2-4.md) la grandeur est présente ET non nulle ; forme d'avant :
        //     assert.ok(vus.get(tic)[cle(grandeurDe(c).chemin)] !== undefined, `tic ${tic} : observer() sans la grandeur du champ ${c}`);
        // où une grandeur null (par exemple `coeur: null`) passait. La condition « sous une lentille ou une feuille ouverte à
        // cet ancrage » n'est pas éprouvée ici (observer(vue, { j2: true }), sans état d'écran) : limite dite au rapport.
        // (M1 de contre-l3-4.md) le chemin entier de la grandeur, et non sa seule clé de premier niveau ; forme d'avant :
        //     const valeur = vus.get(tic)[cle(grandeurDe(c).chemin)];
        const valeur = valeurDe(vus.get(tic), grandeurDe(c).chemin);
        assert.ok(valeur !== undefined && valeur !== null, `tic ${tic} : observer() sans la grandeur du champ ${c} (${valeur})`);
      }
    }
    assert.deepEqual([...champsLU].filter(c => !vusChamps.has(c)), [], `graine ${graine} : chaque champ de LU est lu`);
    const vrai = new Map(r.scripte.decisions.map(d => [d.tic, JSON.stringify(d.commandes)]));
    decisions += vrai.size;
    for (const t of new Set([...vrai.keys(), ...ombre.keys()])) assert.equal(ombre.get(t), vrai.get(t), `graine ${graine}, tic ${t} : la politique écran décide autrement`);
  }
  assert.ok(decisions >= 20, `${decisions} décisions`);
});

// Lot L2, tâche 4 : la vue observée (src/interface/automates/vue-observee.js) refait d'observer() ce que le Scripté du
// Dédale lit en plus des Scriptés du J2 — le trésor et le plafond de S du premier cœur (champ 11 : la jauge, `coeur`) et,
// au tableau de bord (champ 29), le cran, la Curiosité et φC (`apercus.reglages`) ; le reste du tableau de bord reste à 0.
// Sur la trame du Dédale, graine 1, au tic 600 (trésor non nul), les valeurs refaites égalent celles de la trame. Essai
// écrit après le code de la tâche (écart déclaré au rapport, lot-l2-4.md), vu en échec sur la vue observée d'avant.
// Mutations : le trésor ou le plafond non recopiés ; les réglages non recopiés.
test('J3-81 (vue observée) : trésor et plafond du cœur, cran, Curiosité et φC du tableau de bord refaits d\'observer() égaux à la trame (Le dédale, graine 1, tic 600)', async () => {
  const P = await import('../src/jeu/partie.js');
  const { creerVueObservee } = await import('../src/interface/automates/vue-observee.js');
  const { lireLieuActe2 } = await import('../tools/arene-acte2.mjs');
  const partie = P.creerPartie(lireLieuActe2('dedale'), { graine: 1 });
  P.avancerPartie(partie, 601);
  const vue = LT.creerLecteur().lire(P.prendreTrame(partie).buffer);
  const v = creerVueObservee().lire(observer(vue, { j2: true }));
  assert.ok(vue.coeurs[LT.CO_TRESOR] > 0, `trésor ${vue.coeurs[LT.CO_TRESOR]}`);
  assert.deepEqual([v.coeurs[LT.CO_TRESOR], v.coeurs[LT.CO_PLAFOND]], [vue.coeurs[LT.CO_TRESOR], vue.coeurs[LT.CO_PLAFOND]], 'trésor et plafond de S');
  assert.ok(v.tableauBord, 'la vue observée porte le tableau de bord');
  for (const k of ['TB_CRAN', 'TB_CURIOSITE', 'TB_PHI_COEUR']) assert.equal(v.tableauBord[LT[k]], vue.tableauBord[LT[k]], k);
  for (let i = 0; i < LT.TB_LARGEUR; i++) if (![LT.TB_CRAN, LT.TB_CURIOSITE, LT.TB_PHI_COEUR].includes(i)) assert.equal(v.tableauBord[i], 0, `colonne ${i}`);
});

// Lot L3, tâche 4 (cahier du jalon 3, partie 4 § 8.1 ; J3-81, J3-90) : Carmin a sa politique écran — LIEUX_ECRAN_ACTE2
// le nomme (l'essai J3-81 b ci-dessus prend alors sa LU), COMMANDES_CARMIN est la liste des types que son Scripté émet
// (relue dans sa source : chaque littéral `{ type: '…'`), et COMMANDES_SCRIPTE_ACTE2 la porte (decision 118 a).
// Mutations : 'carmin' ôté de LIEUX_ECRAN_ACTE2 ; un type ôté de COMMANDES_CARMIN.
test('L3-4 (J3-81 b) : Carmin a sa politique écran ; COMMANDES_CARMIN est ce que son Scripté émet, sous toutes ses options', async () => {
  const { readFileSync } = await import('node:fs');
  const PE = await import('../src/interface/automates/politiques-ecran.js');
  assert.ok(LIEUX_ECRAN_ACTE2.includes('carmin'), `LIEUX_ECRAN_ACTE2 : ${LIEUX_ECRAN_ACTE2.join(', ')}`);
  const { COMMANDES_CARMIN, LU } = await import('../src/interface/automates/politique-carmin.js');
  const source = readFileSync(new URL('../src/interface/automates/politique-carmin.js', import.meta.url), 'utf8');
  const emis = [...new Set([...source.matchAll(/\{ type: '(\w+)'/g)].map(m => m[1]))].sort();
  assert.ok(emis.includes('retenue') && emis.includes('vouer') && emis.includes('mordre'), emis.join(', '));
  assert.ok(Array.isArray(COMMANDES_CARMIN) && Object.isFrozen(COMMANDES_CARMIN));
  assert.deepEqual([...COMMANDES_CARMIN].sort(), emis, 'COMMANDES_CARMIN : les types émis');
  assert.deepEqual(PE.COMMANDES_SCRIPTE_ACTE2.carmin, COMMANDES_CARMIN);
  // les champs que le Scripté de Carmin lit et qu'aucun Scripté d'avant ne lisait : la Retenue (38), les sites (41), les
  // épingles des rivales (24)
  for (const c of [24, 38, 41]) assert.ok(LU.some(l => l.champ === c), `LU : champ ${c}`);
  // la politique écran de Carmin se crée, avec les options de son Scripté
  assert.equal(typeof PE.creerPolitiqueEcran('carmin').decider, 'function');
  assert.equal(typeof PE.creerPolitiqueEcran('carmin', { cran: 0, sansCiterne: true }).decider, 'function');
});

// J3-90 pour Carmin, graine 1, la partie entière (la fin du lieu, 5 410 depuis la décision 263, 7 210 avant) : comme l'essai du Dédale. La partie
// se perd (le Scripté de Carmin ne gagne aucune graine, J3-64 0/10, lot-l3-3.md) : l'ombre est jugée sur toute la partie.
// Mesuré au lot (prototype) : 38 décisions, 0 écart ; la partie perdue au tic 7 200 (stockInsuffisant).
// Mutations : la vue observée sans les sites (champ 41), sans les épingles des rivales (24) ou sans le cran noté (38).
// (Corrections après contre-épreuve, M1 de contre-l3-4.md) La grandeur d'un champ lu est cherchée au chemin entier de sa
// ligne (valeurDe) : la ligne `retenue` (champ 38) n'est montrée que la feuille du gisement ouverte (« acte2.feuille.
// gisement »), que la sortie d'observer(vue, { j2: true }) n'ouvre jamais. Le Scripté lit le champ 38 à 98 tics de la
// graine 1, premier 659, et la feuille n'est ouverte à aucun (mesuré). Ce cas, que le § 5.2 de la partie 5 veut voir
// échouer, n'est admis que nommé : LU_HORS_ECRAN de politique-carmin.js, le Choix D2 de lot-l3-4.md, en attente du
// directeur ; un champ lu hors de l'écran sans y être nommé fait échouer l'essai, et une entrée qui n'est plus lue hors
// de l'écran aussi (l'exception se retire quand le directeur tranche D2). Forme d'avant de la lecture :
//     const valeur = vus.get(tic)[cle(grandeurDe(c).chemin)];
//     assert.ok(valeur !== undefined && valeur !== null, `tic ${tic} : observer() sans la grandeur du champ ${c} (${valeur})`);
// (la clé « acte2 », toujours présente, rendait l'essai vert sur le champ 38). La partie est jouée une fois pour cet essai
// et le suivant (partieCarmin1).
// (S1-1f) `donnees` : 'lieu', le lieu livré, ou 'libre', ses données d'avant la pousse choisie (décision 154 a)
const carmin1 = {};
function partieCarmin1(donnees = 'lieu') {
  if (carmin1[donnees]) return carmin1[donnees];
  const lus = new Map(), vus = new Map(), ombre = new Map(), pe = creerPolitiqueEcran('carmin'), sortie = [];
  const r = jouerScripte('carmin', { graine: 1, duree: 7220, source: donneesDe('carmin', donnees), options: { envelopper: (vue, tic) => {
    const o = observer(vue, { j2: true });
    vus.set(tic, o);
    const n = pe.decider(o, sortie);
    if (n > 0) ombre.set(tic, JSON.stringify(sortie.slice(0, n)));
    return new Proxy(vue, { get(c, k) { if (typeof k === 'string') { const s = lus.get(tic) ?? new Set(); s.add(k); lus.set(tic, s); } return c[k]; } });
  } } });
  // les champs lus dont la grandeur n'est pas au chemin entier d'observer() du même tic : champ → tics
  const horsEcran = new Map();
  for (const [tic, cles] of lus) for (const k of cles) {
    const c = champDe[k], g = c === undefined ? null : grandeurDe(c);
    if (g === null) continue;
    const valeur = valeurDe(vus.get(tic), g.chemin);
    if (valeur === undefined || valeur === null) { const t = horsEcran.get(c) ?? []; if (t.at(-1) !== tic) t.push(tic); horsEcran.set(c, t); }
  }
  return (carmin1[donnees] = { r, lus, vus, ombre, horsEcran });
}

test('J3-90, Carmin, graine 1 : chaque clé lue par le Scripté est un champ de LU, chaque champ de LU est lu, sa grandeur est dans observer() du même tic ; la politique écran, sur observer() seul, décide comme le Scripté', async () => {
  const PC = await import('../src/interface/automates/politique-carmin.js');
  const { LU } = PC;
  const champsLU = new Set(LU.map(l => l.champ));
  const { r, lus, ombre, horsEcran } = partieCarmin1();
  assert.notEqual(r.issue.etat, 'enCours', `la partie finit : ${JSON.stringify(r.issue)}`);
  const vusChamps = new Set();
  for (const [tic, cles] of lus) {
    for (const k of cles) {
      const c = champDe[k];
      assert.ok(c !== undefined && champsLU.has(c), `tic ${tic} : « ${k} » (champ ${c}) lu, absent de LU`);
      vusChamps.add(c);
    }
  }
  // (refondu, lot T3-6, décision 263 : à la graine 1 du lieu livré, les conditions du second chemin et du bras à rendre ne sont pas réunies, et le champ 15 n'y est pas lu ; il l'est au lieu d'avant, que ce fichier joue
  // aussi. Forme d'avant : la seule partie du lieu livré)
  for (const cles of partieCarmin1('libre').lus.values()) for (const k of cles) vusChamps.add(champDe[k]);
  assert.deepEqual([...champsLU].filter(c => !vusChamps.has(c)), [], 'chaque champ de LU est lu');
  // seuil « aucun champ lu hors de l'écran » (partie 5, J3-90), hors les exceptions nommées (LU_HORS_ECRAN, au directeur)
  const nommes = new Set((PC.LU_HORS_ECRAN ?? []).map(e => e.champ));
  for (const [c, tics] of horsEcran) assert.ok(nommes.has(c), `le champ ${c} est lu hors de l'écran à ${tics.length} tics (premier ${tics[0]}) : sa grandeur (${grandeurDe(c).chemin}) n'est pas dans observer() du même tic, et LU_HORS_ECRAN ne le nomme pas`);
  for (const c of nommes) assert.ok(horsEcran.has(c), `LU_HORS_ECRAN nomme le champ ${c}, qui n'est plus lu hors de l'écran : l'exception est à retirer`);
  const vrai = new Map(r.scripte.decisions.map(d => [d.tic, JSON.stringify(d.commandes)]));
  // Refonte L3-5 (décision 145 b) : forme d'avant « assert.ok(vrai.size >= 30, …) ». Carmin à 4 jetons ne répète plus ses
  // Appels refusés faute de jeton : 38 décisions à la graine 1 avant (b) (307ea15), 24 après (22168af, mesuré) ; le seuil
  // garde une partie qui décide (au moins 20), la Retenue et le vœu restent exigés ci-dessous.
  // (refondu, lot T3-6, décision 279 a : ses Appels ne se perdent plus, il en pose 19 au lieu de 42 à la graine 1, et décide 16 fois au lieu de 41. Le seuil de 20 reste sur le lieu d'avant, ci-dessous. Forme d'avant : 20 ici)
  assert.ok(vrai.size >= 15, `${vrai.size} décisions`);
  // (refondu, lot T3-6, décision 267 c : au lieu livré, le joueur part à [Récolter], le cran que le Scripté veut : il n'a plus à le régler. Il le règle toujours au lieu d'avant, où l'on part à [Piller]. Forme d'avant :
  // les deux au lieu livré)
  const avant = partieCarmin1('libre').r.scripte.decisions.map(d => JSON.stringify(d.commandes));
  assert.ok(avant.length >= 20, `${avant.length} décisions au lieu d'avant`);
  assert.ok(avant.some(s => s.includes('"retenue"')) && [...vrai.values()].some(s => s.includes('"vouer"')), 'la Retenue et le vœu sont décidés');
  // (refondu, lot T3-6, décision 267 c : la politique écran ne connaît le cran d'une colonie que si elle l'a posé (LU_HORS_ECRAN, champ 38) ; elle presse donc une fois, sur chacune, le [Récolter] déjà choisi, ce qui
  // laisse le cran où il est. Rien d'autre n'est admis. Forme d'avant : les deux suites de commandes égales, telles quelles)
  const lieu = donneesDe('carmin', 'lieu'), colonies = lieu.gisements.flatMap((g, i) => g.colonie === undefined ? [] : [i]), presses = [];
  const dejaChoisi = c => c.type === 'retenue' && c.cran === lieu.retenueDepart && !presses.includes(c.gisement) && presses.push(c.gisement) > 0;
  const vues = new Map([...ombre].map(([t, s]) => [t, JSON.stringify(JSON.parse(s).filter(c => !dejaChoisi(c)))]).filter(([, s]) => s !== '[]'));
  for (const t of new Set([...vrai.keys(), ...vues.keys()])) assert.equal(vues.get(t), vrai.get(t), `tic ${t} : la politique écran décide autrement`);
  assert.ok(presses.length > 0 && presses.every(g => colonies.includes(g)), `[Récolter] pressé d'avance sur ${presses}, colonies ${colonies}`);
});

// (Corrections après contre-épreuve, M1 de contre-l3-4.md) L'exception que l'essai précédent admet, nommée et comptée :
// LU_HORS_ECRAN de politique-carmin.js ne nomme que le champ 38 (`retenue`), au Choix D2 de lot-l3-4.md, en attente du
// directeur (§ 5.2 de la partie 5 : l'afficher, lot I, ou l'ôter du Scripté, lot L) ; à la graine 1, c'est le seul champ
// lu hors de l'écran, à 98 tics (premier 659, dernier 6 479 : mesuré). À ces tics, la politique écran lit le cran qu'elle a
// noté (noterRetenue) : la vue observée n'a pas d'autre source. Le compte est celui de la mesure : il change si le Scripté
// change, et l'exception se relit alors.
// Mutations : LU_HORS_ECRAN vide, ou nommant un autre champ ; la ligne `retenue` de la table montrée sans condition.
test('J3-90, Carmin, graine 1 : exception D2 (lot-l3-4.md, au directeur) — le cran de la Retenue (champ 38), seul champ lu hors de l\'écran, nommé par LU_HORS_ECRAN, compté (96 tics, premier 659)', async () => {
  const { LU_HORS_ECRAN } = await import('../src/interface/automates/politique-carmin.js');
  assert.ok(Array.isArray(LU_HORS_ECRAN) && Object.isFrozen(LU_HORS_ECRAN), 'politique-carmin.js exporte LU_HORS_ECRAN, figée');
  assert.deepEqual(LU_HORS_ECRAN.map(e => [e.champ, e.nom]), [[38, 'retenue']]);
  for (const e of LU_HORS_ECRAN) {
    assert.ok(Object.isFrozen(e));
    assert.match(e.raison, /D2/, 'la raison nomme le Choix D2');
    assert.match(e.raison, /directeur/, 'la raison dit qu\'il attend le directeur');
  }
  // (refondu au lot S1-1f, décision 154 a : le compte est celui d'une partie d'avant la pousse choisie et s'y relit ; l'exception
  // elle-même, un seul champ, se juge aussi sur le lieu livré. Forme d'avant : « const { horsEcran } = partieCarmin1(); »)
  assert.deepEqual([...partieCarmin1().horsEcran.keys()], [38], 'le seul champ lu hors de l\'écran, au lieu livré');
  const { horsEcran } = partieCarmin1('libre');
  assert.deepEqual([...horsEcran.keys()], [38], 'le seul champ lu hors de l\'écran');
  const t = horsEcran.get(38);
  // Refonte L3-5 (décision 145 b et c) : forme d'avant « [98, 659, 6479] », titre d'avant « … compté (98 tics, premier 659) » ; le compte se relit quand le Scripté ou la
  // partie change (en-tête) : 110 tics, premier 659, dernier 7 199 après (b) (mesuré).
  // (refondu, lot T2b-1a, décision 182 a : la Poussée du joueur fait son chemin et la partie change. Forme d'avant : [110, 659, 7199])
  assert.deepEqual([t.length, t[0], t.at(-1)], [96, 659, 6359], 'les lectures du champ 38 hors de l\'écran (graine 1)');
});

// (Corrections après contre-épreuve, m2 de contre-l3-4.md) Le cran noté est le cran décidé : avec l'option `cran: 0`, la
// politique écran de Carmin décide la Retenue de C1 au cran 0, le note, et lit 0 au champ 38 de sa vue observée aux
// décisions suivantes ; elle décide comme le Scripté (même option) à chaque tic, jusqu'au tic 2 000. Sans la note de la
// valeur (le cran 1 noté quel qu'il soit, X4 de la contre-épreuve), elle repose la Retenue au cran 0 à la décision suivante.
// Mutations : X4 (cran noté 1) ; N1 (aucune note).
test('J3-90 (ombre), Carmin, option cran 0, graine 1 : la politique écran note le cran de la Retenue qu\'elle décide (0), le lit au champ 38 de sa vue observée, et décide comme le Scripté', async () => {
  const { ligneGisement } = await import('../src/interface/automates/scripte.js');
  const ombre = new Map(), pe = creerPolitiqueEcran('carmin', { cran: 0 }), sortie = [], crans = [];
  const r = jouerScripte('carmin', { graine: 1, duree: 2000, options: { cran: 0, envelopper: (vue, tic) => {
    const n = pe.decider(observer(vue, { j2: true }), sortie);
    if (n > 0) ombre.set(tic, JSON.stringify(sortie.slice(0, n)));
    const v = pe.vue();
    if (v !== null && v.tic === tic) { const g = ligneGisement(v, 7); if (g >= 0) crans.push([tic, v.retenue[g * LT.RE_LARGEUR + LT.RE_CRAN]]); }
    return vue;
  } } });
  const vrai = new Map(r.scripte.decisions.map(d => [d.tic, JSON.stringify(d.commandes)]));
  const retenues = [...vrai].filter(([, s]) => s.includes('"retenue"'));
  assert.ok(retenues.length >= 1 && retenues.every(([, s]) => s.includes('"cran":0')), `la Retenue au cran 0 décidée : ${JSON.stringify(retenues)}`);
  const t0 = retenues[0][0];
  const apres = crans.filter(([t]) => t > t0);
  assert.ok(apres.length >= 1, 'des décisions après la Retenue');
  assert.deepEqual([...new Set(apres.map(([, c]) => c))], [0], `le cran lu au champ 38 de la vue observée après le tic ${t0}`);
  for (const t of new Set([...vrai.keys(), ...ombre.keys()])) assert.equal(ombre.get(t), vrai.get(t), `tic ${t} : la politique écran décide autrement`);
});

// Lot L3, tâche 4 : la vue observée refait d'observer() ce que le Scripté de Carmin lit en plus de celui du Dédale —
// les sites (champ 41, `acte2.sites` : piste, place, vocation, état, cartes), les épingles des rivales (champ 24,
// `rivales[].epingles` : organisme, genre, place, tic d'effet) et le cran de la Retenue (champ 38 : celui de la feuille du
// gisement ouverte, `acte2.feuille`, sinon le dernier vu ou noté par noterRetenue, sinon −1). Sur la trame de Carmin,
// graine 1 : au tic 2 100 (un site mûr ou voué), les colonnes lues des sites égalent celles de la trame ; la feuille du
// gisement C1 (numéro 7) ouverte, le cran égale celui de la trame et reste vu feuille fermée ; noterRetenue le change.
// La partie est celle du Scripté de Carmin (jouerScripte), arrêtée au tic 2 101.
// Les épingles des rivales, sur une trame fabriquée (le raid de Carmin, genre raid, et un Appel de genre 0).
// Mutations : les sites non recopiés ; le cran de la feuille ignoré ; noterRetenue sans effet ; le genre du raid perdu.
test('J3-81 (vue observée), Carmin : sites et organes (41), cran de la Retenue (38) refaits d\'observer() égaux à la trame (graine 1, tic 2 100) ; noterRetenue', async () => {
  const P = await import('../src/jeu/partie.js');
  const { creerVueObservee } = await import('../src/interface/automates/vue-observee.js');
  // la partie du Scripté (la Retenue de C1 posée au tic 599, la Citerne vouée au tic 1 979 : mesuré au lot)
  const partie = jouerScripte('carmin', { graine: 1, duree: 2101 }).P;
  const vue = LT.creerLecteur().lire(P.prendreTrame(partie).buffer);
  const vo = creerVueObservee();
  const v = vo.lire(observer(vue, { j2: true }));
  // champ 41 : chaque ligne, les colonnes que le Scripté lit (et la piste −1 des lignes vides)
  const S = vue.sitesOrgane;
  let sites = 0;
  for (let r = 0; r < LT.SG_LIGNES; r++) {
    const b = r * LT.SG_LARGEUR;
    if (S[b + LT.SG_PISTE] >= 0) sites++;
    for (const k of ['SG_PISTE', 'SG_X', 'SG_Y', 'SG_VOCATION', 'SG_ETAT']) assert.equal(v.sitesOrgane[b + LT[k]], S[b + LT[k]], `ligne ${r}, ${k}`);
    if (S[b + LT.SG_PISTE] >= 0) for (let k = 0; k < 3; k++) assert.equal(v.sitesOrgane[b + LT.SG_CARTES + k], S[b + LT.SG_CARTES + k], `ligne ${r}, carte ${k}`);
  }
  assert.ok(sites >= 1, `${sites} site(s) au tic 2 100`);
  // champ 38 : la ligne de C1 (gisement 7 du lieu) au champ 7
  let g = -1;
  for (let r = 0; r < LT.GI_LIGNES; r++) if (vue.gisements[r * LT.GI_LARGEUR + LT.GI_NUMERO] === 7) g = r;
  assert.ok(g >= 0, 'C1 révélée');
  const cranTrame = vue.retenue[g * LT.RE_LARGEUR + LT.RE_CRAN];
  assert.equal(cranTrame, 1, 'la Retenue posée par le Scripté (Récolter)');
  const ligneV = () => { for (let r = 0; r < LT.GI_LIGNES; r++) if (v.gisements[r * LT.GI_LARGEUR + LT.GI_NUMERO] === 7) return r; return -1; };
  assert.equal(v.retenue[ligneV() * LT.RE_LARGEUR + LT.RE_CRAN], -1, 'feuille jamais ouverte, rien de noté : cran inconnu');
  vo.lire(observer(vue, { j2: true, feuille: { genre: 'gisement', numero: 7 } }));
  assert.equal(v.retenue[ligneV() * LT.RE_LARGEUR + LT.RE_CRAN], cranTrame, 'la feuille du gisement montre le cran');
  vo.lire(observer(vue, { j2: true }));
  assert.equal(v.retenue[ligneV() * LT.RE_LARGEUR + LT.RE_CRAN], cranTrame, 'feuille fermée : le cran vu reste');
  vo.noterRetenue(7, 0);
  vo.lire(observer(vue, { j2: true }));
  assert.equal(v.retenue[ligneV() * LT.RE_LARGEUR + LT.RE_CRAN], 0, 'le cran noté');
});

test('J3-81 (vue observée), Carmin : les épingles des rivales (24) refaites d\'observer() — organisme, genre (le raid ; un Appel au genre 0), place, tic d\'effet', async () => {
  const { creerVueObservee } = await import('../src/interface/automates/vue-observee.js');
  const { fabriquerTrame } = await import('./aides/fabrique-trame.mjs');
  const carte = Array.from({ length: 40 }, (_, y) => Array.from({ length: 40 }, (_, x) => (x < 6 && y < 6 ? '1' : x > 30 && y > 30 ? '2' : '.')).join(''));
  const T = fabriquerTrame({ carte, tic: 300, j2: {
    souches: [[1, 1, 60, 0, 0, 0, 1, 36, 0, 0], [2, 3, 60, 0, 0, 0, 1, 81, 5000, 2000]],
    intentionsAutres: [[2, LT.GENRES_INTENTION.raid, 20, 21, 1, 480], [2, LT.GENRES_INTENTION.appelGisement, 33, 34, 0, -1]],
  } });
  const vue = LT.creerLecteur().lire(T);
  const v = creerVueObservee().lire(observer(vue, { j2: true }));
  const A = vue.intentionsAutres, B = v.intentionsAutres;
  for (const k of ['IA_ORG', 'IA_GENRE', 'IA_X', 'IA_Y', 'IA_T_EFFET']) assert.equal(B[LT[k]], A[LT[k]], `le raid, ${k}`);
  assert.equal(B[LT.IA_GENRE], LT.GENRES_INTENTION.raid);
  for (const k of ['IA_ORG', 'IA_X', 'IA_Y', 'IA_T_EFFET']) assert.equal(B[LT.IA_LARGEUR + LT[k]], A[LT.IA_LARGEUR + LT[k]], `l'Appel, ${k}`);
  assert.equal(B[LT.IA_LARGEUR + LT.IA_GENRE], 0, 'un Appel : genre 0 (observer() ne dit que « appel »)');
  assert.equal(B[2 * LT.IA_LARGEUR + LT.IA_ORG], LT.VIDE, 'la ligne suivante est vide');
});
