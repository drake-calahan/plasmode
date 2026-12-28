// Décision 254 (b), point 7 (cahier du J3, § 0.136), tâche T2b-20 : le titre d'une bulle nomme ce qui arrive au joueur, la rivale par son nom ; la légende garde le nom du dessin. Un joueur neuf, au dédale, lisait
// « Cœur creux dans un rond » au-dessus de « Ton second cœur » : il cherchait un rond. Et le premier cœur d'Azur et son second avaient le même titre.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t2b20.mjs, série T.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { creerPremieres, SIGNES_DITS, VU } from '../src/interface/premieres.js';
import { creerSignes } from '../src/interface/signes.js';
import { LEGENDE_SIGNES, MOT_BRAS_COUPE } from '../src/interface/textes/signes.js';
import { phraseSousTitre, titreBulle } from '../src/interface/textes/titres.js';
import { nomSouche } from '../src/interface/textes/acte1.js';
import { creerRessenti } from '../src/interface/ressenti.js';
import * as F from '../src/interface/lecteur-trame.js';
import { codeAzur } from './aides/gestes-s1.mjs';
import { griser } from './aides/viser-163.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';
import { goutte, segment } from './aides/eveil-trame.mjs';
import { CORPS, AZUR, lire, pageDe } from './aides/signes-206.mjs';

const net = t => (t ?? '').replaceAll('\u00a0', ' ').replaceAll('’', '\''), conforme = t => { const m = relever(net(t)); assert.deepEqual(m, [], decrireManques(t, m)); }, rang = cle => SIGNES_DITS.indexOf(cle), G = F.GENRES_INTENTION, E = F.ETATS_SECOND;
const MOTS_DE_CARTE = ['attend', 'passe', 'bloque'], TITRES = SIGNES_DITS.filter(c => !MOTS_DE_CARTE.includes(c)), DESSIN = /losange|\brond\b|anneau|flèche|croix|ciseaux|gueule|épingle|filet|pierre|chair|tache|parts dorées/i;
/** La bulle de la première fois du signe `cle`, quand il est là depuis une seconde ; `voir(tic, signes)` : la page de cette image. */
function bulle(cle, voir) {
  const signes = creerSignes(), P = creerPremieres({ vus: ~(1 << rang(cle)) & ((1 << SIGNES_DITS.length) - 1) }); let q;
  for (let tic = 300; tic <= 300 + VU + 1; tic++) { q = voir(tic, signes); P.trame(tic, tic / 10, q.signes); }
  const b = P.bulle(); assert.ok(b !== null, `${cle} : la bulle est là`); return { titre: net(b.titre), texte: net(b.texte), souris: net(q.signes.phraseDuSigne(q.signes.premiers[rang(cle)])) };
}
const toute = v => { v.revele.fill(1); return v; }, PART = []; for (let y = 30; y < 36; y++) for (let x = 80; x < 86; x++) PART.push([x, y, 2]);
/** La scène ; `souche` : celle de la rivale en face (2, Azur). */
const vue = (tic, { annonces = [], coeur = [80, 60], vues = AZUR, seconds = [], souche = 2, ...o } = {}) => lire([], { tic, gisements: [], taches: [], etrangers: vues, jetons: { libres: 1 }, s1: { vivres: [...coeur, 60, 32, 0, 0], seconds }, j2: { ...codeAzur(CORPS.length, vues.length), souches: codeAzur(CORPS.length, vues.length).souches.map(l => (l[1] === 2 ? [l[0], souche, ...l.slice(2)] : l)), contact: () => 0, intentionsAutres: annonces }, ...o });

test('254 (b) 7 : tout signe qui a une première fois a un titre qui dit ce que c\'est, jamais le nom de son dessin ; la rivale par son nom ; la légende garde le dessin', () => {
  for (const cle of TITRES) for (const s of [2, 3, 4]) {
    const t = net(titreBulle(cle, s)); assert.ok(t.length > 0 && t.length <= 34, `${cle} : ${t}`); assert.doesNotMatch(t, DESSIN, cle); if (s === 2) conforme(t);
    if (!['avance', 'recule', 'finit', 'second', 'odeur', 'mur', 'plaie'].includes(cle)) assert.ok(t.includes(net(nomSouche(s))), `${cle}, ${s} : ${t}`);
  }
  for (const cle of MOTS_DE_CARTE) assert.equal(titreBulle(cle, 2), null, `${cle} : le mot de la carte est son titre (241 a)`);
  const de = c => net(titreBulle(c, 2)); assert.deepEqual(['avance', 'recule', 'ciseaux', 'mord', 'finit', 'ordreAzur', 'repas', 'presse'].map(de), ['Tu avances ici', 'Tu recules ici', 'Azur va couper', 'Azur mord ici', 'Ta Morsure s\'éteint', 'Ordre d\'Azur', 'Azur mange ici', 'Tu presses le cœur d\'Azur']);
  const dessins = LEGENDE_SIGNES.map(s => s.nom); for (const n of ['Flèche jaune', 'Croix orange', 'Ciseaux', 'Cœur dans un losange', 'Épingle bleue', 'Filet bleu', 'Pierre grise']) assert.ok(dessins.includes(n), n);
});

test('254 (b) 7 : le premier cœur d\'Azur, son second, et celui que tu ne vois plus ont trois titres ; le tien, un quatrième', () => {
  const L = [titreBulle('coeurAzur', 2), titreBulle('secondAzur', 2), titreBulle('coeurPerdu', 2), titreBulle('second')].map(net); assert.deepEqual(L, ['Cœur d\'Azur', 'Second cœur d\'Azur', 'Cœur d\'Azur, hors de vue', 'Ton second cœur']);
  const premier = bulle('coeurAzur', (tic, signes) => pageDe(vue(tic), { signes })), second = bulle('secondAzur', (tic, signes) => pageDe(vue(tic, { coeur: [84, 60], vues: [...AZUR, ...PART], seconds: [[2, E.ne, 82, 32, 0, 36, 1, 1]] }), { signes }));
  assert.deepEqual([premier.titre, second.titre], L.slice(0, 2), 'forme d\'avant : « Cœur dans un losange », les deux');
  assert.equal(second.texte, 'Il ne nourrit que cette part. Le presser ne met pas Azur à ta merci.'); assert.equal(premier.texte, 'Touche-le : sa feuille s\'ouvre.', 'le titre dit déjà « Cœur d\'Azur »'); conforme(premier.texte); assert.equal(premier.souris, 'Cœur d\'Azur.', 'la souris, sans titre, le dit');
  const perdu = bulle('coeurPerdu', (tic, signes) => pageDe(vue(tic, { coeur: [-1, -1] }), { signes, coeurPerdu: 50 * 104 + 80, vuAu: 180 })); assert.equal(perdu.titre, L[2]); assert.match(perdu.texte, /^Vu ici il y a \d+ s\.$/); assert.match(perdu.souris, /^Cœur d'Azur\. Vu ici il y a \d+ s\.$/);
});

test('254 (b) 7 : sur la page, chaque bulle a son titre, et sa phrase ne le redit pas ; la souris garde la phrase entière', () => {
  const page = plus => (tic, signes) => pageDe(vue(tic, plus), { signes }), mure = (tic, signes) => { const v = toute(vue(tic)); for (let y = 40; y <= 46; y++) for (let x = 40; x <= 42; x++) v.proprio[y * v.W + x] = F.PROPRIO_MUR; return pageDe(v, { signes }); };
  const grise = (tic, signes) => pageDe(griser(toute(vue(tic, { coeur: [-1, -1] })), AZUR.slice(0, 10)), { signes }), tache = { taches: [{ numero: 0, cx: 30, cy: 30, rayon: 6, classe: 1 }] };
  // (T2b-23, 260 d) le sol fermé par une coupe : une plaie n'est à personne
  const blesse = (tic, signes) => { const v = toute(vue(tic)); for (let r = 0; r < F.CI_LIGNES; r++) v.mercisCicatrices[(F.CI_PREMIERE + r) * F.MC_LARGEUR] = F.VIDE; v.mercisCicatrices.set([40, 30, 3, 540], F.CI_PREMIERE * F.MC_LARGEUR); for (let y = 29; y <= 31; y++) for (let x = 39; x <= 41; x++) v.porteeLame[y * v.W + x] |= F.PL_SOL_EN_PLAIE; return pageDe(v, { signes }); };
  for (const [cle, voir, titre, texte] of [
    ['ciseaux', page({ annonces: [[2, G.coupeEtrangere, 60, 52, 1, 350]] }), 'Azur va couper', /^Azur te coupe dans \d+ s/], ['mord', page({ annonces: [[2, G.morsure, 60, 52, 1, 340]] }), 'Azur mord ici', /./], ['ordreAzur', page({ annonces: [[2, G.appelEtendue, 60, 40, 0, -1]] }), 'Ordre d\'Azur', /^Son corps pousse vers cette épingle\.$/],
    ['mur', mure, 'Un mur', /^Aucun bras n'y passe\.$/], ['grise', grise, 'Bras coupé d\'Azur', /^(Il use encore|Plus rien ne le relie)/], ['odeur', page(tache), 'Un flocon caché', /^Pose un Appel ici pour le voir\.$/],
    ['plaie', blesse, 'Une plaie', /^Rien ne pousse ici avant \d+ s, tes bras non plus\.$/]]) {
    const b = bulle(cle, voir); assert.equal(b.titre, titre, cle); assert.match(b.texte, texte, cle); conforme(b.titre); conforme(b.texte); assert.equal(b.texte.startsWith(b.titre), false, `${cle} : ${b.texte}`); assert.ok(b.souris.length >= b.texte.length, cle);
  }
  assert.equal(net(phraseSousTitre('odeur', 0, 'Un flocon caché.')), 'Ton Appel y est déjà.', '(242 c) le conseil est suivi'); assert.equal(phraseSousTitre('odeur', 0, null), null); assert.equal(phraseSousTitre('avance', 2, 'Azur perd ici.'), 'Azur perd ici.');
});

test('254 (b) 7 : une autre rivale en face, le titre porte son nom, pas celui d\'Azur', () => {
  const page = plus => (tic, signes) => pageDe(vue(tic, { souche: 3, ...plus }), { signes }), grise = (tic, signes) => pageDe(griser(toute(vue(tic, { souche: 3, coeur: [-1, -1] })), AZUR.slice(0, 10)), { signes }), qui = net(nomSouche(3));
  assert.notEqual(qui, 'Azur');
  for (const [cle, voir] of [['ciseaux', page({ annonces: [[2, G.coupeEtrangere, 60, 52, 1, 350]] })], ['ordreAzur', page({ annonces: [[2, G.appelEtendue, 60, 40, 0, -1]] })], ['grise', grise], ['secondAzur', page({ coeur: [84, 60], vues: [...AZUR, ...PART], seconds: [[2, E.ne, 82, 32, 0, 36, 1, 1]] })]]) {
    const b = bulle(cle, voir); assert.equal(b.titre, net(titreBulle(cle, 3)), cle); assert.ok(b.titre.includes(qui), `${cle} : ${b.titre}`); assert.doesNotMatch(b.titre, /Azur/, cle);
  }
});

test('254 (b) 7 : ton bras coupé : « Azur t\'a coupé » quand c\'est elle, « Bras coupé » sinon ; la croix d\'une rupture sait qui l\'a faite', () => {
  // un tronc vers l'ouest, un Appel au bout ; au tic 300, la cellule (43, 52) tombe : la croix est là
  const tronc = [...goutte(52, 52), ...segment(44, 52, 49, 52)], corps = [...tronc, ...segment(34, 52, 42, 52)], ici = 52 * 104 + 43, ordre = new Array(F.OR_LARGEUR).fill(-1); for (const [k, v] of [[0, 2], [1, 0], [2, 1], [3, 0], [4, 60], [5, 0], [6, 0], [15, 1], [16, 240]]) ordre[k] = v;
  const voir = (azur, memoire = {}) => (tic, signes) => {
    const evenements = tic !== 300 ? [] : azur ? [{ type: F.EVENEMENTS.coupe, a1: 1, a2: 1, a3: 2 << 1 }, { type: F.EVENEMENTS.rupture, a1: 1, a2: ici, a3: F.CAUSES_RUPTURE.coupeEtrangere }] : [{ type: F.EVENEMENTS.rupture, a1: 1, a2: ici, a3: F.CAUSES_RUPTURE.atrophie }];
    const v = lire([], { tic, corps, gisements: [], taches: [], epingles: [{ numero: 3, x: 24, y: 52, t0: 100, type: F.TYPES_EPINGLE.etendue }], s1: { ordres: [ordre] }, evenements, j2: { ...codeAzur(corps.length, AZUR.length), contact: () => 0 } });
    return pageDe(v, { signes, ressenti: memoire.r ??= creerRessenti() });
  };
  const elle = bulle('coupe', voir(true)), autre = bulle('coupe', voir(false)); assert.equal(elle.titre, 'Azur t\'a coupé', 'forme d\'avant : « Croix orange »'); assert.equal(autre.titre, 'Bras coupé'); for (const b of [elle, autre]) { conforme(b.titre); conforme(b.texte); }
  assert.deepEqual([titreBulle('coupe', 2), titreBulle('coupe', 0)].map(net), ['Azur t\'a coupé', net(MOT_BRAS_COUPE)]);
});
