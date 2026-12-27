// PLASMODE v2 — la part détachée et son second cœur, à l'écran (décision 203 d du J3, cahier § 0.85, 203-1 ; champ 58). Une part d'un corps coupée de son cœur reçoit le sien
// dix-huit secondes plus tard, si elle a un flocon sous elle et quinze cellules au moins (src/logique/coeur.js). Le joueur neuf l'avait vu après coup : son bras coupé revivait sans
// un mot. Une part promise est ici une seule chose : une marque, son compte à rebours, et trois fins : recousue, second cœur (`ne`), perdue. Un seul mot à la fois sur la carte
// pour celles des rivales, et seulement pour celles que le joueur a tranchées ; celles que le contact a usées n'ont que la marque. Les siennes ont le leur.
// Tout vient de la trame, qui tait ce que le joueur ne voit pas ; ce module retient ce qui dure plus d'une trame. ressenti.js le lit et le pose.
import {
  JOUEUR, EVENEMENTS, EV_TYPE, EV_A1, EV_A2, EV_A3, EV_LARGEUR, EV_LIGNES, CO_X, CO_Y, CO_REPU, REPU_PROVISOIRE, CO_LARGEUR, CO_LIGNES, COMMANDES, RAISONS,
  VI_X, VI_Y, SC_ORG, SC_ETAT, SC_X, SC_Y, SC_TIC, SC_CELLULES, SC_ENTIERE, SC_COUPEE, SC_LARGEUR, SC_LIGNES, ETATS_SECOND,
} from './lecteur-trame.js';
import { estReste, tenueParCoeur, partTouchee } from './vue-ecran.js';
import { secondDans, secondDansCourt, SECOND_TOUCHE, secondVivant, secondVivantCourt, secondSansFlocon, secondTropPetit, SECOND_RECOUSU } from './textes/ressenti.js';

/** En tics : la fin d'une part se dessine 3 s ; la phrase d'une fin se lit 6 s ; le nom d'un second cœur du joueur, 18 s, autant que son compte à rebours. */
export const DUREE_FIN = 30, DUREE_DITE = 60, DUREE_NOMME = 180;
/** Le délai de la règle (coeur.js, DELAI_SECOND) : le cercle est plein à la coupure, vide à la naissance. */
const DELAI = 180;
/** (Décision 210-3) Touchée au dernier pas de contact (tic ≡ 1), une part d'une rivale a de nouveau toute son attente : le tic promis est à 169 tics au moins de la trame ; non touchée, à 168 au plus. */
export const attenteEntiere = (vue, promis) => promis - vue.tic >= DELAI - 11;
/** La place où un cœur naîtrait suit les plus grosses veines : d'une trame à l'autre, la même part est à 12 cellules au plus. */
const PROCHE2 = 144;

/**
 * Le suivi d'une partie. `trame(vue)`, à chaque trame lue ; puis `parts`, les marques ({ org, mien, x, y, secondes, part : 0 à 1, fin : '' | 'recousue' | 'ne' | 'perdue' }), `nes`,
 * les cœurs vus nés des parts des rivales ({ org, x, y, compte }, `compte` : leur vrai cœur mort, celui-là compte pour la merci), sauf celui que le champ 51 montre déjà, `butes`, les cœurs qui ont arrêté une coupe ({ x, y }) ; `dit(souche)`, le mot des rivales, `ditMien()`, celui du joueur :
 * `{ x, y, texte, court }` ou null ; (T2b-4) `finies`, les parts qui finissent à cette trame, pour le carnet. La feuille d'une part promise : feuille-azur.js.
 */
export function creerSeconds() {
  const suivies = [], parts = [], nes = [], butes = [];
  const pris = new Uint8Array(SC_LIGNES);
  let tic = -1, tous = [], avant = [], numero = 0;   // tous les cœurs nés de cette trame, et de celle d'avant ; numero : celui de la dernière part suivie (T2b-4, 206 f : elle garde son signe)
  const finies = [];   // celles qui finissent à cette trame

  // la ligne de `T` qui montre encore la part `p` : le même tic promis, sinon la plus proche ; −1 sans aucune
  function ligneDe(T, p) {
    let mieux = -1, dMin = Infinity;
    for (let r = 0; r < SC_LIGNES; r++) {
      const b = r * SC_LARGEUR;
      if (pris[r] === 1 || T[b + SC_ORG] !== p.org || T[b + SC_ETAT] !== ETATS_SECOND.attend) continue;
      const d = (T[b + SC_X] - p.x) ** 2 + (T[b + SC_Y] - p.y) ** 2 + (T[b + SC_TIC] === p.tic ? 0 : PROCHE2);
      if (d < dMin && d <= 2 * PROCHE2) { dMin = d; mieux = r; }
    }
    return mieux;
  }
  // une ligne de la part `p` dans un autre état que l'attente : la promesse est tombée (plus de flocon, ou quatre cœurs), et la part est là
  function tombee(T, p) {
    for (let r = 0; r < SC_LIGNES; r++) {
      const b = r * SC_LARGEUR, e = T[b + SC_ETAT];
      if (T[b + SC_ORG] === p.org && (e === ETATS_SECOND.sansFlocon || e === ETATS_SECOND.plein) && (T[b + SC_X] - p.x) ** 2 + (T[b + SC_Y] - p.y) ** 2 <= PROCHE2) { p.x = T[b + SC_X]; p.y = T[b + SC_Y]; return e; }
    }
    return 0;
  }
  // un second cœur né à cette trame, près de la part `p`
  function neuf(vue, p) {
    if (p.org !== JOUEUR) return tous.find(h => h.org === p.org && (h.x - p.x) ** 2 + (h.y - p.y) ** 2 <= PROCHE2 && !avant.some(q => q.org === h.org && q.x === h.x && q.y === h.y)) ?? null;
    const C = vue.coeurs;
    for (let b = 0; b < CO_LIGNES * CO_LARGEUR; b += CO_LARGEUR) if (C[b + CO_X] >= 0 && (C[b + CO_REPU] & REPU_PROVISOIRE) !== 0 && (C[b + CO_X] - p.x) ** 2 + (C[b + CO_Y] - p.y) ** 2 <= PROCHE2) return { x: C[b + CO_X], y: C[b + CO_Y] };
    return null;
  }
  // la fin de la part `p`, que la trame n'attend plus ; faux : le joueur ne la voit plus, rien n'est dit
  function finir(vue, p) {
    const i = p.y * vue.W + p.x, h = vue.tic + 10 >= p.tic ? neuf(vue, p) : null, e = h === null ? tombee(vue.seconds, p) : 0;
    p.t1 = vue.tic; p.cause = '';
    if (h !== null) { p.fin = 'ne'; p.x = h.x; p.y = h.y; return true; }
    if (e !== 0) { p.fin = 'perdue'; p.cause = e === ETATS_SECOND.sansFlocon ? 'flocon' : ''; return true; }
    if (p.org !== JOUEUR && vue.revele[i] !== 1) return false;
    const vive = vue.proprio[i] === p.org && (p.org === JOUEUR ? tenueParCoeur(vue, i) : !estReste(vue, i));
    // au tic promis, la règle fait naître son cœur : ce qui en est vu reprend vie, et le joueur ne le voit pas battre
    p.cache = vive && p.org !== JOUEUR && vue.tic >= p.tic; p.fin = p.cache ? 'ne' : vive ? 'recousue' : 'perdue'; if (!vive) p.cause = 'petite';
    return true;
  }

  // une coupe arrêtée par un cœur (événement refus, raison 3) : lequel, s'il est vu
  function arretees(vue) {
    const E = vue.evenements;
    for (let b = 0; b < EV_LIGNES * EV_LARGEUR; b += EV_LARGEUR) {
      const i = E[b + EV_A3];
      if (E[b + EV_TYPE] === EVENEMENTS.refus && E[b + EV_A1] === COMMANDES.couper && E[b + EV_A2] === RAISONS.coeur && i > 0 && i < vue.N && vue.revele[i] === 1) butes.push({ x: i % vue.W, y: (i - i % vue.W) / vue.W, t0: vue.tic });
    }
  }

  function trame(vue) {
    const T = vue.seconds, t = vue.tic;
    if (t < tic) { suivies.length = 0; butes.length = 0; tous.length = 0; }
    const neuve = t !== tic; tic = t;
    parts.length = 0; finies.length = 0;
    if (T === undefined) return;
    if (neuve) arretees(vue);
    while (butes.length > 0 && t - butes[0].t0 > DUREE_FIN) butes.shift();
    avant = tous; tous = []; nes.length = 0; pris.fill(0);
    for (let r = 0; r < SC_LIGNES; r++) { const b = r * SC_LARGEUR; if (T[b + SC_ORG] !== 0 && T[b + SC_ETAT] >= ETATS_SECOND.ne) tous.push({ org: T[b + SC_ORG], x: T[b + SC_X], y: T[b + SC_Y], compte: T[b + SC_ETAT] === ETATS_SECOND.compte }); }
    for (const h of tous) if (!h.compte || vue.vivres === undefined || h.x !== vue.vivres[VI_X] || h.y !== vue.vivres[VI_Y]) nes.push(h);
    for (let k = suivies.length - 1; k >= 0; k--) {
      const p = suivies[k];
      if (p.fin === '') {
        const r = ligneDe(T, p);
        if (r >= 0) { pris[r] = 1; const b = r * SC_LARGEUR; p.x = T[b + SC_X]; p.y = T[b + SC_Y]; p.tic = T[b + SC_TIC]; p.n = T[b + SC_ENTIERE] === 1 ? T[b + SC_CELLULES] : 0; }
        else if (!finir(vue, p)) suivies.splice(k, 1); else if (p.fin !== 'ne' || !tous.some(h => h.compte && h.org === p.org)) finies.push(p);   // son vrai cœur mort, celui-ci n'est plus un second
      }
      if (p.fin !== '' && t - p.t1 > DUREE_DITE) suivies.splice(k, 1);
    }
    for (let r = 0; r < SC_LIGNES; r++) {
      const b = r * SC_LARGEUR, org = T[b + SC_ORG];
      if (org === 0 || pris[r] === 1 || T[b + SC_ETAT] !== ETATS_SECOND.attend) continue;
      // la promesse revient (un flocon de nouveau sous elle) : c'est la même part, tranchée ou non comme avant ; (210-3) touchée entre-temps, son attente a recommencé
      const a = suivies.findIndex(p => p.fin === 'perdue' && p.org === org && (p.tic === T[b + SC_TIC] || (T[b + SC_TIC] > p.tic && (T[b + SC_X] - p.x) ** 2 + (T[b + SC_Y] - p.y) ** 2 <= PROCHE2))), vieille = a >= 0 ? suivies.splice(a, 1)[0] : null;
      suivies.push({ numero: vieille !== null ? vieille.numero : ++numero, org, mien: org === JOUEUR, x: T[b + SC_X], y: T[b + SC_Y], tic: T[b + SC_TIC], n: T[b + SC_ENTIERE] === 1 ? T[b + SC_CELLULES] : 0, coupee: vieille !== null ? vieille.coupee : T[b + SC_COUPEE] === 1, fin: '', cause: '', cache: false, touche: false, t1: -1, secondes: 0, part: 0 });
    }
    for (const p of suivies) {
      // (210-3) l'attente recommence tant que tu la touches : le mot reste, même si une cellule tombe entre deux pas ; (215 b) la tienne, jamais grise, garde son heure
      p.touche = p.fin === '' && attenteEntiere(vue, p.tic) && (p.touche || partTouchee(vue, p.org, p.x, p.y));
      p.secondes = p.fin === '' ? Math.max(0, Math.ceil((p.tic - t) / 10)) : 0; p.part = p.fin === '' ? Math.max(0, Math.min(1, (p.tic - t) / DELAI)) : 0;
      if (p.cache && neuf(vue, p) !== null) p.cache = false;
      if (p.fin === '' || ((p.fin !== 'ne' || p.cache) && t - p.t1 <= DUREE_FIN)) parts.push(p);   // né et vu, son cœur a sa propre marque
    }
  }

  // le mot d'une part, ou null : le compte qui court, ou la fin qui se dit
  function motDe(p, souche) {
    if (p.touche) return { x: p.x, y: p.y, texte: SECOND_TOUCHE, court: null };
    if (p.fin === '') return { x: p.x, y: p.y, texte: secondDans(souche, p.secondes, souche === 0 ? 0 : p.n), court: secondDansCourt(souche, p.secondes) };
    if (p.fin === 'ne') return souche === 0 || tous.some(h => h.compte && h.org === p.org) ? null : { x: p.x, y: p.y, texte: secondVivant(souche), court: secondVivantCourt(souche) };
    if (p.fin === 'recousue') return souche === 0 && tic - p.t1 <= DUREE_FIN ? { x: p.x, y: p.y, texte: SECOND_RECOUSU, court: null } : null;
    return p.cause === 'flocon' ? { x: p.x, y: p.y, texte: secondSansFlocon(souche), court: null } : p.cause === 'petite' ? { x: p.x, y: p.y, texte: secondTropPetit(souche), court: null } : null;
  }
  // le premier mot à dire : la naissance, puis le compte le plus court, puis une autre fin, la dernière d'abord
  function choisir(mien, soucheDe) {
    let mieux = null, rang = Infinity, m = null;
    for (const p of suivies) {
      if (p.mien !== mien || (!mien && !p.coupee)) continue;
      const q = p.fin === 'ne' ? 0 : p.fin === '' ? 1 + p.secondes : 1000 + tic - p.t1;
      if (q >= rang) continue;
      m = motDe(p, mien ? 0 : soucheDe(p.org));
      if (m !== null) { rang = q; mieux = m; }
    }
    return mieux;
  }

  return { trame, parts, nes, butes, finies, dit: soucheDe => choisir(false, soucheDe), ditMien: () => choisir(true, null) };
}
