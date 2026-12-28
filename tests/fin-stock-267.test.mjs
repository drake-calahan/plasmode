// Lot T3-6, décision 267 (d) du J3 (cahier, § 0.149 ; docs/v2/s1/lot-t3-6.md) : dès 1:00, une ligne dit ce qui manque et de combien, avec le compte à rebours, et la toucher ouvre la feuille d'une colonie ; sous
// [Piller], cette feuille dit la colonie la plus basse, et quand elle passera sous 60 P. Mutations : tools/sondes/mutations-t36.mjs (K).
import test from 'node:test';
import assert from 'node:assert/strict';
import { OA_LARGEUR, OA_TYPE, OA_PROGRES, OA_SEUIL, OA_FIN, OBJECTIFS, GI_LARGEUR, GI_LIGNES, GI_NUMERO, RE_LARGEUR, RE_LIGNES, RE_CRAN, RE_COLONIE } from '../src/interface/lecteur-trame.js';
import { creerFinStock, DITE } from '../src/interface/fin-stock.js';
import * as T from '../src/interface/textes/fin-stock.js';
const { ligneFin, ligneBasse, causeFin } = T;

const OB = { type: 'stock', lettre: 'P', quantite: 75, colonies: 60, nombre: 2, ouvre: 4800 }, C1 = 7, C2 = 8, nom = (v, n) => (n === C1 ? 'colonie de gauche' : 'colonie du bas');
/** Une vue : le stock, les deux colonies (null : pas encore vue), leurs crans. Le champ 44 dit le progrès au millième : moitié stock, moitié colonie la plus basse. */
function vue(tic, stock, n, crans = [1, 1]) {
  const objectifActe = new Float64Array(OA_LARGEUR ?? 8), gisements = new Float64Array(GI_LIGNES * GI_LARGEUR).fill(-1), retenue = new Float64Array(RE_LIGNES * RE_LARGEUR).fill(-1), bas = Math.min(...n.map(x => x ?? 120));
  objectifActe[OA_TYPE] = OBJECTIFS.stock; objectifActe[OA_SEUIL] = 75; objectifActe[OA_FIN] = 5400; objectifActe[OA_PROGRES] = Math.min(999, Math.round(500 * Math.min(1, stock / 75) + 500 * Math.min(1, bas / 60)));
  [C1, C2].forEach((c, r) => { gisements[r * GI_LARGEUR + GI_NUMERO] = c; if (n[r] !== null) { retenue[r * RE_LARGEUR + RE_CRAN] = crans[r]; retenue[r * RE_LARGEUR + RE_COLONIE] = n[r]; } });
  return { tic, objectifActe, gisements, retenue };
}
const net = t => t.replace(/\u00a0/g, ' '), suivi = (ob = OB) => creerFinStock(ob, nom);

test('267 (d) : avant 1:00, rien ; dès 1:00, ce qui manque, en P entiers vers le haut, avec le compte à rebours', () => {
  const F = suivi(), M = F.modele; F.trame(vue(4790, 67.2, [80, 81])); assert.deepEqual([M.ouvert, M.texte], [false, '']);
  F.trame(vue(4800, 67.2, [80, 81])); assert.deepEqual([M.ouvert, M.manque, M.sous], [true, 8, false]); assert.equal(net(M.texte), 'Encore 1:00 : il te manque 8 P. Presse [Piller].');
  F.trame(vue(4980, 72.9, [80, 81])); assert.equal(net(M.texte), 'Encore 0:42 : il te manque 3 P. Presse [Piller].');
  // (déjà pressé sur les deux : plus rien à presser)
  F.trame(vue(4990, 72.9, [80, 81], [2, 2])); assert.equal(net(M.texte), 'Encore 0:41 : il te manque 3 P.');
  // (le conseil ne vaut que là où il a été mesuré : la plus basse à 75 P au moins ; dessous, seulement ce qui manque)
  F.trame(vue(4992, 67.2, [74, 90])); assert.equal(net(M.texte), 'Encore 0:40 : il te manque 8 P.'); F.trame(vue(4994, 67.2, [75, 90])); assert.match(M.texte, /Presse \[Piller\]\.$/);
  // (un quart de P manque encore : 1 P, jamais 0)
  F.trame(vue(5000, 74.8, [80, 81])); assert.equal(M.manque, 1);
});

test('267 (d) : la colonie trop basse se nomme, et de combien ; les deux ensemble se disent ensemble, sans conseil de presser', () => {
  const F = suivi(), M = F.modele; F.trame(vue(4860, 80, [80, 57.3])); assert.deepEqual([M.manque, M.sous, M.basse.numero], [0, true, C2]);
  assert.equal(net(M.texte), 'Encore 0:54 : ta colonie du bas a 57 P, il lui en faut plus de 60.');
  F.trame(vue(4870, 80, [59.99, 90])); assert.equal(net(M.texte), 'Encore 0:53 : ta colonie de gauche a 59 P, il lui en faut plus de 60.', 'jamais 60, qui se lirait comme atteint');
  F.trame(vue(4880, 70, [80, 57.3])); assert.equal(net(M.texte), 'Encore 0:52 : il te manque 5 P, et ta colonie du bas a 57 P, il lui en faut plus de 60.'); assert.doesNotMatch(M.texte, /Piller/);
});

test('267 (d) : la toucher ouvre la feuille de la colonie qui compte : la plus basse si elle manque, sinon la plus haute qui n\'est pas sous [Piller]', () => {
  const F = suivi(), M = F.modele, ouvre = (...a) => { F.trame(vue(...a)); return M.ouvrir; };
  assert.equal(ouvre(4800, 60, [80, 85]), C2); assert.equal(ouvre(4810, 60, [80, 85], [1, 2]), C1); assert.equal(ouvre(4820, 60, [80, 57]), C2); assert.equal(ouvre(4830, 60, [70, 85], [2, 2]), C1, 'toutes les deux : la plus basse');
  assert.equal(ouvre(4840, 60, [null, 85]), C2, 'une colonie jamais vue ne s\'ouvre pas');
});

test('267 (d) : sous [Piller], la feuille dit la plus basse des deux, et l\'heure où elle passera sous 60 P, dans les 8 dernières secondes seulement', () => {
  const F = suivi(), M = F.modele, dit = (t, n, c = [2, 2]) => { F.trame(vue(t, 70, n, c)); return net(M.feuille); };
  assert.equal(dit(3000, [80, 82], [1, 1]), '', 'aucune sous [Piller] : rien');
  assert.equal(dit(3010, [80, 82]), 'La plus basse : ta colonie de gauche, 80 P.', 'aucun débit encore');
  // (2 P par seconde : à 78 P, neuf secondes, trop loin pour être sûr)
  for (let k = 1; k <= 3; k++) dit(3010 + 10 * k, [80 - 2 * k, 82]); assert.equal(net(M.feuille), 'Ta colonie de gauche : 74 P, sous 60 P dans 7 s.');
  assert.equal(M.dans, 7); assert.equal(DITE, 8); assert.equal(dit(3050, [77.5, 82]), 'La plus basse : ta colonie de gauche, 77 P.', 'elle remonte : pas d\'heure');
  const G = suivi(); for (let k = 0; k <= 3; k++) G.trame(vue(3000 + 10 * k, 70, [84 - 2 * k, 90], [2, 2])); assert.equal(net(G.modele.feuille), 'La plus basse : ta colonie de gauche, 78 P.', 'neuf secondes : pas d\'heure');
  assert.equal(dit(3060, [58, 82]), 'Ta colonie de gauche : 58 P, il en faut plus de 60.');
});

test('267 (d) : le débit se lit sur trois secondes, quel que soit le pas des trames ; revenir en arrière l\'oublie ; ailleurs qu\'à un objectif de stock à dernière minute, rien', () => {
  const F = suivi(), M = F.modele; for (let t = 3000; t <= 3040; t++) F.trame(vue(t, 70, [80 - (t - 3000) / 5, 90], [2, 2])); assert.equal(M.dans, 6);
  const G = suivi(); for (const t of [3000, 3040]) G.trame(vue(t, 70, [80 - (t - 3000) / 5, 90], [2, 2])); assert.equal(G.modele.dans, 6, 'à la vitesse × 4');
  F.trame(vue(2000, 70, [70, 90], [2, 2])); assert.equal(M.dans, -1);
  for (let k = 1; k <= 3; k++) F.trame(vue(2000 + 10 * k, 70, [70 - k, 90], [2, 2])); assert.equal(M.dans, 7, 'et la partie reprise se mesure à neuf');
  // (une extraction qui tombe d'un coup : 3 P en une seconde, rien les deux d'avant ; le débit est d'un P par seconde, pas de trois)
  const I = suivi(); [70, 70, 70, 67].forEach((p, k) => I.trame(vue(3000 + 10 * k, 70, [p, 90], [2, 2]))); assert.equal(I.modele.dans, 7);
  for (const ob of [null, { ...OB, ouvre: undefined }]) { const H = suivi(ob); H.trame(vue(5000, 60, [70, 80], [2, 2])); assert.deepEqual([H.modele.ouvert, H.modele.texte, H.modele.feuille, H.modele.ouvrir], [false, '', '', -1]); }
  const v = vue(5000, 60, [70, 80]); v.objectifActe[OA_TYPE] = OBJECTIFS.sortie; const K = suivi(); K.trame(v); assert.equal(K.modele.texte, '');
});

test('267 (d) : les phrases, seules', () => {
  assert.equal(net(ligneFin({ reste: 90, manque: 12, nom: '', bas: -1, presser: true })), 'Encore 0:09 : il te manque 12 P. Presse [Piller].'); assert.equal(net(ligneFin({ reste: 90, manque: 0, nom: '', bas: -1, presser: true })), '');
  // (vu à 390 × 844 : elle passait à la ligne, et sous les boutons ; formes d'avant : « La plus basse : ta colonie du bas, 66 P. Sous 60 P dans 3 s. », « … 58 P. À 60 P ou moins, elle ne compte pas. »)
  const B = o => net(ligneBasse({ nom: 'colonie de gauche', p: 66, sous: false, dans: -1, ...o })), L = [B({ dans: 3 }), B({ sous: true, p: 58 }), B({})];
  assert.deepEqual(L, ['Ta colonie de gauche : 66 P, sous 60 P dans 3 s.', 'Ta colonie de gauche : 58 P, il en faut plus de 60.', 'La plus basse : ta colonie de gauche, 66 P.']); for (const t of L) assert.ok(t.length <= 52, `${t} : ${t.length} signes`);
});

test('267 (b) : à 0:00, ce qui manquait reste lisible pour la carte de fin, à l\'instant du jugement ; la ligne, elle, s\'en va', () => {
  const F = suivi(), M = F.modele; F.trame(vue(5390, 70, [80, 57.3])); F.trame(vue(5400, 66.6, [80, 56.2])); assert.deepEqual([M.ouvert, M.texte, M.ouvrir], [false, '', -1]);
  assert.deepEqual([M.manque, M.sous, M.basse.p, M.basse.nom], [9, true, 56, 'colonie du bas']);
});

test('267 (d) : gagné, plus rien ne manque ; et entre deux jugements, une par seconde, une colonie qui baisse sous 60 P ne change pas le stock dit', () => {
  const F = suivi(), M = F.modele, g = vue(4810, 75, [60.4, 90]); g.objectifActe[OA_PROGRES] = 1000; F.trame(g); assert.deepEqual([M.manque, M.sous, M.texte], [0, false, '']);
  // (à 57,3 P au jugement du tic 4 860, il manque 5 P ; au tic 4 867, la colonie est à 55,9 P, et le progrès est encore celui du tic 4 860)
  const G = suivi(), v = vue(4860, 70, [80, 57.3]), w = vue(4867, 70, [80, 55.9]); w.objectifActe[OA_PROGRES] = v.objectifActe[OA_PROGRES]; G.trame(v); assert.equal(G.modele.manque, 5); G.trame(w); assert.deepEqual([G.modele.manque, G.modele.basse.p], [5, 55]);
});

test('267 (d) : vu à l\'écran, « il te manque 6 » en fin de ligne, « P. » à la suivante : un nombre ne se sépare pas de sa lettre', () => {
  for (const t of [ligneFin({ reste: 90, manque: 12, nom: 'colonie du bas', bas: 57, presser: false }), ligneBasse({ nom: 'colonie du bas', p: 66, sous: false, dans: 3 }), causeFin({ manque: 8, sous: true, basse: { nom: 'colonie du bas', p: 57 } })]) assert.doesNotMatch(t, /\d [Ps]\b/, t);
});
