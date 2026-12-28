// PLASMODE v2 : un Appel visé sur le sol ne se perd plus dans une fiche (tâche T2b-25, docs/v2/s1/lot-t2b-20.md, § 16). Un joueur : « les Appels ne marchent plus sans explication ». L'aimant du doigt lui ouvrait la fiche
// de la forme d'à côté, sans [Appel ici] : à 390 × 844, un doigt exact sur le sol à moins de 12 px d'une forme y perdait 902 Appels sur 935 (tools/sondes/sol-260.mjs --corps). L'Appel ne part pas d'office : un doigt
// qui rate son bras enverrait un bras. La fiche ouverte par un toucher tombé sur le sol porte donc [Appel ici], en premier, et la carte montre où il ira. Des lectures seules : le contrôle le garde et le joue.
import { selectionnerJ2, cibleAppel, floconDessine, presDeGoutte, RAYON_EPINGLE } from './selection.js';
import { appelDuSol, surUnePeau, celluleLibreDu } from './visee.js';
import { gisementDe, retenueDe } from './vue-ecran.js';
import { PROPRIO_LIBRE, JOUEUR, COMMANDES, GI_NUMERO, GI_X, GI_Y, GI_LARGEUR } from './lecteur-trame.js';
import { bouton as texteBouton } from './textes/acte1.js';
import { causeBouton, texteGeste, texteRefus } from './textes/ressenti.js';

/** Sur une épingle, à tant de px du bord de sa goutte ; et jusqu'où on la cherche. Les mêmes 4 px que la loupe (dispute.js, 260 e). */
const DESSUS = 4, LOIN = 64;
/** Les fiches qui n'avaient pas [Appel ici] : celles de ton corps, et de ce qui prend le doigt plus large que lui. */
const PORTENT = Object.freeze(['structure', 'coeur', 'site', 'organe', 'gisement', 'epingle', 'attendue']);

/**
 * Le doigt au point `w` (pointVise) est-il sur le sol, à côté de ce que nomme la fiche `f` ? La cellule touchée est libre, et le doigt n'est pas sur le dessin d'une autre chose : la goutte d'une épingle à DESSUS px,
 * la peau d'une rivale, le disque d'une colonie. Ton cœur et un site sont sur ton corps : une cellule libre n'est jamais sur eux, même sous leur aimant.
 */
export function surLeSol(vue, w, echelle, f) {
  const x = Math.floor(w.x), y = Math.floor(w.y);
  if (!(x >= 0 && y >= 0 && x < vue.W && y < vue.H) || vue.proprio[y * vue.W + x] !== PROPRIO_LIBRE) return false;
  if (f.genre === 'rivale' || f.genre === 'structureAutre') return !surUnePeau(vue, w);
  if (f.genre === 'gisement') return gisementDe(vue, y * vue.W + x) < 0 && floconDessine(vue, w.x, w.y, w) === null;
  if (f.genre === 'attendue') return !(f.jalons ?? [[f.x, f.y]]).some(([a, b]) => presDeGoutte(w, a, b, echelle, DESSUS, (f.jalons ?? null) !== null) < Infinity);
  if (f.genre !== 'epingle' && f.genre !== 'epingleRivale') return true;
  const c = selectionnerJ2(vue, w.x, w.y, echelle, LOIN, w.echelle ?? echelle, w).candidats.find(q => q.genre === f.genre && (f.genre === 'epingle' ? q.numero === f.numero : q.rang === f.rang));
  return c === undefined || (f.genre === 'epingle' ? c.bord : c.distance - RAYON_EPINGLE) > DESSUS;
}
/** Le doigt en `w`, à `aimant` px près, ouvrirait-il sur le sol nu la fiche de la colonie (champ 38) que vise l'Appel `c` ? Il n'irait pas à elle, ton corps y est : sa fiche a [Appel ici], du doigt même. */
function ouvreSaColonie(vue, w, echelle, c, aimant) {
  if (c.typeAppel !== 'gisement') return false;
  const r = gisementDe(vue, c.y * vue.W + c.x); return r >= 0 && retenueDe(vue, r) !== null && selectionnerJ2(vue, w.x, w.y, echelle, aimant, w.echelle ?? echelle, w).candidats.some(q => q.genre === 'gisement' && q.rang === r);
}
/**
 * Ce que garde du sol touché la fiche `f` d'une chose qui n'offrait pas l'Appel : `{ x, y, cible, flocon, proche, premier }`, ou null. `cible` : ce qu'aurait eu un toucher sur le sol (cibleAppel). `proche` : la case prise
 * entre-temps, le contrôle la remplace par la libre la plus proche (172 b, 1). Une épingle et son propre flocon ne se disputent rien : il est déjà appelé. À côté d'une colonie, l'Appel part du doigt même, et non de son
 * disque à l'aimant : sa fiche garde un bouton pour elle (avecAppelIci). (T2b-26) De même quand l'aimant (`aimant` px) trouve ta colonie depuis la fiche d'une autre chose (ouvreSaColonie).
 */
export function solDeFiche(vue, w, echelle, f, cible, aimant = 0) {
  if (cible === null || !PORTENT.includes(f.genre) || !surLeSol(vue, w, echelle, f)) return null;
  if ((f.genre === 'epingle' || f.genre === 'attendue') && cible.typeAppel === 'gisement' && gisementDe(vue, cible.y * vue.W + cible.x) === gisementDe(vue, f.y * vue.W + f.x)) return null;
  return { x: Math.floor(w.x), y: Math.floor(w.y), cible: f.genre === 'gisement' || ouvreSaColonie(vue, w, echelle, cible, aimant) ? cibleAppel(vue, w.x, w.y, echelle, 0) : cible, flocon: -1, proche: true, premier: true };
}
/** L'Appel que la fiche `f` offre (visee.js, appelDuSol) : `{ nom, cible }`, ou null ; rien pendant qu'elle attend une destination. */
export const appelDeFiche = (vue, f) => (f.cible === 'attente' ? null : appelDuSol(vue, f.sol ?? null));
/**
 * (T2b-27, décisions 272 et 274 c) Où va l'[Appel] de la fiche de la colonie de ligne `r` (champ 7) : à son centre (82 f), ou, quand ton corps y est, à sa case libre la plus proche du centre. Forme d'avant : toujours au
 * centre, et la règle le refusait à Carmin, « Ton corps y est déjà ». Sans case libre, le centre : la règle dit pourquoi.
 */
export function cibleColonie(vue, r) {
  const g = r * GI_LARGEUR, G = vue.gisements, x = G[g + GI_X], y = G[g + GI_Y];
  return (vue.proprio[y * vue.W + x] === JOUEUR ? celluleLibreDu(vue, G[g + GI_NUMERO]) : null) ?? { x, y, typeAppel: 'gisement' };
}
// ce que dit un refus, { raison, detail } ou { cle }, devant le nom de son bouton
const causeDe = (texte, non) => causeBouton(texte, non.cle !== undefined ? texteGeste(non) : texteRefus(COMMANDES.appeler, non.raison, non.detail));
/** (274 c) La fiche `m` d'une colonie, son [Appel] gris quand la règle le refuserait (`refusElle`, de l'état du contrôle), et la raison d'abord. `nomme` : à côté de [Appel ici], il dit [Appel au flocon]. */
const colonieGrise = (m, refusElle, nomme) => (m === null || !m.appel || refusElle === null ? m : { ...m, pourquoi: [causeDe(nomme ? texteBouton('appelFlocon') : m.appel.texte, refusElle), ...[m.pourquoi].flat()], appel: { ...m.appel, inactif: true } });
/**
 * Le modèle `m` d'une fiche (hud.js, feuilleJ2, ou feuilleDe à l'Éveil, sans `notions`), son bouton d'Appel devant les autres quand le toucher est tombé sur le sol. `refusIci` (l'état du contrôle) : ce que le sol nu
 * refuserait au même endroit, { raison, detail } ou { cle } ; le bouton est alors grisé, et la fiche dit pourquoi, d'abord, avec les mots du sol nu (décision 271 c). Le bouton d'avant d'une colonie, vers son centre
 * (82 f), reste le dernier ; il disait « Appel » sans dire où : à côté de [Appel ici], il dit [Appel au flocon]. `decision` : à l'Éveil, le [Lever] du J1 reste le sien.
 */
export function avecAppelIci(vue, f, fiche, { notions = null, refusIci = null, refusElle = null }) {
  const m = colonieGrise(fiche, refusElle, f.sol?.premier === true);
  if (m === null || f.sol?.premier !== true || (notions !== null && !notions.includes('appel'))) return m;
  const a = appelDeFiche(vue, f); if (a === null || a.cible === null) return m;
  const texte = texteBouton(a.nom), b = refusIci !== null ? { nom: a.nom, texte, inactif: true } : { nom: a.nom, texte }, { appel, ...reste } = m, elle = appel ? { appel: { ...appel, nom: 'appelFlocon', texte: texteBouton('appelFlocon') } } : null, pourquoi = [m.pourquoi].flat();
  const cause = refusIci === null ? null : causeDe(texte, refusIci), autres = m.decisions ?? (m.decision ? [m.decision] : []);
  return { ...reste, ...elle, pourquoi: cause === null ? pourquoi : [cause, ...pourquoi], decision: notions === null ? m.decision : b, decisions: [b, ...autres.filter(d => d.nom !== a.nom)] };
}
