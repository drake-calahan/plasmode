// Décision 203 (d) du J3 (cahier § 0.85 ; « Azur se lit »), 203-4 : trois choses que l'écran disait mal, ou taisait.
//   « Coupe d'Azur parée » : sur 200 parties, 106 annonces tombées, 3 par un ordre du joueur, et par hasard (tools/sondes/parees-203.mjs). Le mot ne se dit plus que si sa Lame a tué, pendant
//     l'annonce, les dernières cellules d'Azur à portée de l'endroit visé ; sinon, la vérité, à la même place : Azur n'a pas coupé, et pourquoi quand la trame le montre.
//   une Morsure qui a pris disparaissait sans un mot (défaut 8) : elle le dit, à la place de son épingle ; si sa cible a disparu autrement, elle ne s'en vante pas (tools/sondes/mordues-203.mjs).
//   le sucre d'Azur remontait sans un mot (défaut 7) : la condition du panneau dit six secondes pourquoi, à sa propre place.
// Mutations : tools/sondes/mutations-t2b5.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/interface/lecteur-trame.js';
import { creerRessenti } from '../src/interface/ressenti.js';
import { creerSuiviVivres, suivreVivres, vivresAuPanneau, vifAuPortrait } from '../src/interface/vivres-azur.js';
import * as T from '../src/interface/textes/ressenti.js';
import * as T1 from '../src/interface/textes/acte1.js';
import { trameEveil, goutte, segment } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';

const AZUR = 2, W = 104, G = F.GENRES_INTENTION, net = t => t.replaceAll('\u00a0', ' '), conforme = t => { const q = relever(t); assert.deepEqual(q, [], decrireManques(t, q)); assert.doesNotMatch(t, /—|–/); };
const MOI = [...goutte(52, 52), ...segment(55, 52, 64, 52)], SON_CORPS = segment(66, 52, 84, 52);
function lire({ tic = 300, corps = MOI, elle = SON_CORPS, annonces = [], sienne = [], voile = [], coupes = 0, ...o } = {}) {
  const l = F.creerLecteur().lire(trameEveil({ corps, etrangers: elle.map(([x, y]) => [x, y, AZUR]), gisements: [], taches: [], epingles: [], jetons: { libres: 2 }, tic, delie: { n: 0, x: 0 },
    j2: { ...codeAzur(corps.length, elle.length), intentionsAutres: annonces.map(([genre, x, y, fin]) => [AZUR, genre, x, y, F.JOUEUR, fin]), territoire: (x, y) => (sienne.some(([a, b]) => a === x && b === y) ? AZUR : 0) }, s1: { coups: [coupes, 3 * coupes, 0, 0, -1, 0, 0, -1, 0] }, ...o }));
  l.revele.fill(1); for (const [x, y] of voile) { l.revele[y * W + x] = 0; l.proprio[y * W + x] = 0; }
  return l;
}
// (`coupes`, celles du joueur sur elle à cette trame ; le champ 54 en porte le cumul)
const suite = trames => { const r = creerRessenti(); let n = 0; for (const t of trames) r.trame(lire({ ...t, coupes: n += t.coupes ?? 0 })); return r; }, mots = r => r.modele.parees.map(p => [p.x, p.y, net(p.texte)]);
const COUPE = { type: 'coupe', a1: F.JOUEUR, a2: 3, a3: 0 }, tombee = (genre = G.coupeEtrangere, x = 62, y = 52) => ({ type: 'annonceTombee', a1: AZUR, a2: y * W + x, a3: genre });
// la visée est en (62, 52) ; ce qu'elle a près d'elle : (63, 53), à une cellule ; (64, 53) est déjà trop loin pour la règle (deux cellules, en ligne droite)
const PAS = [[62, 52, 'Pas de coupe : Azur n\'est plus assez près']], VISEE = [[G.coupeEtrangere, 62, 52, 360]], PRES = [...SON_CORPS, [63, 53], [64, 53]];

test('203-4 : « parée » seulement si la Lame du joueur a tué, pendant l\'annonce, les dernières cellules d\'Azur à portée', () => {
  const parade = [{ tic: 300, elle: PRES, annonces: VISEE }, { tic: 330, coupes: 1, annonces: VISEE }, { tic: 360, evenements: [tombee()] }];
  // (T2b-16, décision 244) Formes d'avant : « Coupe d'Azur parée », « Un flocon de plus : encore 57 S »
  assert.deepEqual(mots(suite(parade)), [[62, 52, 'Tu as paré Azur']]);
  // elles sont parties sans la Lame ; la Lame a coupé ailleurs ; elles étaient parties avant la Lame ; elles sont revenues après
  assert.deepEqual(mots(suite([parade[0], { tic: 330, annonces: VISEE }, parade[2]])), PAS);
  assert.deepEqual(mots(suite([{ tic: 300, annonces: VISEE }, { tic: 330, coupes: 1, annonces: VISEE }, parade[2]])), PAS);
  assert.deepEqual(mots(suite([parade[0], { tic: 320, annonces: VISEE }, parade[1], parade[2]])), PAS);
  assert.deepEqual(mots(suite([parade[0], parade[1], { tic: 340, elle: PRES, annonces: VISEE }, { tic: 350, annonces: VISEE }, parade[2]])), PAS);
  // son sol suit la coupe une trame plus tard : c'est encore la Lame ; trois trames plus tard, non
  const SOL = { annonces: VISEE, sienne: [[62, 52]] }; assert.deepEqual(mots(suite([{ tic: 300, elle: PRES, ...SOL }, { tic: 330, coupes: 1, ...SOL }, { tic: 331, annonces: VISEE }, parade[2]])), [[62, 52, 'Tu as paré Azur']]);
  assert.deepEqual(mots(suite([{ tic: 300, elle: PRES, ...SOL }, { tic: 330, coupes: 1, ...SOL }, { tic: 333, annonces: VISEE }, parade[2]])), PAS);
  // une partie recommencée ne se souvient pas d'une parade d'avant, au même endroit
  assert.deepEqual(mots(suite([...parade.slice(0, 2), { tic: 40, elle: PRES, coupes: -1 }, { tic: 60, evenements: [tombee()] }])), PAS);
  // une coupe d'Azur sur le joueur n'est pas sa parade
  assert.deepEqual(mots(suite([parade[0], { tic: 330, evenements: [COUPE], annonces: VISEE }, parade[2]])), PAS);
});

test('203-4 : sans parade, la vérité à la même place, 3 s : plus assez près, quand la trame le montre ; sinon ce qui n\'a pas eu lieu', () => {
  assert.deepEqual(mots(suite([{ tic: 360, elle: PRES, evenements: [tombee()] }])), [[62, 52, 'Azur n\'a pas coupé']]);
  assert.deepEqual(mots(suite([{ tic: 360, elle: [...SON_CORPS, [64, 53]], evenements: [tombee()] }])), PAS); assert.deepEqual(mots(suite([{ tic: 360, elle: [...SON_CORPS, [64, 52]], evenements: [tombee()] }])), [[62, 52, 'Azur n\'a pas coupé']]);
  assert.deepEqual(mots(suite([{ tic: 360, sienne: [[62, 52]], evenements: [tombee()] }])), [[62, 52, 'Azur n\'a pas coupé']], 'elle tient encore ce sol');
  assert.deepEqual(mots(suite([{ tic: 360, voile: [[61, 51]], evenements: [tombee()] }])), [[62, 52, 'Azur n\'a pas coupé']], 'une cellule que le joueur ne voit pas');
  assert.deepEqual(mots(suite([{ tic: 360, evenements: [tombee(G.morsure, 60, 40), tombee(G.poussee, 50, 30)] }])), [[60, 40, 'Azur n\'a pas mordu'], [50, 30, 'Azur n\'a pas poussé']]);
  const r = suite([{ tic: 360, evenements: [tombee()] }]); r.trame(lire({ tic: 390 })); assert.equal(r.modele.parees.length, 1); r.trame(lire({ tic: 391 })); assert.equal(r.modele.parees.length, 0);
});

test('203-4 : près d\'un cœur à toi, sa coupe a pu partir et buter sur lui : ni « parée » ni « plus assez près » tant qu\'Azur peut encore tenir l\'autre bout', () => {
  // (au banc, 4 fins sur 302 : la règle avait refusé pour le cœur, et l'écran disait « plus assez près » ; la trame ne porte qu'un bout de la coupe, l'autre est à cinq cellules et demie au plus)
  const SEUL = [[62, 52, 'Azur n\'a pas coupé']], fin = { tic: 360, evenements: [tombee()] }, coeurs = [{ x: 56, y: 51 }], LOIN_D_ELLE = segment(71, 52, 84, 52);
  assert.deepEqual(mots(suite([{ ...fin, coeurs }])), SEUL, 'une cellule d\'Azur à quatre cellules'); assert.deepEqual(mots(suite([{ ...fin, coeurs, elle: LOIN_D_ELLE }])), PAS, 'plus rien d\'elle : c\'est la distance');
  assert.deepEqual(mots(suite([{ ...fin, coeurs, elle: LOIN_D_ELLE, sienne: [[66, 54]] }])), SEUL, 'un sol à elle'); assert.deepEqual(mots(suite([{ ...fin, coeurs, elle: LOIN_D_ELLE, voile: [[62, 45]] }])), SEUL, 'une cellule que le joueur ne voit pas');
  assert.deepEqual(mots(suite([{ ...fin, coeurs: [{ x: 54, y: 52 }] }])), PAS, 'un cœur à huit cellules n\'arrête pas cette coupe');
  // la parade, de même
  const trames = elle => [{ tic: 300, elle: [...elle, [63, 53]], annonces: VISEE, coeurs }, { tic: 330, coupes: 1, elle, annonces: VISEE, coeurs }, { ...fin, elle, coeurs }];
  assert.deepEqual(mots(suite(trames(SON_CORPS))), SEUL); assert.deepEqual(mots(suite(trames(LOIN_D_ELLE))), [[62, 52, 'Tu as paré Azur']]);
});

const EPINGLE = { numero: 3, x: 68, y: 52, type: 5 }, SANS = SON_CORPS.filter(([x]) => x !== 68), CONTRE = [...MOI, [65, 52], [67, 51]];
test('203-4 : une Morsure qui a pris le dit, là où était son épingle, quand elle part ; l\'Appel est rendu', () => {
  // la cible cède au pas de contact (tic ≡ 1), une cellule du joueur contre elle ; l'épingle part à la fin du pouls (tic ≡ 59)
  const prise = [{ tic: 340, corps: CONTRE, epingles: [EPINGLE] }, { tic: 341, corps: CONTRE, elle: SANS, epingles: [EPINGLE] }, { tic: 358, corps: CONTRE, elle: SANS, epingles: [EPINGLE] }];
  assert.deepEqual(mots(suite(prise)), []); assert.deepEqual(mots(suite([...prise, { tic: 359, corps: CONTRE, elle: SANS }])), [[68, 52, 'Ta Morsure a pris : ton Appel est rendu']]);
  // une à toi prend sa place : elle a pris de même
  assert.deepEqual(mots(suite([...prise.slice(0, 2), { tic: 359, corps: [...CONTRE, [68, 52]], elle: SANS }])), [[68, 52, 'Ta Morsure a pris : ton Appel est rendu']]);
});

test('204, réunion de T2b-4 : la carte n\'écrit plus la fin d\'une Morsure ; le carnet la dit, avec son nombre', () => {
  // (relu à la réunion : ni la carte ni le carnet ne le disaient plus ; dans le carnet, « ici » ne montre rien)
  const fin = (epingles, contre) => { const elle = SON_CORPS.filter(([x, y]) => !epingles.some(e => e.x === x && e.y === y)), r = suite([{ tic: 340, corps: contre, epingles }, { tic: 341, corps: contre, elle, epingles }, { tic: 359, corps: contre, elle }]); const dit = r.annonces().map(a => net(a.texte)); r.trame(lire({ tic: 360, corps: contre, elle })); assert.deepEqual(r.annonces(), [], 'une fois'); return dit; };
  const E = (numero, x) => ({ ...EPINGLE, numero, x });
  assert.deepEqual(fin([E(3, 68)], CONTRE), ['Ta Morsure a pris : ton Appel est rendu.']); assert.deepEqual(fin([E(3, 68), E(4, 68)], CONTRE), ['Tes 2 Morsures ont pris : 2 Appels rendus.']);
  assert.deepEqual(fin([E(3, 68)], MOI), ['Ta Morsure n\'a plus de cible : ton Appel est rendu.']); assert.deepEqual(fin([E(3, 68), E(4, 68)], MOI), ['Tes 2 Morsures n\'ont plus de cible : 2 Appels rendus.']);
});

test('203-4 : deux Morsures sur la même cible, ou à trois cellules au plus, finissent ensemble : une seule étiquette, avec leur nombre ; plus loin, chacune la sienne', () => {
  // (six fins sur vingt et une, au banc : la même phrase deux ou trois fois au même endroit)
  const fin = (epingles, contre = CONTRE) => { const elle = SON_CORPS.filter(([x, y]) => !epingles.some(e => e.x === x && e.y === y)); return mots(suite([{ tic: 340, corps: contre, epingles }, { tic: 341, corps: contre, elle, epingles }, { tic: 359, corps: contre, elle }])); };
  const E = (numero, x) => ({ ...EPINGLE, numero, x });
  assert.deepEqual(fin([E(3, 68), E(4, 68)]), [[68, 52, 'Tes 2 Morsures ont pris : 2 Appels rendus']]);
  assert.deepEqual(fin([E(3, 68), E(4, 68), E(5, 66)]), [[68, 52, 'Tes 3 Morsures ont pris : 3 Appels rendus']]);
  const LOIN = [...CONTRE, [72, 51]], une = x => [x, 52, 'Ta Morsure a pris : ton Appel est rendu']; assert.deepEqual(fin([E(3, 68), E(4, 72)], LOIN), [une(68), une(72)]);
  assert.deepEqual(fin([E(3, 68), E(4, 68)], MOI), [[68, 52, 'Plus de cible ici : 2 Appels rendus']]);
  // une a pris, l'autre non : deux choses différentes, deux phrases
  assert.deepEqual(fin([E(3, 68), E(4, 71)]), [une(68), [71, 52, 'Plus de cible ici : ton Appel est rendu']]);
});

test('203-4 : sa cible a disparu autrement : l\'écran ne dit pas que la Morsure a pris ; usée, levée, ou cible cachée : rien de plus', () => {
  const PARTIE = [[68, 52, 'Plus de cible ici : ton Appel est rendu']];
  // aucune des tiennes contre elle ; ou hors d'un pas de contact
  assert.deepEqual(mots(suite([{ tic: 340, epingles: [EPINGLE] }, { tic: 341, elle: SANS, epingles: [EPINGLE] }, { tic: 359, elle: SANS }])), PARTIE);
  assert.deepEqual(mots(suite([{ tic: 343, corps: CONTRE, epingles: [EPINGLE] }, { tic: 344, corps: CONTRE, elle: SANS, epingles: [EPINGLE] }, { tic: 359, corps: CONTRE, elle: SANS }])), PARTIE);
  // usée : elle a déjà sa phrase ; levée par le joueur : la cible est là ; un Appel ordinaire ; dans l'ombre
  assert.deepEqual(mots(suite([{ tic: 340, epingles: [EPINGLE] }, { tic: 359, elle: SANS, evenements: [{ type: 'morsureUsee', a1: 3, a2: F.JOUEUR, a3: 52 * W + 68 }] }])), []);
  assert.deepEqual(mots(suite([{ tic: 340, epingles: [EPINGLE] }, { tic: 350 }])), []); assert.deepEqual(mots(suite([{ tic: 340, epingles: [{ ...EPINGLE, type: 2 }] }, { tic: 359, elle: SANS }])), []);
  assert.deepEqual(mots(suite([{ tic: 340, epingles: [EPINGLE] }, { tic: 359, voile: [[68, 52]] }])), []);
  // une partie recommencée
  assert.deepEqual(mots(suite([{ tic: 340, epingles: [EPINGLE] }, { tic: 5, elle: SANS }])), []);
});

const A = 0b0010, B = 0b0100, MANGE = n => `Son cœur mange : encore ${n} de sucre`;   // (refondu, décision 246 ; forme d'avant : « Le cœur d'Azur mange ») (refondu, décision 251 c, 1 ; forme d'avant : « encore N S »)
// le panneau et la barre du téléphone après des trames [tic, reste, flocons, compte]
const vivres = trames => { const s = creerSuiviVivres(); return trames.map(([tic, reste, flocons, compte = 0, coeur = 0]) => { const v = { tic, vivres: Int32Array.of(74, 60, reste, flocons, 0, coeur), voies: Int32Array.of(compte, 6, 80, 0) }, p = { condition: '', progres: 0, alerte: false }; suivreVivres(v, s); vivresAuPanneau(v, s, p); const o = vifAuPortrait(v, p, {}); return [net(p.condition), p.alerte, net(o.texte), o.alerte]; }); };
test('203-4 : le sucre du cœur d\'Azur remonte : six secondes, la condition dit pourquoi, à la même place, au panneau et au téléphone', () => {
  // (refondu, décision 251 c, 1 : « de sucre » en toutes lettres ; « encore » n'y tient plus à la barre du téléphone. Formes d'avant : « Azur couvre plus de sucre : encore N S », « Son cœur a un flocon de plus : encore N S », « Son cœur mange de nouveau : encore N S »)
  const PLUS = n => `Azur s'étend où elle mange : ${n} de sucre`, ENCORE = n => `Son cœur a un flocon de plus : ${n} de sucre`, NOUVEAU = n => `Son cœur mange de nouveau : ${n} de sucre`;
  assert.deepEqual(vivres([[300, 620, A], [310, 672, A], [369, 668, A], [370, 667, A]]), [['', false, MANGE(620), false], [PLUS(672), false, PLUS(672), false], [PLUS(668), false, PLUS(668), false], ['', false, MANGE(667), false]]);
  // un arrondi n'est pas une hausse ; elle recommence à chaque hausse
  assert.deepEqual(vivres([[300, 620, A], [310, 629, A]])[1], ['', false, MANGE(629), false]); assert.equal(vivres([[300, 620, A], [310, 672, A], [350, 724, A], [400, 700, A]])[3][0], PLUS(700));
  // un flocon qu'elle avait perdu, quand un autre la nourrit encore ; et quand plus rien ne la nourrissait. (T2b-16, décision 244) Forme d'avant : « Un flocon retrouvé : encore 316 S » dans les deux cas
  assert.deepEqual(vivres([[300, 330, A | B], [310, 100, B], [320, 316, A | B]])[2], [ENCORE(316), true, ENCORE(316), true]);
  assert.deepEqual(vivres([[300, 330, A | B], [310, 0, 0], [320, 316, A]])[2], [NOUVEAU(316), true, NOUVEAU(316), true]);
  assert.deepEqual(vivres([[300, 330, A], [310, 835, A | B]])[1], ['Son cœur a un flocon de plus : 835 de sucre', true, 'Son cœur a un flocon de plus : 835 de sucre', true]);
  // le compte qui court se dit d'abord ; un autre cœur, une partie recommencée, le premier repas : pas une hausse
  assert.equal(vivres([[300, 620, A], [310, 672, A, 2]])[1][0], ''); assert.equal(vivres([[300, 620, A], [310, 672, A, 0, 1]])[1][0], ''); assert.equal(vivres([[300, 620, A], [5, 672, A]])[1][0], ''); assert.equal(vivres([[300, 0, 0], [310, 672, A]])[1][0], '');
  // la hausse retombe au-dessous de là où elle était : elle n'est plus vraie
  assert.equal(vivres([[300, 620, A], [310, 672, A], [320, 400, A]])[2][0], '');
});

test('203-4 : les mots sont ceux de l\'écran', () => {
  for (const t of [T.annonceTombee(G.coupeEtrangere, 2, 'paree'), T.annonceTombee(G.coupeEtrangere, 2, 'loin'), ...[G.coupeEtrangere, G.morsure, G.poussee].map(g => T.annonceTombee(g, 2, '')), T.morsurePrise(1), T.morsurePrise(3), T.morsureSansCible(1), T.morsureSansCible(3), T1.SUCRE_DE_PLUS(672), T1.MANGE_DE_NOUVEAU(316), T1.FLOCON_DE_PLUS(316)]) { conforme(net(t)); assert.ok(net(t).length <= 45, `${t.length} : ${t}`); }
});
