// Le sol (§ 3.7) : gisements numérotés, reste recompté une fois par seconde, gisementAtteint et gisementEpuise publiés
// une seule fois, odeur d'un gisement épuisé éteinte, mucus qui s'efface lentement.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerMonde, avancer, matiere } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps } from '../src/logique/corps.js';
import { poserGisement } from '../src/logique/sol.js';
import { semer } from '../src/logique/scenes.js';

const L = 40, H = 24;
/** Un petit gisement A (5 cellules de 2) sous un corps de 13 cellules, un grand gisement B (13 cellules de 500) au loin. */
function scene() {
  const monde = creerMonde({ largeur: L, hauteur: H, graine: 2 });
  installerRegles(monde);
  const A = poserGisement(monde, { k: 0, x: 8, y: 12, rayon: 1, quantite: 2, richesse: 1.5, odorat: 5 });
  const B = poserGisement(monde, { k: 0, x: 31, y: 12, rayon: 2, quantite: 500, richesse: 1.5, odorat: 4 });
  const org = creerCorps(monde, { nom: 'un' });
  semer(monde, org, 8, 12, 2);
  return { monde, org, A, B };
}
const sommeGisement = (monde, g) => { const k = monde.etat.gisements[g].k; let s = 0; for (let i = 0; i < monde.N; i++) if (monde.gisement[i] === g) s += monde.reserve[k][i]; return s; };
const evenements = (monde, type, numero) => monde.evenements.filter(e => e.type === type && e.numero === numero);

test('sol : poserGisement numérote les gisements et garde leur fiche', () => {
  const { monde, A, B } = scene();
  assert.deepEqual([A, B], [1, 2]);
  assert.deepEqual(monde.etat.gisements[1], { numero: 1, k: 0, x: 8, y: 12, rayon: 1, richesse: 1.5, odorat: 5, initial: 10, reste: 10, atteint: false, atteintPar: 0, epuise: false });
  assert.equal(monde.etat.gisements[2].initial, 13 * 500);
  let n = 0; for (let i = 0; i < monde.N; i++) if (monde.gisement[i] === 1) { n++; assert.equal(monde.reserve[0][i], 2); assert.equal(monde.richesse[0][i], 1.5); }
  assert.equal(n, 5);
});

test('sol : une fois par seconde, le reste est recompté ; gisementAtteint et gisementEpuise une seule fois ; l\'odeur d\'un gisement épuisé s\'éteint', () => {
  const { monde, org } = scene(), depart = matiere(monde, 0);
  const odeurB = (() => { const m = creerMonde({ largeur: L, hauteur: H, graine: 2 }); installerRegles(m); poserGisement(m, { k: 0, x: 31, y: 12, rayon: 2, quantite: 500, richesse: 1.5, odorat: 4 }); return m.odeur; })();
  const odeurDepart = monde.odeur.slice();
  let epuiseAu = -1;
  for (let t = 0; t < 4000 && (epuiseAu < 0 || monde.tic < epuiseAu + 300); t++) {
    avancer(monde);
    if (monde.tic % 10 !== 0) continue;   // le relevé passe au tic de reste 9 : monde.tic vaut alors 10, 20…
    for (const g of [1, 2]) assert.equal(monde.etat.gisements[g].reste, sommeGisement(monde, g), `tic ${monde.tic}, gisement ${g}`);
    if (epuiseAu < 0 && monde.etat.gisements[1].epuise) epuiseAu = monde.tic;
  }
  const atteint = evenements(monde, 'gisementAtteint', 1);
  assert.equal(atteint.length, 1, 'gisementAtteint une seule fois');
  assert.deepEqual(atteint[0], { tic: 9, type: 'gisementAtteint', numero: 1, k: 0, x: 8, y: 12, org: 1 });
  assert.equal(monde.etat.gisements[1].atteintPar, 1);
  assert.ok(epuiseAu > 0, 'le petit gisement s\'est épuisé');
  const epuise = evenements(monde, 'gisementEpuise', 1);
  assert.equal(epuise.length, 1, 'gisementEpuise une seule fois');
  assert.deepEqual(epuise[0], { tic: epuiseAu - 1, type: 'gisementEpuise', numero: 1, k: 0, x: 8, y: 12 });
  assert.ok(monde.etat.gisements[1].reste <= 0 || monde.etat.gisements[1].epuise);
  // l'odeur est celle du seul gisement B (celle de A, qui portait jusqu'en x = 14, a disparu)
  assert.ok(odeurDepart[12 * L + 12] > 0, 'A avait une odeur');
  assert.deepEqual(monde.odeur, odeurB);
  assert.ok(evenements(monde, 'gisementEpuise', 2).length === 0 && !monde.etat.gisements[2].epuise, 'B n\'est pas épuisé');
  assert.ok(evenements(monde, 'gisementAtteint', 2).length <= 1);
  assert.ok(Math.abs(matiere(monde, 0) - depart) <= 1e-9 * depart);
  assert.ok(org.n > 0);
});

test('sol : un gisement posé en cours de partie est apporté, prend le numéro suivant et s\'annonce comme les autres', () => {
  const { monde } = scene();
  for (let t = 0; t < 25; t++) avancer(monde);
  const C = poserGisement(monde, { k: 0, x: 8, y: 13, rayon: 0, quantite: 3, odorat: 0 });
  assert.equal(C, 3);
  assert.equal(monde.apporte[0], 3);
  for (let t = 0; t < 5; t++) avancer(monde);   // jusqu'au relevé du tic 29 compris
  assert.equal(monde.tic, 30);
  assert.deepEqual(evenements(monde, 'gisementAtteint', 3).map(e => [e.tic, e.org]), [[29, 1]]);
  // la cellule a quitté le gisement A : A ne la compte plus
  assert.equal(monde.gisement[13 * L + 8], 3);
  assert.equal(monde.etat.gisements[1].reste, sommeGisement(monde, 1));
});

test('sol : le mucus s\'efface lentement (facteur effacementMucus chaque seconde)', () => {
  const { monde } = scene(), i = 3 * L + 20;
  monde.mucus[i] = 1;
  let attendu = 1;
  for (let s = 1; s <= 30; s++) {
    for (let t = 0; t < 10; t++) avancer(monde);
    attendu *= 0.995;
    assert.equal(monde.mucus[i], attendu, `${s} s`);
  }
});
