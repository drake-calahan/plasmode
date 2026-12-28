// PLASMODE v2 — morceaux du corps, cœur délié, mort avec du sucre au sol (consigne 10 f : à mesurer sans changer les
// règles, pour le réglage du jalon 1). Outil hors logique.
//
//   nice -n 19 node tools/morceaux.mjs --critere 7|8 [--graines a-b] [--parties eveil,boite,...] [--sortie f.jsonl]
//                                     [--regler nom=valeur ...]   (paramètres posés sur chaque organisme : mesure hors jeu)
//   node tools/morceaux.mjs [--scene partie|explo] [--graines 1,2,3,4,5] [--secondes 600]
//
// Critères du jalon 1 (cahier, § 2.3), par partie.js et les automates de l'arène :
// - J1-07 (scripté minimal) : Éveil (graines 1 à 10, 4 800 tics) puis la boîte de la partie de référence (graines 1 à 5,
//   12 000 tics). Au dernier tic où l'organisme vit : le sol (réserve, détritus compris) à 20 cellules ou moins (distance
//   du § 0 : pas de 5 et 7 par le facteur de longueur des arêtes, murs bloquants) d'une cellule vivante, et le trésor.
//   Seuil : aucune mort avec au moins 1 S de ce sol, sur chaque graine ; une partie sans mort passe, sauf une partie perdue
//   (plus de cœur, ou plus de cellule : etatPartie, issue « perdu »), qui échoue (correction 4 du lot A, point 4).
// - J1-08 (cœur relié ; sous les règles du jeu, coeurMorceau = 1 depuis l'arbitrage 1 du directeur sur le corps : la
//   mention « coeurMorceau = 0 » du cahier est caduque, arbitrage 4 du directeur sur la correction du lot A ; --regler
//   coeurMorceau=0 donne le second chiffre, pour information) : la part des secondes (tics ≡ 9) où coeurs[0] est relié à
//   au moins la moitié des gisements tenus et non épuisés (tenir : une cellule vivante d'un corps qui porte un cœur est
//   sur le gisement, arbitrage 1 b ; relié : une de ses cellules dans le corps de coeurs[0] ; cibleJ108), comptée à partir du
//   premier instant relié ; un instant sans tel gisement compte comme relié. Éveil et le scripté d'Éveil (graines 1 à
//   10, 4 800 tics), la partie de référence et son joueur, la même boîte sans joueur (graines 1 à 5, 12 000 tics). Seuil :
//   au moins 90 % sur chaque graine. La part du temps où le cœur est repu est publiée. Une famine réelle (moins de 1 S
//   de sol à 20 cellules d'une cellule vivante) termine la mesure à son tic, publié (`famine`). Publié sans seuil
//   (arbitrage 1 du directeur sur la correction 2 du lot A) : `sansGisement`, les secondes mesurées où le corps de
//   coeurs[0] ne tient aucun gisement (du sol restant à 20 cellules). Toute partie s'arrête à l'issue « perdu » (jouer).
//   Publiés aussi (arbitrage 1 du directeur sur la correction 3 du lot A) : cellulesFinales, corpsFinal, les cellules de
//   l'organisme et celles du corps de coeurs[0] au dernier tic (le champ pic de l'issue n'est que le maximum).
//
// partie : partie de référence avec son joueur scripté ; explo : la même sans joueur (le corps ne fait qu'explorer).
// Chaque seconde : morceaux du corps (composantes connexes par des pas ouverts, monde.js : ouverte), grains reliés au
// cœur (un grain est relié si l'une de ses cellules est dans le morceau du cœur), sucre restant au sol.
//   délié : secondes où le cœur est relié à moins de la moitié des grains, comptées après le premier instant où il
//           l'a été à la moitié au moins (avant, le corps n'a simplement pas encore atteint les grains) ;
//   morceaux : maximum, et secondes à plus d'un morceau ;
//   mort : instant où le corps n'a plus de cellule, et sucre alors au sol.

import { appendFileSync, writeFileSync } from 'node:fs';
import { avancer, ouverte } from '../src/logique/monde.js';
import { creerDistances, PAS } from '../src/logique/distances.js';
import { mondeDe, empreintePartie, etatPartie } from '../src/jeu/partie.js';
import { jouer, lireLieu } from './arene.mjs';
import { sceneReference, creerJoueurPrototype } from '../src/logique/scenes.js';
import { celluleCoeur, gisementTenu } from '../src/logique/coeur.js';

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

// ---------------------------------------------------------------- J1-07 et J1-08

// Le sol (réserve de tous les nutriments, détritus compris) à distance du § 0 au plus `cellules` d'une cellule vivante.
function solProche(monde, org, calc, sources, cellules) {
  for (let a = 0; a < org.n; a++) sources[a] = org.liste[a];
  calc.calculer(monde.mur, sources, org.n, cellules * PAS, monde.bruitLongueur > 0 ? monde.facteurLongueur : null);
  const d = calc.dist, lim = cellules * PAS;
  let s = 0;
  for (let k = 0; k < monde.K; k++) { const r = monde.reserve[k]; for (let i = 0; i < monde.N; i++) if (d[i] <= lim) s += r[i]; }
  return s;
}
const tresorDe = org => { const H = org.etat.coeurs[0]; return H ? H.tresor.reduce((a, b) => a + b, 0) : 0; };

/** J1-07 sur une partie : rend { mort (tic ou null), solProche, tresor, passe }. */
export function partie07(spec) {
  let calc = null, sources = null, dernier = null, mort = null;
  const suivreAussi = spec.suivre || null;   // (un suivi de plus, pour les essais : il passe avant le relevé)
  const { P, temps } = jouer({
    ...spec,
    suivre: (P, ev, t) => {
      if (suivreAussi !== null) suivreAussi(P, ev, t);
      const m = mondeDe(P), org = m.organismes[1];
      if (calc === null) { calc = creerDistances(m.L, m.H); sources = new Int32Array(m.N); }
      if (org.n === 0) { if (mort === null) mort = m.tic - 1; return; }
      // à chaque tic quand le corps est petit (il peut mourir au tic suivant), sinon chaque seconde
      if (org.n <= 60 || t % 10 === 9) dernier = { tic: m.tic - 1, cellules: org.n, solProche: solProche(m, org, calc, sources, 20), tresor: tresorDe(org) };
    },
    arret: P => mondeDe(P).organismes[1].n === 0,
  });
  // une partie perdue (plus de cœur, ou plus de cellule) échoue (point 4 de la correction 4 du lot A) ; sinon, une mort
  // avec au moins 1 S de sol à portée échoue
  const issue = etatPartie(P), perdue = issue.etat === 'perdu';
  const r = { mort, dernier, issue, passe: !perdue && (mort === null || dernier === null || dernier.solProche < 1), empreinte: empreintePartie(P), temps };
  return r;
}

/**
 * Les cibles de J1-08 à un instant : les gisements non épuisés tenus par `org` (gisementTenu, coeur.js : une cellule
 * vivante d'un corps qui porte un cœur est dessus ; arbitrage 1 b du directeur sur la correction du lot A, qui remplace
 * « atteint », drapeau de sol.js posé pour toujours) ; reliés : ceux que tient le corps de coeurs[0]. Rend { cibles,
 * relies } ; { 0, 0 } sans cœur de départ vivant.
 */
export function cibleJ108(m, org) {
  const H = org.etat.coeurs[0];
  if (!H || H.cellule < 0 || m.proprio[H.cellule] !== org.id) return { cibles: 0, relies: 0 };
  const lab = m.corps[H.cellule], G = m.etat.gisements;
  let cibles = 0, relies = 0;
  for (let g = 1; g < G.length; g++) {
    if (G[g].epuise || !gisementTenu(m, org, g)) continue;
    cibles++;
    if (gisementTenu(m, org, g, lab)) relies++;
  }
  return { cibles, relies };
}

/**
 * Le compte des secondes de J1-08 : seconde(m, org) à chaque seconde mesurée (hors famine) ; rend true (reliée), false
 * (non reliée) ou null (pas encore comptée : avant le premier instant relié à un gisement tenu). Une seconde est reliée
 * si coeurs[0] tient au moins la moitié des gisements tenus et non épuisés (cibleJ108), ou s'il n'y en a aucun.
 * sansGisement : les secondes mesurées où le corps de coeurs[0] ne tient aucun gisement (publiées sans seuil ; la mesure
 * ne compte que tant que du sol reste à 20 cellules : partie08). (Arbitrage 1 du directeur sur la correction 2 du lot A.)
 */
export function compteurJ108() {
  return {
    vues: 0, reliees: 0, depart: false, sansGisement: 0,
    seconde(m, org) {
      const { cibles, relies } = cibleJ108(m, org);
      if (relies === 0) this.sansGisement++;
      const relie = cibles === 0 || 2 * relies >= cibles;
      if (relie && cibles > 0) this.depart = true;
      if (!this.depart) return null;
      this.vues++; if (relie) this.reliees++;
      return relie;
    },
  };
}

/**
 * J1-08 sur une partie : rend { part (relié), secondesComptees, sansGisement, repu (part du temps repu), famine, passe }.
 * La partie s'arrête à l'issue « perdu » (jouer), publiée dans `issue`. Une famine
 * réelle (plus de sol à portée : moins de 1 S de sol, détritus compris, à 20 cellules ou moins d'une cellule vivante,
 * distance du § 0, comme J1-07) termine la mesure au tic de la famine, publié dans `famine` (null sans famine) ; elle
 * n'excuse pas les secondes non reliées d'avant, qui restent comptées (arbitrage 2 du directeur sur le rapport du lot A).
 */
export function partie08(spec) {
  let repu = 0, secondes = 0, famine = null, calc = null, sources = null;
  const c = compteurJ108();
  const { P, temps } = jouer({
    ...spec,
    suivre: (P, ev, t) => {
      if (t % 10 !== 9 || famine !== null) return;
      const m = mondeDe(P), org = m.organismes[1], H = org.etat.coeurs[0];
      if (org.n === 0 || !H) return;
      if (calc === null) { calc = creerDistances(m.L, m.H); sources = new Int32Array(m.N); }
      if (solProche(m, org, calc, sources, 20) < 1) { famine = m.tic - 1; return; }
      secondes++; if (H.repu[0]) repu++;
      c.seconde(m, org);
    },
  });
  const part = c.vues ? c.reliees / c.vues : null;
  // la taille finale (arbitrage 1 du directeur sur la correction 3 du lot A : le champ pic de l'issue est le maximum) :
  // les cellules de l'organisme et celles du corps de coeurs[0] (son étiquette du dernier calcul des corps), au dernier tic
  const m = mondeDe(P), org = m.organismes[1], H = org.etat.coeurs[0];
  let corpsFinal = 0;
  if (H && org.n > 0 && m.proprio[H.cellule] === org.id) { const lab = m.corps[H.cellule]; for (let a = 0; a < org.n; a++) corpsFinal += m.corps[org.liste[a]] === lab ? 1 : 0; }
  return { part, secondesComptees: c.vues, sansGisement: c.sansGisement, repu: secondes ? repu / secondes : null, famine, cellulesFinales: org.n, corpsFinal, issue: etatPartie(P), passe: part === null || part >= 0.9, empreinte: empreintePartie(P), temps };
}

const PARTIES = {
  7: {
    eveil: { graines: [1, 10], spec: g => ({ source: lireLieu('eveil'), graine: g, automate: 'minimal', duree: 4800 }) },
    boite: { graines: [1, 5], spec: g => ({ source: { scene: 'reference' }, graine: g, automate: 'minimal', duree: 12000 }) },
  },
  8: {
    eveil: { graines: [1, 10], spec: g => ({ source: lireLieu('eveil'), graine: g, automate: 'eveil', duree: 4800 }) },
    reference: { graines: [1, 5], spec: g => ({ source: { scene: 'reference', joueur: true }, graine: g, automate: 'inerte', duree: 12000 }) },
    boite: { graines: [1, 5], spec: g => ({ source: { scene: 'reference' }, graine: g, automate: 'inerte', duree: 12000 }) },
  },
};

function criteres(args) {
  const o = { critere: null, graines: null, parties: null, sortie: null, parametres: null };
  for (let a = 0; a < args.length; a++) {
    const v = args[a];
    if (v === '--critere') o.critere = Number(args[++a]);
    else if (v === '--graines') { const [g0, g1] = args[++a].split('-').map(Number); o.graines = [g0, g1 ?? g0]; }
    else if (v === '--parties') o.parties = args[++a].split(',');
    else if (v === '--sortie') o.sortie = args[++a];
    else if (v === '--regler') { const [c, x] = args[++a].split('='); (o.parametres ??= {})[c] = Number(x); }
    else throw new Error(`morceaux : option inconnue ${v}`);
  }
  const T = PARTIES[o.critere];
  if (!T) throw new Error('morceaux : --critere 7 ou 8');
  if (o.sortie) writeFileSync(o.sortie, '');
  const lignes = [];
  for (const nom of o.parties ?? Object.keys(T)) {
    const p = T[nom], [g0, g1] = o.graines ?? p.graines;
    for (let g = Math.max(g0, p.graines[0]); g <= Math.min(g1, p.graines[1]); g++) {
      const spec = { ...p.spec(g), parametres: o.parametres }, r = o.critere === 7 ? partie07(spec) : partie08(spec);
      const l = { critere: o.critere, partie: nom, graine: g, duree: spec.duree, automate: spec.automate, ...(o.parametres ? { parametres: o.parametres } : {}), ...r };
      lignes.push(l);
      const t = JSON.stringify(l); if (o.sortie) appendFileSync(o.sortie, t + '\n'); else console.log(t);
    }
  }
  const resume = { critere: o.critere, parties: lignes.length, passe: lignes.every(l => l.passe), echecs: lignes.filter(l => !l.passe).map(l => `${l.partie} ${l.graine}`), temps: lignes.reduce((a, l) => a + l.temps, 0) };
  if (o.critere === 8) for (const nom of Object.keys(T)) {
    const v = lignes.filter(l => l.partie === nom && l.part !== null);
    if (v.length) resume[nom] = { part: { moyenne: v.reduce((a, l) => a + l.part, 0) / v.length, min: Math.min(...v.map(l => l.part)), max: Math.max(...v.map(l => l.part)) }, repu: v.reduce((a, l) => a + (l.repu ?? 0), 0) / v.length, famines: lignes.filter(l => l.partie === nom && l.famine !== null).map(l => ({ graine: l.graine, tic: l.famine })) };
  }
  if (o.critere === 7) resume.morts = lignes.filter(l => l.mort !== null).map(l => ({ partie: l.partie, graine: l.graine, tic: l.mort, solProche: l.dernier && l.dernier.solProche, tresor: l.dernier && l.dernier.tresor }));
  console.log(JSON.stringify({ resume }));
}

if (process.argv[1] && process.argv[1].endsWith('morceaux.mjs') && process.argv.includes('--critere')) criteres(process.argv.slice(2));
else if (process.argv[1] && process.argv[1].endsWith('morceaux.mjs')) {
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
