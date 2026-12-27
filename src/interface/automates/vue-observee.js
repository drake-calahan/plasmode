// PLASMODE v2 — la vue observée (cahier du jalon 2, § 2.2, J2-36 ; décision 90 d) : l'automate à l'écran du J2 joue la
// politique du Scripté de chaque lieu, réécrite sur ce qu'observer() rend. Plutôt que de recopier chaque Scripté, la vue
// observée refait, depuis la seule sortie d'observer(vue, { j2: true }), une vue de la forme que lit un Scripté (les
// colonnes de trame-format.js, par lecteur-trame.js) : chaque valeur y vient d'un champ d'observer(), rien de la trame
// elle-même. Ce qu'observer() ne montre pas reste vide, et l'étape du Scripté qui le lirait ne joue pas (la table de J2-52,
// docs/v2/j2/lot-i7.md) :
// - les structures du joueur que l'écran du J2 ne nomme pas (la Veine en déclin, rang 12 : ni puce ni cible) ;
// - le tic d'annonce d'une menace (AN_T_ANNONCE) : l'écran montre l'annonce et son effet, pas l'instant où elle est
//   venue ; l'identité d'une annonce est donc son tic d'effet (une menace par tic d'effet) ;
// - les cellules d'une annonce : celles qu'observer() rend (indices valides seulement, dans l'ordre).
// Les champs refaits : tic, W, H, N, proprio, territoire, gisements, taches, epingles, jetons, coeurs, delieN, structures,
// structuresAutres, mercisCicatrices, annonces, pioche (ceux que les Scriptés lisent, J2-52). Lot L2, tâche 4 (la politique
// écran du Dédale, cahier du J3, partie 4 § 8.1) : le Scripté du Dédale lit aussi le trésor et le plafond de S du premier
// cœur (champ 11, CO_TRESOR et CO_PLAFOND : la jauge, `coeur` d'observer) et, au tableau de bord (champ 29), le cran, la
// Curiosité et φC de la Garde (TB_CRAN, TB_CURIOSITE, TB_PHI_COEUR : les réglages des aperçus, `apercus.reglages`) ; la
// vue observée les refait de ces sorties (le reste du tableau de bord reste à 0). Forme d'avant : ni tableauBord, ni
// trésor, ni plafond (0).
// Lot L3, tâche 4 (la politique écran de Carmin, cahier du J3, partie 4 § 8.1) : le Scripté de Carmin lit aussi le cran
// de la Retenue de chaque colonie (champ 38, RE_CRAN), les sites et organes (champ 41 : piste, place, vocation, état,
// cartes ; `acte2.sites` d'observer, le glyphe du site) et les épingles des rivales (champ 24 : organisme, genre, place,
// tic d'effet ; `rivales[].epingles`, dont l'épingle du raid). La vue observée les refait :
// - champ 41 : les lignes d'`acte2.sites` à leur rang ; les autres lignes vides (piste −1, le reste 0), comme la trame ;
// - champ 24 : les épingles des rivales, organisme par organisme, dans l'ordre d'observer ; un Appel y a le genre 0
//   (observer ne dit que « appel », sans son genre), les autres genres le leur ;
// - champ 38 : le cran que l'écran montre — celui de la feuille du gisement quand elle est ouverte (`acte2.feuille`), sinon
//   le dernier cran vu ou posé (`noterRetenue`, la politique écran note les crans qu'elle décide : la feuille montre ce
//   cran après le geste) ; −1 (inconnu) avant. **Choix** du lot (au directeur) : la feuille du gisement n'est ouverte qu'au
//   geste ; un geste manqué laisse un cran noté que l'écran ne montre pas. Les autres colonnes du champ 38 restent à −1.
// Lot S1-1f (décision 154 a et c) : les Scriptés du Détour et de Premier contact lisent où le corps va sans Appel (champ 49, BP_SEUL) ;
// la vue le refait de `pousse` d'observer (la ligne d'état le dit). Les autres colonnes du champ 49 restent à 0.
// Lot S1-1e : le trait de service de chaque épingle (champ 50 : OR_ORDRE, OR_DABORD, OR_SERVIE 1, 0 ou −1, et « s'use dans N »,
// OR_SANS_PROGRES et OR_RESTE), refait d'`epingles[].service` d'observer ; ses autres colonnes restent à 0.
// Décision 162 : la pénombre (champ 6, `revele`, de `carte.revele` ; tout est vu dans une sortie d'avant) et le champ 51 (le cœur d'Azur, ce
// qu'il lui reste à manger, sa faim), refait de `coeurAzur` d'observer ; −1 partout sans lui.
// Décision 172 (c) : où la Lame porte (champ 53, `porteeLame`, de `carte.porteeLame` ; 0 partout dans une sortie d'avant), que refusCoupe lit.
// Lot T2b-10, I7 : les seconds cœurs des rivales (champ 58, SC_*), qui arrêtent la Lame, refaits de `coeursSeconds` d'observer ; refusCoupe les lit. Les parts
// qui attendent le leur n'y sont pas ; 0 partout dans une sortie d'avant.
// Forme d'avant : ni retenue, ni sitesOrgane, ni intentionsAutres (le Scripté de Carmin ne pouvait pas lire la vue).
import {
  VIDE, GI_NUMERO, GI_X, GI_Y, GI_RESTE, GI_RESTE_INITIAL, GI_DEBIT, GI_TENU_RAYON, GI_LARGEUR, GI_LIGNES, TA_NUMERO, TA_CX, TA_CY,
  TA_RAYON, TA_CLASSE, TA_LARGEUR, TA_LIGNES, EP_NUMERO, EP_X, EP_Y, EP_TYPE, EP_T0, EP_LARGEUR, EP_LIGNES, JE_LIBRES, JE_PREMIER,
  JE_FIN, JE_X, JE_Y, JE_TYPE, JE_LARGEUR, JE_LIGNES, CO_X, CO_Y, CO_REPU, CO_FAIM, CO_CIBLE_X, CO_CIBLE_Y, CO_LARGEUR, CO_LIGNES, ST_NUMERO, ST_TYPE, ST_X,
  ST_Y, ST_ETAT, ST_LARGEUR, ST_LIGNES, SA_ORG, SA_NUMERO, SA_TYPE, SA_X, SA_Y, SA_ETAT, SA_NX, SA_NY, SA_CELLULES, SA_LARGEUR,
  SA_LIGNES, ME_ORG, ME_COEUR, ME_FIN, ME_ATTAQUANT, ME_LIGNES, CI_X, CI_Y, CI_RAYON, CI_FIN, CI_PREMIERE, CI_LIGNES, MC_LARGEUR,
  AN_GENRE, AN_T_ANNONCE, AN_T_EFFET, AN_FIN, AN_CIBLE, AN_CX, AN_CY, AN_N, AN_C0, AN_ETAT, AN_LARGEUR, AN_LIGNES, PI_ETAT,
  PI_NOMBRE, PI_LARGEUR, RE_CRAN, RE_LARGEUR, RE_LIGNES, SG_PISTE, SG_TYPE, SG_X, SG_Y, SG_MATURITE, SG_VOCATION, SG_ETAT, SG_CONSTRUIT,
  SG_CARTES, SG_SCORES, SG_VERROU, SG_DRAPEAUX, SG_FERME, SG_SOIN, SG_TROISIEME, SG_LARGEUR, SG_LIGNES, IA_ORG, IA_GENRE, IA_X, IA_Y,
  IA_CIBLE, IA_T_EFFET, IA_LARGEUR, IA_LIGNES, GENRES_INTENTION, CO_TRESOR, CO_PLAFOND, TB_CRAN, TB_CURIOSITE, TB_PHI_COEUR, TB_LARGEUR, BP_SEUL, BP_LARGEUR, VI_X, VI_Y, VI_RESTE, VI_FLOCONS, VI_FAIM, VI_COEUR, VI_LARGEUR, OR_ORDRE, OR_DABORD, OR_SERVIE, OR_SANS_PROGRES, OR_RESTE, OR_LARGEUR, OR_LIGNES, TYPES_STRUCTURE, TYPES_EPINGLE, TYPE_MORSURE, GENRES_ANNONCE, CLASSES_STRUCTURE, CLASSES_TACHE, coderTenu,
  coderStructure, coderEtat, SC_ORG, SC_ETAT, SC_X, SC_Y, SC_LARGEUR, SC_LIGNES, ETATS_SECOND,
} from '../lecteur-trame.js';
import { SANS_PROGRES } from '../ressenti.js';

// (S1-1f) la colonne BP_SEUL du mot d'observer().pousse
const POUSSE = Object.freeze({ partout: 1, odeur: 2, flocon: 3 });
const remplir = (t, v) => { t.fill(v); return t; };
// le rang de la classe `nom` du type t (CLASSES_STRUCTURE), 0 sans nom
const rangClasse = (t, nom) => Math.max(0, (CLASSES_STRUCTURE[t] ?? []).indexOf(nom));

/**
 * Une vue observée, refaite à chaque `lire(o)` dans les mêmes tableaux (aucune allocation après la première lecture d'une
 * maille). `o` : la sortie d'observer(vue, { j2: true }) ; ses tableaux de la carte peuvent être des tableaux typés ou des
 * tableaux simples (la sortie relue en JSON, au banc).
 * (Lot L3, tâche 4) `noterRetenue(gisement, cran)` : le cran de la Retenue posé sur le gisement (numéro du lieu), que la
 * vue montre au champ 38 tant qu'aucune feuille ne dit autre chose.
 * @returns {{ lire: (o: object) => object, noterRetenue: (gisement: number, cran: number) => void }}
 */
export function creerVueObservee() {
  let v = null;
  const crans = new Map();   // (lot L3, tâche 4) le cran de la Retenue vu ou posé, par numéro de gisement
  function allouer(W, H) {
    const N = W * H;
    v = {
      tic: 0, W, H, N, proprio: new Uint8Array(N), territoire: new Uint8Array(N), delieN: 0, delieX: 0.5,
      gisements: new Float64Array(GI_LIGNES * GI_LARGEUR), taches: new Int32Array(TA_LIGNES * TA_LARGEUR),
      epingles: new Int32Array(EP_LIGNES * EP_LARGEUR), jetons: new Int32Array(JE_PREMIER + JE_LIGNES * JE_LARGEUR),
      coeurs: new Float64Array(CO_LIGNES * CO_LARGEUR), structures: new Int32Array(ST_LIGNES * ST_LARGEUR),
      structuresAutres: new Int32Array(SA_LIGNES * SA_LARGEUR), mercisCicatrices: new Int32Array((ME_LIGNES + CI_LIGNES) * MC_LARGEUR),
      annonces: new Int32Array(AN_LIGNES * AN_LARGEUR), pioche: new Int32Array(PI_LARGEUR), tableauBord: new Float64Array(TB_LARGEUR),
      retenue: new Float64Array(RE_LIGNES * RE_LARGEUR), sitesOrgane: new Int32Array(SG_LIGNES * SG_LARGEUR),
      intentionsAutres: new Int32Array(IA_LIGNES * IA_LARGEUR), budget: new Float32Array(BP_LARGEUR), revele: new Uint8Array(N), porteeLame: new Uint8Array(N), vivres: new Int32Array(VI_LARGEUR), seconds: new Int32Array(SC_LIGNES * SC_LARGEUR), ordres: new Int32Array(OR_LIGNES * OR_LARGEUR),
    };
  }
  function lire(o) {
    const c = o.carte;
    if (!c) throw new Error('vue observée : observer() sans carte (j2: true)');
    if (v === null || v.W !== c.W || v.H !== c.H) allouer(c.W, c.H);
    v.tic = o.tic;
    for (let i = 0; i < v.N; i++) { v.proprio[i] = c.proprio[i]; v.territoire[i] = c.territoire[i]; v.revele[i] = c.revele ? c.revele[i] : 1; v.porteeLame[i] = c.porteeLame ? c.porteeLame[i] : 0; }
    // champ 51 : le cœur d'Azur (décision 162 e)
    const V = remplir(v.vivres, -1), h = o.coeurAzur ?? null;
    if (h !== null) { V[VI_X] = h.x; V[VI_Y] = h.y; V[VI_RESTE] = h.reste; V[VI_FLOCONS] = h.flocons; V[VI_FAIM] = h.faim ? 1 : 0; V[VI_COEUR] = h.coeur; }
    // champ 58 : les seconds cœurs nés des rivales (T2b-10, I7)
    const Se = remplir(v.seconds, 0);
    (o.coeursSeconds ?? []).slice(0, SC_LIGNES).forEach((q, r) => { const b = r * SC_LARGEUR; Se[b + SC_ORG] = q.org; Se[b + SC_ETAT] = q.compte ? ETATS_SECOND.compte : ETATS_SECOND.ne; Se[b + SC_X] = q.x; Se[b + SC_Y] = q.y; });
    // champ 7 : les flocons révélés
    const G = remplir(v.gisements, 0);
    for (let r = 0; r < GI_LIGNES; r++) G[r * GI_LARGEUR + GI_NUMERO] = VIDE;
    o.flocons.slice(0, GI_LIGNES).forEach((f, r) => {
      const b = r * GI_LARGEUR;
      G[b + GI_NUMERO] = f.numero; G[b + GI_X] = f.x; G[b + GI_Y] = f.y; G[b + GI_RESTE] = f.reste; G[b + GI_RESTE_INITIAL] = f.resteInitial;
      G[b + GI_DEBIT] = f.debit; G[b + GI_TENU_RAYON] = coderTenu(f.tenu ? 1 : 0, f.rayon);
    });
    // champ 8 : les taches
    const T = remplir(v.taches, 0);
    for (let r = 0; r < TA_LIGNES; r++) T[r * TA_LARGEUR + TA_NUMERO] = VIDE;
    o.taches.slice(0, TA_LIGNES).forEach((t, r) => {
      const b = r * TA_LARGEUR;
      T[b + TA_NUMERO] = t.numero; T[b + TA_CX] = t.cx; T[b + TA_CY] = t.cy; T[b + TA_RAYON] = t.rayon; T[b + TA_CLASSE] = CLASSES_TACHE[t.classe] ?? 0;
    });
    // champ 9 : les épingles (t0 : le tic moins leur âge)
    const E = remplir(v.epingles, 0);
    for (let r = 0; r < EP_LIGNES; r++) E[r * EP_LARGEUR + EP_NUMERO] = VIDE;
    o.epingles.slice(0, EP_LIGNES).forEach((p, r) => {
      const b = r * EP_LARGEUR;
      E[b + EP_NUMERO] = p.numero; E[b + EP_X] = p.x; E[b + EP_Y] = p.y; E[b + EP_TYPE] = TYPES_EPINGLE[p.type] ?? 0; E[b + EP_T0] = o.tic - p.age;
    });
    // champ 50 : le trait de service de chaque épingle (S1-1e) ; sans trait, OR_SERVIE −1, comme sous le service « max »
    const O = remplir(v.ordres, 0);
    for (let r = 0; r < OR_LIGNES; r++) O[r * OR_LARGEUR + OR_RESTE] = -1;
    o.epingles.slice(0, OR_LIGNES).forEach((p, r) => {
      const b = r * OR_LARGEUR, s = p.service ?? null;
      O[b + OR_ORDRE] = TYPES_EPINGLE[p.type] ?? (p.type === 'morsure' ? TYPE_MORSURE : 0);
      O[b + OR_DABORD] = s !== null && s.dabord ? 1 : 0; O[b + OR_SERVIE] = s === null || s.etat === null ? -1 : s.etat === 'plein' ? 1 : 0;
      if (s !== null && s.use !== null) { O[b + OR_SANS_PROGRES] = SANS_PROGRES; O[b + OR_RESTE] = s.use; }
    });
    // champ 10 : les jetons libres et les cibles en attente
    const J = remplir(v.jetons, 0);
    J[JE_LIBRES] = o.jetons.libres;
    for (let j = 0; j < JE_LIGNES; j++) { const b = JE_PREMIER + j * JE_LARGEUR; J[b + JE_FIN] = -1; J[b + JE_X] = -1; J[b + JE_Y] = -1; }
    o.jetons.attentes.slice(0, JE_LIGNES).forEach((a, j) => { const b = JE_PREMIER + j * JE_LARGEUR; J[b + JE_X] = a.x; J[b + JE_Y] = a.y; J[b + JE_TYPE] = a.type ?? 0; });
    // champ 11 : le cœur (repu, faim) et les disques des autres cœurs
    const C = remplir(v.coeurs, 0);
    // (lot T2b-1a, décision 191 a) où il va, la flèche de l'écran (`coeur.cible` d'observer) : −1 sans marche. Avant, 0 : l'automate lisait un cœur toujours
    // en route et ne l'envoyait jamais
    for (let r = 0; r < CO_LIGNES; r++) for (const k of [CO_X, CO_Y, CO_CIBLE_X, CO_CIBLE_Y]) C[r * CO_LARGEUR + k] = -1;
    (c.coeurs ?? []).slice(0, CO_LIGNES).forEach((k, r) => { C[r * CO_LARGEUR + CO_X] = k.x; C[r * CO_LARGEUR + CO_Y] = k.y; });
    if (o.coeur) {
      C[CO_X] = o.coeur.x; C[CO_Y] = o.coeur.y; C[CO_REPU] = o.coeur.repu ? 1 : 0; C[CO_FAIM] = o.coeur.affame ? 3 : 0;
      C[CO_TRESOR] = o.coeur.tresor ?? 0; C[CO_PLAFOND] = o.coeur.plafond ?? 0; C[CO_CIBLE_X] = o.coeur.cible?.x ?? -1; C[CO_CIBLE_Y] = o.coeur.cible?.y ?? -1;
    }
    // champ 29 : les réglages des aperçus (lot L2, tâche 4)
    const TB = remplir(v.tableauBord, 0), rg = o.apercus?.reglages;
    if (rg) { TB[TB_CRAN] = rg.cran ?? 0; TB[TB_CURIOSITE] = rg.curiosite ?? 0; TB[TB_PHI_COEUR] = rg.phiCoeur ?? 0; }
    // champ 49 : où le corps va sans Appel (S1-1f)
    v.budget[BP_SEUL] = POUSSE[o.pousse] ?? 0;
    // champ 13 : le corps délié
    v.delieN = o.delie.n; v.delieX = o.delie.x;
    // champ 15 : les structures que l'écran nomme
    const S = remplir(v.structures, 0);
    for (let r = 0; r < ST_LIGNES; r++) S[r * ST_LARGEUR + ST_NUMERO] = VIDE;
    o.structures.slice(0, ST_LIGNES).forEach((s, r) => {
      const b = r * ST_LARGEUR, t = TYPES_STRUCTURE[s.type] ?? 0;
      S[b + ST_NUMERO] = s.numero; S[b + ST_TYPE] = coderStructure(t, rangClasse(t, s.classe)); S[b + ST_X] = s.x; S[b + ST_Y] = s.y;
      S[b + ST_ETAT] = coderEtat(!!s.sursis, s.longueur);
    });
    // champ 32 : les structures des autres souches (rivales)
    const A = remplir(v.structuresAutres, 0);
    for (let r = 0; r < SA_LIGNES; r++) A[r * SA_LARGEUR + SA_ORG] = VIDE;
    let n = 0;
    for (const riv of o.rivales ?? []) for (const s of riv.structures) {
      if (n >= SA_LIGNES) break;
      const b = n++ * SA_LARGEUR;
      A[b + SA_ORG] = riv.org; A[b + SA_NUMERO] = s.numero; A[b + SA_TYPE] = coderStructure(s.t, s.c ?? 0); A[b + SA_X] = s.x; A[b + SA_Y] = s.y;
      A[b + SA_ETAT] = coderEtat(false, s.longueur); A[b + SA_NX] = Math.round(1000 * s.nx); A[b + SA_NY] = Math.round(1000 * s.ny); A[b + SA_CELLULES] = s.cellules;
    }
    // champ 28 : les cœurs à merci, puis les cicatrices
    const M = remplir(v.mercisCicatrices, 0);
    for (let r = 0; r < ME_LIGNES + CI_LIGNES; r++) M[r * MC_LARGEUR] = VIDE;
    (o.contact?.mercis ?? []).slice(0, ME_LIGNES).forEach((m, r) => {
      const b = r * MC_LARGEUR; M[b + ME_ORG] = m.org; M[b + ME_COEUR] = m.coeur; M[b + ME_FIN] = m.fin; M[b + ME_ATTAQUANT] = m.attaquant;
    });
    (o.contact?.cicatrices ?? []).slice(0, CI_LIGNES).forEach((k, r) => {
      const b = (CI_PREMIERE + r) * MC_LARGEUR; M[b + CI_X] = k.x; M[b + CI_Y] = k.y; M[b + CI_RAYON] = k.rayon; M[b + CI_FIN] = k.fin;
    });
    // champ 26 : les annonces de l'observateur (l'identité d'une annonce : son tic d'effet)
    const N = remplir(v.annonces, 0);
    (o.observateur?.annonces ?? []).slice(0, AN_LIGNES).forEach((a, r) => {
      const b = r * AN_LARGEUR;
      N[b + AN_GENRE] = GENRES_ANNONCE[a.genre] ?? 0; N[b + AN_T_ANNONCE] = a.tEffet; N[b + AN_T_EFFET] = a.tEffet; N[b + AN_FIN] = a.fin;
      N[b + AN_CIBLE] = a.cible; N[b + AN_CX] = a.cx; N[b + AN_CY] = a.cy; N[b + AN_N] = a.cellules.length; N[b + AN_ETAT] = a.etat;
      for (let k = 0; k < 3; k++) { const q = a.cellules[k]; N[b + AN_C0 + k] = q ? q[1] * c.W + q[0] : -1; }
    });
    // champ 30 : la pioche
    const P = remplir(v.pioche, 0);
    P[PI_ETAT] = o.pioche?.etat ?? 0; P[PI_NOMBRE] = o.pioche?.nombre ?? 0;
    // (lot L3, tâche 4) champ 38 : le cran de la Retenue que l'écran montre (feuille ouverte), ou le dernier vu ou posé, sur
    // la ligne du gisement au champ 7 refait
    const fg = o.acte2?.feuille?.genre === 'gisement' ? o.acte2.feuille.gisement : null;
    if (fg && Number.isInteger(fg.numero) && fg.cran >= 0) crans.set(fg.numero, fg.cran);
    const R = remplir(v.retenue, -1);
    o.flocons.slice(0, Math.min(GI_LIGNES, RE_LIGNES)).forEach((f, r) => { if (crans.has(f.numero)) R[r * RE_LARGEUR + RE_CRAN] = crans.get(f.numero); });
    // (lot L3, tâche 4) champ 41 : les sites que l'écran montre (glyphe du site), à leur rang ; les lignes vides comme la trame
    const SG = remplir(v.sitesOrgane, 0);
    for (let r = 0; r < SG_LIGNES; r++) SG[r * SG_LARGEUR + SG_PISTE] = -1;
    for (const s of o.acte2?.sites ?? []) {
      if (!(s.rang >= 0 && s.rang < SG_LIGNES)) continue;
      const b = s.rang * SG_LARGEUR;
      SG[b + SG_PISTE] = s.piste; SG[b + SG_TYPE] = s.type; SG[b + SG_X] = s.x; SG[b + SG_Y] = s.y; SG[b + SG_MATURITE] = s.maturite;
      SG[b + SG_VOCATION] = s.vocation; SG[b + SG_ETAT] = s.etat; SG[b + SG_CONSTRUIT] = s.construit;
      for (let k = 0; k < 3 && k < s.cartes.length; k++) { SG[b + SG_CARTES + k] = s.cartes[k]; SG[b + SG_SCORES + k] = s.scores[k]; }
      SG[b + SG_VERROU] = s.finVerrou; SG[b + SG_DRAPEAUX] = (s.ferme ? SG_FERME : 0) | (s.soin ? SG_SOIN : 0) | (s.troisieme ? SG_TROISIEME : 0);
    }
    // (lot L3, tâche 4) champ 24 : les épingles des rivales (un Appel au genre 0 : observer ne dit pas lequel)
    const IA = remplir(v.intentionsAutres, 0);
    for (let r = 0; r < IA_LIGNES; r++) IA[r * IA_LARGEUR + IA_ORG] = VIDE;
    let ni = 0;
    for (const riv of o.rivales ?? []) for (const e of riv.epingles) {
      if (ni >= IA_LIGNES) break;
      const b = ni++ * IA_LARGEUR;
      IA[b + IA_ORG] = riv.org; IA[b + IA_GENRE] = GENRES_INTENTION[e.genre] ?? 0; IA[b + IA_X] = e.x; IA[b + IA_Y] = e.y;
      IA[b + IA_CIBLE] = e.cible; IA[b + IA_T_EFFET] = e.tEffet;
    }
    return v;
  }
  /** (Lot L3, tâche 4) Note le cran `cran` de la Retenue posé sur le gisement `gisement` (numéro du lieu). */
  function noterRetenue(gisement, cran) { crans.set(gisement, cran); }
  return { lire, noterRetenue };
}
