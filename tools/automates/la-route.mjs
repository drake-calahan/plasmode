// PLASMODE v2 — « la route » (décision 230, jugement 2 ; lot T3-1) : le joueur du Dédale qui a compris la barre, et rien de plus. Il ne lit que ce que l'écran montre (la sortie d'observer.js) et joue
// par gestes (src/interface/automates/ecran.js) :
// - au premier tic, une Route de quatre jalons par le couloir le plus court (les murs se voient tous), le dernier à DEHORS cellules au-delà de la ligne ; il en pose une autre si elle n'est plus à
//   l'écran avant que le cœur soit sorti ;
// - au même tic, il envoie son cœur au dernier jalon. Il ne le renvoie que si l'écran ne montre plus d'ordre en cours ;
// - si l'écran a refusé ce premier envoi (aucun ordre ne s'est montré), il fait ce que l'ancien jeu permet : son cœur va à la cellule de son corps la plus proche de la sortie, et repart de là quand il
//   s'arrête. C'est le témoin de la même politique avant (a) à (c).
// - `regard` : il ne regarde son cœur qu'une fois toutes les `regard` secondes (6 : à chaque pouls ; les joueurs de T3-0 ont laissé le leur arrêté 132 et 204 s).
// - `garde` : la Garde qu'il choisit au Pouls dès que l'écran montre l'ordre de son cœur (REGLAGES.garde ; null, comme avant : il n'y touche pas, elle reste Moyenne) ;
//   `auBout` : il attend pour cela que son bras soit à la sortie.
// Ni Prendre, ni cran, ni forme : la pioche prend sa première carte. La sonde qui la joue : tools/sondes/route-t31.mjs.
import { JOUEUR, PROPRIO_MUR } from '../../src/interface/lecteur-trame.js';
import { JALONS_MAX, distancesVers, INATTEIGNABLE } from '../../src/interface/route.js';
import { ZONE } from '../../src/interface/automates/politique-dedale.js';

/** De combien de cellules le dernier jalon dépasse la ligne : le doigt tombe à deux cellules et demie près. */
export const DEHORS = 5;
/** Un pas de moins que cela ne vaut pas un ordre, au renvoi dans son corps. */
export const GAIN = 3;

/** Une partie : `decider(o, sortie)`, sa mémoire dedans. `decider.compte` : les Routes posées, les envois à la sortie et ceux dans le corps. */
export function creerLaRoute({ zone = ZONE, regard = 6, garde = null, auBout = false } = {}) {
  let vu = -Infinity, cible = null, distance = null, envoye = false, montre = false, refuse = false;
  const compte = { routes: 0, sortie: 0, corps: 0 };
  function lireMurs(C) {
    const vue = { W: C.W, H: C.H, N: C.W * C.H, proprio: C.proprio }, de = new Int32Array(vue.N), h = C.coeurs[0];
    distancesVers(vue, h.y * C.W + h.x, de);
    let c = -1;
    for (let i = 0; i < vue.N; i++) if (de[i] < INATTEIGNABLE && Math.hypot(i % C.W - zone.cx, (i - i % C.W) / C.W - zone.cy) > zone.rayon + DEHORS && (c < 0 || de[i] < de[c])) c = i;
    cible = c; distance = new Int32Array(vue.N); distancesVers(vue, c, distance);
  }
  // la cellule de son corps la plus proche de la sortie, par le sol
  function bout(C) { let b = -1; for (let i = 0; i < C.proprio.length; i++) if (C.proprio[i] === JOUEUR && (b < 0 || distance[i] < distance[b])) b = i; return b; }
  // quatre jalons à parts égales du chemin qui reste
  function jalonsDepuis(C, de) {
    const { W, H, proprio } = C, chemin = [de], mur = (x, y) => x < 0 || y < 0 || x >= W || y >= H || proprio[y * W + x] === PROPRIO_MUR;
    for (let i = de; distance[i] > 0;) {
      const x = i % W, y = (i - x) / W; let s = -1;
      for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) {
        if ((u === 0 && v === 0) || mur(x + u, y + v) || mur(x + u, y) || mur(x, y + v)) continue;
        const j = (y + v) * W + x + u; if (distance[j] + (u !== 0 && v !== 0 ? 7 : 5) === distance[i] && (s < 0 || j < s)) s = j;
      }
      if (s < 0) return null;
      chemin.push(s); i = s;
    }
    const jalons = [];
    for (let k = 1; k <= JALONS_MAX; k++) { const i = chemin[chemin.findIndex(c => distance[c] <= distance[de] * (1 - k / JALONS_MAX))]; jalons.push([i % W, (i - i % W) / W]); }
    return jalons;
  }
  function decider(o, sortie) {
    sortie.length = 0;
    if (o.pioche.etat === 1 || o.pioche.etat === 2) { sortie.push({ type: 'pioche', carte: 0 }); return 1; }
    const C = o.carte, h = C.coeurs[0];
    if (h === undefined) return 0;
    if (cible === null) lireMurs(C);
    const W = C.W, ici = h.y * W + h.x, b = bout(C);
    if (cible < 0 || b < 0) return 0;
    if (o.jetons.libres > 0 && !o.epingles.some(e => e.type === 'route') && distance[b] > 5 * DEHORS) {
      const jalons = jalonsDepuis(C, b);
      if (jalons !== null) { compte.routes++; sortie.push({ type: 'appeler', ordre: 'route', x: jalons[0][0], y: jalons[0][1], jalons }); }
    }
    if (garde !== null && (!auBout || distance[b] <= 5 * DEHORS) && o.coeur !== null && o.coeur.ordre > 0 && o.apercus.verrou <= o.tic && Math.abs(o.apercus.reglages.phiCoeur - garde) > 1e-3) sortie.push({ type: 'regler', parametre: 'garde', valeur: garde });
    if (o.tic - vu < 10 * regard - 1) return sortie.length;
    vu = o.tic;
    if (o.coeur !== null && o.coeur.ordre > 0) { montre = true; return sortie.length; }
    if (envoye && !montre) refuse = true;
    const c = refuse ? b : cible;
    if (refuse ? !(distance[c] <= distance[ici] - 5 * GAIN) : ici === c) return sortie.length;
    envoye = true; compte[refuse ? 'corps' : 'sortie']++;
    sortie.push({ type: 'deplacerCoeur', coeur: 0, x: c % W, y: (c - c % W) / W });
    return sortie.length;
  }
  decider.compte = compte;
  return decider;
}
