// PLASMODE v2 — ce que la carte de fin du Dédale dit de ta partie (décision 245 b, lot T3-3). Quatre joueurs neufs sur quatre ont répondu « non » à « la carte de fin t'a-t-elle dit ce qui a compté ? » : elle
// disait que c'était gagné, et rien de l'allure de leur cœur, ni du temps qui restait. Lu dans la seule trame et dans ce que l'Objectif en dit déjà (reperes.js, allure.js) ; textes/fins.js l'écrit.
import { CO_X, CO_Y, GI_LARGEUR, GI_LIGNES, GI_RESTE, GI_TENU_RAYON, OA_FIN, TJ_ETAT, tenuDe } from './lecteur-trame.js';
import { ALLURES as A } from './allure.js';

const POULS = 60, POULS_MAX = 512;   // une partie du Dédale tient en 120 pouls
/** Une allure se compare à une autre sur une minute au moins de chaque côté ; elle a changé quand elle est au moins 1,7 fois l'autre ; ce qui l'a changée tombe à trois pouls près,
 * et ton bras, jusqu'à dix avant : arrivé, il mange encore un moment (allure.js, REVIENT ; mesuré, deux à six). */
const COTE = 10, FOIS = 1.7, PRES = 3 * POULS, REVIENT = 10 * POULS;
/** Ce que ton cœur aurait fait en courant : un pas toutes les deux secondes. */
const COURT = 1 / 20;
const LENTES = [A.bras, A.vide, A.revient, A.tenir], COUPE = [A.coupe, A.loin];

/** Un flocon au moins nourrit ton corps : tenu, et pas encore vide (champ 7). */
function nourri(G) { for (let g = 0; g < GI_LIGNES; g++) if (G[g * GI_LARGEUR + GI_RESTE] > 0 && tenuDe(G[g * GI_LARGEUR + GI_TENU_RAYON]) === 1) return true; return false; }

/**
 * Le suivi d'une partie : `trame(vue, sortie, forte)` à chaque image, dans l'ordre ; `sortie`, celle de creerSortie (ou null) ; `forte`, la Garde de ton cœur est Forte. `compte` :
 * `ordre`, le tic de ton premier ordre (− 1 : jamais) ; `sans`, `attend`, `coupe` et `lent`, les tics passés sans ordre, à attendre ton corps, coupé de lui, et à marcher lentement ; `pasLents`, les pas de ce
 * temps-là ; `parBras`, `parVide`, `parTenir`, ce qui le ralentissait ; `brasDe`, le tic où ton bras a tenu tout son chemin jusqu'à la sortie, la première fois, et `forteDe`, depuis quand sa Garde est Forte (− 1) ; `reste`, les pas jusqu'à la sortie ; `fin`, la fin datée ; `tic`, le dernier lu ; `coupeDe`, depuis quand il est coupé (− 1) ;
 * `faimDe`, depuis quand ton corps ne tient plus aucun flocon plein (− 1). Son cœur mort, la trame n'en dit plus rien : le compte garde ce qu'il savait juste avant.
 */
export function creerCompteDedale() {
  const pas = new Int32Array(POULS_MAX), etat = new Uint8Array(POULS_MAX), part = new Int32Array(A.tenirs + 1), c = {};
  let dernier = -1, x = -1, y = -1, pouls = -1;
  function vider() { Object.assign(c, { ordre: -1, sans: 0, attend: 0, coupe: 0, lent: 0, pasLents: 0, parBras: 0, parVide: 0, parTenir: 0, reste: -1, fin: -1, tic: -1, coupeDe: -1, forteDe: -1, brasDe: -1, faimDe: -1, total: 0 }); pas.fill(0); etat.fill(0); part.fill(0); dernier = -1; pouls = -1; }
  vider();
  return {
    compte: c, pas, etat,
    trame(vue, sortie, forte) {
      const tic = vue.tic; if (tic < dernier) vider();
      const C = vue.coeurs; if (C[CO_X] < 0) { c.tic = tic; dernier = tic; return; }
      const cx = C[CO_X], cy = C[CO_Y], d = dernier < 0 || x < 0 ? 0 : Math.max(Math.abs(cx - x), Math.abs(cy - y)), dt = dernier < 0 ? 0 : tic - dernier, marche = d <= 1 + Math.ceil(dt / 10);   // un pas par seconde au plus ; plus loin, il a changé de morceau, ou c'est un autre cœur
      const ordre = vue.trajets !== undefined && vue.trajets[TJ_ETAT] !== 0, dite = ordre && sortie !== null ? sortie.allure : A.rien, a = dite === A.tenirs ? A.tenir : dite,   // un ou plusieurs, la même cause
         p = Math.min(POULS_MAX - 1, Math.floor(Math.max(0, tic - 1) / POULS));
      dernier = tic; x = cx; y = cy; c.tic = tic; c.fin = vue.objectifActe[OA_FIN]; if (sortie !== null) c.reste = sortie.pas;
      if (p !== pouls) { part.fill(0); pouls = p; }
      if (d > 0 && marche) { pas[p] += d; c.total += d; }
      if (dt > 0) { part[a] += dt; for (let k = 0; k < part.length; k++) if (part[k] > part[etat[p]]) etat[p] = k; }
      if (ordre && c.ordre < 0) c.ordre = tic;
      if (!forte) c.forteDe = -1; else if (c.forteDe < 0) c.forteDe = tic;
      if (c.brasDe < 0 && ordre && sortie !== null && sortie.tenu === true) c.brasDe = tic;
      if (!COUPE.includes(a)) c.coupeDe = -1; else if (c.coupeDe < 0) c.coupeDe = tic;
      if (nourri(vue.gisements)) c.faimDe = -1; else if (c.faimDe < 0) c.faimDe = tic;
      if (sortie !== null && sortie.pas === 0) return;   // sorti
      if (!ordre) c.sans += dt; else if (a === A.attend) c.attend += dt; else if (COUPE.includes(a)) c.coupe += dt; else if (LENTES.includes(a)) { c.lent += dt; if (marche) c.pasLents += d; if (a === A.vide) c.parVide += dt; else if (a === A.tenir) c.parTenir += dt; else c.parBras += dt; }
    },
  };
}

/**
 * Les deux allures de ton cœur, de ton premier ordre à la fin : `{ avant, apres, a, par, quand, cause }`, en pas par pouls ; `a`, le tic où elle change ; `par`, 'garde' (tu as choisi [Garde Forte] à ce moment-là),
 * 'bras' (ton bras est arrivé à la sortie) ou '' ; `quand`, le tic de ce moment ; `cause`, ce qui le ralentissait avant (ALLURES). Une seule allure : `a` vaut − 1, et `avant` est la seule. null sans ordre.
 */
export function deuxAllures({ compte: c, pas, etat }) {
  if (c.ordre < 0 || c.total === 0) return null;
  const de = Math.floor(c.ordre / POULS), jusque = Math.max(de + 1, Math.floor(c.tic / POULS)), n = jusque - de; let S = 0; for (let k = 0; k < n; k++) S += pas[de + k];
  const seule = { avant: S / n, apres: S / n, a: -1, par: '', quand: -1, cause: A.rien }; let mieux = 0, j = -1, g = 0;
  for (let k = 1; k < n; k++) { g += pas[de + k - 1]; const v = g * g / k + (S - g) * (S - g) / (n - k); if (v > mieux && (S - g) / (n - k) >= FOIS * (g / k)) { mieux = v; j = k; } }
  if (j < COTE || n - j < COTE) return seule;
  g = 0; const vus = new Int32Array(A.tenirs + 1); for (let k = 0; k < j; k++) { g += pas[de + k]; vus[etat[de + k]]++; }
  let cause = A.rien, plus = 0; for (const k of [A.bras, A.vide, A.tenir, A.attend, A.coupe, A.loin]) if (vus[k] > plus) { plus = vus[k]; cause = k; }
  const a = (de + j) * POULS, garde = c.forteDe >= 0 ? Math.abs(c.forteDe - a) : Infinity, bras = c.brasDe >= 0 && a - c.brasDe <= REVIENT ? Math.max(0, c.brasDe - a) : Infinity, par = garde <= PRES && garde <= bras ? 'garde' : bras <= PRES ? 'bras' : '';
  return { avant: g / j, apres: (S - g) / (n - j), a, par, quand: par === 'garde' ? c.forteDe : par === 'bras' ? c.brasDe : a, cause };
}

/** Ce qui a manqué à un cœur qui n'est pas sorti à temps, le temps qui lui a coûté le plus de pas : 'jamais' (aucun ordre), 'tard' (ton premier ordre), 'sans' (arrivé, sans autre ordre), 'attend', 'coupe', 'bras', 'vide' ou 'tenir' (il marchait lentement). */
export function cequiManque(c) {
  if (c.ordre < 0) return 'jamais';
  const perdus = [[c.sans, c.sans * COURT], [c.attend, c.attend * COURT], [c.coupe, c.coupe * COURT], [c.lent, c.lent * COURT - c.pasLents]].map(q => q[1]), k = perdus.indexOf(Math.max(...perdus));
  return k === 0 ? (2 * c.ordre >= c.sans ? 'tard' : 'sans') : k === 1 ? 'attend' : k === 2 ? 'coupe' : c.parTenir > Math.max(c.parVide, c.parBras) ? 'tenir' : c.parVide > c.parBras ? 'vide' : 'bras';
}

/** Ce qui a tué ton premier cœur : 'coupe' (coupé de ton corps, et de ses flocons avec), 'faim' (ton corps ne tenait plus aucun flocon), depuis dix secondes au moins ; ou '' : pas su. Mesuré : 22 morts sur 22 sans flocon, depuis 2 min 50 d'ordinaire. */
export function cequiTue(c) {
  const dure = de => (de < 0 ? 0 : c.tic - de), coupe = dure(c.coupeDe), faim = dure(c.faimDe);
  return Math.max(coupe, faim) < DIT ? '' : coupe >= faim ? 'coupe' : 'faim';
}
const DIT = 100;
