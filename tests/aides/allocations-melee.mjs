// Mesure des allocations d'un redessin de la toile en pleine mêlée (décision 184 (g) du J3), lancée par tests/ecran-allocations.test.mjs dans un processus à part :
//   node --expose-gc --no-concurrent-recompilation --min-semi-space-size=128 --max-semi-space-size=128 tests/aides/allocations-melee.mjs [--debut 1440]
// La contre-épreuve de S1-2e (docs/v2/s1/contre-s1-2e.md, défaut 7) l'a trouvé : la mesure d'Éveil (allocations-ecran.mjs) n'a ni rivale, ni combat, ni cause
// écrite. Ici, la partie du quatrième joueur neuf à Premier contact, graine 13, cent trames de suite (2:24 à 2:34) à 1400 × 966 : six mots par image, la
// flèche du cœur, les restes gris. (Décision 186 i : c'est la fenêtre qui en écrit le plus dans sa vraie partie, Azur rendant ses ordres ; forme d'avant : 3:32,
// cinq mots sous la conduite d'Azur d'alors, trois et demi dans la vraie partie.) Même méthode : trames gardées, relues dans un tampon fixe ; toile muette ; aucun ramassage pendant la mesure.
// Sortie : une ligne JSON { trames, mots (par image), meme (octets par redessin de la même trame, comme les images d'un tic), neuve (une trame neuve à
// chaque image, la relecture retirée), ramassages }.
// (T2b-4, décision 206) `--signes` : l'image de la vraie page d'aujourd'hui, les mots de la carte remplacés par ses signes (signes.js), et leur première phrase (premieres.js) à chaque
// trame neuve ; `signes` : les marques montrées par image.
import v8 from 'node:v8';
import { PerformanceObserver } from 'node:perf_hooks';
import { prendreTrame, rendreTrame } from '../../src/jeu/partie.js';
import { creerLecteur } from '../../src/interface/lecteur-trame.js';
import { creerRessenti } from '../../src/interface/ressenti.js';
import { creerCamera, poserBoite, redimensionner } from '../../src/interface/camera.js';
import { creerLentilles } from '../../src/interface/lentilles.js';
import { disposition } from '../../src/interface/hud.js';
import { creerSignes } from '../../src/interface/signes.js';
import { creerPremieres } from '../../src/interface/premieres.js';
import { rejouerNeuf } from './rejeu-neuf.mjs';

const ESPACE_JEUNE = v8.getHeapSpaceStatistics().findIndex(e => e.space_name === 'new_space'), jeunes = () => v8.getHeapSpaceStatistics()[ESPACE_JEUNE].space_used_size;
const pause = ms => new Promise(r => setTimeout(r, ms)), rang = process.argv.indexOf('--debut'), DEBUT = rang < 0 ? 1440 : Number(process.argv[rang + 1]), TRAMES = 100, MESURES = 400;

const gardees = [], modeles = [], premier = creerLecteur(), ressenti = creerRessenti();
rejouerNeuf(13, { joueur: 'd', fin: DEBUT + TRAMES + 1, suivre(m, P) {
  const t = prendreTrame(P), v = premier.lire(t.buffer); ressenti.trame(v);
  if (v.tic >= DEBUT && gardees.length < TRAMES) { gardees.push(new Uint8Array(t.buffer.slice(0))); modeles.push(structuredClone(ressenti.modele)); }
  rendreTrame(P, t.buffer);
} });

const rien = () => {}, gradient = () => ({ addColorStop() {} });
const ctx = { canvas: null, font: '', fillStyle: '', strokeStyle: '', lineWidth: 1, lineCap: 'butt', lineJoin: 'miter', textAlign: 'start', textBaseline: 'alphabetic', globalAlpha: 1,
  createRadialGradient: gradient, createLinearGradient: gradient, measureText: t => ({ width: 7.5 * t.length }) };
for (const k of ['setTransform', 'clearRect', 'fillRect', 'strokeRect', 'beginPath', 'closePath', 'moveTo', 'lineTo', 'arc', 'quadraticCurveTo', 'bezierCurveTo', 'fill', 'stroke', 'fillText', 'strokeText', 'setLineDash', 'save', 'restore', 'translate', 'scale', 'drawImage']) ctx[k] = rien;
const toile = { width: 0, height: 0, style: {}, getContext: () => ctx }; ctx.canvas = toile;

const tampon = new ArrayBuffer(gardees[0].byteLength), octets = new Uint8Array(tampon), lecteur = creerLecteur();
octets.set(gardees[0]);
let vue = lecteur.lire(tampon), k = 0;
const d = disposition(1400, 966, { u1: true, j2: true }), camera = creerCamera({ largeur: vue.W, hauteur: vue.H, j2: true });
redimensionner(camera, 1400, 966, d.marges); poserBoite(camera, { cx: 57, cy: 57.5, rayon: 50 });
const lentilles = creerLentilles({ toile, densite: () => 1 }), etat = { lentille: 0, lame: false }, options = { largeur: 1400, hauteur: 966, echelle: d.e, u1: true, ressenti: modeles[0] };
const suivante = () => { octets.set(gardees[k % TRAMES]); options.ressenti = modeles[k % TRAMES]; k++; vue = lecteur.lire(tampon); };
const AVEC = process.argv.includes('--signes'), signes = AVEC ? creerSignes() : null, premieres = AVEC ? creerPremieres() : null, m = { emergences: [], bulle: null }, entree = { vue, camera, d, m, s: null, modele: null, mots: [] }; let temps = 0;
if (AVEC) options.muets = signes.muets;
const meme = () => {
  const s = lentilles.dessiner(vue, etat, camera, options); if (!AVEC) return s;
  entree.vue = vue; entree.s = s; entree.modele = options.ressenti; signes.image(ctx, entree); premieres.avancer(temps += 16); return s;
};
const neuve = () => { suivante(); if (AVEC) premieres.trame(vue.tic, temps, signes); return meme(); };

async function mesurer(pas) {
  for (let a = 0; a < 3000; a++) jeunes();
  globalThis.gc(); await pause(20);
  let ramassages = 0; const o = new PerformanceObserver(x => { ramassages += x.getEntries().length; }); o.observe({ entryTypes: ['gc'] }); await pause(20); ramassages = 0;
  const a0 = jeunes(); for (let a = 0; a < MESURES; a++) pas(); const a1 = jeunes(), a2 = jeunes();
  await pause(50); o.disconnect();
  return { octets: (a1 - a0 - (a2 - a1)) / MESURES, ramassages };
}
for (let a = 0; a < 40 * TRAMES; a++) neuve();
await mesurer(neuve);
const N = await mesurer(neuve), S = await mesurer(suivante);
let mots = 0, marques = 0; for (let a = 0; a < TRAMES; a++) { mots += neuve().ressenti.etiquettes.length; if (AVEC) marques += signes.pose.length; }
for (let a = 0; a < 2000; a++) meme();
const M = await mesurer(meme);
console.log(JSON.stringify({ trames: gardees.length, mots: mots / TRAMES, signes: marques / TRAMES, meme: Math.round(M.octets), neuve: Math.round(N.octets - S.octets), ramassages: N.ramassages + M.ramassages }));
