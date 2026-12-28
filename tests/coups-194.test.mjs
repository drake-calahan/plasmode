// Décision 194 (d) du J3 (cahier § 0.76), décision 167 entière (§ 0.49) : ce que tes coups prennent à Azur se mesure au tic même, dans la logique
// (src/logique/coups.js), la trame le porte (champ 54, `coups`), et la carte de fin le dit sans deviner. Avant, l'écran créditait toute baisse des
// vivres de son cœur vue dans les 10 tics d'une coupe : 10 des 93 coupes sans effet essayées par contre-163b-b.md (m1) étaient créditées.
// Ce qu'une coupe prend : le S que ce cœur atteint par son corps juste avant, moins ce qu'il atteint juste après, les cellules coupées ôtées et rien
// d'autre changé. « Les derniers S » : il n'atteint plus rien après. Les essais dus par contre-163b-b.md (m2) : T5, T13, T14, T15, T17.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t2b3b.mjs.
import './aides/contact-avant-253.mjs';   // (décision 253 a) ses parties se rejouent sur le lieu où elles ont été vues ; à importer en premier
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as F from '../src/logique/trame-format.js';
import { creerMonde, instantane, restaurer, empreinteMonde, avancer } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre, nouveauCoeur, mourir } from '../src/logique/corps.js';
import { placerCoeur, composerCorps } from '../src/logique/coeur.js';
import { poserGisement } from '../src/logique/sol.js';
import { installerLieu } from '../src/logique/lieux/regle.js';
import { etapeContacts } from '../src/logique/contact.js';
import { suivreCoupes } from '../src/logique/rivales/rivale.js';
import { creerEcrivain, ecrireTrame } from '../src/logique/trame.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { creerSuiviAzur, suivreAzur } from '../src/interface/vue-ecran.js';
import { carteFinLieuModele } from '../src/interface/ecran-j2.js';
import { rangLieu } from '../src/interface/textes/campagne.js';
import { fabriquerTrame } from './aides/fabrique-trame.mjs';
import { mesurerCoups } from '../tools/sondes/coups-194.mjs';

const OBJECTIF = { type: 'rivale', souche: 2, siege: 'sansBreche', breche: { x0: 28, y0: 1, x1: 28, y1: 2 } };
const RIEN = { coupes: 0, tuees: 0, utiles: 0, dernierGenre: 0, dernierTic: -1, dernierS: 0, fortGenre: 0, fortTic: -1, fortS: 0 };
/** Le relevé neuf, tel que l'état le garde : avec, par ligne de merci, les pas comptés où elle n'avait rien à manger (point 4). */
const NEUF = { ...RIEN, parades: 0, pareesTuees: 0, pareesUtiles: 0, mordues: 0, merci: 0, faims: [0, 0, 0, 0], mordus: [0, 0, 0, 0] };   // (260 d : tes parades, ta Morsure, ta merci)

/** Azur : un corps de 5 × 5 en (28..32, 18..22), son cœur en (30, 20), et un bras sur y = 20 jusqu'en x = 48. Le joueur, dessous, à portée de Lame du
 * bras et de rien d'autre. `flocons` : [x, y, rayon, S par cellule]. L'heure est le tic 1000. */
function scene({ flocons = [[46, 20, 2, 10]], conduite = 1, objectif = OBJECTIF, bras = 48 } = {}) {
  const monde = creerMonde({ largeur: 120, hauteur: 60, graine: 1, notions: ['appel', 'coupe', 'morsure'] });
  installerRegles(monde, { structures: false }); monde.etat.acte = 1;
  const joueur = creerCorps(monde, { nom: 'joueur', joueur: true }), azur = creerCorps(monde, { nom: 'azur' }), L = monde.L, ix = (x, y) => y * L + x;
  azur.etatJ2.souche = 2; azur.etatJ2.rivale = true;
  for (const [x, y, rayon, quantite] of flocons) poserGisement(monde, { k: 0, x, y, rayon, quantite, richesse: 1.5 });
  for (let y = 18; y <= 22; y++) for (let x = 28; x <= 32; x++) naitre(monde, azur, ix(x, y), 1);
  for (let x = 33; x <= bras; x++) naitre(monde, azur, ix(x, 20), 1);
  for (let y = 24; y <= 26; y++) for (let x = 36; x <= 42; x++) naitre(monde, joueur, ix(x, y), 1);
  placerCoeur(monde, azur, ix(30, 20)); placerCoeur(monde, joueur, ix(39, 26));
  if (objectif !== null) installerLieu(monde, { nom: 'contact', fin: 7200, objectif });
  if (conduite !== null) monde.etatJ2.lieu.conduite = conduite;
  monde.tic = 999; composerCorps(monde); monde.tic = 1000;
  return { monde, joueur, azur, ix };
}
const couper = (s, x0, y0, x1, y1, org = 1, cible = 2) => s.monde.executeurs.couper(s.monde, { type: 'couper', org, x0, y0, x1, y1, cible });
const lame = (s, x) => couper(s, x, 24, x, 17);
/** Le champ 54 de la trame écrite maintenant, sous ses noms. */
function champ(s) {
  const tampon = new ArrayBuffer(F.tailleTrame(s.monde.L, s.monde.H)), E = creerEcrivain(s.monde, [tampon]); ecrireTrame(E, 0);
  const C = creerLecteur().lire(tampon).coups;
  // (décision 260 d : trois colonnes portent aussi tes parades, ta Morsure et ta merci ; tests/carte-fin-260.test.mjs. Forme d'avant : C[F.CJ_TUEES], C[F.CJ_UTILES], C[F.CJ_FORT_GENRE])
  const lu = f => (C[F.CJ_COUPES] === -1 && C[F.CJ_FORT_S] === -1 ? -1 : f(C));
  return { coupes: C[F.CJ_COUPES], tuees: lu(F.tueesDe), utiles: lu(F.utilesDe), dernierGenre: C[F.CJ_DERNIER_GENRE], dernierTic: C[F.CJ_DERNIER_TIC], dernierS: C[F.CJ_DERNIER_S],
    fortGenre: lu(F.genreFortDe), fortTic: C[F.CJ_FORT_TIC], fortS: C[F.CJ_FORT_S] };
}
const COUPE = 1, MORSURE = 2;

test('194 (d), trame : le champ 54 suit le champ 53, Int32 × 9 ; colonnes nommées ; fabrique puis lecteur ; docs/v2/trame.md le dit', () => {
  for (const [W, H] of [[2, 2], [104, 104], [114, 114]]) {
    // refondu à la réunion de T2b (décision 195 (e), cahier du J3, § 0.77 : le champ 55, `comptes`, suit le champ 54 ; la trame fait 79·N + 18 460 octets) ; forme d'avant : « c = d.champs[d.champs.length - 1] »
    // (puis `cheminsPoussee`, 56, par la même décision ; forme d'avant : « c = d.champs[d.champs.length - 2] »)
    // refondu à la décision 203 (d) (cahier du J3, § 0.85 : le champ 58, « Seconds cœurs et cœur pressé », suit le champ 56) ; forme d'avant : « c = d.champs[d.champs.length - 3] »
    // (puis `passages`, 59, décision 199 (b), cahier du J3, § 0.81 ; la trame fait 79·N + 19 132 octets ; forme d'avant : « c = d.champs[d.champs.length - 3] » et « 79 * N + 18700 »)
    // à la quatrième réunion (T2b-5 et T2b-1c), les deux ensemble : 58, puis 59, 79·N + 19 412 octets ; à la décision 218 (lot T2b-10), 57 après eux : la place se lit depuis le champ 53 (forme d'avant : « d.champs[d.champs.length - 5] »)
    const d = F.disposition(W, H), N = W * H, c = d.champs[d.champs.findIndex(x => x.numero === 53) + 1];
    assert.deepEqual([c.numero, c.nom, c.titre, c.decalage, c.longueur], [54, 'coups', 'Coups du joueur sur la rivale', 79 * N + 18248, 36]);
    assert.deepEqual(c.parties.map(p => [p.nom, p.type, p.lignes, p.largeur]), [['coups', 'Int32', 1, 9]]);
    // refondu à la réunion de T2b (décision 195 (e), cahier du J3, § 0.77 : le champ 55, `comptes`, suit le champ 54 ; la trame fait 79·N + 18 460 octets) ; forme d'avant : « assert.equal(d.taille, 79 * N + 18284); »
    // refondu à la réunion de T2b (décision 195 (e), cahier du J3, § 0.77 : `coups` garde le champ 54, `comptes` le 55, `cheminsPoussee` prend 56 ; la trame fait 79·N + 18 700 octets) ; forme d'avant : « assert.equal(d.champs.at(-1).decalage, 79 * N + 18284); assert.equal(d.taille, 79 * N + 18460); »
    // refondu à la décision 203 (d) (cahier du J3, § 0.85 : le champ 58, « Seconds cœurs et cœur pressé », Int32 8 × 8 puis × 6, suit le champ 56 ; la trame fait 79·N + 18 980 octets) ; forme d'avant : « 79 * N + 18700 »
    // à la quatrième réunion (T2b-5 et T2b-1c), les deux ensemble : 58, puis 59, 79·N + 19 412 octets
    // à la réunion de T3-1 (décision 230 a : le champ 60, trajets) et de T2b-10 (décisions 218 et 224 d), les champs 57 et 61 suivent le champ 60 : 61 champs, 80·N + 20 208 octets
    // à la décision 266 (c) (lot T2b-22), le champ 63 suit le champ 61 : 62 champs, 80·N + 20 324 octets
    assert.equal(d.champs.find(x => x.numero === 55).decalage, 79 * N + 18284); assert.equal(d.taille, 80 * N + 20324); assert.equal(F.tailleTrame(W, H), d.taille);
  }
  assert.deepEqual([F.CJ_COUPES, F.CJ_TUEES, F.CJ_UTILES, F.CJ_DERNIER_GENRE, F.CJ_DERNIER_TIC, F.CJ_DERNIER_S, F.CJ_FORT_GENRE, F.CJ_FORT_TIC, F.CJ_FORT_S, F.CJ_LARGEUR], [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  assert.deepEqual({ ...F.GENRES_COUP }, { coupe: COUPE, morsure: MORSURE, parade: 3 }, '(260 d) une coupe qui a paré la sienne');
  assert.deepEqual(Array.from(creerLecteur().lire(fabriquerTrame({ W: 10, H: 6, tic: 5, s1: { coups: [3, 12, 1, 1, 1378, 507, 1, 900, 600] } })).coups), [3, 12, 1, 1, 1378, 507, 1, 900, 600]);
  assert.deepEqual(Array.from(creerLecteur().lire(fabriquerTrame({ W: 10, H: 6, tic: 5 })).coups), Array(9).fill(-1), 'sans description : hors de l\'objectif rivale');
  const doc = readFileSync(new URL('../docs/v2/trame.md', import.meta.url), 'utf8');
  // refondu à la réunion de T2b (décision 195 (e), cahier du J3, § 0.77 : le champ 55, `comptes`, suit le champ 54 ; la trame fait 79·N + 18 460 octets) ; forme d'avant : « '79·N + 18 284 octets' »
  // refondu à la réunion de T2b (décision 195 (e), cahier du J3, § 0.77 : `coups` garde le champ 54, `comptes` le 55, `cheminsPoussee` prend 56 ; la trame fait 79·N + 18 700 octets) ; forme d'avant : « '79·N + 18 460 octets' »
  // refondu à la décision 203 (d) (cahier du J3, § 0.85 : le champ 58, « Seconds cœurs et cœur pressé », Int32 8 × 8 puis × 6, suit le champ 56 ; la trame fait 79·N + 18 980 octets) ; forme d'avant : « '79·N + 18 700 octets']) assert »
  // à la quatrième réunion (T2b-5 et T2b-1c), les deux ensemble : 58, puis 59, 79·N + 19 412 octets
  // à la réunion de T3-1 (décision 230 a : le champ 60, trajets) et de T2b-10 (décisions 218 et 224 d), les champs 57 et 61 suivent le champ 60 : 61 champs, 80·N + 20 208 octets
  // à la décision 266 (c) (lot T2b-22), le champ 63 suit le champ 61 : 62 champs, 80·N + 20 324 octets
  for (const mot of ['| 54 | Coups du joueur sur la rivale | `coups`', '18 248 + 79N', '80·N + 20 324 octets']) assert.ok(doc.includes(mot), `trame.md dit ${mot}`);
});

test('194 (d) : une coupe prend ce que son cœur n\'atteint plus, au tic même ; ce qu\'il garde n\'est pas pris', () => {
  // deux flocons : 5 cellules à 10 S sous le bras, 5 à 10 S sous le corps ; la coupe tue trois cellules du bras, qui n'en portent pas
  const s = scene({ flocons: [[46, 20, 2, 10], [29, 20, 1, 10]] });
  assert.deepEqual(champ(s), RIEN);
  lame(s, 39);
  assert.deepEqual(champ(s), { ...RIEN, coupes: 1, tuees: 3, utiles: 1, fortGenre: COUPE, fortTic: 1000, fortS: 50 }, 'il lui reste 50 S : ce ne sont pas les derniers');
  // la même coupe, sans rien sous le corps : ses derniers S
  const t = scene(); lame(t, 39);
  assert.deepEqual(champ(t), { coupes: 1, tuees: 3, utiles: 1, dernierGenre: COUPE, dernierTic: 1000, dernierS: 50, fortGenre: COUPE, fortTic: 1000, fortS: 50 });
  // une cellule coupée sur le flocon compte dans ce qui est pris
  const u = scene(); for (let x = 43; x <= 48; x++) naitre(u.monde, u.joueur, u.ix(x, 24), 1);
  lame(u, 45);
  assert.deepEqual([champ(u).tuees, champ(u).dernierS], [3, 50]);
});

test('194 (d), 167-1 : une coupe qui ne prend rien n\'est créditée de rien, même quand ses vivres tombent au même tic', () => {
  // le bout du bras, au-delà du flocon, ne nourrit rien
  const s = scene({ flocons: [[36, 20, 1, 10]] }); lame(s, 41);
  assert.deepEqual(champ(s), { ...RIEN, coupes: 1, tuees: 3 });
  // dans le vide
  const v = scene(); lame(v, 36); const w = scene({ bras: 33 }); lame(w, 39);
  assert.equal(champ(v).utiles, 1, 'le témoin'); assert.deepEqual(champ(w), { ...RIEN, coupes: 1 });
  // le même tic, un autre bras se détache sans elle : la part que la coupe n'a pas prise n'est pas à elle (m1 de contre-163b-b.md)
  const m = scene({ flocons: [[46, 20, 2, 10], [22, 20, 2, 30]] });
  for (let x = 20; x <= 27; x++) naitre(m.monde, m.azur, m.ix(x, 20), 1);
  m.monde.tic = 999; composerCorps(m.monde); m.monde.tic = 1000;
  m.monde.proprio[m.ix(26, 20)] = 0; lame(m, 39); m.monde.proprio[m.ix(26, 20)] = 2;
  assert.equal(champ(m).fortS, 50, 'pas les 150 S de l\'autre bras');
  // ce qu'elle n'atteignait déjà plus : le bras coupé une seconde fois, plus loin, avant que les corps se recomposent
  const d = scene(); lame(d, 37); lame(d, 41);
  assert.deepEqual([champ(d).coupes, champ(d).utiles, champ(d).dernierTic, champ(d).fortS], [2, 1, 1000, 50]);
});

test('194 (d) : son cœur n\'atteint rien par une diagonale dont un coin est à toi, ou une pierre', () => {
  const s = mur => { const c = scene({ bras: 38, flocons: [[46, 21, 1, 10]] }); for (let x = 39; x <= 48; x++) naitre(c.monde, c.azur, c.ix(x, 21), 1); if (mur === 1) c.monde.mur[c.ix(39, 20)] = 1; if (mur === 2) naitre(c.monde, c.joueur, c.ix(38, 21), 1); lame(c, 42); return champ(c).utiles; };
  assert.deepEqual([s(0), s(1), s(2)], [1, 0, 0]);
});

test('194 (d), 163 b : la plus forte est gardée, à son heure ; à égalité, la première', () => {
  const s = scene({ flocons: [[46, 20, 2, 10], [36, 20, 1, 4]] }); lame(s, 41);
  s.monde.tic = 1200; lame(s, 34);
  const c = champ(s);
  assert.deepEqual([c.coupes, c.utiles, c.fortTic, c.fortS, c.dernierTic, c.dernierS], [2, 2, 1000, 50, 1200, 12]);
  const t = scene({ flocons: [[46, 20, 2, 10], [37, 20, 1, 40]] }); lame(t, 42); t.monde.tic = 1200; lame(t, 34);
  assert.deepEqual([champ(t).fortTic, champ(t).fortS], [1200, 120]);
});

test('194 (d), T13 : à deux cœurs, la coupe se juge au cœur qu\'elle laisse le moins nourri ; un cœur provisoire ne compte pas, un cœur disparu non plus', () => {
  const deux = provisoire => { const s = scene({ flocons: [[46, 20, 2, 10], [29, 20, 1, 6]] }); s.azur.etat.coeurs.push(nouveauCoeur(s.monde.K, s.ix(47, 20), s.azur.etat.coeurs[0].prochain, provisoire)); return s; };
  const s = deux(0); lame(s, 39);
  // le premier garde 30 S et en perd 50 ; le second garde 50 S et en perd 30
  assert.deepEqual([champ(s).fortS, champ(s).dernierGenre], [50, 0]);
  // il disparaît puis revient : rien n'est pris, rien n'est rendu
  const avant = champ(s), coeur = s.azur.etat.coeurs.shift(); s.monde.tic = 1001; suivreCoupes(s.monde); s.azur.etat.coeurs.unshift(coeur); s.monde.tic = 1011; suivreCoupes(s.monde);
  assert.deepEqual(champ(s), avant);
  // le second, provisoire : seul le premier compte
  const p = deux(1); lame(p, 39); assert.equal(champ(p).fortS, 50);
  // le cœur provisoire serait le moins nourri : il ne compte pas
  const nu = k => { const s = scene({ flocons: [[46, 20, 2, 6], [29, 20, 1, 10]] }); s.azur.etat.coeurs.push(nouveauCoeur(s.monde.K, s.ix(47, 20), s.azur.etat.coeurs[0].prochain, k)); lame(s, 39); return champ(s).fortS; };
  assert.deepEqual([nu(0), nu(1)], [50, 30]);
  // sans aucun cœur : une coupe se compte, elle ne prend rien
  const z = scene(); z.azur.etat.coeurs.length = 0; lame(z, 39);
  assert.deepEqual([z.azur.etatJ2.coups.coupes, z.azur.etatJ2.coups.utiles], [1, 0]);
});

test('194 (d) : « ses derniers S » ne vaut que tant qu\'elle n\'a rien retrouvé ; à ta merci, ce qu\'elle retrouve ne l\'efface plus', () => {
  const s = scene(); lame(s, 39);
  const suivre = tic => { s.monde.tic = tic; suivreCoupes(s.monde); return champ(s).dernierTic; };
  s.monde.tic = 1009; composerCorps(s.monde);
  assert.equal(suivre(1011), 1000, 'son bras coupé garde le flocon, son cœur ne l\'atteint plus');
  // une cellule du bras repousse sans refaire le lien ; puis le lien se refait
  naitre(s.monde, s.azur, s.ix(38, 20), 1); assert.equal(suivre(1021), 1000);
  s.monde.etatJ2.mercis[0] = { ...s.monde.etatJ2.mercis[0], org: 2, coeur: 0, attaquant: 1, compte: 6, fin: 1200 };
  naitre(s.monde, s.azur, s.ix(39, 20), 1); naitre(s.monde, s.azur, s.ix(40, 20), 1);
  assert.equal(suivre(1031), 1000, 'elle est à ta merci : la faim a déjà fait son effet');
  s.monde.etatJ2.mercis[0].org = 0; s.monde.etatJ2.mercis[0].fin = -1;
  assert.equal(suivre(1041), -1, 'elle a retrouvé son flocon');
  assert.deepEqual([champ(s).dernierGenre, champ(s).dernierS, champ(s).fortTic], [0, 0, 1000], 'la plus forte reste');
});

test('194 (d), T5 : ce qu\'elle mange après la coupe n\'est pas pris par elle ; le relevé ne bouge plus tout seul', () => {
  const s = scene({ flocons: [[46, 20, 2, 10], [29, 20, 1, 10]] }); lame(s, 39);
  const c = champ(s), libre = [s.ix(29, 20), s.ix(30, 20), s.ix(28, 20)];
  for (const i of libre) s.monde.reserve[0][i] = 3;
  for (let t = 1001; t <= 1040; t++) { s.monde.tic = t; if (t % 10 === 9) composerCorps(s.monde); suivreCoupes(s.monde); }
  assert.deepEqual(champ(s), c);
});

/** Le bras d'Azur touché par le joueur en (39, 21) : ses cellules y meurent au prochain pas de contact. `couloir` : ta Morsure le vise. */
function mordue({ couloir = true, flocons, usee = null } = {}) {
  const s = scene({ flocons }), { monde, joueur, azur, ix } = s;
  for (const y of [21, 22, 23]) naitre(monde, joueur, ix(39, y), 1);
  if (couloir) for (const y of [21, 22, 23]) joueur.couloir[ix(39, y)] = 1 << azur.id;
  monde.phi[0][ix(39, 20)] = 0; monde.m[ix(39, 20)] = 0.0801;
  monde.tic = 1001; joueur.livre.fill(0); azur.livre.fill(0); joueur.livre[ix(39, 21)] = 1;
  // une seconde cellule du bras, usée au même pas par une cellule du joueur hors de tout couloir
  if (usee !== null) { naitre(monde, joueur, ix(usee, 21), 1); monde.phi[0][ix(usee, 20)] = 0; monde.m[ix(usee, 20)] = 0.0801; joueur.livre[ix(usee, 21)] = 1; }
  etapeContacts(monde);
  if (usee !== null) assert.equal(monde.proprio[ix(usee, 20)], 0, 'l\'autre aussi');
  assert.equal(monde.proprio[ix(39, 20)], 0, 'la cellule du bras est morte au contact');
  return s;
}
test('194 (d), T17 : une mort sous ta Morsure se mesure au tic même, pas quand ses vivres tombent ; une mort sans Morsure n\'est à personne', () => {
  const s = mordue();
  assert.deepEqual(champ(s), { ...RIEN, dernierGenre: MORSURE, dernierTic: 1001, dernierS: 50, fortGenre: MORSURE, fortTic: 1001, fortS: 50 });
  // dix tics après, les corps recomposés : son compteur tombe, le relevé ne bouge pas
  const c = champ(s); s.monde.tic = 1009; composerCorps(s.monde); s.monde.tic = 1011; suivreCoupes(s.monde); assert.deepEqual(champ(s), c);
  assert.deepEqual(champ(mordue({ couloir: false })), RIEN);
  assert.deepEqual(champ(mordue({ flocons: [[36, 20, 1, 10]] })), RIEN, 'elle est morte au bout du bras, là où rien ne la nourrissait');
  // (point 4) le S que la blessure même fait tomber au sol, sur un flocon vide, n'était pas à manger : la Morsure ne lui a rien pris (assaut graine 264 en disait 2 S)
  assert.deepEqual(champ(mordue({ flocons: [[39, 20, 0, 0]] })), RIEN, 'la cellule mordue verse la moitié de sa matière sur sa case');
  // une autre mort du même pas, plus près de son cœur, lui avait déjà tout pris : la Morsure n'y est pour rien ; plus loin, elle ne change rien à ce que la Morsure prend
  assert.deepEqual(champ(mordue({ usee: 35 })), RIEN); assert.equal(champ(mordue({ usee: 43 })).dernierS, 0);
});

/** Le champ 47 après un pas de contact au tic `tic` : [pas comptés, pas sans rien à manger dans ce compte (négatif : inconnu)]. `presse` : la cellule du joueur en (30, 18), entre celles
 * d'Azur, pousse fort sur celle qui touche son cœur, en (30, 19) ; leurs blessures d'avant sont refermées. */
function pasDe(s, tic, presse = false) {
  const { monde, joueur, azur, ix } = s;
  joueur.livre.fill(0); azur.livre.fill(0); monde.tic = tic;
  if (presse) { joueur.livre[ix(30, 18)] = 12; for (const [x, y] of [[29, 18], [31, 18], [29, 19], [30, 19], [31, 19]]) { if (monde.proprio[ix(x, y)] === 0) naitre(monde, azur, ix(x, y), 1); monde.m[ix(x, y)] = 1; } }
  etapeContacts(monde);
  const tampon = new ArrayBuffer(F.tailleTrame(monde.L, monde.H)), E = creerEcrivain(monde, [tampon]); ecrireTrame(E, 0); const V = creerLecteur().lire(tampon).voies;
  return [V[F.VO_PRESSION], F.faimsDe(V[F.VO_SIEGE])];
}
test('194, point 4 : la règle dit elle-même combien de pas de sa merci sont de la faim ; pressée et sans rien à manger au même pas, c\'est de la faim aussi', () => {
  // une cellule du joueur à deux cases de son cœur, au-dessus d'une cellule d'Azur qui le touche
  const presser = s => { const { monde, joueur, ix } = s; const i = ix(30, 18); monde.proprio[i] === 2 && s.oter(i); naitre(monde, joueur, i, 1); return s; };
  const neuve = (o = {}) => { const s = scene(o); s.oter = i => mourir(s.monde, s.azur, i); return s; };
  const a = neuve({ flocons: [[46, 20, 2, 10]] });
  assert.deepEqual(pasDe(a, 1001), [0, 0], 'elle mange, personne ne la presse');
  lame(a, 39); a.monde.tic = 1009; composerCorps(a.monde);
  assert.deepEqual([1011, 1021, 1031, 1041, 1051, 1061, 1071].map(t => pasDe(a, t)), [[1, 1], [2, 2], [3, 3], [4, 4], [5, 5], [6, 6], [6, 6]], 'sans rien à manger ; à ta merci, le compte s\'arrête');
  const b = presser(neuve()); assert.deepEqual([1001, 1011].map(t => pasDe(b, t, true)), [[1, 0], [2, 0]], 'pressée, elle mange');
  // son flocon se vide entre deux pas : la trame d'avant la montre qui mange, le pas compte pour la faim
  for (let y = 18; y <= 22; y++) for (let x = 44; x <= 48; x++) b.monde.reserve[0][b.ix(x, y)] = 0;
  assert.deepEqual(pasDe(b, 1021, false), [3, 1]); assert.deepEqual(pasDe(b, 1031, true), [4, 2], 'les deux à la fois');
  // (refondu, décision 210-1, lot T2b-7) un pas sans l'un ni l'autre : le pas du siège seul tombe, et un pas pressé avec lui ; leur faim aussi. Forme d'avant : « le compte et sa faim
  // repartent », [0, 0] puis [1, 0]
  b.monde.reserve[0][b.ix(46, 20)] = 5; assert.deepEqual(pasDe(b, 1041), [2, 0]); assert.deepEqual(pasDe(b, 1051, true), [3, 0]);
  // ailleurs, ou une partie reprise d'une sauvegarde d'avant ce relevé pendant un compte : inconnu, jusqu'au compte suivant
  const c = presser(neuve({ conduite: 0 })); assert.deepEqual(pasDe(c, 1001, true), [1, -1]);
  const v = JSON.parse(JSON.stringify(instantane(b.monde))); for (const o of v.organismes) if (o && o.etatJ2) delete o.etatJ2.coups;
  const r = neuve(); restaurer(r.monde, v); r.azur = r.monde.organismes[2]; r.joueur = r.monde.organismes[1];
  // (refondu, 210-1 : le compte redescend d'un pas, sa faim reste inconnue jusqu'à zéro. Forme d'avant : [2, -1], puis [0, 0] et [1, 0])
  assert.deepEqual([1061, 1071, 1081, 1091, 1101, 1111, 1121].map(t => pasDe(r, t, t === 1061 || t === 1121)), [[4, -1], [3, -1], [2, -1], [1, -1], [0, 0], [0, 0], [1, 0]]);
  // et tant que le compte monte et descend sans finir, elle le reste
  const u = neuve(); restaurer(u.monde, JSON.parse(JSON.stringify(v))); u.azur = u.monde.organismes[2]; u.joueur = u.monde.organismes[1]; for (let y = 18; y <= 22; y++) for (let x = 44; x <= 48; x++) u.monde.reserve[0][u.ix(x, y)] = 0;
  for (let k = 0; k < 14; k++) { const l = pasDe(u, 1061 + 10 * k, k % 2 === 0); assert.equal(l[1], -1, `pas ${k}`); if (l[0] > 4) u.monde.etatJ2.mercis.find(m => m.org === 2).compte = 3; }
});

test('194 (d) : rien ailleurs — sans la donnée `conduite`, hors de l\'objectif rivale, d\'une coupe qui n\'est pas la tienne ou refusée', () => {
  const vide = { coupes: -1, tuees: -1, utiles: -1, dernierGenre: -1, dernierTic: -1, dernierS: -1, fortGenre: -1, fortTic: -1, fortS: -1 };
  for (const o of [{ conduite: null }, { conduite: 0 }, { objectif: null }]) { const s = scene(o); lame(s, 39); assert.deepEqual(champ(s), vide); assert.deepEqual({ ...s.azur.etatJ2.coups }, NEUF); }
  const s = scene(); couper(s, 39, 24, 39, 28, 2, 1); couper(s, 39, 24, 39, 28, 1, 1); assert.deepEqual(champ(s), RIEN, 'elle te coupe, tu te coupes');
  const r = scene(); couper(r, 80, 10, 90, 10); assert.deepEqual(champ(r), RIEN, 'hors de portée');
  // un trait qui passe sur son cœur s'arrête avant lui : ce qu'il a coupé compte
  const p = scene(); for (let x = 33; x <= 38; x++) naitre(p.monde, p.joueur, p.ix(x, 23), 1); couper(p, 36, 23, 28, 19);
  assert.ok(champ(p).tuees > 0); assert.equal(champ(p).coupes, 1);
});

test('194 (d) : la mesure ne change rien du monde ; elle se sauve avec lui ; une partie d\'avant se reprend, et ses coupes d\'avant ne se comptent pas', () => {
  const s = scene(), e = empreinteMonde(s.monde); s.azur.etatJ2.coups.coupes = 4; s.azur.etatJ2.coups.fortS = 300;
  assert.equal(empreinteMonde(s.monde), e, 'hors de l\'empreinte : les journaux d\'avant gardent les leurs');
  s.azur.etatJ2.coups.coupes = 0; s.azur.etatJ2.coups.fortS = 0;
  lame(s, 39);
  const neuf = () => { const t = scene(); return t; };
  const repris = neuf(); restaurer(repris.monde, JSON.parse(JSON.stringify(instantane(s.monde)))); repris.azur = repris.monde.organismes[2];
  assert.deepEqual(champ(repris), champ(s));
  // une sauvegarde sans ce relevé (aa27cf0a) : on ne sait pas combien de coupes l'ont précédée
  const vieux = JSON.parse(JSON.stringify(instantane(s.monde))); for (const o of vieux.organismes) if (o && o.etatJ2) delete o.etatJ2.coups;
  const r = neuf(); restaurer(r.monde, vieux); r.azur = r.monde.organismes[2]; r.joueur = r.monde.organismes[1];
  assert.deepEqual(champ(r), { ...RIEN, coupes: -1 });
  r.monde.tic = 1300; for (const j of r.joueur.etat.jetons) j.etat = s.joueur.etat.jetons.at(-1).etat;
  naitre(r.monde, r.azur, r.ix(38, 20), 1); naitre(r.monde, r.azur, r.ix(39, 20), 1); naitre(r.monde, r.azur, r.ix(40, 20), 1); lame(r, 39);
  assert.deepEqual([champ(r).coupes, champ(r).utiles, champ(r).fortTic], [-1, 1, 1300], 'le nombre reste inconnu, la coupe se mesure');
});

test('194 (d) : une vraie partie — chaque coupe et chaque mort sous ta Morsure, relue dans le monde par un autre code, donne le même relevé', () => {
  // tools/sondes/coups-194.mjs : ses vivres relus case par case avant et après chaque étape du tic, sans src/logique/coups.js
  // (refait à la réunion de T2b, décision 195 e : la Poussée d'Azur, 182 d, et le cœur qui reste, 191 a, changent les parties ; forme d'avant : graine 4, qui n'y coupe plus avant 2 300)
  // (refait à la troisième réunion, décision 199 (b) : l'Appel va droit ; forme d'avant : graine 7, où le joueur ne coupe plus avant 2 300 ; la 5 est la seule de 1 à 12 où il coupe)
  // (refait, lot T2b-10, décision 224 a : ta Lame ne coupe qu'à la portée de tes jetons ; à la graine 5, sa coupe ne prend plus rien, et la 5 est la seule de 1 à 16 où il coupe avant 2 300. Forme d'avant :
  // graine 5, jusqu'au tic 2 300. La 212, prise parmi 201 à 320, se gagne d'une coupe au tic 1 560)
  const r = mesurerCoups('trancher', 212, { fin: 1700 });
  assert.ok(r.coupes.length >= 1, 'le joueur a coupé'); assert.ok(r.coupes.some(c => c.pris > 0), 'une coupe a compté');
  assert.deepEqual(r.ecarts, []);
});

// ---- la carte de fin
const FAIM = [6, 6, 47, F.VO_ASSIEGEE];
/** Une trame de Premier contact : `coups` (champ 54), ses vivres, sa merci. */
const trame = ({ tic, coups, reste = 0, voies = FAIM, vise = false }) => creerLecteur().lire(fabriquerTrame({ W: 104, H: 104, tic,
  gisements: [{ numero: 0, x: 20, y: 20, reste: 300, resteInitial: 300, rayon: 3, tenu: 1 }],
  s1: { vivres: [74, 60, reste, 1, 1, 0], ...(coups ? { coups } : {}) },
  j2: { voies, intentionsAutres: vise ? [[2, F.GENRES_INTENTION.appelGisement, 20, 20, 0, -1]] : [] } }));
function carte(trames, { cause = 'objectif', choix = 'epargnee' } = {}) {
  const s = creerSuiviAzur(); for (const t of trames) suivreAzur(trame(t), s);
  return carteFinLieuModele({ rang: rangLieu('contact'), cause, tic: 5999, pic: 170, choix, azur: s }).lignes.slice(3);
}
const compte = (...x) => carte(...x).filter(l => /^Ce qui a compté/.test(l));

// (refondu le jour même : la première forme disait, sans dernier coup, « Ce qui a compté : ta coupe de 2:17 » de la plus forte, comme 167 b et 194 d le demandaient.
// Rejouée sans elle, la partie se gagnait aussi vite ou plus vite deux fois sur neuf ; la plus forte a sa ligne, un fait : tests/coupes-carte-194.test.mjs)
test('194 (d), 167 b : la carte nomme le coup qui a pris ses derniers S, jamais le plus fort à sa place ; jamais une baisse que tu n\'as pas causée', () => {
  assert.deepEqual(compte([{ tic: 3000, coups: [3, 12, 2, COUPE, 2219, 98, COUPE, 1378, 507] }]), ['Ce qui a compté : ta coupe de 3:42 (− 98 S pour Azur).']);
  assert.deepEqual(compte([{ tic: 3000, coups: [3, 12, 2, MORSURE, 2219, 98, COUPE, 1378, 507] }]), ['Ce qui a compté : ta Morsure de 3:42 (− 98 S pour Azur).']);
  assert.deepEqual(compte([{ tic: 3000, coups: [3, 12, 2, 0, -1, 0, COUPE, 1378, 507] }]), ['Ce qui a compté : tu tenais un flocon, et Azur ne mangeait plus sur aucun.']);
  assert.deepEqual(compte([{ tic: 3000, coups: [3, 12, 2, 0, -1, 0, MORSURE, 1378, 507] }]), ['Ce qui a compté : tu tenais un flocon, et Azur ne mangeait plus sur aucun.']);
  // ses vivres tombent de 500 S dans les 10 tics d'une coupe sans effet : la carte ne crédite personne
  const sans = [1, 3, 0, 0, -1, 0, 0, -1, 0];
  assert.deepEqual(compte([{ tic: 2990, coups: [0, 0, 0, 0, -1, 0, 0, -1, 0], reste: 500, voies: [0, 6, 47, 0] }, { tic: 2995, coups: sans, reste: 500, voies: [0, 6, 47, 0] }, { tic: 2999, coups: sans }]), ['Ce qui a compté : tu tenais un flocon, et Azur ne mangeait plus sur aucun.']);
  // (refait à la réunion de T2b : un flocon ne compte que visé avant que le compte de sa merci soit au bout, compte-163 ; forme d'avant : une seule trame, le compte déjà à 6 sur 6)
  assert.deepEqual(compte([{ tic: 2989, coups: sans, vise: true, voies: [5, 6, 47, F.VO_ASSIEGEE] }, { tic: 2990, coups: sans }]), ['Ce qui a compté : tu tenais un flocon qu\'elle visait.']);
  assert.deepEqual(compte([{ tic: 2989, coups: sans }, { tic: 2990, coups: sans, vise: true }]), ['Ce qui a compté : tu tenais un flocon, et Azur ne mangeait plus sur aucun.'], 'visé trop tard');
});

test('194 (d), T14 et T15 : une partie recommencée oublie le coup de celle d\'avant, son heure et son jeton', () => {
  const avant = { tic: 3000, coups: [3, 12, 2, COUPE, 2219, 98, COUPE, 1378, 507] }, rien = [0, 0, 0, 0, -1, 0, 0, -1, 0];
  assert.deepEqual(compte([avant, { tic: 10, coups: rien, voies: [0, 6, 47, 0], reste: 900 }, { tic: 900, coups: rien }]), ['Ce qui a compté : tu tenais un flocon, et Azur ne mangeait plus sur aucun.']);
  // la partie neuve a sa première coupe avant l'heure de l'ancienne : c'est la sienne qui se dit
  assert.deepEqual(compte([avant, { tic: 10, coups: rien, voies: [0, 6, 47, 0], reste: 900 }, { tic: 900, coups: [1, 3, 1, COUPE, 800, 40, COUPE, 800, 40] }]), ['Ce qui a compté : ta coupe de 1:20 (− 40 S pour Azur).']);
});

test('194 (d) : la trame qui suit la fin d\'Azur ne montre plus son cœur ; la carte garde le dernier relevé', () => {
  const c = [1, 3, 1, COUPE, 2219, 98, COUPE, 2219, 98];
  assert.deepEqual(compte([{ tic: 2999, coups: c }, { tic: 3000, coups: Array(9).fill(-1) }]), ['Ce qui a compté : ta coupe de 3:42 (− 98 S pour Azur).']);
});
