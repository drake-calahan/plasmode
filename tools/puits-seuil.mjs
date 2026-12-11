// PLASMODE v2 — J2-42, puits à seuil (cahier du jalon 2, § 6 et § 7.2, tâche 8 ; lot 0a) : la place de référence (scène
// reference, joueur scripté) au cran Fort, graines 1 à 20, 6 000 tics ; publie le compteur écart[S] de l'organisme 1
// (bilan.ecart[0] : la somme des R, ce que la linéarisation positive des puits à seuil ajoute ou retire à la matière
// exacte) à la fin de chaque partie, puis le plus grand |écart[S]| et la moyenne. Seuil : publication ; au-delà de 0,1 S,
// la variante sans linéarisation positive est à publier sur les mêmes graines, et le directeur décide.
//   node tools/puits-seuil.mjs [--graines 1-20] [--tics 6000]
import { creerPartie, avancerPartie, mondeDe } from '../src/jeu/partie.js';

const o = { graines: [1, 20], tics: 6000 };
const argv = process.argv.slice(2);
for (let a = 0; a < argv.length; a++) {
  if (argv[a] === '--graines') { const [g0, g1] = argv[++a].split('-').map(Number); o.graines = [g0, g1 ?? g0]; }
  else if (argv[a] === '--tics') o.tics = Number(argv[++a]);
  else throw new Error(`puits-seuil : option inconnue ${argv[a]}`);
}
const CRAN_FORT = 4, AU_DELA = { auDela: true }, lignes = [];
for (let g = o.graines[0]; g <= o.graines[1]; g++) {
  const P = creerPartie({ scene: 'reference', joueur: true, cran: CRAN_FORT }, { graine: g }), org = mondeDe(P).organismes[1];
  for (let t = 0; t < o.tics; t++) avancerPartie(P, 1, AU_DELA);
  const l = { critere: 'J2-42', graine: g, tics: o.tics, cran: CRAN_FORT, ecartS: org.etat.bilan.ecart[0], cellules: org.n };
  lignes.push(l); console.log(JSON.stringify(l));
}
const abs = lignes.map(l => Math.abs(l.ecartS));
console.log(JSON.stringify({ critere: 'J2-42', parties: lignes.length, maxAbsEcartS: Math.max(...abs), moyenneEcartS: lignes.reduce((s, l) => s + l.ecartS, 0) / lignes.length, auDelaDe01: lignes.filter(l => Math.abs(l.ecartS) > 0.1).length }));
