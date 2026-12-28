// PLASMODE v2 — la merci et Traiter : Dévorer, Épargner (cahier du jalon 2, § 3.10.6 ; lot 0a, tâche 7 ; J2-10 a à d).
//
// Merci (evaluerMercis, appelée par l'étape des contacts au tic ≡ 1, sur l'état figé de la phase 1, avant les transferts) :
// pour chaque cœur c (rang h) d'un organisme q et chaque attaquante o d'une autre souche, si une voisine j de la cellule de
// c (8 voisines, pas ouvert, cellule de q) a N_j(o) = Σ_{i de o} f_ij − F_j > R_j (forces et tenue du pas : contact.js),
// ou si la cellule de c elle-même l'a (décision 210-2 du J3 : la même comparaison, sur sa cellule), compte += 1 ; un pas sans pression en retire un (décision 210-1 ; forme d'avant : la
// ligne se libérait, compte 0), et la ligne se libère à 0. À 6 pas gagnés, le cœur est à merci de o pendant 180
// tics : la ligne porte fin = tic + 180, coeurAMerci { coeur, org : q, attaquant : o } est publié. Le contact continue
// pendant la merci. La merci d'une rivale sur un cœur du joueur ne dure que tant qu'elle le presse (décision 159 c du J3) : au
// premier pas sans pression, elle tombe (merciLeve), et avec elle le sort que cette rivale avait annoncé (son télégraphe) : la
// parade d'un Dévorer annoncé est de le dégager. Celle du joueur sur une rivale, et celle entre rivales, courent 180 tics. Les lignes sont l'état déclaré monde.etatJ2.mercis (4 lignes { org, coeur, fin, attaquant, compte,
// siege, redescend } ; org 0 : libre ; fin −1 : ligne de comptage ; siege : les pas du compte que le siège a donnés seul ; redescend : 1 si le dernier pas n'a rien compté) ; sans ligne libre, le comptage d'une paire nouvelle attend (Choix).
// Un cœur provisoire (celui d'un bout délié, coeur.js) ne compte ni sous la pression ni sous le siège tant que l'organisme a un vrai cœur
// (décision 175 du J3) : Dévorer prend tout l'organisme, un bout perdu ne le livre pas.
// Le siège (décision 86 a) : la brèche de l'objectif coupée (etatJ2.brecheC = 1), un pas sans pression compte aussi
// quand o est le joueur, q la souche visée par l'objectif (2 par défaut) et q assiégée (aucune de ses cellules sur une
// cellule de gisement dont une réserve n'est pas vide : assiegee). Ses pas sont « de suite » (86 a) : au premier pas sans lui ni pression, ceux qu'il a donnés seul tombent tous
// (décision 210 : 210-1 ne vaut que pour la pression), et le compte de la pression, s'il y en a un, perd le sien.
// Le siège sans brèche (sprint S1, docs/v2/s1/SPEC.md § 2.9) : dans un lieu dont l'objectif donne `siege` « sansBreche »,
// la brèche n'est plus une condition (siegeOuvert) ; « breche », ou sans donnée, la phrase d'avant vaut.
// La merci tient parole (décision 260 d, lot T2b-23) : un cœur de rivale que la pression du joueur tuerait à ce pas se rend au lieu de mourir, à sa merci tout de suite, quel que soit le compte
// (seRend) ; et tant qu'il est à sa merci, sa cellule ne perd rien au contact (garder), dès le pas qui l'y met. Seulement là où le joueur pourrait choisir (choixOuvert), pour un cœur qui compte.
// Et rien d'autre ne le tue jusqu'à la fin de la merci (décision 274 ; tenu) : ni l'usure, ni la faim, ni le Phage (coeur.js, refugierCoeurs), ni une troisième rivale (evaluerMercis,
// traiter), ni la fonte d'un cœur provisoire (coeur.js, coeursProvisoires). La coupe, le scalpel et la lampe ne prennent jamais un cœur. Forme d'avant : un cœur affamé mourait trois secondes après s'être rendu.
// Fin (finirMercis, étape 3 du tic, effets datés du lieu) : une merci dont la fin est venue (tic ≥ fin) est levée sans
// traitement (merciLeve { coeur, org, attaquant }, ligne libérée, compte 0) ; une ligne dont le cœur est mort (rang −1 :
// tuerCoeur, coeur.js, tient le rang des lignes quand un cœur quitte coeurs[]) ou dont l'organisme n'a plus de cellule
// est libérée, avec merciLeve si la merci était active (Choix).
// traiter { org : o, cible : q, acte } (étape 2 ; notion, organismes et acte validés par commandes.js) : un cœur vivant de q
// à merci de o (sinon 14, « pas à merci ») ; l'acte ouvert dans le lieu (monde.etatJ2.lieu.actes ; une liste vide ouvre
// les deux actes là où la notion traiter est ouverte, Choix ; sinon 1, « notion fermée ») ; Épargner une souche déjà
// épargnée dans le lieu : 15. Une commande refusée laisse l'état intact.
// - Dévorer : chaque cellule vivante de q, tous corps compris, verse sa matière (tissu, stock mobile, réserve, chantier, par
//   nutriment) au sol de sa case, en lysat de richesse 2 (la richesse d'extraction de la case portée à 2 au moins), compté
//   aux Pertes (L7) de q ; les cœurs meurent avec leur cellule, sans refuge, et leurs trésors tombent au sol de leur
//   cellule (tuerCoeur, crochet auDeces) ; devore { org : q, par : o } ; organismeMort suit à la seconde (bilan.js). Les
//   lignes de merci où q paraît sont libérées. Un Dévorer du joueur compte un dévoré à porter (observateur.devoresAPorter :
//   Vigilance +4 à la prochaine fin de ronde observée, § 3.10.6).
// - Épargner : Humeur de q = max(H + 3 ; +3) (cause epargner) ; les épingles de Morsure de o sur q sont levées, leurs jetons
//   verrouillés 60 tics (leverEpingle) ; q.epargnee = true ; epargne { org : q, par : o } ; la merci de q par o est traitée
//   (ligne libérée, sans merciLeve).
// Un Dévorer ou un Épargner du joueur (o = 1) lève le drapeau d'acte du tic (monde.travail.acteJoueur) : regles.js fait
// alors évaluer les marques à l'étape 15 de ce tic (faits 5 et 17, evolution/marques.js) et le rabat.

import { publier, retirer, ouverte } from './monde.js';
import { changerHumeur } from './humeur.js';
import { leverEpingle, TYPE_MORSURE } from './intention.js';
import { retirerFaims, ouvrirCompte, noterPas } from './coups.js';
import { refuser, notionOuverte } from './commandes.js';
import { GENRES_INTENTION } from './trame-format.js';

/** Les constantes de la merci (§ 3.10.6) : pas de contact de suite pour la merci, durée de la merci (tics), richesse du lysat. */
export const MERCI = Object.freeze({ pas: 6, duree: 180, richesseLysat: 2, epargner: 3 });

/** Le drapeau d'acte du joueur (Uint8Array(1)), posé avant la chauffe par installerRegles. */
export function installerTraiter(monde) { monde.travail.acteJoueur = new Uint8Array(1); }

/**
 * (Décision 175 du J3) Le cœur de rang `h` compte-t-il ? Vivant, et pas le cœur provisoire d'un bout délié tant que l'organisme en a un vrai. Lu par la
 * merci et le siège, et par tout ce qui regarde ce que mange un organisme : la trame (champ 51) et la conduite d'une rivale (rivale.js).
 */
export function coeurCompte(coeurs, h) {
  if (coeurs[h].cellule < 0) return false;
  if (coeurs[h].provisoire !== 1) return true;
  for (let g = 0; g < coeurs.length; g++) if (coeurs[g].provisoire !== 1 && coeurs[g].cellule >= 0) return false;
  return true;
}
// la ligne de merci (q, h, o), ou -1
function ligne(M, q, h, o) {
  for (let a = 0; a < M.length; a++) { const l = M[a]; if (l.org === q && l.coeur === h && l.attaquant === o) return a; }
  return -1;
}
function liberer(l) { l.org = 0; l.coeur = -1; l.fin = -1; l.attaquant = 0; l.compte = 0; l.siege = 0; l.redescend = 0; }
// (décision 210-1) un pas sans pression, ligne de comptage de rang a : le compte perd un pas, et avec lui ceux que le siège a donnés seul (« de suite », 86 a) ; à 0, ou si le cœur ne compte
// plus (décision 175), la ligne se libère
function redescendre(monde, a, compte) {
  const l = monde.etatJ2.mercis[a], n = l.siege + 1;
  if (!compte || l.compte <= n) { liberer(l); return; }
  l.compte -= n; l.siege = 0; l.redescend = 1; retirerFaims(monde, a, n);
}
// (décision 159 c) le cœur du joueur est dégagé : la merci de la rivale tombe, et le sort qu'elle avait annoncé à cet organisme
function degager(monde, l, rivale) {
  const t = rivale.etatJ2.telegraphes;
  for (let a = 0; a < t.length; a++) {
    const s = t[a];
    if (s.genre !== GENRES_INTENTION.sort || s.cible !== l.org) continue;
    s.genre = 0; s.x = -1; s.y = -1; s.cible = -1; s.tEffet = -1; s.x1 = -1; s.y1 = -1; s.acte = 0;
  }
  publier(monde, 'merciLeve', { coeur: l.coeur, org: l.org, attaquant: l.attaquant });
  liberer(l);
}
// la souche que vise l'objectif rivale du lieu (2 par défaut, comme objectifs.js)
export const soucheVisee = monde => (monde.etat.lieu && monde.etat.lieu.objectif && monde.etat.lieu.objectif.souche) ?? 2;
/** Le siège compte-t-il les pas ? La brèche de l'objectif coupée, ou un objectif en siège « sansBreche » (S1, § 2.9). */
export function siegeOuvert(monde) { return monde.etatJ2.brecheC === 1 || (monde.etat.lieu !== null && monde.etat.lieu !== undefined && siegeSansBreche(monde.etat.lieu.objectif)); }
/** L'objectif est-il en siège « sansBreche » ? (donnée `siege` de l'objectif rivale ; absente : « breche ») */
export function siegeSansBreche(objectif) { return objectif !== null && objectif !== undefined && objectif.siege === 'sansBreche'; }
/**
 * (Décision 162 e) Ce qui reste à manger au cœur posé sur `coeur` : dans sortie[0], la réserve sous le corps qui le porte (les
 * cellules que lit assiegee), arrondie au-dessus — 0 : il est assiégé ; dans sortie[1], un bit par gisement qui la porte.
 */
export function vivresDuCoeur(monde, org, coeur, sortie) {
  const Lq = org.liste, R = monde.reserve, gis = monde.gisement, corps = monde.corps, lab = corps[coeur];
  let s = 0, bits = 0;
  for (let a = 0; a < org.n; a++) {
    const i = Lq[a], g = gis[i];
    if (g === 0 || (lab !== 0 && corps[i] !== 0 && corps[i] !== lab)) continue;
    let r = 0;
    for (let k = 0; k < R.length; k++) r += R[k][i];
    if (r > 0) { s += r; bits |= 1 << (g - 1); }
  }
  sortie[0] = Math.ceil(s); sortie[1] = bits;
}
/**
 * Décision 86 (a, b), comptée au cœur depuis la décision 162 (d) : le cœur posé sur la cellule `coeur` de `org` est-il
 * assiégé — aucune cellule du corps qui le porte (l'étiquette de composerCorps ; une cellule pas encore étiquetée compte)
 * sur une cellule de gisement dont une réserve n'est pas vide ? Ce que mange un lambeau délié ne le nourrit pas. Sans
 * `coeur`, l'organisme est assiégé dès qu'un de ses cœurs vivants l'est ; sans cœur vivant, toutes ses cellules comptent.
 * Le compte au cœur dépend de la donnée `conduite: 1` du lieu (second amendement) ; sans elle, la forme de la décision 86 :
 * toutes les cellules de `org` comptent, `coeur` n'est pas lu (les parties jouées sur des données d'avant restent les mêmes).
 * Avec `revele` (le tableau des cellules révélées à un observateur), seules ses cellules révélées sont lues ; une cellule
 * cachée compte pour non nourrie (l'estimateur de l'expert ne lit rien de caché).
 */
export function assiegee(monde, org, revele = null, coeur = -1) {
  const Lq = org.liste, R = monde.reserve, gis = monde.gisement, corps = monde.corps, auCoeur = monde.etatJ2.lieu.conduite === 1;
  if (auCoeur && coeur < 0) {
    const cs = org.etat.coeurs; let vivants = 0;
    for (let h = 0; h < cs.length; h++) if (coeurCompte(cs, h)) { vivants++; if (assiegee(monde, org, revele, cs[h].cellule)) return true; }
    if (vivants > 0) return false;
  }
  const lab = auCoeur && coeur >= 0 ? corps[coeur] : 0;
  for (let a = 0; a < org.n; a++) {
    const i = Lq[a];
    if (revele !== null && revele[i] !== 1) continue;
    if (gis[i] === 0 || (lab !== 0 && corps[i] !== 0 && corps[i] !== lab)) continue;
    for (let k = 0; k < R.length; k++) if (R[k][i] > 0) return false;
  }
  return true;
}

/** (Décision 260 d) Le joueur pourrait-il traiter `org` s'il l'avait à sa merci ? La notion ouverte, et un acte encore permis. */
function choixOuvert(monde, org) { return notionOuverte(monde, 'traiter') && (acteOuvert(monde, 'devorer') || (acteOuvert(monde, 'epargner') && org.etatJ2.epargnee !== true)); }
/** (Décision 260 d) La perte de ce pas (T.cDm, contact.js) tuerait-elle le cœur `c` de la rivale `q`, que le joueur `o` presse et pourrait traiter ? */
function seRend(monde, o, q, c) {
  const dm = monde.travail.cDm[c]; return o.joueur && !q.joueur && dm > 0 && monde.m[c] - dm <= q.P.mMort && choixOuvert(monde, q);
}
/** (Décision 274) Le cœur de rang `h` de `org` est-il à la merci du joueur, qui peut encore choisir ? Rien d'autre que ce choix ne le tue. */
export function tenu(monde, org, h) {
  const M = monde.etatJ2.mercis; let t = false;
  for (let a = 0; a < M.length; a++) t = t || (M[a].org === org.id && M[a].coeur === h && M[a].fin >= 0 && monde.organismes[M[a].attaquant]?.joueur === true);
  return t && choixOuvert(monde, org);
}
/** (Décision 260 d) Le cœur `c`, de rang `h` de `org`, attend le choix du joueur : qui que ce soit qui le presse, sa cellule ne perd rien à ce pas, et l'écran (champ 21) n'annonce pas sa mort. */
function garder(monde, org, h, c) {
  const T = monde.travail; if (T.cDm[c] > 0 && tenu(monde, org, h)) { T.cDm[c] = 0; monde.contactN[c] = 255; }
}

/**
 * La merci, au pas de contact (tic ≡ 1), sur l'état figé de la phase 1 : T.cF (F_i), T.cK (k_i), T.soucheDe, la tenue
 * T.contactTenue (R_j) ; `sansK` : 1 si f_ij = F_i (repli de la décision 43), 0 si f_ij = F_i/k_i. Voir l'en-tête.
 */
export function evaluerMercis(monde, sansK) {
  const T = monde.travail, O = monde.organismes, nO = O.length, M = monde.etatJ2.mercis, tic = monde.tic;
  const { proprio, voisin, mur, pasX, pasY } = monde, cF = T.cF, cK = T.cK, soucheDe = T.soucheDe, R = T.contactTenue;
  for (let q = 1; q < nO; q++) {
    const coeurs = O[q].etat.coeurs, sq = soucheDe[q];
    for (let h = 0; h < coeurs.length; h++) {
      const c = coeurs[h].cellule, compte = coeurCompte(coeurs, h);   // (qui ne compte pas : jamais pressé, sa ligne de compte se libère)
      if (c < 0 || proprio[c] !== q) continue;
      for (let o = 1; o < nO; o++) {
        if (o === q || soucheDe[o] === sq) continue;
        // (lot R7 : la paire du joueur et d'une rivale sous Pacte est sautée, contact.js ; remplie par remplirSouches)
        if (T.unPacte === 1 && ((o === 1 && T.pacteDe[q] === 1) || (q === 1 && T.pacteDe[o] === 1))) continue;
        // une voisine j de c (cellule de q, pas ouvert) où la pression nette de o dépasse la tenue
        let presse = 0;
        for (let d = 0; d < 8 && presse === 0 && compte; d++) {
          const j = c + voisin[d];
          if (proprio[j] !== q || !ouverte(monde, c, d)) continue;
          let s = 0;
          for (let e = 0; e < 8; e++) {
            const i = j + voisin[e];
            if (proprio[i] !== o || (mur[j + pasX[e]] | mur[j + pasY[e]]) !== 0 || !(cF[i] > 0)) continue;
            s += sansK === 1 ? cF[i] : cF[i] / cK[i];
          }
          if (s - cF[j] > R[j]) presse = 1;
        }
        // (décision 210-2) le cœur lui-même, comme si la voisine pressée était lui
        if (presse === 0 && compte) {
          let s = 0;
          for (let e = 0; e < 8; e++) {
            const i = c + voisin[e];
            if (proprio[i] !== o || (mur[c + pasX[e]] | mur[c + pasY[e]]) !== 0 || !(cF[i] > 0)) continue;
            s += sansK === 1 ? cF[i] : cF[i] / cK[i];
          }
          if (s - cF[c] > R[c]) presse = 1;
        }
        // décision 86 (a) : le siège — ouvert (la brèche coupée, ou « sansBreche »), le pas compte pour le joueur si la
        // souche visée est assiégée
        const rendu = presse === 1 && seRend(monde, O[o], O[q], c) ? MERCI.pas : 0;   // (260 d)
        const siege = presse === 0 && compte && siegeOuvert(monde) && O[o].joueur && O[q].etatJ2.souche === soucheVisee(monde) && assiegee(monde, O[q], null, c) ? 1 : 0;
        presse |= siege;
        const a = ligne(M, q, h, o);
        // à merci : le contact continue, la merci court jusqu'à sa fin ; celle d'une rivale sur le joueur tombe sans pression
        if (a >= 0 && M[a].fin >= 0) { if (presse === 0 && O[q].joueur && !O[o].joueur) degager(monde, M[a], O[o]); continue; }
        if (presse === 0) { if (a >= 0) redescendre(monde, a, compte); continue; }
        let l = null, r = a;
        if (a >= 0) l = M[a];
        else {
          for (let b = 0; b < M.length; b++) if (M[b].org === 0) { l = M[b]; l.org = q; l.coeur = h; l.attaquant = o; l.fin = -1; l.compte = 0; l.siege = 0; r = b; ouvrirCompte(monde, b); break; }
          if (l === null) continue;
        }
        const reel = l.compte + 1; l.compte = reel > rendu ? reel : rendu; l.siege += siege; l.redescend = 0; noterPas(monde, r, reel, siege === 0);
        if (l.compte >= MERCI.pas) { l.fin = tic + MERCI.duree; publier(monde, 'coeurAMerci', { coeur: h, org: q, attaquant: o }); }
      }
      garder(monde, O[q], h, c);   // (274 : après toutes les attaquantes, dès le pas qui l'y met ; une troisième rivale compte aussi, même quand un Pacte saute le joueur)
    }
  }
}

/** Étape 3 du tic : la fin des mercis (voir l'en-tête). */
export function finirMercis(monde) {
  const M = monde.etatJ2.mercis, O = monde.organismes, tic = monde.tic;
  for (let a = 0; a < M.length; a++) {
    const l = M[a]; if (l.org === 0) continue;
    const org = O[l.org], mort = l.coeur < 0 || org === undefined || org.n === 0 || l.coeur >= org.etat.coeurs.length;
    const echue = l.fin >= 0 && tic >= l.fin;
    if (!mort && !echue) continue;
    if (l.fin >= 0) publier(monde, 'merciLeve', { coeur: l.coeur, org: l.org, attaquant: l.attaquant });
    liberer(l);
  }
}

/** Le cœur (vivant) de q est-il à merci de o ? */
export function aMerci(monde, q, o) {
  const M = monde.etatJ2.mercis, org = monde.organismes[q];
  for (let a = 0; a < M.length; a++) {
    const l = M[a];
    if (l.org === q && l.attaquant === o && l.fin >= 0 && l.fin >= monde.tic && l.coeur >= 0 && l.coeur < org.etat.coeurs.length) return true;
  }
  return false;
}

/** (Décision 262) Une merci du joueur sur un cœur de l'organisme `q`, ouverte au tic `t` au plus tard, attend-elle encore un choix qu'il pourrait faire ? (regle.js : à 0:00, elle retient la fin du lieu) */
export function choixAttendu(monde, q, t) {
  const M = monde.etatJ2.mercis, org = monde.organismes[q];
  for (let a = 0; a < M.length; a++) {
    const l = M[a];
    if (l.org === q && monde.organismes[l.attaquant].joueur && l.fin >= 0 && l.fin <= t + MERCI.duree && l.coeur >= 0 && l.coeur < org.etat.coeurs.length) return choixOuvert(monde, org);
  }
  return false;
}

/** L'acte (« devorer », « epargner ») est-il ouvert dans le lieu (monde.etatJ2.lieu.actes ; une liste vide : les deux) ? */
export function acteOuvert(monde, acte) {
  const A = monde.etatJ2.lieu.actes;
  if (!Array.isArray(A) || A.length === 0) return true;
  for (let a = 0; a < A.length; a++) if (A[a] === acte) return true;
  return false;
}

/** Étape 2 : `{ type : 'traiter', org, cible, acte }`, notion traiter ouverte, organisme et cible valides (commandes.js). */
export function traiter(monde, commande) {
  const o = commande.org, q = commande.cible, acte = commande.acte, cible = monde.organismes[q];
  if (!aMerci(monde, q, o)) { refuser(monde, commande, o, 'pas à merci'); return; }
  if (!acteOuvert(monde, acte)) { refuser(monde, commande, o, 'notion fermée'); return; }
  if (acte === 'epargner' && cible.etatJ2.epargnee === true) { refuser(monde, commande, o, 'déjà épargnée'); return; }
  // (274) une troisième rivale ne dévore pas celle qui attend ton choix
  if (acte === 'devorer' && !monde.organismes[o].joueur && choixAttendu(monde, q, monde.tic)) { refuser(monde, commande, o, 'pas à merci'); return; }
  if (acte === 'devorer') devorer(monde, o, cible); else epargner(monde, o, cible);
  if (o === 1) monde.travail.acteJoueur[0] = 1;
}

/** Dévorer : q en lysat (voir l'en-tête). */
function devorer(monde, o, org) {
  const q = org.id, P = org.P, K = monde.K, liste = org.liste, cumul = org.etat.cumul, r2 = MERCI.richesseLysat;
  // à rebours : une cellule retirée est remplacée à sa place par la dernière de la liste, déjà vue
  for (let a = org.n - 1; a >= 0; a--) {
    const i = liste[a], mi = monde.m[i], vi = monde.vol[i], delie = monde.tDelie[i] >= 0;
    for (let k = 0; k < K; k++) {
      const v = P.composition[k] * mi + monde.mtEcart[k][i] + (P.capacite[k] * mi + P.capaciteVeine[k] * vi) * monde.facteurC[i] * monde.phi[k][i] + monde.provision[k][i] + monde.chantier[k][i];
      monde.reserve[k][i] += v;
      if (monde.richesse[k][i] < r2) monde.richesse[k][i] = r2;
      cumul.detritus[k] += v; cumul.pertesDelie[k] += delie ? v : 0;
    }
    retirer(monde, i);   // (crochet auDeces : un cœur sur i est tué, son trésor au sol de i)
    monde.mucus[i] = 1; org.etat.mortes++;
  }
  const M = monde.etatJ2.mercis;
  for (let a = 0; a < M.length; a++) if (M[a].org === q || M[a].attaquant === q) liberer(M[a]);
  if (o === 1) monde.etatJ2.observateur.devoresAPorter++;
  publier(monde, 'devore', { org: q, par: o });
}

/** Épargner (voir l'en-tête). */
function epargner(monde, o, org) {
  const q = org.id, H = org.humeur[0], cible = H + MERCI.epargner > MERCI.epargner ? H + MERCI.epargner : MERCI.epargner;
  changerHumeur(monde, q, cible - H, 'epargner');
  const att = monde.organismes[o], I = att.etat.intentions;
  for (let a = 0; a < I.length;) {
    if (I[a].type === TYPE_MORSURE && I[a].cible === q) leverEpingle(monde, att, I[a].n);
    else a++;
  }
  org.etatJ2.epargnee = true;
  const M = monde.etatJ2.mercis;
  for (let a = 0; a < M.length; a++) if (M[a].org === q && M[a].attaquant === o) liberer(M[a]);
  publier(monde, 'epargne', { org: q, par: o });
}

/** Étape 15 : si le joueur a dévoré ou épargné à ce tic, `evaluer` (evaluerMarques) hors d'une fin de pouls, puis rabat le drapeau. */
export function marquesDeLActe(monde, evaluer) {
  const d = monde.travail.acteJoueur;
  if (d[0] === 1 && monde.tic % 60 !== 59) evaluer(monde);
  d[0] = 0;
}
