// Les attentes du Détour (lot T2b-11, le huitième joueur neuf, nº 9 : « 200 s sur 629 »). À chaque seconde d'une partie, ce qu'un geste pourrait encore changer.
//   nice -n 19 node tools/sondes/attentes-t2b11.mjs <joueur>[,…] <a-b> [--sans]
//   <joueur> : detour, l'automate à l'écran ; detour-relie, le même, qui relie ses bras dès qu'il le peut ; neuf, la partie du huitième joueur
//   neuf (graine 45, tests/aides/detour-45.mjs).
// Rien n'est changé au jeu : la sonde lit le monde après chaque tic ≡ 0 (mod 10), l'évaluation de l'objectif faite (le monde est alors au tic d'après). L'état d'une seconde, le premier qui convient :
//   gagne   la dernière fenêtre a déjà vu le flocon riche tenu (décision 87 b : une évaluation suffit) : plus aucun geste ne change l'issue ;
//   avance  un ordre progresse (moins de DIX_S tics sans progrès), ou le Trésor monte ;
//   faire   le flocon riche n'est pas tenu, ou la coupe annoncée l'emporterait, ou, tant qu'elle n'est pas annoncée, un seul chemin y mène : un geste peut servir ;
//   rien    le flocon tient, la coupe annoncée ne l'emporterait pas, aucun ordre ne progresse et le Trésor est plein : rien n'est demandé.
// Une attente : au moins ATTENTE secondes de suite en « rien » ou « gagne ». `tot` : le tic où la partie finirait si la victoire se disait dès que la dernière fenêtre a vu le flocon tenu TENUES[k] secondes
// de suite, tenu à cette seconde ; -1 si cela n'arrive pas. `--sans` : à chaque attente en « rien », la même partie sans plus aucun ordre dès son début : [début, durée, la fenêtre qui suit est tenue].
// (Lot T2b-12) La fin des vingt secondes est devenue la règle (décision 226 a) : la sonde joue le lieu sans elle, celle qu'elle jugeait ; attentes-t2b12.mjs joue les deux.
import { pathToFileURL } from 'node:url';
import { avancerPartie, creerPartie, etatPartie, mondeDe } from '../../src/jeu/partie.js';
import { lireLieu } from '../automates/scriptes.mjs';
import { journalDe } from './plaie-211.mjs';
import { joueurQuiRelie } from './boucles-211.mjs';
import { ORDRES } from '../../tests/aides/detour-45.mjs';

export const DIX_S = 100, ATTENTE = 20, TENUES = Object.freeze([1, 5, 10, 15, 20, 30]), ETATS = Object.freeze(['avance', 'faire', 'rien', 'gagne']);
const JOUEURS = { 'detour-relie': joueurQuiRelie }, RELIER = 7, MORSURE = 5, TENIR = 6;
const DX = [1, -1, 0, 0, 1, -1, 1, -1], DY = [0, 0, 1, -1, 1, 1, -1, -1];
/** Le plus court chemin dans ton corps, sans les cellules `non`, de tes cœurs non provisoires au gisement `g` (rang du monde), du flocon au cœur ; null sans chemin. */
export function chemin(m, g, non) {
  const { L, N, proprio } = m, H = (N / L) | 0, d = new Uint8Array(N), de = new Int32Array(N).fill(-1), file = [];
  for (const c of m.organismes[1].etat.coeurs) if (c.provisoire !== 1) { d[c.cellule] = 1; file.push(c.cellule); }
  for (let q = 0; q < file.length; q++) {
    const i = file[q], x = i % L, y = (i - x) / L;
    if (m.gisement[i] === g) { const s = []; for (let c = i; c >= 0; c = de[c]) s.push(c); return s; }
    for (let v = 0; v < 8; v++) {
      const a = x + DX[v], b = y + DY[v], j = b * L + a; if (a < 0 || b < 0 || a >= L || b >= H || d[j] === 1 || proprio[j] !== 1 || non.has(j)) continue;
      d[j] = 1; de[j] = i; file.push(j);
    }
  }
  return null;
}
const PRES = 5;   // les bouts communs de deux chemins : à tant de pas du cœur et du flocon, ils peuvent se toucher
/** L'état de cette seconde (en-tête) ; `stocks` : les Trésors relevés, un par seconde, le dernier à la fin. */
export function etatDe(m, lieu, stocks) {
  const o = lieu.objectif, g = o.gisement + 1, t = m.tic - 1, org = m.organismes[1], E = m.etat.lieu.etatObjectif, fin = o.prelevements.length - 1;
  if (t > o.prelevements[fin] && E.vu === fin) return 'gagne';
  const I = org.etat.intentions;
  for (let r = 0; r < I.length; r++) if (I[r].type !== MORSURE && I[r].type !== TENIR && !(I[r].type === RELIER && I[r].tenu === 1) && org.sansProgres[r] < DIX_S) return 'avance';
  const n = stocks.length; if (n > 10 && stocks[n - 1] > stocks[n - 11] + 0.05) return 'avance';
  if (m.travail.lieuTenu[g] === 0) return 'faire';
  const a = m.etatJ2.observateur.annonces.find(k => k.genre === 1 && k.etat === 0 && k.tEffet > t);
  if (a !== undefined) return chemin(m, g, new Set([a.c0, a.c1, a.c2])) === null ? 'faire' : 'rien';
  if (t > o.prelevements[fin]) return 'rien';
  const c = chemin(m, g, new Set()); return c === null || chemin(m, g, new Set(c.slice(PRES, -PRES))) === null ? 'faire' : 'rien';
}
/** Le Détour sans la fin des vingt secondes (objectif.suite) : la règle d'avant la décision 226 a. */
export function detourSansSuite() { const l = lireLieu('detour'), { suite, ...objectif } = l.objectif; return { ...l, objectif }; }
/** La partie de `joueur` à la graine `graine`, jusqu'à son issue. */
export function attentes(joueur, graine, sans = false) {
  const lieu = detourSansSuite(), ordres = joueur === 'neuf' ? ORDRES.map(([tic, c]) => ({ tic, commande: c })) : journalDe('detour', graine, JOUEURS[joueur] ? { lieu: 'detour', decider: JOUEURS[joueur]() } : null).ordres;
  const r = { joueur, graine, ...suivre(lieu, graine, ordres) }; if (sans) r.sans = r.attentes.filter(a => a[2] === 'rien').map(([t, n]) => [t, n, tenueSans(lieu, graine, ordres, 10 * t)]);
  return r;
}
// la fenêtre qui suit le tic `t` (ou qui court encore, si elle n'a pas encore vu le flocon tenu), sans plus aucun ordre depuis `t`
function tenueSans(lieu, graine, ordres, t) {
  const P = creerPartie(lieu, { graine, journal: ordres.filter(o => o.tic < t) }), m = mondeDe(P), o = lieu.objectif; let w = -1;
  while (avancerPartie(P, 1) !== 0 && m.organismes[1]?.n > 0) {
    const E = m.etat.lieu.etatObjectif; if (m.tic === t) w = E.vu + 1;
    if (w >= 0 && E.vu >= w) return true;
    if (etatPartie(P).etat !== 'enCours' || (w >= 0 && m.tic > o.prelevements[w] + o.duree)) return false;
  }
  return false;
}
function suivre(lieu, graine, ordres) {
  const P = creerPartie(lieu, { graine, journal: ordres }), m = mondeDe(P), stocks = [], S = [], dernier = lieu.objectif.prelevements.at(-1); let suite = 0; const tot = TENUES.map(() => -1);
  while (avancerPartie(P, 1) !== 0 && m.organismes[1]?.n > 0) {
    if (m.tic % 10 !== 1) { if (etatPartie(P).etat !== 'enCours') break; continue; }
    const C = m.organismes[1].etat.coeurs; let s = 0; for (let h = 0; h < C.length; h++) s += C[h].tresor[0]; stocks.push(s);
    if (etatPartie(P).etat !== 'enCours') break;
    S.push(etatDe(m, lieu, stocks));
    if (m.tic - 1 > dernier) { suite = m.travail.lieuTenu[lieu.objectif.gisement + 1] !== 0 ? suite + 1 : 0; TENUES.forEach((k, r) => { if (tot[r] < 0 && suite >= k) tot[r] = m.tic - 1; }); }
  }
  const issue = etatPartie(P), temps = Object.fromEntries(ETATS.map(e => [e, S.filter(q => q === e).length])), A = [];
  for (let i = 0; i < S.length;) { const e = S[i] === 'rien' || S[i] === 'gagne'; let j = i; while (j < S.length && (S[j] === 'rien' || S[j] === 'gagne') === e) j++; if (e && j - i >= ATTENTE) A.push([i + 1, j - i, S[i]]); i = j; }
  return { gagne: issue.etat === 'gagne', fin: m.tic - 1, dernier: ordres.at(-1)?.tic ?? 0, temps, attentes: A, tot };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [joueurs, ab] = process.argv.slice(2), g = /^(\d+)-(\d+)$/.exec(ab ?? '');
  if (!joueurs || g === null) { console.error('usage : node tools/sondes/attentes-t2b11.mjs <joueur>[,…] <a-b> [--sans]'); process.exit(2); }
  for (const j of joueurs.split(',')) for (let k = Number(g[1]); k <= Number(g[2]); k++) console.log(JSON.stringify(attentes(j, j === 'neuf' ? 45 : k, process.argv.includes('--sans'))));
}
