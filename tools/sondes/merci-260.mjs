// T2b-23, décision 260 (d) : le compte à rebours de sa merci dit-il vrai ? De vraies parties, un joueur d'un plan. À chaque pas de contact où son cœur est pressé ou affamé et le compte monte, ce qu'en écrit la carte (`dans`,
// la plus proche des deux fins : pression.js) et ce qu'elle en écrivait avant (les pas qui manquent à six), contre le pas où il est vraiment à ta merci (coeurAMerci).
//   nice -n 10 node tools/sondes/merci-260.mjs <plan,plan> <a-b>
// Une ligne par partie : `issue`, `tic`, `mercis` ([tic, compte au pas d'avant] ; 5 : gagnée par six pas ; moins : il s'est rendu), `morts`, ses cœurs morts sous ta pression sans ta merci ; `ecarts` et `avant`, par écart en
// secondes (vrai moins dit), combien de pas ; `rompus`, les pas d'un compte qui est retombé avant la fin : aucun des deux ne pouvait le savoir.
import { pathToFileURL } from 'node:url';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { evenements } from '../../src/jeu/partie.js';
import { creerPression } from '../../src/interface/pression.js';
import { joueurDePlan } from './plans-contact.mjs';

export function mesurerMerci(plan, graine, { duree = null } = {}) {
  const S = creerPression(), r = { quoi: 'merci', plan, graine, issue: null, tic: null, mercis: [], morts: 0, ecarts: {}, avant: {}, rompus: 0 }; let L = [], compte = 0, tic = 0;
  const rompre = () => { r.rompus += L.length; L = []; }, noter = (O, k) => { O[k] = (O[k] ?? 0) + 1; };
  const p = partieEcranJ2('contact', graine, {
    duree, decider: joueurDePlan(plan),
    voir: vue => {
      S.trame(vue); tic = vue.tic; const e = S.etat;
      if (e.compte < compte && e.compte < e.pas) rompre();
      if (e.dans > 0 && e.compte > compte) L.push({ tic, dans: e.dans, avant: e.pas - e.compte, compte: e.compte });
      compte = e.compte;
    },
    suivre: P => {
      for (const e of evenements(P)) {
        if (e.type === 'coeurMort' && e.org === 2) r.morts++;
        if (e.type !== 'coeurAMerci' || e.org !== 2 || e.attaquant !== 1) continue;
        r.mercis.push([e.tic, L.length === 0 ? 0 : L.at(-1).compte]);
        for (const q of L) { const vrai = Math.round((e.tic - q.tic) / 10); noter(r.ecarts, vrai - q.dans); noter(r.avant, vrai - q.avant); }
        L = [];
      }
    },
  });
  rompre(); r.issue = p.issue.etat; r.tic = p.issue.tic; return r;
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [, , plans = '', graines = ''] = process.argv, q = /^(\d+)-(\d+)$/.exec(graines); if (q === null) { console.error('usage : node tools/sondes/merci-260.mjs <plans> <a-b>'); process.exit(2); }
  for (const plan of plans.split(',')) for (let g = +q[1]; g <= +q[2]; g++) console.log(JSON.stringify(mesurerMerci(plan, g)));
}
