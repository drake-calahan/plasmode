// Lot L, tâche 5 (cahier du jalon 2, § 7.7 ; J2-45, J2-38) : les journaux enregistrés des Scriptés (tools/journaux-j2.mjs)
// se rejouent à l'identique.
// - Les fichiers des graines 1 à 3 de chaque lieu (tests/donnees/j2-<lieu>-g<n>.json) et des campagnes de graines 1 à 3
//   (j2-campagne-g<n>.json) existent et sont bien formés (J2-45 : le harnais « moteurs » du lot C2 les rejoue).
// - Ceux de graine 1 se rejouent ici : creerPartie(lieu, { graine, porte, journal }), une empreinte par seconde identique,
//   la même issue, la même empreinte après la pioche, la matière gardée à 1e-12 à chaque seconde ; la campagne recompose
//   l'état porté de lieu en lieu (finirLieu) et le compare à celui qui a été enregistré.
// - J2-38, graine 1 : Le détour gagné à l'évaluation du tic 5 510, Premier contact avant 6 000 tics. La lampe : la mesure
//   se joue sur les données tenues par la vérification du § 4.5 (tâche 7) ; son instant est publié (rapport du lot L).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { creerPartie, avancerPartie, empreintePartie, etatPartie, mondeDe, porteePartie } from '../src/jeu/partie.js';
import { creerCampagne, finirLieu, graineDuLieu, LIEUX_ACTE_I } from '../src/jeu/campagne.js';
import { matiere } from '../src/logique/monde.js';
import { sansS1 } from '../tools/moteurs/lieux-s1.js';

const LIEUX = ['detour', 'contact', 'lampe'];
const url = f => new URL(`./donnees/${f}`, import.meta.url);
const lire = f => JSON.parse(readFileSync(url(f), 'utf8'));
// (S1 § 0.4 : les journaux ont été enregistrés avant les données S1 des lieux ; ancienne forme : le fichier livré tel quel)
const lieu = nom => sansS1(JSON.parse(readFileSync(new URL(`../src/logique/lieux/${nom}.json`, import.meta.url), 'utf8')));
const json = v => JSON.parse(JSON.stringify(v));

function bienForme(b, nom) {
  assert.equal(b.lieu, nom); assert.equal(b.automate, 'scripte'); assert.equal(b.pas, 10);
  assert.ok(Number.isInteger(b.graine) && b.graine >= 1);
  assert.ok(Number.isInteger(b.duree) && b.duree > 0 && b.duree <= 7200);
  assert.equal(b.empreintes.length, Math.floor(b.duree / 10));
  assert.ok(b.journal.length > 0 && b.journal.every(e => Number.isInteger(e.tic) && e.commande && typeof e.commande.type === 'string'));
  assert.ok(['gagne', 'perdu', 'enCours'].includes(b.issue.etat));
  assert.ok(b.matiere.ecartMax <= 1e-12, `matière enregistrée : ${b.matiere.ecartMax}`);
}

// rejoue le bloc `b` sur les données `source` avec l'état porté `porte` ; rend la partie finie
function rejouer(source, b, porte) {
  const P = creerPartie(source, { graine: b.graine, porte, journal: b.journal }), m = mondeDe(P);
  const m0 = Array.from(m.brule, (_, k) => matiere(m, k));
  for (let t = 0; t < b.duree; t++) {
    assert.equal(avancerPartie(P, 1), 1, `${b.lieu} : le tic ${t} se joue`);
    if (t % 10 === 9) {
      const j = (t + 1) / 10 - 1;
      if (empreintePartie(P) !== b.empreintes[j]) assert.fail(`${b.lieu}, graine ${b.graine} : empreinte de la seconde ${j + 1} (tic ${t}) différente`);
      for (let k = 0; k < m0.length; k++) {
        const x = matiere(m, k);
        if (!(Math.abs(x - m0[k]) <= 1e-12 * Math.max(1, Math.abs(m0[k])))) assert.fail(`${b.lieu} : matière ${k} ${x} pour ${m0[k]} au tic ${t}`);
      }
    }
  }
  avancerPartie(P, 1);   // la partie finie : le choix de la pioche inscrit au journal se rejoue, aucun tic de plus
  assert.equal(etatPartie(P).etat, b.issue.etat); assert.equal(etatPartie(P).tic, b.issue.tic);
  assert.equal(empreintePartie(P), b.empreinteFin, `${b.lieu} : empreinte de la partie finie`);
  return P;
}

test('J2-45 : les journaux des graines 1 à 3 de chaque lieu et des campagnes de graines 1 à 3 existent et sont bien formés', () => {
  for (const nom of LIEUX) {
    for (const g of [1, 2, 3]) {
      const f = `j2-${nom}-g${g}.json`;
      assert.ok(existsSync(url(f)), f);
      const d = lire(f);
      assert.equal(d.critere, 'J2-45'); assert.equal(d.graine, g); assert.equal(d.porte, null);
      bienForme(d, nom);
    }
  }
  for (const g of [1, 2, 3]) {
    const f = `j2-campagne-g${g}.json`;
    assert.ok(existsSync(url(f)), f);
    const d = lire(f);
    assert.equal(d.critere, 'J2-45'); assert.equal(d.campagne, g);
    assert.ok(d.lieux.length >= 1 && d.lieux.length <= 4);
    d.lieux.forEach((b, r) => {
      bienForme(b, LIEUX_ACTE_I[r]); assert.equal(b.rang, r); assert.equal(b.graine, graineDuLieu(g, r));
      if (r < d.lieux.length - 1) assert.equal(b.issue.etat, 'gagne', 'la campagne ne passe au lieu suivant qu\'après une victoire');
    });
  }
});

for (const nom of LIEUX) {
  test(`J2-45 : le journal de la graine 1 de ${nom} se rejoue à l'identique (empreinte de chaque seconde, issue, pioche, matière à 1e-12)`, () => {
    const d = lire(`j2-${nom}-g1.json`);
    rejouer(lieu(nom), d, null);
  });
}

test('J2-45 : le journal de la campagne de graine 1 se rejoue à l\'identique, lieu après lieu, avec l\'état porté', () => {
  const d = lire('j2-campagne-g1.json'), lieux = {};
  for (const n of LIEUX_ACTE_I) lieux[n] = lieu(n);
  const c = creerCampagne({ graine: 1, lieux });
  for (const b of d.lieux) {
    assert.equal(c.rang, b.rang);
    assert.deepEqual(json(c.porte), b.porte, `${b.lieu} : l'état porté à l'entrée`);
    const P = rejouer(lieux[b.lieu], b, c.porte);
    if (b.issue.etat === 'gagne') assert.deepEqual(json(porteePartie(P)), b.porteApres, `${b.lieu} : l'état porté à la sortie`);
    if (b.issue.etat !== 'enCours') finirLieu(c, P);
  }
  assert.equal(c.rang, d.rang); assert.equal(c.essais, d.essais);
});

// Refondé (décision 87 c) : avant, Le détour se gagnait à l'évaluation du tic 5 510 (fenêtres de 120 tics, fin 5 520).
// Refondé (décision 226 a, lot T2b-12) : avant, au tic 6 290 ; le flocon riche tenu vingt secondes après la dernière coupe, il se gagne au tic 5 600.
test('J2-38, graine 1 : le Scripté gagne Le détour à l\'évaluation du tic 5 600 et Premier contact avant 6 000 tics', () => {
  const detour = lire('j2-detour-g1.json'), contact = lire('j2-contact-g1.json');
  assert.equal(detour.issue.etat, 'gagne'); assert.equal(detour.ticGagne, 5600);
  assert.equal(contact.issue.etat, 'gagne'); assert.ok(contact.ticGagne < 6000, `Premier contact gagné au tic ${contact.ticGagne}`);
});
