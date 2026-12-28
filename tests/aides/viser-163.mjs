// Aide des essais de la décision 163, lot A (viser juste) : un contrôle sur une vraie trame, avec la peau courbée de la partie
// (camera.ondes), à la souris ou au doigt. Les sept trames de tests/donnees/viser-163.json sortent des deux parties du quatrième
// joueur neuf (docs/v2/s1/neuf-s1-1-d.md), rejouées au tic de chacun de ses ordres ratés, à sa caméra.
import { readFileSync } from 'node:fs';
import { creerControle } from '../../src/interface/controle.js';
import { creerCamera, redimensionner, poserBoite, pointVise, versEcran } from '../../src/interface/camera.js';
import { creerLecteur } from '../../src/interface/lecteur-trame.js';
import { creerHud, disposition, modeleHud } from '../../src/interface/hud.js';
import { creerEcranJ2 } from '../../src/interface/ecran-j2.js';
import { creerLentilles } from '../../src/interface/lentilles.js';
import { creerRessenti } from '../../src/interface/ressenti.js';
import { ecarterDuCoeur } from '../../src/interface/signes.js';
import { Peau } from '../../src/v2/peau.js';
import { GI_LARGEUR, EP_LARGEUR, CO_LARGEUR, CE_LARGEUR, CE_SAT, SAT_LAMBEAU, TA_LARGEUR, IA_LARGEUR } from '../../src/logique/trame-format.js';
import { fabriquerTrame } from './fabrique-trame.mjs';
import { codeAzur } from './gestes-s1.mjs';
import { creerDocument, role } from './dom.mjs';

export const NOTIONS = ['appel', 'cran', 'poussee', 'rendre', 'coupe', 'morsure', 'traiter', 'curiosite', 'priorite', 'tenir'];
export const RATES = JSON.parse(readFileSync(new URL('../donnees/viser-163.json', import.meta.url), 'utf8'));
export const [L, H] = [1400, 966], DISPO = disposition(L, H, { j2: true, u1: true });

const CELL = 8, peaux = new Map();
/** Les ondes de la peau de la graine `graine` sur une maille W × H, comme la page les donne à la caméra. */
export function ondesDe(graine, W = 104, Hm = 104) {
  const cle = `${graine} ${W} ${Hm}`;
  if (!peaux.has(cle)) peaux.set(cle, new Peau({ W, H: Hm, cell: CELL, agents: 1024, finesse: 1, graine }));
  const p = peaux.get(cle);
  return {
    versLogique: (x, y) => { const l = p.versLogique(x * CELL, y * CELL); return [l[0] / CELL, l[1] / CELL]; },
    versAffiche: (x, y) => { const a = p.versEcran(x * CELL, y * CELL); return [a[0] / CELL, a[1] / CELL]; },
  };
}

/** Une vue relue d'une trame écrite par `description` (fabrique-trame.mjs) ; `lignes` : gisements, epingles et coeurs en colonnes. */
export function vueDe(description, lignes = {}) {
  const v = creerLecteur().lire(fabriquerTrame(description));
  for (const [nom, l] of [['gisements', GI_LARGEUR], ['epingles', EP_LARGEUR], ['coeurs', CO_LARGEUR]]) (lignes[nom] ?? []).forEach((t, r) => { for (let k = 0; k < l && k < t.length; k++) v[nom][r * l + k] = t[k]; });
  return v;
}
/** (T2b-1b) Les cellules `gris` ([x, y] ou indices) de `vue` sont des restes : coupées de tout cœur (champ 2, SAT_LAMBEAU). Rend `vue`. */
export function griser(vue, gris) {
  for (const c of gris) vue.cellules[CE_LARGEUR * (Array.isArray(c) ? c[1] * vue.W + c[0] : c) + CE_SAT] = SAT_LAMBEAU;
  return vue;
}
/** (T2b-1b) Les trois gestes du sixième joueur neuf qui voulaient un Appel et ont eu Azur (docs/v2/s1/neuf-s1-1-f.md), relevés sur sa page. */
export const GESTES_F = JSON.parse(readFileSync(new URL('../donnees/viser-192.json', import.meta.url), 'utf8'));
/** La vue d'un geste `e` de GESTES_F, restes gris, odeurs et épingles d'Azur compris. */
export function vueGeste(e) {
  const vue = griser(vueRatee(e), e.gris);
  e.taches.forEach((t, r) => t.forEach((q, k) => { vue.taches[r * TA_LARGEUR + k] = q; }));
  e.annonces.forEach((t, r) => t.forEach((q, k) => { vue.intentionsAutres[r * IA_LARGEUR + k] = q; }));
  return vue;
}
/** La vue d'un ordre raté `e` de RATES. */
export function vueRatee(e, { libres = 1 } = {}) {
  const proprio = new Uint8Array(e.W * e.H);
  for (let k = 0, i = 0; k < e.proprio.length; k += 2) { proprio.fill(e.proprio[k], i, i + e.proprio[k + 1]); i += e.proprio[k + 1]; }
  const compte = o => proprio.reduce((n, p) => n + (p === o ? 1 : 0), 0);
  return vueDe({ W: e.W, H: e.H, proprio, revele: true, tic: e.tic, jetons: { libres }, j2: codeAzur(compte(1), compte(2)) }, e);
}

/**
 * Les deux toiles de la page qui écrivent sur la carte (lentilles.js, puis ecran-j2.js), dessinées une fois pour `vue` et `camera` comme
 * la page les dessine : `{ scene, azur, mots, ecrits, arcs }` (`arcs` : chaque cercle de la toile de l'écran du J2). `ecrits` : chaque mot tracé, `{ texte, x, y }` à son centre, relevé sur les
 * appels faits aux toiles (il ne dépend pas de ce que le contrôle en lit). `modele` : complète le modèle du ressenti avant la pose. `ouvert` : les
 * places que la toile évite (la feuille ouverte). `signes` (T2b-4, 206) : ceux de la page, dessinés après les deux toiles ; leurs mots muets le sont.
 */
export function pageDe(vue, camera, { etat = {}, emergences = [], solidite = 0, besoins = false, modele = null, ouvert = [], signes = null } = {}) {
  const document = creerDocument(), controle = { bouton: () => true, etat: () => ({}) }, e = { lentille: 0, ...etat }, ecrits = [];
  const noter = ctx => { for (const a of ctx.appels) if (a[0] === 'fillText') ecrits.push({ texte: a[1], x: a[2], y: a[3] }); };
  const toile = document.createElement('canvas'), ctx = toile.getContext('2d'), ressenti = creerRessenti();
  ctx.measureText = t => ({ width: 8 * t.length });
  ressenti.trame(vue); if (modele) modele(ressenti.modele);
  // (décision 164 d) les deux toiles à la même échelle, celle de la taille de l'écran, comme la page (principal.js, entreeLentilles.echelle) ;
  // avant, la surcouche à 1 et l'écran du J2 à celle de 1400 × 966, 1,35
  // (S1-2c2) sous u1 là où la page l'est : le portrait de l'acte I ne l'est pas (avant : partout, et l'ordre de priorité s'y jugeait à tort)
  const hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle }), taille = [camera.largeurEcran, camera.hauteurEcran], D = disposition(...taille, { u1: true, j2: true });
  hud.disposer(...taille, { u1: true, j2: true }); ecran.disposer(...taille, { u1: true, j2: true });
  if (signes !== null) ecarterDuCoeur(camera, vue, e, ressenti.modele, -1, D.e, { x: 0.5, y: 0.5, l: 0.5, h: 0.5 });   // (260 a, 4)
  const scene = creerLentilles({ toile, densite: () => 1 }).dessiner(vue, e, camera, { largeur: taille[0], hauteur: taille[1], echelle: D.e, u1: D.u1 === true, emergences, ressenti: ressenti.modele, eviterRessenti: ouvert, muets: signes?.muets ?? null });
  noter(ctx);
  const J2 = role(hud.racine, 'couches-j2').getContext('2d'); J2.appels.length = 0;
  ecran.image({ boutons: { pouls: false, lame: false, lameArmee: false }, menace: null, feuille: null, pouls: null, fantome: null, pioche: null }, vue, camera, e, { solidite, besoins, muets: signes?.muets ?? null });
  if (signes !== null) signes.image(ecran.contexte(), { vue, camera, d: D, m: { emergences }, s: scene, modele: ressenti.modele, mots: ecran.mots(), noter: ecran.noter });
  noter(J2);
  return { scene, azur: scene.azur ?? null, mots: typeof ecran.mots === 'function' ? ecran.mots() : null, ecrits, arcs: J2.appels.filter(a => a[0] === 'arc').map(a => ({ x: a[1], y: a[2], r: a[3] })) };
}

/**
 * Un doigt sur la vue `vue` : `glisser(de, a)` du corps jusqu'en `a` (px), `toucher(a)` ; chacun part d'un contrôle neuf et rend
 * `{ ruban, soumis, lances, etat, hud }` ; `glisserLame` arme la Lame d'abord. `camera` : { cx, cy, echelle, palier } ou une boîte { cx, cy, rayon }. `page` : les options de
 * pageDe, les étiquettes de la carte sont alors celles que la page tracerait (`ecrits`).
 */
export function doigt(vue, { graine = 0, camera: c = { cx: 60, cy: 52, rayon: 50 }, genre = 'souris', notions = NOTIONS, taille = [L, H], page = null } = {}) {
  const camera = creerCamera({ largeur: vue.W, hauteur: vue.H });
  redimensionner(camera, taille[0], taille[1], taille[0] === L ? DISPO.marges : undefined);
  poserBoite(camera, c.rayon ? c : { cx: c.cx, cy: c.cy, rayon: 50 });
  if (c.echelle) { camera.echelle = c.echelle; camera.palier = c.palier; camera.cx = c.cx; camera.cy = c.cy; }
  if (c.marges) camera.marges = c.marges;   // (T2b-1b) la caméra relevée sur la page, marges comprises
  if (graine > 0) camera.ondes = ondesDe(graine, vue.W, vue.H);
  const p0 = page === null ? null : pageDe(vue, camera, page);
  function jouer(points, avant, tenu = 0) {
    const soumis = [], lances = [];
    const ctl = creerControle({ camera, notions, priorite: true, soumettre: o => soumis.push(o), lancerFantome: o => lances.push(o) });
    ctl.trame(vue); if (p0 !== null) ctl.etiquettes(p0.azur, p0.scene, p0.mots);
    let t = 1000, ruban = null, trace = null;
    const p = (phase, [x, y]) => { ctl.gestes.pointeur({ phase, id: 1, x, y, t, genre, bouton: 0 }); t += 40; ctl.image(t, 0); };
    const cam = { cx: camera.cx, cy: camera.cy };
    if (avant) avant(ctl, p);
    if (points.length === 1) { p('bas', points[0]); for (let k = 0; k < tenu; k += 50) { t += 50; ctl.image(t, 0.05); } p('haut', points[0]); } else {
      const [a, b] = points;
      p('bas', a); for (let k = 1; k <= 4; k++) p('bouge', [a[0] + (b[0] - a[0]) * k / 4, a[1] + (b[1] - a[1]) * k / 4]);
      trace = ctl.etat().ruban; ruban = trace?.genre ?? null; p('haut', b);
    }
    const etat = ctl.etat(), r = { ruban, trace, soumis, lances, etat, ctl, hud: () => modeleHud({ vue, etat: ctl.etat(), camera, disposition: DISPO, notions, actes: ['devorer', 'epargner'] }) };
    camera.cx = cam.cx; camera.cy = cam.cy; camera.cible = null;   // une feuille ouverte bouge la vue : elle revient pour le geste suivant
    return r;
  }
  return {
    camera, vue, ecrits: p0?.ecrits ?? [], scene: p0?.scene ?? null, glisser: (de, a) => jouer([de, a]), toucher: (a, avant) => jouer([a], avant),
    /** (T2b-1b) le doigt posé en `a` et tenu 550 ms : l'appui long. */
    appuyer: a => jouer([a], null, 550),
    /** Un trait de la Lame armée de `de` à `a` : les aperçus demandés. */
    glisserLame: (de, a) => jouer([de, a], ctl => { if (!ctl.bouton('lame')) throw new Error('la Lame ne s\'arme pas'); }).lances,
    ecran: (x, y) => { const q = versEcran(camera, x + 0.5, y + 0.5); return [q.x, q.y]; },
    vise: ([x, y]) => pointVise(camera, x, y),
    /** la cellule du joueur (`org` 1), libre (0) ou d'une rivale (2) dessinée la plus près du point, et sa distance en cellules affichées */
    proche([x, y], org) {
      const w = pointVise(camera, x, y); let d = Infinity, i = -1;
      for (let k = 0; k < vue.N; k++) {
        const p = vue.proprio[k]; if (org < 2 ? p !== org : !(p >= 2 && p <= 4)) continue;
        const cx = k % vue.W, cy = (k - cx) / vue.W, q = w.versAffiche === null ? [cx + 0.5, cy + 0.5] : w.versAffiche(cx + 0.5, cy + 0.5), e = Math.hypot(w.ax - q[0], w.ay - q[1]);
        if (e < d) { d = e; i = k; }
      }
      return { d, x: i % vue.W, y: Math.floor(i / vue.W) };
    },
  };
}
/** Ce qu'un geste a donné : 'morsure' (aperçu ou question), 'azur' (sa feuille), le type de l'ordre soumis, la feuille ouverte, ou 'rien'. */
export function effet(r) {
  if (r.lances.some(c => c.type === 'mordre') || r.etat.question?.type === 'mordre') return 'morsure';
  if (r.etat.feuille?.genre === 'rivale') return 'azur';
  if (r.soumis.length > 0) return r.soumis[0].type === 'appeler' ? 'appel' : r.soumis[0].type;
  if (r.etat.question) return 'appel';
  return r.etat.feuille?.genre ?? (r.etat.loupe ? 'loupe' : r.etat.message?.cle ?? 'rien');
}
