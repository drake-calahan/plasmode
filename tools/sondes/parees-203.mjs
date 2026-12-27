// Sonde de la décision 203 (d) du J3 (cahier § 0.85 ; 203-4) : une annonce d'Azur est tombée (défaut 18 du joueur neuf : « Coupe d'Azur parée » alors que le joueur n'avait rien fait). Qui l'a
// fait tomber ? Un plan joue Premier contact ; à chaque annonce d'Azur, le monde est copié. Si elle tombe, ses six secondes sont rejouées depuis la copie sans aucun ordre du joueur donné
// après l'annonce : tombée aussi, ce n'est pas une parade ; tenue, c'en est une, et chaque ordre est rejoué seul pour dire lequel.
// Par annonce tombée : son genre, la raison du refus, les ordres donnés pendant l'annonce, si le joueur voyait l'endroit, si c'est une parade, par quel ordre, et ce que l'écran en dit.
// `<plan>+parer` ajoute au plan une vraie parade : à chaque coupe annoncée qu'il voit, le trait permis qui tue le plus de cellules d'Azur autour de l'endroit visé, une seconde après.
// `lame` : au tic d'une coupe du joueur, l'endroit visé était à sa portée (une cellule d'elle à deux cellules, ou son territoire), ne l'est plus deux tics après, et ne l'est plus redevenu.
// `vrai` : le mot dit-il cela ? « parée » : `lame`, et la règle l'a refusée « hors territoire » ; « plus assez près » : cette raison ; « n'a pas coupé » : elle n'a pas coupé.
//   node tools/sondes/parees-203.mjs [--graines 1-40] [--plans vivres,trancher,assaut,attendre3,assaut+lame…]
import { pathToFileURL } from 'node:url';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { avancerPartie, copierEtat, evenements, mondeDe, prendreTrame, rendreTrame, restaurerPartie, tailleEtat } from '../../src/jeu/partie.js';
import { GENRES_INTENTION, IA_ORG, IA_GENRE, IA_X, IA_Y, IA_T_EFFET, IA_LARGEUR, IA_LIGNES } from '../../src/logique/trame-format.js';
import { refusCoupe } from '../../src/interface/offre.js';
import { creerRessenti } from '../../src/interface/ressenti.js';
import { lireLieu } from '../automates/scriptes.mjs';
import { joueurALame } from './recousues-203.mjs';
import { joueurDePlan } from './plans-contact.mjs';

const JOUEUR = 1, AZUR = 2, NOMS = Object.fromEntries(Object.entries(GENRES_INTENTION).map(([k, v]) => [v, k]));

// le joueur d'un plan, avec la parade de `+parer`
export function joueurDe(plan, graine) {
  if (!plan.endsWith('+parer')) return joueurALame(plan, graine);
  const joueur = joueurDePlan(plan.split('+')[0]), faites = new Set(); let trait = null;
  return { decider: (o, sortie) => { joueur(o, sortie); if (trait !== null) { sortie.push(trait); trait = null; } return sortie.length; },
    voir: v => {
      const T = v.intentionsAutres, D = Math.SQRT1_2, W = v.W;
      for (let b = 0; b < IA_LIGNES * IA_LARGEUR; b += IA_LARGEUR) {
        const x = T[b + IA_X], y = T[b + IA_Y], cle = `${x}/${y}/${T[b + IA_T_EFFET]}`;
        if (T[b + IA_ORG] !== AZUR || T[b + IA_GENRE] !== GENRES_INTENTION.coupeEtrangere || T[b + IA_T_EFFET] - v.tic > 50 || faites.has(cle)) continue;
        faites.add(cle); let mieux = 0;
        const siennes = []; for (let j = y - 3; j <= y + 3; j++) for (let i = x - 3; i <= x + 3; i++) if (v.proprio[j * W + i] === AZUR) siennes.push([i, j]);
        for (const [i, j] of siennes) for (const [nx, ny] of [[1, 0], [0, 1], [D, D], [D, -D]]) for (const h of [1.5, 3]) {
          const c = { type: 'couper', cible: AZUR, x0: Math.round(i - h * nx), y0: Math.round(j - h * ny), x1: Math.round(i + h * nx), y1: Math.round(j + h * ny) }, ux = c.x1 - c.x0, uy = c.y1 - c.y0, uu = ux * ux + uy * uy;
          const n = siennes.filter(([a, d]) => { const t = Math.max(0, Math.min(1, ((a - c.x0) * ux + (d - c.y0) * uy) / uu)); return Math.hypot(a - c.x0 - t * ux, d - c.y0 - t * uy) <= 0.75; }).length;
          if (n > mieux && refusCoupe(v, c) === 0) { mieux = n; trait = c; }
        }
      }
    } };
}

// l'annonce (genre, x, y) de l'échéance `fin`, rejouée depuis la copie avec ces seuls ordres : tombe-t-elle ?
function tombe(lieu, T0, ordres, a) {
  const P = restaurerPartie(lieu, T0, { queue: ordres.map(o => ({ tic: o.tic, commande: o.commande })) }), m = mondeDe(P);
  while (m.tic <= a.fin + 1 && m.etat.lieu.issue.etat === 'enCours') {
    if (avancerPartie(P, 1) === 0) break;
    let r = null; for (const e of evenements(P)) if (e.type === 'annonceTombee' && e.org === AZUR && e.genre === a.genre && e.x === a.x && e.y === a.y) r = true;
    for (let q = prendreTrame(P); q; q = prendreTrame(P)) rendreTrame(P, q.buffer ?? q);
    if (r) return true;
  }
  return false;
}

// l'endroit visé est-il à portée d'Azur, dans le monde (la règle : rivales/rivale.js, acceptable) ?
function aPortee(m, x, y) {
  const L = m.L, i = y * L + x; if (m.territoire[i] === AZUR) return true;
  for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) if (a * a + b * b <= 4 && m.proprio[i + a + b * L] === AZUR) return true;
  return false;
}

/** Une partie : { plan, graine, annonces: { genre: nombre }, tombees: [{ tic, genre, raison, ordres, vue, paree, par, dit }] }. */
export function mesurerParees(plan, graine) {
  const J = joueurDe(plan, graine), lieu = lireLieu('contact'), r = creerRessenti(), attente = [], tombees = [], ordres = [], coupes = [], annonces = {}; let P0 = null, pose = false, neuves = [];
  const p = partieEcranJ2('contact', graine, { decider: J.decider, suivre: P => {
    P0 = P; const m = mondeDe(P), t = m.tic - 1;
    if (!pose) { pose = true; for (const [type, f] of Object.entries(m.executeurs)) if (typeof f === 'function') m.executeurs[type] = (monde, c) => { if (c.org !== JOUEUR || c.type === undefined) return f(monde, c); ordres.push({ tic: monde.tic, commande: structuredClone(c) }); const n = monde.organismes[AZUR]?.n, z = f(monde, c); if (c.type === 'couper' && monde.organismes[AZUR]?.n < n) coupes.push(monde.tic); return z; }; }
    for (const a of attente) { const z = m.organismes[AZUR] !== undefined && aPortee(m, a.x, a.y); if (coupes.at(-1) === t && a.pres) a.coupe = t; if (z) a.lame = false; else if (a.pres && t - (a.coupe ?? -99) < 2) a.lame = true; a.pres = z; }
    neuves = []; let raison = null;
    for (const e of evenements(P)) {
      if (e.type === 'refus' && e.org === AZUR) raison = e.raison;
      if (e.type === 'telegraphe' && e.org === AZUR) { annonces[NOMS[e.genre]] = (annonces[NOMS[e.genre]] ?? 0) + 1; const T0 = new ArrayBuffer(tailleEtat(P)); copierEtat(P, T0); attente.push({ genre: e.genre, x: e.x, y: e.y, fin: e.tEffet, tic: m.tic, T0, pres: aPortee(m, e.x, e.y), lame: false }); }
      if (e.type === 'annonceTombee' && e.org === AZUR) { const k = attente.findIndex(a => a.genre === e.genre && a.x === e.x && a.y === e.y); if (k >= 0) neuves.push({ ...attente.splice(k, 1)[0], tombe: t, raison }); }
    }
    for (let k = attente.length - 1; k >= 0; k--) if (attente[k].fin < t) attente.splice(k, 1);
  }, voir: v => {
    const m = mondeDe(P0); J.voir(v, m); r.trame(v);
    for (const a of neuves) {
      const pendant = ordres.filter(o => o.tic >= a.tic && o.tic <= a.fin), vue = v.revele[a.y * v.W + a.x] === 1, dit = r.modele.parees.find(q => q.x === a.x && q.y === a.y && q.t0 === v.tic)?.texte ?? null;
      tombees.push({ a, tic: a.tombe, genre: NOMS[a.genre], raison: a.raison, lame: a.lame, ordres: pendant, vue, dit: dit?.replaceAll('\u00a0', ' ') ?? null });
    }
    neuves = [];
  } });
  return { plan, graine, issue: p.issue.etat, annonces, tombees: tombees.map(({ a, ordres: O, ...q }) => {
    const sans = O.length === 0 ? true : tombe(lieu, a.T0, [], a), par = sans ? [] : O.filter(o => tombe(lieu, a.T0, [o], a)).map(o => o.commande.type);
    return { ...q, x: a.x, y: a.y, vrai: q.dit === null ? null : /Tu as paré/.test(q.dit) ? q.lame && q.raison === 'hors territoire' : /assez près/.test(q.dit) ? q.raison === 'hors territoire' : true, ordres: O.map(o => [o.tic - a.tic, o.commande.type, o.commande.x ?? o.commande.x0, o.commande.y ?? o.commande.y0]), avec: O.length === 0 ? null : tombe(lieu, a.T0, O, a), paree: !sans, par };
  }) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const lire = (nom, defaut) => { const i = process.argv.indexOf(`--${nom}`); return i < 0 ? defaut : process.argv[i + 1]; };
  const [a, b = a] = lire('graines', '1-40').split('-').map(Number);
  for (const plan of lire('plans', 'vivres,trancher,assaut,attendre3').split(',')) for (let g = a; g <= b; g++) console.log(JSON.stringify(mesurerParees(plan, g)));
}
