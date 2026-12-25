// Décision 163 (j) du J3 (cahier, § 0.45) : la carte de fin de Premier contact dit ce qui a compté. Le quatrième joueur neuf est sorti de la
// graine 13 convaincu que ses quatre coupes avaient privé Azur de son flocon ; une seule l'a fait (docs/v2/s1/neuf-s1-1-d.md, l'accroc 5).
// Une seule ligne : la plus forte baisse des vivres de son cœur, en une fois, causée par une coupe ou une Morsure du joueur ; sans elle, les
// flocons tenus qu'Azur visait. Tout se lit dans la trame : champ 51 (les vivres), 35 (une coupe immobilise un jeton), 9 et 21 (une
// cellule d'Azur qui perdait au contact, morte près de ta Morsure), 7 et 24 (ses Appels sur tes flocons).
// Mutations qui doivent faire échouer un essai (tools/sondes/mutations-163b.mjs) : la dernière baisse au lieu de la plus forte ; une baisse sans
// coupe ni Morsure attribuée ; ce qu'elle mange attribué à une coupe ; une Morsure loin de la mort ; un flocon tenu qu'elle ne vise pas ; la
// ligne dite d'une défaite.
// (Contre-épreuve de 163 b, docs/v2/s1/contre-163b.md.) D2 : la ligne est celle de la « Victoire par la faim », jamais d'une victoire en pressant
// son cœur ; les trames d'une victoire finissent donc par ses 6 s sans flocon (forme d'avant : la carte était dite sans qu'aucune merci n'ait
// été vue). D3 : aucun plancher en S ; ce qu'elle mange se reconnaît à son rythme. D4 : un autre cœur n'est pas une baisse.
// (Décision 165 b, cahier § 0.47.) Une victoire par la faim dit toujours ce qui a compté : sans coupe, ni Morsure, ni flocon visé, les flocons
// que chacun tenait (SANS). Les essais d'une victoire par la faim qui attendaient l'absence de ligne attendent cette ligne-là (forme d'avant :
// `null`, la carte se taisait 25 fois sur 40) ; ce qu'ils gardent n'a pas changé : rien n'est attribué à une coupe qui n'a rien pris.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/logique/trame-format.js';
import { CONDUITE } from '../src/logique/rivales/rivale.js';
import { SCALAIRES } from '../src/logique/parametres.js';
import { TENU_MIN } from '../src/logique/tenue.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { creerSuiviAzur, suivreAzur } from '../src/interface/vue-ecran.js';
import { carteFinLieuModele } from '../src/interface/ecran-j2.js';
import { rangLieu } from '../src/interface/textes/campagne.js';
import { ligneMarque } from '../src/interface/textes/ressenti.js';
import { trameEveil, segment, goutte } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';
import { rejouerNeuf, lecteurDuMonde } from './aides/rejeu-neuf.mjs';
import { lireLieu } from './aides/s1.mjs';

const CORPS = [...goutte(52, 52), ...segment(55, 52, 68, 52)], CORPS_AZUR = segment(74, 60, 92, 60).map(([x, y]) => [x, y, 2]);
// (Refondu, décision 170 c, cahier § 0.52 : la carte dit « tu tenais », le compte est celui de sa faim ; « tu tiens » avant, démenti 2 fois sur 32.)
/** (165 b) La ligne d'une victoire par la faim où rien d'autre n'a compté : les deux flocons tenus de ces trames, et aucun à Azur. */
const SANS = 'Ce qui a compté : tu tenais 2 flocons, Azur aucun. Elle n\'avait plus de quoi manger.';
const TENU = 1, LIBRE = 0, FLOCONS = [{ numero: 0, x: 52, y: 52, tenu: TENU }, { numero: 1, x: 66, y: 52, tenu: TENU }, { numero: 2, x: 60, y: 60, tenu: LIBRE }].map(f => ({ reste: 300, resteInitial: 300, rayon: 3, ...f }));
/** Une trame de Premier contact : les vivres de son cœur (`coeur`, son rang ; `flocons`, un bit par flocon qui le nourrit), le compte de sa merci [pas, siège], la fin du jeton qu'immobilise ta coupe, ta Morsure posée, une cellule `perd` au contact, une autre `morte`, ses Appels. */
// (165 b : `azur`, ses cellules montrées ; `lambeau`, celles qu'aucun de ses cœurs ne tient plus, la satisfaction à − 1 ; `gisements`)
function lire({ tic, reste, coeur = 0, flocons = 1, merci = [0, 0], coupe = -1, morsure = null, perd = null, morte = null, vise = [], azur = CORPS_AZUR, lambeau = [], gisements = FLOCONS }) {
  const vue = creerLecteur().lire(trameEveil({ corps: CORPS.filter(([x, y]) => !(morte && morte[0] === x && morte[1] === y)), etrangers: azur.filter(([x, y]) => !(morte && morte[0] === x && morte[1] === y)), tic, gisements, jetons: { libres: 2 },
    epingles: morsure ? [{ numero: 4, x: morsure[0], y: morsure[1], t0: 0, type: F.TYPE_MORSURE }] : [], objectif: { id: F.OBJECTIFS.rivale, fin: 6000 },
    s1: { vivres: [74, 60, reste, flocons, 0, coeur] },
    j2: { ...codeAzur(CORPS.length, azur.length), voies: [merci[0], 6, 47, merci[1]],
      contact: (x, y) => (perd && x === perd[0] && y === perd[1] ? perd[2] : 0),
      intentionsAutres: vise.map(([x, y, genre = F.GENRES_INTENTION.appelGisement, tEffet = -1]) => [2, genre, x, y, 0, tEffet]),
      epinglesJetons: [...Array(F.JJ_PREMIERE).fill([F.VIDE]), coupe >= 0 ? [2, coupe, F.CAUSES_JETON.coupeEtrangere] : [0, -1, 0]] } }));
  for (const [x, y] of lambeau) vue.cellules[F.CE_LARGEUR * (y * vue.W + x) + F.CE_SAT] = F.SAT_LAMBEAU;
  return vue;
}
/** La trame où sa merci est menée au bout, 6 s après la dernière : par la faim (assiégée), ou en pressant son cœur. */
const FAIM = [6, F.VO_ASSIEGEE], PRESSION = [6, 0], fin = (trames, merci) => ({ tic: trames.at(-1).tic + 60, reste: trames.at(-1).reste, coeur: trames.at(-1).coeur, coupe: trames.at(-1).coupe, merci });
/**
 * Les lignes de la carte de fin après l'en-tête, la partie ayant montré ces trames, puis sa merci (`merci` ; null : jamais vue) ; `choix` : ce
 * que le joueur a fait d'Azur.
 */
function carte(trames, cause = 'objectif', lieu = 'contact', { merci = FAIM, choix = 'epargnee' } = {}) {
  const s = creerSuiviAzur();
  for (const t of merci ? [...trames, fin(trames, merci)] : trames) suivreAzur(lire(t), s);
  const c = carteFinLieuModele({ rang: rangLieu(lieu), cause, tic: 5999, pic: 170, choix, azur: s });
  for (const t of c.lignes) { const m = relever(t); assert.deepEqual(m, [], decrireManques(t, m)); }
  return c.lignes.slice(3);
}
const compte = (...x) => { const l = carte(...x).filter(t => /compté/.test(t)); assert.ok(l.length <= 1, `une seule ligne : ${l.join(' | ')}`); return l[0] ?? null; };
const COUPE = { tic: 1370, reste: 730 }, APRES = [{ tic: 1372, reste: 729, coupe: 1552 }, { tic: 1379, reste: 222, coupe: 1552 }];

test('163 (j) : rejouée, sa partie de la graine 13 dit sa coupe de 2:18, et aucune des trois autres', () => {
  const s = creerSuiviAzur(), baisses = [];
  let lire13 = null, avant = -1;
  rejouerNeuf(13, { suivre(m) { lire13 ??= lecteurDuMonde(m); const v = lire13(), r = v.vivres[F.VI_RESTE]; suivreAzur(v, s); if (avant - r >= CONDUITE.bouchee) baisses.push([v.tic, avant - r]); avant = r; } });
  assert.equal(baisses.length, 1, `une seule de ses quatre coupes lui a pris un flocon : ${JSON.stringify(baisses)}`);
  const l = carteFinLieuModele({ rang: rangLieu('contact'), cause: 'objectif', tic: 3090, pic: 170, choix: 'epargnee', azur: s }).lignes.filter(t => /compté/.test(t));
  assert.deepEqual(l, [`Ce qui a compté : ta coupe de 2:18 (− ${baisses[0][1]} S pour Azur).`]);
  assert.ok(baisses[0][1] > 450 && baisses[0][1] < 560, `son compteur est tombé de 507 S à l'écran : ${baisses[0][1]}`);
});

test('163 (j) : la plus forte baisse en une fois, d\'une coupe ou d\'une Morsure, dite avec son heure et ce qu\'elle a pris', () => {
  assert.equal(compte([COUPE, ...APRES]), 'Ce qui a compté : ta coupe de 2:18 (− 507 S pour Azur).');
  // une seconde coupe, moins forte, ne la remplace pas ; plus forte, si
  const suite = reste => [{ tic: 2000, reste: 900, coupe: 1552 }, { tic: 2001, reste: 899, coupe: 2181 }, { tic: 2009, reste, coupe: 2181 }];
  assert.equal(compte([COUPE, ...APRES, ...suite(600)]), 'Ce qui a compté : ta coupe de 2:18 (− 507 S pour Azur).');
  assert.equal(compte([COUPE, ...APRES, ...suite(40)]), 'Ce qui a compté : ta coupe de 3:21 (− 859 S pour Azur).');
  // une cellule d'Azur meurt contre ta Morsure, et son cœur perd un flocon
  const mord = [{ tic: 900, reste: 500, morsure: [78, 60], perd: [80, 60, 1] }, { tic: 904, reste: 499, morsure: [78, 60], morte: [80, 60] }, { tic: 909, reste: 180, morsure: [78, 60], morte: [80, 60] }];
  assert.equal(compte(mord), 'Ce qui a compté : ta Morsure de 1:31 (− 319 S pour Azur).');
  assert.equal(compte([...mord, COUPE, ...APRES]), 'Ce qui a compté : ta coupe de 2:18 (− 507 S pour Azur).');
});

test('163 (j) : ce que le joueur n\'a pas causé ne se dit pas de lui', () => {
  // ni coupe ni Morsure ; une coupe trop ancienne
  assert.equal(compte([{ tic: 900, reste: 500 }, { tic: 909, reste: 180 }]), SANS);
  assert.equal(compte([COUPE, APRES[0], { tic: 1390, reste: 720, coupe: 1552 }, { tic: 1399, reste: 200, coupe: 1552 }]), SANS);
  // une cellule d'Azur morte trop loin de ta Morsure ; une des tiennes ; une qui perd encore ; une morte sans rien perdre au contact ; une mort trop ancienne
  const mord = (morsure, perd, morte, tic = 909) => compte([{ tic: 900, reste: 500, morsure, perd }, { tic: 901, reste: 499, morsure, morte }, { tic, reste: 180, morsure, morte }]);
  assert.match(mord([78, 60], [80, 60, 3], [80, 60]), /ta Morsure de 1:31/, 'le témoin');
  assert.equal(mord([78, 60], [86, 60, 1], [86, 60]), SANS);
  assert.equal(mord([68, 54], [68, 52, 1], [68, 52]), SANS);
  assert.equal(mord([78, 60], [80, 60, 1], null), SANS);
  assert.equal(mord([78, 60], [80, 60, F.CONTACT_SANS_PERTE], [80, 60]), SANS);
  assert.equal(mord([78, 60], [80, 60, 1], [80, 60], 929), SANS);
  // la coupe a 10 tics pour faire son effet (les corps se recomposent toutes les secondes), pas un de plus
  const apres = tic => compte([{ tic: 1371, reste: 730 }, { tic: 1372, reste: 730, coupe: 1552 }, { tic: tic - 1, reste: 728, coupe: 1552 }, { tic, reste: 228, coupe: 1552 }]);
  assert.match(apres(1382), /ta coupe de 2:18/, 'le témoin'); assert.equal(apres(1383), SANS);
  // une coupe déjà faite quand la page ouvre la partie n'a pas d'heure
  assert.equal(compte([{ tic: 1400, reste: 700, coupe: 1552 }, { tic: 1405, reste: 100, coupe: 1552 }]), SANS);
});

test('163 (j) : la coupe qui gagne se dit, si peu qu\'elle prenne ; ce qu\'elle mange pendant une coupe se reconnaît à son rythme (avant : un plancher de 100 S)', () => {
  // plan « trancher » : graine 13, la coupe tue sa dernière cellule nourrie, à la trame même ; graine 1, neuf tics après
  assert.equal(compte([{ tic: 2219, reste: 98 }, { tic: 2220, reste: 0, coupe: 2400 }]), 'Ce qui a compté : ta coupe de 3:42 (− 98 S pour Azur).');
  assert.equal(compte([{ tic: 5639, reste: 99 }, { tic: 5640, reste: 99, coupe: 5820 }, { tic: 5648, reste: 98, coupe: 5820 }, { tic: 5649, reste: 0, coupe: 5820 }]), 'Ce qui a compté : ta coupe de 9:25 (− 98 S pour Azur).');
  // une Morsure aussi ; une cellule presque vide aussi
  assert.equal(compte([{ tic: 900, reste: 93, morsure: [78, 60], perd: [80, 60, 1] }, { tic: 904, reste: 93, morsure: [78, 60], morte: [80, 60] }, { tic: 909, reste: 0, morsure: [78, 60], morte: [80, 60] }]), 'Ce qui a compté : ta Morsure de 1:31 (− 93 S pour Azur).');
  assert.equal(compte([COUPE, APRES[0], { tic: 1378, reste: 727, coupe: 1552 }, { tic: 1379, reste: 725, coupe: 1552 }]), 'Ce qui a compté : ta coupe de 2:18 (− 2 S pour Azur).');
  // la règle : sur un flocon, elle mange moins d'1 S par tic
  for (const g of lireLieu('contact').gisements) {
    let cellules = 0; for (let y = -g.rayon; y <= g.rayon; y++) for (let x = -g.rayon; x <= g.rayon; x++) if (x * x + y * y <= g.rayon * g.rayon) cellules++;
    assert.ok(cellules * SCALAIRES.absorption[0] / 10 < 1, `flocon ${g.numero} : ${cellules} cellules`);
  }
  // elle mange pendant la coupe : 7 S en 7 tics sur un flocon, 14 sur deux, 1 d'un tic à l'autre ; une trame après un silence de la page
  const mange = (reste, flocons = 1, tic = 1379) => compte([COUPE, { ...APRES[0], flocons }, { tic, reste, flocons, coupe: 1552 }]);
  assert.equal(mange(722), SANS); assert.equal(mange(715, 0b11), SANS); assert.equal(mange(728, 1, 1373), SANS);
  assert.match(mange(721), /− 8 S/); assert.match(mange(714, 0b11), /− 15 S/); assert.match(mange(727, 1, 1373), /− 2 S/);
});

test('163 (j) : un autre cœur, moins nourri, n\'est pas une baisse ; le sien, ensuite, se compte', () => {
  const avant = [{ tic: 2769, reste: 555 }, { tic: 2770, reste: 555, coupe: 2950 }], autre = { tic: 2777, reste: 35, coeur: 1, coupe: 2950 };
  assert.equal(compte([...avant, autre]), SANS, 'le second cœur paraît 7 tics après une coupe sans effet');
  assert.equal(compte([...avant, autre, { tic: 2778, reste: 554, coupe: 2950 }, { tic: 2779, reste: 35, coeur: 1, coupe: 2950 }]), SANS, 'puis le premier, puis le second');
  assert.equal(compte([...avant, autre, { tic: 2779, reste: 0, coeur: 1, coupe: 2950 }]), 'Ce qui a compté : ta coupe de 4:38 (− 35 S pour Azur).');
});

test('163 (j) : la ligne n\'est dite que d\'une victoire par la faim — ni son cœur pressé, ni Azur sans plus une cellule, ni une merci que l\'écran n\'a pas vue', () => {
  const trames = [{ ...COUPE, vise: [[66, 52]] }, ...APRES], dite = options => carte(trames, 'objectif', 'contact', options);
  assert.deepEqual(dite({ merci: FAIM }), ['Azur est restée 6 s sans flocon : à ta merci, tu l\'as épargnée.', 'Ce qui a compté : ta coupe de 2:18 (− 507 S pour Azur).']);
  assert.deepEqual(dite({ merci: FAIM, choix: 'devoree' }), ['Azur est restée 6 s sans flocon : à ta merci, tu l\'as dévorée.', 'Ce qui a compté : ta coupe de 2:18 (− 507 S pour Azur).']);
  // elle a regagné 900 S, puis son cœur est pressé 6 s : la coupe n'y est pour rien
  assert.deepEqual(carte([...trames, { tic: 2000, reste: 900, coupe: 1552 }], 'objectif', 'contact', { merci: PRESSION }), ['Tu as pressé le cœur d\'Azur 6 s : à ta merci, tu l\'as épargnée.']);
  assert.deepEqual(dite({ merci: [5, F.VO_ASSIEGEE], choix: 'aucune' }), ['Azur n\'a plus de cellule.']);
  assert.deepEqual(dite({ merci: null }), ['Tu as épargné Azur.']);
  // sans coupe qui ait compté, le flocon tenu qu'elle visait : la même règle
  assert.deepEqual(carte([trames[0]], 'objectif', 'contact', { merci: PRESSION }), ['Tu as pressé le cœur d\'Azur 6 s : à ta merci, tu l\'as épargnée.']);
});

test('163 (j) : sans coupe ni Morsure qui ait compté, les flocons tenus qu\'elle visait', () => {
  const a = { tic: 900, reste: 500 };
  assert.equal(compte([{ ...a, vise: [[66, 52]] }]), 'Ce qui a compté : tu tenais un flocon qu\'elle visait.');
  // deux flocons, visés l'un après l'autre ; le même visé deux fois compte une fois ; un flocon libre, une étendue, une annonce : non
  assert.equal(compte([{ ...a, vise: [[66, 52]] }, { tic: 950, reste: 480, vise: [[53, 52]] }, { tic: 990, reste: 470, vise: [[66, 53], [60, 60], [40, 40]] }]), 'Ce qui a compté : tu tenais 2 flocons qu\'elle visait.');
  assert.equal(compte([{ ...a, vise: [[60, 60], [66, 52, F.GENRES_INTENTION.morsure], [52, 52, F.GENRES_INTENTION.appelGisement, 960]] }]), SANS);
  // une coupe qui a compté passe devant
  assert.match(compte([{ ...COUPE, vise: [[66, 52]] }, ...APRES]), /ta coupe/);
});

test('163 (j) : la ligne suit ce que tu as fait d\'Azur, à la victoire de Premier contact seulement ; une partie recommencée repart de rien', () => {
  // (refondu, D2 ; forme d'avant : la première ligne était « Tu as épargné Azur. », la carte étant dite sans que sa merci ait été vue)
  assert.deepEqual(carte([COUPE, ...APRES]), ['Azur est restée 6 s sans flocon : à ta merci, tu l\'as épargnée.', 'Ce qui a compté : ta coupe de 2:18 (− 507 S pour Azur).']);
  assert.equal(compte([COUPE, ...APRES], 'finDatee'), null); assert.equal(compte([COUPE, ...APRES], 'plusDeCellule'), null);
  assert.equal(compte([COUPE, ...APRES], 'objectif', 'detour'), null);
  assert.equal(compte([COUPE, ...APRES, { tic: 10, reste: 900 }]), SANS);
  assert.equal(compte([{ tic: 900, reste: 500, vise: [[66, 52]] }, { tic: 10, reste: 900 }]), SANS, 'les flocons qu\'elle visait avant sont oubliés');
});

// ---- Décision 165 (b) : une victoire par la faim dit toujours ce qui a compté.
const DISQUE = (x0, y0) => { const l = []; for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) if (x * x + y * y <= 9) l.push([x0 + x, y0 + y, 2]); return l; };
const flocon = (numero, x, y, o = {}) => ({ numero, x, y, reste: 300, resteInitial: 300, rayon: 3, tenu: LIBRE, ...o });
const A1 = [80, 40], A2 = [80, 80], AZUR = [...CORPS_AZUR, ...DISQUE(...A1)];   // (un second cœur d'Azur, ailleurs, tient encore son flocon : le premier est assiégé)
const MIENS = n => Array.from({ length: n }, (_, k) => flocon(k, 20 + 8 * k, 20, { tenu: TENU }));
/** La ligne quand la dernière trame de sa merci par la faim montre ceci. */
const fini = (o, avant = {}) => compte([{ tic: 3000, reste: 10 }, { tic: 3060, reste: 0, merci: FAIM, ...avant }, { tic: 3090, reste: 0, merci: FAIM, ...o }], 'objectif', 'contact', { merci: null });

test('165 (b) : sans coupe, ni Morsure, ni flocon visé, la victoire par la faim dit les flocons que chacun tient, à la dernière trame de sa merci', () => {
  assert.equal(fini({ gisements: MIENS(5) }), 'Ce qui a compté : tu tenais 5 flocons, Azur aucun. Elle n\'avait plus de quoi manger.');
  assert.equal(fini({ gisements: MIENS(1) }), 'Ce qui a compté : tu tenais un flocon, Azur aucun. Elle n\'avait plus de quoi manger.');
  assert.equal(fini({ gisements: [...MIENS(5), flocon(5, ...A1)], azur: AZUR }), 'Ce qui a compté : tu tenais 5 flocons, Azur 1. Elle n\'avait plus de quoi manger.');
  // la dernière trame de sa merci, pas la première ; ni celle d'après, son compte retombé
  assert.equal(fini({ gisements: MIENS(3) }, { gisements: MIENS(5) }), 'Ce qui a compté : tu tenais 3 flocons, Azur aucun. Elle n\'avait plus de quoi manger.');
  assert.equal(compte([{ tic: 3060, reste: 0, merci: FAIM, gisements: MIENS(3) }, { tic: 3090, reste: 5, merci: [0, 0], gisements: MIENS(5) }], 'objectif', 'contact', { merci: null }), 'Ce qui a compté : tu tenais 3 flocons, Azur aucun. Elle n\'avait plus de quoi manger.');
});

test('165 (b) : « tenu » se compte pour elle comme pour toi : 8 cellules au moins, qu\'un cœur tient, sur un flocon révélé qui n\'est pas vide', () => {
  const siens = (o = {}, azur = AZUR, lambeau = []) => /Azur (aucun|\d+)\./.exec(fini({ gisements: [...MIENS(5), flocon(5, ...A1, o)], azur, lambeau }))[1];
  assert.equal(siens(), '1', 'le témoin');
  assert.equal(siens({ reste: 0 }), 'aucun', 'un flocon vide'); assert.equal(siens({ numero: F.VIDE }), 'aucun', 'un flocon jamais vu');
  const disque = DISQUE(...A1), n = k => [...CORPS_AZUR, ...disque.slice(0, k)];
  assert.equal(siens({}, n(F.TENU_MIN)), '1'); assert.equal(siens({}, n(F.TENU_MIN - 1)), 'aucun', 'sept cellules ne tiennent pas');
  assert.equal(siens({}, AZUR, disque), 'aucun', 'un lambeau, qu\'aucun de ses cœurs ne tient plus'); assert.equal(siens({}, AZUR, disque.slice(0, disque.length - F.TENU_MIN)), '1');
  assert.equal(siens({}, [...CORPS_AZUR, ...DISQUE(A1[0] + 9, A1[1])]), 'aucun', 'à côté du flocon');
  assert.equal(TENU_MIN, F.TENU_MIN, 'un seul nombre, la logique et l\'écran'); assert.equal(F.TENU_MIN, 8);
  // un flocon que tu tiens ne compte pas pour elle, un flocon libre pour personne
  assert.equal(fini({ gisements: [...MIENS(2), flocon(5, ...A1), flocon(6, ...A2)], azur: CORPS_AZUR }), SANS);
});

test('165 (b) : si tu n\'en tiens pas plus qu\'elle, la carte dit seulement qu\'elle n\'a plus trouvé de quoi manger', () => {
  const PLUS_RIEN = 'Ce qui a compté : Azur n\'a plus trouvé de quoi manger.', deux = [...AZUR, ...DISQUE(...A2)], siens = [flocon(5, ...A1), flocon(6, ...A2)];
  assert.equal(fini({ gisements: [flocon(0, 20, 20)] }), PLUS_RIEN, 'aucun à personne');
  assert.equal(fini({ gisements: [...MIENS(1), siens[0]], azur: AZUR }), PLUS_RIEN, 'un partout'); assert.equal(fini({ gisements: [...MIENS(1), ...siens], azur: deux }), PLUS_RIEN, 'un à toi, deux à elle');
  assert.equal(fini({ gisements: [...MIENS(3), ...siens], azur: deux }), 'Ce qui a compté : tu tenais 3 flocons, Azur 2. Elle n\'avait plus de quoi manger.');
});

test('165 (b) : une coupe, une Morsure ou un flocon visé passe devant ; son cœur pressé 6 s n\'a pas de ligne ; une partie recommencée oublie les flocons', () => {
  const g = { gisements: MIENS(5) };
  assert.equal(compte([COUPE, ...APRES, { tic: 1440, reste: 0, coupe: 1552, merci: FAIM, ...g }], 'objectif', 'contact', { merci: null }), 'Ce qui a compté : ta coupe de 2:18 (− 507 S pour Azur).');
  assert.equal(compte([{ tic: 900, reste: 500, vise: [[66, 52]] }, { tic: 960, reste: 0, merci: FAIM, ...g }], 'objectif', 'contact', { merci: null }), 'Ce qui a compté : tu tenais un flocon qu\'elle visait.');
  assert.equal(compte([{ tic: 900, reste: 500, ...g }], 'objectif', 'contact', { merci: PRESSION }), null);
  const s = creerSuiviAzur(); suivreAzur(lire({ tic: 3060, reste: 0, merci: FAIM, ...g }), s); suivreAzur(lire({ tic: 5, reste: 900 }), s);
  assert.deepEqual([s.compte.tiens, s.compte.siens], [0, 0]);
});

test('163 (j) : la marque de Sobriété dit « sans coupe dans ton propre corps », et non « gagné sans couper ton corps »', () => {
  assert.equal(ligneMarque(4, 11), 'Sobriété + 1 : sans coupe dans ton propre corps');
});
