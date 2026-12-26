// Sonde de la décision 164, point d (cahier du J3, § 0.46 ; docs/v2/s1/lot-164.md ; sa fumée : tests/sondes-164.test.mjs) : que peut faire
// le joueur contre une annonce d'Azur, au moment où il la lit ? Sa feuille (« Coupe d'Azur dans 6 s ») écrivait un « Pourquoi » vide.
// Une partie de Premier contact se joue à l'écran (partieEcranJ2). À chaque Morsure, Poussée ou coupe étrangère qu'Azur annonce, REACTION
// tics plus tard, le monde est copié (la jumelle de la partie) et chaque parade y est essayée ; la copie va jusqu'à SUITE tics après l'échéance :
//   sans       l'annonce ôtée de la copie : ce que le joueur aurait gardé sans elle ;
//   rien       aucun ordre (le témoin) ;
//   trancher   une coupe du joueur dans la cellule d'Azur la plus proche de la cible (1 Appel) ;
//   mordre     une Morsure sur cette cellule ;
//   retracter  [Rétracter] sur la structure du joueur que l'annonce vise ;
//   tenir      un Appel avec l'ordre « tenir » sur la cible ;
//   grossir    un Appel ordinaire sur la cible (le corps y pousse) ;
//   rappeler   le même, son jeton pris à l'épingle la plus ancienne (toutes les mains sont prises, le plus souvent) ;
//   recoudre   rien avant ; REACTION tics après la coupe, un Appel posé sur la part détachée, au plus près du corps relié (un jeton libre,
//              sinon celui de l'épingle la plus ancienne) ; null si rien ne s'est détaché.
// Pour chaque essai : `sort`, ce que dit la règle à l'échéance (« faite », ou la raison du refus : l'annonce est tombée, « parée » à l'écran),
// `refus` si l'ordre du joueur est lui-même refusé, `effet` (la règle entaille d'abord les veines larges, et ne coupe que s'il n'y en a plus :
// « entaille n » ou « coupe n cellules »), `reste` et `corps`, les cellules du joueur reliées à son cœur, puis toutes, au bout de la copie, et `creux`, leur plus bas compte
// depuis l'échéance (relevé tous les 5 tics) : ce que la coupe délie, le temps que le corps se referme.
//   nice -n 19 node tools/sondes/parades-164.mjs [--graines 1-20] [--joueurs ecran,inerte] [--parades sans,rien,…] [--json]
import { fileURLToPath } from 'node:url';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { evenements, mondeDe, creerJumelle, copierDans } from '../../src/jeu/partie.js';
import { avancer, soumettre } from '../../src/logique/monde.js';
import { GENRES_INTENTION } from '../../src/logique/trame-format.js';
import { structureSous } from '../../src/logique/structures/api.js';

export const REACTION = 20, SUITE = 200;
export const PARADES = Object.freeze(['sans', 'rien', 'trancher', 'mordre', 'retracter', 'tenir', 'grossir', 'rappeler', 'recoudre']);
const GENRES = { [GENRES_INTENTION.morsure]: 'morsure', [GENRES_INTENTION.poussee]: 'poussee', [GENRES_INTENTION.coupeEtrangere]: 'coupe' };
const COMMANDES = { morsure: 'mordre', poussee: 'pousser', coupe: 'couper' };

/** La cellule de l'organisme `o` la plus proche de (x, y), à vol d'oiseau (à égalité, le plus petit indice), ou -1. */
function proche(m, o, x, y) {
  let r = -1, d = Infinity;
  for (let i = 0; i < m.N; i++) { if (m.proprio[i] !== o) continue; const e = Math.hypot(i % m.L - x, Math.floor(i / m.L) - y); if (e < d) { d = e; r = i; } }
  return r;
}
/** Les cellules du joueur reliées à son cœur (8 voisines, coins de mur fermés) : la liste. */
function relies(m) {
  const O = m.organismes[1], vu = new Uint8Array(m.N), file = [];
  for (const c of O.etat.coeurs) if (c.cellule >= 0 && m.proprio[c.cellule] === 1) { vu[c.cellule] = 1; file.push(c.cellule); }
  for (let a = 0; a < file.length; a++) for (let d = 0; d < 8; d++) {
    const i = file[a], j = i + m.voisin[d];
    if (vu[j] || m.proprio[j] !== 1 || (d >= 4 && m.mur[i + m.pasX[d]] && m.mur[i + m.pasY[d]])) continue;
    vu[j] = 1; file.push(j);
  }
  return file;
}
const reliees = m => relies(m).length;
/** L'Appel qui recoud : sur la cellule du joueur détachée la plus proche d'une cellule reliée ; null, rien n'est détaché. */
function couture(m) {
  const L = relies(m), vu = new Set(L); let mieux = -1, d = Infinity;
  for (let i = 0; i < m.N; i++) if (m.proprio[i] === 1 && !vu.has(i)) for (const j of L) { const e = Math.hypot(i % m.L - j % m.L, Math.floor(i / m.L) - Math.floor(j / m.L)); if (e < d) { d = e; mieux = i; } }
  if (mieux < 0) return null;
  const O = m.organismes[1], libre = O.etat.jetons.some(j => j.etat === 0), c = { x: mieux % m.L, y: Math.floor(mieux / m.L) };
  return libre ? { type: 'appeler', ...c, typeAppel: 'etendue' } : O.etat.intentions.length > 0 ? { type: 'remplacer', epingle: O.etat.intentions[0].n, ...c } : null;
}
/** L'ordre d'une parade contre l'annonce `a` ({ genre, x, y, x1, y1 }) sur le monde `m`, ou null si elle n'a pas de sens. */
export function ordreDeParade(m, nom, a) {
  if (nom === 'rien' || nom === 'sans' || nom === 'recoudre') return null;
  const mx = a.genre === 'coupe' ? (a.x + a.x1) / 2 : a.x, my = a.genre === 'coupe' ? (a.y + a.y1) / 2 : a.y;
  const appel = { type: 'appeler', x: Math.round(mx), y: Math.round(my), typeAppel: 'etendue' };
  if (nom === 'tenir') return { ...appel, ordre: 'tenir' };
  if (nom === 'grossir') return appel;
  if (nom === 'rappeler') { const I = m.organismes[1].etat.intentions; return I.length > 0 ? { ...appel, remplacer: I[0].n } : null; }
  if (nom === 'retracter') {
    const s = structureSous(m, m.organismes[1], mx, my, 3);
    return s ? { type: 'rendre', structure: s.numero } : null;
  }
  const i = proche(m, 2, mx, my); if (i < 0) return null;
  const x = i % m.L, y = (i - i % m.L) / m.L;
  if (nom === 'mordre') return { type: 'mordre', cible: 2, x, y };
  const dx = x - mx, dy = y - my, n = Math.hypot(dx, dy) || 1, ux = -dy / n, uy = dx / n;   // en travers du chemin de la cible à elle
  return { type: 'couper', cible: 2, x0: x - 2 * ux, y0: y - 2 * uy, x1: x + 2 * ux, y1: y + 2 * uy };
}

/** Une partie à la graine `graine` ; `{ graine, joueur, annonces: [{ tic, genre, essais: { rien: { sort, reste }, … } }] }`. */
export function mesurerParades(graine, { joueur = 'ecran', parades = PARADES, duree = null, max = Infinity } = {}) {
  const attente = [], annonces = []; let J = null;
  const suivre = P => {
    const m = mondeDe(P);
    for (const e of evenements(P)) {
      if (e.type !== 'telegraphe' || e.org !== 2 || GENRES[e.genre] === undefined) continue;
      const l = m.organismes[2].etatJ2.telegraphes.find(t => t.genre === e.genre && t.tEffet === e.tEffet);
      attente.push({ tic: e.tic, tEffet: e.tEffet, genre: GENRES[e.genre], x: e.x, y: e.y, x1: l ? l.x1 : -1, y1: l ? l.y1 : -1 });
    }
    while (attente.length > 0 && attente[0].tic + REACTION <= m.tic) {
      const a = attente.shift(); if (annonces.length >= max) continue;
      J ??= creerJumelle(P);
      const essais = {};
      for (const nom of parades) {
        copierDans(J, P);
        const q = J.monde; let c = ordreDeParade(q, nom, a); const r = { sort: 'faite', reste: 0 };
        if (nom === 'sans') for (const l of q.organismes[2].etatJ2.telegraphes) if (l.tEffet === a.tEffet) l.genre = 0;
        if (!['rien', 'sans', 'recoudre'].includes(nom) && c === null) { essais[nom] = null; continue; }
        if (c !== null) soumettre(q, { ...c, org: 1 });
        while (q.tic < a.tEffet + SUITE) {
          if (nom === 'recoudre' && q.tic === a.tEffet + REACTION) { c = couture(q); r.pose = c === null ? null : [c.x, c.y]; if (c !== null) soumettre(q, { ...c, org: 1 }); }
          avancer(q);
          for (const e of q.evenements) if (e.tic === a.tEffet && e.org === 1 && e.attaquant === 2 && (e.type === 'entaille' || e.type === 'coupe')) {
            r.entailles = (r.entailles ?? 0) + (e.type === 'entaille' ? 1 : 0); if (e.type === 'coupe') r.coupees = e.cellules;
          } else if (e.type === 'refus') {
            if (e.org === 1 && c !== null && e.commande === c.type) r.refus = e.raison;
            if (e.org === 2 && e.tic === a.tEffet && e.commande === COMMANDES[a.genre]) r.sort = e.raison;
          }
          q.evenements.length = 0;
          if (q.tic > a.tEffet && q.tic % 5 === 0) r.creux = Math.min(r.creux ?? Infinity, reliees(q));
        }
        r.reste = reliees(q); r.corps = q.organismes[1].n; essais[nom] = r;
      }
      annonces.push({ tic: a.tic, genre: a.genre, cible: [a.x, a.y], essais });
    }
  };
  partieEcranJ2('contact', graine, { duree, suivre, decider: joueur === 'inerte' ? (o, sortie) => { sortie.length = 0; return 0; } : null });
  return { graine, joueur, annonces };
}

/** Par genre et par parade : essais, refusés au joueur, annonces tombées, cellules reliées de plus que le témoin, au bout et au plus bas (médianes). */
export function resumer(lignes) {
  const R = {};
  for (const l of lignes) for (const a of l.annonces) for (const [nom, e] of Object.entries(a.essais)) {
    if (e === null) continue;
    const r = ((R[a.genre] ??= {})[nom] ??= { essais: 0, refuses: 0, tombees: 0, raisons: {}, gains: [], creux: [] });
    r.essais++; if (e.refus !== undefined) r.refuses++;
    if (e.sort !== 'faite') { r.tombees++; r.raisons[e.sort] = (r.raisons[e.sort] ?? 0) + 1; }
    r.gains.push(e.reste - a.essais.rien.reste); r.creux.push(e.creux - a.essais.rien.creux);
  }
  for (const g of Object.values(R)) for (const r of Object.values(g)) for (const [l, un] of [['gains', 'gain'], ['creux', 'gainAuCreux']]) { r[l].sort((a, b) => a - b); r[un] = r[l][r[l].length >> 1]; delete r[l]; }
  return R;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), opt = (nom, def) => { const k = args.indexOf(nom); return k >= 0 ? args[k + 1] : def; };
  const [a, b] = opt('--graines', '1-20').split('-').map(Number), lignes = [];
  for (const joueur of opt('--joueurs', 'ecran,inerte').split(',')) for (let g = a; g <= (b ?? a); g++) {
    const l = mesurerParades(g, { joueur, parades: opt('--parades', PARADES.join(',')).split(',') }); lignes.push(l);
    if (args.includes('--json')) console.log(JSON.stringify(l));
  }
  console.log(JSON.stringify({ resume: true, ...resumer(lignes) }));
}
