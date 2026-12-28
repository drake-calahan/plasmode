// Sonde T2b-1b, point 4 (décisions 190 et 191 c du cahier du J3 ; docs/v2/s1/lot-t2b-1b.md) : à la croix « Rompu ici », que donne l'Appel, que donne la couture ?
//   node tools/sondes/couture-t2b1b.mjs --lieu detour --graines 1-20 [--attente 30] [--duree 600] [--json]
// Le Scripté joue le lieu. À la première croix d'une rupture de son corps que l'écran montre (src/interface/ressenti.js), et `attente` tics plus tard (le temps
// qu'un joueur la voie), la partie se copie en trois : `rien`, l'Appel posé sur la croix (ce que le toucher faisait), et la couture (src/interface/couture.js).
// Plus aucun autre ordre pendant `duree` tics. `joint` : le tic, depuis l'ordre, où les deux bras se rejoignent par le corps en moins de PAS_JOINT pas (null : jamais) ; `usee` : celui où
// une épingle s'est usée, l'ordre abandonné ;
// `relie`, `biomasse` : les cellules reliées au cœur et la matière à la fin. Une croix sans Appel libre, sans deux bras ou que Relier refuse est comptée et non jouée.
import { readFileSync } from 'node:fs';
import { restaurerPartie, instantanePartie, avancerPartie, evenements, soumettreJoueur, mondeDe, prendreTrame, rendreTrame } from '../../src/jeu/partie.js';
import { creerLecteur, JE_LIBRES } from '../../src/interface/lecteur-trame.js';
import { creerRessenti } from '../../src/interface/ressenti.js';
import { corpsRelie } from '../../src/interface/route.js';
import { couture } from '../../src/interface/couture.js';
import { jouerScripte, lireLieu } from '../automates/scriptes.mjs';

const PAS_JOINT = 24;
// (une cellule du bras peut mourir pendant la mesure : la plus proche à 2 cellules au plus la remplace)
const joints = (M, a, b) => {
  const { L, proprio } = M, pres = ([x, y]) => { let m = -1, dm = 9; for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) { const i = (y + v) * L + x + u, d = u * u + v * v; if (proprio[i] === 1 && d < dm) { dm = d; m = i; } } return m; };
  const i0 = pres(a), but = pres(b), vus = new Map([[i0, 0]]), file = [i0];
  if (i0 < 0 || but < 0) return false;
  for (const i of file) { if (i === but) return true; const d = vus.get(i); if (d < PAS_JOINT) for (const w of [-1, 1, -L, L, -L - 1, -L + 1, L - 1, L + 1]) if (proprio[i + w] === 1 && !vus.has(i + w)) { vus.set(i + w, d + 1); file.push(i + w); } }
  return false;
};
const vueDe = (P, lecteur) => { const t = prendreTrame(P), v = lecteur.lire(t.buffer); return { v, rendre: () => rendreTrame(P, t.buffer) }; };

/** La première croix de la partie (voir l'en-tête), jouée des trois façons : une ligne. */
export function jouerCroix({ lieu, graine, attente = 30, duree = 600 }) {
  const source = lireLieu(lieu), r = creerRessenti(), lecteur = creerLecteur(); let croix = null, ligne = null;
  jouerScripte(lieu, { graine, duree: source.fin + 10, suivre(P, ev, t) {
    if (ligne !== null || (t % 5 !== 0 && ev.length === 0)) return;
    const { v, rendre } = vueDe(P, lecteur); r.trame(v);
    if (croix === null) { const k = r.modele.ruptures.find(q => q.soi === true); if (k) croix = { x: k.x, y: k.y, vue: v.tic }; }
    if (croix !== null && v.tic >= croix.vue + attente) {
      const c = couture(v, croix.x, croix.y);
      ligne = { lieu, graine, tic: v.tic, croix: [croix.x, croix.y], cause: c === null ? 'un bras' : c.refus === null ? null : c.refus.cause, libres: v.jetons[JE_LIBRES], cellules: c === null ? 0 : c.cellules };
      if (c !== null && c.refus === null && ligne.libres > 0) {
        const etat = instantanePartie(P);
        for (const [nom, commande] of [['rien', null], ['appel', { type: 'appeler', x: croix.x, y: croix.y, typeAppel: 'etendue' }], ['couture', { type: 'appeler', ordre: 'relier', x: c.a[0], y: c.a[1], x2: c.b[0], y2: c.b[1] }]]) {
          const Q = restaurerPartie(source, structuredClone(etat)), M = mondeDe(Q); let joint = joints(M, c.a, c.b) ? 0 : null, refus = 0, usee = null;
          if (commande !== null) soumettreJoueur(Q, commande);
          for (let n = 1; n <= duree; n++) { if (avancerPartie(Q, 1) === 0) break; for (const e of evenements(Q)) { if (e.type === 'refus' && e.org === 1) refus++; if (e.type === 'epingleUsee' && e.org === 1 && usee === null) usee = n; } if (joint === null && joints(M, c.a, c.b)) joint = n; }
          const w = vueDe(Q, creerLecteur()), org = M.organismes[1]; let m = 0; for (let a = 0; a < org.n; a++) m += M.m[org.liste[a]];
          ligne[nom] = { joint, usee, refus, relie: corpsRelie(w.v).length, biomasse: +m.toFixed(1) }; w.rendre();
        }
      }
    }
    rendre();
  } });
  return ligne ?? { lieu, graine, tic: null };
}

const args = process.argv.slice(2), lire = (n, d) => { const k = args.indexOf(n); return k < 0 ? d : args[k + 1]; };
if (process.argv[1] && process.argv[1].endsWith('couture-t2b1b.mjs')) {
  if (args[0] === '--agreger') {
    const L = args.slice(1).flatMap(f => readFileSync(f, 'utf8').split('\n').filter(x => x.trim()).map(x => JSON.parse(x)));
    for (const lieu of [...new Set(L.map(l => l.lieu))]) {
      const T = L.filter(l => l.lieu === lieu), J = T.filter(l => l.rien !== undefined), med = v => { const s = v.filter(x => x !== null).sort((a, b) => a - b); return s.length ? s[s.length >> 1] : null; };
      console.log(JSON.stringify({ lieu, parties: T.length, croix: T.filter(l => l.tic !== null).length, jouees: J.length, unBras: T.filter(l => l.cause === 'un bras').length, refusees: T.filter(l => Number.isInteger(l.cause)).map(l => l.cause), sansAppel: T.filter(l => l.cause === null && l.libres === 0).length,
        ...Object.fromEntries(['rien', 'appel', 'couture'].map(n => [n, { joints: J.filter(l => l[n].joint !== null).length, median: med(J.map(l => l[n].joint)), refus: J.reduce((s, l) => s + l[n].refus, 0), relie: med(J.map(l => l[n].relie)), biomasse: med(J.map(l => l[n].biomasse)) }])) }));
    }
  } else {
    const [a, b] = lire('--graines', '1-20').split('-').map(Number);
    for (let g = a; g <= (b ?? a); g++) console.log(JSON.stringify(jouerCroix({ lieu: lire('--lieu', 'detour'), graine: g, attente: +lire('--attente', 30), duree: +lire('--duree', 600) })));
  }
}
