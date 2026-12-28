// PLASMODE v2 — la sonde de Carmin du lot L3, tâche 3 du J3 (lot-l3-3.md), versée au dépôt par les décisions 78 (f) et 86
// (j) du cahier du J3 : une partie de Carmin jouée par une variante de tools/verif-carmin.mjs (le Scripté et ses options,
// ou un automate du J2 : naïf, aléatoire, inerte, expert, novice), sur les données de base de l'outil (DONNEES_BASE), comme
// jouerCarmin (même boucle, même empreinte), et deux relevés :
//   raid   à chaque décision des rivales (tic ≡ 2 mod 10, étape 13 de l'ordre du tic) dès la ronde `raids.desRonde` du
//          lieu, la première condition du raid de Carmin qui manque, dans l'ordre de candidatRaid (src/logique/rivales/
//          carmin.js) : ronde, dejaRaide (un raid déjà lancé dans la ronde), enRaid, jetons (moins de 3 jetons
//          disponibles), pacte, notions (appel, poussée, morsure, coupe), joueur (sans cellule ni structures),
//          aucunPontIsole (aucun Pont du joueur dont un côté est isolé), horsPortee (aucun de ces Ponts à 60 cellules au
//          plus de Carmin, d_r), coteOuEpingle (le côté isolé ne porte aucun gisement nourri, ou aucune épingle libre :
//          candidatRaid rend faux après les conditions précédentes) ; sinon `candidat` : le raid est parmi les candidats de
//          Carmin (candidatsRivale), et l'on relève son U, le meilleur U et si le raid serait choisi (choisirCandidat).
//          La vérification se fait avant le tic de décision, sur l'état laissé par le tic précédent : c'est une lecture
//          approchée de ce que voit la décision (les étapes 1 à 12 du tic peuvent encore changer l'état) ;
//   repu   (J3-16) la part des tics joués où au moins un cœur non provisoire du joueur a le bit repu en S, et en P.
// Elle relève aussi les raids annoncés par Carmin (raidAnnonce : tic, pont, tEffet) et, si la partie lève une exception,
// le plantage (tic, message, les trois dernières commandes du joueur au journal) : la ligne `fin` le porte, code 3.
// Elle lit la logique (sonde, hors de la frontière des Scriptés). La session des distances de Carmin qu'elle ouvre est
// refermée aussitôt (invaliderEstimateurs) : la partie n'en est pas changée (l'essai de fumée compare l'empreinte finale à
// celle de jouerCarmin).
//
// Exports (m1 de contre-l3-3.md, pour les essais) : sonder({ graine, variante, duree, surVerification }) joue la partie et
// rend { raid, repu, fin } (surVerification(monde, x), si elle est donnée, est appelée après chaque lecture du raid) ;
// raisonRaid(monde, r) ; pontsIsoles(monde) et distancePonts(monde, r, ponts), ses deux lectures du joueur et de d_r ;
// repuDuTic(coeurs, k) ; jetonsDisponibles(org).
//
// Usage : node tools/sondes/carmin-l33.mjs [--graine=1] [--variante=complet] [--duree=7210] [--json]
import { creerPartie, avancerPartie, evenements, etatPartie, empreintePartie, mondeDe, journal } from '../../src/jeu/partie.js';
import { prendrePiochePassable } from '../automates/pioche-passable.mjs';
import { creerExpert } from '../../src/jeu/automates/expert.js';
import { creerNaif } from '../../src/jeu/automates/naif.js';
import { creerAleatoire } from '../../src/jeu/automates/aleatoire.js';
import { creerInerte } from '../../src/jeu/automates/inerte.js';
import { stockCompte } from '../../src/logique/lieux/objectifs-acte2.js';
import { notionOuverte } from '../../src/logique/commandes.js';
import { LIBRE } from '../../src/logique/intention.js';
import { lireStructures } from '../../src/logique/structures/index.js';
import { estCarmin, rondeDe } from '../../src/logique/rivales/carmin.js';
import { candidatsRivale, listeCandidats, choisirCandidat } from '../../src/logique/rivales/rivale.js';
import { preparerEstimateurs, invaliderEstimateurs, distanceRivale } from '../../src/logique/rivales/estimateurs.js';
import { sousPacte } from '../../src/logique/rivales/lichen.js';
import { DONNEES_RIVALES } from '../../src/logique/rivales/donnees.js';
import { GENRES_INTENTION } from '../../src/logique/trame-format.js';
import { lieuCarmin, donneesEssai, scripteCarmin, VARIANTES, DONNEES_BASE } from '../verif-carmin.mjs';
import { fileURLToPath } from 'node:url';

const G = GENRES_INTENTION, RD = DONNEES_RIVALES.raid, PORTEE = DONNEES_RIVALES.estimateurs.portee, CARMIN = 2;
/** Les raisons, dans l'ordre où candidatRaid les lit (voir l'en-tête). */
export const RAISONS = Object.freeze(['ronde', 'dejaRaide', 'enRaid', 'jetons', 'pacte', 'notions', 'joueur', 'aucunPontIsole', 'horsPortee', 'coteOuEpingle', 'candidat']);

// l'automate de la variante, comme verif-carmin (automateDe)
function automate(V, graine) {
  switch (V.automate) {
    case 'scripte': return scripteCarmin(V.options);
    case 'expert': return creerExpert(1, { horizon: V.horizon });
    case 'naif': return creerNaif(1);
    case 'aleatoire': return creerAleatoire(1, { graine });
    default: return creerInerte();
  }
}

/** Les jetons libres de Carmin que ses télégraphes en attente ne prendront pas (jetonsDisponibles de rivale.js, recopiée). */
export function jetonsDisponibles(org) {
  const J = org.etat.jetons, t = org.etatJ2.telegraphes;
  let n = 0;
  for (let a = 0; a < J.length; a++) if (J[a].etat === LIBRE) n++;
  for (let a = 0; a < t.length; a++) { const g = t[a].genre; if (g === G.morsure || g === G.poussee || g === G.coupeEtrangere) n--; }
  return n;
}

const structs = [];
/** Les Ponts du joueur dont un côté est isolé (la condition aucunPontIsole de candidatRaid) ; [] sans joueur lisible. */
export function pontsIsoles(monde) {
  const J = monde.organismes[1], ponts = [];
  if (J === undefined || J.n === 0 || !J.structEtat) return ponts;
  const ns = lireStructures(monde, J, structs);
  for (let s = 0; s < ns; s++) { const P = structs[s]; if (P.type === 'pont' && P.a.isole >= 1 && P.nCellules > 0) ponts.push(P); }
  return ponts;
}

/** d_r de la rivale r la plus courte aux cellules à 2 au plus de ces Ponts : sa session, ouverte puis refermée. */
export function distancePonts(monde, r, ponts) {
  const L = monde.L;
  let dmin = Infinity;
  try {
    preparerEstimateurs(monde, r);
    for (const P of ponts) for (let a = 0; a < P.nCellules; a++) {
      const v = P.cellules[a], vx = v % L, vy = (v - vx) / L;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        if (dx * dx + dy * dy > 4) continue;
        const X = vx + dx, Y = vy + dy; if (X < 1 || Y < 1 || X >= L - 1 || Y >= monde.H - 1) continue;
        const d = distanceRivale(monde, Y * L + X); if (d < dmin) dmin = d;
      }
    }
  } finally { invaliderEstimateurs(monde); }
  return dmin;
}

/** La première condition du raid de Carmin (organisme r) qui manque, ou 'candidat' ; et le rang du raid parmi les candidats. */
export function raisonRaid(monde, r) {
  const org = monde.organismes[r], lieu = monde.etatJ2.lieu, E = org.etatJ2, ronde = rondeDe(monde.tic);
  if (ronde < (lieu.raids.desRonde | 0)) return { raison: 'ronde' };
  if (E.dernierRaidRonde >= ronde) return { raison: 'dejaRaide' };
  if (E.raid.phase !== 0) return { raison: 'enRaid' };
  if (jetonsDisponibles(org) < RD.jetons) return { raison: 'jetons' };
  if (sousPacte(monde, r)) return { raison: 'pacte' };
  if (!['appel', 'poussee', 'morsure', 'coupe'].every(n => notionOuverte(monde, n))) return { raison: 'notions' };
  const J = monde.organismes[1];
  if (J === undefined || J.n === 0 || !J.structEtat) return { raison: 'joueur' };
  const ponts = pontsIsoles(monde);
  if (ponts.length === 0) return { raison: 'aucunPontIsole' };
  // d_r : la session de Carmin, ouverte puis refermée (comme calculerCandidats)
  const dmin = distancePonts(monde, r, ponts);
  if (!(dmin <= PORTEE)) return { raison: 'horsPortee', ponts: ponts.length };
  const n = candidatsRivale(monde, r), C = listeCandidats(monde);
  let k = -1, uMax = -Infinity, gMax = 0;
  for (let a = 0; a < n; a++) { if (C[a].genre === G.raid) k = a; if (C[a].U > uMax) { uMax = C[a].U; gMax = C[a].genre; } }
  if (k < 0) return { raison: 'coteOuEpingle', ponts: ponts.length, distance: dmin };
  return { raison: 'candidat', ponts: ponts.length, distance: dmin, uRaid: C[k].U, uMax, genreMax: gMax, choisi: choisirCandidat(C, n) === k };
}

/** Le repu d'un tic (J3-16) : 1 si au moins un cœur non provisoire est repu en nutriment k, sinon 0. */
export function repuDuTic(H, k) {
  for (let c = 0; c < H.length; c++) if (H[c].provisoire !== 1 && H[c].repu[k] === 1) return 1;
  return 0;
}

/** Joue la partie et rend ses trois relevés { raid, repu, fin } (voir l'en-tête). */
export function sonder({ graine = 1, variante = 'complet', duree = 7210, surVerification = null } = {}) {
  const V = VARIANTES[variante], A = automate(V, graine);
  const P = creerPartie(donneesEssai(lieuCarmin(), DONNEES_BASE), { graine }), monde = mondeDe(P), joueur = monde.organismes[1];
  const desRonde = monde.etatJ2.lieu.raids ? (monde.etatJ2.lieu.raids.desRonde | 0) : Infinity, ticRaid = (desRonde - 1) * 1800;
  const raid = { verifications: 0, premiere: null, raisons: {}, premiers: {}, candidats: 0, meilleur: 0, uRaidMax: null, uMaxMedian: null, ecarts: [], annonces: [] };
  const uMaxs = [];
  const repu = { tics: 0, S: 0, P: 0 };
  let plantage = null, erreurEssai = null;
  evenements(P);
  if (A.avant) A.avant(P);
  try {
    for (let t = 0; t < duree; t++) {
      if (avancerPartie(P, 1) === 0) break;
      const ev = evenements(P);
      for (const x of ev) if (x.type === 'raidAnnonce' && x.rivale === CARMIN) raid.annonces.push({ tic: x.tic, pont: x.pont, tEffet: x.tEffet });
      // le repu du tic joué : au moins un cœur non provisoire repu, par nutriment
      repu.tics++;
      repu.S += repuDuTic(joueur.etat.coeurs, 0);
      repu.P += repuDuTic(joueur.etat.coeurs, 1);
      // le raid : avant chaque tic de décision des rivales (≡ 2 mod 10), dès la ronde desRonde
      if (monde.tic % 10 === 2 && monde.tic >= ticRaid && estCarmin(monde.organismes[CARMIN]) && monde.organismes[CARMIN].n > 0 && etatPartie(P).etat === 'enCours') {
        const x = raisonRaid(monde, CARMIN);
        if (surVerification) { try { surVerification(monde, x); } catch (err) { erreurEssai = err; throw err; } }
        raid.verifications++; if (raid.premiere === null) raid.premiere = monde.tic;
        raid.raisons[x.raison] = (raid.raisons[x.raison] ?? 0) + 1;
        if (!(x.raison in raid.premiers)) raid.premiers[x.raison] = monde.tic;
        if (x.raison === 'candidat') {
          raid.candidats++; if (x.choisi) raid.meilleur++;
          raid.uRaidMax = raid.uRaidMax === null ? x.uRaid : Math.max(raid.uRaidMax, x.uRaid);
          uMaxs.push(x.uMax);
          if (raid.ecarts.length < 5) raid.ecarts.push({ tic: monde.tic, uRaid: +x.uRaid.toFixed(3), uMax: +x.uMax.toFixed(3), genreMax: x.genreMax, choisi: x.choisi });
        }
      }
      // l'ordre de jouerCarmin : l'automate, puis la pioche passable qu'il n'a pas prise
      if (A.apres) A.apres(P, ev);
      prendrePiochePassable(P);
      if (etatPartie(P).etat !== 'enCours') break;
    }
  } catch (err) {
    // une erreur de surVerification (un essai) n'est pas un plantage de la partie
    if (err === erreurEssai) throw err;
    plantage = { tic: monde.tic, message: String(err && err.message), commandes: journal(P).filter(j => j.commande && j.commande.org === 1).slice(-3) };
  }
  if (uMaxs.length) { const s = uMaxs.sort((a, b) => a - b), k = s.length >> 1; raid.uMaxMedian = s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2; }
  const e = etatPartie(P);
  return {
    raid,
    repu: { tics: repu.tics, S: repu.tics ? repu.S / repu.tics : 0, P: repu.tics ? repu.P / repu.tics : 0 },
    fin: { graine, variante, tic: monde.tic, etat: e.etat, cause: e.cause ?? null, stockP: stockCompte(monde, joueur, 1), cellules: joueur.n, empreinte: plantage ? null : empreintePartie(P), plantage },
  };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const opts = { graine: 1, variante: 'complet', duree: 7210, json: false };
  let ok = true;
  for (const a of process.argv.slice(2)) {
    const m = /^--(graine|duree)=(\d+)$/.exec(a), v = /^--variante=(\w+)$/.exec(a);
    if (m) opts[m[1]] = Number(m[2]);
    else if (v) opts.variante = v[1];
    else if (a === '--json') opts.json = true;
    else ok = false;
  }
  if (!ok || opts.graine < 1 || opts.duree < 1 || !Object.hasOwn(VARIANTES, opts.variante)) {
    console.error(`usage : node tools/sondes/carmin-l33.mjs [--graine=1] [--variante=${Object.keys(VARIANTES).join('|')}] [--duree=7210] [--json]`);
    process.exit(2);
  }
  const r = sonder(opts);
  for (const l of [{ raid: r.raid }, { repu: r.repu }, { fin: r.fin }]) console.log(opts.json ? JSON.stringify(l) : JSON.stringify(l, null, 1));
  if (r.fin.plantage) process.exitCode = 3;
}
