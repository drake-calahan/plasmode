// PLASMODE v2 — le monde logique : une maille de cellules, des arêtes entre voisines, des organismes.
// Ce fichier ne connaît aucune règle du jeu. Il tient l'état (des tableaux typés que les modules de règles déclarent),
// ajoute et retire des cellules, reçoit les commandes, publie les événements, et sait résumer, copier et restaurer
// une partie. Les règles s'installent par-dessus (voir regles.js) : champs, étapes du tic, exécuteurs de commandes.

import { creerAlea, empreinte, bruit, trier } from './alea.js';

// Les 8 voisines d'une cellule, numérotées de sorte que la direction d et la direction d ^ 1 soient opposées :
// 0 Est, 1 Ouest, 2 Sud, 3 Nord, 4 Sud-Est, 5 Nord-Ouest, 6 Sud-Ouest, 7 Nord-Est.
export const VX = [1, -1, 0, 0, 1, -1, -1, 1], VY = [0, 0, 1, -1, 1, -1, 1, -1];
// Chaque cellule possède 4 arêtes, vers les directions paires : k = d >> 1, soit 0 Est, 1 Sud, 2 Sud-Est, 3 Sud-Ouest.
export const LONGUEUR = [1, 1, Math.SQRT2, Math.SQRT2];
export const INVERSE = [1, 1, Math.SQRT1_2, Math.SQRT1_2];
const SEL_LONGUEUR = 0x2545F491;   // sel du tirage des longueurs (pour ne pas recopier un autre bruit de la même graine)
export const ORGANISMES_MAX = 4;

/**
 * Crée un monde vide, bordé de murs. Les règles s'installent ensuite, puis les organismes se créent.
 * `bruitLongueur` (b, de 0 à moins de 1) : la longueur de chaque arête est multipliée par un facteur tiré une fois, à la
 * graine, dans [1 − b, 1 + b] ; il casse l'anisotropie de la maille carrée (des veines alignées sur les axes et les
 * diagonales). 0 par défaut : longueurs exactes, 1 et √2.
 * @param {{ largeur: number, hauteur: number, graine?: number, nutriments?: number, dt?: number, bruitLongueur?: number }} o
 */
export function creerMonde({ largeur, hauteur, graine = 1, nutriments = 1, dt = 0.1, bruitLongueur = 0, notions = null, ordres = null, succession = false }) {
  const L = largeur | 0, H = hauteur | 0, N = L * H, K = nutriments;
  if (L < 3 || H < 3) throw new RangeError('monde : la maille doit faire au moins 3 × 3 cellules');
  // (de 1 à 4, comme parametres() : un monde qu'aucun organisme ne pourrait habiter est refusé dès sa création)
  if (!(Number.isInteger(K) && K >= 1 && K <= 4)) throw new RangeError(`monde : de 1 à 4 nutriments (${nutriments})`);
  if (!(typeof bruitLongueur === 'number' && bruitLongueur >= 0 && bruitLongueur < 1)) throw new RangeError('monde : bruitLongueur va de 0 à moins de 1');
  if (notions !== null && !(Array.isArray(notions) && notions.every(n => typeof n === 'string'))) throw new TypeError('monde : notions est une liste de noms, ou null');
  if (ordres !== null && !(Array.isArray(ordres) && ordres.every(n => typeof n === 'string'))) throw new TypeError('monde : ordres est une liste de noms, ou null');
  if (typeof succession !== 'boolean') throw new TypeError('monde : succession est un booléen');
  const monde = {
    L, H, N, K, dt, graine: graine | 0, tic: 0, bruitLongueur,
    // notions ouvertes par le lieu ou la scène (cahier du jalon 1, § 3.4 : les commandes d'une notion fermée sont refusées,
    // commandes.js) ; null : toutes celles que les règles connaissent (scènes d'essai et outils). Une donnée de la partie,
    // comme la graine : ni sauvegardée ni restaurée
    notions: notions === null ? null : Object.freeze(notions.slice()),
    // ordres qu'un Appel peut porter dans ce lieu (sprint S1, docs/v2/s1/SPEC.md § 2.6 : la donnée `ordres`) ; null : ceux des
    // notions ouvertes (commandes.js, ordreValide). Une donnée de la partie, comme les notions : ni sauvegardée ni restaurée
    ordres: ordres === null ? null : Object.freeze(ordres.slice()),
    // succession d'un cœur provisoire (décision 63 e du cahier du J3 ; lieux/regle.js) : portée par les lieux qui la
    // déclarent (succession: true, les quatre de l'acte I), fermée ailleurs. Une donnée de la partie, comme les notions :
    // ni sauvegardée ni restaurée
    succession,
    voisin: Int32Array.from(VX, (vx, d) => vx + L * VY[d]),   // décalage d'indice vers la voisine d
    // composantes horizontale et verticale de ce décalage : un pas (une arête) de i dans la direction d est fermé si la
    // cellule i + pasX[d] ou i + pasY[d] est un mur — pour une diagonale, ses deux cellules de coin (un mur en
    // diagonale ne se traverse pas par les coins) ; pour une direction droite, la voisine elle-même ou i
    pasX: Int32Array.from(VX), pasY: Int32Array.from(VY, vy => L * vy),
    // géométrie des arêtes (arête 4·i + k), tirée de la graine et de bruitLongueur : jamais sauvegardée, recalculée
    facteurLongueur: new Float64Array(4 * N),   // facteur de longueur, dans [1 − b, 1 + b]
    inverseLongueur: new Float64Array(4 * N),   // 1 / longueur : la conductance d'une veine est D / longueur
    demiLongueur: new Float64Array(4 * N),      // longueur / 2 : le volume d'une veine est √D · longueur / 2 par cellule
    champs: [], champsOrganisme: [],                           // registres des tableaux d'état
    // noms des tableaux de travail (monde.travail) qu'un tic laisse au suivant (travailGarde) : sauvegardés et restaurés,
    // hors de l'empreinte
    gardes: [],
    organismes: [null],                                        // l'organisme d'identifiant id est organismes[id]
    etat: {},                                                  // état simple (nombres, textes, listes) des modules et du lieu
    // état simple du J2 (cahier du jalon 2, § 3.7 ; corps.js, installerEtatJ2) : à part de etat, pour que l'empreinte
    // d'un monde dont tout l'état du J2 est à sa valeur de chargement reste celle du J1 (voir empreinteMonde)
    etatJ2: {},
    // points d'appel des règles du J2 (cahier du jalon 2, § 3.11 ; regles.js) : posés une fois par installerRegles, puis
    // gelés ; null avant
    appels: null,
    alea: creerAlea(graine),
    // matière : ce qui a été brûlé (entretien), ce que le lieu a apporté en cours de partie, par nutriment
    brule: new Float64Array(K), apporte: new Float64Array(K), comptes: [],
    // commandes et événements
    attente: listeObjets(), journal: listeObjets(), evenements: listeObjets(),
    // ce que les règles installent (jamais sauvegardé : réinstallé à l'identique)
    etapes: [], executeurs: Object.create(null), naissances: [], deces: [], restaurations: [], copies: [], installe: [], passage: [],
    // crochet de la rotation, pour les essais seulement (jamais sauvegardé) : sens 1 ou -1 (ordre de service inversé),
    // décalage entier ; aucun résultat ne doit en dépendre (cahier du jalon 1, § 7.4, tâche 6 : voir ordre)
    sensRotation: 1, decalageRotation: 0,
  };
  // la première étape du tic applique les commandes en attente ; sa période est 1 tant que la file n'est pas vide, et
  // A_LA_DEMANDE sinon (voir avancer)
  monde.etapeCommandes = { nom: 'commandes', fonction: appliquerCommandes, periode: A_LA_DEMANDE, phase: -1 };
  monde.etapes.push(monde.etapeCommandes);
  champ(monde, 'mur', { type: Uint8Array, vivant: false });
  champ(monde, 'proprio', { type: Uint8Array, vivant: false });   // remis à zéro par retirer()
  champ(monde, 'pos', { type: Int32Array, defaut: -1, vivant: false });
  const mur = monde.mur;
  for (let x = 0; x < L; x++) { mur[x] = 1; mur[(H - 1) * L + x] = 1; }
  for (let y = 0; y < H; y++) { mur[y * L] = 1; mur[y * L + L - 1] = 1; }
  calculerLongueurs(monde);
  return monde;
}

/**
 * Longueur de chaque arête : LONGUEUR[k] × facteur, le facteur tiré du bruit fixe de l'arête (graine du monde) dans
 * [1 − b, 1 + b]. Une arête n'est rangée qu'une fois (chez sa cellule de départ) : les deux sens ont la même longueur.
 * Avec b = 0, le facteur vaut exactement 1 et les tables redonnent 1, √2, 1/√2, 1/2 et √2/2 au bit près.
 */
function calculerLongueurs(monde) {
  const b = monde.bruitLongueur, g = monde.graine ^ SEL_LONGUEUR, f = monde.facteurLongueur, inv = monde.inverseLongueur, demi = monde.demiLongueur;
  for (let e = 0; e < 4 * monde.N; e++) {
    const k = e & 3, x = 1 + b * (2 * bruit(e, g) - 1);
    f[e] = x; inv[e] = INVERSE[k] / x; demi[e] = 0.5 * LONGUEUR[k] * x;
  }
}

/**
 * Déclare un tableau d'état du monde : `monde[nom]`. À appeler pendant l'installation des règles.
 * @param {object} monde
 * @param {string} nom
 * @param {{ type?: Function, par?: 'cellule' | 'arete', nutriment?: boolean, defaut?: number, vivant?: boolean }} [o]
 *   par : une valeur par cellule (N) ou par arête (4·N). nutriment : un tableau par nutriment (`monde[nom][k]`).
 *   vivant : le champ appartient à la cellule vivante ; il revient à `defaut` quand elle meurt (pour une arête :
 *   quand l'une de ses deux cellules meurt). Mettre false pour ce qui appartient au sol (murs, gisements, mucus).
 */
export function champ(monde, nom, { type = Float64Array, par = 'cellule', nutriment = false, defaut = 0, vivant = true, j2 = false, j3 = false } = {}) {
  if (nom in monde) throw new Error(`monde : le champ « ${nom} » existe déjà`);
  if (monde.organismes.length > 1) throw new Error('monde : les champs se déclarent avant de créer les organismes');
  const taille = par === 'arete' ? 4 * monde.N : monde.N;
  const creer = () => { const t = new type(taille); if (defaut) t.fill(defaut); return t; };
  // (defineProperty plutôt que monde[nom] = … : V8 range en dictionnaire, lent à lire dans chaque boucle du tic, un objet
  // qui reçoit trop de propriétés par une clé calculée ; 73 propriétés y suffisaient avec les champs du cap continu)
  Object.defineProperty(monde, nom, { value: nutriment ? Array.from({ length: monde.K }, creer) : creer(), writable: true, enumerable: true, configurable: true });
  // j2 : un champ du J2 (cahier du jalon 2, § 3.7) ; l'empreinte ne le compte que s'il s'écarte de sa valeur par défaut, et
  // un état creux de versionEtat 1 (J1) ne le porte pas (src/jeu/creux.js)
  // j3 : un champ de l'acte II (cahier du jalon 3, partie 1 § 5.2), compté comme un champ du J2 (j2 implicite) ; un état
  // du J1 ou du J2 (instantané sans lui, état creux de version 1 à 3) ne le porte pas, et il prend sa valeur de chargement
  monde.champs.push({ nom, par, nutriment, defaut, vivant, j2: j2 || j3, j3 });
  return monde[nom];
}

/**
 * Déclare que `monde.travail[nom]` (un tableau typé de N valeurs, ou une liste de K tels tableaux, un par nutriment), écrit
 * par une étape du tic, est lu au tic suivant : c'est de l'état, que la sauvegarde garde (état creux de version 3,
 * src/jeu/creux.js), qu'instantane copie et que restaurer remet (à 0 quand l'état ne le porte pas : version 1 ou 2).
 * L'empreinte ne le lit pas (les journaux enregistrés gardent les leurs). Décision 91 a du cahier du jalon 2 : `sK`.
 */
export function travailGarde(monde, nom) {
  const t = monde.travail && monde.travail[nom];
  const ok = x => ArrayBuffer.isView(x) && x.length === monde.N;
  if (!(ok(t) || (Array.isArray(t) && t.length === monde.K && t.every(ok)))) throw new TypeError(`monde : travail « ${nom} » n'est ni un tableau de N valeurs ni K tels tableaux`);
  if (monde.gardes.includes(nom)) throw new Error(`monde : le travail « ${nom} » est déjà gardé`);
  monde.gardes.push(nom);
}

/** Propriétés que creerOrganisme donne à tout organisme : aucun champ déclaré ne peut porter l'un de ces noms. */
const CHAMPS_DE_L_ORGANISME = ['id', 'nom', 'joueur', 'P', 'etat', 'etatJ2', 'liste', 'n'];

/**
 * Déclare un tableau d'état propre à chaque organisme : `organisme[nom]`. Par défaut une valeur par cellule de la maille ;
 * `taille` : un tableau de taille fixe (par exemple une table de pistes), créé avec l'organisme, sauvegardé et restauré
 * comme les autres.
 */
export function champOrganisme(monde, nom, { type = Float64Array, defaut = 0, taille = monde.N, j2 = false, j3 = false, s1 = false } = {}) {
  if (monde.organismes.length > 1) throw new Error('monde : les champs se déclarent avant de créer les organismes');
  if (monde.champsOrganisme.some(c => c.nom === nom)) throw new Error(`monde : le champ d'organisme « ${nom} » existe déjà`);
  if (CHAMPS_DE_L_ORGANISME.includes(nom)) throw new Error(`monde : « ${nom} » est un nom réservé de l'organisme`);
  if (!Number.isInteger(taille) || taille < 1) throw new RangeError(`monde : taille du champ d'organisme « ${nom} » invalide`);
  // j3 : un champ d'organisme de l'acte II (cahier du jalon 3, partie 1 § 5.2 : retenue), compté comme un champ du J2 (j2
  // implicite) ; un état du J1 ou du J2 (instantané sans lui, état creux de version 1 à 3) ne le porte pas
  // s1 : un champ du sprint S1 (docs/v2/s1/SPEC.md § 2), compté comme un champ de l'acte II (j3 implicite) ; un état
  // d'avant S1 (instantané sans lui, état creux de version 1 à 5) ne le porte pas
  monde.champsOrganisme.push({ nom, type, defaut, taille, j2: j2 || j3 || s1, j3: j3 || s1, s1 });
}

/** Ajoute une étape au tic. `periode` : une fois tous les `periode` tics (10 = une fois par seconde), au tic de reste `phase`. */
export function etape(monde, nom, fonction, { periode = 1, phase = 0 } = {}) { monde.etapes.push({ nom, fonction, periode, phase }); }
/** Enregistre la fonction qui applique les commandes de ce type : `fonction(monde, commande)`. */
export function executeur(monde, type, fonction) { if (monde.executeurs[type]) throw new Error(`monde : la commande « ${type} » a déjà un exécuteur`); monde.executeurs[type] = fonction; }
/** `fonction(monde, organisme, i)` appelée après la naissance de la cellule i (ses arêtes n'ont pas encore de valeur). */
export function aLaNaissance(monde, fonction) { monde.naissances.push(fonction); }
/** `fonction(monde, organisme, i)` appelée juste avant que la cellule i soit retirée (ses champs sont encore lisibles). */
export function auDeces(monde, fonction) { monde.deces.push(fonction); }
/** `fonction(monde)` appelée à la fin de restaurer() : pour refaire ce qui se déduit de l'état (tables, index) sans être sauvegardé. */
export function apresRestauration(monde, fonction) { monde.restaurations.push(fonction); }
/**
 * `fonction(monde)` appelée à la fin de copierMondeDans (jumelle du J2) : ce qui se déduit de l'état sans être copié et
 * que la copie en place doit refaire (caches, files de travail), sans allocation ; une fonction d'après restauration qui
 * remet l'état en forme (objets neufs) n'en est pas.
 */
export function apresCopie(monde, fonction) { monde.copies.push(fonction); }
/** Déclare un compte de matière : `total(monde, k)` renvoie la quantité du nutriment k qu'il détient. */
export function compte(monde, nom, total) { monde.comptes.push({ nom, total }); }

/**
 * Crée un organisme. `parametres` : ses constantes de croissance (issues de son génome). `etat` : son état simple.
 * @returns l'organisme : { id, nom, joueur, P, etat, liste, n } plus ses champs déclarés.
 */
export function creerOrganisme(monde, { nom = '', joueur = false, parametres = {}, etat = {} } = {}) {
  const id = monde.organismes.length;
  if (id > ORGANISMES_MAX) throw new RangeError(`monde : pas plus de ${ORGANISMES_MAX} organismes`);
  const org = { id, nom, joueur, P: parametres, etat, etatJ2: {}, liste: new Int32Array(monde.N), n: 0 };
  for (const c of monde.champsOrganisme) { const t = new c.type(c.taille); if (c.defaut) t.fill(c.defaut); org[c.nom] = t; }
  // l'état simple du J2 de l'organisme, à sa valeur de chargement (corps.js, installerEtatJ2)
  if (monde.neutreJ2) org.etatJ2 = monde.neutreJ2.organisme(org);
  monde.organismes.push(org);
  return org;
}

/**
 * Rend « variables » pour l'optimiseur les champs simples (nombres, booléens) de l'objet `o`, en écrivant une autre
 * valeur puis la sienne ; rend `o`. V8 tient pour constant un champ qui n'a jamais été réécrit, et désoptimise le code
 * qui l'a lu le jour où il change : la première mort d'une cellule (org.etat.mortes), au bout de plusieurs minutes,
 * désoptimisait ainsi le bilan (consigne 10 c). À appeler sur l'état neuf des organismes et des gisements.
 */
export function variables(o) {
  for (const cle of Object.keys(o)) {
    const v = o[cle];
    if (typeof v === 'number') { o[cle] = v + 1; o[cle] = v; } else if (typeof v === 'boolean') { o[cle] = !v; o[cle] = v; }
  }
  return o;
}

/**
 * Le pas de la cellule i vers sa voisine de direction d est-il ouvert ? La voisine n'est ni un mur ni une cellule d'un
 * autre organisme que celui de i et, pour une diagonale, aucune de ses deux cellules de coin n'en est une : une cellule
 * d'un autre organisme est un obstacle, comme un mur (cahier § 3.1 ; consigne 10 d pour les murs), si bien que deux
 * corps ne se croisent pas par les coins. Vaut pour tout ce qui passe d'une cellule à sa voisine : arêtes du transport
 * et des veines, croissance, onde du pouls, partage de la matière d'une morte, cœur, morceaux. (Les distances de
 * l'attrait ne contournent que les murs : intention.js.)
 */
export function ouverte(monde, i, d) {
  const mur = monde.mur, proprio = monde.proprio, id = proprio[i], a = i + monde.pasX[d], b = i + monde.pasY[d], pa = proprio[a], pb = proprio[b];
  return (mur[i + monde.voisin[d]] | mur[a] | mur[b] | ((pa !== 0) & (pa !== id)) | ((pb !== 0) & (pb !== id))) === 0;
}

/**
 * La cellule i vient d'être prise par l'organisme `id` : chacune des quatre diagonales dont elle est une cellule de coin
 * se ferme si ses deux bouts sont à un même autre organisme (ouverte), et ses champs d'arête reviennent à leur valeur
 * par défaut : la veine est coupée, comme celles d'une cellule morte (retirer). Rouverte, la diagonale repart de zéro.
 * Sans branche et sans lire de nombre à virgule (une naissance reste longtemps interprétée) : fill écrit 0 ou 1 valeur.
 */
function fermerCoins(monde, i, id) {
  const { proprio, L, champs, K } = monde;
  const pO = proprio[i - 1], pE = proprio[i + 1], pN = proprio[i - L], pS = proprio[i + L];
  // les quatre diagonales qui ont i pour coin : Sud-Est de i − 1 (vers i + L), Sud-Ouest de i + 1 (vers i + L),
  // Sud-Est de i − L (vers i + 1), Sud-Ouest de i − L (vers i − 1) ; (une cellule n'est jamais au bord : murs)
  const f1 = (pO === pS) & (pO !== 0) & (pO !== id), e1 = 4 * (i - 1) + 2;
  const f2 = (pE === pS) & (pE !== 0) & (pE !== id), e2 = 4 * (i + 1) + 3;
  const f3 = (pN === pE) & (pN !== 0) & (pN !== id), e3 = 4 * (i - L) + 2;
  const f4 = (pN === pO) & (pN !== 0) & (pN !== id), e4 = 4 * (i - L) + 3;
  for (let c = 0; c < champs.length; c++) {
    const ch = champs[c]; if (ch.par !== 'arete' || !ch.vivant) continue;
    const tableaux = ch.nutriment ? monde[ch.nom] : null, nb = tableaux ? K : 1, v = ch.defaut;
    for (let k = 0; k < nb; k++) {
      const t = tableaux ? tableaux[k] : monde[ch.nom];
      t.fill(v, e1, e1 + f1); t.fill(v, e2, e2 + f2); t.fill(v, e3, e3 + f3); t.fill(v, e4, e4 + f4);
    }
  }
}

/** Indice de l'arête qui relie la cellule i à sa voisine de direction d (0 à 7). */
export function arete(monde, i, d) { return (d & 1 ? 4 * (i + monde.voisin[d]) : 4 * i) + (d >> 1); }

/**
 * Fait naître la cellule i dans l'organisme `org`. Refusé (false) si i n'est pas un entier de la maille (0 à N − 1), ou
 * si la cellule est un mur ou déjà occupée. Les champs de la cellule sont à leur valeur par défaut ; les règles
 * installées les complètent (aLaNaissance). Les diagonales d'un autre organisme dont elle devient un coin se ferment
 * (fermerCoins).
 */
export function ajouter(monde, org, i) {
  if (typeof i !== 'number' || (i | 0) !== i || i < 0 || i >= monde.N || monde.mur[i] || monde.proprio[i]) return false;
  monde.proprio[i] = org.id; monde.pos[i] = org.n; org.liste[org.n++] = i;
  fermerCoins(monde, i, org.id);
  const f = monde.naissances; for (let a = 0; a < f.length; a++) f[a](monde, org, i);
  return true;
}

/** Retire la cellule i de son organisme. Ses champs « vivants » et ceux de ses 8 arêtes reviennent à leur valeur par défaut. */
export function retirer(monde, i) {
  const id = monde.proprio[i]; if (!id) return false;
  const org = monde.organismes[id];
  const f = monde.deces; for (let a = 0; a < f.length; a++) f[a](monde, org, i);
  const p = monde.pos[i], dernier = org.liste[--org.n];
  org.liste[p] = dernier; monde.pos[dernier] = p; monde.pos[i] = -1; monde.proprio[i] = 0;
  const { champs, voisin, K } = monde;
  for (let c = 0; c < champs.length; c++) {
    const ch = champs[c]; if (!ch.vivant) continue;
    const tableaux = ch.nutriment ? monde[ch.nom] : null, nb = tableaux ? K : 1;
    for (let k = 0; k < nb; k++) {
      const t = tableaux ? tableaux[k] : monde[ch.nom];
      if (ch.par === 'arete') for (let d = 0; d < 8; d++) t[(d & 1 ? 4 * (i + voisin[d]) : 4 * i) + (d >> 1)] = ch.defaut;
      else t[i] = ch.defaut;
    }
  }
  return true;
}

/**
 * Ordre de passage des organismes pour ce tic : il tourne d'un cran à chaque tic (au tic t, le a-ième servi est
 * 1 + (t + a) mod n), pour qu'aucun ne soit toujours servi le premier. Aucun résultat n'en dépend (cahier du jalon 1,
 * § 7.4, tâche 6) : chaque étape lit l'état du début de l'étape, et toute somme sur les organismes se fait par numéro
 * croissant ; le crochet des essais (monde.sensRotation, monde.decalageRotation) inverse ou décale cet ordre pour le
 * vérifier. Sans second argument, le même tableau est réutilisé d'un appel à l'autre (aucune allocation).
 */
export function ordre(monde, sortie = monde.passage) {
  const n = monde.organismes.length - 1, t = monde.tic + monde.decalageRotation, inverse = monde.sensRotation < 0;
  if (sortie.length !== n) sortie.length = n;   // ne réalloue que si le nombre d'organismes a changé
  for (let a = 0; a < n; a++) sortie[a] = monde.organismes[1 + ((t + (inverse ? n - 1 - a : a)) % n + n) % n];
  return sortie;
}

// ---------------------------------------------------------------- commandes et événements

/**
 * Soumet une commande ({ type, org, … }). Elle s'appliquera au début du prochain tic, dans l'ordre de soumission, et
 * sera gardée dans le journal : graine + journal suffisent à rejouer la partie. La file en garde une copie en données
 * simples (`donneesSimples`) : l'objet soumis peut changer ensuite, et ni une boucle, ni un BigInt, ni un accesseur
 * n'entrent dans la file, le journal ou un instantané. Ne lève jamais (cahier du jalon 1, § 7.4, tâche 10) : une commande
 * qui n'est pas un objet entre dans la file comme un objet vide, et une commande sans type (son type n'est pas une
 * chaîne propre et énumérable) y entre telle quelle ; au tic, elles sont refusées « commande inconnue ».
 */
export function soumettre(monde, commande) {
  // le type est lu sur la copie, donc sur les propriétés propres et énumérables de la commande, chacune lue une fois
  // (un type hérité ou non énumérable n'est pas un type : la copie ne le garderait pas)
  let copie = {};
  if (commande !== null && typeof commande === 'object') { try { copie = donneesSimples(commande); } catch { copie = {}; } }
  monde.attente.push(copie);
  monde.etapeCommandes.periode = 1;
}

/**
 * (défaut 4 de T2b-2) Ôte de la file la dernière commande égale à `commande`, soumise et pas encore jouée ; rend vrai si elle y était. Un ordre
 * repris avant son tic n'a jamais existé : la partie d'après est, à l'octet, celle où il n'a pas été donné. Ne lève jamais.
 */
export function retirerCommande(monde, commande) {
  const voulue = JSON.stringify(donneesSimples(commande)), attente = monde.attente;
  for (let k = attente.length - 1; k >= 0; k--) {
    if (JSON.stringify(attente[k]) !== voulue) continue;
    attente.splice(k, 1); suivreFile(monde);
    return true;
  }
  return false;
}

/**
 * Copie d'une commande en données simples : chaque champ propre et énumérable qui est une chaîne, un booléen ou un
 * nombre fini est gardé ; tout autre valeur (objet, tableau, fonction, BigInt, nombre non fini, accesseur qui lève)
 * devient null, que l'exécuteur refuse comme une valeur invalide. Une clé « __proto__ » est ignorée. Seule exception, le champ
 * `jalons` d'une Route (sprint S1, § 2.8), une petite liste de points : pointsSimples.
 */
function donneesSimples(commande) {
  const copie = {};
  for (const cle of Object.keys(commande)) {
    if (cle === '__proto__') continue;
    let v; try { v = commande[cle]; } catch { v = null; }
    copie[cle] = typeof v === 'string' || typeof v === 'boolean' || (typeof v === 'number' && Number.isFinite(v)) ? v : cle === 'jalons' ? pointsSimples(v) : null;
  }
  return copie;
}
/**
 * Une copie neuve d'une liste de POINTS_MAX points au plus, chacun un couple de nombres finis ; null pour toute autre valeur (un
 * accesseur qui lève compris). La file, le journal et une sauvegarde n'en gardent que des nombres.
 */
export function pointsSimples(v) {
  try {
    if (!Array.isArray(v) || v.length > POINTS_MAX) return null;
    const copie = [];
    for (let a = 0; a < v.length; a++) {
      const p = v[a];
      if (!Array.isArray(p) || p.length !== 2) return null;
      const x = p[0], y = p[1];
      if (!(typeof x === 'number' && typeof y === 'number' && Number.isFinite(x) && Number.isFinite(y))) return null;
      copie.push([x, y]);
    }
    return copie;
  } catch { return null; }
}
const POINTS_MAX = 8;

/**
 * Range par numéro d'organisme croissant (champ `org`), sur place et sans changer l'ordre de deux événements du même
 * organisme, les événements publiés depuis l'indice `e0` : une étape qui sert les organismes dans l'ordre de la rotation
 * publie ainsi dans le même ordre quel que soit l'ordre de service (cahier du jalon 1, § 7.4, tâche 6).
 */
export function rangerAnnonces(monde, e0) {
  const ev = monde.evenements;
  for (let a = e0 + 1; a < ev.length; a++) { const x = ev[a]; let b = a - 1; while (b >= e0 && ev[b].org > x.org) { ev[b + 1] = ev[b]; b--; } ev[b + 1] = x; }
}

/** Publie un événement ({ tic, type, … }) que l'interface, le carnet et le son consommeront. */
export function publier(monde, type, donnees) { monde.evenements.push({ tic: monde.tic, type, ...donnees }); }

/**
 * Publie l'événement déjà préparé `e` si `oui` vaut 1, rien s'il vaut 0, sans branche : il est rangé au bout de la
 * liste des événements, ou dans la première case d'une liste écartée qui ne sert qu'à cela (une seule écriture, sur la
 * même sorte de tableau, au même endroit du code). Sert aux annonces rares des étapes périodiques : un chemin jamais pris
 * par une fonction déjà optimisée la désoptimiserait le jour où il l'est (consigne 10 c). Ne publier ainsi un objet
 * qu'une fois. (L'ancienne écriture, ranger au bout puis raccourcir la liste, faisait réallouer son stockage à chaque
 * appel tant que la liste était vide : V8 le libère quand la longueur revient à 0.)
 */
export function publierSi(monde, oui, e) {
  const ev = monde.evenements, p = (oui | 0) === 1, liste = p ? ev : ECARTES, i = p ? ev.length : 0;
  liste[i] = e;
}
const ECARTES = listeObjets();

/**
 * Un tableau vide fait pour recevoir des objets (V8 : éléments quelconques dès le départ), avec les objets de `depuis`.
 * Un tableau créé vide (`[]`) change de forme quand il reçoit son premier objet, et le code optimisé qui le lit est
 * désoptimisé : la première commande (file d'attente, journal) ou la première intention d'une partie, au bout de
 * plusieurs minutes, désoptimisait ainsi tout le tic (consigne 10 c). La liste des événements et celle de publierSi ont
 * aussi cette forme : la première vraie annonce ne désoptimise pas publierSi.
 */
export function listeObjets(depuis = []) { const t = [null]; t.length = 0; for (let a = 0; a < depuis.length; a++) t.push(depuis[a]); return t; }

/**
 * Avance la partie d'un tic : chaque étape, dans l'ordre d'installation ; la première applique les commandes en
 * attente. Elle est appelée, comme les autres, par l'appel commun de la boucle, qui en voit passer des dizaines : la
 * première commande d'une partie, souvent tardive, n'y est pas un appel jamais vu, qui désoptimiserait avancer() (consigne
 * 10 c). Sa période dit si la file a quelque chose : 1, ou A_LA_DEMANDE (un tic n'a jamais le reste -1).
 */
export function avancer(monde) {
  const etapes = monde.etapes, tic = monde.tic;
  for (let a = 0; a < etapes.length; a++) { const e = etapes[a]; if (e.periode === 1 || tic % e.periode === e.phase) e.fonction(monde); }
  monde.tic = tic + 1;
}
/** Période d'une étape qui ne joue qu'à la demande (avec la phase -1 : jamais d'elle-même ; voir avancer). */
export const A_LA_DEMANDE = 0x3fffffff;

/**
 * Applique les commandes en attente, dans l'ordre de soumission, et les garde au journal (avec leur tic). Une commande
 * qu'aucune règle ne sait appliquer (type inconnu, ou qui n'est pas une chaîne) est refusée à son rang : `refus`
 * { commande (son type, ou null), org : 0, raison : 'commande inconnue', code : 4, epingle : 0 } (le code du cahier du
 * jalon 1, § 3.6 ; commandes.js, RAISONS), sans exception. Si un exécuteur lève (une erreur de programmation), les
 * commandes déjà appliquées (et la sienne, gardée au journal) quittent la file : aucune ne s'applique deux fois.
 */
function appliquerCommandes(monde) {
  const attente = monde.attente, executeurs = monde.executeurs;
  let a = 0;
  try {
    for (; a < attente.length; a++) {
      const c = attente[a], type = typeof c.type === 'string' ? c.type : null, f = type === null ? undefined : executeurs[type];
      monde.journal.push({ ...c, tic: monde.tic });
      if (f === undefined) publier(monde, 'refus', { commande: type, org: 0, raison: 'commande inconnue', code: REFUS_COMMANDE_INCONNUE, epingle: 0 });
      else f(monde, c);
    }
  } catch (e) {
    const reste = attente.length - a - 1;
    for (let b = 0; b < reste; b++) attente[b] = attente[a + 1 + b];
    attente.length = reste; suivreFile(monde);
    throw e;
  }
  attente.length = 0; suivreFile(monde);
}
/** Code de la raison « commande inconnue » d'un refus (cahier du jalon 1, § 3.6). */
export const REFUS_COMMANDE_INCONNUE = 4;

/** La période de l'étape des commandes suit la file : 1 si elle a quelque chose, A_LA_DEMANDE sinon (voir avancer). */
function suivreFile(monde) { monde.etapeCommandes.periode = monde.attente.length > 0 ? 1 : A_LA_DEMANDE; }

// ---------------------------------------------------------------- matière

/** Quantité totale du nutriment k dans le monde, plus ce qui a été brûlé, moins ce qui a été apporté : constante d'une partie. */
export function matiere(monde, k) {
  let s = monde.brule[k] - monde.apporte[k];
  for (const c of monde.comptes) s += c.total(monde, k);
  return s;
}

// ---------------------------------------------------------------- résumer, copier, restaurer

// copie profonde de l'état simple ; un objet est rendu sous forme littérale ({ ...o }) pour que le moteur JavaScript
// le range en propriétés rapides (un objet rempli clé par clé devient un dictionnaire, lent à lire dans les boucles) ;
// une liste de nombres est rangée « à virgule » (une liste d'entiers qui reçoit son premier nombre à virgule change de
// représentation, et les fonctions optimisées qui l'écrivent sont désoptimisées)
const copie = v => {
  if (ArrayBuffer.isView(v)) return v.slice();
  if (Array.isArray(v)) {
    if (v.length > 0 && v.every(x => typeof x === 'number')) { const t = Array.from(v, () => 0.5); for (let a = 0; a < v.length; a++) t[a] = v[a]; return t; }
    return v.map(copie);
  }
  if (v && typeof v === 'object') { const o = {}; for (const k of Object.keys(v)) o[k] = copie(v[k]); return { ...o }; }
  return v;
};

// Une valeur de l'état simple du J2 est-elle à sa valeur de chargement `t` ? Sans valeur de chargement (une entrée qu'un
// lieu ajoute, comme le drapeau sansTache d'un gisement), une valeur est neutre si elle est nulle : 0, faux, null, texte
// vide, ou une liste, un tableau typé, un objet dont toutes les valeurs le sont.
function neutre(v, t) {
  if (v === t) return true;
  if (v !== null && typeof v === 'object') {
    if (Array.isArray(v) || ArrayBuffer.isView(v)) {
      const tl = t !== null && typeof t === 'object' && (Array.isArray(t) || ArrayBuffer.isView(t)) ? t : null;
      const n = Math.max(v.length, tl ? tl.length : 0);
      for (let a = 0; a < n; a++) if (!neutre(v[a], tl ? tl[a] : undefined)) return false;
      return true;
    }
    const to = t !== null && typeof t === 'object' && !Array.isArray(t) ? t : null;
    for (const k of Object.keys(v)) if (!neutre(v[k], to ? to[k] : undefined)) return false;
    if (to) for (const k of Object.keys(to)) if (!(k in v) && !neutre(undefined, to[k])) return false;
    return true;
  }
  if (t === undefined) return v === 0 || v === false || v === null || v === undefined || v === '';
  if (t !== null && typeof t === 'object') return neutre(t, undefined) && neutre(v, undefined);
  return false;
}
function tableauNeutre(t, defaut) { for (let a = 0; a < t.length; a++) if (t[a] !== defaut) return false; return true; }
// un champ déclaré j2 : neutre s'il est partout à sa valeur par défaut ; un champ par nutriment (une liste de tableaux,
// mtEcart du J3) l'est si chacun de ses tableaux l'est (J3-02, lot C1)
function champNeutre(c, t) {
  if (!c.nutriment) return tableauNeutre(t, c.defaut);
  for (let k = 0; k < t.length; k++) if (!tableauNeutre(t[k], c.defaut)) return false;
  return true;
}
// Les parties du J2 que l'empreinte compte : chaque clé de l'état simple du J2 qui n'est pas à sa valeur de chargement, et
// chaque champ du J2 qui n'est pas partout à sa valeur par défaut, en entier, sous son nom.
function partiesJ2(etatJ2, modele, parties) {
  // (sprint S1, § 2.17 : le budget du pouls se déduit du reste, aucune règle ne le lit ; hors de l'empreinte, il laisse aux
  // journaux d'avant S1 les leurs. Ses propres essais : tests/pouls-s1.test.mjs. Décision 194 b et d : les comptes du gain (comptes.js) et le relevé des coups du
  // joueur (coups.js) de même ; tests/comptes-194.test.mjs, tests/coups-194.test.mjs)
  for (const k of trier(Object.keys(etatJ2), c => c)) if (k !== 'budget' && k !== 'comptes' && k !== 'coups' && !neutre(etatJ2[k], modele ? modele[k] : undefined)) parties.push(k, k === 'prise' ? priseEmpreinte(etatJ2[k]) : etatJ2[k]);
}
// (décision 101 e du J3, lot R5) la prise par paire (5 nombres, indice = l'organisme qui a pris) entre à l'empreinte comme
// le nombre du J2 quand seul le joueur (indice 1) a pris, le seul cas d'une partie du J2 : les journaux du J2 gardent
// leurs empreintes (relevés des batteries, J2-38) ; sinon, la liste entière
function priseEmpreinte(p) {
  if (typeof p === 'number' || p === null || typeof p !== 'object' || p.length === undefined) return p;
  for (let a = 0; a < p.length; a++) if (a !== 1 && p[a] !== 0) return p;
  return p[1];
}

/**
 * Résume tout l'état du monde en un entier de 32 bits : deux parties identiques ont la même empreinte à chaque tic.
 * L'état du J2 (cahier du jalon 2, § 3.7 : champs déclarés j2, monde.etatJ2, org.etatJ2) y entre partie par partie, dès
 * qu'une partie s'écarte de sa valeur de chargement : un monde dont tout l'état du J2 est à cette valeur a l'empreinte du
 * J1, et les journaux du J1 se rejouent à l'identique (Choix du lot 0a, tâche 1).
 */
export function empreinteMonde(monde) {
  const parties = [monde.tic, monde.alea.etat, monde.brule, monde.apporte, monde.etat];
  const j2 = [];
  for (const c of monde.champs) {
    if (c.j2) { const t = monde[c.nom]; if (!champNeutre(c, t)) j2.push(c.nom, ...(c.nutriment ? t : [t])); continue; }
    if (c.nutriment) parties.push(...monde[c.nom]); else parties.push(monde[c.nom]);
  }
  const modele = monde.neutreJ2;
  partiesJ2(monde.etatJ2, modele ? modele.monde : null, j2);
  for (let id = 1; id < monde.organismes.length; id++) {
    const org = monde.organismes[id], jo = [];
    parties.push(org.n, org.liste.subarray(0, org.n), org.P, org.etat);
    for (const c of monde.champsOrganisme) {
      if (c.j2) { const t = org[c.nom]; if (!tableauNeutre(t, c.defaut)) jo.push(c.nom, t); continue; }
      parties.push(org[c.nom]);
    }
    partiesJ2(org.etatJ2, modele ? modele.organisme(org) : null, jo);
    if (jo.length) j2.push(id, jo);
  }
  if (j2.length) parties.push('etatJ2', j2);
  return empreinte(...parties);
}

// copie en place de la valeur src dans dst (même forme : objets aux mêmes clés, listes, tableaux typés de même longueur) ;
// rend la valeur à garder (dst, rempli, ou src quand c'est un nombre, un texte, un booléen ou null). Une liste qui change
// de longueur est raccourcie sans allocation ; elle n'alloue qu'en grandissant (un objet neuf, copié de src). Un objet qui a un
// champ que src n'a pas (une épingle Relier là où src a un Appel ; décision 165 g) est remplacé par une copie neuve de src : la
// valeur gardée n'a que les champs de src.
function copierDansValeur(dst, src) {
  if (src === null || typeof src !== 'object') return src;
  if (ArrayBuffer.isView(src)) { if (dst !== null && ArrayBuffer.isView(dst) && dst.length === src.length) { dst.set(src); return dst; } return src.slice(); }
  if (Array.isArray(src)) {
    if (!Array.isArray(dst)) return copie(src);
    const n = src.length;
    if (dst.length > n) dst.length = n;
    for (let a = 0; a < n; a++) {
      if (a >= dst.length) { dst.push(copie(src[a])); continue; }
      const v = src[a], d = dst[a], r = v === null || typeof v !== 'object' ? v : copierDansValeur(d, v);
      if (r !== d) dst[a] = r;
    }
    return dst;
  }
  if (dst === null || typeof dst !== 'object' || Array.isArray(dst)) return copie(src);
  for (const cle in dst) if (!(cle in src)) return copie(src);
  // (une valeur égale n'est pas récrite : un nombre à virgule écrit dans un objet y serait mis en boîte, une allocation)
  for (const cle in src) {
    const v = src[cle], d = dst[cle], r = v === null || typeof v !== 'object' ? v : copierDansValeur(d, v);
    if (r !== d) dst[cle] = r;
  }
  return dst;
}

// vrai si v est un objet simple dont les clés propres énumérées sont exactement K, dans cet ordre (sans allocation)
function memesCles(v, K) {
  if (v === null || typeof v !== 'object' || Array.isArray(v) || ArrayBuffer.isView(v)) return false;
  let i = 0;
  for (const cle in v) { if (i >= K.length || cle !== K[i]) return false; i++; }
  return i === K.length;
}

// Un copieur compilé pour la forme de `exemple` (un objet de l'état simple) : du code qui lit et écrit chaque clé connue
// par son nom, de sorte que le moteur copie les nombres à virgule sans les mettre en boîte (une lecture par une clé
// variable, elle, alloue). Une forme différente (clé ajoutée ou retirée, liste d'une autre longueur pour une liste
// d'objets) passe par copierDansValeur, et le copieur se signale à recompiler (copieur.aRecompiler). Sans Function
// (politique de sécurité du navigateur), tout passe par copierDansValeur.
function compilerCopieur(exemple) {
  const consts = [], fonctions = [], etat = { aRecompiler: false };
  const lit = JSON.stringify;
  function fonction(v) {
    const i = fonctions.length;
    fonctions.push('');
    fonctions[i] = `function f${i}(d, s) {\n${corps(v)}return d;\n}\n`;
    return i;
  }
  // le code qui copie s dans d, de la forme de v (d et s : deux valeurs de cette forme)
  function corps(v) {
    if (Array.isArray(v)) {
      if (v.length > 0 && v.every(e => e === null || typeof e !== 'object')) {
        return `if (!Array.isArray(d) || !Array.isArray(s) || d.length !== s.length) return G(d, s);\n` +
          `for (let a = 0; a < s.length; a++) { const x = s[a]; if (d[a] !== x) d[a] = x; }\n`;
      }
      // une liste d'objets de même forme, des null parmi eux (les fiches des gisements, la case 0 à null)
      const objets = v.filter(e => e !== null);
      if (objets.length > 0 && objets.every(e => typeof e === 'object' && !Array.isArray(e) && !ArrayBuffer.isView(e))) {
        const f = fonction(objets[0]);
        return `if (!Array.isArray(d) || !Array.isArray(s) || d.length !== s.length) { R(); return G(d, s); }\n` +
          `for (let a = 0; a < s.length; a++) { const x = s[a], w = d[a]; if (x === null || w === null) { if (w !== x) d[a] = G(w, x); continue; } const r = f${f}(w, x); if (r !== w) d[a] = r; }\n`;
      }
      return `return G(d, s);\n`;
    }
    if (v === null || typeof v !== 'object' || ArrayBuffer.isView(v)) return `return G(d, s);\n`;
    const K = Object.keys(v), k = consts.length; consts.push(K);
    let c = `if (!M(s, C[${k}]) || !M(d, C[${k}])) { R(); return G(d, s); }\n`;
    for (const cle of K) {
      const e = v[cle], q = lit(cle);
      if (e === null || typeof e !== 'object') c += `{ const x = s[${q}]; if (d[${q}] !== x) d[${q}] = (x !== null && typeof x === 'object') ? G(d[${q}], x) : x; }\n`;
      else if (ArrayBuffer.isView(e)) c += `{ const x = s[${q}], w = d[${q}], r = G(w, x); if (r !== w) d[${q}] = r; }\n`;
      else c += `{ const x = s[${q}], w = d[${q}]; if (x === null || typeof x !== 'object' || w === null || typeof w !== 'object') { const r = G(w, x); if (r !== w) d[${q}] = r; } else { const r = f${fonction(e)}(w, x); if (r !== w) d[${q}] = r; } }\n`;
    }
    return c;
  }
  let f;
  try {
    fonction(exemple);
    f = new Function('C', 'G', 'M', 'R', `${fonctions.join('')}return f0;`)(consts, copierDansValeur, memesCles, () => { etat.aRecompiler = true; });
  } catch (e) {
    if (!(e instanceof EvalError)) throw e;
    f = copierDansValeur;
  }
  return { copier: f, etat };
}

// copie src dans dst par le copieur de la case `rang` de la liste `copieurs` (compilé à la première copie, ou recompilé
// quand la forme a changé)
function copierRacine(copieurs, rang, dst, src) {
  let c = copieurs[rang];
  if (c === undefined || c.etat.aRecompiler) { c = compilerCopieur(src); copieurs[rang] = c; }
  return c.copier(dst, src);
}

/**
 * Copie l'état déclaré du monde `src` dans le monde `dst`, de même maille et de mêmes organismes, en place : les champs
 * par .set(), l'état simple valeur par valeur dans ses objets (jumelle du J2 : cahier du jalon 2, § 3.3, copierDans), le
 * travail gardé (travailGarde) par .set() aussi. La file d'attente est copiée, le journal et les événements de dst sont
 * vidés, puis les fonctions d'après copie tournent (apresCopie : caches et files de travail ; celles d'après
 * restauration, qui remettent l'état en forme, n'ont rien à faire sur un état déjà en forme). Rend dst.
 */
export function copierMondeDans(dst, src) {
  if (dst.L !== src.L || dst.H !== src.H || dst.K !== src.K || dst.organismes.length !== src.organismes.length) throw new Error('monde : copie vers un monde d\'une autre maille');
  dst.dt = src.dt; dst.tic = src.tic; dst.alea.etat = src.alea.etat;
  dst.brule.set(src.brule); dst.apporte.set(src.apporte);
  // (les copieurs de chaque racine, rangés par numéro : aucun nom fabriqué, donc aucune allocation, à chaque copie)
  const cp = dst.travail.copieurs ??= { monde: [], P: [], etat: [], etatJ2: [] };
  dst.etat = copierRacine(cp.monde, 0, dst.etat, src.etat); dst.etatJ2 = copierRacine(cp.monde, 1, dst.etatJ2, src.etatJ2);
  const champs = dst.champs;
  for (let c = 0; c < champs.length; c++) {
    const ch = champs[c], a = dst[ch.nom], b = src[ch.nom];
    if (ch.nutriment) for (let k = 0; k < dst.K; k++) a[k].set(b[k]); else a.set(b);
  }
  const co = dst.champsOrganisme;
  for (let id = 1; id < dst.organismes.length; id++) {
    const o = dst.organismes[id], q = src.organismes[id];
    o.P = copierRacine(cp.P, id, o.P, q.P); o.etat = copierRacine(cp.etat, id, o.etat, q.etat);
    o.etatJ2 = copierRacine(cp.etatJ2, id, o.etatJ2, q.etatJ2);
    o.n = q.n; o.liste.set(q.liste);
    for (let c = 0; c < co.length; c++) o[co[c].nom].set(q[co[c].nom]);
  }
  dst.attente = copierDansValeur(dst.attente, src.attente); dst.journal.length = 0; dst.evenements.length = 0;
  // le travail gardé (travailGarde : sK), que le tic suivant lit (décision 91 a)
  const g = dst.gardes;
  for (let a = 0; a < g.length; a++) {
    const x = dst.travail[g[a]], y = src.travail[g[a]];
    if (Array.isArray(x)) for (let k = 0; k < x.length; k++) x[k].set(y[k]); else x.set(y);
  }
  suivreFile(dst);
  const f = dst.copies; for (let a = 0; a < f.length; a++) f[a](dst);
  return dst;
}

/**
 * Copie complète de l'état (à garder en mémoire ou à sauvegarder), en données simples : nombres, textes, booléens,
 * listes et objets, sans tableau typé (les champs deviennent des listes de nombres). Elle passe telle quelle par
 * JSON.stringify et JSON.parse. Les règles installées n'en font pas partie.
 * `{ tableaux: true }` : les champs restent des tableaux typés (des copies), la forme compacte que la sauvegarde encode
 * (src/jeu/sauvegarde.js) ; celle-là ne passe pas par JSON brut. restaurer accepte les deux formes.
 */
export function instantane(monde, { tableaux = false } = {}) {
  const liste = tableaux ? t => t.slice() : t => Array.from(t);
  const champs = {}; for (const c of monde.champs) champs[c.nom] = c.nutriment ? monde[c.nom].map(liste) : liste(monde[c.nom]);
  // le travail gardé (travailGarde) : ce qu'un tic laisse au suivant
  const travail = {}; for (const nom of monde.gardes) { const t = monde.travail[nom]; travail[nom] = Array.isArray(t) ? t.map(liste) : liste(t); }
  const organismes = monde.organismes.slice(1).map(org => {
    const o = { id: org.id, nom: org.nom, joueur: org.joueur, P: copie(org.P), etat: copie(org.etat), etatJ2: copie(org.etatJ2), n: org.n, liste: liste(org.liste.subarray(0, org.n)) };
    for (const c of monde.champsOrganisme) o[c.nom] = liste(org[c.nom]);
    return o;
  });
  return {
    L: monde.L, H: monde.H, K: monde.K, dt: monde.dt, graine: monde.graine, bruitLongueur: monde.bruitLongueur, tic: monde.tic, alea: monde.alea.etat,
    brule: liste(monde.brule), apporte: liste(monde.apporte), etat: copie(monde.etat), etatJ2: copie(monde.etatJ2),
    champs, organismes, attente: copie(monde.attente), journal: copie(monde.journal), travail,
  };
}

/** Lève une erreur claire si `src` n'est pas une liste (ou un tableau typé) de `n` valeurs que `cible` sait garder. */
function verifierListe(src, n, cible, chemin) {
  if (!(Array.isArray(src) || ArrayBuffer.isView(src))) throw new TypeError(`monde : instantané invalide, ${chemin} n'est pas une liste de nombres`);
  if (src.length !== n) throw new RangeError(`monde : instantané invalide, ${chemin} a ${src.length} valeurs au lieu de ${n}`);
  // une valeur est valide si le tableau typé de destination la garde telle quelle (entier du bon intervalle pour un
  // tableau d'entiers, nombre fini pour un tableau à virgule)
  const sonde = new cible.constructor(1);
  for (let i = 0; i < n; i++) {
    const v = src[i]; sonde[0] = v;
    if (!(typeof v === 'number' && Number.isFinite(v) && sonde[0] === v)) throw new RangeError(`monde : instantané invalide, ${chemin}[${i}] = ${v} (${cible.constructor.name})`);
  }
}

/** Vérifie tout l'instantané avant que restaurer ne touche au monde : une erreur claire, et le monde reste tel quel. */
function verifierInstantane(monde, s) {
  if (!s || typeof s !== 'object') throw new TypeError('monde : instantané invalide (pas un objet)');
  if (s.L !== monde.L || s.H !== monde.H || s.K !== monde.K) throw new Error('monde : instantané d\'une autre maille');
  if (!Array.isArray(s.organismes) || s.organismes.length !== monde.organismes.length - 1) throw new Error('monde : instantané d\'un autre nombre d\'organismes');
  const N = monde.N, K = monde.K;
  if (!(Number.isInteger(s.tic) && s.tic >= 0)) throw new RangeError(`monde : instantané invalide, tic = ${s.tic}`);
  if (!(typeof s.dt === 'number' && s.dt > 0 && Number.isFinite(s.dt))) throw new RangeError(`monde : instantané invalide, dt = ${s.dt}`);
  if (!Number.isInteger(s.alea) || !Number.isInteger(s.graine)) throw new RangeError('monde : instantané invalide, graine ou état du générateur');
  if (s.bruitLongueur !== undefined && !(typeof s.bruitLongueur === 'number' && s.bruitLongueur >= 0 && Number.isFinite(s.bruitLongueur))) throw new RangeError(`monde : instantané invalide, bruitLongueur = ${s.bruitLongueur}`);
  verifierListe(s.brule, K, monde.brule, 'brule'); verifierListe(s.apporte, K, monde.apporte, 'apporte');
  if (!s.etat || typeof s.etat !== 'object' || !s.champs || typeof s.champs !== 'object') throw new TypeError('monde : instantané invalide, etat ou champs');
  // état du J2 : absent d'un état du J1 (versionEtat 1), il prend sa valeur de chargement (corps.js, installerEtatJ2)
  if (s.etatJ2 !== undefined && (!s.etatJ2 || typeof s.etatJ2 !== 'object')) throw new TypeError('monde : instantané invalide, etatJ2');
  for (const c of monde.champs) {
    const src = s.champs[c.nom];
    if (src === undefined && c.j2 && (s.etatJ2 === undefined || c.j3)) continue;   // état du J1 (du J2 pour un champ de l'acte II) : valeur de chargement
    if (src === undefined) throw new Error(`monde : instantané invalide, le champ « ${c.nom} » manque`);
    const n = c.par === 'arete' ? 4 * N : N;
    if (c.nutriment) {
      if (!Array.isArray(src) || src.length !== K) throw new RangeError(`monde : instantané invalide, le champ « ${c.nom} » n'a pas ${K} nutriment(s)`);
      for (let k = 0; k < K; k++) verifierListe(src[k], n, monde[c.nom][k], `champs.${c.nom}[${k}]`);
    } else verifierListe(src, n, monde[c.nom], `champs.${c.nom}`);
  }
  const proprio = s.champs.proprio, pos = s.champs.pos;
  s.organismes.forEach((o, a) => {
    const id = a + 1, chemin = `organismes[${a}]`, org = monde.organismes[id];
    if (!o || typeof o !== 'object' || !o.P || typeof o.P !== 'object' || !o.etat || typeof o.etat !== 'object' || (o.etatJ2 !== undefined && (!o.etatJ2 || typeof o.etatJ2 !== 'object'))) throw new TypeError(`monde : instantané invalide, ${chemin}`);
    if (!(Number.isInteger(o.n) && o.n >= 0 && o.n <= N)) throw new RangeError(`monde : instantané invalide, ${chemin}.n = ${o.n}`);
    verifierListe(o.liste, o.n, org.liste, `${chemin}.liste`);
    for (let b = 0; b < o.n; b++) {
      const i = o.liste[b];
      if (!(i >= 0 && i < N) || (proprio && proprio[i] !== id) || (pos && pos[i] !== b)) throw new RangeError(`monde : instantané invalide, ${chemin}.liste[${b}] = ${i} ne dit pas comme proprio et pos`);
    }
    for (const c of monde.champsOrganisme) { if (o[c.nom] === undefined && c.j2 && (o.etatJ2 === undefined || c.j3)) continue; verifierListe(o[c.nom], c.taille, org[c.nom], `${chemin}.${c.nom}`); }
    // les cœurs (coeur.js) : une cellule de la maille, un trésor de K nombres finis et positifs ou nuls
    const coeurs = o.etat.coeurs;
    if (coeurs !== undefined) {
      if (!Array.isArray(coeurs)) throw new TypeError(`monde : instantané invalide, ${chemin}.etat.coeurs n'est pas une liste de cœurs`);
      coeurs.forEach((H, h) => {
        const ch = `${chemin}.etat.coeurs[${h}]`;
        if (!H || typeof H !== 'object') throw new TypeError(`monde : instantané invalide, ${ch} n'est pas un cœur`);
        if (!(Number.isInteger(H.cellule) && H.cellule >= 0 && H.cellule < N)) throw new RangeError(`monde : instantané invalide, ${ch}.cellule = ${H.cellule} : cœur hors de la maille`);
        const t = H.tresor;
        if (!(Array.isArray(t) || ArrayBuffer.isView(t)) || t.length !== K) throw new RangeError(`monde : instantané invalide, ${ch}.tresor : trésor de ${K} nutriment(s) attendu`);
        for (let k = 0; k < K; k++) if (!(typeof t[k] === 'number' && Number.isFinite(t[k]) && t[k] >= 0)) throw new RangeError(`monde : instantané invalide, ${ch}.tresor[${k}] = ${t[k]} : trésor non fini ou négatif`);
      });
    }
  });
  if (!Array.isArray(s.attente) || !Array.isArray(s.journal)) throw new TypeError('monde : instantané invalide, attente ou journal');
  // le travail gardé : absent d'un état d'avant la décision 91 a (il prend alors sa valeur de chargement, 0)
  if (s.travail !== undefined) {
    if (!s.travail || typeof s.travail !== 'object') throw new TypeError('monde : instantané invalide, travail');
    for (const nom of monde.gardes) {
      const src = s.travail[nom], t = monde.travail[nom];
      if (src === undefined) continue;
      if (Array.isArray(t)) {
        if (!Array.isArray(src) || src.length !== t.length) throw new RangeError(`monde : instantané invalide, travail.${nom} n'a pas ${t.length} nutriment(s)`);
        for (let k = 0; k < t.length; k++) verifierListe(src[k], t[k].length, t[k], `travail.${nom}[${k}]`);
      } else verifierListe(src, t.length, t, `travail.${nom}`);
    }
  }
}

/**
 * Remet dans `monde` l'état d'un instantané. `monde` doit avoir été créé aux mêmes dimensions, avec les mêmes règles
 * installées et le même nombre d'organismes (c'est ce que fait le chargement d'un lieu). L'instantané est vérifié en
 * entier d'abord (type, longueur et valeurs de chaque champ, listes des organismes) : s'il est faux, une erreur claire
 * est levée et le monde n'a pas changé. Les tableaux typés d'un ancien instantané sont acceptés comme des listes.
 */
export function restaurer(monde, s) {
  verifierInstantane(monde, s);
  monde.dt = s.dt; monde.graine = s.graine; monde.tic = s.tic; monde.alea.etat = s.alea;
  monde.bruitLongueur = s.bruitLongueur ?? 0; calculerLongueurs(monde);   // la géométrie des arêtes suit la graine
  monde.brule.set(s.brule); monde.apporte.set(s.apporte); monde.etat = copie(s.etat); monde.etatJ2 = copie(s.etatJ2 ?? {});
  for (const c of monde.champs) {
    const src = s.champs[c.nom];
    if (src === undefined) { if (c.nutriment) for (let k = 0; k < monde.K; k++) monde[c.nom][k].fill(c.defaut); else monde[c.nom].fill(c.defaut); continue; }   // champ du J2 absent d'un état du J1 (de l'acte II, d'un état du J2)
    if (c.nutriment) for (let k = 0; k < monde.K; k++) monde[c.nom][k].set(src[k]); else monde[c.nom].set(src);
  }
  s.organismes.forEach((o, a) => {
    const org = monde.organismes[a + 1];
    org.nom = o.nom; org.joueur = o.joueur; org.P = copie(o.P); org.etat = copie(o.etat); org.etatJ2 = copie(o.etatJ2 ?? {}); org.n = o.n; org.liste.set(o.liste);
    for (const c of monde.champsOrganisme) { if (o[c.nom] === undefined) org[c.nom].fill(c.defaut); else org[c.nom].set(o[c.nom]); }   // tailles vérifiées par verifierInstantane
  });
  monde.attente = listeObjets(copie(s.attente)); monde.journal = listeObjets(copie(s.journal)); monde.evenements.length = 0;
  for (const nom of monde.gardes) {
    const t = monde.travail[nom], src = s.travail === undefined ? undefined : s.travail[nom];
    if (Array.isArray(t)) for (let k = 0; k < t.length; k++) { if (src === undefined) t[k].fill(0); else t[k].set(src[k]); }
    else if (src === undefined) t.fill(0); else t.set(src);
  }
  suivreFile(monde);
  const f = monde.restaurations; for (let a = 0; a < f.length; a++) f[a](monde);
  return monde;
}
