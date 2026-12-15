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

test('sol : poserGisement refuse des arguments invalides (rien n\'est posé ni compté) et ne compte que ce qu\'il pose', () => {
  const { monde } = scene();
  for (let t = 0; t < 5; t++) avancer(monde);
  const avant = matiere(monde, 0), apporte = monde.apporte[0], n = monde.etat.gisements.length, odeur = monde.odeur.slice();
  const base = { k: 0, x: 20, y: 6, rayon: 2, quantite: 10, richesse: 1.5, odorat: 3 };
  for (const faux of [{ rayon: 1.5 }, { rayon: 2.5 }, { rayon: -1 }, { x: 20.5 }, { y: NaN }, { x: '20' }, { quantite: -10 }, { quantite: NaN }, { quantite: Infinity },
    { richesse: -1 }, { richesse: NaN }, { odorat: -2 }, { odorat: Infinity }, { k: 1 }, { k: 0.5 }, { k: -1 }]) {
    assert.throws(() => poserGisement(monde, { ...base, ...faux }), RangeError, JSON.stringify(faux));
  }
  assert.equal(monde.etat.gisements.length, n); assert.equal(monde.apporte[0], apporte); assert.equal(matiere(monde, 0), avant);
  assert.deepEqual(monde.odeur, odeur, 'aucune odeur peinte');
  // un disque qui déborde sur la bordure de murs : seules les cellules posées sont comptées
  const g = poserGisement(monde, { ...base, x: 1, y: 1, rayon: 2 });
  let pose = 0; for (let i = 0; i < monde.N; i++) if (monde.gisement[i] === g) pose += monde.reserve[0][i];
  assert.equal(monde.etat.gisements[g].initial, pose); assert.equal(monde.apporte[0] - apporte, pose);
  assert.ok(pose > 0 && pose < 13 * 10);
  assert.ok(Math.abs(matiere(monde, 0) - avant) <= 1e-12 * avant, 'la matière reste comptée');
  // une odeur de portée non entière se peint aussi (sa décroissance est continue)
  const h = poserGisement(monde, { ...base, x: 30, y: 18, rayon: 1, odorat: 2.5 });
  assert.ok(monde.odeur[18 * L + 33] > 0, 'odeur peinte à 2 cellules du bord');
  // un gisement qui ne pose rien (tout dans les murs) est vide dès sa pose : ni odeur, ni gisementEpuise
  const odeur2 = monde.odeur.slice(), vide = poserGisement(monde, { ...base, x: 0, y: 0, rayon: 0 });
  assert.equal(monde.etat.gisements[vide].initial, 0); assert.equal(monde.etat.gisements[vide].epuise, true);
  assert.deepEqual(monde.odeur, odeur2);
  for (let t = 0; t < 20; t++) avancer(monde);
  assert.deepEqual(evenements(monde, 'gisementEpuise', vide), []);
  assert.equal(monde.etat.gisements[h].epuise, false);
});
