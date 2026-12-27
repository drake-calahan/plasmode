// Sonde des critères 215-1, 215-2 et 215-3 de la décision 215 (d) du J3 (cahier, § 0.97) : une coupe annoncée se pare, si l'on tranche la cellule que montrent les ciseaux. Les minutes de
// parades-212.mjs : deux Appels libres, 90 s devant soi, un Appel et une Morsure posés sur son cœur ; si une coupe d'Azur tombe sur toi pendant ces 90 s, la minute est rejouée :
//   rien     le témoin de base ;    sans     toutes ses coupes ôtées, ce qu'une parade parfaite rendrait ;
//   parfaite REACTION tics après chaque annonce, elle tombe et se paie comme une coupe parée, sans rien te coûter : ni Appel libre, ni Lame (ce que la règle rendrait au mieux ; « sans » laisse Azur
//            annoncer à chaque décision une coupe qui ne part jamais, et ne rien faire d'autre) ;
//   parer    REACTION tics après chaque annonce, le toucher sur les ciseaux : le trait même que donne l'écran (src/interface/parer.js, lu dans la trame) ;
//   payer    (décision 222 b) la même Lame ; sans Appel libre, une épingle se lève pour la payer, celle que choisirait un joueur raisonnable (quiPaie) ;
//   temoin   au même instant, la même Lame sur une autre cellule d'Azur du même contact, la plus proche des ciseaux, qui laisse la porteuse vivante et reliée ;
//   appel    (décision 219 f) au même instant, un Appel au point visé, pour épaissir le bras : au milieu du trait, ou à la case libre la plus proche si le corps y est déjà (« déjà là ») ;
//   audela   le même, posé de l'autre côté de la coupe, à 8 cases du milieu en s'éloignant du cœur : la sève qui y va passe par le bras visé, ce qui l'épaissit le plus.
// Par rejeu : merci (tic, ou null), fin de la partie, coupes tombées sur toi, annonces de coupe, et par annonce [tic, Lame (donnee, sansAppel, horsPortee, aucune, refusee), cellules tranchées,
// issue (tombee : avant l'échéance ; refusee : à l'échéance ; coupe ; entaille : une veine épaisse a tenu ; suspendue : la minute finit avant), bras]. L'issue se lit dans les événements du monde,
// jamais dans l'écran. `bras` : [la plus grosse veine à toi que le trait croise, en part de la plus grosse possible, à l'annonce, à l'échéance (la règle, coupe.js : à 0,5 ou plus, la première coupe ne
// fait que l'entailler), tes cellules à une cellule et demie du trait, à l'annonce, à l'échéance, celles que la coupe a prises, celles qu'elle a détachées (au pas de corps suivant)].
//   node tools/sondes/parades-215.mjs [--graines 1-10] [--plans assaut,trancher] [--parades rien,sans,parfaite,parer,payer,temoin,appel,audela]
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { avancerPartie, copierEtat, evenements, mondeDe, prendreTrame, rendreTrame, restaurerPartie, soumettreJoueur, tailleEtat } from '../../src/jeu/partie.js';
import { dejaLa } from '../../src/logique/commandes.js';
import { TYPE_ETENDUE, TYPE_MORSURE } from '../../src/logique/intention.js';
import { creerLecteur } from '../../src/interface/lecteur-trame.js';
import { coupeAnnoncee, parade } from '../../src/interface/parer.js';
import { GENRES_INTENTION, VI_X, VI_Y } from '../../src/logique/trame-format.js';
import { lireLieu } from '../automates/scriptes.mjs';
import { joueurDePlan } from './plans-contact.mjs';

const lameSur = (vue, org, x, y) => parade(vue, org, x, y).commande;
const JOUEUR = 1, AZUR = 2, DUREE = 900, REACTION = 20, COUPE = GENRES_INTENTION.coupeEtrangere, CONTACT = 12, TOUCHE = 3;
/** Les cellules d'Azur que ôterait le trait `c`, son cœur arrêtant la Lame : relu ici, sans la règle. */
function tranchees(m, c) {
  const u = c.x1 - c.x0, w = c.y1 - c.y0, L2 = u * u + w * w || 1, O = m.organismes[AZUR], S = new Set();
  const p = i => { const x = i % m.L - c.x0, y = ((i / m.L) | 0) - c.y0, t = Math.max(0, Math.min(1, (x * u + y * w) / L2)); return [t, (x - t * u) ** 2 + (y - t * w) ** 2 <= 2.25]; };
  let arret = Infinity; for (const h of O.etat.coeurs) if (h.cellule >= 0) { const [t, pres] = p(h.cellule); if (pres) arret = Math.min(arret, t); }
  for (let a = 0; a < O.n; a++) { const [t, pres] = p(O.liste[a]); if (pres && t < arret) S.add(O.liste[a]); }
  return S;
}
/** La cellule i est-elle encore reliée à un cœur d'Azur, les cellules de `sans` ôtées ? Une diagonale est fermée si l'un de ses deux coins est de la pierre ou la cellule d'une autre. */
const ferme = (m, k) => m.mur[k] !== 0 || (m.proprio[k] !== 0 && m.proprio[k] !== AZUR);
function reliee(m, i, sans) {
  const vu = new Set([i]), file = [i], coeurs = new Set(m.organismes[AZUR].etat.coeurs.map(h => h.cellule));
  for (const j of file) { if (coeurs.has(j)) return true; for (let d = 0; d < 8; d++) { const k = j + m.voisin[d]; if (vu.has(k) || sans.has(k) || m.proprio[k] !== AZUR || (d >= 4 && (ferme(m, j + m.pasX[d]) || ferme(m, j + m.pasY[d])))) continue; vu.add(k); file.push(k); } }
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
const croise = (ax, ay, bx, by, cx, cy, dx, dy) => { const rx = bx - ax, ry = by - ay, sx = dx - cx, sy = dy - cy, n = rx * sy - ry * sx; if (n === 0) return false; const t = ((cx - ax) * sy - (cy - ay) * sx) / n, u = ((cx - ax) * ry - (cy - ay) * rx) / n; return t >= 0 && t <= 1 && u >= 0 && u <= 1; };
/** Ton bras sous le trait `a` : [sa plus grosse veine croisée, en part de Dmax ; tes cellules à une cellule et demie]. Relu ici, sans la règle. */
function bras(m, a) {
  const O = m.organismes[JOUEUR], L = m.L, u = a.x1 - a.x, w = a.y1 - a.y, L2 = u * u + w * w || 1; let D = 0, n = 0;
  for (let k = 0; k < O.n; k++) {
    const i = O.liste[k], x = i % L, y = (i / L) | 0, t = Math.max(0, Math.min(1, ((x - a.x) * u + (y - a.y) * w) / L2));
    if ((x - a.x - t * u) ** 2 + (y - a.y - t * w) ** 2 <= 2.25) n++;
    for (let d = 0; d < 4; d++) { const j = i + m.voisin[2 * d]; if (m.proprio[j] === JOUEUR && m.D[4 * i + d] > D && m.entaillee[4 * i + d] === 0 && croise(a.x, a.y, a.x1, a.y1, x, y, j % L, (j / L) | 0)) D = m.D[4 * i + d]; }
  }
  return [+(D / O.P.Dmax).toFixed(3), n];
}
const delies = m => { const O = m.organismes[JOUEUR]; let n = 0; for (let k = 0; k < O.n; k++) if (m.tDelie[O.liste[k]] >= 0) n++; return n; };
/** L'Appel qui veut épaissir le bras : à la case libre la plus proche du point voulu que la règle ne dit pas déjà tenue. */
function appelAuBras(m, a, loin) {
  const L = m.L, O = m.organismes[JOUEUR]; let x = (a.x + a.x1) / 2, y = (a.y + a.y1) / 2;
  if (loin) { const h = O.etat.coeurs.map(c => c.cellule).filter(c => c >= 0).sort((p, q) => Math.hypot(p % L - x, ((p / L) | 0) - y) - Math.hypot(q % L - x, ((q / L) | 0) - y))[0]; if (h === undefined) return null; const dx = x - h % L, dy = y - ((h / L) | 0), n = Math.hypot(dx, dy) || 1; x += 8 * dx / n; y += 8 * dy / n; }
  let r = null, d = Infinity;
  for (let v = Math.max(1, Math.round(y) - 6); v <= Math.min(m.H - 2, Math.round(y) + 6); v++) for (let u = Math.max(1, Math.round(x) - 6); u <= Math.min(L - 2, Math.round(x) + 6); u++) {
    const i = v * L + u, e = Math.hypot(u - x, v - y); if (e >= d || m.mur[i] || m.proprio[i] > JOUEUR || dejaLa(m, O, u, v, TYPE_ETENDUE)) continue; d = e; r = { type: 'appeler', x: u, y: v, typeAppel: 'etendue' };
  }
  return r;
}
/**
 * (Décision 222 b) Sans Appel libre, l'épingle que lèverait un joueur raisonnable pour payer sa Lame : la plus ancienne qui n'est pas sur le bras menacé (« hors »), sinon la Morsure
 * (« morsure »), sinon l'Appel le plus ancien (« ancien ») ; null sans épingle. Sur le bras menacé : les cellules que prendrait la coupe `a` ôtées, ta cellule la plus proche de l'épingle n'a plus
 * de chemin vers un de tes cœurs.
 */
function quiPaie(m, a) {
  const O = m.organismes[JOUEUR], L = m.L, E = O.etat.intentions, u = a.x1 - a.x, w = a.y1 - a.y, L2 = u * u + w * w || 1; if (E.length === 0) return null;
  const prise = i => { const x = i % L - a.x, y = ((i / L) | 0) - a.y, t = Math.max(0, Math.min(1, (x * u + y * w) / L2)); return (x - t * u) ** 2 + (y - t * w) ** 2 <= 2.25; }, clos = k => m.mur[k] !== 0 || (m.proprio[k] !== 0 && m.proprio[k] !== JOUEUR);
  const file = O.etat.coeurs.map(c => c.cellule).filter(c => c >= 0), vu = new Set(file);
  for (const j of file) for (let d = 0; d < 8; d++) { const k = j + m.voisin[d]; if (vu.has(k) || m.proprio[k] !== JOUEUR || prise(k) || (d >= 4 && (clos(j + m.pasX[d]) || clos(j + m.pasY[d])))) continue; vu.add(k); file.push(k); }
  const menacee = e => { let r = -1, d = Infinity; for (let b = 0; b < O.n; b++) { const i = O.liste[b], q = (i % L - e.x) ** 2 + (((i / L) | 0) - e.y) ** 2; if (q < d) { d = q; r = i; } } return !vu.has(r); };
  const vieilles = [...E].sort((p, q) => p.t0 - q.t0 || p.n - q.n), hors = vieilles.find(e => !menacee(e)), mord = vieilles.find(e => e.type === TYPE_MORSURE);
  return hors !== undefined ? { n: hors.n, qui: hors.type === TYPE_MORSURE ? 'hors, une Morsure' : 'hors' } : mord !== undefined ? { n: mord.n, qui: 'morsure' } : { n: vieilles[0].n, qui: 'ancien' };
}
const libres = m => m.organismes[JOUEUR].etat.jetons.filter(j => j.etat === 0).length;
export function rejouer(lieu, T0, G, tic, nom) {
  const P = restaurerPartie(lieu, T0, { queue: G.map(c => ({ tic, commande: { org: JOUEUR, ...c } })) }), m = mondeDe(P), lecteur = creerLecteur(), A = [];
  const annonces = () => (m.organismes[AZUR]?.etatJ2.telegraphes ?? []).filter(l => l.genre === COUPE && l.cible === JOUEUR);
  let merci = null, coupes = 0, vue = null, tenue = null;
  const ouvrir = l => A.push({ x: l.x, y: l.y, x1: l.x1, y1: l.y1, b: [0, 0, 0, 0, 0, 0], d0: 0, vu: false, t: m.tic - 1 - tic, effet: l.tEffet, quand: Math.max(m.tic, l.tEffet - 60 + REACTION), lame: null, n: 0, issue: null }) && ([A.at(-1).b[0], A.at(-1).b[2]] = bras(m, l));
  for (const l of annonces()) ouvrir(l);
  while (m.tic < tic + DUREE && m.etat.lieu.issue.etat === 'enCours' && merci === null) {
    const t = m.tic;
    if (nom === 'sans') for (const l of annonces()) l.genre = 0;
    // la porteuse perdue sans que personne la tranche : la règle fait le reste (suivreAnnonces)
    if (nom === 'parfaite') for (const a of A) if (a.issue === null && a.lame === null && a.quand <= t) { m.organismes[AZUR].etatJ2.coupe.porteuse = 0; a.lame = 'offerte'; }
    for (const a of A) if ((nom === 'appel' || nom === 'audela') && a.issue === null && a.lame === null && a.quand <= t) {
      const c = appelAuBras(m, a, nom === 'audela'); if (c === null) { a.lame = 'aucune'; continue; }
      if (libres(m) === 0) { a.lame = 'sansAppel'; continue; }
      soumettreJoueur(P, c); a.lame = 'donnee'; a.tl = t;
    }
    for (const a of A) if ((nom === 'parer' || nom === 'temoin' || nom === 'payer') && a.issue === null && a.lame === null && a.quand <= t && vue !== null) {
      const q = coupeAnnoncee(vue); if (q === null) { a.lame = 'aucune'; continue; }
      const paie = nom === 'payer' && libres(m) === 0 ? quiPaie(m, a) : null; if (libres(m) === 0 && paie === null) { a.lame = 'sansAppel'; continue; }
      const c = nom !== 'temoin' ? lameSur(vue, q.org, q.x, q.y) : aCote(m, vue, q.y * m.L + q.x);
      if (c === null) { a.lame = 'horsPortee'; continue; }
      soumettreJoueur(P, paie === null ? c : { ...c, epingle: paie.n }); a.lame = paie === null ? 'donnee' : `payee : ${paie.qui}`; a.tl = t;
    }
    for (const a of A) if (a.issue === null && a.effet === t) { [a.b[1], a.b[3]] = bras(m, a); a.d0 = delies(m); }
    if (avancerPartie(P, 1) === 0) break;
    if (t % 10 === 9) for (const a of A) if (a.issue === 'coupe' && !a.vu) { a.vu = true; a.b[5] = Math.max(0, delies(m) - a.d0); }
    const due = A.find(a => a.issue === null), mienne = A.find(a => a.tl === t);
    for (const e of evenements(P)) {
      if (e.type === 'telegraphe' && e.org === AZUR && e.genre === COUPE && e.cible === JOUEUR) { const l = annonces().find(v => v.tEffet === e.tEffet); if (l !== undefined) ouvrir(l); }
      if ((e.type === 'coupe' || e.type === 'entaille') && e.org === JOUEUR && e.attaquant === AZUR) { if (e.type === 'coupe') coupes++; if (due !== undefined && due.effet === t) { due.issue = e.type; if (e.type === 'coupe') due.b[4] = e.cellules; } }
      if (e.type === 'annonceTombee' && e.org === AZUR && e.genre === COUPE && due !== undefined) due.issue = due.effet === t && annonceRefusee(evenements(P)) ? 'refusee' : 'tombee';
      if (e.type === 'refus' && e.org === JOUEUR && mienne !== undefined) mienne.lame = `refusee : ${e.raison}`;
      if (e.type === 'coupe' && e.org === AZUR && e.attaquant === JOUEUR && mienne !== undefined) mienne.n = e.cellules;
    }
    for (const l of m.etatJ2.mercis) if (l.org === AZUR && l.attaquant === JOUEUR && l.fin >= 0) merci ??= t - tic;
    for (let q = prendreTrame(P); q; q = prendreTrame(P)) { if (tenue !== null) rendreTrame(P, tenue); tenue = q.buffer ?? q; vue = lecteur.lire(tenue); }
  }
  return [merci, m.etat.lieu.issue.etat, coupes, A.length, A.map(a => [a.t, a.lame, a.n, a.issue ?? 'suspendue', a.b])];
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
