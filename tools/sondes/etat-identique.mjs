// Décision 185 du J3 (cahier, § 0.67) : l'état du monde est-il le même, à l'octet, tic par tic, dans deux copies du dépôt ? Onze parties de Premier contact : les
// quatre journaux des joueurs neufs, une où le joueur mène son cœur (décision 186 b), et six parties des plans (assaut, trancher, vivres, graines 1 et 2). Chaque copie joue le même journal et écrit sa trame à
// chaque tic ; les deux mondes sont comparés après chaque tic : tous les champs du monde et des organismes, octet par octet, et le reste de l'état.
//
//   nice -n 19 node tools/sondes/etat-identique.mjs <copie d'avant> <copie d'après> [--fin=6000] [--parties=2] [--hors=coups,comptes]
//
// `--hors` (décision 194 b et d) : des clés de l'état du J2 d'un organisme qu'une seule des deux copies a, laissées hors de la comparaison (un relevé qu'aucune règle ne lit).
// Une ligne par partie : tics comparés, premier écart (null : aucun), `trame` : le premier tic dont les octets de la trame diffèrent (null : aucun ; décision 189 e ; une
// trame plus grande diffère dès le premier, sans que l'état ait changé), et le temps médian d'un tic, trame comprise, dans chaque copie. Code 1 au premier écart d'état.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const typer = (_, x) => (ArrayBuffer.isView(x) ? [x.constructor.name, ...x] : x instanceof Map ? ['Map', ...x] : x instanceof Set ? ['Set', ...x] : typeof x === 'number' && !Number.isFinite(x) ? String(x) : x);
const octets = t => new Uint8Array(t.buffer, t.byteOffset, t.byteLength), pareils = (a, b) => a.byteLength === b.byteLength && Buffer.compare(octets(a), octets(b)) === 0;
/** Le premier écart entre deux mondes, null s'ils sont les mêmes à l'octet. */
export function ecartMondes(a, b, hors = []) {
  const reste = m => JSON.stringify([m.tic, m.alea.etat, m.brule, m.apporte], typer);
  if (reste(a) !== reste(b)) return 'tic, hasard, brûlé ou apporté';
  const comparer = (x, y, nom) => { for (const [u, v] of ArrayBuffer.isView(x) ? [[x, y]] : x.map((u, k) => [u, y[k]])) if (!pareils(u, v)) return nom; return null; };
  for (const c of a.champs) { const e = comparer(a[c.nom], b[c.nom], `monde.${c.nom}`); if (e !== null) return e; }
  if (a.organismes.length !== b.organismes.length) return 'organismes';
  for (let id = 1; id < a.organismes.length; id++) {
    const p = a.organismes[id], q = b.organismes[id];
    if (p.n !== q.n) return `organisme ${id} : n`;
    for (const c of a.champsOrganisme) { const e = comparer(p[c.nom], q[c.nom], `organisme ${id} : ${c.nom}`); if (e !== null) return e; }
    if (!pareils(p.liste.subarray(0, p.n), q.liste.subarray(0, q.n))) return `organisme ${id} : liste`;
    const sans = (cle, x) => (cle === 'etatJ2' ? Object.fromEntries(Object.entries(x[cle]).filter(([k]) => !hors.includes(k))) : x[cle]);
    for (const cle of ['P', 'etat', 'etatJ2']) if (JSON.stringify(sans(cle, p), typer) !== JSON.stringify(sans(cle, q), typer)) return `organisme ${id} : ${cle}`;
  }
  for (const cle of ['etat', 'etatJ2']) if (JSON.stringify(a[cle], typer) !== JSON.stringify(b[cle], typer)) return `monde.${cle}`;
  return null;
}
const mediane = l => (l.length === 0 ? 0 : l.toSorted((a, b) => a - b)[l.length >> 1]);
/** Le même journal joué dans les deux copies ; `A`, `B` : leurs partie.js et arène ; rend { tics, ecart, avant, apres } (ms). */
export function comparerPartie(A, B, graine, ordres, fin = 6000, hors = []) {
  const P = [A, B].map(M => M.creerPartie(M.lireLieu('contact'), { graine, journal: ordres })), m = [A.mondeDe(P[0]), B.mondeDe(P[1])], T = [[], []];
  let ecart = null, trame = null;
  while (ecart === null && m[0].tic < fin) {
    let joue = 0; const debut = m[0].tic & 1, lues = [null, null];
    for (let k = 0; k < 2; k++) { const c = (k + debut) & 1, M = c === 0 ? A : B, t0 = performance.now(); joue += M.avancerPartie(P[c], 1); const t = M.prendreTrame(P[c]); T[c].push(performance.now() - t0); if (t) { if (trame === null) lues[c] = Buffer.from(new Uint8Array(t.buffer)); M.rendreTrame(P[c], t.buffer); } }
    if (joue === 0) break;
    const e = ecartMondes(m[0], m[1], hors); if (e !== null) ecart = [m[0].tic, e];
    if (trame === null && lues[0] !== null && !(lues[1] !== null && lues[0].equals(lues[1]))) trame = m[0].tic;
  }
  return { tics: m[0].tic, ecart, trame, avant: mediane(T[0].slice(500)), apres: mediane(T[1].slice(500)) };
}
/** Une copie du dépôt : sa partie et ses lieux. */
export async function charger(racine) {
  const imp = p => import(pathToFileURL(resolve(racine, p)).href);
  return { ...await imp('src/jeu/partie.js'), lireLieu: (await imp('tools/automates/scriptes.mjs')).lireLieu };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [avant, apres] = process.argv.slice(2).filter(a => !a.startsWith('--')), option = (nom, d) => Number(process.argv.find(a => a.startsWith(`--${nom}=`))?.split('=')[1] ?? d);
  if (!avant || !apres) { console.error('usage : node tools/sondes/etat-identique.mjs <copie d\'avant> <copie d\'après> [--fin=6000] [--parties=2]'); process.exit(2); }
  const A = await charger(avant), B = await charger(apres), { journalDePlan } = await import('./arret-183.mjs'), parties = [];
  const hors = (process.argv.find(a => a.startsWith('--hors='))?.split('=')[1] ?? '').split(',').filter(Boolean);
  for (const [j, g] of [['d', 13], ['d', 14], ['e', 21], ['e', 22]]) parties.push([`joueur neuf ${j}`, g, () => JSON.parse(readFileSync(new URL(`../../tests/donnees/neuf-${j}-contact-${g}.json`, import.meta.url), 'utf8')).ordres.map(([tic, commande]) => ({ tic, commande }))]);
  // (décision 186 b) une partie où le joueur envoie son cœur quelque part : le champ 52 y écrit le chemin de l'ordre
  const mene = JSON.parse(readFileSync(new URL('../../tests/donnees/t2b1a-coeur-merci-g13.json', import.meta.url), 'utf8')); parties.push(['cœur mené', mene.graine, () => mene.journal]);
  for (let g = 1; g <= option('parties', 2); g++) for (const plan of ['assaut', 'trancher', 'vivres']) parties.push([plan, g, () => journalDePlan(plan, g)]);
  let faux = 0;
  for (const [nom, g, lire] of parties) { const r = comparerPartie(A, B, g, await lire(), option('fin', 6000), hors); faux += r.ecart === null ? 0 : 1; console.log(JSON.stringify({ partie: nom, graine: g, tics: r.tics, ecart: r.ecart, trame: r.trame, avant: +r.avant.toFixed(3), apres: +r.apres.toFixed(3) })); }
  process.exit(faux === 0 ? 0 : 1);
}
