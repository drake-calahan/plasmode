// Jetable (S1-2a2) : une campagne de graine g jouée par les Scriptés jusqu'à Premier contact. Usage : node campagne.mjs <dépôt> <a> <b> <nom>
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const [, , R, a, b, nom] = process.argv, de = f => import(pathToFileURL(join(resolve(R), f)));
const { jouerScripte, lireLieu } = await de('tools/automates/scriptes.mjs'), { creerCampagne, finirLieu, graineDuLieu, LIEUX_ACTE_I } = await de('src/jeu/campagne.js');
for (let g = Number(a); g <= Number(b); g++) {
  const lieux = {}; for (const n of LIEUX_ACTE_I) lieux[n] = lireLieu(n);
  const c = creerCampagne({ graine: g, lieux });
  while (c.rang < 3) {
    const l = LIEUX_ACTE_I[c.rang], r = jouerScripte(l, { graine: graineDuLieu(g, c.rang), source: lieux[l], duree: lieux[l].fin + 10, porte: c.porte ?? undefined });
    const J = r.P.journal.filter(e => e.commande.org === 1);
    console.log(JSON.stringify({ code: nom, campagne: g, lieu: l, etat: r.issue.etat, cause: r.issue.cause ?? null, tic: r.ticGagne ?? r.issue.tic, ordresCoeur: J.filter(e => e.commande.type === 'deplacerCoeur').length }));
    if (r.issue.etat !== 'gagne') break;
    finirLieu(c, r.P);
  }
}
