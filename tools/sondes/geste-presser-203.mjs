// Sonde de la décision 203 (d) du J3 (cahier § 0.85 ; 203-3) : « presse son cœur », oui, mais comment ? Un plan joue Premier contact ; une fois par minute, quand le joueur voit
// le cœur d'Azur, le monde est copié, puis rejoué quatre-vingt-dix secondes sans autre ordre du joueur que le geste essayé :
//   rien       aucun ordre ;                          appel     un Appel sur la cellule libre la plus proche de son cœur ;
//   deux       un second Appel, à l'opposé si possible ;    morsure   une Morsure sur la cellule d'Azur qui touche son cœur, la plus proche de ton corps ;
//   coeur      l'Appel, et la Morsure sur son cœur même (ce que donne le bouton [Morsure] de sa feuille, ouverte en le touchant) ;
//   ensemble   l'Appel et la Morsure ;                 puis, puis3   l'Appel, puis la Morsure quand une, ou trois, de tes cellules touchent la même cellule contre son cœur.
// Pour chaque geste : le plus de tes cellules collées à une cellule contre son cœur, les pas où ta force a passé sa tenue, le plus long compte pressé, et le tic de la merci.
//   node tools/sondes/geste-presser-203.mjs [--graines 1-40] [--plans vivres,trancher,assaut,attendre3]
import { pathToFileURL } from 'node:url';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { avancerPartie, copierEtat, evenements, mondeDe, prendreTrame, rendreTrame, restaurerPartie, soumettreJoueur, tailleEtat } from '../../src/jeu/partie.js';
import { VI_X, VI_Y } from '../../src/logique/trame-format.js';
import { lireLieu } from '../automates/scriptes.mjs';
import { autourDuCoeur } from './presser-203.mjs';
import { joueurDePlan } from './plans-contact.mjs';

const JOUEUR = 1, AZUR = 2, DUREE = 900;
const loin = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** Les gestes à essayer devant la vue `v`, son cœur en [cx, cy] : { nom: [commandes] ou null }, et l'écart du corps du joueur à son cœur. */
function gestes(v, cx, cy) {
  const W = v.W, mien = [], libres = [], siennes = [];
  for (let i = 0; i < v.N; i++) if (v.proprio[i] === JOUEUR) mien.push([i % W, (i / W) | 0]);
  const ecart = Math.min(...mien.map(c => loin(c, [cx, cy]))), corps = c => Math.min(...mien.map(m => loin(m, c)));
  for (let y = cy - 8; y <= cy + 8; y++) for (let x = cx - 8; x <= cx + 8; x++) { const p = v.proprio[y * W + x]; if (p === 0) libres.push([x, y]); if (p === AZUR && Math.max(Math.abs(x - cx), Math.abs(y - cy)) === 1) siennes.push([x, y]); }
  libres.sort((a, b) => loin(a, [cx, cy]) - loin(b, [cx, cy]) || corps(a) - corps(b)); siennes.sort((a, b) => corps(a) - corps(b));
  const A = libres[0] ?? null, B = A === null ? null : libres.filter(c => loin(c, A) >= 3).sort((a, b) => loin(a, [cx, cy]) - loin(b, [cx, cy]))[0] ?? null, M = siennes[0] ?? null;
  const appel = c => ({ type: 'appeler', x: c[0], y: c[1], typeAppel: 'etendue' }), mordre = c => ({ type: 'mordre', cible: AZUR, x: c[0], y: c[1] });
  return { ecart: +ecart.toFixed(1), bord: A === null ? null : +loin(A, [cx, cy]).toFixed(1), G: { rien: [], appel: A && [appel(A)], deux: B && [appel(A), appel(B)], morsure: M && [mordre(M)], ensemble: A && M && [appel(A), mordre(M)], coeur: A && [appel(A), mordre([cx, cy])], puis: A && [appel(A)], puis3: A && [appel(A)] } };
}
function rejouer(lieu, T0, commandes, tic, apres = 0) {
  const P = restaurerPartie(lieu, T0, { queue: commandes.map(c => ({ tic, commande: { org: JOUEUR, ...c } })) }), m = mondeDe(P), r = { refus: [], n: 0, pas: 0, pres: null, serie: 0, merci: null };
  const E = m.etapes.find(e => e.nom === 'contacts'), contacts = E.fonction; let serie = 0, mordre = null, mordu = false;
  E.fonction = m => {
    const Q = m.proprio.slice(), az = m.organismes[AZUR]; contacts(m);
    if (m.tic % 10 !== 1 || az === undefined || r.merci !== null) return;
    const H = az.etat.coeurs.find(c => c.provisoire !== 1); if (H === undefined || H.cellule < 0) return;
    let presse = false; for (const a of autourDuCoeur(m, Q, H.cellule)) { if (a.n > r.n) r.n = a.n; if (a.n > 0 && a.f > a.r) presse = true; if (apres > 0 && !mordu && a.n >= apres && mordre === null) mordre = a.j; }
    if (presse) { r.pas++; r.pres ??= m.tic - tic; serie++; r.serie = Math.max(r.serie, serie); } else serie = 0;
    if (m.etatJ2.mercis.some(l => l.org === AZUR && l.attaquant === JOUEUR && l.fin >= 0)) { r.merci = m.tic - tic; r.par = presse ? 'presse' : 'siege'; }
  };
  while (m.tic < tic + DUREE && m.etat.lieu.issue.etat === 'enCours' && r.merci === null) {
    if (mordre !== null && !mordu) { mordu = true; r.mord = m.tic - tic; soumettreJoueur(P, { type: 'mordre', cible: AZUR, x: mordre % m.L, y: (mordre / m.L) | 0 }); }
    if (avancerPartie(P, 1) === 0) break; for (const e of evenements(P)) if (e.type === 'refus' && e.org === JOUEUR) r.refus.push(e.raison); for (let q = prendreTrame(P); q; q = prendreTrame(P)) rendreTrame(P, q.buffer ?? q); }
  return r;
}

/** Une partie : [{ tic, ecart, libres, rien, appel, deux, morsure, ensemble }]. */
export function mesurerGestes(plan, graine) {
  const lieu = lireLieu('contact'), cas = [], J = joueurDePlan(plan); let P0 = null;
  const p = partieEcranJ2('contact', graine, { decider: J, suivre: P => { P0 = P; }, voir: v => {
    if (v.tic % 600 !== 599 || !(v.vivres[VI_X] >= 0)) return;
    const m = mondeDe(P0), g = gestes(v, v.vivres[VI_X], v.vivres[VI_Y]), T0 = new ArrayBuffer(tailleEtat(P0)); copierEtat(P0, T0);
    cas.push({ tic: v.tic, tm: m.tic, ...g, libres: m.organismes[JOUEUR].etat.jetons.filter(j => j.etat === 0).length, T0 });
  } });
  return { plan, graine, issue: p.issue.etat, cas: cas.map(({ T0, G, tm, ...x }) => ({ ...x, ...Object.fromEntries(Object.entries(G).map(([k, c]) => [k, c === null ? null : rejouer(lieu, T0, c, tm + 5, k === 'puis' ? 1 : k === 'puis3' ? 3 : 0)])) })) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const lire = (nom, defaut) => { const i = process.argv.indexOf(`--${nom}`); return i < 0 ? defaut : process.argv[i + 1]; };
  const [a, b = a] = lire('graines', '1-40').split('-').map(Number);
  for (const plan of lire('plans', 'vivres,trancher,assaut,attendre3').split(',')) for (let g = a; g <= b; g++) console.log(JSON.stringify(mesurerGestes(plan, g)));
}
