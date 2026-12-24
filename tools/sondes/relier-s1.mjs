// Sonde du sprint S1, tâche S1-2a2 (décision 158 d du J3, « Relier deux bras » ; rapport docs/v2/s1/lot-s1-2a2.md ; ses fumées :
// tests/sondes-s1.test.mjs). Premier mode, --longueurs, sans rien changer aux règles : quelles longueurs de passage les lieux
// offrent-ils, et la borne de 20 cellules (BORNE) ferme-t-elle plus d'un cas utile sur trois ?
//
//   nice -n 19 node tools/sondes/relier-s1.mjs --longueurs [--lieux detour,contact,lampe,dedale] [--graines 1-10] [--duree n] [--sortie f.jsonl]
//
// Le Scripté du lieu joue, sans Relier. La longueur N d'un passage est le nombre de cellules libres du plus court chemin libre entre
// deux bras (chanfrein 5-7 ; ni mur, ni autre souche, ni corps ; un pas en diagonale est fermé si l'un de ses coins l'est). Trois
// natures de cas utiles, une ligne chacun :
//   coupe : au Détour, à chaque annonce du scalpel, si ses cellules ôtées délient un flocon tenu, le plus court passage entre la part
//     qui garde le cœur et la part de ce flocon, hors de la cicatrice (3 cellules autour de la puce) ;
//   doubler : toutes les PERIODE tics, chaque flocon tenu, non vide et hors du départ, dont le bras ne passe que par un endroit : la même
//     mesure, comme si la coupe tombait au milieu de son plus court chemin vers le cœur (le même disque de 3 cellules) ;
//   joindre : aux mêmes tics, chaque paire de flocons tenus, au bout de deux bras : le plus court passage entre les moitiés de ces bras
//     qui sont du côté des flocons.
// n : cette longueur (null : aucun passage, des murs ou une autre souche) ; detour : le chemin dans le corps entre ses deux bouts, en part
// du passage ; permis : la longueur du plus court passage entre les deux mêmes parts dont les bouts ne sont pas « déjà reliés de près »
// (158 d : le détour par le corps ne vaut pas deux fois le passage), null si aucun couple de bouts ne passe cette règle.
// Résumé par lieu et nature (resumerLongueurs) : cas (avec un passage), sansPassage, mediane, ouverts (la part des cas à BORNE cellules
// au plus), deuxTiers (la plus petite borne qui en ouvre deux sur trois) ; de même pour `permis` : { cas, mediane, ouverts (parmi tous
// les cas avec un passage), deuxTiers (la plus petite borne qui ouvre deux de ces cas sur trois ; null : aucune) }.
import { appendFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { mondeDe } from '../../src/jeu/partie.js';
import { ouverte } from '../../src/logique/monde.js';
import { PAS, DIAGONALE, LOIN } from '../../src/logique/distances.js';
import { compterTenus, seuilTenue } from '../../src/logique/tenue.js';
import { jouerScripte, lireLieu } from '../automates/scriptes.mjs';

/** La borne de la décision 158 (d), en cellules libres. */
export const BORNE = 20;
/** « Déjà reliés de près » (158 d) : un détour par le corps sous deux fois le passage. */
export const FACTEUR_DETOUR = 2;
/** Les lieux où Relier s'ouvre (158 b) ; l'écart entre deux relevés, en tics ; le rayon de la cicatrice d'une coupe, en cellules. */
export const LIEUX = Object.freeze(['detour', 'contact', 'lampe', 'dedale']), PERIODE = 600, CICATRICE = 3;

// Les distances (chanfrein 5-7) aux cellules `sources` par les cellules où `passe` n'est pas nul : { de, chemin(i) }, LOIN hors d'atteinte ;
// un pas en diagonale est fermé si l'un de ses coins est un mur ou une cellule d'un autre organisme que le joueur (monde.js, ouverte).
// Écrites ici sans rien emprunter à la logique : les essais du Relier y comparent les chemins de la règle (tests/relier-s1.test.mjs).
// `bouts` : des cellules où l'on arrive sans en repartir.
function champ(M, passe, sources, bouts = null) {
  const { L, voisin, mur, proprio } = M, de = new Int32Array(M.N).fill(LOIN), seaux = Array.from({ length: 8 }, () => []), clos = i => mur[i] !== 0 || proprio[i] > 1;
  const pas = (i, d) => { const j = i + voisin[d]; return passe[j] && (d < 4 || (!clos(i - (i % L) + (j % L)) && !clos(j - (j % L) + (i % L)))) ? j : -1; };
  let attente = 0;
  for (const i of sources) if (passe[i] && de[i] !== 0) { de[i] = 0; seaux[0].push(i); attente++; }
  for (let t = 0; attente > 0; t++) {
    const seau = seaux[t & 7]; seaux[t & 7] = []; attente -= seau.length;
    for (const i of seau) {
      if (de[i] !== t || (bouts !== null && bouts[i] !== 0 && t > 0)) continue;
      for (let d = 0; d < 8; d++) { const j = pas(i, d), n = t + (d < 4 ? PAS : DIAGONALE); if (j >= 0 && n < de[j]) { de[j] = n; seaux[n & 7].push(j); attente++; } }
    }
  }
  // le plus court chemin de la cellule i jusqu'aux sources (à chaque pas, la voisine d'indice le plus petit)
  const chemin = i => {
    const c = [i];
    while (de[i] > 0) { let s = -1; for (let d = 0; d < 8; d++) { const j = pas(i, d); if (j >= 0 && de[j] + (d < 4 ? PAS : DIAGONALE) === de[i] && (s < 0 || j < s)) s = j; } i = s; c.push(i); }
    return c;
  };
  return { de, chemin };
}

/**
 * Le plus court passage libre entre les cellules `A` et les cellules `B` du corps (voir l'en-tête), les cellules où `interdit` n'est
 * pas nul exclues : { n, chanfrein, chemin } (le chemin d'une cellule de A à une cellule de B, comprises), ou null.
 */
export function passageLibre(M, A, B, interdit = null) {
  const passe = new Uint8Array(M.N);
  for (let i = 0; i < M.N; i++) passe[i] = M.mur[i] === 0 && M.proprio[i] === 0 && (interdit === null || interdit[i] === 0) ? 1 : 0;
  for (const c of A) passe[c] = 1;
  for (const c of B) passe[c] = 1;
  const { de, chemin } = champ(M, passe, B);
  let a = -1;
  for (const c of A) if (de[c] < LOIN && (a < 0 || de[c] < de[a] || (de[c] === de[a] && c < a))) a = c;
  if (a < 0) return null;
  const s = chemin(a);
  return { n: s.length - 2, chanfrein: de[a], chemin: s };
}

// les distances dans le corps de `org` depuis les cellules `sources` (de : LOIN hors d'atteinte), sans les cellules `ote`
function dansLeCorps(M, org, sources, ote = null) {
  const passe = new Uint8Array(M.N);
  for (let a = 0; a < org.n; a++) { const i = org.liste[a]; passe[i] = ote !== null && ote[i] !== 0 ? 0 : 1; }
  return champ(M, passe, sources);
}
/**
 * Les passages entre les parts `A` et `B` du corps de `org`, hors de `zone` : { n, permis, detour } ou null sans aucun passage ; n : le
 * plus court ; detour : le chemin dans le corps entre ses deux bouts, en part du passage (null : aucun, une part détachée) ; permis : le plus
 * court de ceux dont les bouts ne sont pas « déjà reliés de près » (158 d : le détour par le corps vaut au moins deux fois le passage),
 * null si aucun.
 */
export function passages(M, org, A, B, zone = null) {
  const libre = cs => (zone === null ? cs : cs.filter(i => zone[i] === 0)), a0 = libre(A), b0 = libre(B);
  const court = a0.length && b0.length ? passageLibre(M, a0, b0, zone) : null;
  if (court === null) return null;
  const d = dansLeCorps(M, org, [court.chemin[0]]).de[court.chemin.at(-1)];
  const passe = new Uint8Array(M.N), bouts = new Uint8Array(M.N);
  for (let i = 0; i < M.N; i++) passe[i] = M.mur[i] === 0 && M.proprio[i] === 0 && (zone === null || zone[i] === 0) ? 1 : 0;
  for (const b of b0) { passe[b] = 1; bouts[b] = 1; }
  let permis = null, min = LOIN;
  for (const a of a0) {
    passe[a] = 1;
    const p = champ(M, passe, [a], bouts), corps = dansLeCorps(M, org, [a]);
    passe[a] = bouts[a];
    for (const b of b0) if (p.de[b] < min && corps.de[b] >= FACTEUR_DETOUR * p.de[b]) { min = p.de[b]; permis = p.chemin(b).length - 2; }
  }
  return { n: court.n, permis, detour: d >= LOIN ? null : +(d / court.chanfrein).toFixed(2) };
}
// les cellules à CICATRICE cellules au plus de la cellule c, à vol d'oiseau
function disque(M, c, r = CICATRICE) {
  const o = new Uint8Array(M.N), x0 = c % M.L, y0 = (c - x0) / M.L;
  for (let y = y0 - r; y <= y0 + r; y++) for (let x = x0 - r; x <= x0 + r; x++) if (x >= 0 && y >= 0 && x < M.L && y < M.H && (x - x0) ** 2 + (y - y0) ** 2 <= r * r) o[y * M.L + x] = 1;
  return o;
}
// les parts du corps quand les cellules `ote` partent : { avec : celle du cœur c, sans : les autres cellules reliées avant }
function parts(M, org, c, ote) {
  const vu = new Uint8Array(M.N), file = [c]; vu[c] = 1;
  while (file.length) { const i = file.pop(); for (let d = 0; d < 8; d++) { const j = i + M.voisin[d]; if (M.proprio[j] === org.id && !vu[j] && !ote[j] && ouverte(M, i, d)) { vu[j] = 1; file.push(j); } } }
  const avec = [], sans = [];
  for (let a = 0; a < org.n; a++) { const i = org.liste[a]; if (ote[i]) continue; if (vu[i]) avec.push(i); else if (M.tDelie[i] < 0) sans.push(i); }
  return { avec, sans };
}

/** Les flocons tenus de `org`, non vides, sans celui de son départ : [{ g, cellules }] (les siennes, reliées au cœur). */
export function floconsTenus(M, org) {
  const compte = new Int32Array(M.etat.gisements.length + 8), G = M.etat.gisements, c = org.etat.coeurs[0]?.cellule ?? -1, L = [];
  if (c < 0) return L;
  compterTenus(M, org, compte);
  for (let g = 1; g < G.length; g++) {
    if (G[g].epuise || compte[g] < seuilTenue(M, g) || M.gisement[c] === g) continue;
    const cellules = []; for (let a = 0; a < org.n; a++) { const i = org.liste[a]; if (M.gisement[i] === g && M.tDelie[i] < 0) cellules.push(i); }
    if (cellules.length > 0) L.push({ g, cellules });
  }
  return L;
}
/** Le passage qui garde au cœur `c` les cellules que la coupe `ote` en délierait, hors du disque `zone` ; undefined si `cellules` tient encore. */
export function passageDeCoupe(M, org, c, cellules, ote, zone) {
  const { avec, sans } = parts(M, org, c, ote), perdues = new Set(sans);
  if (cellules.filter(i => !perdues.has(i) && !ote[i]).length > 0) return undefined;
  // (la part du flocon seule : une autre part déliée au même coup ne le garderait pas)
  const d = dansLeCorps(M, org, cellules.filter(i => !ote[i]), ote), siennes = sans.filter(i => d.de[i] < LOIN);
  if (siennes.length === 0) return undefined;
  return passages(M, org, avec, siennes, zone);
}

const RIEN = Object.freeze({ n: null, permis: null, detour: null });
/** Les cas utiles de l'instant (natures doubler et joindre) : [{ nature, g, h, n, permis, detour }]. */
export function casDeLInstant(M, org) {
  const T = floconsTenus(M, org), c = org.etat.coeurs[0]?.cellule ?? -1, cas = [];
  if (T.length === 0) return cas;
  const d = dansLeCorps(M, org, [c]), chemins = [];
  for (const { cellules } of T) { let b = cellules[0]; for (const i of cellules) if (d.de[i] < d.de[b] || (d.de[i] === d.de[b] && i < b)) b = i; chemins.push(d.chemin(b)); }
  T.forEach(({ g, cellules }, k) => {
    const milieu = chemins[k][chemins[k].length >> 1], zone = disque(M, milieu);
    if (zone[c] || cellules.some(i => zone[i])) return;   // (un bras de moins de 3 cellules de part et d'autre : rien à doubler)
    const r = passageDeCoupe(M, org, c, cellules, zone, zone);
    if (r !== undefined) cas.push({ nature: 'doubler', g, h: null, ...(r ?? RIEN) });
  });
  for (let a = 0; a < T.length; a++) for (let b = a + 1; b < T.length; b++) {
    const A = chemins[a], B = chemins[b], dansA = new Set(A), dansB = new Set(B), propreA = A.filter(i => !dansB.has(i)), propreB = B.filter(i => !dansA.has(i));
    const moitie = (P, cellules) => [...new Set([...cellules, ...P.slice(0, Math.max(1, P.length >> 1))])];   // (un chemin part du flocon)
    if (propreA.length < 6 || propreB.length < 6) continue;   // (l'un est sur le chemin de l'autre : un seul bras)
    const r = passages(M, org, moitie(propreA, T[a].cellules), moitie(propreB, T[b].cellules));
    cas.push({ nature: 'joindre', g: T[a].g, h: T[b].g, ...(r ?? RIEN) });
  }
  return cas;
}

/** --longueurs : les cas utiles d'une partie du Scripté (voir l'en-tête), sans rien y changer. */
export function relever(lieu, graine, { duree = null } = {}) {
  const lignes = [], dire = (M, x) => lignes.push({ longueurs: true, lieu, graine, tic: M.tic, nature: x.nature, g: x.g, h: x.h ?? null, n: x.n, permis: x.permis, detour: x.detour });
  jouerScripte(lieu, { graine, duree: duree ?? lireLieu(lieu).fin + 10, suivre(P, ev) {
    const M = mondeDe(P), org = M.organismes[1], c = org.etat.coeurs[0]?.cellule ?? -1;
    if (org.n === 0 || c < 0) return;
    if (ev.some(e => e.type === 'annonce' && e.genre === 1)) {
      const A = M.etatJ2.observateur.annonces.filter(a => a.genre === 1 && a.etat === 0).sort((a, b) => b.tAnnonce - a.tAnnonce)[0], ote = new Uint8Array(M.N);
      for (const i of [A.c0, A.c1, A.c2]) if (i >= 0 && i !== c) ote[i] = 1;
      const zone = disque(M, A.c0);
      for (const { g, cellules } of floconsTenus(M, org)) { const r = passageDeCoupe(M, org, c, cellules, ote, zone); if (r !== undefined) dire(M, { nature: 'coupe', g, ...(r ?? RIEN) }); }
    }
    if (M.tic % PERIODE === 0) for (const x of casDeLInstant(M, org)) dire(M, x);
  } });
  return lignes;
}

// (la plus petite borne qui ouvre la part q des `total` cas, dont les longueurs triées sont s ; null : aucune)
const borneDe = (s, q, total) => { const k = Math.ceil(q * total - 1e-9) - 1; return k < s.length ? s[Math.max(0, k)] : null; };
const mediane = s => { const k = s.length >> 1; return s.length === 0 ? null : s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2; };
/** Le résumé des lignes de --longueurs, par lieu et par nature (voir l'en-tête). */
export function resumerLongueurs(lignes) {
  const cles = [...new Set(lignes.map(l => `${l.lieu} ${l.nature}`))];
  return cles.map(cle => {
    const [lieu, nature] = cle.split(' '), L = lignes.filter(l => l.lieu === lieu && l.nature === nature), total = L.filter(l => l.n !== null).length;
    const de = c => L.map(l => l[c]).filter(n => n !== null && n !== undefined).sort((a, b) => a - b), part = s => (total === 0 ? null : +(s.filter(n => n <= BORNE).length / total).toFixed(3));
    const s = de('n'), p = de('permis');
    return { resume: true, lieu, nature, cas: total, sansPassage: L.length - total, mediane: mediane(s), ouverts: part(s), deuxTiers: total === 0 ? null : borneDe(s, 2 / 3, total), max: s.at(-1) ?? null,
      permis: { cas: p.length, mediane: mediane(p), ouverts: part(p), deuxTiers: total === 0 ? null : borneDe(p, 2 / 3, total) } };
  });
}

function principal(args) {
  const val = (n, d = null) => { const k = args.indexOf(n); return k >= 0 ? args[k + 1] : d; }, [a, b] = val('--graines', '1-10').split('-').map(Number), sortie = val('--sortie');
  const dire = l => { if (sortie !== null) appendFileSync(sortie, JSON.stringify(l) + '\n'); console.log(JSON.stringify(l)); };
  const lieux = val('--lieux', LIEUX.join(',')).split(','), duree = val('--duree') === null ? null : Number(val('--duree'));
  if (!lieux.every(l => LIEUX.includes(l))) throw new RangeError(`relier-s1 : lieux ${lieux} (${LIEUX.join(', ')})`);
  if (!(Number.isInteger(a) && Number.isInteger(b) && a >= 1 && b >= a)) throw new RangeError('relier-s1 : --graines a-b');
  if (args.includes('--longueurs')) {
    const L = [];
    for (const lieu of lieux) for (let g = a; g <= b; g++) for (const l of relever(lieu, g, { duree })) { L.push(l); dire(l); }
    for (const r of resumerLongueurs(L)) dire(r);
    return 0;
  }
  throw new RangeError('usage : node tools/sondes/relier-s1.mjs --longueurs (voir l\'en-tête)');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  try { process.exitCode = principal(process.argv.slice(2)); } catch (e) { if (!(e instanceof RangeError)) throw e; console.error(e.message); process.exitCode = 2; }
}
