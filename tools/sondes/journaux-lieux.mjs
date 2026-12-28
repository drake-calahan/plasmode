// PLASMODE v2 — décision 189 (d) du cahier du J3 (§ 0.71) : un journal joué par la version en ligne se rejoue-t-il au bit près dans la nouvelle, lieu par lieu ?
// Chaque lieu est joué dans la copie d'avant, par son joueur scripté (graines 1 à --graines) et, à l'acte I, par l'automate à l'écran ; le même journal passe
// ensuite dans les deux copies, sur les données de lieu de chacune. Après chaque tic, les deux mondes sont comparés sur tout ce que la version d'avant a : les
// champs du monde et des organismes octet par octet, le reste de l'état clé par clé. Ce que la nouvelle version ajoute seule n'est pas un écart : `neufs` le
// nomme. Un écart se rejoue une seconde fois sans l'étape « odeurs » de la décision 161 (k), que 188 (a) borne : `sans161k` dit où il reste (null : nulle part).
//
//   nice -n 19 node tools/sondes/journaux-lieux.mjs <copie d'avant> <copie d'après> [--graines=3 | --graines=1-3] [--fin=7200] [--lieux=eveil,detour,…]
//
// Une ligne JSON par partie : tics comparés, `ecart` [tic, quoi] ou null, `sans161k`, `neufs`, l'issue dans chaque copie. Le code est 0 : c'est un relevé.
// (Lot T3-1, décision 230, jugement 4) `tombe` : à l'écart, l'organisme dont un ordre du cœur finissait ce tic-là, dans la copie d'avant, sans que le cœur soit arrivé ; null sinon.
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const octets = t => new Uint8Array(t.buffer, t.byteOffset, t.byteLength), pareils = (a, b) => a.byteLength === b.byteLength && Buffer.compare(octets(a), octets(b)) === 0;
const simple = v => v === null || typeof v !== 'object';
/** Le premier écart de `b` à `a` sur ce que `a` a, en mots (null : aucun) ; `neufs` reçoit les clés que `b` a seul. */
export function ecart(a, b, nom, neufs) {
  if (simple(a) || simple(b)) return Object.is(a, b) ? null : `${nom} : ${String(a).slice(0, 20)} → ${String(b).slice(0, 20)}`;
  if (ArrayBuffer.isView(a)) return ArrayBuffer.isView(b) && pareils(a, b) ? null : nom;
  if (a instanceof Map || a instanceof Set) return ecart([...a], [...b], nom, neufs);
  if (Array.isArray(a) && a.length !== b.length) return `${nom} : ${a.length} → ${b.length}`;
  for (const k of Object.keys(b)) if (!(k in a)) neufs.add(`${nom.replace(/\.\d+/g, '')}.${k}`);
  for (const k of Object.keys(a)) { if (typeof a[k] === 'function') continue; const e = ecart(a[k], b[k], `${nom}.${k}`, neufs); if (e !== null) return e; }
  return null;
}
/** Le premier écart entre deux mondes, sur ce que le premier a. */
export function ecartMondes(a, b, neufs = new Set()) {
  for (const cle of ['tic', 'brule', 'apporte']) { const e = ecart(a[cle], b[cle], cle, neufs); if (e !== null) return e; }
  if (JSON.stringify(a.alea.etat) !== JSON.stringify(b.alea.etat)) return 'hasard';
  for (const c of a.champs) { const e = ecart(a[c.nom], b[c.nom], `monde.${c.nom}`, neufs); if (e !== null) return e; }
  if (a.organismes.length !== b.organismes.length) return 'organismes';
  for (let id = 1; id < a.organismes.length; id++) {
    const p = a.organismes[id], q = b.organismes[id]; if (p.n !== q.n) return `organisme ${id} : ${p.n} → ${q.n} cellules`;
    for (const c of a.champsOrganisme) { const e = ecart(p[c.nom], q[c.nom], `organisme ${id}.${c.nom}`, neufs); if (e !== null) return e; }
    if (!pareils(p.liste.subarray(0, p.n), q.liste.subarray(0, q.n))) return `organisme ${id}.liste`;
    for (const cle of ['P', 'etat', 'etatJ2']) { const e = ecart(p[cle], q[cle], `organisme ${id}.${cle}`, neufs); if (e !== null) return e; }
  }
  for (const cle of ['etat', 'etatJ2']) { const e = ecart(a[cle], b[cle], `monde.${cle}`, neufs); if (e !== null) return e; }
  return null;
}
/** Les ordres du cœur en cours dans le monde `m` : [organisme, rang, x, y]. */
const enRoute = m => m.organismes.slice(1).flatMap((o, k) => (o?.etat?.coeurs ?? []).flatMap((h, r) => (h?.deplacement?.actif ? [[k + 1, r, h.deplacement.x, h.deplacement.y]] : [])));
/** L'organisme dont un ordre de `avant` (enRoute) vient de finir sans que son cœur soit à la cible, ou null. */
function tombe(m, avant) {
  for (const [id, r, x, y] of avant) { const h = m.organismes[id]?.etat?.coeurs?.[r]; if (h && !h.deplacement.actif && h.cellule !== y * m.L + x) return id; }
  return null;
}
/** Le journal `ordres` dans les deux copies ; `sansOdeurs` : la seconde sans l'étape de 161 (k). */
export function comparerJournal(A, B, lieu, graine, ordres, { fin = 7200, sansOdeurs = false } = {}) {
  const P = [A, B].map(M => M.creerPartie(M.lireLieu(lieu), { graine, journal: ordres })), m = [A.mondeDe(P[0]), B.mondeDe(P[1])], neufs = new Set();
  if (sansOdeurs) m[1].etapes.find(e => e.nom === 'odeurs').fonction = w => { w.travail.nSuivis[0] = 0; };
  let e = null, tics = 0, chute = null;
  for (; tics < fin; tics++) {
    const route = e === null ? enRoute(m[0]) : null, j = [A.avancerPartie(P[0], 1), B.avancerPartie(P[1], 1)];
    if (e === null && (e = j[0] !== j[1] ? 'une copie s\'arrête' : ecartMondes(m[0], m[1], neufs)) !== null) { e = [m[0].tic, e]; chute = tombe(m[0], route); if (sansOdeurs) break; }
    if (j[0] + j[1] === 0) break;
  }
  const issue = (M, p) => { const x = M.etatPartie(p); return [x.etat, x.tic]; };
  return { tics, ecart: e, tombe: chute, neufs: [...neufs].sort(), avant: issue(A, P[0]), apres: issue(B, P[1]) };
}
/** Une copie du dépôt : sa partie, ses lieux, ses deux joueurs. */
export async function charger(racine) {
  const imp = p => import(pathToFileURL(resolve(racine, p)).href), s = await imp('tools/automates/scriptes.mjs');
  return { ...await imp('src/jeu/partie.js'), lireLieu: s.lireLieu, jouerScripte: s.jouerScripte, partieEcranJ2: (await imp('tools/arene-ecran.mjs')).partieEcranJ2 };
}
/** Le journal d'une partie jouée dans la copie `A`. */
export function journalJoue(A, lieu, graine, joueur, fin) {
  if (joueur === 'scripte') return A.jouerScripte(lieu, { graine, duree: fin }).journal;
  let P = null; A.partieEcranJ2(lieu, graine, { duree: fin, suivre: p => { P = p; } }); return A.journal(P);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [avant, apres] = process.argv.slice(2).filter(a => !a.startsWith('--')), option = (nom, d) => process.argv.find(a => a.startsWith(`--${nom}=`))?.split('=')[1] ?? d;
  if (!avant || !apres) { console.error('usage : node tools/sondes/journaux-lieux.mjs <copie d\'avant> <copie d\'après> [--graines=3] [--fin=7200] [--lieux=eveil,detour,…]'); process.exit(2); }
  const A = await charger(avant), B = await charger(apres), fin = Number(option('fin', 7200)), [g0, g1] = /^\d+$/.test(option('graines', '3')) ? [1, Number(option('graines', '3'))] : option('graines', '3').split('-').map(Number);
  for (const lieu of option('lieux', 'eveil,detour,contact,lampe,dedale,carmin').split(',')) for (const joueur of ['dedale', 'carmin'].includes(lieu) ? ['scripte'] : ['scripte', 'ecran']) {
    for (let g = g0; g <= g1; g++) {
      const ordres = journalJoue(A, lieu, g, joueur, fin), r = comparerJournal(A, B, lieu, g, ordres, { fin }), s = r.ecart === null ? null : comparerJournal(A, B, lieu, g, ordres, { fin, sansOdeurs: true });
      console.log(JSON.stringify({ lieu, joueur, graine: g, ordres: ordres.length, ...r, ...(s === null ? {} : { sans161k: s.ecart }) }));
    }
  }
}
