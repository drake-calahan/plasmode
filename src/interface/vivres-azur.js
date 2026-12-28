// PLASMODE v2 — ce que la page retient des vivres du cœur d'Azur (décision 163 h du J3, cahier § 0.45 ; champ 51), et ce que le panneau
// Objectif de Premier contact en montre : le flocon de plus, dit 6 s, et l'état d'Azur.
//
// Le quatrième joueur neuf (docs/v2/s1/neuf-s1-1-d.md) a vu « encore 235 S » devenir « encore 835 S » sans un mot, sous une barre vide :
// rien ne disait qu'attendre venait d'échouer. La page retient, d'une trame à l'autre, ses flocons et ce qu'elle mange ; le panneau se calcule de ce suivi et de la trame, à chaque image, et ne retient rien lui-même.
// (Décision 253 d) Le panneau ne dit plus de sucre : il dit sur combien de flocons son cœur mange, et si ce qu'elle a sous elle la mène à 0:00. (Décision 260 d) Et l'autre voie avec son état, ce qui presse son cœur (champ 58).
import { VI_RESTE, VI_FLOCONS, VI_COEUR, VO_PRESSION, VO_PAS, VO_SIEGE, VO_ASSIEGEE, VO_REDESCEND, OB_FIN, PR_CELLULES, PR_FORCE, PR_TENUE, PR_PRESSE, faimsDe } from './lecteur-trame.js';
import { coeurCache } from './vue-ecran.js';
import { CHOISIR_MERCI, FLOCON_DE_PLUS, FLOCON_DE_PLUS_BREF, MANGE_DE_NOUVEAU, MANGE_DE_NOUVEAU_BREF, OBJECTIFS_PANNEAU, conditionBreve, etatDuCoeur, etatFlocons, voieAffamer, voiePresser } from './textes/acte1.js';
import { memoire } from './garde.js';

/** Combien de tics un flocon de plus reste dit (6 s, la durée d'une ligne du carnet). */
export const DUREE_DE_PLUS = 60;
/** (Décision 253 d) Un flocon n'est perdu pour elle qu'après ce temps sans la nourrir (3 s) : au bord d'un flocon disputé, une cellule de son bras meurt au contact et repousse, deux fois par seconde. */
export const PERTE_SURE = 30;
/**
 * (Décision 253 d) « Elle a de quoi manger jusqu'à 0:00 » : ce qui lui reste, lu tous les LECTURE tics, au débit de la dernière minute, la mène à la fin du lieu, DITES lectures de suite. Le débit :
 * la médiane des baisses de ces MINUTE intervalles, qu'un flocon pris ou perdu d'un coup ne fausse pas. Pas avant DEBUT (2:00) : elle n'a pas encore choisi où manger.
 */
const LECTURE = 100, MINUTE = 6, DITES = 2, DEBUT = 1200, FLOCONS = 31;

/**
 * Un suivi neuf : `flocons` et `coeur`, ceux de la dernière trame (−1 : rien vu encore) ;
 * `vus`, tous les flocons qui l'ont nourri ; `deplus` et `depuis`, les derniers flocons gagnés et leur tic ; `autre`, vrai dès que l'un
 * d'eux ne l'avait jamais nourri (la ligne du carnet) ; `retrouve` : juste avant, son cœur ne mangeait plus rien (décision 244 ; avant : aucun des derniers gagnés n'était neuf).
 * (253 d) `montres`, les flocons que l'écran compte : ceux de la trame, et ceux qui l'ont nourri il y a moins de PERTE_SURE ; `nourri`, par flocon, le dernier tic où il l'a nourri. `lus`, ce qui lui restait
 * aux dernières lectures, la plus neuve à la fin, `n` combien, `prochaine` le tic de la suivante, `vraies` combien de suite disent qu'elle tient, `table` : la phrase est dite, et le reste jusqu'à ce qu'elle perde un flocon.
 */
export const creerSuiviVivres = () => ({ tic: -1, coeur: -1, flocons: 0, vus: 0, deplus: 0, depuis: -1, autre: false, retrouve: false,
  montres: 0, nourri: new Int32Array(FLOCONS), lus: new Int32Array(MINUTE + 1), baisses: new Int32Array(MINUTE), n: 0, prochaine: 0, vraies: 0, table: false });

/** Les lectures d'avant ne valent plus rien : un autre cœur, une partie recommencée. */
function oublierTable(s, tic) { s.n = 0; s.prochaine = Math.ceil(tic / LECTURE) * LECTURE; s.vraies = 0; s.table = false; }

/** Une lecture de plus, `reste` S au tic `tic` : au débit de la dernière minute, tient-elle jusqu'à `fin` ? Sans allocation. */
function tient(s, reste, tic, fin) {
  const L = s.lus, B = s.baisses; let b = 0;
  if (s.n === L.length) { for (let a = 1; a < s.n; a++) L[a - 1] = L[a]; s.n--; }
  L[s.n++] = reste;
  for (let a = 1; a < s.n; a++) {
    const d = L[a - 1] - L[a]; if (d <= 0) continue;
    let q = b++; while (q > 0 && B[q - 1] > d) { B[q] = B[q - 1]; q--; } B[q] = d;
  }
  if (b === 0) return false;
  const debit2 = B[b >> 1] + B[(b - 1) >> 1];   // deux fois la médiane
  return 2 * reste * LECTURE >= debit2 * (fin - tic);
}

/** Lit une trame dans le suivi `s`. Hors de la donnée `conduite` (VI_COEUR à −1), rien. Une partie recommencée repart de zéro. Sans allocation. */
export function suivreVivres(vue, s) {
  const M = vue.vivres, tic = vue.tic | 0;
  if (tic < s.tic) { s.coeur = -1; s.flocons = 0; s.vus = 0; s.deplus = 0; s.depuis = -1; s.autre = false; s.retrouve = false; s.montres = 0; oublierTable(s, tic); }
  s.tic = tic;
  if (M === undefined || M[VI_COEUR] < 0) return;
  const f = M[VI_FLOCONS] | 0, reste = M[VI_RESTE] | 0, meme = M[VI_COEUR] === s.coeur, avant = s.montres;
  let montres = f;
  for (let g = 0; g < FLOCONS; g++) {
    if ((f >> g & 1) === 1) s.nourri[g] = tic;
    else if (meme && f !== 0 && (avant >> g & 1) === 1 && tic - s.nourri[g] <= PERTE_SURE) montres |= 1 << g;   // (rien sous lui : le siège, lui, se dit à l'instant)
  }
  // (son premier repas n'est pas un flocon de plus ; un autre cœur, moins nourri, a ses propres flocons ; un flocon qui clignote non plus)
  const neufs = f & ~avant;
  if (neufs !== 0 && s.vus !== 0 && meme) {
    s.deplus = neufs; s.depuis = tic; s.retrouve = s.flocons === 0;
    if ((neufs & ~s.vus) !== 0) s.autre = true;
  }
  if (!meme) oublierTable(s, tic);
  if ((avant & ~montres) !== 0) { s.vraies = 0; s.table = false; }
  if (tic >= s.prochaine) {
    s.prochaine = (Math.floor(tic / LECTURE) + 1) * LECTURE;
    const fin = vue.objectif !== undefined ? vue.objectif[OB_FIN] | 0 : -1;
    s.vraies = tient(s, reste, tic, fin) && fin > 0 && f !== 0 ? s.vraies + 1 : 0;
    if (s.vraies >= DITES && tic >= DEBUT) s.table = true;
  }
  s.coeur = M[VI_COEUR] | 0; s.flocons = f; s.montres = montres; s.vus |= f;
}

/** Combien de flocons dans ces bits. */
const compter = f => { let n = 0; for (let b = f; b !== 0; b &= b - 1) n++; return n; };
/** (Décision 253 d) Combien de flocons nourrissent son cœur, à l'instant même (champ 51 ; −1 sans lui) : ce que dit le panneau d'une trame sans suivi. */
export const floconsDuCoeur = vue => vue.vivres !== undefined && vue.vivres[VI_COEUR] >= 0 ? compter(vue.vivres[VI_FLOCONS] | 0) : -1;
const ETAT = memoire((n, etat) => `${OBJECTIFS_PANNEAU.rivale.condition}. ${etatFlocons(n, (etat & 1) !== 0, (etat & 2) !== 0)}`), CEDE = memoire((compte, pas, flocons, dans) => etatDuCoeur(compte, pas, false, flocons, 0, false, false, dans)), DE_PLUS = memoire(FLOCON_DE_PLUS), DE_PLUS_BREF = memoire(FLOCON_DE_PLUS_BREF);

const AFFAMER = memoire(voieAffamer), ETATS = ['', 'cache', 'loin', 'faible', 'presse', 'cede'], PRESSER = memoire((k, a, b) => voiePresser(ETATS[k], a, b));
/** (Décision 260 d) Aucune cellule à toi ne touche son cœur, qui est en vue. */
const loinDeLui = vue => vue.presse !== undefined && !(vue.presse[PR_CELLULES] > 0) && !coeurCache(vue);
/**
 * (Décision 260 d) L'autre voie, avec son état : presser son cœur, et ce qui le presse (champ 58) ; tant que tu le presses, sa ligne est la première, et l'autre est de l'affamer (`flocons` : ceux qui le nourrissent). `dans` : à combien
 * de pas il est de ta merci (pression.js, 0 : inconnu).
 */
export function autreVoie(vue, flocons, dans = 0) {
  const V = vue.voies, R = vue.presse, compte = V[VO_PRESSION] | 0, pas = V[VO_PAS] | 0, faim = (V[VO_SIEGE] & VO_ASSIEGEE) !== 0;
  if (compte >= pas) return CHOISIR_MERCI;
  if (compte > 0 && !faim && flocons > 0 && sensDuCompte(V) === 0) return AFFAMER(flocons);
  if (coeurCache(vue)) return PRESSER(1);
  if (R === undefined) return PRESSER(0);
  if (!(R[PR_CELLULES] > 0)) return PRESSER(2);
  if (R[PR_PRESSE] !== 1) return PRESSER(3, R[PR_FORCE], R[PR_TENUE]);
  return dans > 0 && dans < pas - compte ? PRESSER(5, dans) : PRESSER(4);
}

/** Un flocon de plus nourrit son cœur depuis moins de 6 s, et n'est pas perdu depuis (253 d : compté comme les autres, un flocon disputé ne fait pas clignoter la phrase). */
export const vientDeTrouver = (s, tic) => s.depuis >= 0 && tic - s.depuis < DUREE_DE_PLUS && (s.montres & s.deplus) !== 0;

/**
 * Écrit dans le panneau `p` de Premier contact, 6 s, le flocon de plus (`alerte`) ; le cœur pressé se dit d'abord (un cœur assiégé n'a plus de flocon). (253 d) Le compte des flocons
 * est celui du suivi, qui ne clignote pas ; et ce qui la mène à 0:00 (`table`) se dit avec lui (260 d ; forme d'avant : à la place de l'autre voie). `pression` : l'état de pression.js, ou null. La barre n'est plus la sienne : elle montre la victoire, les secondes tenues sur 6
 * (hud.js, panneauDans). Forme d'avant (163 h) : elle se remplissait quand ses vivres baissaient, et se lisait « j'ai presque gagné » pendant qu'Azur mangeait.
 */
export function vivresAuPanneau(vue, s, p, pression = null) {
  const M = vue.vivres, V = vue.voies;
  p.alerte = false; p.table = false; p.flocons = -1; p.avant = false; p.bref = '';
  if (M === undefined || V === undefined || M[VI_COEUR] < 0 || !(V[VO_PAS] > 0)) return;
  const compte = V[VO_PRESSION] | 0, pas = V[VO_PAS] | 0, dans = pression !== null ? pression.dans : 0;
  p.etape = autreVoie(vue, s.flocons === 0 ? 0 : compter(s.montres), dans);
  if (compte > 0 || s.flocons === 0) { if (compte > 0 && dans > 0 && dans < pas - compte && s.flocons !== 0 && (V[VO_SIEGE] & VO_ASSIEGEE) === 0 && sensDuCompte(V) === 0) p.condition = CEDE(compte, pas, 1, dans); return; }
  p.flocons = compter(s.montres); p.avant = compter(s.vus) > 1; p.table = s.table;
  if (vientDeTrouver(s, vue.tic)) { p.condition = s.retrouve ? MANGE_DE_NOUVEAU : DE_PLUS(p.flocons); p.bref = s.retrouve ? MANGE_DE_NOUVEAU_BREF : DE_PLUS_BREF(p.flocons); p.alerte = true; return; }
  p.condition = ETAT(p.flocons, (p.avant ? 1 : 0) | (p.table ? 2 : 0));
}

/** Où en est un compte (décision 210-1) : 0, son cœur est pressé ; 1, le compte redescend ; 2, tous ses pas sont de la faim (s'il mange de nouveau, le compte attend le pas suivant : rien ne le presse). */
export const sensDuCompte = V => ((V[VO_SIEGE] & VO_REDESCEND) !== 0 ? 1 : V[VO_PRESSION] > 0 && faimsDe(V[VO_SIEGE]) >= V[VO_PRESSION] ? 2 : 0);
const BREVE = memoire((compte, pas, etat, flocons) => conditionBreve(compte, pas, (etat & 1) !== 0, flocons, (etat >> 2) & 3, (etat & 16) !== 0, (etat & 32) !== 0, (etat & 64) !== 0, (etat & 128) !== 0, etat >> 8));
/**
 * (S1-2c2, décision 164 h) La barre du portrait n'a pas la place du panneau : elle en porte la condition vivante, en bref, et la jauge.
 * `p` : le panneau après vivresAuPanneau ; écrit et rend `o` ({ texte, progres, alerte }), ou null sans les vivres (le texte fixe reste).
 * (Décision 203 d) `pression` : l'état de pression.js, ou null. Le téléphone n'a pas l'étiquette du cœur d'Azur : ta force contre sa tenue, et pourquoi le compte vient de retomber
 * (en alerte), prennent ici la place de la condition ; un compte qui court a déjà sa phrase.
 */
export function vifAuPortrait(vue, p, o, pression = null) {
  const M = vue.vivres, V = vue.voies;
  if (M === undefined || V === undefined || M[VI_COEUR] < 0 || !(V[VO_PAS] > 0)) return null;
  o.alerte = p.alerte === true; o.progres = p.progres;
  o.texte = o.alerte ? p.bref : BREVE(V[VO_PRESSION] | 0, V[VO_PAS] | 0, ((V[VO_SIEGE] & VO_ASSIEGEE) !== 0 ? 1 : 0) | (sensDuCompte(V) << 2) | (coeurCache(vue) ? 16 : 0) | (p.avant === true ? 32 : 0) | (p.table === true ? 64 : 0) | (loinDeLui(vue) ? 128 : 0) | (pression !== null ? pression.dans << 8 : 0), p.flocons > 0 ? p.flocons : floconsDuCoeur(vue));
  if (pression !== null && pression.texte !== '' && (pression.chute || pression.compte === 0)) { o.texte = pression.court; o.alerte = pression.chute; }
  if (p.retenu === true) { o.texte = p.temps; o.alerte = false; }   // (décision 262 c) à 0:00, sa merci retient la fin
  return o;
}
