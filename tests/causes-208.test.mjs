// Décision 208 du J3 (cahier, § 0.90), lot T2b-4 : « bloqué sans explication » est une plainte du joueur, et un bras arrêté sur sept ne disait pas par quoi. Trois cas : un bras que rien ne
// sert encore, un bras servi qui n'avance plus et dont le compte court, un bras arrivé sur son flocon par une part coupée qui vit seule. La souris, le doigt et la feuille en disent
// la cause ; la carte garde ses délais (190 a : une goutte après dix secondes, dix-huit si une pointe est servie). La vérité est lue dans le monde, par un autre code que l'écran.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as F from '../src/interface/lecteur-trame.js';
import { creerRessenti } from '../src/interface/ressenti.js';
import { feuilleDe, modeleHud, disposition } from '../src/interface/hud.js';
import { mesurerCauses, resumerCauses } from '../tools/sondes/causes-208.mjs';
import { trameEveil, goutte, segment } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { pageDe, cameraDe } from './aides/signes-206.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';

const W = 104, net = t => (t ?? '').replaceAll('\u00a0', ' '), conforme = t => { const m = relever(t); assert.deepEqual(m, [], decrireManques(t, m)); };
const TETE = [66, 52], APPEL = { numero: 3, x: 80, y: 52, t0: 100, type: F.TYPES_EPINGLE.etendue }, AUTRE = { ...APPEL, numero: 5, x: 52, y: 80 }, CORPS = [...goutte(52, 52), ...segment(55, 52, ...TETE)];
const ENCLOS = [...segment(77, 49, 83, 49), ...segment(77, 55, 83, 55), ...segment(77, 50, 77, 54), ...segment(83, 50, 83, 54)], BARRE = segment(67, 48, 67, 56).map(([x, y]) => [x, y, 2]);
const ordre = ({ o = 2, dabord = 0, servie = 0, tenues = 0, sans = 0, seuil = 1, reste = 300 - sans } = {}) => { const l = new Array(F.OR_LARGEUR).fill(-1); l[F.OR_ORDRE] = o; l[F.OR_DABORD] = dabord; l[F.OR_SERVIE] = servie; l[F.OR_TENUES] = tenues; l[F.OR_SANS_PROGRES] = sans; l[F.OR_JALON] = 0; l[F.OR_NB_JALONS] = 0; l[F.OR_SEUIL] = seuil; l[F.OR_RESTE] = reste; return l; };
function lire({ corps = CORPS, etrangers = [], murs = [], ordres = [ordre()], epingles = [APPEL], tic = 300, ...o } = {}) {
  const v = F.creerLecteur().lire(trameEveil({ corps, etrangers, epingles, jetons: { libres: 1 }, tic, s1: { ordres }, j2: codeAzur(corps.length, etrangers.length), ...o }));
  v.revele.forEach((_, i) => { if (v.proprio[i] !== 255) v.revele[i] = 1; }); for (const [x, y] of murs) v.proprio[y * W + x] = 255; return v;
}
const FEUILLE = { notions: ['appel', 'poussee', 'priorite', 'tenir', 'coupe', 'morsure'], actes: [] };
/** Ce que l'épingle dit à la souris, les mots de ses signes (241 a ; forme d'avant : les noms de leurs pastilles), et le « pourquoi » de sa feuille. */
const dire = (o, numero = 3) => { const v = lire(o), q = pageDe(v), e = [APPEL, AUTRE, ...(o?.epingles ?? [])].find(a => a.numero === numero); return { vue: v, q, souris: net(q.au(e.x, e.y)), signes: q.signes.pose.filter(s => s.genre === 'bras').map(s => net(s.texte)), feuille: feuilleDe(v, { genre: 'epingle', numero }, { ...FEUILLE, arrets: q.modele.arrets, causes: q.modele.causes }).pourquoi.map(net) }; };

const RIEN = 'Il attend du sucre : rien n\'y pousse pour l\'instant.', APRES = 'L\'épingle 2 passe d\'abord. Attends qu\'elle arrive, ou garde moins d\'Appels à la fois.', SUCRE = 'Il attend du sucre. Ce bras a faim : garde moins d\'Appels à la fois, ou prends un flocon plus près.';
const SEULE = 'Cette part de ton corps est coupée et vit seule : elle ne tient pas ce flocon pour toi. Touche-la pour la recoudre.';

test('208 : un bras que rien ne sert dit pourquoi dès la première seconde, à la souris et dans sa feuille ; la carte n\'a pas encore de signe', () => {
  const d = dire(); assert.equal(d.souris, RIEN); assert.deepEqual(d.signes, []); assert.equal(d.feuille[0], RIEN); conforme(RIEN);
  assert.ok(!d.feuille.some(t => /Rien ne pousse encore vers cette épingle/.test(t)), 'une chose se dit une fois');
  assert.equal(dire({ ordres: [ordre({ o: 1, tenues: 3, seuil: 8 })] }).souris, `3 cellules sur 8. ${RIEN}`);
  assert.equal(dire({ epingles: [APPEL, AUTRE], ordres: [ordre(), ordre()] }).souris, `Épingle 1. ${RIEN}`);
});
test('208 : ce qui l\'arrête n\'est pas toujours le sucre : un mur, Azur, une autre épingle d\'abord ; il le dit sans attendre', () => {
  // (refondu, relecture du 27/12 (249 c) : forme d'avant : « Mords-la ou coupe-la ici. »)
  assert.equal(dire({ murs: ENCLOS }).souris, 'Un mur l\'arrête. Appelle au coin du mur, puis derrière.'); assert.equal(dire({ etrangers: BARRE }).souris, 'Azur lui barre le passage. Touche-la ici, puis [Morsure], ou coupe-la avec [Lame].');
  const deux = dire({ epingles: [APPEL, AUTRE], ordres: [ordre(), ordre({ dabord: 1, servie: 40 })] }); assert.equal(deux.souris, 'Épingle 1. L\'épingle 2 passe d\'abord. Retire-lui [D\'abord], ou attends qu\'elle arrive.');
  assert.equal(deux.feuille.filter(t => /passe d'abord/.test(t)).length, 1, deux.feuille.join(' | '));
  for (const o of [{ murs: ENCLOS }, { etrangers: BARRE }]) assert.deepEqual(dire(o).signes, [], 'cinq secondes avant un signe (183)');
});
test('208, 193 c : un bras servi dont le compte court dit ce qui l\'arrête, de quinze à dix-huit secondes aussi ; son signe dit « Bras affamé » (249 a, 1 ; formes d\'avant : « Peu de sucre », une goutte)', () => {
  for (const sans of [150, 165, 179]) { const d = dire({ ordres: [ordre({ servie: 6, sans })] }), s = Math.floor((300 - sans) / 10); assert.equal(d.souris, `${SUCRE} Ton Appel s'éteint dans ${s} s.`); assert.deepEqual(d.signes, ['Bras affamé'], `${sans}`); assert.equal(d.feuille[0], SUCRE); }
  // (décision 237 a ; forme d'avant : à 149, ni signe ni phrase, « servi, sans compte : il avance lentement (190 a) ») passé un pouls il le dit : « Bras affamé » (241 a, 249 a), et une phrase qui reste vraie s'il gagne une cellule ; avant, rien
  const tard = dire({ ordres: [ordre({ servie: 6, sans: 149 })] }); assert.deepEqual(tard.signes, ['Bras affamé']); assert.equal(tard.souris, 'Ce bras a faim : il pousse lentement.');
  const tot = dire({ ordres: [ordre({ servie: 6, sans: 59 })] }); assert.deepEqual(tot.signes, []); assert.equal(tot.souris, '', 'servi, sans compte : il avance (190 a)');
});
test('208 : un flocon touché par une part coupée qui vit de son second cœur : elle ne le tient pas, et l\'écran le dit', () => {
  const part = segment(72, 52, 80, 52), P = { ...APPEL, type: F.TYPES_EPINGLE.gisement }, coeurs = [{ x: 52, y: 52 }, { x: 74, y: 52, provisoire: true }], corps = [...CORPS, ...part], ordres = [ordre({ o: 1, servie: 6, sans: 150, seuil: 8 })];
  const d = dire({ corps, coeurs, epingles: [P], ordres }); assert.equal(d.souris, `${SEULE} Ton Appel s'éteint dans 15 s.`); assert.equal(d.feuille[0], SEULE); conforme(SEULE);
  assert.equal(dire({ corps, coeurs, epingles: [P], ordres: [ordre({ o: 1, seuil: 8 })] }).souris, SEULE, 'dès qu\'elle y est, avant même que son compte coure');
  // la même, recousue : elle tient, et rien ne l'arrête
  assert.doesNotMatch(dire({ corps: [...corps, ...segment(67, 52, 71, 52)], coeurs, epingles: [P], ordres }).souris, /vit seule/);
});
test('208 : arrivé sur son flocon, il lui manque des cellules et rien ne le sert : il attend du sucre, ou son tour ; servi, ou toutes ses cellules prises, il n\'en dit rien', () => {
  const P = { ...APPEL, type: F.TYPES_EPINGLE.gisement }, corps = [...CORPS, ...segment(67, 52, 80, 52)], la = (o, autre = []) => dire({ corps, epingles: [P, ...autre], ordres: [ordre({ o: 1, tenues: 5, seuil: 8, ...o }), ...autre.map(() => ordre({ servie: 40 }))] }).souris;
  assert.equal(la(), `5 cellules sur 8. ${RIEN}`); assert.equal(la({}, [AUTRE]), `Épingle 1. 5 cellules sur 8. ${APRES}`); assert.equal(la({ servie: 3 }), '5 cellules sur 8.'); assert.doesNotMatch(la({ tenues: 8 }), /attend/);
});
test('208 : au contact, où la tête meurt, repousse et est barrée d\'un tic à l\'autre, la cause dite ne change pas à chaque tic', () => {
  const r = creerRessenti(), cause = () => r.modele.causes[0]?.cause ?? null, vus = []; let tic = 300;
  for (; tic < 340; tic++) r.trame(lire({ tic, etrangers: BARRE })); assert.equal(cause(), 'rivale');
  for (let k = 0; k < 12; k++, tic++) { r.trame(lire({ tic, etrangers: k % 3 === 0 ? [] : BARRE })); vus.push(cause()); } assert.deepEqual([...new Set(vus)], ['rivale']);
  for (let k = 0; k < 90; k++, tic++) r.trame(lire({ tic })); assert.equal(cause(), 'sucre', 'la plus fréquente des huit dernières secondes');
});
test('208, 187 a : du sucre à une épingle mieux placée, le remède est le même : sur la carte, le mot écrit garde son pouls au lieu de changer dès qu\'il a été lu', () => {
  const r = creerRessenti(), mot = () => r.modele.arrets[0]?.cause ?? null, L = [], ecrit = 300 + 100;
  for (let tic = 300; tic <= ecrit + 70; tic++) { const seul = tic <= ecrit + 5; r.trame(lire({ tic, ...(seul ? {} : { epingles: [APPEL, AUTRE], ordres: [ordre(), ordre({ servie: 40 })] }) })); L.push([tic - ecrit, mot()]); }
  const a = d => L.find(([t]) => t === d)[1]; assert.deepEqual([a(-1), a(0), a(30), a(59)], [null, 'sucre', 'sucre', 'sucre']); assert.equal(a(70), 'dabord');
});
test('208 b 3, vu au second passage (vivres 75, 4:36) : un bras coupé de ton cœur le dit après deux secondes, même s\'il pousse encore ce qui lui reste ; un bras relié qui avance ne dit rien', () => {
  // la part coupée gagne une cellule tous les deux pas : « sans progrès » ne court pas ; la tête reliée, elle, ne bouge plus
  const COUPE = n => [...goutte(52, 52), ...segment(55, 52, 60, 52), ...segment(63, 52, 66 + n, 52)], suivre = corps => { const r = creerRessenti(), L = []; for (let tic = 300; tic <= 340; tic++) { r.trame(lire({ tic, corps: corps(tic - 300), ordres: [ordre({ tenues: tic - 300 })] })); L.push([r.modele.arrets[0]?.cause ?? null, r.modele.services[0].coupe !== null && r.modele.services[0].coupe !== undefined]); } return L; };
  const L = suivre(k => COUPE(k >> 2)); assert.deepEqual([L[0], L[19], L[20], L[40]], [[null, false], [null, false], ['coupe', true], ['coupe', true]]);
  // un bras barré, puis coupé avant d'avoir dit qu'Azur le barre : la coupe n'attend pas d'être la plus fréquente
  const r = creerRessenti(); for (let tic = 300; tic < 340; tic++) r.trame(lire({ tic, etrangers: BARRE })); for (let tic = 340; tic <= 360; tic++) r.trame(lire({ tic, corps: COUPE(0), etrangers: BARRE })); assert.equal(r.modele.arrets[0]?.cause, 'coupe');
  // recousu avant deux secondes, il ne l'a jamais dit
  const u = creerRessenti(); for (let tic = 300; tic <= 322; tic++) u.trame(lire({ tic, corps: tic < 319 ? COUPE(0) : CORPS })); assert.deepEqual(u.modele.arrets, []);
  for (let tic = 323; tic <= 340; tic++) u.trame(lire({ tic, corps: COUPE(0), ordres: [ordre({ tenues: tic - 300 })] })); assert.deepEqual(u.modele.arrets, [], 'recoupé, son compte repart de zéro');
  assert.ok(suivre(k => [...goutte(52, 52), ...segment(55, 52, 66 + (k >> 2), 52)]).every(([c]) => c === null));
});
test('208 : la page donne au panneau les causes que le ressenti a lues', () => {
  assert.match(readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8'), /arrets: ressenti\.modele\.arrets, causes: ressenti\.modele\.causes,/);
  const v = lire(), r = creerRessenti(); r.trame(v);
  const L = modeleHud({ vue: v, etat: { feuille: { genre: 'epingle', numero: 3 } }, camera: cameraDe(v), disposition: disposition(1400, 966, { u1: true, j2: true }), notions: FEUILLE.notions, arrets: r.modele.arrets, causes: r.modele.causes }).feuille.pourquoi.map(net);
  assert.equal(L[0], RIEN);
});
test('208, contre 190 (b) : une épingle que rien ne sert pendant qu\'une autre l\'est ne manque pas de sucre : elle passe après, même sans [D\'abord], et le dit ; à la carte, « L\'Appel 2 d\'abord » passé un pouls', () => {
  const deux = (sans, o = {}) => dire({ epingles: [APPEL, AUTRE], ordres: [ordre({ sans, ...o }), ordre({ servie: 40 })] });
  assert.equal(deux(0).souris, `Épingle 1. ${APRES}`); assert.equal(deux(0).feuille[0], APRES); conforme(APRES); assert.equal(deux(0).feuille.filter(t => /passe d'abord|Rien ne pousse/.test(t)).length, 1);
  // (décision 241 a ; formes d'avant : une pause à 100, dix secondes comme le sucre ; puis, 237 a, une goutte de 60 à 99) un seul mot, dès le pouls : laquelle passe d'abord
  assert.deepEqual([0, 59, 60, 99, 100].map(sans => deux(sans).signes), [[], [], ...Array(3).fill(['L\'Appel 2 d\'abord'])]);
  assert.deepEqual([60, 99, 100].map(sans => deux(sans).q.modele.arrets.map(l => l.cause)), [[], [], ['dabord']], 'le journal, lui, ne le dit arrêté qu\'à dix secondes, comme pour le sucre : c\'est le même manque');
  assert.equal(deux(150).souris, `Épingle 1. ${APRES}`, 'son tour attendu, son temps ne court pas (décision 278 a ; forme d\'avant : « Ton Appel s\'éteint dans 15 s. »)');
  assert.match(deux(0, { servie: 1 }).souris, /^$/, 'une pointe servie : elle pousse'); assert.match(dire({ epingles: [APPEL, AUTRE], ordres: [ordre(), ordre()] }).souris, /attend du sucre/, 'rien n\'est servi : personne ne passe avant elle');
});
test('208, contre le monde (Premier contact, graines 1 et 3) : aucun bras arrêté sans cause ; « il attend du sucre » et « l\'épingle N passe d\'abord » sont ce que disent les pointes de la règle, 19 fois sur 20', async () => {
  const S = resumerCauses([await mesurerCauses('attendre3', 1, 1300), await mesurerCauses('attendre3', 3, 1300)]), { sucre, dabord } = S.dits, n = sucre[0] + dabord[0];
  assert.equal(S.sans, 0); assert.ok(dabord[0] >= 40, `${dabord[0]} fois`); assert.ok(sucre[1] + dabord[1] >= 0.95 * n, `${sucre[1] + dabord[1]} vrais sur ${n}`);
  assert.ok(S.rang[0] >= 0.95 * S.rang[1], `celle qu'il nomme a une meilleure pointe, ${S.rang[0]} fois sur ${S.rang[1]}`);
});
