// PLASMODE v2 — structures du réseau : le registre des types. Chaque type a un préfixe d'identité, un rayon de dilatation
// de son empreinte pour l'appariement, un poids dans le journal (1 majeur, 2 normal, 3 détail), ses classes (la première
// est le type lui-même), les noms des attributs de son observation (rangés dans cet ordre dans les tableaux typés),
// le poids d'un changement de classe, et ses particularités du suivi : lent (tenue de 8 s avant l'annonce), coupe
// (mémoire latente longue ; le sursis, lui, est le même pour tous les types : D5, cahier du jalon 1, § 7.4, tâche 13),
// cle (apparié par une clé, son gisement, et non par recouvrement), bref (annoncé dès sa `confirme`-ième observation
// forte consécutive, sans durée minimale : la Veine en déclin, « pendant 3 passes »). graphe : le type se lit sur
// le graphe des veines (un débordement des nœuds ou des segments le suspend) ; sites : il dépend des gisements (un
// gisement ignoré faute de place le suspend).
// Ajouter un type : une entrée ici, un détecteur dans detecteurs.js ; ni les autres détecteurs ni le suivi ne changent.

export const NA = 11;   // attributs au plus par observation

// Toutes les entrées ont la même forme d'objet (mêmes propriétés dans le même ordre, particularités absentes à false) :
// le moteur JavaScript lit TYPES[t].dilate ou TYPES[t].coupe par un seul chemin, au lieu de désoptimiser le suivi au
// premier type qu'il n'avait pas encore vu passer à cet endroit.
const uniforme = d => ({ nom: d.nom, prefixe: d.prefixe, dilate: d.dilate, poids: d.poids, lent: !!d.lent, coupe: !!d.coupe,
  cle: !!d.cle, bref: !!d.bref, graphe: !!d.graphe, sites: !!d.sites, classes: d.classes, poidsClasse: d.poidsClasse, attributs: d.attributs });

export const TYPES = [
  { nom: 'tronc', prefixe: 'T', dilate: 1, poids: 2, graphe: true, sites: true, classes: ['tronc', 'artere'], poidsClasse: [3, 1],
    attributs: ['longueur', 'flux', 'part', 'conductance', 'conductanceMoy', 'largeur', 'segments', 'de', 'vers'] },
  { nom: 'delta', prefixe: 'D', dilate: 0, poids: 2, cle: true, sites: true, classes: ['delta', 'eventail'], poidsClasse: [3, 3],
    attributs: ['gisement', 'rayons', 'concentration'] },
  { nom: 'boucle', prefixe: 'B', dilate: 1, poids: 2, graphe: true, sites: true, classes: ['boucle', 'anneau'], poidsClasse: [1, 1],
    attributs: ['aire', 'perimetre', 'enferme', 'murs', 'nourriture', 'tissu', 'vide', 'x', 'y', 'segments', 'rival'] },
  { nom: 'pont', prefixe: 'P', dilate: 1, poids: 3, lent: true, coupe: true, graphe: true, sites: true, classes: ['pont'], poidsClasse: [3],
    attributs: ['isole', 'longueur', 'conductance', 'flux', 'de', 'vers', 'principal'] },
  { nom: 'charniere', prefixe: 'CH', dilate: 2, poids: 3, lent: true, coupe: true, graphe: true, sites: true, classes: ['charniere'], poidsClasse: [3],
    attributs: ['groupes', 'gisement', 'degre', 'x', 'y', 'principal'] },
  { nom: 'plexus', prefixe: 'PX', dilate: 2, poids: 2, lent: true, graphe: true, classes: ['carrefour', 'amas'], poidsClasse: [3, 3],
    attributs: ['jonctions', 'branches', 'x', 'y'] },
  { nom: 'fragment', prefixe: 'F', dilate: 1, poids: 1, sites: true, classes: ['bouture', 'lambeau'], poidsClasse: [2, 2],
    attributs: ['taille', 'nourri', 'x', 'y'] },
  { nom: 'avancee', prefixe: 'AV', dilate: 1, poids: 3, classes: ['avancee'], poidsClasse: [3],
    attributs: ['taille', 'rythme', 'x', 'y', 'dx', 'dy', 'cap'] },
  { nom: 'fourche', prefixe: 'FO', dilate: 2, poids: 3, lent: true, graphe: true, classes: ['fourche'], poidsClasse: [3],
    attributs: ['x', 'y', 'cosMin', 'cosMax'] },
  { nom: 'etoile', prefixe: 'E', dilate: 2, poids: 2, lent: true, graphe: true, sites: true, classes: ['etoile'], poidsClasse: [3],
    attributs: ['branches', 'gisement', 'x', 'y'] },
  { nom: 'empreinte', prefixe: 'EM', dilate: 1, poids: 3, classes: ['empreinte'], poidsClasse: [3],
    attributs: ['longueur', 'empreinte', 'conductance', 'x', 'y'] },
  { nom: 'isthme', prefixe: 'I', dilate: 2, poids: 2, lent: true, classes: ['isthme'], poidsClasse: [3],
    attributs: ['part', 'masse', 'largeur', 'x', 'y'] },
  // Veine en déclin (cahier du jalon 2, § 3.10.12 ; rang 12) : ses compteurs vivent dans org.structJ2 (etat.js, NT_J1)
  { nom: 'declin', prefixe: 'VD', dilate: 2, poids: 3, bref: true, graphe: true, classes: ['declin'], poidsClasse: [3],
    attributs: ['longueur', 'part', 'imp', 'x', 'y'] },
].map(uniforme);

export const NT = TYPES.length;
/** Indice d'un type d'après son nom (−1 s'il n'existe pas). */
export function typeDe(nom) { for (let t = 0; t < NT; t++) if (TYPES[t].nom === nom) return t; return -1; }
export const T_TRONC = typeDe('tronc'), T_DELTA = typeDe('delta'), T_BOUCLE = typeDe('boucle'), T_PONT = typeDe('pont'), T_CHARNIERE = typeDe('charniere'),
  T_PLEXUS = typeDe('plexus'), T_FRAGMENT = typeDe('fragment'), T_AVANCEE = typeDe('avancee'), T_FOURCHE = typeDe('fourche'), T_ETOILE = typeDe('etoile'),
  T_EMPREINTE = typeDe('empreinte'), T_ISTHME = typeDe('isthme'), T_DECLIN = typeDe('declin');

/** Rang d'un attribut dans l'observation d'un type (lève une erreur s'il n'existe pas : faute de frappe d'un détecteur). */
export function attribut(type, nom) {
  const r = TYPES[type].attributs.indexOf(nom);
  if (r < 0) throw new Error(`structures : le type ${TYPES[type].nom} n'a pas d'attribut « ${nom} »`);
  return r;
}

// valeurs codées des attributs non numériques (l'API les rend en texte)
export const ENFERME = ['tissu', 'obstacle', 'gisement', 'vide', 'rival'];
export const CAPS = ['', 'E', 'O', 'S', 'N', 'SE', 'SO', 'NE', 'NO'];

/**
 * Valeur d'un attribut telle que la rendent l'API et les événements : les codes deviennent leur nom (enferme, cap),
 * les drapeaux des booléens (nourri, principal), un numéro de gisement absent (0) devient null.
 */
export function valeurAttribut(type, rang, v) {
  const nom = TYPES[type].attributs[rang];
  switch (nom) {
    case 'enferme': return ENFERME[v] ?? null;
    case 'cap': return CAPS[v] ?? '';
    case 'nourri': case 'principal': return v !== 0;
    case 'gisement': return v > 0 ? v : null;
    default: return v;
  }
}

