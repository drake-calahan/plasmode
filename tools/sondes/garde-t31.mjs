// PLASMODE v2 — lot T3-1, jugement 3 de la décision 230 : deux joueurs neufs sur deux ont gagné le Dédale en trouvant [Garde Forte] par hasard. Est-elle toujours le bon choix, ou coûte-t-elle au corps ?
// Et l'heure d'arrivée se lit-elle au rythme des derniers pouls ? (docs/v2/s1/lot-t3-1.md)
//
//   nice -n 19 node tools/sondes/garde-t31.mjs <a-b> [--gardes moyenne,forte] [--regard s] [--duree n]
//   node tools/sondes/garde-t31.mjs --resume <relevé.jsonl>
//
// « La route » (tools/automates/la-route.mjs) joue le lieu livré, la Garde laissée Moyenne, ou mise au Pouls dès que l'écran montre l'ordre du cœur (`forte`, `faible`), ou Forte une fois le bras à la sortie (`puis`). Une ligne par partie : etat, tic, manques, regle (le tic où
// la Garde a changé), pas (les pas du cœur) et `serie`, une ligne par pouls : [les pas que l'Objectif dit, ceux qui restent à la cellule du corps la plus proche de la sortie, les cellules, le Trésor en
// dixièmes de S, le S de tout son corps, ses cœurs compris, 1 si le cœur attend son corps].
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { mondeDe } from '../../src/jeu/partie.js';
import { longueursSortie, stockCompte } from '../../src/logique/lieux/objectifs-acte2.js';
import { REGLAGES } from '../../src/logique/parametres.js';
import { creerSortie } from '../../src/interface/reperes.js';
import { coeurAttendCorps } from '../../src/interface/vue-ecran.js';
import { creerLaRoute } from '../automates/la-route.mjs';
import { lieuDedale } from '../verif-dedale.mjs';
import { partieEcranActe2 } from '../verifier-ecran.mjs';
import { pSigne } from './regles-t30.mjs';

export const GARDES = Object.freeze({ moyenne: {}, forte: { garde: REGLAGES.garde[0] }, faible: { garde: REGLAGES.garde[2] }, puis: { garde: REGLAGES.garde[0], auBout: true } });
const POULS = 60;

/** Une partie de « la route » sous la garde `garde` : sa ligne. */
export function jouer(graine, garde, { regard = 60, duree = null } = {}) {
  const lieu = lieuDedale(), sortie = creerSortie(lieu.objectif.zone), serie = []; let P = null, de = null, regle = null, pas = 0;
  const p = partieEcranActe2({ source: lieu, graine, decider: creerLaRoute({ regard, ...GARDES[garde] }), duree,
    suivre(Q, ev) { P = Q; const o = mondeDe(Q).organismes[1]; if (regle === null && o && Math.abs(o.P.phiCoeur[0] - REGLAGES.garde[1]) > 1e-9) regle = mondeDe(Q).tic; for (const e of ev) if (e.type === 'coeurDeplace' && e.org === 1 && (e.coeur ?? 0) === 0 && e.cause === 'commande') pas++; },
    suivreTrame(vue) {
      const m = mondeDe(P), o = m.organismes[1]; if (m.tic % POULS !== 0 || serie.length >= m.tic / POULS || !o || o.etat.coeurs.length === 0) return;
      de ??= longueursSortie(m, lieu.objectif.zone); let front = Infinity;
      for (let a = 0; a < o.n; a++) { const i = o.liste[a]; if (de[i] < front) front = de[i]; }
      serie.push([sortie.lire(vue)?.pas ?? -1, Number.isFinite(front) ? front : -1, o.n, Math.round(10 * o.etat.coeurs[0].tresor[0]), Math.round(stockCompte(m, o, 0)), coeurAttendCorps(vue, 0) ? 1 : 0]);
    } });
  return { garde, graine, etat: p.gagne ? 'gagne' : p.issue.etat, cause: p.issue.cause, tic: p.ticGagne ?? p.issue.tic, avancement: Math.round(1000 * (p.avancement ?? 0)) / 1000, manques: p.manquesTypes, regle, pas, serie };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const A = process.argv.slice(2), opt = n => { const k = A.indexOf(n); return k < 0 ? null : A[k + 1]; }, nombre = n => (opt(n) === null ? null : Number(opt(n))), g = /^(\d+)-(\d+)$/.exec(A[0] ?? ''), gardes = (opt('--gardes') ?? 'moyenne,forte').split(',');
  if (g === null || gardes.some(x => !Object.hasOwn(GARDES, x))) { console.error('usage : node tools/sondes/garde-t31.mjs <a-b> [--gardes moyenne,forte] [--regard s] [--duree n]'); process.exit(2); }
  for (let k = Number(g[1]); k <= Number(g[2]); k++) for (const x of gardes) console.log(JSON.stringify(jouer(k, x, { regard: nombre('--regard') ?? 60, duree: nombre('--duree') })));
}
