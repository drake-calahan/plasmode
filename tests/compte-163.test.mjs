// Décision 163 (j) du J3 (cahier, § 0.45) : la carte de fin de Premier contact dit ce qui a compté. Le quatrième joueur neuf est sorti de la
// graine 13 convaincu que ses quatre coupes avaient privé Azur de son flocon ; une seule l'a fait (docs/v2/s1/neuf-s1-1-d.md, l'accroc 5).
// Une seule ligne : la plus forte baisse des vivres de son cœur, en une fois, causée par une coupe ou une Morsure du joueur ; sans elle, les
// flocons tenus qu'Azur visait. Tout se lit dans la trame : champ 51 (les vivres), 35 (une coupe immobilise un jeton), 9 et 21 (une
// cellule d'Azur qui perdait au contact, morte près de ta Morsure), 7 et 24 (ses Appels sur tes flocons).
// Mutations qui doivent faire échouer un essai (tools/sondes/mutations-163b.mjs) : la dernière baisse au lieu de la plus forte ; une baisse sans
// coupe ni Morsure attribuée ; ce qu'elle mange attribué à une coupe ; une Morsure loin de la mort ; un flocon tenu qu'elle ne vise pas ; la
// ligne dite d'une défaite.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/logique/trame-format.js';
import { CONDUITE } from '../src/logique/rivales/rivale.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { creerSuiviAzur, suivreAzur } from '../src/interface/vue-ecran.js';
import { carteFinLieuModele } from '../src/interface/ecran-j2.js';
import { rangLieu } from '../src/interface/textes/campagne.js';
import { ligneMarque } from '../src/interface/textes/ressenti.js';
import * as K from '../src/interface/ce-qui-a-compte.js';
import { trameEveil, segment, goutte } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';
import { rejouerNeuf, lecteurDuMonde } from './aides/rejeu-neuf.mjs';

const CORPS = [...goutte(52, 52), ...segment(55, 52, 68, 52)], CORPS_AZUR = segment(74, 60, 92, 60).map(([x, y]) => [x, y, 2]);
const TENU = 1, LIBRE = 0, FLOCONS = [{ numero: 0, x: 52, y: 52, tenu: TENU }, { numero: 1, x: 66, y: 52, tenu: TENU }, { numero: 2, x: 60, y: 60, tenu: LIBRE }].map(f => ({ reste: 300, resteInitial: 300, rayon: 3, ...f }));
/** Une trame de Premier contact : les vivres de son cœur, la fin du jeton qu'immobilise ta coupe, ta Morsure posée, une cellule `perd` au contact, une autre `morte`, ses Appels. */
function lire({ tic, reste, coupe = -1, morsure = null, perd = null, morte = null, vise = [] }) {
  return creerLecteur().lire(trameEveil({ corps: CORPS.filter(([x, y]) => !(morte && morte[0] === x && morte[1] === y)), etrangers: CORPS_AZUR.filter(([x, y]) => !(morte && morte[0] === x && morte[1] === y)), tic, gisements: FLOCONS, jetons: { libres: 2 },
    epingles: morsure ? [{ numero: 4, x: morsure[0], y: morsure[1], t0: 0, type: F.TYPE_MORSURE }] : [], objectif: { id: F.OBJECTIFS.rivale, fin: 6000 },
    s1: { vivres: [74, 60, reste, 1, 0, 0] },
    j2: { ...codeAzur(CORPS.length, CORPS_AZUR.length), voies: [0, 6, 47, 0],
      contact: (x, y) => (perd && x === perd[0] && y === perd[1] ? perd[2] : 0),
      intentionsAutres: vise.map(([x, y, genre = F.GENRES_INTENTION.appelGisement, tEffet = -1]) => [2, genre, x, y, 0, tEffet]),
      epinglesJetons: [...Array(F.JJ_PREMIERE).fill([F.VIDE]), coupe >= 0 ? [2, coupe, F.CAUSES_JETON.coupeEtrangere] : [0, -1, 0]] } }));
}
/** Les lignes de la carte de fin après l'en-tête, la partie ayant montré ces trames ; `choix` : ce que le joueur a fait d'Azur. */
function carte(trames, cause = 'objectif', lieu = 'contact') {
  const s = creerSuiviAzur();
  for (const t of trames) suivreAzur(lire(t), s);
  const c = carteFinLieuModele({ rang: rangLieu(lieu), cause, tic: 5999, pic: 170, choix: 'epargnee', azur: s });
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
  assert.equal(compte([{ tic: 900, reste: 500 }, { tic: 909, reste: 180 }]), null);
  assert.equal(compte([COUPE, APRES[0], { tic: 1390, reste: 720, coupe: 1552 }, { tic: 1399, reste: 200, coupe: 1552 }]), null);
  // une cellule d'Azur morte trop loin de ta Morsure ; une des tiennes ; une qui perd encore ; une morte sans rien perdre au contact ; une mort trop ancienne
  const mord = (morsure, perd, morte, tic = 909) => compte([{ tic: 900, reste: 500, morsure, perd }, { tic: 901, reste: 499, morsure, morte }, { tic, reste: 180, morsure, morte }]);
  assert.match(mord([78, 60], [80, 60, 3], [80, 60]), /ta Morsure de 1:31/, 'le témoin');
  assert.equal(mord([78, 60], [86, 60, 1], [86, 60]), null);
  assert.equal(mord([68, 54], [68, 52, 1], [68, 52]), null);
  assert.equal(mord([78, 60], [80, 60, 1], null), null);
  assert.equal(mord([78, 60], [80, 60, F.CONTACT_SANS_PERTE], [80, 60]), null);
  assert.equal(mord([78, 60], [80, 60, 1], [80, 60], 929), null);
  // ce qu'elle mange pendant une coupe : moins d'une bouchée
  assert.equal(K.BOUCHEE, CONDUITE.bouchee, 'la bouchée de la règle');
  assert.equal(compte([COUPE, APRES[0], { tic: 1379, reste: 700, coupe: 1552 }]), null);
  // une coupe déjà faite quand la page ouvre la partie n'a pas d'heure
  assert.equal(compte([{ tic: 1400, reste: 700, coupe: 1552 }, { tic: 1405, reste: 100, coupe: 1552 }]), null);
});

test('163 (j) : sans coupe ni Morsure qui ait compté, les flocons tenus qu\'elle visait', () => {
  const a = { tic: 900, reste: 500 };
  assert.equal(compte([{ ...a, vise: [[66, 52]] }]), 'Ce qui a compté : tu tenais un flocon qu\'elle visait.');
  // deux flocons, visés l'un après l'autre ; le même visé deux fois compte une fois ; un flocon libre, une étendue, une annonce : non
  assert.equal(compte([{ ...a, vise: [[66, 52]] }, { tic: 950, reste: 480, vise: [[53, 52]] }, { tic: 990, reste: 470, vise: [[66, 53], [60, 60], [40, 40]] }]), 'Ce qui a compté : tu tenais 2 flocons qu\'elle visait.');
  assert.equal(compte([{ ...a, vise: [[60, 60], [66, 52, F.GENRES_INTENTION.morsure], [52, 52, F.GENRES_INTENTION.appelGisement, 960]] }]), null);
  // une coupe qui a compté passe devant
  assert.match(compte([{ ...COUPE, vise: [[66, 52]] }, ...APRES]), /ta coupe/);
});

test('163 (j) : la ligne suit ce que tu as fait d\'Azur, à la victoire de Premier contact seulement ; une partie recommencée repart de rien', () => {
  assert.deepEqual(carte([COUPE, ...APRES]), ['Tu as épargné Azur.', 'Ce qui a compté : ta coupe de 2:18 (− 507 S pour Azur).']);
  assert.equal(compte([COUPE, ...APRES], 'finDatee'), null); assert.equal(compte([COUPE, ...APRES], 'plusDeCellule'), null);
  assert.equal(compte([COUPE, ...APRES], 'objectif', 'detour'), null);
  assert.equal(compte([COUPE, ...APRES, { tic: 10, reste: 900 }]), null);
});

test('163 (j) : la marque de Sobriété dit « sans coupe dans ton propre corps », et non « gagné sans couper ton corps »', () => {
  assert.equal(ligneMarque(4, 11), 'Sobriété + 1 : sans coupe dans ton propre corps');
});
