// Sonde de la décision 163, point j, après sa contre-épreuve (cahier du J3, § 0.45 ; docs/v2/s1/lot-163b.md, « Corrections après
// contre-épreuve ») : ce que la carte de fin dit de chaque victoire de Premier contact. Les joueurs à un seul plan de plans-contact.mjs jouent
// avec le code de `<dépôt>` ; une ligne JSON par victoire :
//   - voie : « faim » (6 pouls sans flocon) ou « pression » (son cœur pressé) ;
//   - lignes : les lignes du lieu à la carte de fin, la voie puis « Ce qui a compté » ;
//   - baisse : la baisse des vivres d'Azur dont il est crédité, [tic, S] (null sans elle) ; coupes : les tics de ses coupes dans Azur, comme
//     la trame les compte ;
//   - tenus : les flocons où il a une cellule à la fin, [numéro, S qui y restent].
// Puis, par plan, combien de victoires par la faim n'ont pas de ligne « Ce qui a compté ». Le dépôt peut être une copie d'avant.
//   nice -n 19 node tools/sondes/cartes-163.mjs <dépôt> [--plans=trancher,assaut,vivres] [--graines=1-20]
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

/** Les modules du dépôt `base` que la sonde lit. */
export async function modules(base) {
  const [plans, arene, partie, suivi, fins, F] = await Promise.all(['tools/sondes/plans-contact.mjs', 'tools/arene-ecran.mjs', 'src/jeu/partie.js', 'src/interface/vue-ecran.js', 'src/interface/textes/fins.js',
    'src/logique/trame-format.js'].map(p => import(pathToFileURL(join(base, p)).href)));
  return { plans, arene, partie, suivi, fins, F };
}

/** La partie du plan `plan` à la graine `graine` : null si elle n'est pas gagnée, sinon son relevé. `fin` : arrêter à ce tic (essai rapide). */
export function carteDe({ plans, arene, partie, suivi, fins, F }, plan, graine, { fin = null } = {}) {
  const s = suivi.creerSuiviAzur(), coupes = [];
  let tenus = [];
  const p = arene.partieEcranJ2('contact', graine, {
    duree: fin, decider: plans.joueurDePlan(plan),
    suivre: P => { for (const e of partie.evenements(P)) if (e.type === 'coupe' && e.attaquant === F.JOUEUR) coupes.push(partie.mondeDe(P).tic - 1); },
    voir: v => {
      suivi.suivreAzur(v, s); tenus = [];
      for (let b = 0; b < F.GI_LIGNES * F.GI_LARGEUR; b += F.GI_LARGEUR) if (v.gisements[b + F.GI_NUMERO] >= 0 && (v.gisements[b + F.GI_TENU_RAYON] & 1) === 1) tenus.push([v.gisements[b + F.GI_NUMERO], Math.round(v.gisements[b + F.GI_RESTE])]);
    },
  });
  if (p.issue?.etat !== 'gagne') return null;
  return { plan, graine, tic: p.issue.tic, voie: s.siege ? 'faim' : 'pression', lignes: fins.lignesFin('contact', 'objectif', s.choix, s),
    baisse: s.compte.baisse > 0 ? [s.compte.quand, s.compte.baisse] : null, coupes, tenus };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [base, ...o] = process.argv.slice(2), lire = (nom, defaut) => o.find(x => x.startsWith(`--${nom}=`))?.slice(nom.length + 3) ?? defaut;
  const [, a, b = a] = /^(\d+)(?:-(\d+))?$/.exec(lire('graines', '1-20')) ?? [], plans = lire('plans', 'trancher,assaut,vivres').split(',');
  if (!base || !existsSync(join(base, 'src')) || a === undefined || o.some(x => !/^--(plans|graines)=/.test(x))) { console.error('usage : node tools/sondes/cartes-163.mjs <dépôt> [--plans=trancher,assaut,vivres] [--graines=1-20]'); process.exit(2); }
  const M = await modules(base);
  for (const plan of plans) {
    const L = [];
    for (let g = +a; g <= +b; g++) { const r = carteDe(M, plan, g); if (r) { L.push(r); console.log(JSON.stringify(r)); } }
    const faim = L.filter(r => r.voie === 'faim');
    console.log(JSON.stringify({ resume: true, plan, parties: b - a + 1, gagnees: L.length, faim: faim.length, sansLigne: faim.filter(r => r.lignes.length < 2).length }));
  }
}
