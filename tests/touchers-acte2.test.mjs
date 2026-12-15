// J3-93 Touchers sur la rivale et sur la feuille de Troc (cahier du jalon 3, § 10.B ; J2-55), première passe sur trames
// fabriquées (lot I4b, après contre-i4.md D1 : le lot I4 avait donné cette passe pour faite par des captures, alors que
// sa mesure est cet essai). 1 000 touchers bruités de ± 12 px (le carré, comme J2-55) par orientation, paysage 823 × 707
// et portrait 369 × 905, palier × 1 et loupe, sur les cibles de l'acte II des trames fabriquées de
// tests/aides/touchers-j2.mjs (étendu : etatActe2, ciblesActe2, toucherGraineActe2) : cellules du Lichen et de Carmin,
// l'épingle avec proposition, l'épingle du raid, et les boutons de la feuille de la rivale ([Troc]), de chaque étape de la
// feuille de Troc (T1 à T5, [‹] et [Confirmer] compris) et de l'épingle avec proposition ([Accepter]).
// Seuil : au moins 95 % ouvrent la cible voulue, dans chaque orientation ; 100 % par la puce ou la loupe. Règle D13
// (regleD13 de tests/aides/touchers.mjs, 10 × 100 touchers par orientation, 24 graines au plan étendu).
// Les boutons sont placés par un modèle de la feuille (rectsDecisions, rectConfirmer de tests/aides/rivale-acte2.mjs),
// celui de hauteurFeuille : la seconde passe (I6) rejoue J3-93 sur les états des parties du Scripté de Carmin, Mer de sel
// et L'étau, et au banc par le robot (J3-102), dans la mise en page réelle ; les gisements à colonie, sites, organes et le
// cœur, cibles du cahier qu'aucune trame fabriquée de l'acte II ne porte ici, y entrent aussi.
// Mutations qui doivent faire échouer l'essai (lot-i4.md, « Corrections après contre-épreuve ») : les épingles des
// rivales sans aimant (selection.js) ; [Troc] de la feuille de la rivale refusé (controle.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerAlea } from '../src/logique/alea.js';
import { relationsDe, contactAvec, epinglesRivales, nutrimentsEnJeu } from '../src/interface/vue-ecran.js';
import { GENRES_INTENTION } from '../src/interface/lecteur-trame.js';
import { regleD13 } from './aides/touchers.mjs';
import { cameraJ2, vuesActe2, ciblesActe2, toucherCibleActe2, toucherGraineActe2, LICHEN, CARMIN } from './aides/touchers-j2.mjs';

test('J3-93 (première passe) : les états fabriqués — Lichen au contact avec sa proposition, raid de Carmin, K = 2 ; chaque cible atteinte sans bruit, aux deux écrans', () => {
  for (const ecran of ['paysage', 'portrait']) {
    const { camera, d } = cameraJ2(ecran);
    assert.ok(Math.abs(camera.echelle - (ecran === 'paysage' ? 7.07 : 3.69)) < 0.01, `${ecran} : palier × 1`);
    for (const [instant, entree] of vuesActe2(1).entries()) {
      const v = entree.vue;
      assert.ok(contactAvec(v, LICHEN) >= 0, `instant ${instant} : au contact du Lichen`);
      assert.equal(nutrimentsEnJeu(v), 2, 'S et P en jeu');
      assert.notEqual(relationsDe(v, LICHEN)?.propose ?? null, null, 'la proposition ouverte');
      assert.equal(relationsDe(v, CARMIN)?.raid?.phase, 1, 'le raid de Carmin');
      const e = epinglesRivales(v);
      assert.deepEqual([e.n, e.lignes[0].genre, e.lignes[1].genre], [2, GENRES_INTENTION.trocPropose, GENRES_INTENTION.raid]);
      for (const cible of ciblesActe2()) {
        const r = toucherCibleActe2(camera, d, ecran, entree, cible, 0, 0, 0, 0);
        const nom = cible.genre === 'bouton' ? `${cible.etape} ${cible.nom} ${cible.k ?? ''}` : `${cible.genre} ${cible.org} ${cible.rang ?? ''}`;
        assert.ok(r.chemin, `${ecran}, instant ${instant}, ${nom} : l'étape atteinte`);
        assert.ok(r.ouvre, `${ecran}, instant ${instant}, ${nom} : ouverte sans bruit`);
      }
    }
  }
});

const SEUIL = 0.95, pc = x => `${(100 * x).toFixed(1)} %`;
for (const ecran of ['paysage', 'portrait']) {
  test(`J3-93 (première passe) : 1 000 touchers bruités de ± 12 px en ${ecran}, palier × 1 et loupe — au moins 95 % ouvrent la cible (D13), 100 % par la puce ou la loupe`, t => {
    const total = { n: 0, ouvre: 0, atteint: 0, loupes: 0, chemins: 0, parGenre: {}, echecs: [] };
    const r = regleD13(g => {
      const b = toucherGraineActe2(g, creerAlea(3000 + g), ecran);
      for (const k of ['n', 'ouvre', 'atteint', 'loupes', 'chemins']) total[k] += b[k];
      for (const [genre, v] of Object.entries(b.parGenre)) { const s = total.parGenre[genre] ??= { n: 0, ouvre: 0, atteint: 0, loupes: 0 }; for (const k in v) s[k] += v[k]; }
      total.echecs.push(...b.echecs.map(e => ({ graine: g, ...e })));
      return { n: b.n, s: b.ouvre };
    }, SEUIL);
    t.diagnostic(`${ecran} : touchers ${r.n} (graines 1 à ${r.graines}) : ouvrent ${r.s} (${pc(r.part)}), Wilson [${r.intervalle.map(x => x.toFixed(4)).join(', ')}], ${r.verdict} ; atteintes ${total.atteint} ; loupes ${total.loupes} ; chemins manqués ${total.chemins}`);
    for (const [genre, v] of Object.entries(total.parGenre).sort()) t.diagnostic(`  ${genre} : ${v.ouvre}/${v.n} ouvrent, ${v.atteint}/${v.n} atteintes, ${v.loupes} loupes`);
    for (const e of total.echecs.slice(0, 20)) t.diagnostic(`  échec : graine ${e.graine}, instant ${e.instant}, ${e.cible}, bruit (${e.bx.toFixed(1)}, ${e.by.toFixed(1)}), obtenu ${e.type}, atteinte ${e.atteint}`);
    assert.equal(total.chemins, 0, 'chaque étape atteinte sans bruit');
    assert.equal(r.verdict, 'passe', `part ${r.part}`);
    assert.equal(total.atteint, total.n, '100 % par la puce ou la loupe');
    if (ecran === 'portrait') assert.ok(total.loupes > 0, 'la loupe a servi');
  });
}
