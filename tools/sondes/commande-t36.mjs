// PLASMODE v2 — lot T3-6 (décision 279 a) : ce que deviennent les Appels du joueur à La moisson sous les règles de commande de Premier contact (docs/v2/s1/lot-t3-6.md, « Les règles de commande »). Rien du jeu ne change.
//
//   nice -n 19 node --import ./tools/sondes/rustines-t34.mjs tools/sondes/commande-t36.mjs <a-b> [--regles livre,avant279,…] [--joueurs ecran,…] [--jeux nom,…]
//
// Une ligne par partie : gagne, tic ; appels : par Appel posé sur un flocon ou une colonie, [numéro, flocon, tic posé, tic parti, fin, cellules tenues à cet instant] (fin : tenu ; perdu, parti seul sans que le flocon
//   soit tenu ; usé, parti sans progrès ; rendu, levé par le joueur ; reste, là à la fin) ; tenus : par flocon qui n'est pas celui du départ, le premier tic où il est tenu ; ruptures : les ruptures de son corps ;
//   videes : ses Poussées refusées « trésor vide » ; morsures : ses Morsures tombées sans effet.
import { pathToFileURL } from 'node:url';
import { seuilTenue } from '../../src/logique/tenue.js';
import { TYPE_GISEMENT, TYPE_MORSURE, TYPE_ROUTE } from '../../src/logique/intention.js';
import * as T34 from './carmin-t34.mjs';

export const NOUVEAU = 'sud-f60h75b65k-relais-t78-d30-pare-coud-fuit-s90-relie-va-tranche';
export function lireCommande(joueur, regle, jeu, graine) {
  const la = new Map(), appels = [], tenus = {}; let ruptures = 0, videes = 0, morsures = 0, premier = -1; const compte = new Int32Array(64), seuils = [];
  const voirChaque = (P, m, ev) => {
    const J = m.organismes[1]; if (!J) return; compte.fill(0); for (let a = 0; a < J.n; a++) { const i = J.liste[a], g = m.gisement[i]; if (g > 0 && g < 64 && m.tDelie[i] < 0) compte[g]++; }
    const seuil = g => seuils[g] ??= seuilTenue(m, g); if (premier < 0) { premier = 0; for (let g = 1; g <= 9; g++) if (compte[g] >= seuil(g)) tenus[g - 1] = 0; }
    for (let g = 1; g <= 9; g++) if (tenus[g - 1] === undefined && compte[g] >= seuil(g)) tenus[g - 1] = m.tic;
    const partis = new Map(); for (const e of ev) { if (e.org !== 1) continue; if (e.type === 'intentionAtteinte') partis.set(e.epingle, 'atteint'); else if (e.type === 'epingleUsee') partis.set(e.epingle, 'usé'); else if (e.type === 'rupture') ruptures++; else if (e.type === 'refus' && e.commande === 'pousser' && e.raison === 'trésor vide') videes++; }
    const vus = new Set();
    for (const t of J.etat.intentions) { vus.add(t.n); if (la.has(t.n)) continue; const g = m.gisement[t.y * m.L + t.x]; la.set(t.n, { type: t.type, g, tic: m.tic }); }
    for (const [n, l] of la) if (!vus.has(n)) {
      la.delete(n); const f = partis.get(n); if (l.type === TYPE_MORSURE && f === 'usé') morsures++; if (l.type !== TYPE_GISEMENT && l.type !== TYPE_ROUTE || l.g === 0) continue;
      appels.push([n, l.g - 1, l.tic, m.tic, f === 'usé' ? 'usé' : f === 'atteint' ? (compte[l.g] >= seuil(l.g) ? 'tenu' : 'perdu') : 'rendu', compte[l.g]]);
    }
  };
  const r = T34.jouer(joueur, regle, graine, { jeu, voirChaque }); for (const [n, l] of la) if (l.g > 0 && l.type === TYPE_GISEMENT) appels.push([n, l.g - 1, l.tic, r.tic, 'reste', compte[l.g]]);
  return { joueur, regle, jeu, graine, gagne: r.etat === 'gagne' ? 1 : 0, tic: r.tic, stock: r.stock, n: r.n, appels, tenus, ruptures, videes, morsures };
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const A = process.argv.slice(2), opt = (n, d) => { const k = A.indexOf(n); return k < 0 ? d : A[k + 1].split(','); }, g = /^(\d+)-(\d+)$/.exec(A[0] ?? ''), regles = opt('--regles', ['livre']), joueurs = opt('--joueurs', ['ecran']), jeux = opt('--jeux', [NOUVEAU]);
  if (g === null || jeux.some(j => T34.jeuDe(j) === null) || joueurs.some(j => !T34.JOUEURS.includes(j)) || regles.some(r => !Object.hasOwn(T34.REGLES, r))) { console.error('usage : node --import ./tools/sondes/rustines-t34.mjs tools/sondes/commande-t36.mjs <a-b> [--regles livre,avant279,…] [--joueurs ecran,…] [--jeux nom,…]'); process.exit(2); }
  for (let k = Number(g[1]); k <= Number(g[2]); k++) for (const joueur of joueurs) for (const regle of regles) for (const jeu of jeux) console.log(JSON.stringify(lireCommande(joueur, regle, jeu, k)));
}
