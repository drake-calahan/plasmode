// Sonde des décisions 210-3 et 212 (c) du J3 (cahier, § 0.94 ; critère 212-3) : une part d'Azur détachée, tenue au contact par un Appel sur son flocon, reçoit-elle son second cœur ?
// Un plan joue Premier contact ; à chaque part à qui la règle promet un cœur et dont le joueur voit une cellule, deux à six secondes après la coupure, le monde est copié, puis rejoué
// jusqu'à 60 s après la date promise, sans autre ordre que le geste :
//   rien     aucun ;    flocon   un Appel sur le flocon de la part, une fois ;    appels   le même, et l'Appel reposé sur la cellule de la part la plus proche quand il est tombé ;
//   garder   le même encore, et une Morsure là où tu la touches.
// Une ligne par part : { cote (2 : Azur ; 1 : toi, `rien` seul), r: { volets: { geste: [sort, tics depuis la coupure, secondes de contact avant la date, la première, la dernière, ordres reposés] } } }.
// Sort : ne, recousue, morte, petite (sous quinze cellules), faim (plus de flocon), attend (60 s après la date), ou l'issue de la partie.
//   node tools/sondes/garder-212.mjs [--graines 1-10] [--plans trancher,assaut,trancher+lame,assaut+lame] [--volets tous]     (volets : suivre-212.mjs)
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { avancerPartie, copierEtat, evenements, mondeDe, prendreTrame, rendreTrame, restaurerPartie, soumettreJoueur, tailleEtat } from '../../src/jeu/partie.js';
import * as TRAITER from '../../src/logique/traiter.js';
import { lireLieu } from '../automates/scriptes.mjs';
import { joueurALame } from './recousues-203.mjs';
import { partsSansCoeur } from './second-203.mjs';

const JOUEUR = 1, AZUR = 2, DELAI = 180, SUITE = 600, MORSURE = 5, V8 = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [-1, -1], [1, -1]], regler = TRAITER.reglerVolets ?? (() => {});
/** Le joueur qui garde le contact : chaque seconde, son Appel sur la part est-il tombé ? Il le repose, dix secondes d'écart au moins (six au contact) ; `mordre` : et sa Morsure, au contact. */
function gardeur(m, P, cellules, quand, mordre) {
  const L = m.L; let dernier = quand, pose = 0;
  return () => {
    const t = m.tic - 1, moi = m.organismes[JOUEUR]; if (t < quand + 5 || t % 10 !== 5) return pose;
    const la = cellules.filter(i => m.proprio[i] === AZUR && m.tDelie[i] >= 0 && moi.revele[i] === 1); if (la.length === 0) return pose;
    const S = new Set(la), touche = la.some(i => V8.some(([x, y]) => m.proprio[i + x + y * L] === JOUEUR)), I = moi.etat.intentions;
    const vont = I.some(e => e.type !== MORSURE && S.has(e.y * L + e.x)), mord = I.some(e => e.type === MORSURE && S.has(e.y * L + e.x)), aMordre = mordre && touche && !mord;
    if (t - dernier < (touche ? 60 : 100) || (vont && !aMordre)) return pose;
    let p = null; for (const i of la) { const x = i % L, y = (i / L) | 0; for (let a = 0; a < moi.n; a++) { const j = moi.liste[a]; if (m.tDelie[j] >= 0) continue; const d = (j % L - x) ** 2 + (((j / L) | 0) - y) ** 2; if (p === null || d < p.d) p = { x, y, d }; } }
    if (p === null) return pose;
    if (!vont) soumettreJoueur(P, { type: 'appeler', x: p.x, y: p.y }); if (aMordre) soumettreJoueur(P, { type: 'mordre', cible: AZUR, x: p.x, y: p.y });
    dernier = t; return ++pose;
  };
}
function rejouer(lieu, T0, depuis, cellules, commande, quand, volets, cote, garde) {
  regler(volets);
  const P = restaurerPartie(lieu, T0, { queue: commande === null ? [] : [{ tic: quand, commande: { org: JOUEUR, ...commande } }] }), m = mondeDe(P), S = new Set(cellules), fin = depuis + DELAI + SUITE;
  const pres = i => { for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (S.has(i + dx + dy * m.L)) return true; return false; };
  const K = garde === null ? null : gardeur(m, P, cellules, quand, garde === 'mordre'); let sort = null, tic = null, touche = 0, premier = null, dernier = null, poses = 0;
  while (m.tic < fin && sort === null) {
    if (avancerPartie(P, 1) === 0) break; for (let q = prendreTrame(P); q; q = prendreTrame(P)) rendreTrame(P, q.buffer ?? q);
    const t = m.tic - 1; if (K !== null) poses = K();
    if (t % 10 === 1 && cellules.some(i => m.proprio[i] === cote && m.tDelie[i] >= 0 && V8.some(([x, y]) => m.proprio[i + x + y * m.L] === 3 - cote))) { if (t <= depuis + DELAI) { touche++; premier ??= t - depuis; } dernier = t - depuis; }
    for (const e of evenements(P)) if (e.type === 'coeurProvisoire' && e.org === cote && pres(e.cellule)) { sort = 'ne'; tic = t; }
    if (sort === null && t % 10 === 9) {
      const la = cellules.filter(i => m.proprio[i] === cote), unies = la.filter(i => m.tDelie[i] < 0).length, q = partsSansCoeur(m, cote).filter(p => p.cellules.some(i => S.has(i)));
      if (la.length === 0) sort = 'morte'; else if (unies * 2 > la.length) sort = 'recousue'; else if (!q.some(p => p.droit)) sort = 'petite'; else if (!q.some(p => p.droit && p.flocon > 0)) sort = 'faim';
      if (sort !== null) tic = t;
    }
    if (m.etat.lieu.issue.etat !== 'enCours') break;
  }
  return [sort ?? (m.etat.lieu.issue.etat !== 'enCours' ? m.etat.lieu.issue.etat : 'attend'), (tic ?? m.tic - 1) - depuis, touche, premier, dernier, poses];
}
const lire = (nom, d) => { const i = process.argv.indexOf(`--${nom}`); return i < 0 ? d : process.argv[i + 1]; };
const [a, b = a] = lire('graines', '1').split('-').map(Number), jeux = lire('volets', 'tous').split(','), lieu = lireLieu('contact');
for (const plan of lire('plans', 'trancher,assaut,trancher+lame,assaut+lame').split(',')) for (let g = a; g <= b; g++) {
  const vues = new Set(), cas = [], J = joueurALame(plan, g); let P0 = null; regler('');
  partieEcranJ2('contact', g, { decider: J.decider, suivre: P => { P0 = P; }, voir: v => {
    const m = mondeDe(P0); J.voir(v, m); if (v.tic % 10 !== 9 || m.organismes[AZUR] === undefined) return;
    for (const cote of [AZUR, JOUEUR]) for (const q of partsSansCoeur(m, cote)) {
      if (!q.droit || v.tic - q.depuis < 20 || v.tic - q.depuis > 60 || q.cellules.some(i => vues.has(`${q.depuis}/${i}`)) || !q.cellules.some(i => v.proprio[i] === cote)) continue;
      for (const i of q.cellules) vues.add(`${q.depuis}/${i}`);
      let G = null; for (const i of q.cellules) { const f = m.gisement[i]; if (f !== 0 && !m.etat.gisements[f].epuise) { G = { type: 'appeler', x: m.etat.gisements[f].x, y: m.etat.gisements[f].y }; break; } }
      const T0 = new ArrayBuffer(tailleEtat(P0)); copierEtat(P0, T0);
      cas.push({ cote, depuis: q.depuis, tic: v.tic, tm: m.tic, n: q.cellules.length, flocon: q.flocon, cellules: q.cellules, G, T0, libres: m.organismes[JOUEUR].etat.jetons.filter(j => j.etat === 0).length });
    }
  } });
  for (const { T0, cellules, G, tm, ...x } of cas) {
    const gestes = [['rien', null, null], ...(x.cote === AZUR && G !== null ? [['flocon', G, null], ['appels', G, 'non'], ['garder', G, 'mordre']] : [])];
    console.log(JSON.stringify({ plan, g, ...x, r: Object.fromEntries(jeux.map(v => [v, Object.fromEntries(gestes.map(([k, c, garde]) => [k, rejouer(lieu, T0, x.depuis, cellules, c, tm + 20, v, x.cote, garde)]))])) }));
  }
}
