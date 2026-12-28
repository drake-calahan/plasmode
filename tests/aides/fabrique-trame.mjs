// Fabrique de trames pour les tests (cahier du J1, § 7.6, B0) : une trame du § 3.5 écrite depuis une description, sans
// monde ni logique. Elle écrit par un DataView, octet par octet en petit-boutiste, aux décalages et colonnes de
// src/logique/trame-format.js : elle ne partage avec le lecteur que cette disposition.
//
// fabriquerTrame(description, tampon?) rend l'ArrayBuffer écrit (celui donné, s'il est assez grand, sinon un neuf de la
// taille de la trame ; la zone de la trame est d'abord remise à zéro). Description (tout est facultatif sauf la maille) :
// - maille : `W` et `H` (pairs), ou `carte` : des chaînes de même longueur, une par rangée ('#' mur, '.' libre, '1' à
//   '4' organisme) ; ou `proprio` : N valeurs (0 libre, 1 à 4, 255 mur). Par défaut : bord en murs, intérieur libre ;
// - en-tête : `tic` (0), `pouls` (floor(tic/60)), `vivantes` (les cellules des organismes 1 à 4 du propriétaire) ;
// - par cellule du joueur (organisme 1 ; 0 ailleurs) : `m` (1), `sat` (1), `jeunesse` (0), `stock` (0), `phi` (0,5),
//   chacun un nombre ou une fonction (x, y, i) ; un tableau de N valeurs est écrit tel quel, sur toutes les cellules ;
// - `structure` : rang par cellule (nombre, fonction ou tableau ; toutes les cellules ; 0) ;
// - `revele` : true (tout), une fonction (x, y, i) → booléen ou un tableau de N (rien par défaut) ; `resteSol` : nombre
//   ou fonction, écrit sur les cellules révélées seulement, ou tableau de N tel quel ;
// - veines : `relier` (true par défaut ; un nombre : la valeur de D) pose D = 1 sur chaque pas ouvert entre deux
//   cellules du joueur (une diagonale est fermée si un de ses coins est un mur ou une cellule étrangère) ; `coupees` :
//   [[x0, y0, x1, y1]], arêtes remises à 0 ; `aretes` : [{ x, y, k, D, Qm }] (k : 0 E, 1 S, 2 SE, 3 SO), valeurs posées ;
//   ou `veines` : 8·N valeurs écrites telles quelles ;
// - `gisements` : [{ numero, x, y, reste, resteInitial = reste, debit = 0, tenu = 0, rayon = 2 }] (32 au plus) ;
// - `taches` : [{ numero, cx, cy, rayon = 8, classe = 1 }] (classe : code ou nom, 32 au plus) ;
// - `epingles` : [{ numero, x, y, type = 1, t0 = 0 }] (type : code ou nom, 6 au plus) ;
// - `jetons` : { libres, verrous : [{ fin = -1, x = -1, y = -1, type = 0 }] } (6 au plus ; libres par défaut :
//   2 − épingles − jetons verrouillés, au moins 0) ;
// - `coeurs` : [{ x, y, tresor = [0, 0, 0], plafond = [60, 0, 0], repu (bits, ou trois booléens), provisoire = false,
//   faim = 0, cible = [-1, -1] }] (4 au plus) ;
// - `bilan` : { S, P, M }, chacun { revenu, entretien, pertes, echanges, surplus, arrondi, ecart } ; `lignes` :
//   { S, P, M }, chacun 8 valeurs ; `delie` : { n, x } ; `objectif` : { id = 0, progres = 0, cible = 0, fin = -1, gisement = -1, etape = -1 } ;
// - `structures` : [{ numero, t, c = 0, x, y, sursis = false, longueur = 0 }] (t et c : rangs ou noms ; 64 au plus,
//   dans l'ordre donné) ; `troncons` : [{ x0, y0, x1, y1, debit = 0, classe = 1 }] (256 au plus) ;
// - `evenements` : [{ type, a1 = 0, a2 = 0, a3 = 0 }] (type : code ou nom ; 32 au plus) ;
// - champs 20 à 35 du J2 (cahier du jalon 2, § 3.5 ; ajout du lot I, tâche I0) : `j2`, un objet dont chaque clé est le nom
//   d'une partie de trame-format.js (territoire, contact, fantome, souches, intentionsAutres, feuilles, observateur,
//   annonces, poussees, mercisCicatrices, tableauBord, pioche, apercusCartes, pause, additionFantome, structuresAutres,
//   marques, profilFin, contactIndices, contactForces, epinglesJetons). Une partie par cellule (territoire, contact,
//   fantome) prend un nombre, une fonction (x, y, i) ou un tableau de N valeurs ; une autre partie prend une liste de
//   lignes, chacune une liste de valeurs dans l'ordre des colonnes (les colonnes absentes à 0), ou un tableau à plat de
//   toutes ses valeurs. Sans description, les lignes des listes dont la ligne vide commence par VIDE (souches,
//   intentionsAutres, mercisCicatrices, structuresAutres, contactIndices, et les épingles de epinglesJetons) portent VIDE.
// - champs 36 à 38 de l'acte II (cahier du jalon 3, partie 1 § 5.4 ; ajout du lot I1, J3-85) : `j3`, un objet aux clés
//   `cellulesP` (une fonction (x, y, i) → [mt, sat, stock], écrite sur les cellules du joueur seulement, ou un tableau de
//   3·N valeurs écrit tel quel), `tissus` (un nombre ou une fonction (x, y, i), sur les cellules du joueur seulement, ou
//   un tableau de N valeurs) et `retenue` (une liste de 32 lignes au plus, chacune [cran, plafond, colonie, équilibre,
//   épuisement, prévu, N* de Cueillir, de Récolter, de Piller] (les trois dernières depuis la tâche I1b, décision 82 d ;
//   une colonne non donnée vaut −1), null pour une ligne vide). Sans description, chaque ligne du champ 38 porte −1 partout, comme une
//   trame écrite sans colonie (trame.js, ecrireJ3) ; les champs 36 et 37 valent 0. Champs 43 à 45 (lot I2) : `selHab`
//   (un nombre, une fonction (x, y, i) ou un tableau de N valeurs, sur toutes les cellules), `objectifActe` et
//   `apercuActe` (une ligne de 8 entiers au plus) ; sans description, 0. Les champs 39 à 42 valent 0. Champ 46 (lot
//   I2b, décision 92 e) : `autodigestion`, une ligne de 3 nombres au plus (la perte du dernier pouls, par nutriment).
//   Champ 39 (lot I4, J3-85) : `relations`, une liste de 4 lignes au plus (organismes 2 à 5), chacune de 19 entiers au
//   plus dans l'ordre des colonnes RL_* (les colonnes non données à 0) ; null, ou une ligne non donnée : 0 partout, comme
//   une ligne sans organisme (troc.js, ecrireRelations).
// - champ 50 du sprint S1 (docs/v2/s1/SPEC.md § 3.1 ; ajout du lot S1-1a) : `s1`, un objet de clé `ordres`, une liste de 6
//   lignes au plus (une par épingle, dans l'ordre d'`epingles`), chacune de 17 entiers au plus dans l'ordre des colonnes
//   OR_* ; les colonnes non données, et les lignes non données, sont celles d'une ligne vide de trame.js : 0 partout, −1
//   aux jalons (x1 à y4) et à `reste`.
//   Clés `echeances` (champ 48, lot S1-1c : 8 lignes au plus de 6 entiers au plus, colonnes EC_*) et `budget` (champ 49 :
//   une ligne de 8 nombres au plus, colonnes BP_*) ; ce qui n'est pas donné vaut 0, comme dans une trame sans échéance.
//   Clé `vivres` (champ 51, décision 162 e : une ligne de 6 entiers au plus, colonnes VI_*) ; ce qui n'est pas donné vaut −1.
//   Clé `coups` (champ 54, décision 194 d : une ligne de 9 entiers au plus, colonnes CJ_*) ; ce qui n'est pas donné vaut −1.
//   Clé `comptes` (champ 55, décision 194 b : une ligne de 44 nombres au plus, colonnes CG_*) ; ce qui n'est pas donné vaut 0.
//   Clé `chemins` (champ 52, décision 172 c : 4 lignes au plus de 9 entiers au plus, colonnes CM_*) ; sans elle, celui de chaque cœur qui a une
//   `cible`, sur la carte (chemin-coeur.mjs). Clé `cheminsPoussee` (champ 56, décision 182 c : la Poussée en cours, puis l'aperçu, 30 entiers au plus, colonnes PP_*) ; 0 sans elle.
//   Clé `passages` (champ 59, décision 199 b : 6 lignes au plus de 18 entiers au plus, colonnes PS_*) ; ce qui n'est pas donné vaut −1.
//   Clés `repas` (champ 57, décision 218 : `{ case : valeur }`, RP_*), `repasFlocons` (lignes de 3 entiers, RF_* ; −1 sans) et `repasPhrase` (un nombre, PHRASES_LAME).
//   Clé `traitsAnnonces` (champ 61, décision 224 d : lignes de 6 nombres, TC_* ; −1 sans).
//   Clé `porteeLame` (champ 53 : un nombre, une fonction (x, y, i) ou un tableau de N octets, PL_*) ; sans elle, celle de la carte (portee-lame.mjs).
// Une liste trop longue, une carte mal formée ou un nom inconnu lèvent une RangeError.
//
// descriptionDuMonde(monde) rend la description de l'état d'un monde que la distance d'écran lit : maille, tic,
// propriétaire (255 aux murs) et D des arêtes du joueur.
import {
  disposition, CE_M, CE_SAT, CE_JEUNESSE, CE_STOCK, VE_D, VE_QM, ARETE_DX, ARETE_DY, GI_LIGNES, TA_LIGNES, EP_LIGNES, JE_PREMIER,
  JE_LARGEUR, JE_LIGNES, CO_LIGNES, ST_LIGNES, TR_LIGNES, EV_LIGNES, PROPRIO_MUR, JOUEUR, VIDE, REPU_PROVISOIRE, EVENEMENTS,
  TYPES_EPINGLE, CLASSES_TACHE, CLASSES_TRONCON, TYPES_STRUCTURE, CLASSES_STRUCTURE, NUTRIMENTS, coderTenu, coderStructure, coderEtat,
} from '../../src/logique/trame-format.js';

import { ATTENTE_FOIS } from '../../src/logique/intention.js';
import { porteeLameDe } from './portee-lame.mjs';
import { cellulesDuChemin, ligneDuChemin } from './chemin-coeur.mjs';

const BILAN = ['revenu', 'entretien', 'pertes', 'echanges', 'surplus', 'arrondi', 'ecart'];

function code(table, v, quoi) {
  if (typeof v === 'number') return v;
  if (typeof v === 'string' && Object.hasOwn(table, v)) return table[v];
  throw new RangeError(`fabrique : ${quoi} inconnu : ${v}`);
}

function liste(l, max, quoi) {
  const t = l ?? [];
  if (t.length > max) throw new RangeError(`fabrique : ${t.length} ${quoi}, ${max} au plus`);
  return t;
}

const estTableau = v => Array.isArray(v) || ArrayBuffer.isView(v);
const valeur = (v, x, y, i) => (typeof v === 'function' ? v(x, y, i) : v);

function lireCarte(carte, W, H) {
  const h = carte.length, w = h > 0 ? carte[0].length : 0;
  if ((W !== undefined && W !== w) || (H !== undefined && H !== h)) throw new RangeError(`fabrique : carte de ${w} × ${h}, maille ${W} × ${H}`);
  const proprio = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    if (carte[y].length !== w) throw new RangeError(`fabrique : la rangée ${y} de la carte n'a pas ${w} caractères`);
    for (let x = 0; x < w; x++) {
      const c = carte[y][x];
      if (c === '#') proprio[y * w + x] = PROPRIO_MUR;
      else if (c === '.') proprio[y * w + x] = 0;
      else if (c >= '1' && c <= '4') proprio[y * w + x] = c.charCodeAt(0) - 48;
      else throw new RangeError(`fabrique : caractère inconnu dans la carte : « ${c} »`);
    }
  }
  return { W: w, H: h, proprio };
}

/** Écrit la trame décrite par `d` dans `tampon` (ou un ArrayBuffer neuf) et le rend. */
export function fabriquerTrame(d, tampon) {
  let W = d.W, H = d.H, proprio;
  if (d.carte) ({ W, H, proprio } = lireCarte(d.carte, W, H));
  const D = disposition(W, H), N = D.N, P = D.parties;
  if (!proprio) {
    proprio = new Uint8Array(N);
    if (d.proprio) {
      if (d.proprio.length !== N) throw new RangeError(`fabrique : proprio de ${d.proprio.length} valeurs, N = ${N}`);
      proprio.set(d.proprio);
    } else {
      for (let x = 0; x < W; x++) { proprio[x] = PROPRIO_MUR; proprio[(H - 1) * W + x] = PROPRIO_MUR; }
      for (let y = 0; y < H; y++) { proprio[y * W] = PROPRIO_MUR; proprio[y * W + W - 1] = PROPRIO_MUR; }
    }
  }
  const t = tampon ?? new ArrayBuffer(D.taille);
  if (!(t instanceof ArrayBuffer)) throw new TypeError('fabrique : le tampon est un ArrayBuffer');
  if (t.byteLength < D.taille) throw new RangeError(`fabrique : tampon de ${t.byteLength} octets, la trame en fait ${D.taille}`);
  new Uint8Array(t, 0, D.taille).fill(0);
  const o = new DataView(t);
  const u8 = (p, r, v) => o.setUint8(P[p].decalage + r, v);
  const i16 = (p, r, v) => o.setInt16(P[p].decalage + 2 * r, v, true);
  const i32 = (p, r, v) => o.setInt32(P[p].decalage + 4 * r, v, true);
  const u32 = (p, r, v) => o.setUint32(P[p].decalage + 4 * r, v, true);
  const f32 = (p, r, v) => o.setFloat32(P[p].decalage + 4 * r, v, true);

  // 1. En-tête.
  let vivantes = 0;
  for (let i = 0; i < N; i++) if (proprio[i] >= 1 && proprio[i] <= 4) vivantes++;
  const tic = d.tic ?? 0;
  u32('entete', 0, tic); u32('entete', 1, d.pouls ?? Math.floor(tic / 60)); u32('entete', 2, W); u32('entete', 3, H);
  u32('entete', 4, d.vivantes ?? vivantes);

  // 2, 3, 4, 6, 19. Champs par cellule.
  const joueur = i => proprio[i] === JOUEUR;
  const parJoueur = (v, defaut, ecrire) => {
    for (let i = 0; i < N; i++) {
      const x = i % W, y = (i - x) / W;
      if (estTableau(v)) ecrire(i, v[i]);
      else if (joueur(i)) ecrire(i, v === undefined ? defaut : valeur(v, x, y, i));
    }
  };
  parJoueur(d.m, 1, (i, v) => f32('cellules', 4 * i + CE_M, v));
  parJoueur(d.sat, 1, (i, v) => f32('cellules', 4 * i + CE_SAT, v));
  parJoueur(d.jeunesse, 0, (i, v) => f32('cellules', 4 * i + CE_JEUNESSE, v));
  parJoueur(d.stock, 0, (i, v) => f32('cellules', 4 * i + CE_STOCK, v));
  parJoueur(d.phi, 0.5, (i, v) => f32('phi', i, v));
  const revele = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    const x = i % W, y = (i - x) / W;
    u8('proprio', i, proprio[i]);
    if (d.structure !== undefined) u8('structure', i, estTableau(d.structure) ? d.structure[i] : valeur(d.structure, x, y, i));
    revele[i] = d.revele === true ? 1 : estTableau(d.revele) ? (d.revele[i] ? 1 : 0) : typeof d.revele === 'function' ? (d.revele(x, y, i) ? 1 : 0) : 0;
    u8('revele', i, revele[i]);
    if (estTableau(d.resteSol)) f32('resteSol', i, d.resteSol[i]);
    else if (d.resteSol !== undefined && revele[i]) f32('resteSol', i, valeur(d.resteSol, x, y, i));
  }

  // 5. Veines.
  if (d.veines) {
    if (d.veines.length !== 8 * N) throw new RangeError(`fabrique : veines de ${d.veines.length} valeurs, 8·N = ${8 * N}`);
    for (let r = 0; r < 8 * N; r++) f32('veines', r, d.veines[r]);
  } else {
    const relier = d.relier ?? true, Dr = typeof relier === 'number' ? relier : 1;
    const bloque = (x, y) => proprio[y * W + x] === PROPRIO_MUR || (proprio[y * W + x] !== 0 && proprio[y * W + x] !== JOUEUR);
    if (relier !== false) for (let i = 0; i < N; i++) {
      if (!joueur(i)) continue;
      const x = i % W, y = (i - x) / W;
      for (let k = 0; k < 4; k++) {
        const nx = x + ARETE_DX[k], ny = y + ARETE_DY[k];
        if (nx < 0 || nx >= W || ny >= H || !joueur(ny * W + nx)) continue;
        if (k >= 2 && (bloque(nx, y) || bloque(x, ny))) continue;
        f32('veines', 8 * i + VE_D + k, Dr);
      }
    }
    for (const [x0, y0, x1, y1] of d.coupees ?? []) {
      let [ax, ay, bx, by] = [x0, y0, x1, y1];
      if (by < ay || (by === ay && bx < ax)) [ax, ay, bx, by] = [x1, y1, x0, y0];
      const k = [0, 1, 2, 3].find(k => bx - ax === ARETE_DX[k] && by - ay === ARETE_DY[k]);
      if (k === undefined) throw new RangeError(`fabrique : (${x0}, ${y0}) et (${x1}, ${y1}) ne sont pas voisines`);
      f32('veines', 8 * (ay * W + ax) + VE_D + k, 0); f32('veines', 8 * (ay * W + ax) + VE_QM + k, 0);
    }
    for (const a of d.aretes ?? []) {
      const i = a.y * W + a.x;
      if (a.D !== undefined) f32('veines', 8 * i + VE_D + a.k, a.D);
      if (a.Qm !== undefined) f32('veines', 8 * i + VE_QM + a.k, a.Qm);
    }
  }

  // 7. Gisements révélés.
  const gisements = liste(d.gisements, GI_LIGNES, 'gisements');
  for (let r = 0; r < GI_LIGNES; r++) {
    const g = gisements[r], b = 7 * r;
    if (!g) { f32('gisements', b, VIDE); continue; }
    const reste = g.reste ?? 0;
    [g.numero, g.x, g.y, reste, g.resteInitial ?? reste, g.debit ?? 0, coderTenu(g.tenu ?? 0, g.rayon ?? 2)].forEach((v, c) => f32('gisements', b + c, v));
  }
  // 8. Taches floues.
  const taches = liste(d.taches, TA_LIGNES, 'taches');
  for (let r = 0; r < TA_LIGNES; r++) {
    const a = taches[r], b = 5 * r;
    if (!a) { i16('taches', b, VIDE); continue; }
    [a.numero, a.cx, a.cy, a.rayon ?? 8, code(CLASSES_TACHE, a.classe ?? 1, 'classe de tache')].forEach((v, c) => i16('taches', b + c, v));
  }
  // 9. Épingles.
  const epingles = liste(d.epingles, EP_LIGNES, 'épingles');
  for (let r = 0; r < EP_LIGNES; r++) {
    const e = epingles[r], b = 5 * r;
    if (!e) { i32('epingles', b, VIDE); continue; }
    [e.numero, e.x, e.y, code(TYPES_EPINGLE, e.type ?? 1, 'type d\'épingle'), e.t0 ?? 0].forEach((v, c) => i32('epingles', b + c, v));
  }
  // 10. Jetons.
  const jetons = d.jetons ?? {}, verrous = liste(jetons.verrous, JE_LIGNES, 'jetons');
  const verrouilles = verrous.filter(v => (v.fin ?? -1) >= 0).length;
  i32('jetons', 0, jetons.libres ?? Math.max(0, 2 - epingles.length - verrouilles));
  for (let j = 0; j < JE_LIGNES; j++) {
    const v = verrous[j] ?? {}, b = JE_PREMIER + j * JE_LARGEUR;
    [v.fin ?? -1, v.x ?? -1, v.y ?? -1, code(TYPES_EPINGLE, v.type ?? 0, 'type de cible')].forEach((w, c) => i32('jetons', b + c, w));
  }
  // 11. Cœurs.
  const coeurs = liste(d.coeurs, CO_LIGNES, 'cœurs');
  for (let r = 0; r < CO_LIGNES; r++) {
    const c = coeurs[r], b = 12 * r;
    if (!c) { f32('coeurs', b, VIDE); continue; }
    const tresor = c.tresor ?? [0, 0, 0], plafond = c.plafond ?? [60, 0, 0], cible = c.cible ?? [-1, -1];
    let repu = Array.isArray(c.repu) ? c.repu.reduce((s, v, k) => s + (v ? 1 << k : 0), 0) : (c.repu ?? 0);
    if (c.provisoire) repu |= REPU_PROVISOIRE;
    [c.x, c.y, ...tresor, ...plafond, repu, c.faim ?? 0, ...cible].forEach((v, k) => f32('coeurs', b + k, v));
  }
  // 12, 18. Bilan du pouls et lignes du bilan.
  NUTRIMENTS.forEach((n, k) => {
    const bl = d.bilan?.[n] ?? {}, li = d.lignes?.[n] ?? [];
    BILAN.forEach((nom, c) => f32('bilan', 7 * k + c, bl[nom] ?? 0));
    for (let c = 0; c < 8; c++) f32('lignes', 8 * k + c, li[c] ?? 0);
  });
  // 13, 14. Délié et objectif.
  i32('delieN', 0, d.delie?.n ?? 0); f32('delieX', 0, d.delie?.x ?? 0);
  const ob = d.objectif ?? {};
  // (lot U1a du J3, U1-3) les colonnes OB_GISEMENT et OB_ETAPE, −1 par défaut
  [ob.id ?? 0, ob.progres ?? 0, ob.cible ?? 0, ob.fin ?? -1, ob.gisement ?? -1, ob.etape ?? -1].forEach((v, c) => i32('objectif', c, v));
  // 15. Structures visibles.
  const structures = liste(d.structures, ST_LIGNES, 'structures');
  for (let r = 0; r < ST_LIGNES; r++) {
    const s = structures[r], b = 5 * r;
    if (!s) { i32('structures', b, VIDE); continue; }
    const ty = code(TYPES_STRUCTURE, s.t, 'type de structure');
    const cl = typeof s.c === 'string' ? CLASSES_STRUCTURE[ty].indexOf(s.c) : (s.c ?? 0);
    if (cl < 0 || cl >= CLASSES_STRUCTURE[ty].length) throw new RangeError(`fabrique : classe ${s.c} du type ${s.t}`);
    [s.numero, coderStructure(ty, cl), s.x, s.y, coderEtat(!!s.sursis, s.longueur ?? 0)].forEach((v, c) => i32('structures', b + c, v));
  }
  // 16. Tronçons épais.
  const troncons = liste(d.troncons, TR_LIGNES, 'tronçons');
  for (let r = 0; r < TR_LIGNES; r++) {
    const a = troncons[r], b = 6 * r;
    if (!a) { f32('troncons', b, VIDE); continue; }
    [a.x0, a.y0, a.x1, a.y1, a.debit ?? 0, code(CLASSES_TRONCON, a.classe ?? 1, 'classe de tronçon')].forEach((v, c) => f32('troncons', b + c, v));
  }
  // 17. Événements du tic (une ligne vide a le type 0).
  const evenements = liste(d.evenements, EV_LIGNES, 'événements');
  evenements.forEach((e, r) => [code(EVENEMENTS, e.type, 'événement'), e.a1 ?? 0, e.a2 ?? 0, e.a3 ?? 0].forEach((v, c) => i32('evenements', 4 * r + c, v)));
  // 20 à 35. Champs du J2 : lignes vides par défaut, puis ce que décrit `j2`.
  const ecrire = (p, r, v) => {
    const ty = P[p].type;
    if (ty === 'Uint8') o.setUint8(P[p].decalage + r, v);
    else if (ty === 'Uint16') o.setUint16(P[p].decalage + 2 * r, v, true);
    else if (ty === 'Int32') o.setInt32(P[p].decalage + 4 * r, v, true);
    else if (ty === 'Float32') o.setFloat32(P[p].decalage + 4 * r, v, true);
    else throw new RangeError(`fabrique : type ${ty}`);
  };
  for (const p of ['souches', 'intentionsAutres', 'mercisCicatrices', 'structuresAutres', 'contactIndices']) {
    for (let r = 0; r < P[p].lignes; r++) ecrire(p, r * P[p].largeur, VIDE);
  }
  for (let r = 0; r < 6; r++) ecrire('epinglesJetons', 3 * r, VIDE);
  // (champ 38 de l'acte II : −1 partout sans colonie, comme la trame écrite ; lot I1)
  for (let r = 0; r < P.retenue.nombre; r++) ecrire('retenue', r, -1);
  for (let r = 6; r < 12; r++) ecrire('epinglesJetons', 3 * r + 1, -1);
  for (const [p, v] of Object.entries(d.j2 ?? {})) {
    if (!Object.hasOwn(P, p) || D.champs.findIndex(c => c.parties.some(q => q.nom === p)) < 19) throw new RangeError(`fabrique : partie du J2 inconnue : ${p}`);
    const q = P[p];
    if (p === 'territoire' || p === 'contact' || p === 'fantome') {
      for (let i = 0; i < N; i++) {
        const x = i % W, y = (i - x) / W;
        ecrire(p, i, estTableau(v) ? v[i] : valeur(v, x, y, i));
      }
    } else if (Array.isArray(v) && v.length > 0 && Array.isArray(v[0])) {
      if (v.length > q.lignes) throw new RangeError(`fabrique : ${v.length} lignes de ${p}, ${q.lignes} au plus`);
      v.forEach((ligne, r) => {
        if (ligne === null) return;
        if (ligne.length > q.largeur) throw new RangeError(`fabrique : ligne de ${ligne.length} valeurs dans ${p}, ${q.largeur} au plus`);
        for (let c = 0; c < q.largeur; c++) ecrire(p, r * q.largeur + c, ligne[c] ?? 0);
      });
    } else {
      if (v.length > q.nombre) throw new RangeError(`fabrique : ${v.length} valeurs de ${p}, ${q.nombre} au plus`);
      for (let r = 0; r < v.length; r++) ecrire(p, r, v[r]);
    }
  }
  // 36 à 38. Champs de l'acte II (lot I1, J3-85).
  const j3 = d.j3 ?? {};
  // (lot I2 : selHab, objectifActe et apercuActe, champs 43 à 45 ; les champs 39 à 42 restent à 0)
  // (lot I2b : autodigestion, champ 46)
  // (lot I3 : phage, champ 40, un nombre, une fonction (x, y, i) ou un tableau de N octets, sur toutes les cellules ;
  // sitesOrgane, champ 41, une liste de 32 lignes de 16 entiers au plus (null : ligne vide, −1 en colonne piste et 0
  // ailleurs ; les lignes non données, vides de même))
  // (lot I4 : relations, champ 39 ; forme d'avant de la liste des clés : sans 'relations')
  for (const cle of Object.keys(j3)) if (!['cellulesP', 'tissus', 'retenue', 'selHab', 'objectifActe', 'apercuActe', 'autodigestion', 'phage', 'sitesOrgane', 'relations'].includes(cle)) throw new RangeError(`fabrique : champ de l'acte II inconnu : ${cle}`);
  if (j3.cellulesP !== undefined) {
    const v = j3.cellulesP;
    if (estTableau(v)) {
      if (v.length !== 3 * N) throw new RangeError(`fabrique : cellulesP de ${v.length} valeurs, 3·N = ${3 * N}`);
      for (let r = 0; r < 3 * N; r++) ecrire('cellulesP', r, v[r]);
    } else for (let i = 0; i < N; i++) {
      if (!joueur(i)) continue;
      const x = i % W, y = (i - x) / W, l = v(x, y, i);
      for (let c = 0; c < 3; c++) ecrire('cellulesP', 3 * i + c, l[c] ?? 0);
    }
  }
  if (j3.tissus !== undefined) {
    const v = j3.tissus;
    if (estTableau(v)) {
      if (v.length !== N) throw new RangeError(`fabrique : tissus de ${v.length} valeurs, N = ${N}`);
      for (let i = 0; i < N; i++) ecrire('tissus', i, v[i]);
    } else for (let i = 0; i < N; i++) if (joueur(i)) { const x = i % W, y = (i - x) / W; ecrire('tissus', i, valeur(v, x, y, i)); }
  }
  if (j3.retenue !== undefined) {
    const lignesRe = liste(j3.retenue, P.retenue.lignes, 'lignes de la Retenue');
    lignesRe.forEach((l, r) => {
      if (l === null) return;
      if (l.length > P.retenue.largeur) throw new RangeError(`fabrique : ligne de ${l.length} valeurs dans retenue, ${P.retenue.largeur} au plus`);
      for (let c = 0; c < P.retenue.largeur; c++) ecrire('retenue', r * P.retenue.largeur + c, l[c] ?? -1);
    });
  }
  // 43 à 45 (lot I2) : selHab, un nombre ou une fonction (x, y, i) sur toutes les cellules, ou un tableau de N valeurs ;
  // objectifActe et apercuActe, une ligne de 8 entiers au plus (les colonnes non données à 0)
  if (j3.selHab !== undefined) {
    const v = j3.selHab;
    if (estTableau(v)) {
      if (v.length !== N) throw new RangeError(`fabrique : selHab de ${v.length} valeurs, N = ${N}`);
      for (let i = 0; i < N; i++) ecrire('selHab', i, v[i]);
    } else for (let i = 0; i < N; i++) { const x = i % W, y = (i - x) / W; ecrire('selHab', i, valeur(v, x, y, i)); }
  }
  if (j3.phage !== undefined) {
    const v = j3.phage;
    if (estTableau(v)) {
      if (v.length !== N) throw new RangeError(`fabrique : phage de ${v.length} valeurs, N = ${N}`);
      for (let i = 0; i < N; i++) ecrire('phage', i, v[i]);
    } else for (let i = 0; i < N; i++) { const x = i % W, y = (i - x) / W; ecrire('phage', i, valeur(v, x, y, i)); }
  }
  if (j3.sitesOrgane !== undefined) {
    const lignes = liste(j3.sitesOrgane, P.sitesOrgane.lignes, 'lignes des sites');
    for (let r = 0; r < P.sitesOrgane.lignes; r++) {
      const l = r < lignes.length ? lignes[r] : null;
      if (l !== null && l !== undefined && l.length > P.sitesOrgane.largeur) throw new RangeError(`fabrique : ligne de ${l.length} valeurs dans sitesOrgane, ${P.sitesOrgane.largeur} au plus`);
      for (let c = 0; c < P.sitesOrgane.largeur; c++) ecrire('sitesOrgane', r * P.sitesOrgane.largeur + c, l === null || l === undefined ? (c === 0 ? -1 : 0) : (l[c] ?? 0));
    }
  }
  if (j3.relations !== undefined) {
    const lignes = liste(j3.relations, P.relations.lignes, 'lignes des relations');
    lignes.forEach((l, r) => {
      if (l === null || l === undefined) return;
      if (l.length > P.relations.largeur) throw new RangeError(`fabrique : ligne de ${l.length} valeurs dans relations, ${P.relations.largeur} au plus`);
      for (let c = 0; c < l.length; c++) ecrire('relations', r * P.relations.largeur + c, l[c]);
    });
  }
  // 50. Ordres et routes (sprint S1, lot S1-1a).
  for (const cle of Object.keys(d.s1 ?? {})) if (!['ordres', 'echeances', 'budget', 'vivres', 'chemins', 'porteeLame', 'coups', 'comptes', 'cheminsPoussee', 'seconds', 'presse', 'passages', 'trajets', 'repas', 'repasFlocons', 'repasPhrase', 'traitsAnnonces', 'attentes'].includes(cle)) throw new RangeError(`fabrique : champ du sprint S1 inconnu : ${cle}`);
  if (P.ordres !== undefined) {
    const lignes = attentesDe(liste(d.s1?.ordres, P.ordres.lignes, 'lignes des ordres'), d);
    for (let r = 0; r < P.ordres.lignes; r++) {
      const l = lignes[r] ?? [];
      if (l.length > P.ordres.largeur) throw new RangeError(`fabrique : ligne de ${l.length} valeurs dans ordres, ${P.ordres.largeur} au plus`);
      for (let c = 0; c < P.ordres.largeur; c++) ecrire('ordres', r * P.ordres.largeur + c, l[c] ?? (c === 16 || (c >= 7 && c <= 14) ? VIDE : 0));
    }
  } else if (d.s1?.ordres !== undefined) throw new RangeError('fabrique : ordres n\'est pas dans la disposition de la trame');
  // 51. Vivres de la rivale (décision 162 e) : −1 partout sans description (hors de l'objectif rivale).
  if (P.vivres !== undefined) for (let c = 0; c < P.vivres.largeur; c++) ecrire('vivres', c, -1);
  // 54. Coups du joueur sur la rivale (décision 194 d) : −1 partout sans description, de même.
  if (P.coups !== undefined) for (let c = 0; c < P.coups.largeur; c++) ecrire('coups', c, -1);
  // 58. Seconds cœurs (décision 203 d) : 0 partout sans description ; le cœur pressé, −1 partout.
  if (P.presse !== undefined) for (let c = 0; c < P.presse.largeur; c++) ecrire('presse', c, -1);
  // 48. Échéances et 49. Budget du pouls (lot S1-1c) : 0 partout sans description.
  // 59. Passages des Appels (décision 199 b) : −1 partout sans description (aucun Appel ne va droit).
  if (P.passages !== undefined) for (let c = 0; c < P.passages.lignes * P.passages.largeur; c++) ecrire('passages', c, -1);
  // 57. Ce qui nourrit son cœur (décision 218) : rien sans description ; `repas` par case, `repasFlocons` par ligne, `repasPhrase` un nombre.
  if (P.repas !== undefined) {
    for (let c = 0; c < P.repasFlocons.lignes * P.repasFlocons.largeur; c++) ecrire('repasFlocons', c, -1);
    for (const i of Object.keys(d.s1?.repas ?? {})) ecrire('repas', +i, d.s1.repas[i]);
    liste(d.s1?.repasFlocons, P.repasFlocons.lignes, 'lignes de repasFlocons').forEach((l, r) => { for (let c = 0; c < P.repasFlocons.largeur; c++) ecrire('repasFlocons', r * P.repasFlocons.largeur + c, l[c] ?? -1); });
    ecrire('repasPhrase', 0, d.s1?.repasPhrase ?? 0);
  } else if (d.s1?.repas !== undefined) throw new RangeError('fabrique : repas n\'est pas dans la disposition de la trame');
  // 60. Traits des coupes annoncées (décision 224 d) : −1 partout sans description ; une ligne de 6 par rivale (TC_*).
  if (P.traitsAnnonces !== undefined) {
    const L = liste(d.s1?.traitsAnnonces, P.traitsAnnonces.lignes, 'lignes de traitsAnnonces'), n = P.traitsAnnonces.largeur;
    for (let c = 0; c < P.traitsAnnonces.lignes * n; c++) ecrire('traitsAnnonces', c, L[Math.floor(c / n)]?.[c % n] ?? -1);
  }
  // 55. Comptes du gain (décision 194 b) : 0 partout sans description.
  for (const nom of ['echeances', 'budget', 'vivres', 'chemins', 'coups', 'comptes', 'cheminsPoussee', 'seconds', 'presse', 'passages', 'trajets']) {
    if (d.s1?.[nom] === undefined) continue;
    if (P[nom] === undefined) throw new RangeError(`fabrique : ${nom} n'est pas dans la disposition de la trame`);
    const lignes = liste(nom === 'budget' || nom === 'vivres' || nom === 'coups' || nom === 'comptes' || nom === 'presse' ? [d.s1[nom]] : d.s1[nom], P[nom].lignes, `lignes de ${nom}`);
    lignes.forEach((l, r) => {
      if (l === null || l === undefined) return;
      if (l.length > P[nom].largeur) throw new RangeError(`fabrique : ligne de ${l.length} valeurs dans ${nom}, ${P[nom].largeur} au plus`);
      for (let c = 0; c < l.length; c++) ecrire(nom, r * P[nom].largeur + c, l[c]);
    });
  }
  // 52. Chemins des cœurs (décision 172 c) : du cœur à sa cible sur la carte, sans description.
  if (P.chemins !== undefined && d.s1?.chemins === undefined) for (let r = 0; r < CO_LIGNES; r++) {
    const c = coeurs[r]; if (!c || !c.cible || c.cible[0] < 0 || (c.cible[0] === c.x && c.cible[1] === c.y)) continue;
    ligneDuChemin(cellulesDuChemin({ W, H, proprio }, [c.x, c.y], c.cible)).forEach((v, k) => ecrire('chemins', r * P.chemins.largeur + k, v));
  }
  // 53. Portée de la Lame (décision 172 c) : celle de la carte sans description.
  if (P.porteeLame !== undefined) {
    const v = d.s1?.porteeLame, zone = v === undefined ? porteeLameDe({ W, H, proprio, territoire: i => o.getUint8(P.territoire.decalage + i), seul: d.s1?.budget !== undefined && d.s1.budget[7] > 0 }) : null;
    for (let i = 0; i < N; i++) { const x = i % W; ecrire('porteeLame', i, zone !== null ? zone[i] : estTableau(v) ? v[i] : valeur(v, x, (i - x) / W, i)); }
  } else if (d.s1?.porteeLame !== undefined) throw new RangeError('fabrique : porteeLame n\'est pas dans la disposition de la trame');
  for (const nom of ['objectifActe', 'apercuActe', 'autodigestion']) {
    const l = j3[nom];
    if (l === undefined) continue;
    if (P[nom] === undefined) throw new RangeError(`fabrique : ${nom} n'est pas dans la disposition de la trame`);
    if (!estTableau(l) || l.length > P[nom].largeur) throw new RangeError(`fabrique : ${nom}, une ligne de ${P[nom].largeur} valeurs au plus`);
    for (let c = 0; c < l.length; c++) ecrire(nom, c, l[c]);
  }
  return t;
}

/** La description d'un monde (src/logique/monde.js) pour fabriquerTrame : maille, tic, propriétaire, D des arêtes du joueur. */
export function descriptionDuMonde(monde) {
  const W = monde.L, H = monde.H, N = W * H, proprio = new Uint8Array(N), veines = new Float32Array(8 * N);
  for (let i = 0; i < N; i++) {
    proprio[i] = monde.mur[i] ? PROPRIO_MUR : monde.proprio[i];
    if (proprio[i] === JOUEUR) for (let k = 0; k < 4; k++) veines[8 * i + VE_D + k] = monde.D[4 * i + k];
  }
  return { W, H, tic: monde.tic, proprio, veines };
}

/**
 * (Décision 278 b, lot T2b-28) Qui attend son tour, là où la description ne le dit pas : la règle de la logique (intention.js, releverAttentes), sur les parts servies que la description donne. `s1.attentes: false` : personne.
 */
function attentesDe(lignes, d) {
  if (d.s1?.attentes === false) return lignes;
  const E = d.epingles ?? [], attire = l => l !== undefined && l !== null && l[0] > 0 && l[0] !== 3 && l[0] !== 5, r0 = lignes.findIndex(l => l?.[1] === 1); let plus = 0, qui = -1;
  lignes.forEach((l, r) => { if (attire(l) && (l[2] ?? 0) > plus) { plus = l[2]; qui = r; } });
  return lignes.map((l, r) => {
    if (l === undefined || l === null || (l[1] ?? 0) !== 0 || !(l[0] > 0)) return l;
    const v = r0 >= 0 ? r0 : attire(l) && (l[2] ?? 0) >= 0 && ATTENTE_FOIS * (l[2] ?? 0) < plus ? qui : -1; if (v < 0 || v === r || E[v]?.numero === undefined) return l;
    const m = [...l]; m[1] = -E[v].numero; return m;
  });
}
