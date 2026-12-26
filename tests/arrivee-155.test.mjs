// PLASMODE v2 — décision 155 (f) du J3 (défaut D5 du joueur neuf de S1-1 : « Mon bras s'arrête à deux doigts de l'autre,
// l'épingle s'efface comme si c'était fait, et le trou est toujours là. »). La cause, cherchée par le rejeu de ses ordres (Le
// détour, graine 11, tics 0 à 4 400 : tools/sondes/arrivees-155.mjs) :
// - ses épingles étaient bien atteintes : à chacune, une cellule de son corps relié est sur la cible. Le trou est entre cette
//   cellule et l'autre bras, que rien ne vise. La règle d'arrivée reste donc, et l'écran dit ce qui manque (seconde partie) ;
// - une cible couverte par un morceau DÉLIÉ (sans cœur, ses pointes gelées : rien n'y pousse) passait pour tenue : l'Appel que
//   la bulle Délié demande (« pose un Appel sur elle ») était refusé « déjà là », et une épingle s'y éteignait. Pour le joueur
//   d'un lieu où le corps ne pousse que sur ordre (`pousseChoisie`), elle tient jusqu'à ce que le corps relié occupe la cible.
import test from 'node:test';
import assert from 'node:assert/strict';
import { avancerPartie, creerPartie, mondeDe, soumettreJoueur } from '../src/jeu/partie.js';
import { lireLieu } from '../tools/automates/scriptes.mjs';
import { creerLecteur, EVENEMENTS } from '../src/interface/lecteur-trame.js';
import { creerRessenti, DUREE_TROU, placerRessenti } from '../src/interface/ressenti.js';
import * as V from '../src/interface/vue-ecran.js';
import * as T from '../src/interface/textes/ressenti.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../src/interface/camera.js';
import { trameEveil, segment, goutte } from './aides/eveil-trame.mjs';

const JOUEUR = 1;

// les ordres du joueur neuf au Détour, graine 11 : [tic, x, y] des Appels (relevés à la page, docs/v2/s1/neuf-s1-1.md, D5)
const ORDRES = [[0, 39, 35], [0, 80, 33], [300, 80, 38], [600, 37, 32], [660, 94, 63], [900, 18, 61], [900, 61, 68], [1650, 37, 72], [1950, 57, 72],
  [2150, 45, 72], [2450, 39, 73], [2600, 41, 71], [2753, 44, 71], [2753, 42, 71], [2903, 65, 41], [3153, 59, 41], [3453, 52, 41], [3453, 50, 41]];

/**
 * Le détour sous ces ordres, jusqu'au premier morceau délié d'au moins 5 cellules (une rupture, ou le scalpel), ses épingles
 * levées, et 61 tics (leurs verrous). Rend { P, M, org, cible, pos } : la cellule déliée la plus proche du corps relié.
 */
function corpsDelie(graine = 11) {
  const P = creerPartie(lireLieu('detour'), { graine }), M = mondeDe(P), org = M.organismes[JOUEUR], L = M.L;
  const corps = () => [...org.liste.subarray(0, org.n)], ecart = (i, j) => Math.hypot(i % L - j % L, (i / L | 0) - (j / L | 0));
  let k = 0, delies = [];
  for (let t = 0; t < 4000 && delies.length < 5; t++) {
    while (k < ORDRES.length && ORDRES[k][0] <= t) { soumettreJoueur(P, { type: 'appeler', x: ORDRES[k][1], y: ORDRES[k][2] }); k++; }
    avancerPartie(P, 1);
    delies = corps().filter(i => M.tDelie[i] >= 0);
  }
  assert.ok(delies.length >= 5, `un morceau délié (${delies.length} cellules)`);
  const relies = corps().filter(i => M.tDelie[i] < 0), loin = i => relies.reduce((d, j) => Math.min(d, ecart(i, j)), Infinity);
  const cible = delies.map(i => [loin(i), i]).sort((a, b) => a[0] - b[0] || a[1] - b[1])[0][1];
  for (const e of [...org.etat.intentions]) soumettreJoueur(P, { type: 'rappeler', epingle: e.n });
  avancerPartie(P, 61);
  assert.ok(M.proprio[cible] === JOUEUR && M.tDelie[cible] >= 0, 'il est encore délié');
  M.evenements.length = 0;
  return { P, M, org, cible, pos: { x: cible % L, y: cible / L | 0 } };
}
const evenementsDe = (M, type) => M.evenements.filter(e => e.type === type);

test('155 f : un Appel sur la part déliée part (ce que la bulle Délié demande) ; l\'épingle tient tant que le corps relié n\'occupe pas la cible, puis elle est atteinte', () => {
  // (refondu à la tâche S1-2c3 : les graines 11, 1 et 2 ; depuis la décision 161 k ses Appels posés sur une odeur suivent le flocon, et le
  // corps de la graine 2 ne se rompt plus : la 6 la remplace)
  for (const graine of [11, 1, 6]) {
    const { P, M, org, cible, pos } = corpsDelie(graine);
    soumettreJoueur(P, { type: 'appeler', ...pos }); avancerPartie(P, 1);
    assert.deepEqual(evenementsDe(M, 'refus').map(e => e.raison), [], 'l\'Appel part');
    assert.deepEqual(evenementsDe(M, 'intentionAtteinte'), [], 'il n\'est pas atteint à la pose');
    assert.equal(org.etat.intentions.length, 1);
    const n = org.etat.intentions[0].n;
    let atteinte = -1, tenue = 0;
    for (let t = 0; t < 900 && atteinte < 0; t++) {
      M.evenements.length = 0; avancerPartie(P, 1);
      const a = evenementsDe(M, 'intentionAtteinte').find(e => e.epingle === n);
      if (a) { atteinte = M.tic; assert.ok(M.proprio[cible] === JOUEUR && M.tDelie[cible] < 0, 'atteinte : la cible est au corps relié'); }
      else if (org.etat.intentions.length > 0) tenue++;
      assert.deepEqual(evenementsDe(M, 'epingleUsee'), [], 'elle ne s\'use pas : le bras avance');
    }
    assert.ok(atteinte > 0, `graine ${graine} : le bras rejoint la part déliée`);
    assert.ok(tenue >= 10, `elle a tenu ${tenue} tics`);
  }
});

test('155 f : l\'épingle attire le bord du corps RELIÉ, à la pleine note (la part déliée, gelée, ne compte pas dans sa plus petite distance)', () => {
  const { P, M, org, pos } = corpsDelie();
  soumettreJoueur(P, { type: 'appeler', ...pos }); avancerPartie(P, 1);
  let plus = 0;
  for (let a = 0; a < org.n; a++) { const i = org.liste[a]; if (M.tDelie[i] < 0) plus = Math.max(plus, org.attrait[i]); }
  assert.ok(Math.abs(plus - org.P.porteeIntention) < 1e-9, `la meilleure note du corps relié : ${plus}, pour ${org.P.porteeIntention}`);
});

test('155 f : sans `pousseChoisie`, et pour une rivale, la règle d\'avant : l\'épingle sur un morceau délié est atteinte au même tic', () => {
  const lieu = lireLieu('contact'); delete lieu.pousseChoisie;
  const P = creerPartie(lieu, { graine: 1 }), M = mondeDe(P), org = M.organismes[JOUEUR];
  avancerPartie(P, 60);
  // (une cellule du corps rendue déliée à la main : le statut que composerCorps écrira au tic ≡ 9)
  while (M.tic % 10 !== 2) avancerPartie(P, 1);
  const libre = o => [...o.liste.subarray(0, o.n)].find(i => M.gisement[i] === 0);
  const i = libre(org); assert.ok(i !== undefined); M.tDelie[i] = M.tic; M.evenements.length = 0;
  soumettreJoueur(P, { type: 'appeler', x: i % M.L, y: i / M.L | 0 }); avancerPartie(P, 1);
  assert.equal(evenementsDe(M, 'intentionAtteinte').filter(e => e.org === JOUEUR).length, 1);
  const Q = creerPartie(lireLieu('contact'), { graine: 1 }), N = mondeDe(Q), azur = N.organismes[2];
  avancerPartie(Q, 60); while (N.tic % 10 !== 2) avancerPartie(Q, 1);
  const j = [...azur.liste.subarray(0, azur.n)].find(k => N.gisement[k] === 0); assert.ok(j !== undefined); N.tDelie[j] = N.tic; N.evenements.length = 0;
  for (const k of azur.etat.jetons) { k.etat = 0; k.fin = -1; k.x = -1; k.y = -1; } azur.etat.intentions.length = 0;
  N.executeurs.appeler(N, { type: 'appeler', org: 2, x: j % N.L, y: j / N.L | 0 });
  assert.equal(N.evenements.filter(e => e.type === 'intentionAtteinte' && e.org === 2).length, 1);
});

// ---------------------------------------------------------------- ce que l'écran dit du trou qui reste (trames fabriquées)

const W = 104;
// deux bras partis du cœur (52, 52), qui montent et reviennent l'un vers l'autre à la ligne y = 36 : le trou y va de x0 à x1
const BRAS = (x0 = 50, x1 = 54) => [...goutte(52, 52), ...segment(44, 52, 40, 48), ...segment(40, 48, 40, 37), ...segment(41, 36, x0, 36), ...segment(60, 52, 64, 48), ...segment(64, 48, 64, 37), ...segment(63, 36, x1, 36)];
const arrivee = (x, y, n = 7) => [{ type: EVENEMENTS.intentionAtteinte, a1: n, a2: JOUEUR, a3: y * W + x }];
const lire = o => creerLecteur().lire(trameEveil({ tic: 300, ...o }));
const ressentir = (...trames) => { const r = creerRessenti(), lignes = []; for (const o of trames) { r.trame(lire(o)); lignes.push(r.annonces().map(a => a.texte)); } return { r, lignes }; };

test('155 f : un trou qui reste entre deux bras à l\'arrivée d\'une épingle se compte en cellules, de la cible à la cellule d\'en face', () => {
  const trou = (corps, x, y, plus = {}) => { const t = V.trouPres(lire({ corps, ...plus }), y * W + x); return t && { n: t.n, x0: t.x0, y0: t.y0, x1: t.x1, y1: t.y1 }; };
  assert.deepEqual(trou(BRAS(), 50, 36), { n: 3, x0: 50, y0: 36, x1: 54, y1: 36 });
  assert.deepEqual(trou(BRAS(50, 52), 50, 36), { n: 1, x0: 50, y0: 36, x1: 52, y1: 36 });
  assert.deepEqual(trou(BRAS(48, 57), 48, 36), { n: 8, x0: 48, y0: 36, x1: 57, y1: 36 }, 'huit cellules au plus');
  assert.equal(trou(BRAS(47, 57), 47, 36), null, 'neuf : ce n\'est plus un trou, c\'est du sol');
  assert.equal(trou(BRAS(50, 51), 50, 36), null, 'les bras se touchent');
  assert.equal(trou(goutte(52, 52), 52, 49), null, 'une goutte pleine');
  // un seul bras : la cellule d'en face est la sienne, à quelques pas dans le corps
  assert.equal(trou([...goutte(52, 52), ...segment(60, 52, 66, 52), ...segment(66, 51, 66, 49)], 66, 49), null, 'un coude n\'est pas un trou');
  // une cellule d'une autre souche au milieu : le trou n'est pas à combler
  assert.equal(trou(BRAS(), 50, 40, { etrangers: [[52, 35, 2], [52, 36, 2], [52, 37, 2]] }), null);
  // une part déliée en face : le trou se dit aussi
  assert.deepEqual(trou([...goutte(52, 52), ...segment(60, 52, 66, 52), ...segment(70, 52, 76, 52)], 66, 52), { n: 3, x0: 66, y0: 52, x1: 70, y1: 52 });
});

test('155 f : à l\'arrivée, « Il reste un trou de 3 cellules » au milieu du trou, en pointillé, et le remède au carnet au même tic ; comblé ou après 3 pouls, plus rien', () => {
  const { r, lignes } = ressentir({ corps: BRAS(49), tic: 299 }, { corps: BRAS(), tic: 300, evenements: arrivee(50, 36) });
  assert.deepEqual(lignes, [[], ['Ton bras est arrivé, mais il reste un trou devant lui. Pose un Appel au milieu du trou.']]);   // (157 k) avant : « un trou de 3 cellules devant lui »
  assert.equal(r.modele.trous.length, 1);
  assert.deepEqual([r.modele.trous[0].x, r.modele.trous[0].y, r.modele.trous[0].texte], [52, 36, 'il reste un trou de 3 cellules']);
  // à l'écran : un pointillé d'un bord à l'autre et son étiquette
  const camera = creerCamera({ largeur: 104, hauteur: 104, j2: true });
  redimensionner(camera, 1400, 966); poserBoite(camera, { cx: 52, cy: 52, rayon: 50 });
  const s = placerRessenti(r.modele, camera, (x, y) => versEcran(camera, x, y), { mesurer: t => 7 * t.length });
  assert.equal(s.trous.length, 1); assert.deepEqual([s.trous[0].x0, s.trous[0].x1].map(Math.round), [50, 54].map(x => Math.round(versEcran(camera, x, 36).x)));
  assert.ok(s.etiquettes.some(e => e.genre === 'trou' && e.texte === 'il reste un trou de 3 cellules'));
  // une cellule de plus : le compte suit ; comblé, il s'en va
  r.trame(lire({ corps: BRAS(51), tic: 340 })); assert.equal(r.modele.trous[0].texte, 'il reste un trou de 2 cellules');
  r.trame(lire({ corps: BRAS(53), tic: 380 })); assert.deepEqual(r.modele.trous, []);
  const { r: q } = ressentir({ corps: BRAS(), tic: 300, evenements: arrivee(50, 36) });
  q.trame(lire({ corps: BRAS(), tic: 300 + DUREE_TROU })); assert.equal(q.modele.trous.length, 1);
  q.trame(lire({ corps: BRAS(), tic: 301 + DUREE_TROU })); assert.deepEqual(q.modele.trous, []);
  // une arrivée sans trou, ou celle d'une rivale : rien
  assert.deepEqual(ressentir({ corps: BRAS(), tic: 300, evenements: [{ type: EVENEMENTS.intentionAtteinte, a1: 7, a2: 2, a3: 36 * W + 50 }] }).lignes, [[]]);
  assert.equal(T.trouReste(1), 'il reste un trou d\'une cellule');
});
