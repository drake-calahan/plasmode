// Aide des essais de la flèche d'un combat (208 b, 2 ; 216 a, lot T2b-4) : ton bras couché et Azur dessus, ou l'inverse ; et de quel côté du contact une flèche est posée, lu dans la trame.
import assert from 'node:assert/strict';
import { creerLecteur } from '../../src/interface/lecteur-trame.js';
import { versEcran } from '../../src/interface/camera.js';
import { trameEveil, segment } from './eveil-trame.mjs';
import { codeAzur } from './gestes-s1.mjs';

export const pave = (x0, y0, x1, y1) => { const L = []; for (let y = y0; y <= y1; y++) L.push(...segment(x0, y, x1, y)); return L; };
// ton bras couché, Azur dessus : à gauche (L05), au milieu, ou au bout ; et l'inverse, elle couchée et toi dessus
export const SCENES = [[pave(40, 51, 66, 53), pave(48, 40, 53, 50), [50, 51]], [pave(40, 51, 66, 53), pave(55, 40, 60, 50), [57, 51]], [pave(40, 51, 66, 53), pave(63, 44, 66, 50), [66, 51]], [pave(40, 51, 52, 53), pave(53, 46, 76, 49).concat(pave(53, 50, 56, 53)), [52, 52]]];
export function scene([bas, haut], K, { toi = false, tic = 300, coeurs = undefined } = {}) {
  const moi = toi ? haut : bas, elle = (toi ? bas : haut).map(([x, y]) => [x, y, 2]);
  return creerLecteur().lire(trameEveil({ corps: moi, etrangers: elle, epingles: [], jetons: { libres: 1 }, tic, gisements: [], taches: [], ...(coeurs ? { coeurs } : null), j2: { ...codeAzur(moi.length, elle.length), contact: (x, y) => K.find(c => c[0] === x && c[1] === y)?.[2] ?? 0 } }));
}
/** De la flèche à la cellule qui tombe, dixième de case par dixième : à qui est chaque corps rencontré, et à combien de cases d'elle est le premier. Sans rien prendre à l'écran. */
function chemin(q, o, [x, y]) {
  const c = q.camera.echelle, O = versEcran(q.camera, 0, 0), u = (o.x - O.x) / c, w = (o.y - O.y) / c, d = Math.hypot(x + 0.5 - u, y + 0.5 - w), L = [];
  for (let s = 0; s <= d; s += 0.1) { const X = Math.floor(u + s * (x + 0.5 - u) / d), Y = Math.floor(w + s * (y + 0.5 - w) / d), qui = q.vue.proprio[Y * q.vue.W + X]; if (qui > 0) L.push({ qui: qui === 1 ? 'toi' : 'elle', s, reste: d - s }); }
  return L;
}
const PX_TOUCHE = 12, OR = '#ffd84a', BLEU = '#5fc8ff';
/** La pointe de la flèche `o`, telle que la toile l'a reçue : le premier sommet de son dessin. */
export function pointeDe(q, o) {
  const F = q.N.formes.filter(f => f.points.length >= 7 && (f.couleur === OR || f.couleur === BLEU)), loin = f => Math.hypot(f.points.reduce((a, v) => a + v[0], 0) / f.points.length - o.x, f.points.reduce((a, v) => a + v[1], 0) / f.points.length - o.y);
  assert.ok(F.length > 0, 'une flèche dessinée'); return F.sort((a, b) => loin(a) - loin(b))[0].points[0];
}
/** Les cellules du perdant qui touchent le gagnant (huit voisines), à huit cases au plus de [x, y] : le contact que la flèche juge, lu dans la trame. */
export function contactDuPerdant({ vue }, [x, y], gagnant) {
  const L = [], camp = (u, w) => (u < 0 || w < 0 || u >= vue.W || w >= vue.H || vue.revele[w * vue.W + u] !== 1 || vue.proprio[w * vue.W + u] === 0 ? null : vue.proprio[w * vue.W + u] === 1 ? 'toi' : 'elle');
  for (let w = y - 8; w <= y + 8; w++) for (let u = x - 8; u <= x + 8; u++) { const c = camp(u, w); if (c === null || c === gagnant) continue; let touche = false; for (let k = 0; k < 9; k++) touche = touche || camp(u + k % 3 - 1, w + Math.floor(k / 3) - 1) === gagnant; if (touche) L.push([u, w]); }
  return L;
}
/** (219 b) Le trait d'une flèche : de la cellule qu'il relie à sa pointe, en px ; null, elle n'en a pas. */
export function traitDe(q, o) {
  const [X, Y] = pointeDe(q, o), T = q.N.traits.filter(t => t.couleur === o.couleur && t.chemins.some(c => c.length === 2 && Math.hypot(c[1][0] - X, c[1][1] - Y) < 0.01)); assert.ok(T.length <= 1); return T.length === 0 ? null : T[0].chemins[0];
}
/** (219 b) Ce que montre la flèche : les cellules du contact que sa pointe touche, à douze pixels au plus, la plus proche d'abord ; sinon la cellule qui tombe, et un trait court va de l'une à l'autre. */
export function montree(q, o, cible, gagnant, ou) {
  const [X, Y] = pointeDe(q, o), px = ([u, w]) => { const p = versEcran(q.camera, u + 0.5, w + 0.5); return Math.hypot(p.x - X, p.y - Y); }, L = contactDuPerdant(q, cible, gagnant).sort((a, b) => px(a) - px(b)), [c] = L, e = q.d.e > 1 ? q.d.e : 1, t = traitDe(q, o);
  if (c !== undefined && px(c) <= PX_TOUCHE + 0.01) { assert.equal(t, null, `${ou} : elle touche le contact, et un trait en plus`); return L.filter(a => px(a) <= PX_TOUCHE + 0.01); }
  assert.ok(t !== null, `${ou} : sa pointe est à ${c === undefined ? 'mille lieues' : `${px(c).toFixed(1)} px`} du contact, et rien ne l'y relie`); const p = versEcran(q.camera, cible[0] + 0.5, cible[1] + 0.5); assert.ok(Math.hypot(t[0][0] - p.x, t[0][1] - p.y) < 0.01, `${ou} : le trait va ailleurs`); assert.ok(px(cible) <= 56.01 * e, `${ou} : un trait de ${px(cible).toFixed(0)} px n'est pas court`);
  return [cible];
}
export function duCote(q, o, cible, gagnant, ou) {
  const juger = c => { const L = chemin(q, o, c), demi = o.l / 2 / q.camera.echelle; return L.length === 0 || L[0].qui !== gagnant ? 'elle vient du côté de l\'autre, ou du vide' : L[0].s > demi + 2.5 ? `le corps du gagnant est à ${L[0].s.toFixed(1)} cases d'elle` : L.some(p => p.qui !== gagnant && p.reste > 1.6) ? 'elle passe par le corps de l\'autre' : null; };
  const J = montree(q, o, cible, gagnant, ou).map(juger); assert.ok(J.includes(null), `${ou} : ${J[0]}`);
}
/** Les cellules des deux corps dont le milieu est sous le dessin de la flèche : `{ toi, elle }`, des listes de cellules. */
export function sousElle(q, o) {
  const F = q.N.formes.filter(f => f.points.length >= 7 && f.couleur === o.couleur && Math.hypot(f.points[0][0] - pointeDe(q, o)[0], f.points[0][1] - pointeDe(q, o)[1]) < 0.01)[0].points, R = { toi: [], elle: [] }, W = q.vue.W;
  for (let i = 0; i < q.vue.N; i++) { const P = q.vue.proprio[i]; if (P === 0 || P > 9) continue; const x = i % W, y = (i - x) / W, m = versEcran(q.camera, x + 0.5, y + 0.5); let dedans = false; for (let a = 0, b = F.length - 1; a < F.length; b = a++) if ((F[a][1] > m.y) !== (F[b][1] > m.y) && m.x < F[a][0] + (m.y - F[a][1]) * (F[b][0] - F[a][0]) / (F[b][1] - F[a][1])) dedans = !dedans; if (dedans) R[P === 1 ? 'toi' : 'elle'].push([x, y]); }
  return R;
}
