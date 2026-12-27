// Décision 190 (e) du J3 (cahier, § 0.72) : « Rompu ici » se dit-il pour rien ? Au Détour, le sixième joueur neuf l'a lu, avec « Ce qui est au-delà n'est plus relié à ton
// cœur », quand son corps passait de 55 à 54 cellules. Chaque événement `rupture` d'une partie : sa cause, et la taille du plus gros morceau vivant qu'il sépare
// des cœurs, par la trame de ce tic (morceauSepare de ressenti.js) et par le monde.
//
//   nice -n 19 node tools/sondes/rompu-190.mjs <plan | lieu | journal.json> <a-b> [--json]
//
//   <plan> : vivres, assaut… à Premier contact (plans-contact.mjs) ; <lieu> : detour, lampe, dedale, joué par l'automate à l'écran ; <journal.json> : { lieu, ordres: [[tic, commande], …] }.
// Résumé : `ruptures`, `petites` (un morceau de moins de cinq cellules, qui ne se dit plus), `tailles` (combien de chaque taille, 20 et plus ensemble), `causes` (par cause : [ruptures, petites]),
// `recousues` (des autres, celles dont le morceau est relié ou mort dans les deux secondes).
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { avancerPartie, creerPartie, mondeDe } from '../../src/jeu/partie.js';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { lireLieu } from '../automates/scriptes.mjs';
import { CAUSES_RUPTURE } from '../../src/logique/trame-format.js';
import { journalDePlan } from './arret-183.mjs';

export const PETIT = 5;
const NOMS = Object.fromEntries(Object.entries(CAUSES_RUPTURE).map(([n, c]) => [c, n]));

/** Les cellules vivantes du joueur, dans le monde `m`, reliées à un de ses cœurs, un octet par cellule : de proche en proche, une diagonale fermée par un mur ou un autre ne passe pas. */
export function relies(m, sources, sauf = null) {
  const vu = new Uint8Array(m.N), file = sources.filter(i => i >= 0 && m.proprio[i] === 1 && (sauf === null || sauf[i] === 0)); for (const i of file) vu[i] = 1;
  for (const i of file) for (const k of m.voisin) {
    const j = i + k; if (m.proprio[j] !== 1 || vu[j] !== 0 || (sauf !== null && sauf[j] !== 0)) continue;
    const a = i - (i % m.L) + (j % m.L), b = j - (j % m.L) + (i % m.L); if (a !== i && a !== j && (m.mur[a] || m.mur[b] || m.proprio[a] > 1 || m.proprio[b] > 1)) continue;
    vu[j] = 1; file.push(j);
  }
  return { vu, n: file.length, file };
}
/** Le plus gros morceau vivant, séparé des cœurs, qui touche la cellule `i` du monde `m` : ses cellules. */
export function morceau(m, i) {
  const coeur = relies(m, m.organismes[1].etat.coeurs.map(c => c.cellule)); let mieux = [];
  for (const k of m.voisin) { const j = i + k; if (m.proprio[j] === 1 && coeur.vu[j] === 0) { const q = relies(m, [j], coeur.vu); if (q.n > mieux.length) mieux = q.file; } }
  return mieux;
}
/** Suit les ruptures d'une partie : `voir(P)` après chaque tic ; `L`, une ligne par rupture. */
export function suivreRuptures() {
  const L = [], vives = []; let dernier = -1;   // le monde garde ses événements jusqu'à la trame suivante : chacun se compte une fois, par son tic
  return { L, voir(P) {
    const m = mondeDe(P), avant = dernier; if (!m.organismes[1]) return;
    for (const e of m.evenements) if (e.tic > avant) { dernier = Math.max(dernier, e.tic); if (e.type !== 'rupture' || e.org !== 1) continue; const q = morceau(m, e.cellule), o = { t: m.tic, cause: NOMS[e.cause] ?? 'sans nom', taille: q.length, recousu: null }; L.push(o); if (q.length >= PETIT) vives.push([o, q]); }
    for (let k = vives.length - 1; k >= 0; k--) {
      const [o, q] = vives[k]; if (m.tic - o.t > 20) { vives.splice(k, 1); continue; }
      const c = relies(m, m.organismes[1].etat.coeurs.map(h => h.cellule)); if (q.every(i => m.proprio[i] !== 1 || c.vu[i] === 1)) { o.recousu = m.tic - o.t; vives.splice(k, 1); }
    }
  } };
}
/** Les ruptures de la partie `quoi` (un plan, un lieu ou un fichier) à la graine `graine`. */
export async function rupturesDe(quoi, graine, { fin = Infinity } = {}) {
  const S = suivreRuptures();
  if (['detour', 'lampe', 'dedale', 'contact'].includes(quoi)) { partieEcranJ2(quoi, graine, { suivre: S.voir, ...(fin === Infinity ? {} : { duree: fin }) }); return S.L; }
  const j = quoi.endsWith('.json') ? JSON.parse(readFileSync(quoi, 'utf8')) : null, ordres = j === null ? await journalDePlan(quoi, graine) : j.ordres.map(([tic, commande]) => ({ tic, commande }));
  const P = creerPartie(lireLieu(j?.lieu ?? 'contact'), { graine, journal: ordres }); while (mondeDe(P).tic < fin && avancerPartie(P, 1) !== 0) S.voir(P);
  return S.L;
}
export function resumer(L) {
  const tailles = {}, causes = {}; for (const o of L) { const k = o.taille >= 20 ? '20 et plus' : o.taille; tailles[k] = (tailles[k] ?? 0) + 1; const c = causes[o.cause] ??= [0, 0]; c[0]++; if (o.taille < PETIT) c[1]++; }
  return { ruptures: L.length, petites: L.filter(o => o.taille < PETIT).length, recousues: L.filter(o => o.recousu !== null).length, tailles, causes };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [quoi, ab] = process.argv.slice(2), g = /^(\d+)-(\d+)$/.exec(ab ?? ''), json = process.argv.includes('--json'), T = [];
  if (!quoi || g === null) { console.error('usage : node tools/sondes/rompu-190.mjs <plan | lieu | journal.json> <a-b> [--json]'); process.exit(2); }
  for (let k = Number(g[1]); k <= Number(g[2]); k++) { const L = await rupturesDe(quoi, k); T.push(...L); if (json) for (const o of L) console.log(JSON.stringify({ partie: quoi, graine: k, ...o })); }
  console.log(JSON.stringify({ resume: true, partie: quoi, graines: ab, ...resumer(T) }));
}
