// Cahier du jalon 3, § 0.41, décision 159 (b) : la carte de défaite de Premier contact dit la vraie cause.
// Les deux défaites des vingt campagnes du 24/12 disaient « Ton organisme n'a plus de cellule. » (campagne 3 : Azur avait pressé
// le cœur du joueur 6 s, puis l'avait dévoré) et « Azur n'a été ni épargnée ni dévorée. » (campagne 19 : Azur avait été à la merci du
// joueur, et son cœur était mort avant le choix). Le suivi d'Azur (suivreAzur, vue-ecran.js) garde, de trame en trame, sa plus
// longue suite de pas de merci et sa voie (champ 47), la fin de sa merci (merciLeve) et qui a dévoré le joueur (devore) ; la
// carte (fins.js) en tire une seule ligne de cause, puis « Pour gagner : … ». Sans ces faits, elle garde ses lignes d'avant.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/logique/trame-format.js';
import { MERCI } from '../src/logique/traiter.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { creerSuiviAzur, suivreAzur } from '../src/interface/vue-ecran.js';
import { carteFinLieuModele } from '../src/interface/ecran-j2.js';
import { rangLieu } from '../src/interface/textes/campagne.js';
import { creerPartie, avancerPartie, prendreTrame, rendreTrame } from '../src/jeu/partie.js';
import { relever, decrireManques } from './aides/lexique.mjs';
import { lireLieu } from './aides/s1.mjs';

const P = creerPartie(lireLieu('contact'), { graine: 1 }); avancerPartie(P, 60);
const T = prendreTrame(P), VUE = creerLecteur().lire(T.buffer.slice(0)); rendreTrame(P, T.buffer);
// (refondu à la décision 162 g ; formes d'avant : « Pour gagner : prive Azur de flocons, 6 s de suite ; à ta merci, choisis. Ou tue toutes ses cellules. »,
// et « Azur a toujours gardé un flocon. » pour une Azur jamais privée : la carte compte maintenant les flocons qui l'ont nourrie, champ 51)
// (refondu, décision 195 c : sous un geste, le but seul, et rien quand la cause dit déjà les 6 s. Forme d'avant, sous toute défaite : « Pour gagner : trois façons. Prends ses
// flocons avant elle, tranche à la Lame le bras qui la nourrit, ou presse son cœur. Après 6 s de suite, elle est à ta merci : choisis. »)
// (refondu, lot T2b-7, décision 210-1 : un compte pressé redescend, il ne repart plus de zéro : « de suite » ne se dit que du siège. Formes d'avant, ici et plus bas : « 6 s de suite sans flocon ou le cœur pressé. »,
// « Azur a pressé ton cœur 6 s de suite, puis l'a dévoré », « Tu as pressé le cœur d'Azur 2 s : il en faut 6 de suite. »)
// (refondu à T3-3, retouche de la décision 250 : une cause, « Ce qui a manqué : … », puis un seul geste, chacun sur sa ligne ; tests/temps-194.test.mjs. Formes d'avant : « Pour gagner : mets Azur à ta merci, 6 s de suite sans flocon, ou le
// cœur pressé 6 s. » sous le geste ; « Tu ne voyais pas son cœur : pose un Appel vers elle, pour voir quoi trancher. » ; « À la fin, elle mangeait sur un flocon. »)
// (refondu, décision 194 e : la carte dit ce qui a manqué et un geste. Forme d'avant : « Azur a mangé jusqu'au bout, sur un seul flocon. ». Ces trames sont toutes celles du
// tic 60, son cœur caché, et sans le départ : la carte ne dit pas depuis quand ; les façons de perdre, une à une : tests/temps-194.test.mjs)
const JAMAIS = 'Azur mangeait encore sur un flocon.', CACHE = ['Ce qui a manqué : tu ne voyais pas son cœur.', 'Pour gagner : pose un Appel vers elle, puis coupe ce qui la nourrit.'];
/** Une trame : Azur (organisme 2) vue, son compte de pas `k`, assiégée ou non, et les événements du tic ; `coeur` : son cœur au champ 51 (−1 : aucun). */
function trame({ k = 0, siege = true, reste = 40, ev = [], pas = MERCI.pas, coeur }) {
  const v = {}; for (const [c, x] of Object.entries(VUE)) v[c] = ArrayBuffer.isView(x) ? x.slice() : x;
  const b = F.SO_LARGEUR; v.souches.fill(0, b, 2 * b);
  v.souches[b + F.SO_NUMERO] = 2; v.souches[b + F.SO_SOUCHE] = F.SOUCHE_AZUR; v.souches[b + F.SO_ETAT] = F.SO_VIVANT; v.souches[b + F.SO_CELLULES] = reste;
  v.voies[F.VO_PRESSION] = k; v.voies[F.VO_PAS] = pas; v.voies[F.VO_RESTE] = reste; v.voies[F.VO_SIEGE] = (siege ? F.VO_ASSIEGEE : 0) | ((siege ? k : 0) + 1) << F.VO_FAIMS;   // (refondu, 194, point 4 : la règle dit combien de ces pas sont de la faim. Forme d'avant : le siège seul)
  if (coeur !== undefined) v.vivres[F.VI_COEUR] = coeur;
  v.evenements.fill(0);
  ev.forEach(([type, a1, a2, a3 = 0], r) => { const o = r * F.EV_LARGEUR; v.evenements[o + F.EV_TYPE] = F.EVENEMENTS[type]; v.evenements[o + F.EV_A1] = a1; v.evenements[o + F.EV_A2] = a2; v.evenements[o + F.EV_A3] = a3; });
  return v;
}
/** La carte de fin (titre, lignes après l'en-tête) d'une partie qui a montré ces trames. */
function carte(cause, trames) {
  const s = creerSuiviAzur(); for (const t of trames) suivreAzur(trame(t), s);
  const c = carteFinLieuModele({ rang: rangLieu('contact'), cause, tic: 5999, pic: 170, choix: s.choix, azur: s });
  for (const t of [c.titre, ...c.lignes]) { const m = relever(t); assert.deepEqual(m, [], decrireManques(t, m)); }
  return { titre: c.titre, lignes: c.lignes.slice(3) };
}

test('159 (b) : dévoré par Azur, la carte le dit, avec la durée de la règle et la parade ; un corps mort autrement garde sa ligne', () => {
  const devore = { ev: [['coeurPerdu', 0, 6342, 1], ['devore', F.JOUEUR, 2], ['organismeMort', F.JOUEUR, 0]] };
  for (const cause of ['plusDeCellule', 'plusDeCoeur']) {
    const c = carte(cause, [{ k: 2 }, devore]);
    assert.equal(c.titre, 'Cœur dévoré');
    assert.deepEqual(c.lignes, ['Azur a pressé ton cœur 6 s, puis l\'a dévoré, et ton corps avec.', 'Pour gagner : tranche à la Lame ce qui presse ton cœur, sans attendre.']);
  }
  assert.match(carte('plusDeCellule', [devore].map(t => ({ ...t, pas: 9 }))).lignes[0], /pressé ton cœur 9 s, puis/, 'le nombre vient de la règle (VO_PAS)');
  const autre = carte('plusDeCellule', [{ k: 2 }, { ev: [['organismeMort', F.JOUEUR, 0]] }]);
  assert.notEqual(autre.titre, 'Cœur dévoré'); assert.equal(autre.lignes[0], 'Ton organisme n\'a plus de cellule.');
  // Azur dévorée par le joueur, ou le joueur dévoré par une autre souche : pas cette ligne
  assert.notEqual(carte('plusDeCellule', [{}, { ev: [['devore', F.JOUEUR, 3]] }]).titre, 'Cœur dévoré');
});

const COMPTE = 'Ce qui a compté : tu tenais un flocon, et Azur ne mangeait plus sur aucun.';
test('159 (b) : le temps écoulé, la carte dit jusqu\'où tu es allé : jamais, k s sur 6 par le siège ou par la pression', () => {
  const l = (trames, suite = CACHE) => { const c = carte('finDatee', trames); assert.equal(c.titre, 'Temps écoulé'); assert.deepEqual(c.lignes.slice(1), suite); return c.lignes[0]; };
  assert.equal(l([{ k: 0, siege: false }, { k: 0, siege: false }]), JAMAIS);
  assert.equal(l([{ k: 1 }, { k: 2 }, { k: 3 }, { k: 4 }, { k: 0, siege: false }, { k: 2 }, { k: 0, siege: false }]), 'Azur n\'a été privée de flocons que 4 s : il en faut 6 de suite.', 'la plus longue suite, pas la dernière');
  assert.equal(l([{ k: 1, siege: false }, { k: 2, siege: false }, { k: 0, siege: false }]), 'Tu as pressé le cœur d\'Azur jusqu\'à 2 s : il en faut 6.');
  assert.match(l([{ k: 4, pas: 8 }, { k: 0, pas: 8 }]), /il en faut 8 de suite/, 'le nombre vient de la règle'); assert.match(l([{ k: 4, pas: 8 }], ['Ce qui a manqué : 4 s de plus.', 'Pour gagner : fais la même chose plus tôt.']), /depuis 4 s : il en faut 8\./, 'et quand il court encore');
  // (T3-3 : ajouté ; jamais privée, et son cœur illisible à la fin : la carte garde une ligne vraie. La mutation B10 de la table 159 n'était plus prise ici depuis la décision 194 e)
  assert.match(carte('finDatee', [{ k: 0, siege: false }, { k: 0, siege: false, coeur: -1 }]).lignes[0], /^Azur a mangé jusqu'au bout, sur un seul flocon\.$/);
});

test('159 (b) : Azur a été à ta merci, puis ne l\'a plus été : son cœur mort avant ton choix, ou le temps du choix passé', () => {
  const l = trames => { const c = carte('finDatee', trames).lignes; if (c[0] === JAMAIS) return c[0]; assert.deepEqual(c.slice(1), [CHOISIS]); return c[0]; }, merci = { k: 6, ev: [['coeurAMerci', 0, 2, F.JOUEUR]] }, CHOISIS = 'Pour gagner : choisis Dévorer ou Épargner tant que le temps est arrêté.';   // (refondu, 194 e : le geste. Forme d'avant : la cause seule)
  assert.equal(l([merci, { k: 6 }, { k: 0, ev: [['merciLeve', -1, 2]] }, { k: 3 }]), `Azur a été à ta merci, mais son cœur est mort avant ton choix.`);
  assert.equal(l([merci, { k: 0, ev: [['merciLeve', 0, 2]] }]), `Azur a été à ta merci, mais tu n'as pas choisi à temps.`);
  assert.equal(l([merci, { k: 6 }]), `Azur a été à ta merci, mais tu n'as pas choisi à temps.`, 'encore à merci quand le temps s\'écoule');
  // la merci d'Azur sur ton cœur, levée, n'est pas celle-là
  assert.equal(l([{ k: 0, siege: false, ev: [['merciLeve', 0, F.JOUEUR]] }]), JAMAIS);
});

test('160 (j) : la carte de victoire dit pourquoi Azur était à merci — sans flocon, ou son cœur pressé — puis ton choix ; sans plus une cellule, la ligne d\'avant', () => {
  // (refondu, décision 165 b : une victoire par la faim dit aussi ce qui a compté, une seconde ligne ; ici, ton flocon tenu. Les autres n'en ont
  // qu'une. Forme d'avant : « assert.equal(x.length, 1) » pour toutes)
  const l = (trames, faim) => { const x = carte('objectif', trames).lignes; assert.deepEqual(x.slice(1), faim ? [COMPTE] : []); return x[0]; };
  const suite = siege => [1, 2, 3, 4, 5, 6].map(k => ({ k, siege })), choix = t => ({ k: 6, ev: [[t, 2, F.JOUEUR]] });
  assert.equal(l([...suite(true), choix('epargne')], true), 'Azur est restée 6 s sans flocon : à ta merci, tu l\'as épargnée.');
  assert.equal(l([...suite(true), choix('devore')], true), 'Azur est restée 6 s sans flocon : à ta merci, tu l\'as dévorée.');
  assert.equal(l([...suite(false), choix('epargne')]), 'Tu as pressé le cœur d\'Azur 6 s : à ta merci, tu l\'as épargnée.');
  assert.match(l([{ k: 8, siege: true, pas: 8 }, { ...choix('epargne'), pas: 8 }], true), /restée 8 s/, 'le nombre vient de la règle (VO_PAS)');
  // la plus longue suite d'un compte manqué ne dit pas la voie de la merci : la dernière, menée au bout, la dit
  assert.match(l([{ k: 4, siege: false }, { k: 0, siege: false }, ...suite(true), choix('epargne')], true), /sans flocon/);
  assert.equal(l([...suite(true), { k: 0, reste: 0, ev: [['organismeMort', 2, 0]] }]), 'Azur n\'a plus de cellule.');
  // un compte que l'écran n'a pas vu mené au bout : aucune voie inventée
  assert.equal(l([{ k: 3 }, { ...choix('epargne'), k: 3 }]), 'Tu as épargné Azur.');
});

// Décision 176 (§ 0.58) : le dernier cœur d'Azur mort, le joueur a gagné, qu'il ait eu le temps de choisir ou non. La carte le dit, avec ses mots à elle.
test('décision 176 : le cœur d\'Azur mort sans choix, la carte de victoire le dit, et ce qui a compté si elle mourait de faim ; ni « épargnée », ni « dévorée »', () => {
  const l = trames => carte('objectif', trames).lignes, suite = siege => [1, 2, 3, 4, 5, 6].map(k => ({ k, siege })), coeur = (c, t = {}) => ({ ...t, coeur: c });
  const mort = { k: 0, siege: false, ev: [['merciLeve', -1, 2]], coeur: -1 };
  assert.deepEqual(l([...suite(true).map(t => coeur(0, t)), mort]), ['Le dernier cœur d\'Azur est mort.', COMPTE]);
  assert.deepEqual(l([...suite(false).map(t => coeur(0, t)), mort]), ['Le dernier cœur d\'Azur est mort.'], 'pressé, pas affamé : rien de plus');
  assert.deepEqual(l([coeur(0, { k: 1 }), { k: 0, siege: false, coeur: -1 }]).slice(0, 1), ['Le dernier cœur d\'Azur est mort.'], 'sans avoir été à merci');
  // (seconde relecture, R3) un seul pas de siège, puis son cœur meurt au contact : rien ne dit qu'elle mourait de faim
  assert.deepEqual(l([coeur(0, { k: 1, siege: true }), mort]), ['Le dernier cœur d\'Azur est mort.']);
  // dévorée, son cœur part avec elle : le choix passe devant ; plus une cellule : la ligne d'avant
  assert.equal(l([...suite(true).map(t => coeur(0, t)), { k: 6, ev: [['devore', 2, F.JOUEUR]], coeur: -1 }])[0], 'Azur est restée 6 s sans flocon : à ta merci, tu l\'as dévorée.');
  assert.equal(l([coeur(0), { k: 0, reste: 0, ev: [['organismeMort', 2, 0]], coeur: -1 }])[0], 'Azur n\'a plus de cellule.');
  // jamais un cœur lu au champ 51 (une trame d'avant, un lieu sans `conduite`) : rien n'est inventé
  assert.equal(l([{ k: 0, coeur: -1 }])[0], 'Azur n\'a plus de cellule.');
});

test('159 (b) : une victoire et un lieu sans suivi gardent leurs lignes', () => {
  const s = creerSuiviAzur(); suivreAzur(trame({ k: 6 }), s); suivreAzur(trame({ ev: [['epargne', 2, F.JOUEUR]] }), s);
  assert.deepEqual(carteFinLieuModele({ rang: rangLieu('contact'), cause: 'objectif', tic: 10, pic: 1, choix: s.choix, azur: s }).lignes.slice(3), ['Azur est restée 6 s sans flocon : à ta merci, tu l\'as épargnée.', COMPTE]);   // (160 j ; avant, « Tu as épargné Azur. » ; refondu, 165 b : avant, sans la seconde ligne)
  assert.deepEqual(carteFinLieuModele({ rang: rangLieu('contact'), cause: 'objectif', tic: 10, pic: 1, choix: 'epargnee' }).lignes.slice(3), ['Tu as épargné Azur.'], 'sans suivi, la ligne d\'avant');
  assert.equal(carteFinLieuModele({ rang: rangLieu('contact'), cause: 'finDatee', tic: 10, pic: 1 }).lignes[3], 'Azur n\'a été ni épargnée ni dévorée.');
  // (jamais vue : le champ 47 dit le compte, même sans ligne d'Azur au champ 23)
  assert.equal(carteFinLieuModele({ rang: rangLieu('lampe'), cause: 'finDatee', tic: 10, pic: 1, azur: s }).lignes[3], 'Le flocon riche n\'était pas tenu après la lampe, ou le flocon caché n\'a pas été touché.');
});

test('159 (b), refondu à T3-3 (décision 250 b) : sur la carte de fin, la cause se lit juste sous le titre, le geste après ; le lieu, la durée et le pic viennent en dernier, sur une seule ligne grise', async () => {
  const { creerDocument, chercher, role } = await import('./aides/dom.mjs'), { creerEcranJ2 } = await import('../src/interface/ecran-j2.js'), { creerHud } = await import('../src/interface/hud.js');
  const document = creerDocument(), controle = { bouton: () => true }, hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle });
  hud.disposer(1400, 966); ecran.disposer(1400, 966);
  const s = creerSuiviAzur(); for (const t of [{ k: 2 }, { ev: [['devore', F.JOUEUR, 2]] }]) suivreAzur(trame(t), s);
  const carteDe = { genre: 'lieu', victoire: false, rang: rangLieu('contact'), cause: 'plusDeCellule', tic: 2541, pic: 170, boutons: ['rejouer'], choix: null, azur: s };
  ecran.fin(carteDe);
  const lignes = chercher(role(document.body, 'fin-j2'), e => e.className === 'lignes')[0].children, { lignes: mo, blocs } = carteFinLieuModele(carteDe);
  // (forme d'avant : les lignes dans l'ordre où elles venaient, puis l'en-tête sur trois : « [...mo.slice(3), ...mo.slice(0, 3)] » ; genres : null pour chacune, puis trois fois 'entete')
  assert.deepEqual([...lignes].map(e => e.textContent.replaceAll('\u00a0', ' ')), [...blocs.map(b => b.texte), mo.slice(0, 3).join(' · ')]);
  for (const e of lignes) assert.doesNotMatch(e.textContent, / [;:!?»]/, 'aucune ligne ne commence par une ponctuation');
  assert.match(lignes[0].textContent, /^Azur a pressé ton cœur/);
  assert.deepEqual([...lignes].map(e => e.getAttribute('data-genre')), [...blocs.map(b => b.genre), 'entete']);
  assert.deepEqual([blocs[0].genre, blocs.at(-1).genre], ['premiere', 'geste']);
});
