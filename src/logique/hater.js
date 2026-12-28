// PLASMODE v2 — PROTOTYPE du lot T2b-22 (décision 260 b du cahier du J3) : [Hâter]. Ce qui porte un compte à rebours au joueur se paie en S pour finir tout de suite, au prix par seconde du lieu
// (`hater`, en centièmes de S ; absent : la commande est fermée). `{ type: 'hater', org, jeton }` : l'Appel de rang `jeton`, verrouillé ([Lever], [Remplacer], l'épingle qui se pose) ou bloqué (la Lame, la
// parade, la Poussée) ; `{ type: 'hater', org, x, y }` : la plaie où est la cellule (x, y), si une cellule du joueur la touche. Tout ou rien. Une rivale ne le peut pas.
import { depenser } from './coeur.js';
import { enPlaie } from './coupe.js';
import { IMMOBILISE, VERROUILLE } from './intention.js';
import { publier } from './monde.js';
import { refuser } from './commandes.js';

/** Le prix, en S, de `tics` à passer dans ce lieu. */
export const prixHate = (monde, tics) => monde.etatJ2.lieu.hater * tics / 1000;

/** Les cellules de la plaie de (i) : celles qui se touchent et se referment au même tic ; `sortie` les reçoit. Rend 1 si une cellule de `org` la touche. */
function plaieDe(monde, org, i, sortie) {
  const { cicatrice, voisin, proprio } = monde, c = cicatrice[i], vus = new Set([i]); let touche = proprio[i] === org.id ? 1 : 0; sortie.length = 0; sortie.push(i);
  for (let q = 0; q < sortie.length; q++) for (let d = 0; d < 8; d++) { const n = sortie[q] + voisin[d]; if (proprio[n] === org.id) touche = 1; if (cicatrice[n] === c && !vus.has(n)) { vus.add(n); sortie.push(n); } }
  return touche;
}

export function hater(monde, c) {
  const org = monde.organismes[1], tic = monde.tic, l = monde.etatJ2.lieu;
  if (l.hater === undefined || c.org !== 1) { refuser(monde, c, 1, 'notion fermée'); return; }
  if (c.jeton !== undefined) {
    const J = org.etat.jetons[c.jeton]; if (J === undefined || !(J.etat === VERROUILLE || J.etat === IMMOBILISE) || J.fin <= tic) { refuser(monde, c, 1, 'invalide'); return; }
    const prix = prixHate(monde, J.fin - tic), sorte = J.etat === VERROUILLE ? (J.x >= 0 ? 1 : 0) : 1 + org.etatJ2.jetons[c.jeton].cause;
    if (!depenser(monde, org, 0, prix)) { refuser(monde, c, 1, 'trésor vide'); return; }
    publier(monde, 'hate', { org: 1, sorte, tics: J.fin - tic, prix }); J.fin = tic; org.etatJ2.jetons[c.jeton].fin = J.etat === IMMOBILISE ? tic : -1;
    return;
  }
  const i = c.y * monde.L + c.x, f = monde.cicatrice[i], C = []; if (enPlaie(f, tic) === 0 || plaieDe(monde, org, i, C) === 0) { refuser(monde, c, 1, 'invalide'); return; }
  const reste = (f - tic) & 0xffff, prix = prixHate(monde, reste); if (!depenser(monde, org, 0, prix)) { refuser(monde, c, 1, 'trésor vide'); return; }
  for (const n of C) monde.cicatrice[n] = 0; for (const p of monde.etatJ2.cicatrices) if (p.fin === tic + reste) p.fin = tic;
  publier(monde, 'hate', { org: 1, sorte: 9, tics: reste, prix });
}
