// Lot T2b-1a, décision 191 (a) du J3 (docs/v2/s1/lot-t2b-1a.md ; sa fumée : tests/sondes-t2b1a.test.mjs) : le cœur qui ne marche que sur ordre, mesuré dans les deux lieux de l'acte II
// avant de l'y mettre. Chaque graine se joue deux fois par le Scripté du lieu : `marche`, le cœur affamé part de lui-même, et `fixe` (donnée `coeurFixe`), il attend un ordre.
//
//   nice -n 19 node tools/sondes/coeur-acte2-191.mjs <dedale|carmin> <a-b> [--variante complet] [--duree n]
//
// Une ligne par partie : { lieu, variante, graine, regle, etat, cause, tic, ticGagne, avancement, commandes }, puis le résumé des paires.
import { pathToFileURL } from 'node:url';
import { jouerDedale, lieuDedale } from '../verif-dedale.mjs';
import { jouerCarmin, lieuCarmin } from '../verif-carmin.mjs';

const LIEUX = { dedale: [lieuDedale, jouerDedale], carmin: [lieuCarmin, jouerCarmin] };
/** Une partie de `lieu` sous la règle `regle` ; sa ligne. */
export function jouer(lieu, graine, regle, { variante = 'complet', duree } = {}) {
  const [donnees, partie] = LIEUX[lieu], L = donnees(); if (regle === 'fixe') L.coeurFixe = 1; else delete L.coeurFixe;
  const j = partie({ graine, variante, lieu: L, ...(duree === undefined ? {} : { duree }) });
  return { lieu, variante, graine, regle, etat: j.issue.etat, cause: j.issue.cause ?? null, tic: j.tics, ticGagne: j.ticGagne, avancement: j.avancement, commandes: j.commandes };
}
/** Les paires des lignes `L` d'un lieu et d'une variante : gagnées, avancement moyen, cœurs morts de chaque côté ; les graines où la règle fait mieux, et moins bien. */
export function resumer(L) {
  const de = r => L.filter(l => l.regle === r).sort((a, b) => a.graine - b.graine), a = de('marche'), b = de('fixe'), tenu = l => l.avancement ?? 0;
  const cote = l => ({ gagnees: l.filter(x => x.etat === 'gagne').length, avancement: Math.round(1000 * l.reduce((s, x) => s + tenu(x), 0) / l.length) / 1000, sansCoeur: l.filter(x => x.cause === 'plusDeCoeur').length });
  return { resume: true, lieu: L[0].lieu, variante: L[0].variante, parties: a.length, marche: cote(a), fixe: cote(b), mieux: a.filter((x, k) => tenu(b[k]) > tenu(x) + 1e-9).length, moins: a.filter((x, k) => tenu(b[k]) < tenu(x) - 1e-9).length };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [lieu, ab, ...o] = process.argv.slice(2), g = /^(\d+)-(\d+)$/.exec(ab ?? ''), de = n => (o.includes(n) ? o[o.indexOf(n) + 1] : undefined), duree = de('--duree'), L = [];
  if (!(lieu in LIEUX) || g === null || (duree !== undefined && !/^[1-9]\d*$/.test(duree))) { console.error('usage : node tools/sondes/coeur-acte2-191.mjs <dedale|carmin> <a-b> [--variante complet] [--duree n]'); process.exit(2); }
  for (let k = Number(g[1]); k <= Number(g[2]); k++) for (const regle of ['marche', 'fixe']) { const l = jouer(lieu, k, regle, { variante: de('--variante') ?? 'complet', duree: duree === undefined ? undefined : Number(duree) }); L.push(l); console.log(JSON.stringify(l)); }
  console.log(JSON.stringify(resumer(L)));
}
