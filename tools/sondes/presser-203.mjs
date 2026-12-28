// Sonde de la décision 203 (d) du J3 (cahier § 0.85 ; 203-3, presser son cœur) : ce que la règle demande pour qu'un pas compte, lu dans le monde à chaque pas de
// contact (une fois par seconde), et ce qui fait retomber le compte. Le cœur d'Azur est pressé quand, sur une des cellules qui le touchent, la force de tes
// cellules collées à elle dépasse sa tenue (traiter.js, evaluerMercis). Rien du code de l'écran.
//   pas : par seconde où une cellule à toi touche une de ces cellules : { t, n: combien la touchent (la plus près de céder), f: ta force, r: sa tenue (sa force comprise),
//         presse, compte, mord: une Morsure à toi tient, dia: sa tenue est de moitié (le cœur se relâche) }
//   chutes : le compte retombe avant six : { t, compte, n, n1, f, f1, r, r1, coupe: tics depuis une coupe d'Azur sur toi, bouge: son cœur a changé de place, perdues: tes cellules
//         autour de lui, de la seconde d'avant, qui ne sont plus là, dont `tranchees` par une coupe }
//   node tools/sondes/presser-203.mjs [--graines 1-40] [--plans vivres,trancher,assaut,attendre3]
import { pathToFileURL } from 'node:url';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { evenements, mondeDe } from '../../src/jeu/partie.js';
import { joueurDePlan } from './plans-contact.mjs';

const JOUEUR = 1, AZUR = 2, VOISINES = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [-1, -1], [1, -1]];
/** Les cellules d'Azur qui touchent son cœur `c`, et la cellule du cœur elle-même (décision 210-2 ; forme d'avant : les huit autour seulement), celles du joueur collées à chacune, la force et la tenue du pas : lu dans l'état d'avant le pas (`P`). */
export function autourDuCoeur(m, P, c) {
  const L = m.L, ouvert = (i, dx, dy) => m.mur[i + dx] === 0 && m.mur[i + dy * L] === 0, T = m.travail, l = [];
  for (const [dx, dy] of [...VOISINES, [0, 0]]) {
    const j = c + dx + dy * L; if (P[j] !== AZUR || !ouvert(c, dx, dy)) continue;
    let n = 0, f = 0; for (const [u, w] of VOISINES) { const i = j + u + w * L; if (P[i] !== JOUEUR || !ouvert(j, u, w)) continue; n++; if (T.cF[i] > 0) f += T.cF[i] / T.cK[i]; }
    l.push({ j, n, f, r: T.contactTenue[j] + T.cF[j] });
  }
  return l;
}

/** Du cœur c à la cellule j d'Azur qui le touche : elle est encore à elle, et aucun coin de la diagonale n'est à un autre qu'elle ; `P` : les cellules d'avant le pas, celles que la règle lit. */
export function passage(m, c, j, P = m.proprio) {
  const L = m.L, dx = (j % L) - (c % L), dy = ((j - j % L) - (c - c % L)) / L, libre = i => m.mur[i] === 0 && (P[i] === 0 || P[i] === AZUR);
  return P[j] === AZUR && (dx === 0 || dy === 0 || (libre(c + dx) && libre(c + dy * L)));
}

export function mesurerPresser(plan, graine) {
  const pas = [], chutes = []; let pose = false, coupe = -9999, avant = null, c0 = -1, cle = null;
  const p = partieEcranJ2('contact', graine, { decider: joueurDePlan(plan), suivre: P => {
    const m = mondeDe(P);
    for (const e of evenements(P)) if (e.type === 'coupe' && e.org === JOUEUR && e.attaquant === AZUR) coupe = m.tic - 1;
    if (pose) return; pose = true;
    const E = m.etapes.find(e => e.nom === 'contacts'), contacts = E.fonction;
    E.fonction = m => {
      const Q = m.proprio.slice(), az = m.organismes[AZUR]; contacts(m);
      if (m.tic % 10 !== 1 || az === undefined || az.etat.coeurs.length === 0) return;
      const H = az.etat.coeurs[0]; if (H.cellule < 0 || H.provisoire === 1) return;
      const l = m.etatJ2.mercis.find(x => x.org === AZUR && x.attaquant === JOUEUR && x.coeur === 0), compte = l?.compte ?? 0, fini = (l?.fin ?? -1) >= 0;
      const A = autourDuCoeur(m, Q, H.cellule), mieux = A.filter(a => a.n > 0).sort((a, b) => (b.f - b.r) - (a.f - a.r))[0] ?? null, presse = mieux !== null && mieux.f > mieux.r;
      const mord = m.organismes[JOUEUR].etat.intentions.some(e => e.type === 4), per = m.organismes[AZUR].P.periodePouls | 0;
      const ici = new Set(); for (const a of A) for (const [u, w] of VOISINES) { const i = a.j + u + w * m.L; if (Q[i] === JOUEUR) ici.add(i); }
      const x = { t: m.tic, n: mieux?.n ?? 0, f: +(100 * (mieux?.f ?? 0)).toFixed(2), r: +(100 * (mieux?.r ?? 0)).toFixed(2), presse, compte, mord, phase: (m.tic - H.phase) % per, xy: mieux ? [mieux.j % m.L, (mieux.j / m.L) | 0] : null };
      if (mieux !== null || compte > 0) pas.push(x);
      if (avant !== null && avant.compte > 0 && !avant.fini && compte === 0) { const perdues = [...avant.ici].filter(i => Q[i] !== JOUEUR);
        chutes.push({ t: m.tic, compte: avant.compte, siege: !avant.presse, n: avant.n, n1: x.n, f: avant.f, f1: x.f, r: avant.r, r1: x.r, coupe: m.tic - coupe, bouge: H.cellule !== c0, perdues: perdues.length, ph: [avant.phase, x.phase] }); }
      avant = { ...x, ici, fini }; c0 = H.cellule;
    };
  } });
  return { plan, graine, issue: p.issue, pas, chutes };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const lire = (nom, defaut) => { const i = process.argv.indexOf(`--${nom}`); return i < 0 ? defaut : process.argv[i + 1]; };
  const [a, b = a] = lire('graines', '1-40').split('-').map(Number);
  for (const plan of lire('plans', 'vivres,trancher,assaut,attendre3').split(',')) for (let g = a; g <= b; g++) console.log(JSON.stringify(mesurerPresser(plan, g)));
}
