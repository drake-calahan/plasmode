// PLASMODE v2 — lot T3-1, question ouverte du point (f) de la décision 230 : le bras d'une Route, d'une cellule de large, se rompt derrière sa pointe. Combien de parties de « la route » l'ont eu, combien
// de temps, et l'écran l'a-t-il dit ? (docs/v2/s1/lot-t3-1.md)
//
//   nice -n 19 node tools/sondes/bras-t31.mjs <a-b> [--regard s] [--regle sansDroit] [--duree n]
//
// La pointe : la cellule vivante du joueur la plus proche de la sortie, au sol, entre les murs. Une rupture : elle n'est plus reliée à aucun de ses cœurs. `n` : les cellules de sa part, à la rupture et
// au plus ; `duree` : les tics jusqu'à ce que la pointe soit de nouveau reliée (`fin` : 'recousue', ou 'morte' quand la part est morte avant) ; `cause` : celle de l'événement `rupture` des dix derniers tics.
// Ce que l'écran en dit, par ses vrais modules (ressenti.js, delies.js) : `croix`, une croix née entre dix tics avant et trente après ; `ligne`, une ligne du carnet, de même ; `compte`, les tics où
// « 1 corps délié » se lit. Une part de moins de cinq cellules ne se dit pas (190 e) : `petite`. `parts` : toute autre part détachée d'au moins cinq cellules, où qu'elle soit ([tic, cellules, dite]).
// `--regle` : une règle de regles-t31.mjs ; `toutes`, avec l'Appel droit, est le témoin où ces ruptures se voient ; le lieu livré est `sansDroit`.
import { pathToFileURL } from 'node:url';
import { mondeDe } from '../../src/jeu/partie.js';
import { longueursSortie } from '../../src/logique/lieux/objectifs-acte2.js';
import { CAUSES_RUPTURE } from '../../src/logique/trame-format.js';
import { creerRessenti, ROMPU_MIN } from '../../src/interface/ressenti.js';
import { deliesDits } from '../../src/interface/delies.js';
import { creerLaRoute } from '../automates/la-route.mjs';
import { partieEcranActe2 } from '../verifier-ecran.mjs';
import { lieuDe, REGLES } from './regles-t31.mjs';
import { relies } from './rompu-190.mjs';

const NOMS = Object.fromEntries(Object.entries(CAUSES_RUPTURE).map(([n, c]) => [c, n]));
/** Suit la pointe d'une partie : `voir(P, ev)` à chaque tic, `trame(vue)` à chaque trame ; `L`, une ligne par rupture. */
export function suivrePointe() {
  const L = [], parts = [], R = creerRessenti(), croix = [], lignes = []; let de = null, vive = null, derniere = null;
  return { L, parts,
    voir(P, ev) {
      const m = mondeDe(P), org = m.organismes[1]; if (!org || org.etat.coeurs.length === 0) return;
      de ??= longueursSortie(m, m.etat.lieu.objectif.zone);
      for (const e of ev) if (e.type === 'rupture' && e.org === 1) derniere = { t: m.tic, cause: NOMS[e.cause] ?? 'sans' }; else if (e.type === 'delie' && e.org === 1 && e.cellules >= ROMPU_MIN) parts.push([m.tic, e.cellules, 0]);
      let p = -1; for (let a = 0; a < org.n; a++) { const i = org.liste[a]; if (p < 0 || de[i] < de[p]) p = i; }
      if (p < 0) return;
      const delie = m.tDelie[p] >= 0;   // (la règle le relit à chaque passe des corps : le même mot que le compte de l'écran)
      if (vive !== null) {
        if (!delie) { vive.duree = m.tic - vive.t; vive.fin = m.proprio[vive.p] === 1 && m.tDelie[vive.p] < 0 ? 'recousue' : 'morte'; vive = null; } else { vive.p = p; if (m.tic % 10 === 0) vive.plus = Math.max(vive.plus, relies(m, [p]).n); }
      } else if (delie) {
        const n = relies(m, [p]).n; vive = { t: m.tic, p, n, plus: n, cause: derniere !== null && m.tic - derniere.t <= 10 ? derniere.cause : 'sans mort', attend: org.etat.coeurs[0].deplacement.actif > 0, reste: de[p], duree: null, fin: 'partie finie', croix: 0, ligne: null, compte: 0 }; L.push(vive);
      }
    },
    trame(vue) {
      R.trame(vue); const t = vue.tic, dit = deliesDits(vue) > 0;
      for (const q of R.modele.ruptures) if (q.soi !== false && q.t0 === t) croix.push(t);
      for (const a of R.annonces()) if (/^(rupture|delie|separe|second)/.test(a.cle)) lignes.push([t, a.texte]);
      if (vive !== null && dit) vive.compte++;
      for (const o of parts) if (t - o[0] <= 30 && (dit || croix.some(c => c >= o[0] - 10) || lignes.some(l => l[0] >= o[0] - 10))) o[2] = 1;
      for (const o of L) if (t - o.t <= 30) { o.croix = croix.filter(c => c >= o.t - 10).length; o.ligne ??= lignes.find(l => l[0] >= o.t - 10)?.[1] ?? null; }
    } };
}
/** Une partie de « la route » au Dédale livré : ses ruptures. */
export function jouer(graine, { regard = 60, regle = 'sansDroit', duree = null } = {}) {
  const S = suivrePointe(), p = partieEcranActe2({ source: lieuDe(regle), graine, decider: creerLaRoute({ regard }), duree, suivre: S.voir, suivreTrame: S.trame });
  for (const o of S.L) delete o.p;
  return { graine, etat: p.gagne ? 'gagne' : p.issue.etat, tic: p.ticGagne ?? p.issue.tic, regle, ruptures: S.L, parts: S.parts };
}
const mediane = v => { const s = [...v].sort((a, b) => a - b); return s.length === 0 ? null : s[s.length >> 1]; };
/** Le résumé des parties : combien ont eu une rupture, ce que l'écran en a dit, et ce qu'elle a coûté. */
export function resumer(T) {
  const de = f => { const P = T.filter(f), Q = P.flatMap(p => p.parts), R = P.flatMap(p => p.ruptures), G = R.filter(o => o.n >= ROMPU_MIN || o.plus >= ROMPU_MIN), dite = o => o.croix > 0 || o.ligne !== null || o.compte > 0, avec = P.filter(p => p.ruptures.length > 0);
    return { parties: P.length, avec: avec.length, muettes: avec.filter(p => !p.ruptures.some(dite)).length, ruptures: R.length, petites: R.length - G.length, dites: R.filter(dite).length, croix: R.filter(o => o.croix > 0).length, lignes: R.filter(o => o.ligne !== null).length,
      comptees: R.filter(o => o.compte > 0).length, tues: G.filter(o => !dite(o)).length, longues: R.filter(o => o.duree === null || o.duree >= 60).length, longuesTues: R.filter(o => (o.duree === null || o.duree >= 60) && !dite(o)).length, duree: mediane(R.map(o => o.duree ?? Infinity)), taille: mediane(R.map(o => o.n)),
      causes: Object.fromEntries([...new Set(R.map(o => o.cause))].map(c => [c, R.filter(o => o.cause === c).length])), fins: Object.fromEntries([...new Set(R.map(o => o.fin))].map(c => [c, R.filter(o => o.fin === c).length])),
      tic: mediane(P.map(p => p.tic ?? Infinity)), ticAvec: mediane(avec.map(p => p.tic ?? Infinity)), ticSans: mediane(P.filter(p => p.ruptures.length === 0).map(p => p.tic ?? Infinity)), avecPart: P.filter(p => p.parts.length > 0).length, parts: Q.length, partsDites: Q.filter(q => q[2] === 1).length }; };
  return { gagnees: de(p => p.etat === 'gagne'), perdues: de(p => p.etat !== 'gagne') };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const A = process.argv.slice(2), opt = n => { const k = A.indexOf(n); return k < 0 ? null : A[k + 1]; }, nombre = n => (opt(n) === null ? null : Number(opt(n))), regle = opt('--regle') ?? 'sansDroit', g = /^(\d+)-(\d+)$/.exec(A[0] ?? '');
  if (g === null || !Object.hasOwn(REGLES, regle)) { console.error('usage : node tools/sondes/bras-t31.mjs <a-b> [--regard s] [--regle sansDroit] [--duree n]'); process.exit(2); }
  for (let k = Number(g[1]); k <= Number(g[2]); k++) console.log(JSON.stringify(jouer(k, { regard: nombre('--regard') ?? 60, regle, duree: nombre('--duree') })));
}
