// Peau, C3 de près : les cellules vivantes que rien ne montre (hors grains et cible), en gros plan, à un instant et une phase.
//   powershell -ExecutionPolicy Bypass -File tools\banc.ps1 -Script tools\banc\peau-vides.mjs -Page v2.html
//     -Requete "mute&touch&dpr=2.6&toile=823x707&t=577&phase=0.5" -Largeur 839 -Hauteur 802
//   options : t (s, défaut 577), phase (défaut 0,5), zoom (défaut 5), n (défaut 4), tirage, nom (défaut peau-vides)
// Pour chaque cellule : sa biomasse, ses voisines vivantes, sa plus forte veine (D) ; la capture la met au centre de l'image.
// Captures : shots/<nom>-<t>-<k>.jpg
import { outils } from './peau-outils.mjs';
export default async (a) => {
  const { ev, pret, erreurs, aller } = outils(a);
  if (!(await pret())) return { erreurs: await erreurs() };
  const q = new URLSearchParams(await a.eval('location.search'));
  const t = Number(q.get('t') || 577), ph = Number(q.get('phase') || 0.5), zoom = Number(q.get('zoom') || 5), n = Number(q.get('n') || 4), nom = q.get('nom') || 'peau-vides';
  await ev('__v2.recommencer(true)');
  await aller(t, 4);
  const k0 = await ev(`Math.round((((${ph} - __v2.peau.phase) % 1 + 1) % 1) * 360)`); if (k0 > 0) await ev(`__v2.avancer(${k0} / 60)`);
  const c1 = await ev('__v2.couverture(true)'), c2 = await ev('__v2.couverture(false)');
  const vus = new Set(), cand = [];
  for (const e of [...c1.listeVides, ...c2.listeVides]) { const cle = e[0] + ',' + e[1]; if (e[7] || vus.has(cle)) continue; vus.add(cle); cand.push(e); }
  const cellules = [];
  for (let k = 0; k < Math.min(n, cand.length); k++) {
    const [x, y] = cand[k];
    const [X, Y] = await ev(`__v2.peau.versEcran(${(x + 0.5) * 8}, ${(y + 0.5) * 8})`);
    const env = await ev(`(() => { const M = __v2.monde, W = M.W, i = ${y} * W + ${x}, DX = [1, 0, 1, -1], DY = [0, 1, 1, 1]; let v = 0, d = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dx || dy) v += M.alive[i + dx + dy * W];
      for (let k = 0; k < 4; k++) { d = Math.max(d, M.D[4 * i + k]); const j = i - DX[k] - W * DY[k]; if (j >= 0) d = Math.max(d, M.D[4 * j + k]); }
      return { voisines: v, m: +M.m[i].toFixed(3), Dmax: +d.toFixed(2), Dvis: __v2.peau.R.Dvis }; })()`);
    await ev(`__v2.vue(${X}, ${Y}, ${zoom})`);
    await ev(`__v2.capture("${nom}-${t}-${k}")`);
    cellules.push({ k, cellule: [x, y], ecran: [+X.toFixed(1), +Y.toFixed(1)], liste: cand[k], ...env });
  }
  await ev('__v2.vue()');
  return { phase: await ev('+__v2.peau.phase.toFixed(3)'), seule: [c1.partTissu, c1.partVeines], image: [c2.partTissu, c2.partVeines, c2.partTissuHg, c2.partVeinesHg],
    candidates: cand.length, cellules, erreurs: await erreurs() };
};
