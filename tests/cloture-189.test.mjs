// Tâche S1-2d (décision 189 a du cahier du J3, § 0.71) : quatre phrases fausses qui partent avant la mise en ligne de T2a.
// - l'aide du [Cœur] disait « gratuit s'il a faim » partout ; à La lampe, un cœur ne marche jamais de lui-même et chacun de ses pas se payait (jusqu'à 191 a) ;
// - hors de portée, une Morsure disait « Trop loin pour mordre » avant que l'aperçu ait calculé, puis « Ton corps y arrive : elle mordra d'ici 15 s » ; et la
//   question « Remplacer quelle épingle ? », qui vient avant tout aperçu, le disait sans jamais le savoir ;
// - le cap d'une avancée (textes des structures) se disait « nord-est » ; l'écran dit « vers le haut à droite » depuis la décision 186 e.
// Vue sur la page à la clôture (189 d), une cinquième : à La lampe, la Menace disait « Le laborantin t'observe : 8 » du début à la fin, les points du départ, et
// « au-delà de 6, il agit », alors qu'il agit à 6.
// Et le coût (189 e) : la portée de la Lame, écrite dans la trame à chaque tic (champ 53, décision 172 c), lançait une recherche par case autour du corps ; elle
// prenait le tiers d'un tic en mêlée (tools/sondes/cout-melee.mjs). Elle se lit maintenant sur les voisines, avec les mêmes octets.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-s2f.mjs, série Q.
// (208 b, 5, 26/12) une durée se dit en secondes, « en moins de 6 s », « dans 6 s » ; forme d'avant : « dans 1 pouls », « dans 0:05 »
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { avancerPartie, creerPartie, mondeDe, prendreTrame } from '../src/jeu/partie.js';
import { pasGratuit } from '../src/logique/coeur.js';
import { COUPE, porteeLame } from '../src/logique/coupe.js';
import { vigilance } from '../src/logique/observateur.js';
import { COMMANDES } from '../src/logique/commandes.js';
import { casesBarre } from '../src/interface/ordres.js';
import { aideOrdre } from '../src/interface/textes/ordres.js';
import { creerHud, disposition, marqueurMenace, modeleHud, questionDe } from '../src/interface/hud.js';
import { creerEcranJ2 } from '../src/interface/ecran-j2.js';
import { decrire } from '../src/interface/textes/structures.js';
import { direction } from '../src/interface/textes/ressenti.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { CAPS } from '../src/logique/structures/index.js';
import { lireLieu } from './aides/s1.mjs';
import { creerDocument, role } from './aides/dom.mjs';
import { banc, TOUT } from './aides/ordres-s2c1.mjs';
import { vueDe, doigt, NOTIONS } from './aides/viser-163.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';
import { porteeLameDe } from './aides/portee-lame.mjs';

const net = t => t.replaceAll('\u00a0', ' '), conforme = t => { const m = relever(net(t)); assert.deepEqual(m, [], decrireManques(t, m)); };

// ---------------------------------------------------------------- le prix d'un pas, lieu par lieu

const PAYE = 'Cœur : touche où l\'envoyer, même plus loin que ton corps · 2 S par pas', GRATUIT = `${PAYE}, gratuit s'il a faim`;   // (décision 230 a, lot T3-1) forme d'avant : « touche une cellule éclairée de ton corps »
/** La règle : au lieu `L`, le pas ordonné d'un cœur qui a faim est-il gratuit ? */
function gratuitAffame(L) {
  const m = mondeDe(creerPartie(L, { graine: 1 })), org = m.organismes[1], H = org.etat.coeurs[0];
  H.faim = 9; while (m.tic % (org.P.periodePouls | 0) === (org.P.periodePouls | 0) - 1) m.tic++;
  return pasGratuit(m, org, H);
}
/** La ligne d'aide que l'écran écrit, [Cœur] armé. (Refondu, 191 a : forme d'avant, `aideEcrite(L)`, l'écran recevant la donnée `coeurFixe` du lieu) */
function aideEcrite() {
  const document = creerDocument(), controle = { bouton: () => true, etat: () => ({}) }, hud = creerHud({ document, racine: document.body, controle });
  const ecran = creerEcranJ2({ document, hud: hud.racine, controle }), d = { j2: true, u1: true, barre: casesBarre(TOUT) }, b = banc();
  hud.disposer(1400, 966, d); ecran.disposer(1400, 966, d); assert.ok(b.ordre('coeur'));
  const M = modeleHud({ vue: b.vue, etat: b.etat(), camera: b.camera, disposition: disposition(1400, 966, d), notions: TOUT });
  hud.image(M); ecran.image(M, b.vue, b.camera, b.etat(), {});
  return net(role(document.body, 'aide-ordre').textContent);
}

// (refondu, décision 191 a : le pas ordonné d'un cœur affamé est gratuit partout. Formes d'avant : `gratuitAffame` faux à La lampe, où l'aide disait « 2 S par
// pas » et rien de plus, par la donnée `coeurFixe` que la page donnait à l'écran)
test('189 (a), 191 (a) : l\'aide du [Cœur] promet le pas gratuit que la règle donne, à La lampe aussi', () => {
  const dits = {};
  for (const nom of ['contact', 'lampe', 'dedale']) {
    const L = lireLieu(nom); assert.ok([...L.notions, ...(L.aides ?? [])].includes('deplacerCoeur'), `${nom} : [Cœur] y est ouvert`);
    const gratuit = gratuitAffame(L), t = aideEcrite(); dits[nom] = gratuit;
    assert.equal(t, gratuit ? GRATUIT : PAYE, nom); conforme(t);
  }
  assert.deepEqual(dits, { contact: true, lampe: true, dedale: true });
  assert.equal(net(aideOrdre({ arme: 'coeur', lame: false, jalons: [] }).texte), GRATUIT);
  assert.doesNotMatch(aideOrdre({ arme: 'coeur', lame: false, jalons: [] }).texte, / ·/, 'le prix ne se sépare pas de son point');
});

// ---------------------------------------------------------------- une Morsure hors de portée, avant que l'aperçu sache

// une carte de 24 × 14, le bord en pierre, les lignes données en haut (comme portee-164) ; `acte` : le champ 45 (null : le lieu ne l'a pas)
const BORD = '#'.repeat(24), LOIN = ['', '1111..2222'], PRESQUE = ['', '1111.2222'], DELIE = ['', '1111...1122222'];
const vue = (lignes, acte, libres = 1) => vueDe({
  carte: [BORD, ...Array.from({ length: 12 }, (_, k) => `#${(lignes[k] ?? '').padEnd(22, '.')}#`), BORD], revele: true, tic: 600, jetons: { libres }, coeurs: [{ x: 1, y: 2, tresor: [30, 0, 0] }],
  epingles: libres > 0 ? [] : [{ numero: 1, x: 3, y: 5, type: 2, t0: 10 }, { numero: 2, x: 5, y: 6, type: 2, t0: 20 }], j2: codeAzur(4, 4), ...(acte === null ? null : { j3: { apercuActe: acte } }),
});
const mordre = x => ({ type: 'mordre', cible: 2, x, y: 2 }), CALCUL = 'Ton corps ne la touche pas ici : portée en calcul', TROP = 'Trop loin pour mordre : ton corps ne la touche pas ici';
const [M, Y] = [COMMANDES.mordre, 150], champ = ({ code = M, S = 0, tics = 0, raison = 0 } = {}) => [code, 2, Math.round(1000 * S), 0, 0, tics, 0, raison];
const lire = (v, x, taille = [1400, 966]) => modeleHud({ vue: v, etat: { ...doigt(v).toucher([5, 5]).ctl.etat(), feuille: null, fantome: mordre(x) }, camera: doigt(v).camera, disposition: disposition(...taille, { j2: true, u1: true }), notions: NOTIONS, actes: [] }).fantome;

test('189 (a) : hors de portée, tant que l\'aperçu calcule, il ne dit pas « Trop loin » : « portée en calcul » ; il sait, il dit l\'un ou l\'autre', () => {
  for (const taille of [[1400, 966], [823, 707], [390, 844]]) {
    // rien de publié encore, le champ d'un autre acte, et le début de son calcul
    for (const c of [champ({ code: 0 }), champ({ code: COMMANDES.couper, S: 3, tics: Y }), champ(), champ({ S: 2 })]) assert.equal(net(lire(vue(LOIN, c), 7, taille).texte), CALCUL, JSON.stringify(c));
    assert.equal(net(lire(vue(LOIN, champ({ S: 0.299, tics: Y })), 7, taille).texte), TROP, 'il sait : elle ne prendra rien');
    assert.equal(net(lire(vue(LOIN, champ({ S: 0.3, tics: Y })), 7, taille).texte), 'Ton corps y arrive : elle mordra d\'ici 15 s');
  }
  assert.equal(net(lire(vue(LOIN, champ({ raison: 5 })), 7).texte), TROP, 'refusée : rien ne se calcule');
  // ce qu'on voit sans rien calculer reste dit : une cellule manque, le bout est délié
  // (T2b-16, décision 244) Formes d'avant : « Ce bout est délié. »
  assert.equal(net(lire(vue(PRESQUE, champ()), 6).texte), 'Presque : il manque une cellule pour la mordre'); assert.equal(net(lire(vue(DELIE, champ()), 10).texte), 'Ce bout est coupé de ton cœur. Recouds-le d\'abord.');
  // les boutons ne changent pas
  const sans = o => Object.entries(o).filter(([k]) => k !== 'texte'); assert.deepEqual(sans(lire(vue(LOIN, champ()), 7)), sans(lire(vue(LOIN, champ({ tics: Y })), 7)));
  conforme(CALCUL);
});

test('189 (a) : la question « Remplacer quelle épingle ? » vient avant tout aperçu : elle dit que ton corps ne la touche pas ici, jamais « Trop loin »', () => {
  const dite = (lignes, x) => net(questionDe(vue(lignes, champ({ code: 0 }), 0), mordre(x), undefined).annonce);
  assert.equal(dite(LOIN, 7), 'Ton corps ne la touche pas ici · Un Appel se libère en 6 s'); conforme('Ton corps ne la touche pas ici');
  assert.equal(dite(PRESQUE, 6), 'Presque : il manque une cellule pour la mordre · Un Appel se libère en 6 s');
  assert.equal(dite(DELIE, 10), 'Ce bout est coupé de ton cœur. Recouds-le d\'abord. · Un Appel se libère en 6 s');
});

// ---------------------------------------------------------------- les directions, comme partout ailleurs

test('189 (a), 186 (e) : le cap d\'une avancée se dit « vers le haut à droite », avec les mots de toutes les directions ; aucun point cardinal dans les textes', () => {
  const pas = { N: [0, -1], S: [0, 1], E: [1, 0], O: [-1, 0] }, vus = CAPS.filter(c => c !== '');
  assert.equal(vus.length, 8);
  for (const cap of vus) {
    const [dx, dy] = [...cap].reduce(([x, y], c) => [x + pas[c][0], y + pas[c][1]], [0, 0]), t = decrire('avancee', 'avancee', { taille: 7, rythme: 1.25, cap });
    assert.equal(t, `7 cellules jeunes, 1,3 par seconde, vers ${direction(dx, dy)}`, cap); conforme(t);
  }
  assert.equal(decrire('avancee', 'avancee', { taille: 7, rythme: 1.25, cap: '' }), '7 cellules jeunes, 1,3 par seconde');
  // les textes, sans leurs commentaires : plus un seul point cardinal
  const dossier = new URL('../src/interface/textes/', import.meta.url);
  for (const f of readdirSync(dossier)) {
    const code = readFileSync(new URL(f, dossier), 'utf8').replace(/\/\*[^]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/;\s*\/\/.*$/gm, ';');
    assert.doesNotMatch(code, /(?<![\p{L}-])(nord|sud|ouest)(?!\p{L})|(vers|de|à) l\\?['’]est(?!\p{L})/iu, f);
  }
});

test('189 (d) : à La lampe, la Menace dit les points que le laborantin compte, et son seuil est celui de la règle : à 5 il n\'agit pas, à 6 il agit', () => {
  // `plus` : des points de plus à son relevé de 3:00 (observateur.js, vigilance) ; graine 1, sans aucun ordre : 5 points sans eux
  const partie = plus => {
    const P = creerPartie(lireLieu('lampe'), { graine: 1 }), m = mondeDe(P), O = m.etatJ2.observateur, lire = () => marqueurMenace(creerLecteur().lire(prendreTrame(P).buffer));
    avancerPartie(P, 1); const debut = lire(); avancerPartie(P, 1700); vigilance(m, plus); avancerPartie(P, 100);
    return { debut, M: lire(), points: O.points };
  };
  const cinq = partie(0), six = partie(1);
  assert.deepEqual([cinq.points, six.points], [5, 6]);
  assert.equal(net(cinq.debut.texte), 'Le laborantin t\'observe : 8 (dès 6, il agit).');
  assert.equal(net(cinq.M.texte), 'Le laborantin t\'observe : 5 (dès 6, il agit).', 'sous le seuil : rien ne vient'); assert.equal(net(cinq.M.court), 'Vu : 5, agit dès 6');
  assert.equal(six.M.genre, 'lampe', 'au seuil : sa lampe est annoncée'); conforme(cinq.M.texte); conforme(cinq.M.court);
});

// ---------------------------------------------------------------- le coût d'un tic

test('189 (e) : la portée de la Lame ne lance aucune recherche ; à Premier contact, tous les cent tics d\'une partie, elle écrit les octets du second calcul', () => {
  const P = creerPartie(lireLieu('contact'), { graine: 3 }), m = mondeDe(P), T = m.travail, dist = T.bDist, Z = new Uint8Array(m.N); let lues = 0, cases = 0;
  assert.equal(COUPE.acceptation, 10, 'deux cellules : la lecture des voisines vaut pour cette portée, et elle seule');
  Object.defineProperty(T, 'bDist', { configurable: true, get: () => { lues++; return dist; } });
  for (let k = 0; k < 12; k++) {
    avancerPartie(P, 100); lues = 0; porteeLame(m, m.organismes[1], Z);
    const seconde = porteeLameDe({ W: m.L, H: m.H, proprio: m.proprio.map((p, i) => (m.mur[i] ? 255 : p)), territoire: i => m.territoire[i], seul: m.etatJ2.lieu.pousseChoisie === 1 });
    assert.equal(lues, 0, `tic ${m.tic} : ${lues} lectures des tables de la recherche`); assert.deepEqual([...Z], [...seconde], `tic ${m.tic}`); cases += Z.reduce((n, b) => n + (b !== 0 ? 1 : 0), 0);
  }
  assert.ok(cases > 1000, `${cases} cases à portée`);
});
