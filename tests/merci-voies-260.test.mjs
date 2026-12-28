// Décision 260 (d) du cahier du J3 (lot T2b-23), « la merci tient parole » : l'Objectif de Premier contact dit l'état des deux voies, affamer et presser, sans une ligne de plus.
// Le joueur neuf b n'a appris qu'à 4:29 qu'on pouvait presser son cœur, en le touchant. Forme d'avant, à la seconde place : « ou tue toutes ses cellules (reste 47, dont 12 visibles) », ce qu'un cœur
// qui se rend (traiter.js, seRend) ne laisse plus arriver, ou « Elle a de quoi manger jusqu'à 0:00. », qui passe à la voie qu'elle ferme.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t2b23.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/interface/lecteur-trame.js';
import { creerCamera, redimensionner, poserBoite } from '../src/interface/camera.js';
import { disposition, modeleHud } from '../src/interface/hud.js';
import { creerPression } from '../src/interface/pression.js';
import { creerSuiviAzur, suivreAzur } from '../src/interface/vue-ecran.js';
import * as A1 from '../src/interface/textes/acte1.js';
import { REGLAGE_CONTACT } from '../src/logique/contact.js';
import { trameEveil, goutte, segment } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';

const AZUR = 2, W = 104, net = t => (t === null ? t : t.replaceAll('\u00a0', ' ')), conforme = t => { const m = relever(t); assert.deepEqual(m, [], decrireManques(t, m)); };
const ELLE = segment(72, 52, 84, 52), COEUR = 52 * W + 72, A = 0b0010, B = 0b0100, TAILLES = [[1400, 966], [823, 707], [390, 664]];
/** Son cœur en (72, 52) : `flocons` le nourrissent ; `presse` : tes cellules contre lui, leur force, sa tenue ; `tient` : ses pas avant de tomber. */
function lire({ tic = 1301, compte = 0, flocons = A | B, reste = 800, vu = true, presse = null, siege = flocons === 0 ? F.VO_ASSIEGEE : 0, tient = null, m = 0.6 } = {}) {
  const bras = [...goutte(52, 52), ...segment(55, 52, presse === null ? 62 : 71, 52)];
  const l = F.creerLecteur().lire(trameEveil({ corps: bras, etrangers: ELLE.map(([x, y]) => [x, y, AZUR]), epingles: [], jetons: { libres: 2 }, tic, objectif: { id: F.OBJECTIFS.rivale, fin: 6000 },
    j2: { ...codeAzur(bras.length, ELLE.length), voies: [compte, 6, 47, siege], contact: (x, y) => (y * W + x === COEUR && tient !== null ? Math.ceil(tient / 6) : F.CONTACT_SANS_PERTE) },
    s1: { vivres: [vu ? 72 : -1, vu ? 52 : -1, flocons === 0 ? 0 : reste, flocons, 0, 0], ...(presse === null ? {} : { presse: [72, 52, ...presse, presse[1] > presse[2] ? 1 : 0] }) } }));
  l.revele.fill(1); l.contactIndices.fill(F.VIDE);
  if (tient !== null) { l.cellules[F.CE_LARGEUR * COEUR + F.CE_M] = m; l.contactIndices[0] = COEUR; l.contactForces[F.CT_TENUE] = 0.05; l.contactForces[F.CT_PRESSION] = 0.05 + (m - 0.08) / (REGLAGE_CONTACT.kC * (tient - 0.5)); }
  return l;
}
/** L'Objectif après ces trames, vues par la page dans l'ordre. */
function objectif(trames, [L, H] = TAILLES[0]) {
  const s = creerSuiviAzur(), p = creerPression(); let v = null; for (const t of trames) { v = lire(t); suivreAzur(v, s); p.trame(v); }
  const d = disposition(L, H, { j2: true, u1: true }), c = creerCamera({ largeur: v.W, hauteur: v.H, j2: true }); redimensionner(c, L, H, d.marges); poserBoite(c, { cx: 52, cy: 52, rayon: 50 });
  const m = modeleHud({ vue: v, etat: {}, camera: c, disposition: d, suiviAzur: s, pression: p.etat }, {}), q = m.bandeau.panneau;
  return { condition: net(q.condition), etape: net(q.etape), bref: m.objectifVif === null ? null : net(m.objectifVif.texte) };
}
const dit = (trame, condition, etape, quoi) => { const o = objectif(Array.isArray(trame) ? trame : [trame]); assert.deepEqual([o.condition, o.etape], [condition, etape], quoi); };
const PRIVE = 'Prive-la de flocons, 6 s de suite.', DEUX = `${PRIVE} Son cœur mange sur 2 flocons.`, PRESSE = 'ou presse son cœur, 6 s';

test('260 d, 3 : le panneau dit les deux voies, chacune avec son état : ce qui le nourrit, et ce qui le presse', () => {
  dit({}, DEUX, `${PRESSE} : tu ne le touches pas.`);
  dit({ presse: [2, 3, 9] }, DEUX, `${PRESSE} : ta force 3, il en faut 10.`, 'tes cellules le touchent, trop faibles : les mots de son étiquette');
  dit({ presse: [3, 40, 9] }, DEUX, `${PRESSE} : tu le presses.`, 'avant le premier pas compté');
  dit({ flocons: 0, compte: 2 }, 'Son cœur ne mange plus : 6 s de suite (2/6)', `${PRESSE} : tu ne le touches pas.`, 'affamé : l\'autre voie reste ouverte');
  assert.match(A1.etatDuCoeur(2, 6, true, 0), /: 6\u00a0s de suite/, '« 6 » ne finit pas une ligne sans son « s »');
});

test('260 d, 3 : son cœur pressé, sa ligne vient la première, avec la plus proche des deux fins ; l\'autre voie suit, son état avec elle', () => {
  const autre = 'ou prive-la de flocons : il mange sur 2.';
  dit({ compte: 2, presse: [3, 40, 9] }, 'Son cœur est pressé : 2 s sur 6', autre);
  dit({ compte: 2, presse: [3, 40, 9], tient: 1 }, 'Son cœur est pressé : il cède dans 1 s', autre, 'la partie du joueur neuf b');
  dit({ compte: 2, presse: [3, 40, 9], tient: 9 }, 'Son cœur est pressé : 2 s sur 6', autre, 'il tient plus longtemps que le compte');
  dit({ compte: 2, presse: [3, 40, 9], flocons: A }, 'Son cœur est pressé : 2 s sur 6', 'ou prive-la de flocons : un seul le nourrit.');
  dit({ compte: 3, presse: [2, 3, 9], siege: F.VO_REDESCEND }, 'Le compte redescend : 3 s sur 6', `${PRESSE} : ta force 3, il en faut 10.`, 'il redescend : ce qui manque pour le presser');
  dit({ flocons: 0, compte: 2, presse: [3, 40, 9], tient: 1 }, 'Son cœur ne mange plus : 6 s de suite (2/6)', `${PRESSE} : il cède dans 1 s.`, 'affamé et pressé');
});

test('260 d, 3 : caché, son cœur ne se presse pas, et le panneau le dit à cette voie ; l\'autre garde son état', () => {
  dit({ vu: false }, DEUX, `${PRESSE} : il est caché.`, 'forme d\'avant : « Son cœur est caché. Il mange sur 2 flocons. »');
  dit({ vu: false, flocons: 0, compte: 1 }, 'Son cœur ne mange plus : 6 s de suite (1/6)', `${PRESSE} : il est caché.`);
  dit([{ tic: 1301 }, { tic: 1401, vu: false, flocons: A }], `${PRIVE} Il ne lui reste qu'un flocon.`, `${PRESSE} : il est caché.`);
});

test('260 d, 3 : à ta merci, il n\'y a plus qu\'à choisir : ni « 6 s sur 6 », faux quand il s\'est rendu plus tôt, ni l\'autre voie', () => {
  for (const flocons of [0, A | B]) { dit({ flocons, compte: 6, presse: [3, 40, 9] }, 'Son cœur est à ta merci.', 'Choisis : dévorer ou épargner.'); assert.equal(objectif([{ flocons, compte: 6 }], TAILLES[2]).bref, 'Le cœur d\'Azur est à ta merci : choisis'); }
  for (const t of [A1.A_TA_MERCI, A1.CHOISIR_MERCI]) conforme(t);
});

const long = (flocons, vu = true) => { const l = []; for (let tic = 601; tic <= 1501; tic += 100) l.push({ tic, flocons, vu, reste: 800 - Math.floor(tic / 100) }); return l; };
test('260 d, 3 : ce qui la mène à 0:00 se dit à la voie que cela ferme, avec le compte de ses flocons ; presser reste écrit dessous', () => {
  dit(long(A | B), `${PRIVE} Elle en a 2, assez jusqu'à 0:00.`, `${PRESSE} : tu ne le touches pas.`, 'forme d\'avant : « Elle a de quoi manger jusqu\'à 0:00. », à la place de l\'autre voie');
  // (suite de 265) Il lui en restait deux : les mots qui envoient à son cœur restent, à l'identique, et la suite dit ce qu'il lui vaut. Forme d'avant : « Un seul lui suffit jusqu'à 0:00. », qui les ôtait ; un joueur qui les guette y perdait 4 parties sur 100.
  dit([{ tic: 501 }, ...long(A)], `${PRIVE} Il ne lui reste qu'un flocon, il durera.`, `${PRESSE} : tu ne le touches pas.`, 'elle en a eu deux'); assert.ok(A1.etatFlocons(1, true, true).startsWith(A1.etatFlocons(1, true, false).slice(0, -1)), 'les mêmes mots, puis la suite');
  dit(long(A), `${PRIVE} Un seul lui suffit jusqu'à 0:00.`, `${PRESSE} : tu ne le touches pas.`, 'elle n\'en a jamais eu qu\'un : il ne lui en « reste » pas un'); dit(long(A | B, false), `${PRIVE} Elle en a 2, assez jusqu'à 0:00.`, `${PRESSE} : il est caché.`);
});

test('260 d, 3 : au téléphone, une seule phrase dit les deux ; tes cellules contre lui, elle dit ta force ; quarante-quatre signes au plus', () => {
  const bref = t => objectif(Array.isArray(t) ? t : [t], TAILLES[2]).bref;
  assert.equal(bref({}), 'Azur a 2 flocons, rien ne presse son cœur'); assert.equal(bref({ flocons: A }), 'Azur a un flocon, rien ne presse son cœur');
  assert.equal(bref([{}, { tic: 1401, flocons: A }]), 'Azur : plus qu\'un flocon, rien ne la presse');
  assert.equal(bref({ presse: [2, 3, 9] }), 'Entoure son cœur : ta force 3, il en faut 10'); assert.equal(bref({ presse: [3, 40, 9] }), 'Le cœur d\'Azur mange sur 2 flocons', 'pressé, pas encore compté');
  assert.equal(bref({ vu: false }), 'Cœur d\'Azur caché, il mange sur 2 flocons');
  assert.equal(bref({ compte: 2, presse: [3, 40, 9] }), 'Le cœur d\'Azur est pressé : 2 s sur 6'); assert.equal(bref({ compte: 2, presse: [3, 40, 9], tient: 1 }), 'Le cœur d\'Azur est pressé, il cède dans 1 s');
  assert.equal(bref(long(A | B)), 'Azur mange jusqu\'à 0:00, rien ne la presse'); assert.equal(bref(long(A | B, false)), 'Azur a 2 flocons, assez jusqu\'à 0:00');
  // (suite de 265) La barre dit la même chose que le panneau : le signe du dernier flocon, et qu'il durera ; en vue ou caché. « rien ne la presse » serait la phrase du même état quand elle n'a pas de quoi tenir.
  for (const vu of [true, false]) assert.equal(bref([{ tic: 501 }, ...long(A, vu)]), 'Azur : plus qu\'un flocon, il durera');
  assert.equal(bref(long(A)), 'Azur mange jusqu\'à 0:00, rien ne la presse', 'jamais qu\'un : rien ne « reste »'); assert.equal(bref(long(A, false)), 'Azur a un flocon, assez jusqu\'à 0:00');
});

test('260 d, 3 : pas une ligne de plus : chaque phrase tient dans la place de celle qu\'elle remplace ; les mots du lexique ; plus rien ne dit de tuer toutes ses cellules', () => {
  const etapes = [A1.OBJECTIFS_PANNEAU.rivale.etape, ...['cache', 'loin', 'presse'].map(q => A1.voiePresser(q)), A1.voiePresser('faible', 28, 40), A1.voiePresser('cede', 5), A1.voieAffamer(5), A1.voieAffamer(1)].map(net);
  for (const t of etapes) { conforme(t); assert.ok(t.length <= 55, `${t.length} : ${t}`); assert.doesNotMatch(t, /cellules/); }   // « ou tue toutes ses cellules (reste 47, dont 12 visibles) » : cinquante-cinq
  for (const n of [1, 2, 5]) for (const avant of [false, true]) for (const table of [false, true]) { const t = net(A1.etatFlocons(n, avant, table)); conforme(t); assert.ok(t.length <= 32 || (n === 1 && avant && table && t.length <= 40), `${t.length} : ${t}`); }   // quarante, des lettres étroites : 226 px sur 233, mesuré dans la vraie page à 823 ; quarante-neuf (« …, assez jusqu'à 0:00. »), une ligne de plus
  assert.equal(A1.OBJECTIFS_ABREGES.rivale, 'Azur : sans flocon ou cœur pressé, 6 s'); conforme(A1.OBJECTIFS_ABREGES.rivale);
  for (const taille of TAILLES) for (const t of [{}, { compte: 2, presse: [3, 40, 9] }, { vu: false }]) { const o = objectif([t], taille); for (const x of [o.condition, o.etape, o.bref ?? '']) assert.doesNotMatch(x, /tue toutes|reste 47/); }
});
