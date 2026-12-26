// Sonde de la décision 164, point (b) (cahier du J3, § 0.46, critère 164-2 ; docs/v2/s1/lot-164.md ; sa fumée : tests/sondes-164.test.mjs) :
// l'écran dit-il « Trop loin pour mordre » quand la Morsure ne mordra pas, et jamais quand le corps touche Azur ?
//   node tools/sondes/ordre-164.mjs ratees  [--duree 150] [--json]
//     Les six Morsures du joueur neuf (viser-163.mjs, RATES, `mord` : la cellule que son glisser vise maintenant), rejouées de ses ordres.
//     Pour chacune : `attente`, les tics avant l'aperçu quand aucun jeton n'est libre (la question de l'écran, l'épingle la plus ancienne levée) ; `loin`, ce que l'aperçu dit avant de confirmer (portee-morsure.js, sur la trame) ; `mord`, ce que la règle fait en
//     `duree` tics, la Morsure confirmée (le S pris en mordant, contact.js) ; `appel`, la cellule de [Appel jusqu'ici], et `arrive`, le
//     nombre de tics avant que le corps soit au contact de la cible (ou de la cellule d'Azur la plus proche d'elle) si on le presse (null :
//     pas en ARRIVEE tics), puis `mordEnsuite`, la Morsure donnée alors. (S1-2c3, décision 168 e) `propose` : le tic où l'écran propose [Mordre]
//     (propositions.js) ; au résumé, `arrivent`, et `proposees` : celles qui ont leur proposition dans la seconde (10 tics) du contact.
//   node tools/sondes/ordre-164.mjs contact [--points 100] [--graines 1-10] [--duree 150] [--json]
//     Des Morsures au contact, dans des parties de Premier contact jouées par la politique d'écran (partieEcranJ2) : tous les PAS tics, une
//     cellule d'Azur vue, tirée au sort parmi celles qu'une cellule du joueur reliée à son cœur touche par un pas ouvert (lu dans le monde, pas par
//     portee-morsure.js). `fausses` : combien l'écran dit trop loin (0 exigé) ; `mordent` : combien mordent en `duree` tics (dans la copie de
//     la partie, contre la même sans l'ordre) ; `maigres` : celles qui ne mordent pas quand la cellule au contact a 0,3 de S ou moins (contact.js).
//     (décision 168 c, tâche S1-2c2) `rend` : le S que la cellule touchée donnerait à qui la prendrait (la moitié de ce qu'elle porte, contact.js), dont
//     le médian est la « cellule » de l'aperçu (hud.js, CELLULE_PRISE) ; `annonce` : le S que l'aperçu de la page dit qu'elle prendra (champ 45) ; `dit` : ses mots, « Elle tient ici :
//     ajoute une Poussée » (tient), « Ton corps y arrive… » (arrive, décision 186 c) ou « Trop loin… » (loin ; un corps qui la touche au tic de l'ordre peut ne plus la toucher quand un Appel s'est
//     libéré, et c'est là que la page le dit), ou le refus de l'aperçu (refus : la cellule n'est plus à elle quand un Appel s'est libéré ; controle.js,
//     apercuRefuse, « Rien à mordre ici… »), sinon null. Au résumé, `refusees` ; `muettes` : celles qui ne prennent rien sans l'avoir dit ; `aTort` : celles que l'aperçu
//     dit tenir et qui prennent, `loinATort` : celles qu'il dit trop loin et qui prennent.
//   node tools/sondes/ordre-164.mjs faims   [--graines 1-20] [--joueurs ecran,trancher] [--json]
//     (point c) Chaque faim qu'une baisse en une fois ouvre (rivale.js, noterVivres), dans des parties entières jouées à l'écran, par la politique
//     ou un plan de plans-contact.mjs : `avant` et `apres`, ses vivres comptés ; `gardes`, ce qui reste au cœur compté au tic d'avant (null : il est
//     mort) ; `vraie` : ce cœur a perdu plus de la moitié de ses vivres, ou il est mort ; sinon, un autre cœur, moins nourri, est venu compter à sa place.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { creerPartie, avancerPartie, creerJumelle, copierDans, mondeDe, soumettreJoueur, prendreTrame, rendreTrame } from '../../src/jeu/partie.js';
import { lancerFantome, avancerFantome, ecrireFantome, annulerFantome } from '../../src/jeu/fantome.js';
import { texteFantome, texteLoin } from '../../src/interface/hud.js';
import { MORSURE_ARRIVE, MORSURE_TIENT } from '../../src/interface/textes/ressenti.js';
import { creerSeance } from '../../src/jeu/page.js';
import { avancer, soumettre } from '../../src/logique/monde.js';
import { creerEcrivain, ecrireTrame } from '../../src/logique/trame.js';
import { tailleTrame, AA_K1, AA_Y, AA_RAISON } from '../../src/logique/trame-format.js';
import { creerLecteur } from '../../src/interface/lecteur-trame.js';
import { defautPortee, tropLoin, cibleAppelJusquici } from '../../src/interface/portee-morsure.js';
import { proposer } from '../../src/interface/propositions.js';
import { vivres, CONDUITE } from '../../src/logique/rivales/rivale.js';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { joueurDePlan } from './plans-contact.mjs';
import { rendreAzur } from '../../tests/aides/rejeu-neuf.mjs';
import { RATES, azurDe, jouerSaPartie, ordresAvant, tirage } from './viser-163.mjs';

const AZUR = 2, PAS = 30, ARRIVEE = 600, ATTENTE = 120;
const LIEUX = Object.fromEntries(['eveil', 'detour', 'contact', 'lampe'].map(n => [n, JSON.parse(readFileSync(new URL(`../../src/logique/lieux/${n}.json`, import.meta.url), 'utf8'))]));
/** La trame du monde `m`, telle que l'écran la lit. */
export function trameDe(m) { const t = new ArrayBuffer(tailleTrame(m.L, m.H)); ecrireTrame(creerEcrivain(m, [t]), 0); return creerLecteur().lire(t); }
const pris = m => m.organismes[1].etatJ2.evolution.morsure;
// sans jeton libre, l'écran demande quelle épingle lever, lève celle qu'on touche (ici la plus ancienne), et montre l'aperçu dès qu'un jeton est là
// (controle.js, demanderMorsure, repondre, rendreMorsure) ; `lever` et `jouer` : une partie ou une copie
const libre = m => m.organismes[1].etat.jetons.some(j => j.etat === 0);
function attendreJeton(m, lever, jouer) {
  let t = 0; const I = m.organismes[1].etat.intentions;
  if (!libre(m) && I.length > 0) lever(I[0].n);
  for (; !libre(m) && t < ATTENTE; t++) jouer();
  return t;
}
/** Le S que la Morsure `c` fait prendre en `duree` tics à la partie P, de plus que sans elle (deux copies ; P ne change pas). */
export function essayer(P, c, duree) {
  const J = creerJumelle(P), r = [], m = J.monde, un = () => { avancer(m); m.evenements.length = 0; }; let attente = 0;
  for (const ordre of [c, null]) {
    copierDans(J, P); const avant = pris(m);
    if (ordre !== null) { attente = attendreJeton(m, n => soumettre(m, { type: 'rappeler', epingle: n, org: 1 }), un); soumettre(m, { ...c, org: 1 }); }
    for (let t = ordre === null ? -attente : 0; t < duree; t++) un();
    r.push(pris(m) - avant);
  }
  return +(r[0] - r[1]).toFixed(2);
}
/** Le S que la cellule i, prise, donne à qui la mord : la moitié de son tissu et de son stock (contact.js, étape des contacts). */
const rend = (m, i) => { const P = m.organismes[m.proprio[i]].P; return +(0.5 * (P.composition[0] * m.m[i] + (P.capacite[0] * m.m[i] + P.capaciteVeine[0] * m.vol[i]) * m.phi[0][i])).toFixed(3); };
/** Ce que la page dit de la Morsure `c` avant de la confirmer : son fantôme, joué dans la partie `Q`, une copie de P (P ne change pas). */
export function annoncer(Q, P, c) {
  const m = mondeDe(Q); copierDans({ monde: m, region: new Uint8Array(m.N) }, P);
  attendreJeton(m, n => soumettre(m, { type: 'rappeler', epingle: n, org: 1 }), () => { avancer(m); m.evenements.length = 0; });
  const F = lancerFantome(Q, c, { mode: 'complet' }); do avancerFantome(F, 1e9); while (!F.fini || F.suite);
  for (let q = prendreTrame(Q); q; q = prendreTrame(Q)) rendreTrame(Q, q.buffer);
  ecrireFantome(Q, F); const q = prendreTrame(Q), v = creerLecteur().lire(q.buffer), defaut = defautPortee(v, c), t = defaut !== null ? texteLoin(v, c, defaut) : texteFantome(v, c), annonce = v.apercuActe[AA_Y] > 0 ? v.apercuActe[AA_K1] / 1000 : null;
  annulerFantome(F); rendreTrame(Q, q.buffer);
  return { annonce, dit: v.apercuActe[AA_RAISON] > 0 ? 'refus' : t.startsWith(MORSURE_TIENT) ? 'tient' : t === MORSURE_ARRIVE ? 'arrive' : defaut !== null ? 'loin' : null };
}
/** Une Morsure ratée `r` de RATES, rejouée. */
export function rejouerRatee(r, { duree = 150 } = {}) {
  const P = creerSeance({ lieux: LIEUX, lieu: 'contact', graine: r.graine }).partie(), m = mondeDe(P);
  // (S1-2c3, 186 i) comme il l'a jouée : ses Appels ne suivent pas les odeurs, et Azur rejoue ses ordres de ce jour-là, jusqu'au sien
  jouerSaPartie(P, r.tic, ordresAvant(r.graine, r.tic), { avancerPartie, soumettreJoueur, mondeDe, rendreAzur }, azurDe(r.graine));
  const un = () => avancerPartie(P, 1), jeton = () => attendreJeton(m, n => soumettreJoueur(P, { type: 'rappeler', epingle: n }), un), attente = jeton();
  const c = { type: 'mordre', cible: AZUR, x: r.mord[0], y: r.mord[1] }, vue = trameDe(m), loin = tropLoin(vue, c), S = essayer(P, c, duree);
  const l = { nom: r.nom, cible: r.mord, attente, loin, S, mord: S > 0 };
  if (!loin) return { ...l, appel: null, arrive: null, mordEnsuite: null, propose: null };
  const a = cibleAppelJusquici(vue, c); l.appel = a && [a.x, a.y]; l.arrive = null; l.mordEnsuite = null; l.propose = null;
  if (a === null) return l;
  soumettreJoueur(P, { type: 'appeler', x: a.x, y: a.y, typeAppel: a.typeAppel });
  for (let t = 1; t <= ARRIVEE; t++) {
    avancerPartie(P, 1); if (t % 5 !== 0) continue;
    // (S1-2c3, décision 168 e) quand l'écran propose [Mordre] : la proposition de propositions.js, lue comme lui toutes les cinq trames
    if (l.propose === null && proposer(trameDe(m), { jusquici: c }, { notions: ['morsure'] }) !== null) l.propose = t;
    if (l.arrive !== null) { if (l.propose !== null || t >= l.arrive + 10) break; continue; }
    if (t % 10 !== 0) continue;
    const ici = { ...c, ...prochaine(m, c.x, c.y) }; if (ici.x === undefined || tropLoin(trameDe(m), ici)) continue;
    l.arrive = t; l.mordEnsuite = essayer(P, ici, duree) > 0; if (l.propose !== null) break;
  }
  return l;
}
// la cellule d'Azur la plus proche de (x, y)
function prochaine(m, x, y) {
  let d = Infinity, r = {};
  for (let i = 0; i < m.N; i++) if (m.proprio[i] === AZUR) { const cx = i % m.L, cy = (i - cx) / m.L, e = Math.hypot(cx - x, cy - y); if (e < d) { d = e; r = { x: cx, y: cy }; } }
  return r;
}
/** Les cellules d'Azur vues que touche, par un pas ouvert, une cellule du joueur du même corps qu'un de ses cœurs : `[[i, j], …]`, j la sienne. */
function auContact(m) {
  const O = m.organismes[1], corps = new Set(O.etat.coeurs.filter(c => c.cellule >= 0).map(c => m.corps[c.cellule])), l = [];
  for (let i = 0; i < m.N; i++) {
    if (m.proprio[i] !== AZUR || O.revele[i] !== 1) continue;
    for (let d = 0; d < 8; d++) {
      const j = i + m.voisin[d]; if (m.proprio[j] !== 1 || !corps.has(m.corps[j]) || (d >= 4 && (m.mur[i + m.pasX[d]] || m.mur[i + m.pasY[d]]))) continue;
      l.push([i, j]); break;
    }
  }
  return l;
}
/** `points` Morsures au contact au plus, dans la partie d'écran de la graine `graine`. */
export function auContactDe(graine, { points = 10, duree = 150, fin = null } = {}) {
  const alea = tirage(1640 + graine), lignes = [], Q = creerPartie(LIEUX.contact, { graine }); avancerPartie(Q, 1);
  partieEcranJ2('contact', graine, { duree: fin, suivre: P => {
    const m = mondeDe(P); if (m.tic % PAS !== 0 || lignes.length >= points) return;
    const l = auContact(m); if (l.length === 0) return;
    const [i, j] = l[Math.floor(alea() * l.length)], x = i % m.L, c = { type: 'mordre', cible: AZUR, x, y: (i - x) / m.L }, S = essayer(P, c, duree);
    lignes.push({ graine, tic: m.tic, cible: [c.x, c.y], fausse: tropLoin(trameDe(m), c), rend: rend(m, i), ...annoncer(Q, P, c), S, mord: S > 0, maigre: !(m.phi[0][j] > 0.3) });
  } });
  return lignes;
}

// les vivres d'un seul cœur de l'organisme `o` ; null s'il est mort
const vivresDuCoeur = (m, o, c) => c === undefined || c.cellule < 0 ? null : vivres(m, { id: o, etat: { coeurs: [c] } });
/** Une baisse comptée, `avant` puis `apres` : le cœur d'avant garde `gardes` ; est-ce une perte à lui ? */
export const vraiePerte = (avant, gardes) => gardes === null || (avant - gardes >= CONDUITE.perte && 2 * (avant - gardes) > avant);
/** Les faims ouvertes par une baisse en une fois, dans la partie de la graine `graine` jouée par `joueur` ('ecran', ou un plan). */
export function faimsDe(graine, joueur = 'ecran', { fin = null } = {}) {
  const l = []; let bas = -1, avant = 0, rang = 0;
  partieEcranJ2('contact', graine, { duree: fin, decider: joueur === 'ecran' ? null : joueurDePlan(joueur), suivre: P => {
    const m = mondeDe(P), org = m.organismes[AZUR], f = org.etatJ2.faimCoupe, C = org.etat.coeurs, v = C.map(c => vivresDuCoeur(m, AZUR, c));
    if (f.bas >= 0 && bas < 0) { const gardes = v[rang] ?? null; l.push({ graine, joueur, tic: m.tic, avant: Math.round(avant), apres: Math.round(f.avant), gardes: gardes === null ? null : Math.round(gardes), vraie: vraiePerte(avant, gardes) }); }
    bas = f.bas; avant = f.avant; rang = 0;
    for (let h = 0; h < v.length; h++) if (v[h] !== null && (v[rang] === null || v[rang] === undefined || v[h] < v[rang])) rang = h;
  } });
  return l;
}

/** Le résumé : `vraies` ; `autreCoeur`, un autre cœur venu compter ; `autreAuDessus`, de ceux-là, ceux que la faim de 162 c (200 S ou moins) n'aurait pas dits. */
export const resumerFaims = l => ({ resume: true, mode: 'faims', faims: l.length, vraies: l.filter(o => o.vraie).length, autreCoeur: l.filter(o => !o.vraie).length, autreAuDessus: l.filter(o => !o.vraie && o.apres > CONDUITE.faim).length });

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [mode, ...args] = process.argv.slice(2), opt = (nom, def) => { const k = args.indexOf(nom); return k >= 0 ? args[k + 1] : def; }, json = args.includes('--json');
  const duree = Number(opt('--duree', 150));
  if (!['ratees', 'contact', 'faims'].includes(mode) || !(Number.isInteger(duree) && duree > 0)) { console.error('usage : node tools/sondes/ordre-164.mjs ratees|contact|faims [--points 100] [--graines 1-10] [--duree 150] [--json]'); process.exit(2); }
  const dire = o => console.log(JSON.stringify(o));
  if (mode === 'ratees') {
    const l = RATES.filter(r => r.mord).map(r => { const o = rejouerRatee(r, { duree }); if (json) dire(o); return o; });
    dire({ resume: true, mode, morsures: l.length, mordent: l.filter(o => o.mord).length, loin: l.filter(o => o.loin).length, sansRienDire: l.filter(o => !o.mord && !o.loin).length, fausses: l.filter(o => o.mord && o.loin).length,
      arrivent: l.filter(o => o.arrive !== null).length, proposees: l.filter(o => o.arrive !== null && o.propose !== null && Math.abs(o.propose - o.arrive) <= 10).length });
  } else if (mode === 'faims') {
    const [a, b] = opt('--graines', '1-20').split('-').map(Number), l = [];
    for (const j of opt('--joueurs', 'ecran,trancher').split(',')) for (let g = a; g <= (b ?? a); g++) for (const o of faimsDe(g, j)) { l.push(o); if (json) dire(o); }
    dire(resumerFaims(l));
  } else {
    const [a, b] = opt('--graines', '1-10').split('-').map(Number), N = Number(opt('--points', 100)), n = (b ?? a) - a + 1, l = [];
    for (let g = a; g <= (b ?? a) && l.length < N; g++) for (const o of auContactDe(g, { points: Math.ceil((N - l.length) / (a + n - g)), duree })) { l.push(o); if (json) dire(o); }
    const R = l.map(o => o.rend).sort((x, y) => x - y);
    dire({ resume: true, mode, points: l.length, rendMedian: R[R.length >> 1] ?? null, fausses: l.filter(o => o.fausse).length, mordent: l.filter(o => o.mord).length, maigres: l.filter(o => !o.mord && o.maigre).length, refusees: l.filter(o => o.dit === 'refus').length, muettes: l.filter(o => !o.mord && !o.dit).length, aTort: l.filter(o => o.mord && o.dit === 'tient').length, loinATort: l.filter(o => o.mord && o.dit === 'loin').length });
  }
}
