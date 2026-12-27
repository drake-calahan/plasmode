// Décision 154 (a, b, l) du J3 (sprint S1, lot S1-1f) : « le corps n'obéit qu'au joueur ». La règle « pousser seul »
// (tests/bras.test.mjs) est une donnée de lieu, `pousseChoisie`, comme celles du sprint S1 (docs/v2/s1/SPEC.md § 0.4 :
// « absentes : la règle d'avant ») : posée à 1 dans les six lieux de la campagne, elle manque aux journaux gelés du J1 et
// du J2 (sansS1), qui se rejouent au bit près (§ 4.1). Une partie sauvée avant elle garde la règle sous laquelle elle a
// été jouée : l'exploration libre.
// Mutations qui doivent faire échouer un essai : le chargeur pose 1 sans la donnée ; porteeSeule lit l'absence comme 1 (un état
// relu sans la clé suivrait la règle neuve) ; sansS1 garde la donnée ; la donnée lue aussi pour une rivale.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { avancerPartie, copierEtat, creerPartie, empreintePartie, mondeDe, restaurerPartie, soumettreJoueur, tailleEtat } from '../src/jeu/partie.js';
import { decoderPartie } from '../src/jeu/sauvegarde.js';
import { chargerLieu, verifierLieu } from '../src/logique/lieux/charger.js';
import { porteeSeule } from '../src/logique/pointes.js';
import { sansS1 } from '../tools/moteurs/lieux-s1.js';

const lire = nom => JSON.parse(readFileSync(new URL(`../src/logique/lieux/${nom}.json`, import.meta.url), 'utf8'));
const LIEUX = ['eveil', 'detour', 'contact', 'lampe', 'dedale', 'carmin'];

/** Les naissances du joueur en `tics` tics, sans attrait, hors d'un flocon et hors de toute odeur. */
function bras(P, tics) {
  const M = mondeDe(P), org = M.organismes[1];
  let n = 0;
  for (let t = 0; t < tics; t++) {
    if (avancerPartie(P, 1) === 0) break;
    for (let a = org.n - 1; a >= 0; a--) {
      const j = org.liste[a];
      if (M.ne[j] === M.tic - 1 && M.dir[j] <= 7 && M.dirige[j - M.voisin[M.dir[j]]] === 0 && M.gisement[j] === 0 && !(M.odeur[j] > 0)) n++;
    }
  }
  return n;
}

test('154 a : pousseChoisie est une donnée de lieu — 1 dans les six lieux, lue pour le joueur seul ; absente, l\'état du lieu ne la porte pas (la règle d\'avant) ; sansS1 l\'ôte ; toute autre valeur est refusée en la nommant', () => {
  for (const nom of LIEUX) {
    const d = lire(nom);
    assert.equal(d.pousseChoisie, 1, `${nom} : la donnée`);
    const M = chargerLieu(d, { graine: 1 });
    assert.equal(M.etatJ2.lieu.pousseChoisie, 1, nom);
    assert.deepEqual(M.organismes.slice(1).map(o => porteeSeule(M, o)), M.organismes.slice(1).map((o, a) => (a > 0 ? 2 : d.notions.includes('curiosite') ? d.curiositeDepart : 0)), `${nom} : le joueur seul`);   // (T3-1, décision 230 f : au Dédale la Curiosité part à 0, et rien n'y part seul ; forme d'avant : 1 partout où elle se règle)
    const s = sansS1(d);
    assert.equal('pousseChoisie' in s, false, nom);
    const A = chargerLieu(s, { graine: 1 });
    assert.equal('pousseChoisie' in A.etatJ2.lieu, false, `${nom} : posée seulement si le lieu la donne (l'empreinte d'avant ne bouge pas)`);
    assert.equal(porteeSeule(A, A.organismes[1]), 2, nom);
  }
  const d = lire('contact');
  for (const v of [0, 1]) assert.equal(verifierLieu({ ...d, pousseChoisie: v }), true, String(v));
  for (const v of [2, -1, 0.5, true, '1', null]) assert.throws(() => verifierLieu({ ...d, pousseChoisie: v }), /pousseChoisie/, String(v));
});

test('154 l : une partie sauvée avant la règle (état de version 2, Premier contact, tic 1 000) garde l\'exploration libre, même relue sous le lieu d\'aujourd\'hui', () => {
  const octets = new Uint8Array(readFileSync(new URL('./donnees/sauvegarde-j2-contact-v2.plsm', import.meta.url)));
  const P = restaurerPartie(lire('contact'), decoderPartie(octets).etat), M = mondeDe(P), org = M.organismes[1];
  assert.equal('pousseChoisie' in M.etatJ2.lieu, false, 'l\'état relu ne porte pas la règle');
  assert.equal(porteeSeule(M, org), 2, 'partout : la règle sous laquelle la partie a été jouée');
  soumettreJoueur(P, { type: 'rappeler', tout: true });
  assert.ok(bras(P, 900) > 10, 'des bras partent encore seuls dans cette partie-là');
});

test('154 l : une partie sauvée sous la règle la garde ; la partie relue est la même 600 tics plus loin, au bit près', () => {
  const P = creerPartie(lire('lampe'), { graine: 2 });
  avancerPartie(P, 900);
  const tampon = new ArrayBuffer(tailleEtat(P)); copierEtat(P, tampon);
  const Q = restaurerPartie(lire('lampe'), tampon), M = mondeDe(Q);
  assert.equal(M.etatJ2.lieu.pousseChoisie, 1);
  assert.equal(porteeSeule(M, M.organismes[1]), 1, 'Curiosité 1');
  assert.equal(bras(P, 600), 0); assert.equal(bras(Q, 600), 0);
  assert.equal(empreintePartie(Q), empreintePartie(P));
});

// (corrections après la contre-épreuve de S1-1f, m5 : sa mutation K6b survivait)
test('154 a, c : sous la règle, une cellule du joueur dont aucune voisine n\'est libre dit qu\'elle n\'a pas de direction (bdir 8) dès sa note, sans garder la dernière : l\'aperçu d\'un autre cran ne la compte pas', () => {
  const P = creerPartie(lire('lampe'), { graine: 1 }), M = mondeDe(P), org = M.organismes[1];
  soumettreJoueur(P, { type: 'appeler', x: M.L >> 1, y: M.H >> 1 });
  // une cellule entourée avant ce tic (voisines nées plus tôt, ou murs) et notée à ce tic (tous les 4 tics de son âge)
  const aEu = new Set(); let jugees = 0;
  for (let t = 0; t < 900; t++) {
    for (let a = 0; a < org.n; a++) { const i = org.liste[a]; if (M.bdir[i] <= 7 && M.front[i] !== 0) aEu.add(i); }
    if (avancerPartie(P, 1) === 0) break;
    const T = M.tic - 1;
    for (let a = 0; a < org.n; a++) {
      const i = org.liste[a];
      if (((T - M.ne[i]) & 3) !== 0 || M.ne[i] >= T) continue;
      let close = true;
      for (let d = 0; d < 8 && close; d++) { const j = i + M.voisin[d]; close = M.mur[j] !== 0 || (M.proprio[j] !== 0 && M.ne[j] < T); }
      if (!close) continue;
      if (aEu.has(i)) jugees++;
      assert.deepEqual([M.front[i], M.bdir[i]], [0, 8], `tic ${T}, cellule ${i % M.L}, ${i / M.L | 0}`);
    }
  }
  assert.ok(jugees > 20, `${jugees} notes de cellules entourées qui avaient eu une direction`);
});
