// Un conseil déjà suivi se tait, et celui que le monde a démenti (décision 242 c du J3 ; lot T3-3, point 4). Trois plaintes d'un joueur neuf au dédale (docs/v2/s1/lot-t3-3.md, § 5) : « [Déplacer le cœur] »
// pendant que son cœur marchait ; « Un site de ton corps est mûr », après la mort du site ; « Pose un Appel ici », sur une tache où son Appel était déjà.
// Mutations qui doivent faire échouer ces essais : tools/sondes/mutations-t33.mjs, série N.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerCarnetActe1, creerCarnetActe2, DUREE_LIGNE, TANT_QUE } from '../src/interface/carnet.js';
import { creerLecteur, EVENEMENTS as E, TB_CURIOSITE, TB_PHI_COEUR, TJ_ETAT, TJ_PAS, ETATS_SITE } from '../src/interface/lecteur-trame.js';
import { LIGNES_ACTE_I } from '../src/interface/textes/acte1.js';
import { LIGNES_ACTE_II } from '../src/interface/textes/acte2.js';
import { SIGNES_DITS } from '../src/interface/premieres.js';
import { fabriquerTrame } from './aides/fabrique-trame.mjs';
import { lire as lireSignes, pageDe } from './aides/signes-206.mjs';
import { relever } from './aides/lexique.mjs';

const net = t => t.replaceAll('\u00a0', ' ').replaceAll('’', '\'');
const W = 40, H = 40, lecteur = creerLecteur(), NOTIONS = ['citerne', 'relais'];
/** Une trame : `site` ([état, cartes…]) mûr ou non, `ordre` : les pas qui restent à ton cœur, `bras` : ton corps est sur le flocon b2. */
function trame({ tic = 10, evenements = [], ordre = 0, site = null, bras = false, regle = null }) {
  const corps = [[20, 20], [21, 20], ...(bras ? [[31, 12]] : [])];
  const v = lecteur.lire(fabriquerTrame({
    W, H, tic, evenements, coeurs: [{ x: 20, y: 20, tresor: [0, 0, 0], plafond: [120, 0, 0] }], proprio: Uint8Array.from({ length: W * H }, (_, i) => (corps.some(([a, b]) => b * W + a === i) ? 1 : 0)),
    gisements: [{ numero: 2, x: 31, y: 12, rayon: 2, reste: 200, resteInitial: 299, tenu: bras ? 1 : 0 }],
    j3: { sitesOrgane: site === null ? [] : [[4, 1, 21, 20, 1000, 0, site[0], 0, ...site.slice(1)]] },
  }));
  v.trajets[TJ_ETAT] = ordre > 0 ? 1 : 0; v.trajets[TJ_PAS] = ordre;
  if (regle !== null) { v.tableauBord[TB_CURIOSITE] = regle.curiosite ?? 1; v.tableauBord[TB_PHI_COEUR] = regle.garde ?? 0.6; }
  return v;
}
/** Le carnet de `lieu` nourri de trames à la seconde ; rend ce qui est à l'écran à chacune. */
function lire(lieu, trames, creer = creerCarnetActe2) {
  const c = creer({ lieu }), dits = trames.map((t, k) => { c.trame(trame({ tic: 10 * (k + 1), ...t }), k + 1, { notions: NOTIONS }); return c.ligne()?.id ?? null; });
  return { dits, c, histoire: c.historique.map(h => h.id) };
}
const fois = (n, o = {}) => Array.from({ length: n }, () => ({ ...o }));
const FAIM = { type: E.coeurAffame, a1: 0, a2: -1, a3: 1 }, MUR = (cartes = 1) => ({ type: E.siteMur, a1: 0, a2: cartes, a3: 1 }), CUL = { type: E.gisementAtteint, a1: 2, a2: 1, a3: 0 };

test('242 (c) : « Touche-le, puis [Déplacer le cœur] » s\'en va dès que ton cœur a son ordre ; sans ordre, elle reste ses six secondes', () => {
  const suivi = lire('dedale', [{}, {}, { ordre: 40 }, { ordre: 39 }]); assert.deepEqual(suivi.dits, ['dedale.debut', 'dedale.debut', null, null]);
  const pasSuivi = lire('dedale', fois(9)); assert.deepEqual(pasSuivi.dits.map(d => d !== null), [true, true, true, true, true, true, false, false, false], `${DUREE_LIGNE} s`);
});

test('242 (c) : la faim de ton cœur demande [Déplacer le cœur] tant qu\'il attend ; il marche, elle se tait, à l\'écran comme dans la file ; jamais lue, sa prochaine faim la redit', () => {
  const vue = lire('dedale', [...fois(7), { evenements: [FAIM] }, {}, { ordre: 30 }, { ordre: 29 }, ...fois(7), { evenements: [FAIM] }]);
  assert.deepEqual(vue.dits.slice(7, 11), ['dedale.faim', 'dedale.faim', null, null]); assert.equal(vue.histoire.filter(h => h === 'dedale.faim').length, 1, 'lue une fois, elle ne revient pas');
  // dans la file : le conseil du départ tient la ligne, l'ordre part avant qu'elle ne sorte
  const file = lire('dedale', [{}, { evenements: [FAIM] }, { ordre: 30 }, ...fois(5, { ordre: 20 }), {}, { evenements: [FAIM] }, {}]);
  assert.ok(!file.dits.slice(0, 9).includes('dedale.faim'), file.dits.join()); assert.equal(file.dits[9], 'dedale.faim', 'elle n\'avait pas été lue');
});

test('242 (c) : « Un site de ton corps est mûr » ne se lit plus quand il est mort, voué, ou que sa carte se ferme ; tant qu\'il est mûr, elle reste', () => {
  const vit = [ETATS_SITE.mur, 1], apres = o => lire('dedale', [...fois(7), { evenements: [MUR()], site: vit }, { site: vit }, o, o]).dits.slice(7);
  assert.deepEqual(apres({ site: vit }), Array(4).fill('dedale.siteMur')); assert.deepEqual(apres({ site: null }), ['dedale.siteMur', 'dedale.siteMur', null, null], 'mort');
  assert.deepEqual(apres({ site: [ETATS_SITE.construction, 1] }), ['dedale.siteMur', 'dedale.siteMur', null, null], 'voué'); assert.deepEqual(apres({ site: [ETATS_SITE.mur, 4] }).slice(2), [null, null], 'sa seule carte est la Bouche, qui n\'est pas ouverte');
  // la plainte : elle attend dans la file derrière une autre ligne, le site meurt ; un autre site la redit
  const file = lire('dedale', [{}, { evenements: [MUR()], site: vit }, {}, ...fois(6), { evenements: [MUR()], site: vit }, { site: vit }]);
  assert.deepEqual(file.dits.slice(6, 9), [null, null, null], 'aucune annonce d\'un site mort'); assert.equal(file.dits[9], 'dedale.siteMur');
  // à Carmin, c'est la Citerne qu'elle conseille
  // (refondu, lot T3-6, règle du directeur : son ouverture reste 12 s, le temps de lire ses mots. Forme d'avant : « fois(7) », ses 6 s passées)
  const carmin = cartes => lire('carmin', [...fois(13), { evenements: [MUR()], site: vit }, { site: [ETATS_SITE.mur, ...cartes] }]).dits.at(-1); assert.equal(carmin([3, 1]), 'carmin.siteMur'); assert.equal(carmin([3]), null);
});

test('242 (c) : « Garde ce bras, ou rends-le » se tait quand ton bras n\'est plus au cul-de-sac', () => {
  const L = o => lire('dedale', [...fois(7), { evenements: [CUL], bras: true }, ...fois(7, { bras: true }), o, o]).dits;
  assert.deepEqual(L({ bras: true }).slice(13), Array(4).fill('dedale.culDeSac.conseil')); assert.deepEqual(L({ bras: false }).slice(13), ['dedale.culDeSac.conseil', 'dedale.culDeSac.conseil', null, null]);
});

test('242 (c) : à La lampe, « Curiosité 1 » et « Garde Faible » se taisent quand le réglage a changé', () => {
  const L = (...r) => lire('lampe', r.map(regle => ({ regle })), creerCarnetActe1).dits; assert.deepEqual(L({}, {}, { curiosite: 2 }), ['lampe.debut', 'lampe.debut', null]); assert.deepEqual(L({}, {}, { garde: 0.8 }), Array(3).fill('lampe.debut'));
  const garde = v => TANT_QUE['lampe.finLampe'](trame({ regle: { garde: v } }), { notions: [] }); assert.deepEqual([0.45, 0.6, 0.8].map(garde), [true, true, false]);
});

test('242 (c) : chaque condition va à une ligne qui existe, et c\'est un conseil', () => {
  for (const id of Object.keys(TANT_QUE)) assert.equal([...LIGNES_ACTE_I, ...LIGNES_ACTE_II].find(l => l.id === id)?.voix, 'conseil', id);
});

// ---------------------------------------------------------------- « Pose un Appel ici »
test('242 (c) et 219 (d) : une tache où ton Appel est déjà dit ce qu\'elle est, et ne demande plus d\'y en poser un ; levé, elle le redemande', () => {
  const T = { numero: 2, cx: 72, cy: 30, classe: 1, rayon: 8 }, dit = (...ou) => { const q = pageDe(lireSignes([], { tic: 300, taches: [T], gisements: [], jetons: { libres: 1 }, epingles: ou.map(([x, y], k) => ({ numero: 3 + k, x, y, t0: 100 })) })), o = q.signes.premiers[SIGNES_DITS.indexOf('odeur')]; assert.ok(o); return net(q.signes.phraseDuSigne(o)); };
  // (réuni avec T2b-19, décision 251 c, 5 ; forme d'avant : « Tache moyenne : l'odeur d'un flocon que tu ne vois pas encore. »)
  const nue = 'Un flocon caché.', demande = `${nue} Pose un Appel ici pour le voir.`;
  assert.equal(dit(), demande); assert.equal(dit([72, 30]), nue, 'au milieu'); assert.equal(dit([77, 34]), nue, 'dans son bord'); assert.equal(dit([72, 41]), demande, 'à côté'); assert.equal(dit([60, 44], [72, 30]), nue, 'un de tes Appels suffit'); assert.deepEqual(relever(nue), []);
});
