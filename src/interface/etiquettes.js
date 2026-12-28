// PLASMODE v2 — toucher une étiquette, c'est toucher ce qu'elle nomme (décision 163 c du cahier du J3 ; le joueur neuf, graine 13 à
// 1:11 : « j'ai cliqué sur l'étiquette « Veine en déclin » en croyant ouvrir sa feuille : à la place une épingle s'est posée
// dessous »). Deux toiles écrivent des mots sur la carte : la surcouche (lentilles.js, sa scène) et l'écran du J2 (ecran-j2.js, qui
// note chaque mot qu'il trace, `creerMots`). `etiquetteSous` rend celui qui est sous le doigt, `sujetDe` la chose qu'il nomme, quand
// elle a une feuille. Le contrôle (controle.js, toucherEtiquette) ouvre cette feuille ; sans feuille, le toucher va à ce qui est dessous
// (S1-2c3, décision 172 b, 2 : « un mot de la carte n'avale pas un ordre » ; avant, « jamais un Appel sous un mot », et la carte de lecture du lieu
// nommé). Le mot « Azur » a sa règle à lui (153 e). Fonctions pures, sans navigateur.
import { gisementDe, siteDe, epinglesRivales, structuresAutres } from './vue-ecran.js';
import { versEcran } from './camera.js';
import { TETE_JALON, RAYON_JALON } from './selection.js';
import {
  JOUEUR, VIDE, EP_NUMERO, EP_X, EP_Y, EP_LARGEUR, EP_LIGNES, CO_X, CO_Y, CO_LARGEUR, CO_LIGNES, SG_LIGNES, ETATS_SITE,
} from './lecteur-trame.js';
import { placerGoutte } from './ecarts.js';

/**
 * Ce que nomme chaque genre d'étiquette : le genre de la feuille à ouvrir, la plus proche de l'ancre du mot, ou null (aucune : le
 * toucher va à ce qui est dessous). Les genres du ressenti sont ceux de placerRessenti (ressenti.js), ceux de Flux ceux d'etiquettesFlux.
 */
export const SUJETS = Object.freeze({
  // la surcouche : l'épingle que le corps sert ou qui s'use, le cœur en marche, affamé ou passé ailleurs, le combat, le reste gris d'une rivale, le site
  service: 'epingle', usure: 'epingle', fleche: 'coeur', faim: 'coeur', saut: 'coeur', revenu: 'coeur', tombe: 'rivale', reste: 'rivale', site: 'site',
  parade: 'epingleRivale', vide: null, objectif: null, menace: null, rupture: null, trou: null, paree: null, second: null, gisement: null, troncon: null, plaie: null, marque: 'epingle', demande: null,
  // l'écran du J2 : l'annonce ou l'Appel d'une rivale, ta Poussée, les mots de la Solidité et du Front commun
  intention: 'epingleRivale', poussee: 'epingle', structureAutre: 'structureAutre', frontCommun: 'rivale', fragilite: null,
  // (T2b-4, 206) les signes : la coupe et le sort qu'Azur annonce, ce que fait un bras, la flèche d'un combat
  coupeAzur: 'epingleRivale', sortAzur: 'epingleRivale', combat: 'rivale', perte: 'rivale', bras: 'epingle', brasCoupe: 'epingle', coeur: 'coeur', coeurAzur: 'rivale', motCoeur: 'rivale', morsureAzur: 'epingleRivale', ordreAzur: 'epingleRivale', coeurPerdu: 'rivale', part: null, mange: null, venue: null, secondAzur: 'rivale', secondCoeur: 'coeur',
});
// les chiffres de la lentille Flux, posés sur le corps et les flocons mêmes : ils n'y cachent que ce qu'ils nomment
const CHIFFRES = Object.freeze(['gisement', 'revenu', 'troncon']);

/** La liste des mots que l'écran du J2 a tracés à la dernière image, reprise d'une image à l'autre (un redessin n'alloue rien). */
export function creerMots() {
  const liste = [], reserve = [];
  return {
    liste,
    vider() { liste.length = 0; },
    /** Le mot `texte` du genre `genre`, tracé centré en (x, y) sur l × h px, pour la chose dessinée en `o` ({ x, y }). */
    noter(genre, texte, x, y, l, h, o) {
      const n = liste.length, m = reserve[n] ?? (reserve[n] = { genre: '', texte: '', x: 0.5, y: 0.5, l: 0.5, h: 0.5, ax: 0.5, ay: 0.5 });
      m.genre = genre; m.texte = texte; m.x = x; m.y = y; m.l = l; m.h = h; m.ax = o === null ? x : o.x; m.ay = o === null ? y : o.y;
      liste.push(m);
    },
  };
}

const dans = (o, x, y) => Math.abs(x - o.x) <= o.l / 2 && Math.abs(y - o.y) <= o.h / 2;
// (260 a, 4) le signe de son cœur est un losange : les coins de sa boîte sont à ce qui s'en est écarté
const dansSigne = (m, x, y) => (m.genre === 'coeurAzur' || m.genre === 'coeurPerdu' ? Math.abs(x - m.x) + Math.abs(y - m.y) <= m.l / 2 : dans(m, x, y));
/**
 * L'étiquette sous le point (x, y) de l'écran, les mots de l'écran du J2 (tracés par-dessus) d'abord, au rectangle qu'elle remplit : `{ genre, texte, ax, ay }`
 * (ax, ay : le point de l'écran de ce qu'elle nomme), ou null. `s` : la scène de la surcouche (lentilles.js, scene) ; `mots` : la
 * liste de creerMots.
 */
export function etiquetteSous(s, mots, x, y) {
  const rendre = (genre, o, ax, ay) => ({ genre, texte: o.texte, ax, ay });
  if (mots) for (let k = mots.length - 1; k >= 0; k--) { const m = mots[k]; if (dansSigne(m, x, y)) return rendre(m.genre, m, m.ax, m.ay); }
  if (!s) return null;
  for (const m of s.menaces ?? []) if (m.plaque && m.etiquette && dans(m.plaque, x, y)) return { genre: 'menace', texte: m.etiquette, ax: m.x, ay: m.y };
  const O = s.objectif;
  if (O && O.etiquette && !O.etiquette.cachee && dans(O.etiquette, x, y)) return { genre: 'objectif', texte: O.texte, ax: O.x, ay: O.y };
  for (const m of s.marques ?? []) if (dans(m, x, y)) return rendre('marque', m, m.ax, m.ay);
  // (S1-2c2) le « ? » de l'ordre qui attend la réponse à « Remplacer quelle épingle ? » (trace-ordres.js) : il se lit, il n'en pose pas un autre
  const D = s.ordres?.demande ?? null, e = s.ordres?.echelle ?? 1;
  if (D !== null && Math.abs(x - D.x) <= RAYON_JALON * e && Math.abs(y - D.y + TETE_JALON * e) <= RAYON_JALON * e) return { genre: 'demande', texte: '?', ax: D.x, ay: D.y };
  const F = s.fleche;
  if (F && F.texte !== '' && dans(F, x, y)) return rendre('fleche', F, F.x0, F.y0);
  const R = s.ressenti?.etiquettes ?? [];
  for (let k = R.length - 1; k >= 0; k--) if (dans(R[k], x, y)) return rendre(R[k].genre, R[k], R[k].ax, R[k].ay);
  // « vide », écrit sans plaque au milieu de son flocon : sa largeur est celle du mot, mesurée comme la scène l'a mesuré
  for (const f of s.flocons ?? []) if (f.mot && Math.abs(x - f.x) <= f.motL / 2 && Math.abs(y - f.y) <= f.motH / 2) return { genre: 'vide', texte: f.mot, ax: f.x, ay: f.y };
  // les chiffres de Flux en dernier : « 0 S » s'écrit sur le mot « vide » de son flocon
  for (const e of s.etiquettes?.posees ?? []) if (dans(e, x, y)) return rendre(e.genre, e, e.x, e.y);
  return null;
}

/** L'étiquette `e` ne cache-t-elle, sous le doigt `w` (pointVise), que ce qu'elle nomme ? La carte dessous reçoit alors le toucher. */
export function carteDessous(vue, e, w) {
  const x = Math.floor(w.x), y = Math.floor(w.y);
  if (!CHIFFRES.includes(e.genre) || !(x >= 0 && y >= 0 && x < vue.W && y < vue.H)) return false;
  const i = y * vue.W + x;
  return vue.proprio[i] === JOUEUR || gisementDe(vue, i) >= 0;
}

const rivales = { n: 0, lignes: [] }, autres = { n: 0, lignes: [] };
/** La chose que nomme l'étiquette `e` : le candidat (selection.js) dont sa feuille s'ouvre, le plus proche de son ancre, ou null. */
export function sujetDe(vue, e, camera) {
  let mieux = null, dMin = Infinity;
  const goutte = SUJETS[e.genre] === 'epingle', essayer = (x, y, c) => { const p = versEcran(camera, x + 0.5, y + 0.5); if (goutte) placerGoutte(camera, x, y, p); const d = (p.x - e.ax) ** 2 + (p.y - e.ay) ** 2; if (d < dMin) { dMin = d; mieux = c(); } };
  switch (SUJETS[e.genre]) {
    case 'epingle':
      for (let r = 0; r < EP_LIGNES; r++) {
        const b = r * EP_LARGEUR, numero = vue.epingles[b + EP_NUMERO], x = vue.epingles[b + EP_X], y = vue.epingles[b + EP_Y];
        if (numero !== VIDE) essayer(x, y, () => ({ genre: 'epingle', numero, rang: r, x, y }));
      }
      return mieux;
    case 'coeur':
      for (let r = 0; r < CO_LIGNES; r++) {
        const x = vue.coeurs[r * CO_LARGEUR + CO_X], y = vue.coeurs[r * CO_LARGEUR + CO_Y];
        if (x >= 0) essayer(x, y, () => ({ genre: 'coeur', rang: r, x, y }));
      }
      return mieux;
    case 'epingleRivale':
      epinglesRivales(vue, rivales);
      for (let r = 0; r < rivales.n; r++) { const { org, x, y } = rivales.lignes[r]; essayer(x, y, () => ({ genre: 'epingleRivale', org, rang: r, x, y })); }
      return mieux;
    case 'structureAutre':
      structuresAutres(vue, autres);
      for (let r = 0; r < autres.n; r++) {
        const l = autres.lignes[r], n = Math.hypot(l.nx, l.ny) || 1;
        essayer(l.x, l.y, () => ({ genre: 'structureAutre', org: l.org, numero: l.numero, t: l.t, rang: r, x: l.x, y: l.y, nx: l.nx / n, ny: l.ny / n }));
      }
      return mieux;
    case 'site':
      for (let r = 0; r < SG_LIGNES; r++) {
        const l = siteDe(vue, r);
        if (l === null) continue;
        essayer(l.x, l.y, () => ({ genre: l.etat <= ETATS_SITE.mur ? 'site' : 'organe', numero: r, rang: r, piste: l.piste, x: l.x, y: l.y }));
      }
      return mieux;
    case 'rivale':
      for (let i = 0; i < vue.N; i++) { const org = vue.proprio[i], x = i % vue.W; if (org >= 2 && org <= 4) essayer(x, (i - x) / vue.W, () => ({ genre: 'rivale', org, x, y: (i - x) / vue.W })); }
      return mieux;
    default: return null;
  }
}
