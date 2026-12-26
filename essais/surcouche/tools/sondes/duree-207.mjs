// PLASMODE v2 — décision 207-2 (cahier du J3, § 0.89 ; docs/v2/s1/lot-t2b-2.md) : « Son cœur a encore à manger pour 6 min », et cela finira-t-il avant 0:00 ? Des joueurs qui n'ont qu'un
// plan (plans-contact.mjs) jouent Premier contact ; la sonde lit la trame comme le panneau, et relève ce que devient le cœur d'Azur. Une ligne JSON par partie :
// `s`, toutes les PAS secondes, [secondes, ce qu'il a sous lui (VI_RESTE), ses flocons (VI_FLOCONS), ce qui reste dans ces flocons-là (GI_RESTE), le compte des pas] ; `vide`, les tics où il
// n'a plus rien ; `neufs`, ceux où un flocon de plus le nourrit ; l'issue et son tic.
//   node tools/sondes/duree-207.mjs [--plans vivres,attendre] [--graines 501-520]
import { pathToFileURL } from 'node:url';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { joueurDePlan, PLANS } from './plans-contact.mjs';
import { suivreEcran } from './suivre-ecran.mjs';
import { VI_RESTE, VI_FLOCONS, VI_COEUR, VO_PRESSION, GI_LIGNES, GI_LARGEUR, GI_NUMERO, GI_RESTE, GI_TENU_RAYON, TA_LIGNES, TA_LARGEUR, TA_NUMERO, VIDE } from '../../src/interface/lecteur-trame.js';

const PAS = 5;
export function relever(plan, graine) {
  const s = [], vide = [], neufs = [], S = suivreEcran('contact', { suit: PLANS[plan].suit === true, leve: 'joueur' });
  let flocons = 0, avant = 1;
  const p = partieEcranJ2('contact', graine, { decider: joueurDePlan(plan), suivre: S.suivre, voir: v => {
    S.voir(v); const M = v.vivres; if (M[VI_COEUR] < 0) return;
    if (M[VI_RESTE] === 0 && avant !== 0) vide.push(v.tic); if (M[VI_FLOCONS] & ~flocons) neufs.push(v.tic); avant = M[VI_RESTE]; flocons = M[VI_FLOCONS];
    if (v.tic % (10 * PAS) !== 0) return;
    const g = []; for (let r = 0; r < GI_LIGNES; r++) { const b = r * GI_LARGEUR, n = v.gisements[b + GI_NUMERO]; if (n !== VIDE) g.push(n, Math.round(v.gisements[b + GI_RESTE]), v.gisements[b + GI_TENU_RAYON] & 1); }
    s.push([v.tic / 10, M[VI_RESTE], flocons, g, v.voies[VO_PRESSION], [...Array(TA_LIGNES).keys()].map(r => v.taches[r * TA_LARGEUR + TA_NUMERO]).filter(n => n !== VIDE)]);
  } });
  return { plan, graine, etat: p.issue.etat, cause: p.issue.cause, fin: p.issue.tic, vide, neufs, s };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const lire = (nom, defaut) => { const i = process.argv.indexOf(`--${nom}`); return i < 0 ? defaut : process.argv[i + 1]; }, [a, b = a] = lire('graines', '501-502').split('-').map(Number);
  for (const plan of lire('plans', 'vivres').split(',')) for (let g = a; g <= b; g++) console.log(JSON.stringify(relever(plan, g)));
}
