// Sonde qui suit la décision 212 du J3 (cahier, § 0.94) : la coupe d'Azur s'annonce six secondes avant de tomber (« Coupe d'Azur dans 6 s »). Quand elle tombe pendant que tu vas presser
// son cœur, une parade que tu as déjà en main la rattrape-t-elle ? Les minutes de suivre-212.mjs où deux Appels sont libres et où il reste 90 s : l'Appel et la Morsure se posent sur
// son cœur ; si une coupe d'Azur tombe sur toi pendant ces 90 s, la minute est rejouée avec chaque parade, donnée à chaque annonce de coupe, REACTION tics après elle :
//   rien     le témoin ;    sans     toutes les coupes d'Azur ôtées (ce qu'une parade parfaite rendrait) ;
//   tenir    un Appel avec l'ordre Tenir sur la cellule à toi la plus proche du trait ;
//   relier   un second chemin autour du trait : Relier de ta cellule d'avant à celle d'après, le plus court que la règle accepte ;
//   pousser  la Poussée de ton Appel vers son cœur ;    mordre   une Morsure sur la cellule d'Azur la plus proche du trait, celle qui coupe ;
//   couper   ta Lame, en travers de la cellule qui coupe, quatre cellules de long ;
//   attendre l'Appel et la Morsure posés 5 s plus tard ;    apres    posés REACTION tics après la première coupe tombée (la fenêtre de 90 s ne bouge pas).
// Toutes ces parades demandent un Appel libre, et n'en trouvent pas toujours un (`sansAppel`) ; en lever un ne sert à rien, il revient en six secondes, le temps de l'annonce. D'où, avec un « 1 »,
// les mêmes parades quand l'Appel seul est parti vers son cœur, le second gardé en main ;    seul   leur témoin : l'Appel seul, aucune parade.
// Par rejeu : [merci (tic, ou null), fin de la partie, coupes tombées sur toi, annonces tombées sans coupe, parades données, refusées ou impossibles, sansAppel].
// La minute n'a toutes ses parades que si une coupe tombe sous `rien` : une mauvaise passe choisie, que n'importe quel écart améliore un peu ; `--toutes rien,attendre` rejoue ces deux-là à chaque minute.
//   node tools/sondes/parades-212.mjs [--graines 1-10] [--plans assaut,trancher] [--toutes rien,attendre]
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { avancerPartie, copierEtat, evenements, mondeDe, prendreTrame, rendreTrame, restaurerPartie, soumettreJoueur, tailleEtat } from '../../src/jeu/partie.js';
import { GENRES_INTENTION, VI_X, VI_Y } from '../../src/logique/trame-format.js';
import { jugerRelier } from '../../src/logique/relier.js';
import { lireLieu } from '../automates/scriptes.mjs';
import { joueurDePlan } from './plans-contact.mjs';

const JOUEUR = 1, AZUR = 2, DUREE = 900, REACTION = 20, ATTENTE = 50, COUPE = GENRES_INTENTION.coupeEtrangere;
export const PARADES = ['rien', 'sans', 'tenir', 'relier', 'pousser', 'mordre', 'couper', 'attendre', 'apres', 'seul', 'tenir1', 'relier1', 'pousser1', 'mordre1', 'couper1'];
/** La cellule de `o` la plus proche de (x, y), ou −1. */
function proche(m, o, x, y) { const l = m.organismes[o].liste, n = m.organismes[o].n; let r = -1, d = Infinity; for (let a = 0; a < n; a++) { const i = l[a], e = Math.hypot(i % m.L - x, ((i / m.L) | 0) - y); if (e < d || (e === d && i < r)) { d = e; r = i; } } return r; }
/** De ton cœur à chaque cellule reliée : [pas, d'où l'on vient]. */
function chemins(m) {
  const O = m.organismes[JOUEUR], pas = new Map(), de = new Map(), file = [];
  for (const c of O.etat.coeurs) if (c.cellule >= 0) { pas.set(c.cellule, 0); file.push(c.cellule); }
  for (const i of file) for (let d = 0; d < 8; d++) { const j = i + m.voisin[d]; if (pas.has(j) || m.proprio[j] !== JOUEUR || (d >= 4 && m.mur[i + m.pasX[d]] && m.mur[i + m.pasY[d]])) continue; pas.set(j, pas.get(i) + 1); de.set(j, i); file.push(j); }
  return { pas, de };
}
/** Le trait [x, y, x1, y1] coupe-t-il la cellule i (à une cellule et demie, la portée de la Lame) ? */
const surTrait = (m, i, a) => { const x = i % m.L, y = (i / m.L) | 0, u = a.x1 - a.x, w = a.y1 - a.y, uu = u * u + w * w || 1, t = Math.max(0, Math.min(1, ((x - a.x) * u + (y - a.y) * w) / uu)); return Math.hypot(x - a.x - t * u, y - a.y - t * w) <= 1.5; };
/** Relier autour du trait `a` : du chemin de ton cœur au bout que visait ton Appel, une cellule avant le trait et une après, le passage le plus court accepté. */
function relier(m, a, but) {
  const { pas, de } = chemins(m); let fin = -1, d = Infinity; for (const i of pas.keys()) { const e = Math.hypot(i % m.L - but.x, ((i / m.L) | 0) - but.y); if (e < d) { d = e; fin = i; } }
  const route = []; for (let i = fin; i !== undefined; i = de.get(i)) route.push(i); route.reverse();
  const k = route.findIndex(i => surTrait(m, i, a)); if (k < 0) return null; let z = k; while (z < route.length && surTrait(m, route[z], a)) z++;
  let mieux = null;
  for (let p = 1; p <= 12; p++) for (let q = 0; q < 12; q++) { const A = route[k - p], B = route[z + q]; if (A === undefined || B === undefined) continue; const v = jugerRelier(m, m.organismes[JOUEUR], A % m.L, (A / m.L) | 0, B % m.L, (B / m.L) | 0); if (v.cause === 0 && v.chemin !== null && !v.chemin.slice(1, -1).some(i => surTrait(m, i, a)) && (mieux === null || v.n < mieux.n)) mieux = { n: v.n, A, B }; }
  return mieux === null ? null : { type: 'appeler', ordre: 'relier', x: mieux.A % m.L, y: (mieux.A / m.L) | 0, x2: mieux.B % m.L, y2: (mieux.B / m.L) | 0 };
}
/** L'ordre de la parade `nom` contre la coupe annoncée `a`, sur le monde m ; `but` : là où va ton Appel, `n` : son épingle. Null : impossible ici. */
function ordre(m, nom, a, but, n) {
  const mx = (a.x + a.x1) / 2, my = (a.y + a.y1) / 2;
  if (nom === 'relier') return relier(m, a, but);
  if (nom === 'pousser') return n > 0 ? { type: 'pousser', epingle: n } : null;
  if (nom === 'tenir') { const i = proche(m, JOUEUR, mx, my); return i < 0 ? null : { type: 'appeler', x: i % m.L, y: (i / m.L) | 0, typeAppel: 'etendue', ordre: 'tenir' }; }
  const i = proche(m, AZUR, mx, my); if (i < 0) return null; const x = i % m.L, y = (i / m.L) | 0;
  if (nom === 'mordre') return { type: 'mordre', cible: AZUR, x, y };
  const dx = x - mx, dy = y - my, d = Math.hypot(dx, dy) || 1, ux = -dy / d, uy = dx / d;
  return { type: 'couper', cible: AZUR, x0: Math.round(x - 2 * ux), y0: Math.round(y - 2 * uy), x1: Math.round(x + 2 * ux), y1: Math.round(y + 2 * uy) };
}
function rejouer(lieu, T0, G, tic, nom) {
  const tard = nom === 'attendre' ? ATTENTE : 0, seul = nom.replace('1', ''), gestes = nom === 'seul' || nom.endsWith('1') ? G.slice(0, 1) : G;
  const P = restaurerPartie(lieu, T0, { queue: nom === 'apres' ? [] : gestes.map(c => ({ tic: tic + tard, commande: { org: JOUEUR, ...c } })) }), m = mondeDe(P), attente = [];
  let merci = null, coupes = 0, tombees = 0, donnees = 0, refus = 0, vide = 0, apresT = null, appel = 0;
  // une coupe annoncée juste avant la minute tombe pendant elle : l'écran la montre déjà
  for (const l of m.organismes[AZUR]?.etatJ2.telegraphes ?? []) if (l.genre === COUPE && l.cible === JOUEUR) attente.push({ quand: Math.min(tic + REACTION, l.tEffet - 1), x: l.x, y: l.y, x1: l.x1, y1: l.y1 });
  const libres = () => m.organismes[JOUEUR].etat.jetons.filter(j => j.etat === 0).length;
  while (m.tic < tic + DUREE && m.etat.lieu.issue.etat === 'enCours' && merci === null) {
    const t = m.tic;
    if (nom === 'sans') for (const l of m.organismes[AZUR]?.etatJ2.telegraphes ?? []) if (l.genre === COUPE && l.cible === JOUEUR) l.genre = 0;
    if (nom === 'apres' && apresT !== null && t === apresT) for (const c of gestes) soumettreJoueur(P, { ...c });
    while (attente.length > 0 && attente[0].quand <= t) {
      const a = attente.shift(); if (['rien', 'sans', 'seul', 'attendre', 'apres'].includes(nom)) continue;
      const e = m.organismes[JOUEUR].etat.intentions.find(v => v.n === appel), c = ordre(m, seul, a, e ?? gestes[0], e === undefined ? 0 : appel);
      if (c === null) { refus++; continue; }
      if (libres() === 0) { vide++; continue; }
      soumettreJoueur(P, c); donnees++;
    }
    if (avancerPartie(P, 1) === 0) break;
    if (t === tic + tard || (nom === 'apres' && t === apresT)) for (const e of m.organismes[JOUEUR].etat.intentions) if (e.t0 === t && e.type !== 5) appel = e.n;
    for (const e of evenements(P)) {
      if (e.type === 'telegraphe' && e.org === AZUR && e.genre === COUPE && e.cible === JOUEUR) { const l = m.organismes[AZUR].etatJ2.telegraphes.find(v => v.genre === COUPE && v.tEffet === e.tEffet); if (l !== undefined) attente.push({ quand: t + REACTION, x: l.x, y: l.y, x1: l.x1, y1: l.y1 }); }
      if (e.type === 'coupe' && e.org === JOUEUR && e.attaquant === AZUR) { coupes++; if (nom === 'apres' && apresT === null) apresT = t + REACTION; }
      if (e.type === 'annonceTombee' && e.org === AZUR && e.genre === COUPE) tombees++; if (e.type === 'refus' && e.org === JOUEUR) refus++;
    }
    for (const l of m.etatJ2.mercis) if (l.org === AZUR && l.attaquant === JOUEUR && l.fin >= 0) merci ??= t - tic;
    for (let q = prendreTrame(P); q; q = prendreTrame(P)) rendreTrame(P, q.buffer ?? q);
  }
  return [merci, m.etat.lieu.issue.etat, coupes, tombees, donnees, refus, vide];
}
const lire = (nom, d) => { const i = process.argv.indexOf(`--${nom}`); return i < 0 ? d : process.argv[i + 1]; };
const [a, b = a] = lire('graines', '1').split('-').map(Number), lieu = lireLieu('contact'), toutes = lire('toutes', null)?.split(',') ?? null;
for (const plan of lire('plans', 'assaut').split(',')) for (let g = a; g <= b; g++) {
  const cas = []; let P0 = null;
  partieEcranJ2('contact', g, { decider: joueurDePlan(plan), suivre: P => { P0 = P; }, voir: v => {
    if (v.tic % 600 !== 599 || !(v.vivres[VI_X] >= 0) || v.tic > 5094) return;
    const m = mondeDe(P0), libres = m.organismes[JOUEUR].etat.jetons.filter(j => j.etat === 0).length; if (libres < 2) return;
    const T0 = new ArrayBuffer(tailleEtat(P0)), x = v.vivres[VI_X], y = v.vivres[VI_Y]; copierEtat(P0, T0);
    cas.push({ tic: v.tic, tm: m.tic, libres, T0, G: [{ type: 'appeler', x, y, typeAppel: 'etendue' }, { type: 'mordre', cible: AZUR, x, y }] });
  } });
  for (const { T0, G, tm, ...x } of cas) { const rien = rejouer(lieu, T0, G, tm + 5, 'rien'); console.log(JSON.stringify({ plan, g, ...x, r: Object.fromEntries((toutes ?? (rien[2] === 0 ? ['rien'] : PARADES)).map(p => [p, p === 'rien' ? rien : rejouer(lieu, T0, G, tm + 5, p)])) })); }
}
