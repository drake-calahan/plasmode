// PLASMODE v2 — morceaux du corps, cœur délié, mort avec du sucre au sol (consigne 10 f : à mesurer sans changer les
// règles, pour le réglage du jalon 1). Outil hors logique.
//
//   node tools/morceaux.mjs [--scene partie|explo] [--graines 1,2,3,4,5] [--secondes 600]
//
// partie : partie de référence avec son joueur scripté ; explo : la même sans joueur (le corps ne fait qu'explorer).
// Chaque seconde : morceaux du corps (composantes connexes par des pas ouverts, monde.js : ouverte), grains reliés au
// cœur (un grain est relié si l'une de ses cellules est dans le morceau du cœur), sucre restant au sol.
//   délié : secondes où le cœur est relié à moins de la moitié des grains, comptées après le premier instant où il
//           l'a été à la moitié au moins (avant, le corps n'a simplement pas encore atteint les grains) ;
//   morceaux : maximum, et secondes à plus d'un morceau ;
//   mort : instant où le corps n'a plus de cellule, et sucre alors au sol.

import { avancer, ouverte } from '../src/logique/monde.js';
import { sceneReference, creerJoueurPrototype } from '../src/logique/scenes.js';
import { celluleCoeur } from '../src/logique/coeur.js';

/** Morceaux du corps (étiquette de chaque cellule dans `comp`, -1 hors du corps) ; rend le nombre de morceaux. */
export function morceaux(monde, org, comp, pile) {
  comp.fill(-1);
  let nb = 0;
  for (let a = 0; a < org.n; a++) {
    const i0 = org.liste[a]; if (comp[i0] >= 0) continue;
    let h = 0; pile[h++] = i0; comp[i0] = nb;
    while (h > 0) {
      const i = pile[--h];
      for (let d = 0; d < 8; d++) {
        const j = i + monde.voisin[d];
        if (monde.proprio[j] === org.id && comp[j] < 0 && ouverte(monde, i, d)) { comp[j] = nb; pile[h++] = j; }
      }
    }
    nb++;
  }
  return nb;
}

/** Grains reliés au cœur : ceux dont une cellule est dans le morceau du cœur. */
export function grainsRelies(monde, org, comp) {
  const c = celluleCoeur(org);
  if (c < 0 || monde.proprio[c] !== org.id) return 0;
  const etiquette = comp[c];
  let n = 0;
  for (const g of monde.etat.gisements) {
    if (!g) continue;
    let ok = false;
    for (let y = -g.rayon; y <= g.rayon && !ok; y++) for (let x = -g.rayon; x <= g.rayon; x++) {
      if (x * x + y * y <= g.rayon * g.rayon && comp[(g.y + y) * monde.L + g.x + x] === etiquette) { ok = true; break; }
    }
    if (ok) n++;
  }
  return n;
}

export function suivre({ scene = 'partie', graine = 1, secondes = 600 } = {}) {
  const { monde, org } = sceneReference({ graine }), j = scene === 'partie' ? creerJoueurPrototype(monde, org) : { tic() {} };
  const comp = new Int32Array(monde.N), pile = new Int32Array(monde.N), grains = monde.etat.gisements.filter(Boolean).length;
  let delie = 0, atteint = false, mMax = 1, aPlusieurs = 0, mort = null, reliesMin = Infinity, reliesMax = 0, avant = 1, plages = 0;
  const fragments = [];
  for (let s = 1; s <= secondes && !mort; s++) {
    for (let t = 0; t < 10; t++) { j.tic(); avancer(monde); }
    if (org.n === 0) {
      let sucre = 0; for (let i = 0; i < monde.N; i++) sucre += monde.reserve[0][i];
      mort = { s, sucre };
      break;
    }
    const nb = morceaux(monde, org, comp, pile), r = grainsRelies(monde, org, comp);
    if (nb > mMax) mMax = nb;
    if (r > reliesMax) reliesMax = r;
    if (nb > 1) {
      aPlusieurs++;
      if (avant === 1) { plages++; if (fragments.length < 6) fragments.push({ debut: s, fin: s }); }
      else if (plages <= 6) fragments[fragments.length - 1].fin = s;
    }
    avant = nb;
    if (2 * r >= grains) atteint = true;
    else if (atteint) { delie++; if (r < reliesMin) reliesMin = r; }
  }
  // grains : intacts (jamais entamés), entamés, épuisés
  let intacts = 0, entames = 0, epuises = 0;
  for (const g of monde.etat.gisements) {
    if (!g) continue;
    let reste = 0; const res = monde.reserve[g.k];
    for (let y = -g.rayon; y <= g.rayon; y++) for (let x = -g.rayon; x <= g.rayon; x++) reste += res[(g.y + y) * monde.L + g.x + x];
    if (reste <= 0) epuises++; else if (reste >= g.initial) intacts++; else entames++;
  }
  return { delie, reliesMin: reliesMin === Infinity ? null : reliesMin, reliesMax, morceauxMax: mMax, secondesMorceaux: aPlusieurs, fragments, plages, mort, cellules: org.n, intacts, entames, epuises };
}

if (process.argv[1] && process.argv[1].endsWith('morceaux.mjs')) {
  const args = process.argv.slice(2), o = { scene: 'partie', graines: [1, 2, 3, 4, 5], secondes: 600 };
  for (let a = 0; a < args.length; a++) {
    const v = args[a];
    if (v === '--scene') o.scene = args[++a];
    else if (v === '--graines') o.graines = args[++a].split(',').map(Number);
    else if (v === '--secondes') o.secondes = Number(args[++a]);
    else throw new Error(`morceaux : option inconnue ${v}`);
  }
  console.log(`${o.scene === 'partie' ? 'partie de référence' : 'exploration sans cible'}, ${o.secondes} s`);
  for (const graine of o.graines) {
    const r = suivre({ scene: o.scene, graine, secondes: o.secondes });
    const plages = r.fragments.map(f => f.debut === f.fin ? `${f.debut}` : `${f.debut}–${f.fin}`).join(', ');
    console.log(`graine ${graine} : jusqu'à ${r.reliesMax} grain(s) relié(s) au cœur ; délié ${r.delie} s${r.reliesMin !== null ? ` (au plus bas ${r.reliesMin})` : ''} ; ` +
      `jusqu'à ${r.morceauxMax} morceaux, ${r.secondesMorceaux} s à plus d'un morceau${plages ? ` (${plages} s${r.plages > 6 ? ', …' : ''})` : ''} ; ` +
      (r.mort ? `MORT à ${r.mort.s} s avec ${r.mort.sucre.toFixed(0)} sucre au sol` : `vivant à la fin (${r.cellules} cellules)`) +
      ` ; grains : ${r.intacts} intacts, ${r.entames} entamés, ${r.epuises} épuisés`);
  }
}
