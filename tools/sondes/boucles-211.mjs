// Décision 211-6 du J3 (cahier, § 0.93) : « Un chemin qui casse se dit même si le morceau perdu est petit : le critère est la boucle perdue (deux chemins qui n'en font plus qu'un, un organe qui
// se détache), pas les cinq cellules de ressenti.js. Pas plus d'une fausse alerte pour dix vraies. » D'abord : combien de boucles se perdent par partie, et de quelle taille ?
//
//   nice -n 19 node tools/sondes/boucles-211.mjs <plan | lieu>[,…] <a-b> [--json] [--tri] [--recoudre]
//
//   <plan> : vivres, assaut… à Premier contact (plans-contact.mjs), ou `breche` (plaie-211.mjs) ; <lieu> : detour, lampe, dedale, contact, joué par l'automate à l'écran.
//   Au Détour encore : detour-relie, qui relie ses bras ; detour-repete, qui refait sans fin un geste manqué ; detour-regarde, sans aucun ordre après 3:00.
// La vérité est lue dans le monde, par les trous du corps, sans le code de l'écran : un trou est une part du sol, des rivales et des murs que le corps du joueur entoure (le corps se touche par
// ses coins, sauf si une rivale ou un mur en tient un ; le reste, par ses côtés). Une boucle se perd au tic où des cellules mortes ouvrent un trou sur le dehors, ou sur un trou plus grand : deux
// chemins n'en font plus qu'un. Une ligne par perte : `t` ; `x`, `y`, la cellule morte ; `trou`, ses cellules au tic d'avant ; `detour`, le plus court chemin dans le corps entre les deux bords
// de la rupture, une fois rompue ; `refaite`, les tics avant que le trou se referme (null : pas dans les trois pouls) ; `cause`, celle que la règle donne à cette mort, si elle la nomme.
import { pathToFileURL } from 'node:url';
import { avancerPartie, creerPartie, mondeDe, prendreTrame, rendreTrame, soumettreJoueur } from '../../src/jeu/partie.js';
import { creerLecteur, EP_LARGEUR, EP_LIGNES, EP_NUMERO, EP_T0, PL_SOL_EN_PLAIE, VIDE } from '../../src/interface/lecteur-trame.js';
import { creerRessenti } from '../../src/interface/ressenti.js';
import { creerBoucles } from '../../src/interface/boucle.js';
import { apercuRelier } from '../../src/interface/relier.js';
import { creerPolitiqueEcran } from '../../src/interface/automates/politiques-ecran.js';
import { creerVueObservee } from '../../src/interface/automates/vue-observee.js';
import { decide, jetonsLibres } from '../../src/interface/automates/scripte.js';
import { lireLieu } from '../automates/scriptes.mjs';
import { journalDe } from './plaie-211.mjs';

/** Une boucle est grande dès GRAND cellules de creux : un creux qu'on voit sur la carte. */
export const GRAND = 6;
const PRES = 5, PAS_RELIER = 600, ECART_BRAS = 12, DETOUR_BRAS = 24, FIN_ORDRES = 1800, SUIVI = 180, RECOUDRE = 600, DX = [1, -1, 0, 0, 1, -1, 1, -1], DY = [0, 0, 1, -1, 1, 1, -1, -1];

/** Les parts du dehors du corps, `P` son propriétaire par cellule (mur : 255) : { nom, taille }, `nom[i]` la part de la cellule i (−1 : au joueur), `taille[p]` ses cellules. Le bord du monde est à la plus grande. */
export function parts(P, W, H) {
  const N = W * H, nom = new Int32Array(N).fill(-1), taille = []; const file = new Int32Array(N);
  for (let s = 0; s < N; s++) {
    if (P[s] === 1 || nom[s] >= 0) continue;
    const p = taille.length; let n = 0; nom[s] = p; file[n++] = s;
    for (let q = 0; q < n; q++) {
      const i = file[q], x = i % W, y = (i - x) / W;
      for (let v = 0; v < 8; v++) {
        const a = x + DX[v], b = y + DY[v], j = b * W + a; if (a < 0 || b < 0 || a >= W || b >= H || P[j] === 1 || nom[j] >= 0) continue;
        if (v >= 4 && !(P[y * W + a] === 1 && P[b * W + x] === 1 && (P[i] > 1 || P[j] > 1))) continue;   // un coin : le corps y est fermé si une rivale ou un mur en tient un
        nom[j] = p; file[n++] = j;
      }
    }
    taille.push(n);
  }
  return { nom, taille };
}
/** Le plus long des plus courts chemins (en cellules) dans le corps `P` entre deux bords de la rupture, les voisines vivantes de `morts` (d'un seul tenant autour de c) ; 0 : elles se touchent, ou rien ne les relie plus. */
export function detour(P, W, H, c, morts) {
  const dans = (a, b) => a >= 0 && b >= 0 && a < W && b < H, passe = (x, y, v) => { const a = x + DX[v], b = y + DY[v]; return dans(a, b) && P[b * W + a] === 1 && (v < 4 || !(P[y * W + a] > 1 || P[b * W + x] > 1)); };
  const M = new Set(morts), T = new Set([c]), V = new Set(); for (const i of T) for (let v = 0; v < 8; v++) { const x = i % W + DX[v], y = Math.floor(i / W) + DY[v], j = y * W + x; if (!dans(x, y)) continue; if (M.has(j)) T.add(j); else if (P[j] === 1) V.add(j); }
  let pire = 0; for (const s of V) {
  const D = new Map([[s, 0]]), file = [s]; for (const i of file) { const x = i % W, y = (i - x) / W; for (let v = 0; v < 8; v++) if (passe(x, y, v)) { const j = (y + DY[v]) * W + x + DX[v]; if (!D.has(j)) { D.set(j, D.get(i) + 1); file.push(j); } } }
  for (const j of V) pire = Math.max(pire, D.get(j) ?? 0);
  } return pire;
}
const corps = m => { const P = Uint8Array.from(m.proprio); for (let i = 0; i < m.N; i++) if (m.mur[i]) P[i] = 255; return P; };

/** Suit les boucles d'une partie : `voir(P)` après chaque tic ; `L`, une ligne par boucle perdue. */
export function suivreBoucles() {
  let avant = null, tic = -1; const L = [], vives = [];
  return { L, voir(partie) {
    const m = mondeDe(partie); if (!m.organismes[1] || m.tic === tic) return;
    const W = m.L, H = m.H, P = corps(m), morts = []; tic = m.tic;
    if (avant !== null) for (let i = 0; i < m.N; i++) if (avant[i] === 1 && P[i] !== 1) morts.push(i);
    if (morts.length > 0) {
      // seulement si une cellule morte touchait deux parts du dehors
      const A = parts(avant, W, H); let deux = false;
      const touche = c => { const x = c % W, y = (c - x) / W, s = new Set(); for (let v = 0; v < 8; v++) { const j = (y + DY[v]) * W + x + DX[v]; if (A.nom[j] >= 0) s.add(A.nom[j]); } return s; };
      const S = morts.map(touche), toutes = new Set(); for (const s of S) for (const p of s) toutes.add(p); deux = toutes.size > 1;
      if (deux) {
        const B = parts(P, W, H), grande = new Map();   // par part d'après : la plus grande part d'avant qu'elle contient
        for (let i = 0; i < m.N; i++) if (B.nom[i] >= 0 && A.nom[i] >= 0) { const q = grande.get(B.nom[i]); if (q === undefined || A.taille[A.nom[i]] > A.taille[q]) grande.set(B.nom[i], A.nom[i]); }
        const dites = new Set();
        morts.forEach((c, k) => { if (B.nom[c] < 0) return; for (const p of S[k]) { if (dites.has(p) || grande.get(B.nom[c]) === p) continue; let dehors = -1; for (let i = 0; i < m.N && dehors < 0; i++) if (A.nom[i] === p && B.nom[i] >= 0) dehors = B.nom[i]; if (dehors !== B.nom[c]) continue; dites.add(p);
          const o = { t: m.tic, x: c % W, y: (c - c % W) / W, trou: A.taille[p], detour: detour(P, W, H, c, morts), refaite: null, corps: m.organismes[1].n }; L.push(o); vives.push([o, [...S[k]], p]); const dedans = []; for (let i = 0; i < m.N; i++) if (A.nom[i] === p) dedans.push(i); vives[vives.length - 1][3] = dedans; } });
      }
    }
    for (let k = vives.length - 1; k >= 0; k--) {
      const [o, , , dedans] = vives[k]; if (m.tic - o.t > SUIVI) { vives.splice(k, 1); continue; }
      if (m.tic === o.t || m.tic % 5 !== 0) continue;
      const B = parts(P, W, H), i = dedans.find(j => P[j] !== 1); let monde = 0; for (let q = 1; q < B.taille.length; q++) if (B.taille[q] > B.taille[monde]) monde = q;
      if (i === undefined || B.nom[i] !== monde) { o.refaite = m.tic - o.t; vives.splice(k, 1); }
    }
    avant = P;
  } };
}
/** Au Détour, un joueur qui agit plus que l'automate : il relie deux bras de son corps, proches sur la carte et loin l'un de l'autre dans le corps, dès qu'il le peut. */
export function joueurQuiRelie() {
  const base = creerPolitiqueEcran('detour'), vue = creerVueObservee(); let dernier = 0;
  return (o, sortie) => {
    const n = base.decider(o, sortie); if (n > 0 || !decide(o.tic) || o.tic - dernier < PAS_RELIER) return n;
    const v = vue.lire(o), b = jetonsLibres(v) > 0 ? deuxBras(v) : null; if (b === null) return 0;
    dernier = o.tic; sortie.push({ type: 'appeler', ordre: 'relier', x: b[0][0], y: b[0][1], x2: b[1][0], y2: b[1][1] }); return 1;
  };
}
// deux cellules du corps à moins de ECART_BRAS cellules l'une de l'autre sur la carte, à DETOUR_BRAS pas au moins dans le corps, que Relier accepte ; les plus loin dans le corps
function deuxBras(v) {
  const { W, H, proprio: P } = v, C = []; for (let i = 0; i < v.N; i++) if (P[i] === 1) C.push(i);
  let mieux = null, d = DETOUR_BRAS - 1; const dist = new Int32Array(v.N);
  for (let k = 0; k < C.length; k += 3) {
    const a = C[k], ax = a % W, ay = (a - ax) / W; dist.fill(-1); dist[a] = 0; const file = [a];
    for (const i of file) for (let w = 0; w < 8; w++) { const x = i % W + DX[w], y = Math.floor(i / W) + DY[w], j = y * W + x; if (x >= 0 && y >= 0 && x < W && y < H && P[j] === 1 && dist[j] < 0) { dist[j] = dist[i] + 1; file.push(j); } }
    for (const b of C) { const x = b % W, y = (b - x) / W; if (dist[b] > d && Math.max(Math.abs(x - ax), Math.abs(y - ay)) <= ECART_BRAS && apercuRelier(v, [ax, ay], [x, y]).refus === null) { d = dist[b]; mieux = [[ax, ay], [x, y]]; } }
  }
  return mieux;
}
/** Au Détour, un joueur qui agit au début, puis regarde : il ne décide plus rien après FIN_ORDRES (bouclesDe ôte les gestes manqués que l'automate refait). */
export function joueurQuiRegarde() { const base = creerPolitiqueEcran('detour'); return (o, sortie) => (o.tic >= FIN_ORDRES ? 0 : base.decider(o, sortie)); }
const JOUEURS = { 'detour-relie': joueurQuiRelie, 'detour-regarde': joueurQuiRegarde, 'detour-repete': joueurQuiRegarde };
/** Ceux qui attendent, à part de ceux qui agissent (décision 213 a). */
export const ATTENDENT = Object.freeze(['attendre', 'attendre3', 'detour-regarde']);
/**
 * Une partie : `L`, les boucles perdues dans le monde ; `E`, ce que l'écran en dit, la croix à son tic, `{ t, x, y, mot : 'boucle' | 'rupture', reste : les tics qu'elle a duré }` ; `D`, les
 * détours lus par boucle.js dès quatre pas, pour choisir le seuil sur les graines de tri.
 */
export function bouclesDe(quoi, graine, { fin = Infinity, tri = false } = {}) {
  const { lieu, ordres: tous } = journalDe(quoi, graine, JOUEURS[quoi] ? { lieu: 'detour', decider: JOUEURS[quoi]() } : null, fin);
  // `detour-regarde` ne donne aucun ordre après FIN_ORDRES. L'automate à l'écran, lui, refait sans fin un geste qu'il a manqué : `detour-repete` garde ces ordres-là (forme d'avant de
  // `detour-regarde`, qui passait pour un joueur qui attend ; trouvé au lot T2b-11)
  const ordres = quoi === 'detour-regarde' ? tous.filter(o => o.tic < FIN_ORDRES) : tous, P = creerPartie(lireLieu(lieu), { graine, journal: ordres }), m = mondeDe(P), S = suivreBoucles(), lecteur = creerLecteur(), R = creerRessenti(), B = tri ? creerBoucles(4) : null, E = [], D = [], vues = new Map();
  while (m.tic < fin && avancerPartie(P, 1) !== 0 && m.organismes[1]) {
    S.voir(P); const t = prendreTrame(P); if (!t) break;
    const v = lecteur.lire(t.buffer); R.trame(v);
    for (const c of R.modele.ruptures) { if (c.soi !== true) continue; let e = vues.get(c); if (e === undefined) { vues.set(c, e = { t: v.tic, x: c.x, y: c.y, mot: c.a === undefined ? 'rupture' : 'boucle', reste: 0 }); E.push(e); } e.reste = v.tic - e.t; }
    if (B !== null) { const b = B.suivre(v); if (b !== null) D.push({ t: v.tic, x: b.c % v.W, y: Math.floor(b.c / v.W), detour: b.detour }); }
    rendreTrame(P, t.buffer);
  }
  return { L: S.L, E, D, fin: m.tic };
}
/**
 * « Pose un Appel dessus : ton corps le recoud » : pour chaque croix « un chemin de moins » de la partie, la même partie sans autre ordre après elle, avec un Appel sur la croix (`avec`) et sans
 * (`sans`) : les tics avant que ses deux bords se rejoignent par moins que le détour (null : pas en RECOUDRE tics). Sans Appel libre, le plus vieux est levé d'abord, des deux côtés.
 */
export function recoudre(quoi, graine) {
  const { E } = bouclesDe(quoi, graine), { lieu, ordres } = journalDe(quoi, graine, JOUEURS[quoi] ? { lieu: 'detour', decider: JOUEURS[quoi]() } : null), L = [];
  for (const e of E.filter(o => o.mot === 'boucle')) {
    let plaie = false;   // la croix sur une plaie fraîche : l'écran n'y conseille pas d'Appel
    const mesurer = appel => {
      const P = creerPartie(lireLieu(lieu), { graine, journal: ordres.filter(o => o.tic <= e.t) }), m = mondeDe(P), lecteur = creerLecteur(), B = creerBoucles(); let bords = null, pose = !appel, leve = false;
      while (m.tic <= e.t + RECOUDRE && avancerPartie(P, 1) !== 0 && m.organismes[1]) {
        const t = prendreTrame(P); if (!t) break; const v = lecteur.lire(t.buffer), b = B.suivre(v), libres = jetonsLibres(v);
        if (bords === null && b !== null && v.tic === e.t) { bords = [b.a, b.b]; plaie = (v.porteeLame[b.c] & PL_SOL_EN_PLAIE) !== 0; }
        if (bords !== null && v.tic > e.t && B.refaite(v, ...bords)) { rendreTrame(P, t.buffer); return v.tic - e.t; }
        if (v.tic >= e.t && libres === 0 && !leve && !pose) { const o = plusVieille(v); if (o >= 0) soumettreJoueur(P, { type: 'rappeler', epingle: o }); leve = true; }
        if (v.tic >= e.t && libres > 0 && !pose) { soumettreJoueur(P, { type: 'appeler', x: e.x, y: e.y, typeAppel: 'etendue' }); pose = true; }
        rendreTrame(P, t.buffer);
      }
      return null;
    };
    L.push({ t: e.t, x: e.x, y: e.y, avec: mesurer(true), sans: mesurer(false), plaie });
  }
  return L;
}
const plusVieille = v => { let n = -1, t0 = Infinity; for (let b = 0; b < EP_LIGNES * EP_LARGEUR; b += EP_LARGEUR) if (v.epingles[b + EP_NUMERO] !== VIDE && v.epingles[b + EP_T0] < t0) { t0 = v.epingles[b + EP_T0]; n = v.epingles[b + EP_NUMERO]; } return n; };
/** La boucle perdue du monde que dit la croix `e` (même tic, PRES cellules au plus : une coupe large a deux milieux), ou null. */
export const memeBoucle = (L, e) => L.filter(o => Math.abs(o.t - e.t) <= 1 && Math.max(Math.abs(o.x - e.x), Math.abs(o.y - e.y)) <= PRES).sort((a, b) => b.trou - a.trou)[0] ?? null;
/** Les comptes d'une partie : `perdues`, les boucles d'au moins GRAND cellules de creux ; `dites`, celles qui ont une croix, de boucle ou de rupture ; `croix`, les croix « un chemin de moins » ; `vraies`, celles d'une boucle d'au moins GRAND cellules ; `pores`, celles d'un creux plus petit ; `fausses`, celles d'aucune boucle. */
export function compter({ L, E }) {
  const G = L.filter(o => o.trou >= GRAND), c = E.filter(e => e.mot === 'boucle'), de = c.map(e => memeBoucle(L, e));
  return { perdues: G.length, dites: G.filter(o => E.some(e => memeBoucle([o], e) !== null)).length, croix: c.length, vraies: de.filter(o => o !== null && o.trou >= GRAND).length, pores: de.filter(o => o !== null && o.trou < GRAND).length, fausses: de.filter(o => o === null).length };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [quois, ab] = process.argv.slice(2), g = /^(\d+)-(\d+)$/.exec(ab ?? ''), json = process.argv.includes('--json'), tri = process.argv.includes('--tri'), T = new Map();
  if (!quois || g === null) { console.error('usage : node tools/sondes/boucles-211.mjs <plan | lieu>[,…] <a-b> [--json] [--tri] [--recoudre]'); process.exit(2); }
  if (process.argv.includes('--recoudre')) {
    const l = []; for (const quoi of quois.split(',')) for (let k = Number(g[1]); k <= Number(g[2]); k++) for (const o of recoudre(quoi, k)) { l.push(o); if (json) console.log(JSON.stringify({ partie: quoi, graine: k, ...o })); }
    const mi = c => l.map(o => o[c] ?? Infinity).sort((a, b) => a - b)[l.length >> 1] ?? null;
    for (const plaie of [false, true]) { const q = l.filter(o => o.plaie === plaie); console.log(JSON.stringify({ resume: 'recoudre', plaie, graines: ab, croix: q.length, avec: q.filter(o => o.avec !== null).length, sans: q.filter(o => o.sans !== null).length })); }
    console.log(JSON.stringify({ resume: 'recoudre', graines: ab, croix: l.length, avec: l.filter(o => o.avec !== null).length, sans: l.filter(o => o.sans !== null).length, medianeAvec: mi('avec'), medianeSans: mi('sans') })); process.exit(0);
  }
  for (const quoi of quois.split(',')) for (let k = Number(g[1]); k <= Number(g[2]); k++) {
    const r = bouclesDe(quoi, k, { tri }), c = compter(r);
    if (json) console.log(JSON.stringify({ partie: quoi, graine: k, fin: r.fin, ...c, boucles: r.L, croixDe: r.E, ...(tri ? { detours: r.D } : {}) }));
    for (const cle of [quoi, ATTENDENT.includes(quoi) ? 'ceux qui attendent' : 'ceux qui agissent']) { const s = T.get(cle) ?? { parties: 0, pertes: 0, perdues: 0, dites: 0, croix: 0, vraies: 0, pores: 0, fausses: 0 }; s.parties++; s.pertes += r.L.length; for (const q of Object.keys(c)) s[q] += c[q]; T.set(cle, s); }
  }
  for (const [cle, s] of T) console.log(JSON.stringify({ resume: cle, graines: ab, ...s }));
}
