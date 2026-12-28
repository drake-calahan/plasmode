// La carte de fin de Premier contact, lue comme la page la lit (décision 194 d et e du J3, cahier § 0.76) : des trames fabriquées passent dans le suivi d'Azur
// (suivreAzur, vue-ecran.js), puis la carte s'écrit (carteFinLieuModele, ecran-j2.js). Chaque ligne passe le contrôle du lexique.
import assert from 'node:assert/strict';
import * as F from '../../src/logique/trame-format.js';
import { creerLecteur } from '../../src/interface/lecteur-trame.js';
import { creerSuiviAzur, suivreAzur } from '../../src/interface/vue-ecran.js';
import { carteFinLieuModele } from '../../src/interface/ecran-j2.js';
import { rangLieu } from '../../src/interface/textes/campagne.js';
import { trameEveil, segment, goutte } from './eveil-trame.mjs';
import { codeAzur } from './gestes-s1.mjs';
import { relever, decrireManques } from './lexique.mjs';

const CORPS = [...goutte(52, 52), ...segment(55, 52, 68, 52)], AZUR = segment(74, 60, 92, 60).map(([x, y]) => [x, y, 2]);
export const FLOCONS = [{ numero: 0, x: 52, y: 52, tenu: 1 }, { numero: 1, x: 66, y: 52, tenu: 1 }, { numero: 2, x: 60, y: 60, tenu: 0 }].map(f => ({ reste: 300, resteInitial: 300, rayon: 3, ...f }));
/** Sa merci menée au bout, par la faim ou en pressant son cœur (champ 47) : [pas comptés, siège, pas sans rien à manger dans ce compte] ; sans le troisième, la trame ne le sait pas. */
export const FAIM = [6, F.VO_ASSIEGEE, 6], PRESSION = [6, 0, 0], siege = ([, etat, faims = -1]) => etat | ((faims + 1) << F.VO_FAIMS);
/** Le relevé de la règle (champ 54) : `dernier` et `fort`, [genre, tic, S] ; (260 d) `parades`, [parades, cellules qu'elles ont tuées, celles qui lui ont pris du S], `mordues` et `merci` (CJ_CEDE, CJ_MORD). */
const releve = ({ coupes = 0, tuees = 0, utiles = 0, dernier = [0, -1, 0], fort = [0, -1, 0], parades = [0, 0, 0], mordues = 0, merci = 0 } = {}) => [coupes, F.coupsEnTrame(tuees, parades[1], merci), F.coupsEnTrame(utiles, parades[0], parades[2]), ...dernier, F.coupsEnTrame(fort[0], mordues, 0), fort[1], fort[2]];
/** Une trame : ce que son cœur atteint (`reste`), les flocons qui le nourrissent (`flocons`, un bit chacun), sa merci, ton relevé, les flocons. `x` : la case de son cœur, −1 caché. */
/** `azur` : ses cellules ([x, y]) ; `revele` : vrai, tout est révélé, ou une fonction de la cellule ; sinon ce que ton corps révèle. */
export function lire({ tic, reste = 300, flocons = 1, coeur = 0, x = 74, merci = [0, 0], coups = {}, gisements = FLOCONS, evenements = [], azur = null, revele = null, objectif = { id: F.OBJECTIFS.rivale, fin: 6000 } }) {
  const elle = azur === null ? AZUR : azur.map(([a, b]) => [a, b, 2]), vu = revele === null ? null : { revele: Uint8Array.from({ length: 104 * 104 }, (_, i) => (revele === true || revele(i) ? 1 : 0)) };
  const vue = creerLecteur().lire(trameEveil({ corps: CORPS, etrangers: elle, tic, gisements, ...vu, jetons: { libres: 2 }, objectif,
    s1: { vivres: [x, x < 0 ? -1 : 60, reste, flocons, 0, coeur], coups: releve(coups) }, j2: { ...codeAzur(CORPS.length, elle.length), voies: [merci[0], 6, 47, siege(merci)] } }));
  evenements.forEach(([type, ...a], r) => { const o = r * F.EV_LARGEUR; vue.evenements[o + F.EV_TYPE] = F.EVENEMENTS[type]; a.forEach((v, k) => { vue.evenements[o + F.EV_A1 + k] = v; }); });
  return vue;
}
/** Les lignes de la carte après son en-tête, la partie ayant montré ces trames. */
export function carte(trames, { cause = 'objectif', choix = 'epargnee', lieu = 'contact' } = {}) {
  const s = creerSuiviAzur(); for (const t of trames) suivreAzur(lire(t), s);
  const c = carteFinLieuModele({ rang: rangLieu(lieu), cause, tic: 5999, pic: 170, choix: cause === 'objectif' ? choix : s.choix, azur: s });
  for (const t of c.lignes) { const m = relever(t); assert.deepEqual(m, [], decrireManques(t, m)); assert.doesNotMatch(t, /[—–]/, `un tiret long : ${t}`); }
  return c.lignes.slice(3);
}
