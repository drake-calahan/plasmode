// Décision 155 (g) du J3, défauts D8 et D9 du joueur neuf de S1-1 (docs/v2/s1/neuf-s1-1.md), au Détour. D8 : le carnet disait « Trois
// coups de scalpel » après le premier des deux prélèvements ; il compte les coups passés, lus dans la trame. D9 : après le second,
// rien ne disait qu'il reste 90 s à tenir ; le panneau Objectif dit « Reste relié : 1:30 », et sa barre avance. Le Scripté du
// Détour, graine 1, et des trames fabriquées.
// (refondu au lot T2b-12, décision 226 a : tenu vingt secondes de suite après la dernière coupe, le flocon riche gagne la partie ; le compte part de 0:20, plus de 1:30, et la partie finit à 5 600, plus à 6 290.
// Formes d'avant : les instants 5400, 5550, 5700, 6000 et 6280, « 1:30 », « 1:15 », « 1:00 », « 0:30 », « 0:02 » ; une trame tenue au tic 5 700 dont la fin était 6 300, celle du lieu)
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { creerCarnetActe1 } from '../src/interface/carnet.js';
import { modeleHud, disposition } from '../src/interface/hud.js';
import { creerCamera, redimensionner } from '../src/interface/camera.js';
import { LIGNES_ACTE_I, texteLigne } from '../src/interface/textes/acte1.js';
import { prendreTrame, rendreTrame, republierTrame } from '../src/jeu/partie.js';
import { jouerScripte } from '../tools/automates/scriptes.mjs';
import { trameEveil, goutte } from './aides/eveil-trame.mjs';

const panneau = (v, [l, h] = [1400, 966]) => {
  const c = creerCamera({ largeur: v.W, hauteur: v.H, j2: true }); redimensionner(c, l, h);
  const b = modeleHud({ vue: v, etat: {}, camera: c, disposition: disposition(l, h, { j2: true, u1: true, portraitU1: true }), notions: ['appel', 'poussee'] }).bandeau;
  return { ...b.panneau, pastilles: { ...b.panneau.pastilles }, abrege: [...b.objectif] };
};

test('155 g : Le détour entier (Scripté, graine 2) : après le premier prélèvement, « Un coup de scalpel » ; après le second, « Reste relié », un décompte de vingt secondes et une barre qui avance', () => {
  const lecteur = creerLecteur(), carnet = creerCarnetActe1({ lieu: 'detour' }), dites = new Set(), P = new Map();
  // (refondu à la tâche S1-2c3 : la graine 1 avant ; depuis la décision 161 k le second prélèvement y rompt le flocon riche, que le Scripté relie
  // en 45 s : « Relie-le », puis « Reste relié »)
  jouerScripte('detour', { graine: 2, suivre: partie => {
    const prise = prendreTrame(partie); if (prise === null) return;
    const v = lecteur.lire(prise.buffer);
    carnet.trame(v, v.tic / 10, { notions: ['appel', 'poussee'] }); const l = carnet.ligne(); if (l !== null) dites.add(l.texte);
    if (v.tic === 5390 || (v.tic >= 5400 && v.tic % 50 === 0) || v.tic === 5590) P.set(v.tic, panneau(v));
    rendreTrame(partie, prise.buffer); republierTrame(partie);
  } });
  assert.ok(dites.has('Un coup de scalpel. Elle referme ailleurs.'), [...dites].filter(t => /scalpel/.test(t)).join(' | '));
  assert.ok(![...dites].some(t => /Trois coups/.test(t)));
  const avant = P.get(5390); assert.equal(avant.temps, ''); assert.equal(avant.condition, 'Coupé ? Relie-le en 1:30.');
  assert.deepEqual([5400, 5450, 5500, 5550, 5590].map(t => P.get(t).temps), ['Reste relié : 0:20', 'Reste relié : 0:15', 'Reste relié : 0:10', 'Reste relié : 0:05', 'Reste relié : 0:01']);
  assert.equal(Math.max(...P.keys()), 5600, 'gagnée vingt secondes après la coupe'); assert.deepEqual([P.get(5500).condition, P.get(5500).issue, P.get(5500).etape], ['', '', 'Prélèvements : 2 sur 2'], 'plus de coupe à venir : deux lignes de moins, une de plus');
  const barres = [5390, 5400, 5450, 5500, 5550, 5590].map(t => P.get(t).progres);
  for (let k = 1; k < barres.length; k++) assert.ok(barres[k] > barres[k - 1] || (k === 1 && barres[1] >= barres[0]), `la barre avance : ${barres}`);
  assert.ok(barres.at(-1) >= 980 && barres.at(-1) < 1000, String(barres.at(-1)));
  // (T2b-12, décision 226 a, « la ligne de l'objectif dit le nouveau compte » : en portrait aussi, avec ses mots. Forme d'avant : « 0:10 », seul)
  assert.deepEqual(P.get(5500).abrege[1], 'Reste relié : 0:10', 'en portrait aussi');
});

test('155 g : après le second prélèvement, le flocon riche perdu, le panneau dit « Relie-le » et le temps qui reste, et sa barre retombe ; sans l\'annonce du coup dans la trame, il compte encore le temps', () => {
  const v = (progres, fin = 5850, annonces = [[1, 3599, 5399, 5399, 3, 52, 40, 3, -1, -1, -1, 2]]) => creerLecteur().lire(trameEveil({ corps: goutte(52, 52), epingles: [], jetons: { libres: 1 }, tic: 5700, objectif: { id: 2, progres, cible: 1000, fin, gisement: 3, etape: 2 }, j2: { annonces } }));
  const p = panneau(v(500, 6300)); assert.equal(p.temps, 'Relie-le : 1:00'); assert.equal(p.progres, 500);
  assert.equal(panneau(v(750)).temps, 'Reste relié : 0:15'); assert.ok(panneau(v(750)).progres > 750);
  assert.equal(panneau(v(750, 5850, [])).temps, 'Reste relié : 0:15');
});

test('155 g : la ligne du carnet compte les coups : un, deux, trois', () => {
  const l = LIGNES_ACTE_I.find(q => q.id === 'detour.intervention');
  assert.deepEqual([1, 2, 3].map(coups => texteLigne(l, { coups })), ['Un coup de scalpel. Elle referme ailleurs.', 'Deux coups de scalpel. Elle referme ailleurs.', '3 coups de scalpel. Elle referme ailleurs.']);
});
