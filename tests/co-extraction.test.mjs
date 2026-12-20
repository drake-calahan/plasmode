// Décision 145 (c) du J3 (lot L3, tâche 5 ; D2 de lot-l3-2.md) : la co-extraction d'une colonie, règle neuve. La somme
// des prises permises sur une colonie est bornée par sa repousse la plus forte, r·K/4 (4,5 P par pouls pour K 120 et
// r 0,15). Le premier preneur garde sa permise ; le suivant reçoit min(sa permise, borne − permises déjà prises). La règle
// vaut pour le joueur et pour les rivales.
//
// Lecture du lot (lot-l3-5.md, écarts) :
//   - « premier preneur » : les preneurs (organismes qui ont une cellule reliée sur la colonie au début du tic) se rangent
//     par numéro d'organisme, le joueur (organisme 1) avant les rivales ; l'ordre de service du transport tourne d'un tic
//     à l'autre et ne change aucun résultat (cahier du J1, § 7.4, tâche 6), il ne peut pas donner le rang ;
//   - « permise » : celle du cran (2, 4 ou sans plafond par pouls), lue de l'état, non la demande du tic ;
//   - le premier garde toute sa permise, même sous Piller (sans plafond) : la borne ne coupe que les suivants. Sinon un
//     preneur seul sous Piller ne tuerait plus la colonie, ce que J3-05 (3) exige (tests/retenue.test.mjs).
//
// Montage : deuxPreneurs (plus bas), sur le modèle de sceneColonie : le joueur tient `delta` cellules de la colonie, un
// second organisme (organisme 2) les autres, chacun relié à son cœur sur un gisement de S. Les deux ne poussent nulle part.
//   (1) le joueur à Récolter (4), le second à Récolter : le joueur garde 4 P par pouls, le second reçoit 0,5 (4,5 − 4) ;
//   (2) le joueur à Cueillir (2), le second à Récolter : le second reçoit 2,5 (4,5 − 2) ;
//   (3) à chaque tic, la permise du second ne dépasse pas la borne par tic moins la permise du joueur au même tic ;
//   (4) le joueur seul (le second hors de la colonie) garde toute sa permise sous Piller : au-delà de 4,5 P par pouls ;
//   (5) la matière reste exacte.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { creerMonde, avancer, matiere } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { poserGisement } from '../src/logique/sol.js';
import { poserColonie } from '../src/logique/retenue.js';
import { creerCorps, naitre } from '../src/logique/corps.js';
import { placerCoeur } from '../src/logique/coeur.js';
import { SU_PERMISE, SU_PERMISE_DER, SU_DEMANDE_DER, SUIVI_LARGEUR } from '../src/logique/retenue.js';

const BORNE = 0.15 * 120 / 4;   // r·K/4, P par pouls

// la scène à deux preneurs, bâtie ici sur le modèle de sceneColonie (scenes.js), élargie à 44 × 16 : le joueur (disque de
// rayon 3 en (8, 8) sur un gisement de S inépuisable, pont de x = 12 à 19) tient les `delta` cellules de la colonie
// (disque de rayon 2 en (22, 8), K 120, r 0,15, N 120) les plus proches de (19, 8) ; le second (disque en (36, 8), pont de
// x = 25 à 32) tient les autres. Murs partout ailleurs ; personne ne pousse.
function deuxPreneurs({ graine = 1, cranJoueur = 1, cranSecond = 1, delta = 6, second = true } = {}) {
  const monde = creerMonde({ largeur: 44, hauteur: 16, graine, nutriments: 2, bruitLongueur: 0.15 });
  installerRegles(monde, {});
  monde.etat.acte = 2;
  const L = monde.L, ix = (x, y) => y * L + x, libre = new Uint8Array(monde.N), quart = new Uint8Array(monde.N);
  const disque = (cx, cy, r) => { const o = []; for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) o.push(ix(x, y)); return o; };
  for (const i of [...disque(8, 8, 3), ...disque(22, 8, 2)]) libre[i] = 1;
  for (let x = 12; x <= 19; x++) libre[ix(x, 8)] = 1;
  if (second) { for (const i of disque(36, 8, 3)) libre[i] = 1; for (let x = 25; x <= 32; x++) libre[ix(x, 8)] = 1; }
  for (let i = 0; i < monde.N; i++) if (!libre[i]) monde.mur[i] = 1;
  poserGisement(monde, { k: 0, x: 8, y: 8, rayon: 3, quantite: 1e7, richesse: 1.5, odorat: 0 });
  if (second) poserGisement(monde, { k: 0, x: 36, y: 8, rayon: 3, quantite: 1e7, richesse: 1.5, odorat: 0 });
  const colonie = poserGisement(monde, { k: 1, x: 22, y: 8, rayon: 2, quantite: 120 / 13, richesse: 1.5, odorat: 0 });
  poserColonie(monde, colonie, { capacite: 120, taux: 0.15 });
  const d2 = (i, x, y) => (i % L - x) ** 2 + (((i / L) | 0) - y) ** 2;
  const cases = disque(22, 8, 2).sort((a, b) => d2(a, 19, 8) - d2(b, 19, 8) || a - b);
  for (const i of cases.slice(0, delta)) quart[i] = 1;
  for (const i of cases.slice(delta)) quart[i] = 2;
  const nourrir = (org, i) => { for (let k = 0; k < 2; k++) { monde.phi[k][i] = 0.8; monde.provision[k][i] = org.P.capaciteReserve[k] * 0.5; } };
  const org = creerCorps(monde, { nom: 'joueur', joueur: true, surcharges: { gExploratrice: 0 } });
  for (let i = 0; i < monde.N; i++) if (libre[i] && (i % L <= 19 || quart[i] === 1) && naitre(monde, org, i, 1)) nourrir(org, i);
  placerCoeur(monde, org, ix(8, 8));
  org.retenue[colonie - 1] = cranJoueur;
  if (!second) return { monde, org, autre: null, colonie };
  const autre = creerCorps(monde, { nom: 'second', surcharges: { gExploratrice: 0 } });
  for (let i = 0; i < monde.N; i++) if (libre[i] && (i % L >= 25 || quart[i] === 2) && naitre(monde, autre, i, 1)) nourrir(autre, i);
  placerCoeur(monde, autre, ix(36, 8));
  autre.retenue[colonie - 1] = cranSecond;
  assert.equal(monde.etat.gisements[colonie].k, 1);
  return { monde, org, autre, colonie };
}
const der = (o, g, c) => o.retenueSuivi[(g - 1) * SUIVI_LARGEUR + c];

test('décision 145 (c) (1) : le joueur à Récolter garde 4 P par pouls ; le second, à Récolter, reçoit 0,5 (r·K/4 − 4)', () => {
  for (const graine of [1, 2, 3]) {
    const { monde, org, autre, colonie } = deuxPreneurs({ graine });
    for (let t = 0; t < 600; t++) avancer(monde);
    assert.ok(der(org, colonie, SU_DEMANDE_DER) > 4 && der(autre, colonie, SU_DEMANDE_DER) > 0.5, `graine ${graine} : les deux demandent plus que leur part`);
    assert.ok(Math.abs(der(org, colonie, SU_PERMISE_DER) - 4) < 1e-9, `graine ${graine} : joueur ${der(org, colonie, SU_PERMISE_DER)}`);
    assert.ok(Math.abs(der(autre, colonie, SU_PERMISE_DER) - (BORNE - 4)) < 1e-9, `graine ${graine} : second ${der(autre, colonie, SU_PERMISE_DER)}`);
  }
});

test('décision 145 (c) (2) : le joueur à Cueillir garde 2 P par pouls ; le second, à Récolter, reçoit 2,5', () => {
  const { monde, org, autre, colonie } = deuxPreneurs({ graine: 1, cranJoueur: 0 });
  for (let t = 0; t < 600; t++) avancer(monde);
  assert.ok(der(autre, colonie, SU_DEMANDE_DER) > 2.5);
  assert.ok(Math.abs(der(org, colonie, SU_PERMISE_DER) - 2) < 1e-9, `joueur ${der(org, colonie, SU_PERMISE_DER)}`);
  assert.ok(Math.abs(der(autre, colonie, SU_PERMISE_DER) - (BORNE - 2)) < 1e-9, `second ${der(autre, colonie, SU_PERMISE_DER)}`);
});

test('décision 145 (c) (3) : à chaque tic, la permise du second ne dépasse pas r·K/4/60 moins celle du joueur (joueur à Piller, puis à Récolter)', () => {
  for (const cranJoueur of [2, 1]) {
    const { monde, org, autre, colonie } = deuxPreneurs({ graine: 2, cranJoueur });
    const o = (colonie - 1) * SUIVI_LARGEUR + SU_PERMISE;
    let vus = 0;
    for (let t = 0; t < 900; t++) {
      const a = org.retenueSuivi[o], b = autre.retenueSuivi[o];
      avancer(monde);
      if (monde.tic % 60 === 0) continue;   // (fin de pouls : les cumuls repartent de 0)
      const pa = org.retenueSuivi[o] - a, pb = autre.retenueSuivi[o] - b, reste = BORNE / 60 - pa;
      assert.ok(pb <= (reste > 0 ? reste : 0) + 1e-12, `cran ${cranJoueur}, tic ${monde.tic} : joueur ${pa}, second ${pb}`);
      vus++;
    }
    assert.ok(vus > 800);
  }
});

test('décision 145 (c) (4) : le joueur seul garde toute sa permise sous Piller (au-delà de r·K/4 par pouls)', () => {
  const { monde, org, colonie } = deuxPreneurs({ graine: 1, cranJoueur: 2, delta: 13, second: false });
  for (let t = 0; t < 300; t++) avancer(monde);
  assert.ok(der(org, colonie, SU_PERMISE_DER) > BORNE, `joueur seul sous Piller : ${der(org, colonie, SU_PERMISE_DER)}`);
});

test('décision 145 (c) (5) : à deux preneurs, la matière reste exacte', () => {
  const { monde } = deuxPreneurs({ graine: 3 });
  const m0 = [matiere(monde, 0), matiere(monde, 1)];
  for (let t = 0; t < 600; t++) avancer(monde);
  for (let k = 0; k < 2; k++) assert.ok(Math.abs(matiere(monde, k) - m0[k]) <= 1e-9 * Math.max(1, m0[k]), `k ${k} : ${matiere(monde, k)} contre ${m0[k]}`);
});
