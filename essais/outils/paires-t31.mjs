// node essais/outils/paires-t31.mjs <avant> <apres> <lieu> <joueur> <g0> <g1> : la même graine jouée en vrai dans les deux copies
import { charger } from '../../tools/sondes/journaux-lieux.mjs';
const [a, b, lieu, joueur, g0, g1] = process.argv.slice(2), M = [await charger(a), await charger(b)];
const issue = (m, g) => { let P = null; if (joueur === 'scripte') { const r = m.jouerScripte(lieu, { graine: g, duree: 7200 }); return { etat: r.issue?.etat ?? r.etat, tic: r.issue?.tic ?? r.tics, cles: r.issue ? undefined : Object.keys(r) }; } m.partieEcranJ2(lieu, g, { duree: 7200, suivre: p => { P = p; } }); const x = m.etatPartie(P); return { etat: x.etat, tic: x.tic }; };
for (let g = +g0; g <= +g1; g++) console.log(JSON.stringify({ lieu, joueur, graine: g, avant: issue(M[0], g), apres: issue(M[1], g) }));
