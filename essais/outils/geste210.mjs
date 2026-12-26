// essai T2b-7 : geste-presser-203, les mêmes minutes (la partie est jouée sans volet), chaque geste rejoué 90 s sous chaque jeu de volets
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { avancerPartie, copierEtat, evenements, mondeDe, prendreTrame, rendreTrame, restaurerPartie, tailleEtat } from '../../src/jeu/partie.js';
import { reglerVolets } from '../../src/logique/traiter.js';
import { VI_X, VI_Y } from '../../src/logique/trame-format.js';
import { lireLieu } from '../automates/scriptes.mjs';
import { joueurDePlan } from './plans-contact.mjs';
const JOUEUR = 1, AZUR = 2, DUREE = 900, V8 = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [-1, -1], [1, -1]];
const loin = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
function gestes(v, cx, cy) {
  const W = v.W, mien = [], libres = [], siennes = [];
  for (let i = 0; i < v.N; i++) if (v.proprio[i] === JOUEUR) mien.push([i % W, (i / W) | 0]);
  const ecart = Math.min(...mien.map(c => loin(c, [cx, cy]))), corps = c => Math.min(...mien.map(m => loin(m, c)));
  for (let y = cy - 8; y <= cy + 8; y++) for (let x = cx - 8; x <= cx + 8; x++) { const p = v.proprio[y * W + x]; if (p === 0) libres.push([x, y]); if (p === AZUR && Math.max(Math.abs(x - cx), Math.abs(y - cy)) === 1) siennes.push([x, y]); }
  libres.sort((a, b) => loin(a, [cx, cy]) - loin(b, [cx, cy]) || corps(a) - corps(b)); siennes.sort((a, b) => corps(a) - corps(b));
  const A = libres[0] ?? null, B = A === null ? null : libres.filter(c => loin(c, A) >= 3).sort((a, b) => loin(a, [cx, cy]) - loin(b, [cx, cy]))[0] ?? null, M = siennes[0] ?? null;
  const appel = c => ({ type: 'appeler', x: c[0], y: c[1], typeAppel: 'etendue' }), mordre = c => ({ type: 'mordre', cible: AZUR, x: c[0], y: c[1] });
  // combien de cellules à toi collées à une même cellule contre son cœur (n0), et à son cœur même (c0)
  const colle = (x, y) => V8.reduce((s, [a, b]) => s + (v.proprio[(y + b) * W + x + a] === JOUEUR ? 1 : 0), 0);
  return { ecart: +ecart.toFixed(1), n0: Math.max(0, ...siennes.map(c => colle(...c))), c0: colle(cx, cy), G: { rien: [], appel: A && [appel(A)], deux: B && [appel(A), appel(B)], morsure: M && [mordre(M)], ensemble: A && M && [appel(A), mordre(M)], coeur: A && [appel(A), mordre([cx, cy])] } };
}
function rejouer(lieu, T0, commandes, tic, volets) {
  reglerVolets(volets);
  const P = restaurerPartie(lieu, T0, { queue: commandes.map(c => ({ tic, commande: { org: JOUEUR, ...c } })) }), m = mondeDe(P); let merci = null, compte = 0, refus = 0, elle = null;
  while (m.tic < tic + DUREE && m.etat.lieu.issue.etat === 'enCours' && merci === null) {
    if (avancerPartie(P, 1) === 0) break;
    for (const e of evenements(P)) { if (e.type === 'refus' && e.org === JOUEUR) refus++; if (e.type === 'coeurAMerci') { if (e.org === JOUEUR) elle ??= m.tic - 1 - tic; } }
    for (const l of m.etatJ2.mercis) if (l.org === AZUR && l.attaquant === JOUEUR) { if (l.compte > compte) compte = l.compte; if (l.fin >= 0) merci ??= m.tic - 1 - tic; }
    for (let q = prendreTrame(P); q; q = prendreTrame(P)) rendreTrame(P, q.buffer ?? q);
  }
  return [merci, compte, m.etat.lieu.issue.etat === 'enCours' ? '' : m.etat.lieu.issue.etat, elle, refus];
}
const lire = (nom, d) => { const i = process.argv.indexOf(`--${nom}`); return i < 0 ? d : process.argv[i + 1]; };
const [a, b = a] = lire('graines', '1').split('-').map(Number), lieu = lireLieu('contact'), jeux = lire('volets', '0,1,2,3,123').split(',');
for (const plan of lire('plans', 'assaut').split(',')) for (let g = a; g <= b; g++) {
  const cas = []; let P0 = null; reglerVolets('');
  partieEcranJ2('contact', g, { decider: joueurDePlan(plan), suivre: P => { P0 = P; }, voir: v => {
    if (v.tic % 600 !== 599 || !(v.vivres[VI_X] >= 0)) return;
    const m = mondeDe(P0), G = gestes(v, v.vivres[VI_X], v.vivres[VI_Y]), T0 = new ArrayBuffer(tailleEtat(P0)); copierEtat(P0, T0);
    cas.push({ tic: v.tic, tm: m.tic, ...G, libres: m.organismes[JOUEUR].etat.jetons.filter(j => j.etat === 0).length, T0 });
  } });
  for (const { T0, G, tm, ...x } of cas) console.log(JSON.stringify({ plan, g, ...x, r: Object.fromEntries(jeux.map(v => [v, Object.fromEntries(Object.entries(G).map(([k, c]) => [k, c === null ? null : rejouer(lieu, T0, c, tm + 5, v)]))])) }));
}
