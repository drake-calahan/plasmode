// Sprint S1, décision 163 du directeur (cahier du jalon 3, § 0.45), point (g) : « Rompu ici : Morsure » ne se dit que d'une Morsure.
// Une cellule du joueur morte au contact, sans Morsure posée d'une rivale à 6 cellules ou moins (la règle de l'amendement 162, ressenti.js,
// PRES_MORSURE), a pour cause l'usure : code 7, « Rompu ici : usé au contact d'Azur ». Forme d'avant : toute mort au contact portait la
// cause 5, « Rompu ici : Morsure » ; le quatrième joueur neuf l'a lu trois fois (graine 13, 3:15, 3:19, 3:29) d'une Azur qui n'a posé
// aucune Morsure de la partie.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-163b.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerMonde, avancer } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre } from '../src/logique/corps.js';
import { placerCoeur } from '../src/logique/coeur.js';
import { poserMorsure } from '../src/logique/intention.js';
import { CAUSES_RUPTURE } from '../src/logique/trame-format.js';
import { creerRessenti, PRES_MORSURE } from '../src/interface/ressenti.js';
import { etiquetteRupture, ligneRupture } from '../src/interface/textes/ressenti.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { evenements } from '../src/jeu/partie.js';
import { trameEveil, goutte, segment } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { rejouerNeuf } from './aides/rejeu-neuf.mjs';

const L = 60, H = 24, ix = (x, y) => y * L + x;
function bloc(monde, org, x0, x1, y0, y1) {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const i = ix(x, y); if (monde.proprio[i]) continue;
    naitre(monde, org, i, 1); monde.phi[0][i] = 1; monde.provision[0][i] = org.P.capaciteReserve[0] * 0.5;
  }
}
/**
 * Le joueur : deux blocs reliés par un pont d'une cellule (y 10, x 10 à 16), le cœur dans celui de gauche ; dessous, une rivale qui
 * touche le pont et le tue au pas de contact du tic 11, en (13, 10). `mords(monde, rivale, joueur)` pose les Morsures avant. Rend les ruptures.
 */
function user(mords = () => {}) {
  const monde = creerMonde({ largeur: L, hauteur: H, graine: 3 });
  installerRegles(monde, { structures: false }); monde.etat.acte = 1;
  const corps = (nom, joueur) => creerCorps(monde, { nom, joueur, surcharges: { gExploratrice: 0 } });
  const joueur = corps('pont', true); bloc(monde, joueur, 5, 9, 8, 12); bloc(monde, joueur, 17, 21, 8, 12); bloc(monde, joueur, 10, 16, 10, 10); placerCoeur(monde, joueur, ix(7, 10));
  const bas = corps('bas', false); bas.etatJ2.souche = 2; bloc(monde, bas, 8, 18, 14, 18); bloc(monde, bas, 12, 14, 11, 13); placerCoeur(monde, bas, ix(13, 16));
  while (monde.tic <= 2) avancer(monde);
  mords(monde, bas, joueur);
  while (monde.tic < 11) avancer(monde);
  bas.livre[ix(13, 11)] = 50; while (monde.tic <= 22) avancer(monde);
  const r = monde.evenements.filter(e => e.type === 'rupture');
  assert.ok(r.length > 0 && r[0].tic === 11, 'le témoin : le pont a cédé au pas de contact');
  return r;
}

test('163 (g) : une cellule usée au contact, sans Morsure de la rivale, a la cause 7 ; une Morsure posée à 6 cellules ou moins, la cause 5 ; à 7, l\'usure', () => {
  assert.equal(CAUSES_RUPTURE.usure, 7);
  const cause = mords => user(mords)[0].cause;
  assert.equal(cause(), 7, 'avant : 5');
  const c = user()[0].cellule, x = c % L, y = (c - x) / L;
  const a = (dx, dy) => cause((m, bas) => assert.ok(poserMorsure(m, bas, x + dx, y + dy, 1) > 0));
  assert.deepEqual([a(0, 0), a(PRES_MORSURE, 0), a(0, -PRES_MORSURE), a(-PRES_MORSURE, PRES_MORSURE)], [5, 5, 5, 5]);
  // (contre-épreuve de 163 b, D5 ; forme d'avant : l'est et le sud seulement, [a(PRES_MORSURE + 1, 0), a(0, PRES_MORSURE + 1)])
  assert.deepEqual([a(PRES_MORSURE + 1, 0), a(0, PRES_MORSURE + 1), a(-PRES_MORSURE - 1, 0), a(0, -PRES_MORSURE - 1)], [7, 7, 7, 7], 'plus loin, des quatre côtés : ce n\'est pas elle');
});

test('163 (g) : la Morsure du joueur, ou une Morsure de la rivale sur une autre qu\'elle, n\'est pas la cause ; un Appel de la rivale non plus', () => {
  const cause = mords => user(mords)[0].cause;
  assert.equal(cause((m, bas, joueur) => assert.ok(poserMorsure(m, joueur, 13, 11, 2) > 0)), 7, 'la tienne');
  assert.equal(cause((m, bas) => assert.ok(poserMorsure(m, bas, 13, 10, 3) > 0)), 7, 'elle mord ailleurs');
  assert.equal(cause((m, bas) => bas.etat.intentions.push({ n: 900, x: 13, y: 10, i: ix(13, 10), type: 2, t0: 0, w0: 1, w: 1 })), 7);
});

test('163 (g) : l\'étiquette et la ligne du carnet disent l\'usure et nomment la rivale ; la Morsure garde son mot', () => {
  assert.equal(etiquetteRupture(7, 2), 'Rompu ici : usé au contact d\'Azur');
  assert.equal(etiquetteRupture(7, 3), 'Rompu ici : usé au contact de Carmin');
  assert.equal(etiquetteRupture(7), 'Rompu ici : usé au contact d\'une rivale', 'aucune rivale vue autour');
  assert.equal(ligneRupture(7, 2), 'Rompu ici : usé au contact d\'Azur. Ce qui est au-delà n\'est plus relié à ton cœur.');
  assert.equal(etiquetteRupture(5, 2), 'Rompu ici : Morsure');
  // à l'écran : la rivale est celle qui touche la cellule morte
  // (refondu, décision 190 e : « Rompu ici » ne se dit que d'une rupture qui sépare au moins cinq cellules ; forme d'avant : rien derrière la cellule morte)
  const corps = [...goutte(52, 52), ...segment(55, 52, 59, 52), ...segment(61, 52, 66, 52), ...segment(61, 40, 65, 40)], azur = [...segment(60, 53, 66, 53)].map(([x, y]) => [x, y, 2]);
  const lire = (tic, evenements = [], etrangers = azur) => creerLecteur().lire(trameEveil({ corps, etrangers, epingles: [], tic, evenements, j2: codeAzur(corps.length, etrangers.length) }));
  const v0 = lire(300), r = creerRessenti();
  r.trame(v0);
  r.trame(lire(301, [{ type: 'rupture', a1: 1, a2: 52 * v0.W + 60, a3: 7 }]));
  assert.deepEqual(r.modele.ruptures.map(c => c.texte), ['Rompu ici : usé au contact d\'Azur']);
  assert.deepEqual(r.annonces().map(a => a.texte), ['Rompu ici : usé au contact d\'Azur. Ce qui est au-delà n\'est plus relié à ton cœur.']);
  // personne autour (elle est morte au même pas) : une rivale, sans la nommer
  const s = creerRessenti(); s.trame(v0); s.trame(lire(301, [{ type: 'rupture', a1: 1, a2: 40 * v0.W + 60, a3: 7 }]));
  assert.deepEqual(s.modele.ruptures.map(c => c.texte), ['Rompu ici : usé au contact d\'une rivale']);
});

test('163 (g) : les deux parties du quatrième joueur neuf rejouées — Azur ne pose aucune Morsure, aucune rupture ne porte la cause 5 ; chaque cause 3 a sa coupe au même tic', () => {
  for (const graine of [13, 14]) {
    let morsures = 0; const causes = [], coupes = new Set();
    rejouerNeuf(graine, { suivre: (m, P) => {
      for (const e of m.organismes[2].etat.intentions) if (e.type === 5) morsures++;
      for (const e of evenements(P)) {
        if (e.type === 'coupe' && e.org === 1 && e.attaquant === 2) coupes.add(e.tic);
        if (e.type === 'rupture') causes.push([e.tic, e.cause]);
      }
      return true;
    } });
    assert.ok(causes.length > 0, `graine ${graine} : le témoin, des ruptures`);
    assert.equal(morsures, 0, `graine ${graine}`);
    assert.deepEqual(causes.filter(c => c[1] === 5), [], `graine ${graine} : « Rompu ici : Morsure » sans Morsure`);
    for (const [tic, cause] of causes) if (cause === 3) assert.ok(coupes.has(tic), `graine ${graine}, tic ${tic} : une coupe d'Azur`);
  }
});
