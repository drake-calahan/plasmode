// Sonde de la décision 215 (d) du J3 (cahier, § 0.97) : ta Lame tranche la cellule d'Azur qui coupe, et la coupe annoncée tombe quand même deux fois sur trois. Pourquoi ? Les minutes de
// parades-212.mjs où la Lame se joue, rejouées avec elle, chaque annonce de coupe suivie jusqu'à son issue. La règle (rivale.js, jouer) : à l'échéance, la coupe part si l'un des deux
// bouts du trait est accepté : dans le territoire d'Azur, ou à deux cellules au plus d'une cellule d'elle. Ce qui « porte » la coupe se relit ici sur le monde, sans la règle.
// Par annonce, une ligne : ses porteurs à l'annonce, au coup de Lame et à l'échéance ; la cellule visée, morte ou non ; l'issue ; l'écart avec l'annonce d'après, et sur quel trait.
//   node tools/sondes/coupes-215.mjs [--graines 1-10] [--plans assaut,trancher] [--parades rien,couper] [--reaction 20]
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { avancerPartie, copierEtat, evenements, mondeDe, prendreTrame, rendreTrame, restaurerPartie, soumettreJoueur, tailleEtat } from '../../src/jeu/partie.js';
import { GENRES_INTENTION, VI_X, VI_Y } from '../../src/logique/trame-format.js';
import { lireLieu } from '../automates/scriptes.mjs';
import { joueurDePlan } from './plans-contact.mjs';

const lire = (nom, d) => { const i = process.argv.indexOf(`--${nom}`); return i < 0 ? d : process.argv[i + 1]; };
const JOUEUR = 1, AZUR = 2, DUREE = 900, REACTION = Number(lire('reaction', '20')), COUPE = GENRES_INTENTION.coupeEtrangere;
/** Les cellules de `o` à deux pas droits au plus de la case i, le second depuis une case libre (la portée d'un bout de trait). */
function autour(m, o, i) {
  const S = new Set(); if (m.proprio[i] === o) S.add(i);
  for (let d = 0; d < 4; d++) {
    const j = i + m.voisin[d]; if (!(j >= 0 && j < m.N) || m.mur[j]) continue;
    if (m.proprio[j] === o) { S.add(j); continue; }
    if (m.proprio[j] !== 0) continue;
    for (let e = 0; e < 4; e++) { const k = j + m.voisin[e]; if (k >= 0 && k < m.N && !m.mur[k] && m.proprio[k] === o) S.add(k); }
  }
  return S;
}
/** Ce qui porte la coupe du trait `a` : les bouts dans le territoire d'Azur, et ses cellules à portée d'un bout. */
function porteurs(m, a) {
  const i0 = a.y * m.L + a.x, i1 = a.y1 * m.L + a.x1;
  return { terr: (m.territoire[i0] === AZUR ? 1 : 0) + (m.territoire[i1] === AZUR ? 1 : 0), cel: new Set([...autour(m, AZUR, i0), ...autour(m, AZUR, i1)]) };
}
function proche(m, o, x, y) { const l = m.organismes[o].liste, n = m.organismes[o].n; let r = -1, d = Infinity; for (let a = 0; a < n; a++) { const i = l[a], e = Math.hypot(i % m.L - x, ((i / m.L) | 0) - y); if (e < d || (e === d && i < r)) { d = e; r = i; } } return r; }
const libres = m => m.organismes[JOUEUR].etat.jetons.filter(j => j.etat === 0).length;

function rejouer(lieu, T0, G, tic, parade) {
  const P = restaurerPartie(lieu, T0, { queue: G.map(c => ({ tic, commande: { org: JOUEUR, ...c } })) }), m = mondeDe(P), A = [];
  const ouvrir = l => { const p = porteurs(m, l); A.push({ t0: m.tic - 1 - tic, effet: l.tEffet, x: l.x, y: l.y, x1: l.x1, y1: l.y1, quand: Math.max(m.tic, Math.min(l.tEffet - 1, l.tEffet - 60 + REACTION)), terr0: p.terr, cel0: p.cel.size, issue: null }); };
  let merci = null;
  for (const l of m.organismes[AZUR]?.etatJ2.telegraphes ?? []) if (l.genre === COUPE && l.cible === JOUEUR) { ouvrir(l); A.at(-1).avant = true; }
  while (m.tic < tic + DUREE && m.etat.lieu.issue.etat === 'enCours' && merci === null) {
    const t = m.tic;
    for (const a of A) if (parade === 'couper' && a.issue === null && a.lame === undefined && a.quand <= t) {
      const mx = (a.x + a.x1) / 2, my = (a.y + a.y1) / 2, i = proche(m, AZUR, mx, my);
      if (i < 0) { a.lame = 'personne'; continue; }
      const x = i % m.L, y = (i / m.L) | 0, dx = x - mx, dy = y - my, d = Math.hypot(dx, dy) || 1, ux = -dy / d, uy = dx / d, p = porteurs(m, a);
      a.vise = i; a.loin = +d.toFixed(1); a.porte = p.cel.has(i); a.terrL = p.terr; a.celL = p.cel; a.relie = m.tDelie[i] < 0;
      if (libres(m) === 0) { a.lame = 'sansAppel'; continue; }
      soumettreJoueur(P, { type: 'couper', cible: AZUR, x0: Math.round(x - 2 * ux), y0: Math.round(y - 2 * uy), x1: Math.round(x + 2 * ux), y1: Math.round(y + 2 * uy) });
      a.lame = 'donnee'; a.tLame = t - tic;
    }
    // l'instant d'avant l'échéance : ce qui porte encore la coupe
    for (const a of A) if (a.issue === null && a.effet === t) { const p = porteurs(m, a); a.terr1 = p.terr; a.celles1 = p.cel; if (a.vise !== undefined) { a.morte1 = m.proprio[a.vise] !== AZUR; a.coupee1 = a.morte1 || m.tDelie[a.vise] >= 0; } a.n1 = 0; for (const i of m.organismes[JOUEUR].liste.subarray(0, m.organismes[JOUEUR].n)) { const u = a.x1 - a.x, w = a.y1 - a.y, uu = u * u + w * w || 1, q = Math.max(0, Math.min(1, ((i % m.L - a.x) * u + (((i / m.L) | 0) - a.y) * w) / uu)); if (Math.hypot(i % m.L - a.x - q * u, ((i / m.L) | 0) - a.y - q * w) <= 1.5) a.n1++; } }
    if (avancerPartie(P, 1) === 0) break;
    for (const e of evenements(P)) {
      if (e.type === 'telegraphe' && e.org === AZUR && e.genre === COUPE && e.cible === JOUEUR) { const l = m.organismes[AZUR].etatJ2.telegraphes.find(v => v.genre === COUPE && v.tEffet === e.tEffet); if (l !== undefined) ouvrir(l); }
      const due = A.find(a => a.issue === null && a.effet === t);
      if (e.type === 'coupe' && e.org === JOUEUR && e.attaquant === AZUR && due !== undefined) { due.issue = 'coupe'; due.n = e.cellules; }
      if (e.type === 'entaille' && e.org === JOUEUR && e.attaquant === AZUR && due !== undefined) due.issue = 'entaille';
      if (e.type === 'annonceTombee' && e.org === AZUR && e.genre === COUPE && due !== undefined) due.issue = 'tombee';
      if (e.type === 'refus' && e.org === AZUR && due !== undefined) due.refus = e.raison;
      const donnee = A.find(a => a.tLame === t - tic);
      if (e.type === 'refus' && e.org === JOUEUR && donnee !== undefined) donnee.lame = `refusee : ${e.raison}`;
      if (e.type === 'coupe' && e.org === AZUR && e.attaquant === JOUEUR && donnee !== undefined) donnee.tranchees = e.cellules;
      if (e.type === 'entaille' && e.org === AZUR && e.attaquant === JOUEUR && donnee !== undefined) donnee.entaille = 1;
    }
    for (const a of A) if (a.tLame === t - tic) { const p = porteurs(m, a); a.morte = m.proprio[a.vise] !== AZUR; a.terr2 = p.terr; a.cel2 = p.cel.size; }
    for (const l of m.etatJ2.mercis) if (l.org === AZUR && l.attaquant === JOUEUR && l.fin >= 0) merci ??= t - tic;
    for (let q = prendreTrame(P); q; q = prendreTrame(P)) rendreTrame(P, q.buffer ?? q);
  }
  const fin = m.tic;
  return { merci, fin: m.etat.lieu.issue.etat, A: A.map(({ celL, celles1, quand, effet, ...a }) => ({ ...a, dt: effet - tic, issue: a.issue ?? (effet > fin - 1 ? 'fin' : 'rien'), ...(celles1 === undefined ? {} : { cel1: celles1.size, neuves1: celL === undefined ? null : [...celles1].filter(i => !celL.has(i)).length, visee1: a.vise !== undefined && celles1.has(a.vise) }), ...(celL === undefined ? {} : { celL: celL.size }) })) };
}
const [a, b = a] = lire('graines', '1').split('-').map(Number), lieu = lireLieu('contact'), parades = lire('parades', 'rien,couper').split(',');
for (const plan of lire('plans', 'assaut').split(',')) for (let g = a; g <= b; g++) {
  const cas = []; let P0 = null;
  partieEcranJ2('contact', g, { decider: joueurDePlan(plan), suivre: P => { P0 = P; }, voir: v => {
    if (v.tic % 600 !== 599 || !(v.vivres[VI_X] >= 0) || v.tic > 5094) return;
    const m = mondeDe(P0); if (libres(m) < 2) return;
    const T0 = new ArrayBuffer(tailleEtat(P0)), x = v.vivres[VI_X], y = v.vivres[VI_Y]; copierEtat(P0, T0);
    cas.push({ tic: v.tic, tm: m.tic, T0, G: [{ type: 'appeler', x, y, typeAppel: 'etendue' }, { type: 'mordre', cible: AZUR, x, y }] });
  } });
  for (const { T0, G, tm, tic } of cas) { const r = Object.fromEntries(parades.map(p => [p, rejouer(lieu, T0, G, tm + 5, p)])); if (Object.values(r).some(v => v.A.length > 0)) console.log(JSON.stringify({ plan, g, tic, r })); }
}
