// PLASMODE v2 — sonde du lot L2, tâche 2 (cahier du jalon 3, partie 4 § 3.5 ; J3-68 ; décisions 78 f et 86 j : une sonde
// dont un rapport cite les chiffres est au dépôt, avec son essai de fumée). Elle joue le Scripté du Dédale (variante
// `complet` de tools/verif-dedale.mjs, politique-dedale.js) sur des données d'essai tenues EN MÉMOIRE (jamais écrites :
// dedale.json n'est pas touché), pour chiffrer au directeur la cause d'un J3-68 manqué : le budget de sucre du lieu.
//
//   nice -n 19 node tools/sondes/dedale-l2.mjs [--donnees base,relais,…] [--graines 1-10] [--duree t]
//
// Données d'essai (DONNEES_SONDE) :
//   base          dedale.json tel quel ;
//   leviers       les leviers 1 et 2 du registre (brèche C à y 68, G3 en richesse 2,5) ensemble ;
//   triple        G0, b1 et b2 à 3 fois leur quantité (parCellule 23 → 69) ;
//   relais        trois gisements de plus sur le chemin (gisements 7, 8, 9 de 299 S, comme b1, aux pas 40, 75 et 140 du
//                 plus court chemin : (55, 77), (37, 46), (92, 61) ; disques de rayon 2 libres de mur) ;
//   relaisTriple  relais et triple ensemble ;
//   g3Dedans      G3 (1 404 S, richesse 2) déplacé dans le dédale, au pas 142 du chemin, en (94, 63), avant la brèche C ;
//   g3DedansRelais  g3Dedans et les relais 7 et 8 (le relais 9, au pas 140, est alors à côté de G3) ;
//   relaisRiches  les trois relais à 897 S chacun (parCellule 69) ;
//   relaisRichesG3  g3Dedans et les relais 7 et 8 à 897 S chacun.
// Une ligne JSON par partie : la ligne de jouerDedale réduite (issue, tic de victoire, avance et tic100, pas, r) et le
// budget de sucre de l'organisme du joueur sur la partie (cumul de l'état : extrait, entretien, pompe, construit, pertes,
// périssable ; S), le trésor le plus haut aux fins de pouls, les cellules au plus haut et le plus grand rayon du cœur de
// départ (rayonCoeurMax, cellules depuis (62, 62) ; il sort au-delà de 42) ; puis une ligne de résumé
// (victoires, avance médiane et extrêmes, extrait et entretien médians). Aucun état neuf : la sonde lit le monde à la fin.
import { fileURLToPath } from 'node:url';
import { jouerDedale, lieuDedale } from '../verif-dedale.mjs';
import { creerScripteLieu } from '../automates/scriptes.mjs';
import { mondeDe, etatPartie } from '../../src/jeu/partie.js';

const RELAIS = Object.freeze([[7, 55, 77], [8, 37, 46], [9, 92, 61]]);
const triple = l => { for (const g of l.gisements) if (g.numero <= 2) g.parCellule *= 3; return l; };
const g3Dedans = l => { const g = l.gisements.find(x => x.numero === 3); g.x = 94; g.y = 63; return l; };
const relais = (l, numeros = [7, 8, 9], parCellule = 23) => { for (const [numero, x, y] of RELAIS.filter(r => numeros.includes(r[0]))) l.gisements.push({ numero, x, y, rayon: 2, parCellule, richesse10: 15, odorat: 6 }); return l; };

/** Les données d'essai de la sonde : { lieu (transformation d'une copie de dedale.json), donnees (leviers de l'outil) }. */
export const DONNEES_SONDE = Object.freeze({
  base: { lieu: l => l, donnees: {} },
  leviers: { lieu: l => l, donnees: { brecheC: 68, richesseG3: 25 } },
  triple: { lieu: triple, donnees: {} },
  relais: { lieu: relais, donnees: {} },
  relaisTriple: { lieu: l => relais(triple(l)), donnees: {} },
  g3Dedans: { lieu: g3Dedans, donnees: {} },
  g3DedansRelais: { lieu: l => g3Dedans(relais(l, [7, 8])), donnees: {} },
  relaisRiches: { lieu: l => relais(l, [7, 8, 9], 69), donnees: {} },
  relaisRichesG3: { lieu: l => g3Dedans(relais(l, [7, 8], 69)), donnees: {} },
});

const mediane = v => { const s = [...v].sort((a, b) => a - b), k = s.length >> 1; return s.length ? (s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2) : null; };
const CUMULS = ['extrait', 'entretien', 'pompe', 'construit', 'pertes', 'perissable'];

/** Joue une partie du Scripté complet sur les données `nom` à la graine `graine` ; rend sa ligne (voir l'en-tête). */
export function jouerSonde(nom, graine, duree = null) {
  if (!Object.hasOwn(DONNEES_SONDE, nom)) throw new RangeError(`dedale-l2 : données ${nom} (${Object.keys(DONNEES_SONDE).join(', ')})`);
  const D = DONNEES_SONDE[nom], lieu = D.lieu(structuredClone(lieuDedale()));
  let P = null, nMax = 0;
  const politique = options => {
    const A = creerScripteLieu('dedale', options);
    return { avant(p) { P = p; }, apres(p, ev) { const n = mondeDe(p).organismes[1].n; if (n > nMax) nMax = n; A.apres(p, ev); } };
  };
  const l = jouerDedale({ graine, variante: 'complet', donnees: D.donnees, lieu, duree, politique });
  const cu = mondeDe(P).organismes[1].etat.cumul, budget = {};
  for (const k of CUMULS) budget[k] = +cu[k][0].toFixed(1);
  const tresors = l.tresor.filter(x => x !== null);
  return {
    donnees: nom, graine, issue: l.issue.etat, cause: l.issue.cause, tic: l.issue.tic, ticGagne: l.ticGagne,
    avance: l.avance.max, tic100: l.avance.tic100, l0: l.l0, pas: l.deplacer.pas, r: l.traversee ? +l.traversee.r.toFixed(4) : null,
    tresorMax: tresors.length ? +Math.max(...tresors).toFixed(1) : 0, cellulesMax: nMax,
    rayonCoeurMax: +Math.sqrt(l.coeurDepart.rayon2Max).toFixed(1), budget, etat: etatPartie(P).etat,
  };
}

/** Le résumé d'un ensemble de lignes d'une même donnée. */
export function resumer(lignes) {
  const a = lignes.map(l => l.avance);
  return {
    resume: true, donnees: lignes[0]?.donnees ?? null, parties: lignes.length, victoires: lignes.filter(l => l.ticGagne !== null).length,
    avance: { mediane: mediane(a), min: Math.min(...a), max: Math.max(...a) }, tic100: lignes.filter(l => l.tic100 !== null).length,
    extrait: mediane(lignes.map(l => l.budget.extrait)), entretien: mediane(lignes.map(l => l.budget.entretien)),
    tresorMax: Math.max(...lignes.map(l => l.tresorMax)), pas: mediane(lignes.map(l => l.pas)),
    rayonCoeurMax: mediane(lignes.map(l => l.rayonCoeurMax)),
  };
}

function principal(args) {
  const val = (n, d) => { const k = args.indexOf(n); return k >= 0 ? args[k + 1] : d; };
  for (const a of args) if (a.startsWith('--') && !['--donnees', '--graines', '--duree'].includes(a)) throw new RangeError(`dedale-l2 : option inconnue ${a}`);
  const noms = val('--donnees', 'base').split(','), [a, b] = val('--graines', '1-10').split('-').map(Number), d = val('--duree', null);
  for (const nom of noms) {
    const lignes = [];
    for (let g = a; g <= (b ?? a); g++) { const l = jouerSonde(nom, g, d === null ? null : Number(d)); lignes.push(l); console.log(JSON.stringify(l)); }
    console.log(JSON.stringify(resumer(lignes)));
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  try { principal(process.argv.slice(2)); } catch (e) { if (e instanceof RangeError) { console.error(e.message); process.exitCode = 2; } else throw e; }
}
