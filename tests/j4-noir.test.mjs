// J4-02 : le noir. Vue à 6 cellules, sans tache, odeurs au-delà (cahier du J4, § 3.8.2 ; courbe 11 ; lot L11, tâche 1b).
//
// (a) Avec `vue: 6`, une cellule à distance de Dial 30 du corps est révélée, celle à 35 ne l'est pas ; avec le défaut
//     (pas de `vue`), 60 et 65. Le rayon vaut 5 × vue (monde.rayonRevelation), lu par revelerDial et revelerDijkstra.
// (b) Au Noir (un lieu qui donne `vue`) et dans `zonesCachees`, `tache()` ne rend aucune tache (rayon 0, centre −1,
//     classe −1), et la trame ne porte aucune ligne de tache pour ces gisements (champ 8).
// (c) Le champ 61 porte min(15, round(15·odeur)) à chaque cellule, révélée ou non ; au Noir, des cellules non
//     révélées ont une odeur (« 6 cellules puis odeurs seules »). La calcite seule : tests/j4-trame.test.mjs.
// (d) Le cône de l'Œil n'est pas testé ici (partie des organes : tests/j4-oeil.test.mjs).
// Règle : n sur n, graines 1 à 3. Seuil : exact.
// Mutations qui doivent faire échouer ces essais (tools/sondes/mutations-l11-1b.mjs) : revelerDial ou revelerDijkstra qui
// lisent la constante RAYON_REVELATION (M22, M23) ; des taches au Noir (M24) ; les zones cachées ignorées (M25) ; une tache
// vide publiée au champ 8 (M26) ; le rayon du lieu non posé (M27) ; vue 13 admise (M28) ; tracesOdeurs inconnue (M29).
// Corrections après la contre-épreuve de L11-1b (docs/v2/j4/contre-l11-1b.md) : les bornes des zones cachées exclues
// (X4, m1) ; la ligne de relevesActes34 qui envoie au chargeur du J4 un lieu des actes I ou II qui donne `vue` ou des zones
// cachées ôtée (X5, m2) ; le jugement « pas de tache » sorti de sol.js dans charger-actes34.js, tacheCachee (D1, règle 8).
//
// Le lieu du Noir (noir.json) est l'étape 2 du lot : ces essais chargent le lieu d'Éveil mis à l'acte III avec `vue`,
// et `zonesCachees` sous la forme lue par ce lot (rectangles { x0, y0, x1, y1 }, bornes comprises ; le centre du
// gisement dedans : pas de tache ; une lecture portée au directeur, docs/v2/j4/lot-l11-1b.md).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as F from '../src/logique/trame-format.js';
import { chargerLieu, verifierLieu, LENTILLES } from '../src/logique/lieux/charger.js';
import { revelerAutour, tache, RAYON_REVELATION } from '../src/logique/sol.js';
import { creerEcrivain, ecrireTrame } from '../src/logique/trame.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';

const eveil = () => JSON.parse(readFileSync(new URL('../src/logique/lieux/eveil.json', import.meta.url), 'utf8'));
// le lieu d'Éveil à l'acte III, avec `vue` s'il est donné
const lieu = (o = {}) => { const d = eveil(); d.acte = 3; Object.assign(d, o); return d; };

// les cellules révélées par une seule recherche depuis i0 (org.revele remis à 0 avant)
function revelesDepuis(monde, x0, y0) {
  const org = monde.organismes[1];
  org.revele.fill(0);
  revelerAutour(monde, org, y0 * monde.L + x0);
  return org.revele;
}

test('J4-02 (a) : vue 6, la cellule à distance de Dial 30 est révélée, celle à 35 non ; sans vue, 60 et 65 (graines 1 à 3)', () => {
  for (const graine of [1, 2, 3]) {
    const noir = chargerLieu(lieu({ vue: 6 }), { graine, bruitLongueur: 0 });
    assert.equal(noir.rayonRevelation, 30, `graine ${graine} : rayonRevelation = 5 × vue`);
    let R = revelesDepuis(noir, 52, 52), L = noir.L;
    assert.equal(R[52 * L + 52 + 6], 1, `graine ${graine}, vue 6 : 6 pas droits (Dial 30), révélée`);
    assert.equal(R[52 * L + 52 + 7], 0, `graine ${graine}, vue 6 : 7 pas droits (Dial 35), cachée`);
    assert.equal(R[(52 + 4) * L + 52 + 3], 1, `graine ${graine}, vue 6 : 3 diagonales et 1 pas droit (Dial 26), révélée`);
    assert.equal(R[(52 + 5) * L + 52 + 5], 0, `graine ${graine}, vue 6 : 5 diagonales (Dial 35), cachée`);
    const ouvert = chargerLieu(lieu(), { graine, bruitLongueur: 0 });
    assert.equal(ouvert.rayonRevelation, RAYON_REVELATION, `graine ${graine} : sans vue, le rayon par défaut (60, 12 cellules)`);
    R = revelesDepuis(ouvert, 52, 52);
    assert.equal(R[52 * L + 52 + 12], 1, `graine ${graine}, défaut : Dial 60, révélée`);
    assert.equal(R[52 * L + 52 + 13], 0, `graine ${graine}, défaut : Dial 65, cachée`);
  }
});

test('J4-02 (a) : à bruitLongueur 0,15 (Dijkstra), la vue 6 borne aussi la révélation (graines 1 à 3)', () => {
  for (const graine of [1, 2, 3]) {
    const loin = R => { let m = 0; for (let i = 0; i < R.length; i++) if (R[i] === 1) { const x = i % 104 - 52, y = ((i / 104) | 0) - 52; m = Math.max(m, Math.hypot(x, y)); } return m; };
    const n = R => R.reduce((s, v) => s + v, 0);
    const r6 = revelesDepuis(chargerLieu(lieu({ vue: 6 }), { graine }), 52, 52);
    const r12 = revelesDepuis(chargerLieu(lieu(), { graine }), 52, 52);
    assert.ok(loin(r6) <= 8, `graine ${graine} : vue 6, la cellule révélée la plus lointaine est à ${loin(r6).toFixed(2)} cellules (8 au plus)`);
    assert.ok(loin(r12) >= 11, `graine ${graine} : défaut, ${loin(r12).toFixed(2)} cellules (11 au moins)`);
    assert.ok(n(r6) < n(r12) / 3, `graine ${graine} : ${n(r6)} cellules révélées à vue 6 contre ${n(r12)}`);
  }
});

test('J4-02 (a) : la goutte du Noir ne révèle que sa vue (gisements révélés au départ, champ 6 de la trame)', () => {
  // le gisement 1 du lieu (monde 2) est à 16 cellules du départ : révélé par défaut (goutte de 40 cellules, rayon 12),
  // caché à vue 6
  for (const graine of [1, 2, 3]) {
    const noir = chargerLieu(lieu({ vue: 6 }), { graine }), ouvert = chargerLieu(lieu(), { graine });
    const bit = m => (m.etat.gisementsReveles[2] ?? 0) & 1;
    assert.equal(bit(ouvert), 1, `graine ${graine} : sans vue, le gisement 2 est révélé au départ`);
    assert.equal(bit(noir), 0, `graine ${graine} : à vue 6, le gisement 2 reste dans le noir`);
  }
});

test('J4-02 : verifierLieu accepte vue (entier de 1 à 12) et la lentille tracesOdeurs ; refuse le reste', () => {
  assert.ok(LENTILLES.includes('tracesOdeurs'), 'la lentille Traces des odeurs est connue (§ 4.2)');
  assert.equal(verifierLieu(lieu({ vue: 6, lentilles: ['flux', 'traces', 'tracesOdeurs'] })), true);
  assert.equal(verifierLieu(lieu({ vue: 12 })), true);
  for (const vue of [0, 13, -1, 'six', null]) assert.throws(() => verifierLieu(lieu({ vue })), /lieu : vue/, `vue ${JSON.stringify(vue)}`);
  assert.throws(() => verifierLieu(lieu({ zonesCachees: [{ x0: 3, y0: 2, x1: 1, y1: 9 }] })), /lieu : zone cachée/, 'rectangle renversé');
  assert.throws(() => verifierLieu(lieu({ zonesCachees: 'nord' })), /lieu : zonesCachees/, 'pas une liste');
  // un lieu de l'acte I garde son zonesCachees: [] (le chargeur des actes III et IV ne le lit pas autrement)
  assert.equal(verifierLieu(eveil()), true);
});

test('J4-02 (b) : au Noir, tache() rend vide pour chaque gisement, et la trame n\'a aucune ligne de tache (graines 1 à 3)', () => {
  for (const graine of [1, 2, 3]) {
    const noir = chargerLieu(lieu({ vue: 6 }), { graine }), G = noir.etat.gisements;
    for (let g = 1; g < G.length; g++) assert.deepEqual({ ...tache(noir, g) }, { cx: -1, cy: -1, rayon: 0, classe: -1 }, `graine ${graine}, gisement ${g}`);
    const tampon = new ArrayBuffer(F.tailleTrame(noir.L, noir.H)), E = creerEcrivain(noir, [tampon]);
    ecrireTrame(E, 0);
    const v = creerLecteur().lire(tampon);
    for (let r = 0; r < v.taches.length / 5; r++) assert.equal(v.taches[5 * r], F.VIDE, `graine ${graine} : ligne de tache ${r} vide`);
    // témoin : le même lieu sans vue a des taches (les gisements non révélés)
    const ouvert = chargerLieu(lieu(), { graine });
    assert.ok(tache(ouvert, 4).rayon > 0, `graine ${graine} : sans vue, le gisement 4 a sa tache`);
  }
});

test('J4-02 (b) : dans zonesCachees, tache() rend vide ; hors des zones, les taches restent (graines 1 à 3)', () => {
  // la zone couvre le centre du gisement 3 du lieu (monde 4, en (10, 52)), pas les autres
  for (const graine of [1, 2, 3]) {
    const m = chargerLieu(lieu({ zonesCachees: [{ x0: 5, y0: 45, x1: 15, y1: 60 }] }), { graine });
    assert.deepEqual({ ...tache(m, 4) }, { cx: -1, cy: -1, rayon: 0, classe: -1 }, `graine ${graine} : gisement 4 dans la zone`);
    assert.ok(tache(m, 5).rayon > 0, `graine ${graine} : gisement 5 hors de la zone, sa tache reste`);
    const tampon = new ArrayBuffer(F.tailleTrame(m.L, m.H)), E = creerEcrivain(m, [tampon]);
    ecrireTrame(E, 0);
    const v = creerLecteur().lire(tampon), numeros = [];
    for (let r = 0; r < v.taches.length / 5; r++) if (v.taches[5 * r] !== F.VIDE) numeros.push(v.taches[5 * r]);
    assert.ok(!numeros.includes(3), `graine ${graine} : pas de ligne de tache pour le gisement 3 du lieu (${numeros})`);
    assert.ok(numeros.includes(4), `graine ${graine} : la tache du gisement 4 du lieu est publiée (${numeros})`);
  }
});

test('J4-02 (c) : au Noir, le champ 61 porte l\'odeur de chaque cellule, révélée ou non ; des odeurs au-delà de la vue (graines 1 à 3)', () => {
  for (const graine of [1, 2, 3]) {
    const noir = chargerLieu(lieu({ vue: 6 }), { graine }), org = noir.organismes[1];
    const tampon = new ArrayBuffer(F.tailleTrame(noir.L, noir.H)), E = creerEcrivain(noir, [tampon]);
    ecrireTrame(E, 0);
    const v = creerLecteur().lire(tampon);
    let auDela = 0;
    for (let i = 0; i < noir.N; i++) {
      const attendu = Math.min(15, Math.round(15 * noir.odeur[i]));
      assert.equal(v.marquesJ4[i] >> 4, attendu, `graine ${graine}, cellule ${i}`);
      if (org.revele[i] === 0 && attendu > 0) auDela++;
    }
    assert.ok(auDela > 100, `graine ${graine} : ${auDela} cellules non révélées portent une odeur`);
  }
});

// Corrections après la contre-épreuve de L11-1b (contre-l11-1b.md, D1 et m1) : le jugement « pas de tache » (le Noir, les
// zones cachées) vit dans charger-actes34.js (tacheCachee), un fichier neuf du J4 ; tache() (sol.js, fichier chaud de
// l'acte II) n'en garde qu'une ligne d'appel (règle 8). Bornes comprises (lecture A2, portée au directeur).
test('J4-02 (b) : tacheCachee (charger-actes34.js) dit « pas de tache » au Noir et dans une zone cachée, bornes comprises', async () => {
  const { tacheCachee } = await import('../src/logique/lieux/charger-actes34.js');
  assert.equal(typeof tacheCachee, 'function', 'charger-actes34.js exporte tacheCachee (le jugement sorti de sol.js)');
  assert.equal(tacheCachee({}, 10, 52), false, 'ni vue ni zone : la tache reste');
  assert.equal(tacheCachee({ sansTaches: 1 }, 10, 52), true, 'au Noir : aucune tache');
  const m = { zonesCachees: [{ x0: 5, y0: 45, x1: 10, y1: 52 }] };
  for (const [x, y] of [[10, 52], [5, 45], [5, 52], [10, 45], [7, 50]]) assert.equal(tacheCachee(m, x, y), true, `(${x}, ${y}) dans la zone, bornes comprises`);
  for (const [x, y] of [[11, 52], [10, 53], [4, 45], [5, 44]]) assert.equal(tacheCachee(m, x, y), false, `(${x}, ${y}) hors de la zone`);
});

test('J4-02 (b) : un gisement dont le centre est sur une borne d\'une zone cachée n\'a pas de tache ; à une cellule de la borne, il la garde (graines 1 à 3)', () => {
  // le gisement 3 du lieu (monde 4) est en (10, 52) : sur le coin haut des bornes de la première zone, sur le coin bas
  // de la deuxième ; la troisième s'arrête une cellule avant lui
  for (const graine of [1, 2, 3]) {
    for (const z of [{ x0: 5, y0: 45, x1: 10, y1: 52 }, { x0: 10, y0: 52, x1: 15, y1: 60 }]) {
      const m = chargerLieu(lieu({ zonesCachees: [z] }), { graine });
      assert.deepEqual({ ...tache(m, 4) }, { cx: -1, cy: -1, rayon: 0, classe: -1 }, `graine ${graine} : centre (10, 52) sur une borne de ${JSON.stringify(z)}`);
    }
    for (const z of [{ x0: 5, y0: 45, x1: 9, y1: 60 }, { x0: 5, y0: 53, x1: 15, y1: 60 }]) {
      const m = chargerLieu(lieu({ zonesCachees: [z] }), { graine });
      assert.ok(tache(m, 4).rayon > 0, `graine ${graine} : centre (10, 52) à une cellule de ${JSON.stringify(z)}, la tache reste`);
    }
  }
});

// Correction après la contre-épreuve de L11-1b (m2) : la conduite de relevesActes34 telle que codée à 0e7d58b (lecture de
// l'auteur, portée au directeur avec A1 à A3) : un lieu des actes I ou II qui donne `vue`, ou des zones cachées non vides,
// relève de charger-actes34.js (vérifié par son bloc, chargé avec sa vue et ses zones) ; un `zonesCachees: []` (tous les
// lieux des actes I et II) n'y envoie pas.
test('J4-02 : un lieu de l\'acte I ou II qui donne vue ou des zones cachées relève du chargeur du J4 ; zonesCachees: [] non', async () => {
  const { relevesActes34 } = await import('../src/logique/lieux/charger-actes34.js');
  assert.equal(relevesActes34(eveil()), false, 'Éveil (acte I, zonesCachees: []) garde le bloc du lot C2 du J3');
  for (const acte of [1, 2]) {
    assert.equal(relevesActes34({ ...eveil(), acte, vue: 6 }), true, `acte ${acte}, vue 6`);
    assert.equal(relevesActes34({ ...eveil(), acte, zonesCachees: [{ x0: 5, y0: 45, x1: 15, y1: 60 }] }), true, `acte ${acte}, une zone cachée`);
    assert.throws(() => verifierLieu({ ...eveil(), acte, vue: 13 }), /lieu : vue/, `acte ${acte} : vue 13 refusée par le bloc du J4`);
    assert.throws(() => verifierLieu({ ...eveil(), acte, zonesCachees: [{ x0: 3, y0: 2, x1: 1, y1: 9 }] }), /lieu : zone cachée/, `acte ${acte} : rectangle renversé`);
    for (const graine of [1, 2, 3]) {
      const m = chargerLieu({ ...eveil(), acte, vue: 6 }, { graine, bruitLongueur: 0 });
      assert.equal(m.rayonRevelation, 30, `acte ${acte}, graine ${graine} : la vue du lieu est posée`);
      assert.deepEqual({ ...tache(m, 4) }, { cx: -1, cy: -1, rayon: 0, classe: -1 }, `acte ${acte}, graine ${graine} : pas de tache`);
      const z = chargerLieu({ ...eveil(), acte, zonesCachees: [{ x0: 5, y0: 45, x1: 15, y1: 60 }] }, { graine });
      assert.deepEqual({ ...tache(z, 4) }, { cx: -1, cy: -1, rayon: 0, classe: -1 }, `acte ${acte}, graine ${graine} : gisement 4 dans la zone`);
    }
  }
});
