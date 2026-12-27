// PLASMODE v2 — lot T3-1, point (f) de la décision 230 : ce que « rien ne part seul au Dédale » change, par paires, sur le jeu de (a) à (d) (docs/v2/s1/lot-t3-1.md). T3-0 (b) l'avait mesuré sur le jeu
// d'avant, où l'Appel droit, puis toutes les règles ensemble, perdaient (tools/sondes/regles-t30.mjs, dont ceci reprend le compteur et le résumé).
//
//   nice -n 19 node tools/sondes/regles-t31.mjs <a-b> [--regles base,curiosite,…] [--joueurs scripte,route,ecran,laroute] [--duree n]
//
// Les données changent ici, en mémoire : `base` ôte au lieu livré ce que (f) y met. Une ligne par partie, comme regles-t30.
import { pathToFileURL } from 'node:url';
import { avancerPartie, creerPartie, etatPartie, evenements, mondeDe } from '../../src/jeu/partie.js';
import { goal } from '../../src/logique/lieux/objectifs.js';
import { creerLaRoute } from '../automates/la-route.mjs';
import { prendrePiochePassable } from '../automates/pioche-passable.mjs';
import { lieuDedale, scripteDedale } from '../verif-dedale.mjs';
import { partieEcranActe2, POLITIQUES_ECRAN_ACTE2 } from '../verifier-ecran.mjs';
import { compter, pSigne } from './regles-t30.mjs';

const curiosite = d => { d.curiositeDepart = 0; };
const ordres = d => { d.service = 'relatif'; d.usure = 300; d.notions.push('priorite'); d.aides.push('tenir'); d.ordres.splice(2, 0, 'tenir'); }, droit = d => { d.service = 'relatif'; d.appelDroit = 1; };
/** Les données du lieu, sans le point (f). */
function sansF(d) { delete d.service; delete d.usure; delete d.appelDroit; d.curiositeDepart = 1; for (const c of ['notions', 'aides', 'ordres']) d[c] = (d[c] ?? []).filter(n => n !== 'priorite' && n !== 'tenir'); }
/** `ordres` : le service relatif, l'usure, [D'abord] et [Tenir] ; `sansDroit` : eux et la curiosité 0 ; `toutes` : et l'Appel droit. */
export const REGLES = Object.freeze({ base: () => {}, curiosite, ordres, droit, sansDroit: d => { curiosite(d); ordres(d); }, toutes: d => { curiosite(d); ordres(d); droit(d); } });
export const JOUEURS = Object.freeze(['scripte', 'route', 'ecran', 'laroute']);
/** Le lieu sous la règle `regle`. */
export function lieuDe(regle) { const d = structuredClone(lieuDedale()); sansF(d); REGLES[regle](d); return d; }

/** Une partie du Dédale : sa ligne. `laroute` : un regard par minute. */
export function jouer(joueur, regle, graine, { duree = null } = {}) {
  const lieu = lieuDe(regle), t0 = Date.now(); let compte = null, etat, cause, tic, avancement;
  if (joueur === 'ecran' || joueur === 'laroute') {
    const p = partieEcranActe2({ source: lieu, graine, decider: joueur === 'laroute' ? creerLaRoute({ regard: 60 }) : POLITIQUES_ECRAN_ACTE2.dedale({ graine, lieu: 'dedale' }), duree, suivre: (P, ev) => { compte ??= compter(P); compte.voir(ev); } });
    etat = p.gagne ? 'gagne' : p.issue.etat; cause = p.issue.cause; tic = p.ticGagne ?? p.issue.tic; avancement = p.avancement;
  } else {
    const A = scripteDedale(joueur === 'route' ? { route: true } : {}), P = creerPartie(lieu, { graine }), m = mondeDe(P);
    compte = compter(P); evenements(P); if (A.avant) A.avant(P);
    for (let t = 0; t < (duree ?? lieu.fin + 10); t++) {
      if (avancerPartie(P, 1) === 0) break;
      const ev = evenements(P); compte.voir(ev); if (A.apres) A.apres(P, ev);
      prendrePiochePassable(P); if (etatPartie(P).etat !== 'enCours') break;
    }
    etat = etatPartie(P).etat; cause = etatPartie(P).cause ?? null; tic = m.etat.lieu.issue.tic ?? null; avancement = goal(m, 1).avancement;
  }
  return { joueur, regle, graine, etat, cause, tic, avancement: Math.round(1000 * (avancement ?? 0)) / 1000, ...compte.rendre(), ms: Date.now() - t0 };
}

const mediane = v => { const s = v.filter(x => x !== null).sort((a, b) => a - b); return s.length === 0 ? null : s[s.length >> 1]; };
/** Un résumé par joueur et par règle, contre la base du même joueur, par graines communes ; `perdues` : [graine, cause, tic, avancement]. */
export function resumer(L) {
  const R = [];
  for (const j of JOUEURS) for (const g of Object.keys(REGLES)) {
    const l = L.filter(x => x.joueur === j && x.regle === g); if (l.length === 0) continue;
    const base = new Map(L.filter(x => x.joueur === j && x.regle === 'base').map(x => [x.graine, x.etat === 'gagne'])), P = l.filter(x => base.has(x.graine)), moyen = f => Math.round(10 * l.reduce((s, x) => s + f(x), 0) / l.length) / 10;
    const plus = P.filter(x => x.etat === 'gagne' && !base.get(x.graine)).length, moins = P.filter(x => x.etat !== 'gagne' && base.get(x.graine)).length;
    R.push({ joueur: j, regle: g, parties: l.length, gagnees: l.filter(x => x.etat === 'gagne').length, plus, moins, p: Math.round(1000 * pSigne(plus, moins)) / 1000, tic: mediane(l.filter(x => x.etat === 'gagne').map(x => x.tic)), nees: moyen(x => x.nees), seules: moyen(x => x.seules),
      faim: Math.round(100 * l.reduce((s, x) => s + x.faim, 0) / l.reduce((s, x) => s + x.pouls, 0)), appels: moyen(x => x.appels), immobiles: moyen(x => x.immobiles), perdues: l.filter(x => x.etat !== 'gagne').map(x => [x.graine, x.cause, x.tic, x.avancement]) });
  }
  return R;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const A = process.argv.slice(2), opt = n => { const k = A.indexOf(n); return k < 0 ? null : A[k + 1]; }, g = /^(\d+)-(\d+)$/.exec(A[0] ?? ''), duree = opt('--duree');
  const regles = opt('--regles')?.split(',') ?? Object.keys(REGLES), joueurs = opt('--joueurs')?.split(',') ?? JOUEURS;
  if (g === null || regles.some(r => !Object.hasOwn(REGLES, r)) || joueurs.some(j => !JOUEURS.includes(j))) { console.error(`usage : node tools/sondes/regles-t31.mjs <a-b> [--regles ${Object.keys(REGLES).join(',')}] [--joueurs ${JOUEURS.join(',')}] [--duree n]`); process.exit(2); }
  for (let k = Number(g[1]); k <= Number(g[2]); k++) for (const j of joueurs) for (const r of regles) console.log(JSON.stringify(jouer(j, r, k, { duree: duree === null ? null : Number(duree) })));
}
