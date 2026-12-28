// Sonde du lot S1-1c (docs/v2/s1/SPEC.md, § 2.15 et § 6.2 ; décision 151 i ; sa fumée : tests/sondes-s1.test.mjs) : les
// Poussées du joueur que `tresorMinJoueur` refuse. « Une Poussée du joueur entre 1 et 5 S dans un journal rejoué sous les
// données S1 est comptée et nommée au rapport » : une Poussée sous le seuil part d'un trésor S du cœur plus petit que lui, lu juste
// avant le tic de l'ordre. (Refondu, lot T2b-1a, décision 182 a : la quantité de l'événement `poussee` est le prix du chemin, 0,75 S
// par cellule. Forme d'avant : cette quantité, qui était alors le trésor au départ, jusqu'à 40 S)
//   --journaux : les journaux gelés (tests/donnees/j1-01-g1.json, j2-<lieu>-g<n>.json, j2-campagne-g<n>.json), rejoués
//     sous les données de leur temps (sansS1) : poussees, sousSeuil (tic et quantité de chacune) ;
//   --scriptes : le Scripté de chaque lieu de l'acte I, graines a à b, sous les données livrées : poussees, refusees (17),
//     minimum (le plus petit trésor d'où l'une est partie).
//   nice -n 19 node tools/sondes/poussees-s1c.mjs --journaux [--fichier f] | --scriptes [--lieux a,b] [--graines a-b] ; [--seuil n]
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { creerPartie, avancerPartie, evenements, mondeDe } from '../../src/jeu/partie.js';
import { jouerScripte, lireLieu } from '../automates/scriptes.mjs';
import { sansS1 } from '../moteurs/lieux-s1.js';

const DONNEES = new URL('../../tests/donnees/', import.meta.url), LIEUX = ['eveil', 'detour', 'contact', 'lampe'];
const FICHIERS = readdirSync(DONNEES).filter(f => /^j[12]-.*-g\d.*\.json$/.test(f)).sort();

/** Le trésor S de chaque cœur du joueur, arrondi au millième. */
const tresors = P => mondeDe(P).organismes[1].etat.coeurs.map(H => Math.round(H.tresor[0] * 1000) / 1000);

/** Rejoue un bloc { lieu, graine, duree, journal, porte } sous les données d'avant S1 ; ses Poussées du joueur. */
export function pousseesDuBloc(b, seuil) {
  const P = creerPartie(sansS1(lireLieu(b.lieu)), { graine: b.graine, porte: b.porte ?? undefined, journal: b.journal }), vues = [];
  for (let t = 0, avant = tresors(P); t < b.duree && avancerPartie(P, 1) !== 0; t++, avant = tresors(P)) for (const e of evenements(P)) if (e.type === 'poussee' && e.org === 1) vues.push([e.tic, avant[e.coeur]]);
  return { poussees: vues.length, sousSeuil: vues.filter(v => v[1] < seuil) };
}

/** Les blocs d'un fichier : une campagne en a un par lieu ; le journal du J1 n'a ni lieu ni porte. */
export function blocsDe(d) {
  if (Array.isArray(d.lieux)) return d.lieux;
  return [{ lieu: d.lieu ?? 'eveil', graine: d.graine, duree: d.duree ?? 7200, journal: d.journal, porte: d.porte }];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const A = process.argv.slice(2), o = { mode: null, a: 1, b: 10, seuil: 5, lieux: LIEUX, fichier: null };
  for (let i = 0; i < A.length; i++) {
    const g = /^(\d+)-(\d+)$/.exec(A[i + 1] ?? '');
    if (A[i] === '--journaux' || A[i] === '--scriptes') o.mode = A[i];
    else if (A[i] === '--graines' && g !== null && +g[1] >= 1 && +g[2] >= +g[1]) { o.a = +g[1]; o.b = +g[2]; i++; }
    else if (A[i] === '--lieux' && (A[i + 1] ?? '').split(',').every(l => LIEUX.includes(l))) o.lieux = A[++i].split(',');
    else if (A[i] === '--fichier' && FICHIERS.includes(A[i + 1])) o.fichier = A[++i];
    else if (A[i] === '--seuil' && /^[1-9]\d*$/.test(A[i + 1] ?? '')) o.seuil = +A[++i];
    else o.mode = 'refus';
  }
  if (o.mode === null || o.mode === 'refus') { console.error('usage : poussees-s1c.mjs --journaux [--fichier f] | --scriptes [--lieux a,b] [--graines a-b] ; [--seuil n]'); process.exit(2); }
  if (o.mode === '--journaux') {
    for (const f of o.fichier === null ? FICHIERS : [o.fichier]) {
      for (const b of blocsDe(JSON.parse(readFileSync(new URL(f, DONNEES), 'utf8')))) console.log(JSON.stringify({ fichier: f, lieu: b.lieu, graine: b.graine, ...pousseesDuBloc(b, o.seuil) }));
    }
  } else {
    for (const lieu of o.lieux) for (let graine = o.a; graine <= o.b; graine++) {
      let poussees = 0, refusees = 0, minimum = null, avant = null;
      jouerScripte(lieu, { graine, suivre: (P, ev) => { for (const e of ev) {
        if (e.type === 'poussee' && e.org === 1) { poussees++; minimum = minimum === null ? avant[e.coeur] : Math.min(minimum, avant[e.coeur]); }
        if (e.type === 'refus' && e.commande === 'pousser' && e.org === 1 && e.code === 17) refusees++;
      } avant = tresors(P); } });
      console.log(JSON.stringify({ lieu, graine, poussees, refusees, minimum }));
    }
  }
}
