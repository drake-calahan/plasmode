// PLASMODE v2 — le lexique : un nom par chose. C'est la liste close de l'annexe [lexique] de la conception (révision 3),
// publiée ici telle quelle : un nom ajouté à une famille de l'annexe entre ici au même moment, et le test des textes ne
// lit que cette liste. Les anciens noms et leurs remplaçants sont dans RENOMMAGE (table de renommage de [controles]) ; les
// termes que la voix du carnet n'emploie jamais sont dans INTERDITS_CARNET. Données seules : aucun import, aucun accès au
// monde ni au navigateur. Le test du lexique en tient une copie figée, écrite depuis la conception : la liste est close,
// on ne la retouche pas pour faire passer un texte ; un nom qui manque se signale, et la conception tranche.
//
// La règle des textes (tests/lexique.test.mjs ; l'outil de relevé est tests/aides/lexique.mjs, que le test des textes de
// chaque lieu réutilise) :
// - chaque forme refusée de RENOMMAGE est refusée en mot entier, première lettre en majuscule ou en minuscule, au
//   singulier comme au pluriel (sur le premier mot d'une forme de plusieurs mots), sauf dans les tournures que donne
//   `sauf` (« Front commun », « La réserve », « Accoutumance vive ») ; « Échanges », la ligne du bandeau, reste permis ;
//   « Autotomie » ne reste permise que sur les cartes de la pioche et du génome, où elle est l'allèle ;
// - un mot à majuscule au milieu d'une phrase est refusé s'il n'est pas un terme de la liste, les termes de plusieurs mots
//   étant lus d'abord ; Mémoire, Curiosité et Réseau restent permis seuls (un locus, un réglage, une catégorie de
//   marques) ;
// - la voix du carnet (le laborantin : pages, apartés) n'emploie aucun terme de INTERDITS_CARNET, au singulier ni au
//   pluriel, première lettre en majuscule ou en minuscule.
//
// Transcription de l'annexe : chaque cellule est coupée aux virgules et aux points-virgules, dans l'ordre. Trois cellules
// sont dépliées, sans rien ajouter qu'elles ne nomment :
// - « S (sucre), P (protéines), M (minéraux) » donne S, P et M, puis sucre, protéines et minéraux ;
// - « Curiosité 0, 1 et 2 », « Garde Forte, Moyenne, Faible » et « Retenue Cueillir, Récolter, Piller » nomment un
//   réglage et ses valeurs : le réglage seul, chaque valeur après lui, et chaque valeur seule quand c'est un mot (le
//   bouton d'une valeur ne porte qu'elle).
// Décision 59 du cahier du J3 (§ 0.9) : entrent, à la fin de leur famille, « Acte I » et « Acte II » (Écrans), « U » et
// « maturité » (Feuille du bas et carte de lecture), « germe », « site » et « vocation » (Organes et tissus : un germe est
// un état d'un site), « Choisir » et « Refaire » (Commandes et boutons), et les trois greffes du J3, « Arborescence »,
// « Trésor gonflé » et « Symbiose » (Allèles ; « Symbiose » est aussi une fin de campagne). Lenteur, Essaimage, Paroi
// commune et Canalisation n'entrent qu'avec leurs cartes (J4, J5).
// Décision 161 (j) du J3 (tâche S1-2c1) : entrent « Envoyer » et « Annuler », les deux boutons de la Route (Commandes et boutons).
// Décision 164 (h) du J3 (tâche S1-2c2) : entrent les mots de la barre d'ordres (Commandes et boutons), « Passage ouvert » compris, et
// « jalon » (Écrans). « Prendre » n'entrait pas (décision 59) : c'est aujourd'hui une case. Relier et Cœur viendront avec les leurs.

const gele = o => {
  if (o && typeof o === 'object' && !Object.isFrozen(o)) { Object.freeze(o); for (const v of Object.values(o)) gele(v); }
  return o;
};

/** Les familles de l'annexe, dans son ordre, chacune avec ses termes dans l'ordre de l'annexe. */
export const LEXIQUE = gele({
  'Structures': ['Tronc', 'Artère', 'Delta', 'Éventail', 'Étoile', 'Avancée', 'Boucle', 'Anneau', 'Fourche', 'Empreinte',
    'Veine en déclin', 'Pont', 'Charnière', 'Isthme', 'Fragment', 'Plexus', 'Bassin'],
  'Formes du corps': ['Filet', 'Archipel', 'Harpon', 'Bulbe'],
  'Organes et tissus': ['Citerne', 'Sphincter', 'Cœur relais', 'Cœur provisoire', 'Bouche', 'Jardin', 'Enclos', 'Œil',
    'Blindage', 'Siège', 'Glande', 'Sporange', 'Ganglion', 'Nerf', 'Cuirasse', 'Grenier', 'kyste', 'spore', 'Lobe gras',
    'germe', 'site', 'vocation'],
  'Tableau de bord': ['Coût', 'Longueur', 'Détour', 'Fragilité', 'Maillage', 'Dépendance au cœur'],
  'Commandes et boutons': ['Appel', 'Appel de route', 'Morsure', 'Nourrir d\'abord', 'Lever', 'Poussée', 'Trancher', 'Lame',
    'Rétracter', 'Vouer', 'Fermer', 'Ouvrir', 'Enkyster', 'Déplacer le cœur', 'Traiter', 'Troc', 'Accepter', 'Semer',
    'Réflexe', 'SI', 'ALORS', 'Écrire', 'Route', 'Charger', 'Décharger', 'Corps actif', 'Échelle', 'Exprimer', 'Ambition',
    'Remplacer', 'Confirmer', 'Passer', 'Pouls', 'Temps', 'Lentille', 'Lire', 'Commencer', 'Continuer', 'Rejouer', 'Choisir',
    'Refaire', 'Tenir', 'Envoyer', 'Annuler', 'Ordres', 'D\'abord', 'Prendre', 'Explorer', 'Servir d\'abord',
    'Tenir ce bras', 'Tenir ce flocon', 'Rien à tenir ici', 'Passage ouvert'],
  'Actes propres à un lieu': ['Dévorer', 'Épargner', 'Tribut', 'Pacte', 'Fusionner', 'Amputation', 'Prise',
    'Détourner une piste', 'Partage'],
  'Lentilles': ['Flux', 'Solidité', 'Besoins', 'Traces', 'Signaux'],
  'Bandeau, feuille du bilan et états du cœur': ['Revenu', 'Entretien', 'Pertes', 'Échanges', 'Surplus', 'Trésor', 'jetons',
    'Cœur repu', 'Cœur affamé', 'Délié', 'Objectif', 'écart', 'arrondi'],
  'Feuille du bas et carte de lecture': ['Vu', 'Pourquoi', 'Décision', 'Branche', 'biomasse', 'concentration', 'Stock',
    'calibre', 'débit', 'reste', 'U', 'maturité'],
  'Écrans': ['carte de titre', 'carte de fin', 'planche datée', 'carte de lecture', 'pioche', 'carnet', 'Jour', 'aparté',
    'conseil', 'puce', 'épingle', 'ruban', 'loupe', 'feuille', 'Acte I', 'Acte II', 'jalon'],
  'Crans et réglages': ['Calme', 'Franc', 'Fort', 'Curiosité', 'Curiosité 0', 'Curiosité 1', 'Curiosité 2', 'Garde',
    'Garde Forte', 'Garde Moyenne', 'Garde Faible', 'Forte', 'Moyenne', 'Faible', 'Retenue', 'Retenue Cueillir',
    'Retenue Récolter', 'Retenue Piller', 'Cueillir', 'Récolter', 'Piller', 'Phase des relais'],
  'Classes de tache': ['petite', 'moyenne', 'riche'],
  'Nutriments et sources': ['S', 'P', 'M', 'sucre', 'protéines', 'minéraux', 'flocon', 'miette', 'détritus', 'lysat',
    'colonie', 'carcasse', 'calcite', 'glucose', 'lumière'],
  'Lieux': ['Éveil', 'Le détour', 'Premier contact', 'La lampe', 'Carmin', 'Mer de sel', 'La fièvre', 'Trois cœurs',
    'Le dédale', 'L\'étau', 'Le noir', 'Le Léviathan', 'Le grand bac', 'Le couvercle', 'Le siphon', 'La réserve', 'Les murs',
    'Sous la plinthe', 'La fourmilière', 'Le pouce', 'Lui', 'La rue', 'La ville'],
  'Rivales et souches': ['Azur', 'Carmin', 'Lichen', 'Léviathan', 'Moisissure', 'Biofilm', 'Égout', 'Phage'],
  'Pulsions des rivales': ['Voracité', 'Expansion', 'Prudence', 'Rancune', 'Flair'],
  'Observateurs et interventions': ['laborantin', 'scalpel', 'vapeur', 'Vigilance', 'Lampe', 'Sel', 'Antibiotique', 'Javel',
    'Chaleur', 'Alarme des fourmis', 'Alerte', 'Globules', 'pulvérisateur'],
  'Relations': ['Humeur', 'Front commun', 'territoire', 'glyphe'],
  'Victoires': ['Domination', 'Concorde', 'Ouvrage', 'Verdict', 'Évasion'],
  'Fins de campagne': ['Croissance absolue', 'Symbiose', 'Mue', 'Dissémination'],
  'Catégories de marques': ['Réseau', 'Organes', 'Apprentissage', 'Prédation', 'Alliance', 'Exploration', 'Sobriété'],
  'Locus': ['Plasticité', 'Rythme', 'Largeur', 'Paroi', 'Métabolisme', 'Mémoire', 'Conduction', 'Reproduction'],
  'Allèles': ['Maillée', 'Fidèle', 'Tranchante', 'Tachycarde', 'Bradycarde', 'Arythmie', 'Filamenteuse', 'Nappe',
    'Éclaireuse', 'Chitineuse', 'Mucilage', 'Pigmentée', 'Fermentation', 'Phototrophe', 'Charognard', 'Empreintes longues',
    'Horloge interne', 'Accoutumance vive', 'Myéline', 'Réflexe médullaire', 'Quorum', 'Anastomose', 'Sporulation aisée',
    'Autotomie', 'Arborescence', 'Trésor gonflé', 'Symbiose'],
  'Héritages': ['Graine riche', 'Provision', 'Souvenir du sel', 'Greffe', 'Jeton'],
  'Modes': ['Campagne', 'Boîte du jour', 'Lignée', 'Culture libre', 'Protocoles du laborantin'],
  'Archétypes': ['Prédateur', 'Bâtisseur', 'Symbiote', 'Sobre'],
});

/** Tous les termes, sans doublon, dans l'ordre de leur première famille (Carmin est un lieu et une rivale). */
export const TERMES = gele([...new Set(Object.values(LEXIQUE).flat())]);

/**
 * La table de renommage de [controles] : l'ancien terme, le terme unique qui le remplace, et les formes que le test
 * refuse. Une forme est un texte, ou { forme, sauf } (permise dans ces tournures seulement), ou { forme, cartes: true }
 * (permise seulement sur les cartes de la pioche et du génome). Le cahier du premier lieu jouable (§ 5.2) refuse aussi
 * « Steiner » et « articulation » en mots entiers : ils suivent, sur leur ligne, les formes de la conception.
 */
export const RENOMMAGE = gele([
  { ancien: 'Muer', unique: 'Exprimer', refuses: ['Muer'] },
  { ancien: 'Jonction de Steiner ; point d\'articulation ; front (structure)', unique: 'Fourche ; Charnière ; Avancée',
    refuses: ['Jonction de Steiner', 'point d\'articulation', { forme: 'Front', sauf: ['Front commun'] }, 'Steiner',
      'articulation'] },
  { ancien: 'Marque Symbiose ; victoire Symbiose ; victoire Réseau', unique: 'Alliance ; Concorde ; Ouvrage',
    refuses: ['marque Symbiose', 'victoire Symbiose', 'victoire Réseau'] },
  { ancien: 'Locus Front ; Pouls ; Signal', unique: 'Largeur ; Rythme ; Conduction',
    refuses: ['locus Front', 'locus Pouls', 'locus Signal'] },
  { ancien: 'Héritage Réserve ; Accoutumance', unique: 'Provision ; Souvenir du sel',
    refuses: ['héritage Réserve', { forme: 'Accoutumance', sauf: ['Accoutumance vive'] }] },
  { ancien: 'Autotomie (La fièvre)', unique: 'Amputation : un Trancher de tes propres veines à La fièvre, sans commande propre',
    refuses: [{ forme: 'Autotomie', cartes: true }] },
  { ancien: 'Épargne (cran du cœur)', unique: 'Garde : Forte, Moyenne, Faible', refuses: ['Épargne'] },
  { ancien: 'Échange (acte) ; Échange (La rue) ; échange d\'hôte', unique: 'Troc ; Partage ; Charger et Décharger',
    refuses: ['Échange', 'échange d\'hôte'] },
  { ancien: 'Lentilles Faim ; Mémoire', unique: 'Besoins ; Traces', refuses: ['lentille Faim', 'lentille Mémoire'] },
  { ancien: 'Catégorie de marques Mémoire', unique: 'Apprentissage', refuses: ['marques Mémoire'] },
  { ancien: 'Pulsions Faim ; Territoire ; Curiosité', unique: 'Voracité ; Expansion ; Flair',
    refuses: ['pulsion Faim', 'pulsion Territoire', 'pulsion Curiosité'] },
  { ancien: 'Lobe de réserve (tissu passif)', unique: 'Grenier (le Lobe gras reste celui du cœur)', refuses: ['Lobe de réserve'] },
  { ancien: 'Réserve d\'une cellule, à l\'écran', unique: 'Stock', refuses: [{ forme: 'Réserve', sauf: ['La réserve'] }] },
  { ancien: 'Étage Réseau', unique: 'Veines', refuses: ['étage Réseau'] },
  { ancien: 'Mode Souche', unique: 'Lignée', refuses: ['mode Souche'] },
  { ancien: 'Morceau', unique: 'Fragment', refuses: ['Morceau'] },
]);

/** Les termes que la voix du carnet n'emploie jamais ([controles], charte des voix). */
export const INTERDITS_CARNET = gele(['jeton', 'marque', 'Vigilance', 'vocation', 'site', 'ronde', 'objectif', 'allèle',
  'pioche', 'lentille', 'cran', 'Fourche', 'Charnière', 'ACM', 'Citerne', 'bandeau']);
