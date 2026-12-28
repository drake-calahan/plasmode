// PLASMODE v2 — les textes de l'acte I à l'écran (cahier du jalon 2, § 5.1 à § 5.6, § 4.6) : le marqueur de menace, les
// jetons immobilisés, les feuilles neuves du § 5.4 (rivale, structure et épingle d'une rivale, Traiter, observateur), les
// boutons des actes, les aperçus du panneau Pouls, l'écran de la pioche et la carte « Fin de l'acte I ». Données et
// fonctions pures, sans DOM ni monde ; hud.js les met en page. Chaque texte passe le relevé du lexique (J2-54).
// Typographie d'Éveil : signe moins « − », virgule décimale, « ± 0 » pour zéro.
//
// Les noms provisoires (§ 7.9 : un nom que le cahier emploie et que le lexique n'a pas) sont listés dans NOMS_PROVISOIRES
// avec le terme que le lot I propose ; tant que le directeur ne les a pas arrêtés, l'écran garde le nom provisoire
// (RENOMMAGES_ARRETES est vide). Le relevé de textes-j2.test.mjs refuse chaque nom provisoire dont le terme est arrêté.
import { LEXIQUE } from './lexique.js';
import { duree } from './eveil.js';
import { nomStructure, PAGE_JOUR_1 } from './eveil.js';
import { TYPES_STRUCTURE } from '../lecteur-trame.js';
import { paradeAnnonce } from './parades.js';

const gele = o => Object.freeze(o);

/** Une décimale, virgule décimale : 4,1. */
export const virgule = (x, n = 1) => (Number.isFinite(x) ? Math.abs(x) < 0.5 * 10 ** -n ? 0 : x : 0).toFixed(n).replace('.', ',').replace('-', '−');
/** Un écart signé à une décimale : « + 1,0 », « − 0,5 », « ± 0,0 ». */
export const ecart = (x, n = 1) => {
  const r = Math.round((Number.isFinite(x) ? x : 0) * 10 ** n) / 10 ** n;
  return r > 0 ? `+ ${virgule(r, n)}` : r < 0 ? `− ${virgule(-r, n)}` : `± ${virgule(0, n)}`;
};
/** Un entier signé : « + 4 », « − 1 », « ± 0 ». */
export const signeEntier = n => { const r = Math.round(n); return r > 0 ? `+ ${r}` : r < 0 ? `− ${-r}` : '± 0'; };

/** Les boutons des actes et des écrans du J2 (Commandes et boutons du lexique ; « Poussée ici » et les noms provisoires). */
export const BOUTONS = gele({
  retracter: 'Rétracter', trancher: 'Trancher', lever: 'Lever', poussee: 'Poussée ici',
  // (lot I5-carmin-b, décision 145 h, voie P2) [Remplacer] sur la feuille de l'épingle
  // (sprint S1, lot S1-1b, § 3.2) [Tenir] sur la feuille de l'épingle
  tenir: 'Tenir',
  // (T2b-1b, 4) sur la feuille d'une croix « Rompu ici » : l'ordre de la barre, ses deux bras déjà trouvés
  recoudre: 'Relier',
  // (lot S1-1d, § 3.2) [D'abord] sur la feuille de l'épingle : elle est servie la première
  dabord: 'D\'abord',
  // (décision 154 f ; 157 i) l'Appel à l'endroit touché, sur la feuille d'une rivale, d'une de ses formes ou de ses épingles
  appel: 'Appel ici',
  appelFlocon: 'Appel au flocon',   // (décision 163 b) un flocon qu'elle couvre
  appelCoeur: 'Appel au cœur',   // (décision 212 a) il suit son cœur
  // (décision 164 b) l'aperçu d'une Morsure que le corps ne peut pas mener d'ici : l'Appel d'abord, la Morsure voulue ensuite
  appelJusquici: 'Appel jusqu\'ici', repartir: 'Repartir', appelCorps: 'Appel ici', mordreQuandMeme: 'Mordre quand même', mordre: 'Mordre',
  remplacerEpingle: 'Remplacer', morsure: 'Morsure', traiter: 'Traiter',
  devorer: 'Dévorer', epargner: 'Épargner', confirmer: 'Confirmer', leverRetracter: 'Lever et rétracter', prendre: 'Prendre', passer: 'Passer', fantomeCarte: 'Fantôme 10 pouls',
  rejouerActe: "Rejouer l'acte", pouls: 'Pouls', lame: 'Lame', fermer: 'Fermer',
  // (décision 93 a du J2, dette du premier lot d'interface du J3) le bouton de la carte de titre qui ouvre l'aide des gestes
  gestes: 'Gestes',
  // (lot I4 du J3, partie 5 § 3.1 et § 3.2) les actes d'échange de la feuille de la rivale, de l'épingle avec proposition et
  // de la feuille de Troc ; [‹] revient d'une étape (Choix de la partie 5 § 3.2)
  troc: 'Troc', tribut: 'Tribut', pacte: 'Pacte', fusionner: 'Fusionner', accepter: 'Accepter', refaire: 'Refaire', retour: '‹',
});

// (Lot U1d du J3, U1-14 ; audit § 3.4, maquettes detour-1-debut-823 et contact-1-azur-823) Sous la disposition u1, chaque
// bouton de coin porte un signe (18 px) et un mot (14 px) : [signe, mot]. Le bouton du temps porte l'horloge ◷ et sa
// vitesse (« × 1 », « × 0 » à la vitesse 0 du banc ; en pause, la vitesse choisie), écrite par vitesse() de
// textes/eveil.js ; en pause, le bouton Pause montre « ▶ Jouer » (lot U1e). (Commentaire d'avant u1e : « (« × 1 »,
// « pause ») … le signe ▶ (reprendre) » ; corrections d'U1e, m5 de contre-u1e.)
export const SIGNES_BOUTONS = gele({
  lentille: gele(['◎', 'Lentille']), plus: gele(['⊕', 'Zoom']), moins: gele(['⊖', 'Zoom']), pause: gele(['❚❚', 'Pause']),
  // (lot U1e, décision 138 c : le relecteur lisait « ❚❚ Pause » et « ▶ pause », deux boutons du temps au même signe) en
  // pause, le bouton Pause dit « ▶ Jouer » ; le bouton du temps porte l'horloge ◷ et sa vitesse. Avant :
  //   reprendre: gele(['▶', 'Pause']), vitesse: gele(['▶', '']),
  // (vu au banc final-2 : « Reprendre » débordait du bouton de 56 px en 823 × 707 ; un mot de 5 signes y tient) puis :
  //   reprendre: gele(['▶', 'Reprendre']),
  reprendre: gele(['▶', 'Jouer']), vitesse: gele(['◷', '']), passer: gele(['▶▶', '× 4']), pouls: gele(['♥', 'Pouls']), lame: gele(['⟋', 'Lame']),
  // (sprint S1, lot S1-1d, § 3.5 : aucun état porté par la couleur seule) la Lame armée ; avant, seul le fond du bouton changeait
  lameArmee: gele(['⟋', 'Armée']),
});

/**
 * Les noms provisoires (§ 7.9 ; § 0.6, décision 24 c) : le nom que le cahier emploie, où il paraît, s'il s'écrit entre
 * crochets (un bouton), et le terme du lexique que le lot I propose au directeur.
 */
export const NOMS_PROVISOIRES = gele([
  gele({ nom: 'Prendre', crochets: true, ou: 'bouton de la pioche (§ 5.6)', propose: 'Exprimer' }),
  gele({ nom: 'Fantôme 10 pouls', crochets: true, ou: 'bouton des cartes de Plasticité, Rythme et Largeur (§ 5.6)', propose: 'Lire' }),
  gele({ nom: 'exploratrice', crochets: false, ou: 'aperçu de la Curiosité (§ 5.3) et conseil du tic 0 du jour 5 (§ 4.7)', propose: 'Avancée' }),
  gele({ nom: 'Poussée ici', crochets: true, ou: 'bouton de la feuille de ton épingle (§ 5.4)', propose: 'Poussée' }),
  gele({ nom: "Rejouer l'acte", crochets: true, ou: "bouton de la carte « Fin de l'acte I » (§ 4.6)", propose: 'Rejouer' }),
]);
/** Les renommages arrêtés par le directeur (décision 49, appliquée par la décision 93 b) : { nom provisoire: terme }. */
// « exploratrice » n'a pas de bouton : Avancée est déjà le nom d'une structure (lexique), et l'écran la dit sans nom
// (« cellules en quête », « tu vois plus loin ») ; le relevé refuse toujours « exploratrice ».
export const RENOMMAGES_ARRETES = gele(Object.fromEntries(NOMS_PROVISOIRES.map(n => [n.nom, n.propose])));
/** Le texte d'un bouton, le terme arrêté s'il y en a un. */
export const bouton = nom => RENOMMAGES_ARRETES[BOUTONS[nom]] ?? BOUTONS[nom];

/** Le nom d'une souche par son code (champ 23) : 2 Azur, 3 Carmin, 4 Lichen (l'ordre de la famille du lexique). */
export const nomSouche = code => LEXIQUE['Rivales et souches'][(code | 0) - 2] ?? LEXIQUE['Rivales et souches'][0];
/** « d'Azur », « de Carmin ». */
export const deSouche = nom => (/^[AEIOUÉÈÊÂÎÔÛaeiouéèêâîôû]/.test(nom) ? `d'${nom}` : `de ${nom}`);

// ---------------------------------------------------------------- l'aide des gestes (§ 6.1 ; décision 92 c)

/**
 * L'aide des gestes de l'acte I, voix de l'instinct : les gestes du § 6.1 et les deux règles que la décision 92 (c)
 * confirme : le toucher sur le sol d'un gisement révélé, au bord du corps (ou sur une cellule du corps qui en porte un),
 * donne l'Appel quand seules tes structures sont candidates (2c96fc3) ; l'appui long (500 ms) ouvre la feuille de toute
 * structure du joueur (variante B, 851804e). Son écran (décision 93 a du J2, tâche I1b du J3) : la carte « Les gestes »
 * de l'écran du J2, ouverte par [Gestes] sur la carte de titre de chaque lieu (ecran-j2.js), une ligne par geste, dans
 * l'ordre de cet objet. (Lot S1-1d, docs/v2/s1/SPEC.md § 3.2) Les touches neuves s'y lisent : Tab, F et Suppr pour les
 * épingles, V, B, et le bouton du milieu.
 */
export const AIDE_TITRE = 'Les gestes';
/** (S1-2c2, décision 164 h ; WCAG 2.1.4) Le choix de la page des gestes : l'état écrit sur le bouton, et ce qu'il change. */
export const RACCOURCIS = gele({
  actifs: ['Raccourcis d\'une lettre : actifs', 'Une lettre, un chiffre ou un signe donne un ordre. Touche ce bouton pour les couper.'],
  coupes: ['Raccourcis d\'une lettre : coupés', 'Tab va d\'une case à l\'autre. Entrée la presse. Maj et une flèche posent la croix. Les flèches la mènent.'],
});
export const AIDE_GESTES = gele({
  appel: 'Glisse depuis ton corps et relâche ailleurs que sur une rivale : un Appel. Toucher le sol libre ou une tache appelle aussi. Tab va d\'une épingle à l\'autre. F la met d\'abord. Suppr la lève.',
  // (décision 260 e, tâche T2b-20) forme d'avant : « Le bouton du milieu ou les flèches déplacent la vue », à la fin de `lire` ; rien n'en disait le geste au doigt
  vue: 'Déplacer la vue : au doigt, glisse depuis le sol vide ; à la souris, glisse avec le bouton du milieu ; au clavier, les flèches. La grossir : deux doigts, ou la molette.',
  appelFlocon: 'Un flocon que tu sens, sous ton corps ou à son bord : touche-le, c\'est un Appel, même sur un de tes chemins.',
  feuille: 'Appui long sur une de tes structures : sa feuille, même sur un flocon. Hors des flocons, un toucher l\'ouvre aussi.',
  morsure: 'Le même glisser, relâché sur une rivale : une Morsure.',
  // (tâche S1-2c1, décision 161 a, c, e) la barre d'ordres, la Route, la croix du clavier
  barre: 'La barre du bas porte tes ordres : touche une case, ou tape sa lettre, puis touche ta cible. L\'ordre vaut une fois. Retoucher la case le range.',
  route: 'La Route : touche deux à quatre jalons, puis Envoyer. Maj tenue à la souris, chaque clic pose un jalon ; la relâcher envoie la Route.',
  lame: `La Lame armée, traverse une veine et relâche : une coupe, puis [${bouton('confirmer')}]. À la souris : glisser au bouton droit.`,
  pouls: 'Le bouton Pouls ouvre les crans ; chacun montre son effet chiffré avant le choix.',
  // (le bouton de la pioche garde son nom provisoire tant que la décision 49 n'est pas appliquée : rapport du lot d92)
  pioche: 'Touche une carte pour l\'ouvrir en grand, puis son bouton pour la choisir.',
  lire: 'Au doigt, l\'appui long lit ce qui est sous le doigt ; à la souris, le survol. V ou le bouton Lentille l\'allume et l\'éteint ; éteinte à l\'instant, un appui de plus ouvre la suivante, s\'il y en a une. B tenue ralentit le temps.',
  croix: 'C pose une croix sur ton cœur, les flèches la mènent. Entrée donne l\'ordre, comme un toucher. Deux fois sur ton cœur : [Déplacer le cœur], là où il s\'ouvre. Échap range la croix.',
});

// ---------------------------------------------------------------- le bandeau (§ 5.1)

/** Le marqueur de menace : le scalpel annoncé, la Vigilance permanente, la lampe annoncée ou allumée. */
export const menaceScalpel = tics => `Scalpel · ${duree(tics)}`;
export const menaceLampe = tics => `Lampe · ${duree(tics)}`;
/** (Lot U1a du J3, U1-4 ; audit D3, M6, § 3.8) Le panneau Menace : le mot d'en-tête, le titre (le temps qui reste, en
 * clair) et la ligne qui dit ce que fait la menace ; sur la toile, la plaque du cercle. La lampe allumée (Choix du lot
 * U1a, au directeur : l'audit n'écrit que la lampe annoncée) : « Lampe allumée, encore 1:11 », « Elle brûle le flocon
 * marqué. » */
export const MOT_MENACE = 'Menace';
export const SIGNE_SCALPEL = '\u2702';
export const titreScalpel = tics => `Scalpel dans ${duree(tics)}`;
export const titreLampe = tics => `Lampe dans ${duree(tics)}`;
export const titreLampeAllumee = tics => `Lampe allumée, encore ${duree(tics)}`;
export const LIGNE_SCALPEL = 'Il coupera le chemin où passe le plus.';
/** (Lot U1e du J3, décision 138 a) Le scalpel daté, avant son annonce (sa cible n'est pas encore choisie) : ce qu'il
 * coupera et la parade. */
// (sprint S1, lot S1-1d, § 2.11, voie a de la proposition 13 bis : avant son annonce, le coup n'est que possible ; sans pont ni
// tronc à viser, il n'a pas lieu. Avant : « Scalpel dans 5:59 », un décompte lu dans les données du lieu, et « Il coupera ton
// chemin le plus passant. Un second chemin autour de la pierre te garde relié. »)
export const titreScalpelPossible = tics => `Scalpel possible à ${duree(tics)}`;
// (S1-1d, S1-05) les formes courtes du marqueur du portrait (deux lignes de 90 px)
export const scalpelCourt = tics => `Scalpel dès ${duree(tics)}`;
export const vigilanceCourte = (v, seuil = 6) => `Vu : ${Math.round(v)}, agit dès ${seuil}`;
export const LIGNE_SCALPEL_PREVU = 'S\'il trouve un pont ou un tronc. Un second chemin te garde relié.';
export const LIGNE_LAMPE = 'Elle brûlera le flocon marqué.';
export const LIGNE_LAMPE_ALLUMEE = 'Elle brûle le flocon marqué.';
/** (Décision 230 g, lot T3-1) La lampe à deux octants (Le dédale, Carmin) : elle ne vise aucun flocon et ne brûle rien ; les cellules qu'elle éclaire n'absorbent plus et leur entretien est quadruplé (observateur.js). Avant, elle promettait de brûler un flocon marqué que rien ne marquait. */
export const LIGNE_LAMPE_OCTANTS = 'Elle ne brûle rien, mais une part de ton corps ne prendra plus de sucre et en dépensera plus.';
export const LIGNE_LAMPE_OCTANTS_ALLUMEE = 'Elle ne brûle rien, mais une part de ton corps ne prend plus de sucre et en dépense plus.';
export const plaqueScalpel = tics => `${SIGNE_SCALPEL} Scalpel ${duree(tics)}`;
export const plaqueLampe = tics => `Lampe ${duree(tics)}`;
// (S1-1d, § 3.4 ; avant, « Vigilance 8/6 », qui ne dit ni qui ni quoi ; S1-2d, 189 : « (au-delà de 6, il agit) », alors qu'il agit à 6)
export const menaceVigilance = (v, seuil = 6) => `Le laborantin t'observe : ${Math.round(v)} (dès ${seuil}, il agit).`;
/** (Lot V1 du J3, décision 148 b) Un cœur d'une rivale à la merci du joueur (champ 28) : le panneau Menace dit qui et le
 * temps qui reste, la ligne ce qu'il faut faire ; le marqueur d'avant (portrait, acte II) « À ta merci · 0:17 ». */
export const MOT_MERCI = 'À ta merci';
export const titreMerci = (souche, tics) => `${nomSouche(souche)} à ta merci, encore ${duree(tics)}`;
export const menaceMerci = tics => `À ta merci · ${duree(tics)}`;
export const LIGNE_MERCI = 'Choisis Dévorer ou Épargner avant la fin.';
/**
 * L'objectif abrégé des lieux 2 à 4 (§ 4.3 à § 4.5 ; Éveil garde objectifAbrege de eveil.js), par le type d'objectif du
 * champ 14 : la première ligne ; la seconde est le décompte (au Détour, celui du prochain prélèvement annoncé ; ailleurs,
 * le temps restant). (Lot S1-1b, décision 153 a : Azur, les deux voies ; avant, « Azur : épargnée ou plus de cellule ».)
 */
export const OBJECTIFS_ABREGES = gele({ relie: 'Flocon riche relié après 2 prélèvements', rivale: 'Azur : sans flocon ou cœur pressé, 6 s', tenir: 'Caché touché, riche tenu après la lampe' });
/**
 * (Lot U1a, U1-2 ; audit-design.md D1, C1, M6 et § 3.8 ; décision 125 c) Le panneau Objectif de l'acte I en paysage : le
 * mot d'en-tête, puis le but en gros et sa condition, par le type d'objectif du champ 14 ; l'étape et le temps restant
 * sont écrits à part (etapePrelevements, tempsRestant). OBJECTIFS_ABREGES reste la carte du portrait.
 */
export const MOT_OBJECTIF = 'Objectif';
export const OBJECTIFS_PANNEAU = gele({
  // (lot U1e, décision 138 c) la condition dit le délai (objectif.duree de detour.json : 900 tics, 1:30 ; une évaluation
  // tenue suffit, décision 87 b) et `issue` dit ce qu'est un prélèvement et ce qui fait monter son compte (OB_ETAPE : les
  // prélèvements passés, au tic du scalpel). Avant : condition: 'Garde-le relié après 2 prélèvements'. Vu au banc
  // final-2 : deux lignes de condition et trois d'issue faisaient passer le panneau à 193 px, sous la Menace (sa place en
  // a 136 à e = 1) ; une ligne chacune : 34 signes au plus en 823 × 707, 29 en 1400 × 966 (19 px dans 262 px). Forme
  // de c :
  //   condition: 'Après chaque prélèvement, relie-le dans la 1:30.',
  //   issue: 'Un prélèvement : le scalpel coupe ton chemin le plus passant. Le compte monte à chaque coupe.'
  // puis (deux lignes en 1400 × 966) : condition: 'Après un coup, relie-le en 1:30.', issue: 'Prélèvement : un coup de scalpel.'
  // puis 'Coupé : relie-le en 1:30.', lu comme un état pendant que la jauge montait (décision 157 k, joueur neuf, N14).
  // La Menace dit qui coupe (« Scalpel dans 5:59 », « Il coupera ton chemin le plus passant »).
  relie: gele({ but: 'Relie le flocon riche', condition: 'Coupé ? Relie-le en 1:30.', issue: 'Prélèvement : une coupe.' }),
  // (lot U1e, décision 138 b) issue : ce qui arrive à 0:00 (la fin datée : le lieu est perdu)
  // (lot V1, décision 148 b) les deux voies et leur progression, lues au champ 47 (voiesRivale) ; le but et la condition
  // ci-dessous sont ceux d'une trame sans ce champ. Forme d'avant : but: 'Azur : l\'épargner, ou ne lui laisser aucune
  // cellule', condition: ''
  // (lot S1-1b, décision 153 a et c ; docs/v2/j3/neuf-v1-b.md § 5.1) le but, le moyen de la merci (la condition d'assiegee,
  // traiter.js : aucune de ses cellules sur un flocon non vide, MERCI.pas pas de suite), l'autre voie. Forme d'avant : but:
  // 'Épargner ou dévorer : mets son cœur à ta merci', condition: 'ou ne lui laisse aucune cellule'
  // (décision 260 d) l'autre voie : presser son cœur, qui se rend au lieu de mourir (traiter.js, seRend) ; un joueur neuf ne l'a apprise qu'à 4:29. Forme d'avant : etape: 'ou tue toutes ses cellules'
  rivale: gele({ but: 'Mets Azur à ta merci, puis choisis', condition: 'Prive-la de flocons, 6 s de suite', etape: 'ou presse son cœur, 6 s', issue: 'À 0:00, le lieu est perdu.' }),
  // (S1-1d, § 3.4 : les deux étapes, la première cochée une fois le flocon caché touché ; le texte est celui du SPEC. Avant :
  // but: 'Touche le flocon caché, puis tiens le riche après la lampe', condition: '')
  tenir: gele({ but: '1. Trouve le flocon caché (la Curiosité aide).', condition: '2. Après la lampe, tiens le flocon riche.' }),
});
/**
 * (Lot V1 du J3, décision 148 b ; refondu au lot S1-1b, décision 153 a et c, et à la décision 260 d) Les deux voies de l'objectif rivale, affamer et presser : le moyen
 * de la merci et son état, lus au champ 47 (`sansFlocon` : VO_ASSIEGEE, la souche assiégée ; `compte` sur `pas`, un pas par seconde). Sans le champ (pas ≤ 0),
 * les voies sans leurs nombres. Forme d'avant, pour la seconde : « ou tue toutes ses cellules (reste 47, dont 12 visibles) ».
 * (Décision 162 e) Le moyen reste dit, et l'état de son cœur (champ 51) le suit. Avant : « Prive-la de flocons : 6 s de suite (0/6) » jusqu'au premier pas, et
 * « Elle est sans flocon : … » : rien ne disait si on s'en approchait. (S1-2c2) Un nombre ne quitte pas son « S » à la ligne (U+00A0) : à
 * 390 px, « encore 57 » puis « S » seul. (Décision 210-1) `sens` (vivres-azur.js, sensDuCompte) : pressé, il redescend, ou de la faim seule. « de suite » ne se dit plus que du siège ; avant : « Son cœur est pressé : 6 s de suite (3/6) ».
 * (Décision 253 d) Tant qu'un flocon la nourrit, l'état d'Azur, jamais un sucre ni un geste : `flocons`, combien nourrissent son cœur (−1 sans le champ 51) ; `avant`, elle en a eu plus d'un, et
 * seulement alors il lui en « reste » un. Avant (246), « Son cœur mange : encore 196 S » : un nombre qui ne dit pas quoi en penser ; le toucher d'un flocon le dit. Plus rien ne la nourrit : « Son cœur ne mange plus ».
 */
const COMPTE = ['Son cœur est pressé', 'Le compte redescend', 'Son cœur'], COMPTE_BREF = ['Le cœur d\'Azur est pressé', COMPTE[1], 'Le cœur d\'Azur'];
/** (Décision 232 d) Ce que disent d'un cœur que tu ne vois pas la feuille d'Azur et son corps ; la carte n'en montre pas d'endroit. (Suite de 255) Le mot de la barre du téléphone, « caché ». Forme d'avant : « Son cœur n'est pas en vue. » (260 d) Au panneau, c'est l'état de l'autre voie (voiePresser) : un cœur caché ne se presse pas. */
export const COEUR_PAS_EN_VUE = 'Son cœur est caché.';
// (Décision 246) tant qu'un flocon le nourrit, il mange, même quand il reste peu
/** (Décision 253 d) L'état d'Azur au panneau : sur combien de flocons son cœur mange. (Suite de 255) Un seul : autant de lignes qu'avant 251, à 1400 comme à 823 ; forme d'avant : « Son cœur mange sur un seul flocon. » `avant` : elle en a eu plus d'un.
 * `table` : ce qu'elle a sous elle la mène à la fin du lieu, au train de la dernière minute (vivres-azur.js). (260 d) Dit à la voie que cela ferme, avec leur nombre ; forme d'avant : « Elle a de quoi manger jusqu'à 0:00. », à la place de l'autre voie, celle qui restait. */
// (suite de 265) Elle en a eu plus d'un : « Il ne lui reste qu'un flocon », les mots qui envoient à son cœur, restent à l'identique, et la suite tient dans la même ligne : quarante signes étroits, 226 px sur 233 à 823, mesurés dans
// la vraie page. Trop longs d'une ligne : « …, assez jusqu'à 0:00. », « …, assez jusqu'au bout. ». Forme d'avant, dans ce cas aussi : « Un seul lui suffit jusqu'à 0:00. »
export const etatFlocons = (n, avant = false, table = false) => (table ? (n === 1 ? (avant ? 'Il ne lui reste qu\'un flocon, il durera.' : 'Un seul lui suffit jusqu\'à 0:00.') : `Elle en a ${n}, assez jusqu'à 0:00.`)
  : n === 1 ? (avant ? 'Il ne lui reste qu\'un flocon.' : 'Un seul flocon nourrit son cœur.') : `Son cœur mange sur ${n}\u00a0flocons.`);
/** (Décision 241 e) Il faut plus de force que sa tenue : une de plus, dans l'unité de l'écran ; tant que tu ne le presses pas, ta force n'est jamais plus haute que sa tenue. */
export const ilEnFaut = (force, tenue) => `ta force ${force}, il en faut ${tenue + 1}`;
/**
 * (Décision 260 d) L'autre voie et son état : presser son cœur. `etat` : 'cache', il est hors de vue ; 'loin', aucune cellule à toi ne le touche ; 'faible', elles le touchent sans le presser (`a`, leur force, `b`, sa tenue : les mots de son
 * étiquette) ; 'presse', elles le pressent ; 'cede', il cède dans `a` pas, avant les six. '' : sans état. Tant que tu le presses, c'est affamer, l'autre voie : voieAffamer.
 */
export const voiePresser = (etat, a = 0, b = 0) => `${OBJECTIFS_PANNEAU.rivale.etape}${{ cache: ' : il est caché.', loin: ' : tu ne le touches pas.', faible: ` : ${ilEnFaut(a, b)}.`, presse: ' : tu le presses.', cede: ` : il cède dans ${a}\u00a0s.` }[etat] ?? ''}`;
export const voieAffamer = n => `ou prive-la de flocons : ${n === 1 ? 'un seul le nourrit' : `il mange sur ${n}`}.`;
/** (260 d) `dans` : à combien de pas il est de ta merci (pression.js) ; plus tôt que les six, il cède : la plus proche des deux fins. À ta merci, le temps est arrêté et il n'y a plus qu'à choisir. */
const cedeAvant = (compte, pas, sens, dans) => sens === 0 && dans > 0 && dans < pas - compte;
export const A_TA_MERCI = 'Son cœur est à ta merci.', CHOISIR_MERCI = 'Choisis : dévorer ou épargner.';
export const etatDuCoeur = (compte, pas, sansFlocon, flocons, sens = 0, avant = false, table = false, dans = 0) => compte >= pas ? A_TA_MERCI
  : sansFlocon || (flocons === 0 && compte === 0) ? `Son cœur ne mange plus : ${pas}\u00a0s de suite (${compte}/${pas})`
    : compte > 0 ? `${COMPTE[+sens]} : ${cedeAvant(compte, pas, sens, dans) ? `il cède dans ${dans} s` : `${compte} s sur ${pas}`}`
      : `${OBJECTIFS_PANNEAU.rivale.condition}. ${etatFlocons(flocons, avant, table)}`;
/**
 * (S1-2c2, décision 164 h) La condition vivante de Premier contact à la barre du portrait, deux lignes de 20 signes au plus (§ 5.1 du J2) :
 * l'état d'Azur, le compte du siège ou de la pression. Avant : OBJECTIFS_ABREGES.rivale, un texte fixe, qui reste sans vivres. (Décision 253 d) `table` : elle a de quoi manger jusqu'à 0:00 ; une seule
 * phrase tient ici (quarante-quatre signes), elle dit les deux, et ne parle pas de son cœur : qu'il soit hors de vue n'y change rien. À cette taille le panneau n'a pas de titre : chaque phrase nomme Azur.
 * (Décision 260 d) `loin` : son cœur est en vue et aucune cellule à toi ne le touche ; la phrase dit les deux voies en état. Forme d'avant : « Le cœur d'Azur mange sur 2 flocons », la première seulement.
 * (Suite de 265) Son dernier flocon, et il la mène à 0:00 : la même chose qu'au panneau. Formes d'avant : « Azur mange jusqu'à 0:00, rien ne la presse », « Azur a un flocon, assez jusqu'à 0:00 », qui taisaient que c'est le dernier.
 */
export const conditionBreve = (compte, pas, sansFlocon, flocons, sens = 0, cache = false, avant = false, table = false, loin = false, dans = 0) => compte >= pas ? 'Le cœur d\'Azur est à ta merci : choisis'
  : sansFlocon || (flocons === 0 && compte === 0) ? `${cache ? 'Cœur d\'Azur caché, sans flocon' : 'Le cœur d\'Azur ne mange plus'} : ${compte} s sur ${pas}`
    : compte > 0 ? (cedeAvant(compte, pas, sens, dans) ? `${COMPTE_BREF[0]}, il cède dans ${dans} s` : `${COMPTE_BREF[+sens]} : ${compte} s sur ${pas}`)
      : table ? (flocons === 1 && avant ? 'Azur : plus qu\'un flocon, il durera' : loin ? 'Azur mange jusqu\'à 0:00, rien ne la presse' : `Azur a ${flocons === 1 ? 'un flocon' : `${flocons}\u00a0flocons`}, assez jusqu'à 0:00`)
        : loin ? (flocons === 1 && avant ? 'Azur : plus qu\'un flocon, rien ne la presse' : `Azur a ${flocons === 1 ? 'un flocon' : `${flocons}\u00a0flocons`}, rien ne presse son cœur`)
          : flocons === 1 ? (cache ? `Cœur d'Azur caché, ${avant ? 'plus qu\'un' : 'un seul'} flocon` : avant ? 'Azur n\'a plus qu\'un flocon' : 'Le cœur d\'Azur mange sur un seul flocon')
            : `${cache ? 'Cœur d\'Azur caché, il' : 'Le cœur d\'Azur'} mange sur ${flocons}\u00a0flocons`;
/** (Décision 163 h) Un flocon de plus nourrit son cœur : dit 6 s à la place de la condition, en couleur d'alerte (vivres-azur.js). */
// (décision 253 d) le compte à la place du sucre ; forme d'avant : « Son cœur a un flocon de plus : encore 835 S »
export const FLOCON_DE_PLUS = n => `Son cœur a un flocon de plus : ${n} en tout`, FLOCON_DE_PLUS_BREF = n => `Azur a un flocon de plus : ${n} en tout`;
/** (Décision 244) Il ne mangeait plus rien, et un flocon le nourrit : le même, ou un autre. Forme d'avant : « Un flocon retrouvé » (203-4), qui ne disait pas par qui. (253 d) Le nombre parti, « Azur couvre plus de sucre » (203-4), qui disait pourquoi il montait, part aussi. */
export const MANGE_DE_NOUVEAU = 'Son cœur mange de nouveau', MANGE_DE_NOUVEAU_BREF = 'Le cœur d\'Azur mange de nouveau';
/** Les phrases du panneau d'une trame qui porte le compte (`pas` > 0) ; sans lui, les deux voies sans leurs nombres. L'autre voie se dit à part (vivres-azur.js, autreVoie). */
export const voiesRivale = (compte, pas, sansFlocon, flocons = -1, sens = 0, avant = false) => ({
  but: OBJECTIFS_PANNEAU.rivale.but, etape: OBJECTIFS_PANNEAU.rivale.etape,
  condition: !(pas > 0) ? OBJECTIFS_PANNEAU.rivale.condition : flocons >= 0 ? etatDuCoeur(compte, pas, sansFlocon, flocons, sens, avant) : `${sansFlocon ? 'Elle est sans flocon' : 'Prive-la de flocons'} : ${pas} s de suite (${compte}/${pas})`,
});
/** (S1-1d, § 3.4) La première étape de La lampe, cochée. */
export const ETAPE_CACHE_TROUVE = '✓ 1. Flocon caché trouvé.';
/** (U1-3) L'étiquette de l'anneau de l'objectif sur la toile, sous le gisement visé (OB_GISEMENT). */
export const ETIQUETTE_OBJECTIF = 'Objectif · flocon riche';
/** (Lot U1c, U1-10 ; audit C1) L'étiquette bleue d'Azur sur la toile, à côté de son anneau ; (décision 258 a) d'une autre rivale montrée, son nom. */
export const etiquetteRivale = nomSouche;
/** (Décision 162 e) La même quand l'anneau est sur son cœur : c'est lui qu'on affame ou qu'on presse. (Décision 244) Formes d'avant : « Azur · Humeur − 3 », « Cœur d'Azur · Humeur − 3 ». */
export const coeurDe = souche => COEURS_DE[(souche | 0) - 2] ?? COEURS_DE[0];
const COEURS_DE = LEXIQUE['Rivales et souches'].map(nom => `Cœur ${deSouche(nom)}`);
/** (Décision 162 e) L'Appel d'une rivale affamée sur un flocon : un rendez-vous. */
export const vientManger = souche => `${nomSouche(souche)} vient manger ici`;
/**
 * (Décision 218 c) Ce que l'aperçu d'une coupe chez une rivale dit de son cœur, par ce que la trame annonce (champ 57, PHRASES_LAME) : une seule à la fois. « Par là » : le filet qui reste
 * est tracé sur la carte. La quatrième est hors de la décision : il ne mangeait déjà plus, et « ne mangera plus » donnerait à cette coupe ce qu'une autre a fait. Forme d'avant (162 e) :
 * « Cette coupe affame Azur », devinée de ce que la carte montrait.
 */
export const DIRES_LAME = Object.freeze([null, 'Son cœur ne mangera plus', 'Son cœur mangera encore, par là', 'Tu ne vois pas son cœur', 'Son cœur ne mange déjà plus']);
/** (Décision 236 b) Qui cette coupe coupe, le premier mot de son aperçu ; `souche` : 0, le joueur. */
export const quiEstCoupe = souche => (souche > 0 ? `Tu coupes ${nomSouche(souche)}` : 'Tu te coupes');
/** (236 b) Sans Appel libre, l'aperçu garde la rivale et le dit. */
export const sansAppelPourCouper = souche => `Aucun Appel libre pour couper ${nomSouche(souche)}`;
/** (236 b) Le bouton d'à côté de [Confirmer], quand le trait croise les deux corps : l'autre. */
export const plutot = souche => (souche > 0 ? `Plutôt ${nomSouche(souche)}` : 'Plutôt ton bras');
/** Le nombre de prélèvements du Détour, celui de la condition (detour.json, objectif.prelevements). */
export const PRELEVEMENTS_DETOUR = 2;
/** (Décision 226 a) Les tics que le flocon riche doit tenir de suite après la dernière coupe (detour.json, objectif.suite). */
export const SUITE_DETOUR = 200;
/** « Prélèvements : 1 sur 2 » : les prélèvements passés (annonces finies du champ 26) sur ceux du lieu. */
export const etapePrelevements = (k, n) => `Prélèvements : ${k} sur ${n}`;
/** « Temps restant 8:34 » : jusqu'à la fin datée du lieu (champ 14, OB_FIN). */
export const tempsRestant = tics => `Temps restant ${duree(tics)}`;
/** (Décision 262 c) À 0:00, Azur à ta merci : l'horloge attend ta réponse (regle.js, finDatee). La ligne du temps, puis, avant 0:00, celle d'en dessous quand la merci y sera encore ouverte (à la place de « À 0:00, le lieu est perdu. »). */
export const TEMPS_RETENU = 'Temps écoulé : ta réponse décide', ISSUE_RETENUE = 'À 0:00, ta réponse décide.';
/**
 * (décision 155 g, D9 du joueur neuf) Au Détour, le dernier prélèvement passé : ce qu'il reste à tenir, « Reste relié : 0:20 » (décision 226 a : vingt secondes de suite ; avant, jusqu'à la fin du lieu,
 * « Reste relié : 1:30 ») ; le flocon riche perdu, ce qu'il reste pour le relier, « Relie-le : 1:12 ».
 */
export const resteRelie = tics => `Reste relié : ${duree(tics)}`;
export const relieLe = tics => `Relie-le : ${duree(tics)}`;
// ---------------------------------------------------------------- la lentille Solidité et la carte (§ 5.2, § 5.7)

/** « Ta cellule tombe en moins de 18 s » : l'étiquette d'un front qui perd, sur sa cellule de plus petit N, des pouls au plus (`soi` : à toi ; décision 172 c, point 3). */
export const tombeDans = (n, soi = true) => `${soi ? 'Ta cellule' : 'Une cellule à elle'} tombe en moins de ${6 * Math.round(n)} s`;
/** « Fragilité 0,42 », en haut de la lentille Solidité complète. */
export const fragiliteDe = f => `Fragilité ${virgule(f, 2)}`;
/** Le décompte d'une épingle télégraphiée d'une rivale : « dans 10 s ». */
export const dansSecondes = tics => `dans ${Math.max(0, Math.ceil(tics / 10))} s`;
/** Ce qu'une Poussée a fait de son chemin, sur son épingle : « 3 cellules sur 8 » (décision 182 c) ; forme d'avant : le reste à verser, « 30 S ». */
export const avancePoussee = (faites, n) => `${faites}\u00a0cellule${faites > 1 ? 's' : ''} sur\u00a0${n}`;
/** (décision 157 k) Dans le cercle en pointillé d'un flocon épuisé. */
export const FLOCON_VIDE = 'vide';
/** Le décompte de la cible du scalpel, en tirets : « 0:40 ». */
export const decompteMenace = tics => duree(tics);

/** Le décompte du premier jeton immobilisé qui revient : « Appel libre dans 10 s » (S1-2c2, 164 h ; « jeton » avant : le joueur lit « Appel » partout ailleurs). */
export const decompteImmobilise = tics => `Appel libre dans ${Math.max(0, Math.ceil(tics / 10))} s`;
/** Les causes d'un jeton immobilisé (champ 35, CAUSES_JETON) : 1 Poussée, 2 coupe étrangère, 3 Morsure. */
export const CAUSES = gele(['aucune', 'poussee', 'coupeEtrangere', 'morsure']);

// ---------------------------------------------------------------- les feuilles (§ 5.4)

/** Les pulsions des rivales, dans l'ordre du champ 25. */
export const PULSIONS = LEXIQUE['Pulsions des rivales'];
/** Les actions préparées (GENRES_INTENTION, champs 24 et 25), en mots. */
// (lot I4) 9 à 11 : le Cran tourné, le raid (lot R9, minuscule : ce n'est pas un terme du lexique), le Troc proposé
export const ACTIONS = gele(['aucune action', 'Appel sur un flocon', 'Appel', 'Appel au flair', 'Morsure', 'Poussée', 'coupe', 'sort', 'Rétracter', 'Cran', 'raid', 'Troc']);
const nomAction = g => ACTIONS[g | 0] ?? ACTIONS[0];
/** (décision 157 k) L'épingle d'une rivale, quand son geste est daté : quoi, de qui, dans combien ; « dans 5 s » seul ne le disait pas. */
const NOMS_DATES = ACTIONS.map(a => a[0].toUpperCase() + a.slice(1));
// (S1-2c3, décision 173 a, 3) le sort dit les mots de la plaque Menace. Forme d'avant : « Sort d'Azur dans 5 s »
const GENRE_SORT = 7;
/**
 * (Décision 244) Sa coupe et sa Morsure disent qui agit, et contre qui ; null pour ses autres gestes. `cible` (champ 24) : l'organisme visé, négatif quand une cellule d'elle porte la coupe (215 d).
 * Forme d'avant : « Coupe d'Azur dans 3 s », que trois lecteurs sur quatre lisaient dans les deux sens.
 */
const AGIT = gele({ 4: 'mord', 6: 'coupe' });
export const gesteDe = (genre, souche, cible = 1) => (AGIT[genre | 0] === undefined ? null : Math.abs(cible) > 1 ? `${nomSouche(souche)} ${AGIT[genre | 0]} une autre rivale` : `${nomSouche(souche)} te ${AGIT[genre | 0]}`);
// (décision 194 f) `cible` : à qui est le cœur, négative si elle l'épargne (trame.md, champ 24). Forme d'avant : « dévore ton cœur » pour tous les sorts
export const epingleDans = (genre, souche, tics, cible = 1) => ((genre | 0) === GENRE_SORT && Math.abs(cible) === 1 ? `${nomSouche(souche)} ${cible > 0 ? 'dévore' : 'va épargner'} ton cœur ${dansSecondes(tics)}` : `${gesteDe(genre, souche, cible) ?? `${NOMS_DATES[genre | 0] ?? NOMS_DATES[0]} ${deSouche(nomSouche(souche))}`} ${dansSecondes(tics)}`);

/**
 * (Décision 244) À l'acte I, l'Humeur d'une rivale ne se dit que là où elle change une décision : à RANCUNE et moins, elle ne choisit plus que les morsures et les coupes les plus proches de ton cœur,
 * quand elle le voit (rivale.js, MORSURES_COEUR). Forme d'avant : « Humeur − 10 envers toi · au plus + 5 », que personne ne comprenait. À l'acte II, son chiffre reste : le Troc et le Pacte le demandent.
 */
export const RANCUNE = -5;
const enVeut = humeur => Math.round(humeur) <= RANCUNE;
export const ligneRancune = nom => `${nom} t'en veut : quand elle voit ton cœur, elle mord et coupe au plus près de lui.`;
/** Ce que l'aperçu d'un acte dit de l'Humeur, de `avant` à `avant + ecart` : le seuil passé, dans un sens ou dans l'autre ; '' sinon. */
export const rancuneApres = (souche, avant, ecart) => (enVeut(avant) === enVeut(avant + ecart) ? '' : `${nomSouche(souche)} ${ecart < 0 ? 't\'en voudra' : 'ne t\'en veut plus'}`);
/**
 * (Lot S1-1b, décision 153 c) « 32 cellules vues » : le compte des feuilles d'une rivale est celui du champ 23, les cellules
 * révélées seulement ; l'Objectif, lui, les compte toutes (champ 47). Avant : « 32 cellules ».
 */
export const cellulesVues = n => `${n} cellule${n > 1 ? 's' : ''} vue${n > 1 ? 's' : ''}`;
// (S1-1d, § 3.4) l'humeur du moment en un mot, par la plus forte de ses pulsions (l'ordre de PULSIONS) : les chiffres bruts
// ne se lisent plus qu'à la lentille Besoins
const TEMPERAMENTS = gele(['cherche à manger (vorace)', 'cherche de la place (expansive)', 'se défend (prudente)', 't\'en veut (rancunière)', 'suit une odeur (curieuse)']);
/**
 * « Au contact : ta force 12 contre sa tenue 9. Sa cellule tombe. » : la pression et la tenue du champ 34, en centièmes. (T2b-4 ; décisions 192 e et 199 d) `ici` : la cellule touchée
 * est au contact ; sinon ces chiffres viennent d'ailleurs, et la ligne le dit : « Au contact » se lisait à côté de « ton corps ne la touche pas ici ». Une pression négative, la
 * sienne contre toi, se dit en mots : « ta force − 28 » ne voulait rien dire.
 */
export const ligneForce = (force, tenue, ici = true) => {
  const f = Math.round(100 * force), t = Math.round(100 * tenue), ou = ici ? 'Au contact' : 'Là où tu la presses le plus';
  return f < 0 ? `${ou} : elle pousse plus fort que toi. Mords un bras plus fin.` : `${ou} : ta force ${f} contre sa tenue ${t}. ${f > t ? 'Sa cellule tombe.' : 'Elle tient : mords un bras plus fin.'}`;
};
// (décision 157 i ; avant : « Pas de contact : pousse jusqu'à elle pour mordre », à côté d'un bouton [Morsure] permis)
export const sansContact = nom => `Pas encore de contact : une Morsure n'agit que là où ton corps touche ${nom}. Appelle-le d'abord près d'elle.`;
/** (Décision 168 d) « Azur a faim : elle cherche un flocon. », en tête de « Pourquoi » dans sa feuille ; (décision 244) quand aucun ne nourrit son cœur. */
export const ligneFaimRivale = nom => `${nom} a faim : elle cherche un flocon.`;
/**
 * (Décision 244) À la même place, dès qu'un flocon nourrit son cœur, qu'elle ait faim ou non : d'où il mange, et combien. `n` : les points du filet que la carte montre avec sa feuille ; 0 : la feuille est
 * ouverte sur son cœur, et le flocon est sous lui. `mange` : le même nombre qu'au panneau. Avant, la feuille disait « elle cherche un flocon » pendant qu'elle en mangeait un : quatre lecteurs sur quatre ne
 * savaient pas d'où.
 */
export const ligneRepasRivale = (n, mange) => `Son cœur mange ${n === 0 ? 'ici' : n === 1 ? 'au bout du filet bleu' : 'aux bouts du filet bleu'} : encore ${mange}\u00a0S.`;
// (S1-1d) `contact` : { pression, tenue, ici } de la cellule touchée (`ici`) ou de la plus pressée (null : pas de contact ; undefined : non
// passé) ; `besoins` : la lentille Besoins allumée. Sous u1 sans elle, des mots. Avant, sous u1 : « Humeur − 1 · au plus + 5 »
// et la ligne des pulsions, « U 0,0 · prix 0,0 ». (244) L'Humeur : ligneRancune.
export function feuilleRivale({ souche = 2, cellules = 0, humeur = 0, epargnee = false, aMerci = false, pulsions = [], genre = 0, U = 0, prix = 0, u1 = false, contact, besoins = false, repas = null, cache = false } = {}) {
  const nom = nomSouche(souche), etat = aMerci ? ' · son cœur est à merci' : epargnee ? ' · épargnée' : '';
  const vu = [`${nom} · ${cellulesVues(cellules)}${etat}`, ...(u1 ? [] : [`Humeur ${signeEntier(humeur)}`])];
  // (décisions 168 d et 244) son repas d'abord, ou sa faim : la ligne que hud.js lui donne
  const force = [...(repas !== null ? [repas] : []), ...(contact === undefined ? [] : [contact === null ? sansContact(nom) : ligneForce(contact.pression, contact.tenue, contact.ici !== false)])];
  // U (l'utilité de l'action, champ 25) n'a pas de terme au lexique : elle ouvre sa ligne (rapport du lot I, au directeur)
  const chiffres = [PULSIONS.map((p, k) => `${p} ${virgule(pulsions[k] ?? 0)}`).join(' · ') + ' S en 60 s', `Elle prépare : ${nomAction(genre)}`, `U ${virgule(U)} · prix ${virgule(prix)}`];
  if (!u1) return { vu, pourquoi: [...force, ...chiffres] };
  let p = -1;
  for (let k = 0; k < TEMPERAMENTS.length; k++) if ((pulsions[k] ?? 0) > 0 && (p < 0 || pulsions[k] > pulsions[p])) p = k;
  const mots = p < 0 || (p === 3 && enVeut(humeur)) ? [] : [`${nom} ${TEMPERAMENTS[p]}.`];   // (244) sa rancune ne se dit pas deux fois
  return { vu, pourquoi: [...force, ...(cache ? [COEUR_PAS_EN_VUE] : []), ...(enVeut(humeur) ? [ligneRancune(nom)] : []), ...mots, ...(genre > 0 ? [`Elle prépare : ${nomAction(genre)}`] : []), ...(besoins ? [chiffres[0], chiffres[2]] : [])] };
}
/** (décision 157 i) La puce d'une forme ou d'une épingle d'une autre souche : « Veine d'Azur », « Épingle d'Azur ». */
export const puceDeSouche = (nom, souche) => `${nom} ${deSouche(nomSouche(souche))}`;
export function feuilleStructureAutre({ souche = 2, t = 0, c = 0, longueur = 0, gisements = 0, cellules = 0 } = {}) {
  const nom = nomStructure(t, c);
  return {
    vu: [`${nom} ${deSouche(nomSouche(souche))} · longueur ${longueur}`],
    pourquoi: [`Elle relie ${gisements} gisement${gisements > 1 ? 's' : ''} ; la couper détacherait ${cellules} cellule${cellules > 1 ? 's' : ''}`],
  };
}
/** (Décision 164 d) `libres` : tes Appels libres ; `faim` : elle a faim et y vient manger ; `coupe` (215 d) : ce que répond la parade (parer.js). Avant, « Pourquoi » suivi de rien. */
// (T3-6, défaut 14 d'un joueur neuf) sans coordonnées pour Carmin : l'épingle qu'il vient de toucher dit où ; les autres souches vont à T6
export function feuilleEpingleRivale({ souche = 2, genre = 0, x = 0, y = 0, decompte = -1, libres = 0, faim = false, coupe = null, cible = 1 } = {}) {
  return {
    vu: [`${(decompte >= 0 ? gesteDe(genre, souche, cible) : null) ?? `${nomAction(genre)} ${deSouche(nomSouche(souche))}`}${souche === 3 ? '' : ` · cible (${x}, ${y})`}`, decompte >= 0 ? `effet dans ${Math.ceil(decompte / 10)} s` : 'posée'],
    pourquoi: [...paradeAnnonce(genre, libres, faim, coupe)],
  };
}
/** (Décision 190 h) L'Humeur après [Épargner] (traiter.js : H + 3, 3 au moins ; humeur.js : 10 au plus), et « de − 10 à + 3 », que disent le bouton et l'aperçu. */
export const apresEpargner = h => Math.min(10, Math.max(Math.round(h) + 3, 3));
export const humeurEpargnee = h => `de ${signeEntier(h)} à ${signeEntier(apresEpargner(h))}`;
/** La feuille Traiter (§ 5.4) : le décompte de la merci, cellules et trésor, Humeur ; le prix réel de chaque acte. */
export function feuilleTraiter({ souche = 2, reste = 0, cellules = 0, tresor = 0, humeur = 0 } = {}) {
  const nom = nomSouche(souche);
  return {
    vu: [`Cœur ${deSouche(nom)} à merci · ${duree(reste)}`, `${nom} : ${cellulesVues(cellules)} · trésor ${Math.round(tresor)} S`, `Humeur ${signeEntier(humeur)}`],
    pourquoi: [
      `Dévorer : toute ${nom} meurt et nourrit le sol ; le laborantin le saura : Vigilance + 4 au lieu suivant`,
      `Épargner : Humeur ${signeEntier(humeur)} → ${apresEpargner(humeur)} ; tes Morsures sur elle sont levées ; elle reviendra avec cette Humeur, bornée à + 5`,
    ],
  };
}
// (Lot U1c du J3, U1-11 ; audit § 3.8 et maquette contact-2-merci-823) La feuille Traiter sous la disposition u1 : un
// titre (« Le cœur d'Azur ne tient plus · 0:18 »), une ligne (cellules, Trésor, Humeur, au champ 23), et l'effet de
// chaque acte en phrases, sur sa carte. Les chiffres sont ceux de feuilleTraiter (le décompte au champ 28 ; l'Humeur
// d'après Épargner, max(h + 3, 3)). « Temps arrêté : choisis » tant que le temps est arrêté (controle.js l'arrête à la merci).
export const ARRET_CHOISIS = 'Temps arrêté : choisis';
/** (Lot U1e, décision 138 c) La ligne de la carte de fin de Premier contact qui dit le choix fait (choixAzur, champ 23). */
export const CHOIX_AZUR = gele({ epargnee: 'Tu as épargné Azur.', devoree: 'Tu as dévoré Azur.', aucune: 'Azur n\'a plus de cellule.', coeurMort: 'Le dernier cœur d\'Azur est mort.' });
/** `acte2` : le Troc et le Pacte y demandent l'Humeur, son chiffre reste (décision 244). */
export function feuilleTraiterCartes({ souche = 2, reste = 0, cellules = 0, tresor = 0, humeur = 0, acte2 = false } = {}) {
  const nom = nomSouche(souche);
  return {
    // (lot S1-1b, décision 153 a) le même mot que l'Objectif et la Menace ; avant, « Le cœur d'Azur ne tient plus · 0:18 »
    titre: `${nom} est à ta merci · ${duree(reste)}`,
    // (lot U1e, décision 138 c) « de − 10 à + 3 » au lieu de « − 10 → 3 », qui se lisait de deux façons, et ce que fait
    // l'Humeur (plus haute, plus la rivale épargne ton cœur : sortDuCoeur de rivale.js) ; le laborantin et la Vigilance
    // expliqués (la Vigilance s'ajoute aux points de l'observateur : son niveau, et son intervention, viennent plus tôt).
    // Chaque carte tient en 4 lignes (merci-u1 : la feuille dans HAUTEUR_FEUILLE × e). Avant :
    //   vu: [`${nom} : ${cellules} cellules · Trésor ${Math.round(tresor)} S · Humeur ${signeEntier(humeur)}`],
    //   devorer: `Toute ${nom} meurt et tombe au sol en lysat. Le laborantin le saura : Vigilance + 4 au lieu suivant.`,
    //   epargner: `Humeur ${deSouche(nom)} ${signeEntier(humeur)} → ${Math.max(Math.round(humeur) + 3, 3)}. Tes Morsures sur elle sont levées ; elle reviendra.`,
    vu: [`${nom} : ${cellulesVues(cellules)} · Trésor ${Math.round(tresor)} S${acte2 ? ` · Humeur ${signeEntier(humeur)}` : ''}`],
    pourquoi: [],
    effets: {
      devorer: `Toute ${nom} meurt et nourrit le sol. Le laborantin qui t'observe le saura : Vigilance + 4, il interviendra plus tôt.`,
      // (244) la règle la remonte à + 3 au moins (apresEpargner) : elle ne t'en veut plus, et ton cœur à sa merci, elle l'épargne plus souvent (rivale.js, sortDuCoeur). Forme d'avant :
      // « Son Humeur passe de − 10 à + 3 : plus haute, plus elle te ménage. », qui reste à l'acte II
      epargner: `${acte2 ? `Son Humeur passe ${humeurEpargnee(humeur)} : plus haute, plus elle te ménage` : `${enVeut(humeur) && !enVeut(apresEpargner(humeur)) ? 'Elle ne t\'en veut plus : elle' : 'Elle'} épargnera ton cœur plus volontiers`}. Tes Morsures sont levées ; elle reviendra.`,
    },
  };
}
// (Lot U1c du J3, U1-9 ; audit § 3.5, décision 125 c) Les bulles de première rencontre : un titre (le nom du lieu pour
// l'objectif, « Première rencontre » pour une rivale, « Première fois » sinon) et un texte, aux mots de l'audit. Le temps
// du scalpel et le coût du Délié sont lus dans la trame (rencontres.js les passe). Le nom du lieu n'est pas écrit ici
// (essai I5 de carnet-acte1 : seul textes/campagne.js nomme les lieux) : rencontres.js le lit par nomLieu(rangLieu(id)).
export const TITRE_PREMIERE_FOIS = 'Première fois', TITRE_PREMIERE_RENCONTRE = 'Première rencontre';
/** Le texte de la bulle d'objectif de chaque lieu qui en a une (par identifiant de lieu ; audit § 3.5 : Le détour seul). */
export const BULLES_OBJECTIF = gele({ detour: 'Le flocon riche est derrière la pierre. Relie-le par un côté, puis par l\'autre.' });
/** (T3-3, décision 242 c) Rien de neuf depuis deux pouls : ce que fait le bouton du temps, allumé. Vrai à × 1 comme à × 2, il rend la vitesse d'avant. */
export const BULLE_CALME = gele({ titre: 'Rien de neuf', texte: 'Passe à × 4 : le jeu reprend sa vitesse dès qu\'il se passe quelque chose.' });
export const BULLES_TEXTES = gele({
  objectif: gele({ titre: '', texte: lieu => BULLES_OBJECTIF[lieu] ?? '' }),
  // (S1-2c2, décision 164 h) `route` : 1 quand cette première épingle est celle d'une Route
  epingle: gele({ titre: TITRE_PREMIERE_FOIS, texte: route => (route === 1 ? 'Ta Route : ton corps gagne ce jalon, puis le suivant.' : 'Ton Appel : ton corps pousse vers cette épingle.') }),
  menace: gele({ titre: TITRE_PREMIERE_FOIS, texte: tics => `Le scalpel coupera ici dans ${duree(tics)}. Un second chemin autour de la pierre te garde relié.` }),
  // (lot U1e, décision 138 c) Cœur repu : posée sur ton épingle quand il y en a une (valeur 1), elle dit ce qu'est une
  // épingle et nomme le bouton de sa feuille ; Délié : posée sur la part séparée quand l'écran la trouve (valeur
  // négative : le coût, la part montrée), elle dit comment la recoudre. Avant :
  //   repu: () => 'Cœur repu : ton Trésor est plein, ton cœur ne tire plus. Touche une épingle pour une Poussée.'
  //   delie: cout => `Délié : une part de ton corps n'est plus reliée au cœur. Elle coûte ${Math.round(cout)} S par pouls.`
  // (décision 249 c, 5) « Cœur repu » n'est plus un mot de l'écran ; forme d'avant : « Cœur repu : ton Trésor est plein, ton cœur ne tire plus. Touche cette épingle… »
  // (décision 157 j) elle ne vient que sur une épingle dont la feuille offre vraiment [Poussée] ; avant, sans épingle :
  //   'Touche une épingle, la marque d\'un Appel : sa feuille offre [Poussée].'
  repu: gele({ titre: TITRE_PREMIERE_FOIS, texte: () => `Ton Trésor est plein, ton cœur n'en prend plus. Touche cette épingle, la marque de ton Appel : sa feuille offre [${bouton('poussee')}].` }),
  delie: gele({ titre: TITRE_PREMIERE_FOIS, texte: c => `Bras coupé : ${c < 0 ? 'cette' : 'une'} part de ton corps n'est plus reliée au cœur. Elle coûte ${Math.round(Math.abs(c))} S par pouls. ${c < 0 ? 'Pour la recoudre, touche-la.' : 'Pour la recoudre, pose un Appel sur elle.'}` }),
  pont: gele({ titre: TITRE_PREMIERE_FOIS, texte: () => 'Pont : un chemin seul entre deux parts de ton corps. Coupé, ce qui est derrière n\'est plus relié à ton cœur.' }),
  azur: gele({ titre: TITRE_PREMIERE_RENCONTRE, texte: () => 'Azur, la rivale. Ses fils ne se rejoignent jamais.' }),
  // (S1-2c3, décision 173 a, 4) la première épingle de ces ordres-là : ce que fait l'ordre, comment l'arrêter. Forme d'avant : « Ton Appel : ton
  // corps pousse vers cette épingle. », sous une Morsure
  morsure: gele({ titre: TITRE_PREMIERE_FOIS, texte: () => 'Tu mords tant que tu la touches. Pour arrêter, lève l\'épingle.' }),
  tenir: gele({ titre: TITRE_PREMIERE_FOIS, texte: () => 'Ton corps tient cet endroit. Pour arrêter, lève l\'épingle.' }),
  relier: gele({ titre: TITRE_PREMIERE_FOIS, texte: () => 'Ton corps pousse un passage ici. Pour arrêter, lève l\'épingle.' }),
});

/** La feuille du marqueur de menace : points, niveau, plafond, annonce en cours ; gains prévus, part visible, extraction. */
export function feuilleObservateur({ points = 0, niveau = 0, plafond = 0, annonce = null, gains = 0, part = 0, extraction = 0 } = {}) {
  return {
    vu: [`Points ${Math.round(points)} · niveau ${Math.round(niveau)} sur ${Math.round(plafond)}`, ...(annonce ? [annonce] : [])],
    pourquoi: [`Points prévus à son prochain relevé, toutes les 3:00 : ${Math.round(gains)}`, `Part visible ${Math.round(100 * part)} % · extraction ${virgule(extraction)} S par pouls`],
  };
}

// ---------------------------------------------------------------- le panneau Pouls (§ 5.3)

export const NOMS_CRANS = gele({ cran: gele(['Calme', 'Franc', 'Fort']), garde: gele(['Garde Forte', 'Garde Moyenne', 'Garde Faible']) });
export const apercuCran = (k, veines, courant) => `${NOMS_CRANS.cran[k]} · veines ${virgule(veines)} S/pouls (${ecart(veines - courant)})`;
export const apercuCuriosite = (k, tissu, exploratrices) => `Curiosité ${k} · tissu ${virgule(tissu)} S/pouls · ${Math.round(exploratrices)} cellules en quête`;
export const apercuGarde = (k, coeur) => `${NOMS_CRANS.garde[k]} · cœur ${virgule(coeur)} S/pouls`;
// (Lot U1d du J3, U1-13 ; audit § 3.4) Sous u1, chaque cran a deux lignes : son nom (16 px, gras) puis ses chiffres
// (14 px) : « Franc » puis « veines + 3,0 S par pouls » (l'écart au cran tenu, champ 29) ; « Curiosité 1 » puis « tissu
// 2,0 S par pouls · 4 cellules en quête » ; « Garde Forte » puis « cœur 1,5 S par pouls ».
export const nomCran = k => NOMS_CRANS.cran[k];
export const detailCran = (veines, courant) => `veines ${ecart(veines - courant)} S par pouls`;
/** (Lot U1e, décision 138 c) Ce que fait chaque cran et ce qu'il risque (le conseil detour.boucle.conseil : au Franc, deux
 * chemins tiennent ; au Calme, le plus court gagne), et le mot du cran en cours. */
// Vu au banc final-2 (detour-40-pouls, 823) : 193 et 177 px pour une colonne de 165 ; 24 signes au plus. Forme de c :
//   ['un chemin seul : coupé, délié', 'deux chemins tiennent', 'plus de chemins, plus cher']
export const EFFETS_CRANS = gele(['un chemin seul, fragile', 'deux chemins tiennent', 'plus de chemins, cher']);
export const CRAN_EN_COURS = 'en cours';
/** (décision 154 c) Ce que fait le corps sans Appel à chaque cran de Curiosité, là où la règle du lieu le veut ; 25 signes au plus. */
export const EFFETS_CURIOSITE = gele(['ne pousse jamais seul', 'suit l\'odeur des flocons', 'explore partout']);
/** (Décision 243) Ce que fait chaque Garde, dans l'ordre de REGLAGES.garde (Forte, Moyenne, Faible) : les cartes n'en donnaient que le chiffre, et deux joueurs neufs sur trois l'ont trouvée par accident. */
export const EFFETS_GARDE = gele(['ton cœur d\'abord', 'partage', 'ton corps d\'abord']);
/** (Décision 259, lot T3-5) Ce que dit Garde Forte tant qu'un Tenir est posé, un ou plusieurs : à elle, leurs pointes et ton cœur puisent au même seuil (transport.js, phiEpingle). Forme d'avant : « ton cœur d'abord », pendant qu'un joueur
 *  neuf voyait le sien s'arrêter ; Tenir passait avant lui. */
export const PARTAGE_TENIR = gele(['partage avec ton Tenir', 'partage avec tes Tenir']);
export const nomCuriosite = k => `Curiosité ${k}`;
export const detailTissu = tissu => `tissu ${virgule(tissu)} S par pouls`;
export const detailCuriosite = (tissu, exploratrices) => `${detailTissu(tissu)} · ${Math.round(exploratrices)} cellules en quête`;
export const nomGarde = k => NOMS_CRANS.garde[k];
/** Au portrait, sous une ligne qui dit déjà « Garde Moyenne en cours » : le seul mot du cran (112 px de large). */
export const nomGardeBref = k => NOMS_CRANS.garde[k].replace(/^Garde /, '');
export const detailGarde = coeur => `cœur ${virgule(coeur)} S par pouls`;
/** (Décision 245 a) Au téléphone, le prix d'un cran sur une ligne, « veines + 3,0 S » : la ligne au-dessus de la rangée dit PAR_POULS, et la place rendue dit ce que fait le cran. */
export const PAR_POULS = 'par pouls';
export const prixBref = detail => detail.replace(` ${PAR_POULS}`, '');
export const verrouReglage = tics => `réglage libre dans ${duree(tics)}`;

// ---------------------------------------------------------------- la pioche (§ 5.6) et la fin de l'acte (§ 4.6)

export const PIOCHE = gele({ titre: 'Choisis une règle' });
/** Les catégories du profil des marques, dans l'ordre du champ 33 (s_c des 6 catégories de la campagne). */
export const CATEGORIES_PROFIL = gele(['Réseau', 'Prédation', 'Alliance', 'Exploration', 'Sobriété', 'Apprentissage']);
// (décision 93 c du J2) chaque article insécable (U+00A0) : le profil ne se coupe qu'aux « · » (au portrait, le dernier
// « % » finissait seul sur une troisième ligne, contre les cartes)
export const ligneProfil = (k, milliemes) => `${CATEGORIES_PROFIL[k]}\u00a0${Math.round(milliemes / 10)}\u00a0%`;
// (décision 92 d, lot d92) Les allèles du lot de la première pioche par locus, pris dans la famille Allèles du lexique :
// NOMS_ALLELES[locus][allèle] (l'allèle 0 est le sauvage). Le lot est celui d'evolution/alleles.js (ALLELES), que
// textes-j2 et hud-j2 confrontent à cette table (l'écran ne lit pas la logique). Avant, nomCarte prenait le k-e terme de
// toute la famille : (1, 1) s'écrivait « Rythme · Fidèle ».
// (lot I3, après contre-i3.md m3) le lot de l'acte II (21 allèles) : Paroi, Métabolisme 3 (Phototrophe), Mémoire,
// Conduction 3 (Quorum), Reproduction 1 et 3 ; les allèles du J4 (Myéline, Réflexe médullaire, Sporulation aisée) n'ont
// pas de nom (null) tant qu'ils ne sont pas au lot. pioche-acte2 confronte la table au lot. Forme d'avant :
//   4: gele([null, AL[12], AL[14]]),   (et rien pour les loci 3, 5, 6 et 7)
const AL = LEXIQUE['Allèles'];
export const NOMS_ALLELES = gele({
  0: gele([null, AL[0], AL[1], AL[2]]), 1: gele([null, AL[3], AL[4], AL[5]]), 2: gele([null, AL[6], AL[7], AL[8]]),
  3: gele([null, AL[9], AL[10], AL[11]]), 4: gele([null, AL[12], AL[14], AL[13]]), 5: gele([null, AL[15], AL[16], AL[17]]),
  6: gele([null, null, null, AL[20]]), 7: gele([null, AL[21], null, AL[23]]),
});
/** Le nom de l'allèle `allele` du locus `locus` dans le lot, ou null. */
export const nomAllele = (locus, allele) => NOMS_ALLELES[locus | 0]?.[allele | 0] ?? null;
/** Le nom d'une carte : « Plasticité · Tranchante » (le locus, puis l'allèle de ce locus). */
export const nomCarte = (locus, allele) => {
  const l = LEXIQUE.Locus[locus | 0] ?? LEXIQUE.Locus[0], a = nomAllele(locus, allele);
  return a === null ? l : `${l} · ${a}`;
};
/**
 * (décision 92 d) Le revers écrit de chaque carte : ce que l'allèle change, en mots et en chiffres (evolution/alleles.js :
 * le sauvage a μ 1,25 et Qh 9, un battement de 60 tics, le front 0,5 + 2φ, 5 rayons, des blocs de 16 cellules, un
 * entretien de 0,010 et une extraction de 0,3 ; 10 tics font une seconde).
 */
export const REVERS = gele({
  '0-1': "Les veines ne s'épaississent qu'à fort débit, et sans à-coup : plus de chemins moyens, moins de troncs.",
  '0-2': "Les veines s'épaississent à débit moyen, sans à-coup : des chemins plus égaux.",
  '0-3': "Les veines s'épaississent dès un faible débit, et d'un coup : peu de troncs, très épais.",
  '1-1': 'Le cœur bat toutes les 3 s au lieu de 6 ; sa pompe coûte deux fois plus.',
  '1-2': 'Le cœur bat toutes les 12 s au lieu de 6 ; sa pompe coûte deux fois moins.',
  '1-3': "Chaque battement dure de 4 à 8 s, au hasard ; l'entretien des veines coûte 15 % de plus.",
  '2-1': "Le bord pousse en pointes étroites qui tiennent leur cap ; trois directions d'exploration au lieu de cinq.",
  '2-2': 'Le bord pousse sur une bande plus large : le corps avance en nappe.',
  '2-3': 'Le corps explore par blocs de 10 cellules au lieu de 16, au double du prix.',
  '4-1': "L'entretien du tissu baisse de 15 % ; les flocons rendent 20 % de moins.",
  '4-2': 'Les détritus rendent une fois et demie plus ; les flocons frais, 30 % de moins.',
});
/** Le revers de la carte (locus, allèle), ou null hors du lot. */
export const reversCarte = (locus, allele) => REVERS[`${locus | 0}-${allele | 0}`] ?? null;
/**
 * (décision 92 d, § 3.10.14) L'aperçu analytique d'une carte, écrit d'après ses deux nombres (champ 30, apercusCartes ;
 * apercus-cartes.js) : Plasticité, parts d'arêtes en hausse et en baisse ; Rythme, Surplus et −Entretien prédits par
 * pouls ; Largeur, cellules de bord gagnées et perdues ; Métabolisme, écarts d'entretien et d'extraction par pouls.
 */
export function apercuCarte(locus, a0, a1) {
  switch (locus | 0) {
    case 0: return `arêtes : ${Math.round(100 * a0)} % en hausse, ${Math.round(100 * a1)} % en baisse`;
    case 1: return `surplus ${ecart(a0)} S/pouls · entretien ${virgule(-a1)} S/pouls`;
    case 2: { const g = Math.round(a0), p = Math.round(a1), pl = n => (Math.abs(n) >= 2 ? 's' : ''); return `bord : ${g} cellule${pl(g)} gagnée${pl(g)}, ${p} perdue${pl(p)}`; }
    case 4: return `entretien ${ecart(a0)} S/pouls · extraction ${ecart(a1)} S/pouls`;
    default: return '';
  }
}
/** (décision 92 d) Les chiffres d'arène d'une carte : en-têtes (300, 600 et 900 s) et lignes (cellules, matière, nourriture). */
export const CHIFFRES_CARTE = gele({
  entetes: gele(['', '5 min', '10 min', '15 min']), temps: gele(['t300', 't600', 't900']),
  lignes: gele([gele(['cellules', 'cellules']), gele(['matiere', 'S du corps']), gele(['nourriture', 'S aux flocons'])]),
});
/** (décision 92 d) Les légendes de la planche A/B : le sauvage, puis l'allèle. */
export const legendesPlanche = (locus, allele) => gele(['A · sauvage', `B · ${nomAllele(locus, allele) ?? ''}`]);
/** Les locus dont la carte porte le fantôme de 10 pouls : Plasticité, Rythme, Largeur. */
export const LOCUS_FANTOME = gele([0, 1, 2]);
// (décision 93 c du J2) « 80 S » insécable (U+00A0) : la carte de fin du portrait le coupait entre deux lignes
export const attenteCarte = () => "En attente : s'exprimera au premier pouls de Carmin où le trésor atteint 80\u00a0S";
export const FIN_ACTE = gele({ titre: "Fin de l'acte I", devoree: 'Azur dévorée', eteinte: 'Azur éteinte', epargnee: 'Azur épargnée', sans: 'Azur jamais rencontrée' });
export const ligneAttenteFin = (locus, allele) => `En attente : ${nomCarte(locus, allele)} · son prix : 80\u00a0S au trésor de Carmin`;

// ---------------------------------------------------------------- le carnet de l'acte I (§ 4.7)

/**
 * Les pages du carnet par jour (la carte de titre de chaque lieu, § 4.6) : `{ titre, texte }` ; le jour 5 a deux variantes,
 * `{ titre, devoree, eteinte, epargnee }` (éteinte : décision 91 a). Le jour 1 est la page du J1 (eveil.js). CAMPAGNE (campagne.js) les porte.
 */
export const PAGES_ACTE_I = gele({
  1: PAGE_JOUR_1,
  2: gele({ titre: 'Jour 2', texte: "J'ai posé un éclat de verre au milieu. Je prélèverai deux fois au scalpel, là où elle fait passer le plus." }),
  3: gele({ titre: 'Jour 3', texte: "J'ai mis la bleue dans la même boîte, derrière un cercle de verre ouvert d'un côté. Ses fils ne se rejoignent jamais." }),
  5: gele({ titre: 'Jour 5', devoree: 'Elle a dévoré la bleue. Dévoré.', eteinte: "La bleue s'est éteinte avant qu'elle la tienne. Éteinte.", epargnee: "Elle a épargné la bleue. Elle la laisse vivre à côté d'elle." }),
});
/**
 * La page du jour 5 selon le sort d'Azur (porte.azur.sort) : 'eteinte' (décision 91 a, J2-53 : Azur morte sans Dévorer,
 * jamais écrite dévorée) donne la page « éteinte » ; 'devoree', ou Azur sans cellule vivante à la fin de Premier
 * contact (**Choix** du § 4.7), donne la première ; sinon la seconde ('epargnee' ; et, faute de sort écrit, **proposé au
 * directeur** : la seconde, Azur vivante à côté d'elle).
 */
export const pageJour5 = ({ sort = null, azurVivante = true } = {}) =>
  (sort === 'eteinte' ? PAGES_ACTE_I[5].eteinte
    : sort === 'devoree' || (sort !== 'epargnee' && !azurVivante) ? PAGES_ACTE_I[5].devoree : PAGES_ACTE_I[5].epargnee);

const S_ = n => `${Math.round(n)}`;
const ligne = (id, voix, texte, { structures = [], grandeurs = [] } = {}) => gele({ id, lieu: id.split('.')[0], voix, texte, structures: gele(structures), grandeurs: gele(grandeurs) });
/**
 * Les apartés (voix du laborantin) et les conseils (voix de l'instinct) de l'acte I, dans l'ordre du § 4.7 : `{ id, lieu,
 * voix: 'aparte' | 'conseil', texte, structures, grandeurs }`. texte : une chaîne, ou une fonction des grandeurs lues dans
 * la trame (r80, r60 : ce que [Rétracter] rend en 3 pouls, ce que la branche laissée rendrait ; e2 : l'Entretien de plus au
 * Franc ; scalpel : le temps qui reste au prélèvement annoncé, en tics ; morsure : celui de la Morsure annoncée d'une rivale) ; structures : les types (TYPES_STRUCTURE) que la ligne nomme, qui ne sort qu'après leur puce ; grandeurs : celles
 * dont elle a besoin. Les ancrages sont dans carnet.js (ANCRAGES_ACTE_I).
 */
// (S1-1d, § 3.4) Le relais d'un cœur (coeurSuccede) n'a plus sa ligne ici : ressenti.js dit lequel est mort, de quoi, et lequel
// prend le relais, à chaque fois, au tic même. Avant (décision 74 b du J3), une ligne `<lieu>.succession` par lieu : « Un
// autre cœur a pris le relais. »
export const LIGNES_ACTE_I = gele([
  // (lot U1b, U1-6 ; décision 125 c, audit-design.md D1) le conseil du tic 0 du Détour, ligne neuve
  ligne('detour.debut', 'conseil', "Le flocon riche est derrière la pierre. Glisse vers lui par un côté, puis par l'autre."),
  ligne('detour.annonce.aparte', 'aparte', "Je note l'endroit où elle fait passer le plus."),
  // (lot U1b, U1-6 ; décision 125 c, audit § 3.8 : « ronde » n'est pas montrée à l'écran ; le temps qui reste au scalpel,
  // grandeur `scalpel` lue dans la trame. Avant, « Le scalpel prendra ce pont à la fin de la ronde. Un second chemin le
  // double. »)
  ligne('detour.annonce.conseil', 'conseil', g => `Dans ${duree(g.scalpel)}, le scalpel coupera ce pont. Un second chemin autour de la pierre te garde relié.`, { structures: [TYPES_STRUCTURE.pont], grandeurs: ['scalpel'] }),
  // (204 a : « bras » partout ; avant, « Cette branche ne mange plus. […] laissée, elle en rendrait N. »)
  ligne('detour.affame', 'conseil', g => `Ce bras ne mange plus. [${bouton('retracter')}] en rend ${S_(g.r80)} S en 18 s ; laissé, il en rendrait ${S_(g.r60)}.`, { grandeurs: ['r80', 'r60'] }),
  // (lot U1b, U1-6 ; décision 125 c, audit D9 : le bouton nommé paraît avec la feuille de l'épingle. Avant, « Ton cœur est
  // repu : il ne tire plus. Touche une épingle, puis [Poussée] : 40 S partent vers elle. »)
  // (lot U1e, décision 138 c : l'épingle dite. Avant, « Ton cœur est repu. Touche une épingle : sa feuille s'ouvre, et
  // [Poussée] y envoie 40 S. » ; puis (lot T2b-1a, décision 182 a) « … offre [Poussée] : elle y envoie 40 S. »)
  // (décision 249 c, 5) avant : « Ton cœur est repu : ton Trésor est plein. »
  ligne('detour.repu', 'conseil', `Ton Trésor est plein : ton cœur n'en prend plus. Avec un Appel libre, la feuille d'une épingle offre [${bouton('poussee')}] : elle y pousse jusqu'à 15 cellules en 6 s.`),
  ligne('detour.anneau.aparte', 'aparte', 'Elle a fait le tour de la pierre.'),
  ligne('detour.boucle.conseil', 'conseil', g => `Au Franc, tes deux chemins tiennent : + ${virgule(g.e2)} S d'Entretien par pouls. Au Calme, le plus court gagne. Bouton Pouls.`, { grandeurs: ['e2'] }),
  ligne('detour.fourche', 'aparte', 'Trois de ses chemins se rejoignent au même point.'),
  // (décision 155 g, D8 du joueur neuf : les coups passés, lus à OB_ETAPE du champ 14. Avant, « Trois coups de scalpel. … », écrit en
  // dur, après le premier des deux)
  ligne('detour.intervention', 'aparte', g => `${g.coups === 1 ? 'Un coup' : g.coups === 2 ? 'Deux coups' : `${g.coups} coups`} de scalpel. Elle referme ailleurs.`, { grandeurs: ['coups'] }),
  ligne('detour.declin', 'conseil', g => `Ce chemin ne sert presque plus. [${bouton('retracter')}] en rend ${S_(g.r80)} S.`, { grandeurs: ['r80'] }),
  // (lot U1e, décision 138 c : un seul mot pour le flocon de l'objectif. Avant, « Le grain derrière la pierre … »)
  ligne('detour.gagne', 'aparte', 'Le flocon derrière la pierre est resté relié.'),
  // (lot T2b-12, décision 226 c) délié depuis la première coupe, « resté relié » serait faux (17 parties sur 20 de l'automate). Avant, la ligne au-dessus dans tous les cas
  ligne('detour.gagne.relie', 'aparte', 'Le flocon derrière la pierre a été relié à temps.'),
  ligne('detour.gagne.perdu', 'aparte', 'Le flocon derrière la pierre a tenu après la dernière coupe, puis s\'est détaché.'),
  ligne('detour.perdu', 'aparte', 'Le flocon derrière la pierre lui a échappé.'),
  // (lot U1e, décision 138 b ; relecture-finale.md, Premier contact 1 à 3) le conseil du tic 0 de Premier contact, ligne
  // neuve : où est Azur, ce qu'elle peut faire, les deux issues
  // (lot S1-1b, décision 153 a : le moyen de la merci est celui de la règle, assiegee. Avant, « … Mords-la jusqu'à son
  // cœur : à ta merci, choisis Dévorer ou Épargner. »)
  ligne('contact.debut', 'conseil', "Azur, la rivale, vit derrière l'anneau. Elle peut te mordre et te couper. Prive-la de flocons, 6 s de suite : à ta merci, choisis Dévorer ou Épargner."),
  ligne('contact.noue.aparte', 'aparte', 'Elles se touchent. Aucune ne recule.'),
  // (lot U1b, U1-6 ; décision 125 c, maquette contact-1-azur-823. Avant, « Glisse depuis ton corps et relâche sur Azur :
  // une Morsure. … »)
  // (lot S1-1b, décision 153 a : le moyen de la merci d'abord, la Morsure ensuite, comme un geste et non comme la voie.
  // Avant, « Glisse depuis ton corps jusqu'à Azur : une Morsure. Elle tient un jeton tant que tu la gardes ; Humeur d'Azur
  // − 2 par pouls. »)
  ligne('contact.noue.conseil', 'conseil', "Prive Azur de flocons, 6 s de suite : elle est à ta merci. Glisser de ton corps jusqu'à elle, c'est une Morsure : elle garde un Appel."),
  // (décision 168 a : son délai se lit dans la trame, grandeur `morsure`, il ne s'écrit plus. Avant, « Azur mordra ici dans 10 s », pour les 6 s
  // de la donnée de la rivale ; à 0, l'annonce est tombée, partie ou parée)
  ligne('contact.telegraphe', 'conseil', g => `${g.morsure > 0 ? `Azur mordra ici ${dansSecondes(g.morsure)}` : 'Azur a visé ici'}. Double la cellule visée, ou coupe ce qui la nourrit.`, { grandeurs: ['morsure'] }),
  // (lot U1e, décision 138 c : la Lame dite là où elle sert. Avant, « Arme la Lame et traverse son pont, puis
  // [Confirmer]. À la souris : glisser au bouton droit. »)
  ligne('contact.pont', 'conseil', `La Lame coupe une veine. Arme-la, traverse le Pont d'Azur, puis [${bouton('confirmer')}] : la part d'au-delà n'est plus reliée à son cœur. À la souris : glisser au bouton droit.`, { structures: [TYPES_STRUCTURE.pont] }),
  ligne('contact.entaille', 'conseil', 'Veine épaisse : ce coup l\'entaille. Le suivant la coupe.'),
  // (décision 162 g) sa première faim : c'est là qu'elle bouge. (décision 163 f : d'un flocon presque vide ou d'un bras tranché ; avant, « Azur a
  // presque vidé son flocon : elle part manger ailleurs », faux d'une coupe)
  // (décision 203 d, 203-3 : la troisième façon dit comment, avec le geste que la mesure donne pour le meilleur ; avant, « Azur a faim : elle cherche un flocon. Prends-lui la
  // place, tranche son bras, ou presse son cœur. »)
  // (décision 246 : elle a faim avant d'être vide, et son cœur mange encore quand cette ligne vient ; avant, « Azur a faim. Prends-lui la place… »)
  ligne('contact.faim', 'conseil', 'Contre Azur, trois moyens. Prends-lui la place, tranche son bras, ou presse son cœur 6 s : un Appel sur lui, 2 ou 3 cellules, une Morsure.'),   // (212 a) avant : « contre lui » ; posé sur lui, il le suit
  // (décision 163 h) le premier flocon qu'elle trouve après le sien : attendre vient d'échouer
  ligne('contact.flocon', 'conseil', 'Azur a trouvé un autre flocon : attendre ne l\'affamera pas. Tranche son bras ou prends-lui la place.'),
  ligne('contact.merci', 'aparte', 'La bleue est à sa merci.'),   // (153 a, un seul mot ; avant, « Le cœur bleu ne tient plus. »)
  ligne('contact.devore', 'aparte', 'Elle a tout pris de la bleue.'),
  ligne('contact.epargne', 'aparte', "Elle s'est arrêtée au bord du cœur bleu."),
  ligne('contact.perdu', 'aparte', 'La bleue tient toujours sa part de la boîte.'),
  // (décision 68 c du J3 ; avant, « Curiosité : tu vois plus loin, et lui te voit mieux. Bouton Pouls. »)
  ligne('lampe.debut', 'conseil', 'Curiosité 1 : ton corps suit l\'odeur des flocons. À 2, il explore partout. Bouton Pouls.'),
  ligne('lampe.annonce.aparte', 'aparte', 'Je règle la lampe sur le grain riche.'),
  ligne('lampe.annonce.conseil', 'conseil', "La lampe s'allumera sur le grain marqué : elle y brûle tout sauf les cœurs pendant 72 s, puis y laisse une cicatrice 60 s."),
  ligne('lampe.intervention', 'aparte', 'La lampe chauffe le grain. Tout ce qui y pousse brûle.'),
  ligne('lampe.finLampe', 'conseil', 'Garde Faible : ton cœur garde moins, tes pointes reçoivent plus. Bouton Pouls.'),
  // (décision 68 c du J3 ; avant, « Elle a atteint le grain d'en face. »)
  ligne('lampe.gagne', 'aparte', 'Elle a trouvé le garde-manger, puis tenu le grain riche.'),
  ligne('lampe.perdu', 'aparte', "Elle n'a pas traversé la boîte."),
]);
/** Le nom d'un Tronc en sursis (une puce, J2-58). */
export const VEINE_EN_DECLIN = 'Veine en déclin';
/** Le texte d'une ligne de l'acte I avec ses grandeurs. */
export const texteLigne = (l, grandeurs = {}) => (typeof l.texte === 'function' ? l.texte(grandeurs) : l.texte);
