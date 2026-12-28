// J3-25 Rivale contre rivale (cahier du jalon 3, partie 2 § 2.7 ; lot R5), et la prise par paire (décision 101 e).
// Mesure du cahier : une scène à Azur, Carmin et un joueur inerte. Quatre points :
//   (1) adversairesDe rend le joueur et l'autre rivale, par numéro croissant ;
//   (2) une rivale mord l'autre quand ce candidat a le plus fort U (cas fabriqué), et `prise` s'inscrit à l'indice de la
//       rivale qui prend ;
//   (3) le cœur à merci d'une rivale est traité par l'autre selon la règle du sort, avec H = 0, et le Lichen épargne
//       toujours ;
//   (4) aucun Troc, Tribut ni Pacte entre deux rivales n'est candidat.
// Et la décision 101 (e) : `etatJ2.prise` devient par paire (5 nombres, indice = l'organisme qui a pris ; partie 2 § 2.7) ;
// une rivale mordue par le joueur seul n'a aucune Rancune envers l'autre rivale.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerMonde, avancer, soumettre, ORGANISMES_MAX, empreinteMonde } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre, nouveauCoeur } from '../src/logique/corps.js';
import { placerCoeur } from '../src/logique/coeur.js';
import { poserGisement } from '../src/logique/sol.js';
import { GENRES_INTENTION as G, ACTES_SORT } from '../src/logique/trame-format.js';
import { DONNEES_RIVALES } from '../src/logique/rivales/donnees.js';
import { estimer, preparerEstimateurs } from '../src/logique/rivales/estimateurs.js';
import { marquerRivale } from '../src/logique/rivales/carmin.js';
import { deciderRivale, candidatsRivale, listeCandidats, adversairesDe, sortDuCoeur, poidsRivale, PHASE_RIVALES } from '../src/logique/rivales/rivale.js';
import { sceneTroisSouches } from './aides/trois-souches.mjs';

const sortie = () => new Int32Array(8);
function bloc(monde, org, x0, y0, x1, y1, m = 1) {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (!naitre(monde, org, y * monde.L + x, m)) throw new Error(`(${x}, ${y}) non libre`);
}

// Le joueur inerte (1) loin à l'ouest ; Azur (2) et Carmin (3) en deux colonnes au contact (x = 30 et x = 31), cœurs en
// y = 20. Aucune notion ouverte par défaut : les candidats sont ceux des notions passées.
function scene({ notions = ['morsure'], L = 60, H = 40 } = {}) {
  const monde = creerMonde({ largeur: L, hauteur: H, graine: 1, notions });
  installerRegles(monde, { structures: false });
  const joueur = creerCorps(monde, { nom: 'joueur', joueur: true }), azur = creerCorps(monde, { nom: 'azur' }), carmin = creerCorps(monde, { nom: 'carmin' });
  marquerRivale(azur, 2); marquerRivale(carmin, 3);
  bloc(monde, joueur, 3, 3, 5, 5);
  bloc(monde, azur, 30, 5, 30, 30); bloc(monde, carmin, 31, 5, 31, 30);
  for (const [org, x, y] of [[joueur, 4, 4], [azur, 30, 20], [carmin, 31, 20]]) { const c = nouveauCoeur(monde.K); c.cellule = y * L + x; org.etat.coeurs.push(c); }
  return { monde, joueur, azur, carmin };
}

test('J3-25 (1) : adversairesDe — le joueur inerte et l\'autre rivale, par numéro croissant', () => {
  const { monde, azur, carmin } = scene(), s = new Int32Array(ORGANISMES_MAX + 1);
  s.fill(-7); assert.deepEqual([...s.subarray(0, adversairesDe(monde, azur.id, s))], [1, 3]);
  s.fill(-7); assert.deepEqual([...s.subarray(0, adversairesDe(monde, carmin.id, s))], [1, 2]);
});

test('décision 101 (e) : etatJ2.prise est par paire — 5 nombres à 0 au chargement, indice = l\'organisme qui a pris', () => {
  const { joueur, azur, carmin } = scene();
  for (const org of [joueur, azur, carmin]) {
    assert.equal(org.etatJ2.prise.length, ORGANISMES_MAX + 1, `${org.nom} : 5 places (organismes 0 à 4)`);
    assert.ok([...org.etatJ2.prise].every(v => v === 0), `${org.nom} : 0 partout`);
  }
});

test('J3-25 (2) : une rivale mord l\'autre quand ce candidat a le plus fort U (cas fabriqué) ; sa feuille et son télégraphe visent l\'autre rivale', () => {
  const { monde, azur, carmin } = scene();
  // Azur a pris 100 S à Carmin (prise de Carmin à l'indice d'Azur) ; une cellule de Carmin au contact tombe dans 3 pouls
  carmin.etatJ2.prise[azur.id] = 100; monde.contactN[20 * monde.L + 31] = 3;
  const n = candidatsRivale(monde, carmin.id), C = listeCandidats(monde);
  let best = null;
  for (let a = 0; a < n; a++) if (best === null || C[a].U > best.U) best = C[a];
  assert.equal(best.genre, G.morsure, 'le meilleur candidat est une Morsure');
  assert.equal(best.cible, azur.id, 'sur Azur');
  assert.ok(best.U > 0);
  monde.tic = 4; const s = sortie();
  assert.equal(deciderRivale(monde, carmin.id, s), G.morsure);
  assert.equal(s[3], azur.id, 'la Morsure télégraphiée vise Azur');
  assert.ok(monde.evenements.some(e => e.type === 'telegraphe' && e.org === carmin.id && e.genre === G.morsure && e.cible === azur.id));
});

// Deux barres au contact, comme la scène contact (lot 0a), avec un joueur inerte au loin : Azur (2) et Carmin (3) ; Carmin
// mord de toutes ses cellules au contact (option morsure de la scène contact), Azur non. Les règles du lieu seules : pas de
// décision de rivale (l'étape rivales est ôtée, comme dans sceneContact), seuls les Appels du tic 0 jouent.
function sceneContactRivales() {
  const monde = creerMonde({ largeur: 60, hauteur: 30, graine: 1, nutriments: 1, notions: ['appel', 'coupe'] });
  installerRegles(monde, {});
  monde.etat.acte = 1;
  const rang = monde.etapes.findIndex(e => e.nom === 'rivales'); if (rang >= 0) monde.etapes.splice(rang, 1);
  const L = monde.L;
  poserGisement(monde, { k: 0, x: 6, y: 10, rayon: 1, quantite: 200, richesse: 1.5, odorat: 6 });
  poserGisement(monde, { k: 0, x: 53, y: 10, rayon: 1, quantite: 200, richesse: 1.5, odorat: 6 });
  poserGisement(monde, { k: 0, x: 4, y: 26, rayon: 1, quantite: 200, richesse: 1.5, odorat: 6 });
  const joueur = creerCorps(monde, { nom: 'joueur', joueur: true }), azur = creerCorps(monde, { nom: 'azur' }), carmin = creerCorps(monde, { nom: 'carmin' });
  marquerRivale(azur, 2); marquerRivale(carmin, 3);
  const peupler = (org, cellules) => { for (const i of cellules) { naitre(monde, org, i, 0.6); monde.phi[0][i] = 0.5; monde.provision[0][i] = 0.5 * org.P.capaciteReserve[0] * 0.6; } };
  const barre = (x0, x1) => { const l = []; for (let y = 8; y <= 12; y++) for (let x = x0; x <= x1; x++) l.push(y * L + x); return l; };
  peupler(azur, barre(5, 24)); peupler(carmin, barre(5, 24).map(i => ((i / L) | 0) * L + (59 - i % L)));
  peupler(joueur, [25 * L + 3, 25 * L + 4, 26 * L + 3, 26 * L + 4]);
  placerCoeur(monde, azur, 10 * L + 6); placerCoeur(monde, carmin, 10 * L + 53); placerCoeur(monde, joueur, 26 * L + 4);
  azur.etatJ2.morsure = 0; carmin.etatJ2.morsure = 1;
  soumettre(monde, { type: 'appeler', org: 2, x: 29, y: 10 });
  soumettre(monde, { type: 'appeler', org: 3, x: 30, y: 10 });
  return { monde, joueur, azur, carmin };
}

test('J3-25 (2) et décision 101 (e) : au contact entre deux rivales, `prise` s\'inscrit à l\'indice de la rivale qui prend ; le joueur, qui ne touche rien, n\'a rien pris', () => {
  const { monde, joueur, azur, carmin } = sceneContactRivales();
  for (let t = 0; t < 900; t++) { avancer(monde); monde.evenements.length = 0; }
  const recuC = carmin.etatJ2.contact.recu[0], recuA = azur.etatJ2.contact.recu[0];
  assert.ok(recuC > 0, `Carmin a reçu du S d'Azur (${recuC})`);
  assert.ok(Math.abs(azur.etatJ2.prise[carmin.id] - recuC) <= 1e-9 * recuC, `prise d'Azur à l'indice de Carmin ${azur.etatJ2.prise[carmin.id]} = S reçu par Carmin ${recuC}`);
  assert.ok(Math.abs(carmin.etatJ2.prise[azur.id] - recuA) <= 1e-9 * Math.max(1, recuA), `prise de Carmin à l'indice d'Azur ${carmin.etatJ2.prise[azur.id]} = S reçu par Azur ${recuA}`);
  assert.ok(azur.etatJ2.prise[carmin.id] > carmin.etatJ2.prise[azur.id], 'Carmin, qui mord, prend plus');
  for (const org of [azur, carmin]) {
    assert.equal(org.etatJ2.prise[joueur.id], 0, `${org.nom} : rien à l'indice du joueur`);
    assert.equal(org.etatJ2.prise[0], 0); assert.equal(org.etatJ2.prise[org.id], 0, `${org.nom} : rien à son propre indice`);
  }
  assert.ok([...joueur.etatJ2.prise].every(v => v === 0), 'le joueur (inerte, loin) : prise nulle');
});

// Ajouté après la mutation Q2 de tools/sondes/mutations-r5.mjs, qui survivait (aucun essai ne faisait couper une rivale
// par une autre) : la scène de tests/branchements.test.mjs (« décision 45 : coupe étrangère du joueur »), la coupe donnée
// par Carmin au lieu du joueur.
test('J3-25 (2) et décision 101 (e) : une coupe étrangère de Carmin sur Azur s\'inscrit à la prise d\'Azur à l\'indice de Carmin', () => {
  const W = 40, monde = creerMonde({ largeur: W, hauteur: 30, graine: 1 });
  installerRegles(monde, { structures: false });
  monde.etat.acte = 1;
  const joueur = creerCorps(monde, { nom: 'joueur', joueur: true }), azur = creerCorps(monde, { nom: 'azur' }), carmin = creerCorps(monde, { nom: 'carmin' });
  marquerRivale(azur, 2); marquerRivale(carmin, 3);
  const ix = (x, y) => y * W + x;
  naitre(monde, joueur, ix(3, 3), 1); placerCoeur(monde, joueur, ix(3, 3));
  for (const [x, y] of [[5, 15], [19, 10]]) naitre(monde, carmin, ix(x, y), 1);
  placerCoeur(monde, carmin, ix(5, 15));
  for (let x = 15; x <= 25; x++) naitre(monde, azur, ix(x, 15), 1);
  placerCoeur(monde, azur, ix(25, 15));
  const d0 = azur.etat.cumul.detritus[0];
  monde.executeurs.couper(monde, { type: 'couper', org: carmin.id, x0: 18.5, y0: 12, x1: 18.5, y1: 17, cible: azur.id });
  const coupe = azur.etat.cumul.detritus[0] - d0;
  assert.ok(coupe > 0, 'des cellules d\'Azur coupées');
  assert.ok(Math.abs(azur.etatJ2.prise[carmin.id] - coupe) <= 1e-12, `prise d'Azur à l'indice de Carmin ${azur.etatJ2.prise[carmin.id]} = S coupé ${coupe}`);
  assert.equal(azur.etatJ2.prise[joueur.id], 0, 'rien à l\'indice du joueur');
});

// Carmin (x = 12) entre le joueur (x = 11) et Azur (x = 13), trois colonnes de y = 5 à 30 ; les cœurs en y = 20 (la scène
// de tests/rivale.test.mjs, J3-23 a)
function mondeEntreDeux(notions = ['morsure', 'coupe']) {
  const monde = creerMonde({ largeur: 60, hauteur: 40, graine: 1, notions });
  installerRegles(monde, { structures: false });
  const joueur = creerCorps(monde, { nom: 'joueur', joueur: true }), azur = creerCorps(monde, { nom: 'azur' }), carmin = creerCorps(monde, { nom: 'carmin' });
  marquerRivale(azur, 2); marquerRivale(carmin, 3);
  bloc(monde, joueur, 11, 5, 11, 30); bloc(monde, carmin, 12, 5, 12, 30); bloc(monde, azur, 13, 5, 13, 30);
  for (const org of [joueur, azur, carmin]) { const c = nouveauCoeur(monde.K); c.cellule = 20 * monde.L + (org === joueur ? 11 : org === carmin ? 12 : 13); org.etat.coeurs.push(c); }
  return { monde, joueur, azur, carmin };
}

test('décision 101 (e) : une rivale mordue par le joueur seul n\'a aucune Rancune envers l\'autre rivale (Morsure, sort)', () => {
  const { monde, joueur, azur, carmin } = mondeEntreDeux();
  carmin.etatJ2.prise[joueur.id] = 100; monde.contactN[20 * monde.L + 12] = 3;
  const n = candidatsRivale(monde, carmin.id), C = listeCandidats(monde), g = new Float64Array(5);
  let surJoueur = 0, surAzur = 0;
  for (let a = 0; a < n; a++) {
    const c = C[a]; if (c.genre !== G.morsure) continue;
    preparerEstimateurs(monde, carmin.id); estimer(monde, carmin.id, c, g);
    if (c.cible === joueur.id) { assert.equal(g[3], 100, 'g_R envers le joueur : sa prise, × 1 (une cellule tombe)'); surJoueur++; }
    else if (c.cible === azur.id) { assert.equal(g[3], 0, 'g_R envers Azur : 0, Azur ne lui a rien pris'); surAzur++; }
  }
  assert.ok(surJoueur > 0 && surAzur > 0, `des Morsures candidates sur chacun (${surJoueur}, ${surAzur})`);
  const s = new Float64Array(3);
  sortDuCoeur(monde, carmin.id, joueur.id, s); assert.equal(s[1], 100, 'sort envers le joueur : g_R = 100');
  sortDuCoeur(monde, carmin.id, azur.id, s); assert.equal(s[1], 0, 'sort envers Azur : g_R = 0');
  // et l'inverse : ce qu'Azur a pris nourrit la Rancune envers Azur seule
  carmin.etatJ2.prise[joueur.id] = 0; carmin.etatJ2.prise[azur.id] = 30;
  sortDuCoeur(monde, carmin.id, joueur.id, s); assert.equal(s[1], 0);
  sortDuCoeur(monde, carmin.id, azur.id, s); assert.equal(s[1], 30);
});

test('J3-25 (3) : le cœur à merci d\'une rivale est traité par l\'autre selon la règle du sort, avec H = 0 ; le Lichen épargne toujours', () => {
  const w = DONNEES_RIVALES.carmin.poids;
  for (const [tresor, prise, humeur] of [[0, 0, 0], [5000, 0, 9], [0, 400, -9], [12, 3, 4]]) {
    const { monde, azur, carmin } = mondeEntreDeux(null);
    azur.etat.coeurs[0].tresor[0] = tresor; carmin.etatJ2.prise[azur.id] = prise; carmin.humeur[0] = humeur;
    const m = monde.etatJ2.mercis[0];
    m.org = azur.id; m.coeur = 0; m.attaquant = carmin.id; m.fin = 300;
    const g = new Float64Array(3), sort = sortDuCoeur(monde, carmin.id, azur.id, g);
    assert.equal(g[0], 0.75 * azur.n + tresor, 'g_V = 0,75 × cellules vues + trésor');
    assert.equal(g[1], prise, 'g_R = ce qu\'Azur a pris à Carmin');
    assert.equal(g[2], 20, `g_P = 20 + 10·max(0 ; H) avec H = 0 entre rivales (l'Humeur de Carmin envers le joueur, ${humeur}, n'y entre pas)`);
    const attendu = w.voracite * g[0] + w.rancune * g[1] >= w.prudence * 20 ? 'devorer' : 'epargner';
    assert.equal(sort, attendu, `trésor ${tresor}, prise ${prise}`);
    monde.tic = 4; const s = sortie();
    assert.equal(deciderRivale(monde, carmin.id, s), G.sort);
    assert.equal(s[3], azur.id);
    assert.equal(s[7], attendu === 'devorer' ? ACTES_SORT.devorer : ACTES_SORT.epargner, 'l\'acte annoncé suit la règle');
  }
  // le Lichen tient un cœur d'Azur à merci : Épargner, quels que soient g_V et g_R
  for (const [tresor, prise] of [[0, 0], [5000, 10000]]) {
    const { monde, azur, carmin: lichen } = mondeEntreDeux(null);
    marquerRivale(lichen, 4);
    azur.etat.coeurs[0].tresor[0] = tresor; lichen.etatJ2.prise[azur.id] = prise;
    const m = monde.etatJ2.mercis[0];
    m.org = azur.id; m.coeur = 0; m.attaquant = lichen.id; m.fin = 300;
    assert.equal(sortDuCoeur(monde, lichen.id, azur.id, new Float64Array(3)), 'epargner');
    monde.tic = 4; const s = sortie();
    assert.equal(deciderRivale(monde, lichen.id, s), G.sort);
    assert.equal(s[7], ACTES_SORT.epargner, `Lichen, trésor ${tresor}, prise ${prise} : Épargner`);
  }
});

test('J3-25 (4) : aucun Troc, Tribut ni Pacte entre deux rivales n\'est candidat (3 000 tics de la scène à trois souches, toutes notions de rivale)', () => {
  const { monde, script } = sceneTroisSouches({ graine: 1 });
  const permis = new Set([G.appelGisement, G.appelEtendue, G.appelFlair, G.morsure, G.poussee, G.coupeEtrangere, G.retracter, 9]);
  let vus = 0, surRivale = 0;
  for (let t = 0; t < 3000; t++) {
    script.tic(); avancer(monde); monde.evenements.length = 0;
    if (monde.tic % 10 !== PHASE_RIVALES + 1) continue;
    for (const o of [2, 3]) {
      if (monde.organismes[o].n === 0) continue;
      const n = candidatsRivale(monde, o), C = listeCandidats(monde);
      for (let a = 0; a < n; a++) {
        vus++;
        assert.ok(permis.has(C[a].genre), `genre ${C[a].genre} : ni Troc, ni Tribut, ni Pacte (aucun genre hors des actes du J2)`);
        if ((C[a].genre === G.morsure || C[a].genre === G.coupeEtrangere) && C[a].cible !== 1) surRivale++;
      }
    }
    // aucune commande traiter d'une rivale sur l'autre autre que Dévorer ou Épargner (la file, avant le tic suivant)
    for (const c of monde.attente) if (c.type === 'traiter') assert.ok(c.acte === 'devorer' || c.acte === 'epargner', `acte ${c.acte}`);
  }
  assert.ok(vus > 0 && surRivale > 0, `des candidats, dont sur l'autre rivale (${vus}, ${surRivale})`);
  assert.ok(poidsRivale(monde.organismes[3]).length === 5);
});

// Décision 101 (e) et empreintes du J2 (lot R5) : une prise par paire où seul le joueur a pris (le seul cas du J2, à
// deux organismes) entre à l'empreinte comme le nombre du J2 ; les journaux du J2 gardent leurs empreintes (relevés des
// batteries, tests/arene-j2.test.mjs, J2-38). Une prise d'une autre rivale change l'empreinte.
test('décision 101 (e) : une prise par paire du seul joueur garde l\'empreinte du J2 (le nombre) ; une prise d\'une autre rivale la change', () => {
  const { monde, azur, carmin } = scene();
  azur.etatJ2.prise[1] = 7.5;
  const parPaire = empreinteMonde(monde);
  azur.etatJ2.prise = 7.5;   // la forme du J2 (lot R1 à R4)
  assert.equal(empreinteMonde(monde), parPaire, 'seul le joueur a pris : même empreinte que le nombre du J2');
  azur.etatJ2.prise = [0, 7.5, 0, 0, 0]; azur.etatJ2.prise[3] = 2;
  const avecCarmin = empreinteMonde(monde);
  assert.notEqual(avecCarmin, parPaire, 'Carmin a pris aussi : l\'empreinte change');
  azur.etatJ2.prise = [0, 0, 0, 0, 0]; carmin.etatJ2.prise[2] = 7.5;
  assert.notEqual(empreinteMonde(monde), parPaire, 'la même quantité prise par une autre paire : une autre empreinte');
});
