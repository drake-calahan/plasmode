// PLASMODE v2 — depuis quand chaque flocon nourrit Azur, et lesquels tu tenais avant elle (décision 194 e du J3, cahier § 0.76) : ce que la page retient de la
// trame, d'une trame à l'autre, pour dire d'une partie perdue au temps ce qui a manqué (fin-azur.js en tire la fin, textes/fins.js les phrases).
//
// Le champ 51 dit quels flocons nourrissent son cœur, un bit chacun. Un trou de six secondes ou moins ne compte pas : une cellule de son bras meurt au contact et
// repousse. Une faim que la règle a comptée (champ 47, faimsDe), elle, efface tout : ce qu'elle mange ensuite, elle l'a regagné. Une partie reprise ne sait pas
// depuis quand elle mangeait déjà : INCONNU, et la carte ne le dit pas. Le champ 51 suit un seul cœur, le moins nourri : dès qu'il en montre un second, les dates
// ne sont plus sûres (`plusieurs`).
import { GI_NUMERO, GI_TENU_RAYON, GI_LARGEUR, GI_LIGNES, VI_COEUR, VI_FLOCONS, VO_PRESSION, VO_SIEGE, faimsDe, tenuDe } from './lecteur-trame.js';

/** Un trou plus long (tics) coupe un repas, ou une tenue ; et une tenue plus courte ne compte pas : le flocon a été touché en passant. */
export const TROU = 60;
/** Ce qu'une date vaut quand le flocon la nourrissait déjà à la première trame d'une partie reprise. */
export const INCONNU = -2;
const JAMAIS = -1, DEPART = 10, FLOCONS = 31;

/**
 * Un suivi neuf. `faims` : les pas de faim du compte de sa merci, à la dernière trame. `debut` : par numéro de flocon, le tic où il a commencé à la nourrir (0 : dès le départ ; JAMAIS ; INCONNU) ; `parti` : le tic de la première trame sans
 * lui (−1 : il la nourrit) ; `prise` et `lache`, de même, pour ce que tu tiens (champ 7) ; `tenu` : le dernier tic où tu le tenais depuis TROU tics au moins (−1 : jamais).
 */
export const creerSuiviRepas = () => ({ tic: -1, faims: 0, coeur: -1, plusieurs: false, debut: new Int32Array(FLOCONS).fill(JAMAIS), parti: new Int32Array(FLOCONS), prise: new Int32Array(FLOCONS).fill(JAMAIS), lache: new Int32Array(FLOCONS), tenu: new Int32Array(FLOCONS).fill(-1) });

/** Lit une trame dans le suivi `s`. Une partie recommencée repart de zéro. Sans allocation. */
export function suivreRepas(vue, s) {
  const M = vue.vivres, V = vue.voies, tic = vue.tic, premiere = s.tic < 0 || tic < s.tic;
  if (M === undefined || M[VI_COEUR] < 0) return;
  if (premiere) { s.coeur = M[VI_COEUR]; s.plusieurs = false; s.debut.fill(JAMAIS); s.parti.fill(tic); s.prise.fill(JAMAIS); s.lache.fill(tic); s.tenu.fill(-1); s.faims = 0; }
  s.tic = tic;
  if (M[VI_COEUR] !== s.coeur) { s.coeur = M[VI_COEUR]; s.plusieurs = true; }
  const f = V === undefined || !(V[VO_PRESSION] > 0) ? 0 : Math.max(0, faimsDe(V[VO_SIEGE])), faim = f > s.faims; s.faims = f;
  if (faim) { s.debut.fill(JAMAIS); s.parti.fill(tic); }
  else for (let g = 0; g < FLOCONS; g++) {
    if ((M[VI_FLOCONS] >> g & 1) === 0) { if (s.parti[g] < 0) s.parti[g] = tic; continue; }
    if (s.parti[g] >= 0 && (s.debut[g] === JAMAIS || tic - s.parti[g] > TROU)) s.debut[g] = !premiere ? tic : tic <= DEPART ? 0 : INCONNU;
    s.parti[g] = -1;
  }
  const G = vue.gisements;
  for (let b = 0; b < GI_LIGNES * GI_LARGEUR; b += GI_LARGEUR) {
    const g = G[b + GI_NUMERO]; if (g < 0 || g >= FLOCONS) continue;
    if (tenuDe(G[b + GI_TENU_RAYON]) !== 1) { if (s.lache[g] < 0) s.lache[g] = tic; continue; }
    if (s.lache[g] >= 0 && (s.prise[g] === JAMAIS || tic - s.lache[g] > TROU)) s.prise[g] = tic;
    s.lache[g] = -1; if (tic - s.prise[g] >= TROU) s.tenu[g] = tic;
  }
}
