// Aide des essais de la flèche d'un combat (208 b, 2 ; 216 a, lot T2b-4) : ton bras couché et Azur dessus, ou l'inverse ; et de quel côté du contact une flèche est posée, lu dans la trame.
import assert from 'node:assert/strict';
import { creerLecteur } from '../../src/interface/lecteur-trame.js';
import { versEcran } from '../../src/interface/camera.js';
import { trameEveil, segment } from './eveil-trame.mjs';
import { codeAzur } from './gestes-s1.mjs';

export const pave = (x0, y0, x1, y1) => { const L = []; for (let y = y0; y <= y1; y++) L.push(...segment(x0, y, x1, y)); return L; };
// ton bras couché, Azur dessus : à gauche (L05), au milieu, ou au bout ; et l'inverse, elle couchée et toi dessus
export const SCENES = [[pave(40, 51, 66, 53), pave(48, 40, 53, 50), [50, 51]], [pave(40, 51, 66, 53), pave(55, 40, 60, 50), [57, 51]], [pave(40, 51, 66, 53), pave(63, 44, 66, 50), [66, 51]], [pave(40, 51, 52, 53), pave(53, 46, 76, 49).concat(pave(53, 50, 56, 53)), [52, 52]]];
export function scene([bas, haut], K, { toi = false, tic = 300 } = {}) {
  const moi = toi ? haut : bas, elle = (toi ? bas : haut).map(([x, y]) => [x, y, 2]);
  return creerLecteur().lire(trameEveil({ corps: moi, etrangers: elle, epingles: [], jetons: { libres: 1 }, tic, gisements: [], taches: [], j2: { ...codeAzur(moi.length, elle.length), contact: (x, y) => K.find(c => c[0] === x && c[1] === y)?.[2] ?? 0 } }));
}
/** De la flèche à la cellule qui tombe, dixième de case par dixième : à qui est chaque corps rencontré, et à combien de cases d'elle est le premier. Sans rien prendre à l'écran. */
function chemin(q, o, [x, y]) {
  const c = q.camera.echelle, O = versEcran(q.camera, 0, 0), u = (o.x - O.x) / c, w = (o.y - O.y) / c, d = Math.hypot(x + 0.5 - u, y + 0.5 - w), L = [];
  for (let s = 0; s <= d; s += 0.1) { const X = Math.floor(u + s * (x + 0.5 - u) / d), Y = Math.floor(w + s * (y + 0.5 - w) / d), qui = q.vue.proprio[Y * q.vue.W + X]; if (qui > 0) L.push({ qui: qui === 1 ? 'toi' : 'elle', s, reste: d - s }); }
  return L;
}
export function duCote(q, o, cible, gagnant, ou) {
  const L = chemin(q, o, cible), demi = o.l / 2 / q.camera.echelle; assert.ok(L.length > 0, ou); assert.equal(L[0].qui, gagnant, `${ou} : elle vient du côté de l'autre, ou du vide`);
  assert.ok(L[0].s <= demi + 2.5, `${ou} : le corps du gagnant est à ${L[0].s.toFixed(1)} cases d'elle`); assert.ok(L.every(p => p.qui === gagnant || p.reste <= 1.6), `${ou} : elle passe par le corps de l'autre`);
}
