// PLASMODE v2 — ce que vise un point de l'écran quand une rivale est en jeu (décision 163 a, b du cahier du J3 ; plainte du joueur :
// « des bras qui partent sans contrôle de ma part »). Un fil d'Azur fait une cellule dans les règles et environ quatre à l'écran :
// le doigt posé sur le bleu, à côté de la cellule, donnait un Appel. Une rivale se vise là où on la voit. Une seule fonction le
// décide, lue par le glisser (Morsure), par le ruban qui l'annonce et par le toucher (sa feuille) : l'écran ne peut pas annoncer
// une chose et en faire une autre. Fonctions pures, sans état ni navigateur.
import { gisementDe, tacheDe, estReste, coeurAzur } from './vue-ecran.js';
import { floconDessine, cibleAppel, RAYON_EPINGLE } from './selection.js';
import { REFUS_ECRAN } from './textes/ressenti.js';
import { JOUEUR, PROPRIO_LIBRE, GI_NUMERO, GI_X, GI_Y, GI_LARGEUR, GI_LIGNES, SO_NUMERO, SO_SOUCHE, SO_LARGEUR, SO_LIGNES, IA_GENRE, IA_LARGEUR, GENRES_INTENTION, ME_ORG, ME_FIN, ME_ATTAQUANT, ME_LIGNES, MC_LARGEUR } from './lecteur-trame.js';

/**
 * La demi-largeur d'un fil d'une rivale telle que la peau la dessine, en cellules : jusqu'à cette distance d'une de ses cellules
 * montrées, le doigt est sur elle. Mesurée sur la page rendue (tools/sondes/viser-163.mjs, VISER=peau ; docs/v2/s1/lot-163a.md) :
 * le plus petit quart de cellule qui couvre 98 % des pixels bleus à chaque palier, fil mince, masse épaisse et front (1,84 à 2,23).
 */
export const PORTEE_PEAU = 2.25;

/**
 * (Décision 212 a) Son cœur se vise à 15 px au plus de son centre, dans l'anneau que l'écran dessine autour de lui : un ordre posé sur lui le suit, un ordre posé à une cellule de lui
 * reste à sa case. La croix du clavier, sans aimant, vise la cellule où elle est. Forme d'avant : la cellule la plus proche du doigt, son cœur une fois sur quatre.
 */
export const PORTEE_COEUR = 15;
/** Le cœur de la rivale `org` que le joueur voit, `{ x, y }` ; null, caché, ou à ta merci (il se dévore ou s'épargne). */
export function coeurVu(vue, org) { const i = coeurAzur(vue); return i < 0 || vue.proprio[i] !== org || aTaMerci(vue, org) ? null : { x: i % vue.W, y: (i - (i % vue.W)) / vue.W }; }
/** La cellule (x, y) est-elle celle de son cœur vu ? */
export const surSonCoeur = (vue, org, x, y) => { const h = coeurVu(vue, org); return h !== null && h.x === x && h.y === y; };
/** Le cœur de `org` que vise le point `w`, ou null ; une cellule à toi sous le doigt n'est jamais lui. */
export function coeurSous(vue, w, echelle, aimant, org) {
  const h = aimant > 0 ? coeurVu(vue, org) : null, x = Math.floor(w.x), y = Math.floor(w.y);
  if (h === null || (x >= 0 && y >= 0 && x < vue.W && y < vue.H && vue.proprio[y * vue.W + x] === JOUEUR)) return null;
  return ecart(w, h.x + 0.5, h.y + 0.5) * echelle <= PORTEE_COEUR ? h : null;
}
const etrangere = p => p >= 2 && p <= 4;
// ce qui passe avant elle parmi les candidats du toucher : une épingle (la tienne ou la sienne), un
// cœur, un site, un organe, une colonie. Au glisser, ton épingle seule (rivaleGlissee)
const PASSENT = Object.freeze(['epingle', 'epingleRivale', 'coeur', 'site', 'organe', 'gisement']);

/**
 * (260 a, 4) Le doigt `w` est-il sur le losange de son cœur ? Rien d'autre n'y est dessiné : les gouttes s'en écartent (ecarter-gouttes.js), et l'image et le doigt disent donc la même
 * chose. Faux sans losange (`w.ecarts`), ou quand il n'est qu'un souvenir : son toucher suit le mot « vu il y a » (etiquettes.js).
 */
export function surLosange(w) {
  const E = w.ecarts ?? null; if (E === null || !(E.demi > 0)) return false;
  const q = w.versAffiche === null ? null : w.versAffiche(E.cx + 0.5, E.cy + 0.5), x = q === null ? w.x - E.cx - 0.5 : w.ax - q[0], y = q === null ? w.y - E.cy - 0.5 : w.ay - q[1];
  return (Math.abs(x) + Math.abs(y)) * w.echelle <= E.demi;
}

/**
 * (Décision 220) Ce que touche un doigt sur son cœur quand tes ordres le suivent (212) : `{ genre: 'rivale', … }` à la cellule de ce cœur, le candidat 'epingle' dont la tête
 * est dessous, ou null, et le toucher suit sa règle d'avant. L'anneau et la tête d'une épingle posée sur lui sont dessinés à 13 px l'un de l'autre : le plus près du doigt gagne.
 * Une autre épingle ou un autre glyphe plus près que son cœur garde sa place ; tes cellules qui le pressent, dans son anneau, non. À ta merci, il répond de même : sa feuille porte le choix.
 */
export function coeurTouche(vue, w, echelle, aimant, candidats) {
  const i = aimant > 0 ? coeurAzur(vue) : -1;
  if (i < 0 || !etrangere(vue.proprio[i])) return null;
  if (surLosange(w)) return { genre: 'rivale', org: vue.proprio[i], x: i % vue.W, y: (i - (i % vue.W)) / vue.W, distance: 0 };
  const x = i % vue.W, y = (i - x) / vue.W, d = ecart(w, x + 0.5, y + 0.5) * echelle, dedans = d <= PORTEE_COEUR * (w.echelle > 0 ? echelle / w.echelle : 1);   // la loupe grossit l'anneau aussi
  let tete = null;
  for (const c of candidats) {
    if (c.genre === 'epingle' && c.x === x && c.y === y) { if (tete === null || c.tete < tete.tete) tete = c; } else if (PASSENT.includes(c.genre) && !(c.x === x && c.y === y) && (c.bord ?? Math.max(0, c.distance - RAYON_EPINGLE)) < d) return null;
  }
  if (tete !== null && (dedans ? tete.tete < d : tete.tete === 0)) return tete;
  return dedans ? { genre: 'rivale', org: vue.proprio[i], x, y, distance: 0 } : null;
}

/**
 * La rivale que vise le point `w` (pointVise) : `{ genre: 'rivale', org, x, y, distance }`, sa cellule montrée la plus proche du doigt
 * là où elle est dessinée (distance en cellules), ou null. Elle est visée à PORTEE_PEAU cellules, ou à l'aimant du doigt (`aimant` px)
 * de son bord si c'est plus ; `anneau` : le doigt est dans l'anneau de son cœur, elle y est visée à toute distance. Passent avant
 * elle : un des `candidats` de PASSENT, le disque d'un flocon révélé dont la cellule sous le doigt est libre (et dessinée plus près du
 * doigt qu'une des siennes), une cellule à toi plus proche qu'elle. Une de ses cellules sous le doigt même ne cède qu'aux premiers.
 * (T2b-1b, décision 192) Sur un flocon, une odeur ou une tache (butSous), ses restes gris ne comptent pas : seule une cellule vive la vise, sauf à ta merci (cede).
 */
export function rivaleVisee(vue, w, echelle, aimant, candidats, anneau = false) {
  const v = viser(vue, w, echelle, aimant, candidats, anneau);
  return v === null || v.flocon >= 0 ? null : v.rivale;
}
/**
 * (Décisions 165 a et 170 a) La rivale que vise un glisser relâché en `w` : celle de rivaleVisee, seule une épingle à toi passant devant. Au
 * toucher, son épingle, ton cœur, un site ou un organe ont une feuille à ouvrir et passent les premiers ; au glisser, on vise ce qui est
 * dessous. Une cellule à toi plus proche du doigt qu'elle garde l'Appel : un glisser sur ton propre cœur en reste un.
 */
export function rivaleGlissee(vue, w, echelle, aimant, candidats, anneau = false) {
  // (212 a) ton ordre déjà sur son cœur ne le cache pas : le second ordre s'y pose aussi
  return rivaleVisee(vue, w, echelle, aimant, candidats.filter(c => c.genre === 'epingle' && !surSonCoeur(vue, vue.proprio[c.y * vue.W + c.x], c.x, c.y)), anneau);
}
/**
 * (Décision 164 a) Le toucher douteux : le doigt est sur un flocon révélé dont la cellule est libre, et sur la peau d'une rivale que
 * rivaleVisee nommerait sans ce flocon. `{ rivale, flocon, nue }` : la rivale visée, la ligne (champ 7) du flocon, et sa cellule libre dessinée
 * sous le doigt ({ x, y }, ou null) ; null sans doute. Le glisser et son ruban ne le lisent pas : ils disent « Appel » avant qu'on relâche.
 */
export function rivaleDouteuse(vue, w, echelle, aimant, candidats, anneau = false) {
  const v = viser(vue, w, echelle, aimant, candidats, anneau);
  return v === null || v.flocon < 0 ? null : v;
}
// la rivale sous le doigt et, dans `flocon`, le flocon qui passe avant elle (sa ligne ; −1 : aucun, elle est visée) ; null : rien d'elle
function viser(vue, w, echelle, aimant, candidats, anneau) {
  for (const c of candidats) if (PASSENT.includes(c.genre)) return null;
  const W = vue.W, x0 = Math.floor(w.x), y0 = Math.floor(w.y), dedans = x0 >= 0 && y0 >= 0 && x0 < W && y0 < vue.H, i = dedans ? y0 * W + x0 : -1;
  let but = null;   // (211-2) lu seulement si un reste gris est là : c'est la part chère, et la souris qui court la relirait à chaque image
  const grise = k => cede(vue, k) && (but ?? (but = butSous(vue, w, echelle, aimant)));
  if (dedans && etrangere(vue.proprio[i]) && !grise(i)) return { rivale: { genre: 'rivale', org: vue.proprio[i], x: x0, y: y0, distance: 0, ...coeurSous(vue, w, echelle, aimant, vue.proprio[i]) }, flocon: -1, nue: null };
  const portee = anneau ? Infinity : Math.max(PORTEE_PEAU, echelle > 0 && aimant > 0 ? aimant / echelle + 0.5 : 0);
  // la peau courbée écarte une cellule de sa place d'un rien : la fenêtre lue est plus large que la portée
  const R = anneau ? Math.max(W, vue.H) : Math.ceil(1.6 * portee) + 1;
  if (!uneAutre(vue, x0, y0, R, grise)) return null;   // (211-2) sans elle, rien à mesurer : l'écart d'une cellule, là où la peau la dessine, est la part chère
  let elle = -1, dElle = Infinity, dToi = Infinity, nue = -1, dNue = Infinity;
  for (let y = Math.max(0, y0 - R); y <= Math.min(vue.H - 1, y0 + R); y++) for (let x = Math.max(0, x0 - R); x <= Math.min(W - 1, x0 + R); x++) {
    const p = vue.proprio[y * W + x], voisine = p === PROPRIO_LIBRE && Math.abs(x - x0) <= 2 && Math.abs(y - y0) <= 2;
    if ((p !== JOUEUR && !etrangere(p) && !voisine) || grise(y * W + x)) continue;
    const d = ecart(w, x + 0.5, y + 0.5);
    if (voisine) { if (d < dNue) { dNue = d; nue = y * W + x; } } else if (p === JOUEUR) { if (d < dToi) dToi = d; } else if (d < dElle) { dElle = d; elle = y * W + x; }
  }
  if (elle < 0 || dElle > portee || dToi < dElle) return null;
  // le flocon dont la cellule sous le doigt est libre, là où elle est dessinée : une cellule à elle, dessinée plus près du doigt, l'emporte
  let flocon = -1, sienne = false;
  if (dedans && vue.proprio[i] === PROPRIO_LIBRE && dNue <= dElle) { flocon = gisementDe(vue, nue); sienne = flocon >= 0; if (!sienne) flocon = floconSous(vue, w); }
  return { rivale: { genre: 'rivale', org: vue.proprio[elle], x: elle % W, y: (elle - (elle % W)) / W, distance: dElle, ...(flocon < 0 ? coeurSous(vue, w, echelle, aimant, vue.proprio[elle]) : null) }, flocon, nue: sienne ? { x: nue % W, y: (nue - (nue % W)) / W } : null };
}
// une cellule d'une rivale, hors de ses restes gris qui cèdent, à R cellules au plus de (x0, y0) ?
function uneAutre(vue, x0, y0, R, grise) {
  for (let y = Math.max(0, y0 - R); y <= Math.min(vue.H - 1, y0 + R); y++) for (let x = Math.max(0, x0 - R); x <= Math.min(vue.W - 1, x0 + R); x++) if (etrangere(vue.proprio[y * vue.W + x]) && !grise(y * vue.W + x)) return true;
  return false;
}
/** (T2b-25) Le point `w` est-il sur la peau d'une rivale : à PORTEE_PEAU d'une de ses cellules montrées, là où elle est dessinée ? */
export function surUnePeau(vue, w) {
  const W = vue.W, x0 = Math.floor(w.x), y0 = Math.floor(w.y), R = Math.ceil(1.6 * PORTEE_PEAU) + 1;
  for (let y = Math.max(0, y0 - R); y <= Math.min(vue.H - 1, y0 + R); y++) for (let x = Math.max(0, x0 - R); x <= Math.min(W - 1, x0 + R); x++) if (etrangere(vue.proprio[y * W + x]) && ecart(w, x + 0.5, y + 0.5) <= PORTEE_PEAU) return true;
  return false;
}
/** La sélection `sel` sans ses candidats 'rivale', quand rien de PASSENT n'y est : une rivale que rivaleVisee ne vise pas cède à ce qui est dessous. */
export function sansRivale(sel) {
  const c = sel.candidats;
  return c.some(q => PASSENT.includes(q.genre)) || !c.some(q => q.genre === 'rivale') ? sel : { ...sel, candidats: c.filter(q => q.genre !== 'rivale') };
}
// l'écart du doigt au point (px, py) du monde, là où il est dessiné, en cellules
function ecart(w, px, py) {
  if (w.versAffiche === null) return Math.hypot(w.x - px, w.y - py);
  const q = w.versAffiche(px, py);
  return Math.hypot(w.ax - q[0], w.ay - q[1]);
}
/**
 * (S1-2c3, décision 172 b, 1) Le doute d'un glisser : le doigt est à la fois sur la peau d'une rivale et sur la tienne (PORTEE_PEAU au plus de
 * l'une et de l'autre, là où elles sont dessinées). Rend la cellule de la rivale la plus proche, comme rivaleVisee, ou null. Forme d'avant : la
 * plus proche des deux l'emportait, en silence ; six ordres du cinquième joueur neuf y sont partis de travers (docs/v2/s1/neuf-s1-1-e.md, § 5).
 * (T2b-1b) Un reste gris sur un flocon ou une odeur (butSous) ne fait pas de doute : le sixième y a perdu un Appel.
 */
export function glisserDouteux(vue, w, echelle, aimant) {
  const but = butSous(vue, w, echelle, aimant);
  const W = vue.W, x0 = Math.floor(w.x), y0 = Math.floor(w.y), R = Math.ceil(1.6 * PORTEE_PEAU) + 1;
  let elle = -1, dElle = Infinity, dToi = Infinity;
  for (let y = Math.max(0, y0 - R); y <= Math.min(vue.H - 1, y0 + R); y++) for (let x = Math.max(0, x0 - R); x <= Math.min(W - 1, x0 + R); x++) {
    const p = vue.proprio[y * W + x];
    if ((p !== JOUEUR && !etrangere(p)) || (but && cede(vue, y * W + x))) continue;
    const d = ecart(w, x + 0.5, y + 0.5);
    if (p === JOUEUR) { if (d < dToi) dToi = d; } else if (d < dElle) { dElle = d; elle = y * W + x; }
  }
  return dElle > PORTEE_PEAU || dToi > PORTEE_PEAU ? null : { genre: 'rivale', org: vue.proprio[elle], x: elle % W, y: (elle - (elle % W)) / W, distance: dElle };
}
/**
 * (T2b-1b, décision 192) Le doigt vise-t-il un endroit où manger : un flocon révélé qui a encore une cellule libre, à l'aimant de l'Appel (la cible
 * même de cibleAppel), ou une odeur ou une tache (champ 8) ? Les restes gris d'une rivale n'y prennent plus le doigt : les trois Appels que le
 * sixième joueur neuf a perdus tombaient sur eux, sa cellule vive la plus proche à 7, 9 et 24 cellules (docs/v2/s1/lot-t2b-1b.md).
 */
export function butSous(vue, w, echelle, aimant) {
  const c = cibleAppel(vue, w.x, w.y, echelle, aimant, w);
  if (c === null) return false;
  const i = c.y * vue.W + c.x;
  return c.typeAppel === 'gisement' ? celluleLibreDu(vue, vue.gisements[gisementDe(vue, i) * GI_LARGEUR + GI_NUMERO]) !== null : tacheDe(vue, i) >= 0;
}
/** (T2b-1b) Le doigt est-il sur un reste gris posé là où l'on mange (butSous) ? Rien d'elle n'y vit : ni sa feuille, ni une Morsure. */
export function resteSousBut(vue, w, echelle, aimant) {
  const x = Math.floor(w.x), y = Math.floor(w.y);
  return x >= 0 && y >= 0 && x < vue.W && y < vue.H && cede(vue, y * vue.W + x) && butSous(vue, w, echelle, aimant);
}
// le reste gris i cède-t-il le doigt à ce qui se mange dessous ? Pas pendant que sa rivale est à ta merci (champ 28) : l'écran demande alors de choisir Dévorer ou Épargner, et
// l'œil va à sa masse la plus épaisse, souvent grise (sonde J2-36 à l'écran : quatre parties de plus perdues sur quatre-vingts sans cette ligne)
const cede = (vue, i) => estReste(vue, i) && !aTaMerci(vue, vue.proprio[i]);
function aTaMerci(vue, org) {
  const M = vue.mercisCicatrices;
  if (M) for (let b = 0; b < ME_LIGNES * MC_LARGEUR; b += MC_LARGEUR) if (M[b + ME_ORG] === org && M[b + ME_ATTAQUANT] === JOUEUR && M[b + ME_FIN] > vue.tic) return true;
  return false;
}
const APPELS_RIVALE = Object.freeze([GENRES_INTENTION.appelGisement, GENRES_INTENTION.appelEtendue, GENRES_INTENTION.appelFlair]);
/**
 * (T2b-1b) La sélection `sel` sans l'épingle d'un Appel d'une rivale, là où l'on mange et hors de ton corps (butSous) : le toucher y pose ton Appel. Une
 * annonce datée (Morsure, coupe, Poussée) garde le doigt : sa feuille dit comment la parer. Forme d'avant : toute épingle d'une rivale passait devant.
 */
export function sansAppelRival(vue, sel, w, echelle, aimant) {
  const appel = c => c.genre === 'epingleRivale' && APPELS_RIVALE.includes(genreAnnonce(vue, c.rang));
  return sel.proprio === JOUEUR || !sel.candidats.some(appel) || !butSous(vue, w, echelle, aimant) ? sel : { ...sel, candidats: sel.candidats.filter(c => !appel(c)) };
}
// le genre (champ 24) de l'épingle de rivale de rang `rang` parmi celles que la trame montre (epinglesRivales, vue-ecran.js)
function genreAnnonce(vue, rang) {
  const T = vue.intentionsAutres;
  for (let b = 0, n = 0; b < T.length; b += IA_LARGEUR) if (T[b] > 0 && n++ === rang) return T[b + IA_GENRE];
  return -1;
}
// la ligne (champ 7) du flocon révélé sous le doigt : son disque de cellules, ou le cercle que la lentille dessine ; −1 sans flocon
function floconSous(vue, w) {
  const i = Math.floor(w.y) * vue.W + Math.floor(w.x), g = gisementDe(vue, i);
  if (g >= 0) return g;
  const c = floconDessine(vue, w.x, w.y, w);
  return c === null ? -1 : gisementDe(vue, c.y * vue.W + c.x);
}

/**
 * (164 a) L'endroit que garde la feuille d'une rivale après un toucher douteux `d` (rivaleDouteuse) : `{ x, y, cible, flocon, dabord }`. `appel` :
 * la cible qu'aurait eue l'Appel d'un toucher là (selection.js, cibleAppel) ; un flocon toujours, comme le bouton le dit.
 */
export function solDouteux(vue, w, d, appel) {
  const G = vue.gisements, b = d.flocon * GI_LARGEUR, cible = appel !== null && appel.typeAppel === 'gisement' ? appel : { ...(d.nue ?? { x: G[b + GI_X], y: G[b + GI_Y] }), typeAppel: 'gisement' };
  return { x: Math.floor(w.x), y: Math.floor(w.y), cible, flocon: G[b + GI_NUMERO], dabord: true };
}

/**
 * (b) Le flocon révélé que le doigt touche sous une rivale : son numéro, ou −1 (pas de flocon, ou la cellule sous le doigt n'est pas à elle).
 * La feuille de la rivale le garde (controle.js, garderSol) pour son [Appel au flocon].
 */
export function floconCouvert(vue, w) {
  const x = Math.floor(w.x), y = Math.floor(w.y);
  if (!(x >= 0 && y >= 0 && x < vue.W && y < vue.H) || !etrangere(vue.proprio[y * vue.W + x])) return -1;
  const r = floconSous(vue, w);
  return r < 0 ? -1 : vue.gisements[r * GI_LARGEUR + GI_NUMERO];
}
// la cellule libre du flocon de numéro `numero` la plus proche de son centre (à égalité, le plus petit indice) ; null s'il n'y en a plus
export function celluleLibreDu(vue, numero) {
  const G = vue.gisements;
  for (let r = 0; r < GI_LIGNES; r++) {
    const b = r * GI_LARGEUR;
    if (G[b + GI_NUMERO] !== numero) continue;
    let mieux = null, dMin = Infinity;
    for (let i = 0; i < vue.N; i++) {
      if (vue.proprio[i] !== PROPRIO_LIBRE || gisementDe(vue, i) !== r) continue;
      const x = i % vue.W, y = (i - x) / vue.W, d = (x - G[b + GI_X]) ** 2 + (y - G[b + GI_Y]) ** 2;
      if (d < dMin) { dMin = d; mieux = { x, y, typeAppel: 'gisement' }; }
    }
    return mieux;
  }
  return null;
}
/** Le bouton d'un Appel vers `cible` : [Appel au cœur] (212 a), [Appel au flocon], ou [Appel ici]. */
export const nomAppel = cible => (cible.coeur === true ? 'appelCoeur' : cible.typeAppel === 'gisement' ? 'appelFlocon' : 'appel');
/**
 * (154 f, 163 b) L'[Appel] de la feuille d'une rivale, pour l'endroit touché `sol` ({ x, y, cible, flocon }) : `{ nom, cible }`, ou null
 * (il n'est pas offert). `nom` : 'appel' vers cet endroit tant qu'il est libre ; 'appelFlocon' sur un flocon qu'elle couvre, vers sa
 * cellule libre la plus proche du centre, `cible` null quand il n'en reste aucune (le bouton est gris et dit pourquoi). Lu par la
 * feuille (hud.js) et par le bouton (controle.js). (164 a) Après un toucher douteux (`sol.dabord`), 'appelFlocon' vers l'endroit touché tant qu'il
 * est libre, sinon vers la cellule libre du flocon ; `dabord` : ce bouton est le premier de la feuille. (172 b, 1) Après un glisser douteux
 * (`sol.proche`), l'Appel que le contrôle tient à jour, à la cellule libre la plus proche du doigt. (212 a) Sur la feuille de son cœur (`sol.coeur`, l'organisme),
 * 'appelCoeur', là où est ce cœur à cet instant ; caché, ou à ta merci, il n'est pas offert.
 */
export function appelDuSol(vue, sol) {
  if (!sol) return null;
  if (sol.coeur !== undefined) { const h = coeurVu(vue, sol.coeur); return h === null ? null : { nom: 'appelCoeur', cible: { ...h, typeAppel: 'etendue', coeur: true } }; }
  if (sol.proche === true) return sol.cible === null ? null : { nom: nomAppel(sol.cible), cible: sol.cible, dabord: sol.dabord };
  if (sol.dabord === true) return { nom: 'appelFlocon', cible: vue.proprio[sol.cible.y * vue.W + sol.cible.x] === PROPRIO_LIBRE ? sol.cible : celluleLibreDu(vue, sol.flocon), dabord: true };
  if (sol.flocon >= 0) return { nom: 'appelFlocon', cible: celluleLibreDu(vue, sol.flocon) };
  return sol.cible !== null && vue.proprio[sol.y * vue.W + sol.x] === PROPRIO_LIBRE ? { nom: 'appel', cible: sol.cible } : null;
}
/** (163 b) Le refus que l'écran dit quand la rivale `org` couvre le flocon tout entier (textes/ressenti.js, REFUS_ECRAN) : sa souche y est. */
export function refusCouvert(vue, org) {
  return REFUS_ECRAN.couvert + soucheDe(vue, org);
}
/** La souche (champ 23) de l'organisme `org` ; son numéro sans sa ligne. */
export function soucheDe(vue, org) {
  const S = vue.souches;
  for (let r = 0; S && r < SO_LIGNES; r++) if (S[r * SO_LARGEUR + SO_NUMERO] === org) return S[r * SO_LARGEUR + SO_SOUCHE];
  return org;
}
