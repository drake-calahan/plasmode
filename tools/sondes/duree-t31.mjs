// PLASMODE v2 — lot T3-1 (décision 230 d) : la durée que l'aperçu du [Cœur] annonce au Dédale est-elle vraie ? La mesure de la décision 186 (tools/sondes/duree-coeur-186.mjs), à toute la longueur du
// chemin : jusqu'au tic FIN, jusqu'à LOIN pas.
//
//   nice -n 19 node tools/sondes/duree-t31.mjs <a-b> [--lieu dedale] [--fin 5400] [--loin 120]
//
// Une ligne par graine (celle de duree-coeur-186 --joue : `annonce`, `vecu` dans une copie où le joueur ne fait plus rien, `vecuJoue` dans la partie qui continue), et ses deux erreurs, |annonce − vécu| /
// vécu ; puis le résumé : la médiane et le 95e centile de chacune, les durées non annoncées (`sansDuree` : plus de 3 min, ou le bras se retire).
import { pathToFileURL } from 'node:url';
import { datee, mesurerDeplacement } from './duree-coeur-186.mjs';

const FIN = 5400, LOIN = 120;
/** Le centile `p` (0 à 1) d'une liste, au rang supérieur ; null d'une liste vide. */
export const centile = (l, p) => (l.length === 0 ? null : [...l].sort((a, b) => a - b)[Math.max(0, Math.ceil(p * l.length) - 1)]);
/** L'erreur relative d'une annonce, au millième ; null s'il n'est pas arrivé. */
export const erreur = (annonce, vecu, fin) => (fin === 'arrivé' && vecu > 0 ? Math.round(1000 * Math.abs(annonce - vecu) / vecu) / 1000 : null);
/** Le résumé des lignes : combien, et les erreurs des durées annoncées. */
export function resumerDurees(l) {
  const d = l.filter(datee), r = { resume: true, n: l.length, datees: d.length, sansDuree: l.length - d.length };
  for (const [nom, k] of [['corps', 'erreur'], ['joue', 'erreurJoue']]) { const e = d.map(o => o[k]).filter(v => v !== null && v !== undefined); r[nom] = { n: e.length, mediane: centile(e, 0.5), c95: centile(e, 0.95) }; }
  return r;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const A = process.argv.slice(2), g = /^(\d+)-(\d+)$/.exec(A[0] ?? ''), opt = (n, v) => { const k = A.indexOf(n); return k < 0 ? v : A[k + 1]; }, l = [];
  if (g === null) { console.error('usage : node tools/sondes/duree-t31.mjs <a-b> [--lieu dedale] [--fin 5400] [--loin 120]'); process.exit(2); }
  for (let n = Number(g[1]); n <= Number(g[2]); n++) {
    const o = mesurerDeplacement(opt('--lieu', 'dedale'), n, { joue: true, fin: Number(opt('--fin', FIN)), loin: Number(opt('--loin', LOIN)) }); if (o === null) continue;
    if (datee(o)) { o.erreur = erreur(o.annonce, o.vecu, o.fin); o.erreurJoue = erreur(o.annonce, o.vecuJoue, o.finJoue); }
    l.push(o); console.log(JSON.stringify(o));
  }
  console.log(JSON.stringify(resumerDurees(l)));
}
