// Des trames d'Éveil fabriquées pour les tests de l'interface (lot B) : la boîte ronde du § 4.1 (104 × 104, centre (52, 52),
// rayon 50), un corps, des gisements révélés, des taches, des épingles, des cœurs et des structures dont l'empreinte
// remplit le champ 4. Sans monde ni logique : tout passe par fabriquerTrame (tests/aides/fabrique-trame.mjs).
import { fabriquerTrame } from './fabrique-trame.mjs';
import { TYPES_STRUCTURE, cleSelection } from '../../src/logique/trame-format.js';
import { creerAlea } from '../../src/logique/alea.js';

export const W = 104, H = 104, CX = 52, CY = 52, RAYON = 50;
/** Les flocons d'Éveil (§ 4.2) : numéro, centre, matière de départ. */
export const FLOCONS = Object.freeze([
  { numero: 0, x: 52, y: 52, total: 299 }, { numero: 1, x: 68, y: 52, total: 234 }, { numero: 2, x: 72, y: 30, total: 481 },
  { numero: 3, x: 10, y: 52, total: 1196 }, { numero: 4, x: 27, y: 77, total: 481 },
]);

const libre = (x, y) => (x - CX) ** 2 + (y - CY) ** 2 <= RAYON * RAYON;

/** Les n cellules libres les plus proches de (x, y), rangées par (dx² + dy², indice) : la goutte du § 4.3. */
export function goutte(x, y, n = 40) {
  const cellules = [];
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (libre(i, j)) cellules.push([i, j, (i - x) ** 2 + (j - y) ** 2, j * W + i]);
  cellules.sort((a, b) => a[2] - b[2] || a[3] - b[3]);
  return cellules.slice(0, n).map(([i, j]) => [i, j]);
}

/** (T2b-4, décision 193 c) `n` parts de cinq cellules, loin du corps : l'écran compte un corps délié dès cinq cellules (delies.js), et le champ 13 seul (`delie`) ne lui suffit plus. */
export const partsDeliees = n => Array.from({ length: n }, (_, k) => segment(40, 6 + 4 * k, 44, 6 + 4 * k)).flat();
/** Les cellules d'un segment de (x0, y0) à (x1, y1), pas à pas (une ligne d'une cellule de large, comme un squelette). */
export function segment(x0, y0, x1, y1) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)), cellules = [];
  for (let k = 0; k <= n; k++) cellules.push([Math.round(x0 + (x1 - x0) * k / (n || 1)), Math.round(y0 + (y1 - y0) * k / (n || 1))]);
  return cellules;
}

/** La puce d'une empreinte (§ 3.5) : la cellule la plus proche du barycentre, en entiers, départage par indice. */
export function puce(cellules) {
  const n = cellules.length, sx = cellules.reduce((s, c) => s + c[0], 0), sy = cellules.reduce((s, c) => s + c[1], 0);
  let meilleure = null, cle = Infinity, indice = Infinity;
  for (const [x, y] of cellules) {
    const k = (n * x - sx) ** 2 + (n * y - sy) ** 2, i = y * W + x;
    if (k < cle || (k === cle && i < indice)) { meilleure = [x, y]; cle = k; indice = i; }
  }
  return meilleure;
}

/**
 * La description d'une trame d'Éveil. Options : `corps` (cellules [x, y] du joueur ; la goutte par défaut), `etrangers`
 * (cellules d'autres organismes, [x, y, org]), `gisements` (révélés, au format de la fabrique ; F0 et F1 par défaut),
 * `taches` (F2, F3 et F4 par défaut), `epingles`, `jetons`, `coeurs` ([{ x: 52, y: 52 }] par défaut), `structures` :
 * [{ numero, t, c, cellules, longueur, sursis }] (rangées dans l'ordre de la Sélection ; puce et champ 4 en sont tirés),
 * et tout autre champ de la fabrique (tic, bilan, objectif, evenements…), passé tel quel.
 */
export function descriptionEveil(o = {}) {
  const N = W * H, proprio = new Uint8Array(N);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) proprio[y * W + x] = libre(x, y) ? 0 : 255;
  for (const [x, y] of o.corps ?? goutte(CX, CY)) proprio[y * W + x] = 1;
  for (const [x, y, org] of o.etrangers ?? []) proprio[y * W + x] = org;
  // l'ordre de la Sélection : rang du type, type, numéro (cleSelection de trame-format.js)
  const structures = [...(o.structures ?? [])].map(s => ({ ...s, t: typeof s.t === 'string' ? TYPES_STRUCTURE[s.t] : s.t }))
    .sort((a, b) => cleSelection(a.t, a.numero) - cleSelection(b.t, b.numero));
  const champ4 = new Uint8Array(N);
  structures.forEach((s, r) => { for (const [x, y] of s.cellules) if (champ4[y * W + x] === 0) champ4[y * W + x] = r + 1; });
  // révélé : à 12 cellules au plus (à vol d'oiseau, ici) d'une cellule du joueur, hors des murs
  const revele = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    if (proprio[i] !== 1) continue;
    const x = i % W, y = (i - x) / W;
    for (let b = Math.max(0, y - 12); b <= Math.min(H - 1, y + 12); b++) for (let a = Math.max(0, x - 12); a <= Math.min(W - 1, x + 12); a++)
      if ((a - x) ** 2 + (b - y) ** 2 <= 144 && proprio[b * W + a] !== 255) revele[b * W + a] = 1;
  }
  const { corps: _c, etrangers: _e, structures: _s, gisements, taches, coeurs, ...reste } = o;
  return {
    W, H, proprio, revele, resteSol: 0, structure: champ4,
    gisements: gisements ?? [
      { numero: 0, x: 52, y: 52, reste: 299, resteInitial: 299 }, { numero: 1, x: 68, y: 52, reste: 234, resteInitial: 234 }],
    taches: taches ?? [{ numero: 2, cx: 72, cy: 30, classe: 1 }, { numero: 3, cx: 10, cy: 52, classe: 2 }, { numero: 4, cx: 27, cy: 77, classe: 1 }],
    coeurs: coeurs ?? [{ x: 52, y: 52 }],
    structures: structures.map(s => {
      const [px, py] = puce(s.cellules);
      return { numero: s.numero, t: s.t, c: s.c ?? 0, x: px, y: py, sursis: !!s.sursis, longueur: s.longueur ?? s.cellules.length };
    }),
    ...reste,
  };
}

/** La trame d'Éveil décrite par les options de descriptionEveil, écrite dans `tampon` (ou un neuf). */
export function trameEveil(o = {}, tampon) { return fabriquerTrame(descriptionEveil(o), tampon); }

// ---------------------------------------------------------------- dix états d'Éveil par graine (J1-18, J1-14)

/** Les flocons que visent les bras, dans l'ordre où le scripté les prend : F1, F2, F4, F3. */
export const ORDRE_BRAS = Object.freeze([1, 2, 4, 3]);
/** Le tic de l'instant k (0 à 9) des états fabriqués. */
export const ticInstant = k => 240 * (k + 1);

const gouttes = new Map();
const goutteDe = n => { if (!gouttes.has(n)) gouttes.set(n, goutte(CX, CY, n)); return gouttes.get(n); };

// le point du bras courbe de (52, 52) à la cible, au paramètre t : une courbe de Bézier quadratique dont le point de
// contrôle s'écarte du milieu de `coude` cellules
function pointBras(cible, coude, t) {
  const dx = cible.x - CX, dy = cible.y - CY, L = Math.hypot(dx, dy), qx = (CX + cible.x) / 2 - coude * dy / L, qy = (CY + cible.y) / 2 + coude * dx / L;
  const u = 1 - t;
  return [u * u * CX + 2 * u * t * qx + t * t * cible.x, u * u * CY + 2 * u * t * qy + t * t * cible.y, qx, qy];
}

// les cellules du squelette d'un bras, de t = 0 à t = p : [x, y, t], sans doublon
function squeletteBras(cible, coude, p) {
  const n = Math.ceil(Math.hypot(cible.x - CX, cible.y - CY) * 3), vues = new Set(), cellules = [];
  for (let k = 0; k <= n; k++) {
    const t = p * k / n, [x, y] = pointBras(cible, coude, t), cx = Math.round(x), cy = Math.round(y);
    if (vues.has(cy * W + cx) || !libre(cx, cy)) continue;
    vues.add(cy * W + cx); cellules.push([cx, cy, t]);
  }
  return cellules;
}

/**
 * Dix états d'Éveil fabriqués pour une graine (options de trameEveil), aux instants k = 0 à 9 (tic 240·(k + 1)), tant que
 * les trames de J1-01 (lot A) n'existent pas :
 * - la goutte grossit (40 + 30k cellules) et lance un bras de 3 cellules de large vers F1, F2, F4 puis F3 : le bras j part
 *   à l'instant 1 + 2j, avance d'un tiers par instant et touche sa cible 3 instants plus tard ; il se courbe d'au plus
 *   4 cellules au gré de la graine ; sur un flocon atteint, le corps couvre un disque de rayon 3 ;
 * - les structures ont des empreintes d'une cellule de large, comme le squelette du J1 : un Tronc (10 + j) le long d'un bras
 *   avancé de moitié, une Avancée (30 + j) à la pointe d'un bras en cours, un Delta (20 + j) en éventail de trois rayons sur
 *   un flocon atteint, une Étoile (40) au centre dès trois bras ;
 * - une épingle (numéro 1 + j) est posée sur la cible de chaque bras en cours, deux au plus (les jetons libres suivent) ;
 * - le cœur est au départ, puis au milieu du premier bras dès l'instant 7 ; il est gonflé dès l'instant 4 ;
 * - un flocon est révélé (champ 7) quand le corps passe à 12 cellules de son centre ; sinon il est montré en tache de
 *   rayon 8, décalée d'au plus 3 cellules au gré de la graine. F0 s'épuise de 35 S par instant, un flocon atteint de 60.
 */
export function etatsEveil(graine) {
  const alea = creerAlea(1000 + graine);
  const coudes = ORDRE_BRAS.map(() => Math.round((alea.suivant() * 2 - 1) * 4));
  const decalages = FLOCONS.map(() => [alea.entier(7) - 3, alea.entier(7) - 3]);
  const etats = [];
  for (let k = 0; k < 10; k++) {
    const corps = new Map(), ajouter = (x, y) => { if (libre(x, y)) corps.set(y * W + x, [x, y]); };
    const nGoutte = 40 + 30 * k, rG = Math.sqrt(nGoutte / Math.PI);
    for (const [x, y] of goutteDe(nGoutte)) ajouter(x, y);
    const structures = [], epingles = [], atteint = [];
    let bras = 0;
    ORDRE_BRAS.forEach((f, j) => {
      const debut = 1 + 2 * j, p = Math.min(1, Math.max(0, (k - debut) / 3)), cible = FLOCONS[f];
      if (k < debut) return;
      if (p < 1) epingles.push({ numero: 1 + j, x: cible.x, y: cible.y, t0: ticInstant(debut - 1) });
      if (p === 0) return;
      bras++;
      const sq = squeletteBras(cible, coudes[j], p);
      for (const [x, y] of sq) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) ajouter(x + dx, y + dy);
      const dehors = sq.filter(([x, y]) => Math.hypot(x - CX, y - CY) > rG + 1);
      const tronc = dehors.filter(c => c[2] <= p - 0.2);
      if (tronc.length >= 4) structures.push({ numero: 10 + j, t: 'tronc', cellules: tronc.map(([x, y]) => [x, y]) });
      if (p < 1) {
        const pointe = dehors.filter(c => c[2] > p - 0.2);
        if (pointe.length >= 2) structures.push({ numero: 30 + j, t: 'avancee', cellules: pointe.map(([x, y]) => [x, y]) });
      } else {
        atteint.push(f);
        for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) if (dx * dx + dy * dy <= 9) ajouter(cible.x + dx, cible.y + dy);
        // l'éventail : trois rayons depuis le point du bras à t = 0,85 vers la cible et ses deux côtés
        const [x0, y0] = pointBras(cible, coudes[j], 0.85), [, , qx, qy] = pointBras(cible, coudes[j], 1);
        const L = Math.hypot(cible.x - qx, cible.y - qy), ux = (cible.x - qx) / L, uy = (cible.y - qy) / L, vues = new Set(), delta = [];
        for (const a of [-0.7, 0, 0.7]) {
          const ex = cible.x + 3 * (ux * Math.cos(a) - uy * Math.sin(a)), ey = cible.y + 3 * (ux * Math.sin(a) + uy * Math.cos(a));
          for (const [x, y] of segment(Math.round(x0), Math.round(y0), Math.round(ex), Math.round(ey)))
            if (libre(x, y) && !vues.has(y * W + x)) { vues.add(y * W + x); delta.push([x, y]); }
        }
        structures.push({ numero: 20 + j, t: 'delta', cellules: delta });
      }
    });
    if (bras >= 3) {
      const vues = new Set([CY * W + CX]), etoile = [[CX, CY]];
      ORDRE_BRAS.forEach((f, j) => {
        const p = Math.min(1, Math.max(0, (k - 1 - 2 * j) / 3));
        if (p > 0) for (const [x, y] of squeletteBras(FLOCONS[f], coudes[j], p)) if (Math.hypot(x - CX, y - CY) <= 2.5 && !vues.has(y * W + x)) { vues.add(y * W + x); etoile.push([x, y]); }
      });
      structures.push({ numero: 40, t: 'etoile', cellules: etoile });
    }
    // le cœur, les flocons révélés (le corps à 12 cellules au plus du centre) et les taches des autres
    const coeur = k >= 7 ? pointBras(FLOCONS[1], coudes[0], 0.5).slice(0, 2).map(Math.round) : [CX, CY];
    const coeurs = [{ x: coeur[0], y: coeur[1], tresor: [k >= 4 ? 60 : 20, 0, 0], plafond: [60, 0, 0] }];
    const cellules = [...corps.values()], gisements = [], taches = [];
    for (const f of FLOCONS) {
      const revele = f.numero <= 1 || cellules.some(([x, y]) => (x - f.x) ** 2 + (y - f.y) ** 2 <= 144);
      const j = ORDRE_BRAS.indexOf(f.numero), arrivee = j < 0 ? -1 : 4 + 2 * j;
      const reste = f.numero === 0 ? f.total - 35 * k : arrivee >= 0 && k > arrivee ? f.total - 60 * (k - arrivee) : f.total;
      if (revele && reste > 0) gisements.push({ numero: f.numero, x: f.x, y: f.y, reste, resteInitial: f.total });
      else if (!revele) taches.push({ numero: f.numero, cx: f.x + decalages[f.numero][0], cy: f.y + decalages[f.numero][1], rayon: 8, classe: f.total >= 1000 ? 2 : 1 });
    }
    etats.push({ tic: ticInstant(k), corps: cellules, structures, epingles, coeurs, gisements, taches, atteint });
  }
  return etats;
}
