// PLASMODE v2 — la toile 2D au-dessus de la toile WebGL (cahier du J1, § 5.4, § 5.7, § 7.6) : la lentille Flux, les
// épingles, les taches floues, la flèche du cœur affamé, les contours des structures, et ce que la peau ne reçoit pas :
// le cœur (un disque centré sur sa cellule, de 0,6 cellule, porté à 1 cellule quand trésor_S ≥ plafond_S) et le Lobe gras
// (le contour des cellules que rend lobeDe). Les positions viennent de la caméra ; tout se lit dans la trame.
//
// Deux couches, comme le bandeau : scene(vue, etat, camera, options) dit ce qui se dessine, en px de l'écran (Node le
// lit) ; creerLentilles({ toile }).dessiner(...) le pose sur la toile. La lentille Flux (etat.lentille === 1) écrit le
// débit de chaque tronçon épais en son milieu, le reste de chaque gisement révélé sur son centre et le Revenu du dernier
// pouls sous le cœur (suivi de « repu » tant qu'il l'est) ; les restes et le Revenu se posent d'abord, puis les tronçons
// par débit décroissant, et une étiquette qui en chevauche une déjà posée se cache (toujours la plus faible). Rien
// n'est écrit sur une tache floue. La flèche du cœur affamé se voit toujours, sans lentille.
import { versEcran } from './camera.js';
import { RAYON_EPINGLE, rayonCoeur, ligneStructure } from './selection.js';
import { gisementDe, jetonsVus, lobeDe, LOBE_MAX } from './vue-ecran.js';
import { FAIM_AFFAME } from './observer.js';
import {
  VIDE, GI_NUMERO, GI_X, GI_Y, GI_RESTE, GI_RESTE_INITIAL, GI_DEBIT, GI_TENU_RAYON, GI_LARGEUR, rayonDe, GI_LIGNES, TA_NUMERO, TA_CX, TA_CY, TA_RAYON, TA_CLASSE, TA_LARGEUR,
  TA_LIGNES, EP_NUMERO, EP_X, EP_Y, EP_TYPE, EP_T0, EP_LARGEUR, EP_LIGNES, CO_X, CO_Y, CO_REPU, CO_FAIM, CO_CIBLE_X, CO_CIBLE_Y,
  CO_LARGEUR, CO_LIGNES, BI_REVENU, ST_NUMERO, ST_LARGEUR, ST_LIGNES, TR_X0, TR_Y0, TR_X1, TR_Y1, TR_DEBIT, TR_LARGEUR,
  TR_LIGNES, NOMS_TYPES_EPINGLE,
} from './lecteur-trame.js';
import { ETIQUETTES, etiquetteDebit, etiquetteReste, etiquetteRevenu, etiquetteFaim } from './textes/eveil.js';

/** La taille du texte des étiquettes (px) et la hauteur de leur cadre. */
export const TAILLE_TEXTE = 14, HAUTEUR_ETIQUETTE = 18;
/** La largeur estimée d'une étiquette sans toile pour la mesurer : 8 px par signe et 4 px de chaque côté. */
export const largeurTexte = texte => 8 * [...String(texte)].length + 8;

const POLICE = `600 ${TAILLE_TEXTE}px system-ui, -apple-system, "Segoe UI", sans-serif`;
const DECALAGE_FLECHE = 12;   // px : l'étiquette de la flèche, au-dessus de son milieu

const dedans = (vue, x, y) => Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < vue.W && y < vue.H;
const chevauche = (p, q) => Math.abs(p.x - q.x) < (p.l + q.l) / 2 && Math.abs(p.y - q.y) < (p.h + q.h) / 2;

// ---------------------------------------------------------------- la lentille Flux

/**
 * Les étiquettes de la lentille Flux, posées dans l'ordre du § 5.4 : `{ posees, cachees }`, chacune
 * `{ genre: 'gisement' | 'revenu' | 'troncon', texte, x, y, l, h, debit? }` (x, y : le centre, en px ; l, h : le cadre).
 * Les restes des gisements révélés (champ 7) et le Revenu (sous le disque du premier cœur) se posent d'abord, sans se
 * cacher ; puis les tronçons épais (champ 16) par débit décroissant, chacun caché s'il chevauche une étiquette posée.
 * Une étiquette dont le centre sort de l'écran n'est pas posée. `mesurer(texte)` : la largeur d'une étiquette (la toile
 * mesure ; largeurTexte par défaut).
 */
export function etiquettesFlux(vue, camera, { mesurer = largeurTexte } = {}) {
  const posees = [], cachees = [], L = camera.largeurEcran, H = camera.hauteurEcran;
  const etiquette = (genre, texte, wx, wy, extra = {}) => {
    const p = versEcran(camera, wx, wy);
    return { genre, texte, x: p.x, y: p.y, l: mesurer(texte), h: HAUTEUR_ETIQUETTE, ...extra };
  };
  const visible = e => e.x >= 0 && e.y >= 0 && e.x <= L && e.y <= H;
  const G = vue.gisements;
  for (let r = 0; r < GI_LIGNES; r++) {
    const b = r * GI_LARGEUR;
    if (G[b + GI_NUMERO] < 0) continue;
    const e = etiquette('gisement', etiquetteReste(G[b + GI_RESTE]), G[b + GI_X] + 0.5, G[b + GI_Y] + 0.5);
    if (visible(e)) posees.push(e);
  }
  const C = vue.coeurs;
  for (let r = 0; r < CO_LIGNES; r++) {
    if (C[r * CO_LARGEUR + CO_X] < 0) continue;
    const e = etiquette('revenu', etiquetteRevenu(vue.bilan[BI_REVENU], (C[r * CO_LARGEUR + CO_REPU] & 1) === 1), C[r * CO_LARGEUR + CO_X] + 0.5, C[r * CO_LARGEUR + CO_Y] + 0.5);
    e.y += rayonCoeur(vue, r) * camera.echelle + HAUTEUR_ETIQUETTE;
    if (visible(e)) posees.push(e);
    break;
  }
  const T = vue.troncons, troncons = [];
  for (let r = 0; r < TR_LIGNES; r++) {
    const b = r * TR_LARGEUR;
    if (T[b + TR_X0] < 0) continue;
    troncons.push(etiquette('troncon', etiquetteDebit(T[b + TR_DEBIT]), (T[b + TR_X0] + T[b + TR_X1]) / 2 + 0.5, (T[b + TR_Y0] + T[b + TR_Y1]) / 2 + 0.5, { debit: T[b + TR_DEBIT], rang: r }));
  }
  troncons.sort((a, b) => b.debit - a.debit || a.rang - b.rang);
  for (const { rang, ...e } of troncons) {
    if (!visible(e)) continue;
    if (posees.some(q => chevauche(e, q))) cachees.push(e); else posees.push(e);
  }
  return { posees, cachees };
}

// ---------------------------------------------------------------- les contours

/**
 * Le contour d'un ensemble de cellules (des indices de la maille de la vue) : les côtés de ses cellules qui touchent une
 * cellule hors de l'ensemble ou le bord de la maille, chacun `[x0, y0, x1, y1]` en coordonnées du monde (coins des
 * cellules ; un côté horizontal va vers la droite, un vertical vers le bas).
 */
export function contour(vue, cellules) {
  const W = vue.W, H = vue.H, dans = new Set(), cotes = [];
  for (const i of cellules) dans.add(i);
  for (const i of dans) {
    const x = i % W, y = (i - x) / W;
    if (y === 0 || !dans.has(i - W)) cotes.push([x, y, x + 1, y]);
    if (y === H - 1 || !dans.has(i + W)) cotes.push([x, y + 1, x + 1, y + 1]);
    if (x === 0 || !dans.has(i - 1)) cotes.push([x, y, x, y + 1]);
    if (x === W - 1 || !dans.has(i + 1)) cotes.push([x + 1, y, x + 1, y + 1]);
  }
  return cotes;
}
// les côtés d'un contour en px de l'écran
const versPx = (camera, cotes) => cotes.map(([x0, y0, x1, y1]) => { const a = versEcran(camera, x0, y0), b = versEcran(camera, x1, y1); return [a.x, a.y, b.x, b.y]; });
// les cellules que le champ 4 donne au rang r + 1
function cellulesDuRang(vue, r) {
  const l = [];
  for (let i = 0; i < vue.N; i++) if (vue.structure[i] === r + 1) l.push(i);
  return l;
}

// ---------------------------------------------------------------- la flèche du cœur affamé

/** La longueur minimale de la flèche du cœur affamé, en cellules : elle ne se cache jamais sous le disque du cœur. */
export const FLECHE_MIN = 3;

/**
 * La flèche du cœur affamé (§ 1.4, § 1.6, § 5.4 : « le cœur affamé part vers ce qui nourrit le corps : une flèche le
 * montre, “Cœur affamé → flocon” » ; toujours visible). Sa tête, dans cet ordre :
 * 1. la cible de la migration (champ 11) quand elle est sur un flocon révélé : le centre de ce flocon ;
 * 2. sinon le flocon révélé du plus fort débit du dernier pouls (champ 7 ; à débit égal, le plus petit numéro) : ce qui
 *    nourrit le corps. Le cœur marche vers le barycentre de ce qu'il absorbe ; arrivé, sa cible est sa propre cellule et
 *    une flèche vers elle serait de longueur nulle (banc : jamais vue en jeu) ;
 * 3. sinon la cible de la migration, « Cœur affamé » ;
 * 4. sans cible distincte du cœur, l'étiquette seule au-dessus du cœur (`trait` faux).
 * Un trait plus court que FLECHE_MIN cellules est allongé dans sa direction. Rend `{ x0, y0, x1, y1, texte, trait }`.
 */
function flecheFaim(vue, camera, hx, hy, cx, cy, p) {
  const centre = (x, y) => versEcran(camera, x + 0.5, y + 0.5);
  const G = vue.gisements;
  let tete = null, versFlocon = false;
  if (cx >= 0 && cy >= 0 && dedans(vue, cx, cy)) {
    const g = gisementDe(vue, cy * vue.W + cx);
    if (g >= 0) { tete = centre(G[g * GI_LARGEUR + GI_X], G[g * GI_LARGEUR + GI_Y]); versFlocon = true; }
  }
  if (tete === null) {
    let meilleur = -1;
    for (let r = 0; r < GI_LIGNES; r++) {
      const b = r * GI_LARGEUR;
      if (G[b + GI_NUMERO] < 0 || !(G[b + GI_DEBIT] > 0)) continue;
      if (meilleur < 0 || G[b + GI_DEBIT] > G[meilleur * GI_LARGEUR + GI_DEBIT]
        || (G[b + GI_DEBIT] === G[meilleur * GI_LARGEUR + GI_DEBIT] && G[b + GI_NUMERO] < G[meilleur * GI_LARGEUR + GI_NUMERO])) meilleur = r;
    }
    if (meilleur >= 0) { tete = centre(G[meilleur * GI_LARGEUR + GI_X], G[meilleur * GI_LARGEUR + GI_Y]); versFlocon = true; }
  }
  if (tete === null && cx >= 0 && cy >= 0 && (cx !== hx || cy !== hy)) tete = centre(cx, cy);
  if (tete === null) return { x0: p.x, y0: p.y, x1: p.x, y1: p.y, texte: etiquetteFaim(false), trait: false };
  const dx = tete.x - p.x, dy = tete.y - p.y, l = Math.sqrt(dx * dx + dy * dy), min = FLECHE_MIN * camera.echelle;
  if (l === 0) return { x0: p.x, y0: p.y, x1: p.x, y1: p.y, texte: etiquetteFaim(versFlocon), trait: false };
  const k = l < min ? min / l : 1;
  return { x0: p.x, y0: p.y, x1: p.x + dx * k, y1: p.y + dy * k, texte: etiquetteFaim(versFlocon), trait: true };
}

// ---------------------------------------------------------------- la scène

const lobe = new Int32Array(LOBE_MAX);

/**
 * Ce que la toile dessine, en px de l'écran. `etat` : controle.etat() (feuille, lentille, ruban) ; `options.emergences` :
 * les puces des premières apparitions (actives() du suivi de hud.js), dont la structure reçoit son contour. Rend
 * `{ taches: [{ x, y, r, classe }], epingles: [{ x, y, r, type, attente }], coeurs: [{ x, y, r, gonfle }], lobes:
 * [côtés], contours: [{ numero, segments, choisi, emergence }], fleche: { x0, y0, x1, y1, texte } | null, ruban:
 * { x0, y0, x1, y1, valide, texte } | null, etiquettes: { posees, cachees } | null }`. Les épingles ont le glyphe de 8 px
 * de la sélection ; les cibles en attente des jetons verrouillés (champ 10) suivent, en attente. La flèche part du cœur
 * affamé (faim ≥ 3) vers la cible de sa migration.
 */
export function scene(vue, etat = {}, camera, { emergences = [], mesurer, sortie = {} } = {}) {
  const e = etat ?? {}, ech = camera.echelle;
  const centre = (x, y) => versEcran(camera, x + 0.5, y + 0.5);
  // les listes de la sortie et leurs objets sont repris d'un appel à l'autre (la toile garde sa sortie) : vidées, puis
  // remplies d'objets déjà faits ; un objet neuf ne naît que quand une liste dépasse ce qu'elle a déjà tenu
  const liste = nom => { const l = (sortie[nom] ??= []); (sortie.reserve ??= {})[nom] ??= []; l.length = 0; return l; };
  const objet = (nom, l) => { const r = sortie.reserve[nom]; const o = r[l.length] ??= {}; l.push(o); return o; };
  const taches = liste('taches'), T = vue.taches;
  for (let r = 0; r < TA_LIGNES; r++) {
    const b = r * TA_LARGEUR;
    if (T[b + TA_NUMERO] < 0) continue;
    const p = centre(T[b + TA_CX], T[b + TA_CY]), o = objet('taches', taches);
    o.x = p.x; o.y = p.y; o.r = T[b + TA_RAYON] * ech; o.classe = T[b + TA_CLASSE];
  }
  // les flocons révélés (champ 7) : nets, comme les cibles de la v1 (§ 1.2) ; un cercle au bord du disque (rayon + ½)
  const flocons = liste('flocons'), G = vue.gisements;
  for (let r = 0; r < GI_LIGNES; r++) {
    const b = r * GI_LARGEUR;
    if (G[b + GI_NUMERO] < 0) continue;
    const p = centre(G[b + GI_X], G[b + GI_Y]), reste = G[b + GI_RESTE], initial = G[b + GI_RESTE_INITIAL], o = objet('flocons', flocons);
    o.numero = G[b + GI_NUMERO]; o.x = p.x; o.y = p.y; o.r = (rayonDe(G[b + GI_TENU_RAYON]) + 0.5) * ech; o.vide = !(reste > 0);
    o.part = initial > 0 ? Math.max(0, Math.min(1, reste / initial)) : 0;
  }
  const epingles = liste('epingles'), P = vue.epingles;
  const epingle = (p, type, attente) => { const o = objet('epingles', epingles); o.x = p.x; o.y = p.y; o.r = RAYON_EPINGLE; o.type = NOMS_TYPES_EPINGLE[type] ?? 'etendue'; o.attente = attente; };
  for (let r = 0; r < EP_LIGNES; r++) {
    const b = r * EP_LARGEUR;
    if (P[b + EP_NUMERO] === VIDE) continue;
    epingle(centre(P[b + EP_X], P[b + EP_Y]), P[b + EP_TYPE], false);
  }
  for (const a of jetonsVus(vue, sortie.jetons ??= { libres: 0, pris: 0, verrouilles: 0, prochainLibre: -1, attentes: [] }).attentes) epingle(centre(a.x, a.y), a.type, true);
  // la question ouverte : le rang de chaque épingle dans ses choix (la plus ancienne d'abord, comme questionDe de hud.js)
  const marques = liste('marques');
  if (e.question) {
    const l = [];
    for (let r = 0; r < EP_LIGNES; r++) { const b = r * EP_LARGEUR; if (P[b + EP_NUMERO] !== VIDE) l.push({ n: P[b + EP_NUMERO], t0: P[b + EP_T0], x: P[b + EP_X], y: P[b + EP_Y] }); }
    l.sort((a, b) => a.t0 - b.t0 || a.n - b.n);
    l.forEach((q, k) => { const p = centre(q.x, q.y); marques.push({ texte: String(k + 1), ax: p.x, ay: p.y, x: p.x, y: p.y - RAYON_EPINGLE - HAUTEUR_ETIQUETTE / 2 - 2 }); });
  }
  const coeurs = liste('coeurs'), lobes = liste('lobes'), C = vue.coeurs;
  let fleche = null;
  for (let r = 0; r < CO_LIGNES; r++) {
    const b = r * CO_LARGEUR;
    if (C[b + CO_X] < 0) continue;
    const rayon = rayonCoeur(vue, r), p = centre(C[b + CO_X], C[b + CO_Y]), o = objet('coeurs', coeurs);
    o.x = p.x; o.y = p.y; o.r = rayon * ech; o.gonfle = rayon > 0.6;
    const n = lobeDe(vue, r, lobe);
    if (n > 0) lobes.push(...versPx(camera, contour(vue, lobe.subarray(0, n))));
    if (fleche === null && C[b + CO_FAIM] >= FAIM_AFFAME) fleche = flecheFaim(vue, camera, C[b + CO_X], C[b + CO_Y], C[b + CO_CIBLE_X], C[b + CO_CIBLE_Y], p);
  }
  // les contours : la structure de la feuille ouverte, et celles des premières apparitions
  const contours = liste('contours'), faits = new Set();
  const ajouter = (numero, t, choisi, emergence) => {
    const r = ligneStructure(vue, numero, t);
    if (r < 0 || faits.has(r)) return;
    faits.add(r);
    contours.push({ numero, segments: versPx(camera, contour(vue, cellulesDuRang(vue, r))), choisi, emergence });
  };
  if (e.feuille && e.feuille.genre === 'structure') ajouter(e.feuille.numero, e.feuille.t, true, false);
  for (const a of emergences) ajouter(a.numero, a.t, false, true);
  const ruban = e.ruban ? { x0: e.ruban.x0, y0: e.ruban.y0, x1: e.ruban.x, y1: e.ruban.y, valide: !!e.ruban.valide, texte: ETIQUETTES.appel } : null;
  const etiquettes = e.lentille === 1 ? etiquettesFlux(vue, camera, mesurer ? { mesurer } : {}) : null;
  sortie.fleche = fleche; sortie.ruban = ruban; sortie.etiquettes = etiquettes;
  return sortie;
}

// ---------------------------------------------------------------- le dessin

const COULEURS = {
  flocon: 'rgba(205, 255, 220, 0.8)', floconVide: 'rgba(205, 255, 220, 0.35)',
  tache: ['rgba(214, 196, 120, 0.22)', 'rgba(214, 196, 120, 0.3)', 'rgba(214, 196, 120, 0.38)'],
  epingle: '#f4ead0', epingleBord: 'rgba(20, 16, 10, 0.85)', coeur: 'rgba(255, 214, 92, 0.92)', coeurBord: 'rgba(80, 50, 10, 0.9)',
  lobe: 'rgba(255, 214, 92, 0.75)', contour: 'rgba(240, 232, 205, 0.85)', choisi: '#ffffff', fleche: '#ffcf5a',
  ruban: 'rgba(240, 232, 205, 0.9)', rubanNon: 'rgba(240, 232, 205, 0.4)', fond: 'rgba(16, 13, 9, 0.78)', texte: '#f4ead0',
};

/**
 * La toile des lentilles, posée sur la toile WebGL, de même taille. `densite()` : les pixels physiques par pixel CSS.
 * `dessiner(vue, etat, camera, { largeur, hauteur, emergences })` redimensionne la toile à l'écran, efface et dessine la
 * scène ; rend la scène.
 */
export function creerLentilles({ toile, densite = () => globalThis.devicePixelRatio || 1 } = {}) {
  const ctx = toile.getContext('2d'), sortie = {};   // la scène, reprise d'une image à l'autre
  const mesurer = texte => {
    if (ctx && typeof ctx.measureText === 'function') {
      ctx.font = POLICE;
      const m = ctx.measureText(texte);
      if (m && Number.isFinite(m.width)) return Math.ceil(m.width) + 8;
    }
    return largeurTexte(texte);
  };
  function segments(liste, couleur, epaisseur, pointille) {
    if (liste.length === 0) return;
    ctx.strokeStyle = couleur; ctx.lineWidth = epaisseur; ctx.setLineDash(pointille ? [4, 3] : []);
    ctx.beginPath();
    for (const [x0, y0, x1, y1] of liste) { ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); }
    ctx.stroke();
  }
  function texte(t, x, y, l = largeurTexte(t)) {
    ctx.fillStyle = COULEURS.fond;
    ctx.fillRect(x - l / 2, y - HAUTEUR_ETIQUETTE / 2, l, HAUTEUR_ETIQUETTE);
    ctx.fillStyle = COULEURS.texte;
    ctx.fillText(t, x, y);
  }

  function dessiner(vue, etat, camera, { largeur = camera.largeurEcran, hauteur = camera.hauteurEcran, emergences = [] } = {}) {
    const d = densite() || 1, l = Math.max(1, Math.round(largeur * d)), h = Math.max(1, Math.round(hauteur * d));
    if (toile.width !== l) toile.width = l;
    if (toile.height !== h) toile.height = h;
    if (toile.style) { toile.style.width = `${largeur}px`; toile.style.height = `${hauteur}px`; }
    const s = scene(vue, etat, camera, { emergences, mesurer, sortie });
    if (!ctx) return s;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, l, h);
    ctx.setTransform(d, 0, 0, d, 0, 0);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.font = POLICE; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    // les taches floues : un disque fondu, plus dense pour une classe plus riche
    for (const t of s.taches) {
      const g = typeof ctx.createRadialGradient === 'function' ? ctx.createRadialGradient(t.x, t.y, 0, t.x, t.y, t.r) : null;
      const couleur = COULEURS.tache[t.classe] ?? COULEURS.tache[0];
      if (g && typeof g.addColorStop === 'function') { g.addColorStop(0, couleur); g.addColorStop(1, 'rgba(214, 196, 120, 0)'); ctx.fillStyle = g; }
      else ctx.fillStyle = couleur;
      ctx.beginPath(); ctx.arc(t.x, t.y, t.r, 0, 2 * Math.PI); ctx.fill();
    }
    // les flocons révélés : un halo vert et un cœur lumineux (plus vif quand il reste plus), puis un cercle net ; un
    // flocon vide n'a que son cercle, en pointillé
    for (const f of s.flocons) {
      if (!f.vide) {
        const a = 0.35 + 0.45 * f.part, g = typeof ctx.createRadialGradient === 'function' ? ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, 1.8 * f.r) : null;
        if (g && typeof g.addColorStop === 'function') {
          g.addColorStop(0, `rgba(215, 255, 225, ${a})`); g.addColorStop(0.35, `rgba(120, 235, 160, ${0.6 * a})`); g.addColorStop(1, 'rgba(120, 235, 160, 0)');
          ctx.fillStyle = g;
        } else ctx.fillStyle = `rgba(120, 235, 160, ${0.4 * a})`;
        ctx.beginPath(); ctx.arc(f.x, f.y, 1.8 * f.r, 0, 2 * Math.PI); ctx.fill();
        ctx.fillStyle = 'rgba(235, 255, 240, 0.95)';
        ctx.beginPath(); ctx.arc(f.x, f.y, Math.max(2.5, 0.18 * f.r), 0, 2 * Math.PI); ctx.fill();
      }
      ctx.setLineDash(f.vide ? [3, 4] : []);
      ctx.strokeStyle = f.vide ? COULEURS.floconVide : COULEURS.flocon; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 2 * Math.PI); ctx.stroke();
    }
    ctx.setLineDash([]);
    // le Lobe gras, les contours des structures
    segments(s.lobes, COULEURS.lobe, 1.5, true);
    for (const c of s.contours) segments(c.segments, c.choisi ? COULEURS.choisi : COULEURS.contour, c.choisi ? 2.5 : 2, false);
    // le cœur : un disque centré sur sa cellule
    for (const c of s.coeurs) {
      ctx.setLineDash([]);
      ctx.fillStyle = COULEURS.coeur; ctx.strokeStyle = COULEURS.coeurBord; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(c.x, c.y, c.r, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
    }
    // les épingles : pleine (Appel sur un gisement), creuse (étendue), pointillée (cible en attente d'un jeton)
    for (const p of s.epingles) {
      ctx.setLineDash(p.attente ? [3, 3] : []);
      ctx.lineWidth = 2; ctx.strokeStyle = p.attente ? COULEURS.epingle : COULEURS.epingleBord;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 2 * Math.PI);
      if (!p.attente) { ctx.fillStyle = p.type === 'gisement' ? COULEURS.epingle : 'rgba(244, 234, 208, 0.25)'; ctx.fill(); }
      ctx.stroke();
      if (!p.attente && p.type !== 'gisement') { ctx.strokeStyle = COULEURS.epingle; ctx.beginPath(); ctx.arc(p.x, p.y, p.r - 3, 0, 2 * Math.PI); ctx.stroke(); }
    }
    ctx.setLineDash([]);
    // la flèche du cœur affamé, toujours
    if (s.fleche && !s.fleche.trait) texte(s.fleche.texte, s.fleche.x0, s.fleche.y0 - DECALAGE_FLECHE - HAUTEUR_ETIQUETTE, mesurer(s.fleche.texte));
    else if (s.fleche) {
      const f = s.fleche, a = Math.atan2(f.y1 - f.y0, f.x1 - f.x0), pointe = 10;
      ctx.strokeStyle = COULEURS.fleche; ctx.fillStyle = COULEURS.fleche; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(f.x0, f.y0); ctx.lineTo(f.x1, f.y1); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(f.x1, f.y1);
      ctx.lineTo(f.x1 - pointe * Math.cos(a - 0.45), f.y1 - pointe * Math.sin(a - 0.45));
      ctx.lineTo(f.x1 - pointe * Math.cos(a + 0.45), f.y1 - pointe * Math.sin(a + 0.45));
      ctx.closePath(); ctx.fill();
      texte(f.texte, (f.x0 + f.x1) / 2, (f.y0 + f.y1) / 2 - DECALAGE_FLECHE - HAUTEUR_ETIQUETTE / 2, mesurer(f.texte));
    }
    // le ruban « Appel »
    if (s.ruban) {
      const r = s.ruban;
      ctx.strokeStyle = r.valide ? COULEURS.ruban : COULEURS.rubanNon; ctx.lineWidth = 6; ctx.setLineDash(r.valide ? [] : [8, 6]);
      ctx.beginPath(); ctx.moveTo(r.x0, r.y0); ctx.lineTo(r.x1, r.y1); ctx.stroke();
      ctx.setLineDash([]);
      // l'étiquette reste dans l'écran, même quand le doigt va au bord (banc : « Appel » coupé à gauche)
      const l = mesurer(r.texte), m = 4;
      texte(r.texte, Math.min(Math.max(r.x1, l / 2 + m), largeur - l / 2 - m), Math.max(r.y1 - 28, HAUTEUR_ETIQUETTE / 2 + m), l);
    }
    // le rang de chaque épingle dans « Remplacer quelle épingle ? »
    for (const m of s.marques) texte(m.texte, m.x, m.y, mesurer(m.texte) + 6);
    // la lentille Flux
    if (s.etiquettes) for (const e of s.etiquettes.posees) texte(e.texte, e.x, e.y, e.l);
    return s;
  }

  return { dessiner };
}
