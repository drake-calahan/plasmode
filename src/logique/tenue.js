// PLASMODE v2 — les cellules tenues d'un gisement (cahier du jalon 1, § 4.6) : celles d'un organisme posées sur lui et
// reliées par ses cellules (pas ouverts, comme les corps de coeur.js) à un cœur non provisoire. La règle du lieu
// (lieux/regle.js : un flocon tenu, 8 cellules) et, sous le service relatif du sprint S1 (docs/v2/s1/SPEC.md § 2.3), la
// prise d'une épingle Prendre (intention.js) comptent par ce même parcours : la définition n'est écrite qu'ici.
// Le relevé des épingles se fait à l'étape « objectifs », aux tics ≡ 0 (mod 10), dans org.tenuesEpingles (un champ
// d'organisme, sauvé : une partie restaurée libère l'épingle au même tic) ; l'étape « intentions » le lit au tic ≡ 9.

import { ouverte } from './monde.js';
import { gisementRevele } from './sol.js';
import { TENU_MIN } from './trame-format.js';

// (le nombre de cellules qui tiennent un flocon ; écrit dans trame-format.js depuis la décision 165 b, l'écran le lit aussi)
export { TENU_MIN };

/** Les tableaux de travail du parcours (la règle du lieu les prépare au chargement, regle.js ; sinon au premier compte). */
export function preparerTenue(monde) {
  const T = monde.travail;
  if (!T.lieuVu || T.lieuVu.length !== monde.N) { T.lieuVu = new Int32Array(monde.N); T.lieuFile = new Int32Array(monde.N); T.lieuGen = new Int32Array(1); }
  // (décision 162 : le tableau de compte des épingles naît ici, au chargement ; né à la première épingle Prendre d'une rivale,
  // il allouait dans l'étape des objectifs, au tic 1 090 de Premier contact)
  compteEpingles(monde);
}

/**
 * Compte les cellules tenues de `org` par gisement, dans compte[g] (Int32Array d'au moins un élément par gisement du
 * monde, remis à 0 ici ; l'entrée 0 compte les cellules reliées hors de tout gisement). N'alloue qu'au premier appel.
 */
export function compterTenus(monde, org, compte) {
  preparerTenue(monde);
  const T = monde.travail, vu = T.lieuVu, file = T.lieuFile, { proprio, voisin, gisement } = monde, id = org.id;
  const gen = T.lieuGen[0] = T.lieuGen[0] >= 0x3fffffff ? 1 : T.lieuGen[0] + 1;
  if (gen === 1) vu.fill(0);
  const nG = monde.etat.gisements.length;
  for (let g = 0; g < nG; g++) compte[g] = 0;
  let debut = 0, fin = 0;
  const cs = org.etat.coeurs;
  for (let h = 0; h < cs.length; h++) {
    const c = cs[h].cellule;
    if (cs[h].provisoire !== 0 || c < 0 || proprio[c] !== id || vu[c] === gen) continue;
    vu[c] = gen; file[fin++] = c;
  }
  while (debut < fin) {
    const i = file[debut++];
    compte[gisement[i]]++;
    for (let d = 0; d < 8; d++) {
      const j = i + voisin[d];
      if (proprio[j] !== id || vu[j] === gen || !ouverte(monde, i, d)) continue;
      vu[j] = gen; file[fin++] = j;
    }
  }
}

/**
 * Les cellules à tenir pour prendre le gisement `g` (numéro du monde) : min(TENU_MIN ; ses cellules), comptées dans sa
 * boîte et arrêtées à TENU_MIN ; au moins 1.
 */
export function seuilTenue(monde, g) {
  const f = monde.etat.gisements[g], gisement = monde.gisement, L = monde.L, H = monde.H;
  let n = 0;
  for (let y = Math.max(0, f.y - f.rayon); y <= f.y + f.rayon && y < H; y++) {
    for (let x = Math.max(0, f.x - f.rayon); x <= f.x + f.rayon && x < L; x++) {
      if (gisement[y * L + x] === g && ++n >= TENU_MIN) return TENU_MIN;
    }
  }
  return n > 1 ? n : 1;
}

/** Le tableau de compte des épingles (à part de celui de la règle du lieu, que les objectifs lisent). */
function compteEpingles(monde) {
  const T = monde.travail, nG = monde.etat.gisements.length;
  if (!T.tenuesCompte || T.tenuesCompte.length < nG) T.tenuesCompte = new Int32Array(nG + 8);
  return T.tenuesCompte;
}

/** Les cellules tenues de `org` sur le gisement `g`, comptées maintenant (à la pose d'une épingle). */
export function tenuesDe(monde, org, g) {
  const compte = compteEpingles(monde);
  compterTenus(monde, org, compte);
  return compte[g];
}

/**
 * Le relevé d'une fois par seconde (tics ≡ 0 mod 10, étape « objectifs ») sous le service relatif : pour chaque organisme
 * qui a une épingle Prendre (type 1), Tenir (type 6, S1 § 2.7) ou une Route à son dernier jalon (type 4, § 2.8), sur un gisement
 * révélé, les cellules tenues sur le gisement de sa cible, dans org.tenuesEpingles, au rang de l'épingle. Sous « max », rien : le
 * champ reste à sa valeur de chargement.
 */
export function releverTenues(monde) {
  if (monde.etatJ2.lieu.service !== 'relatif') return;
  const O = monde.organismes, L = monde.L;
  for (let id = 1; id < O.length; id++) {
    const org = O[id], liste = org.etat.intentions;
    let n = 0;
    for (let a = 0; a < liste.length; a++) n += compteSesTenues(monde, org, liste[a]);
    if (n === 0) continue;
    const compte = compteEpingles(monde), tenues = org.tenuesEpingles;
    compterTenus(monde, org, compte);
    for (let a = 0; a < liste.length; a++) {
      const t = liste[a], g = monde.gisement[t.y * L + t.x];
      tenues[a] = compteSesTenues(monde, org, t) & (g !== 0) ? compte[g] : 0;
    }
  }
}
// l'épingle t se relève-t-elle ? (1 ou 0 ; le dernier jalon d'une Route, s'il est sur un gisement que l'organisme voit)
function compteSesTenues(monde, org, t) {
  if (t.type !== 4) return (t.type === 1) | (t.type === 6);
  return t.jalon === t.jalons.length / 2 - 1 && gisementRevele(monde, monde.gisement[t.y * monde.L + t.x], org) ? 1 : 0;
}
