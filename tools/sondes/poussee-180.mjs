// Lot T2b-1a, critères 180-1 et 180-2 du J3 (cahier, § 0.64 ; docs/v2/s1/lot-t2b-1a.md ; sa fumée : tests/sondes-t2b1a.test.mjs) : ce que gagne une Poussée, contre la même partie sans elle.
// Repris de l'essai de la décision 191 b (travail/t2b/proto6/p6.mjs), sous la règle du dépôt.
//
//   nice -n 19 node tools/sondes/poussee-180.mjs <plan> <a-b> [--json]        <plan> : assaut, vivres… (plans-contact.mjs), à Premier contact
//
// 180-1 : chaque Poussée du plan se rejoue dans une copie, avec l'ordre et sans lui, et plus aucun autre ordre. Le bras est à `d` pas de l'épingle, par les cellules libres ou à lui au
// tic de l'ordre ; une ligne : { graine, tic, ouvert (ce passage mène à son corps), n (les cellules du chemin), faites, avec et sans : [d après 6, 12, 24 et 48 s], loin }.
// `loin` : les cellules à lui nées pendant la Poussée à plus de cinq cellules du chemin, avec l'ordre et sans lui.
// 180-2 : toutes les PAUSE tics, une Poussée est essayée sur chaque Appel posé dont le passage est bouché : { bouche: true, code (le refus), paye (le S sorti du Trésor) }.
import { pathToFileURL } from 'node:url';
import { avancerJumelle, avancerPartie, copierDans, creerJumelle, creerPartie, mondeDe } from '../../src/jeu/partie.js';
import { annulerFantome, lancerFantome } from '../../src/jeu/fantome.js';
import { soumettre } from '../../src/logique/monde.js';
import { TYPES_EPINGLE } from '../../src/logique/trame-format.js';
import { lireLieu } from '../automates/scriptes.mjs';
import { journalDePlan } from './arret-183.mjs';

/** Les secondes où l'on compare ; les tics entre deux essais de 180-2 ; la portée d'un chemin (180-2). */
export const SECONDES = [6, 12, 24, 48], PAUSE = 300, PRES = 5;

/** Les pas depuis l'épingle (x, y) du monde m, sa cellule quelle qu'elle soit, puis les cellules libres ou au joueur. */
function pasDepuis(m, x, y) {
  const d = new Int32Array(m.N).fill(-1), q = [y * m.L + x], libre = i => !m.mur[i] && (m.proprio[i] === 0 || m.proprio[i] === 1);
  d[q[0]] = 0;
  for (let k = 0; k < q.length; k++) for (let v = 0; v < 8; v++) { const i = q[k], j = i + m.voisin[v]; if (j < 0 || j >= m.N || Math.abs(j % m.L - i % m.L) > 1 || d[j] >= 0 || !libre(j)) continue; d[j] = d[i] + 1; q.push(j); }
  return d;
}
/** La distance de son corps relié, par ces pas ; −1 si aucun n'y mène. */
function tete(m, d) { let q = Infinity; for (let i = 0; i < m.N; i++) if (m.proprio[i] === 1 && m.tDelie[i] < 0 && d[i] >= 0 && d[i] < q) q = d[i]; return q === Infinity ? -1 : q; }

/** Les essais d'une partie de `plan` à la graine `graine`. */
export async function essayer(plan, graine, { fin = Infinity } = {}) {
  const lieu = lireLieu('contact'), journal = await journalDePlan(plan, graine), P = creerPartie(lieu, { graine, journal }), J = creerJumelle(P), m = mondeDe(P), L = [];
  const ordres = journal.filter(e => e.commande.type === 'pousser' && (e.commande.org ?? 1) === 1), ligne = M => M.etatJ2.poussees.find(p => p.org === 1 && p.but >= 0);
  const jouer = (c, tics, voir) => { copierDans(J, P); if (c !== null) soumettre(J.monde, { org: 1, ...c }); for (let t = 1; t <= tics; t++) { avancerJumelle(J, 1); voir(J.monde, t); J.monde.evenements.length = 0; } };
  while (m.tic < fin && m.organismes[1]) {
    for (const { commande } of ordres.filter(e => e.tic === m.tic)) {
      const e = m.organismes[1].etat.intentions.find(i => i.n === commande.epingle); if (e === undefined) continue;
      const d = pasDepuis(m, e.x, e.y), r = { graine, tic: m.tic, ouvert: tete(m, d) >= 0, depart: tete(m, d), n: 0, faites: 0, avec: [], sans: [], loin: [0, 0] }, chemin = new Set(), nees = [new Set(), new Set()];
      for (const [k, c] of [[0, commande], [1, null]]) jouer(c, 60 * SECONDES.at(-1) / 6, (M, t) => {
        const p = ligne(M); if (k === 0 && p !== undefined) { r.n = p.n; r.faites = Math.max(r.faites, p.faites); for (let q = 0; q < p.n; q++) chemin.add(p.chemin[q]); }
        if (t <= 60) for (let i = 0; i < M.N; i++) if (M.proprio[i] === 1 && m.proprio[i] !== 1) nees[k].add(i);
        if (SECONDES.includes(t / 10)) (k === 0 ? r.avec : r.sans).push(tete(M, d));
      });
      for (const k of [0, 1]) for (const i of nees[k]) if (![...chemin].some(q => (q % m.L - i % m.L) ** 2 + (Math.floor(q / m.L) - Math.floor(i / m.L)) ** 2 <= PRES ** 2)) r.loin[k]++;
      L.push(r);
    }
    if (m.tic % PAUSE === 0) for (const e of m.organismes[1].etat.intentions) {
      if ((e.type !== TYPES_EPINGLE.gisement && e.type !== TYPES_EPINGLE.etendue) || tete(m, pasDepuis(m, e.x, e.y)) >= 0) continue;
      const c = { type: 'pousser', epingle: e.n }, S = lancerFantome(P, c, { mode: 'complet', tics: 1 }), r = { graine, tic: m.tic, bouche: true, code: S.refus, paye: 0 }; annulerFantome(S);
      if (r.code === 0) jouer(c, 60, M => { r.paye = Math.max(r.paye, ligne(M)?.paye ?? 0); });
      L.push(r);
    }
    if (avancerPartie(P, 1) === 0) break;
  }
  return L;
}
const mediane = l => { const s = [...l].sort((a, b) => a - b); return s.length === 0 ? null : (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2; };
/** Le résumé : 180-1 sur les Poussées payées (trois cellules faites au moins) à passage ouvert ; 180-2 sur les passages bouchés. */
export function resumer(L) {
  const P = L.filter(r => r.bouche !== true), ouvertes = P.filter(r => r.ouvert && r.faites >= 3), B = L.filter(r => r.bouche === true), codes = {};
  for (const r of B) codes[r.code] = (codes[r.code] ?? 0) + 1;
  const gains = SECONDES.map((s, k) => { const g = ouvertes.filter(r => r.avec[k] >= 0 && r.sans[k] >= 0).map(r => r.sans[k] - r.avec[k]); return { s, n: g.length, mediane: mediane(g), trois: g.filter(x => x >= 3).length, atteinte: ouvertes.filter(r => r.avec[k] === 0).length }; });
  return { poussees: P.length, ouvertes: P.filter(r => r.ouvert).length, payees: ouvertes.length, cellules: mediane(ouvertes.map(r => r.faites)), gains, loin: [0, 1].map(k => ouvertes.reduce((a, r) => a + r.loin[k], 0)), bouches: { essais: B.length, payees: B.filter(r => r.paye > 0).length, codes } };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [plan, ab] = process.argv.slice(2), g = /^(\d+)-(\d+)$/.exec(ab ?? ''), json = process.argv.includes('--json'), L = [];
  if (!plan || g === null) { console.error('usage : node tools/sondes/poussee-180.mjs <plan> <a-b> [--json]'); process.exit(2); }
  for (let k = Number(g[1]); k <= Number(g[2]); k++) { const l = await essayer(plan, k); L.push(...l); if (json) for (const e of l) console.log(JSON.stringify({ plan, ...e })); }
  console.log(JSON.stringify({ resume: true, plan, graines: ab, ...resumer(L) }));
}
