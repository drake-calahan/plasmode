// Décision 237 (a) du J3 (cahier, § 0.119), lot T2b-15 : ce que la feuille d'un bras lent dit de faire le fait-il avancer ? Les quatre plans de Premier contact ; à chaque bras qui devient lent (arret.js, `lent`),
// la partie est copiée, et trente secondes se jouent sans autre ordre du joueur, une fois par geste :
//   rien    : personne ne fait rien ;
//   dabord  : [D'abord] à cette épingle ;
//   lever   : l'autre épingle, la plus servie, est levée ;
//   seul    : toutes les autres sont levées (ce que « garde moins d'Appels à la fois » donne de mieux).
// `gains` : les cellules gagnées à 10, 20 et 30 s, plus près de l'épingle ou sur son flocon. Un geste sert s'il en donne trois de plus que rien, en vingt secondes ; il nuit s'il en ôte trois.
//
//   nice -n 10 node tools/sondes/remedes-237.mjs [--plans assaut,trancher,vivres,attendre3] [--graines 1-10] [--json]
//   node tools/sondes/remedes-237.mjs --reunir f.jsonl [g.jsonl …]
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { avancerPartie, creerPartie, instantanePartie, mondeDe, prendreTrame, rendreTrame, restaurerPartie, soumettreJoueur } from '../../src/jeu/partie.js';
import { creerLecteur, EP_LARGEUR, EP_LIGNES, EP_NUMERO, EP_X, EP_Y, OR_DABORD, OR_LARGEUR, OR_ORDRE, OR_SERVIE, OR_TENUES, JOUEUR, VIDE } from '../../src/interface/lecteur-trame.js';
import { creerArrets } from '../../src/interface/arret.js';
import { distancesVers } from '../../src/interface/route.js';
import { lireLieu } from '../automates/scriptes.mjs';
import { journalDePlan } from './arret-183.mjs';

const TEMPS = [100, 200, 300], UNE_FOIS = 200, SERT = 3;   // tics ; un même bras ne se recompte qu'après vingt secondes ; cellules
const rangDe = (v, numero) => { for (let r = 0; r < EP_LIGNES; r++) if (v.epingles[r * EP_LARGEUR + EP_NUMERO] === numero) return r; return -1; };
const pres = (P, D) => { let l = Infinity; for (let i = 0; i < P.length; i++) if (P[i] === JOUEUR && D[i] >= 0 && D[i] < l) l = D[i]; return l; };
/** Une partie : un cas par bras lent, `{ tic, numero, cause, place, rang, servie, autres : [[numero, servie, dabord]], gains : { geste : [10 s, 20 s, 30 s] } }` ; null, l'épingle n'y est plus (son compte est fini). */
export async function mesurerRemedes(plan, graine, fin = Infinity) {
  const lieu = lireLieu('contact'), P = creerPartie(lieu, { graine, journal: await journalDePlan(plan, graine) }), m = mondeDe(P), lecteur = creerLecteur(), A = creerArrets(), lents = new Map(), cas = [];
  while (m.tic < fin && avancerPartie(P, 1) !== 0 && m.organismes[1]) {
    const t = prendreTrame(P); if (!t) break; const v = lecteur.lire(t.buffer); A.suivre(v);
    for (const c of A.causes) {
      if (!c.lent) continue; const avant = lents.get(c.numero) ?? -Infinity; lents.set(c.numero, v.tic); if (v.tic - avant < UNE_FOIS) continue;
      const r = rangDe(v, c.numero), autres = []; for (let k = 0; k < EP_LIGNES; k++) if (k !== r && v.epingles[k * EP_LARGEUR + EP_NUMERO] !== VIDE && v.ordres[k * OR_LARGEUR + OR_ORDRE] > 0) autres.push([v.epingles[k * EP_LARGEUR + EP_NUMERO], v.ordres[k * OR_LARGEUR + OR_SERVIE], v.ordres[k * OR_LARGEUR + OR_DABORD]]);
      const D = new Int32Array(v.N); distancesVers(v, v.epingles[r * EP_LARGEUR + EP_Y] * v.W + v.epingles[r * EP_LARGEUR + EP_X], D);
      const de = pres(v.proprio, D), tenues = v.ordres[r * OR_LARGEUR + OR_TENUES], photo = instantanePartie(P), forte = autres.reduce((a, b) => (a === null || b[1] > a[1] ? b : a), null), gestes = { rien: [] };
      if (autres.length > 0) { gestes.dabord = [{ type: 'prioriser', epingle: c.numero }]; gestes.lever = [{ type: 'rappeler', epingle: forte[0] }]; if (autres.length > 1) gestes.seul = autres.map(([epingle]) => ({ type: 'rappeler', epingle })); }
      if (v.ordres[r * OR_LARGEUR + OR_DABORD] === 1) delete gestes.dabord;   // il l'a déjà : le même ordre le lui ôterait
      const gains = {};
      for (const [nom, ordres] of Object.entries(gestes)) {
        const F = restaurerPartie(lieu, photo), l = creerLecteur(); for (const o of ordres) soumettreJoueur(F, o); gains[nom] = []; let joue = 0;
        for (const q of TEMPS) { const n = avancerPartie(F, q - joue); joue = q; const u = prendreTrame(F); if (n === 0 || !u) { gains[nom].push(null); continue; } const w = l.lire(u.buffer), k = rangDe(w, c.numero); gains[nom].push(k < 0 ? null : Math.round((de - pres(w.proprio, D)) / 5) + w.ordres[k * OR_LARGEUR + OR_TENUES] - tenues); rendreTrame(F, u.buffer); }
      }
      cas.push({ tic: v.tic, numero: c.numero, cause: c.cause, place: c.place, rang: c.rang, servie: v.ordres[r * OR_LARGEUR + OR_SERVIE], autres, gains });
    }
    rendreTrame(P, t.buffer);
  }
  return { plan, graine, cas };
}
/** Par famille (la cause, et combien de fois plus la plus servie des autres reçoit), et par geste : combien de cas, combien où il sert, combien où il nuit, et le gain médian à vingt secondes. */
export function resumerRemedes(L) {
  const R = {}, med = l => (l.length === 0 ? null : [...l].sort((a, b) => a - b)[l.length >> 1]);
  for (const { cas } of L) for (const c of cas) {
    const plus = Math.max(0, ...c.autres.map(a => a[1])), x = plus / Math.max(1, c.servie), f = c.autres.length === 0 ? 'seul' : c.cause === 'dabord' ? (c.place ? 'mieux placée' : 'd\'abord') : `sucre, autre ${x >= 5 ? '5 à 10 fois' : x >= 2 ? '2 à 5 fois' : x >= 1 ? '1 à 2 fois' : 'moins'}`, F = R[f] ??= { n: 0, sansService: 0 };
    F.n++; if (c.servie === 0) F.sansService++;
    for (const [g, l] of Object.entries(c.gains)) { const G = F[g] ??= { n: 0, sert: 0, nuit: 0, eteint: 0, l: [] }, a = l[1], b = c.gains.rien[1]; G.n++; if (a === null) { G.eteint++; continue; } G.l.push(a); if (a - (b ?? 0) >= SERT) G.sert++; if (a - (b ?? 0) <= -SERT) G.nuit++; }
  }
  for (const F of Object.values(R)) for (const G of Object.values(F)) if (G.l) { G.gain = med(G.l); delete G.l; }
  return R;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), opt = (n, def) => { const k = args.indexOf(`--${n}`); return k >= 0 ? args[k + 1] : def; }, r = args.indexOf('--reunir'), L = [];
  if (r >= 0) { console.log(JSON.stringify(resumerRemedes(args.slice(r + 1).flatMap(f => readFileSync(f, 'utf8').split('\n').filter(l => l.startsWith('{"plan"')).map(l => JSON.parse(l)))), null, 1)); process.exit(0); }
  const [a, b = a] = opt('graines', '1-10').split('-').map(Number);
  for (const plan of opt('plans', 'assaut,trancher,vivres,attendre3').split(',')) for (let g = a; g <= b; g++) { const q = await mesurerRemedes(plan, g, Number(opt('fin', Infinity))); L.push(q); if (args.includes('--json')) console.log(JSON.stringify(q)); }
  if (!args.includes('--json')) console.log(JSON.stringify(resumerRemedes(L), null, 1));
}
