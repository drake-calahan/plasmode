// PLASMODE v2 — presser le cœur d'Azur, à l'écran (décision 203 d du J3, cahier § 0.85, 203-3 ; champs 47, 51 et 58). Six pas sous une force plus grande que sa tenue, chaque pas
// sans elle en retirant un (décision 210-1), et son cœur est à ta merci (traiter.js, evaluerMercis). Le joueur neuf y était arrivé par hasard : son compte est monté à 4, puis il est parti sans un mot. L'étiquette du cœur d'Azur
// (lentilles.js) dit maintenant, à la place de son Humeur, une chose à la fois : la cause d'un compte qui redescend, tant qu'il descend, ou
// qui vient de retomber à zéro, trois secondes ; sinon le compte ; sinon, quand
// tes cellules le touchent sans le presser, ta force et sa tenue. Un anneau de six parts montre le compte. Tout vient de la trame ; un cœur que le joueur ne voit pas ne dit rien.
import { JOUEUR, EVENEMENTS, EV_TYPE, EV_A1, EV_LARGEUR, EV_LIGNES, VO_PRESSION, VO_PAS, VO_SIEGE, VO_REDESCEND, faimsDe, VI_X, VI_Y, VI_RESTE, VI_FAIM, PR_X, PR_Y, PR_CELLULES, PR_FORCE, PR_TENUE, PR_PRESSE } from './lecteur-trame.js';
import { tenueParCoeur } from './vue-ecran.js';
import { pasAvantMort } from './front.js';
import { coeurPresse, coeurAffame, coeurCompte, coeurAMerci, coeurTient, compteRetombe } from './textes/ressenti.js';

/** En tics : la cause d'un compte qui retombe se lit 3 s. */
export const DUREE_CHUTE = 30;
const SOUCHE_AZUR = 2, VX = [1, 0, -1, 0, 1, -1, -1, 1], VY = [0, 1, 0, -1, 1, 1, -1, -1];

/**
 * Le suivi d'une partie : `trame(vue)` à chaque trame lue ; `etat` : `{ x, y, texte, court, compte, pas, chute, faim }`, la cellule de son cœur (−1 : pas vu), l'étiquette ('' : rien à dire), la même pour la barre du téléphone (251 c, 3),
 * (260 d) `dans` : à combien de pas il est de ta merci, la plus proche des deux fins, les pas qui manquent à six ou ceux que sa cellule tient encore (traiter.js, seRend) ; 0 sans compte qui monte ;
 * (241 c) `sens` : 1, le compte monte, − 1, il redescend, 0, il attend un pas qui ne montera pas (il mange de nouveau) ; l'anneau (`pas` à 0 : pas d'anneau), si l'étiquette est la cause d'un compte qui vient de retomber, et s'il a faim (la carte propose alors de le presser : il se montre).
 */
export function creerPression() {
  const etat = { x: -1, y: -1, texte: '', court: '', compte: 0, pas: 0, chute: false, faim: false, sens: 0, dans: 0 }, ici = { etat: 0, tombe: 0, tenue: 0.5, pression: 0.5, ligne: -1 };
  // au dernier pas compté : son tic, son cœur, la cellule d'Azur pressée, les tiennes contre elle, et si c'était un siège ; tMange : le dernier tic où il avait de quoi manger
  const mes = new Int32Array(8);
  let tic = -1, compte = 0, coeur = -1, sienne = -1, nMes = 0, siege = false, faims = 0, tPas = -1, tCoupe = -1, tChute = -1, tMange = -1;
  // la chute en cours (`baisse` : elle dure encore) : la clé de sa cause ('' : rien ne la montre), ses deux nombres, et ce que l'étiquette en dit
  let baisse = false, cause = '', ca = 0, cb = 0, chute = '', bref = '';

  // la cellule d'Azur que les tiennes sont le plus près de faire céder, et les tiennes contre elle ; tombée au pas même qu'elle a fait compter, celle d'avant reste la bonne
  function viser(vue, compteDeja) {
    const W = vue.W, P = vue.proprio, x = vue.presse[PR_X], y = vue.presse[PR_Y];
    if (x < 0) { if (!compteDeja) { sienne = -1; nMes = 0; } return; }
    sienne = y * W + x; nMes = 0;
    for (let d = 0; d < 8; d++) { const i = sienne + VY[d] * W + VX[d]; if (P[i] === JOUEUR) mes[nMes++] = i; }
  }
  // pourquoi le compte vient de perdre un pas : la cause qui se voit, dans l'ordre de la règle, notée dans `cause` ; '' quand rien ne la montre
  function pourquoi(vue, h) {
    if (siege) return vue.vivres[VI_RESTE] > 0 ? noter('mange') : tMange > tPas ? noter('encore') : noter('');
    if (h !== coeur) return noter('bouge');
    let mortes = 0, coupees = 0;
    for (let k = 0; k < nMes; k++) if (vue.proprio[mes[k]] !== JOUEUR) mortes++; else if (!tenueParCoeur(vue, mes[k])) coupees++;
    if (mortes + coupees > 0 && tCoupe >= tPas) return noter('coupe');
    if (sienne >= 0 && vue.proprio[sienne] <= JOUEUR) return noter('cedee');
    if (mortes > 0) return noter('tombe', mortes);
    if (!forcer(vue.presse)) noter('');
  }
  function noter(c, x = 0, y = 0) { cause = c; ca = x; cb = y; }
  // tes cellules le touchent sans le presser : c'est leur force qui manque
  function forcer(M) { if (!(M[PR_CELLULES] > 0) || M[PR_PRESSE] === 1) return false; noter('force', M[PR_FORCE], M[PR_TENUE]); return true; }
  // le tic de la dernière coupe qui a pris de tes cellules
  function coupes(vue) {
    const E = vue.evenements;
    for (let b = 0; b < EV_LIGNES * EV_LARGEUR; b += EV_LARGEUR) if (E[b + EV_TYPE] === EVENEMENTS.coupe && E[b + EV_A1] === JOUEUR) tCoupe = vue.tic;
  }

  function trame(vue) {
    const V = vue.voies, M = vue.vivres, R = vue.presse, t = vue.tic;
    if (t < tic) { compte = 0; chute = ''; baisse = false; tCoupe = -1; tMange = -1; }
    tic = t; coupes(vue); etat.x = -1; etat.y = -1; etat.texte = ''; etat.court = ''; etat.compte = 0; etat.pas = 0; etat.chute = false; etat.faim = false; etat.sens = 0; etat.dans = 0;
    if (V === undefined || M === undefined || R === undefined || !(V[VO_PAS] > 0)) return;
    const n = V[VO_PRESSION] | 0, pas = V[VO_PAS] | 0, bas = (V[VO_SIEGE] & VO_REDESCEND) !== 0, h = M[VI_X] >= 0 ? M[VI_Y] * vue.W + M[VI_X] : -1;
    if (M[VI_RESTE] > 0) tMange = t;
    // (210-1) le premier pas perdu a sa cause ; pendant la même chute, elle reste, sauf si tes cellules le touchent de nouveau, trop faibles. Le compte remonte : plus rien à en
    // dire. Une chute que la page n'a pas vue commencer (`bas` au premier compte lu) n'a pas de cause
    if (n < compte && compte < pas) { if (!baisse) pourquoi(vue, h); else forcer(R); chute = cause === '' ? '' : compteRetombe(cause, SOUCHE_AZUR, ca, cb, n); bref = cause === '' ? '' : compteRetombe(cause, SOUCHE_AZUR, ca, cb, n, true); tChute = t; baisse = n > 0; }
    else if (n > compte) { if (baisse) chute = ''; baisse = bas; cause = ''; }
    if (n === 0 || n > compte) viser(vue, n > 0);
    // ce pas est de la faim si la règle l'a compté tel (faimsDe) : il a pu manger de nouveau au tic même. Sans cette donnée, ce qui lui reste (forme d'avant)
    const f = faimsDe(V[VO_SIEGE]);
    if (n > compte) { tPas = t; coeur = h; siege = f < 0 ? M[VI_RESTE] === 0 : f > (compte > 0 ? faims : 0); }
    compte = n; faims = f < 0 ? 0 : f;
    if (h < 0) { chute = ''; if (baisse) cause = ''; return; }
    const touche = R[PR_CELLULES] > 0;
    etat.x = M[VI_X] | 0; etat.y = M[VI_Y] | 0; etat.faim = M[VI_FAIM] === 1; etat.chute = n < pas && chute !== '' && t - tChute <= DUREE_CHUTE;
    etat.texte = n >= pas ? coeurAMerci(SOUCHE_AZUR) : etat.chute ? chute
      : n > 0 ? (bas ? coeurCompte : !siege ? coeurPresse : M[VI_RESTE] === 0 ? coeurAffame : coeurCompte)(SOUCHE_AZUR, n, pas) : touche && R[PR_PRESSE] !== 1 ? coeurTient(SOUCHE_AZUR, R[PR_FORCE], R[PR_TENUE]) : '';
    etat.court = etat.chute ? bref : etat.texte;
    if (etat.texte !== '') { etat.compte = n; etat.pas = pas; etat.sens = n === 0 ? 0 : bas ? -1 : siege && M[VI_RESTE] > 0 ? 0 : 1; if (etat.sens > 0 && n < pas) etat.dans = Math.min(pas - n, pasAvantMort(vue, h, ici)); }
  }
  return { trame, etat };
}
