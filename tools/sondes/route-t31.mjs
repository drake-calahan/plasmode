// PLASMODE v2 — lot T3-1 (décision 230, jugement 2) : « la route » (tools/automates/la-route.mjs) joue Le dédale par gestes, à l'écran du téléphone cible (823 × 707).
//
//   nice -n 19 node tools/sondes/route-t31.mjs <a-b> [--duree n] [--regard s]
//
// Une ligne par partie : etat, tic, avancement ; routes, sortie, corps (les Routes posées, les envois du cœur à la sortie et ceux dans son corps) ; manques (les gestes manqués, par type) ; et le
// compte des ordres du cœur (compterOrdres) : donnes, et leurs fins, arrives, arretes (l'écran le dit), changes (le joueur en a donné un autre), perdus (sans un mot), cours (encore là à la fin) ;
// attente, les secondes où un ordre court sans que le cœur ait un pas à faire dans son corps ; arret, les secondes sans ordre avant d'être sorti.
import { pathToFileURL } from 'node:url';
import { mondeDe } from '../../src/jeu/partie.js';
import * as COEUR from '../../src/logique/coeur.js';
import { creerLaRoute } from '../automates/la-route.mjs';
import { lieuDedale } from '../verif-dedale.mjs';
import { partieEcranActe2 } from '../verifier-ecran.mjs';

/** Le compteur des ordres du cœur de départ du joueur, d'après la partie `P` : `voir(evenements)` après chaque tic, `rendre()`. */
export function compterOrdres(P) {
  const m = mondeDe(P), r = { donnes: 0, arrives: 0, arretes: 0, changes: 0, perdus: 0, cours: 0, pas: 0, attente: 0, arret: 0 };
  let ordre = null;
  return {
    voir(ev) {
      const org = m.organismes[1], H = org ? COEUR.coeurDeDepart(org) : null, D = H?.deplacement; if (!H) return;
      let dit = false;
      for (const e of ev) {
        if (e.org !== 1 || (e.coeur ?? 0) !== 0) continue;
        if (e.type === 'coeurDeplace' && e.cause === 'commande') r.pas++;
        if (e.type === 'coeurArrete') dit = true;
      }
      const la = D.actif !== 0 ? D.y * m.L + D.x : null;
      if (la !== ordre) {
        if (ordre !== null) { if (H.cellule === ordre) r.arrives++; else if (la !== null) r.changes++; else if (dit) r.arretes++; else r.perdus++; }
        if (la !== null) r.donnes++;
        ordre = la;
      }
      if (m.tic % 10 === 9) { if (la === null) r.arret += 1; else if (COEUR.coeurAttend?.(m, org, H)) r.attente += 1; }   // (l'ancien jeu n'attend pas : l'ordre y tombe)
    },
    rendre() { return { ...r, cours: ordre === null ? 0 : 1 }; },
  };
}

/** Une partie de « la route » : sa ligne. */
export function jouer(graine, { duree = null, regard = 6, lieu = lieuDedale() } = {}) {
  const d = creerLaRoute({ regard }), t0 = Date.now(); let c = null;
  const p = partieEcranActe2({ source: lieu, graine, decider: d, duree, suivre: (P, ev) => { c ??= compterOrdres(P); c.voir(ev); } });
  return { graine, regard, etat: p.gagne ? 'gagne' : p.issue.etat, cause: p.issue.cause, tic: p.ticGagne ?? p.issue.tic, avancement: Math.round(1000 * (p.avancement ?? 0)) / 1000, ...d.compte, manques: p.manquesTypes, ordres: c.rendre(), ms: Date.now() - t0 };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const A = process.argv.slice(2), g = /^(\d+)-(\d+)$/.exec(A[0] ?? ''), opt = (n, v) => { const k = A.indexOf(n); return k < 0 ? v : Number(A[k + 1]); };
  if (g === null) { console.error('usage : node tools/sondes/route-t31.mjs <a-b> [--duree n] [--regard s]'); process.exit(2); }
  for (let n = Number(g[1]); n <= Number(g[2]); n++) console.log(JSON.stringify(jouer(n, { duree: opt('--duree', null), regard: opt('--regard', 6) })));
}
