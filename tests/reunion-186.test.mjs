// Tâche S1-2f, décision 186 du J3 (cahier, § 0.68 ; docs/v2/s1/lot-s1-2f.md) : la réunion de la barre d'ordres (S1-2c3) et des causes (S1-2e).
// Ce que les deux disaient chacune de leur côté, et qui se couvrait ou se contredisait une fois réuni.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerCamera, redimensionner, poserBoite } from '../src/interface/camera.js';
import { descriptionEveil } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { pageDe, vueDe } from './aides/viser-163.mjs';
import { GENRES_INTENTION as G } from '../src/interface/lecteur-trame.js';
import { readFileSync } from 'node:fs';
import { disposition, placeCarnet } from '../src/interface/hud.js';
import { creerRessenti, placerRessenti } from '../src/interface/ressenti.js';

const net = t => (t ?? '').replaceAll('\u00a0', ' '), TAILLES = [[1400, 966], [823, 707], [390, 844]];
const CORPS = Array.from({ length: 15 }, (_, k) => [45 + k, 52]), AZUR = Array.from({ length: 9 }, (_, k) => [62 + k, 50]);
const vue = o => vueDe(descriptionEveil({ corps: CORPS, etrangers: AZUR.map(([x, y]) => [x, y, 2]), epingles: [], gisements: [], taches: [], coeurs: [{ x: 45, y: 52 }], jetons: { libres: 1 }, tic: 300, ...o, j2: { ...codeAzur(CORPS.length, AZUR.length), ...o.j2 } }));
const camera = ([L, H]) => { const c = creerCamera({ largeur: 104, hauteur: 104, j2: true }); redimensionner(c, L, H); poserBoite(c, { cx: 56, cy: 52, rayon: 30 }); return c; };
const coupent = (a, b) => Math.abs(a.x - b.x) < (a.l + b.l) / 2 && Math.abs(a.y - b.y) < (a.h + b.h) / 2;

// (T2b-16, décision 244) formes d'avant : « Coupe d'Azur dans 3 s ».
// (vu sur la partie refaite de tests/captures-s2c2.test.mjs, tic 3 903 : « Coupe d'Azur dans 3 s » sur « Azur dévore ton cœur dans 5 s »)
test('186, étiquettes : deux annonces d\'Azur au même endroit s\'écrivent l\'une au-dessus de l\'autre ; loin l\'une de l\'autre, chacune à sa place', () => {
  for (const taille of TAILLES) {
    const lire = (x, y) => pageDe(vue({ j2: { intentionsAutres: [[2, G.sort, 60, 50, 1, 350], [2, G.coupeEtrangere, x, y, 1, 330]] } }), camera(taille)).mots.filter(m => /^Azur (dévore|te coupe)/.test(net(m.texte)));
    const [a, b] = lire(61, 50), [, loin] = lire(61, 70), ou = taille.join(' × ');
    assert.ok(a && b && loin, `${ou} : les deux mots`); assert.ok(!coupent(a, b), `${ou} : « ${b.texte} » sur « ${a.texte} »`);
    assert.ok(b.y < a.y && a.y - b.y <= a.h + 4, `${ou} : juste au-dessus`); assert.ok(loin.y > a.y, ou);
  }
});

// (décision 209, lot T2b-6 : la proposition de rapprocher le cœur se tait, tests/conseils-209.test.mjs. Forme d'avant : « 186 et 181 (a) : la proposition de rapprocher le cœur ne dit « a faim »
// que du cœur dont l'étiquette le dit ; de l'autre, « Peu de sucre arrive ici » ». L'étiquette garde sa règle, tests/textes-eveil et tests/coeur-faim-163)

// (vu sur la vraie page, 390 × 844, la fiche du cœur ouverte : « Ton Appel vers la droite n'avance plus : Azur lui barre le passage », montée au-dessus de la fiche, s'écrivait
// sur « 2 à toi, 1 d'Azur s'usent : 1 pouls ». Les mots de la mêlée évitaient sa place d'en bas, où elle n'était plus)
test('186, étiquettes : au portrait, une fiche ouverte, la ligne du carnet monte sur la carte et les mots de la mêlée évitent la place où elle est', () => {
  const barre = ['appel', 'dabord', 'tenir', 'route', 'relier', 'coeur', 'lame'], d = disposition(390, 844, { j2: true, portraitU1: true, barre }), etat = { feuille: { genre: 'coeur', rang: 0, puces: [] } };
  const q = placeCarnet(d, etat, { x: 0, y: 0, l: 0, h: 0 }); assert.ok(q.y + q.h <= d.places.puces.y && q.y < d.places.carnet.y, 'elle est montée');
  const usee = { numero: 3, x1: 60, y1: 52, route: false, mots: ['Ton Appel s\'éteint dans 0:12 : il n\'avance plus'] }, m = { ...creerRessenti().modele, services: [usee] }, milieu = () => ({ x: q.x + q.l / 2, y: q.y + q.h / 2 + 10 });
  const posee = bandeau => placerRessenti(m, camera([390, 844]), milieu, { mesurer: t => 6.7 * t.length + 8, bandeau }).etiquettes[0], dessous = o => o !== undefined && Math.abs(o.x - q.x - q.l / 2) < (o.l + q.l) / 2 && Math.abs(o.y - q.y - q.h / 2) < (o.h + q.h) / 2;
  assert.ok(dessous(posee([{ ...d.places.carnet }])), 'la place d\'en bas ne la protège pas'); assert.ok(!dessous(posee([{ ...q }])));
  assert.match(readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8'), /entreeLentilles\.carnet = entreeHud\.placeLigne \?\? \(ligne && d\.places\.carnet \? placeCarnet\(d, etat, /);
});
