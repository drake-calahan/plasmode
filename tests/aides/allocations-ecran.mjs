// Mesure des allocations d'un redessin de l'écran (cahier du J1, arbitrage du 08/12, 1 h 00, point 1 : J1-21), lancée
// par tests/ecran-allocations.test.mjs dans un processus à part :
//   node --expose-gc --no-concurrent-recompilation --min-semi-space-size=64 tests/aides/allocations-ecran.mjs [redessins] [panneau]
//     [--debut 1000] [--sur centre|flocon] [--souris] [--route] [--relier] [--court]
// panneau : rien (tous fermés), « lecture » (la carte de lecture au doigt, avec sa loupe), « question » (« Remplacer quelle
// épingle ? ») ou « feuille » (la feuille du cœur, avec sa rangée de puces) : arbitrages du directeur sur le troisième
// contrôle du lot C (08/12, 3 h 30, point 2), un panneau ouvert tout le long des redessins. Les variantes du quatrième
// contrôle (08/12, 4 h 15, point 2) : `--debut` (la première des 100 trames gardées : 1 000 par défaut, 400 pour le début
// de partie), `--sur flocon` (la carte de lecture posée sur F1, en (67,5 ; 52), au lieu du centre de l'écran) et `--souris`
// (la lecture au survol de la souris, sans loupe, au lieu du doigt) ; `--court` : la ligne de mesure seule, sans le
// diagnostic par étapes (l'essai n'en lit pas plus).
// `--route` (contre-épreuve de S1-2c1, docs/v2/s1/contre-s1-2c1.md, D3) : trois Routes à la fois, sans panneau — l'une posée (sa ligne des
// champs 9 et 50 écrite dans chaque trame), l'une qui attend le tic suivant (etat().attendus), l'une tracée, la case [Route] armée : deux
// jalons posés, un troisième refusé et sa cause, le suivant sous la souris et sa bulle. Leurs chemins se refont toutes les dix trames,
// comme en jeu.
// La vue est réelle et change à chaque redessin : la partie d'Éveil du journal j1-01-g1 (graine 1) est jouée jusqu'au
// tic 1 000, puis 100 trames de suite (tics 1 000 à 1 099 : flocons tenus, Tronc, cœur et Lobe, jetons, verrou, flèche
// selon l'instant) sont gardées ; chaque redessin recopie la trame suivante dans le même tampon (comme la partie, qui
// écrit ses trames dans des tampons fixes), la relit, avance le temps d'affichage de 0,1 s, puis fait ce que fait
// ecran() de principal.js : actives() du suivi des premières apparitions, lentilles.dessiner (scene comprise),
// modeleHud et hud.image, avec la ligne du carnet de l'aparté du premier Tronc (sa puce) et une puce d'apparition.
// Une moitié des redessins se fait sans lentille, l'autre avec la lentille Flux (ses étiquettes). La toile est muette :
// ses méthodes ne font rien, mais createRadialGradient et measureText rendent un objet neuf à chaque appel, comme un
// navigateur ; le document est celui des tests (tests/aides/dom.mjs).
// Sortie : une ligne JSON { redessins, octets, parRedessin, ramassages, trame, chauffe } (octets de l'espace des objets
// jeunes, la sonde et la recopie de la trame retirées), puis une ligne par étape cumulée du redessin, pour le diagnostic.
// Lancer avec --min-semi-space-size=64 : l'espace jeune de départ (1 Mo) serait ramassé pendant la mesure.
import v8 from 'node:v8';
import { readFileSync } from 'node:fs';
import { PerformanceObserver } from 'node:perf_hooks';
import { creerPartie, avancerPartie, prendreTrame, rendreTrame } from '../../src/jeu/partie.js';
import { creerLecteur, EP_NUMERO, EP_X, EP_Y, EP_T0, EP_TYPE, EP_LARGEUR, EP_LIGNES, VIDE, TYPES_EPINGLE, OR_ORDRE, OR_DABORD, OR_JALON, OR_NB_JALONS, OR_X1, OR_SERVIE, OR_SEUIL, OR_TENU, OR_RESTE, OR_LARGEUR, PAS_X, PAS_Y, PAS_PAR_ENTIER } from '../../src/interface/lecteur-trame.js';
import { scene, creerLentilles } from '../../src/interface/lentilles.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../../src/interface/camera.js';
import { disposition, modeleHud, creerHud, creerEmergences } from '../../src/interface/hud.js';
import { etiquettesScene } from '../../src/interface/lentilles.js';
import { apercuRelier, passageLibre } from '../../src/interface/relier.js';
import { creerDocument } from './dom.mjs';
import { sansS1 } from '../../tools/moteurs/lieux-s1.js';

const ESPACE_JEUNE = v8.getHeapSpaceStatistics().findIndex(e => e.space_name === 'new_space');
const jeunes = () => v8.getHeapSpaceStatistics()[ESPACE_JEUNE].space_used_size;
const pause = ms => new Promise(r => setTimeout(r, ms));
const REDESSINS = Number(process.argv[2]) || 2000, TRAMES = 100, PANNEAU = process.argv[3]?.startsWith('--') ? '' : (process.argv[3] ?? '');
const option = (nom, defaut) => { const i = process.argv.indexOf(nom); return i < 0 ? defaut : process.argv[i + 1]; };
const DEBUT = Number(option('--debut', 1000)), SUR = option('--sur', 'centre'), SOURIS = process.argv.includes('--souris'), ROUTE = process.argv.includes('--route'), RELIER = process.argv.includes('--relier');
if (!['centre', 'flocon'].includes(SUR)) throw new Error(`--sur inconnu : ${SUR}`);
if (!['', 'lecture', 'question', 'feuille'].includes(PANNEAU)) throw new Error(`panneau inconnu : ${PANNEAU}`);

// ---------------------------------------------------------------- les trames
const lieu = sansS1(JSON.parse(readFileSync(new URL('../../src/logique/lieux/eveil.json', import.meta.url), 'utf8')));   // (journal d'avant S1)
const journal = JSON.parse(readFileSync(new URL('../donnees/j1-01-g1.json', import.meta.url), 'utf8')).journal;
const P = creerPartie(lieu, { graine: 1, journal });
avancerPartie(P, DEBUT, { auDela: true });
const gardees = [];
let prise = null;
while (gardees.length < TRAMES) {
  avancerPartie(P, 1, { auDela: true });
  const t = prendreTrame(P);
  if (t === null) continue;
  if (prise !== null) rendreTrame(P, prise.buffer);
  prise = t;
  gardees.push(new Uint8Array(t.buffer.slice(0)));
}
const tampon = new ArrayBuffer(gardees[0].byteLength), octetsTampon = new Uint8Array(tampon);
const lecteur = creerLecteur();

// ---------------------------------------------------------------- l'écran
const toileMuette = {
  width: 0, height: 0, style: {},
  getContext() { return ctx; },
};
const gradient = () => ({ addColorStop() {} });
const ctx = {
  canvas: toileMuette, font: '', fillStyle: '', strokeStyle: '', lineWidth: 1, lineCap: 'butt', lineJoin: 'miter', textAlign: 'start', textBaseline: 'alphabetic',
  setTransform() {}, clearRect() {}, fillRect() {}, beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, arc() {}, rect() {}, fill() {}, stroke() {},
  quadraticCurveTo() {}, strokeRect() {}, fillText() {}, setLineDash() {}, save() {}, restore() {}, translate() {}, scale() {}, drawImage() {},
  createRadialGradient: gradient, measureText: t => ({ width: 7.5 * t.length }),
};
const d = disposition(823, 707);
let vue = null;
octetsTampon.set(gardees[0]); vue = lecteur.lire(tampon);
const camera = creerCamera({ largeur: vue.W, hauteur: vue.H });
redimensionner(camera, 823, 707, d.marges); poserBoite(camera, { cx: 52, cy: 52, rayon: 50 });
const lentilles = creerLentilles({ toile: toileMuette, densite: () => 2 });
const doc = creerDocument();
const hud = creerHud({ document: doc, racine: doc.body, controle: { bouton: () => true } });
hud.disposer(823, 707);
const emergences = creerEmergences();
for (const g of gardees) { octetsTampon.set(g); emergences.trame(lecteur.lire(tampon), 0); }
const etat = { feuille: null, question: null, loupe: null, ruban: null, lecture: null, pause: false, vitesse: 1, lent: false, lentille: 0, palier: 0 };
// le panneau ouvert (les états que controle.js pose : la lecture au doigt au centre de l'écran, la question d'un Appel sans
// jeton libre, la feuille du cœur ouverte d'un toucher sur lui)
if (PANNEAU === 'lecture') {
  const point = option('--point', null)?.split(',').map(Number);   // un point d'écran donné, pour le diagnostic
  const p = point ? { x: point[0], y: point[1] } : SUR === 'flocon' ? versEcran(camera, 67.5, 52) : { x: 411, y: 353 };
  etat.lecture = { x: Math.floor(p.x), y: Math.floor(p.y), doigt: !SOURIS };
}
if (PANNEAU === 'question') etat.question = { x: 60, y: 52, typeAppel: 'etendue' };
if (PANNEAU === 'feuille') etat.feuille = { genre: 'coeur', rang: 0, x: 52, y: 52, leve: false, puces: [{ genre: 'coeur', rang: 0 }] };
// les trois Routes : ce que le contrôle dit de celle qu'on trace et de celle qui est partie, et la ligne de l'épingle posée
const POSEE = [[66, 40], [52, 28], [38, 40]], PARTIE = [[40, 64], [52, 76]], TRACEE = [[64, 66], [78, 52]];
if (ROUTE) Object.assign(etat, {
  arme: 'route', jalons: TRACEE, jalonRefuse: { rang: 3, x: 52, y: 1, cause: 'mur' }, attendus: [{ genre: 'appel', x: PARTIE[0][0], y: PARTIE[0][1], ordre: 'route', jalons: PARTIE }],   // (S1-2c3) un attendu nomme son ordre
  visee: { nom: 'route', x: 70, y: 40, mot: 'Jalon 3 : 12 cellules', refus: false, envoi: false, disque: 0, chemin: null },   // (sans chemin : la toile fait celui des jalons posés)
});
// (S1-2c3) `--relier` : le Cœur armé, ses cellules éclairées, un Relier qui attend le tic suivant et un Relier posé : quatorze pas droits, dont
// la partie n'a que quelques cellules (le reste en pointillés)
const BOUTS = [[52, 46], [52, 61]];
// le Relier parti : deux cellules du corps que la règle relierait, par un passage libre à chaque trame gardée (sans elles, le dessin n'aurait aucun passage à faire)
function bouts() {
  const W = vue.W, sien = []; for (let i = 0; i < vue.N; i++) if (vue.proprio[i] === 1) sien.push([i % W, Math.floor(i / W)]);
  const libre = c => gardees.every(g => { octetsTampon.set(g); return passageLibre(lecteur.lire(tampon), c); });
  for (const a of sien) for (const b of sien) {
    if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 6) continue;
    octetsTampon.set(gardees[0]); const p = apercuRelier(lecteur.lire(tampon), a, b);
    if (p.refus === null && libre(p.chemin)) return [a, b];
  }
  throw new Error('--relier : aucun passage à montrer');
}
const PARTI = RELIER ? bouts() : null;
if (RELIER) Object.assign(etat, {
  arme: 'coeur', jalons: [], jalonRefuse: null, attendus: [{ genre: 'appel', x: PARTI[0][0], y: PARTI[0][1], ordre: 'relier', jalons: PARTI }], visee: { nom: 'coeur', x: 52, y: 50, mot: 'Ton cœur ici', refus: false, envoi: false, disque: 0, chemin: null },
});
function poserRelier() {
  const E = vue.epingles, R = vue.ordres, b = rangRoute * EP_LARGEUR, o = rangRoute * OR_LARGEUR, pas = PAS_Y.findIndex((dy, q) => dy === 1 && PAS_X[q] === 0);
  E[b + EP_NUMERO] = 91; E[b + EP_X] = 52; E[b + EP_Y] = 46; E[b + EP_T0] = DEBUT; E[b + EP_TYPE] = TYPES_EPINGLE.relier;
  R[o + OR_ORDRE] = TYPES_EPINGLE.relier; R[o + OR_DABORD] = 0; R[o + OR_JALON] = 6; R[o + OR_NB_JALONS] = 14; R[o + OR_SEUIL] = 14; R[o + OR_SERVIE] = 2; R[o + OR_TENU] = 0; R[o + OR_RESTE] = 900;
  R[o + OR_X1] = BOUTS[0][0]; R[o + OR_X1 + 1] = BOUTS[0][1]; R[o + OR_X1 + 2] = BOUTS[1][0]; R[o + OR_X1 + 3] = BOUTS[1][1];
  for (let k = 0; k < 3; k++) R[o + OR_X1 + 4 + k] = 0;
  for (let k = 0; k < 15; k++) R[o + OR_X1 + 4 + Math.floor(k / PAS_PAR_ENTIER)] |= pas << (3 * (k % PAS_PAR_ENTIER));
}
let rangRoute = 0;
function poserRoute() {
  const E = vue.epingles, R = vue.ordres, b = rangRoute * EP_LARGEUR, o = rangRoute * OR_LARGEUR;
  E[b + EP_NUMERO] = 90; E[b + EP_X] = POSEE[1][0]; E[b + EP_Y] = POSEE[1][1]; E[b + EP_T0] = DEBUT; E[b + EP_TYPE] = TYPES_EPINGLE.route;
  R[o + OR_ORDRE] = TYPES_EPINGLE.route; R[o + OR_DABORD] = 0; R[o + OR_JALON] = 2; R[o + OR_NB_JALONS] = POSEE.length; R[o + OR_SERVIE] = 1;
  for (let k = 0; k < POSEE.length; k++) { R[o + OR_X1 + 2 * k] = POSEE[k][0]; R[o + OR_X1 + 2 * k + 1] = POSEE[k][1]; }
}
if (ROUTE || RELIER) for (const g of gardees) { octetsTampon.set(g); const E = lecteur.lire(tampon).epingles; for (let r = rangRoute; r < EP_LIGNES; r++) if (E[r * EP_LARGEUR + EP_NUMERO] !== VIDE) rangRoute = r + 1; }
if (rangRoute >= EP_LIGNES) throw new Error('--route : aucune ligne d\'épingle libre');
const vitesse = { choisie: 1, effective: null };
// l'aparté du premier Tronc, avec sa puce (la structure la plus ancienne de la trame), affiché tout le temps
const ligne = { cle: 'premierTronc', voix: 'aparte', texte: 'Un de ses chemins épaissit. Tout passe par lui.', debut: 0, fin: Infinity, puce: { identite: vue.structures[0] } };
const optionsLentilles = { largeur: 823, hauteur: 707, emergences: null };
const entreeHud = { vue: null, etat, ligne, temps: 0, vitesse, camera, disposition: d, emergences: null, etiquettes: [] };
const sortieHud = {};
let k = 0, temps = 0, ordres = null;   // `ordres` : ce que le dernier dessin montre des Routes (trace-ordres.js)

function trameSuivante() {
  octetsTampon.set(gardees[k % TRAMES]); k++;
  vue = lecteur.lire(tampon); temps += 0.1;
  if (ROUTE) poserRoute();
  if (RELIER) poserRelier();
}
function redessin() {
  trameSuivante();
  redessinSansTrame();
}
function redessinSansTrame() {
  const actives = emergences.actives(vue, temps, ligne);
  optionsLentilles.emergences = actives;
  const s = lentilles.dessiner(vue, etat, camera, optionsLentilles); ordres = s.ordres;
  entreeHud.vue = vue; entreeHud.temps = temps; entreeHud.emergences = actives; entreeHud.etiquettes = etiquettesScene(s, entreeHud.etiquettes, true);
  hud.image(modeleHud(entreeHud, sortieHud));
}

async function mesurer(pas, n) {
  for (let a = 0; a < 3000; a++) jeunes();
  if (globalThis.gc) globalThis.gc();
  await pause(20);
  let ramassages = 0;
  const obs = new PerformanceObserver(l => { ramassages += l.getEntries().length; });
  obs.observe({ entryTypes: ['gc'] });
  await pause(20);
  ramassages = 0;
  const j0 = jeunes();
  for (let a = 0; a < n; a++) pas(a, n);
  const j1 = jeunes(), j2 = jeunes();
  await pause(50);
  obs.disconnect();
  return { octets: j1 - j0 - (j2 - j1), ramassages };
}

// la chauffe : les deux lentilles, chaque trame plusieurs fois
const lentilleDe = (a, n) => { etat.lentille = a < n / 2 ? 0 : 1; };
for (let a = 0; a < 20 * TRAMES; a++) { lentilleDe(a, 20 * TRAMES); redessin(); }
for (let a = 0; a < 20 * TRAMES; a++) { lentilleDe(a, 20 * TRAMES); redessin(); }
// une première mesure sert encore de chauffe (le compilateur finit d'optimiser pendant elle : ses octets sont publiés à
// part, sous « chauffe ») ; la seconde est celle qui juge
const m0 = await mesurer((a, n) => { lentilleDe(a, n); redessin(); }, REDESSINS);
const m = await mesurer((a, n) => { lentilleDe(a, n); redessin(); }, REDESSINS);
// la trame recopiée seule (sans dessin), retirée du compte : elle n'est pas le redessin
const t = await mesurer(() => trameSuivante(), REDESSINS);
console.log(JSON.stringify({ panneau: PANNEAU || 'aucun', ...(ROUTE ? { route: [ordres.chemins.length, ordres.jalons.length] } : {}), ...(RELIER ? { relier: [ordres.chemins.filter(c => c.genre === 'attendue').length, ordres.chemins.filter(c => c.genre === 'passage').length, ordres.eclairees?.n ?? 0] } : {}), debut: DEBUT, ...(PANNEAU === 'lecture' ? { sur: SUR, doigt: !SOURIS, point: [etat.lecture.x, etat.lecture.y] } : {}), redessins: REDESSINS, octets: m.octets - t.octets, parRedessin: (m.octets - t.octets) / REDESSINS, ramassages: m.ramassages, trame: t.octets / REDESSINS, chauffe: (m0.octets - t.octets) / REDESSINS }));
if (process.argv.includes('--court')) process.exit(0);
// le diagnostic, par étapes cumulées du redessin (la trame recopiée à chaque appel, sa part retirée)
const etapes = [
  ['actives', () => { trameSuivante(); optionsLentilles.emergences = emergences.actives(vue, temps, ligne); }],
  ['+ lentilles.dessiner', () => { trameSuivante(); optionsLentilles.emergences = emergences.actives(vue, temps, ligne); lentilles.dessiner(vue, etat, camera, optionsLentilles); }],
  ['+ modeleHud', () => {
    trameSuivante(); const a = emergences.actives(vue, temps, ligne); optionsLentilles.emergences = a; const s = lentilles.dessiner(vue, etat, camera, optionsLentilles);
    entreeHud.vue = vue; entreeHud.temps = temps; entreeHud.emergences = a; entreeHud.etiquettes = etiquettesScene(s, entreeHud.etiquettes, true); modeleHud(entreeHud, sortieHud);
  }],
  ['+ hud.image', () => { trameSuivante(); redessinSansTrame(); }],
];
for (const [nom, f] of etapes) {
  for (const l of [0, 1]) {
    etat.lentille = l;
    for (let a = 0; a < 20 * TRAMES; a++) f();
    const r = await mesurer(f, REDESSINS);
    console.log(JSON.stringify({ etape: nom, lentille: l, parRedessin: Math.round((r.octets - t.octets) / REDESSINS * 10) / 10, ramassages: r.ramassages }));
  }
}
