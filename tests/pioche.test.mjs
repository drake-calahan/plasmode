// La pioche de fin de lieu (cahier du jalon 2, § 3.10.14 ; J2-28 (a), (b) ; lot E, tâche 3) : ouverture à lieuGagne d'un
// lieu à pioche (La lampe, ici un lieu fabriqué), pause de la logique, 4 cartes ou 5 si la biomasse a perdu 40 %, tirage
// par hash32 dans le lot sans doublon ni allèle porté, 4e carte des locus (aucune souche touchée), refus 19 et 5,
// pioche { carte } qui pose expressionEnAttente, rejouée au même tic.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  creerPartie, avancerPartie, mondeDe, evenements, etatPartie, choisirCarte, soumettreJoueur, journal, empreintePartie, porteePartie,
} from '../src/jeu/partie.js';
import { LOT_PREMIERE_PIOCHE, dansLot } from '../src/logique/evolution/alleles.js';
import { hash32 } from '../src/logique/evolution/genome.js';
import { biomasse, SEUIL_PERTE } from '../src/logique/evolution/pioche.js';

const lieu = () => ({
  nom: 'essai', refLieu: 2000, acte: 1, largeur: 40, hauteur: 40,
  murs: { boiteRonde: { cx: 20, cy: 20, rayon: 18 } }, depart: { x: 20, y: 20 }, goutte: 40,
  gisements: [
    { numero: 0, x: 20, y: 20, rayon: 2, parCellule: 23, richesse10: 15, odorat: 6 },
    { numero: 1, x: 25, y: 20, rayon: 2, parCellule: 40, richesse10: 15, odorat: 6 },
  ],
  notions: ['appel'], fin: 4800, objectif: { type: 'flocons', n: 1, exclus: [0] },
  observateur: null, vigilanceDepart: 0, curiositeDepart: 1, zonesCachees: [],
});

// une partie du lieu fabriqué, pioche à la victoire si `pioche` ; `avant(monde)` est appelé avant le premier tic
function partie({ graine = 1, pioche = true, journal: j = [], avant = null } = {}) {
  const P = creerPartie(lieu(), { graine, journal: j });
  const m = mondeDe(P);
  m.etatJ2.lieu.pioche = pioche;
  if (avant) avant(m);
  evenements(P);
  return P;
}
// joue jusqu'à la victoire ; rend les événements vus
function jusquALaVictoire(P, max = 3000) {
  const vus = [];
  for (let t = 0; t < max && etatPartie(P).etat === 'enCours'; t++) { avancerPartie(P, 1); vus.push(...evenements(P)); }
  return vus;
}

test('pioche : à lieuGagne d\'un lieu à pioche, piocheOuverte après lieuGagne, la logique en pause', () => {
  const P = partie(), m = mondeDe(P);
  const ev = jusquALaVictoire(P);
  assert.equal(etatPartie(P).etat, 'gagne');
  const g = ev.findIndex(e => e.type === 'lieuGagne'), o = ev.findIndex(e => e.type === 'piocheOuverte');
  assert.ok(g >= 0 && o > g, 'piocheOuverte suit lieuGagne');
  assert.equal(ev[o].tic, ev[g].tic, 'au même tic');
  assert.equal(m.etatJ2.pioche.etat, 1);
  assert.equal(etatPartie(P).pioche, true);
  const e0 = empreintePartie(P), t0 = m.tic;
  assert.equal(avancerPartie(P, 10, { auDela: true }), 0, 'avancerPartie rend 0 pioche ouverte');
  assert.equal(m.tic, t0); assert.equal(empreintePartie(P), e0);
  // sans pioche à la victoire : rien
  const Q = partie({ pioche: false }); jusquALaVictoire(Q);
  assert.equal(etatPartie(Q).etat, 'gagne'); assert.equal(mondeDe(Q).etatJ2.pioche.etat, 0); assert.equal(etatPartie(Q).pioche, false);
});

test('pioche : 4 cartes, 5 si la biomasse a perdu 40 % depuis son pic ; la perte est gardée', () => {
  const P = partie(); jusquALaVictoire(P);
  const Pi = mondeDe(P).etatJ2.pioche;
  assert.equal(Pi.cartes.filter(c => c.locus >= 0).length, 4);
  assert.ok(Pi.perte < SEUIL_PERTE);
  assert.equal(SEUIL_PERTE, 0.4);
  // un pic de biomasse dix fois plus grand que le corps : perte ≥ 0,4
  const Q = partie({ avant: m => { m.organismes[1].etatJ2.evolution.picBiomasse = 1000; } }); jusquALaVictoire(Q);
  const Qi = mondeDe(Q).etatJ2.pioche, o = mondeDe(Q).organismes[1];
  assert.equal(Qi.cartes.filter(c => c.locus >= 0).length, 5);
  assert.ok(Math.abs(Qi.perte - (1000 - biomasse(mondeDe(Q), o)) / 1000) < 1e-12, `perte ${Qi.perte}`);
});

test('pioche : tirage par hash32(graine, rang, i) dans le lot, sans doublon ni allèle porté ; 4e carte des locus', () => {
  const tirages = new Set();
  for (let graine = 1; graine <= 5; graine++) {
    const P = partie({ graine, avant: m => { m.organismes[1].genome[0] = 3; } }); jusquALaVictoire(P);
    const m = mondeDe(P), cartes = m.etatJ2.pioche.cartes.filter(c => c.locus >= 0);
    // la règle écrite : à chaque rang i, les allèles du lot ni portés ni déjà tirés, rangés par (locus, allèle)
    // (lot E1 du J3, partie 3 § 2.1 et § 2.5) le lot de la première pioche reste celui du J2 : LOT_PREMIERE_PIOCHE, ALLELES
    // étant devenu le lot de l'acte II (21). Refondu une fois ; forme d'avant :
    //   const restants = ALLELES.filter(a => !(a.locus === 0 && a.allele === 3)).map(a => [a.locus, a.allele]);
    const restants = LOT_PREMIERE_PIOCHE.filter(a => !(a.locus === 0 && a.allele === 3)).map(a => [a.locus, a.allele]);
    cartes.forEach((c, i) => {
      assert.ok(dansLot(c.locus, c.allele));
      assert.equal(c.greffe, 0, 'aucune greffe à l\'acte I : la 4e carte vient des locus');
      const r = hash32(m.graine, m.etatJ2.lieu.rang, i) % restants.length;
      assert.deepEqual([c.locus, c.allele], restants[r], `carte ${i}`);
      restants.splice(r, 1);
    });
    assert.ok(!cartes.some(c => c.locus === 0 && c.allele === 3), 'l\'allèle porté n\'est pas tiré');
    assert.equal(new Set(cartes.map(c => `${c.locus}.${c.allele}`)).size, cartes.length, 'sans doublon');
    tirages.add(JSON.stringify(cartes));
    // déterministe
    const Q = partie({ graine, avant: m2 => { m2.organismes[1].genome[0] = 3; } }); jusquALaVictoire(Q);
    assert.deepEqual(mondeDe(Q).etatJ2.pioche.cartes, m.etatJ2.pioche.cartes);
  }
  assert.ok(tirages.size > 1, 'les graines tirent des cartes différentes');
});

test('pioche : refus 19 sans pioche ouverte ; { passer } refusé (5) à la première pioche, état intact', () => {
  const P = partie();
  soumettreJoueur(P, { type: 'pioche', carte: 0 }); avancerPartie(P, 1);
  assert.ok(evenements(P).some(e => e.type === 'refus' && e.code === 19), 'pas de pioche');
  assert.equal(choisirCarte(P, { carte: 0 }), false, 'choisirCarte hors pioche : rien');
  jusquALaVictoire(P);
  const m = mondeDe(P), avant = JSON.stringify(m.etatJ2.pioche), e0 = empreintePartie(P);
  choisirCarte(P, { passer: true });
  assert.ok(evenements(P).some(e => e.type === 'refus' && e.code === 5 && e.commande === 'pioche'));
  assert.equal(JSON.stringify(m.etatJ2.pioche), avant); assert.equal(m.organismes[1].etatJ2.expressionEnAttente, null);
  choisirCarte(P, { carte: 7 });
  assert.ok(evenements(P).some(e => e.type === 'refus' && e.code === 5));
  assert.equal(empreintePartie(P), e0, 'les refus laissent l\'état intact');
});

test('pioche : { carte } pose expressionEnAttente, pioche choisie, génome inchangé ; rejouée au même tic', () => {
  const P = partie(); jusquALaVictoire(P);
  const m = mondeDe(P), o = m.organismes[1], c2 = { ...m.etatJ2.pioche.cartes[2] }, t = m.tic;
  assert.equal(choisirCarte(P, { carte: 2 }), true);
  assert.deepEqual(o.etatJ2.expressionEnAttente, { locus: c2.locus, allele: c2.allele });
  assert.equal(m.etatJ2.pioche.etat, 2);
  assert.deepEqual([...o.genome], [0, 0, 0, 0, 0, 0, 0, 0], 'le génome ne change qu\'à l\'expression');
  assert.equal(etatPartie(P).pioche, false);
  const j = journal(P), e = j[j.length - 1];
  assert.equal(e.tic, t); assert.equal(e.commande.type, 'pioche'); assert.equal(e.commande.carte, 2);
  assert.deepEqual(porteePartie(P).expressionEnAttente, { locus: c2.locus, allele: c2.allele });
  // rejeu du journal : même pioche, même choix, même empreinte
  const R = partie({ journal: j }); jusquALaVictoire(R); avancerPartie(R, 1);
  assert.deepEqual(mondeDe(R).organismes[1].etatJ2.expressionEnAttente, o.etatJ2.expressionEnAttente);
  assert.equal(mondeDe(R).etatJ2.pioche.etat, 2);
  assert.equal(empreintePartie(R), empreintePartie(P));
});
