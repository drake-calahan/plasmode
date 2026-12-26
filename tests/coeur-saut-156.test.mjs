// PLASMODE v2 — décision 156 (a) du J3 : quand le corps se rompt sans coupe, le cœur passe sur le plus gros morceau (corps.js,
// coeurMorceau ; événement coeurDeplace, cause « morceau »). La règle garde au joueur la plus grande part de son corps ; mais rien ne
// la disait, et un cœur qui saute de 51 cellules sans un mot (Premier contact, campagne 4, tic 2 639, de (22, 57) à (73, 57) :
// lot-s1-1.md § 6.6, 2) est « une partie qui bouge sans ordre ». L'écran le dit donc là où il arrive, avec un trait depuis là où il
// était, et le carnet dit pourquoi, vers où, et comment recoudre l'autre part.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerLecteur, EVENEMENTS } from '../src/interface/lecteur-trame.js';
import { CAUSES_DEPLACEMENT } from '../src/logique/trame-format.js';
import { creerRessenti, placerRessenti, tracerRessenti } from '../src/interface/ressenti.js';
import * as R from '../src/interface/ressenti.js';
import * as T from '../src/interface/textes/ressenti.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../src/interface/camera.js';
import { trameEveil, goutte } from './aides/eveil-trame.mjs';

const JOUEUR = 1, W = 104;
const lire = o => creerLecteur().lire(trameEveil(o));
const PETIT = goutte(22, 57, 12), GROS = goutte(73, 57, 60), CORPS = [...PETIT, ...GROS];
const AVANT = { tic: 299, corps: CORPS, coeurs: [{ x: 22, y: 57 }] }, APRES = { tic: 300, corps: CORPS, coeurs: [{ x: 73, y: 57 }] };
const deplace = (cause, vers = 57 * W + 73) => [{ type: EVENEMENTS.coeurDeplace, a1: 0, a2: vers, a3: CAUSES_DEPLACEMENT[cause] }];
const rupture = [{ type: EVENEMENTS.rupture, a1: JOUEUR, a2: 57 * W + 40, a3: 1 }];
const jouer = (...trames) => { const r = creerRessenti(), lignes = []; for (const o of trames) { r.trame(lire(o)); lignes.push(r.annonces().filter(a => a.cle === 'saut').map(a => a.texte)); } return { r, lignes }; };

test('156 a : le cœur passé sur le plus gros morceau se dit au même tic : l\'étiquette où il arrive, d\'où il vient, et au carnet la cause et le remède', () => {
  const { r, lignes } = jouer(AVANT, { ...APRES, evenements: [...rupture, ...deplace('morceau')] });
  assert.equal(r.modele.sauts.length, 1);
  const { x0, y0, x1, y1, texte } = r.modele.sauts[0];
  assert.deepEqual({ x0, y0, x1, y1, texte }, { x0: 22, y0: 57, x1: 73, y1: 57, texte: T.COEUR_SAUTE });
  assert.equal(T.COEUR_SAUTE, 'Ton cœur est passé ici, sur ton plus gros morceau');
  // (refondu, décision 186 e ; forme d'avant : « vers l'est »)
  assert.deepEqual(lignes, [[], ['Ton corps s\'est rompu : ton cœur est passé sur le plus gros morceau, vers la droite. Pose un Appel sur l\'autre part : ton corps la recoud.']]);
});

test('156 a : ni la faim, ni un ordre, ni un refuge (d\'une cellule à sa voisine), ni le cœur d\'une rivale ne se disent comme un saut', () => {
  for (const cause of ['faim', 'commande', 'refuge']) {
    const { r, lignes } = jouer(AVANT, { ...APRES, evenements: deplace(cause) });
    assert.deepEqual([r.modele.sauts, lignes[1]], [[], []], cause);
  }
  // Azur : son cœur arrive sur une cellule à elle ; ceux du joueur n'ont pas bougé
  const azur = { etrangers: [[80, 20, 2], [81, 20, 2]] };
  const { r, lignes } = jouer({ ...AVANT, ...azur }, { ...APRES, ...azur, coeurs: AVANT.coeurs, evenements: deplace('morceau', 20 * W + 80) });
  assert.deepEqual([r.modele.sauts, lignes[1]], [[], []]);
  // le même, au tic où le cœur du joueur fait un pas de faim : ce pas n'est pas un saut
  const pas = jouer({ ...AVANT, ...azur }, { ...APRES, ...azur, coeurs: [{ x: 23, y: 57 }], evenements: deplace('morceau', 20 * W + 80) });
  assert.deepEqual([pas.r.modele.sauts, pas.lignes[1]], [[], []]);
  // la première trame d'une partie reprise : on ne sait pas d'où il vient, rien ne se dit
  const reprise = jouer({ ...APRES, evenements: deplace('morceau') });
  assert.deepEqual([reprise.r.modele.sauts, reprise.lignes[0]], [[], []]);
});

test('156 a : deux cœurs, un seul saute : le trait part de celui qui n\'est plus à sa place', () => {
  const autre = { x: 74, y: 60 };
  const { r } = jouer({ ...AVANT, coeurs: [autre, { x: 22, y: 57 }] }, { ...APRES, coeurs: [autre, { x: 73, y: 57 }], evenements: deplace('morceau') });
  assert.deepEqual([r.modele.sauts[0].x0, r.modele.sauts[0].y0], [22, 57]);
});

test('156 a : le trait et l\'étiquette durent trois pouls ; le carnet ne répète pas sa ligne avant 30 s ; une partie relancée n\'en garde rien', () => {
  const { r } = jouer(AVANT, { ...APRES, evenements: deplace('morceau') });
  r.trame(lire({ ...APRES, tic: 300 + R.DUREE_SAUT })); assert.equal(r.modele.sauts.length, 1);
  r.trame(lire({ ...APRES, tic: 301 + R.DUREE_SAUT })); assert.equal(r.modele.sauts.length, 0);
  assert.equal(R.DUREE_SAUT, 180);
  const { lignes } = jouer(AVANT, { ...APRES, evenements: deplace('morceau') }, { ...AVANT, tic: 400, evenements: deplace('morceau', 57 * W + 22) }, { ...APRES, tic: 640, evenements: deplace('morceau') });
  assert.deepEqual(lignes.map(l => l.length), [0, 1, 0, 1]);
  const { r: q } = jouer(AVANT, { ...APRES, evenements: deplace('morceau') }, { ...AVANT, tic: 5 });
  assert.deepEqual(q.modele.sauts, []);
});

test('156 a : à l\'écran, un trait fléché de l\'ancienne place à la neuve, et l\'étiquette passe avant celle de la faim', () => {
  const { r } = jouer(AVANT, { ...APRES, evenements: deplace('morceau') });
  r.modele.coeurs.push({ x: 73, y: 57, texte: 'une faim au même endroit' });
  const camera = creerCamera({ largeur: 104, hauteur: 104, j2: true });
  redimensionner(camera, 1400, 966); poserBoite(camera, { cx: 52, cy: 52, rayon: 50 });
  const p = (x, y) => versEcran(camera, x, y), s = placerRessenti(r.modele, camera, p, { mesurer: t => 7 * t.length });
  assert.deepEqual(s.sauts, [{ x0: p(22, 57).x, y0: p(22, 57).y, x1: p(73, 57).x, y1: p(73, 57).y }]);
  const e = s.etiquettes.findIndex(o => o.genre === 'saut'), f = s.etiquettes.findIndex(o => o.genre === 'faim');
  assert.ok(e >= 0 && s.etiquettes[e].texte === T.COEUR_SAUTE && s.etiquettes[e].alerte); assert.ok(f < 0 || e < f);
  // le dessin : un trait de bord à bord, puis deux traits de flèche qui finissent sur la place neuve
  const pas = [], ctx = new Proxy({}, { get: (o, k) => o[k] ?? ((...a) => { pas.push([k, ...a]); }), set: (o, k, v) => { o[k] = v; return true; } });
  tracerRessenti(ctx, s, 1);
  const arrive = pas.filter(q => q[0] === 'lineTo' && q[1] === s.sauts[0].x1 && q[2] === s.sauts[0].y1);
  assert.equal(arrive.length, 6, 'le trait et les deux ailes de sa flèche, en noir puis en couleur');
});
