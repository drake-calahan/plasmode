// PLASMODE v2 — lot T3-6 : la fin de « La moisson » (docs/v2/s1/lot-t3-6.md, « La fenêtre de [Piller] »). Rien du jeu ne change : la sonde relit, seconde par seconde, ce que
// d'autres fins auraient jugé. Au lieu livré (`--lieu livre`, celui qu'elle prend seule), une partie finit dès qu'elle est gagnée (décision 267) ; au lieu jugé en 264 (`juge264`), elle va jusqu'à 0:00.
//
//   nice -n 19 node --import ./tools/sondes/rustines-t34.mjs tools/sondes/fin-t36.mjs <a-b> [--jeux nom,…] [--joueurs ecran,attend] [--cran 0|1|2] [--lieu livre|juge264|avant279]
//
// Une ligne par partie : gagne, stock, n : ceux de la fin de la partie ; coupes : les tics de ses coupes annoncées ;
//   fil : toutes les secondes où les deux colonies comptent (plus de 40 P chacune) et le stock a 40 P ou plus, [tic / 10, stock, la plus basse des deux colonies], en P entiers (arrondis vers le bas) : la condition se relit pour tout seuil.
import { pathToFileURL } from 'node:url';
import { stockCompte } from '../../src/logique/lieux/objectifs-acte2.js';
import { populationColonie } from '../../src/logique/retenue.js';
import * as T34 from './carmin-t34.mjs';

export function lireFin(joueur, jeu, graine, cran = null, lieu = 'livre') {
  const fil = [], coupes = []; let mis = cran === null;
  const voirChaque = (P, m, ev) => {
    if (!mis && m.organismes[1]) { m.organismes[1].retenue.fill(cran); mis = true; }   // (267 c, mesure : le cran de départ, avant que son corps touche une colonie)
    for (const e of ev) if (e.type === 'telegraphe' && e.org === 2 && e.genre === 6 && e.cible === 1) coupes.push(e.tic);
    if (m.tic % 10 !== 0 || !m.organismes[1]) return;
    const s = Math.floor(stockCompte(m, m.organismes[1], T34.P_)), n = Math.floor(Math.min(populationColonie(m, T34.C1 + 1), populationColonie(m, T34.C2 + 1)));
    if (s >= 40 && n >= 40) fil.push([m.tic / 10, s, n]);
  };
  const r = T34.jouer(joueur, lieu, graine, { jeu, voirChaque });
  return { joueur, jeu, ...(cran === null ? {} : { cran }), graine, gagne: r.etat === 'gagne' ? 1 : 0, stock: r.stock, n: r.n, tic: r.tic, coupes, fil };
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const A = process.argv.slice(2), opt = (n, d) => { const k = A.indexOf(n); return k < 0 ? d : A[k + 1].split(','); }, g = /^(\d+)-(\d+)$/.exec(A[0] ?? ''), cran = opt('--cran', [null])[0], jeux = opt('--jeux', ['sud-relais-t78-d30-pare-coud-fuit-s90-relie-va-tranche']), joueurs = opt('--joueurs', ['ecran']), lieu = opt('--lieu', ['livre'])[0];
  if (g === null || !['livre', 'juge264', 'avant279'].includes(lieu) || jeux.some(j => T34.jeuDe(j) === null)) { console.error('usage : node --import ./tools/sondes/rustines-t34.mjs tools/sondes/fin-t36.mjs <a-b> [--jeux nom,…] [--joueurs ecran,attend] [--cran 0|1|2] [--lieu livre|juge264|avant279]'); process.exit(2); }
  for (let k = Number(g[1]); k <= Number(g[2]); k++) for (const joueur of joueurs) for (const jeu of jeux) console.log(JSON.stringify(lireFin(joueur, jeu, k, cran === null ? null : Number(cran), lieu)));
}
