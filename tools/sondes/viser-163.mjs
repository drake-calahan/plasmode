// Sonde de la décision 163, lot A « Viser juste » (docs/v2/s1/lot-163a.md) : sur la vraie page (principal.js, dans Chromium sans
// tête, tools/conteneur.mjs), des gestes réels sur la peau bleue d'Azur, à Premier contact.
//   node tools/conteneur.mjs tools/sondes/viser-163.mjs --page index.html --images finies --attente 4000 \
//     --largeur 1400 --hauteur 966 --requete "mute&banc&campagne=1&vitesse=0&sauver=0&reprendre=1&dpr=1&pc"
//   (en portrait : --largeur 390 --hauteur 844 --requete "…&dpr=1&touch")
//   VISER=peau     : la distance (en cellules) des pixels bleus à la cellule d'Azur la plus proche, à chaque palier de zoom : ce
//                    qui fixe PORTEE_PEAU (src/interface/visee.js) ; avec les mesures d'un fil et d'une masse. QUI=toi (S1-2c3) : les pixels jaunes de ton
//                    corps, à ta cellule la plus proche ; `manques` : la part de ceux que l'aimant de la souris (3 px) laissait à côté d'elle
//   VISER=rates    : les sept ordres ratés du joueur neuf (critère 163-2 ; la décision en annonce six, sa liste en compte sept)
//   VISER=points   : POINTS (200) points de la peau bleue visible et autant du sol nu, à plus de 3 cellules d'elle, dans les trois
//                    scènes : un glisser du corps relâché là, et un toucher (critère 163-1). Un point que la décision ne lui donne pas
//                    (163 a, « passent avant elle ») est joué et compté à part, en plus des POINTS (`avantElle`, `aCote`) : sous une
//                    épingle, plus proche d'une cellule du joueur, ou sur un flocon dont la cellule dessinée sous le doigt est libre
//                    (186 g) `tenus` : les glissers qui donnent ce que le ruban disait, ou la feuille des deux ordres (critère 186-3) ; `appelsBleu` : ceux
//                    qui posent ou demandent un Appel
//   VISER=douteux  : (critère 164-1, décision 164 a) POINTS (200) points tirés, dans les trois scènes, là où un flocon libre et la peau d'Azur sont
//                    tous deux sous le doigt : un toucher sur chacun, qui ne doit rien poser et ouvrir la feuille qui offre les deux ;
//                    `offrent` : les feuilles qui offrent les deux ; `dabord` : [Appel au flocon] en tête (ailleurs, la cellule sous le doigt est à
//                    elle pour la règle, une cellule libre du flocon y est dessinée : le bouton suit ses gestes) ;
//                    LUS (4) feuilles par scène sont lues à l'écran, leurs boutons dans l'ordre. Un pixel bleu plus loin d'elle que sa
//                    portée (visee.js, PORTEE_PEAU : 98 sur 100 des pixels bleus) n'est pas à elle, et n'est donc pas douteux : il est
//                    joué et compté à part (`auDela`)
//   VISER=glissers : (critère 165-1, décision 165 a) POINTS (200) glissers vers un pixel de la peau bleue d'Azur, ses épingles comprises ; seuls une
//                    épingle à toi et un flocon libre se mettent à part (`avantGlisser`). `sousElle` : ceux qui tombent sous une de ses épingles
//                    (l'aimant du doigt), `toiPlusPres` : ceux où ton corps est plus près du doigt qu'elle ; `doutes`
//                    (S1-2c3, 172 b) : les feuilles d'un glisser douteux qui offrent les deux ordres, celui du ruban d'abord. Au palier de départ : CRAN=0
//   VISER=captures : ce que le joueur voit, une image par geste, dans CAPTURES : le ruban puis l'aperçu d'une Morsure, la feuille
//                    d'Azur, un flocon qu'elle couvre, une étiquette touchée, un Appel seul, un trait de Lame parti d'un panneau
//   VISER=captures164 : (PARTS=abdc, les scènes) les mêmes pour la décision 164 : le toucher douteux, la Morsure trop loin et celle au contact, l'annonce d'Azur
//                    et sa feuille, Azur juste après la coupe qui lui prend plus de la moitié de ses vivres
//   VISER=captures166 : (PARTS=abcdefgh, tâche S1-2c2 ; docs/v2/s1/lot-s1-2c2.md) l'écran des ordres : [Tenir] armé qui refuse Azur, « Remplacer quelle
//                    épingle ? », une Route posée, la Morsure qui ne prendra rien, la feuille d'Azur, celle de ton cœur, la Lame armée, ton cœur à la merci
//                    d'Azur. `couvre` : les textes du bandeau, de la barre et de la carte qui en couvrent un autre, `[rôle, rôle, largeur, hauteur]` ;
//                    `coupes` : ceux qui sortent de leur boîte ; `erreurs` : celles de la console
//   VISER=captures186 : (PARTS=abdef, tâche S1-2f ; docs/v2/s1/lot-s1-2f.md) les mots de la décision 186, avec les mêmes relevés : l'aperçu d'un déplacement du
//                    cœur, sa marche ordonnée et sa fiche, un Appel qui s'éteint, le carnet quand il s'est éteint, une bulle de première rencontre
//   SCENES=0,1,2   : les scènes voulues ; CRAN=1 : le palier de zoom de `points` ; CAPTURES=<dossier> : une capture par scène
// Le code mesuré est celui du dossier d'où vient conteneur.mjs : le lancer par une copie d'avant donne le nombre d'avant.
// Les parties sont celles du joueur neuf (docs/v2/s1/neuf-s1-1-d.md), rejouées de ses ordres : la sonde joue la logique dans la page
// jusqu'au tic voulu, l'enregistre comme le jeu (enregistrement.js) et recharge la page dessus. Pendant les gestes, les images sont
// retenues (le contrôle décide aux événements, pas aux images) : un geste dure 30 ms au lieu de 6 s en rendu logiciel sous charge.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PORTEE_PEAU } from '../../src/interface/visee.js';
import { rendreAzur } from '../../tests/aides/rejeu-neuf.mjs';
import { chevauchements, RELEVE } from '../banc/ui-u1-captures.mjs';

const A = (x, y, typeAppel = 'etendue') => ({ type: 'appeler', x, y, typeAppel }), G = 'gisement', L = epingle => ({ type: 'rappeler', epingle });
const D = epingle => ({ type: 'prioriser', epingle }), M = (x, y) => ({ type: 'mordre', cible: 2, x, y }), P = epingle => ({ type: 'pousser', epingle });
const C = (x0, y0, x1, y1) => ({ type: 'couper', x0, y0, x1, y1, cible: 2 });
/** Les ordres du joueur neuf, `[tic de l'écran, commande]`, par graine (rejoués : aucun écart avec ses relevés). */
export const PARTIES = Object.freeze({
  13: [[5, A(49, 59)], [5, A(31, 40)], [297, A(34, 36, G)], [360, L(2)], [703, A(29, 62)], [708, L(4)], [712, D(1)], [942, A(49, 57, G)], [942, A(68, 70)],
    [1012, { type: 'regler', parametre: 'cran', valeur: 2 }], [1012, M(60, 63)], [1062, A(76, 59)], [1194, D(8)], [1196, L(6)], [1236, P(8)], [1286, A(71, 56)],
    [1296, L(9)], [1297, A(69, 58)], [1346, L(10)], [1371, C(66, 67, 70, 69)], [1449, A(62, 66)], [1451, D(11)], [1491, L(8)], [1563, A(79, 57)]],
  14: [[5, A(46, 61)], [5, A(34, 38)], [1500, A(34, 36, G)], [1550, A(45, 59)], [1550, M(51, 58)], [1603, D(4)], [1763, C(52, 54, 51, 61)], [2003, A(47, 56)],
    [2003, A(71, 75)], [2003, A(63, 37)], [2393, A(67, 41)], [2398, L(9)], [2463, A(66, 43)], [2465, L(10)], [2526, A(67, 44)], [2540, L(11)], [2602, A(69, 46)]],
});
/** Les ordres d'avant le tic `tic` de l'écran, tels que la logique les reçoit (au tic suivant de l'écran). */
export const ordresAvant = (graine, tic) => PARTIES[graine].filter(([t]) => t < tic).map(([t, c]) => [t + 1, c]);
/** (Décision 186 i) Les ordres d'Azur de cette partie, relevés une fois sur la règle de son jour (tools/sondes/ordres-azur.mjs). */
export const azurDe = graine => JSON.parse(readFileSync(new URL(`../../tests/donnees/neuf-d-contact-${graine}.json`, import.meta.url), 'utf8')).azur;
/**
 * Joue la partie `P` jusqu'au tic `tic` de l'écran, avec les ordres `O` du joueur neuf et ceux d'Azur, `azur` (azurDe) ; dans la page aussi (son texte y
 * passe) : les fonctions du jeu et `rendreAzur` (tests/aides/rejeu-neuf.mjs) lui sont données. (S1-2c3) Il a joué avant la décision 161 (k) : l'étape
 * « odeurs » se tait, sans quoi ses Appels posés sur une odeur suivraient le flocon et son corps ne serait plus sous son doigt. (186 i) Et contre l'Azur de
 * son jour : ses ordres lui sont rendus jusqu'au tic `tic`, sa conduite d'aujourd'hui reprend après (forme d'avant : elle décidait dès le départ).
 * `azur` null : le journal d'une autre partie, sous la règle d'aujourd'hui.
 */
export function jouerSaPartie(P, tic, O, { avancerPartie, soumettreJoueur, mondeDe, rendreAzur }, azur = null) {
  const m = mondeDe(P), odeurs = azur === null ? undefined : m.etapes.find(e => e.nom === 'odeurs'); if (odeurs) odeurs.periode = 1 << 30;
  if (azur !== null) rendreAzur(m, azur, tic);
  let k = 0; for (let t = 0; t < tic; t++) { while (k < O.length && O[k][0] <= t) soumettreJoueur(P, O[k++][1]); if (avancerPartie(P, 1) === 0) throw new Error('partie finie au tic ' + t); }
  while (k < O.length) soumettreJoueur(P, O[k++][1]);
}
/**
 * Les ordres ratés du joueur neuf, à la place de son doigt (px, 1400 × 966) : `crans`, ses coups de molette ; `centre`, le centre de
 * sa vue quand une feuille l'avait déplacée ; `vue`, sa caméra au moment du geste, `[cx, cy, échelle]` (tests/donnees/viser-163.json) ;
 * `alors`, la cellule où son ordre avait posé un Appel ; `mord`, celle d'Azur que sa Morsure vise maintenant (relevée sur la page). Sept :
 * la décision 163 en annonce six, sa liste en compte sept (deux fois 4:07 : un glisser, puis un toucher).
 */
export const RATES = Object.freeze([
  { nom: 'graine 13, 2:09', graine: 13, tic: 1286, vue: [54.24, 58.1, 12.923560314443717], crans: [[632, 495]], de: [800, 560], a: [930, 455], alors: [71, 56], mord: [72, 56] },
  { nom: 'graine 13, 2:10', graine: 13, tic: 1296, vue: [54.24, 58.1, 12.923560314443717], crans: [[632, 495]], de: [800, 565], a: [905, 490], alors: [69, 58], mord: [69, 59] },
  { nom: 'graine 13, 2:37', graine: 13, tic: 1563, vue: [57.94, 65.5, 17.231413752591624], crans: [[632, 495], [880, 600]], centre: [57.9, 65.5], de: [700, 410], a: [1052, 345], alors: [79, 57], mord: [78, 58] },
  { nom: 'graine 14, 4:00', graine: 14, tic: 2393, vue: [54.84, 58, 12.923560314443717], crans: [[640, 500]], de: [690, 345], a: [850, 280], alors: [67, 41], mord: [65, 41] },
  { nom: 'graine 14, 4:07', graine: 14, tic: 2463, vue: [54.84, 58, 12.923560314443717], crans: [[640, 500]], de: [700, 330], a: [845, 300], alors: [66, 43], mord: [66, 44] },
  { nom: 'graine 14, 4:07, un toucher', graine: 14, tic: 2465, vue: [54.84, 58, 12.923560314443717], crans: [[640, 500]], a: [868, 305], alors: [67, 44] },
  { nom: 'graine 14, 4:20', graine: 14, tic: 2602, vue: [54.84, 58, 12.923560314443717], crans: [[640, 500]], de: [745, 302], a: [888, 330], alors: [69, 46], mord: [69, 47] },
]);
/**
 * Le pixel où la page montre maintenant ce que le joueur neuf avait sous le doigt au pixel [x, y] : sa page de 1400 × 966 n'avait pas de
 * marges, la barre d'ordres (161) prend le bas de l'écran et la carte y est plus haute et plus petite. `vue` : sa caméra ; `c` : celle de
 * la page, window.__v2.camera(). La courbe de la peau est la même aux deux.
 */
export function memeLieu([x, y], [cx, cy, echelle], c) {
  const g = c.marges, ox = g.gauche + (c.largeur - g.gauche - g.droite) / 2, oy = g.haut + (c.hauteur - g.haut - g.bas) / 2;
  return [ox + (cx + (x - 700) / echelle - c.cx) * c.echelle, oy + (cy + (y - 483) / echelle - c.cy) * c.echelle];
}
/** Les trois scènes de 163-1 : cellules d'Azur montrées, épaisses (cinq voisines à elle au moins), au contact du joueur. */
export const SCENES = Object.freeze([
  { nom: 'fil mince', graine: 14, tic: 2463 },      // 52 cellules à la vue, peu épaisses
  { nom: 'masse épaisse', graine: 13, tic: 1563 },  // 21 cellules épaisses
  { nom: 'front au contact', graine: 13, tic: 1286 },  // 8 cellules au contact du joueur
]);
/** Un pixel est bleu quand son bleu dépasse son rouge d'autant : la peau d'Azur y est à 117 (médiane, au cœur du fil), le sol à 12, le halo entre les deux. */
export const SEUIL_BLEU = 60;
/** Le `q`-quantile (0 à 1) d'une liste rangée, ou null. */
export const quantile = (l, q) => (l.length ? l[Math.min(l.length - 1, Math.floor(q * l.length))] : null);
/** Ce qui passe avant Azur sous un point de sa peau (163 a) : une épingle, la tienne ou la sienne, à l'aimant près (`q.ep`, px), le corps
 * du joueur s'il est plus proche qu'elle (`q.jo` et `q.az`, cellules), un flocon à la cellule libre (`q.fl`) ; ou null, et le point est à elle. */
export const avantElle = (q, aimant) => (q.ep <= aimant ? 'epingle' : q.jo < q.az ? 'joueur' : q.fl ? 'flocon' : null);
/** (Critère 165-1) Au glisser, ce qui se met à part sous un point de sa peau : une épingle à toi (`q.moi`, px), un flocon à la cellule libre ; ou
 * null. Une épingle d'Azur ne compte plus, et ton corps plus près d'elle n'est pas mis à part. */
export const avantGlisser = (q, aimant) => (q.moi <= aimant ? 'epingle' : q.fl ? 'flocon' : null);
/**
 * (S1-2c3, décision 172 b, 1) Sans Appel libre, un glisser relâché à portée des deux corps ouvre la feuille d'Azur : vrai si elle offre les deux ordres
 * (`deux`), celui que le ruban annonçait d'abord. Compté à part (`doutes`), jamais comme une Morsure.
 */
export const douteOffert = (ruban, apres) => apres.feuille === 'rivale' && apres.deux === true && (apres.dabord ? 'appel' : 'morsure') === ruban;
/**
 * (Critère 186-3, décision 186 g : 163-1 dans sa forme neuve) Un glisser relâché sur sa peau tient s'il donne ce que le ruban disait, ou la feuille des deux
 * ordres ; un Appel, posé ou demandé, ne tient jamais, même quand le ruban le disait.
 */
export const glisserTient = g => g.doute || (g.fait === g.ruban && g.fait !== 'appel');
/** Un tirage reproductible (mulberry32), de 0 à 1. */
export function tirage(graine) { let a = graine >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/** Ce qu'un geste a fait, de l'état du contrôle avant et après : 'morsure', 'azur' (sa feuille), 'appel', 'appel demandé' (sans jeton
 * libre : « Remplacer quelle épingle ? »), ou ce qui s'est ouvert, ou 'rien'. */
export function effet(avant, apres) {
  if (apres.question === 'mordre') return 'morsure';   // son aperçu, ou sa question quand aucun jeton n'est libre
  if (apres.feuille === 'rivale') return 'azur';
  if (apres.n > avant.n) return apres.dernier === 'appeler' ? 'appel' : apres.dernier;
  if (apres.question === 'appel') return 'appel demandé';
  return apres.loupe ? 'loupe' : apres.feuille ? `feuille ${apres.feuille}` : apres.question ? `question ${apres.question}` : apres.message ? `message ${apres.message}` : 'rien';
}

// ---- dans la page -------------------------------------------------------------------------------------------------------------
// le relevé de la peau : les pixels bleus (hors du corps du joueur), chacun avec sa distance affichée à la cellule d'Azur la plus proche
const PEAU = (seuil, pas, toi = false) => `(() => { const v = window.__v2, vue = v.vue(), c = v.camera(); v.capture();
  const t = [...document.querySelectorAll('canvas')].find(e => e.getContext('webgl2')), k = document.createElement('canvas'); k.width = t.width; k.height = t.height;
  const g = k.getContext('2d', { willReadFrequently: true }); g.drawImage(t, 0, 0); const D = g.getImageData(0, 0, k.width, k.height).data, s = t.width / c.largeur, W = vue.W;
  const AZ = [], JO = []; for (let i = 0; i < vue.N; i++) { const o = ${toi ? '3 - vue.proprio[i]' : 'vue.proprio[i]'}; if (o !== 1 && o !== 2) continue; const x = i % W, y = (i - x) / W, p = v.versEcran(x + 0.5, y + 0.5);
    let q = 0; if (o === 2) for (const d of [-1, 1, -W, W, -W - 1, -W + 1, W - 1, W + 1]) if (vue.proprio[i + d] === ${toi ? 1 : 2}) q++;
    (o === 2 ? AZ : JO).push([p.x, p.y, x, y, q]); }
  const pres = (L, x, y) => { let b = Infinity, m = null; for (const a of L) { const d = (a[0] - x) ** 2 + (a[1] - y) ** 2; if (d < b) { b = d; m = a; } } return [Math.sqrt(b) / c.echelle, m]; };
  const R = [], X = AZ.map(a => a[0]), Y = AZ.map(a => a[1]), m = 5 * c.echelle;
  for (let y = Math.max(1, Math.floor(Math.min(...Y) - m)); y < Math.min(c.hauteur - 1, Math.max(...Y) + m); y += ${pas}) for (let x = Math.max(1, Math.floor(Math.min(...X) - m)); x < Math.min(c.largeur - 1, Math.max(...X) + m); x += ${pas}) {
    const o = (Math.round(y * s) * k.width + Math.round(x * s)) * 4; if (${toi ? 'D[o] - D[o + 2]' : 'D[o + 2] - D[o]'} < ${seuil}) continue;
    const [d, a] = pres(AZ, x, y); if (d > 5) continue; const [j] = pres(JO, x, y); R.push([x, y, +d.toFixed(3), a[4], +j.toFixed(3)]); }
  return JSON.stringify({ c, cellules: AZ.length, R }); })()`;
// le doigt posé là tombe-t-il sur la carte (aucun panneau dessus) et hors de toute étiquette de la toile ? la cellule, sa part, et les distances
const OU = `(async () => { const F = await import('/src/interface/lecteur-trame.js'), E = await import('/src/interface/vue-ecran.js'), xy = new Float64Array(2); window.__ou = (x, y) => { const v = window.__v2, e = document.elementFromPoint(x, y), vue = v.vue(), c = v.camera(); if (!e || e.tagName !== 'CANVAS') return null;
  const r = v.dessins().rectangles.find(q => x >= q.x - 5 && x <= q.x + q.l + 5 && y >= q.y - 5 && y <= q.y + q.h + 5); let az = Infinity, jo = Infinity, nu = Infinity, ici = -1;
  for (let i = 0; i < vue.N; i++) { const o = vue.proprio[i]; if (o > 2) continue; const cx = i % vue.W, p = v.versEcran(cx + 0.5, (i - cx) / vue.W + 0.5), d = Math.hypot(p.x - x, p.y - y) / c.echelle;
    if (o === 2) az = Math.min(az, d); else if (o === 1) jo = Math.min(jo, d); else if (d < nu) { nu = d; ici = i; } }
  // fl : la cellule dessinée sous le doigt est libre, et le doigt est dans le cercle dessiné d'un flocon révélé (ou cette cellule dans son disque)
  let fl = false; for (let r = 0; r < F.GI_LIGNES && nu < az; r++) { const b = r * F.GI_LARGEUR, G = vue.gisements; if (G[b + F.GI_NUMERO] < 0) continue; const p = v.versEcran(G[b + F.GI_X] + 0.5, G[b + F.GI_Y] + 0.5);
    if (Math.hypot(p.x - x, p.y - y) <= (F.rayonDe(G[b + F.GI_TENU_RAYON]) + 0.5) * c.echelle || E.gisementDe(vue, ici) === r) fl = true; }
  // ep : le bord de l'épingle de la partie la plus proche, la tienne (sa tête, 13 px au-dessus de son pied, ou son pied) ou celle d'Azur ; moi : le bord de la tienne ; pose : la tête de la plus proche que la sonde vient de poser
  let ep = 1e9, pose = 1e9; for (const q of v.epingles()) ep = Math.min(ep, Math.hypot(q.ex - x, q.ey - 13 - y) - 7, Math.hypot(q.ex - x, q.ey - y) - 8);
  const moi = ep;
  { const l = E.epinglesRivales(vue); for (let k = 0; k < l.n; k++) { E.placeEpingleRivale(vue, l.lignes[k], c.echelle, xy); const p = v.versEcran(xy[0], xy[1]); ep = Math.min(ep, Math.hypot(p.x - x, p.y - y) - 8); } }
  for (const q of v.controle().attendus) { const p = v.versEcran(q.x + 0.5, q.y + 0.5); pose = Math.min(pose, Math.hypot(p.x - x, p.y - 13 - y)); }
  return { etiquette: !!r, az, jo, ep, moi, pose, fl }; }; return 1; })()`;
const ETAT = `JSON.stringify((() => { const e = window.__v2.controle(), j = window.__v2.journal(), d = j.length ? j[j.length - 1].commande : null;
  const q = e.question || (e.fantome && e.fantome.type === 'mordre' ? e.fantome : null);
  return { ruban: e.ruban && e.ruban.genre, question: q && (q.type || 'appel'), cible: q && [q.x, q.y], feuille: e.feuille && e.feuille.genre, dabord: !!(e.feuille && e.feuille.sol && e.feuille.sol.dabord), deux: !!(e.feuille && e.feuille.sol && e.feuille.sol.proche && e.feuille.sol.cible), offre: !!(e.feuille && e.feuille.sol && (e.feuille.sol.dabord || e.feuille.sol.flocon >= 0)), loupe: !!e.loupe, message: e.message && e.message.cle, n: j.length, dernier: d && d.type, ou: d && [d.x, d.y] }; })())`;

// la croix d'une bulle de première rencontre, si l'écran en montre une
const CROIX_BULLE = `JSON.stringify((() => { const b = [...document.querySelectorAll('button')].find(q => q.textContent.trim() === '×' && q.getBoundingClientRect().width > 0 && getComputedStyle(q).visibility !== 'hidden'); const r = b && b.getBoundingClientRect(); return r ? [r.left + r.width / 2, r.top + r.height / 2] : null; })())`;

export default async function (api) {
  const mode = process.env.VISER || 'points', N = Number(process.env.POINTS || 200), CAP = process.env.CAPTURES || null;
  const scenes = (process.env.SCENES || '0,1,2').split(',').map(i => SCENES[+i]), cran = Number(process.env.CRAN ?? 1);
  const avance = t => { if (process.env.AVANCE) console.error(new Date().toISOString().slice(11, 19), t); };   // AVANCE=1 : où en est la mesure
  const lire = async e => JSON.parse(await api.eval(e)), dire = o => console.log(JSON.stringify(o));
  const cam = () => lire('JSON.stringify(window.__v2.camera())'), etat = () => lire(ETAT);
  const taille = await lire('JSON.stringify([innerWidth, innerHeight])'), portrait = taille[1] > taille[0];
  async function recharger() {
    await api.eval('window.__vieille = 1; setTimeout(() => location.reload(), 20); 1');
    for (let i = 0; i < 1200; i++) { await api.sleep(250); try { if (await api.eval('!window.__vieille && !!(window.__v2 && window.__v2.vue && window.__v2.vue())')) { await api.sleep(1500); return; } } catch { /* la page se recharge */ } }
    throw new Error('la page ne revient pas');
  }
  // la partie de `graine`, au tic `tic` de l'écran : jouée dans la page par ses modules, enregistrée, reprise (la reprise joue un tic)
  async function poser(graine, tic, ordres = null, azur = ordres === null ? azurDe(graine) : null) {
    await api.eval(`(async () => {
      const { creerSeance } = await import('/src/jeu/page.js'), regle = { ...await import('/src/logique/monde.js'), ...await import('/src/logique/rivales/rivale.js'), ...await import('/src/logique/poussee.js') };
      const jeu = { ...await import('/src/jeu/partie.js'), rendreAzur: (m, azur, jusqua) => (${rendreAzur})(m, azur, jusqua, regle) };
      const { creerEnregistrement } = await import('/src/jeu/enregistrement.js'), { creerStockage, supportNavigateur } = await import('/src/jeu/stockage.js');
      const lieux = {}; for (const n of ['eveil', 'detour', 'contact', 'lampe']) lieux[n] = await (await fetch('/src/logique/lieux/' + n + '.json')).json();
      const s = creerSeance({ lieux, lieu: 'contact', graine: ${graine} }), P = s.partie(), O = ${JSON.stringify(ordres ?? ordresAvant(graine, tic))};
      (${jouerSaPartie})(P, ${tic}, O, jeu, ${JSON.stringify(azur)});
      for (const c of Object.keys(localStorage)) if (c.startsWith('plasmode.v2.')) localStorage.removeItem(c);
      await creerEnregistrement({ stockage: creerStockage(supportNavigateur()), memoire: localStorage, nom: 'acte1', campagne: () => s.campagne() }).sauver(P); return 1; })()`);
    await recharger();
    const t = await api.eval('window.__v2.vue().tic');
    if (t !== tic) throw new Error(`la page est au tic ${t}, pas ${tic}`);
  }
  // le bouton du milieu bouge la vue ; la molette change de palier
  async function bouger(dx, dy) {
    const m = (type, x, y, buttons) => api.send('Input.dispatchMouseEvent', { type, x, y, button: 'middle', buttons, clickCount: 1 });
    for (let k = 0; k < 6 && Math.hypot(dx, dy) > 0.5; k++) {
      const [x0, y0] = [taille[0] / 2, portrait ? taille[1] * 0.45 : 250], fx = Math.max(-150, Math.min(150, dx)), fy = Math.max(-150, Math.min(150, dy));
      await api.move(x0, y0); await m('mousePressed', x0, y0, 4); for (let i = 1; i <= 5; i++) await m('mouseMoved', x0 + fx * i / 5, y0 + fy * i / 5, 4);
      await m('mouseReleased', x0 + fx, y0 + fy, 0); await api.sleep(300); dx -= fx; dy -= fy;
    }
  }
  const centrer = async (cx, cy) => { const c = await cam(); await bouger((c.cx - cx) * c.echelle, (c.cy - cy) * c.echelle); return cam(); };
  async function calme() { let c = await cam(); for (let i = 0; i < 60; i++) { await api.sleep(300); const d = await cam(); if (d.cx === c.cx && d.cy === c.cy && d.echelle === c.echelle) return d; c = d; } return c; }
  async function zoomer(x, y) { await api.wheel(x, y, -500); await api.sleep(600); return calme(); }
  const tenir = async oui => { await api.eval(oui
    ? `(() => { if (!window.__image0) { window.__image0 = window.requestAnimationFrame; window.requestAnimationFrame = f => { if (window.__tenues) { window.__tenues.push(f); return 0; } return window.__image0(f); }; } window.__tenues = window.__tenues || []; return 1; })()`
    : `(() => { const l = window.__tenues || []; window.__tenues = null; for (const f of l) window.requestAnimationFrame(f); return 1; })()`); await api.sleep(oui ? 600 : 1200); };
  const echap = async () => { for (let k = 0; k < 3; k++) { await api.key('keyDown', 'Escape', 'Escape', 27); await api.key('keyUp', 'Escape', 'Escape', 27); const e = await etat(); if (!e.question && !e.feuille && !e.loupe && !e.message) return; } };
  const doigt = (type, x, y) => (portrait ? api.send('Input.dispatchTouchEvent', { type: { bas: 'touchStart', bouge: 'touchMove', haut: 'touchEnd' }[type], touchPoints: type === 'haut' ? [] : [{ x, y }] })
    : type === 'bas' ? api.mouse('mousePressed', x, y) : type === 'haut' ? api.mouse('mouseReleased', x, y) : api.move(x, y, 1));
  async function glisser([x0, y0], [x1, y1]) {
    const avant = await etat(); if (!portrait) await api.move(x0, y0); await doigt('bas', x0, y0); for (let i = 1; i <= 5; i++) await doigt('bouge', x0 + (x1 - x0) * i / 5, y0 + (y1 - y0) * i / 5);
    const { ruban } = await etat(); await doigt('haut', x1, y1); const apres = await etat(); await echap(); return { ruban, fait: effet(avant, apres), doute: douteOffert(ruban, apres), cible: apres.cible, ou: apres.n > avant.n ? apres.ou : null };
  }
  // le même geste, sans rien fermer après
  async function tirer([x0, y0], [x1, y1]) { if (!portrait) await api.move(x0, y0); await doigt('bas', x0, y0); for (let i = 1; i <= 5; i++) await doigt('bouge', x0 + (x1 - x0) * i / 5, y0 + (y1 - y0) * i / 5); await doigt('haut', x1, y1); }
  // la bande d'aperçu visible : son texte et ses boutons ; ou la feuille : ses boutons
  const boutons = sous => `[...document.querySelectorAll('${sous}')].filter(b => b.getBoundingClientRect().width > 0 && getComputedStyle(b).visibility !== 'hidden').map(b => b.textContent.trim())`;
  const bande = () => lire(`JSON.stringify((() => { const b = [...document.querySelectorAll('[data-nom="confirmer"]')].find(q => q.getBoundingClientRect().width > 0); if (!b) return null; const l = ${boutons('[data-nom="appelJusquici"], [data-nom="confirmer"], [data-nom="annuler"]')}; let t = b.parentElement.textContent.trim(); for (const q of l) t = t.replace(q, ''); return { texte: t.trim(), boutons: l }; })())`);
  async function toucher0([x, y]) { if (!portrait) await api.move(x, y); await doigt('bas', x, y); await doigt('haut', x, y); }
  async function toucher([x, y]) { const avant = await etat(); if (!portrait) await api.move(x, y); await doigt('bas', x, y); await doigt('haut', x, y); const apres = await etat(); await echap(); return { fait: effet(avant, apres), ou: apres.n > avant.n ? apres.ou : null }; }
  const photo = async nom => { if (!CAP) return; mkdirSync(CAP, { recursive: true }); const r = await api.send('Page.captureScreenshot', { format: 'jpeg', quality: 60 }); writeFileSync(`${CAP}/${nom}.jpg`, Buffer.from(r.result.data, 'base64')); };
  if (portrait) await api.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
  // la cellule d'Azur la plus entourée des siennes : ce qu'un œil touche pour ouvrir sa feuille
  const epaisseAzur = () => lire(`JSON.stringify((() => { const v = window.__v2.vue(), n = (x, y) => { let t = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (x + i >= 0 && x + i < v.W && y + j >= 0 && y + j < v.H && v.proprio[(y + j) * v.W + x + i] === 2) t++; return t; }; let m = null, q = 0; for (let i = 0; i < v.N; i++) if (v.proprio[i] === 2) { const x = i % v.W, y = (i - x) / v.W, t = n(x, y); if (t > q) { q = t; m = [x, y]; } } return m; })())`);
  const milieuAzur = (qui = 2) => lire(`JSON.stringify((() => { const v = window.__v2.vue(); let n = 0, x = 0, y = 0; for (let i = 0; i < v.N; i++) if (v.proprio[i] === ${qui}) { n++; x += i % v.W + 0.5; y += Math.floor(i / v.W) + 0.5; } return [x / n, y / n]; })())`);

  // les points bleus où elle céderait à un flocon libre (avantElle), `n` au plus, tirés par lots de 100 dans la page ; `loin` : ceux qui sont au-delà de sa portée
  async function douteux(n, i) {
    await api.eval(OU);
    const R = (await lire(PEAU(SEUIL_BLEU, 1))).R, alea = tirage(164 + i), pts = [], loin = [], aimant = portrait ? 14 : 3, portee = Math.max(PORTEE_PEAU, aimant / (await cam()).echelle + 0.5); let vus = 0;
    // d'abord, sans la page : elle est la plus proche des deux corps, et un flocon est à portée (son disque, 2 cellules de marge)
    const F = await lire(`(async () => { const F = await import('/src/interface/lecteur-trame.js'), v = window.__v2, G = v.vue().gisements, e = v.camera().echelle, l = []; for (let r = 0; r < F.GI_LIGNES; r++) { const b = r * F.GI_LARGEUR; if (G[b + F.GI_NUMERO] < 0) continue; const p = v.versEcran(G[b + F.GI_X] + 0.5, G[b + F.GI_Y] + 0.5); l.push([p.x, p.y, (F.rayonDe(G[b + F.GI_TENU_RAYON]) + 2.5) * e]); } return JSON.stringify(l); })()`);
    const L = R.filter(q => q[4] >= q[2] && F.some(([x, y, d]) => Math.hypot(q[0] - x, q[1] - y) <= d));
    for (let k = L.length - 1; k > 0; k--) { const j = Math.floor(alea() * (k + 1)); [L[k], L[j]] = [L[j], L[k]]; }
    for (; vus < L.length && pts.length < n; vus += 100) {
      const lot = L.slice(vus, vus + 100).map(q => [q[0], q[1]]), l = await lire(`JSON.stringify(${JSON.stringify(lot)}.map(([x, y]) => window.__ou(x, y)))`);
      for (let k = 0; k < lot.length && pts.length < n; k++) if (l[k] && !l[k].etiquette && avantElle(l[k], aimant) === 'flocon') (l[k].az <= portee ? pts : loin).push([...lot[k], l[k]]);
    }
    return { pts, loin, bleus: R.length, presDUnFlocon: L.length, vus: Math.min(vus, L.length) };
  }

  if (mode === 'peau') {
    const toi = process.env.QUI === 'toi';
    for (const s of scenes) {
      await poser(s.graine, s.tic); const m = await milieuAzur(toi ? 1 : 2);
      for (let k = 0; k < 3; k++) {
        if (k > 0) await zoomer(taille[0] / 2, taille[1] / 2);
        if (k > 0 || portrait) await centrer(...m);
        await api.sleep(5000);
        const r = await lire(PEAU(SEUIL_BLEU, 1, toi)), libres = r.R.filter(p => p[4] > 3), rangs = f => libres.filter(f).map(p => p[2]).sort((a, b) => a - b);
        const dire1 = l => ({ pixels: l.length, median: quantile(l, 0.5), q90: quantile(l, 0.9), q95: quantile(l, 0.95), q98: quantile(l, 0.98), q99: quantile(l, 0.99), max: l.at(-1) ?? null });
        const horsAimant = libres.filter(p => p[2] > 0.5 + 3 / r.c.echelle).length;
        dire({ mode, ...(toi ? { qui: 'toi', manques: Math.round(1000 * horsAimant / Math.max(1, libres.length)) / 1000 } : {}), scene: s.nom, ecran: taille.join('x'), palier: k, echelle: +r.c.echelle.toFixed(2), cellules: r.cellules, tout: dire1(rangs(() => true)), fil: dire1(rangs(p => p[3] <= 2)), masse: dire1(rangs(p => p[3] >= 5)) });
        await photo(`peau-${SCENES.indexOf(s)}-${taille[0]}-${k}`);
      }
    }
    return;
  }
  if (mode === 'rates') {
    let n = 0;
    for (const r of RATES) {
      // (S1-2c2) sur une autre fenêtre que la sienne, le même coup de molette au même endroit de la vue (ses pixels tombaient hors d'un écran de 390 px, et le
      // geste se jouait à la vue entière) ; puis la vue se centre entre le départ et la cible quand l'un des deux est sorti de l'écran
      await poser(r.graine, r.tic); for (const [x, y] of r.crans) await zoomer(x * taille[0] / 1400, y * taille[1] / 966);
      if (r.centre) await centrer(...r.centre);
      const c0 = await cam(), cellule = ([x, y]) => [r.vue[0] + (x - 700) / r.vue[2], r.vue[1] + (y - 483) / r.vue[2]], dehors = (c, p) => { const [x, y] = memeLieu(p, r.vue, c); return x < 30 || x > taille[0] - 30 || y < 120 || y > taille[1] - 180; };
      if (taille[0] !== 1400 && [r.de ?? r.a, r.a].some(p => dehors(c0, p))) { const [p, q] = [cellule(r.de ?? r.a), cellule(r.a)]; await centrer((p[0] + q[0]) / 2, (p[1] + q[1]) / 2); }
      await api.sleep(2000); await api.eval(OU); const c1 = await cam(), a = memeLieu(r.a, r.vue, c1), ou = await lire(`JSON.stringify(window.__ou(${a}))`), aimant = portrait ? 14 : 3;
      await photo(`rate-${RATES.indexOf(r)}`); await tenir(true);
      const de = r.de ? memeLieu(r.de, r.vue, c1) : null, e = r.de ? await glisser(de, a) : await toucher(a), bon = e.fait === (r.de ? 'morsure' : 'azur'); if (bon) n++;
      await tenir(false);
      // (décision 164 b) le même glisser, les images dessinées : ce que l'aperçu dit avant de confirmer, et ses boutons dans l'ordre
      let apercu; if (r.de && bon) { await tirer(de, a); for (let k = 0; k < 60 && !(apercu = await bande()); k++) await api.sleep(500); await photo(`rate-${RATES.indexOf(r)}-apercu`); await echap(); }
      dire({ mode, nom: r.nom, geste: r.de ? 'glisser' : 'toucher', px: a.map(Math.round), echelle: +c1.echelle.toFixed(2), azurA: ou && +ou.az.toFixed(2), corpsA: ou && +ou.jo.toFixed(2), avantElle: ou && (r.de ? avantGlisser : avantElle)(ou, aimant), ...e, alors: r.alors, bon, apercu });
    }
    dire({ mode, bons: n, sur: RATES.length }); return;
  }
  if (mode === 'douteux') {
    const LUS = Number(process.env.LUS || 4), bilan = { mode, ecran: taille.join('x'), points: 0, appels: 0, feuilles: 0, offrent: 0, dabord: 0, lues: 0, autres: {}, auDela: {} };
    for (const s of scenes) {
      const reste = Math.ceil((N - bilan.points) / (scenes.length - scenes.indexOf(s)));
      await poser(s.graine, s.tic); const m = await milieuAzur(), i = SCENES.indexOf(s);
      for (let k = 0; k < cran; k++) await zoomer(taille[0] / 2, taille[1] / 2);
      const p = await lire(`JSON.stringify(window.__v2.corpsProche(${m}))`); await centrer((m[0] * 2 + p.x) / 3, (m[1] * 2 + p.y) / 3); await api.sleep(5000);
      const { pts, loin, bleus, presDUnFlocon, vus } = await douteux(reste, i);
      const b = { points: 0, appels: 0, feuilles: 0, offrent: 0, dabord: 0, autres: {}, auDela: {} }, lues = [];
      await tenir(true);
      for (const q of pts) {
        const avant = await etat(); await toucher0(q); const apres = await etat(), fait = effet(avant, apres); b.points++;
        if (apres.n > avant.n || fait === 'appel demandé') b.appels++;
        if (fait === 'azur') b.feuilles++; else { b.autres[fait] = (b.autres[fait] ?? 0) + 1; avance(JSON.stringify([s.nom, fait, q])); }
        if (fait === 'azur' && apres.dabord) b.dabord++;
        if (fait === 'azur' && apres.offre) b.offrent++;
        await echap();
      }
      for (const q of loin) { const { fait } = await toucher(q); b.auDela[fait] = (b.auDela[fait] ?? 0) + 1; }
      await tenir(false);
      for (const q of pts.slice(0, LUS)) { await toucher0(q); await api.sleep(3000); lues.push((await lire(`JSON.stringify(${boutons('[data-nom]')})`)).filter(t => /Appel au flocon|Morsure|Trancher|Coupe|Traiter/.test(t))); if (lues.length === 1) await photo(`douteux-${i}-${taille[0]}`); await echap(); }
      dire({ mode, scene: s.nom, ecran: taille.join('x'), bleus, presDUnFlocon, vus, ...b, lues });
      for (const k of ['points', 'appels', 'feuilles', 'offrent', 'dabord']) bilan[k] += b[k]; for (const c of ['autres', 'auDela']) for (const [k, n] of Object.entries(b[c])) bilan[c][k] = (bilan[c][k] ?? 0) + n; bilan.lues += lues.length;
    }
    dire(bilan); return;
  }
  if (mode === 'captures' || mode === 'captures164') {
    const voir = async nom => { await api.sleep(4000); await photo(`${taille[0]}-${nom}`); dire({ mode, nom, etat: await etat() }); };
    const place = async (x, y) => { const p = await lire(`JSON.stringify(window.__v2.versEcran(${x} + 0.5, ${y} + 0.5))`); return [p.x, p.y]; };
    // les bulles de première rencontre se ferment par leur croix : elles prendraient le toucher
    const sansBulle = async () => { for (let k = 0; k < 6; k++) { const q = await lire(`JSON.stringify((() => { const b = [...document.querySelectorAll('button')].find(q => q.textContent.trim() === '×' && q.getBoundingClientRect().width > 0 && getComputedStyle(q).visibility !== 'hidden'); const r = b && b.getBoundingClientRect(); return r ? [r.left + r.width / 2, r.top + r.height / 2] : null; })())`); if (q === null) return; await toucher0(q); await api.sleep(900); } };
    const au = async (graine, tic, [cx, cy], crans = 1) => { await poser(graine, tic); for (let k = 0; k < crans; k++) await zoomer(taille[0] / 2, taille[1] / 2); await centrer(cx, cy); await api.sleep(1500); await sansBulle(); };
    if (mode === 'captures164') {
      const vers = async (x, y, de, a) => { const p = await lire(`JSON.stringify((p => [p.ex, p.ey])(window.__v2.corpsProche(${de})))`); await tirer(p, await place(x, y)); for (let k = 0; k < 40 && !(await bande()); k++) await api.sleep(500); await voir(a); await echap(); };
      const parts = process.env.PARTS || 'abdc';   // les scènes à prendre
      // (a) le toucher douteux, graine 14 à 4:07 : la feuille qui offre les deux
      if (parts.includes('a')) { await au(14, 2463, [70, 42]); const { pts: [q] } = await douteux(1, 0); await sansBulle(); await toucher0(q); await voir('a-toucher-douteux'); await echap(); }
      // (b) la même Morsure, trop loin ; puis celle de 2:09 (graine 13), au contact
      if (parts.includes('b')) { if (!parts.includes('a')) await au(14, 2463, [70, 42]); await sansBulle(); await vers(66.2, 42.4, '66, 43, 5', 'b-trop-loin'); await au(13, 1286, [68, 57]); await vers(72, 56, '66, 57, 5', 'b-au-contact'); }
      // (d) l'annonce « Coupe d'Azur dans … », ses cellules usées dessous, et sa feuille, « Pourquoi » rempli
      if (parts.includes('d')) { await au(13, 1367, [62, 60]); const e = await place(62, 63); await voir('d-annonce'); await sansBulle(); await toucher0([e[0], e[1] - 18]); await voir('d-annonce-feuille'); await echap(); }
      // (c) après la coupe de 2:17 : elle vient de perdre plus de la moitié de ses vivres
      if (parts.includes('c')) { await au(13, 1440, [70, 62]); await voir('c-apres-la-coupe'); await sansBulle(); await toucher0(await place(...await epaisseAzur())); await voir('c-feuille-azur'); }
      return;
    }
    // le fil d'Azur que le joueur neuf visait à 4:07 (graine 14) : le glisser tenu, puis relâché ; le toucher
    await au(14, 2463, [62, 44]); const a = await place(66.2, 42.4), de = await lire('JSON.stringify((p => [p.ex, p.ey])(window.__v2.corpsProche(66, 43, 5)))');
    if (!portrait) await api.move(...de); await doigt('bas', ...de); for (let i = 1; i <= 5; i++) await doigt('bouge', de[0] + (a[0] - de[0]) * i / 5, de[1] + (a[1] - de[1]) * i / 5);
    await voir('01-ruban'); await doigt('haut', ...a); await voir('02-morsure'); await echap(); await sansBulle();
    await toucher0(a); await voir('03-feuille-azur'); await echap();
    // le flocon qu'elle couvre (10 de ses 13 cellules)
    await centrer(50, 54); await api.sleep(1500); await sansBulle(); await toucher0(await place(49, 57)); await voir('04-flocon-couvert'); await echap();
    // l'annonce « Coupe d'Azur dans … » (graine 13)
    await au(13, 1367, [62, 60]); const e = await place(62, 63); await voir('05-etiquette'); await sansBulle(); await toucher0([e[0], e[1] - 18]); await voir('06-etiquette-touchee'); await echap();
    // un Appel seul : [D'abord], le prix de la Poussée ; puis la Lame, son trait commencé sous le panneau Économie
    await au(14, 2870, [60, 46]); const p = await place(69, 46); await sansBulle(); await toucher0([p[0], p[1] - 13]); await voir('07-appel-seul'); await echap();
    const E = await lire(`JSON.stringify((() => { const l = [...document.querySelectorAll('.economie, .menace, .objectif')].map(q => q.getBoundingClientRect()).filter(q => q.width > 40 && q.height > 10); const q = l.at(-1); return q ? [q.left + q.width / 2, q.top + q.height / 2] : null; })())`);
    const lame = await lire(`JSON.stringify((() => { const q = [...document.querySelectorAll('button')].find(b => /Lame/.test(b.textContent) && b.getBoundingClientRect().width > 0); const r = q && q.getBoundingClientRect(); return r ? [r.left + r.width / 2, r.top + r.height / 2] : null; })())`);
    if (E !== null && lame !== null) {
      const b = await lire('JSON.stringify((p => [p.ex, p.ey])(window.__v2.corpsProche(66, 44)))'), fin = [b[0] - (E[0] - b[0]) * 0.15, b[1] - (E[1] - b[1]) * 0.15];
      await toucher0(lame); await api.sleep(500); if (!portrait) await api.move(...E); await doigt('bas', ...E); for (let i = 1; i <= 6; i++) await doigt('bouge', E[0] + (fin[0] - E[0]) * i / 6, E[1] + (fin[1] - E[1]) * i / 6);
      await voir('08-lame-panneau'); await doigt('haut', ...fin); await voir('09-lame-relachee');
    }
    return;
  }
  if (mode === 'captures166' || mode === 'captures186') {
    const parts = process.env.PARTS || 'abcdefgh', place = async (x, y) => { const p = await lire(`JSON.stringify(window.__v2.versEcran(${x} + 0.5, ${y} + 0.5))`); return [p.x, p.y]; };
    const milieu = sel => lire(`JSON.stringify((() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].find(q => q.getBoundingClientRect().width > 0 && getComputedStyle(q).visibility !== 'hidden'), r = e && e.getBoundingClientRect(); return r ? [r.left + r.width / 2, r.top + r.height / 2] : null; })())`);
    const presser = async sel => { const q = await milieu(sel); if (q === null) throw new Error(`rien à presser : ${sel}`); await toucher0(q); await api.sleep(900); };
    const sansBulle = async () => { for (let k = 0; k < 8; k++) { const q = await lire(CROIX_BULLE); if (q === null) return; await toucher0(q); await api.sleep(900); } };
    const erreurs = () => lire('JSON.stringify([...(window.__erreurs ?? []), ...(window.__errs ?? [])])');
    const au = async (graine, tic, [cx, cy], { crans = 1, ordres, azur, bulles = false } = {}) => {
      await poser(graine, tic, ordres, azur);
      await api.eval(`(() => { window.__erreurs = []; const n = t => window.__erreurs.push(String(t)); addEventListener('error', e => n(e.message)); addEventListener('unhandledrejection', e => n('rejet ' + e.reason)); for (const g of ['error', 'warn']) { const f = console[g]; console[g] = (...x) => { n(g + ' ' + x.map(String).join(' ')); f(...x); }; } return 1; })()`);
      for (let k = 0; k < crans; k++) await zoomer(taille[0] / 2, taille[1] / 2);
      await centrer(cx, cy); await api.sleep(1500); if (!bulles) await sansBulle();
    };
    // (la bulle et la ligne d'un refus vivent 3 s : cette scène se prend plus tôt)
    const voir = async (nom, apres = 4000) => {
      await api.sleep(apres); await photo(`${taille[0]}-${nom}`);
      const r = await lire(`JSON.stringify(${RELEVE})`), d = await lire('JSON.stringify((d => d === null ? [] : [...d.rectangles.map(q => ({ role: "carte : " + q.texte, x: q.x, y: q.y, l: q.l, h: q.h })), ...d.mots.map(m => ({ role: "carte : " + m.texte, x: m.x - m.l / 2, y: m.y - m.h / 2, l: m.l, h: m.h }))])(window.__v2.dessins()))');
      // (les boîtes que RELEVE ne connaît pas : la question, la bande de l'aperçu, les puces d'une feuille)
      const autres = await lire('JSON.stringify([...document.querySelectorAll(\'[data-role="question"], [data-role="fantome"], [data-role="puces"] button\')].map(e => [e, e.getBoundingClientRect()]).filter(([e, q]) => q.width > 0 && getComputedStyle(e).visibility !== "hidden").map(([e, q]) => ({ role: e.dataset.role ?? "puce " + e.textContent.trim(), x: q.x, y: q.y, l: q.width, h: q.height })))');
      // (un nom dont la structure est hors de la vue garde une boîte hors de l'écran : seul ce qui est dans la fenêtre se lit)
      const dansLaVue = q => q.x < taille[0] && q.y < taille[1] && q.x + q.l > 0 && q.y + q.h > 0, textes = [...r.places, ...autres, ...d].filter(dansLaVue);
      dire({ mode, nom, ecran: taille.join('x'), places: r.places.length, surLaCarte: d.length, couvre: chevauchements(textes), coupes: r.coupes, erreurs: await erreurs(), etat: await etat() });
    };
    const annuler = async () => { await echap(); if (await milieu('[data-role="annuler-ordre"]') !== null) await presser('[data-role="annuler-ordre"]'); };
    const azur = [72, 56], coeur = () => lire('JSON.stringify((() => { const v = window.__v2.vue(); return [v.coeurs[0], v.coeurs[1]]; })())');
    if (mode === 'captures186') {
      // les parties entières des joueurs neufs, Azur rejouant ses ordres (186 i) ; `t` : leurs ordres d'avant ce tic seulement
      const neuve = (joueur, graine, t) => { const d = JSON.parse(readFileSync(new URL(`../../tests/donnees/neuf-${joueur}-contact-${graine}.json`, import.meta.url), 'utf8')); return { ordres: d.ordres.filter(([q]) => q < t), azur: d.azur }; };
      const avancer = async s => { for (let k = 0; k < s; k++) await api.eval('Promise.resolve(window.__v2.avancer(1)).then(() => 1)'); }, dite = async motif => { for (let k = 0; k < 90 && !motif.test((await bande())?.texte ?? ''); k++) await api.sleep(500); return (await bande())?.texte ?? null; };
      if (/[ab]/.test(parts)) {
        await au(13, 2400, [44, 58], { crans: 0, ...neuve('d', 13, 2400) }); const loin = await lire('JSON.stringify(window.__v2.corpsProche(50, 56))');
        await presser('.hud [data-ordre="coeur"]'); await toucher0([loin.ex, loin.ey]); dire({ mode, nom: 'a', dit: await dite(/environ|arrivera|plus de/) }); await voir('a-prix-et-duree', 800);
        if (parts.includes('b')) { await presser('[data-nom="confirmer"]'); await avancer(3); await voir('b-coeur-ordonne', 1500); for (let k = 0; k < 2 && (await etat()).feuille !== 'coeur'; k++) await toucher0(await place(...await coeur())); await voir('b-feuille-coeur', 1500); await echap(); }   // (la loupe s'ouvre : le cœur, ou le flocon)
      }
      // (d) son Appel s'use contre un reste d'Azur ; (e) laissé là, il s'éteint, et le carnet le dit
      if (parts.includes('d')) { await au(22, 1800, [60, 54], neuve('e', 22, 1790)); await avancer(1); await voir('d-s-eteint-dans', 1500); }
      if (parts.includes('e')) { await au(22, 2070, [60, 54], neuve('e', 22, 1790)); const eteint = () => api.eval(`/éteint/.test(document.querySelector('[data-role="carnet-texte"]')?.textContent ?? '')`); for (let k = 0; k < 40 && !await eteint(); k++) await api.eval('Promise.resolve(window.__v2.avancer(0.2)).then(() => 1)'); await voir('e-s-est-eteint', 300); }
      // (f) la bulle d'une première rencontre, à la place des propositions au portrait
      if (parts.includes('f')) { await au(13, 940, [56, 56], { crans: 0, bulles: true, ...neuve('d', 13, 940) }); await avancer(2); await voir('f-premiere-rencontre', 1500); }
      return;
    }
    if (/[abdefg]/.test(parts)) await au(13, 1286, [68, 57]);
    if (parts.includes('a')) { await presser('.hud [data-ordre="tenir"]'); const q = await place(...azur); await toucher0(q); await voir('a-tenir-refuse-azur', 1200); await annuler(); }
    if (parts.includes('d')) {
      const de = await lire('JSON.stringify((p => [p.ex, p.ey])(window.__v2.corpsProche(61, 63, 5)))'); await sansBulle(); await tirer(de, await place(61, 63));
      for (let k = 0; k < 60 && !/Elle tient ici/.test((await bande())?.texte ?? ''); k++) await api.sleep(500);
      await voir('d-morsure-tient'); await echap();
    }
    if (parts.includes('e')) { await sansBulle(); await toucher0(await place(...await epaisseAzur())); await voir('e-feuille-azur'); await echap(); }
    if (parts.includes('f')) { const c = await coeur(); await centrer(...c); await sansBulle(); await toucher0(await place(...c)); await voir('f-feuille-coeur'); await echap(); await centrer(68, 57); }
    if (parts.includes('g')) { await presser('.hud [data-ordre="lame"]'); await voir('g-lame-armee'); await annuler(); }
    if (parts.includes('b')) {
      // autant d'Appels qu'il en faut : le premier sans jeton libre ouvre la question
      // (au portrait, la moitié basse de la carte est sous les boutons : ses cibles sont au-dessus)
      for (const [x, y] of portrait ? [[62, 47], [66, 45], [70, 43], [60, 52], [58, 44]] : [[50, 74], [56, 76], [62, 76], [44, 70], [38, 66], [70, 74]]) { if ((await etat()).question) break; await toucher0(await place(x, y)); await api.sleep(900); }
      await voir('b-question'); await echap();
    }
    if (parts.includes('c')) {
      await au(13, 5, [40, 50], { crans: 0 }); await presser('.hud [data-ordre="route"]'); for (const j of [[34, 40], [40, 56]]) { await toucher0(await place(...j)); await api.sleep(900); }
      await presser('.hud [data-ordre="route"]'); await api.eval('window.__v2.avancer(0.4)'); await voir('c-route-posee');
    }
    if (parts.includes('h')) {
      const j = JSON.parse(readFileSync(new URL('../../tests/donnees/s1-2f-coeur-merci-g10.json', import.meta.url), 'utf8')), tic = j.ticMerci - 4;
      // la partie se pose avant l'annonce, et l'horloge la passe : reprise après elle, la page n'a pas vu l'événement et n'ouvre pas le panneau
      await au(j.graine, tic, [60, 52], { ordres: j.journal.filter(e => e.tic < tic).map(e => [e.tic, e.commande]) }); await api.eval('window.__v2.avancer(1.4)'); await centrer(...await coeur()); await voir('h-coeur-a-merci');
    }
    return;
  }
  for (const s of scenes) {
    await poser(s.graine, s.tic); const m = await milieuAzur(), i = SCENES.indexOf(s);
    // la vue : le palier demandé, entre le corps du joueur le plus proche et le milieu d'Azur
    async function vue() { for (let k = 0; k < cran; k++) await zoomer(taille[0] / 2, taille[1] / 2); const p = await lire(`JSON.stringify(window.__v2.corpsProche(${m}))`); await centrer((m[0] * 2 + p.x) / 3, (m[1] * 2 + p.y) / 3); await api.sleep(5000); await api.eval(OU); }
    await vue(); await photo(`points-${i}-${taille[0]}`); const repere = await cam();
    // la partie reprise se regarde de la même place exactement : un cran de molette perdu en chargeant fausserait tous les points d'après
    async function reprendre() {
      for (let k = 0; k < 5; k++) {
        await recharger(); await vue(); const c = await cam();
        if (Math.hypot(c.cx - repere.cx, c.cy - repere.cy) * c.echelle < 0.5 && Math.abs(c.echelle - repere.echelle) < 1e-6) return;
        avance(`la vue a changé (${JSON.stringify(c)}) : reprise encore`);
      }
      throw new Error(`${s.nom} : la vue ne revient pas à sa place`);
    }
    const R = (await lire(PEAU(SEUIL_BLEU, 1))).R; await tenir(true);   // chaque lecture attendrait sinon l'image en cours
    const alea = tirage(163 + i), echelle = (await cam()).echelle, bleus = [], sols = [];
    const ou = (x, y) => lire(`JSON.stringify(window.__ou(${x}, ${y}))`);
    const aimant = portrait ? 14 : 3;   // l'aimant du doigt, celui de la souris (px)
    // N points à elle, et ceux que la décision donne à autre chose, tirés en chemin
    const aCote = {}; let aElle = 0;
    // (165-1) les glissers seuls : ce que la décision y met à part n'est pas joué ; `epingles` et `toi`, les points sous une de ses épingles et ceux où ton corps est plus près
    const seuls = mode === 'glissers', epingles = new Set(), toi = new Set(), clef = (x, y) => `${x} ${y}`; let sousElle = 0, toiPlusPres = 0, mordSous = 0, doutes = 0, tenus = 0, appelsBleu = 0;
    while (aElle < N) {
      const p = R[Math.floor(alea() * R.length)], q = await ou(p[0], p[1]); if (!q || q.etiquette) continue;
      const a = seuls ? avantGlisser(q, aimant) : avantElle(q, aimant); if (a) aCote[a] = (aCote[a] ?? 0) + 1; else aElle++;
      if (seuls && !a) { if (q.ep <= aimant) epingles.add(clef(p[0], p[1])); if (q.jo < q.az) toi.add(clef(p[0], p[1])); }
      if (!seuls || !a) bleus.push([p[0], p[1], p[2], a]);
    }
    while (!seuls && sols.length < N) { const x = Math.floor(alea() * taille[0]), y = Math.floor(alea() * taille[1]), q = await ou(x, y); if (q && !q.etiquette && q.az > 3 && q.jo > 1 && q.ep > 16 && await nu(x, y)) sols.push([x, y, +q.az.toFixed(2)]); }
    // le sol nu : une cellule libre de la boîte, hors de tout flocon révélé
    async function nu(x, y) { return api.eval(`(() => { const v = window.__v2, vue = v.vue(); let b = Infinity, m = -1;
      for (let i = 0; i < vue.N; i++) { const cx = i % vue.W, p = v.versEcran(cx + 0.5, (i - cx) / vue.W + 0.5), d = (p.x - ${x}) ** 2 + (p.y - ${y}) ** 2; if (d < b) { b = d; m = i; } }
      if (m < 0 || b > ${echelle * echelle} || vue.proprio[m] !== 0) return false; const mx = m % vue.W, my = (m - mx) / vue.W, G = vue.gisements;
      for (let r = 0; r * 8 < G.length; r++) if (G[r * 8 + 1] >= 0 && Math.hypot(G[r * 8 + 1] - mx, G[r * 8 + 2] - my) < 6) return false; return true; })()`); }
    const casier = () => ({ glisser: {}, ruban: {}, toucher: {} }), bilan = { bleu: casier(), sol: casier(), avantElle: casier() }, manques = [], compter = (o, k) => { o[k] = (o[k] ?? 0) + 1; };
    // le départ d'un glisser : une cellule du corps, à l'écran, sous aucun panneau, sans épingle
    const departs = await lire(`JSON.stringify((() => { const v = window.__v2, vue = v.vue(), l = []; for (let i = 0; i < vue.N; i++) if (vue.proprio[i] === 1) { const x = i % vue.W, p = v.versEcran(x + 0.5, (i - x) / vue.W + 0.5); const q = window.__ou(p.x, p.y); if (p.x > 60 && p.y > 60 && p.x < innerWidth - 60 && p.y < innerHeight - 60 && q && q.ep > 16) l.push([p.x, p.y]); } return l; })())`);
    if (!departs.length) throw new Error(`${s.nom} : aucun départ de glisser à l'écran`);
    async function jouer(genre, points) {
      // un Appel que la sonde vient de poser couvrirait les points voisins : ils attendent, et la partie n'est reprise que s'il ne reste qu'eux
      const file = [...points];
      while (file.length > 0) {
        let k = 0; while (k < file.length && ((await ou(file[k][0], file[k][1]))?.pose ?? 0) < 24) k++;   // (sous une ligne de l'écran que ces gestes ont fait paraître : il attend aussi)
        if (k === file.length) { avance(`la partie est reprise, reste ${file.length}`); await tenir(false); await reprendre(); await tenir(true); k = 0; }
        const [x, y, d, avant] = file.splice(k, 1)[0], b = bilan[avant ? 'avantElle' : genre];
        const de = departs.find(p => Math.hypot(p[0] - x, p[1] - y) > 40) ?? departs[0], g = await glisser(de, [x, y]), t = seuls ? { fait: 'azur', ou: null } : await toucher([x, y]);
        compter(b.glisser, g.fait); if (genre === 'bleu' && !avant && g.doute) doutes++; if (genre === 'bleu' && !avant) { if (glisserTient(g)) tenus++; if (g.fait === 'appel' || g.fait === 'appel demandé') appelsBleu++; } compter(b.ruban, g.ruban ?? 'rien'); compter(b.toucher, t.fait);
        if (epingles.has(clef(x, y))) { sousElle++; if (g.fait === 'morsure') mordSous++; } if (toi.has(clef(x, y))) toiPlusPres++;
        if (genre === 'bleu' ? g.fait !== 'morsure' || t.fait !== 'azur' : g.fait === 'morsure' || t.fait === 'azur') manques.push([avant ?? genre, x, y, d, g.fait, t.fait, g.ou ?? t.ou]);
      }
    }
    avance(`${s.nom} : ${bleus.length + sols.length} points tirés`); await jouer('bleu', bleus); avance('peau jouée'); await jouer('sol', sols); await tenir(false);
    if (seuls) { dire({ mode, scene: s.nom, ecran: taille.join('x'), echelle: +echelle.toFixed(2), points: N, aCote, tenus, appelsBleu, morsures: bilan.bleu.glisser.morsure ?? 0, doutes, sousElle, mordSous, toiPlusPres, glisser: bilan.bleu.glisser, ruban: bilan.bleu.ruban, manques: manques.map(m => [m[1], m[2], m[3], m[4], m[6]]).slice(0, 40) }); continue; }
    dire({ mode, scene: s.nom, ecran: taille.join('x'), echelle: +echelle.toFixed(2), points: N, aCote, tenus, appelsBleu, morsures: bilan.bleu.glisser.morsure ?? 0, doutes, feuilles: bilan.bleu.toucher.azur ?? 0, morsuresSol: bilan.sol.glisser.morsure ?? 0, feuillesSol: bilan.sol.toucher.azur ?? 0, bilan, manques: manques.slice(0, 40) });
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) { console.error('viser-163 : se lance par tools/conteneur.mjs (voir l\'en-tête)'); process.exit(2); }
