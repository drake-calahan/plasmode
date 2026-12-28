// Décision 190 (d) du J3 (cahier, § 0.72) : une Poussée donnée à une épingle arrêtée fait-elle avancer son bras ? Le devis va écrire « Elle n'y poussera rien » ; ce que
// l'écran annonce arrive, ou il ne l'annonce pas (186). À chaque épingle arrêtée d'une partie de plan, l'état est copié deux fois : dans l'une le joueur pousse,
// dans l'autre il ne fait rien ; plus aucun autre ordre. De combien le bras approche-t-il en une Poussée (six secondes), et en deux ?
//
//   nice -n 19 node tools/sondes/poussee-190.mjs <plan> <a-b> [--json]        <plan> : vivres, assaut… (plans-contact.mjs)
//
// Un essai par cause dite (src/interface/arret.js) : { t, n, cause, reste (les tics avant que sa plaie se ferme), avec: [six secondes, douze], sans: [six, douze] }, en cinquièmes de cellule, la
// distance de la règle (creerVerite, arret-187.mjs) gagnée par la tête du bras. Résumé, par cause : `essais`, `avance` (ceux où la Poussée fait gagner une cellule de
// plus que rien en six secondes), `douze` (en douze), et la médiane des deux gains.
import { pathToFileURL } from 'node:url';
import { avancerPartie, creerPartie, instantanePartie, mondeDe, prendreTrame, rendreTrame, restaurerPartie, soumettreJoueur } from '../../src/jeu/partie.js';
import { creerLecteur } from '../../src/interface/lecteur-trame.js';
import { creerArrets } from '../../src/interface/arret.js';
import { refusPoussee } from '../../src/interface/offre.js';
import { lireLieu } from '../automates/scriptes.mjs';
import { creerDistances } from '../../src/logique/distances.js';
import { journalDePlan } from './arret-183.mjs';

/** Tics entre deux essais sur la même épingle ; la durée d'une Poussée. */
export const PAUSE = 150, POUSSEE = 60;

/** La distance, par la règle, de la tête du bras relié du joueur à la cible (x, y) du monde `m`. */
function tete(m, D) { const o = m.organismes[1]; let d = Infinity; for (let k = 0; o && k < o.n; k++) { const i = o.liste[k]; if (m.tDelie[i] < 0 && D[i] < d) d = D[i]; } return d; }
/** L'état `inst` joué `2 * POUSSEE` tics, avec ou sans Poussée vers l'épingle `n` : la distance gagnée en une Poussée, puis en deux. */
export function gagner(lieu, inst, n, D, pousse) {
  const P = restaurerPartie(lieu, structuredClone(inst)), m = mondeDe(P), d0 = tete(m, D), L = []; let mieux = d0;
  if (pousse) soumettreJoueur(P, { type: 'pousser', epingle: n });
  for (let t = 1; t <= 2 * POUSSEE; t++) { if (avancerPartie(P, 1) === 0) break; mieux = Math.min(mieux, tete(m, D)); if (t % POUSSEE === 0) L.push(d0 - mieux); }
  while (L.length < 2) L.push(d0 - mieux);
  return L;
}
/** Les essais d'une partie de `plan`, à la graine `graine`. */
export async function essayer(plan, graine, { fin = Infinity } = {}) {
  const lieu = lireLieu('contact'), P = creerPartie(lieu, { graine, journal: await journalDePlan(plan, graine) }), m = mondeDe(P), A = creerArrets(), lecteur = creerLecteur(), L = [], vus = new Map(), calcul = creerDistances(m.L, m.H);
  while (m.tic < fin && avancerPartie(P, 1) !== 0 && m.organismes[1]) {
    const t = prendreTrame(P); if (!t) break;
    const v = lecteur.lire(t.buffer); A.suivre(v);
    for (const a of A.dits) {
      if (v.tic - (vus.get(a.numero) ?? -PAUSE) < PAUSE || refusPoussee(v, a.numero, 5) !== 0) continue;
      const e = m.organismes[1].etat.intentions.find(q => q.n === a.numero); if (e === undefined) continue;
      vus.set(a.numero, v.tic); calcul.calculer(m.mur, [e.y * m.L + e.x], 1); const D = Float64Array.from(calcul.dist), inst = instantanePartie(P);
      L.push({ t: v.tic, n: a.numero, cause: a.cause, reste: a.cause === 'plaie' ? a.fin - v.tic : 0, avec: gagner(lieu, inst, a.numero, D, true), sans: gagner(lieu, inst, a.numero, D, false) });
    }
    rendreTrame(P, t.buffer);
  }
  return L;
}
const mediane = l => { const s = [...l].sort((a, b) => a - b); return s.length === 0 ? null : s[s.length >> 1]; };
/** Le résumé des essais `L`, par cause. */
export function resumer(L) {
  const R = {};
  for (const cause of [...new Set(L.map(e => e.cause))].sort()) {
    const l = L.filter(e => e.cause === cause), plus = k => l.filter(e => e.avec[k] - e.sans[k] >= 5).length;
    R[cause] = { essais: l.length, avance: plus(0), douze: plus(1), avec: mediane(l.map(e => e.avec[0])), sans: mediane(l.map(e => e.sans[0])) };
  }
  return R;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [plan, ab] = process.argv.slice(2), g = /^(\d+)-(\d+)$/.exec(ab ?? ''), json = process.argv.includes('--json'), L = [];
  if (!plan || g === null) { console.error('usage : node tools/sondes/poussee-190.mjs <plan> <a-b> [--json]'); process.exit(2); }
  for (let k = Number(g[1]); k <= Number(g[2]); k++) { const l = await essayer(plan, k); L.push(...l); if (json) for (const e of l) console.log(JSON.stringify({ plan, graine: k, ...e })); }
  console.log(JSON.stringify({ resume: true, plan, graines: ab, ...resumer(L) }));
}
