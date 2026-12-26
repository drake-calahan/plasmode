// PLASMODE v2 — viser son cœur, c'est viser son cœur (décision 212 a du cahier du J3, lot T2b-7).
// Un Appel ou une Morsure du joueur posé sur le cœur d'une rivale vise ce cœur, pas la case où il était : tant que le joueur le voit, l'épingle marche avec lui, et le passage de
// l'Appel se retend (passage.js). Avant, le cœur faisait trois pas pendant que le bras venait, et l'ordre finissait là où il n'était plus.
// - Vu : sa cellule est révélée au joueur (sol.js, revele), la règle même de la trame quand elle montre un cœur (champs 45 et 51).
// - Hors de vue, l'épingle reste à la dernière case vue et `coeurHorsDeVue` le dit, une fois. Rien de ce que fait un cœur caché ne la bouge ni ne se lit : s'il meurt caché, la ligne
//   garde « perdu », sans le dire. Il revient en vue : l'épingle repart avec lui.
// - Son cœur mort, ou fondu dans un autre, sous les yeux du joueur : l'épingle devient un ordre ordinaire, à la case où elle est.
// - Un Appel posé à côté du cœur ne suit rien ; ni Prendre ni Tenir demandés par leur nom (le flocon qui est sous le cœur), ni la Route, ni Relier.
// - Le joueur seul, dans un lieu où un Appel va droit (`appelDroit`). Un ordre d'une rivale garde sa règle : la case.
// L'état : `org.etatJ2.visees`, une ligne par ordre qui vise un cœur, { epingle : son numéro (0 : la cible d'un jeton verrouillé), jeton : ce jeton (−1 : aucun), org, coeur : le
// cœur visé, son rang dans coeurs[] (−1 : mort, caché), perdu : 1 hors de vue }. Libre : org 0.
import { publier } from './monde.js';
import { VOLETS } from './traiter.js';
import { appelDroit } from './passage.js';
import { rangEpingle, placerEpingle, VERROUILLE } from './intention.js';

/** Le rang du cœur d'une rivale posé sur la cellule i et vu de `org`, si un ordre de `org` posé là le suit ; −1 sinon. */
export function coeurVise(monde, org, i) {
  const q = monde.proprio[i];
  if (VOLETS.suit === 0 || org.id !== 1 || q <= 1 || org.revele[i] !== 1 || !appelDroit(monde)) return -1;
  const cs = monde.organismes[q].etat.coeurs;
  for (let h = 0; h < cs.length; h++) if (cs[h].cellule === i) return h;
  return -1;
}
/** L'ordre posé (`epingle`), ou qui attend la fin du verrou du jeton `jeton`, vise le cœur de rang `h` de l'organisme q. */
export function noterVisee(org, epingle, jeton, q, h) {
  const V = org.etatJ2.visees;
  for (let a = 0; a < V.length; a++) {
    const v = V[a];
    if (v.org !== 0 && (v.jeton >= 0 ? org.etat.jetons[v.jeton].etat === VERROUILLE && v.jeton !== jeton : rangEpingle(org, v.epingle) >= 0)) continue;
    v.epingle = epingle; v.jeton = jeton; v.org = q; v.coeur = h; v.perdu = 0;
    return;
  }
}
/** Le verrou du jeton `jeton` finit : sa cible est devenue l'épingle n. */
export function viseeDuJeton(org, jeton, n) {
  const V = org.etatJ2.visees;
  for (let a = 0; a < V.length; a++) if (V[a].org !== 0 && V[a].jeton === jeton) { V[a].jeton = -1; V[a].epingle = n; }
}
/** L'épingle n (ou, n à 0, la cible du jeton `jeton`) vise-t-elle un cœur ? */
export function viseUnCoeur(org, n, jeton) {
  const V = org.etatJ2.visees;
  for (let a = 0; a < V.length; a++) if (V[a].org !== 0 && (n > 0 ? V[a].epingle === n : V[a].jeton === jeton)) return true;
  return false;
}
/** Champ 50, OR_SUIT (trame.js) : l'épingle n suit-elle un cœur ? 1, oui ; 0, il est hors de vue ; −1, elle n'en vise aucun. */
export function suiviDe(org, n) {
  const V = org.etatJ2.visees;
  for (let a = 0; a < V.length; a++) if (V[a].org !== 0 && V[a].jeton < 0 && V[a].epingle === n) return 1 - V[a].perdu;
  return -1;
}
function liberer(v) { v.epingle = 0; v.jeton = -1; v.org = 0; v.coeur = -1; v.perdu = 0; }
/**
 * Le cœur de rang h de l'organisme id quitte coeurs[], sur la cellule c (coeur.js) : vu, l'ordre qui le visait redevient ordinaire ; caché, il est perdu, sans le dire. Les rangs suivent.
 * h au-delà des rangs : un essai, rien ne change. Sans branche, comme son appelant (tuerCoeur) : une branche jamais prise avant la première mort d'un cœur désoptimiserait le tic.
 */
export function coeurParti(monde, id, h, c) {
  const org = monde.organismes[1];
  if (org === undefined) return;
  const V = org.etatJ2.visees, vu = org.revele[c];
  for (let a = 0; a < V.length; a++) {
    const v = V[a], n = v.epingle, j = v.jeton, q = v.org, r = v.coeur, d = v.perdu, suit = (q === id) & (r >= h), libre = suit & (r === h) & (vu === 1);
    v.epingle = libre === 1 ? 0 : n; v.jeton = libre === 1 ? -1 : j; v.org = libre === 1 ? 0 : q; v.perdu = libre === 1 ? 0 : d;
    v.coeur = suit === 1 ? (r === h ? -1 : r - 1) : r;
  }
}

/** L'étape « viser », une fois par seconde, après les cœurs et avant les intentions : chaque ordre qui vise un cœur que le joueur voit va à lui. */
export function suivreCoeurs(monde) {
  const org = monde.organismes[1], O = monde.organismes, L = monde.L;
  if (org === undefined) return;
  const V = org.etatJ2.visees;
  for (let a = 0; a < V.length; a++) {
    const v = V[a];
    if (v.org === 0) continue;
    const r = v.jeton >= 0 ? -1 : rangEpingle(org, v.epingle), jeton = v.jeton >= 0 ? org.etat.jetons[v.jeton] : null;
    if (jeton === null ? r < 0 : jeton.etat !== VERROUILLE || jeton.x < 0) { liberer(v); continue; }
    const c = v.coeur < 0 ? -1 : O[v.org].etat.coeurs[v.coeur].cellule, cible = jeton === null ? org.etat.intentions[r] : jeton;
    if (c < 0 || org.revele[c] !== 1) {
      if (v.perdu === 0) { v.perdu = 1; publier(monde, 'coeurHorsDeVue', { org: 1, epingle: v.epingle, x: cible.x, y: cible.y }); }
      continue;
    }
    v.perdu = 0;
    if (c === cible.y * L + cible.x) continue;
    if (jeton === null) placerEpingle(monde, org, r, c); else { jeton.x = c % L; jeton.y = (c / L) | 0; }
  }
}
