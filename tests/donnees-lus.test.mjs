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
//       partie gagnée au tic 5 770, mesuré au lot).
// Mutations qui doivent faire échouer ces essais : une entrée de LU ôtée (tableauBord) ; un champ de LU faux ; la ligne
// `apercus` ôtée de GRANDEURS_J2 ; la vue observée sans le tableau de bord ou sans le trésor du cœur (vue-observee.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as LT from '../src/interface/lecteur-trame.js';
import { disposition } from '../src/logique/trame-format.js';
import { GRANDEURS_AFFICHEES, GRANDEURS_J2 } from '../src/interface/grandeurs-affichees.js';
import { observer } from '../src/interface/observer.js';
import { LIEUX_ECRAN_ACTE2, creerPolitiqueEcran } from '../src/interface/automates/politiques-ecran.js';
import { jouerScripte } from '../tools/automates/scriptes.mjs';

const D = disposition(8, 8);
const champDe = Object.fromEntries(D.champs.flatMap(c => c.parties.map(p => [p.nom, c.numero])));
for (const k of ['tic', 'W', 'H', 'N']) champDe[k] = 1;   // l'en-tête, lu par le lecteur
const GRANDEURS = [...GRANDEURS_AFFICHEES, ...GRANDEURS_J2];
// la grandeur affichée qui porte un champ : la première ligne qui le nomme et qui a un chemin
const grandeurDe = champ => GRANDEURS.find(g => g.champs.includes(champ) && g.chemin !== null) ?? null;
// la clé de premier niveau de la sortie d'observer() (« acte2.bandeau.tresor » : acte2)
const cle = chemin => chemin.split('.')[0];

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
  const lus = new Map(), vus = new Map(), ombre = new Map(), pe = creerPolitiqueEcran('dedale'), sortie = [];
  const r = jouerScripte('dedale', { graine: 1, options: { envelopper: (vue, tic) => {
    const o = observer(vue, { j2: true });
    vus.set(tic, o);
    const n = pe.decider(o, sortie);
    if (n > 0) ombre.set(tic, JSON.stringify(sortie.slice(0, n)));
    return new Proxy(vue, { get(c, k) { if (typeof k === 'string') { const s = lus.get(tic) ?? new Set(); s.add(k); lus.set(tic, s); } return c[k]; } });
  } } });
  assert.equal(r.issue.etat, 'gagne', JSON.stringify(r.issue));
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
      const valeur = vus.get(tic)[cle(grandeurDe(c).chemin)];
      assert.ok(valeur !== undefined && valeur !== null, `tic ${tic} : observer() sans la grandeur du champ ${c} (${valeur})`);
    }
  }
  assert.deepEqual([...champsLU].filter(c => !vusChamps.has(c)), [], 'chaque champ de LU est lu');
  const vrai = new Map(r.scripte.decisions.map(d => [d.tic, JSON.stringify(d.commandes)]));
  assert.ok(vrai.size >= 20, `${vrai.size} décisions`);
  for (const t of new Set([...vrai.keys(), ...ombre.keys()])) assert.equal(ombre.get(t), vrai.get(t), `tic ${t} : la politique écran décide autrement`);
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
