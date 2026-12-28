// Un conseil de l'écran ne fait jamais perdre (décision 209, lot T2b-6 ; docs/v2/s1/lot-t2b-6.md). La règle : ce qu'une proposition annonce arrive dans la minute à
// qui ne la suit pas, deux fois sur trois au moins, et la suivre aide ; sinon elle se tait. Trois se taisent : [Tenir], [D'abord], puis [Cœur].
//
// « Ce bras s'amincit : tiens-le » se montrait sur un Tronc en sursis : une structure que la détection n'a pas revue depuis quelques passes. Le bras, lui, était
// toujours là 30, 60 et 120 secondes après, dans vingt parties sur vingt. Aucune mesure de la masse du bras ne dit mieux : le relevé est au rapport du lot.
// « Tes bras se partagent : dis lequel passe d'abord » se montrait dès trois secondes sans service : deux fois sur trois le bras y allait quand même. La condition
// serrée (quinze secondes sans un pas, un autre bras qui avance, le flocon le plus riche) dit vrai une fois toutes les six parties, et suivie, elle n'y mène pas le bras.
// « Ton cœur a faim ici : rapproche-le du flocon » disait vrai, et la suivre n'aidait à rien : un cœur du joueur qui a faim ne perd rien (seul celui d'Azur paie la sienne). Arrivé au
// flocon, il gagne autant de parties que resté chez lui ; arrêté en chemin, moins. La goutte, la case, et la marque « Ton cœur ici » de [Cœur] armé restent.
import test from 'node:test';
import assert from 'node:assert/strict';
import { banc, TOUT } from './aides/ordres-s2c1.mjs';
import { goutte, segment } from './aides/eveil-trame.mjs';
import { creerDocument, role, visible } from './aides/dom.mjs';
import { creerHud, modeleHud } from '../src/interface/hud.js';
import { creerEcranJ2 } from '../src/interface/ecran-j2.js';
import { creerCamera, redimensionner, poserBoite } from '../src/interface/camera.js';
import { casesBarre } from '../src/interface/ordres.js';
import { CO_FAIM, TYPES_EPINGLE } from '../src/interface/lecteur-trame.js';
import { PROPOSITIONS, proposer, creerPropositions, conseilCoeur } from '../src/interface/propositions.js';
import { FAIM_AFFAME } from '../src/interface/observer.js';
import { AIDES, PRIX_APPEL, TEXTES_PROPOSITIONS } from '../src/interface/textes/ordres.js';
import { BULLES_TEXTES } from '../src/interface/textes/acte1.js';
import { propositionsDe } from '../tools/sondes/propositions-s2c3.mjs';
import { partieEcranJ2 } from '../tools/arene-ecran.mjs';
import { joueurDePlan } from '../tools/sondes/plans-contact.mjs';
import { suivreEcran } from '../tools/sondes/suivre-ecran.mjs';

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

/** Un cœur affamé depuis quatre pouls, au bout d'un bras de 24 cellules qui tient un flocon : la scène où l'écran disait « Ton cœur a faim ici ». */
const affame = tresor => banc({ monde: { corps: BRAS, etrangers: [], epingles: [], structures: [], gisements: [{ numero: 4, x: 76, y: 52, reste: 200, resteInitial: 481 }], coeurs: [{ x: 52, y: 52, faim: 4, tresor: [tresor, 0, 0], plafond: [60, 0, 0] }] } });
test('209-2 : [Cœur] se tait : un cœur affamé loin de son flocon ne fait plus dire « rapproche-le », ni « Peu de sucre arrive ici », ni à une trame, ni au fil d\'une partie', () => {
  for (const tresor of [0, 30]) {
    const b = affame(tresor); assert.equal(proposer(b.vue, {}, { notions: TOUT }), null); assert.equal(proposer(b.vue, {}, { notions: ['deplacerCoeur'] }), null);
    const P = creerPropositions({ notions: TOUT }); assert.ok(lire(P, b, 60).every(x => x === null), 'trente secondes'); assert.equal(P.vues(), 0, 'rien n\'a été dit');
  }
  assert.deepEqual(Object.keys(TEXTES_PROPOSITIONS).filter(k => /rapproche/.test(TEXTES_PROPOSITIONS[k])), [], 'aucun texte de l\'écran ne le conseille');
});

test('209-2 : le geste reste : la case [Cœur] est dans la barre, elle s\'arme et envoie le cœur ; l\'endroit où il mangerait reste marqué pour qui l\'arme', () => {
  assert.ok(casesBarre(TOUT).some(c => (c.nom ?? c) === 'coeur'));
  const b = affame(0), c = conseilCoeur(b.vue); assert.ok(c !== null && c.x >= 73 && c.x <= 76, JSON.stringify(c));
  assert.ok(b.ordre('coeur')); assert.equal(b.etat().arme, 'coeur');
});

test('209-2, vraie partie : Premier contact, graine 1302, où [Cœur] sortait à 2:20, l\'écran ne propose rien, et le joueur « ordres » joue la partie de « vivres »', () => {
  const vues = [], jouer = suit => { const S = suivreEcran('contact', { suit }); let n = 0, somme = 0;
    partieEcranJ2('contact', 1302, { duree: 1800, decider: joueurDePlan('vivres'), suivre: S.suivre, voir: v => { if (suit && v.tic % 50 === 0) vues.push(v.coeurs[CO_FAIM]); if (v.tic % 100 === 0) for (let i = 0; i < v.N; i++) { n += v.proprio[i] === 1 ? 1 : 0; somme = (somme * 31 + v.proprio[i]) % 1000003; } S.voir(v); } }); return { dites: S.propositions, n, somme }; };
  const a = jouer(true), b = jouer(false); assert.ok(vues.filter(f => f >= FAIM_AFFAME).length >= 5, 'son cœur a faim'); assert.deepEqual([a.dites, b.dites], [[], []]); assert.deepEqual(a, b);
});

test('209 : les lignes de [Tenir] et de [D\'abord] gardent leur place : le masque gardé avec une sauvegarde d\'avant dit toujours la même chose des autres ; celle de [Cœur] aussi', () => {
  // (refondu, lot T3-5, décision 261 b et f : deux lignes neuves, à la fin, le masque gardé dit la même chose des autres. Forme d'avant : huit lignes, « lame » la dernière)
  assert.deepEqual(PROPOSITIONS.map(p => p.id), ['mordre', 'relier', 'coeur', 'tenir', 'route', 'dabord', 'lever', 'lame', 'arrete', 'attend']);
  // une sauvegarde d'avant, où [Tenir] (bit 3) a été dit : la Route (bit 4) parle encore ; où la Route a été dite : elle se tait
  assert.equal(lire(creerPropositions({ notions: TOUT, vues: 1 << 3 }), roche(), 2)[1], 'route');
  assert.ok(lire(creerPropositions({ notions: TOUT, vues: 1 << 4 }), roche(), 20).every(x => x === null));
  const P = creerPropositions({ notions: TOUT }); lire(P, roche(), 3); assert.equal(P.vues(), 1 << 4);
  // (et le bit 5, [D'abord] dit avant) la Route parle encore, et le bit reste
  const Q = creerPropositions({ notions: TOUT, vues: 1 << 5 }); assert.equal(lire(Q, roche(), 2)[1], 'route'); assert.equal(Q.vues(), (1 << 4) | (1 << 5));
  // (et le bit 2, [Cœur] dit avant)
  const C = creerPropositions({ notions: TOUT, vues: 1 << 2 }); assert.equal(lire(C, roche(), 2)[1], 'route'); assert.equal(C.vues(), (1 << 2) | (1 << 4));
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

// ---------------------------------------------------------------- 209-3 : un Appel pris se dit, et se rend
const nue = t => t.replaceAll('\u00a0', ' ').replaceAll('\u2019', '\'');
/** Un [Tenir] posé au milieu du bras il y a `age` tics (la trame est au tic 301 ; `t0` peut être négatif). */
const tenue = (age = 600, o = {}, e = {}) => banc({ monde: { corps: BRAS, etrangers: [], gisements: [], structures: [], epingles: [{ numero: 7, x: 64, y: 52, t0: 301 - age, type: TYPES_EPINGLE.tenir, ...e }], ...o } });

test('209-3 : une proposition dont l\'ordre prend un Appel le dit : « 1 Appel » pour Relier, la Route est un Appel', () => {
  assert.equal(nue(TEXTES_PROPOSITIONS.relier), 'Le scalpel va couper ce bras : relie-le à l\'autre · 1 Appel');
  let prennent = 0;
  for (const p of PROPOSITIONS) if (p.ordre !== null && p.texte !== null && (p.ordre === 'lame' || AIDES[p.ordre](0).includes(PRIX_APPEL))) { prennent++; assert.match(nue(p.texte), /\bAppel\b/, p.id); }
  assert.equal(prennent, 3, 'Relier, la Route, et la Lame chez une rivale (221 b)');
});

test('209-3 : un [Tenir] posé depuis une minute sur un bras qui tient encore au cœur : l\'écran dit de lever l\'épingle, avec son bouton', () => {
  const p = proposer(tenue().vue, {}, { notions: TOUT }); assert.deepEqual([p?.id, p?.ordre, p?.bouton, p?.x, p?.y, p?.numero], ['lever', null, 'lever', 64, 52, 7]);
  assert.equal(nue(p.texte), 'Ce bras tient : lève l\'épingle');
  const dit = b => proposer(b.vue, {}, { notions: TOUT })?.id ?? null;
  assert.equal(dit(tenue(599)), null, 'posé depuis moins d\'une minute');
  assert.equal(dit(tenue(600, { corps: [...goutte(52, 52), ...segment(56, 52, 60, 52)] })), null, 'le bras n\'est plus là');
  assert.equal(dit(tenue(600, { corps: [...goutte(52, 52), ...segment(62, 52, 76, 52)] })), null, 'le bras ne tient plus au cœur');
  assert.equal(dit(tenue(600, { gisements: [{ numero: 4, x: 64, y: 52, reste: 200, resteInitial: 481 }] })), null, 'sur un flocon, il attire : ce n\'est pas un bras tenu');
  assert.equal(dit(tenue(600, {}, { type: TYPES_EPINGLE.etendue })), null, 'un Appel ordinaire');
  assert.equal(proposer(tenue().vue, {}, { notions: TOUT.filter(n => n !== 'tenir') }), null, 'un lieu sans [Tenir]');
});

test('209-3 : le bouton de la bulle lève cette épingle-là, sans feuille ; la bulle part avec elle, et une autre épingle la fait revenir', () => {
  const b = tenue(600, { epingles: [{ numero: 3, x: 30, y: 60, t0: 100, type: TYPES_EPINGLE.etendue }, { numero: 7, x: 64, y: 52, t0: -299, type: TYPES_EPINGLE.tenir }] });
  const P = creerPropositions({ notions: TOUT }); assert.deepEqual(lire(P, b, 3).slice(1), ['lever', 'lever']);
  const q = P.proposition(); assert.deepEqual([q.bouton, q.numero, q.ordre], ['lever', 7, null]);
  assert.ok(b.ctl.bouton(q.bouton, q.numero)); assert.deepEqual(b.soumis, [{ type: 'rappeler', epingle: 7 }]);
  assert.equal(b.ctl.bouton('lever', 7), false, 'déjà levée'); assert.equal(b.ctl.bouton('lever', 99), false, 'aucune épingle 99'); assert.equal(b.soumis.length, 1);
  // l'épingle partie, la bulle s'en va à la lecture suivante ; soixante secondes après, un autre [Tenir] d'une minute la redit
  const suite = (epingles, n) => { const vus = []; for (let k = 0; k < n; k++) { b.trame({ corps: BRAS, etrangers: [], gisements: [], structures: [], epingles }, null, 5); P.avancer(b.vue.tic / 10, { etat: REPOS }); P.trame(b.vue, b.vue.tic / 10, { etat: REPOS }); vus.push(P.proposition()?.id ?? null); } return vus; };
  assert.ok(suite([], 8).every(x => x === null), 'partie avec l\'épingle');
  const autre = suite([{ numero: 9, x: 60, y: 52, t0: -5000, type: TYPES_EPINGLE.tenir }], 130); assert.ok(autre.slice(0, 100).every(x => x === null)); assert.ok(autre.includes('lever'));
});

test('209-3 : gardé exprès, le même [Tenir] ne fait parler l\'écran qu\'une fois : six secondes, puis plus rien', () => {
  const vus = lire(creerPropositions({ notions: TOUT }), tenue(), 180); assert.equal(vus.filter(x => x === 'lever').length, 12); assert.ok(vus.slice(14).every(x => x === null), 'une minute et demie');
});

test('209-3 : à l\'écran, aux deux formats, la bulle porte sa phrase et le bouton [Lever], qui donne le numéro de l\'épingle ; aucune case ne bat', () => {
  const b = tenue(), notions = TOUT, barre = casesBarre(notions), p = proposer(b.vue, {}, { notions });
  for (const [L, H] of [[823, 707], [390, 844]]) {
    const faits = [], document = creerDocument(), controle = { bouton: (...a) => { faits.push(a); return true; }, etat: () => b.etat() }, hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle });
    hud.disposer(L, H, { u1: true, barre });
    const d = ecran.disposer(L, H, { u1: true, barre }), camera = creerCamera({ largeur: 104, hauteur: 104, j2: true }); redimensionner(camera, L, H, d.marges); poserBoite(camera, { cx: 52, cy: 52, rayon: 50 });
    const m = modeleHud({ vue: b.vue, etat: b.etat(), camera, disposition: d, notions, bulle: { ...p, titre: '', partante: false, ancre: { genre: 'monde', x: p.x, y: p.y, place: null } } }); hud.image(m); ecran.image(m, b.vue, camera, b.etat(), {});
    assert.ok(visible(role(document.body, 'bulle')), `${L}`); assert.equal(nue(role(document.body, 'bulle-texte').textContent), 'Ce bras tient : lève l\'épingle');
    const a = role(document.body, 'bulle-action'); assert.ok(visible(a)); assert.equal(a.textContent, 'Lever'); a.declencher('click'); assert.deepEqual(faits, [['lever', 7]]);
    for (const c of barre) assert.notEqual(role(document.body, `ordre-${c.nom ?? c}`)?.getAttribute('data-propose'), '1');
  }
});
