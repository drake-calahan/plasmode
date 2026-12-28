// Aide des essais des signes (décision 206 du J3, lot T2b-4) : deux corps face à face, une toile qui note ce qui s'y trace, et la page sans navigateur : la scène, le ressenti
// et les signes d'une trame, aux places de la vraie page.
import { creerSignes, ecarterDuCoeur } from '../../src/interface/signes.js';
import { disposition, placeBulle } from '../../src/interface/hud.js';
import { creerLecteur } from '../../src/interface/lecteur-trame.js';
import { creerRessenti } from '../../src/interface/ressenti.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../../src/interface/camera.js';
import { creerLentilles } from '../../src/interface/lentilles.js';
import { trameEveil, segment, goutte } from './eveil-trame.mjs';
import { codeAzur } from './gestes-s1.mjs';

export const CORPS = [...goutte(52, 52), ...segment(55, 52, 66, 52), ...segment(66, 49, 66, 56)], AZUR = [...segment(67, 48, 67, 57), ...segment(68, 60, 84, 60)].map(([x, y]) => [x, y, 2]);
export const lire = (contacts, o = {}) => creerLecteur().lire(trameEveil({ corps: CORPS, etrangers: AZUR, epingles: [], jetons: { libres: 1 }, tic: 300, j2: { ...codeAzur(CORPS.length, AZUR.length), contact: (x, y) => contacts.find(c => c[0] === x && c[1] === y)?.[2] ?? 0 }, ...o }));
export const cameraDe = (v, l = 1400, h = 966, cadre = null) => { const c = creerCamera({ largeur: v.W, hauteur: v.H, j2: true }); redimensionner(c, l, h); poserBoite(c, cadre ?? { cx: v.W / 2, cy: v.H / 2, rayon: v.W / 2 - 2 }); return c; };
/** Une toile qui note : chaque triangle rempli ({ couleur, base, pointe }), chaque forme de plus de trois sommets ({ couleur, points }), chaque trait et ses tirets, chaque rond tracé d'un trait ({ couleur, x, y, r, plein }), chaque mot ; `poses` : où un dessin se pose, et son échelle (négative : renversé). */
export function toileQuiNote() {
  const N = { triangles: [], traits: [], mots: [], formes: [], poses: [], ronds: [] }; let chemins = [], tirets = [], arcs = [];
  const c = { fillStyle: '', strokeStyle: '', lineWidth: 1, setLineDash(t) { tirets = [...t]; }, beginPath() { chemins = []; arcs = []; }, moveTo(x, y) { chemins.push([[x, y]]); }, lineTo(x, y) { chemins.at(-1).push([x, y]); }, closePath() {}, arc(x, y, r) { arcs.push([x, y, r]); }, save() {}, restore() {}, translate(x, y) { N.poses.push({ x, y, sx: 1, sy: 1 }); }, scale(sx, sy) { if (N.poses.length > 0) Object.assign(N.poses.at(-1), { sx, sy }); }, bezierCurveTo() {},
    fill() { for (const points of chemins.filter(q => q.length > 3)) N.formes.push({ couleur: c.fillStyle, points }); for (const [a, b, p] of chemins.filter(q => q.length === 3)) N.triangles.push({ couleur: c.fillStyle, base: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], pointe: p, large: Math.hypot(a[0] - b[0], a[1] - b[1]), haut: Math.hypot(p[0] - (a[0] + b[0]) / 2, p[1] - (a[1] + b[1]) / 2) }); },
    stroke() { N.traits.push({ couleur: c.strokeStyle, epais: c.lineWidth, n: chemins.length, chemins, tirets }); for (const [x, y, r] of arcs) N.ronds.push({ couleur: c.strokeStyle, x, y, r, plein: tirets.length === 0 }); }, fillText(t) { N.mots.push(t); }, strokeText() {}, fillRect() {}, strokeRect() {} };
  return { c, N };
}
/** La page, sans navigateur : la scène, le ressenti et les signes d'une trame. `modele` : complète le modèle du ressenti avant que rien ne se pose ; `avant` : les trames d'avant. `lentille` : celle qui est ouverte ; `etat` : le reste de l'état du contrôle (une visée, une feuille) ; `azur` : son départ, tant qu'on ne l'a pas vue ; `boites` : des panneaux déjà à l'écran, quatre au plus (228 c ; forme d'avant : des noms de structures, que les signes fuyaient) ; `mots` : ceux que l'écran du J2 a écrits (creerMots) ; `vraies` : les panneaux du haut tels qu'ils sont mesurés (ecran-j2.js) ; `tenu` : la même trame était déjà là tant de tics plus tôt (une flèche ne naît qu'après une seconde de cause) ; `coeurPerdu` : où son cœur a été vu en dernier (suivreAzur) ; `lentilles` : la toile où la scène se trace ; `bouts` : les points du filet, en boîtes (244) ; `temps` : les secondes de l'image, comme dans la vraie page (sans elles, celles de la trame) ; `bulle` : la bulle montrée (sa forme est celle de rencontres.js). */
export function pageDe(v, { chiffres = false, l = 1400, h = 966, signes = creerSignes({ chiffres }), modele = null, avant = [], lentille = 0, azur = null, boites = [], bulle = null, mots = [], vraies = null, tenu = 0, etat = {}, temps = undefined, cadre = null, coeurPerdu = -1, vuAu = v.tic, feuille = null, ressenti = null, bouts = undefined, lentilles = creerLentilles({ toile: { getContext: () => null, width: 0, height: 0 }, densite: () => 1 }) } = {}) {
  const r = ressenti ?? creerRessenti(), camera = cameraDe(v, l, h, cadre), d = disposition(l, h, { j2: true, u1: l > h, portraitU1: l <= h }); for (const q of avant) r.trame(q); r.trame(v); if (modele !== null) modele(r.modele); ecarterDuCoeur(camera, v, etat, r.modele, coeurPerdu, d.e, { x: 0.5, y: 0.5, l: 0.5, h: 0.5 });
  const s = lentilles.dessiner(v, { lentille, ...etat }, camera, { largeur: l, hauteur: h, ressenti: r.modele, muets: signes.muets, echelle: d.e, u1: d.u1 === true, azur, coeurPerdu });
  if (vraies !== null) d.vraies = vraies; if (boites.length > 4) throw new Error('quatre panneaux au plus'); if (boites.length > 1) d.vraies = { objectif: boites[1], menace: boites[2] ?? null, economie: boites[3] ?? null };
  const m = { emergences: [], carnet: boites.length > 0 ? { place: boites[0] } : null, bulle: bulle === null ? null : placeBulle(d, camera, bulle, undefined, v) };
  for (let t = tenu; t > 0; t -= 5) signes.image(null, { vue: { ...v, tic: v.tic - t }, camera, d, m, s, modele: r.modele, mots, bouts });
  const { c, N } = toileQuiNote(); signes.image(c, { vue: v, camera, d, m, s, modele: r.modele, mots, temps, vuAu, feuille, bouts });
  return { s, signes, camera, d, m, N, vue: v, modele: r.modele, annonces: r.annonces(), au: (x, y) => { const p = versEcran(camera, x + 0.5, y + 0.5); return signes.phraseSous(p.x, p.y); } };
}
