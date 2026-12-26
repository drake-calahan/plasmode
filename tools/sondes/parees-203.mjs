// Sonde de la décision 203 (d) du J3 (cahier § 0.85 ; 203-4) : une annonce d'Azur est tombée (coeur du défaut 18 : « Coupe d'Azur parée » alors que le joueur n'avait rien fait). Qui l'a
// fait tomber ? Un plan joue Premier contact ; à chaque annonce d'Azur, le monde est copié. Si elle tombe, ses six secondes sont rejouées depuis la copie sans aucun ordre du joueur donné
// après l'annonce : tombée aussi, ce n'est pas une parade ; tenue, c'en est une, et chaque ordre est rejoué seul pour dire lequel.
// Par annonce tombée : son genre, la raison du refus, les ordres donnés pendant l'annonce, si le joueur voyait l'endroit, si c'est une parade, par quel ordre, et ce que l'écran en dit.
//   node tools/sondes/parees-203.mjs [--graines 1-40] [--plans vivres,trancher,assaut,attendre3,assaut+lame…]
import { pathToFileURL } from 'node:url';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { avancerPartie, copierEtat, evenements, mondeDe, prendreTrame, rendreTrame, restaurerPartie, tailleEtat } from '../../src/jeu/partie.js';
import { GENRES_INTENTION } from '../../src/logique/trame-format.js';
import { creerRessenti } from '../../src/interface/ressenti.js';
import { lireLieu } from '../automates/scriptes.mjs';
import { joueurALame } from './recousues-203.mjs';

const JOUEUR = 1, AZUR = 2, NOMS = Object.fromEntries(Object.entries(GENRES_INTENTION).map(([k, v]) => [v, k]));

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

/** Une partie : { plan, graine, annonces: { genre: nombre }, tombees: [{ tic, genre, raison, ordres, vue, paree, par, dit }] }. */
export function mesurerParees(plan, graine) {
  const J = joueurALame(plan, graine), lieu = lireLieu('contact'), r = creerRessenti(), attente = [], tombees = [], ordres = [], annonces = {}; let P0 = null, pose = false, neuves = [];
  const p = partieEcranJ2('contact', graine, { decider: J.decider, suivre: P => {
    P0 = P; const m = mondeDe(P), t = m.tic - 1;
    if (!pose) { pose = true; for (const [type, f] of Object.entries(m.executeurs)) if (typeof f === 'function') m.executeurs[type] = (monde, c) => { if (c.org === JOUEUR && c.type !== undefined) ordres.push({ tic: monde.tic, commande: structuredClone(c) }); return f(monde, c); }; }
    neuves = []; let raison = null;
    for (const e of evenements(P)) {
      if (e.type === 'refus' && e.org === AZUR) raison = e.raison;
      if (e.type === 'telegraphe' && e.org === AZUR) { annonces[NOMS[e.genre]] = (annonces[NOMS[e.genre]] ?? 0) + 1; const T0 = new ArrayBuffer(tailleEtat(P)); copierEtat(P, T0); attente.push({ genre: e.genre, x: e.x, y: e.y, fin: e.tEffet, tic: m.tic, T0 }); }
      if (e.type === 'annonceTombee' && e.org === AZUR) { const k = attente.findIndex(a => a.genre === e.genre && a.x === e.x && a.y === e.y); if (k >= 0) neuves.push({ ...attente.splice(k, 1)[0], tombe: t, raison }); }
    }
    for (let k = attente.length - 1; k >= 0; k--) if (attente[k].fin < t) attente.splice(k, 1);
  }, voir: v => {
    const m = mondeDe(P0); J.voir(v, m); r.trame(v);
    for (const a of neuves) {
      const pendant = ordres.filter(o => o.tic >= a.tic && o.tic <= a.fin), vue = v.revele[a.y * v.W + a.x] === 1, dit = r.modele.parees.find(q => q.x === a.x && q.y === a.y && q.t0 === v.tic)?.texte ?? null;
      tombees.push({ a, tic: a.tombe, genre: NOMS[a.genre], raison: a.raison, ordres: pendant, vue, dit: dit?.replaceAll('\u00a0', ' ') ?? null });
    }
    neuves = [];
  } });
  return { plan, graine, issue: p.issue.etat, annonces, tombees: tombees.map(({ a, ordres: O, ...q }) => {
    const sans = O.length === 0 ? true : tombe(lieu, a.T0, [], a), par = sans ? [] : O.filter(o => tombe(lieu, a.T0, [o], a)).map(o => o.commande.type);
    return { ...q, x: a.x, y: a.y, ordres: O.map(o => [o.tic - a.tic, o.commande.type, o.commande.x ?? o.commande.x0, o.commande.y ?? o.commande.y0]), avec: O.length === 0 ? null : tombe(lieu, a.T0, O, a), paree: !sans, par };
  }) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const lire = (nom, defaut) => { const i = process.argv.indexOf(`--${nom}`); return i < 0 ? defaut : process.argv[i + 1]; };
  const [a, b = a] = lire('graines', '1-40').split('-').map(Number);
  for (const plan of lire('plans', 'vivres,trancher,assaut,attendre3').split(',')) for (let g = a; g <= b; g++) console.log(JSON.stringify(mesurerParees(plan, g)));
}
