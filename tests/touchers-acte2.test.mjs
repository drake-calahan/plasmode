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
import { relationsDe, contactAvec, epinglesRivales, nutrimentsEnJeu, placeEpingleRivale } from '../src/interface/vue-ecran.js';
import { GENRES_INTENTION } from '../src/interface/lecteur-trame.js';
import { regleD13 } from './aides/touchers.mjs';
import { cameraJ2, vuesActe2, ciblesActe2, toucherCibleActe2, toucherGraineActe2, epingleDessinee, LICHEN, CARMIN, CONTACT_LICHEN } from './aides/touchers-j2.mjs';
import { BRUITS } from './aides/touchers.mjs';
import { versEcran, zoomer } from '../src/interface/camera.js';
import { couchesJ2 } from '../src/interface/lentilles.js';
import { selectionnerJ2, RAYON_EPINGLE } from '../src/interface/selection.js';
const AIMANT_DOIGT_ESSAI = 14;   // AIMANT_DOIGT de controle.js (rayonDoigt de gestes.js)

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

// (lot I4c, décision 141 c) L'épingle avec proposition : au lot I4 elle n'ouvrait que 34 sur 46 (paysage) et 33 sur 46
// (portrait), posée sur la case de contact, collée aux cellules du Lichen (lot-i4.md, § 8.4). Elle est dessinée hors de
// cette case, vers l'extérieur (loin des cellules de la rivale), son centre à une largeur de cible au moins du bord de
// la case : 2 × RAYON_EPINGLE = 16 px, le disque que le doigt vise. Et seule, elle tient 95 % (règle D13).
const LARGEUR_CIBLE = 2 * RAYON_EPINGLE;
test('J3-93 (141 c) : l\'épingle avec proposition est dessinée hors de la case de contact, vers l\'extérieur, son centre à une largeur de cible (16 px) au moins du bord de la case', () => {
  for (const ecran of ['paysage', 'portrait']) {
    const { camera } = cameraJ2(ecran);
    for (const [instant, entree] of vuesActe2(1).entries()) {
      const v = entree.vue, w = epingleDessinee(camera, v, LICHEN);
      assert.ok(w, `${ecran}, instant ${instant} : l'épingle dessinée`);
      const p = versEcran(camera, w.x, w.y), c = versEcran(camera, CONTACT_LICHEN.x + 0.5, CONTACT_LICHEN.y + 0.5);
      const hors = Math.max(Math.abs(p.x - c.x), Math.abs(p.y - c.y)) - camera.echelle / 2;
      assert.ok(hors >= LARGEUR_CIBLE - 1e-6, `${ecran}, instant ${instant} : ${hors.toFixed(1)} px hors de la case (≥ ${LARGEUR_CIBLE})`);
      // vers l'extérieur : plus loin des cellules du Lichen que le centre de la case de contact
      let dc = Infinity, dp = Infinity;
      for (let i = 0; i < v.N; i++) if (v.proprio[i] === LICHEN) {
        const x = i % v.W + 0.5, y = (i - (i % v.W)) / v.W + 0.5;
        dc = Math.min(dc, Math.hypot(x - CONTACT_LICHEN.x - 0.5, y - CONTACT_LICHEN.y - 0.5)); dp = Math.min(dp, Math.hypot(x - w.x, y - w.y));
      }
      assert.ok(dp > dc, `${ecran}, instant ${instant} : à ${dp.toFixed(2)} cellules du Lichen (la case de contact : ${dc.toFixed(2)})`);
      // la sélection la trouve là où elle est dessinée, sans bruit : la feuille de l'épingle
      const sel = selectionnerJ2(v, w.x, w.y, camera.echelle, AIMANT_DOIGT_ESSAI);
      assert.deepEqual([sel.candidats[0]?.genre, sel.candidats[0]?.rang], ['epingleRivale', 0], `${ecran}, instant ${instant} : la sélection`);
    }
  }
});

for (const ecran of ['paysage', 'portrait']) {
  test(`J3-93 (141 c) : l'épingle avec proposition seule, 1 000 touchers bruités de ± 12 px en ${ecran} — au moins 95 % ouvrent sa feuille (D13)`, t => {
    const { camera, d } = cameraJ2(ecran), cible = ciblesActe2().find(c => c.genre === 'epingleRivale' && c.rang === 0);
    let loupes = 0;
    const r = regleD13(g => {
      const alea = creerAlea(5000 + g), modele = BRUITS.carre;
      let n = 0, s = 0;
      for (const entree of vuesActe2(g)) for (let k = 0; k < 10; k++) {
        const [bx, by] = modele.tirer(alea), [lx, ly] = modele.tirer(alea);
        const q = toucherCibleActe2(camera, d, ecran, entree, cible, bx, by, lx, ly);
        n++; if (q.ouvre) s++; if (q.loupe) loupes++;
      }
      return { n, s };
    }, SEUIL);
    t.diagnostic(`${ecran} : épingle avec proposition seule : ${r.s}/${r.n} (${pc(r.part)}), Wilson [${r.intervalle.map(x => x.toFixed(4)).join(', ')}], ${r.verdict} ; loupes ${loupes}`);
    assert.equal(r.verdict, 'passe', `part ${r.part}`);
  });
}

// (Corrections après la contre-épreuve d'I4c, m1 : la mutation X3, l'échelle ôtée de la clé de la place gardée par trame
// dans lentilles.js, survivait.) Pendant la pause, la trame reste la même et le joueur peut zoomer : la place de l'épingle
// avec proposition dépend de l'échelle (ECART_PROPOSITION est en px d'écran), donc la place gardée doit être refaite.
// Sans cela, l'épingle est dessinée à 16 px de la place où la sélection la cherche. L'essai dessine la même vue à deux
// échelles (le palier × 1, puis × 2 ou × 1,5 par zoomer) et compare chaque fois la place dessinée à placeEpingleRivale à
// l'échelle de la caméra. Mutation qui le fait échouer : « && M[b + 5] === ech » ôté (X3 de contre-i4c.md).
test('J3-93 (141 c), corrections (m1) : la même trame dessinée à deux échelles place l\'épingle avec proposition là où placeEpingleRivale la met à chaque échelle', () => {
  for (const ecran of ['paysage', 'portrait']) {
    for (const facteur of [2, 1.5]) {
      const v = vuesActe2(1)[0].vue, l = epinglesRivales(v).lignes[0];
      assert.equal(l.genre, GENRES_INTENTION.trocPropose);
      const { camera: c } = cameraJ2(ecran);
      const echelles = [];
      for (const pas of [1, facteur]) {
        if (pas !== 1) zoomer(c, pas, c.largeurEcran / 2, c.hauteurEcran / 2);
        echelles.push(c.echelle);
        const o = couchesJ2(v, {}, c).epinglesRivales.find(e => e.org === LICHEN && e.genre === 'trocPropose');
        const xy = placeEpingleRivale(v, l, c.echelle, new Float64Array(2)), q = versEcran(c, xy[0], xy[1]);
        const ecart = Math.hypot(o.x - q.x, o.y - q.y);
        assert.ok(ecart < 0.5, `${ecran}, échelle ${c.echelle.toFixed(2)} px par case (après ${echelles.map(x => x.toFixed(2)).join(' → ')}) : dessinée à ${ecart.toFixed(2)} px de sa place (placeEpingleRivale)`);
      }
      assert.ok(echelles[1] >= 1.25 * echelles[0], `${ecran} : le zoom × ${facteur} a changé l'échelle (${echelles.join(' → ')})`);
    }
  }
});
