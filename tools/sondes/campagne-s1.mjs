// Sonde de la tâche S1-2a1 du J3 (sa fumée : tests/sondes-s1.test.mjs) : une campagne du Scripté, lieu par lieu, à l'état porté
// (src/jeu/campagne.js), comme la joue tests/contact-campagnes-72.test.mjs. Elle dit d'où vient la perte de la campagne 4 à
// Premier contact : une ligne par lieu, l'issue, le tic, les commandes du joueur par type et les tics de ses Lames (acceptées ou
// refusées : le journal porte toute commande). `--fin` écrit la fin du dernier lieu joué, pour voir quand la partie se gagnerait
// sans elle. La campagne s'arrête au premier lieu perdu.
//   nice -n 19 node tools/sondes/campagne-s1.mjs --graine g [--jusqua eveil|detour|contact|lampe] [--fin tics]
import { jouerScripte, lireLieu } from '../automates/scriptes.mjs';
import { creerCampagne, finirLieu, graineDuLieu, LIEUX_ACTE_I } from '../../src/jeu/campagne.js';

const args = process.argv.slice(2), de = (nom, defaut) => { const i = args.indexOf(nom); return i < 0 ? defaut : args[i + 1]; };
const graine = Number(de('--graine')), jusqua = de('--jusqua', 'lampe'), fin = args.includes('--fin') ? Number(de('--fin')) : null;
if (!Number.isInteger(graine) || graine < 1 || !LIEUX_ACTE_I.includes(jusqua) || (fin !== null && !(Number.isInteger(fin) && fin > 0))) {
  console.error('usage : campagne-s1.mjs --graine g [--jusqua eveil|detour|contact|lampe] [--fin tics]'); process.exit(2);
}
const lieux = {}; for (const n of LIEUX_ACTE_I) lieux[n] = lireLieu(n);
if (fin !== null) lieux[jusqua] = { ...lieux[jusqua], fin };
const c = creerCampagne({ graine, lieux });
while (c.rang < LIEUX_ACTE_I.length) {
  const lieu = LIEUX_ACTE_I[c.rang], source = lieux[lieu];
  const r = jouerScripte(lieu, { graine: graineDuLieu(graine, c.rang), source, duree: source.fin + 10, porte: c.porte ?? undefined });
  const siennes = r.P.journal.filter(e => e.commande.org === 1), commandes = {};
  for (const e of siennes) commandes[e.commande.type] = (commandes[e.commande.type] ?? 0) + 1;
  console.log(JSON.stringify({ campagne: graine, lieu, etat: r.issue.etat, cause: r.issue.cause ?? null, tic: r.ticGagne ?? r.issue.tic, fin: source.fin, commandes,
    lames: siennes.filter(e => e.commande.type === 'couper').map(e => e.tic) }));
  if (r.issue.etat !== 'gagne' || lieu === jusqua) break;
  finirLieu(c, r.P);
}
