// Décision 237 (a) du J3 (cahier, § 0.119), lot T2b-15 : le signe tôt, la phrase forte tard. Un bras à qui le sucre manque attendait dix ou dix-huit secondes avant qu'un signe paraisse : 171 des 186 silences
// de T2b-13. Passé un pouls sans avancer, la goutte paraît sur son épingle, et la souris, la ligne du bas et la feuille disent « Ce bras a faim : il pousse lentement. » (249 a, 1 ; forme d'avant : « Peu de sucre arrive : ce bras… ») Elle y reste tant qu'il gagne moins
// de trois cellules par pouls. (Décision 241 a) La goutte seule ne se lisait pas : c'est un mot, « Bras affamé » (249 a, 1 ; avant, « Peu de sucre ») ou « L'Appel 2 d'abord », au même moment. « Il attend du sucre » et « l'épingle 2 passe d'abord » gardent leurs délais (190 a). Quand une autre épingle prend le sucre, la feuille dit quoi faire.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/interface/lecteur-trame.js';
import { creerRessenti } from '../src/interface/ressenti.js';
import { creerPremieres, SIGNES_DITS } from '../src/interface/premieres.js';
import { feuilleDe } from '../src/interface/hud.js';
import { trameEveil, goutte, segment } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { pageDe } from './aides/signes-206.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';

const W = 104, POULS = 60, net = t => (t ?? '').replaceAll('\u00a0', ' '), conforme = t => { const m = relever(t); assert.deepEqual(m, [], decrireManques(t, m)); };
const APPEL = { numero: 3, x: 80, y: 52, t0: 100, type: F.TYPES_EPINGLE.etendue }, AUTRE = { ...APPEL, numero: 5, x: 52, y: 80 }, bras = n => [...goutte(52, 52), ...segment(55, 52, 60 + n, 52)];
const BARRE = segment(61, 48, 61, 56).map(([x, y]) => [x, y, 2]), ENCLOS = [...segment(77, 49, 83, 49), ...segment(77, 55, 83, 55), ...segment(77, 50, 77, 54), ...segment(83, 50, 83, 54)];
const ordre = ({ o = 2, dabord = 0, servie = 3, tenues = 0, sans = 0, seuil = 1, reste = 300 - sans } = {}) => { const l = new Array(F.OR_LARGEUR).fill(-1); l[F.OR_ORDRE] = o; l[F.OR_DABORD] = dabord; l[F.OR_SERVIE] = servie; l[F.OR_TENUES] = tenues; l[F.OR_SANS_PROGRES] = sans; l[F.OR_JALON] = 0; l[F.OR_NB_JALONS] = 0; l[F.OR_SEUIL] = seuil; l[F.OR_RESTE] = reste; return l; };
function lire({ corps = bras(0), etrangers = [], murs = [], ordres = [ordre()], epingles = [APPEL], tic = 300, ...o } = {}) {
  const v = F.creerLecteur().lire(trameEveil({ corps, etrangers, epingles, jetons: { libres: 1 }, tic, s1: { ordres }, j2: codeAzur(corps.length, etrangers.length), ...o }));
  v.revele.forEach((_, i) => { if (v.proprio[i] !== 255) v.revele[i] = 1; }); for (const [x, y] of murs) v.proprio[y * W + x] = 255; return v;
}
/** Un bras suivi tic par tic, de 300 à `fin` : `pas(tic)` rend ce qui change (son corps, ses épingles) ; à chaque tic, ce que le ressenti en dit : [lent, le mot fort]. */
function suivre(pas, fin) { const r = creerRessenti(), L = new Map(); for (let tic = 300; tic <= fin; tic++) { r.trame(lire({ tic, ...pas(tic) })); L.set(tic, [r.modele.causes.find(c => c.numero === 3)?.lent === true, r.modele.arrets.find(a => a.numero === 3)?.cause ?? null]); } return t => L.get(t); }
/** La page au tic `tic`, les tics d'avant joués un par un. */
const page = (pas, tic) => { const avant = []; for (let t = 300; t < tic; t++) avant.push(lire({ tic: t, ...pas(t) })); return pageDe(lire({ tic, ...pas(tic) }), { avant }); };
const NOTIONS = ['appel', 'poussee', 'priorite', 'tenir', 'coupe', 'morsure'], feuille = (q, notions = NOTIONS, numero = 3) => feuilleDe(q.vue, { genre: 'epingle', numero }, { notions, actes: [], arrets: q.modele.arrets, causes: q.modele.causes });
const signes = q => q.signes.pose.filter(s => s.genre === 'bras').map(s => [net(s.texte), s.numero]);   // (241 a) le mot ; forme d'avant : le nom de sa pastille
const MOT = [['Bras affamé', 3]], LENT = 'Ce bras a faim : il pousse lentement.', rien = () => ({}), DEUX = t => ({ epingles: [APPEL, AUTRE], ordres: [ordre({ servie: 3 }), ordre({ servie: 40, tenues: Math.floor((t - 300) / 5) })] });   // l'autre avance

test('237 a : passé un pouls sans avancer, un bras servi à qui le sucre manque est lent ; une cellule de moins d\'un pouls, et il ne l\'est pas', () => {
  const de = suivre(rien, 300 + 185); assert.deepEqual([de(300), de(300 + POULS - 1), de(300 + POULS)], [[false, null], [false, null], [true, null]]);
  const lent = suivre(t => ({ corps: bras(Math.floor((t - 300) / 50)) }), 300 + 200); for (let t = 300; t <= 500; t++) assert.equal(lent(t)[0], false, `${t}`);
});
test('237 a : le mot fort garde ses délais (190 a) : dix secondes, dix-huit si une de ses pointes est servie, et la goutte est là avant lui', () => {
  const servi = suivre(rien, 300 + 185), sans = suivre(() => ({ ordres: [ordre({ servie: 0 })] }), 300 + 105);
  assert.deepEqual([servi(479)[1], servi(480)[1]], [null, 'sucre']); assert.deepEqual([sans(399)[1], sans(400)[1]], [null, 'sucre']); assert.deepEqual([servi(479)[0], sans(399)[0]], [true, true]);
});
test('237 a : lent, il le reste tant qu\'il gagne moins de trois cellules par pouls : une cellule qui vient n\'éteint pas la goutte, trois en un pouls, si', () => {
  const un = suivre(t => ({ corps: bras(t < 365 ? 0 : t < 400 ? 1 : 2) }), 440); for (let t = 360; t <= 440; t++) assert.equal(un(t)[0], true, `${t}`);
  const trois = suivre(t => ({ corps: bras(t < 365 ? 0 : t < 380 ? 1 : t < 395 ? 2 : 3) }), 455 + 5); assert.deepEqual([trois(394)[0], trois(395)[0], trois(420)[0], trois(454)[0], trois(455)[0]], [true, false, false, false, true]);
  // trois cellules à la fois, sur son flocon ou vers lui, en valent trois
  const bond = suivre(t => ({ corps: bras(t < 365 ? 0 : 3) }), 380); assert.deepEqual([bond(364)[0], bond(365)[0], bond(380)[0]], [true, false, false]);
});
test('237 a : une cellule de plus sur son flocon est une avance comme une autre ; et une épingle vue pour la première fois n\'en a fait aucune', () => {
  // la page chargée en cours de partie : son bras n'avance plus depuis sept secondes, et sa première cellule vient dix tics plus tard ; il en faut trois
  const mot = (pas, fin) => { const r = creerRessenti(), L = []; for (let t = 300; t <= fin; t++) { r.trame(lire({ tic: t, ...pas(t) })); L[t] = r.modele.causes.find(c => c.numero === 3)?.mot ?? null; } return L; };
  const L = mot(t => ({ corps: bras(t < 310 ? 0 : 1), ordres: [ordre({ sans: t < 310 ? 70 + t - 300 : t - 310 })] }), 330); assert.equal(L[300 + 5], 'sucre'); assert.equal(L[315], 'sucre');
  const T = mot(t => ({ ordres: [ordre({ tenues: t < 380 ? 0 : 1 + Math.floor((t - 380) / 10), seuil: 8 })] }), 410); assert.equal(T[379], 'sucre'); assert.equal(T[401], null, 'trois cellules tenues en deux secondes');
});
test('237 a : le sucre seulement : un mur, une rivale, une coupe ne font pas un bras lent, ils ont leur mot ; ni un bras arrivé', () => {
  for (const [quoi, o] of [['un mur', { murs: ENCLOS }], ['une rivale', { etrangers: BARRE }], ['une coupe', { corps: [...bras(0), ...segment(63, 52, 70, 52)] }], ['arrivé', { corps: [...bras(20)], epingles: [{ ...APPEL, type: F.TYPES_EPINGLE.gisement }], ordres: [ordre({ o: 1, servie: 0, tenues: 3, seuil: 8 })] }]]) { const de = suivre(() => o, 370); for (let t = 300; t <= 370; t++) assert.equal(de(t)[0], false, `${quoi}, ${t}`); }
});
test('237 a : sur la carte, « Bras affamé » à côté de son épingle dès le pouls (241 a, 249 a ; formes d\'avant : « Peu de sucre », une goutte) ; à la souris et à la ligne du bas, la même phrase', () => {
  assert.deepEqual(signes(page(rien, 300 + POULS - 1)), []); const q = page(rien, 300 + POULS); assert.deepEqual(signes(q), MOT); assert.equal(net(q.au(80, 52)), LENT); conforme(LENT);
  const o = q.signes.pose.find(s => s.genre === 'bras'); assert.equal(net(q.signes.phraseSous(o.x, o.y)), LENT);   // (241 a) forme d'avant : « un signe, pas un texte de plus (204-1) » ; le mot compte maintenant parmi les trois, et y passe après ceux qui ont un temps (mots-bras-241)
  const P = creerPremieres(), rang = SIGNES_DITS.indexOf('attend'); for (let t = 0; t <= 20; t++) P.trame(360 + t, 36 + t / 10, q.signes); assert.equal(P.bulle()?.signe, rang); assert.equal(net(P.bulle()?.texte), LENT);
});
test('237 a : le mot fort venu, la souris dit le mot fort ; sa cellule faite, « Bras affamé » reste, sans clignoter', () => {
  const pas = t => ({ corps: bras(t < 490 ? 0 : 1) }); assert.match(net(page(pas, 480).au(80, 52)), /^Il attend du sucre\. /);
  for (const t of [480, 489, 490, 500, 511, 520]) assert.deepEqual(signes(page(pas, t)), MOT, `${t}`); assert.equal(net(page(pas, 520).au(80, 52)), LENT);
});
test('237 a et 241 a : quand une autre épingle prend le sucre, son mot la nomme, et sa feuille dit quoi faire : lever l\'autre, ou [D\'abord] ici', () => {
  // formes d'avant : la même goutte ; « Peu de sucre arrive : ce bras pousse lentement. L'épingle 2 en prend plus : donne [D'abord] à celle-ci, ou lève l'autre. » Lever vient d'abord : il a servi 29 de ces 46 bras, [D'abord] 16
  const q = page(DEUX, 300 + POULS), D = 'L\'épingle 2 passe d\'abord : ce bras pousse lentement.'; assert.deepEqual(signes(q), [['L\'Appel 2 d\'abord', 3]]); assert.equal(net(q.au(80, 52)), `Épingle 1. ${D}`);
  const f = feuille(q), dit = net(f.pourquoi[0]); assert.equal(dit, `${D} Lève l'autre, ou donne [D'abord] à celle-ci.`); conforme(dit);
  const b = f.decisions.find(d => d.nom === 'dabord'); assert.ok(b !== undefined && !b.inactif, 'le bouton qu\'elle nomme est là, et se presse'); assert.equal(f.pourquoi.filter(t => /passe d'abord/.test(t)).length, 1);
  // sans [D'abord] à presser, elle ne le nomme pas
  const g = net(feuille(q, NOTIONS.filter(n => n !== 'priorite')).pourquoi[0]); assert.equal(g, `${D} Lève-la, ou attends qu'elle arrive.`); conforme(g);
  // seule, elle ne nomme personne, et dit quand même quoi faire (237 : « une cause sans remède n'aide pas » ; forme d'avant : la phrase sans geste)
  assert.equal(net(feuille(page(rien, 300 + POULS)).pourquoi[0]), `${LENT} Prends d'abord un flocon plus près.`);
});
test('237 a : le signe d\'un bras arrêté passe devant celui d\'un bras lent, quel que soit l\'ordre des épingles', () => {
  const MUR = { ...APPEL, numero: 5, x: 80, y: 60 }, murs = [...segment(77, 57, 83, 57), ...segment(77, 63, 83, 63), ...segment(77, 58, 77, 62), ...segment(83, 58, 83, 62)];
  const q = page(() => ({ epingles: [APPEL, MUR], ordres: [ordre(), ordre({ servie: 3 })], murs }), 300 + POULS); assert.deepEqual(signes(q), [['Bras bloqué', 5], ['Bras affamé', 3]], '(241 a) l\'ordre de la table ; forme d\'avant : `barre`, `goutte`');
});
