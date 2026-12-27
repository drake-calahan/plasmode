// Lot U1c du J3 (décisions 125, 126 ; audit de la passe d'interface, C1 et § 3.4, tâche U1-10 du § 5) : Azur nommée. À la
// première trame où une cellule d'Azur est révélée (champ 3, l'organisme de souche Azur au champ 23), la toile pose un
// anneau bleu #6cb2ff de 3 px cerné d'un liseré noir, et l'étiquette « Azur » (plaque bleue, texte #04121f, gras) ; la
// bulle « Azur, la rivale » (rencontres.js) désigne la même cellule. Sous la grammaire u1 seulement (option u1 de scene).
// La cellule désignée : la cellule révélée d'Azur la plus proche du centre de ses cellules révélées (elle ne saute pas
// d'un bout à l'autre du corps quand Azur pousse, comme le ferait la première dans l'ordre de lecture).
// Mutations qui doivent faire échouer ces essais : l'anneau sur une cellule d'un autre organisme ; l'anneau posé sans
// cellule d'Azur révélée ; l'anneau hors de u1 ; la première cellule dans l'ordre de lecture au lieu de la plus proche du
// centre ; le rayon non mis à l'échelle ; l'étiquette absente des étiquettes que les puces évitent ; la bulle sur une
// autre cellule que l'anneau ; le bleu ou le liseré absents au dessin.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { creerDocument } from './aides/dom.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';
import * as F from '../src/logique/trame-format.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { creerPartie, avancerPartie, prendreTrame, rendreTrame } from '../src/jeu/partie.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../src/interface/camera.js';
import { scene, etiquettesScene, creerLentilles } from '../src/interface/lentilles.js';
import { creerRencontres } from '../src/interface/rencontres.js';
import { celluleAzur } from '../src/interface/vue-ecran.js';

// la vraie trame de Premier contact au tic 1 (Azur pas encore révélée)
function vueDuLieu(nom, tic) {
  const lire = f => JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8'));
  const P = creerPartie(lire(`../src/logique/lieux/${nom}.json`), { graine: 1 });
  avancerPartie(P, tic);
  const T = prendreTrame(P), v = creerLecteur().lire(T.buffer.slice(0));
  rendreTrame(P, T.buffer);
  return v;
}
// l'organisme de souche Azur (champ 23) de la vue, ou 0
function orgAzur(v) {
  for (let r = 0; r < F.SO_LIGNES; r++) { const b = r * F.SO_LARGEUR; if (v.souches[b + F.SO_SOUCHE] === F.SOUCHE_AZUR) return v.souches[b + F.SO_NUMERO]; }
  return 0;
}
// la même vue, des cellules d'Azur révélées (le champ 3 ne porte, d'un autre organisme, que ce qui est révélé) ; sa ligne
// du champ 23 posée comme à la première trame qui la voit (avant, la ligne est VIDE : « une souche jamais vue »). Azur est
// l'organisme 2 de Premier contact (contact.json, rivales[0].numero), sa ligne la deuxième.
const ORG_AZUR = 2;
function avecAzur(v, cellules) {
  const b = (ORG_AZUR - 1) * F.SO_LARGEUR;
  v.souches[b + F.SO_NUMERO] = ORG_AZUR; v.souches[b + F.SO_SOUCHE] = F.SOUCHE_AZUR;
  assert.equal(orgAzur(v), ORG_AZUR);
  for (const [x, y] of cellules) v.proprio[y * v.W + x] = ORG_AZUR;
  return v;
}
function cameraDe(v, L, H) {
  const c = creerCamera({ largeur: v.W, hauteur: v.H, j2: true });
  redimensionner(c, L, H); poserBoite(c, { cx: v.W / 2, cy: v.H / 2, rayon: Math.min(v.W, v.H) / 2 - 2 });
  return c;
}

test('U1-10 : celluleAzur — aucune sans cellule d\'Azur révélée ; la plus proche du centre de ses cellules révélées ; jamais une cellule d\'un autre organisme', () => {
  const v = vueDuLieu('contact', 1);
  assert.equal(orgAzur(v), 0, 'au tic 1, Azur n\'est pas encore vue (sa ligne du champ 23 est VIDE)');
  assert.equal(celluleAzur(v), -1);
  // sa ligne posée, sans cellule révélée : rien non plus
  const b = (ORG_AZUR - 1) * F.SO_LARGEUR;
  v.souches[b + F.SO_NUMERO] = ORG_AZUR; v.souches[b + F.SO_SOUCHE] = F.SOUCHE_AZUR;
  assert.equal(celluleAzur(v), -1);
  // une cellule du joueur ne compte pas
  assert.ok(v.proprio.some(p => p === F.JOUEUR), 'le corps du joueur au tic 1');
  // trois cellules en ligne : celle du milieu ; une cellule du joueur au centre exact ne compte pas
  avecAzur(v, [[30, 40], [31, 40], [32, 40]]);
  assert.equal(celluleAzur(v), 40 * v.W + 31);
  avecAzur(v, [[60, 40]]);
  // centre des quatre : x 38,25 ; la plus proche est (32, 40)
  assert.equal(celluleAzur(v), 40 * v.W + 32);
});

// (refondu, lot T2b-13, décision 232 d) l'anneau plein est sur son cœur, dès qu'on le voit, et ne se pose plus au milieu de ce qu'on voit d'elle : il y montrait un endroit où son cœur n'est pas.
// Forme d'avant : l'anneau et « Azur » à la première cellule révélée, son cœur vu ou non.
const coeurVu = (v, x, y) => { v.vivres[F.VI_X] = x; v.vivres[F.VI_Y] = y; return v; };
test('U1-10 : scene() à la première trame où tu vois le cœur d\'Azur rend l\'anneau bleu et son étiquette sur lui ; rien avant, rien sur son corps seul (232 d), rien hors de u1 ; rayon 15 px à e = 1, 20 px à e = 1,35', () => {
  const avant = vueDuLieu('contact', 1), cam = cameraDe(avant, 823, 707);
  assert.equal(scene(avant, {}, cam, { u1: true }).azur, null, 'aucune cellule d\'Azur révélée : rien');
  const v = avecAzur(vueDuLieu('contact', 1), [[30, 40], [31, 40], [32, 40]]);
  assert.equal(scene(v, {}, cam, { u1: true }).azur.r, 0, 'son corps seul : pas d\'anneau ; son nom ne s\'écrit que sous une lentille');
  coeurVu(v, 31, 40);
  const s = scene(v, {}, cam, { u1: true }), p = versEcran(cam, 31.5, 40.5);
  assert.ok(s.azur, 'l\'anneau d\'Azur');
  assert.ok(Math.abs(s.azur.x - p.x) < 1 && Math.abs(s.azur.y - p.y) < 1, `centre ${s.azur.x}, ${s.azur.y} contre ${p.x}, ${p.y}`);
  assert.equal(s.azur.texte, 'Cœur d\'Azur');   // forme d'avant : « Azur »
  assert.equal(s.azur.r, 15);
  assert.equal(scene(v, {}, cam, { u1: true, echelle: 1.35 }).azur.r, 20);
  assert.equal(scene(v, {}, cam).azur, null, 'hors de la grammaire u1 (l\'acte II) : rien');
  // l'étiquette est une étiquette de la toile que les puces d'apparition évitent (audit § 3.6 : Azur avant les puces)
  const E = etiquettesScene(s, []);
  const ea = E.find(e => e.texte === 'Cœur d\'Azur');
  assert.ok(ea, 'l\'étiquette « Cœur d\'Azur » parmi les étiquettes de la toile');
  assert.ok(ea.x - ea.l / 2 > s.azur.x + s.azur.r, 'posée à droite de l\'anneau, sans le couvrir');
  assert.ok(Math.abs(ea.y - s.azur.y) < 1);
  for (const t of ['Azur', 'Cœur d\'Azur']) { const m = relever(t); assert.deepEqual(m, [], decrireManques(t, m)); }
});

test('U1-10 : la bulle « Azur, la rivale » désigne la même cellule que l\'anneau', () => {
  const v = avecAzur(vueDuLieu('contact', 1), [[30, 40], [31, 40], [32, 40], [60, 40]]);
  const R = creerRencontres({ lieu: 'contact', notions: [] });
  R.trame(v, 0, {});
  const b = R.bulle();
  assert.equal(b.id, 'azur');
  assert.deepEqual([b.ancre.x, b.ancre.y], [32, 40]);
});

// (T2b-16, décision 241 c) le grand anneau bleu disparaît partout, son losange le remplace (signes.js) ; seul reste le cercle en tirets d'où elle part (232 d). Forme d'avant : « l'anneau #6cb2ff de 3 px sur un liseré noir »
test('U1-10 et 241 c : au dessin, plus d\'anneau autour de son cœur en vue ; la plaque bleue et « Cœur d\'Azur » en #04121f', () => {
  const v = coeurVu(avecAzur(vueDuLieu('contact', 1), [[30, 40], [31, 40], [32, 40]]), 31, 40), cam = cameraDe(v, 823, 707);
  const dessin = u1 => {
    const toile = creerDocument().createElement('canvas');
    creerLentilles({ toile, densite: () => 1 }).dessiner(v, { lentille: 0 }, cam, { largeur: 823, hauteur: 707, u1 });
    return toile.getContext('2d').appels;
  };
  const A = dessin(true);
  let trait = null, fond = null, epaisseur = 1;
  const anneaux = [], liseres = [], plaques = [], ecrits = [];
  for (const x of A) {
    if (x[0] === '=strokeStyle') trait = x[1];
    else if (x[0] === '=fillStyle') fond = x[1];
    else if (x[0] === '=lineWidth') epaisseur = x[1];
    else if (x[0] === 'stroke' && trait === '#6cb2ff' && epaisseur === 3) anneaux.push(x);
    else if (x[0] === 'stroke' && /^rgba\(0, 0, 0/.test(trait) && epaisseur >= 7) liseres.push(x);
    else if (x[0] === 'fillRect' && fond === '#6cb2ff') plaques.push(x);
    else if (x[0] === 'fillText' && /^Cœur d['’]Azur$/.test(x[1])) ecrits.push(fond);
  }
  assert.equal(anneaux.length, 0, 'forme d\'avant : un anneau bleu de 3 px'); assert.equal(liseres.length, 0, 'ni son liseré noir');
  assert.equal(plaques.length, 1, 'la plaque bleue');
  assert.deepEqual(ecrits, ['#04121f'], '« Cœur d\'Azur » écrit en sombre sur la plaque');
  const B = dessin(false);
  assert.ok(!B.some(x => x[0] === 'fillText' && /Azur/.test(x[1])), 'hors de u1 : rien');
});
