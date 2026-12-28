// Lot U1e du J3, décision 138 (a) : la menace dès le tic 0. Au Détour, le panneau Menace annonce le scalpel dès le début
// (« dans 5:59, un scalpel coupera ton chemin le plus passant ») avec la parade (« un second chemin autour de la pierre te
// garde relié ») ; la règle de chaque lieu de l'acte I qui a une menace datée l'affiche dès son annonce connue.
// Une menace datée est une donnée du lieu : les tics d'annonce et de prélèvement du scalpel (detour.json, observateur
// `annonces` et `prelevements`), connus au tic 0. La lampe de La lampe n'est pas datée (le laborantin l'annonce à la fin
// d'une ronde selon sa Vigilance) : elle s'affiche à son annonce, comme avant. L'écran ne lit pas la logique : la page
// (src/jeu/page.js, ecranDuLieu) lit les données du lieu, comme elle lit ses notions, et les passe au modèle du HUD.
// Mutations qui doivent faire échouer ces essais : ecranDuLieu ne lit que le premier scalpel ; le panneau daté montré
// après l'annonce (la trame ne prend pas le relais) ; le temps compté jusqu'à l'annonce au lieu du prélèvement.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { relever, decrireManques } from './aides/lexique.mjs';
import { trameEveil } from './aides/eveil-trame.mjs';
import { disposition, modeleHud, marqueurMenace } from '../src/interface/hud.js';
import { creerCamera, redimensionner, poserBoite } from '../src/interface/camera.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { GENRES_ANNONCE } from '../src/logique/trame-format.js';
import { creerPartie, avancerPartie, prendreTrame, rendreTrame } from '../src/jeu/partie.js';
import { ecranDuLieu } from '../src/jeu/page.js';
import { LIGNE_SCALPEL } from '../src/interface/textes/acte1.js';

const lire = f => JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8'));
const LIEUX = Object.fromEntries(['eveil', 'detour', 'contact', 'lampe'].map(n => [n, lire(`../src/logique/lieux/${n}.json`)]));

// la vue d'un lieu joué sans commande jusqu'au tic `tic` (graine 1), par sa vraie trame (la trame prise après n pas porte
// le tic n − 1 : celle du tic 0 vient après le premier pas)
function vueDuLieu(nom, tic) {
  const P = creerPartie(LIEUX[nom], { graine: 1 });
  avancerPartie(P, tic + 1);
  const T = prendreTrame(P), v = creerLecteur().lire(T.buffer.slice(0));
  rendreTrame(P, T.buffer);
  return v;
}
// une vue fabriquée au tic `tic`, avec ses lignes d'annonce du champ 26 (genre, tAnnonce, tEffet, fin, cible, cx, cy, n,
// c0, c1, c2, état)
const vueFabriquee = (tic, annonces = [[0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]]) =>
  creerLecteur().lire(trameEveil({ tic, j2: { observateur: [0, 0, 0, 1799, 0, 0, 0, 0], annonces } }));

test('U1e (a) : ecranDuLieu lit les menaces datées du lieu (les deux scalpels du Détour ; aucune ailleurs à l\'acte I)', () => {
  const d = ecranDuLieu(LIEUX.detour);
  assert.deepEqual(d.menaces.map(m => ({ ...m })), [
    { genre: 'scalpel', annonce: 1799, effet: 3599 },
    { genre: 'scalpel', annonce: 3599, effet: 5399 },
  ]);
  assert.ok(Object.isFrozen(d) && Object.isFrozen(d.menaces), 'des données gelées');
  for (const n of ['eveil', 'contact', 'lampe']) assert.deepEqual([...ecranDuLieu(LIEUX[n]).menaces], [], `${n} : aucune menace datée (la lampe s'annonce selon la Vigilance)`);
  assert.deepEqual([...ecranDuLieu(null).menaces], [], 'sans lieu : rien');
});

// (refondu au lot S1-1d, SPEC S1 § 2.11, voie a de 13 bis : avant son annonce le coup n'est que possible, à une heure dite,
// sans décompte. Formes d'avant : « m.reste, 3599 », « 'Scalpel dans 5:59' » ici et au modèle, « /chemin le plus passant/ »,
// « /second chemin autour de la pierre te garde relié/ » ; plus bas « 'Scalpel dans 3:00' » au tic 1 798, « suivante.reste,
// 5399 - 1800 » et « 'Scalpel dans 5:59' » au tic 1 800 sans annonce.)
test('U1e (a) : au Détour, le panneau Menace annonce le scalpel dès le tic 0, avec ce qu\'il coupe et la parade', () => {
  const v = vueDuLieu('detour', 0), datees = ecranDuLieu(LIEUX.detour);
  assert.equal(v.tic, 0);
  assert.equal(marqueurMenace(v), null, 'sans les données du lieu, la trame du tic 0 n\'a aucune annonce');
  const m = marqueurMenace(v, datees.menaces);
  assert.ok(m, 'un panneau Menace au tic 0');
  assert.equal(m.genre, 'scalpel');
  assert.equal(m.prevue, true, 'une menace datée, pas encore annoncée par l\'observateur');
  assert.equal(m.reste, 0, 'aucun décompte avant l\'annonce');
  assert.equal(m.titre, 'Scalpel possible à 6:00');
  assert.match(m.ligne, /un pont ou un tronc/, 'ce qu\'il coupe');
  assert.match(m.ligne, /second chemin te garde relié/, 'la parade');
  assert.match(m.mot, /Menace/);
  for (const t of [m.titre, m.ligne, m.texte]) { const r = relever(t); assert.deepEqual(r, [], decrireManques(t, r)); }
  // par le modèle du HUD (la page passe ecranDuLieu(lieu) : `lieuEcran`), dans la disposition u1 de 823 × 707
  const d = disposition(823, 707, { j2: true, u1: true }), c = creerCamera({ largeur: v.W, hauteur: v.H, j2: true });
  redimensionner(c, 823, 707); poserBoite(c, { cx: v.W / 2, cy: v.H / 2, rayon: Math.min(v.W, v.H) / 2 - 2 });
  const notions = [...LIEUX.detour.notions, ...(LIEUX.detour.aides || [])];
  const mh = modeleHud({ vue: v, etat: {}, camera: c, disposition: d, notions, lieuEcran: datees }, undefined);
  assert.ok(mh.menace && mh.menace.titre === 'Scalpel possible à 6:00', `le modèle porte le panneau (${mh.menace && mh.menace.titre})`);
  const sans = modeleHud({ vue: v, etat: {}, camera: c, disposition: d, notions }, undefined);
  assert.equal(sans.menace, null, 'sans lieuEcran, rien ne change (l\'acte II, les essais d\'avant)');
});

test('U1e (a) : la menace datée cède à l\'annonce de la trame ; sans annonce à son tic, la suivante ; après le dernier prélèvement, rien', () => {
  const datees = ecranDuLieu(LIEUX.detour).menaces;
  // tic 1 798 : encore possible seulement
  const avant = marqueurMenace(vueFabriquee(1798), datees);
  assert.equal(avant.titre, 'Scalpel possible à 6:00');
  assert.equal(avant.prevue, true);
  // tic 1 800, l'annonce dans la trame : c'est elle qui parle (sa ligne d'avant, sa cible)
  const annonce = marqueurMenace(vueFabriquee(1800, [[GENRES_ANNONCE.prelevement, 1799, 3599, 3599, 4, 50, 60, 3, 0, 0, 0, 0]]), datees);
  assert.equal(annonce.ligne, LIGNE_SCALPEL, 'la ligne de l\'annonce');
  assert.notEqual(annonce.prevue, true);
  assert.equal(annonce.titre, 'Scalpel dans 2:59', '1 799 tics jusqu\'au prélèvement du tic 3 599');
  // tic 1 800 sans annonce (aucun Pont ni Tronc à viser) : le premier scalpel n'a rien pris ; le second est daté
  const suivante = marqueurMenace(vueFabriquee(1800), datees);
  assert.equal(suivante.prevue, true);
  assert.equal(suivante.reste, 0);
  assert.equal(suivante.titre, 'Scalpel possible à 9:00');
  // après le dernier prélèvement : rien de daté
  assert.equal(marqueurMenace(vueFabriquee(5400), datees), null);
  // La lampe (aucune menace datée) : la Vigilance, comme avant
  const l = vueDuLieu('lampe', 0), ml = marqueurMenace(l, ecranDuLieu(LIEUX.lampe).menaces);
  assert.equal(ml.genre, 'vigilance');
});
