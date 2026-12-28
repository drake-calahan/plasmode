// I6 (cahier du jalon 2, § 5.8, J2-51 ; lot I) : observer(vue, écran) au J2. Aux champs du J1 s'ajoutent rivales,
// contact, territoires, observateur, apercus, fantome et pioche, tirés de la trame seule (champs 20 à 35). Ici sur une
// trame fabriquée dont chaque valeur est connue (le passage sur la graine 1 des parties de L est celui d'I8) ; sans
// `j2`, l'observateur du J1 ne change pas.
import test from 'node:test';
import assert from 'node:assert/strict';
import { observer } from '../src/interface/observer.js';
import * as F from '../src/interface/lecteur-trame.js';
import { creerVueObservee } from '../src/interface/automates/vue-observee.js';
import { creerSeconds } from '../src/interface/seconds.js';
import { coupeDuTrait, refusCoupe } from '../src/interface/offre.js';
import { banc } from './aides/ordres-s2c1.mjs';
import { trameEveil, segment } from './aides/eveil-trame.mjs';

const W = 104, f32 = x => Math.fround(x);
const CORPS = [...segment(44, 52, 66, 52), ...segment(44, 53, 66, 53), [52, 51], [51, 52]];
const AZUR = [...segment(67, 52, 80, 52), ...segment(67, 53, 80, 53)].map(([x, y]) => [x, y, 2]);
const TB = new Array(24).fill(0);
[TB[F.TB_FRAGILITE], TB[F.TB_APERCU_CRAN], TB[F.TB_APERCU_CRAN + 1], TB[F.TB_APERCU_CRAN + 2]] = [0.42, 2, 3.5, 4.25];
[TB[F.TB_APERCU_CURIOSITE], TB[F.TB_APERCU_CURIOSITE + 1], TB[F.TB_APERCU_CURIOSITE + 2]] = [0, 1.5, 2.5];
[TB[F.TB_APERCU_EXPLORATRICES], TB[F.TB_APERCU_EXPLORATRICES + 1], TB[F.TB_APERCU_EXPLORATRICES + 2]] = [0, 2, 4];
[TB[F.TB_APERCU_GARDE], TB[F.TB_APERCU_GARDE + 1], TB[F.TB_APERCU_GARDE + 2]] = [1.25, 1, 0.75];
[TB[F.TB_CRAN], TB[F.TB_CURIOSITE], TB[F.TB_PHI_COEUR], TB[F.TB_VERROU]] = [1, 0, 0.6, 900];
const contact = (x, y) => (x === 66 && y === 52 ? 3 : x === 66 && y === 53 ? 255 : 0);
const territoire = (x, y) => (y >= 50 && y <= 55 && x <= 66 && x >= 40 ? 1 : y >= 50 && y <= 55 && x >= 67 && x <= 82 ? 2 : 0);
function vue() {
  return F.creerLecteur().lire(trameEveil({
    tic: 600, corps: CORPS, etrangers: AZUR,
    j2: {
      territoire, contact,
      souches: [[1, 1, 60, 0, 0, 0, F.SO_VIVANT, CORPS.length, 9500, 12000], [2, 2, 54, 1100, 5, -3, F.SO_VIVANT | F.SO_A_MERCI, AZUR.length, 4250, 3500]],
      feuilles: [[1.5, 2.25, -0.5, 4, 0.75, F.GENRES_INTENTION.morsure, 66, 52, 12.5, 3]],
      intentionsAutres: [[2, F.GENRES_INTENTION.morsure, 66, 52, 1, 700], [2, F.GENRES_INTENTION.appelEtendue, 85, 60, 0, -1]],
      observateur: [[7, 1, 12, 1799, 240, 35, 4, 3]],
      annonces: [[F.GENRES_ANNONCE.prelevement, 600, 1000, 1100, 4, 58, 52, 3, 52 * W + 57, 52 * W + 58, 52 * W + 59, 0]],
      poussees: [[1, 0, 3, 30, 1200]],
      mercisCicatrices: [[2, 0, 900, 1], [F.VIDE, 0, 0, 0], [F.VIDE, 0, 0, 0], [F.VIDE, 0, 0, 0], [40, 40, 3, 1500]],
      tableauBord: [TB],
      pioche: [[1, 3, 0, 1, 0, 1, 2, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 1, -1, -1]],
      apercusCartes: [[0.25, 0.1, 0.3, 0.05, 0, 0, 0, 0, 0, 0, 0.375, 0.42]],
      pause: [[1, 2, 1000, F.COMMANDES.pousser]],
      additionFantome: [[12.5, 4, 1, -2, 5.5, 3, 7, -3]],
      structuresAutres: [[2, 9, F.coderStructure(F.TYPES_STRUCTURE.pont, 0), 74, 52, F.coderEtat(false, 6), 0, 1000, 1, 5]],
      contactIndices: [[52 * W + 66], [53 * W + 66]],
      contactForces: [[1.25, 2.5], [0.5, 0.25]],
    },
  }));
}

test('I6 : sans j2, observer garde les champs du J1 ; avec, il ajoute rivales, contact, territoires, observateur, apercus, fantome et pioche', () => {
  const v = vue();
  const J1 = ['bilan', 'coeur', 'delie', 'epingles', 'flocons', 'jetons', 'ligne', 'objectif', 'structures', 'taches', 'tic'];
  assert.deepEqual(Object.keys(observer(v, {})).sort(), J1);
  // I7 (décision 90 d) ajoute la carte que l'écran dessine (carte : propriétaire, territoire, cœurs) ; forme d'avant :
  // [...J1, 'apercus', 'contact', 'fantome', 'observateur', 'pioche', 'rivales', 'territoires']
  // Refondu à la tâche I2b du J3 (décision 92 h, partie 5 § 5.1 : observer() gagne les sorties de l'acte II, sous `acte2`,
  // tests/observer-acte2.test.mjs) ; forme d'avant : [...J1, 'apercus', 'carte', 'contact', 'fantome', 'observateur',
  // 'pioche', 'rivales', 'territoires']
  // S1-1f (décision 154 a et c) y ajoute 'pousse', où le corps va sans Appel
  // La décision 162 (e) y ajoute 'coeurAzur', ce que l'écran dit du cœur d'Azur (champ 51 ; null hors de son objectif) ; forme d'avant :
  // la liste sans lui
  // Le lot T2b-10 (I7) y ajoute 'coeursSeconds', les cœurs nés des parts des rivales que la carte dessine (champ 58) ; forme d'avant : la liste sans eux
  assert.equal(observer(v, { j2: true }).coeurAzur, null); assert.deepEqual(observer(v, { j2: true }).coeursSeconds, []);
  assert.deepEqual(Object.keys(observer(v, { j2: true })).sort(), [...J1, 'acte2', 'apercus', 'carte', 'coeurAzur', 'coeursSeconds', 'contact', 'fantome', 'observateur', 'pioche', 'pousse', 'rivales', 'territoires'].sort());
});

// (J2-52, vu par la CI : l'offre lit les seconds cœurs, qui arrêtent la Lame ; la carte les dessinait, observer() les taisait, et l'automate à l'écran jouait sans eux)
test('T2b-10, I7 : observer() dit les seconds cœurs des rivales que la carte dessine, et eux seuls ; la vue observée les refait, et la Lame s\'y refuse comme sur la trame', () => {
  const colonne = [[69, 51], ...segment(68, 50, 68, 60)].map(([x, y]) => [x, y, 2]), S = F.ETATS_SECOND, ligne = (etat, org = 2, x = 68, y = 52) => [org, etat, x, y, 0, 0, 0, 0], trait = { x0: 68, y0: 40, x1: 68, y1: 64 };
  const lire = seconds => { const b = banc(); b.trame({ etrangers: colonne, s1: { budget: [0, 0, 0, 0, 0, 0, 0, 3], vivres: [68, 60, 200, 3, 0, 0], seconds } }); for (let y = 40; y < 52; y++) b.vue.porteeLame[y * b.vue.W + 68] = 0; return b.vue; };
  const dit = v => observer(v, { j2: true }).coeursSeconds, carte = v => { const s = creerSeconds(); s.trame(v); return s.nes.map(q => ({ org: q.org, x: q.x, y: q.y, compte: q.compte })); };
  for (const seconds of [[ligne(S.ne)], [ligne(S.compte)], [ligne(S.ne), ligne(S.ne, 3, 20, 20)], [ligne(S.attend)], [ligne(S.sansFlocon)], [ligne(S.plein)], []]) {
    const v = lire(seconds), w = creerVueObservee().lire(observer(v, { j2: true })), c = coupeDuTrait(v, trait); assert.equal(c.cible, 2);
    assert.deepEqual(dit(v), carte(v), JSON.stringify(seconds));
    assert.deepEqual([refusCoupe(v, c), refusCoupe(w, c)], seconds[0]?.[1] >= S.ne ? [F.RAISONS.coeur, F.RAISONS.coeur] : [0, 0], JSON.stringify(seconds));
  }
  // la même vue, relue : un cœur parti n'y reste pas
  const vo = creerVueObservee(), avec = lire([ligne(S.ne)]), c = coupeDuTrait(avec, trait); assert.equal(refusCoupe(vo.lire(observer(avec, { j2: true })), c), F.RAISONS.coeur); assert.equal(refusCoupe(vo.lire(observer(lire([]), { j2: true })), c), 0);
  assert.equal(refusCoupe(vo.lire({ ...observer(avec, { j2: true }), coeursSeconds: undefined }), c), 0, 'une sortie d\'avant');
});

test('I6 : rivales — feuille (champs 23 et 25), épingles et décomptes (champ 24), structures (champ 32), distance de ton corps', () => {
  const o = observer(vue(), { j2: true });
  assert.equal(o.rivales.length, 1);
  const a = o.rivales[0];
  assert.deepEqual([a.org, a.souche, a.nom, a.humeur, a.vivant, a.aMerci, a.epargnee, a.devoree, a.cellules], [2, 2, 'Azur', -3, true, true, false, false, AZUR.length]);
  assert.equal(a.matiere, 4.25); assert.equal(a.tresor, 3.5);
  assert.deepEqual(a.pulsions, [1.5, 2.25, -0.5, 4, 0.75].map(f32));
  assert.deepEqual(a.action, { genre: 'morsure', x: 66, y: 52 });
  assert.deepEqual([a.U, a.prix], [12.5, 3].map(f32));
  assert.deepEqual(a.epingles, [{ genre: 'morsure', x: 66, y: 52, cible: 1, tEffet: 700, decompte: 100 }, { genre: 'appel', x: 85, y: 60, cible: 0, tEffet: -1, decompte: -1 }]);
  assert.deepEqual(a.structures.map(s => [s.numero, s.nom, s.x, s.y, s.longueur, s.cellules]), [[9, 'Pont', 74, 52, 6, 5]]);
  // ton corps touche Azur : une cellule d'écart (x 66 → 67)
  assert.equal(a.distance, 1);
});

test('I6 : contact (N, tenue et pression, mercis, cicatrices), territoires, observateur', () => {
  const o = observer(vue(), { j2: true });
  assert.deepEqual(o.contact.cellules, [
    { x: 66, y: 52, etat: 1, tombe: 3, tenue: f32(1.25), pression: f32(2.5) },
    { x: 66, y: 53, etat: 2, tombe: 0, tenue: f32(0.5), pression: f32(0.25) },
  ]);
  assert.equal(o.contact.tombeMin, 3);
  assert.deepEqual(o.contact.mercis, [{ org: 2, coeur: 0, fin: 900, attaquant: 1, decompte: 300 }]);
  assert.deepEqual(o.contact.cicatrices, [{ x: 40, y: 40, rayon: 3, fin: 1500 }]);
  // les cellules de chaque organisme, de 1 à 4 (champ 20)
  assert.deepEqual(o.territoires, { comptes: [27 * 6, 16 * 6, 0, 0] });
  assert.deepEqual([o.observateur.points, o.observateur.niveau, o.observateur.plafond, o.observateur.vigilance], [7, 1, 12, 3]);
  assert.equal(o.observateur.annonces.length, 1);
  assert.deepEqual(o.observateur.annonces[0], { genre: 'prelevement', tEffet: 1000, fin: 1100, cible: 4, cx: 58, cy: 52, cellules: [[57, 52], [58, 52], [59, 52]], etat: 0, decompte: 400 });
});

test('I6 : apercus (champ 29), fantome (champ 31), pioche (champ 30)', () => {
  const o = observer(vue(), { j2: true });
  assert.deepEqual(o.apercus, {
    cran: [2, 3.5, 4.25].map(f32), curiosite: [0, 1.5, 2.5].map(f32), exploratrices: [0, 2, 4].map(f32), garde: [1.25, 1, 0.75].map(f32),
    reglages: { cran: 1, curiosite: 0, phiCoeur: f32(0.6) }, verrou: 900, fragilite: f32(0.42), retracter: null,
  });
  assert.deepEqual(o.fantome, { statut: 2, progression: 1000, commande: 'pousser', revenu: 12.5, entretien: 4, pertes: 1, echanges: -2, surplus: 5.5, meurent: 3, tombent: 7, humeur: -3 });
  assert.deepEqual(o.pioche, { etat: 1, nombre: 3, cartes: [{ locus: 0, allele: 1 }, { locus: 1, allele: 2 }, { locus: 2, allele: 0 }], focus: 1, attente: null, progression: f32(0.375), perte: f32(0.42) });
});

// I8 (passage d'arène de J2-51, nuit 1 des batteries : 3 écarts « epingles » à Premier contact, graines 6, 7 et 8 au tic
// 1 200) : une épingle de Morsure du joueur porte le type 5 au champ 9 (comme au champ 35, § 3.5) ; l'écran la nomme
// « morsure », comme le monde (tools/grandeurs.mjs).
test('I8 : une épingle de Morsure du joueur (type 5 du champ 9) a le type « morsure » à l\'écran', () => {
  const v = F.creerLecteur().lire(trameEveil({
    tic: 1200, corps: CORPS, etrangers: AZUR,
    epingles: [{ numero: 6, x: 34, y: 36, type: 1, t0: 1140 }, { numero: 7, x: 70, y: 52, type: 5, t0: 1200 }],
  }));
  const o = observer(v, { j2: true });
  assert.deepEqual(o.epingles.map(e => [e.numero, e.type, e.age]), [[6, 'gisement', 60], [7, 'morsure', 0]]);
});
