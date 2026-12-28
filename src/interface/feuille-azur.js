// PLASMODE v2 — la feuille d'Azur, là où le joueur l'a touchée (décision 203 d du J3, cahier § 0.85, 203-1 et 203-3 ; champs 47, 51 et 58). Sa feuille parlait de la cellule la plus pressée
// du front, même touchée sur son cœur ou sur une part coupée (défaut 13 du joueur neuf). Trois endroits ont maintenant leurs lignes, à la place des autres : son cœur (tes cellules
// contre lui, leur force et sa tenue, le compte, puis le geste qui presse), une part grise à qui la règle promet un cœur (son compte à rebours), un second cœur (ce qu'il nourrit).
// Partout ailleurs, null : la feuille d'avant. Tout vient de la trame, qui tait ce que le joueur ne voit pas.
import { VI_X, VI_Y, VI_RESTE, VI_FAIM, VI_COEUR, RF_NUMERO, RF_CELLULE, RF_LARGEUR, RF_LIGNES, VO_PRESSION, VO_PAS, VO_SIEGE, VO_REDESCEND, PR_CELLULES, PR_FORCE, PR_TENUE, PR_PRESSE, SC_ORG, SC_ETAT, SC_X, SC_Y, SC_TIC, SC_CELLULES, SC_ENTIERE, SC_LARGEUR, SC_LIGNES, ETATS_SECOND, GI_X, GI_Y, GI_RESTE, GI_TENU_RAYON, GI_LARGEUR, GI_LIGNES, rayonDe } from './lecteur-trame.js';
import { estReste, partTouchee, soucheMontree } from './vue-ecran.js';
import { attenteEntiere } from './seconds.js';
import { filetDit } from './filet-coeur.js';
import { ligneFaimRivale, ligneRepasRivale, nomSouche } from './textes/acte1.js';
import { coeurIci, coeurIciAffame, gestePresser, secondFeuille, secondSansFlocon, SECOND_TOUCHE_FEUILLE, SECOND_FEUILLE } from './textes/ressenti.js';

/** Un cœur se touche à deux cellules de lui au plus. */
const PRES = 2;
const pres = (x, y, u, v) => u >= 0 && Math.max(Math.abs(x - u), Math.abs(y - v)) <= PRES;

/**
 * (Décision 244) La première ligne de « Pourquoi », dans la feuille d'Azur ouverte en (x, y) : d'où son cœur mange, dès qu'un flocon le nourrit et que tu le vois ; « elle cherche un flocon » seulement
 * quand elle a faim et qu'aucun ne le nourrit ; null, rien à en dire (son cœur hors de vue mange encore : le panneau le dit). « Ici » : son cœur est là où tu l'as touchée, sur son flocon ; sinon, le filet.
 */
export function repasDeLaRivale(vue, souche, x, y) {
  const M = vue.vivres, F = vue.repasFlocons, W = vue.W; if (souche !== soucheMontree(vue) || M === undefined || M[VI_COEUR] < 0) return null;
  if (!filetDit(vue)) return M[VI_FAIM] === 1 && !(M[VI_RESTE] > 0) ? ligneFaimRivale(nomSouche(souche)) : null;
  let n = 0, ici = pres(x, y, M[VI_X], M[VI_Y]);
  for (let r = 0; r < RF_LIGNES; r++) { const b = r * RF_LARGEUR; if (F[b + RF_NUMERO] < 0) continue; const c = F[b + RF_CELLULE]; n++; ici = ici && pres(c % W, (c - c % W) / W, M[VI_X], M[VI_Y]); }
  return ligneRepasRivale(ici ? 0 : n, M[VI_RESTE] | 0);
}

/** Les lignes de « Pourquoi » de la cellule (x, y) de la rivale `org` : `{ reste, lignes }` (`reste` : la part grise dit d'abord ce qu'elle est), ou null, la feuille d'avant. */
export function pourquoiIci(vue, org, souche, x, y) {
  const T = vue.seconds, V = vue.voies, M = vue.vivres, R = vue.presse;
  if (T === undefined || R === undefined || !(x >= 0 && y >= 0 && x < vue.W && y < vue.H)) return null;
  const i = y * vue.W + x;
  if (estReste(vue, i)) { const r = promesseDe(vue, i, org); return r === null ? null : { reste: true, lignes: [r] }; }
  if (M !== undefined && V !== undefined && V[VO_PAS] > 0 && pres(x, y, M[VI_X], M[VI_Y]) && vue.proprio[M[VI_Y] * vue.W + M[VI_X]] === org) {
    const n = V[VO_PRESSION] | 0, pas = V[VO_PAS] | 0, presse = R[PR_PRESSE] === 1;
    return { reste: false, lignes: [M[VI_RESTE] === 0 && n > 0 && !presse ? coeurIciAffame(n, pas) : coeurIci(Math.max(0, R[PR_CELLULES]), R[PR_FORCE], R[PR_TENUE], n, pas, (V[VO_SIEGE] & VO_REDESCEND) !== 0), gestePresser(pas)] };
  }
  for (let b = 0; b < SC_LIGNES * SC_LARGEUR; b += SC_LARGEUR) {
    if (T[b + SC_ORG] !== org || !pres(x, y, T[b + SC_X], T[b + SC_Y])) continue;
    if (T[b + SC_ETAT] === ETATS_SECOND.ne) return { reste: false, lignes: [SECOND_FEUILLE(souche)] };
    if (T[b + SC_ETAT] === ETATS_SECOND.compte && V !== undefined && V[VO_PAS] > 0) return { reste: false, lignes: [gestePresser(V[VO_PAS] | 0)] };   // (son vrai cœur mort, celui-ci compte aussi)
  }
  return null;

  // le mot de la part grise qui porte la cellule i, de proche en proche : une seule promesse dessus, sinon rien
  function promesseDe(vue, i, org) {
    const { W, H, proprio } = vue, file = [i], vus = new Set(file);
    for (const c of file) {
      const u = c % W, v = (c - u) / W;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const j = c + dy * W + dx;
        if (u + dx >= 0 && u + dx < W && v + dy >= 0 && v + dy < H && proprio[j] === org && !vus.has(j) && estReste(vue, j)) { vus.add(j); file.push(j); }
      }
    }
    let b0 = -1;
    for (let b = 0; b < SC_LIGNES * SC_LARGEUR; b += SC_LARGEUR) {
      if (T[b + SC_ORG] !== org || T[b + SC_ETAT] >= ETATS_SECOND.ne || T[b + SC_X] < 0 || !vus.has(T[b + SC_Y] * W + T[b + SC_X])) continue;
      if (b0 >= 0) return null;
      b0 = b;
    }
    if (b0 < 0) return null;
    // (décision 210-3) tu la touches : son attente recommence à chaque seconde
    if (T[b0 + SC_ETAT] === ETATS_SECOND.attend && attenteEntiere(vue, T[b0 + SC_TIC]) && partTouchee(vue, org, T[b0 + SC_X], T[b0 + SC_Y])) return SECOND_TOUCHE_FEUILLE;
    if (T[b0 + SC_ETAT] === ETATS_SECOND.attend) return secondFeuille(souche, Math.max(0, Math.ceil((T[b0 + SC_TIC] - vue.tic) / 10)), T[b0 + SC_ENTIERE] === 1 ? T[b0 + SC_CELLULES] : 0);
    // deux restes gris peuvent se toucher : « ici » se dit de la part vue entière qui a juste ce nombre de cellules, ou tout près de sa marque si aucune grise d'à côté n'est sur un flocon
    const sienne = (T[b0 + SC_ENTIERE] === 1 && vus.size === T[b0 + SC_CELLULES]) || (pres(i % W, (i - i % W) / W, T[b0 + SC_X], T[b0 + SC_Y]) && !surUnFlocon(vue, vus));
    return sienne && T[b0 + SC_ETAT] === ETATS_SECOND.sansFlocon ? `${secondSansFlocon(souche)}.` : null;
  }
}

/** L'une de ces cellules est sur un flocon qui n'est pas vide. */
function surUnFlocon(vue, cellules) {
  const G = vue.gisements, W = vue.W;
  for (let b = 0; b < GI_LIGNES * GI_LARGEUR; b += GI_LARGEUR) {
    if (!(G[b + GI_RESTE] > 0)) continue;
    const r = rayonDe(G[b + GI_TENU_RAYON]);
    for (const c of cellules) if ((c % W - G[b + GI_X]) ** 2 + ((c - c % W) / W - G[b + GI_Y]) ** 2 <= r * r) return true;
  }
  return false;
}
