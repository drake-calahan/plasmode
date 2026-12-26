// PLASMODE v2 — textes des structures du réseau : les phrases du journal et les descriptions des structures, composées
// à partir des données que publie la logique (événements « structure », objets de lireStructures). Module pur (aucun
// accès au monde ni au DOM), testé sous Node. Français ; chiffres arrondis (entiers, ou une décimale avec une virgule) ;
// espace insécable avant « % » et « s », et entre les milliers.

const NBSP = ' ';

/** Nom, article défini et genre (m ou f) de chaque classe de structure. */
export const CLASSES = {
  tronc: ['tronc', 'le tronc', 'm'], artere: ['artère', 'l\'artère', 'f'],
  delta: ['delta', 'le delta', 'm'], eventail: ['éventail', 'l\'éventail', 'm'],
  boucle: ['boucle', 'la boucle', 'f'], anneau: ['anneau', 'l\'anneau', 'm'],
  pont: ['pont', 'le pont', 'm'], charniere: ['charnière', 'la charnière', 'f'],
  carrefour: ['plexus', 'le plexus', 'm'], amas: ['plexus', 'le plexus', 'm'],
  bouture: ['fragment', 'le fragment', 'm'], lambeau: ['fragment', 'le fragment', 'm'],
  avancee: ['avancée', 'l\'avancée', 'f'], fourche: ['fourche', 'la fourche', 'f'],
  etoile: ['étoile', 'l\'étoile', 'f'], empreinte: ['empreinte', 'l\'empreinte', 'f'], isthme: ['isthme', 'l\'isthme', 'm'],
  // la Veine en déclin (lot 0b du J2 : nom à l'écran du cahier, § 3.10.12 ; le lot I en reprend les textes)
  declin: ['veine en déclin', 'la veine en déclin', 'f'],
};
const nom = cl => (CLASSES[cl] || [cl])[0];
const le = cl => (CLASSES[cl] || [0, cl])[1];
const feminin = cl => (CLASSES[cl] || [0, 0, 'm'])[2] === 'f';
const voyelle = mot => /^[aeéèêiîoôu]/i.test(mot);

/**
 * Le cap d'une avancée, avec les mots de toutes les directions de l'écran (textes/ressenti.js, `direction` ; décision 186 e). Forme d'avant : « cap nord-est »
 * (décision 189 a). Ces textes ne s'affichent encore nulle part.
 */
const CAPS = {
  N: 'le haut', NE: 'le haut à droite', E: 'la droite', SE: 'le bas à droite', S: 'le bas', SO: 'le bas à gauche', O: 'la gauche', NO: 'le haut à gauche',
};

/** Entier arrondi, milliers séparés par une espace insécable (2 280). */
export function entier(x) {
  const n = Math.round(x), s = String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
  return (n < 0 ? '−' : '') + s;
}
/** Une décimale, virgule française (12,5) ; la décimale nulle est omise (40). */
export function decimal(x) {
  const n = Math.round(x * 10) / 10, ent = Math.trunc(n), dec = Math.round(Math.abs(n - ent) * 10);
  return (n < 0 && ent === 0 ? '−' : '') + entier(ent) + (dec ? ',' + dec : '');
}
/** Pourcentage arrondi à l'entier (0,314 → « 31 % »). */
export const pourcent = x => entier(x * 100) + NBSP + '%';
const secondes = x => entier(x) + NBSP + 's';
const pluriel = (n, mot) => `${entier(n)} ${mot}${Math.round(n) > 1 ? 's' : ''}`;

/**
 * Description courte d'une structure d'après son type, sa classe et ses attributs (ceux d'un objet de lireStructures,
 * `a`, ou les `valeurs` d'un événement) ; `partLissee` : la part de flux lissée d'un tronc.
 */
export function decrire(type, classe, a, partLissee = null) {
  switch (type) {
    case 'tronc': return `longueur ${decimal(a.longueur)}, ${pourcent(partLissee ?? a.part)} du flux`;
    case 'delta': return `gisement ${a.gisement}, ${a.rayons} rayons`;
    case 'boucle': {
      const enferme = { obstacle: 'un obstacle', gisement: 'un gisement', vide: 'une zone vide', tissu: 'du tissu', rival: 'un rival' }[a.enferme];
      return `aire ${entier(a.aire)}, périmètre ${decimal(a.perimetre)}${classe === 'anneau' && enferme ? ', enferme ' + enferme : ''}`;
    }
    case 'pont': return `longueur ${decimal(a.longueur)}, sa coupe isolerait ${pluriel(a.isole, 'gisement')}`;
    case 'charniere': return `${entier(a.groupes)} groupes de gisements séparés${a.gisement ? ', sur le gisement ' + a.gisement : ''}`;
    case 'plexus': return classe === 'amas' ? `amas de ${entier(a.jonctions)} jonctions` : `carrefour de ${entier(a.branches)} veines épaisses`;
    case 'fragment': return `${pluriel(a.taille, 'cellule')}, ${a.nourri ? 'nourri par un gisement (bouture)' : 'sans gisement (lambeau)'}`;
    case 'avancee': return `${pluriel(a.taille, 'cellule')} jeunes, ${decimal(a.rythme)} par seconde${a.cap ? ', vers ' + CAPS[a.cap] : ''}`;
    case 'fourche': return 'trois branches à environ 120°';
    case 'etoile': return `${entier(a.branches)} gisements reliés à un même nœud`;
    case 'empreinte': return `longueur ${entier(a.longueur)}, empreinte ${pourcent(a.empreinte)}, veine presque éteinte`;
    case 'declin': return `longueur ${entier(a.longueur)}, ${pourcent(a.part)} du flux, veine qui ne sert presque plus`;
    case 'isthme': return `la plus petite part pèse ${pourcent(a.part)} du corps, passage de ${decimal(a.largeur)} cellules`;
    default: return '';
  }
}

/** Description d'une structure telle que la rend lireStructures (ou structureSous). */
export const decrireStructure = s => decrire(s.type, s.classe, s.a, s.partLissee);

// classe annoncée dans « premier … » : le type pour un tronc et une boucle (« premier tronc (…, déjà une artère) »)
const classeDuPremier = (type, classe) => (type === 'tronc' || type === 'boucle' ? type : classe);

function changement(e) {
  const { id, classe: cl, structure: type, valeurs: v } = e, avant = v.avant;
  switch (type) {
    case 'tronc': return cl === 'artere' ? `le tronc ${id} devient une artère (${pourcent(v.partLissee)} du flux)` : `l'artère ${id} redevient un tronc (${pourcent(v.partLissee)} du flux)`;
    case 'boucle': return cl === 'anneau' ? `la boucle ${id} devient un anneau (${decrire(type, cl, v)})` : `l'anneau ${id} redevient une boucle`;
    case 'delta': return cl === 'eventail' ? `le delta ${id} se resserre en éventail` : `l'éventail ${id} s'ouvre en delta`;
    case 'fragment': return cl === 'bouture' ? `le fragment ${id} a trouvé un gisement (bouture)` : `le fragment ${id} n'a plus de gisement (lambeau)`;
    default: return `${le(avant)} ${id} change de forme (${avant} → ${cl})`;
  }
}

function record(e) {
  const { mesure, niveau, valeur } = e.valeurs;
  switch (mesure) {
    case 'gisementsRelies': return `le réseau de veines relie ${entier(valeur)} gisements`;
    case 'dependanceCoeur': return niveau >= 2 ? `le cœur n'est plus indispensable (dépendance ${pourcent(valeur)})` : `le réseau se décentralise (dépendance au cœur ${pourcent(valeur)})`;
    case 'maillage': return `le réseau se maille (maillage ${decimal(valeur * 100)}${NBSP}%)`;
    default: return '';
  }
}

/** La phrase du journal pour un événement « structure » publié par la logique. */
export function phraseStructure(e) {
  const { genre, id, structure: type, classe: cl, valeurs: v } = e;
  switch (genre) {
    case 'premier': {
      const c0 = classeDuPremier(type, cl), deja = cl !== c0 && cl !== type ? `, déjà ${feminin(cl) ? 'une' : 'un'} ${nom(cl)}` : '';
      return `${feminin(c0) ? 'première' : 'premier'} ${nom(c0)} (${id} : ${decrire(type, cl, v, v.partLissee)}${deja})`;
    }
    case 'naissance': return `${feminin(cl) ? 'nouvelle' : voyelle(nom(cl)) ? 'nouvel' : 'nouveau'} ${nom(cl)} ${id} (${decrire(type, cl, v, v.partLissee)})`;
    case 'retour': return `${le(cl)} ${id} réapparaît (absent${feminin(cl) ? 'e' : ''} ${secondes(v.absence)})`;
    case 'fin': {
      const cause = type === 'fragment' ? (v.cause === 'reuni' ? ', réuni au corps' : v.cause === 'mort' ? ', mort' : '') : '';
      return `${le(cl)} ${id} disparaît${cause} (durée ${secondes(e.duree)})`;
    }
    case 'classe': return changement(e);
    case 'reseau': return record(e);
    default: return '';
  }
}
