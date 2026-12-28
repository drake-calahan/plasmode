// Sprint S1, lot S1-2, tâche S1-2c3 (décisions 161 h et k, 164 f et h, 165 et 173 a du cahier du J3) : ce que l'écran dit des ordres neufs.
// - 161 (k) : l'Appel posé sur une odeur devient un Appel sur le flocon qui s'est révélé ; l'écran le dit au flocon, 3 s, et au carnet une
//   fois. Forme d'avant : l'épingle changeait de place sans un mot.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-s2c3.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { bandeau, LARGEUR_MENACE } from '../src/interface/hud.js';
import { creerRessenti, placerRessenti } from '../src/interface/ressenti.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../src/interface/camera.js';
import { trameEveil, partsDeliees } from './aides/eveil-trame.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';
import { CORPS } from './aides/ordres-s2c1.mjs';

const W = 104, net = t => (t ?? '').replaceAll('\u00a0', ' ');
const conforme = t => { const m = relever(net(t)); assert.deepEqual(m, [], decrireManques(t, m)); };
/** Un ressenti nourri de trames fabriquées, tic après tic : `lire({ … })` rend la vue du tic suivant. */
function fil(base = {}) {
  const r = creerRessenti(), lecteur = creerLecteur(); let tic = 300;
  return { r, lire(o = {}, pas = 1) { tic += pas; const v = lecteur.lire(trameEveil({ corps: CORPS, tic, ...base, ...o })); r.trame(v); return v; } };
}
/** Les étiquettes du ressenti `r`, posées sur une page de 823 × 707. */
function posees(r) {
  const camera = creerCamera({ largeur: W, hauteur: W, j2: true });
  redimensionner(camera, 823, 707); poserBoite(camera, { cx: 52, cy: 52, rayon: 50 });
  return { camera, l: placerRessenti(r.modele, camera, (x, y) => versEcran(camera, x + 0.5, y + 0.5), { mesurer: t => 8 * t.length }).etiquettes };
}

test('161 (k) : l\'écran dit que l\'Appel suit l\'odeur jusqu\'au flocon qui se montre : au flocon pendant 3 s, au carnet une fois', () => {
  const f = fil({ epingles: [{ numero: 4, x: 68, y: 50, t0: 100 }] });
  f.lire(); assert.deepEqual(f.r.annonces(), []);
  f.lire({ evenements: [{ type: 'odeurSuivie', a1: 4, a2: 1, a3: 50 * W + 68 }] });
  const mot = () => posees(f.r).l.map(e => net(e.texte)).filter(t => /odeur/.test(t));
  assert.deepEqual(mot(), ['L\'odeur menait ici : ton Appel prend ce flocon']);
  const lignes = f.r.annonces().map(a => net(a.texte));
  assert.deepEqual(lignes, ['L\'odeur que suivait ton Appel s\'est montrée : il va maintenant à ce flocon.']);
  for (const t of [...mot(), ...lignes]) conforme(t);
  assert.ok(posees(f.r).l.every(e => !e.alerte), 'une nouvelle, pas une alerte');
  f.lire(); assert.deepEqual(f.r.annonces(), [], 'le carnet ne le redit pas');
  f.lire({}, 28); assert.equal(mot().length, 1, '3 s'); f.lire({}, 2); assert.deepEqual(mot(), []);
});

// (161, critère 2 : 0 panneau coupé ; vraie page, Premier contact en 369 × 905, tic 1501) « Délié : 1 corps délié, −1 S » prenait trois lignes dans
// une place de deux : sa perte, coupée, ne se lisait pas
test('161 (critère 2) : au portrait, l\'état Délié tient sur les deux lignes de sa place, sa perte comprise ; au paysage, sa ligne d\'avant', () => {
  // (T2b-4, décision 193 c) une part se compte dès cinq cellules : la trame en porte `n` d'une taille à compter. Forme d'avant : le compte de la trame, sans une cellule déliée au corps
  const texte = (portrait, n, x) => net(bandeau(creerLecteur().lire(trameEveil({ corps: [...CORPS, ...partsDeliees(n)], delie: { n, x } })), 0, { portrait }).alterne);
  const lignes = t => { const l = ['']; for (const m of t.split(' ')) { const k = l.length - 1, s = l[k] === '' ? m : `${l[k]} ${m}`; if (s.length * 7.4 <= LARGEUR_MENACE - 20 || l[k] === '') l[k] = s; else l.push(m); } return l; };
  // (T2b-16, décision 244 : le mot de la croix. Formes d'avant : « Délié : 1 corps délié, −1 S » ; « Délié, −1 S », « Délié, ± 0 S », « 2 déliés, −14 S », « 3 déliés, −128 S »)
  assert.equal(texte(false, 1, 1), '1 bras coupé, −1 S'); assert.ok(lignes(texte(false, 1, 1)).length > 2);
  for (const [n, x, dit] of [[1, 1, '1 coupé, −1 S'], [1, 0.2, '1 coupé, ± 0 S'], [2, 14, '2 coupés, −14 S'], [3, 128, '3 coupés, −128 S']]) {
    const t = texte(true, n, x); assert.equal(t, dit); conforme(t);
    assert.ok(lignes(t).length <= 2 && lignes(t).every(m => m.length * 7.4 <= LARGEUR_MENACE - 20), `${t} : ${lignes(t).join(' / ')}`);
  }
});
