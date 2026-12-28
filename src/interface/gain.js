// PLASMODE v2 — le gain du joueur, lu dans la trame à chaque fin de pouls (décision 194 a, b et c du J3, cahier § 0.76 ; lot T2b-3a) : où il va, pourquoi il baisse, et ce que le
// panneau Économie et sa feuille en disent. Les mots sont dans textes/gain.js, la place dans hud.js.
//
// Le livre de comptes d'un pouls se lit aux champs 18 (les huit lignes, dont L2 à L7 sont des sorties, positives), 55 (ce que chaque flocon donne, ce que chaque perte ôte), 46 (le sel) et 29 (veines et tissu) : une famille
// par cause que l'écran sait nommer, et une, `autre`, pour ce qu'il ne sait pas dire, en S, signée ; leur somme est la variation de matière du corps, dont le chiffre du panneau est l'arrondi. Quand ce chiffre tombe (juger), la
// famille qui a le plus baissé est la cause, et sa baisse à elle est sa part. Un pouls dont la somme ne retombe pas sur le chiffre (la reprise d'une vieille sauvegarde, un
// Troc de l'acte II) ne nomme rien : pas de phrase vaut mieux qu'une phrase fausse. La vérité est relue dans le monde par tools/sondes/gain-194.mjs et tools/sondes/juger-194.mjs.
import {
  JOUEUR, VIDE, GI_NUMERO, GI_X, GI_Y, GI_RESTE, GI_RESTE_INITIAL, GI_TENU_RAYON, GI_LARGEUR, GI_LIGNES, rayonDe, CE_M, CE_LARGEUR, CO_X, CO_Y, CO_TRESOR, CO_LARGEUR, CO_LIGNES,
  BI_REVENU, BI_ENTRETIEN, BI_PERTES, BI_ECHANGES, TB_ENTRETIEN_VEINES, TB_ENTRETIEN_TISSU, EV_TYPE, EV_A1, EV_A2, EV_A3, EV_LARGEUR, EV_LIGNES, EVENEMENTS, CAUSES_RUPTURE, EP_NUMERO, EP_X, EP_Y,
  EP_TYPE, EP_LARGEUR, EP_LIGNES, SO_NUMERO, SO_SOUCHE, SO_LARGEUR, SO_LIGNES, CONTACT_SANS_PERTE, CG_FLOCONS, CG_NB_FLOCONS, CG_CEDE, CG_PRIS, CG_COUPE, CG_COUPE_ELLE, CG_ISOLEE, CG_SCALPEL, CG_COEUR,
  CG_DELIE, CG_RENDUE, CG_LAMPE, CG_GENE, CG_AUTRE, AN_GENRE, AN_T_EFFET, AN_CX, AN_CY, AN_LARGEUR, AN_LIGNES, GENRES_ANNONCE, PP_PAYE, JE_LIBRES,
} from './lecteur-trame.js';
import { classeDe, rnd } from './textes/eveil.js';
import { ligneAutodigestion } from './textes/acte2.js';
import { corpsMarque } from './route.js';
import { nombreEpingles } from './numeros.js';
import { estReste, lireTresor } from './vue-ecran.js';
import {
  ETATS_GAIN, ETATS_FLOCON, ETATS_ENTRETIEN, FAMILLES as FA, NOMS_FLOCON, TOUT_AU_BORD, SENS_TRESOR, SEUIL_DIT, etatGain as motsEtat, ligneCause, phraseCause, partageGain, TRESOR_SEC, TRESOR_POUSSEE, ligneTerme, lignePerte, nomFlocon, COLONIE, COTES, NOMS_REVENU,
  NOMS_ENTRETIEN, NOMS_PERTES, perteCoupe, echangesAvec,
} from './textes/gain.js';

/** Une cause reste écrite TENUE pouls au moins, puis jusqu'à ce que le gain remonte, ou PLAFOND pouls après la dernière chute ; une hausse, TENUE pouls, et pas un de plus que le gain ne monte. (Décision 199 a, 1)
 * Une cause plus lourde n'attend pas, ni ce que fait une rivale ou l'observateur (PREND). Forme d'avant : toute autre cause attendait TENUE pouls ; Azur coupait, et la ligne disait « maigrissent : − 2 S ». */
export const TENUE = 2, PLAFOND = 5, POULS = 60;
/** Le Trésor monte, ou baisse, dès ce qu'il a changé en un pouls, en S ; en deçà, il reste. */
export const TRESOR_BOUGE = 0.25;
/** Le puits du cœur ne prend rien d'un cœur dont la concentration ne dépasse pas ce seuil (coeur.js, crediterTresor) : ce que lit « rien n'arrive à ton Trésor » de la feuille. */
export const CONCENTRATION_PUITS = 0.6;
/** (T2b-12, 5) Ce que vaut une unité de biomasse, en S (parametres.js, composition) : le tissu que la trame porte se lit en biomasse. */
export const TISSU_S = 1.5;
/** Un flocon est vide quand la carte y écrit « 0 S ». */
const VIDE_ECRIT = 0.5, ECART_BILAN = 3.2, ECART_FLOCONS = 0.5, RELEVE = 20, NEUTRE = 0.5, MEME_COTE = 5, PLUS_LOIN = 8, AU_MILIEU = 10;
/** Le tissu d'une cellule disparue sous lequel c'est la faim qui l'a prise ; au-dessus, c'est une coupe, l'observateur, l'usure : elles ont leur ligne. */
const MOURANTE = 0.3;
/** En deçà de ce que la feuille écrit « 2 S », une perte n'a pas de côté : c'est une cellule ou deux. */
const LIEU_MIN = 1.5;
/** (199 a, 1) Les familles qui prennent toujours la place : une coupe, une Morsure ou l'usure d'une rivale, le scalpel, la lampe. */
const PREND = new Set([FA.coupeElle, FA.combat, FA.scalpel, FA.lampe]);
const TYPE_MORSURE = 5, NF = CG_NB_FLOCONS + 19, F = CG_NB_FLOCONS;   // une famille par flocon, puis FAMILLES (1 à 18)

/** (199 a) Un gain `avant` qui perd `d` S tombe-t-il ? SEUIL_DIT S, un tiers de ce qu'il était, ou son signe. */
const tombe = (avant, d) => d >= SEUIL_DIT || (d > 0 && (avant > 0 ? 3 * d >= avant : avant === 0));

/** Où en est le corps (ETATS_GAIN) et ses mots ; AUCUN : l'écran n'a rien à comparer. */
const AUCUN = Object.freeze({ e: 0, texte: '' }), etatGain = (e, cellules = 0) => ({ e, texte: motsEtat(e, cellules) });
/** (Décision 198 d) La feuille dit l'état `e` du corps sous la cause `c` s'il va dans son sens : sous une chute il maigrit ou puise dans son sucre, sous une hausse il grandit, épaissit ou garde du sucre ; quand
 * c'est lui qui coûte plus, il a grandi, ou ses veines : il grandit ou épaissit. Les deux sont vrais, l'un du pouls, l'autre de deux, mais « Des cellules maigrissent » puis « Ton corps tient » se contredisent. */
export const dansLeSens = (c, e) => c === null || (c.hausse ? e < ETATS_GAIN.tient : c.famille === FA.entretien ? e === ETATS_GAIN.grandit || e === ETATS_GAIN.epaissit : e > ETATS_GAIN.tient);

const releve = () => ({
  p: -9, bon: false, frappe: false, s: 0, net: 0, n: 0, m: 0, tresor: 0, tresors: 0, veines: 0, tissu: 0, phi: 0, pompe: 0, combat: 0, cede: 0, usure: 0, part: new Float64Array(NF), termes: [0, 0, 0, 0],
  miennes: new Int32Array(CG_NB_FLOCONS), nourries: new Int32Array(CG_NB_FLOCONS), rivales: new Int32Array(CG_NB_FLOCONS), coupees: new Int32Array(CG_NB_FLOCONS), reste: new Float64Array(CG_NB_FLOCONS),
});

/**
 * Le gain d'une partie (`flocons` : ceux du lieu, { numero, x, y, riche, depart }, ecranDuLieu de page.js ; sans eux, ceux que la trame montre) : `trame(vue, neuve)` à chaque trame lue, `modele` ce que le panneau montre : `texte`, la rangée sous le gain ('' avant le deuxième pouls) ; `ton`, 'perte' (une chute),
 * 'hausse' ou 'etat' ; `cause`, la cause écrite, ou null ({ famille, etat, flocon, nom, part, poids : la part, sans arrondi, souche, reste, lieu, hausse, p : le pouls où elle est née }) ; `tresor`, SENS_TRESOR ou 0 ; `feuille`,
 * les lignes de la feuille du bilan, { vu, pourquoi }, ou null avant le premier pouls ; `version`, qui change avec elle.
 */
export function creerGain({ flocons: lieu = null } = {}) {
  const modele = { texte: '', ton: 'etat', cause: null, tresor: 0, feuille: null, version: 0 }, duDepart = lieu?.find(f => f.depart)?.numero ?? VIDE;
  let R = [releve(), releve(), releve()], dernier = -1, depart = duDepart, vus = 0, masses = new Float32Array(0), fonte = new Float32Array(0), usees = new Float32Array(0), dit = null, etat = AUCUN, enTete = 0, bouts = new Int32Array(0), tourBouts = 0;   // fonte, usees : ce que chaque case du joueur a perdu, de faim et au contact, depuis le début du pouls ; enTete : les lignes que la cause a en tête de la feuille ; bouts : les cases du dernier fragment vu coupé, marquées tourBouts
  const ordonnes = new Set(), epingles = new Set(), secteurs = new Float64Array(8);
  let coupe = null, coupeElle = null, coupeur = 0, griffes = 0, orgs = 0, phi = 0, frappe = false, paye = 0, pousse = false;   // phi : la plus haute concentration de la cellule du cœur, dans le pouls ; frappe : ce pouls finit sur un prélèvement, ou sur une carte exprimée ; paye, pousse : ce que ta Poussée a payé, à la trame d'avant, et si elle a payé dans ce pouls

  function remettre() {
    for (const r of R) r.p = -9;
    dernier = -1; depart = duDepart; vus = 0; dit = null; etat = AUCUN; ordonnes.clear(); epingles.clear(); coupe = coupeElle = null; coupeur = 0; griffes = 0; orgs = 0; phi = 0; frappe = false; paye = 0; pousse = false; masses.fill(0); fonte.fill(0); usees.fill(0); bouts.fill(0); tourBouts = 0;
    modele.texte = ''; modele.ton = 'etat'; modele.cause = null; modele.tresor = 0; modele.feuille = null; modele.version++;
  }
  const coeurDe = vue => { const C = vue.coeurs; for (let r = 0; r < CO_LIGNES; r++) if (C[r * CO_LARGEUR + CO_X] >= 0) return r * CO_LARGEUR; return -1; };
  const soucheDe = (vue, org) => { const S = vue.souches; for (let r = 0; r < SO_LIGNES; r++) if (S[r * SO_LARGEUR + SO_NUMERO] === org) return S[r * SO_LARGEUR + SO_SOUCHE] | 0; return 0; };
  const octant = (dx, dy) => (Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8;
  // la ligne du champ 7 du flocon `numero`, ou − 1
  function ligneDe(G, numero) { for (let r = 0; r < GI_LIGNES; r++) if (G[r * GI_LARGEUR + GI_NUMERO] === numero) return r * GI_LARGEUR; return -1; }

  // le flocon où est (x, y), par son numéro, ou VIDE
  function floconSous(G, x, y) {
    for (let r = 0; r < GI_LIGNES; r++) { const b = r * GI_LARGEUR; if (G[b + GI_NUMERO] !== VIDE && Math.hypot(G[b + GI_X] - x, G[b + GI_Y] - y) <= rayonDe(G[b + GI_TENU_RAYON])) return G[b + GI_NUMERO]; }
    return VIDE;
  }
  // les flocons à distinguer : tous ceux du lieu, que la page passe ; sans elle (un essai, une scène), ceux que la trame montre
  function lesFlocons(vue) {
    if (lieu !== null) return lieu; const G = vue.gisements, L = [];
    for (let q = 0; q < GI_LIGNES * GI_LARGEUR; q += GI_LARGEUR) if (G[q + GI_NUMERO] !== VIDE) L.push({ numero: G[q + GI_NUMERO], x: G[q + GI_X], y: G[q + GI_Y], riche: classeDe(G[q + GI_RESTE_INITIAL]) === 2 });
    return L;
  }
  // un nom qui ne va qu'à lui : le seul riche, sinon où il est dans la boîte, au plus court qui le distingue des autres flocons du lieu. (Décision 245 b, lot T3-3) Vu du milieu de la boîte :
  // le même nom toute la partie. Forme d'avant : vu du cœur, qui marche, et parmi les flocons révélés ; un joueur neuf a lu le même « de droite », « du haut », « du haut à droite »
  function nomDe(vue, numero) {
    const L = lesFlocons(vue), b = L.find(f => f.numero === numero); if (b === undefined || b.colonie !== true) return nomParmi(vue, numero, b, L);
    // (décision 258 b) une colonie se nomme parmi les colonies, « ta colonie de gauche ». Forme d'avant : parmi tous, « flocon tout en haut à gauche »
    const nom = nomParmi(vue, numero, b, L.filter(q => q.colonie === true)); return COLONIE + (nom < 0 ? COTES : nom);
  }
  function nomParmi(vue, numero, b, L) {
    const h = coeurDe(vue); if (b === undefined) return NOMS_FLOCON.un;
    // (249 c, 8) « lequel ? » : le flocon du départ se nomme d'où il est, comme les autres ; « de départ » ne lui reste que si rien d'autre ne le montre. Forme d'avant : « Flocon de départ » toujours
    const dessous = lieu === null && h >= 0 ? floconSous(vue.gisements, vue.coeurs[h + CO_X], vue.coeurs[h + CO_Y]) : VIDE; if (dessous === numero) return NOMS_FLOCON.sous;
    const sans = numero === depart ? NOMS_FLOCON.depart : b.riche ? NOMS_FLOCON.unRiche : NOMS_FLOCON.un;
    const cx = vue.W / 2, cy = vue.H / 2, dx = q => q.x - cx, dy = q => q.y - cy, loin = q => Math.hypot(dx(q), dy(q)), cote = x => (Math.abs(x) >= MEME_COTE ? Math.sign(x) : 0);
    if (b.riche && !L.some(q => q !== b && q.numero !== dessous && q.riche)) return NOMS_FLOCON.riche;
    // (T2b-2) « du milieu » : à dix cases au plus du centre, en largeur et en hauteur, s'il est le seul ; il n'est alors d'aucun côté pour les autres. À Premier contact, « de gauche » s'y disait d'un flocon vu au milieu, et « tout à gauche » de celui du départ
    const auMilieu = L.filter(q => q.numero !== dessous && Math.abs(dx(q)) <= AU_MILIEU && Math.abs(dy(q)) <= AU_MILIEU), central = auMilieu.length === 1 ? auMilieu[0] : null; if (b === central) return NOMS_FLOCON.milieu;
    const autres = L.filter(q => q !== b && q.numero !== dessous && loin(q) >= MEME_COTE && q !== central), seul = f => !autres.some(q => f(q) === f(b));   // (au centre même, un flocon n'est d'aucun côté)
    if (loin(b) < MEME_COTE) return sans;
    // la direction k montre ce flocon-ci mieux que tout autre ; sinon le joueur y lirait un autre flocon
    const vers = (q, k) => (dx(q) * Math.cos(k * Math.PI / 4) + dy(q) * Math.sin(k * Math.PI / 4)) / loin(q), montre = k => !autres.some(q => vers(q, k) >= vers(b, k));
    const croix = q => (Math.abs(dx(q)) >= Math.abs(dy(q)) ? (dx(q) > 0 ? 0 : 4) : dy(q) > 0 ? 2 : 6), huit = q => octant(dx(q), dy(q));
    // deux du même côté, l'un bien plus loin que l'autre : « de gauche », et « tout à gauche »
    const pareils = autres.filter(q => huit(q) === huit(b)), ecart = pareils.length === 1 ? loin(b) - loin(pareils[0]) : 0, k = octant(cote(dx(b)), cote(dy(b)));
    return seul(croix) ? croix(b) : seul(huit) ? huit(b) : ecart >= PLUS_LOIN ? TOUT_AU_BORD + huit(b) : ecart <= -PLUS_LOIN ? huit(b) : montre(k) ? k : sans;
  }
  // où est le gros d'une perte de `s` S, case par case (`X`), vu du cœur là où il est maintenant : la direction qui en porte, avec ses deux voisines, les trois quarts au moins ; − 1 quand elle
  // est partout, ou trop petite pour un côté
  function lieuDe(vue, X, s) {
    const h = coeurDe(vue), S = secteurs, W = vue.W; if (h < 0 || s < LIEU_MIN) return -1;
    const hx = vue.coeurs[h + CO_X], hy = vue.coeurs[h + CO_Y]; let total = 0, mieux = 0; S.fill(0);
    for (let i = 0; i < X.length; i++) if (X[i] > 0) { const x = i % W; S[octant(x - hx, (i - x) / W - hy)] += X[i]; total += X[i]; }
    for (let k = 0; k < 8; k++) if (S[k] > S[mieux]) mieux = k;
    return total > 0 && 4 * (S[mieux] + S[(mieux + 1) % 8] + S[(mieux + 7) % 8]) >= 3 * total ? mieux : -1;
  }
  // (251 c, 4) la cellule qui s'est usée le plus de fois à ce pouls, et de celles-là, celle qui tombe le plus tôt : la ligne du gain y mène (lieu-usure.js) ; − 1, aucune
  function plusUsee(vue) { const K = vue.contact, tot = i => K[i] || CONTACT_SANS_PERTE; let i = -1; for (let k = 0; k < usees.length; k++) if (usees[k] > 0 && (i < 0 || usees[k] > usees[i] || (usees[k] === usees[i] && tot(k) < tot(i)))) i = k; return i; }
  // où des cellules maigrissent ; sans lieu tant qu'une branche se rétracte : elle fond aussi, et la trame ne dit pas quelles cellules sont les siennes (la réunion de T2b-1b, § 0.83)
  const lieuFonte = (vue, a, s) => (a.part[F + FA.rendue] < 0 ? -1 : lieuDe(vue, fonte, s));
  // où l'observateur a frappé : le centre de sa dernière annonce de ce genre dont l'heure est venue
  function lieuFrappe(vue, genre) {
    const A = vue.annonces; let m = -1; for (let r = 0; r < AN_LIGNES; r++) { const b = r * AN_LARGEUR; if (A[b + AN_GENRE] === genre && A[b + AN_CX] >= 0 && A[b + AN_T_EFFET] <= vue.tic && (m < 0 || A[b + AN_T_EFFET] > A[m + AN_T_EFFET])) m = b; }
    return m < 0 ? -1 : lieuPoint(vue, { x: A[m + AN_CX], y: A[m + AN_CY] });
  }
  const lieuPoint = (vue, c) => { const h = coeurDe(vue); return c === null || h < 0 ? -1 : octant(c.x - vue.coeurs[h + CO_X], c.y - vue.coeurs[h + CO_Y]); };

  // trois fois par pouls, qui use les cellules du joueur au contact : les souches qui les touchent, et combien de cellules grises de plus que de vives (184 c, 185)
  function chocsDe(vue) {
    const K = vue.contact, P = vue.proprio, W = vue.W;
    if (usees.length !== vue.N) usees = new Float32Array(vue.N);
    for (let i = 0; i < vue.N; i++) {
      if (P[i] !== JOUEUR || K[i] === 0) continue;
      const x = i % W, y = (i - x) / W;
      if (K[i] !== CONTACT_SANS_PERTE) usees[i]++;
      for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const j = i + v * W + u, o = P[j]; if (o > JOUEUR && o <= SO_LIGNES) { orgs |= 1 << o; griffes += (estReste(vue, j) ? 1 : -1) * (K[i] === CONTACT_SANS_PERTE ? 1 : 4); } }
    }
  }
  // la seule rivale du lieu (0 : plusieurs, ou aucune en vue)
  function rivaleSeule(vue, masque) {
    let qui = 0, n = 0; for (let o = 2; o <= SO_LIGNES; o++) if ((masque & (1 << o)) !== 0) { qui = o; n++; }
    return n === 1 ? soucheDe(vue, qui) : 0;
  }

  function evenements(vue) {
    const E = vue.evenements, W = vue.W;
    for (let r = 0; r < EV_LIGNES; r++) {
      const b = r * EV_LARGEUR, type = E[b + EV_TYPE];
      if ((type === EVENEMENTS.intervention && E[b + EV_A1] === GENRES_ANNONCE.prelevement) || (type === EVENEMENTS.expression && E[b + EV_A1] === JOUEUR)) frappe = true;
      else if (type === EVENEMENTS.coupe && E[b + EV_A1] !== JOUEUR) coupeur |= 1 << E[b + EV_A1];
      else if (type === EVENEMENTS.rupture && E[b + EV_A1] === JOUEUR) {
        const i = E[b + EV_A2], c = { x: i % W, y: (i - i % W) / W };
        if (E[b + EV_A3] === CAUSES_RUPTURE.coupe) coupe = c; else if (E[b + EV_A3] === CAUSES_RUPTURE.coupeEtrangere) coupeElle = c;
      }
    }
  }
  // le joueur a-t-il une cellule sur ce flocon ?
  function surFlocon(vue, g) {
    const G = vue.gisements, b = ligneDe(G, g), q = rayonDe(G[b + GI_TENU_RAYON]);
    for (let v = -q; v <= q; v++) for (let u = -q; u <= q; u++) if (u * u + v * v <= q * q && vue.proprio[(G[b + GI_Y] + v) * vue.W + G[b + GI_X] + u] === JOUEUR) return true;
    return false;
  }
  // un Appel (ou une Route, un Tenir) posé sur un flocon où ce corps n'a pas une cellule : ce qu'il donnera ensuite vient de cet ordre
  function ordres(vue) {
    const T = vue.epingles;
    for (let r = 0; r < EP_LIGNES; r++) {
      const b = r * EP_LARGEUR, numero = T[b + EP_NUMERO];
      if (numero === VIDE || T[b + EP_TYPE] === TYPE_MORSURE || epingles.has(numero)) continue;
      epingles.add(numero);
      const g = floconSous(vue.gisements, T[b + EP_X], T[b + EP_Y]);
      if (g !== VIDE && g < CG_NB_FLOCONS && !surFlocon(vue, g)) ordonnes.add(g);
    }
  }

  // trois fois par pouls, où le tissu fond : ce qu'ont perdu les cellules reliées au cœur (`relie`), et celles, déjà maigres, qui viennent de disparaître
  function fondre(vue, relie) {
    if (masses.length !== vue.N) { masses = new Float32Array(vue.N); fonte = new Float32Array(vue.N); bouts = new Int32Array(vue.N); }
    const tour = tourBouts + 1;
    const M = vue.cellules, P = vue.proprio;
    for (let i = 0; i < vue.N; i++) {
      const m = P[i] === JOUEUR ? M[i * CE_LARGEUR + CE_M] : 0;
      if (P[i] === JOUEUR && relie[i] === 0) { bouts[i] = tour; tourBouts = tour; }
      if (masses[i] > m && (m > 0 ? relie[i] === 1 : masses[i] < MOURANTE)) fonte[i] += masses[i] - m;
      masses[i] = m;
    }
  }

  // le relevé du pouls fini `p`
  function relever(vue, p) {
    const a = R[2], B = vue.bilan, L = vue.lignes, C = vue.comptes, G = vue.gisements, P = vue.proprio, W = vue.W, x = a.part, h = coeurDe(vue);
    R = [a, R[0], R[1]];
    a.p = p; a.frappe = frappe; a.termes[0] = rnd(B[BI_REVENU]); a.termes[1] = rnd(B[BI_ENTRETIEN]); a.termes[2] = rnd(B[BI_PERTES]); a.termes[3] = rnd(B[BI_ECHANGES]);
    a.s = a.termes[0] + a.termes[1] + a.termes[2] + a.termes[3];
    a.veines = vue.tableauBord[TB_ENTRETIEN_VEINES]; a.tissu = vue.tableauBord[TB_ENTRETIEN_TISSU]; a.pompe = L[3]; a.combat = Math.max(0, L[2] - a.veines - a.tissu); a.cede = C[CG_CEDE];
    let flocons = 0; for (let g = 0; g < CG_NB_FLOCONS; g++) { x[g] = C[CG_FLOCONS + g]; flocons += x[g]; }
    a.usure = a.cede / 2;
    x[F + FA.sol] = L[1]; x[F + FA.pris] = C[CG_PRIS]; x[F + FA.combat] = -a.combat - a.cede; x[F + FA.coupeElle] = -C[CG_COUPE_ELLE]; x[F + FA.coupe] = -C[CG_COUPE];
    x[F + FA.delie] = -C[CG_DELIE]; x[F + FA.rendue] = -C[CG_RENDUE]; x[F + FA.scalpel] = -C[CG_SCALPEL]; x[F + FA.coeur] = -C[CG_COEUR]; x[F + FA.isolee] = -C[CG_ISOLEE];
    x[F + FA.lampe] = -C[CG_LAMPE]; x[F + FA.gene] = -C[CG_GENE]; x[F + FA.autre] = -C[CG_AUTRE]; x[F + FA.sel] = -vue.autodigestion[0];
    x[F + FA.coeurMort] = -Math.max(0, L[7] - a.usure - C[CG_COUPE] - C[CG_COUPE_ELLE] - C[CG_ISOLEE]);
    x[F + FA.maigre] = -Math.max(0, L[4] + L[5] - C[CG_DELIE] - C[CG_RENDUE] - C[CG_SCALPEL] - C[CG_COEUR] - C[CG_LAMPE] - C[CG_GENE] - C[CG_AUTRE] - vue.autodigestion[0]); x[F + FA.entretien] = -(L[2] - a.combat) - L[3]; x[F + FA.trop] = -L[6];
    a.net = 0; for (let k = 0; k < NF; k++) a.net += x[k];
    a.bon = Math.abs(flocons - L[0]) <= ECART_FLOCONS && Math.abs(a.net - a.s) <= ECART_BILAN;
    a.tresor = h < 0 ? 0 : vue.coeurs[h + CO_TRESOR]; a.phi = phi; a.tresors = 0;
    for (let q = 0; q < CO_LIGNES; q++) if (vue.coeurs[q * CO_LARGEUR + CO_X] >= 0) a.tresors += vue.coeurs[q * CO_LARGEUR + CO_TRESOR];   // un second cœur a le sien
    // les cellules : combien, et leur tissu
    const M = vue.cellules; a.n = 0; a.m = 0; for (let i = 0; i < vue.N; i++) if (P[i] === JOUEUR) { a.n++; a.m += M[i * CE_LARGEUR + CE_M]; }
    // chaque flocon révélé : les cellules du joueur qui y sont, reliées ou non, celles qui y trouvent du sucre, celles d'une autre souche
    const relie = corpsMarque(vue), sol = vue.resteSol; fondre(vue, relie);
    a.miennes.fill(0); a.nourries.fill(0); a.rivales.fill(0); a.coupees.fill(0); a.reste.fill(0);
    for (let r = 0; r < GI_LIGNES; r++) {
      const b = r * GI_LARGEUR, g = G[b + GI_NUMERO];
      if (g === VIDE || g >= CG_NB_FLOCONS) continue;
      const q = rayonDe(G[b + GI_TENU_RAYON]), gx = G[b + GI_X], gy = G[b + GI_Y]; a.reste[g] = G[b + GI_RESTE];
      for (let v = -q; v <= q; v++) for (let u = -q; u <= q; u++) {
        const X = gx + u, Y = gy + v; if (u * u + v * v > q * q || X < 0 || Y < 0 || X >= W || Y >= vue.H) continue;
        const i = Y * W + X;
        if (P[i] === JOUEUR) { if (relie[i] === 1) { a.miennes[g]++; if (sol[i] > 0) a.nourries[g]++; } else a.coupees[g]++; } else if (P[i] > JOUEUR && P[i] <= SO_LIGNES) a.rivales[g]++;
      }
    }
  }

  // la famille qui a le plus baissé de b à a (`sens` 1), ou le plus monté (− 1) ; − 1 si aucune
  function plusLourde(a, b, sens) { let k = -1, x = NEUTRE; for (let f = 0; f < NF; f++) { const d = sens * (b.part[f] - a.part[f]); if (d > x) { x = d; k = f; } } return k; }
  function etatFlocon(a, b, g) {
    if (a.reste[g] < VIDE_ECRIT) return ETATS_FLOCON.vide;
    if (a.miennes[g] === 0) return a.coupees[g] > 0 ? ETATS_FLOCON.coupe : ETATS_FLOCON.perdu;
    if (a.nourries[g] < b.nourries[g] && a.miennes[g] >= b.miennes[g]) return ETATS_FLOCON.epuise;
    return a.miennes[g] < b.miennes[g] ? ETATS_FLOCON.moins : a.rivales[g] > b.rivales[g] ? ETATS_FLOCON.partage : ETATS_FLOCON.plein;
  }
  function causeDe(vue, a, b, f) {
    const famille = f < F ? FA.flocon : f - F; if (famille === FA.autre) return null;
    const c = { famille, etat: 0, flocon: VIDE, nom: 0, part: Math.max(1, Math.round(b.part[f] - a.part[f])), poids: b.part[f] - a.part[f], souche: 0, reste: false, lieu: -1, hausse: false, p: a.p };
    if (famille === FA.flocon) { c.flocon = f; c.nom = nomDe(vue, f); c.etat = etatFlocon(a, b, f); }
    else if (famille === FA.combat) { c.souche = rivaleSeule(vue, orgs); c.reste = griffes > 0; c.lieu = lieuDe(vue, usees, b.part[f] - a.part[f]); c.ou = plusUsee(vue); }
    else if (famille === FA.pris) c.souche = rivaleSeule(vue, orgs) || rivaleSeule(vue, presentes(vue));
    else if (famille === FA.coupeElle) { c.souche = rivaleSeule(vue, coupeur) || rivaleSeule(vue, presentes(vue)); c.lieu = lieuPoint(vue, coupeElle); }
    else if (famille === FA.coupe) c.lieu = lieuPoint(vue, coupe);
    else if (famille === FA.maigre) c.lieu = lieuFonte(vue, a, b.part[f] - a.part[f]);
    else if (famille === FA.scalpel || famille === FA.lampe) c.lieu = lieuFrappe(vue, famille === FA.lampe ? GENRES_ANNONCE.lampe : GENRES_ANNONCE.prelevement);
    else if (famille === FA.entretien) {
      // (décision 184 d) les veines, ou les cellules, n'y sont nommées que pour leur part à elles, et seulement si elles en font les deux tiers
      const v = a.veines - b.veines, t = a.tissu - b.tissu, tout = b.part[f] - a.part[f];
      c.etat = 3 * v >= 2 * tout ? ETATS_ENTRETIEN.veines : 3 * t >= 2 * tout && a.n > b.n ? ETATS_ENTRETIEN.corps : ETATS_ENTRETIEN.deux;
      if (c.etat !== ETATS_ENTRETIEN.deux) c.part = Math.max(1, Math.round(c.etat === ETATS_ENTRETIEN.veines ? v : t));
    }
    return c;
  }
  // les rivales du lieu dont l'écran connaît le nom
  function presentes(vue) { const S = vue.souches; let m = 0; for (let r = 0; r < SO_LIGNES; r++) { const o = S[r * SO_LARGEUR + SO_NUMERO]; if (o > JOUEUR && o <= SO_LIGNES) m |= 1 << o; } return m; }
  const finir = () => { if (dit.cause.hausse) ordonnes.delete(dit.cause.flocon); dit = null; };   // une hausse ne se dit qu'à l'arrivée
  const meme = (c, d) => c.famille === d.famille && c.flocon === d.flocon && c.hausse === d.hausse;

  // (décision 199 a) Le joueur lit un chiffre par pouls. Il tombe quand il perd SEUIL_DIT S ou plus depuis le pouls d'avant ou depuis celui d'avant encore, ou, depuis le pouls d'avant, un tiers ou son signe ; la
  // cause se cherche là où la chute est la plus forte des deux. Forme d'avant : à deux pouls d'écart seulement ; + 6 puis − 6 y donnaient zéro. Une hausse se juge sur deux pouls, et jamais quand le chiffre baisse.
  function juger(vue) {
    const a = R[0], b = R[1], e = R[2], d1 = b.p === a.p - 1 && a.bon && b.bon ? b.s - a.s : 0, d2 = e.p === a.p - 2 && a.bon && e.bon ? e.s - a.s : 0;
    let c = null;
    const la = tombe(b.s, d1);
    if (la || d2 >= SEUIL_DIT) {
      let r = d2 > d1 ? e : b, f = plusLourde(a, r, 1);
      if (la && r === e && !PREND.has(f - F)) { const g = plusLourde(a, b, 1); if (PREND.has(g - F)) { r = b; f = g; } }   // ce qu'une rivale ou l'observateur vient de faire, devant une chute qui dure
      if (f >= 0) c = causeDe(vue, a, r, f);
    }
    else if (d2 <= -SEUIL_DIT && d1 <= 0) {
      const f = plusLourde(a, e, -1);
      if (f >= 0 && f < F && ordonnes.has(f)) c = { famille: FA.flocon, etat: 0, flocon: f, nom: nomDe(vue, f), part: Math.round(a.part[f] - e.part[f]), poids: a.part[f] - e.part[f], souche: 0, reste: false, lieu: -1, hausse: true, p: a.p };
    }
    if (dit !== null && dit.cause.hausse && b.s > a.s) finir();   // une chute n'attend donc jamais qu'une hausse soit lue
    const age = dit === null ? Infinity : a.p - dit.cause.p;
    if (c !== null && (dit === null || meme(c, dit.cause) || age >= TENUE || (!c.hausse && (c.poids > dit.cause.poids || PREND.has(c.famille))))) { if (dit !== null && meme(c, dit.cause)) c.p = Math.min(c.p, dit.cause.p); dit = { cause: c, vu: a.p, s: a.s }; }
    else if (c !== null) { if (!c.hausse) { dit.vu = a.p; dit.s = a.s; } }
    else if (dit !== null && a.p - dit.cause.p >= TENUE && (dit.cause.hausse || a.s > dit.s || a.p - dit.vu >= PLAFOND)) finir();
    modele.cause = dit === null ? null : dit.cause;
  }

  // (la réunion de T2b-1b, § 0.83) tant que la fonte d'une branche rétractée se compte, les cellules qui partent sont les siennes, ou celles de la faim : la trame ne dit pas
  // lesquelles, et le compte ne se dit pas. Forme d'avant : « Ton corps maigrit : − 20 cellules », trois pouls après un [Rétracter] de vingt-six
  function etatDe() { const e = etatDuCorps(); return e.e === ETATS_GAIN.maigrit && R[0].part[F + FA.rendue] < 0 ? etatGain(ETATS_GAIN.retracte) : e; }
  // où en est le corps à ce pouls : ses cellules et son tissu si c'est eux que le gain change, sinon le sucre qu'il garde ; quand les Trésors prennent plus que le gain, il maigrit d'autant
  // (T2b-12, 5) tout en S, comme le bilan ; forme d'avant : le tissu en biomasse, un tiers de moins, et « Ton corps garde du sucre » quand son tissu en prenait deux fois plus
  function etatDuCorps() {
    const a = R[0], b = R[1];
    if (b.p !== a.p - 1 || !a.bon) return AUCUN;
    const n = a.n - b.n, m = TISSU_S * (a.m - b.m), sucre = a.net - m - (a.tresors - b.tresors), E = ETATS_GAIN;
    // (l'observateur et une carte prennent leur part juste après le bilan : ce pouls-ci ne la compte pas, le suivant la compte ; ces deux-là, on ne dit que ce que les cellules ont fait)
    if (a.frappe || b.frappe) return n < 0 ? etatGain(E.maigrit, n) : m > NEUTRE ? (n > 0 ? etatGain(E.grandit, n) : etatGain(E.epaissit)) : etatGain(m < -NEUTRE ? E.maigrit : E.tient);
    if (a.s >= 1 && a.net > NEUTRE) return n > 0 ? etatGain(E.grandit, n) : sucre > NEUTRE && sucre > m ? etatGain(E.garde) : m > 0 ? etatGain(E.epaissit) : m < -NEUTRE || (n < 0 && m < 0) ? etatGain(E.maigrit, Math.min(0, n)) : etatGain(E.tient);
    if (a.s <= -1 && a.net < -NEUTRE) return n < 0 ? etatGain(E.maigrit, n) : sucre < -NEUTRE && sucre < m ? etatGain(E.puise) : etatGain(m < 0 ? E.maigrit : E.tient);
    return n > 0 && m > 0 ? etatGain(E.grandit, n) : n < 0 && m < 0 ? etatGain(E.maigrit, n) : etatGain(E.tient);
  }
  const gagne = a => a.bon && a.s >= 1 && a.net > NEUTRE;
  // (décision 228 e) Où va un gain que le Trésor ne prend pas : au corps, s'il grandit ou épaissit ; en sucre, s'il le garde : ce que dit la rangée du corps (etatDe). Quand un second cœur en prend la moitié, ou
  // que l'observateur vient de frapper, le bilan ne tranche pas : « reste à ».
  function ouVa() {
    const a = R[0], b = R[1], E = ETATS_GAIN;
    if (!gagne(a) || a.frappe || b.frappe || 2 * (a.tresors - b.tresors) >= a.net) return SENS_TRESOR.reste;
    return etat.e === E.grandit || etat.e === E.epaissit ? SENS_TRESOR.corps : etat.e === E.garde ? SENS_TRESOR.sucre : SENS_TRESOR.reste;
  }
  function tresor(vue) {
    const h = coeurDe(vue), a = R[0], b = R[1];
    if (h < 0 || a.p < 0 || b.p !== a.p - 1) return 0; const lu = lireTresor(vue, h / CO_LARGEUR); if (lu.plein || lu.plafond <= 0) return 0;
    const depuis = vue.coeurs[h + CO_TRESOR] - a.tresor, d = Math.abs(depuis) >= TRESOR_BOUGE ? depuis : a.tresor - b.tresor;
    return d >= TRESOR_BOUGE ? SENS_TRESOR.monte : d <= -TRESOR_BOUGE ? SENS_TRESOR.baisse : ouVa();
  }

  // (T2b-12, 4) La cause se choisit une fois par pouls, et se tient deux pouls au moins : « Flocon riche coupé de toi » restait jusqu'à onze secondes après que le bras y était revenu. Ce qu'elle dit d'un
  // flocon ou d'un fragment, au présent, se relit donc à chaque trame ; les autres disent ce que le pouls a pris, et ne peuvent plus devenir faux.
  function dementie(vue, c) {
    if (c.hausse || (c.famille !== FA.delie && (c.famille !== FA.flocon || c.etat > ETATS_FLOCON.perdu))) return false;
    if (c.famille === FA.flocon && c.etat === ETATS_FLOCON.vide) { const b = ligneDe(vue.gisements, c.flocon); return b >= 0 && vue.gisements[b + GI_RESTE] >= VIDE_ECRIT; }
    const relie = corpsMarque(vue), P = vue.proprio, W = vue.W;
    // un fragment mort dans le pouls l'a bien vidé, et sa phrase reste ; recousu, ses cellules sont encore là, reliées
    if (c.famille === FA.delie) { let recousu = false; for (let i = 0; i < vue.N; i++) if (P[i] === JOUEUR) { if (relie[i] === 0) return false; recousu ||= bouts[i] === tourBouts && tourBouts > 0; } return recousu; }
    const G = vue.gisements, b = ligneDe(G, c.flocon); if (b < 0) return false; const q = rayonDe(G[b + GI_TENU_RAYON]);
    for (let v = -q; v <= q; v++) for (let u = -q; u <= q; u++) {
      const X = G[b + GI_X] + u, Y = G[b + GI_Y] + v; if (u * u + v * v <= q * q && X >= 0 && Y >= 0 && X < W && Y < vue.H && P[Y * W + X] === JOUEUR && (relie[Y * W + X] === 1 || c.etat === ETATS_FLOCON.perdu)) return true;
    }
    return false;
  }
  // la rangée dit alors où en est le corps, et la feuille perd la phrase et son conseil ; ses chiffres, ceux du pouls, restent
  function retirer() {
    const f = modele.feuille; dit = null; modele.cause = null; modele.texte = etat.texte; modele.ton = 'etat';
    if (f !== null) modele.feuille = { vu: f.vu.slice(enTete), pourquoi: f.pourquoi }; modele.version++;
  }

  function feuille(vue) {
    const a = R[0], b = R[1], x = a.part, sel = vue.autodigestion[0], vu = [], gros = l => l.filter(q => q[1] >= 1).sort((p, q) => q[1] - p[1]);
    if (modele.cause !== null) vu.push(...phraseCause(modele.cause, vue.jetons[JE_LIBRES], nombreEpingles(vue)).filter(t => t !== ''));
    enTete = vu.length;
    if (etat !== AUCUN && dansLeSens(modele.cause, etat.e)) vu.push(`${etat.texte}.`);
    const suite = b.p === a.p - 1 && a.bon, dT = a.tresors - b.tresors;
    if (suite && !a.frappe && a.s >= 1 && a.net > NEUTRE && dT > -TRESOR_BOUGE) vu.push(partageGain(a.s, Math.min(a.s, rnd(dT)), a.tresors > a.tresor));
    if (modele.tresor >= SENS_TRESOR.reste && gagne(a) && a.phi <= CONCENTRATION_PUITS) vu.push(TRESOR_SEC);
    if (suite && pousse && dT <= -TRESOR_BOUGE) vu.push(TRESOR_POUSSEE);
    const flocons = []; for (let g = 0; g < CG_NB_FLOCONS; g++) flocons.push([nomFlocon(nomDe(vue, g)), rnd(x[g])]);
    const qui = rivaleSeule(vue, presentes(vue)), avec = echangesAvec(qui), T = ['Revenu', 'Entretien', 'Pertes', 'Échanges'];
    const pertes = [
      [NOMS_PERTES.maigre, -x[F + FA.maigre], lieuFonte(vue, a, -x[F + FA.maigre])], [perteCoupe(rivaleSeule(vue, coupeur) || qui), -x[F + FA.coupeElle], lieuPoint(vue, coupeElle)], [NOMS_PERTES.coupe, -x[F + FA.coupe], lieuPoint(vue, coupe)],
      [NOMS_PERTES.delie, -x[F + FA.delie], -1], [NOMS_PERTES.rendue, -x[F + FA.rendue], -1], [NOMS_PERTES.usure, a.usure, lieuDe(vue, usees, a.usure)], [NOMS_PERTES.isolee, -x[F + FA.isolee], -1],
      [NOMS_PERTES.scalpel, -x[F + FA.scalpel], lieuFrappe(vue, GENRES_ANNONCE.prelevement)], [NOMS_PERTES.lampe, -x[F + FA.lampe], lieuFrappe(vue, GENRES_ANNONCE.lampe)], [NOMS_PERTES.gene, -x[F + FA.gene], -1],
      [NOMS_PERTES.coeurMort, -x[F + FA.coeurMort], -1], [NOMS_PERTES.autre, -x[F + FA.autre], -1], [NOMS_PERTES.coeur, -x[F + FA.coeur], -1], [NOMS_PERTES.trop, -x[F + FA.trop], -1],
    ].map(([quoi, s, lieu]) => [quoi, rnd(s), lieu]);
    modele.feuille = { vu, pourquoi: [
      ligneTerme(T[0], a.termes[0], gros([...flocons, [NOMS_REVENU.sol, rnd(x[F + FA.sol])]])),
      ligneTerme(T[1], a.termes[1], gros([[NOMS_ENTRETIEN.tissu, rnd(a.tissu)], [NOMS_ENTRETIEN.veines, rnd(a.veines)], [NOMS_ENTRETIEN.pompe, rnd(a.pompe)], [NOMS_ENTRETIEN.combat, rnd(a.combat)]])),
      ligneTerme(T[2], a.termes[2], []), ...gros(pertes).map(q => lignePerte(...q)), ...(sel !== 0 ? [ligneAutodigestion(sel)] : []),
      ligneTerme(T[3], a.termes[3], gros([[avec.pris, rnd(x[F + FA.pris])], [avec.cede, rnd(a.cede - a.usure)]])),
    ] };
    modele.version++;
  }

  return { modele, /** Le nom du flocon `numero` (NOMS_FLOCON, ou une direction de textes/gain.js). */ nom: nomDe, trame(vue, neuve) {
    const t = vue.tic, p = Math.floor((t + 1) / POULS);
    if (t < dernier) remettre();
    dernier = t;
    if (lieu === null && vus++ === 0 && t < POULS) { const h = coeurDe(vue); if (h >= 0) depart = floconSous(vue.gisements, vue.coeurs[h + CO_X], vue.coeurs[h + CO_Y]); }
    if (neuve) {
      { const h = coeurDe(vue); if (h >= 0) phi = Math.max(phi, vue.phi[vue.coeurs[h + CO_Y] * vue.W + vue.coeurs[h + CO_X]]); }
      { const x = vue.cheminsPoussee[PP_PAYE]; if (x > 0 && x !== paye) pousse = true; paye = x; }   // (une autre Poussée repart de zéro)
      evenements(vue); if (t % RELEVE === RELEVE - 1) chocsDe(vue);
      if (p >= 1 && p !== R[0].p) {
        relever(vue, p); juger(vue); etat = etatDe();
        modele.texte = dit !== null ? ligneCause(dit.cause) : etat.texte; modele.ton = dit === null ? 'etat' : dit.cause.hausse ? 'hausse' : 'perte';
        modele.tresor = tresor(vue); feuille(vue);
        usees.fill(0); griffes = 0; orgs = 0; coupeur = 0; coupe = coupeElle = null; phi = 0; frappe = false; pousse = false; fonte.fill(0);
      } else if (t % RELEVE === RELEVE - 1) fondre(vue, corpsMarque(vue));
      ordres(vue);
    }
    modele.tresor = tresor(vue);
    if (dit !== null && dementie(vue, dit.cause)) retirer();
  } };
}
