// Aide des essais de l'aperçu (décision 172 c, point 1) : la scène duelMiroir et la coupe à travers le corps de tests/fantome.test.mjs, dont
// un autre essai ne peut pas les importer sans rejouer ses essais.
import { avancerPartie, creerPartie, mondeDe, soumettreAutomate, soumettreJoueur } from '../../src/jeu/partie.js';
import { avancerFantome } from '../../src/jeu/fantome.js';

/** Un Appel de chaque organisme vers le centre au tic 0, puis t tics. */
export function duel(t = 1200, graine = 1) {
  const P = creerPartie({ scene: 'duelMiroir' }, { graine });
  soumettreJoueur(P, { type: 'appeler', x: 59, y: 59 });
  soumettreAutomate(P, 2, { type: 'appeler', x: 60, y: 59 });
  avancerPartie(P, t, { auDela: true });
  return P;
}

/** Une coupe en travers du corps du joueur, aux 6/10 de l'axe de son cœur vers sa cellule la plus lointaine. */
export function coupeTravers(P, part = 0.6) {
  const m = mondeDe(P), o = m.organismes[1], L = m.L, h = o.etat.coeurs[0].cellule, hx = h % L, hy = (h / L) | 0;
  let f = -1, d2 = -1;
  for (let a = 0; a < o.n; a++) { const i = o.liste[a], dx = i % L - hx, dy = ((i / L) | 0) - hy, d = dx * dx + dy * dy; if (d > d2 || (d === d2 && i < f)) { d2 = d; f = i; } }
  const fx = f % L, fy = (f / L) | 0, cx = Math.round(hx + part * (fx - hx)), cy = Math.round(hy + part * (fy - hy)), n = Math.hypot(fx - hx, fy - hy) || 1, px = -(fy - hy) / n, py = (fx - hx) / n;
  return { type: 'couper', x0: Math.round(cx - 6 * px), y0: Math.round(cy - 6 * py), x1: Math.round(cx + 6 * px), y1: Math.round(cy + 6 * py) };
}

/** Revenu, Entretien, Pertes, Échanges cumulés de l'organisme 1, en S (bilan.js, bilanPouls). */
export function termesS(m) {
  const o = m.organismes[1], cu = o.etat.cumul, cx = o.etatJ2.contact;
  return [cu.extrait[0], 0 - (cu.entretien[0] + cu.pompe[0]), 0 - (cu.pertes[0] + cu.faim[0] + cu.perissable[0] + cu.tropPlein[0] + cu.gaspille[0] + cu.detritus[0] + cx.sol[0]), cx.recu[0] - cx.cede[0] - cu.depense[0] + cx.sol[0]];
}

export function finir(F) { for (let a = 0; a < 1000; a++) { const r = avancerFantome(F, 1e9); if (r.fini) return r; } throw new Error('fantôme sans fin'); }
