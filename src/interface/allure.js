// PLASMODE v2 — l'allure de ton premier cœur en route vers la sortie, et sa cause (décisions 242 et 243, lot T3-1). Trois joueurs neufs ont gagné le dédale sans que l'écran leur ait dit que leur cœur était
// trop lent, ni pourquoi : tant que ton bras pousse, il boit le sucre ; quand il est arrivé, ton cœur court. L'Objectif et la feuille du cœur le disent, d'après ce que l'écran montre : les pas de ton cœur,
// ton Trésor, tes Appels et tes Routes. L'heure de sortie se dit de même au rythme de ses derniers pas, une fois son chemin tenu jusqu'au bout. Rien n'est alloué par image.
import { CO_X, CO_Y, CO_TRESOR, TJ_ETAT, TJ_AU_DELA, EP_LIGNES, EP_LARGEUR, EP_NUMERO, EP_T0, OR_ORDRE, OR_SERVIE, OR_LARGEUR, TYPES_EPINGLE, VIDE } from './lecteur-trame.js';
import { coeurAttendCorps, coeurCoupe } from './vue-ecran.js';

/** Ce que dit l'Objectif, dans l'ordre de ALLURES_DITES (textes/acte2.js) : rien (sans ordre, ou pas encore su) ; lent, ton bras prend le sucre ; lent, ton Trésor est vide ; ton bras vient d'arriver ; il court
 * (un pas toutes les deux secondes, un par seconde) ; il attend ton corps ; il en est coupé, et [Relier] peut, ou non (coeurCoupe). */
export const ALLURES = Object.freeze({ rien: 0, bras: 1, vide: 2, revient: 3, court: 4, vite: 5, attend: 6, coupe: 7, loin: 8 });
const POULS = 60, VITE = 5, COURT = 4, LENT = 2, PRIX = 2;   // en pas par pouls : il court à partir de quatre, et jusqu'à trois ; à cinq, un pas par seconde ; un pas payé prend 2 S (coeurCourt)
const RELU = 30, SAUT = 2 * POULS, ARRIVE = 6, REVIENT = 10 * POULS;   // l'allure se relit toutes les trois secondes ; ton corps est à la cible à six pas près ; son bras arrivé, il a dix pouls pour courir, une fois
// (243, 2) l'heure : son chemin tenu depuis cinq pouls, au rythme des trois derniers. Elle attend qu'il coure depuis un pouls (ou que l'écran ait dit qu'il ne courra pas) : juste avant, à Garde Faible, elle disait
// 6 min 18 pour 1 min 36
const TENU = 5 * POULS, RYTHME = 3 * POULS;

/** Un de tes bras pousse-t-il ? Un Appel ou une Route qui a poussé des pointes au dernier pouls (champ 50), ou qui n'a pas encore un pouls. */
function brasPousse(vue) {
  for (let r = 0; r < EP_LIGNES; r++) {
    const t = vue.ordres[r * OR_LARGEUR + OR_ORDRE];
    if (vue.epingles[r * EP_LARGEUR + EP_NUMERO] !== VIDE && (t === TYPES_EPINGLE.gisement || t === TYPES_EPINGLE.etendue || t === TYPES_EPINGLE.route) && (vue.ordres[r * OR_LARGEUR + OR_SERVIE] > 0 || vue.tic - vue.epingles[r * EP_LARGEUR + EP_T0] < POULS)) return true;
  }
  return false;
}

/** `lire(vue, pas, tenu)`, une fois par image : `pas`, ceux qui lui restent jusqu'à la sortie ; `tenu`, ton corps tient déjà tout ce chemin. Rend `{ allure, dans }` : ALLURES, et les secondes d'ici à sa sortie (− 1 : pas su). */
export function creerAllure() {
  const o = { allure: ALLURES.rien, dans: -1 }, tics = new Int32Array(64);   // les tics de ses derniers pas, en rond
  let faits = 0, dernier = -1, premier = 0, x = -1, y = -1, ordre = -1, neuf = false, bras = -1, tenuDe = -1, relu = -1, pouls = -1, courtDe = -1, couru = -1;
  const depuis = (tic, d) => { let n = 0; for (let k = faits - 1; k >= 0 && k > faits - 64 && tics[k & 63] > tic - d; k--) n++; return n; };
  function oublier() { faits = 0; ordre = -1; neuf = false; bras = -1; tenuDe = -1; courtDe = -1; couru = -1; o.allure = ALLURES.rien; o.dans = -1; }
  return {
    lire(vue, pas, tenu) {
      const tic = vue.tic, C = vue.coeurs, T = vue.trajets, cx = C[CO_X], cy = C[CO_Y], d = dernier < 0 ? 0 : Math.max(Math.abs(cx - x), Math.abs(cy - y));
      const suivi = dernier >= 0 && tic >= dernier && tic - dernier <= SAUT && d <= 12;   // une partie reprise ou rejouée, un autre cœur : on repart de là
      if (!suivi) { oublier(); premier = tic; } else for (let k = 0; k < d; k++) tics[faits++ & 63] = tic;
      dernier = tic; x = cx; y = cy;
      if (T === undefined || T[TJ_ETAT] === 0) { ordre = -1; bras = -1; tenuDe = -1; o.allure = ALLURES.rien; o.dans = -1; return o; }
      if (ordre < 0) { ordre = tic; neuf = tic > premier; relu = -1; }
      if (brasPousse(vue)) bras = tic;
      if (!tenu) { tenuDe = -1; o.dans = -1; } else if (tenuDe < 0) tenuDe = tic;
      if (coeurAttendCorps(vue, 0)) { const c = coeurCoupe(vue, 0); o.allure = c === 0 ? ALLURES.attend : c === 1 ? ALLURES.coupe : ALLURES.loin; relu = -1; return o; }
      const demi = Math.floor(tic / RELU);
      if (demi !== relu || o.allure >= ALLURES.attend) {
        relu = demi;
        // moins de six secondes après l'ordre, ce que son Trésor peut payer ; une partie reprise en route attend de l'avoir vu
        const n = tic - ordre >= POULS ? depuis(tic, POULS) : neuf ? Math.min(VITE + 1, Math.floor(C[CO_TRESOR] / PRIX)) : -1, court = o.allure === ALLURES.court || o.allure === ALLURES.vite;
        o.allure = n < 0 ? ALLURES.rien : n > (court ? LENT : COURT - 1) ? (n >= VITE ? ALLURES.vite : ALLURES.court) : bras === tic ? ALLURES.bras : bras > couru && tic - bras <= REVIENT && T[TJ_AU_DELA] <= ARRIVE ? ALLURES.revient : ALLURES.vide;
      }
      if (o.allure !== ALLURES.court && o.allure !== ALLURES.vite) courtDe = -1; else { couru = tic; if (courtDe < 0) courtDe = tic; }
      if (Math.floor(tic / POULS) !== pouls) { pouls = Math.floor(tic / POULS); const n = tenu && tic - tenuDe >= TENU && (courtDe >= 0 ? tic - courtDe >= POULS : o.allure === ALLURES.vide) ? depuis(tic, RYTHME) : 0; o.dans = n > 0 && pas > 0 ? Math.round(pas * RYTHME / (10 * n)) : -1; }
      return o;
    },
  };
}
