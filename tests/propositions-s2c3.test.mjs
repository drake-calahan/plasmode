// Les propositions de l'écran (tâche S1-2c3 ; décisions 161 h et 168 e du cahier du J3) : quand un ordre répond à un problème que la trame
// montre, sa case s'illumine et la bulle dit le problème, puis l'ordre. Un essai par ligne de la table, sur une scène fabriquée ; puis
// « jamais deux fois », le silence pendant une visée et sous une carte, et qui passe devant.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { banc, COEUR, TOUT } from './aides/ordres-s2c1.mjs';
import { bancBras, DEUX_BRAS, relierPose } from './aides/relier-s2c3.mjs';
import { goutte, segment } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { creerDocument, role, visible } from './aides/dom.mjs';
import { CASES, casesBarre } from '../src/interface/ordres.js';
import { creerHud, disposition, modeleHud, STYLE } from '../src/interface/hud.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../src/interface/camera.js';
import { creerEcranJ2 } from '../src/interface/ecran-j2.js';
import { GENRES_ANNONCE, GENRES_INTENTION, TYPES_EPINGLE, OR_ORDRE, OR_DABORD, OR_SERVIE } from '../src/interface/lecteur-trame.js';
import { creerEnregistrement } from '../src/jeu/enregistrement.js';

const { PROPOSITIONS, proposer, creerPropositions, conseilCoeur, DUREE_PROPOSITION, LECTURE_MIN } = await import('../src/interface/propositions.js').catch(() => ({ proposer: () => assert.fail('propositions.js : pas encore'), creerPropositions: () => assert.fail('propositions.js : pas encore') }));
const nue = t => t.replaceAll('\u00a0', ' ').replaceAll('\u2019', '\'');
const W = 104, idx = ([x, y]) => y * W + x;
/** Une ligne du champ 50 pour une épingle d'Appel : `servie` pointes, `dabord` ou non. */
const ordre = (servie, { type = TYPES_EPINGLE.etendue, dabord = 0 } = {}) => { const l = []; l[OR_ORDRE] = type; l[OR_DABORD] = dabord; l[OR_SERVIE] = servie; return Array.from(l, v => v ?? 0); };
const s1 = (...lignes) => ({ ordres: [...lignes, ...Array.from({ length: 6 - lignes.length }, () => [])] });

// ---------------------------------------------------------------- les six scènes, une par ligne, et chacune sans son problème
/** Un scalpel annoncé sur les cellules `cs` (champ 26). */
const scalpel = cs => ({ j2: { ...codeAzur(60, 13), annonces: [[GENRES_ANNONCE.prelevement, 280, 420, 480, 0, ...cs[0], 3, ...cs.map(idx), 0]] } });
const COUPE = [[58, 45], [59, 45], [60, 45]];
/** La roche autour du bras du haut, de part et d'autre et à son bout. */
const ETUI = [...segment(54, 44, 76, 44), ...segment(54, 46, 76, 46), [75, 45], [76, 45]].map(([x, y]) => [x, y, 255]);
/** Un bras de 24 cellules, son flocon au bout, un Tronc au milieu. */
const BRAS = [...goutte(52, 52), ...segment(56, 52, 76, 52), ...segment(56, 53, 76, 53)];
const flocon = (x, y, o = {}) => ({ numero: 4, x, y, reste: 200, resteInitial: 481, ...o });
const tronc = sursis => ({ structures: [{ numero: 7, t: 'tronc', cellules: segment(60, 52, 68, 52), sursis }] });
const POCHE = (() => { const l = []; for (let y = 30; y <= 60; y++) l.push([62, y, 255], [63, y, 255]); for (let x = 62; x <= 84; x++) l.push([x, 30, 255], [x, 60, 255]); return l; })();
const appelEn = (x, y, o = {}) => ({ numero: 3, x, y, t0: 290, type: TYPES_EPINGLE.etendue, ...o });

const scene = {
  route: (o = {}, epingle = {}) => banc({ monde: { corps: goutte(52, 46), coeurs: [{ ...COEUR, y: 46 }], etrangers: POCHE, epingles: [appelEn(68, 46, epingle)], structures: [], ...o } }),
  relier: (o = {}) => bancBras({ monde: { ...scalpel(COUPE), ...o } }),
  // (décision 209, lot T2b-6 : [Tenir] ne se propose plus ; la mémoire d'une partie se prouve sur l'autre ligne qui se dit une fois, la Route, son Appel toujours neuf. Forme d'avant : scene.tenir())
  une: (o = {}) => scene.route(o, { t0: 100000 }),
  tenir: (sursis = true, o = {}) => banc({ monde: { corps: BRAS, etrangers: [], epingles: [], gisements: [flocon(76, 52)], ...tronc(sursis), ...o } }),
  coeur: (o = {}, c = {}) => banc({ monde: { corps: BRAS, etrangers: [], epingles: [], structures: [], gisements: [flocon(76, 52)], coeurs: [{ ...COEUR, faim: 4, ...c }], ...o } }),
  dabord: (a = ordre(12), b = ordre(0), t0 = 100) => banc({ monde: { corps: goutte(52, 52), etrangers: [], structures: [], epingles: [appelEn(60, 40, { t0 }), appelEn(30, 60, { numero: 9, t0 })], s1: s1(a, b) } }),
  mordre: (y = 56, azur = segment(72, 57, 84, 57)) => banc({ monde: { corps: [...goutte(52, 52), ...segment(55, 52, 72, 52), ...segment(72, 53, 72, y)], etrangers: azur.map(([x, v]) => [x, v, 2]), epingles: [], structures: [] } }),
};
/** L'Appel de scene.une() sans sa roche, puis avec : sa cause s'en va, et revient. */
const SANS = Object.freeze({ etrangers: [] }), AVEC = Object.freeze({ etrangers: POCHE });
const DEMANDE = Object.freeze({ cible: 2, x: 72, y: 57 });
const propose = (b, etat = {}) => { const p = proposer(b.vue, etat, { notions: TOUT }); return p === null ? null : p.id; };

// (refondu, lot T3-5, décision 261 b et f : dix lignes, « arrete » et « attend », chacune son bouton. Forme d'avant : huit lignes)
test('161 h, 168 e, 209-3, 261 : la table porte dix lignes, chacune sa case (ou son bouton) et son texte, mot pour mot', () => {
  const textes = Object.fromEntries(PROPOSITIONS.map(p => [p.id, p.texte && nue(p.texte)]));
  assert.deepEqual(textes, {
    mordre: 'Ton corps la touche : mords maintenant', relier: 'Le scalpel va couper ce bras : relie-le à l\'autre · 1 Appel', coeur: null,   // (décision 209, lot T2b-6, comme [Tenir]. Forme d'avant : 'Ton cœur a faim ici : rapproche-le du flocon, c\'est gratuit')
    tenir: null,   // (décision 209, lot T2b-6 : la ligne garde sa place dans le masque, et se tait. Forme d'avant : 'Ce bras s\'amincit : tiens-le')
    route: 'La Route est un Appel qui passe par où tu veux',
    lever: 'Ce bras tient : lève l\'épingle',   // (décision 209-3)
    lame: 'Coupe ici : son cœur ne mangera plus · 1 Appel',   // (décision 221 b, lot T2b-10)
    arrete: 'Ton cœur s\'arrête ici', attend: 'Ton cœur attend ton corps : appelle-le ici · 1 Appel',   // (lot T3-5, décision 261 f et b)
    dabord: null });   // (décision 209, lot T2b-6, comme [Tenir]. Forme d'avant : 'Tes bras se partagent : dis lequel passe d\'abord')
  // (décision 192 c, T2b-1b : une Route tenue ne change l'issue d'aucun des trois lieux, docs/v2/s1/releves/t2b1b-fourche-*.jsonl ; l'écran n'en fait plus une
  // stratégie. Forme d'avant : route: 'La roche allonge le chemin : trace-le toi-même')
  for (const p of PROPOSITIONS) {
    if (p.id === 'mordre') { assert.equal(p.ordre, null); assert.equal(p.bouton, 'mordre'); assert.equal(p.notion, 'morsure'); continue; }
    if (p.id === 'lever') { assert.deepEqual([p.ordre, p.bouton, p.notion], [null, 'lever', 'tenir']); continue; }
    if (p.id === 'arrete' || p.id === 'attend') { assert.deepEqual([p.ordre, p.bouton, p.notion], [null, p.id === 'arrete' ? 'repartir' : 'appelCorps', 'deplacerCoeur']); continue; }
    if (p.id === 'lame') { assert.deepEqual([p.ordre, p.bouton, p.notion], ['lame', null, 'coupe']); assert.ok(casesBarre(['appel', 'coupe']).some(c => (c.nom ?? c) === 'lame'), 'sa case est dans la barre'); continue; }
    const c = CASES.find(x => x.nom === p.ordre); assert.ok(c, `${p.id} : sa case`); assert.equal(p.notion, c.notion, `${p.id} : la notion de sa case`);
  }
  // un lieu qui n'ouvre pas l'ordre ne le propose pas
  assert.equal(proposer(scene.route().vue, {}, { notions: TOUT.filter(n => n !== 'route') }), null);
});

test('161 h, Route : un Appel visé derrière la roche, son chemin plus de deux fois la ligne droite', () => {
  assert.equal(propose(scene.route()), 'route');
  const p = proposer(scene.route().vue, {}, { notions: TOUT }); assert.deepEqual([p.x, p.y, p.ordre], [68, 46, 'route'], 'la bulle désigne l\'Appel');
  assert.equal(propose(scene.route({ etrangers: [] })), null, 'sans roche');
  assert.equal(propose(scene.route({}, { type: TYPES_EPINGLE.route })), null, 'une Route déjà tracée');
  assert.equal(propose(scene.route({}, { t0: 20 })), null, 'un Appel posé depuis longtemps : le corps y va déjà');
});

test('161 h, Relier : un scalpel annoncé sur un pont unique, et un passage possible vers l\'autre bras', () => {
  const b = scene.relier(); assert.equal(propose(b), 'relier');
  const p = proposer(b.vue, {}, { notions: TOUT }); assert.ok(p.x >= 58 && p.x <= 60 && p.y === 45, 'sur la coupe');
  assert.equal(propose(bancBras()), null, 'aucun scalpel');
  assert.equal(propose(scene.relier({ etrangers: ETUI })), null, 'la roche tient le bras des deux côtés : aucun passage, rien à proposer');
  assert.equal(propose(scene.relier({ corps: [...DEUX_BRAS, ...segment(74, 45, 74, 60)] })), null, 'le bras tient déjà par son autre bout : pas un pont unique');
  assert.equal(propose(scene.relier(relierPose({ vue: bancBras().vue }))), null, 'un Relier est déjà posé');
  assert.equal(propose(bancBras({ monde: scalpel([[72, 45], [73, 45], [74, 45]]) })), null, 'la coupe n\'ôte que le bout du bras');
  assert.equal(propose(bancBras({ monde: scalpel([[65, 45], [66, 45], [67, 45]]) })), null, 'sept cellules au-delà de la coupe : trop peu pour un Relier');
  assert.equal(propose(bancBras({ monde: scalpel([[63, 45], [64, 45], [65, 45]]) })), 'relier', 'neuf : assez');
});

// (décision 209, lot T2b-6 ; forme d'avant : « 161 h, Tenir : un bras qui sert un flocon s'amincit », et la scène proposait [Tenir] ; tests/conseils-209.test.mjs dit pourquoi)
test('209 : Tenir ne se propose plus, ni sur la scène qui le proposait, ni avec elle seule ouverte', () => {
  assert.equal(propose(scene.tenir()), null, 'un Tronc en sursis n\'est pas un bras qui va rompre');
  assert.equal(proposer(scene.tenir().vue, {}, { notions: ['tenir'] }), null);
});

// (décision 209, lot T2b-6 : la proposition se tait, tests/conseils-209.test.mjs dit pourquoi ; ses conditions sont celles de la marque que montre [Cœur] armé. Formes d'avant : la scène
// proposait [Cœur] ; et un cœur en marche, ou dont l'ordre venait de partir, ne se proposait pas)
test('209 : Cœur ne se propose plus ; armé, il marque où manger : un cœur affamé, un flocon tenu plus proche ; jamais si le déplacement est impossible ou inutile', () => {
  const marque = b => { assert.equal(propose(b), null); return conseilCoeur(b.vue); };
  const c = marque(scene.coeur()); assert.ok(c !== null && c.coeur === 0 && c.x >= 73 && c.x <= 76, JSON.stringify(c));
  assert.equal(marque(scene.coeur({}, { faim: 2 })), null, 'moins de trois pouls de faim : il n\'est pas affamé');
  assert.equal(marque(scene.coeur({ gisements: [flocon(54, 52)] })), null, 'il est déjà au flocon');
  for (const x of [57, 58, 59]) assert.equal(marque(scene.coeur({ gisements: [flocon(x, 52)] })), null, `le flocon est à ${x - 52} cellules : l'approcher ne sert plus`);
  assert.equal(marque(scene.coeur({ gisements: [flocon(76, 52, { reste: 0 })] })), null, 'le flocon est vide');
  assert.equal(marque(scene.coeur({ corps: [...goutte(52, 52), ...segment(64, 52, 76, 52)] })), null, 'le bras est coupé : le cœur n\'y va pas');
  assert.equal(marque(scene.coeur({}, { cible: [60, 52] })), null, 'il marche déjà');
});

// (décision 209, lot T2b-6 ; forme d'avant : « 161 h, D'abord : deux Appels, le corps ne sert que l'un », et la scène proposait [D'abord] ; tests/conseils-209.test.mjs dit pourquoi)
test('209 : D\'abord ne se propose plus, ni sur la scène qui le proposait, ni avec lui seul ouvert', () => {
  assert.equal(propose(scene.dabord()), null, 'un Appel que rien ne sert trois secondes est servi peu après');
  assert.equal(proposer(scene.dabord().vue, {}, { notions: ['priorite'] }), null);
});

test('168 e, Mordre : après [Appel jusqu\'ici], le corps touche Azur près de l\'endroit demandé ; rien sans cette demande', () => {
  const b = scene.mordre(), p = proposer(b.vue, { jusquici: DEMANDE }, { notions: TOUT });
  assert.deepEqual([p?.id, p?.ordre, p?.bouton], ['mordre', null, 'mordre']);
  assert.equal(propose(b), null, 'personne ne l\'a demandé');
  assert.equal(propose(scene.mordre(53), { jusquici: DEMANDE }), null, 'le corps n\'y est pas');
  const deux = scene.mordre(56, segment(72, 57, 84, 57).concat(segment(30, 80, 40, 80)));
  assert.equal(propose(deux, { jusquici: DEMANDE }), 'mordre'); assert.equal(propose(deux, { jusquici: { ...DEMANDE, x: 35, y: 80 } }), null, 'il la touche, mais ailleurs : la Morsure demandée ne mordrait pas');
});

// ---------------------------------------------------------------- la mémoire d'une partie
/** Joue `n` lectures de cinq tics sur la scène `b`, une demi-seconde d'affichage chacune : rend l'identifiant montré après chacune. */
const REPOS = Object.freeze({ arme: null, lame: false, ruban: null, question: null, fantome: null, feuille: null, loupe: null, lecture: null, pioche: null, pause: false });
function jouer(P, b, n, { etat = REPOS, monde = {}, ctx = {}, h }) {
  const vus = [];
  for (let k = 0; k < n; k++) { b.trame(monde, null, 5); h.t += 0.5; P.avancer(h.t, { etat, ...ctx }); P.trame(b.vue, h.t, { etat, ...ctx }); vus.push(P.proposition()?.id ?? null); }
  return vus;
}

test('161 h : une ligne paraît à sa seconde lecture, bat 6 s, puis ne revient jamais pour la même cause, au même lieu', () => {
  assert.equal(DUREE_PROPOSITION, 6);
  const P = creerPropositions({ notions: TOUT }), b = scene.une(), h = { t: 0 };
  const vus = jouer(P, b, 40, { h });
  assert.equal(vus[0], null, 'une cause d\'une seule trame ne parle pas'); assert.equal(vus[1], 'route');
  assert.equal(vus.filter(x => x === 'route').length, 12, '6 s, à deux lectures par seconde'); assert.equal(vus.indexOf(null, 1), 13); assert.ok(vus.slice(13).every(x => x === null), 'jamais deux fois');
  // la cause s'en va, puis revient ailleurs : toujours rien
  jouer(P, b, 4, { h, monde: SANS }); assert.ok(jouer(P, b, 6, { h, monde: AVEC }).every(x => x === null));
  // la mémoire du lieu se garde : une partie reprise ne la redit pas ; un masque neuf la dit
  assert.ok(P.vues() > 0); assert.ok(jouer(creerPropositions({ notions: TOUT, vues: P.vues() }), b, 6, { h }).every(x => x === null)); assert.equal(jouer(creerPropositions({ notions: TOUT }), b, 2, { h })[1], 'route');
});

test('161 h : la cause partie, la proposition s\'en va ; la croix la ferme ; l\'ordre qu\'elle propose, armé, la ferme', () => {
  const h = { t: 0 };
  let P = creerPropositions({ notions: TOUT }), b = scene.une();
  assert.equal(jouer(P, b, 8, { h }).at(-1), 'route'); assert.deepEqual(jouer(P, b, 3, { h, monde: SANS }), ['route', null, null], 'une trame sans elle ne suffit pas');
  // la cause partie aussitôt : elle reste LECTURE_MIN secondes, le temps de la lire
  P = creerPropositions({ notions: TOUT }); b = scene.une(); jouer(P, b, 2, { h }); assert.equal(jouer(P, b, 12, { h, monde: SANS }).filter(Boolean).length + 1, 2 * LECTURE_MIN);
  P = creerPropositions({ notions: TOUT }); b = scene.une(); jouer(P, b, 2, { h }); P.fermer(); assert.equal(P.proposition(), null); assert.ok(jouer(P, b, 5, { h }).every(x => x === null));
  P = creerPropositions({ notions: TOUT }); b = scene.une(); jouer(P, b, 2, { h }); jouer(P, b, 1, { h, etat: { ...REPOS, arme: 'route' } }); assert.ok(jouer(P, b, 5, { h }).every(x => x === null), 'armée puis désarmée : le joueur sait');
});

test('161 h : jamais pendant une visée, ni sous une carte ; son temps attend, et la pause aussi', () => {
  const muets = { arme: { arme: 'dabord' }, lame: { lame: true }, ruban: { ruban: {} }, question: { question: {} }, apercu: { fantome: {} }, feuille: { feuille: { genre: 'bilan' } }, pioche: { pioche: {} }, loupe: { loupe: {} } };
  for (const [nom, o] of Object.entries(muets)) {
    const P = creerPropositions({ notions: TOUT }), b = scene.une(), h = { t: 0 };
    assert.ok(jouer(P, b, 20, { h, etat: { ...REPOS, ...o } }).every(x => x === null), `${nom} : muette`);
    assert.equal(jouer(P, b, 13, { h }).filter(x => x === 'route').length, 12, `${nom} : ses 6 s restent entières`);
  }
  const P = creerPropositions({ notions: TOUT }), b = scene.une(), h = { t: 0 };
  assert.ok(jouer(P, b, 20, { h, ctx: { carte: true } }).every(x => x === null), 'une carte pleine (la merci, la fin)');
  // au milieu de ses 6 s : la visée la suspend, elle reprend où elle en était ; en pause elle reste, et ne s'use pas
  assert.equal(jouer(P, b, 4, { h }).at(-1), 'route'); assert.equal(jouer(P, b, 8, { h, etat: { ...REPOS, arme: 'dabord' } }).filter(Boolean).length, 0);
  assert.ok(jouer(P, b, 30, { h, etat: { ...REPOS, pause: true } }).every(x => x === 'route')); assert.equal(jouer(P, b, 20, { h }).filter(Boolean).length + 4, 12);
});

test('161 h : jamais deux à la fois ; de deux causes, celle qui coupe passe devant, l\'autre vient après', () => {
  const P = creerPropositions({ notions: TOUT }), h = { t: 0 }, b = bancBras({ monde: { ...scalpel(COUPE), epingles: [appelEn(56, 45, { t0: -1000, type: TYPES_EPINGLE.tenir })] } });
  // (décision 209, lot T2b-6 : la seconde est [Lever], [D'abord] et le Cœur se taisent. Formes d'avant : ['relier', 'dabord'], puis ['relier', 'coeur'])
  const vus = jouer(P, b, 40, { h }); assert.deepEqual([...new Set(vus.filter(Boolean))], ['relier', 'lever']);
  assert.equal(vus.filter(x => x === 'relier').length, 12); assert.equal(vus.filter(x => x === 'lever').length, 12);
});

test('168 e : [Mordre] vit tant que le contact dure et s\'efface avec lui ; une fois par [Appel jusqu\'ici]', () => {
  const P = creerPropositions({ notions: TOUT }), b = scene.mordre(), h = { t: 0 }, etat = { ...REPOS, jusquici: DEMANDE };
  const vus = jouer(P, b, 30, { h, etat }); assert.ok(vus.every(x => x === 'mordre'), 'dès la première lecture, et plus de 6 s'); assert.equal(P.proposition().bouton, 'mordre');
  assert.equal(jouer(P, b, 1, { h, etat, monde: { corps: goutte(52, 52) } })[0], null, 'le contact rompu');
  assert.ok(jouer(P, b, 4, { h, etat }).every(x => x === null), 'la même demande ne la redit pas');
  assert.equal(jouer(P, b, 1, { h, etat: { ...etat, jusquici: { ...DEMANDE } } })[0], 'mordre', 'une demande neuve');
  P.fermer(); assert.equal(P.proposition(), null);
});

test('161 h, 162 : au plus un message à la fois : [Mordre], puis la bulle déjà là ou la coupe annoncée par Azur, puis les cinq lignes', () => {
  const R = true, h = { t: 0 };
  // une bulle de première rencontre montrée : la proposition attend, sans s'user
  let P = creerPropositions({ notions: TOUT }), b = scene.une();
  assert.ok(jouer(P, b, 10, { h, ctx: { rencontre: R } }).every(x => x === null)); assert.equal(jouer(P, b, 13, { h }).filter(Boolean).length, 12);
  // montrée, elle finit : la bulle de rencontre vient après elle
  P = creerPropositions({ notions: TOUT }); b = scene.une(); jouer(P, b, 3, { h }); assert.equal(jouer(P, b, 3, { h, ctx: { rencontre: R } }).at(-1), 'route');
  // la coupe annoncée par Azur (champ 24) la suspend, montrée ou non
  const coupe = { j2: { ...codeAzur(60, 13), intentionsAutres: [[2, GENRES_INTENTION.coupeEtrangere, 66, 52, 0, 100000]] } };
  assert.equal(jouer(P, b, 3, { h, monde: coupe }).at(-1), null); assert.equal(jouer(P, b, 2, { h }).at(-1), 'route');
  // la réponse à l'ordre du joueur passe devant tout
  const m = scene.mordre(), Q = creerPropositions({ notions: TOUT });
  assert.equal(jouer(Q, m, 1, { h, etat: { ...REPOS, jusquici: DEMANDE }, ctx: { rencontre: R }, monde: coupe })[0], 'mordre');
  // la page (que la suite n'ouvre pas) : la proposition, sinon la bulle de rencontre, dont le temps attend ; la ligne du carnet se tait
  const src = readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8');
  // (T2b-4, décision 206 b, 5) la première fois d'un signe vient après elles ; forme d'avant : « … ?? rencontres.bulle() : null » ; (215 d, T2b-9) l'une et l'autre cèdent à la ligne d'une coupe annoncée (ligne-bas.js), forme d'avant : « … ?? rencontres.bulle() ?? premieres.bulle() : null »
  // (refondu à T3-3, décision 242 c : la phrase du calme passe après toutes ; forme d'avant : sans « ?? calme.bulle() »)
  assert.match(src, /bulleVue = rencontres && !vise \? propositions\.proposition\(\) \?\? bulleQuiReste\(carnet, rencontres\.bulle\(\) \?\? premieres\.bulle\(\)\) \?\? calme\.bulle\(\) : null/);
  // (refondu, décisions 206 d et 208 b 4 ; forme d'avant : « ligne = propose || redite(bulleVue, dite) ? null : dite ») : sous toute bulle, et elle attend (ligne-bas.js)
  // (T3-1, décision 230 h) à l'acte II elle attend aussi sous une feuille ; forme d'avant : « ligneDuBas(carnet, bulleVue, temps), ligne = … »
  assert.match(src, /dite = ligneDuBas\(carnet, bulleVue, temps, acteII && [^\n]*\), ligne = vise \? null : dite/);
  // (215 d, T2b-9) elle attend aussi sous la ligne d'une coupe annoncée ; forme d'avant : « … || propositions.proposition() !== null) » ; (T2b-12, décision 226 b) et la fermeture d'une feuille dont elle couvrirait le trait ; forme d'avant : « … || cede(rencontres.bulle())) »
  assert.match(src, /rencontres\.avancer\(temps, e\.pause \|\| ordreEnCours\(e\) \|\| propositions\.proposition\(\) !== null \|\| cede\(rencontres\.bulle\(\)\) \|\| bulleCede\.cede\(\)\)/);
});

// ---------------------------------------------------------------- à l'écran : la case, la bulle, son bouton
test('161 h, 168 e : à l\'écran, la bulle porte sa phrase sans titre et son bouton [Mordre], la case proposée bat, elle seule', () => {
  const faits = [], document = creerDocument(), b = scene.mordre(), notions = TOUT, barre = casesBarre(notions);
  const controle = { bouton: (...a) => { faits.push(a); return true; }, etat: () => b.etat() }, hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle });
  hud.disposer(1400, 966, { u1: true, barre });
  const d = ecran.disposer(1400, 966, { u1: true, barre }), camera = creerCamera({ largeur: 104, hauteur: 104, j2: true }); redimensionner(camera, 1400, 966, d.marges); poserBoite(camera, { cx: 52, cy: 52, rayon: 50 });
  const dessiner = proposition => { const m = modeleHud({ vue: b.vue, etat: b.etat(), camera, disposition: d, notions, bulle: proposition }); hud.image(m); ecran.image(m, b.vue, camera, b.etat(), {}); return m; };
  const P = creerPropositions({ notions }), h = { t: 0 }, etat = { ...REPOS, jusquici: DEMANDE }; jouer(P, b, 1, { h, etat });
  dessiner(P.proposition());
  const bulle = role(document.body, 'bulle'), mordre = role(document.body, 'bulle-action');
  assert.ok(visible(bulle)); assert.ok(!visible(role(document.body, 'bulle-titre')), 'pas de titre'); assert.equal(nue(role(document.body, 'bulle-texte').textContent), 'Ton corps la touche : mords maintenant');
  const T0 = role(document.body, 'bulle-texte'); assert.deepEqual([T0.getAttribute('role'), T0.getAttribute('aria-live')], ['status', 'polite'], 'dite à qui ne voit pas la case battre (WCAG 4.1.3)');
  assert.ok(visible(mordre)); assert.equal(mordre.textContent, 'Mordre'); mordre.declencher('click'); assert.deepEqual(faits.at(-1), ['mordre']);
  // une ligne qui a sa case : la case bat, sans bouton
  const t = scene.une(), T = creerPropositions({ notions }); jouer(T, t, 2, { h }); dessiner(T.proposition());
  assert.ok(!visible(mordre)); assert.equal(role(document.body, 'ordre-route').getAttribute('data-propose'), '1');
  for (const c of CASES) if (c.nom !== 'route') assert.notEqual(role(document.body, c.nom === 'lame' ? 'lame' : `ordre-${c.nom}`)?.getAttribute('data-propose'), '1', c.nom);
  dessiner(null); assert.equal(role(document.body, 'ordre-route').getAttribute('data-propose'), '0');
  assert.match(STYLE, /\.ordre\[data-propose="1"\]/); assert.match(STYLE, /@media \(prefers-reduced-motion: reduce\)[^}]*\.ordre\[data-propose="1"\]/s);
});

// (vraie page, Le détour en 390 × 844 : la proposition comptait, faisait taire le carnet six secondes, et ne se voyait nulle part)
test('161 h, 168 e : au portrait aussi, la bulle est là, hors des panneaux et des boutons, et la case bat ; une bulle de première rencontre aussi', () => {
  const notions = TOUT, barre = casesBarre(notions), coupe = (a, b) => a.x < b.x + b.l - 0.5 && b.x < a.x + a.l - 0.5 && a.y < b.y + b.h - 0.5 && b.y < a.y + a.h - 0.5;
  for (const [L, H] of [[390, 844], [369, 905]]) for (const [nom, b, etat, ordreDit] of [['relier', scene.relier(), {}, 'relier'], ['route', scene.route(), {}, 'route'], ['mordre', scene.mordre(), { jusquici: DEMANDE }, null]]) {
    const faits = [], document = creerDocument(), controle = { bouton: (...a) => { faits.push(a); return true; }, etat: () => b.etat() }, hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle });
    hud.disposer(L, H, { u1: true, barre });
    const d = ecran.disposer(L, H, { u1: true, barre }), camera = creerCamera({ largeur: 104, hauteur: 104, j2: true }); redimensionner(camera, L, H, d.marges); poserBoite(camera, { cx: 52, cy: 52, rayon: 50 });
    const dessiner = bulle => { const m = modeleHud({ vue: b.vue, etat: b.etat(), camera, disposition: d, notions, bulle }); hud.image(m); ecran.image(m, b.vue, camera, b.etat(), {}); return m; };
    const p = proposer(b.vue, etat, { notions }); assert.equal(p?.id, nom, `${L} : la scène`);
    const m = dessiner({ ...p, titre: '', partante: false, ancre: { genre: 'monde', x: p.x, y: p.y, place: null } });
    assert.ok(m.bulle !== null && visible(role(document.body, 'bulle')), `${L}, ${nom} : la bulle est là`);
    assert.ok(m.bulle.x >= 0 && m.bulle.y >= 0 && m.bulle.x + m.bulle.l <= L && m.bulle.y + m.bulle.h <= H, `${L}, ${nom} : dans l'écran`);
    for (const q of ['addition', 'tresor', 'alterne', 'objectif', 'menace', 'lentille', 'pouls', 'moins', 'plus', 'pause', 'vitesse', 'temps', 'barre', 'carnetPage']) if (d.places[q]) assert.ok(!coupe(m.bulle, d.places[q]), `${L}, ${nom} : la bulle coupe ${q}`);
    // (vraie page, Le détour : au disque, elle cachait « Objectif · flocon riche », que la toile ne dit pas au portrait) sa place : sous les boutons, au-dessus de la barre
    assert.ok(m.bulle.y >= d.places.moins.y + d.places.moins.h && m.bulle.y + m.bulle.h <= d.places.barre.y, `${L}, ${nom} : sous les boutons, au-dessus de la barre : ${m.bulle.y}`);
    // (refondu, décisions 206 d et 208 b 4 ; formes d'avant : son trait, de son haut à la chose, puis du haut du bouton qu'il traversait, 190 h) elle sait où est la chose, que quatre coins entourent
    { const q = versEcran(camera, p.x + 0.5, p.y + 0.5); assert.deepEqual([Math.round(m.bulle.vise.x), Math.round(m.bulle.vise.y)], [Math.round(q.x), Math.round(q.y)], `${L}, ${nom} : la chose désignée`); }
    if (ordreDit) assert.equal(role(document.body, `ordre-${ordreDit}`).getAttribute('data-propose'), '1', `${L}, ${nom} : la case bat`);
    else { const a = role(document.body, 'bulle-action'); assert.ok(visible(a)); a.declencher('click'); assert.deepEqual(faits.at(-1), ['mordre']); }
    // (refondu, décision 186 f ; forme d'avant : « .bulle, null, première rencontre, comme avant ») elle s'y montre : le détail à tests/petites-186.test.mjs
    assert.notEqual(dessiner({ id: 'repu', titre: 'Cœur repu', texte: 'Ton cœur est repu.', partante: false, ancre: { genre: 'monde', x: 52, y: 52, place: null } }).bulle, null, `${L} : première rencontre`);
  }
  // (refondu, décision 186 f ; forme d'avant : « d?.u1 === true && rencontres.montree() », au portrait elle n'attendait pas derrière une bulle que personne ne voyait)
  assert.match(readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8'), /contexte\.rencontre = rencontres !== null && rencontres\.montree\(\)/);
});

// (barre pleine, Premier contact : de 823 × 707 à 369 × 905, la bulle gardait sa place d'avant, à 480 px d'un écran qui en a 369)
test('161 h : la fenêtre change de taille, téléphone tourné : la bulle reprend une place à l\'écran, pas celle d\'avant', () => {
  const notions = TOUT, barre = casesBarre(notions), t = scene.une(), p = proposer(t.vue, {}, { notions }), bulle = { ...p, titre: '', partante: false, ancre: { genre: 'monde', x: p.x, y: p.y, place: null } };
  const poser = (L, H, sortie) => {
    const d = disposition(L, H, { j2: true, u1: true, barre }), camera = creerCamera({ largeur: 104, hauteur: 104, j2: true }); redimensionner(camera, L, H, d.marges); poserBoite(camera, { cx: 52, cy: 52, rayon: 50 });
    const b = modeleHud({ vue: t.vue, etat: t.etat(), camera, disposition: d, notions, bulle }, sortie).bulle; assert.ok(b !== null, `${L} × ${H}`); return { x: b.x, y: b.y, l: b.l, h: b.h };
  };
  const TAILLES = [[1400, 966], [1400, 880], [823, 707], [707, 823], [369, 905], [905, 369], [390, 844], [390, 700], [844, 390]]; let changees = 0;
  for (const [La, Ha] of TAILLES) for (const [L, H] of TAILLES) {
    const page = {}, neuve = poser(L, H), avant = poser(La, Ha, page), b = poser(L, H, page); if (avant.x !== b.x || avant.y !== b.y) changees++;
    assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.l <= L && b.y + b.h <= H, `${La} × ${Ha} puis ${L} × ${H} : ${JSON.stringify(b)}`);
    assert.deepEqual(b, neuve, `${La} × ${Ha} puis ${L} × ${H} : la place d'un écran neuf`);
    assert.deepEqual(poser(L, H, page), b, 'la taille n\'a pas changé : elle ne bouge plus');
  }
  assert.ok(changees > 20, `des places qui changent d'une taille à l'autre : ${changees}`);
});

test('168 e : le contrôle : [Appel jusqu\'ici] garde la demande, [Mordre] envoie la Morsure à la cellule touchée ; une Morsure partie l\'oublie', () => {
  const LOIN = { ...monde(53), jetons: { libres: 2 } }, b = banc({ monde: LOIN });
  assert.equal(b.etat().jusquici, null);
  b.glisser([60, 52], [72, 57]); assert.ok(b.etat().fantome, 'son aperçu'); assert.equal(b.etat().fantome.type, 'mordre');
  assert.ok(b.ctl.bouton('appelJusquici')); assert.deepEqual(b.etat().jusquici, { cible: 2, x: 72, y: 57 });
  assert.equal(b.ctl.bouton('mordre'), false, 'le corps n\'y est pas : le bouton ne vaut rien');
  b.trame({ ...monde(56), jetons: { libres: 1 } }); b.soumis.length = 0;
  assert.ok(b.ctl.bouton('mordre')); assert.deepEqual(b.soumis, [{ type: 'mordre', cible: 2, x: 72, y: 57 }]); assert.equal(b.etat().jusquici, null, 'servie');
  // sans Appel libre, la question « Remplacer quelle épingle ? », comme pour toute Morsure
  const c = banc({ monde: LOIN }); c.glisser([60, 52], [72, 57]); c.ctl.bouton('appelJusquici'); c.trame({ ...monde(56), jetons: { libres: 0 }, epingles: [appelEn(60, 40), appelEn(40, 60, { numero: 9 })] }); c.soumis.length = 0;
  assert.ok(c.ctl.bouton('mordre')); assert.deepEqual(c.soumis, []); assert.equal(c.etat().question?.type, 'mordre');
});
const monde = y => ({ corps: [...goutte(52, 52), ...segment(55, 52, 72, 52), ...segment(72, 53, 72, y)], etrangers: segment(72, 57, 84, 57).map(([x, v]) => [x, v, 2]), epingles: [], structures: [] });

test('161 h : ce qui a été dit dans un lieu se garde avec la sauvegarde, lieu par lieu, et s\'efface avec elle', () => {
  const cles = new Map(), memoire = { getItem: k => cles.get(k) ?? null, setItem: (k, v) => cles.set(k, v), removeItem: k => cles.delete(k) };
  const E = () => creerEnregistrement({ memoire, nom: 'acte1' });
  assert.equal(E().propositions('detour'), 0); E().noterPropositions('detour', 10); E().noterPropositions('contact', 4);
  assert.deepEqual([E().propositions('detour'), E().propositions('contact'), E().propositions('lampe')], [10, 4, 0]);
  E().noterPropositions('detour', -1); assert.equal(E().propositions('detour'), 10); memoire.setItem([...cles.keys()][0], '{'); assert.equal(E().propositions('detour'), 0, 'illisible : rien n\'est dit');
  E().noterPropositions('detour', 2); E().effacer(); assert.deepEqual([...cles.keys()], []);
});
