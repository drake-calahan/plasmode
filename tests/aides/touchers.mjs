// J1-18 Touchers (cahier du J1, § 2.3 et § 6.3) : des touchers bruités de ± 12 px (tirage uniforme à graine) sur les cibles
// d'une trame d'Éveil, au palier × 1, joués par le contrôle (gestes compris), loupe de sélection comprise ; et la règle
// statistique D13 (§ 2.1). Sert à tests/selection.test.mjs, sur des trames fabriquées comme sur celles de J1-01, et peut
// servir à l'arène (`--critere 18`) sur les graines 1 à 10.
import { creerControle, LOUPE_FACTEUR } from '../../src/interface/controle.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../../src/interface/camera.js';
import { selectionner, memeCible, enScene, PORTEE_STRUCTURE } from '../../src/interface/selection.js';
import { gisementDe, tacheDe, jetonsVus } from '../../src/interface/vue-ecran.js';
import {
  VIDE, EP_NUMERO, EP_X, EP_Y, EP_LARGEUR, EP_LIGNES, CO_X, CO_Y, CO_LARGEUR, CO_LIGNES, ST_NUMERO, ST_TYPE, ST_X, ST_Y, ST_LARGEUR, ST_LIGNES,
  GI_NUMERO, GI_X, GI_Y, GI_RESTE, GI_LARGEUR, GI_LIGNES, TA_NUMERO, TA_CX, TA_CY, TA_LARGEUR, TA_LIGNES,
} from '../../src/interface/lecteur-trame.js';

/** Le bruit des touchers, en px, et l'aimant du doigt. */
export const BRUIT = 12, AIMANT_DOIGT = 14;
/**
 * Les deux lectures de « bruités de ± 12 px (tirage uniforme à graine) » : `disque`, un point uniforme du disque de 12 px
 * autour du point visé (le doigt tombe à 12 px au plus de la cible, dans l'aimant de 14 px) ; `carre`, chaque axe uniforme
 * sur [−12, 12] (le doigt peut tomber à 12·√2 ≈ 17 px) : la lecture retenue par le directeur (arbitrage du 06/12 sur le
 * rapport du lot B), la plus dure, par défaut. Chacune rend [bx, by] et l'écart le plus grand.
 */
export const BRUITS = Object.freeze({
  disque: Object.freeze({ tirer(alea) { const r = BRUIT * Math.sqrt(alea.suivant()), a = 2 * Math.PI * alea.suivant(); return [r * Math.cos(a), r * Math.sin(a)]; }, ecart: BRUIT }),
  carre: Object.freeze({ tirer(alea) { return [(alea.suivant() * 2 - 1) * BRUIT, (alea.suivant() * 2 - 1) * BRUIT]; }, ecart: BRUIT * Math.SQRT2 }),
});
/** La boîte d'Éveil (§ 4.1), qui fixe le palier × 1. */
export const BOITE_EVEIL = Object.freeze({ cx: 52, cy: 52, rayon: 50 });

/**
 * Les cibles d'une vue, chacune avec le point visé (le centre de sa cellule, en cellules) :
 * - `{ genre: 'epingle', numero }`, `{ genre: 'coeur', rang }`, `{ genre: 'structure', numero }` (la puce du champ 15) :
 *   le résultat attendu est leur feuille ;
 * - `{ genre: 'flocon', rang }` (un flocon révélé du champ 7, reste > 0) et `{ genre: 'tache', rang }` (champ 8) : le
 *   résultat attendu est l'Appel sur eux. Un flocon ou une tache n'est une cible que s'il est libre : aucune forme
 *   (épingle, cœur, structure) n'est à portée d'un toucher bruité visant son centre (formeAPortee) ; sinon c'est cette
 *   forme que le doigt touche là, et elle est elle-même une cible.
 */
export function ciblesDe(vue, echelle, ecart = BRUIT) {
  const cibles = [], E = vue.epingles, C = vue.coeurs, S = vue.structures, G = vue.gisements, T = vue.taches;
  for (let r = 0; r < EP_LIGNES; r++) if (E[r * EP_LARGEUR + EP_NUMERO] !== VIDE)
    cibles.push({ genre: 'epingle', numero: E[r * EP_LARGEUR + EP_NUMERO], x: E[r * EP_LARGEUR + EP_X] + 0.5, y: E[r * EP_LARGEUR + EP_Y] + 0.5 });
  for (let r = 0; r < CO_LIGNES; r++) if (C[r * CO_LARGEUR + CO_X] >= 0)
    cibles.push({ genre: 'coeur', rang: r, x: C[r * CO_LARGEUR + CO_X] + 0.5, y: C[r * CO_LARGEUR + CO_Y] + 0.5 });
  // les structures mises en scène (§ 1.5), nommées par leur numéro et leur type t (la logique numérote par type)
  for (let r = 0; r < ST_LIGNES; r++) if (S[r * ST_LARGEUR + ST_NUMERO] !== VIDE && enScene(S[r * ST_LARGEUR + ST_TYPE]))
    cibles.push({ genre: 'structure', numero: S[r * ST_LARGEUR + ST_NUMERO], t: S[r * ST_LARGEUR + ST_TYPE] & 15, x: S[r * ST_LARGEUR + ST_X] + 0.5, y: S[r * ST_LARGEUR + ST_Y] + 0.5 });
  const libre = (x, y) => !formeAPortee(vue, x, y, echelle, ecart);
  for (let r = 0; r < GI_LIGNES; r++) {
    const b = r * GI_LARGEUR, x = G[b + GI_X] + 0.5, y = G[b + GI_Y] + 0.5;
    if (G[b + GI_NUMERO] >= 0 && G[b + GI_RESTE] > 0 && libre(x, y)) cibles.push({ genre: 'flocon', rang: r, numero: G[b + GI_NUMERO], x, y });
  }
  for (let r = 0; r < TA_LIGNES; r++) {
    const b = r * TA_LARGEUR, x = T[b + TA_CX] + 0.5, y = T[b + TA_CY] + 0.5;
    if (T[b + TA_NUMERO] >= 0 && libre(x, y)) cibles.push({ genre: 'tache', rang: r, numero: T[b + TA_NUMERO], x, y });
  }
  return cibles;
}

// la distance du point (x, y) au carré de la cellule (i, j), en cellules
function distanceCellule(x, y, i, j) {
  const dx = x < i ? i - x : x > i + 1 ? x - i - 1 : 0, dy = y < j ? j - y : y > j + 1 ? y - j - 1 : 0;
  return Math.sqrt(dx * dx + dy * dy);
}

/**
 * Une forme (épingle, cœur, structure) est-elle à portée d'un toucher bruité visant (x, y) ? Le doigt tombe à `ecart` px
 * au plus du point visé : l'aimant de chaque forme s'en trouve élargi d'autant.
 */
export function formeAPortee(vue, x, y, echelle, ecart = BRUIT) {
  const marge = ecart;
  if (selectionner(vue, x, y, echelle, AIMANT_DOIGT + marge).candidats.some(c => c.genre !== 'structure')) return true;
  const portee = PORTEE_STRUCTURE + marge / echelle, r = Math.ceil(portee) + 1;
  for (let j = Math.max(0, Math.floor(y) - r); j <= Math.min(vue.H - 1, Math.floor(y) + r); j++)
    for (let i = Math.max(0, Math.floor(x) - r); i <= Math.min(vue.W - 1, Math.floor(x) + r); i++)
      if (vue.structure[j * vue.W + i] !== 0 && distanceCellule(x, y, i, j) <= portee) return true;
  return false;
}

/** Une caméra du toucher : 823 × 707 (densité 2) par défaut, la boîte d'Éveil posée, au palier × 1. */
export function cameraTouchers({ largeur = 823, hauteur = 707, W = 104, H = 104, boite = BOITE_EVEIL } = {}) {
  const camera = creerCamera({ largeur: W, hauteur: H });
  redimensionner(camera, largeur, hauteur);
  return poserBoite(camera, boite);
}

/**
 * Un toucher bruité sur une cible, au palier × 1, joué par un contrôle neuf sur la vue : le doigt se pose au point de la
 * cible décalé de (bx, by) px et se lève 100 ms plus tard ; si la loupe s'ouvre, il touche dans la loupe le point où elle
 * montre la cible, décalé de (lx, ly) px. Rend `{ ouvre, atteint, loupe }` : ouvre, la cible voulue est ouverte (sa
 * feuille, ou l'Appel sur le flocon ou la tache, la question comprise quand aucun jeton n'est libre ; sur un
 * flocon déjà appelé, la feuille de ton épingle ou « un Appel part déjà », décision 157 b) ; atteint, elle l'est,
 * ou une puce de la feuille ouverte la nomme, ou elle était parmi les candidats de la loupe ; loupe, la loupe s'est ouverte.
 */
export function toucherCible(camera, vue, cible, bx, by, lx, ly, boite = BOITE_EVEIL) {
  poserBoite(camera, boite);
  const soumis = [], ctl = creerControle({ camera, soumettre: c => soumis.push(c) });
  ctl.trame(vue);
  let t = 1000;
  const toucher = (x, y) => {
    ctl.gestes.pointeur({ phase: 'bas', id: 1, x, y, t, genre: 'doigt', bouton: 0 });
    t += 50; ctl.image(t, 0.05);
    ctl.gestes.pointeur({ phase: 'haut', id: 1, x, y, t, genre: 'doigt', bouton: 0 });
    t += 50; ctl.image(t, 0.05);
  };
  const p = versEcran(camera, cible.x, cible.y);
  toucher(p.x + bx, p.y + by);
  let e = ctl.etat(), candidatsLoupe = null;
  if (e.loupe) {
    const l = e.loupe;
    candidatsLoupe = l.candidats;
    toucher(l.cx + (p.x - l.x) * LOUPE_FACTEUR + lx, l.cy + (p.y - l.y) * LOUPE_FACTEUR + ly);
    e = ctl.etat();
  }
  let ouvre = false, atteint = false;
  if (cible.genre === 'flocon' || cible.genre === 'tache') {
    const a = soumis.find(c => c.type === 'appeler') ?? e.question;
    if (a && Number.isInteger(a.x) && Number.isInteger(a.y)) {
      const i = a.y * vue.W + a.x;
      ouvre = cible.genre === 'flocon' ? a.typeAppel === 'gisement' && gisementDe(vue, i) === cible.rang : tacheDe(vue, i) === cible.rang;
    }
    // (décision 157 b) un flocon déjà appelé : le toucher ouvre la feuille de ton épingle, ou dit qu'un Appel y part (un jeton
    // verrouillé l'attend), au lieu d'en poser un second (forme d'avant : le second Appel était compté comme le bon résultat)
    const la = q => gisementDe(vue, q.y * vue.W + q.x) === cible.rang;
    if (cible.genre === 'flocon' && e.feuille?.genre === 'epingle') ouvre = la(e.feuille);
    if (cible.genre === 'flocon' && e.feuille?.genre === 'attendue') ouvre = jetonsVus(vue).attentes.some(la);   // (T2b-11) sa feuille ; forme d'avant : le message 'dejaAppele'
    atteint = ouvre;
  } else {
    ouvre = !!e.feuille && memeCible(e.feuille, cible);
    atteint = ouvre || (!!e.feuille && (e.feuille.puces ?? []).some(q => memeCible(q, cible))) || (!!candidatsLoupe && candidatsLoupe.some(q => memeCible(q, cible)));
  }
  return { ouvre, atteint, loupe: candidatsLoupe !== null };
}

/**
 * Les touchers d'une graine sur ses vues (10 instants) : `parVue` touchers par vue, chacun sur une cible tirée
 * uniformément parmi les cibles de la vue, bruité selon `bruit` ('disque' ou 'carre', BRUITS ; un second tirage pour le
 * toucher dans la loupe). `alea` : un générateur à graine (creerAlea). Rend `{ n, ouvre, atteint, loupes,
 * parGenre: { genre: { n, ouvre, atteint } }, echecs: [{ instant, cible, bx, by, atteint }] }`.
 */
export function toucherGraine(vues, alea, { parVue = 10, camera = cameraTouchers(), bruit = 'carre' } = {}) {
  const bilan = { n: 0, ouvre: 0, atteint: 0, loupes: 0, parGenre: {}, echecs: [] }, modele = BRUITS[bruit];
  if (!modele) throw new RangeError(`touchers : bruit inconnu « ${bruit} »`);
  vues.forEach((vue, instant) => {
    poserBoite(camera, BOITE_EVEIL);
    const cibles = ciblesDe(vue, camera.echelle, modele.ecart);
    for (let k = 0; k < parVue && cibles.length > 0; k++) {
      const cible = cibles[alea.entier(cibles.length)], [bx, by] = modele.tirer(alea), [lx, ly] = modele.tirer(alea);
      const r = toucherCible(camera, vue, cible, bx, by, lx, ly);
      const g = bilan.parGenre[cible.genre] ??= { n: 0, ouvre: 0, atteint: 0 };
      bilan.n++; g.n++;
      if (r.ouvre) { bilan.ouvre++; g.ouvre++; } else bilan.echecs.push({ instant, cible: { ...cible }, bx, by, atteint: r.atteint });
      if (r.atteint) { bilan.atteint++; g.atteint++; }
      if (r.loupe) bilan.loupes++;
    }
  });
  return bilan;
}

/** L'intervalle de Wilson à 95 % d'une part de `s` succès sur `n` tirages. */
export function wilson(s, n) {
  const z = 1.959963984540054, z2 = z * z, p = s / n, d = 1 + z2 / n, c = p + z2 / (2 * n), r = z * Math.sqrt(p * (1 - p) / n + z2 / (4 * n * n));
  return [(c - r) / d, (c + r) / d];
}

/**
 * La règle D13 (§ 2.1) sur une part mesurée par graines : `mesurer(graine)` rend `{ n, s }` (tirages et succès de la
 * graine). Le plan fixe (`plan` graines) passe à `etendu` si l'intervalle de Wilson à 95 % contient le seuil ; le seuil
 * passe si l'intervalle est entièrement au-dessus, échoue s'il est entièrement au-dessous ; au plan étendu, on décide sur
 * l'estimation. Rend `{ graines, n, s, part, intervalle, etendu, verdict: 'passe' | 'echoue' }`.
 */
export function regleD13(mesurer, seuil, { plan = 10, etendu = 24 } = {}) {
  let n = 0, s = 0, g = 0;
  const jusqua = fin => { for (; g < fin; ) { const m = mesurer(++g); n += m.n; s += m.s; } };
  jusqua(plan);
  let [bas, haut] = wilson(s, n), etendre = bas <= seuil && seuil <= haut;
  if (etendre) { jusqua(etendu); [bas, haut] = wilson(s, n); }
  const part = s / n, verdict = !etendre ? (bas > seuil ? 'passe' : 'echoue') : (part >= seuil ? 'passe' : 'echoue');
  return { graines: g, n, s, part, intervalle: [bas, haut], etendu: etendre, verdict };
}
