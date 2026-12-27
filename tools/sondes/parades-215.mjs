// Sonde des critères 215-1, 215-2 et 215-3 de la décision 215 (d) du J3 (cahier, § 0.97) : une coupe annoncée se pare, si l'on tranche la cellule que montrent les ciseaux. Les minutes de
// parades-212.mjs : deux Appels libres, 90 s devant soi, un Appel et une Morsure posés sur son cœur ; si une coupe d'Azur tombe sur toi pendant ces 90 s, la minute est rejouée :
//   rien     le témoin de base ;    sans     toutes ses coupes ôtées, ce qu'une parade parfaite rendrait ;
//   parer    REACTION tics après chaque annonce, le toucher sur les ciseaux : le trait même que donne l'écran (src/interface/parer.js, lu dans la trame) ;
//   temoin   au même instant, la même Lame sur une autre cellule d'Azur du même contact, la plus proche des ciseaux, qui laisse la porteuse vivante et reliée.
// Par rejeu : merci (tic, ou null), fin de la partie, coupes tombées sur toi, annonces de coupe, et par annonce [tic, Lame (donnee, sansAppel, horsPortee, aucune, refusee), cellules tranchées,
// issue (tombee : avant l'échéance ; refusee : à l'échéance ; coupe ; suspendue : la minute finit avant)]. L'issue se lit dans les événements du monde, jamais dans l'écran.
//   node tools/sondes/parades-215.mjs [--graines 1-10] [--plans assaut,trancher] [--parades rien,sans,parer,temoin]
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { avancerPartie, copierEtat, evenements, mondeDe, prendreTrame, rendreTrame, restaurerPartie, soumettreJoueur, tailleEtat } from '../../src/jeu/partie.js';
import { creerLecteur } from '../../src/interface/lecteur-trame.js';
import { coupeAnnoncee, lameSur } from '../../src/interface/parer.js';
import { GENRES_INTENTION, VI_X, VI_Y } from '../../src/logique/trame-format.js';
import { lireLieu } from '../automates/scriptes.mjs';
import { joueurDePlan } from './plans-contact.mjs';

const JOUEUR = 1, AZUR = 2, DUREE = 900, REACTION = 20, COUPE = GENRES_INTENTION.coupeEtrangere, CONTACT = 12, TOUCHE = 3;
/** Les cellules d'Azur que ôterait le trait `c`, son cœur arrêtant la Lame : relu ici, sans la règle. */
function tranchees(m, c) {
  const u = c.x1 - c.x0, w = c.y1 - c.y0, L2 = u * u + w * w || 1, O = m.organismes[AZUR], S = new Set();
  const p = i => { const x = i % m.L - c.x0, y = ((i / m.L) | 0) - c.y0, t = Math.max(0, Math.min(1, (x * u + y * w) / L2)); return [t, (x - t * u) ** 2 + (y - t * w) ** 2 <= 2.25]; };
  let arret = Infinity; for (const h of O.etat.coeurs) if (h.cellule >= 0) { const [t, pres] = p(h.cellule); if (pres) arret = Math.min(arret, t); }
  for (let a = 0; a < O.n; a++) { const [t, pres] = p(O.liste[a]); if (pres && t < arret) S.add(O.liste[a]); }
  return S;
}
/** La cellule i est-elle encore reliée à un cœur d'Azur, les cellules de `sans` ôtées ? */
function reliee(m, i, sans) {
  const vu = new Set([i]), file = [i], coeurs = new Set(m.organismes[AZUR].etat.coeurs.map(h => h.cellule));
  for (const j of file) { if (coeurs.has(j)) return true; for (let d = 0; d < 8; d++) { const k = j + m.voisin[d]; if (vu.has(k) || sans.has(k) || m.proprio[k] !== AZUR || (d >= 4 && m.mur[j + m.pasX[d]] && m.mur[j + m.pasY[d]])) continue; vu.add(k); file.push(k); } }
  return false;
}
/** La Lame du témoin : sur la cellule d'Azur du même contact la plus proche de la porteuse `i`, qu'elle laisse vivante, et reliée si elle l'était. */
function aCote(m, vue, i) {
  const L = m.L, x = i % L, y = (i / L) | 0, etait = reliee(m, i, new Set()), O = m.organismes[AZUR], C = [];
  for (let a = 0; a < O.n; a++) {
    const j = O.liste[a], u = j % L, v = (j / L) | 0, d = Math.hypot(u - x, v - y); if (j === i || d > CONTACT || vue.proprio[j] !== AZUR) continue;
    let touche = false; for (let q = -TOUCHE; q <= TOUCHE && !touche; q++) for (let p = -TOUCHE; p <= TOUCHE && !touche; p++) touche = m.proprio[j + q * L + p] === JOUEUR;
    if (touche) C.push([d, j]);
  }
  C.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  for (const [, j] of C) { const c = lameSur(vue, AZUR, j % L, (j / L) | 0); if (c === null) continue; const S = tranchees(m, c); if (S.has(j) && !S.has(i) && (!etait || reliee(m, i, S))) return c; }
  return null;
}
const libres = m => m.organismes[JOUEUR].etat.jetons.filter(j => j.etat === 0).length;
export function rejouer(lieu, T0, G, tic, nom) {
  const P = restaurerPartie(lieu, T0, { queue: G.map(c => ({ tic, commande: { org: JOUEUR, ...c } })) }), m = mondeDe(P), lecteur = creerLecteur(), A = [];
  const annonces = () => (m.organismes[AZUR]?.etatJ2.telegraphes ?? []).filter(l => l.genre === COUPE && l.cible === JOUEUR);
  let merci = null, coupes = 0, vue = null, tenue = null;
  const ouvrir = l => A.push({ t: m.tic - 1 - tic, effet: l.tEffet, quand: Math.max(m.tic, l.tEffet - 60 + REACTION), lame: null, n: 0, issue: null });
  for (const l of annonces()) ouvrir(l);
  while (m.tic < tic + DUREE && m.etat.lieu.issue.etat === 'enCours' && merci === null) {
    const t = m.tic;
    if (nom === 'sans') for (const l of annonces()) l.genre = 0;
    for (const a of A) if ((nom === 'parer' || nom === 'temoin') && a.issue === null && a.lame === null && a.quand <= t && vue !== null) {
      const q = coupeAnnoncee(vue); if (q === null) { a.lame = 'aucune'; continue; }
      if (libres(m) === 0) { a.lame = 'sansAppel'; continue; }
      const c = nom === 'parer' ? lameSur(vue, q.org, q.x, q.y) : aCote(m, vue, q.y * m.L + q.x);
      if (c === null) { a.lame = 'horsPortee'; continue; }
      soumettreJoueur(P, c); a.lame = 'donnee'; a.tl = t;
    }
    if (avancerPartie(P, 1) === 0) break;
    const due = A.find(a => a.issue === null), mienne = A.find(a => a.tl === t);
    for (const e of evenements(P)) {
      if (e.type === 'telegraphe' && e.org === AZUR && e.genre === COUPE && e.cible === JOUEUR) { const l = annonces().find(v => v.tEffet === e.tEffet); if (l !== undefined) ouvrir(l); }
      if ((e.type === 'coupe' || e.type === 'entaille') && e.org === JOUEUR && e.attaquant === AZUR) { if (e.type === 'coupe') coupes++; if (due !== undefined && due.effet === t) due.issue = 'coupe'; }
      if (e.type === 'annonceTombee' && e.org === AZUR && e.genre === COUPE && due !== undefined) due.issue = due.effet === t && annonceRefusee(evenements(P)) ? 'refusee' : 'tombee';
      if (e.type === 'refus' && e.org === JOUEUR && mienne !== undefined) mienne.lame = `refusee : ${e.raison}`;
      if (e.type === 'coupe' && e.org === AZUR && e.attaquant === JOUEUR && mienne !== undefined) mienne.n = e.cellules;
    }
    for (const l of m.etatJ2.mercis) if (l.org === AZUR && l.attaquant === JOUEUR && l.fin >= 0) merci ??= t - tic;
    for (let q = prendreTrame(P); q; q = prendreTrame(P)) { if (tenue !== null) rendreTrame(P, tenue); tenue = q.buffer ?? q; vue = lecteur.lire(tenue); }
  }
  return [merci, m.etat.lieu.issue.etat, coupes, A.length, A.map(a => [a.t, a.lame, a.n, a.issue ?? 'suspendue'])];
}
const annonceRefusee = E => E.some(e => e.type === 'refus' && e.org === AZUR);
if (process.argv[1]?.endsWith('parades-215.mjs')) {
  const lire = (nom, d) => { const i = process.argv.indexOf(`--${nom}`); return i < 0 ? d : process.argv[i + 1]; };
  const [a, b = a] = lire('graines', '1').split('-').map(Number), lieu = lireLieu('contact'), parades = lire('parades', 'rien,sans,parer,temoin').split(',');
  for (const plan of lire('plans', 'assaut').split(',')) for (let g = a; g <= b; g++) {
    const cas = []; let P0 = null;
    partieEcranJ2('contact', g, { decider: joueurDePlan(plan), suivre: P => { P0 = P; }, voir: v => {
      if (v.tic % 600 !== 599 || !(v.vivres[VI_X] >= 0) || v.tic > 5094) return;
      const m = mondeDe(P0); if (libres(m) < 2) return;
      const T0 = new ArrayBuffer(tailleEtat(P0)), x = v.vivres[VI_X], y = v.vivres[VI_Y]; copierEtat(P0, T0);
      cas.push({ tic: v.tic, tm: m.tic, T0, G: [{ type: 'appeler', x, y, typeAppel: 'etendue' }, { type: 'mordre', cible: AZUR, x, y }] });
    } });
    for (const { T0, G, tm, tic } of cas) { const rien = rejouer(lieu, T0, G, tm + 5, 'rien'); console.log(JSON.stringify({ plan, g, tic, r: Object.fromEntries((rien[2] === 0 ? ['rien'] : parades).map(p => [p, p === 'rien' ? rien : rejouer(lieu, T0, G, tm + 5, p)])) })); }
  }
}
