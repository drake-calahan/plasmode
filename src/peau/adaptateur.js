// PLASMODE v2 — l'adaptateur de la peau (cahier du J1, § 7.7, lot C) : depuis la trame seule (la vue du lecteur), il
// remplit le corps que lit le pilote de la peau (docs/v2/peau.md, « Le corps vu par la peau ») :
//   W, H, tick      la maille et le tic joué ;
//   alive[i]        1 si la cellule est au joueur (champ 3 égal à 1), 0 sinon ;
//   m[i], sat[i]    biomasse et satisfaction (champ 2) ;
//   food[i]         reste du sol (champ 6), nul hors du révélé ;
//   phi[i]          concentration (champ 19) ;
//   D[4i+k], Q[4i+k] pour chaque arête avant k (E, S, SE, SO, l'ordre du pilote et du champ 5) : D = D_k, Q = |Qm_k|.
// Le pilote attend un débit positif, qu'il oriente par phi : là où le signe de Qm contredit phi (la pompe du pouls), le
// sens montré est celui de phi, comme le dit peau.md. Ni le cœur ni le Lobe gras ne passent ici (la surcouche les montre).
// Aucune allocation par tic : les tableaux sont faits à la création et remplis en place.
import { CE_M, CE_SAT, CE_LARGEUR, VE_D, VE_QM, VE_LARGEUR, JOUEUR } from '../interface/lecteur-trame.js';

/** L'adaptateur d'une maille W × H : `{ corps, remplir(vue) }` ; remplir rend `corps`, rempli depuis la vue. */
export function creerAdaptateur(W, H) {
  if (!Number.isInteger(W) || !Number.isInteger(H) || W < 1 || H < 1) throw new RangeError('adaptateur : maille entière d\'au moins une cellule');
  const N = W * H;
  const corps = {
    W, H, tick: 0,
    alive: new Uint8Array(N), m: new Float32Array(N), sat: new Float32Array(N), food: new Float32Array(N),
    phi: new Float32Array(N), D: new Float32Array(4 * N), Q: new Float32Array(4 * N),
  };
  function remplir(vue) {
    if (vue.W !== W || vue.H !== H) throw new RangeError(`adaptateur : trame de ${vue.W} × ${vue.H}, l'adaptateur est fait pour ${W} × ${H}`);
    const pr = vue.proprio, ce = vue.cellules, ve = vue.veines, rv = vue.revele, rs = vue.resteSol, ph = vue.phi;
    const alive = corps.alive, m = corps.m, sat = corps.sat, food = corps.food, phi = corps.phi, D = corps.D, Q = corps.Q;
    corps.tick = vue.tic;
    for (let i = 0; i < N; i++) {
      const a = pr[i] === JOUEUR ? 1 : 0, c = CE_LARGEUR * i, v = VE_LARGEUR * i, e = 4 * i;
      alive[i] = a;
      m[i] = ce[c + CE_M]; sat[i] = ce[c + CE_SAT];
      phi[i] = ph[i];
      food[i] = rv[i] === 1 ? rs[i] : 0;
      for (let k = 0; k < 4; k++) {
        D[e + k] = ve[v + VE_D + k];
        const q = ve[v + VE_QM + k];
        Q[e + k] = q < 0 ? -q : q;
      }
    }
    return corps;
  }
  return { corps, remplir };
}
