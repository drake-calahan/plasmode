// I8 (cahier du jalon 2, § 7.9, tâche 9) : les trames des parties du Scripté, pour les passages finaux de J2-55, J2-57
// et J2-58. Une partie est rejouée par son journal (tests/donnees/j2-<lieu>-g<n>.json, lot L) ; chaque trame publiée est
// lue par le lecteur de l'écran, comme sur la page. On en garde des copies à des instants choisis (états de J2-55) et l'on
// passe chaque vue à `chaqueTic` (J2-58). Les cibles de J2-55 sont lues dans la vue seule (champs 9, 15, 24, 32 et 3) :
// épingles du joueur et des rivales, structures mises en scène par leur puce, structures d'une autre souche, cellules d'une
// rivale loin de toute puce, épingle et cœur, Lame en travers d'une structure du joueur et d'un pont d'une rivale, cartes
// de la pioche (celle de la fin de La lampe), crans du panneau Pouls.
import { readFileSync } from 'node:fs';
import { creerPartie, avancerPartie, prendreTrame, rendreTrame } from '../../src/jeu/partie.js';
import { creerLecteur, ST_NUMERO, ST_TYPE, ST_X, ST_Y, ST_LARGEUR, ST_LIGNES, VIDE, TYPES_STRUCTURE } from '../../src/interface/lecteur-trame.js';
import { epinglesRivales, structuresAutres } from '../../src/interface/vue-ecran.js';
import { observer } from '../../src/interface/observer.js';
import { enScene } from '../../src/interface/selection.js';
import { creerCamera, redimensionner, poserBoite } from '../../src/interface/camera.js';
import { disposition, cartesPioche, cransPouls } from '../../src/interface/hud.js';
import { toucherCibleJ2, ECRANS } from './touchers-j2.mjs';
import { BRUITS } from './touchers.mjs';
import { sansS1 } from '../../tools/moteurs/lieux-s1.js';

const lireJSON = u => JSON.parse(readFileSync(u, 'utf8'));
const donnees = nom => lireJSON(new URL(`../donnees/${nom}.json`, import.meta.url));
const lieuDe = nom => sansS1(lireJSON(new URL(`../../src/logique/lieux/${nom}.json`, import.meta.url)));   // (les journaux ont été enregistrés avant S1)

/**
 * Les parties du Scripté des passages finaux : celles des graines 1 à 3 qui montrent, à elles trois, le plus de premières
 * apparitions du J2 (relevé du rapport I8 : Le détour g2 : Pont, Veine en déclin, Charnière, Anneau, Fourche, Empreinte ;
 * Premier contact g3 : Pont, Charnière, Fourche, Veine en déclin, Empreinte, et Azur ; La lampe g2 jusqu'à sa pioche).
 * `fin` : le dernier tic rejoué (null : la partie entière).
 */
export const PARTIES_SCRIPTE = Object.freeze([
  Object.freeze({ fichier: 'j2-detour-g2', fin: 4400 }),
  Object.freeze({ fichier: 'j2-contact-g3', fin: 2900 }),
  Object.freeze({ fichier: 'j2-lampe-g2', fin: null }),
]);

/**
 * Rejoue une partie du Scripté. `instants` : le nombre d'états gardés (copies de trames), aux tics répartis également
 * dans la partie ; `chaqueTic(vue, tic)` : chaque trame lue. Rend `{ nom, lieu, W, H, boite, etats: [{ tic, vue }],
 * derniere }` (derniere : la vue de la dernière trame, celle où la pioche de La lampe est ouverte).
 */
export function rejouerScripte({ fichier, fin }, { instants = 10, chaqueTic = null } = {}) {
  const b = donnees(fichier), lieu = lieuDe(b.lieu), n = fin === null ? b.duree : Math.min(fin, b.duree);
  const P = creerPartie(lieu, { graine: b.graine, journal: b.journal }), lecteur = creerLecteur();
  const voulus = new Set();
  for (let k = 0; k < instants; k++) voulus.add(Math.round(n * (k + 1) / (instants + 1)));
  const etats = [];
  let derniere = null;
  for (let t = 0; t < n; t++) {
    avancerPartie(P, 1);
    const prise = prendreTrame(P);
    if (prise === null) continue;
    if (chaqueTic !== null) chaqueTic(lecteur.lire(prise.buffer), t);
    if (voulus.has(t)) etats.push({ tic: t, vue: creerLecteur().lire(prise.buffer.slice(0)) });
    if (t === n - 1) derniere = creerLecteur().lire(prise.buffer.slice(0));
    rendreTrame(P, prise.buffer);
  }
  const boite = lieu.murs.boiteRonde;
  return { nom: fichier, lieu: b.lieu, W: lieu.largeur, H: lieu.hauteur, boite: { cx: boite.cx, cy: boite.cy, rayon: boite.rayon }, etats, derniere };
}

/** La caméra J2 d'un écran sur la maille d'un lieu, disposition du J2 posée, au palier × 1 de la boîte du lieu. */
export function cameraLieu(ecran, partie) {
  const [L, H] = ECRANS[ecran], d = disposition(L, H, { j2: true }), camera = creerCamera({ largeur: partie.W, hauteur: partie.H, j2: true });
  redimensionner(camera, L, H, d.marges);
  poserBoite(camera, partie.boite);
  return { camera, d };
}

const loinDe = (x, y, points, r) => points.every(p => (p.x - x) ** 2 + (p.y - y) ** 2 > r * r);

/**
 * Les cibles d'une vue d'une partie du Scripté (voir l'en-tête), `{ genre, …, x, y, voulu }` comme ciblesJ2 de
 * touchers-j2.mjs. `pioche` : la vue de la pioche ouverte (ses cartes), ou null.
 */
export function ciblesScripte(vue, d, pioche) {
  const o = observer(vue, { j2: true }), cibles = [], puces = [];
  for (const e of o.epingles) { cibles.push({ genre: 'epingle', numero: e.numero, x: e.x + 0.5, y: e.y + 0.5, voulu: 'feuille' }); puces.push(e); }
  const I = epinglesRivales(vue);
  for (let r = 0; r < I.n; r++) { const l = I.lignes[r]; cibles.push({ genre: 'epingleRivale', org: l.org, rang: r, x: l.x + 0.5, y: l.y + 0.5, voulu: 'feuille' }); puces.push({ x: l.x, y: l.y }); }
  const S = vue.structures;
  let premiere = null;
  for (let r = 0; r < ST_LIGNES; r++) {
    const b = r * ST_LARGEUR, numero = S[b + ST_NUMERO];
    if (numero === VIDE || !enScene(S[b + ST_TYPE])) continue;
    const c = { genre: 'structure', numero, t: S[b + ST_TYPE] & 15, x: S[b + ST_X] + 0.5, y: S[b + ST_Y] + 0.5, voulu: 'feuille' };
    cibles.push(c); puces.push({ x: S[b + ST_X], y: S[b + ST_Y] });
    if (premiere === null) premiere = c;
  }
  const A = structuresAutres(vue);
  let pont = null;
  for (let r = 0; r < A.n; r++) {
    const l = A.lignes[r];
    cibles.push({ genre: 'structureAutre', org: l.org, numero: l.numero, x: l.x + 0.5, y: l.y + 0.5, voulu: 'feuille' }); puces.push({ x: l.x, y: l.y });
    const n = Math.hypot(l.nx, l.ny);
    if (pont === null && l.t === TYPES_STRUCTURE.pont && n > 0) pont = { x: l.x + 0.5, y: l.y + 0.5, nx: l.nx / n, ny: l.ny / n, org: l.org };
  }
  for (const c of o.coeur ? [o.coeur] : []) puces.push({ x: c.x, y: c.y });
  // trois cellules d'une rivale, à plus de 6 cellules de toute puce, épingle et cœur (réparties dans l'ordre des indices)
  const cellules = [];
  for (let i = 0; i < vue.W * vue.H; i++) {
    const p = vue.proprio[i], x = i % vue.W, y = (i - x) / vue.W;
    if (p >= 2 && p <= 4 && loinDe(x, y, puces, 6)) cellules.push({ org: p, x, y });
  }
  for (let k = 1; k <= 3 && cellules.length > 0; k++) { const c = cellules[Math.floor(cellules.length * k / 4)]; cibles.push({ genre: 'rivale', org: c.org, x: c.x + 0.5, y: c.y + 0.5, voulu: 'feuille' }); }
  if (premiere !== null) cibles.push({ genre: 'lame', sur: 'structure', numero: premiere.numero, x: premiere.x, y: premiere.y, voulu: 'couper', cible: 1 });
  if (pont !== null) cibles.push({ genre: 'lame', sur: 'pont', x: pont.x, y: pont.y, nx: pont.nx, ny: pont.ny, voulu: 'couper', cible: pont.org });
  if (pioche !== null) {
    const nombre = observer(pioche, { j2: true }).pioche.nombre;
    cartesPioche(d, nombre, 0).forEach(c => cibles.push({ genre: 'carte', k: c.k, rect: c, nombre, voulu: 'carte' }));
  }
  cransPouls(d, ['cran', 'curiosite', 'garde']).forEach(c => cibles.push({ genre: 'cran', parametre: c.parametre, valeur: c.valeur, rect: c, voulu: 'regler' }));
  return cibles;
}

/**
 * Les touchers d'une graine de J2-55 sur les parties du Scripté : la partie (graine − 1) mod 3, ses états, `parVue`
 * touchers par état sur une cible tirée parmi les siennes, bruit `bruit` (BRUITS). Même bilan que toucherGraineJ2.
 */
export function toucherGraineScripte(graine, alea, ecran, parties, pioche, { parVue = 10, bruit = 'carre' } = {}) {
  const partie = parties[(graine - 1) % parties.length], { camera, d } = cameraLieu(ecran, partie), modele = BRUITS[bruit];
  const bilan = { n: 0, ouvre: 0, atteint: 0, loupes: 0, mauvaisType: 0, parGenre: {}, echecs: [] };
  partie.etats.forEach((entree, instant) => {
    const cibles = ciblesScripte(entree.vue, d, pioche);
    for (let k = 0; k < parVue; k++) {
      const cible = cibles[alea.entier(cibles.length)], [bx, by] = modele.tirer(alea), [lx, ly] = modele.tirer(alea);
      const r = toucherCibleJ2(camera, d, { vue: entree.vue, pioche }, cible, bx, by, lx, ly, { boite: partie.boite });
      const g = bilan.parGenre[cible.genre] ??= { n: 0, ouvre: 0, atteint: 0, loupes: 0 };
      bilan.n++; g.n++;
      if (r.ouvre) { bilan.ouvre++; g.ouvre++; } else bilan.echecs.push({ partie: partie.nom, tic: entree.tic, instant, cible: { genre: cible.genre, numero: cible.numero, k: cible.k }, bx, by, atteint: r.atteint, type: r.type });
      if (r.atteint) { bilan.atteint++; g.atteint++; }
      if (r.loupe) { bilan.loupes++; g.loupes++; }
      if (r.type !== 'rien' && r.type !== cible.voulu) bilan.mauvaisType++;
    }
  });
  return bilan;
}
