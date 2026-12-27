// PLASMODE v2 — deux fins que l'écran disait mal, ou taisait (décision 203 d du J3, cahier § 0.85, 203-4). Une annonce d'Azur qui n'a pas eu lieu disait toujours « parée » : sur 200
// parties, 106 annonces tombées, 3 par un ordre du joueur (tools/sondes/parees-203.mjs). Une Morsure du joueur qui a tué sa cible disparaissait sans un mot (défaut 8 du joueur neuf).
// Tout vient de la trame ; ce module retient ce qui dure plus d'une trame, ressenti.js le lit et le pose à la place de l'annonce ou de l'épingle.
import { estReste } from './vue-ecran.js';
import { seTranche } from './parer.js';
import {
  JOUEUR, PROPRIO_MUR, EVENEMENTS, EV_TYPE, EV_A1, EV_A2, EV_LARGEUR, EV_LIGNES, CJ_COUPES, EP_NUMERO, EP_X, EP_Y, EP_TYPE, EP_LARGEUR, EP_LIGNES, TYPE_MORSURE, CO_X, CO_Y, CO_LARGEUR, CO_LIGNES, IA_ORG, IA_GENRE, IA_X, IA_Y, IA_CIBLE, IA_T_EFFET, IA_LARGEUR, IA_LIGNES,
} from './lecteur-trame.js';

/** La règle : un bout de coupe porte à deux cellules d'une rivale, ou dans son territoire (rivales/rivale.js, acceptable). */
const PORTEE = 2;
/** Une coupe va de l'endroit annoncé à un autre bout que la trame ne porte pas, à 5,42 cellules au plus (rivales/rivale.js, pontsVus) ; un cœur du joueur à 1,5 cellule d'elle l'arrête. */
const BOUT = 5.5, BUTOIR = 7;
/** Le territoire suit la coupe une trame plus tard : au-delà, ce n'est plus elle qui a éloigné Azur. */
const SUITE_COUPE = 2;
/** (Décision 215 d) Tranché, un bras grise au pas de corps d'après (tic ≡ 9 mod 10) : dix tics, et la trame qui suit. */
const SUITE_GRISE = 12;
/** L'étape des contacts, où une cellule cède (tic ≡ 1 mod 10) ; la fin d'un pouls, où une Morsure sans cible rend son Appel (tic ≡ 59 mod 60). */
const PAS_CONTACT = 10, POULS = 60;
/** Deux Morsures qui finissent au même pouls, à trois cellules au plus, ont une seule phrase : la même deux fois au même endroit ne dit rien de plus. */
const ENSEMBLE = 3;

/** Autour de la cellule i, à deux cellules au plus : 1, une cellule de `org` y est, ou ce sol est à elle ; 0, rien d'elle ; −1, le joueur n'en voit pas tout. */
function portee(vue, org, i) {
  const { W, H, proprio, revele, territoire } = vue, x = i % W, y = (i - x) / W; let cachee = false;
  if (territoire !== undefined && territoire[i] === org) return 1;
  for (let v = Math.max(0, y - PORTEE); v <= Math.min(H - 1, y + PORTEE); v++) for (let u = Math.max(0, x - PORTEE); u <= Math.min(W - 1, x + PORTEE); u++) {
    const j = v * W + u;
    if ((u - x) * (u - x) + (v - y) * (v - y) > PORTEE * PORTEE) continue;
    if (proprio[j] === org) return 1;
    if (revele[j] !== 1 && proprio[j] !== PROPRIO_MUR) cachee = true;
  }
  return cachee ? -1 : 0;
}

/** Un cœur du joueur a pu arrêter cette coupe : il est à portée, et elle peut encore tenir l'autre bout. La règle la dit tombée aussi : l'écran ne sait plus pourquoi. */
function butee(vue, org, i) {
  const { W, H, proprio, revele, territoire, coeurs } = vue, x = i % W, y = (i - x) / W; let pres = false;
  for (let b = 0; b < CO_LIGNES * CO_LARGEUR; b += CO_LARGEUR) if (coeurs[b + CO_X] >= 0 && (coeurs[b + CO_X] - x) ** 2 + (coeurs[b + CO_Y] - y) ** 2 <= BUTOIR * BUTOIR) pres = true;
  if (!pres) return false;
  const r = BOUT + PORTEE, R = Math.ceil(r);
  for (let v = Math.max(0, y - R); v <= Math.min(H - 1, y + R); v++) for (let u = Math.max(0, x - R); u <= Math.min(W - 1, x + R); u++) {
    const j = v * W + u, d = (u - x) * (u - x) + (v - y) * (v - y);
    if (d <= r * r && (proprio[j] === org || (revele[j] !== 1 && proprio[j] !== PROPRIO_MUR)) || d <= BOUT * BOUT && territoire !== undefined && territoire[j] === org) return true;
  }
  return false;
}

/**
 * Le suivi d'une partie. `trame(vue)` d'abord, à chaque trame neuve ; puis `tombee(vue, org, genre, i)`, pourquoi l'annonce de la cellule i est tombée : 'paree' (la Lame du joueur a tué,
 * pendant l'annonce, les dernières cellules d'elle à portée ; d'une coupe que porte la cellule i, décision 215 d : elle l'a tuée, ou coupée de son cœur), 'perdue' (cette cellule est morte ou coupée de son cœur sans elle), 'loin' (elle n'y est plus, sans lui), '' (l'écran ne le voit pas, ou un cœur du joueur a pu l'arrêter) ; et `finies`, les Morsures du joueur dont la cible n'est plus
 * là et dont l'épingle vient de partir : `{ x, y, prise, n }`, `prise` : elle a cédé au pas de contact, une cellule du joueur contre elle ; `n` : combien,
 * au même endroit.
 */
export function creerIssues() {
  const annonces = [], morsures = new Map(), finies = [];
  let tic = -1, coupes = -1;   // coupes : les coupes du joueur sur elle, au champ 54 (les événements de la trame sont ceux du joueur : une coupe chez elle n'y est pas)

  function usee(vue, numero) {
    const E = vue.evenements;
    for (let b = 0; b < EV_LIGNES * EV_LARGEUR; b += EV_LARGEUR) if (E[b + EV_TYPE] === EVENEMENTS.morsureUsee && E[b + EV_A1] === numero && E[b + EV_A2] === JOUEUR) return true;
    return false;
  }
  function contre(vue, i) {
    const { W, N, proprio } = vue;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const j = i + dy * W + dx; if (j >= 0 && j < N && proprio[j] === JOUEUR) return true; }
    return false;
  }

  function suivreAnnonces(vue) {
    const T = vue.intentionsAutres, n = vue.coups !== undefined ? vue.coups[CJ_COUPES] : -1, coupee = coupes >= 0 && n > coupes;
    coupes = n; if (T === undefined) return;
    for (let k = annonces.length - 1; k >= 0; k--) if (annonces[k].fin < vue.tic - 1) annonces.splice(k, 1);
    for (let b = 0; b < IA_LIGNES * IA_LARGEUR; b += IA_LARGEUR) {
      const org = T[b + IA_ORG], i = T[b + IA_Y] * vue.W + T[b + IA_X], genre = T[b + IA_GENRE], fin = T[b + IA_T_EFFET];
      if (org > JOUEUR && T[b + IA_X] >= 0 && !annonces.some(a => a.org === org && a.i === i && a.genre === genre && a.fin === fin)) annonces.push({ org, i, genre, fin, pres: portee(vue, org, i), coupe: -Infinity, paree: false, tranche: seTranche(genre, T[b + IA_CIBLE]), grise: estReste(vue, i) });
    }
    for (const a of annonces) {
      const p = portee(vue, a.org, a.i);
      if (coupee) a.coupe = vue.tic;
      if (p !== 0) a.paree = false; else if (a.pres === 1 && vue.tic - a.coupe < SUITE_COUPE) a.paree = true;
      a.pres = p;
    }
  }
  function suivreMorsures(vue) {
    const E = vue.epingles, ici = new Set();
    for (let b = 0; b < EP_LIGNES * EP_LARGEUR; b += EP_LARGEUR) {
      if (!(E[b + EP_NUMERO] >= 0) || E[b + EP_TYPE] !== TYPE_MORSURE) continue;
      const n = E[b + EP_NUMERO], i = E[b + EP_Y] * vue.W + E[b + EP_X]; ici.add(n);
      if (!morsures.has(n) && vue.proprio[i] > JOUEUR && vue.proprio[i] !== PROPRIO_MUR) morsures.set(n, { i, cible: vue.proprio[i], la: true, contre: false, prise: false });
    }
    for (const [n, s] of morsures) {
      const la = vue.proprio[s.i] === s.cible || vue.revele[s.i] !== 1;
      if (s.la && !la) s.prise = s.contre && vue.tic % PAS_CONTACT === 1; else if (la) s.prise = false;
      s.la = la; s.contre = contre(vue, s.i);
      if (ici.has(n)) continue;
      morsures.delete(n);
      if (la || vue.tic % POULS !== POULS - 1 || usee(vue, n)) continue;
      const x = s.i % vue.W, y = (s.i - x) / vue.W, avec = finies.find(o => o.prise === s.prise && (o.x - x) * (o.x - x) + (o.y - y) * (o.y - y) <= ENSEMBLE * ENSEMBLE);
      if (avec !== undefined) avec.n++; else finies.push({ x, y, prise: s.prise, n: 1 });
    }
  }

  return {
    trame(vue) {
      if (vue.tic < tic) { annonces.length = 0; morsures.clear(); coupes = -1; }
      tic = vue.tic; finies.length = 0; suivreAnnonces(vue); suivreMorsures(vue);
    },
    tombee(vue, org, genre, i) {
      const a = annonces.find(a => a.org === org && a.i === i && a.genre === genre);
      // (215 d) la cellule qui portait la coupe : morte, ou devenue un reste ; vivante et reliée, ou grise dès l'annonce, c'est la règle qui a refusé la coupe à son échéance
      if (a !== undefined && a.tranche) { const morte = vue.proprio[i] !== org; if (morte || (estReste(vue, i) && !a.grise)) return vue.tic - a.coupe < (morte ? SUITE_COUPE : SUITE_GRISE) ? 'paree' : 'perdue'; }
      return butee(vue, org, i) ? '' : a !== undefined && a.paree ? 'paree' : portee(vue, org, i) === 0 ? 'loin' : '';
    },
    finies,
  };
}
