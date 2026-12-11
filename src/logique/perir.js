// PLASMODE v2 — le périssable hors tissu (cahier du jalon 3, partie 1 § 2.1 et § 5.1 ; J3-01, lot C1). Le transport fait
// périr le stock mobile et la réserve de chaque cellule après sa correction ; perirHorsTissu, appelée à la fin de
// transporter, fait périr le chantier de chaque cellule et le trésor de chaque cœur, à la même perte par tic
// (perteCellule × dt : forme linéaire par tic, sans exponentielle). Le tissu ne périt jamais. Ce qui périt brûle : versé
// au brûlé de l'organisme (monde.travail.bruleOrg, versé au monde par transporter) et à son cumul `perissable` (ligne L5
// du bilan du pouls) ; pour une cellule d'un corps délié, aussi à `pertesDelie`, comme le périssable du transport. Le
// reste d'une Poussée (poussee.js, nutriment 0) ne périt pas : seul S y est versé, et S ne périt pas (PERTE_PAR_K).

import { estNeutre } from './appels.js';
import { perteCellule } from './tissu.js';

/** Fait périr le chantier et le trésor (après le transport) ; aucune allocation. */
export function perirHorsTissu(monde) {
  const K = monde.K, dt = monde.dt, chantier = monde.chantier, proprio = monde.proprio, tDelie = monde.tDelie;
  const bruleOrg = monde.travail.bruleOrg, neutre = monde.appels === null || estNeutre(monde, 'tauxPerte');
  for (let id = 1; id < monde.organismes.length; id++) {
    const org = monde.organismes[id], n = org.n, liste = org.liste, P = org.P, E = org.etat, cu = E.cumul, coeurs = E.coeurs;
    // (aucun saut pour un organisme sans cellule ni cœur : ses boucles sont vides ; un saut pris pour la première fois à la
    // mort d'un organisme, tard dans la partie, désoptimiserait la fonction : tests/tic.test.mjs, « allocations »)
    for (let k = 0; k < K; k++) {
      const base = P.perte[k];
      if (neutre && !(base > 0)) continue;
      const chan = chantier[k];
      let somme = -0, delie = -0;
      for (let a = 0; a < n; a++) {
        const i = liste[a], c = chan[i];
        if (!(c > 0)) continue;
        const q = (neutre ? base : perteCellule(monde, k, i)) * dt * c;
        chan[i] = c - q; somme += q; delie += tDelie[i] >= 0 ? q : 0;
      }
      for (let h = 0; h < coeurs.length; h++) {
        const t = coeurs[h].tresor[k];
        if (!(t > 0)) continue;
        const c = coeurs[h].cellule, ici = c >= 0 && proprio[c] === id;
        const q = (neutre || !ici ? base : perteCellule(monde, k, c)) * dt * t;
        coeurs[h].tresor[k] = t - q; somme += q;
      }
      bruleOrg[id * K + k] += somme; cu.perissable[k] += somme; cu.pertesDelie[k] += delie;
    }
  }
}
