// PLASMODE v2 — l'allure de ton premier cœur en route vers la sortie, et sa cause (décisions 242 et 243, lot T3-1). Trois joueurs neufs ont gagné le dédale sans que l'écran leur ait dit que leur cœur était
// trop lent, ni pourquoi : tant que ton bras pousse, il boit le sucre ; quand il est arrivé, ton cœur court. L'Objectif et la feuille du cœur le disent, d'après ce que l'écran montre : les pas de ton cœur,
// ton Trésor, tes Appels, tes Routes et tes Tenir, et ce que [Garde Forte] lui donnerait. Rien n'est alloué par image.
// (Décision 254 c, lot T3-5) L'heure de sortie ne s'écrit plus : au rythme de ses derniers pas, elle était juste à 30 % près moins d'une fois sur deux (47 sur cent), et la meilleure formule des automates (90 sur cent) se trompait 13 fois sur
// 19 dans la partie d'un joueur neuf (docs/v2/s1/lot-t3-5.md, § 3). Forme d'avant : « Sorti dans 6 min 10 », pour 68 secondes ; il a cru perdre.
import { CO_X, CO_Y, CO_TRESOR, TJ_ETAT, TJ_AU_DELA, TB_APERCU_GARDE, TB_PHI_COEUR, EP_LIGNES, EP_LARGEUR, EP_NUMERO, EP_TYPE, EP_T0, OR_ORDRE, OR_SERVIE, OR_LARGEUR, TYPES_EPINGLE, VIDE } from './lecteur-trame.js';
import { coeurAttendCorps, coeurCoupe } from './vue-ecran.js';
import { RANGEES } from './rangees.js';

/** Ce que dit l'Objectif, dans l'ordre de ALLURES_DITES (textes/acte2.js) : rien (sans ordre, ou pas encore su) ; lent, ton bras prend le sucre ; lent, ton Trésor est vide ; ton bras vient d'arriver ; il court
 * (un pas toutes les deux secondes, un par seconde) ; il attend ton corps ; il en est coupé, et [Relier] peut, ou non (coeurCoupe) ; (254 c, 1) lent, un de tes Tenir prend le sucre, ou plusieurs. */
export const ALLURES = Object.freeze({ rien: 0, bras: 1, vide: 2, revient: 3, court: 4, vite: 5, attend: 6, coupe: 7, loin: 8, tenir: 9, tenirs: 10 });
const POULS = 60, VITE = 5, COURT = 4, LENT = 2, PRIX = 2;   // en pas par pouls : il court à partir de quatre, et jusqu'à trois ; à cinq, un pas par seconde ; un pas payé prend 2 S (coeurCourt)
const RELU = 30, SAUT = 2 * POULS, ARRIVE = 6, REVIENT = 10 * POULS;   // l'allure se relit toutes les trois secondes ; ton corps est à la cible à six pas près ; son bras arrivé, il a dix pouls pour courir, une fois
// (254 c, 2) ce que [Garde Forte] lui promet, au moins : d'après les S par pouls que le panneau Pouls lui annonce (champ 29), le plus bas des trois derniers pouls, un pas toutes les 2, 3 ou 4 secondes. Sous 3 S, elle ne
// change presque rien, et ne se conseille pas ; une promesse faite tient jusqu'à MARGE S sous son seuil, sans quoi le conseil clignote (docs/v2/s1/lot-t3-5.md, § 2)
// (décision 259 b) « Lève-le : au moins 2 pas de plus en 30 s. » : quand tes Tenir ont poussé LEVE_POINTES pointes au dernier pouls, et qu'il a plus de LEVE_PAS pas à faire ; dit, le conseil tient tant qu'ils se nomment. Réglé
// sur 90 pouls, vrai 144 fois sur 156 ailleurs, et jamais moins vite (docs/v2/s1/lot-t3-5.md, § 1)
const LEVE_POINTES = 300, LEVE_PAS = 25;
const RYTHME = 3 * POULS, PROMESSES = Object.freeze([[8, 2], [5, 3], [3, 4]]), MARGE = 1;

/** Un de tes bras pousse-t-il ? Un Appel ou une Route qui a poussé des pointes au dernier pouls (champ 50), ou qui n'a pas encore un pouls. */
function brasPousse(vue) {
  for (let r = 0; r < EP_LIGNES; r++) {
    const t = vue.ordres[r * OR_LARGEUR + OR_ORDRE];
    if (vue.epingles[r * EP_LARGEUR + EP_NUMERO] !== VIDE && (t === TYPES_EPINGLE.gisement || t === TYPES_EPINGLE.etendue || t === TYPES_EPINGLE.route) && (vue.ordres[r * OR_LARGEUR + OR_SERVIE] > 0 || vue.tic - vue.epingles[r * EP_LARGEUR + EP_T0] < POULS)) return true;
  }
  return false;
}

/** (Décision 259) Combien de tes épingles sont des Tenir, qu'ils poussent ou non. */
export function tenirsPoses(vue) {
  let n = 0; for (let r = 0; r < EP_LIGNES; r++) if (vue.epingles[r * EP_LARGEUR + EP_NUMERO] !== VIDE && vue.epingles[r * EP_LARGEUR + EP_TYPE] === TYPES_EPINGLE.tenir) n++;
  return n;
}
/** (254 c, 1) Combien de tes Tenir ont poussé des pointes au dernier pouls (champ 50) : ils prennent du sucre à ton cœur, avant lui (une pointe se sert dès 0,25, ton cœur au-dessus de 0,6 ou de 0,8). Sous [Garde Forte], aucun :
 *  ils partagent avec lui (259), et les lever ne le fait pas aller plus vite (25 fois sur 214). */
function tenirsServis(vue) {
  if (vue.tableauBord[TB_PHI_COEUR] <= RANGEES.garde[0]) return 0;
  let n = 0; for (let r = 0; r < EP_LIGNES; r++) if (vue.epingles[r * EP_LARGEUR + EP_NUMERO] !== VIDE && vue.ordres[r * OR_LARGEUR + OR_ORDRE] === TYPES_EPINGLE.tenir && vue.ordres[r * OR_LARGEUR + OR_SERVIE] > 0) n++;
  return n;
}

/** Les pointes que tes Tenir ont poussées au dernier pouls. */
function pointesTenir(vue) { let n = 0; for (let r = 0; r < EP_LIGNES; r++) if (vue.epingles[r * EP_LARGEUR + EP_NUMERO] !== VIDE && vue.ordres[r * OR_LARGEUR + OR_ORDRE] === TYPES_EPINGLE.tenir) n += Math.max(0, vue.ordres[r * OR_LARGEUR + OR_SERVIE]); return n; }

/** `lire(vue, pas)`, une fois par image, `pas` ce qu'il lui reste jusqu'à la sortie. Rend `{ allure, leve, garde, va }` : ALLURES ; `leve` : lever tes Tenir lui fait gagner deux pas en trente secondes ; `garde`, un pas toutes les `garde` secondes au moins sous [Garde Forte] (0 : rien à promettre, ou pas su), au lieu de `va` aujourd'hui. */
export function creerAllure() {
  const o = { allure: ALLURES.rien, leve: false, garde: 0, va: 0 }, tics = new Int32Array(64), promis = new Float64Array(3);   // les tics de ses derniers pas, en rond ; ce que la Garde lui promettait aux trois derniers pouls
  let faits = 0, dernier = -1, premier = 0, x = -1, y = -1, ordre = -1, neuf = false, bras = -1, relu = -1, pouls = -1, couru = -1, faite = 0;   // `faite` : la promesse du pouls d'avant
  const depuis = (tic, d) => { let n = 0; for (let k = faits - 1; k >= 0 && k > faits - 64 && tics[k & 63] > tic - d; k--) n++; return n; };
  function oublier() { faits = 0; ordre = -1; neuf = false; bras = -1; couru = -1; faite = 0; o.allure = ALLURES.rien; o.garde = 0; promis.fill(0); }
  // lent : un Appel ou une Route pousse, sinon un Tenir, sinon son bras vient d'arriver, sinon son Trésor est vide
  function cause(vue, tic) {
    if (bras === tic) return ALLURES.bras;
    const n = tenirsServis(vue); if (n > 0) return n > 1 ? ALLURES.tenirs : ALLURES.tenir;
    return bras > couru && tic - bras <= REVIENT && vue.trajets[TJ_AU_DELA] <= ARRIVE ? ALLURES.revient : ALLURES.vide;
  }
  // une fois par pouls ; il faut trois pouls en route pour savoir son allure
  function promettre(vue, tic) {
    const p = Math.floor(tic / POULS); if (p === pouls) return; pouls = p; promis[p % 3] = vue.tableauBord[TB_APERCU_GARDE]; o.garde = 0;
    const n = depuis(tic, RYTHME), bas = Math.min(promis[0], promis[1], promis[2]), avant = faite; faite = 0; if (tic - ordre < RYTHME || tic - premier < RYTHME || n === 0) return;
    o.va = Math.round(RYTHME / (10 * n)); for (let k = 0; k < PROMESSES.length && faite === 0; k++) if (bas >= PROMESSES[k][0] - (avant > 0 && avant <= PROMESSES[k][1] ? MARGE : 0)) faite = PROMESSES[k][1]; if (faite < o.va) o.garde = faite;
  }
  return {
    lire(vue, pas) {
      lireAllure(vue); const nomme = o.allure === ALLURES.tenir || o.allure === ALLURES.tenirs; o.leve = nomme && pas > LEVE_PAS && (o.leve || pointesTenir(vue) >= LEVE_POINTES); return o;
    },
  };
  function lireAllure(vue) {
    const tic = vue.tic, C = vue.coeurs, T = vue.trajets, cx = C[CO_X], cy = C[CO_Y], d = dernier < 0 ? 0 : Math.max(Math.abs(cx - x), Math.abs(cy - y));
    const suivi = dernier >= 0 && tic >= dernier && tic - dernier <= SAUT && d <= 12;   // une partie reprise ou rejouée, un autre cœur : on repart de là
    if (!suivi) { oublier(); premier = tic; } else for (let k = 0; k < d; k++) tics[faits++ & 63] = tic;
    dernier = tic; x = cx; y = cy;
    if (T === undefined || T[TJ_ETAT] === 0) { ordre = -1; bras = -1; o.allure = ALLURES.rien; o.garde = 0; return; }
    if (ordre < 0) { ordre = tic; neuf = tic > premier; relu = -1; }
    if (brasPousse(vue)) bras = tic;
    promettre(vue, tic);
    if (coeurAttendCorps(vue, 0)) { const c = coeurCoupe(vue, 0); o.allure = c === 0 ? ALLURES.attend : c === 1 ? ALLURES.coupe : ALLURES.loin; relu = -1; return; }
    const demi = Math.floor(tic / RELU);
    if (demi !== relu || (o.allure >= ALLURES.attend && o.allure <= ALLURES.loin)) {
      relu = demi;
      // moins de six secondes après l'ordre, ce que son Trésor peut payer ; une partie reprise en route attend de l'avoir vu
      const n = tic - ordre >= POULS ? depuis(tic, POULS) : neuf ? Math.min(VITE + 1, Math.floor(C[CO_TRESOR] / PRIX)) : -1, court = o.allure === ALLURES.court || o.allure === ALLURES.vite;
      o.allure = n < 0 ? ALLURES.rien : n > (court ? LENT : COURT - 1) ? (n >= VITE ? ALLURES.vite : ALLURES.court) : cause(vue, tic);
    }
    if (o.allure === ALLURES.court || o.allure === ALLURES.vite) couru = tic;
  }
}
