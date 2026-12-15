// Aide des essais de l'écran de l'acte II pour les échanges (lot I4 du J3 ; tests/rivale-acte2.test.mjs,
// tests/controle-acte2.test.mjs) : une vue fabriquée avec une rivale au contact (champs 23, 24, 25 et 39), et la mesure de
// la hauteur d'une feuille, celle du test J3-88 (gisement) de tests/feuilles-acte2.test.mjs (8 px par signe, lignes de
// 17 px, titres de 20 px, boutons de 48 px séparés de 6 px, marges de 10 et 14 px), étendue à la grille de plus de 3
// boutons sans aperçu (data-grille="2" : 2 colonnes en paysage, 3 en portrait).
import { creerLecteur } from '../../src/interface/lecteur-trame.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../../src/interface/camera.js';
import { creerControle } from '../../src/interface/controle.js';
import { disposition } from '../../src/interface/hud.js';
import { largeurTexte } from '../../src/interface/lentilles.js';
import { fabriquerTrame } from './fabrique-trame.mjs';

const lecteur = creerLecteur();

// 12 × 8 ; le joueur en (1..4, 1..3), la rivale (organisme 2) en (5..6, 1..3) : au contact par (4, 1) – (5, 1)
export const CARTE = [
  '############',
  '#111122....#',
  '#111122....#',
  '#111122....#',
  '#..........#',
  '#..........#',
  '#..........#',
  '############',
];
// la même, la rivale écartée d'une cellule : aucun contact
export const CARTE_SANS_CONTACT = CARTE.map(l => l.replace('111122', '1111.2'));
// le champ 39 de l'organisme 2 : Humeur 3, Pacte jusqu'au tic 5 400, pas de Pacte rompu, Front commun actif (seuil 0,50,
// part 0,42), proposition ouverte (la rivale donne 40 P et demande 12 S, jusqu'au tic 780), 2 d'Humeur de dons, aucun
// raid, contactAmi 4, besoins S en manque (2), P en prend (1), M hors jeu (−1)
export const RELATION = [3, 5400, -1, 1, 500, 420, 1, 40, 0, 12, 780, 2, 0, 0, 0, 4, 2, 1, -1];
export const TOUTES = ['appel', 'morsure', 'traiter', 'troc', 'tribut', 'pacte', 'fusionner'];

/**
 * Une vue de l'acte II (K = 2) ; o : { carte, tic, relations, merci, intentions, humeur } et (lot I4, banc du contrôle)
 * `en_plus` (des clés de la description de la fabrique : gisements, evenements, structures…), `j2` et `j3` (des clés
 * ajoutées à celles de la vue : pioche, additionFantome ; apercuActe, retenue, sitesOrgane…).
 */
export function vueRivale(o = {}) {
  const tic = o.tic ?? 600, carte = o.carte ?? CARTE;
  return lecteur.lire(fabriquerTrame({
    ...(o.en_plus ?? {}),
    carte, tic, revele: true,
    coeurs: o.coeurs ?? [{ x: 1, y: 2, tresor: [40, 12, 0], plafond: [120, 60, 0] }],
    jetons: { libres: 2 },
    j2: {
      souches: [[1, 1, 60, 0, 0, 0, 1, 12, 0, 0], [2, 4, 120, 0, 0, o.humeur ?? 3, o.merci ? 9 : 1, 6, 5000, 50000]],
      feuilles: [[10, 20, 30, 40, 50, 2, 8, 3, 12, 4]],
      intentionsAutres: o.intentions ?? [[2, 11, 6, 2, 0, 780]],
      // (correction avant le code : la rivale à merci du joueur porte aussi sa ligne au champ 27, comme au banc de
      // tests/controle-j2.test.mjs ; la forme d'avant n'avait pas cette ligne)
      ...(o.merci ? { mercisCicatrices: [[2, 0, 480, 1]] } : {}),
      ...(o.j2 ?? {}),
    },
    j3: { ...(o.relations === null ? {} : { relations: o.relations ?? [RELATION] }), ...(o.j3 ?? {}) },
  }));
}

/**
 * (Lot I4) Le banc du contrôle de l'acte II : la caméra sur la carte 12 × 8 en paysage 823 × 707, le contrôle avec les
 * notions `notions`, ses soumissions, ses fantômes lancés et annulés ; `trame(o)` lit vueRivale(o) (les options de la
 * dernière trame restent celles du banc, `o` les complète), `toucher(x, y)` un toucher au centre de la cellule,
 * `bouton(nom, k)` un bouton ; touchers() compte les touchers et les boutons.
 */
export function bancRivale(notions, base = {}) {
  const camera = creerCamera({ largeur: 12, hauteur: 8 });
  redimensionner(camera, 823, 707);
  poserBoite(camera, { cx: 6, cy: 4, rayon: 5 });
  const soumis = [], lances = [], annules = [];
  const ctl = creerControle({ camera, notions, soumettre: c => soumis.push(c), lancerFantome: c => lances.push(c), annulerFantome: () => annules.push(1) });
  let t = 1000, touchers = 0;
  const p = (phase, q) => ctl.gestes.pointeur({ phase, id: 1, x: q.x, y: q.y, t, genre: 'doigt', bouton: 0 });
  const attendre = ms => { t += ms; ctl.image(t, ms / 1000); };
  const b = {
    camera, ctl, soumis, lances, annules, touchers: () => touchers,
    trame(o = {}) { ctl.trame(vueRivale({ ...base, ...o })); return b; },
    toucher(x, y) { const q = versEcran(camera, x + 0.5, y + 0.5); p('bas', q); attendre(50); p('haut', q); attendre(50); touchers++; },
    bouton(nom, k) { touchers++; return k === undefined ? ctl.bouton(nom) : ctl.bouton(nom, k); },
    glisser(a, c) {
      const qa = versEcran(camera, a[0] + 0.5, a[1] + 0.5), qc = versEcran(camera, c[0] + 0.5, c[1] + 0.5);
      p('bas', qa);
      for (let k = 1; k <= 5; k++) { attendre(30); p('bouge', { x: qa.x + (qc.x - qa.x) * k / 5, y: qa.y + (qc.y - qa.y) * k / 5 }); }
      p('haut', qc); attendre(20);
    },
    feuille: () => ctl.etat().feuille,
  };
  return b.trame();
}

// -------- hauteur et lexique (méthode du test J3-88 (gisement) de tests/feuilles-acte2.test.mjs)
const LIGNE = 17, TITRE = 20, BOUTON = 48, ECART_BOUTONS = 6, ECART = 14, MARGE_V = 10, MARGE_H = 14;
const nLignes = (liste, l) => liste.reduce((n, t) => n + Math.max(1, Math.ceil(largeurTexte(t) / Math.max(1, l))), 0);
/** La hauteur estimée de la feuille f dans la forme donnée ; rend [h, hauteur de la place]. */
export function hauteurFeuille(f, forme) {
  const [L, Hc] = forme === 'paysage' ? [823, 707] : [369, 905];
  const p = disposition(L, Hc, { j2: true }).places.feuille, utile = p.l - 2 * MARGE_H;
  const boutons = [...f.decisions], apercu = boutons.some(b => b.apercu !== undefined), nombreux = !apercu && boutons.length > 3;
  const textesBouton = b => [b.texte, b.apercu].filter(t => t !== undefined);
  const lBouton = boutons.length ? Math.max(96, 2 * MARGE_H + Math.max(...boutons.flatMap(b => textesBouton(b).map(largeurTexte)))) : 0;
  const hBouton = b => Math.max(BOUTON, LIGNE * textesBouton(b).length);
  const colonnes = apercu ? 2 : nombreux ? (forme === 'paysage' ? 2 : 3) : 1, grille = apercu || nombreux;
  const rangees = Math.ceil(boutons.length / colonnes), G = colonnes * lBouton + (colonnes - 1) * ECART_BOUTONS;
  let hDecision = boutons.length ? TITRE + (rangees - 1) * ECART_BOUTONS : 0;
  for (let r = 0; r < rangees; r++) hDecision += Math.max(...boutons.slice(r * colonnes, (r + 1) * colonnes).map(hBouton));
  let h;
  if (forme === 'paysage') {
    const reste = utile - G - 2 * ECART, lVu = reste / 3, lPourquoi = 2 * reste / 3;
    h = 2 * MARGE_V + Math.max(TITRE + LIGNE * nLignes(f.vu, lVu), TITRE + LIGNE * nLignes(f.pourquoi, lPourquoi), hDecision);
  } else if (grille) {
    h = 2 * MARGE_V + TITRE + LIGNE * nLignes(f.vu, utile) + 10 + hDecision + 10 + TITRE + LIGNE * nLignes(f.pourquoi, utile);
  } else {
    const lVu = utile - G - ECART;
    h = 2 * MARGE_V + Math.max(TITRE + LIGNE * nLignes(f.vu, lVu), hDecision) + 10 + TITRE + LIGNE * nLignes(f.pourquoi, utile);
  }
  return [h, p.h];
}
export const textesFeuille = f => [...f.vu, ...f.pourquoi, ...f.decisions.flatMap(d => [d.texte, d.apercu].filter(t => t !== undefined))];


// -------- (lot I4b, J3-93 première passe) la place des boutons de la feuille, par la même méthode que hauteurFeuille
/**
 * Les rectangles d'écran des boutons de décision de la feuille f (`f.decisions`, dans l'ordre), dans la forme donnée, par
 * le modèle de hauteurFeuille (la feuille du J2 de hud.js et ecran-j2.js : marges 10 et 14 px, sections séparées de 14 px,
 * titres de 20 px, boutons d'au moins 96 × 48 px séparés de 6 px ; la grille de 2 colonnes, 3 au portrait). Au paysage,
 * la section des décisions est la dernière de la rangée, à droite ; au portrait, à droite de Vu sans grille, sous Vu (pleine
 * largeur, 10 px plus bas) avec grille. `sousFantome` : au portrait, la feuille passe sous la boîte du fantôme (96 px).
 * Rend [{ x, y, l, h, k }], k le rang du bouton dans f.decisions. Un modèle : la mise en page réelle se mesure au banc (I6).
 */
export function rectsDecisions(f, forme, { sousFantome = false } = {}) {
  const [L, Hc] = forme === 'paysage' ? [823, 707] : [369, 905];
  const P = disposition(L, Hc, { j2: true }).places.feuille, p = forme === 'portrait' && sousFantome ? { ...P, y: P.y + 96 } : P, utile = p.l - 2 * MARGE_H;
  const boutons = [...f.decisions], apercu = boutons.some(b => b.apercu !== undefined), nombreux = !apercu && boutons.length > 3;
  if (!boutons.length) return [];
  const textesBouton = b => [b.texte, b.apercu].filter(t => t !== undefined);
  const lBouton = Math.max(96, 2 * MARGE_H + Math.max(...boutons.flatMap(b => textesBouton(b).map(largeurTexte))));
  const hBouton = b => Math.max(BOUTON, LIGNE * textesBouton(b).length);
  const colonnes = apercu ? 2 : nombreux ? (forme === 'paysage' ? 2 : 3) : 1, grille = apercu || nombreux;
  const G = colonnes * lBouton + (colonnes - 1) * ECART_BOUTONS;
  let x0, y0;
  if (forme === 'paysage' || !grille) { x0 = p.x + p.l - MARGE_H - G; y0 = p.y + MARGE_V + TITRE; }
  else { x0 = p.x + MARGE_H; y0 = p.y + MARGE_V + TITRE + LIGNE * nLignes(f.vu, utile) + 10 + TITRE; }
  const rects = [], rangees = Math.ceil(boutons.length / colonnes);
  let y = y0;
  for (let r = 0; r < rangees; r++) {
    const rangee = boutons.slice(r * colonnes, (r + 1) * colonnes), h = Math.max(...rangee.map(hBouton));
    rangee.forEach((b, c) => rects.push({ x: x0 + c * (lBouton + ECART_BOUTONS), y, l: lBouton, h, k: r * colonnes + c }));
    y += h + ECART_BOUTONS;
  }
  return rects;
}
/**
 * Le rectangle de [Confirmer] dans la boîte du fantôme (ecran-j2.js : au paysage, la place des puces au-dessus de la
 * feuille ; au portrait, le haut de la feuille, 96 px), centrée, marges de 10 px, le texte du fantôme puis le bouton
 * séparés de 10 px ; le bouton d'au moins 96 × 48 px, centré en hauteur. `texte` : celui de la boîte (« Fantôme 0 % »).
 */
export function rectConfirmer(forme, texte, bouton = 'Confirmer') {
  const [L, Hc] = forme === 'paysage' ? [823, 707] : [369, 905];
  const d = disposition(L, Hc, { j2: true }), f = d.places.feuille;
  const boite = forme === 'paysage' ? d.places.puces : { x: f.x, y: f.y, l: f.l, h: 96 };
  const lT = Math.min(largeurTexte(texte), boite.l - 20 - 10 - 96), lB = Math.max(96, largeurTexte(bouton) + 2 * MARGE_H - 8);
  const x = boite.x + (boite.l - (lT + 10 + lB)) / 2 + lT + 10;
  return { x, y: boite.y + (boite.h - BOUTON) / 2, l: lB, h: BOUTON };
}
