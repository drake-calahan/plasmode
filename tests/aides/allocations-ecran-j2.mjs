// Mesure des allocations d'un redessin de l'écran du J2 (src/interface/ecran-j2.js, image), lancée par
// tests/ecran-j2.test.mjs dans un processus à part (contre-épreuve du lot C2 : « un redessin n'alloue rien », principal.js) :
//   node --expose-gc --no-concurrent-recompilation --min-semi-space-size=64 tests/aides/allocations-ecran-j2.mjs <variante> [redessins]
// variante : aucun (marqueur, Pouls et Lame, toile du J2), decisions (la feuille d'une structure et ses décisions), pouls (le
// panneau Pouls ouvert, trois rangées), pioche (l'écran de la pioche, une carte au focus). Le modèle est fait une fois
// (modeleHud n'est pas mesuré ici : J1-21 le mesure) ; la vue est celle de Premier contact, partie du Scripté, graine 1, au
// tic 1 800, avec sa caméra au paysage. La toile est muette (ses méthodes ne font rien). Sortie : une ligne JSON
// { variante, redessins, octets, parRedessin, ramassages }.
import v8 from 'node:v8';
import { readFileSync } from 'node:fs';
import { PerformanceObserver } from 'node:perf_hooks';
import { creerPartie, avancerPartie, prendreTrame } from '../../src/jeu/partie.js';
import { creerLecteur } from '../../src/interface/lecteur-trame.js';
import { creerCamera, redimensionner, poserBoite } from '../../src/interface/camera.js';
import { creerHud, panneauPouls, piocheModele } from '../../src/interface/hud.js';
import { creerEcranJ2 } from '../../src/interface/ecran-j2.js';
import { creerDocument } from './dom.mjs';
import { sansS1 } from '../../tools/moteurs/lieux-s1.js';

const VARIANTE = process.argv[2] || 'aucun', REDESSINS = Number(process.argv[3]) || 2000;
if (!['aucun', 'decisions', 'pouls', 'pioche'].includes(VARIANTE)) throw new Error(`variante inconnue : ${VARIANTE}`);
const ESPACE_JEUNE = v8.getHeapSpaceStatistics().findIndex(e => e.space_name === 'new_space');
const jeunes = () => v8.getHeapSpaceStatistics()[ESPACE_JEUNE].space_used_size;

const lire = f => JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8'));
const lieu = sansS1(lire('../../src/logique/lieux/contact.json')), journal = lire('../donnees/j2-contact-g1.json').journal;
const P = creerPartie(lieu, { graine: 1, journal });
avancerPartie(P, 1800, { auDela: true });
let t = null;
for (let k = 0; t === null && k < 10; k++) { avancerPartie(P, 1, { auDela: true }); t = prendreTrame(P); }
const vue = creerLecteur().lire(t.buffer);
const camera = creerCamera({ largeur: vue.W, hauteur: vue.H, j2: true });

const document = creerDocument(), controle = { bouton: () => true };
const hud = creerHud({ document, racine: document.body, controle });
const ecran = creerEcranJ2({ document, hud: hud.racine, controle, actions: { progression: () => 0 } });
hud.disposer(823, 707);
const d = ecran.disposer(823, 707);
redimensionner(camera, 823, 707, d.marges); poserBoite(camera, { cx: vue.W / 2, cy: vue.H / 2, rayon: vue.W / 2 - 2 });
// la toile muette : un contexte dont les méthodes ne font rien (le contexte factice de dom.mjs note ses appels ; un Proxy
// ferait une fonction neuve à chaque lecture, que la mesure compterait)
const rien = () => {};
const muet = { setTransform: rien, clearRect: rien, fillRect: rien, beginPath: rien, arc: rien, fill: rien, stroke: rien, moveTo: rien,
  lineTo: rien, setLineDash: rien, fillText: rien, fillStyle: '', strokeStyle: '', lineWidth: 1, font: '', textAlign: '', textBaseline: '' };
const chercher = (e, role) => { for (const c of e.children ?? []) { if (c.getAttribute && c.getAttribute('data-role') === role) return c; const r = chercher(c, role); if (r) return r; } return null; };
chercher(hud.racine, 'couches-j2').contexte = muet;

const notions = ['appel', 'cran', 'poussee', 'rendre', 'coupe', 'morsure', 'traiter', 'curiosite', 'garde'];
const m = {
  boutons: { pouls: true, lame: true, lameArmee: false }, menace: { genre: 'vigilance', texte: 'Vigilance 6/6' },
  feuille: VARIANTE === 'decisions' ? { genre: 'structure', decisions: [{ nom: 'retracter', texte: 'Rétracter' }, { nom: 'trancher', texte: 'Trancher' }] } : null,
  pouls: VARIANTE === 'pouls' ? panneauPouls(vue, notions) : null,
  fantome: false,
  pioche: VARIANTE === 'pioche' ? { ...piocheModele(vue, d, { focus: 0 }), cartes: [0, 1, 2, 3].map(k => ({ k, x: 20 + 200 * k, y: 140, l: 190, h: 420, nom: `Carte ${k}`, fantome: k < 3 })) } : null,
};
const etat = { feuille: null, question: null, loupe: null, lentille: 0, pause: false };
const options = { solidite: 2, carteResultat: null };

// chauffe : 5 000 redessins (une minute et demie de page à 60 images par seconde) ; à 500, les fonctions des couches
// (lentilles.js, camera.js) appelées deux fois par redessin tournaient encore sans être compilées, et leurs nombres
// en boîte comptaient pour 280 octets par redessin
for (let k = 0; k < 5000; k++) ecran.image(m, vue, camera, etat, options);
let ramassages = 0;
const obs = new PerformanceObserver(l => { ramassages += l.getEntries().length; });
obs.observe({ entryTypes: ['gc'] });
globalThis.gc(); globalThis.gc();
await new Promise(r => setTimeout(r, 50));
ramassages = 0;
const avant = jeunes();
for (let k = 0; k < REDESSINS; k++) ecran.image(m, vue, camera, etat, options);
const apres = jeunes();
await new Promise(r => setTimeout(r, 50));
obs.disconnect();
const octets = Math.max(0, apres - avant);
console.log(JSON.stringify({ variante: VARIANTE, redessins: REDESSINS, octets, parRedessin: octets / REDESSINS, ramassages }));
