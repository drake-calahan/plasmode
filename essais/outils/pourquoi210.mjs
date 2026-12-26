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

// pourquoi un geste n'aboutit pas : à chaque pas de contact, la plus courte distance de ton corps relié à son cœur, tes cellules contre ses voisines ou contre lui, la meilleure part force / tenue ; les coupes, l'épingle, son cœur qui marche
function rejouer(lieu, T0, commandes, tic, volets) {
  reglerVolets(volets);
  const P = restaurerPartie(lieu, T0, { queue: commandes.map(c => ({ tic, commande: { org: JOUEUR, ...c } })) }), m = mondeDe(P), L = m.L;
  const r = { merci: null, compte: 0, fin: '', refus: 0, d0: null, dMin: 999, tMin: null, touche: 0, premier: null, nMax: 0, part: 0, presse: 0, coupes: 0, c0: null, bouge: 0, eteint: null, mortes: 0, reste: 0, cible: commandes[0]?.type === 'appeler' ? [commandes[0].x, commandes[0].y] : null, atteinte: null, voisines: 0 };
  let coeur = -1; const F = m.travail.contactPression, R = m.travail.contactTenue, mien = i => m.proprio[i] === JOUEUR;
  while (m.tic < tic + DUREE && m.etat.lieu.issue.etat === 'enCours' && r.merci === null) {
    if (avancerPartie(P, 1) === 0) break; const t = m.tic - 1 - tic;
    for (const e of evenements(P)) { if (e.type === 'refus' && e.org === JOUEUR) r.refus++; if (e.type === 'coupe' && e.org === JOUEUR) r.coupes++; }
    for (const l of m.etatJ2.mercis) if (l.org === AZUR && l.attaquant === JOUEUR) { if (l.compte > r.compte) r.compte = l.compte; if (l.fin >= 0) r.merci ??= t; }
    for (let q = prendreTrame(P); q; q = prendreTrame(P)) rendreTrame(P, q.buffer ?? q);
    if ((m.tic - 1) % 10 !== 1) continue;
    r.reste++;
    const az = m.organismes[AZUR], H = az?.etat.coeurs.find(c => c.provisoire !== 1 && c.cellule >= 0); if (!H) continue;
    if (coeur >= 0 && coeur !== H.cellule) r.bouge++; coeur = H.cellule; r.c0 ??= coeur;
    const cx = coeur % L, cy = (coeur / L) | 0, moi = m.organismes[JOUEUR]; let d = 999;
    for (let a = 0; a < moi.n; a++) { const i = moi.liste[a]; if (m.tDelie[i] < 0) d = Math.min(d, loin([i % L, (i / L) | 0], [cx, cy])); }
    r.d0 ??= +d.toFixed(1); if (d < r.dMin) { r.dMin = +d.toFixed(1); r.tMin = t; }
    if (r.cible && r.atteinte === null && mien(r.cible[1] * L + r.cible[0])) r.atteinte = t;
    let n = 0, presse = false, part = 0, v = 0;
    for (const [x, y] of [[0, 0], ...V8]) { const j = coeur + x + y * L; if (m.proprio[j] !== AZUR) continue; if (x || y) v++; const k = V8.reduce((s, [a, b]) => s + (mien(j + a + b * L) ? 1 : 0), 0); if (k > n) n = k; if (k > 0 && R[j] > 0) { part = Math.max(part, F[j] / R[j]); if (F[j] > R[j]) presse = true; } }
    r.voisines = v; if (n > 0) { r.touche++; r.premier ??= t; } r.nMax = Math.max(r.nMax, n); r.part = Math.max(r.part, +part.toFixed(2)); if (presse) r.presse++;
  }
  r.fin = m.etat.lieu.issue.etat; if (r.cible) r.epingle = m.organismes[JOUEUR].etat.intentions.some(e => e.x === r.cible[0] && e.y === r.cible[1]);
  return r;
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
  for (const { T0, G, tm, ...x } of cas) console.log(JSON.stringify({ plan, g, ...x, r: Object.fromEntries(jeux.map(v => [v, Object.fromEntries(Object.entries(G).map(([k, c]) => [k, c === null || (k !== 'ensemble' && k !== 'coeur') ? null : rejouer(lieu, T0, c, tm + 5, v)]))])) }));
}
