// Lot T2b-24, la suite de 254 (b) 1 (cahier du J3, § 0.136) : une fiche montre tous ses boutons, ses puces aussi. À Premier contact, graine 4461, à 360 × 740, « Épingle 3. L'épingle 1 passe d'abord : ce bras
// pousse lentement. » couvrait le haut des puces d'une fiche : la bulle s'y croyait haute de deux lignes, elle en fait trois. Son compte divisait les signes par la largeur, sans la croix (28 px, pas 12) ni les mots
// qu'une ligne ne coupe pas. Les lignes vraies ci-dessous sont mesurées sur la page, à 270 px.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t2b24.mjs (H).
import test from 'node:test';
import assert from 'node:assert/strict';
import { disposition, modeleHud, hauteurBulle, LARGEUR_BULLE } from '../src/interface/hud.js';
import { casesBarre } from '../src/interface/ordres.js';
import { creerCamera, poserBoite, redimensionner } from '../src/interface/camera.js';
import { lireLieu } from './aides/s1.mjs';
import { lire } from './aides/signes-206.mjs';

const LIEU = lireLieu('contact'), NOTIONS = [...LIEU.notions, ...(LIEU.aides ?? [])], LIGNE = 14 * 1.35, haute = n => 16 + (1 + n) * LIGNE;
const FAIM = "Épingle 3. L'épingle 1 passe d'abord : ce bras pousse lentement.";
const VRAIES = [[FAIM, 3], ['Ton corps est recousu : ton second cœur a fondu dans le premier.', 3], ['Ton cœur est sur ce bras : [Rétracter] ne rend que le côté touché.', 3], ['Azur, la rivale. Ses fils ne se rejoignent jamais.', 2]];

test('T2b-24 : une bulle étroite compte ses lignes comme la page : les mots entiers, et la place de la croix', () => {
  for (const [texte, n] of VRAIES) { const h = hauteurBulle(texte, LARGEUR_BULLE, 1); assert.ok(h >= haute(n) && h < haute(n + 1), `${texte} : ${h} px pour ${haute(n)}`); }
  for (const e of [1, 1.25, 1.5]) assert.equal(Math.round(hauteurBulle(FAIM, LARGEUR_BULLE * e, e)), Math.round(hauteurBulle(FAIM, LARGEUR_BULLE, 1) * e), `échelle ${e}`);
  // un mot plus long qu'une ligne se coupe ; un texte vide garde sa ligne ; une bulle large ne change pas
  assert.equal(hauteurBulle('x'.repeat(66), LARGEUR_BULLE, 1), hauteurBulle('x'.repeat(40), LARGEUR_BULLE, 1)); assert.equal(hauteurBulle('', LARGEUR_BULLE, 1), hauteurBulle('x', LARGEUR_BULLE, 1));
  for (const [texte] of VRAIES) assert.equal(hauteurBulle(texte, 344, 1), haute(2) + 4, texte);
});

test('T2b-24 : au téléphone, la bulle ne couvre pas les puces d\'une fiche ouverte, à sa hauteur vraie', () => {
  let etroites = 0;
  for (const [l, h] of [[360, 740], [390, 844], [412, 915]]) {
    const d = disposition(l, h, { j2: true, portraitU1: true, barre: casesBarre(NOTIONS) }), camera = creerCamera({ largeur: 104, hauteur: 104, j2: true }); redimensionner(camera, l, h, d.marges); poserBoite(camera, { cx: 52.5, cy: 52.5, rayon: 50 });
    const P = d.places.puces, feuille = { genre: 'coeur', rang: 0, x: 30, y: 52, puces: [{ genre: 'structure', numero: 1, texte: 'Tronc' }] };
    for (let x = 20; x <= 84; x += 8) for (let y = 12; y <= 76; y += 8) {
      const vue = lire([], { epingles: [{ numero: 1, type: 1, x, y }, { numero: 2, type: 1, x: 104 - x, y: Math.min(80, y + 24) }] });
      const b = modeleHud({ vue, etat: { feuille }, camera, disposition: d, notions: NOTIONS, bulle: { id: 'faim', titre: "L'Appel 1 d'abord", texte: FAIM, partante: false, ancre: { genre: 'monde', x, y, place: null } } }, {}).bulle;
      if (b.l > LARGEUR_BULLE) continue; etroites++;
      assert.ok(b.y + haute(3) <= P.y || b.y >= P.y + P.h, `${l} × ${h}, épingle en (${x}, ${y}) : la bulle finit à ${b.y + haute(3)}, les puces commencent à ${P.y}`);
    }
  }
  assert.ok(etroites > 5, `${etroites} bulles étroites`);
});
