// PLASMODE v2 — ce qui a compté à Premier contact (décision 163 j du J3, cahier § 0.45) : ce que la page retient de la trame pour la
// ligne de la carte de fin (textes/fins.js, ligneCompte).
//
// Le quatrième joueur neuf (docs/v2/s1/neuf-s1-1-d.md) a cru que ses quatre coupes avaient affamé Azur ; une seule l'avait fait. (Décision 194 d, 167 entière,
// cahier § 0.76.) Ce que ses coupes et ses Morsures prennent se mesure dans la règle, au tic où elles tombent (src/logique/coups.js) ; la trame le porte
// (champ 54) et la page le recopie. Avant, elle le devinait : toute baisse des vivres du cœur d'Azur dans les 10 tics d'une coupe, au-delà de ce qu'elle avait
// pu manger, était à la coupe, et 10 coupes sans effet sur 93 étaient créditées (docs/v2/s1/contre-163b-b.md, m1).
// Et (décision 165 b, cahier § 0.47) ce que la carte dit quand rien de cela n'a compté : les flocons que chacun tenait à la fin de sa faim.
import { VI_COEUR, IA_GENRE, IA_X, IA_Y, IA_T_EFFET, IA_LARGEUR, IA_LIGNES, GENRES_INTENTION, GI_NUMERO, GI_X, GI_Y, GI_TENU_RAYON, GI_LARGEUR,
  GI_LIGNES, GI_RESTE, OB_FIN, TENU_MIN, CE_LARGEUR, CE_SAT, SAT_LAMBEAU, VO_PRESSION, VO_PAS, VO_SIEGE, VO_ASSIEGEE, JOUEUR, PROPRIO_MUR, VIDE, tenuDe, rayonDe,
  CJ_COUPES, CJ_DERNIER_GENRE, CJ_DERNIER_TIC, CJ_DERNIER_S, CJ_FORT_TIC, CJ_FORT_S, GENRES_COUP, tueesDe, pareesTueesDe, merciDe, utilesDe, paradesDe, pareesUtilesDe, genreFortDe, morduesDe } from './lecteur-trame.js';

/**
 * Un suivi neuf. Ce qui se lit à la fin : le coup qui a pris ses derniers S, `baisse` (S, 0 : aucun), `quand` (son tic) et `parMorsure` (sinon une coupe) ; le plus
 * fort de la partie, de même, `forte`, `forteQuand` et `forteMorsure` ; `coupes` (−1 : nombre inconnu), `tuees` et `utiles`, tes coupes chez elle, les cellules qu'elles ont tuées, celles
 * qui lui ont pris du S, tes parades à part (260 d) : `parades`, et `paradesUtiles`, celles qui lui ont pris du S ; `mordues`, les cellules que ta Morsure a tuées, et `merci`, comment ta merci est venue (CJ_CEDE, CJ_MORD) ; `parParade` et `forteParade`, comme `parMorsure` et `forteMorsure` ; `vus`, un bit par flocon tenu qu'Azur a visé jusqu'ici, `vises`, les mêmes quand le compte de sa merci est allé au bout ; `tiens` et `siens`, les flocons que tu tenais et ceux qu'elle tenait à la dernière
 * trame où la faim la laissait à ta merci (165 b). `tic` : celui de la dernière trame lue ; `fin` (T2b-4, 199 d) : la fin datée du lieu (champ 14), −1 sans elle.
 */
export const creerSuiviCompte = () => ({ tic: -1, fin: -1, baisse: 0, quand: -1, parMorsure: false, forte: 0, forteQuand: -1, forteMorsure: false, parParade: false, forteParade: false, coupes: 0, tuees: 0, utiles: 0, parades: 0, paradesUtiles: 0, mordues: 0, merci: 0, vus: 0, vises: 0, tiens: 0, siens: 0 });

/** Lit une trame dans le suivi `s`. Une partie recommencée repart de zéro. Hors de la donnée `conduite` (VI_COEUR à −1), rien : la fin d'Azur ne montre plus son cœur, et la carte garde le dernier relevé. Sans allocation. */
export function suivreCompte(vue, s) {
  const M = vue.vivres, tic = vue.tic;
  if (tic < s.tic) { s.baisse = 0; s.quand = -1; s.parMorsure = false; s.forte = 0; s.forteQuand = -1; s.forteMorsure = false; s.parParade = false; s.forteParade = false; s.coupes = 0; s.tuees = 0; s.utiles = 0; s.parades = 0; s.paradesUtiles = 0; s.mordues = 0; s.merci = 0; s.vus = 0; s.vises = 0; s.tiens = 0; s.siens = 0; }
  s.tic = tic; s.fin = vue.objectif !== undefined ? vue.objectif[OB_FIN] : -1;
  if (vue.coups !== undefined) suivreCoups(vue.coups, s);
  if (M === undefined || M[VI_COEUR] < 0) return;
  // (la réunion de T2b) sa faim comptée jusqu'au bout, un flocon que tu prends n'y est plus pour rien, même à la dernière trame, ton choix fait et le compte retombé. Forme d'avant : « tu
  // tenais 2 flocons qu'elle visait », le second pris 0,9 s après le sixième pas (vivres, graine 286 ; tools/sondes/verite-194.mjs)
  if (auBout(vue.voies)) s.vises = s.vus; else suivreVises(vue, s);
  suivreTenus(vue, s);
}
/** Le compte de sa merci est-il allé au bout (champ 47) ? */
const auBout = V => V !== undefined && V[VO_PAS] > 0 && V[VO_PRESSION] >= V[VO_PAS];

// (194 d) le relevé de la règle : le coup qui a pris ses derniers S, tant qu'elle n'a rien retrouvé, et le plus fort. Forme d'avant (167 b, 194 d) : le plus fort à la
// place du dernier, quand il n'y en avait pas ; rejouée sans lui, la partie se gagnait aussi vite deux fois sur neuf (tools/sondes/coups-194.mjs, --compter)
function suivreCoups(C, s) {
  if (C[CJ_FORT_S] < 0) return;   // (−1 partout : hors de l'objectif rivale, ou Azur n'est plus)
  s.parMorsure = C[CJ_DERNIER_GENRE] === GENRES_COUP.morsure; s.parParade = C[CJ_DERNIER_GENRE] === GENRES_COUP.parade; s.quand = C[CJ_DERNIER_TIC]; s.baisse = C[CJ_DERNIER_S];
  s.forteMorsure = genreFortDe(C) === GENRES_COUP.morsure; s.forteParade = genreFortDe(C) === GENRES_COUP.parade; s.forteQuand = C[CJ_FORT_TIC]; s.forte = C[CJ_FORT_S];
  // (260 d) la règle compte tes parades avec tes coupes ; la carte, à part (un joueur neuf en a lu sept, quatre coupes et trois parades)
  s.parades = paradesDe(C); s.paradesUtiles = pareesUtilesDe(C); s.mordues = morduesDe(C); s.merci = merciDe(C);
  s.coupes = C[CJ_COUPES] < 0 ? -1 : C[CJ_COUPES] - s.parades; s.tuees = tueesDe(C) - pareesTueesDe(C); s.utiles = utilesDe(C) - s.paradesUtiles;
}

// ses Appels posés (champ 24) sur un flocon que tu tiens (champ 7)
function suivreVises(vue, s) {
  const I = vue.intentionsAutres, G = vue.gisements;
  for (let r = 0; r < IA_LIGNES; r++) {
    const b = r * IA_LARGEUR;
    if (I[b] === VIDE || I[b + IA_GENRE] !== GENRES_INTENTION.appelGisement || I[b + IA_T_EFFET] >= 0) continue;
    for (let g = 0; g < GI_LIGNES; g++) {
      const c = g * GI_LARGEUR, dx = I[b + IA_X] - G[c + GI_X], dy = I[b + IA_Y] - G[c + GI_Y], rayon = rayonDe(G[c + GI_TENU_RAYON]);
      if (G[c + GI_NUMERO] >= 0 && tenuDe(G[c + GI_TENU_RAYON]) === 1 && dx * dx + dy * dy <= rayon * rayon) s.vus |= 1 << G[c + GI_NUMERO];
    }
  }
}

// (165 b) les flocons tenus de part et d'autre, tant que la faim la tient à ta merci (champ 47, son compte au bout) : les tiens au champ 7 ; les
// siens par la même règle (tenue.js), un flocon révélé qui n'est pas vide et TENU_MIN de ses cellules dessus, montrées et qu'un cœur tient
function suivreTenus(vue, s) {
  const V = vue.voies, G = vue.gisements;
  if (!auBout(V) || (V[VO_SIEGE] & VO_ASSIEGEE) === 0) return;
  s.tiens = 0; s.siens = 0;
  for (let c = 0; c < GI_LIGNES * GI_LARGEUR; c += GI_LARGEUR) {
    if (G[c + GI_NUMERO] < 0) continue;
    if (tenuDe(G[c + GI_TENU_RAYON]) === 1) s.tiens++;
    else if (G[c + GI_RESTE] > 0 && elleTient(vue, G[c + GI_X], G[c + GI_Y], rayonDe(G[c + GI_TENU_RAYON]))) s.siens++;
  }
}

function elleTient(vue, gx, gy, rayon) {
  const P = vue.proprio, C = vue.cellules, W = vue.W, x1 = Math.min(W - 1, gx + rayon), y1 = Math.min(vue.H - 1, gy + rayon);
  let n = 0;
  for (let y = Math.max(0, gy - rayon); y <= y1; y++) for (let x = Math.max(0, gx - rayon); x <= x1; x++) {
    const i = y * W + x, dx = x - gx, dy = y - gy;
    if (dx * dx + dy * dy <= rayon * rayon && P[i] > JOUEUR && P[i] !== PROPRIO_MUR && C[CE_LARGEUR * i + CE_SAT] !== SAT_LAMBEAU) n++;
  }
  return n >= TENU_MIN;
}
