// Essais du lexique (src/interface/textes/lexique.js) : la liste close de l'annexe [lexique] de la conception, la table
// de renommage, les termes que le carnet n'emploie jamais, l'outil de relevé (tests/aides/lexique.mjs) et les textes déjà
// écrits (ceux des structures). Le test des textes de chaque lieu (J1-16 pour Éveil) passe les siens par le même relevé.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LEXIQUE, TERMES, RENOMMAGE, INTERDITS_CARNET } from '../src/interface/textes/lexique.js';
import { relever, decrireManques } from './aides/lexique.mjs';
import { phraseStructure, decrire, decrireStructure, CLASSES } from '../src/interface/textes/structures.js';
import { avancer } from '../src/logique/monde.js';
import { lireStructures, TYPES, CAPS } from '../src/logique/structures/index.js';
import { sceneJeu } from './aides-structures.mjs';

// Copie figée de la conception (révision 3), écrite à part de lexique.js, qui doit lui être identique : l'annexe
// [lexique] (chaque cellule coupée aux virgules et aux points-virgules ; les trois cellules dépliées selon l'en-tête de
// lexique.js), la table de renommage de [controles] (avec « Steiner » et « articulation », que le cahier du premier lieu
// jouable refuse aussi, § 5.2) et les termes que le carnet n'emploie jamais. La liste est close : on ne retouche ni cette
// copie ni lexique.js pour faire passer un texte. Un nom qui manque se signale au rapport du lot, et la conception tranche.
// Décision 59 du J3 (§ 0.9 du cahier, 11/12 ; décision 24 et liste proposée docs/v2/j3/lexique-propose.md) : entrent
// « Acte I » et « Acte II » (Écrans), « U » et « maturité » (Feuille du bas et carte de lecture), « germe », « site » et
// « vocation » (Organes et tissus : un germe est un état d'un site, pas une structure du réseau), « Choisir » et « Refaire »
// (Commandes et boutons), et les trois greffes du J3, « Arborescence », « Trésor gonflé » et « Symbiose » (Allèles ;
// « Symbiose » au lieu de « Photosynthèse », trop proche de l'allèle « Phototrophe » qu'elle exclut). Chaque terme neuf
// va à la fin de sa famille ; « Symbiose », déjà une fin de campagne, garde dans TERMES sa première famille.
const ANNEXE = {
  'Structures': ['Tronc', 'Artère', 'Delta', 'Éventail', 'Étoile', 'Avancée', 'Boucle', 'Anneau', 'Fourche',
    'Empreinte', 'Veine en déclin', 'Pont', 'Charnière', 'Isthme', 'Fragment', 'Plexus', 'Bassin'],
  'Formes du corps': ['Filet', 'Archipel', 'Harpon', 'Bulbe'],
  'Organes et tissus': ['Citerne', 'Sphincter', 'Cœur relais', 'Cœur provisoire', 'Bouche', 'Jardin', 'Enclos', 'Œil',
    'Blindage', 'Siège', 'Glande', 'Sporange', 'Ganglion', 'Nerf', 'Cuirasse', 'Grenier', 'kyste', 'spore',
    'Lobe gras', 'germe', 'site', 'vocation'],
  'Tableau de bord': ['Coût', 'Longueur', 'Détour', 'Fragilité', 'Maillage', 'Dépendance au cœur'],
  'Commandes et boutons': ['Appel', 'Appel de route', 'Morsure', 'Nourrir d\'abord', 'Lever', 'Poussée', 'Trancher',
    'Lame', 'Rétracter', 'Vouer', 'Fermer', 'Ouvrir', 'Enkyster', 'Déplacer le cœur', 'Traiter', 'Troc', 'Accepter',
    'Semer', 'Réflexe', 'SI', 'ALORS', 'Écrire', 'Route', 'Charger', 'Décharger', 'Corps actif', 'Échelle',
    'Exprimer', 'Ambition', 'Remplacer', 'Confirmer', 'Passer', 'Pouls', 'Temps', 'Lentille', 'Lire', 'Commencer',
    'Continuer', 'Rejouer', 'Choisir', 'Refaire',
    'Tenir',   // Tenir : sprint S1 (docs/v2/s1/SPEC.md § 2.7 et § 3.2 ; décision 151 a), à la fin de sa famille ; forme d'avant : sans lui
    'Envoyer', 'Annuler',   // les boutons de la Route : décision 161 (j) du J3, tâche S1-2c1, de même ; forme d'avant : sans eux
    // les mots de la barre d'ordres : décision 164 (h) du J3, tâche S1-2c2, de même ; forme d'avant : sans eux
    'Ordres', 'D\'abord', 'Prendre', 'Explorer', 'Servir d\'abord', 'Tenir ce bras', 'Tenir ce flocon', 'Rien à tenir ici', 'Passage ouvert'],
  'Actes propres à un lieu': ['Dévorer', 'Épargner', 'Tribut', 'Pacte', 'Fusionner', 'Amputation', 'Prise',
    'Détourner une piste', 'Partage'],
  'Lentilles': ['Flux', 'Solidité', 'Besoins', 'Traces', 'Signaux'],
  'Bandeau, feuille du bilan et états du cœur': ['Revenu', 'Entretien', 'Pertes', 'Échanges', 'Surplus', 'Trésor',
    'jetons', 'Cœur repu', 'Cœur affamé', 'Délié', 'Objectif'],   // décision 198 (b) du J3 : ils ne se lisent plus à l'écran ; forme d'avant : « 'Objectif', 'écart', 'arrondi'], »
  'Feuille du bas et carte de lecture': ['Vu', 'Pourquoi', 'Décision', 'Branche', 'biomasse', 'concentration',
    'Stock', 'calibre', 'débit', 'reste', 'U', 'maturité'],
  'Écrans': ['carte de titre', 'carte de fin', 'planche datée', 'carte de lecture', 'pioche', 'carnet', 'Jour',
    'aparté', 'conseil', 'puce', 'épingle', 'ruban', 'loupe', 'feuille', 'Acte I', 'Acte II',
    'jalon'],   // l'épingle de passage d'une Route : décision 164 (h) du J3, tâche S1-2c2 ; forme d'avant : sans lui
  'Crans et réglages': ['Calme', 'Franc', 'Fort', 'Curiosité', 'Curiosité 0', 'Curiosité 1', 'Curiosité 2', 'Garde',
    'Garde Forte', 'Garde Moyenne', 'Garde Faible', 'Forte', 'Moyenne', 'Faible', 'Retenue', 'Retenue Cueillir',
    'Retenue Récolter', 'Retenue Piller', 'Cueillir', 'Récolter', 'Piller', 'Phase des relais'],
  'Classes de tache': ['petite', 'moyenne', 'riche'],
  'Nutriments et sources': ['S', 'P', 'M', 'sucre', 'protéines', 'minéraux', 'flocon', 'miette', 'détritus', 'lysat',
    'colonie', 'carcasse', 'calcite', 'glucose', 'lumière'],
  'Lieux': ['Éveil', 'Le détour', 'Premier contact', 'La lampe', 'Carmin', 'Mer de sel', 'La fièvre', 'Trois cœurs',
    'Le dédale', 'L\'étau', 'Le noir', 'Le Léviathan', 'Le grand bac', 'Le couvercle', 'Le siphon', 'La réserve',
    'Les murs', 'Sous la plinthe', 'La fourmilière', 'Le pouce', 'Lui', 'La rue', 'La ville'],
  'Rivales et souches': ['Azur', 'Carmin', 'Lichen', 'Léviathan', 'Moisissure', 'Biofilm', 'Égout', 'Phage'],
  'Pulsions des rivales': ['Voracité', 'Expansion', 'Prudence', 'Rancune', 'Flair'],
  'Observateurs et interventions': ['laborantin', 'scalpel', 'vapeur', 'Vigilance', 'Lampe', 'Sel', 'Antibiotique',
    'Javel', 'Chaleur', 'Alarme des fourmis', 'Alerte', 'Globules', 'pulvérisateur'],
  'Relations': ['Humeur', 'Front commun', 'territoire', 'glyphe'],
  'Victoires': ['Domination', 'Concorde', 'Ouvrage', 'Verdict', 'Évasion'],
  'Fins de campagne': ['Croissance absolue', 'Symbiose', 'Mue', 'Dissémination'],
  'Catégories de marques': ['Réseau', 'Organes', 'Apprentissage', 'Prédation', 'Alliance', 'Exploration', 'Sobriété'],
  'Locus': ['Plasticité', 'Rythme', 'Largeur', 'Paroi', 'Métabolisme', 'Mémoire', 'Conduction', 'Reproduction'],
  'Allèles': ['Maillée', 'Fidèle', 'Tranchante', 'Tachycarde', 'Bradycarde', 'Arythmie', 'Filamenteuse', 'Nappe',
    'Éclaireuse', 'Chitineuse', 'Mucilage', 'Pigmentée', 'Fermentation', 'Phototrophe', 'Charognard',
    'Empreintes longues', 'Horloge interne', 'Accoutumance vive', 'Myéline', 'Réflexe médullaire', 'Quorum',
    'Anastomose', 'Sporulation aisée', 'Autotomie', 'Arborescence', 'Trésor gonflé', 'Symbiose'],
  'Héritages': ['Graine riche', 'Provision', 'Souvenir du sel', 'Greffe', 'Jeton'],
  'Modes': ['Campagne', 'Boîte du jour', 'Lignée', 'Culture libre', 'Protocoles du laborantin'],
  'Archétypes': ['Prédateur', 'Bâtisseur', 'Symbiote', 'Sobre'],
};
const TABLE = [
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
];
const INTERDITS = ['jeton', 'marque', 'Vigilance', 'vocation', 'site', 'ronde', 'objectif', 'allèle', 'pioche', 'lentille',
  'cran', 'Fourche', 'Charnière', 'ACM', 'Citerne', 'bandeau'];

const conforme = (texte, options) => { const m = relever(texte, options); assert.equal(m.length, 0, decrireManques(texte, m)); };
function refuse(texte, regle, forme, options) {
  const m = relever(texte, options);
  assert.ok(m.some(x => x.regle === regle && (forme === undefined || x.forme === forme)),
    `« ${texte} » : ${regle} « ${forme ?? ''} » attendu ; relevé : ${JSON.stringify(m)}`);
}
const autreCasse = s => (s[0] === s[0].toUpperCase() ? s[0].toLowerCase() : s[0].toUpperCase()) + s.slice(1);

// les textes d'Éveil que fixe le cahier du J1 (§ 5.2, carnet ; § 5.3, conseils) : le relevé doit les accepter
const CARNET_EVEIL = [
  'Boîte 7, premier jour. Une goutte jaune sur un grain de flocon, quatre autres autour. Elle ne les voit pas encore.',
  'Elle a senti un grain avant de le toucher.', 'Le centre ne grossit plus. Le reste pousse.',
  'Le centre se met en marche vers ce qu\'elle mange.', 'Un de ses chemins épaissit. Tout passe par lui.',
  'Trois grains tenus à la fois. Elle ne lâche plus rien.', 'Le soir est venu. Elle n\'a pas tenu ses grains.',
  'Boîte 7 inerte ce matin. Je réensemence.',
];
const CONSEILS_EVEIL = [
  'Glisse depuis ton corps vers un flocon.',
  'Deux Appels au plus. Touche une épingle, puis [Lever], ou glisse encore pour en remplacer une.',
  'Ton Appel est atteint, son jeton revient. Glisse depuis ton corps pour le reposer.',
  'Appui long (au doigt) ou survol (à la souris) : lire ce qui est sous le pointeur.',
  // (refondu au lot S1-1d, SPEC § 3.2 : V pour la lentille ; forme d'avant : 'Tab ou le bouton Lentille : …')
  'V ou le bouton Lentille : voir ce que portent les veines.',
];

test('lexique : la liste close de l\'annexe, famille par famille et terme par terme, figée', () => {
  assert.deepEqual(LEXIQUE, ANNEXE);
  assert.ok(Object.isFrozen(LEXIQUE) && Object.isFrozen(LEXIQUE.Structures) && Object.isFrozen(TERMES)
    && Object.isFrozen(RENOMMAGE) && Object.isFrozen(RENOMMAGE[1].refuses[2]) && Object.isFrozen(INTERDITS_CARNET), 'figé');
  assert.throws(() => LEXIQUE.Structures.push('Morceau'), TypeError);
  assert.deepEqual(TERMES, [...new Set(Object.values(ANNEXE).flat())], 'TERMES : chaque terme une fois, dans l\'ordre de sa première famille');
  for (const ancien of ['Muer', 'Morceau', 'Épargne', 'Échange', 'Steiner', 'articulation', 'Front', 'Réserve', 'Souche'])
    assert.ok(!TERMES.includes(ancien), `ancien nom absent : ${ancien}`);
});

test('décision 59 du J3 : les termes arrêtés sont dans leur famille, et aucun terme sans emploi n\'entre (Photosynthèse, Lenteur, Essaimage, Paroi commune, Canalisation)', () => {
  const dans = { 'Écrans': ['Acte I', 'Acte II'], 'Feuille du bas et carte de lecture': ['U', 'maturité'],
    'Organes et tissus': ['germe', 'site', 'vocation'], 'Commandes et boutons': ['Choisir', 'Refaire'],
    'Allèles': ['Arborescence', 'Trésor gonflé', 'Symbiose'] };
  for (const [famille, termes] of Object.entries(dans)) for (const t of termes) assert.ok(LEXIQUE[famille].includes(t), `${t} dans ${famille}`);
  for (const t of ['germe', 'site', 'vocation', 'maturité']) assert.ok(!LEXIQUE.Structures.includes(t), `${t} n'est pas une structure du réseau`);
  // (refondu à la tâche S1-2c2, décision 164 h du J3 : « Prendre » est aujourd'hui une case de la barre d'ordres ; forme d'avant : la
  // liste finissait par « 'Prendre' »)
  for (const t of ['Photosynthèse', 'Lenteur', 'Essaimage', 'Paroi commune', 'Canalisation']) assert.ok(!TERMES.includes(t), `${t} n'entre pas (décision 59)`);
  // « site » et « vocation » entrent au lexique et restent interdits à la voix du carnet
  for (const t of ['site', 'vocation']) assert.ok(INTERDITS_CARNET.includes(t));
});

test('lexique : la table de renommage et les termes interdits au carnet, tels que la conception les écrit', () => {
  assert.deepEqual(RENOMMAGE, TABLE);
  assert.deepEqual(INTERDITS_CARNET, INTERDITS);
  // les termes uniques sont des termes de la liste ; « Veines » (ancien étage Réseau) manque à l'annexe de la conception :
  // les étages viennent avec les organes, et l'annexe l'aura avec eux ; c'est le seul terme unique qui y manque
  const manquants = [];
  for (const r of TABLE) for (const morceau of r.unique.split(' ; ')) {
    for (const t of morceau.replace(/\s*\(.*$/, '').replace(/\s*:.*$/, '').split(' et ')) if (!TERMES.includes(t)) manquants.push(t);
  }
  assert.deepEqual(manquants, ['Veines']);
});

test('lexique : chaque forme refusée par la table de renommage l\'est en mot entier, dans les deux casses, au singulier et au pluriel', () => {
  for (const r of TABLE) for (const f of r.refuses) {
    const forme = typeof f === 'string' ? f : f.forme;
    refuse(forme, 'renommage', forme);
    refuse(`Une ${forme} ici.`, 'renommage', forme);
    refuse(`Une ${autreCasse(forme)} ici.`, 'renommage', autreCasse(forme));
    // collée à une lettre, la forme n'est pas relevée (une forme plus courte qu'elle contient peut l'être)
    for (const [voisin, debut] of [[`une ${forme}e ici`, 4], [`une x${forme} ici`, 5]])
      assert.ok(!relever(voisin).some(m => m.regle === 'renommage' && m.position >= debut - 1 && m.position <= debut
        && m.forme.length >= forme.length),
        `mot entier seulement : « ${voisin} »`);
  }
  // les tournures permises, et Autotomie sur les cartes de la pioche et du génome
  conforme('Le Front commun tient.');
  conforme('Tu entres dans La réserve.');
  conforme('Il porte Accoutumance vive.');
  conforme('Autotomie', { cartes: true });
  refuse('Autotomie', 'renommage', 'Autotomie');
  refuse('Le Front avance, pas le Front commun.', 'renommage', 'Front');
  refuse('la réserve de la cellule', 'renommage', 'réserve');
  refuse('Accoutumance, puis Accoutumance vive.', 'renommage', 'Accoutumance');
  conforme('Les Échanges du pouls.');   // écrit comme dans la liste, le pluriel est la ligne du bandeau
  conforme('La Mémoire, la Curiosité et le Réseau restent permis seuls.');
  // un s ne contourne pas le renommage : pluriel d'une forme, premier mot d'une forme de plusieurs mots
  for (const [texte, forme] of [['deux fronts', 'fronts'], ['en morceaux', 'morceaux'], ['Morceaux épars.', 'Morceaux'],
    ['Réserves pleines.', 'Réserves'], ['Les épargnes.', 'épargnes'], ['les points d\'articulation', 'points d\'articulation'],
    ['Les lentilles Mémoire et Flux.', 'lentilles Mémoire'], ['Une marque Mémoire.', 'marque Mémoire'],
    ['Les pulsions Curiosité.', 'pulsions Curiosité'], ['Les victoires Réseau.', 'victoires Réseau'],
    ['Les étages Réseau.', 'étages Réseau'], ['Les marques Symbiose.', 'marques Symbiose'],
    ['Les échanges d\'hôte.', 'échanges d\'hôte'], ['les échanges du pouls', 'échanges'], ['Des Accoutumances.', 'Accoutumances'],
    ['deux Autotomies', 'Autotomies'], ['les Jonctions de Steiner', 'Jonctions de Steiner'], ['des articulations', 'articulations']])
    refuse(texte, 'renommage', forme);
  conforme('Deux Fronts communs tiennent.');   // les tournures permises, au pluriel
  conforme('Deux Accoutumances vives.');
  conforme('deux Autotomies', { cartes: true });
  // « Steiner » et « articulation » en mots entiers (cahier, § 5.2) ; une forme relevée dans une autre ne l'est qu'une fois
  refuse('une articulation', 'renommage', 'articulation');
  refuse('Steiner a vu juste.', 'renommage', 'Steiner');
  const renommes = texte => relever(texte).filter(m => m.regle === 'renommage').map(m => m.forme);
  assert.deepEqual(renommes('la Jonction de Steiner'), ['Jonction de Steiner']);
  assert.deepEqual(renommes('le point d\'articulation'), ['point d\'articulation']);
  assert.deepEqual(renommes('Les échanges d\'hôte.'), ['échanges d\'hôte']);
  // blancs insécables, apostrophe courbe
  refuse('le point d’articulation', 'renommage', 'point d’articulation');
  refuse('la Jonction\u00a0de Steiner', 'renommage', 'Jonction\u00a0de Steiner');
});

test('lexique : un mot à majuscule au milieu d\'une phrase est un terme de la liste, les termes de plusieurs mots lus d\'abord', () => {
  conforme('Ton Appel est atteint. Touche le bouton Lentille, puis Flux.');
  conforme('Deux Appels au plus ; trois Troncs.');   // pluriels
  conforme('Le Cœur repu laisse le Surplus au corps ; les Cœurs affamés se mettent en marche.');
  conforme('Une boîte d\'Éveil, puis Le grand bac et L\'étau.');
  conforme('Le tronc T1 et la charnière CH2 tiennent ; 12,5 % du flux.');   // noms de structure et nombres
  conforme('« Boîte 7, premier jour. » Une goutte. (Elle pousse.) — Vraiment ? Oui… Encore.\nNouvelle ligne.');
  conforme('Le Cœur\u00a0repu.');
  refuse('Le Cœur seul.', 'hors-lexique', 'Cœur');
  refuse('Une boîte d\'Azurite.', 'hors-lexique', 'Azurite');
  refuse('Le corps du PLASMODE pousse.', 'hors-lexique', 'PLASMODE');
  refuse('cap NE', 'hors-lexique', 'NE');
  refuse('Un flocon Nord-Est.', 'hors-lexique', 'Nord');
  // où commence une phrase : au début, après un retour à la ligne, après . ! ? … suivis d'un blanc, à un guillemet ouvrant
  // après un deux-points ; jamais après une virgule, un point-virgule, un tiret, ni un deux-points sans guillemet
  refuse('Il pousse : Vite.', 'hors-lexique', 'Vite');
  refuse('Le corps, Vite, pousse.', 'hors-lexique', 'Vite');
  refuse('Le corps ; Vite, il pousse.', 'hors-lexique', 'Vite');
  refuse('Jour 1 — Boîte 7, premier jour.', 'hors-lexique', 'Boîte');
  conforme('Jour 1\nBoîte 7, premier jour.');   // un titre et son texte se séparent par un retour à la ligne
  conforme('Écart 0,0\nArrondi +2');   // même après un nombre
  conforme('Elle note : « Elle pousse. »');
  conforme('Elle note\u00a0: «\u00a0Elle pousse.\u00a0»');
  refuse('Fin.Vite', 'hors-lexique', 'Vite');
  refuse('Oui…Vite', 'hors-lexique', 'Vite');
  refuse('L\'Ennemi pousse.', 'hors-lexique', 'Ennemi');   // seul le premier morceau d'un mot ouvre la phrase
  refuse('Appuie sur Espace.', 'hors-lexique', 'Espace');   // un nom de touche se met en tête de phrase
});

test('lexique : la voix du carnet n\'emploie aucun terme interdit, au singulier ni au pluriel ; les textes d\'Éveil passent', () => {
  for (const t of INTERDITS) {
    const pl = t.endsWith('eau') ? t + 'x' : t + 's';
    for (const forme of [t, pl, autreCasse(t)]) refuse(`Ce matin, ${forme} encore.`, 'carnet', forme, { carnet: true });
    assert.ok(!relever(`Ce matin, ${t} encore.`).some(m => m.regle === 'carnet'), `hors du carnet, « ${t} » n'est pas un interdit`);
  }
  for (const t of CARNET_EVEIL) conforme(t, { carnet: true });
  for (const t of CONSEILS_EVEIL) conforme(t);
  refuse(CONSEILS_EVEIL[2], 'carnet', 'jeton', { carnet: true });   // « jeton » : permis au conseil, jamais au carnet
});

test('lexique : les textes des structures n\'emploient que le lexique (noms, descriptions, phrases d\'une partie entière)', () => {
  for (const [nom, le] of Object.values(CLASSES)) { conforme(nom); conforme(`Voici ${le}.`); }
  const exemples = {
    tronc: { longueur: 35, part: 0.13 }, delta: { gisement: 2, rayons: 5 }, boucle: { aire: 2280, perimetre: 181.2, enferme: 'obstacle' },
    pont: { longueur: 12, isole: 2 }, charniere: { groupes: 3, gisement: 2 }, plexus: { jonctions: 4, branches: 5 },
    fragment: { taille: 9, nourri: 1 }, avancee: { taille: 6, rythme: 2, cap: 'NE' }, fourche: {}, etoile: { branches: 4 },
    empreinte: { longueur: 20, empreinte: 0.4 }, isthme: { part: 0.2, largeur: 1.5 }, declin: { longueur: 12, part: 0.01 },
  };
  for (const t of TYPES) for (const cl of t.classes) conforme(decrire(t.nom, cl, exemples[t.nom] || {}));
  for (const cap of CAPS.filter(Boolean)) conforme(decrire('avancee', 'avancee', { taille: 7, rythme: 1.25, cap }));
  const { monde, org, joueur } = sceneJeu({ graine: 7 }); let n = 0;
  for (let t = 0; t < 3000; t++) {
    joueur.tic(); avancer(monde);
    for (const e of monde.evenements) if (e.type === 'structure') { conforme(phraseStructure(e)); n++; }
    monde.evenements.length = 0;
  }
  assert.ok(n >= 15, `${n} phrases du journal`);
  const s = [], nv = lireStructures(monde, org, s);
  assert.ok(nv >= 3, `${nv} structures visibles`);
  for (let i = 0; i < nv; i++) conforme(decrireStructure(s[i]));
});

test('lexique : des données seules, sans import ni accès au monde ou au navigateur', () => {
  const src = readFileSync(new URL('../src/interface/textes/lexique.js', import.meta.url), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  assert.ok(!/^\s*import\s/m.test(src) && !/\bimport\s*\(|\bdocument\b|\bwindow\b|\bmonde\b/.test(src), 'ni import, ni DOM, ni monde');
});
