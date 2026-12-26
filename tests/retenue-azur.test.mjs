// Décision 116 (b) du cahier du J3 (lot R6) : la Retenue dynamique d'Azur (décision 102 e ; partie 2 § 2.5 ; décision
// 16). Azur pille (cran 2) si sa satisfaction en P est < 0,5, récolte (cran 1) sinon ; « la satisfaction en P d'un
// organisme y est définie comme la moyenne sur ses cellules (à mesurer, essai d'abord) » (116 b). Elle règle sa Retenue par
// la commande `retenue` de la partie 1, une fois par pouls au plus, hors de son créneau d'action (§ 2.5). Quand le lieu
// donne `rivales[].retenue`, ce cran vaut pour toute la partie (décision 16) : la règle ne joue pas.
// Lectures du lot R6 (Choix portés au directeur, docs/v2/j3/lot-r6.md) :
// - le tic : celui de sa première décision du pouls (tic ≡ PHASE_RIVALES mod sa période, comme la garde du gué du Lichen) ;
// - la colonie : à chaque tel tic, une commande au plus, sur la première colonie (par numéro du lieu) révélée à Azur dont
//   le cran diffère du cran voulu ; les autres suivent aux pouls suivants ;
// - seule Azur (souche 2) suit cette règle ; Carmin et le Lichen gardent le cran du lieu (ou le cran de départ).
// Montage : le lieu de l'acte II de tests/carmin.test.mjs (maille d'Éveil, deux nutriments, colonie 5 de P), où la
// rivale est Azur, posée sur une seconde colonie (gisement 6, sous elle) ; 3 000 tics, graine 1.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { avancer } from '../src/logique/monde.js';
import { chargerLieu } from '../src/logique/lieux/charger.js';
import { estColonie } from '../src/logique/retenue.js';
import { gisementRevele } from '../src/logique/sol.js';
import { PHASE_RIVALES } from '../src/logique/rivales/rivale.js';
import { satisfactionAttendue } from './aides/troc.mjs';
import { sansS1 } from '../tools/moteurs/lieux-s1.js';

const lireJSON = nom => JSON.parse(readFileSync(new URL(`../src/logique/lieux/${nom}.json`, import.meta.url), 'utf8'));
function lieu({ souche = 2, retenue = undefined, colonieSous = { capacite: 120, taux1000: 150 } } = {}) {
  const d = sansS1(lireJSON('eveil'));  // (S1 : un lieu de l'acte II fabriqué, sans les données S1 d'Éveil)
  d.nom = 'essaiRetenue'; d.rang = 4; d.acte = 2; d.nutriments = 2; d.refLieu = 300; d.succession = false;
  d.gisements.push({ numero: 5, x: 30, y: 52, rayon: 2, richesse10: 15, odorat: 6, colonie: { capacite: 120, taux1000: 150 } });
  d.gisements.push({ numero: 6, x: 86, y: 52, rayon: 2, richesse10: 15, odorat: 6, colonie: colonieSous });
  d.notions = ['appel', 'cran', 'poussee', 'coupe', 'morsure', 'traiter', 'curiosite', 'retenue'];
  d.aides = ['rendre', 'garde', 'exprimer'];
  d.lentilles = ['flux', 'solidite', 'besoins'];
  d.rivales = [{ souche, numero: 2, depart: { x: 86, y: 52 }, goutte: 40, gisementSous: 6, jetons: 3, humeur: 0, genome: 'sauvage',
    notions: ['appel', 'cran', 'poussee', 'coupe', 'morsure', 'rendre', 'traiter', 'retenue'] }];
  if (retenue !== undefined) d.rivales[0].retenue = retenue;
  d.fin = 7210;
  d.objectif = { type: 'stock', k: 1, quantite: 100, colonies: 60, a: 7200 };
  d.objectifVariante = { type: 'stock', k: 1, quantite: 90, colonies: 60, a: 5400 };
  d.observateur = { type: 'laborantin', plafond: 3, seuilNiveau: 6, lampe: { fu10: 40, duree: 720, octants: 2, absorption10: 0 }, sel: { rayon: 12, duree: 1800 }, antibiotique: { rayon: 20, duree: 1800, perte10: 30 } };
  d.vigilanceDepart = 0;
  d.ambitions = [1, 3, 4, 5, 6, 7];
  d.marquesOffertes = [1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12, 13, 17, 18, 21]; d.pioche = true;
  return chargerLieu(d, { graine: 1 });
}

// joue `tics` tics ; à chaque tic, les crans de la rivale sur les colonies du lieu avant et après, et le cran voulu
function jouer(m, tics, f) {
  const r = m.organismes[2], lignes = [];
  for (let g = 1; g < m.etat.gisements.length; g++) if (estColonie(m, g)) lignes.push(g - 1);
  for (let t = 0; t < tics; t++) {
    const tic = m.tic, avant = lignes.map(n => r.retenue[n]), n0 = m.evenements.length;
    avancer(m);
    const apres = lignes.map(n => r.retenue[n]);
    f({ tic, avant, apres, lignes, r, evs: m.evenements.slice(n0) });
  }
  return lignes;
}

test('décision 116 (b) : Azur pille sous 0,5 de satisfaction en P (moyenne sur ses cellules), récolte au-dessus ; une commande au plus par pouls, à sa première décision du pouls', () => {
  const m = lieu(), per = m.organismes[2].P.periodePouls;
  let commandes = 0, voulus = new Set(), refus = 0;
  const lignes = jouer(m, 3000, ({ tic, avant, apres, lignes, r, evs }) => {
    refus += evs.filter(e => e.type === 'refus' && e.commande === 'retenue').length;
    const changees = apres.map((c, a) => (c !== avant[a] ? a : -1)).filter(a => a >= 0);
    if (tic % per !== PHASE_RIVALES) { assert.equal(changees.length, 0, `tic ${tic} : aucun réglage hors de la première décision du pouls`); return; }
    // le cran voulu, sur la satisfaction en P lue après le tic (le transport la calcule avant l'étape des rivales)
    const voulu = satisfactionAttendue(m, r, 1) < 0.5 ? 2 : 1;
    voulus.add(voulu);
    const aRegler = lignes.map((n, a) => (gisementRevele(m, n + 1, r) && avant[a] !== voulu ? a : -1)).filter(a => a >= 0);
    assert.ok(changees.length <= 1, `tic ${tic} : une commande au plus`);
    if (aRegler.length === 0) assert.equal(changees.length, 0, `tic ${tic} : rien à régler`);
    else { assert.deepEqual(changees, [aRegler[0]], `tic ${tic} : la première colonie révélée à régler`); assert.equal(apres[aRegler[0]], voulu); commandes++; }
  });
  assert.equal(lignes.length, 2, 'deux colonies au lieu');
  assert.equal(refus, 0, 'aucune commande retenue refusée');
  assert.ok(commandes >= 1, `au moins un réglage en 3 000 tics (${commandes} ; crans voulus : ${[...voulus]})`);
});

test('décision 116 (b) : un cran donné par le lieu (rivales[].retenue) vaut pour toute la partie ; Carmin ne suit pas la règle d\'Azur', () => {
  for (const [souche, retenue, attendu] of [[2, 1, 1], [2, 0, 0], [3, undefined, 2]]) {
    const m = lieu({ souche, retenue });
    jouer(m, 1200, ({ tic, apres }) => { for (const c of apres) assert.equal(c, attendu, `souche ${souche}, retenue ${retenue}, tic ${tic}`); });
  }
});

// Ajouté après le code, sur la mutation R3 de tools/sondes/mutations-r6.mjs (« à chaque décision et non une fois par
// pouls »), qui survivait : dans le lieu ci-dessus, la satisfaction en P d'Azur ne passe jamais sous 0,5 (sonde
// retenue-azur-r6, graines 1 à 10 : minimum 0,517), le cran voulu ne change pas et rien ne distingue une règle jouée à
// chaque décision. Sous la colonie pauvre (capacité 2, taux 5 ‰), la satisfaction passe sous 0,5 vers le tic 1 560 et
// le cran voulu bascule : les deux branches de la règle jouent, et une bascule tombe entre deux premières décisions.
test('décision 116 (b), colonie pauvre sous Azur : les deux crans voulus jouent, chacun à la première décision du pouls seulement', () => {
  const m = lieu({ colonieSous: { capacite: 2, taux1000: 5 } }), per = m.organismes[2].P.periodePouls;
  let commandes = 0, refus = 0;
  const voulus = new Set(), poses = new Set();
  jouer(m, 3000, ({ tic, avant, apres, lignes, r, evs }) => {
    refus += evs.filter(e => e.type === 'refus' && e.commande === 'retenue').length;
    const changees = apres.map((c, a) => (c !== avant[a] ? a : -1)).filter(a => a >= 0);
    if (tic % per !== PHASE_RIVALES) { assert.equal(changees.length, 0, `tic ${tic} : aucun réglage hors de la première décision du pouls`); return; }
    const voulu = satisfactionAttendue(m, r, 1) < 0.5 ? 2 : 1;
    voulus.add(voulu);
    const aRegler = lignes.map((n, a) => (gisementRevele(m, n + 1, r) && avant[a] !== voulu ? a : -1)).filter(a => a >= 0);
    assert.ok(changees.length <= 1, `tic ${tic} : une commande au plus`);
    if (aRegler.length === 0) assert.equal(changees.length, 0, `tic ${tic} : rien à régler`);
    else { assert.deepEqual(changees, [aRegler[0]], `tic ${tic} : la première colonie révélée à régler`); assert.equal(apres[aRegler[0]], voulu); poses.add(voulu); commandes++; }
  });
  assert.equal(refus, 0, 'aucune commande retenue refusée');
  assert.deepEqual([...voulus].sort(), [1, 2], 'les deux crans voulus');
  assert.deepEqual([...poses].sort(), [1, 2], 'Piller et Récolter posés par la règle');
  assert.ok(commandes >= 3, `au moins trois réglages (${commandes})`);
});
