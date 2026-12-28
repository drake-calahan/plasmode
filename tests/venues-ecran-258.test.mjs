// Lot T3-6, décision 258 (b) et (c) du J3 (cahier, § 0.140 ; docs/v2/s1/lot-t3-6.md) : à Carmin, l'écran dit au plus une chose à la fois : elle vient à un flocon, elle mange le tien, ta colonie n'est plus
// reliée ; et l'Objectif montre laquelle est partie. Tout vient du champ 62 ; hors d'un objectif de stock, pas une ligne de plus. Mutations : tools/sondes/mutations-t36.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/logique/trame-format.js';
import { creerVenuesRivale, SILENCE_VENUE } from '../src/interface/venues-rivale.js';
import { creerRessenti } from '../src/interface/ressenti.js';
import { creerGain } from '../src/interface/gain.js';
import { ligneCause, phraseCause, nomFlocon, COLONIE, FAMILLES, ETATS_FLOCON } from '../src/interface/textes/gain.js';
import { modeleHud, disposition } from '../src/interface/hud.js';
import { creerCamera, redimensionner } from '../src/interface/camera.js';
import { ecranDuLieu } from '../src/jeu/page.js';
import { lireLieu } from '../tools/automates/scriptes.mjs';
import { trameEveil, goutte } from './aides/eveil-trame.mjs';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { pageDe } from './aides/signes-206.mjs';

// la scène des essais a 104 cases de côté, Carmin en a 114 : ses flocons y sont décalés de cinq, pour que chacun garde le nom que la page lui donne
const REEL = ecranDuLieu(lireLieu('carmin')), LIEU = { ...REEL, flocons: REEL.flocons.map(f => ({ ...f, x: f.x - 5, y: f.y - 5 })) };
const CARMIN = 3, { vient, bord, dessus } = F.ETATS_VENUE, { sans, reliee, coupee } = F.ETATS_COLONIE, STOCK = F.OBJECTIFS.stock;
/** Une vue au tic donné : les venues ([numero, etat, tes cases, colonie, côté]), les colonies ([numero, etat, cases]) ; `type` : celui de l'objectif. */
function vue(tic, venues = [], colonies = [[7, reliee, 5], [8, reliee, 5]], { type = STOCK, souche = CARMIN, gisements } = {}) {
  const v = creerLecteur().lire(trameEveil({ corps: goutte(52, 52), etrangers: [[70, 70, 2]], epingles: [], tic, ...(gisements ? { gisements } : {}), s1: { rivale: [2, souche], venues, colonies } }));
  v.objectifActe.set([type, 0, 0, 100, 0, 0, 0, 7200]); return v;
}
/** Le suivi, avec les noms de la page : `dire(vues…)` rend les lignes nées à chaque vue. */
function suivi() { const V = creerVenuesRivale(creerGain(LIEU).nom); return { V, dire: (...vs) => vs.map(v => V.trame(v).map(a => a.texte)) }; }
const N = 1, S = 2, C1 = 7, C2 = 8;

test('258 (b) : elle vient à un flocon de ton côté, ou au tien : une ligne, une fois, sous son nom et le sien', () => {
  const { dire } = suivi();
  assert.deepEqual(dire(vue(100), vue(110, [[S, vient, 0, 0, 1]]), vue(120, [[S, vient, 0, 0, 1]]), vue(130, [[S, bord, 0, 0, 1]])), [[], ['Carmin vient au flocon du bas à gauche.'], [], []]);
  assert.deepEqual(suivi().dire(vue(100), vue(110, [[N, vient, 4, 0, 1]])).at(-1), ['Carmin vient à ton flocon du haut à gauche.']);
  assert.deepEqual(suivi().dire(vue(100), vue(110, [[C1, vient, 4, 1, 1]])).at(-1), ['Carmin vient à ta colonie de gauche.']); assert.deepEqual(suivi().dire(vue(100), vue(110, [[C2, bord, 0, 1, 1]])).at(-1), ['Carmin vient à la colonie du bas.']);
  assert.deepEqual(suivi().dire(vue(100), vue(110, [[N, vient, 4, 0, 1]], undefined, { souche: 2 })).at(-1), ['Azur vient à ton flocon du haut à gauche.']);
  // de deux, le tien d'abord, même si elle est au bord de l'autre
  assert.deepEqual(suivi().dire(vue(100), vue(110, [[N, bord, 0, 0, 1], [S, vient, 5, 0, 1]])).at(-1), ['Carmin vient à ton flocon du bas à gauche.']);
  // un flocon de son côté, où tu n'as rien : c'est chez elle
  assert.deepEqual(suivi().dire(vue(100), vue(110, [[5, vient, 0, 0, 0]])).at(-1), []); assert.deepEqual(suivi().dire(vue(100), vue(110, [[5, vient, 2, 0, 0]])).at(-1), ['Carmin vient à ton flocon du haut à droite.']);
});

test('258 (b) : la même venue ne se redit pas avant une minute ; la ligne part quand elle n\'est plus vraie', () => {
  const { V } = suivi(); V.trame(vue(100)); const [a] = V.trame(vue(110, [[S, vient, 0, 0, 1]])); assert.equal(a.tient(), true);
  V.trame(vue(130)); assert.equal(a.tient(), true); V.trame(vue(150)); assert.equal(a.tient(), false);      // (un ralentissement de trois secondes ne la tait pas)
  assert.deepEqual(V.trame(vue(400, [[S, vient, 0, 0, 1]])), []); assert.equal(V.trame(vue(110 + SILENCE_VENUE, [[S, vient, 0, 0, 1]])).length, 1);
});

test('258 (b) : une venue se dit une fois : tant qu\'elle reste au bord, la ligne ne revient pas, même après une minute ; elle s\'en va et revient, si', () => {
  const { V } = suivi(); V.trame(vue(100)); let n = 0; for (let t = 110; t <= 1510; t += 20) n += V.trame(vue(t, [[S, t < 200 ? vient : bord, 5, 0, 1]])).length; assert.equal(n, 1);
  // le mot de la carte, lui, dit « vient » : vingt secondes, pas toute sa halte
  const W = suivi().V; W.trame(vue(100)); W.trame(vue(110, [[S, vient, 5, 0, 1]])); assert.equal(W.modele.ici.numero, S); for (let t = 130; t <= 330; t += 20) W.trame(vue(t, [[S, bord, 5, 0, 1]])); assert.equal(W.modele.ici.numero, -1);
  for (let t = 1530; t <= 1610; t += 20) V.trame(vue(t)); assert.equal(V.trame(vue(1630, [[S, vient, 5, 0, 1]])).length, 1);
});

test('258 (b) : la ligne d\'une colonie s\'en va quand elle revient ; repartie dans les six secondes, elle se dit encore', () => {
  const { V } = suivi(), partie = [[C1, coupee, 5], [C2, reliee, 5]]; V.trame(vue(100)); const [a] = V.trame(vue(101, [], partie)); assert.equal(a.tient(), true); V.trame(vue(120)); assert.equal(a.tient(), false);
  const [b] = V.trame(vue(130, [], partie)); assert.deepEqual([b.texte, b.tient(), a.tient()], [a.texte, true, false]);
  // deux parties ensemble : la phrase tient tant qu'aucune n'est revenue
  const W = suivi().V; W.trame(vue(100)); const [c] = W.trame(vue(101, [], [[C1, coupee, 5], [C2, sans, 0]])); assert.equal(c.tient(), true); W.trame(vue(120, [], [[C1, coupee, 5], [C2, reliee, 5]])); assert.equal(c.tient(), false);
});

test('258 (b) : elle mange ton flocon, à son premier contact ; pas celui où tu n\'as rien, sauf de ton côté', () => {
  assert.deepEqual(suivi().dire(vue(100), vue(110, [[S, dessus, 5, 0, 1]]), vue(120, [[S, dessus, 5, 0, 1]])), [[], ['Carmin mange ton flocon du bas à gauche.'], []]);
  assert.deepEqual(suivi().dire(vue(100), vue(110, [[S, dessus, 0, 0, 1]])).at(-1), ['Carmin mange le flocon du bas à gauche.']); assert.deepEqual(suivi().dire(vue(100), vue(110, [[5, dessus, 0, 0, 0]])).at(-1), []);
  assert.deepEqual(suivi().dire(vue(100), vue(110, [[C1, dessus, 5, 1, 1]])).at(-1), ['Carmin mange ta colonie de gauche.']);
  // une partie reprise ne redit pas ce qui dure
  assert.deepEqual(suivi().dire(vue(3000, [[S, dessus, 5, 0, 1]]), vue(3010, [[S, dessus, 5, 0, 1]])), [[], []]);
});

test('258 (b) : ta colonie est coupée de ton corps : dit au tic même, avant tout le reste, et cela presse', () => {
  const { V } = suivi(); V.trame(vue(100)); const l = V.trame(vue(101, [[S, vient, 0, 0, 1]], [[C1, coupee, 5], [C2, reliee, 5]]));
  assert.deepEqual(l.map(a => [a.texte, a.presse]), [['Ta colonie de gauche est coupée de ton corps : ton stock ne la compte plus.', true]]);
  // l'autre ligne attend que celle-là ait été lue
  assert.deepEqual(V.trame(vue(130, [[S, vient, 0, 0, 1]], [[C1, coupee, 5], [C2, reliee, 5]])), []); assert.equal(V.trame(vue(162, [[S, vient, 0, 0, 1]], [[C1, coupee, 5], [C2, reliee, 5]])).length, 1);
  // ses dernières cases mortes d'un coup, et deux colonies au même tic
  assert.deepEqual(suivi().dire(vue(100), vue(101, [], [[C1, reliee, 5], [C2, sans, 0]])).at(-1), ['Tu n\'as plus de cellule sur ta colonie du bas : ton stock ne la compte plus.']);
  assert.deepEqual(suivi().dire(vue(100), vue(101, [], [[C1, coupee, 5], [C2, sans, 0]])).at(-1), ['Tes 2 colonies ne tiennent plus à ton corps : ton stock ne les compte plus.']);
  // celle qu'il ne comptait pas encore ne part pas ; celle qui revient peut repartir, et cela se redit
  assert.deepEqual(suivi().dire(vue(100, [], [[C1, sans, 0], [C2, sans, 0]]), vue(101, [], [[C1, coupee, 2], [C2, sans, 0]])), [[], []]);
  assert.equal(suivi().dire(vue(100), vue(101, [], [[C1, coupee, 5], [C2, reliee, 5]]), vue(120), vue(140, [], [[C1, coupee, 5], [C2, reliee, 5]])).flat().length, 2);
});

test('258 (b) : au plus une chose à la fois : la tienne d\'abord, puis la plus proche ; l\'autre six secondes après, si elle est encore vraie', () => {
  const { dire } = suivi(), deux = [[S, vient, 0, 0, 1], [N, bord, 5, 0, 1]];
  assert.deepEqual(dire(vue(100), vue(110, deux), vue(140, deux), vue(171, deux)), [[], ['Carmin vient à ton flocon du haut à gauche.'], [], ['Carmin vient au flocon du bas à gauche.']]);
  assert.deepEqual(suivi().dire(vue(100), vue(110, [[N, vient, 5, 0, 1], [S, dessus, 5, 0, 1]])).at(-1), ['Carmin mange ton flocon du bas à gauche.']);
});

test('258 (e) : hors d\'un objectif de stock, pas une ligne ; sans rivale non plus', () => {
  for (const type of [0, F.OBJECTIFS.rivale, F.OBJECTIFS.sortie]) assert.deepEqual(suivi().dire(vue(100, [], undefined, { type }), vue(110, [[S, vient, 5, 0, 1]], [[C1, coupee, 5]], { type })), [[], []]);
  const v = vue(110, [[S, vient, 5, 0, 1]]); v.rivale.fill(-1); assert.deepEqual(suivi().dire(vue(100), v).at(-1), []);
});

test('258 (b) : le ressenti les porte au carnet ; la coupe qui l\'a causée se dit après elle', () => {
  const r = creerRessenti(LIEU); r.trame(vue(100)); r.trame(vue(110, [[S, vient, 0, 0, 1]])); assert.deepEqual(r.annonces().map(a => a.texte), ['Carmin vient au flocon du bas à gauche.']);
  r.trame(vue(111, [], [[C1, coupee, 5], [C2, reliee, 5]])); assert.equal(r.annonces().at(-1).texte, 'Ta colonie de gauche est coupée de ton corps : ton stock ne la compte plus.');
});

/** Le panneau Objectif de la page, après ces vues, sur le même modèle, comme elle. */
function panneau(...vs) { const r = creerRessenti(LIEU), d = disposition(1400, 966, { j2: true, u1: true }), camera = creerCamera({ largeur: 114, hauteur: 114, j2: true }); redimensionner(camera, 1400, 966); const sortie = {}; let m = null; for (const v of vs) { r.trame(v); m = modeleHud({ vue: v, camera, disposition: d, lieuEcran: LIEU, venues: v.reprise ? null : r.modele.venues }, sortie); } return m.bandeau.panneau; }

test('258 (c) : l\'Objectif montre la colonie partie, sa pastille grisée et son mot, jusqu\'à ce qu\'elle revienne', () => {
  // (T3-6, vu à 390 × 844 : « 2 colonies à plus de 60 » en fin de ligne, « P » seul à la suivante : l'espace est insécable ; forme d'avant : une espace simple)
  const avant = panneau(vue(100)); assert.equal(avant.condition, '2 colonies à plus de 60\u00a0P'); assert.deepEqual([avant.pastilles.total, avant.pastilles.grises], [2, 0]);
  const p = panneau(vue(100), vue(101, [], [[C1, coupee, 5], [C2, reliee, 5]])); assert.equal(p.condition, 'Colonie de gauche coupée'); assert.equal(p.pastilles.grises, 1);
  const q = panneau(vue(100), vue(101, [], [[C1, reliee, 5], [C2, coupee, 5]]), vue(900, [], [[C1, reliee, 5], [C2, sans, 0]])); assert.equal(q.condition, 'Colonie du bas perdue'); assert.equal(q.pastilles.grises, 2);
  const deux = panneau(vue(100), vue(101, [], [[C1, coupee, 5], [C2, sans, 0]])); assert.equal(deux.condition, '2 colonies parties'); assert.equal(deux.pastilles.grises, 3);
  const retour = panneau(vue(100), vue(101, [], [[C1, coupee, 5], [C2, reliee, 5]]), vue(160)); assert.equal(retour.condition, '2 colonies à plus de 60\u00a0P'); assert.equal(retour.pastilles.grises, 0);
  // le panneau se réemploie d'un lieu à l'autre : sans le suivi des colonies, aucune pastille ne reste grisée
  const neuf = panneau(vue(100), vue(101, [], [[C1, coupee, 5], [C2, reliee, 5]]), Object.assign(vue(1), { reprise: true })); assert.deepEqual([neuf.condition, neuf.pastilles.grises, neuf.pastilles.pleines], ['2 colonies à plus de 60\u00a0P', 0, -1]);
  // une colonie que tu n'as jamais eue n'est pas partie
  assert.equal(panneau(vue(100, [], [[C1, reliee, 5], [C2, sans, 0]])).condition, '2 colonies à plus de 60\u00a0P');
});

test('258 (b) : sur la carte, le mot de la ligne est au flocon qu\'elle nomme, un seul, et la souris le dit', () => {
  const g = [{ numero: S, x: 29, y: 79, rayon: 2, reste: 300, resteInitial: 400 }, { numero: N, x: 29, y: 25, rayon: 2, reste: 300, resteInitial: 400 }], o = { gisements: g }, avant = [vue(100, [], undefined, o)], deux = [[S, vient, 0, 0, 1], [N, vient, 0, 0, 1]];
  const page = v => pageDe(v, { avant, ressenti: creerRessenti(LIEU) }), vient1 = page(vue(110, deux, undefined, o)), mange = page(vue(110, [[S, dessus, 5, 0, 1]], undefined, o)), rien = page(vue(110, [], undefined, o));
  const mots = p => p.N.mots.filter(t => /Carmin/.test(t)); assert.deepEqual(mots(vient1).map(t => t.replace(/\u00a0/g, ' ')), ['Carmin vient ici']); assert.deepEqual(mots(mange).map(t => t.replace(/\u00a0/g, ' ')), ['Carmin mange ici']); assert.deepEqual(mots(rien), []);
  const sous = p => { const o = p.signes.pose.find(q => q.genre === 'venue'); return p.signes.phraseSous(o.x, o.y); };
  assert.equal(sous(vient1), 'Carmin s\'approche d\'ici. Un Appel posé là y mène ton corps.'); assert.equal(sous(mange), 'Des cellules de Carmin mangent ici. Coupe leur bras avec la Lame : elles ne nourrissent plus son cœur.');
  // là où ton corps est déjà, l'Appel se refuse (« déjà là », 154 f) : la phrase n'en propose pas ; sous TENU_MIN cases, huit, il y part
  assert.equal(sous(page(vue(110, [[S, vient, 9, 0, 1]], undefined, o))), 'Carmin s\'approche d\'ici. Ton corps y est déjà : garde un Appel libre pour ta Lame.');
  assert.equal(sous(page(vue(110, [[S, vient, 7, 0, 1]], undefined, o))), 'Carmin s\'approche d\'ici. Un Appel posé là y mène ton corps.');
  // hors d'un objectif de stock, rien
  assert.deepEqual(mots(page(vue(110, deux, undefined, { ...o, type: F.OBJECTIFS.rivale }))), []);
});

test('258 (b) : au panneau des gains, une colonie est coupée, pas « coupé » ; vide, elle ne se remplace pas par une autre colonie', () => {
  const C = [...Array(16).keys()].map(d => COLONIE + d).find(n => nomFlocon(n) === 'colonie de gauche'), F0 = [...Array(16).keys()].find(n => nomFlocon(n) === 'flocon de gauche'), dit = (nom, etat) => ligneCause({ famille: FAMILLES.flocon, etat, nom, part: 6, hausse: false }).replace(/\u00a0/g, ' ');
  assert.match(dit(C, ETATS_FLOCON.coupe), /^Colonie de gauche coupée de toi : . 6 S$/); assert.match(dit(F0, ETATS_FLOCON.coupe), /^Flocon de gauche coupé de toi : . 6 S$/);
  assert.equal(dit(C, ETATS_FLOCON.vide), 'Colonie de gauche vide : vise un flocon'); assert.equal(dit(F0, ETATS_FLOCON.vide), 'Flocon de gauche vide : vises-en un autre');
  assert.equal(phraseCause({ famille: FAMILLES.flocon, etat: ETATS_FLOCON.coupe, nom: C, part: 6, hausse: false })[0].replace(/\u00a0/g, ' '), 'La colonie de gauche est coupée de ton cœur : 6 S de moins');
});
