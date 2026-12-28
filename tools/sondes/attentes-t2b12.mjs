// Lot T2b-12, décision 226 (a) (docs/v2/s1/lot-t2b-12.md) : l'issue du Détour et ses attentes, la même graine et le même joueur jouant la règle d'avant (gagné à la fin de la dernière fenêtre, au tic 6 290)
// puis celle d'aujourd'hui (gagné dès que le flocon riche a tenu vingt secondes de suite après la dernière coupe). Le jugement : aucune issue ne change, dans aucune partie.
//   nice -n 19 node tools/sondes/attentes-t2b12.mjs <joueur>[,…] <a-b>
//   <joueur> : detour, l'automate à l'écran ; detour-relie, le même, qui relie ses bras ; detour-recoud, le même encore, qui recoud ce que le scalpel détache (fin-t2b11.mjs) ; detour-routes, deux Routes au
//   même flocon ; detour-regarde, l'automate sans aucun ordre après 3:00, celui qui attend ; neuf, la partie du huitième joueur neuf (graine 45).
// Une ligne par partie : { joueur, graine, avant, apres }, chacun { gagne, fin : le tic de l'issue, cause, attentes : [[seconde, durée, état]] d'au moins vingt secondes, rien : les secondes où rien n'est
// demandé (états `rien` et `gagne` d'attentes-t2b11.mjs), dernier : le tic du dernier ordre, marques : celles que la partie a comptées }, et `memes` : les ordres donnés avant la fin d'aujourd'hui sont les mêmes.
import { pathToFileURL } from 'node:url';
import { avancerPartie, creerPartie, etatPartie, journal, mondeDe } from '../../src/jeu/partie.js';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { lireLieu } from '../automates/scriptes.mjs';
import { joueurQuiRelie } from './boucles-211.mjs';
import { joueurQuiRecoud, ordresRoutes } from './fin-t2b11.mjs';
import { ATTENTE, detourSansSuite, etatDe } from './attentes-t2b11.mjs';
import { ORDRES } from '../../tests/aides/detour-45.mjs';

export const JOUEURS = Object.freeze(['detour', 'detour-relie', 'detour-recoud', 'detour-routes', 'detour-regarde', 'neuf']);
const DECIDER = { 'detour-relie': joueurQuiRelie, 'detour-recoud': joueurQuiRecoud }, REGARDE = 1800;
/** Ce que `suivre(P)`, appelé après chaque tic, a vu d'une partie de `lieu`. */
function releveur(lieu) {
  const stocks = [], S = []; let vue = null;
  return {
    suivre(P) {
      vue = P; const m = mondeDe(P); if (m.tic % 10 !== 1 || !(m.organismes[1]?.n > 0)) return;
      const C = m.organismes[1].etat.coeurs; let s = 0; for (let h = 0; h < C.length; h++) s += C[h].tresor[0]; stocks.push(s);
      if (etatPartie(P).etat === 'enCours') S.push(etatDe(m, lieu, stocks));
    },
    bilan() {
      const I = etatPartie(vue), A = [], vide = e => e === 'rien' || e === 'gagne', J = journal(vue);
      for (let i = 0; i < S.length;) { const e = vide(S[i]); let j = i; while (j < S.length && vide(S[j]) === e) j++; if (e && j - i >= ATTENTE) A.push([i + 1, j - i, S[i]]); i = j; }
      return { gagne: I.etat === 'gagne', fin: I.tic, cause: I.cause, attentes: A, rien: S.filter(vide).length, dernier: J.findLast(o => o.tic <= I.tic)?.tic ?? 0, marques: Array.from(mondeDe(vue).organismes[1]?.marques ?? []), ordres: J };
    },
  };
}
/** La partie de `joueur` à la graine `graine` sur `lieu`, jusqu'à son issue. */
export function jouer(joueur, graine, lieu) {
  const R = releveur(lieu);
  if (joueur === 'detour' || DECIDER[joueur]) { partieEcranJ2('detour', graine, { source: lieu, suivre: R.suivre, ...(DECIDER[joueur] ? { decider: DECIDER[joueur]() } : {}) }); return R.bilan(); }
  let ordres = joueur === 'neuf' ? ORDRES.map(([tic, commande]) => ({ tic, commande })) : joueur === 'detour-routes' ? ordresRoutes(graine) : null;
  if (ordres === null) { let P0; partieEcranJ2('detour', graine, { source: lieu, duree: REGARDE, suivre: P => { P0 = P; } }); ordres = journal(P0).filter(o => o.tic < REGARDE); }
  const P = creerPartie(lieu, { graine, journal: ordres }); while (avancerPartie(P, 1) !== 0) { R.suivre(P); if (etatPartie(P).etat !== 'enCours') break; } return R.bilan();
}
/** Les deux parties, la règle d'avant puis celle d'aujourd'hui. */
export function comparer(joueur, graine) {
  const { ordres: a, ...avant } = jouer(joueur, graine, detourSansSuite()), { ordres: b, ...apres } = jouer(joueur, graine, lireLieu('detour')), debut = L => JSON.stringify(L.filter(o => o.tic < apres.fin));
  return { joueur, graine, memes: debut(a) === debut(b), avant, apres };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [joueurs, ab] = process.argv.slice(2), g = /^(\d+)-(\d+)$/.exec(ab ?? ''), J = (joueurs ?? '').split(',');
  if (g === null || !J.every(j => JOUEURS.includes(j))) { console.error('usage : node tools/sondes/attentes-t2b12.mjs <joueur>[,…] <a-b>'); process.exit(2); }
  for (const j of J) for (let k = Number(g[1]); k <= Number(g[2]); k++) { console.log(JSON.stringify(comparer(j, j === 'neuf' ? 45 : k))); if (j === 'neuf') break; }
}
