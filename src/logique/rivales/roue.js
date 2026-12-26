// PLASMODE v2 — la roue (décision 200, prototype) : une rivale retient ce que le joueur vient de lui faire deux fois, l'annonce, et change de conduite.
// Mémoire (org.etatJ2.roue), déclarée et déterministe : pour chaque geste, les tics où elle l'a vu ; la conduite tenue, et celle qui vient.
// Elle ne lit que ce qu'elle a vu : une coupe reçue, une cellule du joueur révélée près de son coeur, un flocon où elle voit le joueur.
import { publier } from '../monde.js';

/** Les gestes, et la conduite qui répond à chacun (son rang + 1) : 1 elle double ses bras, 2 elle rentre, 3 elle vient couper. */
export const GESTES = Object.freeze(['coupes', 'coeur', 'flocons']);
/**
 * `fois` : combien de fois un geste la fait changer ; `memoire` : le temps, en tics, qui sépare deux fois au plus, et celui au bout duquel elle revient ;
 * `annonce` : le temps entre l'annonce et la conduite ; `pres` : les cellules autour de son coeur ; `pas` : le temps entre deux notes d'une présence.
 */
export const ROUE = Object.freeze({ fois: 2, memoire: 600, annonce: 60, pres: 16, pas: 150 });

export const memoireNeuve = () => ({ coupes: [], coeur: [], flocons: [], tenus: 0, conduite: 0, prochaine: 0, effet: -1, depuis: 0, soude: 0 });

function noter(L, tic) { L.push(tic); if (L.length > 4) L.shift(); }
// (au plus une note par ROUE.pas tics tant que le joueur est là)
function presDuCoeur(monde, org) {
  const cs = org.etat.coeurs, L = monde.L, R = ROUE.pres, { proprio, H } = monde; if (cs.length === 0 || cs[0].cellule < 0) return false;
  const h = cs[0].cellule, hx = h % L, hy = (h - hx) / L;
  for (let y = Math.max(0, hy - R); y <= Math.min(H - 1, hy + R); y++) for (let x = Math.max(0, hx - R); x <= Math.min(L - 1, hx + R); x++) {
    const i = y * L + x; if (proprio[i] === 1 && org.revele[i] === 1 && (x - hx) * (x - hx) + (y - hy) * (y - hy) <= R * R) return true;
  }
  return false;
}
/** Note ce qu'elle voit à ce tic. `duSien(k)` : le flocon k est-il du centre ou de son côté ? `vuAu(k)` : y voit-elle le joueur ? */
export function noterGestes(monde, org, M, duSien, vuAu) {
  const t = monde.tic, Gs = monde.etat.gisements;
  if ((M.coeur.length === 0 || t - M.coeur[M.coeur.length - 1] >= ROUE.pas) && presDuCoeur(monde, org)) noter(M.coeur, t);
  for (let k = 1; k < Gs.length; k++) { const b = 1 << k; if ((M.tenus & b) !== 0 || !duSien(k) || !vuAu(k)) continue; M.tenus |= b; noter(M.flocons, t); }
}
// le geste g est-il répété ? ses ROUE.fois dernières fois dans la mémoire ; pour un autre geste que celui de sa conduite, toutes depuis qu'elle la tient
function repete(M, g, t) {
  const L = M[GESTES[g]], n = L.length; if (n === 0 || t - L[n - 1] > ROUE.memoire) return false;
  if (M.conduite === g + 1) return true;
  return n >= ROUE.fois && L[n - 1] - L[n - ROUE.fois] <= ROUE.memoire && L[n - ROUE.fois] >= M.depuis;
}
/** Un pas de la roue : annonce, puis tient. Publie essaiAnnonce { conduite, tEffet } et essaiConduite { conduite }. */
export function tourner(monde, org, M) {
  const t = monde.tic; let v = 0, d = -1;
  if (M.conduite !== 0 && repete(M, M.conduite - 1, t)) v = M.conduite;
  for (let g = 0; g < GESTES.length; g++) { if (g + 1 === M.conduite || !repete(M, g, t)) continue; const L = M[GESTES[g]], u = L[L.length - 1]; if (u > d) { d = u; v = g + 1; } }
  if (M.prochaine !== 0) {
    if (t < M.effet) return;
    M.conduite = M.prochaine; M.prochaine = 0; M.effet = -1; M.depuis = t; publier(monde, 'essaiConduite', { org: org.id, conduite: M.conduite }); return;
  }
  if (v === M.conduite) return;
  if (v === 0) { M.conduite = 0; M.depuis = t; publier(monde, 'essaiConduite', { org: org.id, conduite: 0 }); return; }
  M.prochaine = v; M.effet = t + ROUE.annonce; publier(monde, 'essaiAnnonce', { org: org.id, conduite: v, tEffet: M.effet });
}
