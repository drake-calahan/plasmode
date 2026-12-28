// Décision 260 (d) du cahier du J3 (lot T2b-23), « la merci tient parole », la carte de fin de Premier contact : elle distingue tes coupes et tes parades, et nomme ta Morsure et ta pression.
// Les deux joueurs neufs ont lu un compte faux : a, « Tes 3 coupes » pour deux coupes et une parade ; b, « Tes 7 coupes » pour quatre coupes et trois parades, et rien de sa Morsure ni du cœur
// qu'il avait pressé pour gagner. La règle relève (src/logique/coups.js), la trame porte (champ 54), la carte dit.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t2b23.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as F from '../src/logique/trame-format.js';
import { creerMonde, instantane, restaurer, empreinteMonde } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre } from '../src/logique/corps.js';
import { placerCoeur, composerCorps } from '../src/logique/coeur.js';
import { poserGisement } from '../src/logique/sol.js';
import { installerLieu } from '../src/logique/lieux/regle.js';
import { etapeContacts, REGLAGE_CONTACT, CONTACT } from '../src/logique/contact.js';
import { finirMercis } from '../src/logique/traiter.js';
import { creerEcrivain, ecrireTrame } from '../src/logique/trame.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { carte, FAIM, PRESSION } from './aides/carte-194.mjs';

const COUPE = F.GENRES_COUP.coupe, MORSURE = F.GENRES_COUP.morsure, PARADE = F.GENRES_COUP.parade, OBJECTIF = { type: 'rivale', souche: 2, siege: 'sansBreche', breche: { x0: 28, y0: 1, x1: 28, y1: 2 } };
/** Le champ 54 de la trame écrite maintenant. */
function champ({ monde }) {
  const tampon = new ArrayBuffer(F.tailleTrame(monde.L, monde.H)), E = creerEcrivain(monde, [tampon]); ecrireTrame(E, 0); const C = creerLecteur().lire(tampon).coups;
  return { coupes: C[F.CJ_COUPES], tuees: F.tueesDe(C), utiles: F.utilesDe(C), dernier: C[F.CJ_DERNIER_GENRE], fort: F.genreFortDe(C), fortS: C[F.CJ_FORT_S], parades: F.paradesDe(C), pareesTuees: F.pareesTueesDe(C), pareesUtiles: F.pareesUtilesDe(C), mordues: F.morduesDe(C), merci: F.merciDe(C) };
}
const RIEN = { coupes: 0, tuees: 0, utiles: 0, dernier: 0, fort: 0, fortS: 0, parades: 0, pareesTuees: 0, pareesUtiles: 0, mordues: 0, merci: 0 };

/** Azur : son cœur en (30, 20), un bras sur y = 20 jusqu'en x = 48, un flocon au bout ; le joueur dessous. `porteuse` : la case du bras qui porte la coupe qu'elle annonce ; `reliee` : à son cœur. */
function scene({ porteuse = null, reliee = 1, flocon = [46, 20, 2, 10] } = {}) {
  const monde = creerMonde({ largeur: 120, hauteur: 60, graine: 1, notions: ['appel', 'coupe', 'morsure'] }); installerRegles(monde, { structures: false }); monde.etat.acte = 1;
  const joueur = creerCorps(monde, { nom: 'joueur', joueur: true }), azur = creerCorps(monde, { nom: 'azur' }), ix = (x, y) => y * monde.L + x; azur.etatJ2.souche = 2; azur.etatJ2.rivale = true;
  poserGisement(monde, { k: 0, x: flocon[0], y: flocon[1], rayon: flocon[2], quantite: flocon[3], richesse: 1.5 });
  for (let y = 18; y <= 22; y++) for (let x = 28; x <= 32; x++) naitre(monde, azur, ix(x, y), 1); for (let x = 33; x <= 48; x++) naitre(monde, azur, ix(x, 20), 1);
  for (let y = 24; y <= 26; y++) for (let x = 36; x <= 42; x++) naitre(monde, joueur, ix(x, y), 1); placerCoeur(monde, azur, ix(30, 20)); placerCoeur(monde, joueur, ix(39, 26));
  installerLieu(monde, { nom: 'contact', fin: 7200, objectif: OBJECTIF }); monde.etatJ2.lieu.conduite = 1; monde.tic = 999; composerCorps(monde); monde.tic = 1000;
  if (porteuse !== null) { azur.etatJ2.coupe.porteuse = ix(...porteuse); azur.etatJ2.coupe.reliee = reliee; }
  return { monde, joueur, azur, ix };
}
const lame = (s, x) => s.monde.executeurs.couper(s.monde, { type: 'couper', org: 1, x0: x, y0: 24, x1: x, y1: 17, cible: 2 });

test('260 d, trame : le champ 54 garde sa taille ; tes parades, ta Morsure et ta merci sont dans les bits hauts de trois colonnes ; la documentation le dit', () => {
  assert.equal(F.CJ_LARGEUR, 9); assert.deepEqual([COUPE, MORSURE, PARADE], [1, 2, 3]); assert.deepEqual([F.CJ_CEDE, F.CJ_MORD], [1, 2]);
  for (const [a, b, c] of [[0, 0, 0], [32, 11, 3], [4095, 4095, 100], [1, 0, 0]]) { const C = new Int32Array(9); C[F.CJ_TUEES] = F.coupsEnTrame(a, b, c); assert.deepEqual([F.tueesDe(C), F.pareesTueesDe(C), F.merciDe(C)], [a, b, c]); }
  const C = new Int32Array(9); C[F.CJ_UTILES] = F.coupsEnTrame(5000, 9000, 1); assert.deepEqual([F.utilesDe(C), F.paradesDe(C), F.pareesUtilesDe(C)], [4095, 4095, 1], 'au-delà, il s\'arrête sans déborder'); C[F.CJ_FORT_GENRE] = F.coupsEnTrame(MORSURE, 57, 0); assert.deepEqual([F.genreFortDe(C), F.morduesDe(C)], [MORSURE, 57]);
  const doc = readFileSync(new URL('../docs/v2/trame.md', import.meta.url), 'utf8').split('\n').find(l => l.startsWith('| 54 |')); for (const mot of ['paradesDe', 'morduesDe', 'merciDe', 'CJ_CEDE']) assert.ok(doc.includes(mot), mot);
});

test('260 d : une coupe à toi qui tranche la cellule qui portait la sienne, ou la coupe de son cœur, est une parade ; une autre coupe n\'en est pas une', () => {
  const t = scene(); lame(t, 39); assert.deepEqual(champ(t), { ...RIEN, coupes: 1, tuees: 3, utiles: 1, dernier: COUPE, fort: COUPE, fortS: 50 }, 'elle n\'annonçait rien');
  const PAREE = { ...RIEN, coupes: 1, tuees: 3, utiles: 1, dernier: PARADE, fort: PARADE, fortS: 50, parades: 1, pareesTuees: 3, pareesUtiles: 1 };
  const s = scene({ porteuse: [39, 20] }); lame(s, 39); assert.deepEqual(champ(s), PAREE, 'tranchée');
  const loin = scene({ porteuse: [47, 20] }); lame(loin, 39); assert.deepEqual(champ(loin), PAREE, 'coupée de son cœur');
  const ici = scene({ porteuse: [35, 20] }); lame(ici, 39); assert.deepEqual(champ(ici), champ(t), 'elle la porte encore : sa coupe partira');
  // un reste gris n'a pas de chemin à perdre (rivale.js, porter) : il faut le trancher
  const gris = scene({ porteuse: [43, 20], reliee: 0 }); lame(gris, 39); assert.equal(champ(gris).parades, 0); lame(gris, 43); assert.equal(champ(gris).parades, 1);
  // une coupe parée ne l'est qu'une fois : ta seconde coupe, au même tic, est une coupe
  const deux = scene({ porteuse: [39, 20] }); lame(deux, 39); lame(deux, 35); assert.deepEqual([champ(deux).coupes, champ(deux).parades, champ(deux).pareesTuees], [2, 1, 3]);
});

test('260 d : une parade qui ne lui prend rien n\'est qu\'une parade ; et ce que tu as paré ne change rien au monde, et se sauve avec lui', () => {
  const s = scene({ porteuse: [44, 20], flocon: [36, 20, 1, 10] }), e = empreinteMonde(s.monde); lame(s, 44); assert.deepEqual(champ(s), { ...RIEN, coupes: 1, tuees: 3, parades: 1, pareesTuees: 3 });
  const n = scene(), f = empreinteMonde(n.monde); n.azur.etatJ2.coups.parades = 3; n.azur.etatJ2.coups.mordues = 5; n.azur.etatJ2.coups.merci = 3; assert.equal(empreinteMonde(n.monde), f); assert.notEqual(empreinteMonde(s.monde), e, 'témoin');
  const r = scene(); restaurer(r.monde, JSON.parse(JSON.stringify(instantane(s.monde)))); assert.deepEqual(champ(r), champ(s));
  // une sauvegarde d'avant ces colonnes : ses coupes gardent leur nombre, et rien n'y est dit paré
  const v = JSON.parse(JSON.stringify(instantane(s.monde))); for (const o of v.organismes) if (o?.etatJ2) for (const k of ['parades', 'pareesTuees', 'pareesUtiles', 'mordues', 'mordus', 'merci']) delete o.etatJ2.coups[k];
  const q = scene(); restaurer(q.monde, v); assert.deepEqual(champ(q), { ...RIEN, coupes: 1, tuees: 3 });
});

const W = 30, H = 16, la = (x, y) => y * W + x, COEUR = la(10, 7), FORT = 40;
/** Le joueur en x 3..9, Azur en x 10..16, y 5..9, les deux cœurs au front, en (9, 7) et (10, 7) : `couloir`, tes cellules du front que ta Morsure mène (par y). */
function front({ masse = () => 1, couloir = [] } = {}) {
  const monde = creerMonde({ largeur: W, hauteur: H, graine: 2 }); installerRegles(monde, { structures: false }); monde.etat.acte = 1; monde.notions = null; monde.etatJ2.lieu.actes = [];
  const a = creerCorps(monde, { nom: 'joueur', joueur: true, surcharges: { gExploratrice: 0 } }), b = creerCorps(monde, { nom: 'azur', surcharges: { gExploratrice: 0 } }); b.etatJ2.souche = 2; b.etatJ2.rivale = true;
  for (let y = 5; y <= 9; y++) for (let x = 3; x <= 16; x++) { const i = la(x, y); naitre(monde, x <= 9 ? a : b, i, masse(x, y)); monde.phi[0][i] = 0.5; monde.provision[0][i] = 0.2; }
  poserGisement(monde, { k: 0, x: 15, y: 7, rayon: 1, quantite: 50, richesse: 1.5 }); placerCoeur(monde, a, la(9, 7)); placerCoeur(monde, b, COEUR); for (let i = 0; i < monde.N; i++) { a.revele[i] = 1; b.revele[i] = 1; }
  installerLieu(monde, { nom: 'contact', fin: 7200, objectif: OBJECTIF }); monde.etatJ2.lieu.conduite = 1; monde.etatJ2.lieu.actes = []; composerCorps(monde); return { monde, a, b, p: 0, couloir };
}
/** Un pas de contact à l'échelle du cahier. `mord` : ta Morsure est là à ce pas. */
function pas(s, F_, mord = true) {
  const { monde, a, b } = s; monde.tic = 1 + 10 * s.p++; monde.evenements.length = 0; finirMercis(monde); a.livre.fill(0); b.livre.fill(0); a.couloir.fill(0); if (mord) for (const y of s.couloir) a.couloir[la(9, y)] = 1 << b.id;
  for (let y = 5; y <= 9; y++) if (monde.proprio[la(9, y)] === 1) a.livre[la(9, y)] = F_; monde.travail.sK[0].fill(0);
  const garde = { ...REGLAGE_CONTACT }; Object.assign(REGLAGE_CONTACT, { r0: CONTACT.r0, kC: CONTACT.kC, mordant: 1, paroiPerte: 0 }); try { etapeContacts(monde); } finally { Object.assign(REGLAGE_CONTACT, garde); }
}

test('260 d : les cellules que ta Morsure tue se comptent, pas après pas ; celles qui tombent sous tes bras seuls, non', () => {
  const masse = x => (x === 10 ? 0.2 : 1), s = front({ masse, couloir: [7] }); pas(s, FORT); const c = champ(s); assert.ok(c.mordues > 0 && c.mordues < 5, `${c.mordues}`); assert.equal(champ((() => { const t = front({ masse }); pas(t, FORT); return t; })()).mordues, 0);
  const tous = front({ masse, couloir: [5, 6, 7, 8, 9] }); pas(tous, FORT); assert.equal(champ(tous).mordues, 4, 'ses quatre voisines, et son cœur se rend');
});

test('260 d : la règle dit de ta merci si son cœur a cédé avant les six pas, et si ta Morsure le pressait', () => {
  const masse = x => (x === 10 ? 0.2 : 1), un = (o, ...f) => { const s = front(o); for (const [F_, mord] of f) pas(s, F_, mord); return champ(s).merci; }, SIX = k => Array.from({ length: 6 }, (_, i) => [3, i >= k]);
  assert.equal(un({ masse }, [FORT, false]), F.CJ_CEDE); assert.equal(un({ masse, couloir: [7] }, [FORT, true]), F.CJ_CEDE | F.CJ_MORD); assert.equal(un({ masse, couloir: [5] }, [FORT, true]), F.CJ_CEDE, 'elle mord plus loin que son cœur');
  assert.equal(un({ masse: () => 3 }, ...SIX(6)), 0, 'six pas, tes bras seuls'); assert.equal(un({ masse: () => 3 }, ...SIX(6).slice(1)), 0);
  assert.equal(un({ masse: () => 3, couloir: [7] }, ...SIX(0)), F.CJ_MORD); assert.equal(un({ masse: () => 3, couloir: [7] }, ...SIX(3)), F.CJ_MORD, 'la moitié des pas'); assert.equal(un({ masse: () => 3, couloir: [7] }, ...SIX(4)), 0, 'venue à la fin : ce sont tes bras');
});

test('260 d : un cœur qui se rend au premier pas ne garde rien du compte d\'avant : ni ses pas de faim, ni ceux de ta Morsure', () => {
  const s = front({ masse: x => (x === 10 ? 0.2 : 1) }); s.b.etatJ2.coups.faims.fill(4); s.b.etatJ2.coups.mordus.fill(6); pas(s, FORT); assert.equal(champ(s).merci, F.CJ_CEDE);
  const tampon = new ArrayBuffer(F.tailleTrame(s.monde.L, s.monde.H)), E = creerEcrivain(s.monde, [tampon]); ecrireTrame(E, 0); const V = creerLecteur().lire(tampon).voies; assert.deepEqual([V[F.VO_PRESSION], F.faimsDe(V[F.VO_SIEGE])], [6, 0]);
});

// ---- la carte
const FIN = { fort: [COUPE, 2280, 271] }, dites = (coups, o = {}) => { const l = carte([{ tic: 3000, coups }, { tic: 3060, merci: o.merci ?? PRESSION, ...(o.merci === FAIM ? { reste: 0, flocons: 0 } : {}), coups }], o); return o.tout ? l : l.at(-1); };
test('260 d : la carte ne compte pas tes parades parmi tes coupes, et les dit à part', () => {
  assert.equal(dites({ coupes: 7, tuees: 32, utiles: 1, parades: [3, 11, 0], ...FIN }), 'Tes 4 coupes ont tué 21 cellules d\'Azur. Une seule lui a ôté de quoi manger, quand il restait 6:12 (− 271 S). Tu as aussi paré 3 coupes d\'Azur.', 'la partie du joueur neuf b, qui lisait « Tes 7 coupes »');
  assert.equal(dites({ coupes: 3, tuees: 9, utiles: 0, parades: [1, 2, 0] }), 'Tes 2 coupes ont tué 7 cellules d\'Azur, sans rien lui ôter à manger. Tu as aussi paré une coupe d\'Azur.', 'celle du joueur neuf a, « Tes 3 coupes »');
  assert.equal(dites({ coupes: 2, tuees: 5, parades: [2, 5, 0] }), 'Tu as paré 2 coupes d\'Azur.'); assert.equal(dites({ coupes: 1, tuees: 5, parades: [1, 5, 0] }), 'Tu as paré une coupe d\'Azur.');
  assert.equal(dites({ coupes: 2, tuees: 9, parades: [1, 2, 0] }), 'Ta coupe a tué 7 cellules d\'Azur, sans rien lui ôter à manger. Tu as aussi paré une coupe d\'Azur.');
  assert.equal(dites({ coupes: -1, parades: [2, 5, 0] }), 'Tu as paré 2 coupes d\'Azur.', 'une sauvegarde d\'avant : le nombre de tes coupes reste inconnu, pas celui de tes parades');
});

test('260 d : une parade qui lui ôte de quoi manger le dit, à sa place', () => {
  const fort = [PARADE, 2280, 271];
  assert.equal(dites({ coupes: 3, tuees: 9, utiles: 1, parades: [1, 2, 1], fort }), 'Tes 2 coupes ont tué 7 cellules d\'Azur, sans rien lui ôter à manger. Tu as aussi paré une coupe d\'Azur, et lui as ôté de quoi manger, quand il restait 6:12 (− 271 S).');
  assert.equal(dites({ coupes: 3, tuees: 9, utiles: 2, parades: [1, 2, 1], ...FIN }), 'Tes 2 coupes ont tué 7 cellules d\'Azur. Une seule lui a ôté de quoi manger, quand il restait 6:12 (− 271 S). Tu as aussi paré une coupe d\'Azur, et lui as ôté de quoi manger.');
  // l'heure est celle de ta parade : ta coupe, qui lui a pris moins, ne la prend pas
  assert.equal(dites({ coupes: 2, tuees: 9, utiles: 2, parades: [1, 2, 1], fort }), 'Ta coupe a tué 7 cellules d\'Azur et lui a ôté de quoi manger. Tu as aussi paré une coupe d\'Azur, et lui as ôté de quoi manger, quand il restait 6:12 (− 271 S).');
  // ses derniers S, pris par une parade
  const u = { dernier: [PARADE, 2990, 98], fort: [PARADE, 2990, 98] }, l = dites({ coupes: 1, tuees: 2, utiles: 1, parades: [1, 2, 1], ...u }, { merci: FAIM, tout: true });
  assert.deepEqual(l.slice(1), ['Ce qui a compté : ta parade, quand il restait 5:01 (− 98 S pour Azur).', 'Tu as paré une coupe d\'Azur, et lui as ôté de quoi manger.']);
});

test('260 d : la carte nomme ta Morsure par ce qu\'elle a tué ; et avec, ce qu\'elle lui a pris', () => {
  assert.equal(dites({ mordues: 5 }), 'Ta Morsure a tué 5 cellules d\'Azur.'); assert.equal(dites({ mordues: 1 }), 'Ta Morsure a tué 1 cellule d\'Azur.');
  assert.equal(dites({ coupes: 4, tuees: 12, utiles: 1, mordues: 5, ...FIN }), 'Tes 4 coupes ont tué 12 cellules d\'Azur. Une seule lui a ôté de quoi manger, quand il restait 6:12 (− 271 S). Ta Morsure a tué 5 cellules.');
  assert.equal(dites({ mordues: 5, fort: [MORSURE, 904, 319] }), 'Ta Morsure a tué 5 cellules d\'Azur et, quand il restait 8:29, lui a ôté de quoi manger (− 319 S).');
  assert.equal(dites({ coupes: 4, tuees: 12, utiles: 1, mordues: 5, fort: [MORSURE, 904, 319] }), 'Tes 4 coupes ont tué 12 cellules d\'Azur. Une seule lui a ôté de quoi manger. Ta Morsure a tué 5 cellules et, quand il restait 8:29, lui a aussi ôté de quoi manger (− 319 S).');
  assert.equal(dites({ coupes: 7, tuees: 32, utiles: 1, parades: [3, 11, 0], mordues: 5, ...FIN }), 'Tes 4 coupes ont tué 21 cellules d\'Azur. Une seule lui a ôté de quoi manger, quand il restait 6:12 (− 271 S). Ta Morsure a tué 5 cellules. Tu as aussi paré 3 coupes d\'Azur.');
  // perdue, de même
  assert.ok(carte([{ tic: 5999, coups: { mordues: 5 } }], { cause: 'finDatee' }).includes('Ta Morsure a tué 5 cellules d\'Azur.'));
});

test('260 d : la première ligne d\'une victoire dit ta pression, ta Morsure si elle l\'a menée, et si son cœur a cédé avant les six secondes', () => {
  const ligne = (merci, o = {}) => dites({ merci }, { tout: true, ...o })[0];
  assert.equal(ligne(0), 'Tu as pressé le cœur d\'Azur 6 s : à ta merci, tu l\'as épargnée.'); assert.equal(ligne(F.CJ_MORD), 'Tu as pressé le cœur d\'Azur 6 s avec ta Morsure : à ta merci, tu l\'as épargnée.');
  assert.equal(ligne(F.CJ_CEDE, { choix: 'devoree' }), 'Le cœur d\'Azur a cédé à ta pression : à ta merci, tu l\'as dévorée.'); assert.equal(ligne(F.CJ_CEDE | F.CJ_MORD), 'Le cœur d\'Azur a cédé à la pression de ta Morsure : à ta merci, tu l\'as épargnée.');
  // affamée et pressée à la fois, il a cédé : « 6 s sans flocon » y serait faux, et la faim n'a pas compté
  const l = dites({ merci: F.CJ_CEDE, dernier: [COUPE, 2990, 98], fort: [COUPE, 2990, 98] }, { tout: true, merci: [6, F.VO_ASSIEGEE, 3] }); assert.equal(l[0], 'Le cœur d\'Azur a cédé à ta pression : à ta merci, tu l\'as épargnée.'); assert.ok(!l.some(t => t.startsWith('Ce qui a compté')));
  // le compte courait déjà dans une sauvegarde d'avant : ses pas de faim sont inconnus, et la carte ne crédite pas la faim pour autant
  const v = dites({ merci: F.CJ_CEDE, dernier: [COUPE, 2990, 98], fort: [COUPE, 2990, 98] }, { tout: true, merci: [6, F.VO_ASSIEGEE] }); assert.equal(v[0], l[0]); assert.ok(!v.some(t => t.startsWith('Ce qui a compté')), v.join(' '));
  assert.equal(dites({}, { tout: true, merci: FAIM })[0], 'Azur est restée 6 s sans flocon : à ta merci, tu l\'as épargnée.');
});
