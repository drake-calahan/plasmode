// PLASMODE v2 — les données des cartes de la pioche (cahier du jalon 2, décision 92 d, § 0.27 ; § 3.10.14 « Chiffres et
// planches », § 5.6, J2-27 c). Deux modes :
//
//   node tools/pioche-cartes.mjs table [--releves docs/v2/j2/batteries/t32-J2-27-run52122184346.jsonl]
//       Les chiffres d'arène des cartes : assets/pioche/chiffres.json, { locus : { allele : { t300, t600, t900 : {
//       cellules, matiere, nourriture } } } } (forme du § 3.10.14), allèle moins sauvage, moyenne des graines appariées,
//       arrondie au millième ; la table porte aussi ses graines, sa commande, ses relevés et ses planches. Les relevés sont
//       ceux de l'arène de J2-27 sur la place de référence (objectif ouvrage, l'expert, 9 000 tics : tools/arene.mjs
//       --critere J2-27 --lieu reference --variante <v> --graines 1-20, joué sur GitHub Actions par la branche
//       essais/t32-pioche, run 52122184346, 0,46 heure-cœur). Refaits au lot T3-2 (décision 242 b du J3 : l'expert rend un
//       bras par le bout) ; ceux d'avant restent au dépôt : t2b1a-J2-27-run51910856121.jsonl (T2b-1a, décision 182 a) et
//       d92-J2-27-run48710017245.jsonl.
//   node tools/pioche-cartes.mjs planches [--graine 1] [--tic 3000]
//       Les planches A/B : assets/pioche/<locus>-<allele>-A.png (le sauvage) et -B.png (l'allèle), tirées de la même arène
//       (l'expert sur la place de référence, objectif ouvrage) au même instant (tic 3 000 de la graine 1, 300 s), même cadre
//       et même échelle pour les deux corps (le cadre réunit le sauvage et l'allèle, marge de 4 cellules).
//
// Aucune règle du monde ni donnée de lieu n'est lue ou changée ici : l'outil ne fait que jouer l'arène et rassembler.

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LOT_PREMIERE_PIOCHE } from '../src/logique/evolution/alleles.js';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
/** Les relevés de l'arène que la table rassemble (chemin depuis la racine du dépôt). */
export const RELEVES_TABLE = 'docs/v2/j2/batteries/t32-J2-27-run52122184346.jsonl';
const COMMANDE_ARENE = 'tools/arene.mjs --critere J2-27 --lieu reference --variante <v> --graines 1-20 (v : sauvage et les 11 allèles du lot ; GitHub Actions, branche essais/t32-pioche, run 52122184346)';
const COMMANDE_TABLE = `node tools/pioche-cartes.mjs table --releves ${RELEVES_TABLE}`;
const PLANCHES = Object.freeze({ graine: 1, tic: 3000, commande: 'node tools/pioche-cartes.mjs planches --graine 1 --tic 3000' });
const CLES = ['cellules', 'matiere', 'nourriture'], TEMPS = ['t300', 't600', 't900'];
const arrondi = x => Math.round(x * 1000) / 1000;
const LOT = LOT_PREMIERE_PIOCHE.filter(a => a.allele > 0);   // le lot de la première pioche, rangé par (locus, allèle)

// les variantes de l'arène de J2-27 (le nom de l'allèle sans accent, en minuscule au début : arene-j2-suite.mjs)
const nomVariante = nom => nom.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]/g, '').replace(/^./, c => c.toLowerCase());

/**
 * La table des chiffres d'arène depuis les lignes de l'arène (J2-27, lieu reference) : pour chaque allèle du lot, à 300,
 * 600 et 900 s, la moyenne sur les graines appariées de (allèle − sauvage), pour les cellules, la matière du corps et la
 * nourriture laissée. Pure : les mêmes lignes donnent la même table.
 */
export function tableDesChiffres(lignes) {
  // (le lot et l'ordre des allèles : les variantes lues dans les lignes, rangées par (locus, allèle) d'après leur nom)
  const parVariante = new Map();
  for (const l of lignes) {
    if (l.critere !== 'J2-27' || l.lieu !== 'reference') continue;
    if (!parVariante.has(l.variante)) parVariante.set(l.variante, new Map());
    parVariante.get(l.variante).set(l.graine, l);
  }
  const sauvage = parVariante.get('sauvage') ?? new Map();
  const graines = [...sauvage.keys()].sort((a, b) => a - b);
  const table = { graines: graines.length ? [graines[0], graines.at(-1)] : [], commande: `${COMMANDE_ARENE} ; puis ${COMMANDE_TABLE}`, releves: RELEVES_TABLE, planches: { ...PLANCHES } };
  for (const a of LOT) {
    const v = parVariante.get(nomVariante(a.nom)); if (!v) continue;
    const paires = graines.filter(g => v.has(g));
    const c = {};
    for (const t of TEMPS) {
      c[t] = {};
      for (const k of CLES) {
        let s = 0; for (const g of paires) s += v.get(g)[t][k] - sauvage.get(g)[t][k];
        c[t][k] = paires.length ? arrondi(s / paires.length) : null;
      }
    }
    (table[a.locus] ??= {})[a.allele] = c;
  }
  return table;
}


/** La largeur et la hauteur d'un PNG (en-tête IHDR). */
export function lirePng(octets) {
  const b = octets instanceof Uint8Array ? octets : new Uint8Array(octets);
  const sig = [0x89, 0x50, 0x4E, 0x47];
  if (!sig.every((x, k) => b[k] === x)) throw new Error('pioche-cartes : ce n\'est pas un PNG');
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  return { largeur: dv.getUint32(16), hauteur: dv.getUint32(20) };
}

// ---------------------------------------------------------------- ligne de commande

const args = process.argv.slice(2), opt = (nom, defaut) => { const k = args.indexOf(`--${nom}`); return k >= 0 ? args[k + 1] : defaut; };

function modeTable() {
  const f = opt('releves', RELEVES_TABLE);
  const lignes = readFileSync(path.resolve(RACINE, f), 'utf8').trim().split('\n').map(l => JSON.parse(l));
  const table = tableDesChiffres(lignes);
  writeFileSync(path.join(RACINE, 'assets/pioche/chiffres.json'), JSON.stringify(table, null, 1) + '\n');
  console.log(`assets/pioche/chiffres.json : ${LOT.length} allèles, graines ${table.graines.join('-')}`);
}

/**
 * Les pixels d'un PNG RVB 8 bits à filtre nul (la forme qu'écrit tools/png.mjs) : `{ largeur, hauteur, px }`, px en RVB,
 * ligne par ligne (Uint8Array). Refuse un autre format (décision 93 c du J2 : l'essai des planches lit l'image).
 */
export function pixelsPng(octets) {
  const b = octets instanceof Uint8Array ? octets : new Uint8Array(octets), { largeur, hauteur } = lirePng(b);
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength), idat = [];
  if (b[24] !== 8 || b[25] !== 2) throw new Error('pioche-cartes : PNG RVB 8 bits attendu');
  for (let i = 8; i + 8 <= b.length;) {
    const n = dv.getUint32(i), type = String.fromCharCode(b[i + 4], b[i + 5], b[i + 6], b[i + 7]);
    if (type === 'IDAT') idat.push(b.subarray(i + 8, i + 8 + n));
    i += 12 + n;
  }
  const brut = inflateSync(Buffer.concat(idat)), ligne = 1 + 3 * largeur, px = new Uint8Array(3 * largeur * hauteur);
  for (let y = 0; y < hauteur; y++) {
    if (brut[y * ligne] !== 0) throw new Error('pioche-cartes : filtre nul attendu');
    px.set(brut.subarray(y * ligne + 1, (y + 1) * ligne), 3 * largeur * y);
  }
  return { largeur, hauteur, px };
}

// le monde de l'arène de J2-27 (variante v) au tic `tic`, comme partie27 d'arene-j2-suite.mjs, et la boîte du joueur
async function arene({ graine, tic }) {
  const { jouer, SOURCE_OUVRAGE, NOTIONS_OUVRAGE, porte27 } = await import('./arene-j2-suite.mjs');
  const { creerExpert } = await import('../src/jeu/automates/expert.js');
  const { mondeDe } = await import('../src/jeu/partie.js');
  const monde = v => mondeDe(jouer({ source: SOURCE_OUVRAGE, graine, porte: porte27(v), automates: [creerExpert(1)], notions: NOTIONS_OUVRAGE, duree: tic, auDela: true }).P);
  const boite = m => {
    const o = m.organismes[1]; let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let a = 0; a < o.n; a++) { const i = o.liste[a], x = i % m.L, y = (i / m.L) | 0; if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; }
    return [x0, y0, x1 + 1, y1 + 1];
  };
  const mA = monde('sauvage');
  return { monde, boite, mA, bA: boite(mA) };
}

/**
 * Les planches A (le sauvage) et B (l'allèle `a`, une entrée du lot) d'une carte, au tic `tic` de la graine `graine` :
 * `{ A, B, cadre, S }`, A et B en octets PNG (ceux que le mode planches écrit). `prep` : l'arène déjà jouée pour le sauvage
 * (le mode planches la partage entre les cartes).
 */
export async function planchesDe(a, { graine = PLANCHES.graine, tic = PLANCHES.tic } = {}, prep = null) {
  const { image } = await import('./voir.mjs');
  const { encoderPNG } = await import('./png.mjs');
  const { monde, boite, mA, bA } = prep ?? await arene({ graine, tic });
  const mB = monde(nomVariante(a.nom)), bB = boite(mB), M = 4;
  // le même cadre pour les deux corps (la réunion des deux boîtes, marge M, dans la maille), carré
  let x0 = Math.min(bA[0], bB[0]) - M, y0 = Math.min(bA[1], bB[1]) - M, x1 = Math.max(bA[2], bB[2]) + M, y1 = Math.max(bA[3], bB[3]) + M;
  const c = Math.max(x1 - x0, y1 - y0), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  x0 = Math.max(0, Math.round(cx - c / 2)); y0 = Math.max(0, Math.round(cy - c / 2));
  x1 = Math.min(mA.L, x0 + c); y1 = Math.min(mA.H, y0 + c);
  // (décision 93 c du J2) sans les croix des intentions de l'expert (la croix blanche de la planche B, contrôle final 3)
  const S = Math.max(2, Math.floor(320 / Math.max(1, x1 - x0))), o = { S, cadre: [x0, y0, x1, y1], legendeCalibres: false, intentions: false };
  const png = m => { const i = image(m, o); return encoderPNG(i.w, i.h, i.px); };
  return { A: png(mA), B: png(mB), cadre: [x0, y0, x1, y1], S };
}

async function modePlanches() {
  const graine = Number(opt('graine', PLANCHES.graine)), tic = Number(opt('tic', PLANCHES.tic));
  const prep = await arene({ graine, tic });
  mkdirSync(path.join(RACINE, 'assets/pioche'), { recursive: true });
  for (const a of LOT) {
    const { A, B, cadre: [x0, y0, x1, y1], S } = await planchesDe(a, { graine, tic }, prep);
    writeFileSync(path.join(RACINE, `assets/pioche/${a.locus}-${a.allele}-A.png`), A);
    writeFileSync(path.join(RACINE, `assets/pioche/${a.locus}-${a.allele}-B.png`), B);
    console.log(`${a.locus}-${a.allele} ${a.nom} : cadre ${x0},${y0}–${x1},${y1}, ${S} px par cellule`);
  }
}

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const mode = args[0];
  if (mode === 'table') modeTable();
  else if (mode === 'planches') await modePlanches();
  else { console.error('modes : table, planches'); process.exit(2); }
}
