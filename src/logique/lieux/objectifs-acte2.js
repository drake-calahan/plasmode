// Les six objectifs de l'acte II (cahier du jalon 3, partie 4 § 2.4 ; lot L1, J3-62) : 7 stock, 8 rive, 9 sain, 10 poles,
// 11 sortie, 12 revenu. Appelés par lieux/objectifs.js (déclaration, préparation, évaluation au tic ≡ 0, avancement).
//
// Corps compté : pour les six types, « le joueur » se lit sur les cellules de l'organisme reliées (8 voisines, pas
// ouverts) à un cœur non provisoire ; un corps délié et un corps à cœur provisoire ne comptent jamais (§ 2.4, Choix).
// Cœur de départ : coeurDeDepart(org) (coeur.js ; org.etatJ2.coeurDepart, son rang dans coeurs[], −1 mort).
//
// L'évaluation rend 0 (en cours), 1 (victoire), ou le code de la cause de perte (CAUSES_PERTE : 4 objectif manqué, 5
// stock insuffisant, 6 colonie sous le seuil, 7 fièvre au cœur, 8 cœur de départ mort, 9 revenu effondré). L'état propre
// de chaque type est dans L.etatObjectif (instantané, empreinte) : tenus et debut (rive, poles), d0 (rive), l0 (sortie),
// iotaMax (sain), revenus[6] et cumul0 (revenu).
import { ouverte, arete } from '../monde.js';
import { estColonie, populationColonie } from '../retenue.js';
import { coeurDeDepart } from '../coeur.js';
import { CAUSES_PERTE } from '../trame-format.js';

/** Les types de l'acte II, et leurs champs copiés du lieu par declarerActeII. */
export const TYPES_ACTE_II = Object.freeze({
  stock: ['k', 'quantite', 'colonies', 'a'], rive: ['cellules', 'duree'], sain: ['iota1000', 'k', 'quantite', 'a'],
  poles: ['n', 'rayon', 'dCalibre', 'duree'], sortie: ['avant'], revenu: ['rondeRef', 'ronde', 'part1000', 'plancher10'],
});
const RONDE = 1800, POULS_PAR_RONDE = 30, MAX_AV = 0.999;

export const estActeII = type => Object.prototype.hasOwnProperty.call(TYPES_ACTE_II, type);

/** L'objectif déclaré d'un type de l'acte II, copié des données (exclus, champs du type, zone). */
export function declarerActeII(o) {
  const r = { type: o.type, exclus: (o.exclus ?? []).slice() };
  for (const c of TYPES_ACTE_II[o.type]) if (o[c] !== undefined) r[c] = o[c];
  if (o.zone) r.zone = { ...o.zone };
  return r;
}

// le travail : marques du corps compté, file, distances, compte par gisement
function travail(monde) {
  const T = monde.travail;
  if (!T.acte2 || T.acte2.vu.length !== monde.N) T.acte2 = { vu: new Int32Array(monde.N), file: new Int32Array(monde.N), dist: new Int32Array(monde.N), gen: 0, compteG: new Int32Array(64) };
  const X = T.acte2;
  if (X.compteG.length < monde.etat.gisements.length) X.compteG = new Int32Array(monde.etat.gisements.length + 8);
  return X;
}
function generation(X) { X.gen = X.gen >= 0x3fffffff ? 1 : X.gen + 1; if (X.gen === 1) X.vu.fill(0); return X.gen; }

/**
 * Marque le corps compté de org (X.vu === gen) et compte ses cellules par gisement (X.compteG) ; avec `dCalibre` > 0,
 * seules les arêtes à D ≥ dCalibre sont suivies, et X.dist garde le nombre de pas depuis le cœur le plus proche. Rend le
 * nombre de cellules marquées.
 */
function marquerCorps(monde, org, dCalibre = 0) {
  const X = travail(monde), gen = generation(X), vu = X.vu, file = X.file, dist = X.dist, cG = X.compteG;
  const { proprio, voisin, gisement } = monde, id = org.id, D = monde.D;
  cG.fill(0);
  let debut = 0, fin = 0;
  const cs = org.etat.coeurs;
  for (let h = 0; h < cs.length; h++) {
    const c = cs[h].cellule;
    if (cs[h].provisoire !== 0 || c < 0 || proprio[c] !== id || vu[c] === gen) continue;
    vu[c] = gen; dist[c] = 0; file[fin++] = c;
  }
  while (debut < fin) {
    const i = file[debut++];
    cG[gisement[i]]++;
    for (let d = 0; d < 8; d++) {
      const j = i + voisin[d];
      if (vu[j] === gen || proprio[j] !== id || !ouverte(monde, i, d)) continue;
      if (dCalibre > 0 && !(D[arete(monde, i, d)] >= dCalibre)) continue;
      vu[j] = gen; dist[j] = dist[i] + 1; file[fin++] = j;
    }
  }
  X.n = fin;
  return fin;
}

// le stock en k du corps marqué : réserves + stocks mobiles + chantiers de ses cellules, plus les trésors de ses cœurs
function stockMarque(monde, org, k) {
  const X = travail(monde), vu = X.vu, gen = X.gen, file = X.file, P = org.P, cap = P.capacite[k], capV = P.capaciteVeine[k];
  const pv = monde.provision[k], phi = monde.phi[k], ch = monde.chantier[k], m = monde.m, vol = monde.vol;
  let s = 0;
  for (let a = 0; a < X.n; a++) { const i = file[a]; s += pv[i] + (cap * m[i] + capV * vol[i]) * phi[i] + ch[i]; }
  const cs = org.etat.coeurs;
  for (let h = 0; h < cs.length; h++) { const c = cs[h].cellule; if (c >= 0 && vu[c] === gen) s += cs[h].tresor[k]; }
  return s;
}

// le plus petit N des colonies du lieu (Infinity sans colonie)
function minColonies(monde) {
  let n = Infinity;
  for (let g = 1; g < monde.etat.gisements.length; g++) if (estColonie(monde, g)) { const N = populationColonie(monde, g); if (N < n) n = N; }
  return n;
}

// cellules du corps marqué dans le rectangle z, et la plus petite distance du chanfrein 5-7 du corps au rectangle
function dansZone(monde, z) {
  const X = travail(monde), file = X.file, L = monde.L;
  let n = 0, d = Infinity;
  for (let a = 0; a < X.n; a++) {
    const i = file[a], x = i % L, y = (i / L) | 0;
    const dx = x < z.x0 ? z.x0 - x : x > z.x1 ? x - z.x1 : 0, dy = y < z.y0 ? z.y0 - y : y > z.y1 ? y - z.y1 : 0;
    if (dx === 0 && dy === 0) n++;
    const c = 7 * Math.min(dx, dy) + 5 * (Math.max(dx, dy) - Math.min(dx, dy));
    if (c < d) d = c;
  }
  X.dZone = d;
  return n;
}

// pôles tenus : gisements hors de exclus, tenus (8 cellules du corps compté, gisement non vide), atteints par un chemin
// d'au plus `rayon` pas dont chaque arête a D ≥ dCalibre (corps marqué avec dCalibre : X.dist)
function polesTenus(monde, org, ob) {
  marquerCorps(monde, org);
  const X = travail(monde), G = monde.etat.gisements, nG = G.length, cG = X.compteG;
  if (!X.okG || X.okG.length < nG) { X.okG = new Uint8Array(nG + 8); X.atteintG = new Uint8Array(nG + 8); }
  const ok = X.okG;
  for (let g = 1; g < nG; g++) ok[g] = cG[g] >= 8 && !G[g].epuise && G[g].reste > 0 && !ob.exclus.includes(g - 1) ? 1 : 0;
  marquerCorps(monde, org, ob.dCalibre);
  const file = X.file, dist = X.dist, gis = monde.gisement, atteint = X.atteintG;
  atteint.fill(0);
  for (let a = 0; a < X.n; a++) { const i = file[a], g = gis[i]; if (g > 0 && ok[g] === 1 && dist[i] <= ob.rayon) atteint[g] = 1; }
  let n = 0;
  for (let g = 1; g < nG; g++) n += atteint[g];
  return n;
}

// la cellule i est-elle hors du disque z (dx² + dy² > rayon², § 2.4) ?
function horsDisque(i, L, z) { const dx = i % L - z.cx, dy = ((i / L) | 0) - z.cy; return dx * dx + dy * dy > z.rayon * z.rayon; }

// la longueur du plus court chemin à pied de la cellule c au premier pas hors du disque, « entre les murs » (§ 2.4) : 8
// voisines, un pas fermé par un mur seulement (une diagonale l'est si l'une de ses deux cellules de coin est un mur, comme
// dans ouverte), aucun organisme ne barre le chemin ; 0 si c est déjà hors du disque, −1 si aucun chemin n'existe
// (contre-épreuve de L1, D1 : le parcours passait par ouverte(), qu'une branche du joueur coupée en travers d'un couloir
// fermait, et « aucun chemin » se lisait comme une victoire)
function longueurSortie(monde, c, z) {
  if (c < 0) return -1;
  const L = monde.L;
  if (horsDisque(c, L, z)) return 0;
  const X = travail(monde), gen = generation(X), vu = X.vu, file = X.file, dist = X.dist;
  const { mur, voisin, pasX, pasY } = monde;
  let debut = 0, fin = 0;
  vu[c] = gen; dist[c] = 0; file[fin++] = c;
  while (debut < fin) {
    const i = file[debut++];
    for (let d = 0; d < 8; d++) {
      const j = i + voisin[d];
      if (vu[j] === gen || (mur[j] | mur[i + pasX[d]] | mur[i + pasY[d]]) !== 0) continue;
      if (horsDisque(j, L, z)) return dist[i] + 1;
      vu[j] = gen; dist[j] = dist[i] + 1; file[fin++] = j;
    }
  }
  return -1;
}

const extraitTotal = org => { const c = org.etat.cumul.extraitGisement; let s = 0; for (let k = 0; k < c.length; k++) s += c[k]; return s; };
const millieme = x => Math.round(1000 * x);

/** À l'entrée du lieu : l'état neuf du type (preparerObjectif). */
export function preparerActeII(monde, L) {
  const o = L.objectif, E = L.etatObjectif, org = monde.organismes[1];
  if (o.type === 'rive' || o.type === 'poles') { E.tenus = 0; E.debut = -1; }
  if (o.type === 'rive') { E.d0 = 0; if (org !== undefined) { marquerCorps(monde, org); dansZone(monde, o.zone); E.d0 = travail(monde).dZone; } }
  if (o.type === 'sain') E.iotaMax = 0;
  if (o.type === 'sortie') { const H = org !== undefined ? coeurDeDepart(org) : null; E.l0 = H === null ? 0 : Math.max(0, longueurSortie(monde, H.cellule, o.zone)); }
  if (o.type === 'revenu') { E.revenus = [0.5, 0, 0, 0, 0, 0]; E.revenus[0] = 0; E.cumul0 = org !== undefined ? extraitTotal(org) : 0; }
}

// le compteur de suite (rive, poles) : tenus = tic − premier tic tenu de la suite ; 0 dès qu'une évaluation manque
function suite(E, tient, tic) {
  if (tient) { if (E.debut < 0) E.debut = tic; E.tenus = tic - E.debut; }
  else { E.debut = -1; E.tenus = 0; }
}

/**
 * L'évaluation (tic ≡ 0) d'un objectif de l'acte II : range le progrès (millièmes, 999 au plus avant l'issue) dans
 * L.etatObjectif.progres et rend 0, 1, ou le code de la cause de perte (voir l'en-tête).
 */
export function evaluerActeII(monde, L, org) {
  const o = L.objectif, E = L.etatObjectif, tic = monde.tic;
  let issue = 0, av = 0;
  switch (o.type) {
    case 'stock': {
      marquerCorps(monde, org);
      const S = stockMarque(monde, org, o.k), N = minColonies(monde);
      av = 0.5 * Math.min(1, S / o.quantite) + 0.5 * (N === Infinity || o.colonies <= 0 ? 1 : Math.min(1, N / o.colonies));
      if (tic >= o.a) issue = S < o.quantite ? CAUSES_PERTE.stockInsuffisant : N !== Infinity && !(N > o.colonies) ? CAUSES_PERTE.colonieSousSeuil : 1;
      break;
    }
    case 'rive': {
      marquerCorps(monde, org);
      const n = dansZone(monde, o.zone);
      suite(E, n >= o.cellules, tic);
      const d = travail(monde).dZone;
      av = n === 0 ? (E.d0 > 0 ? 0.5 * Math.max(0, 1 - d / E.d0) : 0) : 0.5 + 0.5 * Math.min(1, E.tenus / o.duree) * Math.min(1, n / o.cellules);
      if (E.tenus >= o.duree) issue = 1;
      break;
    }
    case 'sain': {
      const H = coeurDeDepart(org);
      if (H === null) { issue = CAUSES_PERTE.coeurDepartMort; break; }
      const iota = monde.iota !== undefined ? monde.iota[H.cellule] : 0;
      if (iota > E.iotaMax) E.iotaMax = iota;
      if (iota >= o.iota1000 / 1000) { issue = CAUSES_PERTE.fievreAuCoeur; break; }
      marquerCorps(monde, org);
      const S = stockMarque(monde, org, o.k);
      av = Math.min(1, tic / o.a) * Math.min(1, S / o.quantite);
      if (tic >= o.a) issue = S >= o.quantite ? 1 : CAUSES_PERTE.stockInsuffisant;
      break;
    }
    case 'poles': {
      const n = polesTenus(monde, org, o);
      suite(E, n >= o.n, tic);
      av = 0.5 * Math.min(1, n / o.n) + 0.5 * Math.min(1, E.tenus / o.duree);
      if (E.tenus >= o.duree) issue = 1;
      break;
    }
    case 'sortie': {
      const H = coeurDeDepart(org);
      if (H === null) { issue = CAUSES_PERTE.coeurDepartMort; break; }
      // la victoire se décide par la position de la cellule du cœur de départ, jamais par la longueur du chemin : un
      // chemin introuvable (l < 0) n'avance rien et ne gagne pas
      if (horsDisque(H.cellule, monde.L, o.zone)) { issue = 1; break; }
      const l = longueurSortie(monde, H.cellule, o.zone);
      av = E.l0 > 0 && l >= 0 ? Math.max(0, 1 - l / E.l0) : 0;
      if (o.avant !== undefined && tic >= o.avant) issue = CAUSES_PERTE.objectifManque;
      break;
    }
    case 'revenu': {
      const tot = extraitTotal(org), r = Math.floor(tic / RONDE), R = (tot - E.cumul0) / POULS_PAR_RONDE;
      if (tic > 0 && tic % RONDE === 0) {
        // la fin de la ronde r : R(r), puis l'issue au premier tic de la ronde `ronde` + 1 (en millièmes entiers)
        if (r >= 1 && r <= 6) E.revenus[r - 1] = R;
        E.cumul0 = tot;
        if (r === o.ronde) {
          const ref = Math.max(millieme(E.revenus[o.rondeRef - 1]), 100 * o.plancher10);
          issue = millieme(R) * 1000 >= o.part1000 * ref ? 1 : CAUSES_PERTE.revenuEffondre;
        }
      }
      av = avancementRevenu(monde, L, org);
      break;
    }
  }
  const progres = issue === 1 ? 1000 : Math.min(999, Math.max(0, Math.floor(1000 * av)));
  if (E.progres !== progres || E.depuis < 0) E.depuis = tic;
  E.progres = progres; E.compte++;
  return issue;
}

function avancementRevenu(monde, L, org) {
  const o = L.objectif, E = L.etatObjectif, ref = Math.max(E.revenus[o.rondeRef - 1], o.plancher10 / 10);
  const enCours = Math.floor(monde.tic / RONDE) + 1, R = (extraitTotal(org) - E.cumul0) / POULS_PAR_RONDE;
  if (!(ref > 0)) return 0;
  if (enCours < o.ronde) return 0.5 * Math.min(1, R / ref);
  return Math.min(1, R / ((o.part1000 / 1000) * ref));
}

/** L'avancement de goal() (dans [0 ; 0,999] avant l'issue) : le progrès de la dernière évaluation, en millièmes. */
export function avancementActeII(monde, L, ob) {
  if (L === null || ob !== L.objectif) return 0;
  return Math.min(MAX_AV, L.etatObjectif.progres / 1000);
}
