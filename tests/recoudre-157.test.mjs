// Sprint S1, décision 157 (d) du J3 : toucher une part détachée de ton corps la recoud. La bulle disait « pose un Appel sur elle » et
// le toucher ouvrait la feuille d'un Tronc ou disait « C'est ton corps » (second joueur neuf, Le détour, graines 4 et 7). L'Appel va
// sur la cellule de la part détachée qui fait face au corps relié : mesuré sur 8 coupes du Détour, il les recoud toutes, trou de 13
// cellules compris ; au milieu du trou, le bras arrive, l'épingle s'efface et le trou reste dès 9 cellules.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerControle } from '../src/interface/controle.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../src/interface/camera.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { bordARecoudre } from '../src/interface/vue-ecran.js';
import { BULLES_TEXTES } from '../src/interface/textes/acte1.js';
import { creerPartie, avancerPartie, soumettreJoueur, evenements, mondeDe, prendreTrame } from '../src/jeu/partie.js';
import { couperSegment } from '../src/logique/coupe.js';
import { lireLieu } from '../tools/automates/scriptes.mjs';
import { trameEveil, segment, goutte } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';

const ACTE_I = ['appel', 'cran', 'poussee', 'coupe', 'morsure', 'traiter', 'curiosite', 'priorite', 'tenir'];
const RELIE = [...goutte(52, 52), ...segment(55, 52, 62, 52)], LOIN = segment(67, 52, 76, 52), PRES = segment(64, 52, 76, 52);
function banc({ corps, notions = ACTE_I, genre = 'doigt', ...monde }) {
  const camera = creerCamera({ largeur: 104, hauteur: 104 }); redimensionner(camera, 823, 707); poserBoite(camera, { cx: 52, cy: 52, rayon: 50 });
  const soumis = [], ctl = creerControle({ camera, notions, priorite: true, soumettre: c => soumis.push(c), lancerFantome() {}, ralentir() {}, regler() {} });
  let t = 1000;
  const vue = creerLecteur().lire(trameEveil({ corps, gisements: [], taches: [], epingles: [], structures: [], jetons: { libres: 2 }, tic: 300, delie: { n: corps.length > RELIE.length ? 1 : 0, x: 2 }, ...(notions ? { j2: codeAzur(corps.length, 0) } : {}), ...monde }));
  ctl.trame(vue);
  return { ctl, soumis, vue, toucher([x, y], duree = 40) {
    const p = versEcran(camera, x, y);
    ctl.gestes.pointeur({ phase: 'bas', id: 1, x: p.x, y: p.y, t, genre, bouton: 0 });
    for (let k = 0; k < duree; k += 20) { t += 20; ctl.image(t, 0.02); }
    ctl.gestes.pointeur({ phase: 'haut', id: 1, x: p.x, y: p.y, t, genre, bouton: 0 }); t += 40; ctl.image(t, 0.04); return ctl.etat();
  } };
}
const TRONC = { numero: 7, t: 'tronc', cellules: LOIN }, VISE = { type: 'appeler', x: 67, y: 52, typeAppel: 'etendue' };

test('157 d : toucher une part détachée pose l\'Appel sur son bord, face au corps relié, même sur une structure ; l\'appui long ouvre toujours sa feuille', () => {
  for (const notions of [ACTE_I, null]) for (const genre of ['doigt', 'souris']) {
    let b = banc({ corps: [...RELIE, ...LOIN], notions, genre, structures: [TRONC] });
    const e = b.toucher([72.5, 52.5]);
    assert.deepEqual([b.soumis, e.feuille, e.message], [[VISE], null, null], `${notions ? 'J2' : 'J1'}, ${genre}`);
    // au bord de la part, à l'aimant près : elle aussi
    b = banc({ corps: [...RELIE, ...LOIN], notions, genre }); b.toucher([70.5, 52.5]); assert.deepEqual(b.soumis, [VISE]);
  }
  const b = banc({ corps: [...RELIE, ...LOIN], structures: [TRONC] });
  assert.equal(b.toucher([72.5, 52.5], 700).feuille?.genre, 'structure'); assert.deepEqual(b.soumis, []);
});

// (refondu à la tâche T2b-20, décision 257 : aucun toucher sur ton propre corps relié ne pose un Appel, sauf sur un flocon montré. Forme d'avant : « toucher le corps relié à côté d'une part détachée la recoud », le même Appel
// en (64, 52) depuis (62.5, 52.5). Toucher la part, ou le trou, la recoud toujours ; là où un bras se rétracte, sa feuille offre [Appel ici] : tests/bras-ecran-257.test.mjs)
test('157 d, 257 : un trou plus petit que le doigt : toucher la part détachée, ou le trou, la recoud ; toucher le corps relié à côté dit « C\'est ton corps » et ne pose rien', () => {
  for (const ou of [[64.5, 52.5], [65.5, 52.5]]) { const b = banc({ corps: [...RELIE, ...PRES] }); b.toucher(ou); assert.deepEqual(b.soumis, [{ type: 'appeler', x: 64, y: 52, typeAppel: 'etendue' }], `${ou}`); }
  { const b = banc({ corps: [...RELIE, ...PRES] }), e = b.toucher([62.5, 52.5]); assert.deepEqual([b.soumis, e.message?.cle], [[], 'corps']); }
  const c = banc({ corps: [...RELIE, ...PRES] }), e = c.toucher([57.5, 52.5]);
  assert.deepEqual([c.soumis, e.message?.cle], [[], 'corps']);
});

test('157 d : un Appel déjà posé sur la part détachée : le toucher ouvre sa feuille, il n\'en pose pas un second ; un cœur ou une épingle passent avant', () => {
  const corps = [...RELIE, ...LOIN], b = banc({ corps, epingles: [{ numero: 4, x: 67, y: 52, t0: 200 }] });
  const e = b.toucher([73.5, 52.5]); assert.deepEqual([b.soumis, e.feuille?.genre, e.feuille?.numero], [[], 'epingle', 4]);
  // son propre cœur : la part n'est pas détachée, elle vit seule
  const c = banc({ corps, coeurs: [{ x: 52, y: 52 }, { x: 72, y: 52 }], delie: { n: 0, x: 0 } }), f = c.toucher([68.5, 52.5]);
  assert.deepEqual([c.soumis, f.message?.cle], [[], 'corps']);
});

// (refondu à la tâche T2b-20, décision 257 ; forme d'avant : « le toucher sur le bord d'un bras pose l'Appel au milieu du trou », en (66, 50) depuis (66.5, 48.5))
test('157 d, 257 : deux bras reliés, un trou étroit entre eux : le toucher dans le trou y pose l\'Appel ; sur le bord d\'un bras, « C\'est ton corps »', () => {
  const corps = [...goutte(52, 52), ...segment(55, 52, 66, 52), ...segment(52, 49, 52, 30), ...segment(53, 30, 66, 30), ...segment(66, 31, 66, 48)];
  { const b = banc({ corps }); b.toucher([66.5, 50.5]); assert.deepEqual(b.soumis, [{ type: 'appeler', x: 66, y: 50, typeAppel: 'etendue' }]); }
  for (const ou of [[66.5, 48.5], [66.5, 38.5]]) { const c = banc({ corps }), e = c.toucher(ou); assert.deepEqual([c.soumis, e.message?.cle], [[], 'corps'], `${ou}`); }
});

test('157 d : au Détour, un trou de neuf cellules : l\'Appel sur le bord détaché le referme ; la bulle dit le geste', () => {
  const P = creerPartie(lireLieu('detour'), { graine: 7 }), M = mondeDe(P), L = M.L;
  avancerPartie(P, 1); soumettreJoueur(P, { type: 'appeler', x: 54, y: 77 }); avancerPartie(P, 1200);
  const rangs = [...Array(M.N).keys()].filter(i => M.proprio[i] === 1), h = M.organismes[1].etat.coeurs[0].cellule;
  // la coupe : une bande de neuf rangées sous le milieu du bras
  const ys = rangs.map(i => i / L | 0), y0 = Math.round(((h / L | 0) + Math.max(...ys)) / 2);
  for (let y = y0 - 3; y <= y0 + 3; y++) couperSegment(M, M.organismes[1], 0, y, L - 1, y, 1.5);
  avancerPartie(P, 15);
  const vue = creerLecteur().lire(prendreTrame(P).buffer), delies = [...Array(M.N).keys()].filter(i => M.proprio[i] === 1 && M.tDelie[i] >= 0);
  assert.ok(delies.length >= 5, `${delies.length} cellules détachées`);
  const loin = delies.reduce((a, i) => ((i / L | 0) > (a / L | 0) ? i : a)), c = bordARecoudre(vue, loin);
  assert.ok(delies.includes(c) && (c / L | 0) < (loin / L | 0), `${c % L}, ${c / L | 0}`);
  assert.equal(bordARecoudre(vue, h), -1, 'le corps relié ne se recoud pas');
  soumettreJoueur(P, { type: 'appeler', x: c % L, y: c / L | 0 });
  let relie = -1, refus = 0;
  for (let t = 0; t < 700 && relie < 0; t++) { avancerPartie(P, 1); for (const e of evenements(P)) if (e.type === 'refus') refus++; if (t > 20 && M.proprio[c] === 1 && M.tDelie[c] < 0) relie = t; }
  assert.equal(refus, 0); assert.ok(relie > 0, 'recousue en 70 s');
  assert.match(BULLES_TEXTES.delie.texte(-2), /Pour la recoudre, touche-la/);
});
