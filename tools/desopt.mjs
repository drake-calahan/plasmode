// PLASMODE v2 — désoptimisations du tic (consigne 10 c) : aucune fonction du tic ne doit être désoptimisée après le
// 1 000e tic (une version optimisée qui rencontre un cas jamais vu repasse par l'interpréteur : tic lent, allocations).
//
//   node tools/desopt.mjs [--scene partie|explo|gelose|reseau|deux-organismes|deux-nutriments|disque|eveil|contact|duelMiroir] [--graine 1] [--rayon 35]
//                         [--tics 6000] [--apres 1000] [--appel 3000] [--relier 3000] [--structures]
//   node tools/desopt.mjs --lieu detour|contact|lampe [--graine 1] [--tics 7200]   (J2-43 b sur les lieux : le lieu joué par
//                         son Scripté, structures et trame comprises ; au-delà de l'issue, la pioche fermée par la carte 0)
//
// partie : partie de référence avec son joueur scripté ; explo : la même sans joueur (le corps ne fait qu'explorer) ;
// gelose, reseau : scènes de tools/perf.mjs (disque de rayon R) ; deux-organismes, deux-nutriments : les scènes de
// scenes.js, avec leurs joueurs scriptés à intentions (commandes appeler et rappeler). --appel t (partie, explo) : au tic t,
// l'organisme appelle le gisement le plus loin de son cœur (la première commande de l'exploration, qui n'en a aucune).
// --relier t (partie, explo ; tâche S1-2a2 du sprint S1) : au tic t, l'organisme relie deux de ses bras (158 d), la première paire de cellules de son
// corps que la règle accepte, tirées d'une suite fixe ; ce tic-là porte aussi les désoptimisations de cette recherche.
// disque (J1-13a) : la scène disque de partie.js, 2 000 cellules à K = 1, menée par avancerPartie (structures et trame
// comprises, la trame prise puis rendue à chaque tic) ; eveil : le lieu Éveil joué par le scripté d'Éveil (comme l'arène,
// événements lus à chaque tic), la trame prise puis rendue à chaque tic ; contact, duelMiroir (cahier du jalon 2, J2-43 b) :
// les scènes du J2 de partie.js, menées de même (la trame prise puis rendue, aucune commande du joueur).
// --structures : avec la passe des structures (par défaut le corps seul, comme les consignes du corps).
// L'outil se relance avec `node --trace-deopt`, marque les tics sur sa sortie et rend chaque désoptimisation survenue
// après le tic `apres` : tic, fonction, raison.

import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { avancer, soumettre } from '../src/logique/monde.js';
import { sceneReference, creerJoueurPrototype, sceneDeuxOrganismes, sceneDeuxNutriments } from '../src/logique/scenes.js';
import { sceneGelose } from './perf.mjs';
import { celluleCoeur } from '../src/logique/coeur.js';
import { jugerRelier } from '../src/logique/relier.js';
import { creerPartie, avancerPartie, prendreTrame, rendreTrame, evenements, etatPartie, choisirCarte } from '../src/jeu/partie.js';
import { creerScripteLieu, lireLieu as lireLieuJ2 } from './automates/scriptes.mjs';
import { creerAutomate } from './automates/automates.mjs';
import { lireLieu } from './arene.mjs';

const CHEMIN = fileURLToPath(import.meta.url);

/** Lance la scène dans un processus `node --trace-deopt` et rend les désoptimisations survenues après le tic `apres`. */
export function desoptimisations({ scene = 'partie', lieu = null, graine = 1, rayon = 35, tics = 6000, apres = 1000, appel = -1, relier = -1, structures = false } = {}) {
  const r = spawnSync(process.execPath, ['--trace-deopt', CHEMIN, '--enfant', lieu !== null ? `lieu:${lieu}` : scene, String(graine), String(rayon), String(tics), String(appel), structures ? '1' : '0', String(relier)],
    { encoding: 'utf8', maxBuffer: 1 << 28 });
  if (r.status !== 0) throw new Error(`desopt : le processus enfant a échoué (${r.status}) ${r.stderr}`);
  const liste = []; let tic = 0;
  for (const ligne of r.stdout.split('\n')) {
    const m = ligne.match(/^@@ tic (\d+)/);
    if (m) { tic = Number(m[1]); continue; }
    if (ligne.startsWith('@@ Relier')) { liste.relier = ligne.slice(3); continue; }
    if (!ligne.startsWith('[bailout') || tic < apres) continue;
    const f = ligne.match(/<JSFunction ([^ >]*)/), raison = ligne.match(/reason: ([^)]*)\)/);
    liste.push({ tic, fonction: f ? f[1] : '?', raison: raison ? raison[1] : '?' });
  }
  return liste;
}

/** Au tic t, la commande « relier » entre deux cellules du corps que la règle accepte ; dit sa pose et, plus tard, sa jonction. */
function suivreRelier(monde, org, t) {
  let pose = null, vus = 0;
  return () => {
    if (monde.tic < t || pose === 'dite') return;
    if (pose === null) {
      const L = monde.L; let g = 12345;
      const tirer = () => { g = (Math.imul(g, 1103515245) + 12345) & 0x7fffffff; return org.liste[g % org.n]; };
      for (let k = 0; k < 4000 && pose === null; k++) {
        const a = tirer(), b = tirer(), c = { x: a % L, y: Math.floor(a / L), x2: b % L, y2: Math.floor(b / L) };
        const v = a === b ? null : jugerRelier(monde, org, c.x, c.y, c.x2, c.y2);
        if (v !== null && v.cause === 0 && v.n >= 4) { pose = { n: v.n }; vus = monde.evenements.length; soumettre(monde, { type: 'appeler', org: org.id, ordre: 'relier', ...c }); }
      }
      if (pose === null) throw new Error(`desopt : aucun Relier possible au tic ${t}`);
      return;
    }
    for (; vus < monde.evenements.length; vus++) if (monde.evenements[vus].type === 'relie') { process.stdout.write(`@@ Relier posé au tic ${t}, ${pose.n} cellules, joint au tic ${monde.tic}\n`); pose = 'dite'; return; }
  };
}

function enfant(scene, graine, rayon, tics, appel, structures, relier) {
  let monde, j = { tic() {} };
  const regles = structures ? {} : { structures: false };
  if (scene.startsWith('lieu:')) {
    // --lieu (J2-43 b sur les lieux, lot L) : le lieu joué par son Scripté, qui prend et rend lui-même la trame ; au-delà
    // de l'issue (auDela), la pioche de fin de lieu fermée par la carte 0, comme l'arène des batteries
    const nom = scene.slice(5), P = creerPartie(lireLieuJ2(nom), { graine }), A = creerScripteLieu(nom);
    A.avant(P);
    for (let t = 0; t < tics; t++) {
      if (t % 100 === 0) process.stdout.write(`@@ tic ${t}\n`);
      avancerPartie(P, 1, { auDela: true });
      A.apres(P);
      if (etatPartie(P).pioche) choisirCarte(P, { carte: 0 });
    }
    return;
  }
  if (scene === 'partie' || scene === 'explo') {
    const s = sceneReference({ graine, regles });
    monde = s.monde;
    if (scene === 'partie') j = creerJoueurPrototype(s.monde, s.org);
    const appeler = j, relie = relier < 0 ? null : suivreRelier(s.monde, s.org, relier);
    j = { tic() {
      appeler.tic();
      if (relie !== null) relie();
      if (monde.tic !== appel) return;
      const c = celluleCoeur(s.org), L = monde.L;
      const loin = g => { const dx = g.x - c % L, dy = g.y - ((c / L) | 0); return dx * dx + dy * dy; };
      const g = monde.etat.gisements.slice(1).sort((a, b) => loin(b) - loin(a))[0];
      soumettre(monde, { type: 'appeler', org: s.org.id, x: g.x, y: g.y });
    } };
  } else if (scene === 'deux-organismes' || scene === 'deux-nutriments') {
    const s = (scene === 'deux-organismes' ? sceneDeuxOrganismes : sceneDeuxNutriments)({ graine, regles });
    monde = s.monde;
    j = { tic() { for (const joueur of s.joueurs) joueur.tic(); } };
  } else if (scene === 'disque' || scene === 'eveil' || scene === 'contact' || scene === 'duelMiroir') {
    const P = creerPartie(scene === 'disque' ? { scene: 'disque', cellules: 2000, K: 1 } : scene === 'eveil' ? lireLieu('eveil') : { scene }, { graine });
    const A = scene === 'eveil' ? creerAutomate('eveil') : null;
    if (A !== null) A.avant(P);
    for (let t = 0; t < tics; t++) {
      if (t % 100 === 0) process.stdout.write(`@@ tic ${t}\n`);
      avancerPartie(P, 1, { auDela: true });
      if (A !== null) A.apres(P, evenements(P));
      else { const b = prendreTrame(P); if (b !== null) rendreTrame(P, b.buffer); }
    }
    return;
  } else ({ monde } = sceneGelose(rayon, scene, {}, regles));
  // le numéro de tic précède les tics qu'il couvre : une désoptimisation lue après « @@ tic 1000 » survient au tic 1001 ou après
  for (let t = 0; t < tics; t++) { if (t % 100 === 0) process.stdout.write(`@@ tic ${t}\n`); j.tic(); avancer(monde); }
}

if (process.argv[1] === CHEMIN) {
  const args = process.argv.slice(2);
  if (args[0] === '--enfant') enfant(args[1], Number(args[2]), Number(args[3]), Number(args[4]), Number(args[5]), args[6] === '1', Number(args[7] ?? -1));
  else {
    const o = { scene: 'partie', lieu: null, graine: 1, rayon: 35, tics: 6000, apres: 1000, appel: -1, relier: -1, structures: false };
    for (let a = 0; a < args.length; a++) {
      const cle = args[a].replace(/^--/, '');
      if (cle === 'structures') { o.structures = true; continue; }
      if (!(cle in o)) throw new Error(`desopt : option inconnue ${args[a]}`);
      o[cle] = cle === 'scene' || cle === 'lieu' ? args[++a] : Number(args[++a]);
    }
    const liste = desoptimisations(o);
    console.log(`${o.lieu !== null ? `lieu ${o.lieu} (Scripté)` : o.scene}${['gelose', 'reseau'].includes(o.scene) && o.lieu === null ? ' rayon ' + o.rayon : ' graine ' + o.graine}, ${o.tics} tics : ` +
      `${liste.length} désoptimisation(s) après le tic ${o.apres}`);
    if (liste.relier !== undefined) console.log(`  ${liste.relier}`);
    for (const d of liste) console.log(`  vers le tic ${d.tic} : ${d.fonction} (${d.raison})`);
  }
}
