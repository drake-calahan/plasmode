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

const centile = (v, q) => { const s = [...v].sort((a, b) => a - b); return s.length === 0 ? null : s[Math.min(s.length - 1, Math.floor(q * s.length))]; }, mediane = v => centile(v, 0.5), gagne = t => t.etat === 'gagne';
/** Au pouls `k` (de 1), l'erreur en secondes de l'heure d'arrivée lue au rythme des `n` derniers pouls ; positive, l'arrivée dite est trop tardive ; null sans rythme ou sans arrivée. */
export function erreurHeure(t, k, n = 10) {
  const ici = t.serie[k - 1]?.[0], avant = t.serie[k - 1 - n]?.[0]; if (!gagne(t) || !(ici > 0) || !(avant > ici)) return null;
  return ici * 6 * n / (avant - ici) - (t.tic - POULS * k) / 10;
}
/** Le bras est-il à la sortie depuis `d` pouls au moins, au pouls `k` ? */
const sorti = (t, k, d) => k - 1 - d >= 0 && t.serie.slice(k - 1 - d, k).every(s => s[1] === 0);
/**
 * Le résumé. `gardes` : les parties, les victoires, le tic médian, les cellules à la fin. `contre` : par paires avec la Garde Moyenne, l'écart médian du tic (et combien vont plus vite), des cellules, du bras et
 * du sucre à deux, quatre, six et huit minutes, avec les paires où il y en a plus et moins. `heure` : l'erreur de l'heure d'arrivée au rythme des dix derniers pouls à deux, quatre et six minutes, la part à trente
 * secondes près, et combien de parties gagnées elle disait perdues ; `sorti` : la même, au rythme de trois pouls, une fois le bras à la sortie depuis cinq.
 */
export function resumer(T) {
  const de = g => new Map(T.filter(t => t.garde === g).map(t => [t.graine, t])), base = de('moyenne'), R = { gardes: {}, contre: {}, heure: {} };
  for (const g of Object.keys(GARDES)) {
    const L = [...de(g).values()], G = L.filter(gagne); if (L.length === 0) continue;
    R.gardes[g] = { parties: L.length, gagnees: G.length, tic: mediane(G.map(t => t.tic)), cellules: mediane(G.map(t => t.serie.at(-1)[2])) };
    if (g !== 'moyenne') {
      const P = L.filter(t => base.has(t.graine)).map(t => [base.get(t.graine), t]), V = P.filter(([a, b]) => gagne(a) && gagne(b)).map(([a, b]) => b.tic - a.tic), c = { tic: mediane(V), plusVite: V.filter(x => x < 0).length, communes: V.length };
      for (const m of [2, 4, 6, 8]) for (const [nom, i] of [['cellules', 2], ['bras', 1], ['sucre', 4]]) { const D = P.filter(([a, b]) => a.serie[10 * m - 1] && b.serie[10 * m - 1]).map(([a, b]) => b.serie[10 * m - 1][i] - a.serie[10 * m - 1][i]); c[`${nom}${m}`] = [mediane(D), D.filter(x => x > 0).length, D.filter(x => x < 0).length]; }
      R.contre[g] = c;
    }
    const h = {}, fin = lieuDedale().fin;
    for (const m of [2, 4, 6]) { const E = G.map(t => [t, erreurHeure(t, 10 * m)]).filter(e => e[1] !== null), A = E.map(e => Math.abs(e[1])); h[m] = { parties: E.length, mediane: Math.round(mediane(A)), c95: Math.round(centile(A, 0.95)), a30: A.filter(x => x <= 30).length, perdues: E.filter(([t, e]) => t.tic + 10 * e > fin).length }; }
    const S = G.flatMap(t => t.serie.map((_, k) => (sorti(t, k + 1, 5) ? erreurHeure(t, k + 1, 3) : null))).filter(e => e !== null).map(Math.abs); h.sorti = { lues: S.length, mediane: Math.round(mediane(S)), c95: Math.round(centile(S, 0.95)), a30: S.filter(x => x <= 30).length };
    R.heure[g] = h;
  }
  return R;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv[2] === '--resume') { console.log(JSON.stringify(resumer(readFileSync(process.argv[3], 'utf8').trim().split('\n').map(l => JSON.parse(l))), null, 1)); process.exit(0); }
  const A = process.argv.slice(2), opt = n => { const k = A.indexOf(n); return k < 0 ? null : A[k + 1]; }, nombre = n => (opt(n) === null ? null : Number(opt(n))), g = /^(\d+)-(\d+)$/.exec(A[0] ?? ''), gardes = (opt('--gardes') ?? 'moyenne,forte').split(',');
  if (g === null || gardes.some(x => !Object.hasOwn(GARDES, x))) { console.error('usage : node tools/sondes/garde-t31.mjs <a-b> [--gardes moyenne,forte] [--regard s] [--duree n]'); process.exit(2); }
  for (let k = Number(g[1]); k <= Number(g[2]); k++) for (const x of gardes) console.log(JSON.stringify(jouer(k, x, { regard: nombre('--regard') ?? 60, duree: nombre('--duree') })));
}
