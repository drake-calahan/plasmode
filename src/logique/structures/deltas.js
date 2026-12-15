// PLASMODE v2 — structures du réseau : détecteur de delta (classe éventail).
// Au moins deltaRayons (deltaRayonsBas au maintien) rayons du masque brut traversent la couronne ]r + 1,5 ; r + 4,5] d'un
// gisement vivant, touché par l'organisme et ancré dans son graphe (r : rayon du gisement). Rayon : composante 8-connexe
// du masque brut dans la couronne, présente dans ses deux anneaux (jusqu'à r + 3, puis au-delà) ; deux veines qui se
// touchent dans la couronne ne font qu'un rayon. Éventail : |Σ vecteurs unitaires des rayons| / n ≥ eventail.
// La couronne est relue à chaque passe (aucune table gardée) ; le delta est apparié par son gisement (le plus petit numéro
// de l'amas du site : il ne change pas quand l'index des sites est refait).

import { NA, T_DELTA, attribut } from './types.js';
import { pousser, deposer, abandonner } from './candidats.js';

const A_GIS = attribut(T_DELTA, 'gisement'), A_RAYONS = attribut(T_DELTA, 'rayons'), A_CONC = attribut(T_DELTA, 'concentration');

export function deltas(monde, X) {
  const P = X.P, { tampon, zone, vis, pile, o8, gX, gY, gRayon, gVivant, gTouche, gMarque, siteDeb, siteCells, L, H } = X;
  const mv = monde.masqueVeine, proprio = monde.proprio, id = X.id, stp = X.stPasse;
  for (let g = 0; g < X.nSites; g++) {
    if (!gVivant[g] || !gTouche[g] || gMarque[g] !== stp) continue;      // le gisement doit être un nœud du graphe
    const r = gRayon[g], cx = gX[g], cy = gY[g], a = (r + 1.5) * (r + 1.5), b = (r + 3) * (r + 3), d2 = (r + 4.5) * (r + 4.5);
    const R = Math.ceil(r + 5), icx = Math.round(cx), icy = Math.round(cy);
    const xa = icx - R < 0 ? 0 : icx - R, xb = icx + R > L - 1 ? L - 1 : icx + R, ya = icy - R < 0 ? 0 : icy - R, yb = icy + R > H - 1 ? H - 1 : icy + R;
    // cellules de la couronne marquées (tampon), avec leur anneau (zone) ; on compte celles du masque brut
    const st = ++X.stTampon; let nv = 0;
    for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) {
      const dx = x - cx, dy = y - cy, dd = dx * dx + dy * dy; if (!(dd > a && dd <= d2)) continue;
      const i = y * L + x; tampon[i] = st; zone[i] = dd <= b ? 1 : 2; if (mv[i] === 1 && proprio[i] === id) nv++;
    }
    if (nv < 2 * P.deltaRayonsBas) continue;                 // un rayon qui traverse la couronne y compte au moins 2 cellules
    const sv = ++X.stVis, deb = X.cPos; let nr = 0, rx = 0, ry = 0;
    for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) {
      const p0 = y * L + x; if (tampon[p0] !== st || mv[p0] !== 1 || proprio[p0] !== id || vis[p0] === sv) continue;
      let sp = 0, z = 0, sx = 0, sy = 0, nb = 0; const d0 = X.cPos; vis[p0] = sv; pile[sp++] = p0;
      while (sp) {
        const p = pile[--sp]; z |= zone[p]; sx += p % L; sy += (p / L) | 0; nb++; pousser(X, p);
        for (let d = 0; d < 8; d++) { const q = p + o8[d]; if (tampon[q] === st && mv[q] === 1 && proprio[q] === id && vis[q] !== sv) { vis[q] = sv; pile[sp++] = q; } }
      }
      if (z !== 3) { X.cPos = d0; continue; }                // ne traverse pas les deux anneaux : pas un rayon
      nr++; const ex = sx / nb - cx, ey = sy / nb - cy, l = Math.sqrt(ex * ex + ey * ey); if (l > 0) { rx += ex / l; ry += ey / l; }
    }
    if (nr < P.deltaRayonsBas) { abandonner(X, deb); continue; }
    const conc = Math.sqrt(rx * rx + ry * ry) / nr;
    for (let k = siteDeb[g]; k < siteDeb[g + 1]; k++) pousser(X, siteCells[k]);
    const num = X.gNumero[g], c = deposer(X, T_DELTA, nr >= P.deltaRayons, deb, num, conc >= P.eventail ? 1 : 0); if (c < 0) continue;
    const B = c * NA, A = X.cA; A[B + A_GIS] = num; A[B + A_RAYONS] = nr; A[B + A_CONC] = conc;
  }
}
