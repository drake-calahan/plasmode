// PLASMODE v2 — lot T3-6, décision 264 (d) : la donnée `appelDeCoupe: 1` (une rivale garde toujours un Appel libre pour sa coupe) change-t-elle une partie de Premier contact ? (docs/v2/s1/lot-t3-6.md)
//
//   nice -n 10 node tools/sondes/garde-azur-264.mjs <a-b> [--joueurs scripte,assaut,ordres]
//
// Chaque graine se joue avec la donnée à 0 (le lieu livré), puis à 1, par le Scripté du lieu et par deux joueurs à l'écran qui suivent ce qu'il propose (plans-contact.mjs). L'empreinte du monde se lit à
// chaque pouls. Le Scripté joue en plus le lieu sans la donnée : le témoin, qui doit rendre la partie à 0 au bit près.
// Une ligne par partie : graine, joueur, temoin (true, ou null), pareil, ecart (le tic du premier pouls qui diffère) ; avant, apres : [issue, tic, coupes annoncées par Azur, coupes parties].
import { pathToFileURL } from 'node:url';
import { avancerPartie, creerPartie, empreintePartie, etatPartie, evenements } from '../../src/jeu/partie.js';
import { creerScripteLieu, lireLieu } from '../automates/scriptes.mjs';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { joueurDePlan } from './plans-contact.mjs';
import { suivreEcran } from './suivre-ecran.mjs';

const AZUR = 2, POULS = 60;
export const JOUEURS = Object.freeze(['scripte', 'assaut', 'ordres']);
/** Le lieu livré, sa donnée à `garde` ; null : le lieu sans elle. */
const lieu = garde => { const d = lireLieu('contact'); if (garde === null) delete d.appelDeCoupe; else d.appelDeCoupe = garde; return d; };
function noter() {
  const r = { empreintes: [], annonces: 0, coupes: 0 };
  return { r, voir(P, ev) {
    for (const e of ev) if (e.type === 'telegraphe' && e.org === AZUR) r.annonces++; else if (e.type === 'coupe' && e.attaquant === AZUR) r.coupes++;
    if (etatPartie(P).tic % POULS === 0) r.empreintes.push(empreintePartie(P));
  } };
}
/** Une partie du joueur à la graine, la donnée à `garde`. */
export function jouer(joueur, graine, garde, duree = null) {
  const source = lieu(garde), N = noter(), fin = duree ?? source.fin;
  if (joueur !== 'scripte') {
    const j = joueurDePlan(joueur), S = suivreEcran('contact', { suit: true, sauf: [], leve: 'joueur', coeur: false, aveugle: null, graine, naif: null });
    const p = partieEcranJ2('contact', graine, { source, duree, decider: (o, sortie) => j(o, sortie), voir: S.voir, suivre: P => { const ev = evenements(P); S.suivre(P, ev); N.voir(P, ev); } });
    return { ...N.r, etat: p.issue.etat, tic: p.issue.tic };
  }
  const P = creerPartie(source, { graine }), A = creerScripteLieu('contact'); evenements(P); if (A.avant) A.avant(P);
  for (let t = 0; t < fin && avancerPartie(P, 1) !== 0; t++) { const ev = evenements(P); N.voir(P, ev); if (A.apres) A.apres(P, ev); if (etatPartie(P).etat !== 'enCours') break; }
  const e = etatPartie(P); return { ...N.r, etat: e.etat, tic: e.tic };
}
export function comparer(joueur, graine, duree = null) {
  const a = jouer(joueur, graine, 0, duree), b = jouer(joueur, graine, 1, duree), n = Math.max(a.empreintes.length, b.empreintes.length), dire = r => [r.etat, r.tic, r.annonces, r.coupes];
  let k = 0; while (k < n && a.empreintes[k] === b.empreintes[k]) k++;
  return { graine, joueur, temoin: joueur === 'scripte' ? jouer(joueur, graine, null, duree).empreintes.join() === a.empreintes.join() : null, pareil: k === n, ecart: k === n ? null : (k + 1) * POULS, avant: dire(a), apres: dire(b) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const A = process.argv.slice(2), g = /^(\d+)-(\d+)$/.exec(A[0] ?? ''), q = A.indexOf('--joueurs'), joueurs = q < 0 ? JOUEURS : (A[q + 1] ?? '').split(',');
  if (g === null || joueurs.some(j => !JOUEURS.includes(j))) { console.error('usage : node tools/sondes/garde-azur-264.mjs <a-b> [--joueurs scripte,assaut,ordres]'); process.exit(2); }
  for (let k = Number(g[1]); k <= Number(g[2]); k++) for (const j of joueurs) console.log(JSON.stringify(comparer(j, k)));
}
