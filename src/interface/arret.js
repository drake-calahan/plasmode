// PLASMODE v2 — ce qui arrête un Appel (décision 183 du J3, cahier § 0.65) : un bras qui n'avance plus dit pourquoi. Lu dans la seule trame, sans rien demander à
// la logique : les épingles (champ 9), leur compteur sans progrès et leurs cellules tenues (champ 50), les cœurs (champ 11) qui disent quel corps est relié, les
// pointes qui butent sur une plaie et le sol qu'elle ferme (champ 53, PL_PLAIE et, décision 211-5, PL_SOL_EN_PLAIE) et quand elle se ferme (champ 28), et à qui est chaque cellule (champ 20). La distance est celle de la règle (les murs se contournent : route.js), qui compte le progrès du bras.
// Une cause à la fois, la première vraie dans l'ordre d'ARRETS : bras coupé, plaie, rivale, mur, usure, une autre épingle d'abord, sucre. Au contact, deux causes se relaient d'un tic à
// l'autre (la tête meurt, repousse, est barrée) : le premier mot ne s'écrit que s'il est vrai à ce tic et le plus fréquent des huit dernières secondes, et de même
// entre deux causes qui ont le même remède. (Décision 187 a, § 0.69) Dès que la cause vraie demande autre chose au joueur, elle n'attend plus qu'une demi-seconde.
// (Décision 190 a et b, § 0.72) Un bras qui pousse lentement n'est pas arrêté : le sucre, dit quand rien d'autre n'arrête le bras, attend dix secondes, et non cinq ;
// si une de ses pointes est servie (OR_SERVIE), une cellule vient, et il en attend dix-huit. Une épingle que rien ne sert, ou qui l'est moins que celle qui porte
// « d'abord », ne manque pas de sucre : elle passe après, et le dit. (Décision 208, lot T2b-4) De même quand aucune ne le porte et qu'une autre reçoit dix fois plus (décision 278 b : la logique le juge, champ 50, attendDe ; ce module le répète, et se tait au tic même où la marque s'en va) :
// ses pointes sont mieux placées (`place`). Dans le monde, 9 de ces bras sur 10 ont du sucre à leur pointe : « il attend du sucre » y était faux (tools/sondes/causes-208.mjs).
// (Décision 208, lot T2b-4) `causes` : ce qui retient chaque bras à cet instant, avant que ces délais courent : la souris, le doigt et la feuille répondent tout de suite, la carte attend.
// Un bras arrivé par une part qui vit d'un second cœur (`seule`) ne tient pas son flocon : il ne manque de rien, et ne finit jamais.
// (Décision 233 a, lot T2b-13) « Lui barre le passage » est au bras qui n'a eu aucun pas libre de tout le dernier pouls. Celui qui en a eu un, et dont Azur a tué une cellule au bout, s'use : elle
// naît sur la case libre, tout pas suivant est alors à Azur, elle meurt, il recommence ; les deux causes se relayaient, et la plus fréquente n'était pas la vraie (tools/sondes/bras-233.mjs).
// Entre les deux, un pas libre il y a moins d'un pouls et aucune mort (`tot`) : la souris dit déjà « lui barre le passage », la carte attend un pouls sans pas libre, et garde le mot qu'elle avait.
// (Décision 237 a, lot T2b-15) Le signe tôt, la phrase forte tard : passé un pouls sans avancer, un bras à qui le sucre manque est `lent` (sur sa ligne de `causes`), et le reste tant qu'il gagne moins de
// trois cellules par pouls. « Peu de sucre arrive » est vrai d'un bras qui en gagne une ; « il attend du sucre », non, et garde ses délais. Sur 40 parties, 171 silences sur 186 venaient d'eux.
// (Décision 241 a, lot T2b-15) `mot`, sur la même ligne : ce que la carte écrit à son épingle (etat-bras.js), et `motif`, de quoi le dire en entier ; une piste à part de `dits`, dont les délais ne changent pas.
// Mesure contre le monde : tools/sondes/arret-183.mjs, arret-187.mjs et sucre-190.mjs ; la plaie, plaie-211.mjs ; un bras lent, bras-233.mjs.
import { finPlaie } from './plaies.js';
import {
  EP_NUMERO, EP_X, EP_Y, EP_LARGEUR, EP_LIGNES, OR_ORDRE, OR_DABORD, OR_SERVIE, OR_TENUES, OR_SANS_PROGRES, OR_SEUIL, OR_LARGEUR, attendDe, MC_LARGEUR, CI_PREMIERE, CI_LIGNES, SO_LIGNES, PL_PLAIE, PL_SOL_EN_PLAIE, TYPES_EPINGLE, VIDE, JOUEUR, PROPRIO_MUR,
} from './lecteur-trame.js';
import { corpsMarque, corpsQuiTient, distancesVers, casesVers, INATTEIGNABLE } from './route.js';
import { estReste } from './vue-ecran.js';
import { etatNeuf, etatVrai, suivreEtat, oublier, RIEN } from './etat-bras.js';

/** Les sept causes, dans l'ordre où l'écran les cherche. */
export const ARRETS = Object.freeze(['coupe', 'plaie', 'rivale', 'mur', 'usure', 'dabord', 'sucre']);
/**
 * (Décision 190 d) Celles qu'une Poussée n'ouvre pas à coup sûr : aucune bulle ne l'y propose. L'usure et le sucre n'en sont pas, elle y avance ; (décision 182 a, lot T2b-1a) ni une
 * autre épingle d'abord : elle fait son chemin sans passer après personne. Elle contourne souvent une plaie, une rivale ou un mur : son aperçu le dit, par la règle.
 */
export const POUSSEE_VAINE = Object.freeze(['coupe', 'plaie', 'rivale', 'mur']);
/**
 * Tics : cinq secondes sans progrès avant un mot, dix avant « il attend du sucre » (décision 190 a ; forme d'avant : cinq, et 41 % de ces mots étaient suivis d'une avance
 * dans les deux secondes), dix-huit, trois pouls, tant qu'une de ses pointes est servie (190-1 : dix secondes seules, 20,1 % sur les graines 11 à 30, et une attente plus
 * longue n'y suffit pas, un bras repart sans mémoire du temps passé) ; un mot tient un pouls au moins ; les causes se comptent sur huit secondes ; une cellule morte au
 * contact, sur dix.
 */
export const ARRET_DEBUT = 50, ARRET_SUCRE = 100, ARRET_SERVIE = 180, ARRET_TENUE = 60, ARRET_COMPTE = 80, ARRET_USURE = 100;
/** (Décision 233 a) Tics : un pouls. Un pas libre pour ce bras depuis moins que cela, et une de ses cellules morte au contact depuis moins que cela : il s'use, même quand sa voie vient de se fermer. */
export const ARRET_PAS = 60;
/** (Décision 237 a) Un bras lent ne l'est plus quand il gagne autant de cellules en un pouls : plus près de son épingle, ou sur son flocon. */
export const LENT_CELLULES = 3;
/**
 * (T2b-4, 208 b 3) Tics : un bras coupé de ton cœur le dit après deux secondes, qu'il pousse encore ce qui lui reste ou non : ce n'est pas un arrêt, c'est un fait. Forme d'avant : cinq
 * secondes sans progrès, et un tiers du temps rien ne le disait. À une seconde, le mot survit trop souvent à un bras aussitôt recousu (187-1 : 4 % au lieu de 2,9 sur deux parties).
 */
export const ARRET_COUPE = 20;
/**
 * (Décision 187 a) Tics : un mot cède à une cause d'un autre remède vraie depuis une demi-seconde sans interruption, s'il est écrit depuis deux secondes, le temps d'être
 * lu. La décision écrivait une seconde entière : 2,82 % des tics disaient alors un autre remède sur les graines 101 à 110 (1,87 % sur 111 à 120), pour 2 % au plus ; à
 * une demi-seconde, 2,04 % (1,20 %). docs/v2/s1/lot-s1-2g.md, § 3.
 */
export const ARRET_SURE = 5, ARRET_LU = 20;
/** (Décision 278 e) Tics sans progrès : à la moitié de ses trente secondes, un bras dont rien n'est encore dit dit sa cause sans attendre qu'elle soit la plus fréquente. */
export const ARRET_PRESSE = 150;
// (187 a) ce que le joueur peut faire contre chaque cause : une rivale se mord ou se contourne, qu'elle barre le bras ou qu'elle l'use
const REMEDES = Object.freeze({ coupe: 'recoudre', plaie: 'attendre', rivale: 'mordre', mur: 'contourner', usure: 'mordre', dabord: 'servir', sucre: 'nourrir' });
// (208) derrière une épingle mieux placée, comme sans sucre, c'est « garde moins d'Appels à la fois »
const remede = (cause, place) => (cause === null ? null : cause === 'dabord' && place ? REMEDES.sucre : REMEDES[cause]);
// cinquièmes de cellule : une cellule morte à deux pas de la tête, ou plus près de l'Appel qu'elle, était au bout du bras
const PRES_TETE = 10;
// et un pas droit
const PAS_DROIT = 5;
const PRENDRE = 1, EXPLORER = 2, VX = [1, -1, 0, 0, 1, -1, 1, -1], VY = [0, 0, 1, -1, 1, 1, -1, -1];
const rivale = o => o > JOUEUR && o <= SO_LIGNES;

// une ligne par épingle : sa cible, les distances à elle, le record de sa tête et de ses cellules tenues (`t0` : le tic du dernier), ses causes, un rang d'ARRETS
// plus un par trame (`quoi`, 0 sans cause) et leur tic (`quand`), en rond ; `libre`, le dernier tic où un pas lui était libre, et `ferme`, celui où sa voie s'est fermée sans qu'il ait avancé depuis (233 a), `tot`, le dernier où la carte attendait ; (241 a) `pas`, le dernier où il pouvait pousser, plaie comprise, et `libres`, combien de tics il l'a pu depuis qu'il n'avance plus ; `arrete`, un pouls sans avancer ; la cause vraie à la dernière trame, et depuis quel tic elle l'est sans interruption ; (245 d) `apres` et `qui`, les numéros des épingles que nomment `dit` et `fond`
const ligne = () => ({ numero: VIDE, x: -1, y: -1, dist: null, cases: null, compte: false, libre: -Infinity, ferme: -1, tot: -Infinity, record: Infinity, tenues: -1, t0: 0, gains: new Int32Array(LENT_CELLULES), g: 0, quoi: new Uint8Array(ARRET_COMPTE), quand: new Int32Array(ARRET_COMPTE), n: 0, coupee: -1, vraie: null, depuis: 0, dit: { numero: VIDE, cause: null, t0: 0, fin: 0, org: 0, rang: 0, reste: false, place: false, rompu: false, route: false, neuf: false }, pas: -Infinity, vu: 0, libres: 0, arrete: false, etat: etatNeuf(), apres: -1, qui: -1, fond: { numero: VIDE, cause: null, fin: 0, org: 0, rang: 0, reste: false, place: false, route: false, lent: false, depuis: 0, mot: null, motif: { cause: null, fin: 0, org: 0, rang: 0, reste: false, place: false, route: false, appel: false } } });
/**
 * Le suivi d'une partie : `suivre(vue)` à chaque trame, dans l'ordre ; `dits`, ce qui se dit à ce tic (la même liste d'un appel à l'autre), un objet par Appel arrêté : `{ numero, cause, t0 (le tic où ce mot a commencé), fin (celui où la plaie se ferme), org (la rivale en cause, 0 sinon), rang (l'épingle qui passe d'abord, par le numéro des feuilles), reste (surtout ses cellules
 * grises, décision 184 c), place (celle qui passe d'abord ne porte pas « d'abord », 208), rompu (228 a : à ce tic même, son bras est coupé, sans discussion ; la cause, elle, reste dite un moment après qu'il s'est recousu), route, neuf (il commence à ce tic) }`. `causes` : la même chose sans délai, pour chaque Appel que quelque chose retient (208 ; `seule` en plus) ; `lent` (237 a) : un pouls sans avancer, faute de sucre, et moins de trois cellules par pouls depuis ; `depuis` : le tic de sa dernière avance ; `mot` et `motif` (241 a) : l'état que la carte écrit, null sans mot, et sa cause en entier. `derniereDite(numero)` : la dernière cause dite de cette épingle, même éteinte (décision 186 e).
 */
export function creerArrets() {
  const L = Array.from({ length: EP_LIGNES }, ligne), dits = [], causes = [], S = { cause: null, tete: Infinity, bute: false, fin: 0, org: 0, rang: 0, reste: false, place: false, tot: false, ferme: false, use: 0, useReste: false }, compte = new Int32Array(ARRETS.length + 1), voisines = new Int32Array(SO_LIGNES + 1);
  const dites = new Map();   // (décision 186 e) par numéro d'épingle : la dernière cause écrite sur elle, gardée quand elle n'est plus là ; null, aucune ne l'a été
  let avant = new Uint8Array(0), mort = new Int32Array(0), tueuse = new Uint8Array(0), grises = new Int8Array(0), dernier = -2;

  // les cellules du joueur mortes à ce tic au contact d'une rivale : quand, contre qui, et combien de cellules grises de plus que de vives autour d'elles
  function relever(vue) {
    const { N, W, proprio: P, tic } = vue, suite = avant.length === N && tic > dernier;
    if (!suite) { dites.clear(); avant = new Uint8Array(N); mort = new Int32Array(N).fill(-ARRET_USURE); tueuse = new Uint8Array(N); grises = new Int8Array(N); }
    else for (let i = 0; i < N; i++) {
      if (avant[i] !== JOUEUR || P[i] === JOUEUR) continue;
      let org = 0, n = 0;
      for (let v = 0; v < 8; v++) { const j = i + VY[v] * W + VX[v]; if (!rivale(avant[j])) continue; org = avant[j]; if (P[j] === org) n += estReste(vue, j) ? 1 : -1; }
      if (org !== 0) { mort[i] = tic; tueuse[i] = org; grises[i] = n; }
    }
    avant.set(P); dernier = tic;
  }
  // dans S : ce qui arrête à cet instant le bras de la ligne l ; null s'il est arrivé, ou sans corps relié. `bute`, `fin` : une plaie ferme sa tête, et le tic où elle s'ouvre : celle qu'une de ses
  // pointes vise (la plus longue) ; ou, sans pointe (décision 211-5), celle qui ferme toutes les cellules libres où il pousserait (la première à se fermer) ; `apres` : le numéro de l'épingle qui passe d'abord, devant celle-ci, 0 sinon
  function juger(vue, l, relie, apres) {
    const { N, W, proprio: P, tic } = vue, D = l.dist;
    S.cause = null; S.bute = false; S.fin = 0; S.org = 0; S.rang = apres; S.reste = false; S.tot = false; S.ferme = false; S.use = 0; S.useReste = false;
    let tete = Infinity, detache = Infinity;
    for (let i = 0; i < N; i++) if (P[i] === JOUEUR) { if (relie[i] === 0) { if (D[i] < detache) detache = D[i]; } else if (D[i] < tete) tete = D[i]; }
    S.tete = tete;
    if (tete === 0 || tete === Infinity) return;
    const coupe = detache < tete;
    if (coupe && l.dit.cause !== 'plaie') { S.cause = 'coupe'; return; }   // (187 a) sous une plaie déjà dite, son temps se relit encore
    if (!coupe && tete >= INATTEIGNABLE) { S.cause = 'mur'; S.ferme = true; return; }
    // une pointe de sa tête bute sur une plaie : rien n'y pousse, même quand une cellule voisine est libre. Sinon, les cellules plus proches de l'Appel que sa tête :
    // à une rivale, ou libres ; en diagonale, un coin tenu ferme le pas (croissance.js, demander)
    let libres = 0, barrees = 0, plaies = 0, ouvre = 0;
    voisines.fill(0);
    for (let i = 0; i < N; i++) {
      if (P[i] !== JOUEUR || D[i] !== tete || relie[i] === 0) continue;
      const x = i % W, y = (i - x) / W;
      if ((vue.porteeLame[i] & PL_PLAIE) !== 0) { S.bute = true; S.fin = Math.max(S.fin, finPlaie(vue, x, y)); }
      for (let v = 0; v < 8; v++) {
        const j = i + VY[v] * W + VX[v];
        if (!(D[j] < tete)) continue;
        const a = P[y * W + x + VX[v]], b = P[(y + VY[v]) * W + x], coin = v < 4 ? 0 : rivale(a) ? a : rivale(b) ? b : 0;
        if (rivale(P[j]) || coin !== 0) { barrees++; voisines[rivale(P[j]) ? P[j] : coin]++; } else if (P[j] !== 0 || (v >= 4 && (a === PROPRIO_MUR || b === PROPRIO_MUR))) continue;
        else if ((vue.porteeLame[j] & PL_SOL_EN_PLAIE) !== 0) { const f = finPlaie(vue, x + VX[v], y + VY[v]); plaies++; if (f > 0 && (ouvre === 0 || f < ouvre)) ouvre = f; }
        else libres++;
      }
    }
    if (!S.bute && plaies > 0 && libres === 0) { S.bute = true; S.fin = ouvre; }
    if (coupe) { S.cause = 'coupe'; return; }
    const ferme = libres === 0 && barrees > 0; S.ferme = ferme || S.bute;
    // (décision 203 d) un reste reprend vie avec un second cœur, ou recousu : ce qui touche maintenant la place des mortes compte d'abord, puis ce qui les touchait
    let n = 0, ici = 0, vues = 0, org = 0;
    for (let i = 0; i < N; i++) if (tic - mort[i] < (S.ferme ? ARRET_PAS : ARRET_USURE) && D[i] <= tete + PRES_TETE) {
      n += grises[i]; org = tueuse[i]; if (tic - mort[i] < ARRET_PAS) S.use = org;   // (241 a) dans le dernier pouls, pas libre ou non
      for (let v = 0; v < 8; v++) { const j = i + VY[v] * W + VX[v]; if (P[j] === org) { vues++; ici += estReste(vue, j) ? 1 : -1; } }
    }
    const surtout = (vues > 0 ? ici : n) > 0; S.useReste = S.use !== 0 && surtout;
    if (S.bute) { S.cause = 'plaie'; return; }
    if (libres > 0) l.libre = tic; if (!ferme || tic - l.libre < ARRET_PAS) S.org = org;
    if (ferme && S.org === 0) { S.cause = 'rivale'; S.tot = tic - l.libre < ARRET_PAS; for (let o = 1; o < voisines.length; o++) if (voisines[o] > voisines[S.org]) S.org = o; return; }
    S.cause = S.org !== 0 ? 'usure' : apres !== 0 ? 'dabord' : 'sucre'; S.reste = surtout;
  }
  // (228 a) le bras de la ligne l est-il coupé sans discussion : la cellule à toi la plus proche de son épingle l'est aussi en cases, et rien ne la relie. La règle compte une diagonale
  // 7/5 : elle trouvait une miette à 22 cases plus proche qu'un corps à 21 (vivres, graine 4), et le mot y mentait
  function brasRompu(vue, l, relie) {
    const { N, W, proprio: P } = vue; let detache = Infinity, tete = Infinity;
    if (!l.compte) { l.compte = true; if (l.cases === null || l.cases.length !== N) l.cases = new Int32Array(N); casesVers(vue, l.y * W + l.x, l.cases); }
    const D = l.cases; for (let i = 0; i < N; i++) if (P[i] === JOUEUR && D[i] >= 0) { if (relie[i] === 0) { if (D[i] < detache) detache = D[i]; } else if (D[i] < tete) tete = D[i]; }
    return detache < tete;
  }
  // le progrès de la ligne l, celui de la règle (intention.js, progresser) sans ses attentes sous une Poussée ou derrière une épingle « d'abord » : un record de la
  // tête, ou une cellule tenue de plus. Une épingle vue pour la première fois (une partie reprise) garde le compte de la règle. Puis la cause de ce tic
  function noter(l, tic, tenues, sans) {
    const neuve = l.record === Infinity;
    if (S.tete < l.record || tenues > l.tenues) {
      if (!neuve) for (let n = Math.min(LENT_CELLULES, Math.ceil(Math.max(0, l.record - S.tete) / PAS_DROIT) + Math.max(0, tenues - l.tenues)); n > 0; n--) l.gains[l.g++ % LENT_CELLULES] = tic;   // (237 a)
      l.ferme = -1; if (S.tete < l.record) l.record = S.tete; if (tenues > l.tenues) l.tenues = tenues; l.t0 = neuve ? tic - Math.max(0, sans) : tic; l.libres = tic - l.t0; l.pas = neuve ? -Infinity : tic;   // (241 a) il vient de pousser : il avait un pas
    }
    if (S.cause !== 'coupe') l.coupee = -1; else if (l.coupee < 0) l.coupee = tic;
    const k = l.n++ % ARRET_COMPTE;
    l.quoi[k] = S.cause === null ? 0 : ARRETS.indexOf(S.cause) + 1; l.quand[k] = tic;
  }
  // (208) ce qui retient le bras de la ligne l à cet instant ; au contact, où deux causes se relaient d'un tic à l'autre, la plus fréquente ; entre le sucre et son tour, non : les
  // pointes servies se comptent déjà sur un pouls
  const duSucre = c => c === 'sucre' || c === 'dabord';
  function penser(vue, l, apres) {
    const p = l.fond, tic = vue.tic; retenir(vue, p, l, apres);
    // (237 a) lent : le sucre lui manque, et un pouls a passé sans une cellule ; il l'est encore tant que sa troisième dernière a plus d'un pouls. Arrivé, il ne pousse plus vers rien
    l.arrete = S.tete !== 0 && (tic - l.t0 >= ARRET_PAS || (l.arrete && (l.g < LENT_CELLULES || tic - l.gains[l.g % LENT_CELLULES] >= ARRET_PAS)));
    p.lent = duSucre(p.cause) && l.arrete; p.depuis = l.t0;
  }
  // (241 a) l'état que la carte écrit de la ligne l, et son motif, tenu à jour tant qu'il est vrai. `S.cause` est celle de ce tic ; `numero` : celui de l'épingle qui passe d'abord, −1 sans elle
  function ecrire(vue, l, numero) {
    const tic = vue.tic, p = l.fond, m = p.motif, rien = S.cause === null || S.cause === 'coupe' || S.cause === 'seule' || S.tete === 0;
    if (!S.ferme && !(S.cause === null)) { l.libres += Math.min(ARRET_PAS, Math.max(0, tic - l.vu)); l.pas = tic; } l.vu = tic;
    p.mot = suivreEtat(l.etat, tic, rien ? RIEN : etatVrai(S.use !== 0, S.ferme, tic - l.pas, l.libres, S.rang !== 0), l.arrete, numero, n => rangDe(vue, n) !== 0);
    if (p.mot === null) return; m.route = p.route; m.place = S.place;
    if (p.mot === 'usure') { if (S.use !== 0) { m.org = S.use; m.reste = S.useReste; } m.cause = 'usure'; }
    else if (p.mot === 'bloque') { if (S.ferme) { m.cause = S.bute ? 'plaie' : S.cause === 'mur' ? 'mur' : 'rivale'; m.fin = S.fin; m.org = S.org; m.reste = false; } }
    else if (p.mot === 'dabord') { m.cause = 'dabord'; m.rang = rangDe(vue, l.etat.apres); const o = vue.ordres[(m.rang - 1) * OR_LARGEUR + OR_ORDRE]; m.appel = o === PRENDRE || o === EXPLORER; } else m.cause = 'sucre';
  }
  const rangDe = (vue, numero) => { for (let r = 0; r < EP_LIGNES; r++) if (numero >= 0 && vue.epingles[r * EP_LARGEUR + EP_NUMERO] === numero) return r + 1; return 0; };
  function retenir(vue, p, l, apres) {
    const tic = vue.tic; if (p.cause === 'dabord') { p.rang = apres >= 0 ? rangDe(vue, l.qui) : 0; if (p.rang === 0) p.cause = null; }   // (245 d) gardée un moment sous une cause plus rare, elle se nomme par son numéro du moment
    if (S.cause !== p.cause && S.cause !== null && p.cause !== null && S.tete !== 0 && !(duSucre(S.cause) && duSucre(p.cause)) && !frequente(l, tic, S.cause)) return;
    p.cause = S.cause; p.fin = S.fin; p.org = S.org; p.rang = S.rang; p.reste = S.reste; p.place = S.place; l.qui = apres;
  }
  // aucune cause de la ligne l n'est plus fréquente que celle-ci. (225 f) Pour un premier mot, le sucre et le tour d'une autre se comptent ensemble : le même manque, et celle qui mange
  // change d'un tic à l'autre ; comptées à part, elles repoussaient le mot jusqu'à quatre secondes de plus
  function frequente(l, tic, cause, neuf = false) {
    compte.fill(0);
    for (let k = Math.min(l.n, ARRET_COMPTE) - 1; k >= 0; k--) if (l.quand[k] > tic - ARRET_COMPTE) compte[l.quoi[k]]++;
    if (neuf && duSucre(cause)) { const a = ARRETS.indexOf('sucre') + 1, b = ARRETS.indexOf('dabord') + 1; compte[a] = compte[b] = compte[a] + compte[b]; }
    const n = compte[ARRETS.indexOf(cause) + 1];
    for (let c = 1; c < compte.length; c++) if (compte[c] > n) return false;
    return true;
  }
  // ce qui se dit de la ligne l. Un mot d'un autre remède que la cause vraie lui cède dès qu'elle est sûre et qu'il a été lu (187 a), et s'efface de même quand
  // plus rien n'arrête le bras ; un mot du même remède tient un pouls, puis cède à la plus fréquente. Une plaie qui se ferme avant un pouls n'en commence pas un
  // `servie` : les pointes qu'elle a servies depuis un pouls ; −1 là où la règle ne les compte pas. Écrit, « sucre » reste tant que le bras n'avance pas
  // (245 d) `apres` : le numéro de l'épingle qui passe d'abord, −1 sans elle. Son nom suit le rang de l'épingle nommée ; levée ou arrivée, plus rien ne la nomme
  function dire(vue, l, sans, servie, apres) {
    const d = l.dit, tic = vue.tic; d.neuf = false;
    if (d.cause === 'dabord') { if (apres >= 0) { l.apres = apres; d.place = S.place; } d.rang = apres >= 0 ? rangDe(vue, l.apres) : 0; if (d.rang === 0) d.cause = null; }
    // (278 d) arrivé par une part qui vit seule : dit au tic même, et tant que c'est vrai
    if (S.cause === 'seule' || d.cause === 'seule') { if (S.cause !== d.cause) { d.cause = S.cause === 'seule' ? 'seule' : null; d.fin = 0; d.org = 0; d.rang = 0; d.reste = false; d.place = false; d.t0 = tic; d.neuf = d.cause !== null; } if (d.cause !== null) return; }
    // (233 a) sa voie vient de se fermer : la souris le dit, la carte attend un pouls sans pas libre ; dix secondes au plus, si la voie s'ouvre et se ferme sans qu'il avance ; restée ouverte un pouls entier, elle en commence une autre
    if (!S.tot) { if (S.cause === 'rivale') l.ferme = -1; } else { if (l.ferme < 0 || tic - l.tot > ARRET_PAS) l.ferme = tic; l.tot = tic; if (sans < ARRET_PRESSE && tic - l.ferme < ARRET_SUCRE && (d.cause === null || d.cause === 'rivale' || d.cause === 'usure' || duSucre(d.cause))) { if (l.vraie !== 'rivale') { l.vraie = 'rivale'; l.depuis = tic; } return; } }
    const arrete = S.cause === 'sucre' || (S.cause === 'dabord' && S.place) ? tic - l.t0 >= (servie > 0 && d.cause !== 'sucre' ? ARRET_SERVIE : ARRET_SUCRE) : sans >= ARRET_DEBUT || tic - l.t0 >= ARRET_DEBUT;
    let cause = arrete || (S.cause === 'coupe' && tic - l.coupee >= ARRET_COUPE) ? S.cause : null;
    if (cause !== l.vraie) { l.vraie = cause; l.depuis = tic; }
    if (d.cause === null && S.cause !== null && sans >= ARRET_PRESSE) { d.cause = S.cause; d.fin = S.fin; d.org = S.org; d.rang = S.rang; d.reste = S.reste; d.place = S.place; d.t0 = tic; d.neuf = true; l.apres = apres; return; }
    if (d.cause === 'plaie' && S.bute) d.fin = S.fin;   // relu à chaque tic : une plaie neuve a pu s'ouvrir sur l'ancienne
    if (d.cause === 'usure' && S.cause === 'usure' && S.org === d.org) d.reste = S.reste;   // (203 d) de même : le reste a repris vie, ou l'inverse
    // (233 a) « lui barre le passage » n'est plus vrai d'un bras qui a un pas libre : il cède à « s'use » comme à un autre remède
    if (d.cause !== null && (remede(cause, S.place) !== remede(d.cause, d.place) || (d.cause === 'rivale' && cause === 'usure'))) {
      if (tic - d.t0 < ARRET_LU || (tic - l.depuis < ARRET_SURE && !(d.cause === 'plaie' && d.fin <= tic))) return;   // une plaie fermée ne se dit plus
    } else if ((d.cause !== null && tic - d.t0 < ARRET_TENUE) || (cause !== null && cause !== 'coupe' && !frequente(l, tic, cause, d.cause === null))) return;
    if (cause === 'plaie' && d.cause !== 'plaie' && S.fin > 0 && S.fin - tic < ARRET_TENUE) cause = null;
    if (cause === d.cause && S.org === d.org && S.reste === d.reste) return;
    d.cause = cause; d.fin = S.fin; d.org = S.org; d.rang = S.rang; d.reste = S.reste; d.place = S.place; d.t0 = tic; d.neuf = cause !== null; l.apres = apres;
  }

  function suivre(vue) {
    if (vue.tic === dernier && avant.length === vue.N) return;
    relever(vue);
    const E = vue.epingles, O = vue.ordres;
    // (190 b) le numéro, celui des feuilles, de l'épingle qui porte « d'abord », et ce qu'elle reçoit. La décision écrivait « que rien ne sert » : derrière elle, une épingle
    // reçoit encore 1 à 15 pointes par pouls contre 80 à 200, et l'écran disait toujours « il attend du sucre »
    let relie = null, tient = null, premiere = 0, part = 0;
    for (let r = 0; O !== undefined && r < EP_LIGNES; r++) if (E[r * EP_LARGEUR + EP_NUMERO] !== VIDE) { const n = O[r * OR_LARGEUR + OR_SERVIE]; if (O[r * OR_LARGEUR + OR_DABORD] === 1) { premiere = r + 1; part = n; } }
    dits.length = 0; causes.length = 0;
    for (const l of L) { let vit = false; for (let r = 0; r < EP_LIGNES && !vit; r++) vit = E[r * EP_LARGEUR + EP_NUMERO] === l.numero; if (!vit) { l.numero = VIDE; l.dit.cause = null; l.fond.cause = null; oublier(l.etat); } }
    for (let r = 0; O !== undefined && r < EP_LIGNES; r++) {
      const e = r * EP_LARGEUR, b = r * OR_LARGEUR, numero = E[e + EP_NUMERO], o = O[b + OR_ORDRE], x = E[e + EP_X], y = E[e + EP_Y];
      if (numero === VIDE || (o !== PRENDRE && o !== EXPLORER && o !== TYPES_EPINGLE.route)) continue;
      const l = L.find(q => q.numero === numero) ?? L.find(q => q.numero === VIDE);
      if (l.numero !== numero || l.x !== x || l.y !== y || l.dist.length !== vue.N) {   // un Appel neuf, ou le jalon suivant d'une Route
        l.numero = numero; l.x = x; l.y = y; l.libre = -Infinity; l.ferme = -1; l.record = Infinity; l.tenues = -1; l.g = 0; l.n = 0; l.coupee = -1; l.dit.cause = null; l.dit.numero = numero; l.dit.route = o === TYPES_EPINGLE.route; l.fond.cause = null; l.fond.lent = false; l.arrete = false; l.pas = -Infinity; l.vu = vue.tic; l.fond.mot = null; oublier(l.etat); l.fond.numero = numero; l.fond.route = l.dit.route;
        if (l.dist === null || l.dist.length !== vue.N) l.dist = new Int32Array(vue.N);
        distancesVers(vue, y * vue.W + x, l.dist); l.compte = false;
        if (!dites.has(numero)) dites.set(numero, { cause: null, org: 0, rang: 0, reste: false, route: l.dit.route });
      }
      const servie = O[b + OR_SERVIE], qui = attendDe(O[b + OR_DABORD]), apres = qui !== 0 && (premiere === 0 || servie === 0 || (servie > 0 && servie < part)) ? rangDe(vue, qui) : 0;
      S.place = premiere === 0; const devant = apres === 0 ? -1 : E[(apres - 1) * EP_LARGEUR + EP_NUMERO];
      juger(vue, l, relie ??= corpsMarque(vue), apres); l.dit.rompu = S.cause === 'coupe' && brasRompu(vue, l, relie); 
      // arrivé, sans toutes ses cellules : une part qui vit d'un second cœur n'en tient aucune ; une autre attend du sucre, ou son tour, quand rien ne la sert
      if (o === PRENDRE && S.tete === 0) {
        if ((tient ??= corpsQuiTient(vue))[y * vue.W + x] === 0) S.cause = 'seule'; else if (servie === 0 && O[b + OR_TENUES] < O[b + OR_SEUIL]) { S.cause = apres !== 0 ? 'dabord' : 'sucre'; S.rang = apres; }
      }
      // (278 e) après ce qui retient un Appel arrivé : l'arrêt dit le sait aussi. Forme d'avant : dit avant lui, il se taisait jusqu'à la fin
      noter(l, vue.tic, O[b + OR_TENUES], O[b + OR_SANS_PROGRES]); dire(vue, l, O[b + OR_SANS_PROGRES], servie, devant);
      penser(vue, l, devant); ecrire(vue, l, devant);
      if (l.dit.cause !== null) dits.push(l.dit);
      if (l.fond.cause !== null) causes.push(l.fond);
      if (l.dit.neuf) { const d = dites.get(numero); d.cause = l.dit.cause; d.org = l.dit.org; d.rang = l.dit.rang; d.reste = l.dit.reste; }
    }
  }
  return { suivre, dits, causes, derniereDite: numero => dites.get(numero) ?? null };
}
