// PLASMODE v2 — l'écart d'une goutte (décision 260 a, 4 du cahier du J3 ; les deux joueurs neufs de T2b-2). Le losange du cœur d'Azur est toujours sur son cœur ; les épingles qui le
// couvriraient se dessinent à côté, et un fil les tient à leur cellule. Ici, la liste de ces écarts, posée sur la caméra une fois par image (ecarter-gouttes.js) : la carte, les signes, les mots et
// le doigt la lisent tous, et le doigt trouve donc une épingle là où elle est dessinée. Sans import : la sélection la lit aussi.

/** Les écarts d'une image, par cellule : deux épingles d'une même case n'en ont qu'un. `dx`, `dy` : en px de l'écran ; `demi` : le demi-losange, 0 sans lui, et (cx, cy) sa cellule. */
export class Ecarts {
  constructor(places = 64) { this.n = 0; this.x = new Int32Array(places); this.y = new Int32Array(places); this.dx = new Float64Array(places); this.dy = new Float64Array(places); this.demi = 0; this.cx = -1; this.cy = -1; }
}
/** Le rang de la cellule (x, y) dans `E`, − 1 : sa goutte est à sa place. */
export function rangEcart(E, x, y) { if (E !== null && E !== undefined) for (let k = 0; k < E.n; k++) if (E.x[k] === x && E.y[k] === y) return k; return -1; }
/** Le point `p` de l'écran, celui de la cellule (x, y), devient celui où sa goutte est dessinée. */
export function placerGoutte(camera, x, y, p) { const E = camera.ecarts, k = rangEcart(E, x, y); if (k >= 0) { p.x += E.dx[k]; p.y += E.dy[k]; } return p; }
