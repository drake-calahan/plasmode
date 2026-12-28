// Aide des essais des bulles (décision 208 b 4 du J3, lot T2b-4) : une bulle se lit à la ligne du bas ; pour voir ce qu'elle évite plus haut, des écrans où le bas, et un côté, sont pris.
export const coupent = (a, b) => Math.min(a.x + a.l, b.x + b.l) - Math.max(a.x, b.x) > 1 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 1;
/** Des listes de places prises (comme `datees` de modeleHud) : tout ce qui est sous une hauteur, seul ou avec un des deux côtés. */
export function blocages(d, pas = 24) {
  const L = d.largeur, H = d.hauteur, listes = [];
  for (let y = 80 * d.e; y < H - 60 * d.e; y += pas * d.e) { const bas = { x: 0, y, l: L, h: H - y }; listes.push([bas]); for (let k = 3; k <= 7; k++) { const u = L * k / 10; listes.push([bas, { x: 0, y: 0, l: u, h: H }], [bas, { x: u, y: 0, l: L - u, h: H }]); } }
  return listes;
}
/** Y a-t-il une place pour une bulle de l × h qui ne coupe aucune de ces places, avec le jeu du pas de la recherche ? */
export function placeExiste(d, prises, l, h) {
  const m = 8 * d.e, j = 24 * d.e;
  for (let y = m; y + h + j <= d.hauteur - m; y += 6) for (let x = m; x + l + j <= d.largeur - m; x += 6) if (!prises.some(q => coupent({ x, y, l: l + j, h: h + j }, q))) return true;
  return false;
}
