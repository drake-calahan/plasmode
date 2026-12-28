// PLASMODE v2 — la feuille et la carte (décision 226 b, lot T2b-12).
// Une feuille prend la hauteur de son contenu, pas plus (creerHauteurFeuille). Et elle ne couvre pas le trait qu'elle annonce (Poussée, Appel, Route, Relier, Cœur, Lame) : la carte glisse au plus court
// pour que tout le trait et son épingle soient hors de la feuille, de la bande de l'aperçu, des panneaux et des boutons ; elle revient où elle était quand la feuille se ferme, sauf si le joueur l'a
// bougée ou agrandie entre-temps (creerVueFeuille). La page seule les joue (principal.js) : ni le contrôle ni le modèle du HUD n'en savent rien. Relevé avant et après : docs/v2/s1/lot-t2b-12.md.
import { versEcranDans } from './camera.js';
import { zoneFantome, revenuMonte, PUCE_TOUCHER } from './hud.js';
import { RAYON_TETE, SOMMET_EPINGLE, RAYON_COEUR_GONFLE, RAYON_JALON, SOMMET_JALON } from './selection.js';
import { ordreEnCours } from './ordres.js';
import { creerFiche } from './feuille-doigt.js';
import { rangEcart } from './ecarts.js';
import { CO_X, CO_Y, CO_LARGEUR, EP_LIGNES, EP_LARGEUR, EP_NUMERO, EP_X, EP_Y } from './lecteur-trame.js';

// ---------------------------------------------------------------- la hauteur
/** Le temps (ms) pendant lequel la place que la feuille vient de quitter prend encore les touchers : le second clic d'un double clic sur [Pousser] ne confirme rien et ne pose rien. */
export const GARDE_FEUILLE = 500;
const RESSERREE = 8;   // px : en dessous, une ligne qui change, rien à garder
const PUCES_SUR = PUCE_TOUCHER + 8;   // px : la rangée des puces, au-dessus d'une fiche haute
// la place entière de la feuille et de ses puces, celles de la disposition
const pleine = d => d.feuillePleine ??= { y: d.places.feuille.y, h: d.places.feuille.h, puces: d.places.puces.y };
const ECART_MONTE = 4;   // px entre le panneau du revenu monté et les boutons
/** (Lot T2b-17, 245 c) Au téléphone du dédale (revenuMonte), le panneau du revenu, de `h` px de contenu : au bas du disque, au-dessus des boutons, et dans le disque. Rend son haut. */
function monter(d, h) { const F = d.places.feuille, bas = d.places.pouls.y - ECART_MONTE; pleine(d); F.h = Math.min(h, hautMonte(d)); F.y = bas - F.h; return F.y; }
const hautMonte = d => d.places.pouls.y - ECART_MONTE - Math.ceil(d.disque.cy - d.disque.rayon);
/** Réécrit `d.places.feuille` et `d.places.puces` pour une feuille de `h` px de contenu (Infinity : la place entière) ; au paysage son bas ne bouge pas, au portrait c'est son haut. Rend son haut. */
export function resserrer(d, h) {
  const T = pleine(d), F = d.places.feuille, n = Math.min(h, T.h);
  F.y = d.portrait ? T.y : T.y + T.h - n; F.h = n; d.places.puces.y = d.portrait ? T.puces : T.puces + F.y - T.y; return F.y;
}
/**
 * La hauteur de la feuille du bas. `avant(d, etat)`, avant que l'écran lise les places : la place entière quand aucune feuille n'est ouverte (le panneau Pouls la prend).
 * `image(d, m, etat, t)`, une fois la feuille écrite : la lit (offsetHeight), la pose, et réécrit les places que tout l'écran lit (resserrer). Rend vrai si elle a changé : l'image qui suit replace ce
 * qui l'évite. Sans mesure (hors d'un navigateur), la place entière. Jamais plus haute qu'avant : elle défile.
 */
export function creerHauteurFeuille({ racine, document = globalThis.document }) {
  const un = role => racine.querySelector(`[data-role=${role}]`), px = v => `${Math.round(v)}px`, B = { x: 0, y: 0, l: 0, h: 0 }, quittee = { x: 0, y: 0, l: 0, h: 0 };
  let feuille = null, puces = null, bande = null, garde = null, finGarde = -Infinity, cle = null;
  const ouverte = etat => (etat.feuille ?? null) !== null && etat.feuille.genre !== 'pouls' && !etat.question;
  // (254 b 1, lot T2b-20) au portrait : la fiche ouverte (la question, l'aperçu d'un acte, sinon la feuille), mesurée et posée par feuille-doigt.js ; `lue` : laquelle l'image d'avant a montrée, et de quel acte
  const fiches = new Map(); let lue = null, acte = '';
  const fiche = role => { if (!fiches.has(role)) { const e = un(role); fiches.set(role, e === null ? null : { e, pose: creerFiche(e, role === 'fantome' ? 2 * PUCE_TOUCHER : 0) }); } return fiches.get(role); };
  const ouverteAuDoigt = etat => !!etat.question || !!etat.fantome || ouverte(etat);
  function haute(oui) { const v = oui ? 'haute' : ''; if ((racine.ficheHud ?? '') !== v) { racine.ficheHud = v; racine.setAttribute('data-fiche', v); } }
  function auDoigt(d, m, etat, t) {
    const role = m.question ? 'question' : m.fantome ? 'fantome' : (m.feuille ?? null) !== null && ouverte(etat) ? 'feuille' : null, x = role === null ? null : fiche(role); if (x === null) { lue = null; haute(false); return false; }
    const F = d.places.feuille, y0 = F.y, h0 = F.h, f = etat.feuille ?? null, fait = m.question ? 'question' : m.fantome ? etat.fantome?.type ?? 'acte' : '', neuve = `${fait} ${f?.genre} ${f?.numero ?? f?.org ?? f?.rang ?? `${f?.x} ${f?.y}`} ${f?.cible ?? ''} ${f?.etape ?? ''}`;
    if (role === 'feuille' && f.genre === 'bilan' && revenuMonte(d)) { haute(false); x.pose.oublier(); lue = null; return null; }
    const q = x.pose.poser(d, neuve !== lue), T = pleine(d); if (q === null) { F.y = T.y; F.h = T.h; } else { F.y = q.y; F.h = q.h; }
    if (m.fantome) d.bandeFantome = F.h; haute(q !== null && q.trou !== null); puces ??= un('puces'); d.places.puces.y = Math.min(T.puces, F.y - PUCES_SUR); if (puces !== null) puces.style.top = px(d.places.puces.y);
    // un bouton pressé a changé la fiche (d'une feuille à un devis, d'un devis à la feuille) : le second toucher du même doigt ne répond pas à la place du premier
    if (lue !== null && neuve !== lue && fait !== acte) { quittee.x = F.x; quittee.y = Math.min(y0, F.y); quittee.l = F.l; quittee.h = Math.max(y0 + h0, F.y + F.h) - quittee.y; garder(d, t); }
    lue = neuve; acte = fait; return F.y !== y0 || F.h !== h0;
  }
  function garder(d, t) {
    if (garde === null) { garde = document.createElement('div'); garde.setAttribute('data-role', 'feuille-garde'); garde.style.cssText = 'position:absolute;pointer-events:auto;z-index:5'; racine.appendChild(garde); }
    garde.style.left = px(quittee.x); garde.style.top = px(quittee.y); garde.style.width = px(quittee.l); garde.style.height = px(quittee.h); garde.hidden = false; racine.setAttribute('data-garde', '1'); finGarde = t + GARDE_FEUILLE;
  }
  return {
    avant(d, etat) { if (!(d.portrait ? ouverteAuDoigt(etat) : ouverte(etat))) resserrer(d, Infinity); },
    image(d, m, etat, t = 0) {
      if (garde !== null && !garde.hidden && t >= finGarde) { garde.hidden = true; racine.setAttribute('data-garde', '0'); }
      if (d.portrait) { const r = auDoigt(d, m, etat, t); if (r !== null) { cle = null; return r; } }
      if (!ouverte(etat) || (m.feuille ?? null) === null) { cle = null; return false; }
      feuille ??= un('feuille'); puces ??= un('puces'); bande ??= un('fantome'); if (feuille === null) return false;
      const F = d.places.feuille, S = feuille.style, y0 = F.y, h0 = F.h;
      const monte = etat.feuille.genre === 'bilan' && revenuMonte(d);
      S.height = 'auto'; S.maxHeight = px(monte ? hautMonte(d) : pleine(d).h);
      const n = feuille.offsetHeight, h = Number.isFinite(n) && n > 0 ? Math.ceil(n) : Infinity; S.top = px(monte ? monter(d, h) : resserrer(d, h));
      if (!d.portrait) { if (puces !== null) puces.style.top = px(d.places.puces.y); if (m.fantome && bande !== null) { zoneFantome(d, B); bande.style.top = px(B.y); bande.style.height = px(B.h); } }
      // pressé, un bouton de la feuille en change le contenu : elle se resserre sous le doigt, et ce qui est dessous ou la remplace ne prend pas le second clic
      const neuve = `${etat.feuille.genre} ${etat.feuille.numero ?? ''} ${etat.feuille.cible ?? ''} ${etat.fantome?.type ?? ''}`, change = F.y !== y0 || F.h !== h0;
      if (cle !== null && neuve !== cle && !d.portrait && F.h < h0 - RESSERREE) { quittee.x = F.x; quittee.y = y0; quittee.l = F.l; quittee.h = h0; garder(d, t); }
      cle = neuve; return change;
    },
  };
}

// ---------------------------------------------------------------- le trait et la place libre
const PAS_TRAIT = 4, POINTS = 128, CLES = 16, JEU = 12;   // px entre deux points lus d'un trait ; combien au plus ; la distance gardée entre le trait et ce qui le couvrait
/**
 * Un trait à garder visible, en px de l'écran : ses `lignes` brisées ([[x, y], …], dans l'ordre où elles vont) lues tous les PAS_TRAIT px, et ses `cles`, ce qui passe d'abord quand il ne tient
 * pas entier : la pointe et la tête de l'épingle, le bout du trait.
 */
export function semer(lignes, cles, T = { n: 0, x: new Float64Array(POINTS), y: new Float64Array(POINTS), pas: 0, nc: 0, cx: new Float64Array(CLES), cy: new Float64Array(CLES) }) {
  let long = 0; for (const l of lignes) for (let k = 1; k < l.length; k++) long += Math.hypot(l[k][0] - l[k - 1][0], l[k][1] - l[k - 1][1]);
  const pas = Math.max(PAS_TRAIT, long / (POINTS - 1 - lignes.length)); let n = 0; T.pas = pas;
  for (const l of lignes) {
    let reste = 0; for (let k = 1; k < l.length; k++) { const [ax, ay] = l[k - 1], [bx, by] = l[k], d = Math.hypot(bx - ax, by - ay); for (; reste < d && n < POINTS; reste += pas) { T.x[n] = ax + (bx - ax) * reste / d; T.y[n++] = ay + (by - ay) * reste / d; } reste -= d; }
    if (l.length > 0 && n < POINTS) { T.x[n] = l.at(-1)[0]; T.y[n++] = l.at(-1)[1]; }
  }
  T.n = n; T.nc = Math.min(CLES, cles.length); for (let k = 0; k < T.nc; k++) { T.cx[k] = cles[k][0]; T.cy[k] = cles[k][1]; }
  return T;
}
// Ce point est-il couvert, ou hors de la place `Z`, à `j` px près ?
function couvert(x, y, R, Z, j) {
  if (x < Z.x0 + j || y < Z.y0 + j || x > Z.x1 - j || y > Z.y1 - j) return true;
  for (let k = 0; k < R.length; k++) { const r = R[k]; if (x > r.x - j && x < r.x + r.l + j && y > r.y - j && y < r.y + r.h + j) return true; }
  return false;
}
const libre = (T, dx, dy, R, Z, j) => { for (let k = 0; k < T.nc; k++) if (couvert(T.cx[k] + dx, T.cy[k] + dy, R, Z, j)) return false; for (let k = T.n - 1; k >= 0; k--) if (couvert(T.x[k] + dx, T.y[k] + dy, R, Z, j)) return false; return true; };
/** Ce que perd le joueur à cette place : chaque clé cachée, puis les px cachés, la fin du trait comptant double ; et un peu la distance : la carte ne traverse pas l'écran pour montrer quelques pixels. */
function perte(T, dx, dy, R, Z, j, mieux = Infinity) {
  let c = Math.hypot(dx, dy) * 0.15; for (let k = 0; k < T.nc; k++) if (couvert(T.cx[k] + dx, T.cy[k] + dy, R, Z, j)) c += 1e5;
  for (let k = T.n - 1; k >= 0 && c < mieux; k--) if (couvert(T.x[k] + dx, T.y[k] + dy, R, Z, j)) c += T.pas * (1 + (k + 1) / T.n);
  return c;
}
// Les pas essayés, du plus court au plus long, une fois pour toutes
const GRILLE = 16, PORTEE = 56;
let essais = null;
function ordonner() {
  const L = []; for (let a = -PORTEE; a <= PORTEE; a++) for (let b = -PORTEE; b <= PORTEE; b++) if (a * a + b * b <= PORTEE * PORTEE) L.push([a, b]);
  L.sort((p, q) => p[0] * p[0] + p[1] * p[1] - q[0] * q[0] - q[1] * q[1] || Math.abs(p[0]) - Math.abs(q[0]) || p[0] - q[0] || p[1] - q[1]);
  essais = new Int16Array(2 * L.length); L.forEach(([a, b], k) => { essais[2 * k] = a * GRILLE; essais[2 * k + 1] = b * GRILLE; });
}
/**
 * De combien glisser, `{ dx, dy }` en px de l'écran, pour que le trait `T` (semer) sorte de `R` ([{ x, y, l, h }]) et reste dans `Z` ({ x0, y0, x1, y1 }) : rien si rien ne le couvre, sinon au plus
 * court ; s'il ne tient nulle part, ses clés d'abord, puis le plus de trait. `bornes` : { x0, y0, x1, y1 }, où la carte peut aller.
 */
export function glissePour(T, R, Z, bornes = null) {
  const q = { dx: 0, dy: 0 }; if (libre(T, 0, 0, R, Z, 0)) return q;
  if (essais === null) ordonner();
  const va = (x, y) => bornes === null || (x >= bornes.x0 && x <= bornes.x1 && y >= bornes.y0 && y <= bornes.y1);
  let place = false; for (let k = 0; k < essais.length; k += 2) if (va(essais[k], essais[k + 1]) && libre(T, essais[k], essais[k + 1], R, Z, JEU)) { q.dx = essais[k]; q.dy = essais[k + 1]; place = true; break; }
  let c = 0; if (!place) { c = perte(T, 0, 0, R, Z, JEU); for (let k = 2; k < essais.length; k += 2) { if (!va(essais[k], essais[k + 1])) continue; const p = perte(T, essais[k], essais[k + 1], R, Z, JEU, c); if (p < c) { c = p; q.dx = essais[k]; q.dy = essais[k + 1]; } } }
  const vaut = (x, y) => { if (!va(x, y)) return false; if (place) return x * x + y * y < q.dx * q.dx + q.dy * q.dy && libre(T, x, y, R, Z, JEU); const p = perte(T, x, y, R, Z, JEU, c); if (p < c) { c = p; return true; } return false; };
  for (let pas = GRILLE; pas >= 1; pas /= 2) for (let encore = true; encore;) { encore = false; for (const [a, b] of VERS) { const x = q.dx + a * pas, y = q.dy + b * pas; if (vaut(x, y)) { q.dx = x; q.dy = y; encore = true; } } }
  return q;
}
const VERS = Object.freeze([[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]].map(Object.freeze));

// ---------------------------------------------------------------- ce que l'écran annonce
const POINT = { x: 0, y: 0 }, AUTOUR = 12, LARGEUR_PUCE = 40, LETTRE_PUCE = 7.4;   // px : autour d'une cellule ; une puce, ses bords et son écart, et une lettre
const cellule = (camera, x, y) => { const p = versEcranDans(camera, 2 * x + 1, 2 * y + 1, POINT, 0.5); return [p.x, p.y]; };
/** Ce qui couvre la carte pendant qu'une feuille est ouverte, dans `L` : la feuille ou la question, la bande de l'aperçu, ses puces (au milieu de leur rangée), les panneaux à leur taille vraie, les boutons. */
export function couvrants(d, m, L = []) {
  const P = d.places, V = d.vraies ?? null; L.length = 0;
  if (m.question) L.push(P.question ?? P.feuille); else if (m.feuille) L.push(P.feuille);
  if (m.fantome) L.push(zoneFantome(d, { x: 0, y: 0, l: 0, h: 0 }));
  if (m.puces.length > 0 && !m.question) { let l = 0; for (const p of m.puces) l += (LARGEUR_PUCE + LETTRE_PUCE * (p.texte ?? '').length) * (d.e ?? 1); l = Math.min(l, P.puces.l); L.push({ x: P.puces.x + (P.puces.l - l) / 2, y: P.puces.y, l, h: P.puces.h }); }
  if (d.portrait) return L;   // ses panneaux et ses boutons sont hors du disque, sa zone
  for (const nom of ['objectif', 'economie', 'menace']) if (P[nom] && (nom !== 'menace' || m.menace) && (nom !== 'economie' || d.panneaux)) L.push(V !== null && V[nom].h > 0 ? V[nom] : P[nom]);
  if (!d.panneaux) L.push(P.addition, P.tresor);
  for (const nom of ['lentille', 'moins', 'plus', 'pouls', 'temps', 'lame', 'carnetPage']) if (P[nom]) L.push(P[nom]);
  return L;
}
/** Là où un trait se lit : la fenêtre au-dessus de la barre ; au portrait, le disque. */
export const zoneCarte = d => ({ x0: 0, y0: d.portrait ? d.marges.haut : 0, x1: d.largeur, y1: d.hauteur - d.marges.bas });
// (lot T2b-17, 245 c) les boutons posés sur la carte
const FLOTTANTS = Object.freeze(['lentille', 'pouls', 'moins', 'plus', 'pause', 'vitesse']), RAYON_VU = 12, SOUS = { trait: null, rects: [], zone: null };
/**
 * (Décision 245 c, lot T2b-17 ; un joueur au doigt a touché son cœur sous [Pouls], et le panneau s'est ouvert) Ton premier cœur, s'il est même un peu sous un bouton flottant : ce que `voir` prend pour l'en sortir,
 * `{ trait, rects, zone }`, repris d'une image à l'autre ; null sinon, et tant qu'une feuille, une question, un aperçu, une loupe ou un ordre armé est là. Un cœur que le joueur a laissé hors de la carte y reste.
 */
export function coeurCouvert(d, vue, camera, etat) {
  if (etat.feuille || etat.question || etat.fantome || etat.loupe || etat.ruban || ordreEnCours(etat) || !(vue.coeurs[CO_X] >= 0)) return null;
  const p = versEcranDans(camera, 2 * vue.coeurs[CO_X] + 1, 2 * vue.coeurs[CO_Y] + 1, POINT, 0.5), r = Math.max(RAYON_VU, RAYON_COEUR_GONFLE * camera.echelle); let sous = false;
  for (let k = 0; k < FLOTTANTS.length && !sous; k++) { const b = d.places[FLOTTANTS[k]]; sous = b !== undefined && p.x > b.x - r && p.x < b.x + b.l + r && p.y > b.y - r && p.y < b.y + b.h + r; }
  if (!sous) return null;
  const x = p.x, y = p.y; SOUS.trait = semer([], [[x, y], [x - r, y - r], [x + r, y - r], [x - r, y + r], [x + r, y + r]], SOUS.trait ?? undefined);
  couvrants(d, RIEN_OUVERT, SOUS.rects); for (const nom of FLOTTANTS) if (d.places[nom]) SOUS.rects.push(d.places[nom]);
  SOUS.zone = zoneCarte(d); return SOUS;
}
const RIEN_OUVERT = Object.freeze({ question: null, feuille: null, fantome: null, menace: null, puces: Object.freeze([]) });
/**
 * Le trait que l'écran annonce et ce qui passe d'abord, `{ cle, trait }` en px à la vue du moment, null si rien n'est ouvert sur la carte : le chemin d'une épingle (celui d'une Route ou d'un Relier, sinon son trait
 * de service) et le tour que sa Poussée propose, le cœur et où il ira, la Lame, l'ordre qui attend la réponse à une question ; une autre feuille garde visible la cellule qu'elle lit, et la feuille
 * Traiter, ouverte d'elle-même, le bas du corps qu'elle montre (décision 148 b). `scene` : la dernière de lentilles.js ; `services` : ceux du ressenti.
 */
export function traitAnnonce({ etat, vue, scene, services, camera }) {
  const q = etat.question ?? null, f = q !== null || etat.feuille?.genre === 'pouls' ? null : etat.feuille ?? null, a = etat.fantome ?? null, O = scene?.ordres ?? null, lignes = [], cles = [];
  if (q === null && f === null && a === null) return null;
  const point = (x, y) => { if (Number.isFinite(x) && Number.isFinite(y)) { const p = cellule(camera, x, y); cles.push(p); return p; } return null; };
  const autour = (x, y) => { const p = point(x, y); if (p !== null) cles.push([p[0], p[1] - AUTOUR], [p[0], p[1] + AUTOUR]); };
  const tete = (x, y) => { const p = point(x, y), k = rangEcart(camera.ecarts, x, y); if (p !== null && k >= 0) { p[0] += camera.ecarts.dx[k]; p[1] += camera.ecarts.dy[k]; } if (p !== null) cles.push([p[0] - RAYON_TETE, p[1] - SOMMET_EPINGLE], [p[0] + RAYON_TETE, p[1] - SOMMET_EPINGLE]); };
  const chemin = c => { const l = []; for (let k = 0; k < c.n; k++) l.push([c.xs[k], c.ys[k]]); lignes.push(l); return l; };
  const epingle = n => {
    let r = -1; for (let k = 0; k < EP_LIGNES; k++) if (vue.epingles[k * EP_LARGEUR + EP_NUMERO] === n) r = k;
    if (r < 0) return; tete(vue.epingles[r * EP_LARGEUR + EP_X], vue.epingles[r * EP_LARGEUR + EP_Y]);
    let vus = 0; for (const c of O?.chemins ?? []) if (c.rang === r) { const l = chemin(c); vus++; if (c.genre !== 'pousse') cles.push(l.at(-1)); if (c.genre === 'passage' || c.genre === 'ouvert') cles.push(l[0]); }
    const s = vus > 0 ? undefined : services.find(e => e.numero === n);
    if (s !== undefined) { const l = [s.x0, s.y0, ...(s.detour ?? []), s.x1, s.y1], T = []; for (let k = 0; k < l.length; k += 2) T.push(cellule(camera, l[k], l[k + 1])); lignes.push(T); }
  };
  if (q !== null) { for (const c of O?.chemins ?? []) if (c.genre === 'esquisse') cles.push(chemin(c).at(-1)); if (!Array.isArray(q.jalons)) autour(q.x, q.y); }
  if (a?.type === 'pousser') { epingle(a.epingle); for (const c of O?.poussees ?? []) if (c.genre === 'apercu') chemin(c); }
  else if (a?.type === 'couper') { const l = [cellule(camera, a.x0, a.y0), cellule(camera, a.x1, a.y1)]; lignes.push(l); cles.push(...l); }
  else if (a?.type === 'deplacerCoeur') {   // (230 h) son trajet entier, dans ton corps et au-delà ; pas encore connu, la ligne droite. Forme d'avant : elle seule
    let vus = 0; for (const g of ['coeur', 'coeurLoin']) for (const c of O?.chemins ?? []) if (c.genre === g) { chemin(c); vus++; }
    if (vus === 0) { const b = a.coeur * CO_LARGEUR; lignes.push([cellule(camera, vue.coeurs[b + CO_X], vue.coeurs[b + CO_Y]), cellule(camera, a.x, a.y)]); } autour(a.x, a.y);
  }
  else if (f?.genre === 'epingle') epingle(f.numero);
  else if (f?.genre === 'attendue') { for (const c of O?.chemins ?? []) if (c.genre === 'attendue') cles.push(chemin(c).at(-1)); tete(f.x, f.y); }
  else if (f?.genre === 'traiter') { let bas = -1; for (let i = vue.N - 1; i >= 0 && bas < 0; i--) if (vue.proprio[i] === f.org && vue.revele[i] !== 0) bas = i; if (bas >= 0) autour(bas % vue.W, Math.floor(bas / vue.W)); }
  else if (a !== null && Number.isFinite(a.x)) autour(a.x, a.y); else if (f !== null) autour(f.x, f.y);
  // (T2b-25) et là où ira son [Appel ici] : la pointe et la tête de sa goutte (trace-ordres.js)
  const ici = O?.ici ?? null; if (ici !== null) { const r = RAYON_JALON * O.echelle, h = SOMMET_JALON * O.echelle; cles.push([ici.x, ici.y], [ici.x - r, ici.y - h], [ici.x + r, ici.y - h]); }
  // une feuille qui suit ce qu'elle lit (un cœur, une épingle) reste la même quand il marche
  const cle = q !== null ? `question ${q.x} ${q.y}` : `${f?.genre} ${f?.numero ?? f?.org ?? f?.rang ?? `${f?.x} ${f?.y}`} ${a?.type} ${a?.x ?? a?.x0 ?? ''} ${a?.y ?? a?.y0 ?? ''}`;
  return { cle, trait: semer(lignes, cles) };
}
/** Le même, avec ce qui le couvre et là où il se lit : ce que `voir` prend (creerVueFeuille). `d` : la disposition, `m` : le modèle du HUD. */
export function annonce(o) { const A = traitAnnonce(o); return A === null ? null : { ...A, rects: couvrants(o.d, o.m), zone: zoneCarte(o.d) }; }
/** Ajoute à `liste` les places du trait `T`, pour ce qui ne doit pas s'y poser (la bulle, `datees` de modeleHud) : une boîte tous les quatre points, LARGE px de chaque côté. */
export function eviterTrait(T, liste) {
  for (let k = 0; k < T.n; k += 4) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (let i = k; i <= Math.min(k + 4, T.n - 1); i++) { x0 = Math.min(x0, T.x[i]); y0 = Math.min(y0, T.y[i]); x1 = Math.max(x1, T.x[i]); y1 = Math.max(y1, T.y[i]); }
    liste.push({ x: x0 - LARGE, y: y0 - LARGE, l: x1 - x0 + 2 * LARGE, h: y1 - y0 + 2 * LARGE });
  }
  // (lot T2b-17, vu à 390 × 844) une feuille qui lit une cellule n'a pas de trait : la bulle couvrait le cœur dont la feuille venait de s'ouvrir
  if (T.n === 0) for (let k = 0; k < T.nc; k++) liste.push({ x: T.cx[k] - AUTOUR, y: T.cy[k] - AUTOUR, l: 2 * AUTOUR, h: 2 * AUTOUR });
  return liste;
}
const LARGE = 6;
const surTrait = (T, b) => { if (T.n === 0) for (let k = 0; k < T.nc; k++) if (T.cx[k] > b.x && T.cx[k] < b.x + b.l && T.cy[k] > b.y && T.cy[k] < b.y + b.h) return true; for (let k = 0; k < T.n; k++) if (T.x[k] > b.x && T.x[k] < b.x + b.l && T.y[k] > b.y && T.y[k] < b.y + b.h) return true; return false; };
const surFiche = (q, b) => q.x < b.x + b.l && b.x < q.x + q.l && q.y < b.y + b.h && b.y < q.y + q.h;
/**
 * La bulle et le trait qu'une feuille annonce (`A` : traitAnnonce, null si rien n'est ouvert). `avant(A, bulle, datees)`, avant le modèle du HUD : la bulle à montrer, et dans `datees` ce qu'elle évite.
 * `apres(A, m, fiche)`, après lui : si elle n'a trouvé de place que sur le trait, ou sur la fiche ouverte elle-même (`fiche`, sa place ; 254 b 1), elle attend que la feuille se ferme ; `cede()` : vrai pendant ce temps, qui ne compte pas pour elle (rencontres.js).
 * (Tâche T2b-20, 254 b 6) `garde` : l'ouverture du dédale et sa flèche (reperes.js), null sans elles ; la bulle s'en écarte, feuille ou non ; sans autre place, elle attend, et revient quand il y en a une.
 */
export function creerBulleCede() {
  let cede = false;
  return {
    avant(A, bulle, datees, garde = null) { if (A === null) cede = false; else if (!cede && bulle !== null) eviterTrait(A.trait, datees); if (garde !== null && bulle !== null) datees.push(garde); return cede ? null : bulle; },
    apres(A, m, fiche = null, garde = null) {
      if (m.bulle === null) return;
      if ((A !== null && (surTrait(A.trait, m.bulle) || (fiche !== null && surFiche(fiche, m.bulle)))) || (garde !== null && surFiche(garde, m.bulle))) { m.bulle = null; cede = true; }
    },
    cede: () => cede,
  };
}

// ---------------------------------------------------------------- l'aller, le retour
/** Un glissement, en ms ; et sa borne (garde-fou de 226 b, un quart de seconde) : l'image qui la passerait finit le mouvement. */
export const DUREE_GLISSE = 180, BORNE_GLISSE = 240;
const doux = u => 1 - (1 - u) ** 3;
/**
 * La carte pendant qu'une feuille est ouverte. `image(t)`, avant le dessin : un pas du mouvement. `voir(A)`, après lui : ce que l'écran annonce, null si rien n'est ouvert ; `A` : { cle : ce qu'annonce
 * la feuille, trait (semer, à la vue du moment), rects, zone }. `suivre(gestes)` : les gestes du contrôle, que la page nourrit ; un doigt posé arrête la carte, et le toucher vise ce que le joueur voyait.
 * `reduit()` : le joueur demande moins de mouvement, la carte se place d'un coup.
 * (Lot T2b-17, 245 c) `voir(A, C)`, rien d'ouvert : `C`, coeurCouvert, son cœur sous un bouton : la carte glisse au plus court pour l'en sortir, une fois le doigt levé, et ne revient pas ; une fois par place.
 */
export function creerVueFeuille({ camera, reduit = () => false }) {
  const doigts = new Set(), pose = { cx: camera.cx, cy: camera.cy, echelle: camera.echelle }, va = { cx: 0, cy: 0, x0: 0, y0: 0, t0: 0, duree: 0, reste: false };
  // depart : où revenir ; laissee : la feuille sous laquelle le joueur a pris la carte ; neuf : un trait qu'aucun glissement n'a encore jugé ; perdu : ce que le dernier n'a pas pu montrer
  let instant = 0, avant = 0, depart = null, cle = null, laissee = null, neuf = false, perdu = 0, jugeX = NaN, jugeY = 0;
  const noter = () => { pose.cx = camera.cx; pose.cy = camera.cy; pose.echelle = camera.echelle; };
  const bougee = () => camera.cible !== null || camera.cx !== pose.cx || camera.cy !== pose.cy || camera.echelle !== pose.echelle;
  function partir(cx, cy) { if (cx === camera.cx && cy === camera.cy) { va.reste = false; return; } va.cx = cx; va.cy = cy; va.x0 = camera.cx; va.y0 = camera.cy; va.t0 = instant; va.duree = reduit() ? 0 : DUREE_GLISSE; va.reste = true; }
  // son cœur sous un bouton : jugé une fois à chaque place, la carte arrêtée ; un doigt posé retient le mouvement (image)
  function sortir({ trait, rects, zone }) {
    if (va.reste || camera.cible !== null || (trait.cx[0] === jugeX && trait.cy[0] === jugeY)) return;
    jugeX = trait.cx[0]; jugeY = trait.cy[0]; const e = camera.echelle, q = glissePour(trait, rects, zone, { x0: (camera.cx - camera.largeur) * e, x1: camera.cx * e, y0: (camera.cy - camera.hauteur) * e, y1: camera.cy * e });
    if (q.dx !== 0 || q.dy !== 0) partir(camera.cx - q.dx / e, camera.cy - q.dy / e);
  }
  return {
    suivre(gestes) {
      const { pointeur, annuler } = gestes;
      gestes.pointeur = e => { if (e?.phase === 'bas') doigts.add(e.id); else if (e?.phase === 'haut' || e?.phase === 'annule') doigts.delete(e.id); return pointeur(e); };
      gestes.annuler = t => { doigts.clear(); return annuler(t); };
    },
    image(t) {
      avant = instant; instant = t; if (!va.reste) return false;
      if (bougee()) { va.reste = false; return false; }   // le joueur a pris la carte : voir() la lui laisse
      if (doigts.size > 0) { va.t0 += t - avant; return false; }
      const p = t - va.t0, u = p >= va.duree || p + (t - avant) >= BORNE_GLISSE ? 1 : doux(p / va.duree);
      camera.cx = u === 1 ? va.cx : va.x0 + (va.cx - va.x0) * u; camera.cy = u === 1 ? va.cy : va.y0 + (va.cy - va.y0) * u; if (u === 1) va.reste = false;
      noter(); return true;
    },
    voir(A, C = null) {
      const prise = bougee(); if (prise) va.reste = false;
      if (A === null) { if (depart !== null && !prise && laissee === null && camera.echelle === depart.echelle) partir(depart.cx, depart.cy); depart = null; cle = null; laissee = null; neuf = false; noter(); if (C !== null) sortir(C); else jugeX = NaN; return; }
      if (A.cle !== cle) { cle = A.cle; neuf = true; }
      if (camera.cible !== null) { if (depart !== null) { depart = null; laissee = cle; } noter(); return; }   // elle va ailleurs : attendre qu'elle y soit
      if (prise && depart !== null) { depart = null; laissee = cle; }
      noter(); if (laissee === cle) return; laissee = null;
      if (depart === null) { depart = { cx: camera.cx, cy: camera.cy, echelle: camera.echelle }; neuf = true; }
      // la vue où la carte sera : le trait et la place libre s'y jugent, pas en chemin
      const T = A.trait, e = camera.echelle, ox = va.reste ? (camera.cx - va.cx) * e : 0, oy = va.reste ? (camera.cy - va.cy) * e : 0;
      for (let k = 0; k < T.n; k++) { T.x[k] += ox; T.y[k] += oy; } for (let k = 0; k < T.nc; k++) { T.cx[k] += ox; T.cy[k] += oy; }
      const cx = va.reste ? va.cx : camera.cx, cy = va.reste ? va.cy : camera.cy, p = perte(T, 0, 0, A.rects, A.zone, 0); if (!neuf && p <= perdu * 1.05 + 2 * PAS_TRAIT) return;
      neuf = false; const q = glissePour(T, A.rects, A.zone, { x0: (cx - camera.largeur) * e, x1: cx * e, y0: (cy - camera.hauteur) * e, y1: cy * e }); perdu = Math.min(p, perte(T, q.dx, q.dy, A.rects, A.zone, 0));
      if (q.dx !== 0 || q.dy !== 0) partir(cx - q.dx / e, cy - q.dy / e);
    },
  };
}
