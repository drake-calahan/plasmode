// J3-11 (cahier du jalon 3, partie 1 ; modèle formel § 19 ; lot C3) : le départ pré-simulé (`departSimule`). Cinq points :
//   (1) un lieu dont le JSON donne `departSimule: { journal, tics }` se charge en jouant `tics` tics depuis la goutte de 40,
//       avec la graine, le génome et les héritages de la partie (l'état porté, `porte` de creerPartie) ; rien n'est posé
//       à la main ;
//   (2) deux chargements des mêmes données donnent la même empreinte au tic `tics` ;
//   (3) l'état chargé est identique, bit à bit (empreinte et instantané), à celui d'une partie jouée en direct avec le
//       même journal, puis arrêtée au même tic ;
//   (4) `tics` > 1 200, ou un journal qui commande au-delà de `tics`, est refusé au chargement (RangeError, en français) ;
//   (5) après le chargement, la Retenue vaut Piller sur chaque gisement de P, et 3 jetons sont libres (acte II, dès Carmin).
// Règle : points 1 à 3, graines 1 à 10, n sur n. Le journal a le format de `journal(partie)` (src/jeu/partie.js : une
// liste [{ tic, commande }]) : partie 4 § 3.3, Choix, et § 11 (contrat demandé à la partie 1).
// (Le coût de chargement des 1 200 tics est mesuré par tools/cout-depart.mjs, hors de npm test : aucune mesure de temps ici.)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chargerLieu, verifierLieu } from '../src/logique/lieux/charger.js';
import { empreinteMonde, instantane } from '../src/logique/monde.js';
import { creerPartie, avancerPartie } from '../src/jeu/partie.js';
import { L_RYTHME } from '../src/logique/evolution/genome.js';
import { LIBRE } from '../src/logique/intention.js';
import { JOURNAL, lieuDepart } from './aides/lieu-depart.mjs';


// l'état porté d'une partie précédente (porteePartie) : un génome Tachycarde (rythme 1 : le pouls de l'organisme à
// 30 tics change le départ) et une marque de lieu
function porteEssai() {
  const m = chargerLieu(lieuDepart(null), { graine: 1 });
  const genome = Array.from(m.organismes[1].genome); genome[L_RYTHME] = 1;
  const marques = Array.from(m.organismes[1].marques); marques[0] = 1;
  return { genome, marques };
}

const TICS = 300;   // points 1 à 3 (graines 1 à 10) ; le point 5 et le refus jouent les 1 200 tics du cahier

test('J3-11 (1, 2, 3) : le départ se joue depuis la goutte, avec graine, génome et héritages ; deux chargements, une empreinte ; identique à la partie jouée en direct (graines 1 à 10)', () => {
  const porte = porteEssai();
  let differe = 0;
  for (let graine = 1; graine <= 10; graine++) {
    // (1) le lieu se charge au tic `tics` : la goutte de 40 a joué, et rien n'a été posé à la main (le point 3 le prouve)
    const a = creerPartie(lieuDepart(TICS), { graine, porte }).monde;
    assert.equal(a.tic, TICS, `graine ${graine} : le lieu se charge au tic ${TICS}`);
    assert.ok(a.organismes[1].n !== 40, `graine ${graine} : la goutte de 40 a grandi pendant le départ`);
    assert.equal(a.organismes[1].genome[L_RYTHME], 1, `graine ${graine} : le génome de la partie`);
    assert.equal(a.organismes[1].P.periodePouls, 30, `graine ${graine} : le génome exprimé avant le départ (Tachycarde)`);
    // (2) deux chargements des mêmes données
    const b = creerPartie(lieuDepart(TICS), { graine, porte }).monde;
    assert.equal(empreinteMonde(b), empreinteMonde(a), `graine ${graine} : deux chargements, même empreinte`);
    // (3) la partie jouée en direct, même journal, même graine, même état porté, arrêtée au tic `tics`
    const P = creerPartie(lieuDepart(null), { graine, porte, journal: JOURNAL });
    assert.equal(avancerPartie(P, TICS, { auDela: true }), TICS);
    assert.equal(P.monde.tic, TICS);
    assert.equal(empreinteMonde(a), empreinteMonde(P.monde), `graine ${graine} : empreinte du chargement = partie en direct`);
    assert.equal(JSON.stringify(instantane(a)), JSON.stringify(instantane(P.monde)), `graine ${graine} : instantané identique, bit à bit`);
    // le génome et les héritages comptent : sans eux, un autre départ (la graine seule ne suffit pas)
    const sans = chargerLieu(lieuDepart(TICS), { graine });
    if (empreinteMonde(sans) !== empreinteMonde(a)) differe++;
  }
  assert.equal(differe, 10, 'le génome de la partie change le départ à chaque graine');
});

test('J3-11 (1) : chargerLieu sans départ garde le tic 0 et la goutte de 40 (le départ ne se joue que si le lieu le donne)', () => {
  const m = chargerLieu(lieuDepart(null), { graine: 1 });
  assert.equal(m.tic, 0);
  assert.equal(m.organismes[1].n, 40);
});

test('J3-11 (4) : tics > 1 200, ou un journal qui commande au-delà de tics, est refusé au chargement (RangeError, en français)', () => {
  const refuse = (d, motif, quoi) => {
    assert.throws(() => verifierLieu(d), motif, quoi);
    assert.throws(() => chargerLieu(d, { graine: 1 }), motif, `${quoi} (au chargement)`);
    assert.throws(() => creerPartie(d, { graine: 1 }), motif, `${quoi} (à la partie)`);
  };
  refuse(lieuDepart(1201), /^RangeError: lieu : departSimule\.tics 1201 \(au plus 1 200\)$/, 'tics 1 201');
  refuse(lieuDepart(120), /^RangeError: lieu : departSimule : le journal commande au tic 120, au-delà du départ \(tics 120\)$/,
    'une commande au tic 120 d\'un départ de 120 tics (le tic 120 est le premier de la partie)');
  const tard = lieuDepart(1200, [...JOURNAL, { tic: 1250, commande: { type: 'rappeler', epingle: 1 } }]);
  refuse(tard, /^RangeError: lieu : departSimule : le journal commande au tic 1250, au-delà du départ \(tics 1200\)$/, 'une commande au tic 1 250');
  // le journal a le format de journal(partie) : une liste [{ tic, commande }], tic entier ≥ 0
  const pasListe = lieuDepart(300); pasListe.departSimule.journal = 'journal-essai';
  assert.throws(() => verifierLieu(pasListe), /^TypeError: lieu : departSimule\.journal est une liste \[\{ tic, commande \}\] \(le format de journal\(partie\)\)$/);
  const ticFaux = lieuDepart(300); ticFaux.departSimule.journal[1].tic = -1;
  assert.throws(() => verifierLieu(ticFaux), /^TypeError: lieu : departSimule\.journal\[1\] : tic -1 \(un entier ≥ 0\)$/);
  const sansCommande = lieuDepart(300); delete sansCommande.departSimule.journal[0].commande;
  assert.throws(() => verifierLieu(sansCommande), /^TypeError: lieu : departSimule\.journal\[0\] : commande \{ type, \.\.\. \} attendue$/);
  // à la borne : 1 200 tics, une commande au tic 1 199
  assert.equal(verifierLieu(lieuDepart(1200, [...JOURNAL, { tic: 1199, commande: { type: 'rappeler', epingle: 1 } }])), true);
});

test('J3-11 (5) : après le départ de 1 200 tics, la Retenue vaut Piller sur chaque gisement de P et 3 jetons sont libres', () => {
  const d = lieuDepart(1200), m = chargerLieu(d, { graine: 1 }), j = m.organismes[1];
  assert.equal(m.tic, 1200);
  const deP = d.gisements.filter(g => g.colonie !== undefined).map(g => g.numero);
  assert.deepEqual(deP, [5]);
  for (const g of deP) assert.equal(j.retenue[g], 2, `gisement ${g} : Piller (2), le cran de départ (§ 19)`);
  assert.ok([...j.retenue].every(c => c === 2), 'Piller partout : le départ ne règle aucune Retenue');
  assert.equal(j.etat.jetons.length, 3, '3 jetons à l\'acte II');
  assert.deepEqual(j.etat.jetons.map(t => t.etat), [LIBRE, LIBRE, LIBRE], 'les épingles du départ atteintes : 3 jetons libres');
  assert.equal(j.etat.intentions.length, 0);
});
