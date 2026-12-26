// PLASMODE v2 — l'Appel posé sur une odeur (sprint S1, tâche S1-2c3 ; décision 161 k du cahier du J3). Un flocon caché se voit par sa tache
// floue (sol.js, tache). Quand il se révèle au joueur, chaque épingle Explorer (type 2) posée dans cette tache le suit : elle devient Prendre
// (type 1), sur la cellule du flocon la plus proche d'elle, avec le même numéro et le même jeton ; « d'abord » lui reste, son usure repart de
// zéro ; odeurSuivie le dit. Une cible qui attend la fin d'un verrou suit de même (épingle 0 dans l'événement : elle n'en est pas encore une).
// - Au tic de la révélation, après les naissances : une épingle posée après coup à côté d'un flocon connu reste un Appel vers le sol.
// - Plusieurs flocons révélés au même tic : le plus proche de l'épingle. Un flocon qu'une autre épingle du joueur prend déjà ne compte pas (deux
//   taches se recouvrent : la seconde épingle garde l'autre) : Choix de S1-2c3, porté au directeur. (T2b-1b) L'épingle « d'abord » suit la première.
// - Jamais sous une lampe qui brûle, annoncée ou allumée à ce tic (décision 188 a) : une épingle ne va pas d'elle-même dans un danger. Elle reste où le
//   joueur l'a posée, et rien n'est dit. Avant : à La lampe, elle emmenait le corps sous la lampe (docs/v2/s1/contre-s1-2c3.md, § 6, 1).
// - Le joueur seulement, dans un lieu qui donne `pousseChoisie` (comme l'Appel « déjà là », décision 154 f) ; ni Tenir, ni Morsure.
// - (T2b-1b, décision 192 c) La fin d'une Route suit de même : son dernier jalon, posé dans la tache, va à la cellule du flocon où l'Appel irait, que
//   le corps marche déjà vers lui ou encore vers un jalon d'avant ; un jalon de passage ne bouge jamais, et la fin ne bouge pas si le flocon est à
//   plus d'une portée du jalon d'avant (finirSurFlocon, intention.js). Une fin de Route sur un flocon révélé compte comme une épingle qui le prend.
//   Forme d'avant : « ni Route (son dernier jalon prend le flocon où il est posé, tenue.js) » ; posée sur une odeur, elle finissait à côté du flocon.
// Aucun état de plus : la liste des flocons révélés du tic est du travail (sol.js, annoncerGisement), vide entre deux tics. Une partie où aucune
// tache n'est touchée se rejoue au bit près (tests/odeur-s2c3.test.mjs).

import { publier } from './monde.js';
import { tache } from './sol.js';
import { choisitSaPousse } from './pointes.js';
import { sousLampe } from './observateur.js';
import { viserFlocon, finirSurFlocon, TYPE_GISEMENT, TYPE_ETENDUE, TYPE_ROUTE, VERROUILLE } from './intention.js';

const lue = { cx: 0, cy: 0, rayon: 0, classe: 0 };

/** L'étape « odeurs », à chaque tic, après les morts : les épingles Explorer du joueur et la fin de ses Routes suivent les flocons révélés de ce tic. */
export function suivreOdeurs(monde) {
  const T = monde.travail, n = T.nSuivis[0];
  if (n === 0) return;
  T.nSuivis[0] = 0;
  const org = monde.organismes[1], liste = org.etat.intentions, J = org.etat.jetons;
  if (!choisitSaPousse(monde, org)) return;   // un lieu sans la donnée du sprint S1 garde l'Appel vers le sol : ses journaux se rejouent
  // (T2b-1b) l'épingle « d'abord » en premier : de deux ordres sur la même odeur, elle prend le flocon
  const dabord = org.epingleDabord[0];
  for (let r = 0; r < liste.length; r++) if (liste[r].n === dabord) suivre(monde, org, r, n);
  for (let r = 0; r < liste.length; r++) if (liste[r].n !== dabord) suivre(monde, org, r, n);
  for (let a = 0; a < J.length; a++) if (J[a].etat === VERROUILLE && J[a].x >= 0 && J[a].type === TYPE_ETENDUE) {
    const c = floconSuivi(monde, org, J[a].x, J[a].y, n);
    if (c >= 0) { J[a].x = c % monde.L; J[a].y = (c / monde.L) | 0; J[a].type = TYPE_GISEMENT; annoncer(monde, 0, c); }
  }
}

/** L'épingle de rang r suit, si elle le peut, un des `n` flocons révélés du tic : une épingle Explorer, ou la fin d'une Route. */
function suivre(monde, org, r, n) {
  const t = org.etat.intentions[r];
  if (t.type === TYPE_ETENDUE) {
    const c = floconSuivi(monde, org, t.x, t.y, n);
    if (c >= 0) { viserFlocon(monde, org, r, c); annoncer(monde, t.n, c); }
  } else if (t.type === TYPE_ROUTE) {
    const c = floconSuivi(monde, org, t.jalons[t.jalons.length - 2], t.jalons[t.jalons.length - 1], n);
    if (c >= 0 && finirSurFlocon(monde, org, r, c)) annoncer(monde, t.n, c);
  }
}

function annoncer(monde, epingle, c) { publier(monde, 'odeurSuivie', { org: 1, epingle, gisement: monde.gisement[c], x: c % monde.L, y: (c / monde.L) | 0 }); }

/** La cellule à viser depuis (x, y), hors d'une lampe, parmi les `n` flocons révélés du tic dont la tache couvre (x, y) ; −1 : aucune. */
function floconSuivi(monde, org, x, y, n) {
  const { L, N, gisement } = monde, S = monde.travail.suivis, sansTache = monde.etatJ2.sansTache;
  let mieux = -1, d2 = Infinity;
  for (let a = 0; a < n; a++) {
    const g = S[a];
    if (sansTache[g] === 1 || dejaVise(monde, org, g)) continue;
    tache(monde, g, lue);
    if ((x - lue.cx) * (x - lue.cx) + (y - lue.cy) * (y - lue.cy) > lue.rayon * lue.rayon) continue;
    const f = monde.etat.gisements[g], y0 = Math.max(0, f.y - f.rayon), y1 = Math.min(monde.H - 1, f.y + f.rayon);
    for (let i = y0 * L; i < N && i < (y1 + 1) * L; i++) {
      if (gisement[i] !== g || sousLampe(monde, i)) continue;
      const dx = i % L - x, dy = ((i / L) | 0) - y, d = dx * dx + dy * dy;
      if (d < d2) { d2 = d; mieux = i; }
    }
  }
  return mieux;
}

/** Une épingle Prendre du joueur, la fin d'une de ses Routes, ou une cible en attente, vise-t-elle déjà le gisement g ? */
function dejaVise(monde, org, g) {
  const { L, gisement } = monde, liste = org.etat.intentions, J = org.etat.jetons;
  for (let r = 0; r < liste.length; r++) {
    const t = liste[r], fin = t.type === TYPE_ROUTE ? t.jalons.length - 2 : -1;
    if (t.type === TYPE_GISEMENT ? gisement[t.y * L + t.x] === g : fin >= 0 && gisement[t.jalons[fin + 1] * L + t.jalons[fin]] === g) return true;
  }
  for (let a = 0; a < J.length; a++) if (J[a].x >= 0 && J[a].type === TYPE_GISEMENT && gisement[J[a].y * L + J[a].x] === g) return true;
  return false;
}
