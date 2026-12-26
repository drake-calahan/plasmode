// Sonde de la tâche S1-2a3 (décision 164 g du J3 ; rapport docs/v2/s1/lot-s1-2a3.md ; sa fumée : tests/sondes-s1.test.mjs) : à Premier contact, le
// cœur affamé du joueur fait-il au moins autant de pas avec un ordre que sans ? C'est la scène de la contre-épreuve de S1-2a2
// (docs/v2/s1/contre-s1-2a2.md) : trois Appels au tic 1, vers (48, 61), (70, 75) et (64, 42) ; au premier tic ≥ 321 où son cœur a faim depuis 3 pouls,
// un ordre vers la cellule de son corps, 4 à 6 colonnes à l'est, la plus proche de sa ligne ; la partie se joue 3 000 tics. Avant la décision, l'ordre
// arrêtait la marche de faim et demandait 2 S qu'il n'avait pas : de 7, 15, 3, 2 et 3 pas aux graines 1 à 5, contre 9, 15, 18, 14 et 19 sans ordre.
//
//   nice -n 19 node tools/sondes/coeur-affame-s1.mjs [--graines 1-5] [--duree 3000] [--sortie f.jsonl]
//
// Une ligne par partie : ordre (null, ou le tic, la cible, la faim et le trésor quand il est donné), pas (tous), commande (ceux de l'ordre), faim
// (ceux de sa marche), autre (un refuge, un morceau : corps coupé), arrive (le tic où il atteint sa cible, ou null), mort, tresor et cellules à la fin. Résumé : une ligne par graine (sans,
// avec, tient : au moins autant), puis tient pour toutes.
import { appendFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { avancerPartie, creerPartie, evenements, mondeDe, soumettreJoueur } from '../../src/jeu/partie.js';
import { lireLieu } from '../automates/scriptes.mjs';

/** Les Appels du tic 1, et le premier tic de l'ordre. */
export const APPELS = Object.freeze([[48, 61], [70, 75], [64, 42]]), DES = 321;

// la cellule de son corps 4 à 6 colonnes à l'est du cœur, la plus proche de sa ligne (la première à égalité), ou −1
function aLEst(M, org, H) {
  const L = M.L, ligne = i => Math.abs(Math.floor(i / L) - Math.floor(H.cellule / L));
  let m = -1;
  for (let a = 0; a < org.n; a++) { const i = org.liste[a], d = i % L - H.cellule % L; if (d >= 4 && d <= 6 && (m < 0 || ligne(i) < ligne(m))) m = i; }
  return m;
}

/** Une partie de la scène, avec ou sans l'ordre. */
export function mesurerAffame(graine, { ordonner = false, duree = 3000 } = {}) {
  const P = creerPartie(lireLieu('contact'), { graine }), M = mondeDe(P), org = M.organismes[1], L = M.L, H = org.etat.coeurs[0];
  for (const [x, y] of APPELS) soumettreJoueur(P, { type: 'appeler', x, y, typeAppel: 'etendue' });
  const r = { graine, ordonner, ordre: null, pas: 0, commande: 0, faim: 0, autre: 0, arrive: null, mort: null };
  let cible = -1;
  for (let t = 0; t < duree && r.mort === null; t++) {
    if (ordonner && r.ordre === null && M.tic >= DES && H.faim >= 3) {
      cible = aLEst(M, org, H);
      if (cible >= 0) { const x = cible % L, y = Math.floor(cible / L); r.ordre = { tic: M.tic, x, y, faim: H.faim, tresor: +H.tresor[0].toFixed(2) }; soumettreJoueur(P, { type: 'deplacerCoeur', coeur: 0, x, y }); }
    }
    if (avancerPartie(P, 1) === 0) break;
    for (const e of evenements(P)) if (e.type === 'coeurDeplace' && e.org === 1) { r.pas++; r[e.cause === 'commande' || e.cause === 'faim' ? e.cause : 'autre']++; if (e.vers === cible) r.arrive ??= M.tic; }
    if (org.etat.coeurs.length === 0) r.mort = M.tic;
  }
  return { ...r, tresor: +(org.etat.coeurs[0]?.tresor[0] ?? 0).toFixed(2), cellules: org.n };
}

function principal(args) {
  const val = (n, d = null) => { const k = args.indexOf(n); return k >= 0 ? args[k + 1] : d; }, [a, b] = val('--graines', '1-5').split('-').map(Number), duree = Number(val('--duree', '3000')), sortie = val('--sortie');
  if (!(Number.isInteger(a) && Number.isInteger(b) && a >= 1 && b >= a) || !(Number.isInteger(duree) && duree > 0)) throw new RangeError('coeur-affame-s1 : --graines a-b, --duree n');
  const dire = l => { if (sortie !== null) appendFileSync(sortie, JSON.stringify(l) + '\n'); console.log(JSON.stringify(l)); }, bilan = [];
  for (let g = a; g <= b; g++) { const [s, o] = [false, true].map(ordonner => { const l = mesurerAffame(g, { ordonner, duree }); dire(l); return l; }); bilan.push({ resume: true, graine: g, sans: s.pas, avec: o.pas, tient: o.ordre !== null && o.pas >= s.pas }); }
  for (const l of bilan) dire(l);
  dire({ resume: true, graines: bilan.length, tiennent: bilan.filter(l => l.tient).length, tient: bilan.every(l => l.tient) });
  return 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  try { process.exitCode = principal(process.argv.slice(2)); } catch (e) { if (!(e instanceof RangeError)) throw e; console.error(e.message); process.exitCode = 2; }
}
