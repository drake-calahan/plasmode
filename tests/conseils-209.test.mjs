// Un conseil de l'écran ne fait jamais perdre (décision 209, lot T2b-6 ; docs/v2/s1/lot-t2b-6.md). La règle : ce qu'une proposition annonce arrive dans la minute à
// qui ne la suit pas, deux fois sur trois au moins ; sinon elle se tait. Deux se taisent : [Tenir], puis [D'abord].
//
// « Ce bras s'amincit : tiens-le » se montrait sur un Tronc en sursis : une structure que la détection n'a pas revue depuis quelques passes. Le bras, lui, était
// toujours là 30, 60 et 120 secondes après, dans vingt parties sur vingt. Aucune mesure de la masse du bras ne dit mieux : le relevé est au rapport du lot.
// « Tes bras se partagent : dis lequel passe d'abord » se montrait dès trois secondes sans service : deux fois sur trois le bras y allait quand même. La condition
// serrée (quinze secondes sans un pas, un autre bras qui avance, le flocon le plus riche) dit vrai une fois toutes les six parties, et suivie, elle n'y mène pas le bras.
import test from 'node:test';
import assert from 'node:assert/strict';
import { banc, TOUT } from './aides/ordres-s2c1.mjs';
import { goutte, segment } from './aides/eveil-trame.mjs';
import { casesBarre } from '../src/interface/ordres.js';
import { TYPES_EPINGLE } from '../src/interface/lecteur-trame.js';
import { PROPOSITIONS, proposer, creerPropositions } from '../src/interface/propositions.js';
import { TEXTES_PROPOSITIONS } from '../src/interface/textes/ordres.js';
import { BULLES_TEXTES } from '../src/interface/textes/acte1.js';
import { propositionsDe } from '../tools/sondes/propositions-s2c3.mjs';

const REPOS = Object.freeze({ arme: null, lame: false, ruban: null, question: null, fantome: null, feuille: null, loupe: null, lecture: null, pioche: null, pause: false });
const BRAS = [...goutte(52, 52), ...segment(56, 52, 76, 52), ...segment(56, 53, 76, 53)];
/** Un bras de 24 cellules, son flocon au bout, un Tronc en sursis au milieu : la scène où l'écran disait « Ce bras s'amincit ». */
const sursis = (o = {}) => banc({ monde: { corps: BRAS, etrangers: [], epingles: [], gisements: [{ numero: 4, x: 76, y: 52, reste: 200, resteInitial: 481 }], structures: [{ numero: 7, t: 'tronc', cellules: segment(60, 52, 68, 52), sursis: true }], ...o } });
/** Un Appel neuf derrière la roche : la Route se propose, tant qu'il est neuf. */
const POCHE = (() => { const l = []; for (let y = 30; y <= 60; y++) l.push([62, y, 255], [63, y, 255]); for (let x = 62; x <= 84; x++) l.push([x, 30, 255], [x, 60, 255]); return l; })();
const roche = () => banc({ monde: { corps: goutte(52, 46), coeurs: [{ x: 52, y: 46, tresor: [30, 0, 0], plafond: [60, 0, 0] }], etrangers: POCHE, structures: [], epingles: [{ numero: 3, x: 68, y: 46, t0: 100000, type: TYPES_EPINGLE.etendue }] } });
/** Deux Appels posés depuis longtemps, un seul servi : la scène où l'écran disait « Tes bras se partagent » (champ 50 : l'ordre, d'abord, servie). */
const partage = () => banc({ monde: { corps: goutte(52, 52), etrangers: [], structures: [], epingles: [[3, 60, 40], [9, 30, 60]].map(([numero, x, y]) => ({ numero, x, y, t0: 100, type: TYPES_EPINGLE.etendue })), s1: { ordres: Array.from({ length: 6 }, (_, k) => (k < 2 ? [TYPES_EPINGLE.etendue, 0, k === 0 ? 12 : 0] : [])) } } });
/** Ce que montrent `n` lectures de cinq tics sur la scène `b`. */
function lire(P, b, n) { const vus = []; for (let k = 0; k < n; k++) { b.trame({}, null, 5); P.avancer(b.vue.tic / 10, { etat: REPOS }); P.trame(b.vue, b.vue.tic / 10, { etat: REPOS }); vus.push(P.proposition()?.id ?? null); } return vus; }

test('209-1 : [Tenir] se tait : un Tronc en sursis ne fait plus dire « Ce bras s\'amincit », ni à une trame, ni au fil d\'une partie', () => {
  assert.equal(proposer(sursis().vue, {}, { notions: TOUT }), null); assert.equal(proposer(sursis().vue, {}, { notions: ['tenir'] }), null);
  const P = creerPropositions({ notions: TOUT }); assert.ok(lire(P, sursis(), 60).every(x => x === null), 'trente secondes'); assert.equal(P.vues(), 0, 'rien n\'a été dit');
});

test('209-1, vraie partie : la partie du joueur neuf (Premier contact, graine 14), où [Tenir] sortait à 61 secondes, ne le propose plus', () => {
  const { dites, lectures } = propositionsDe('contact', 14, 'neuf', { duree: 700 });
  assert.ok(lectures > 130, 'la partie est jouée'); assert.deepEqual(dites.filter(d => d.id === 'tenir'), []);
});

test('209-1 : [D\'abord] se tait : deux Appels dont un seul est servi ne font plus dire « Tes bras se partagent », ni à une trame, ni au fil d\'une partie', () => {
  assert.equal(proposer(partage().vue, {}, { notions: TOUT }), null); assert.equal(proposer(partage().vue, {}, { notions: ['priorite'] }), null);
  const P = creerPropositions({ notions: TOUT }); assert.ok(lire(P, partage(), 60).every(x => x === null), 'trente secondes'); assert.equal(P.vues(), 0, 'rien n\'a été dit');
});

test('209-1, vraie partie : au Détour, graine 1, où [D\'abord] sortait à 46 secondes, l\'écran ne le propose plus', () => {
  const { dites, lectures } = propositionsDe('detour', 1, 'ecran', { duree: 700 });
  assert.ok(lectures > 130, 'la partie est jouée'); assert.deepEqual(dites, []);
});

test('209 : les lignes de [Tenir] et de [D\'abord] gardent leur place : le masque gardé avec une sauvegarde d\'avant dit toujours la même chose des autres', () => {
  assert.deepEqual(PROPOSITIONS.map(p => p.id), ['mordre', 'relier', 'coeur', 'tenir', 'route', 'dabord']);
  // une sauvegarde d'avant, où [Tenir] (bit 3) a été dit : la Route (bit 4) parle encore ; où la Route a été dite : elle se tait
  assert.equal(lire(creerPropositions({ notions: TOUT, vues: 1 << 3 }), roche(), 2)[1], 'route');
  assert.ok(lire(creerPropositions({ notions: TOUT, vues: 1 << 4 }), roche(), 20).every(x => x === null));
  const P = creerPropositions({ notions: TOUT }); lire(P, roche(), 3); assert.equal(P.vues(), 1 << 4);
  // (et le bit 5, [D'abord] dit avant) la Route parle encore, et le bit reste
  const Q = creerPropositions({ notions: TOUT, vues: 1 << 5 }); assert.equal(lire(Q, roche(), 2)[1], 'route'); assert.equal(Q.vues(), (1 << 4) | (1 << 5));
});

test('209 : le geste reste : la case [Tenir] est dans la barre, elle s\'arme et pose son Appel ; aucun texte de l\'écran ne le conseille', () => {
  assert.ok(casesBarre(TOUT).some(c => (c.nom ?? c) === 'tenir'));
  const b = sursis(); b.ctl.bouton('ordre', 'tenir'); assert.equal(b.etat().arme, 'tenir'); b.clic([64, 52]);
  assert.deepEqual(b.soumis.map(c => [c.type, c.ordre]), [['appeler', 'tenir']]);
  for (const t of Object.values(TEXTES_PROPOSITIONS)) assert.doesNotMatch(t, /amincit|tiens-le|partagent/);
  // la bulle de première fois répond au geste, elle ne le demande pas ; elle dit comment rendre l'Appel (209-3)
  assert.match(BULLES_TEXTES.tenir.texte().replaceAll('\u00a0', ' ').replaceAll('\u2019', '\''), /^Ton corps tient cet endroit\. Pour arrêter, lève l'épingle\.$/);
});

test('209 : le geste de [D\'abord] reste : sa case est dans la barre, elle s\'arme, et l\'épingle touchée passe d\'abord', () => {
  assert.ok(casesBarre(TOUT).some(c => (c.nom ?? c) === 'dabord'));
  const b = partage(); b.ctl.bouton('ordre', 'dabord'); assert.equal(b.etat().arme, 'dabord'); b.clic([30, 60]);
  assert.deepEqual(b.soumis.map(c => [c.type, c.epingle]), [['prioriser', 9]]);
});
