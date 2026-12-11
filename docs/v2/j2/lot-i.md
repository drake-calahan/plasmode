# Lot I « interface de l'acte I » — rapport

Branche j2-interface, partie de 1b9b754. Cahier du jalon 2, § 7.9 ; § 0.8 et décision 42 appliquées. Tâches I0 à I7
faites, chacune test d'abord (vu en échec, commis), puis code ; **I8 (passages finaux sur les parties de L) reste à
faire** : les lieux du J2 ne sont pas encore fusionnés.

## 1. Ce qui est fait

| Tâche | Test d'abord (commit) | Code (commit) | Contenu |
|---|---|---|---|
| I0 | 4426f90, 56adfa6 | 125559f | lecteur-trame.js lit les champs 20 à 35 ; vue-ecran.js gagne territoireDe, contactDe, epinglesRivales, feuilleRivale, observateurDe, poussees, cicatrices, mercis, structuresAutres, piocheDe, marquesDe ; fabrique de trames étendue (clé `j2`) |
| I1 | 1aeb8bb | 27ea768 | controle.js, gestes.js : table état × geste du J2 (Lame, glisser droit, Morsure au relâcher, fantôme en attente, pioche, Traiter à la merci) |
| I2 | ecf15e3 | afcd646 | selection.js (selectionnerJ2), camera.js (paliers du portrait [1, 3, 4]), controle.js (loupe × 3 en portrait, feuille de 344 px), hud.js (disposition du J2) |
| I3 | 5f478ab | 9245efb | hud.js : marqueur de menace, jetons immobilisés, feuilles du § 5.4 dont Traiter, panneau Pouls et aperçus, pioche, carte « Fin de l'acte I » ; textes/acte1.js |
| I4 | e906a89 | aaf7f13 | lentilles.js : couchesJ2 (Solidité réduite et complète, « tombe dans N pouls », territoires, structures des autres souches, menaces, épingles des rivales, Poussées, cicatrices) ; étiquettes de Flux absentes en portrait sous × 3 |
| I5 | a652d2a | 5f9abab | textes/acte1.js (pages, apartés, conseils du § 4.7), textes/campagne.js (CAMPAGNE), carnet.js (creerCarnetActe1) |
| I6 | 2b05cd6 | bdecb27 | observer.js (champs du J2), hud.js (puces du J2) |
| I7 | 02f1111 | c1291c3 | automates/ecran.js : notions ouvertes, observateur du J2, politique passée |
| I8 | — | — | **reste à faire** (J2-51 arène, J2-52, J2-53 campagnes, puis J2-55, J2-57, J2-58 sur les trames des parties du Scripté) |

## 2. Fichiers et API

Fichiers du lot : src/interface/{lecteur-trame, vue-ecran, controle, gestes, selection, camera, hud, lentilles, carnet,
observer}.js, src/interface/automates/ecran.js, src/interface/textes/{acte1, campagne}.js (neufs : campagne.js ;
acte1.js écrit par ce lot), tests listés au § 3. **Fichiers d'autres lots touchés** : tests/aides/fabrique-trame.mjs (aide
du lot B0, étendue en I0 pour les champs 20 à 35), tests/lecteur-trame.test.mjs (refondé en I0, § 3.2),
src/interface/textes/eveil.js (le nom « Éveil » de ETIQUETTES.lieu en est retiré : § 5.5, un seul fichier écrit les noms
de lieu ; hud.js le lit dans campagne.js), hud.js et camera.js (nommés par le cahier pour le lot I).

API neuve (signatures et ce qu'elles rendent) :
- vue-ecran.js : `territoireDe(vue, i)` → 0…4, 255, −1 ; `contactDe(vue, i, s?)` → `{ etat, tombe, tenue, pression, ligne }` ;
  `epinglesRivales(vue, s?)`, `poussees`, `cicatrices`, `mercis`, `structuresAutres` → `{ n, lignes }` ;
  `feuilleRivale(vue, org, s?)` → feuille ou null ; `observateurDe(vue, s?)` ; `piocheDe(vue, s?)` ; `marquesDe(vue, s?)`.
- controle.js : `creerControle({ …, notions, actes, solidite, lancerFantome, annulerFantome, confirmerFantome, choisirCarte })`
  (notions null : le J1) ; `etat()` gagne `lame`, `fantome`, `pioche`.
- selection.js : `selectionnerJ2(vue, x, y, echelle, aimant)` (épingle d'une rivale, structure d'une autre souche, cellule
  d'une rivale) ; `sousLeDoigt(…, { j2 })`.
- camera.js : `creerCamera({ largeur, hauteur, j2 })`, `PALIERS_PORTRAIT = [1, 3, 4]`, `estPortrait(c)`, `paliersDe(c)`.
- hud.js : `disposition(L, H, { j2 })`, `cartesPioche(d, nombre, defilement)`, `cransPouls(d, rangees)`, `marqueurMenace(vue)`,
  `boutonsCoin(notions)`, `panneauPouls(vue, notions)`, `piocheModele(vue, d, { focus, defilement })`,
  `carteFinActeModele({ sort, profil, locus, allele })`, `feuilleDe` (genres rivale, structureAutre, epingleRivale, traiter,
  observateur), `modeleHud({ …, notions, actes })`, `creerEmergences({ capturer, j2 })`.
- lentilles.js : `couchesJ2(vue, etat, camera, { solidite, mesurer, sortie })` → `{ solidite: null | { niveau, contours,
  territoires, tombe, fragilite, autres }, menaces, epinglesRivales, poussees, cicatrices }` ; `TRAIT_TERRITOIRE = 2` ;
  `creerLentilles().dessiner(…, { j2: { solidite } })` dessine ces couches ; `scene()` ne pose aucune étiquette de Flux
  sur une caméra du J2 en portrait sous le palier × 3.
- carnet.js : `creerCarnetActe1({ lieu, grandeurs })` → `{ trame(vue, temps, { notions }), avancer(temps), ligne(),
  historique, attente() }` ; `ANCRAGES_ACTE_I` ; `grandeursTrame(vue)`.
- textes/campagne.js : `CAMPAGNE = [{ lieu, nom, acte, jour, titre, question, page }]`, `titreLieu(r)`, `nomLieu(r)`,
  `rangLieu(id)`, `pageDuLieu(r, { sort, azurVivante })`.
- textes/acte1.js : `BOUTONS`, `bouton(nom)`, `NOMS_PROVISOIRES`, `RENOMMAGES_ARRETES`, `PAGES_ACTE_I`, `pageJour5`,
  `LIGNES_ACTE_I`, `texteLigne`, `VEINE_EN_DECLIN`, les textes du bandeau, des feuilles, du Pouls, de la pioche, des cartes et
  des lentilles (`tombeDans`, `fragiliteDe`, `dansSecondes`, `restePoussee`, `decompteMenace`).
- observer.js : `observer(vue, { …, j2: true })` ajoute `rivales, contact, territoires, observateur, apercus, fantome, pioche`
  (§ 5.8) ; sans j2, la sortie du J1 est inchangée.
- automates/ecran.js : `creerAutomateEcran({ …, notions, decider })`, `NOTIONS_COMMANDES`, `notionDe(type)`.

## 3. Tests

### 3.1 Tests neufs, tous vus en échec avant leur code

tests/lecteur-j2.test.mjs (I0), controle-j2.test.mjs (I1, 15 essais), selection-j2.test.mjs et portrait.test.mjs (I2),
hud-j2.test.mjs (I3, 10 essais), lentilles-j2.test.mjs (I4, 4), textes-j2.test.mjs (I5, 4) et carnet-acte1.test.mjs (I5,
9), observer-j2.test.mjs (I6, 4) et puces-j2.test.mjs (I6, 5), automate-ecran-j2.test.mjs (I7, 2). L'échec premier de
chacun est dans l'historique : le commit « test d'abord » précède celui du code (module ou export manquant à ce
commit). Ensemble : `node --test` sur ces 11 fichiers, 73 essais, 73 passent, 5,6 s **sous charge** (npm test tournait).

### 3.2 Test refondé (règle du J1 retirée)

tests/lecteur-trame.test.mjs, essai « lecteur : une vue par tampon, trois au plus » : l'ancienne liste des champs de la
vue s'arrêtait à `phi` ; la nouvelle (cahier du J2, § 3.5) ajoute les 21 parties des champs 20 à 35, dans l'ordre de la
disposition. Preuve par mutation : voir § 6.

### 3.3 Corrections de mes propres tests avant leur premier passage (écarts signalés)

- I2 : le Pont d'Azur de la fixture est passé à x = 74 (sa puce était à 2 cellules du bord de la bande d'Azur, un glisser
  de Lame bruité de ± 12 px pouvait sortir de la bande) ; une valeur de 62,3 corrigée en 62,5 (même intention : un point
  à plus de 3 px).
- I3 : les couples locus/allèle du test corrigés en (0, 2), (1, 1), (2, 3).
- I5 : « Acte I » (titres, carte « Fin de l'acte I ») est mis à part du relevé — le « I » est hors du lexique, le titre
  est imposé par le § 4.6, la question va au directeur (§ 8) ; « La lampe chauffe ce côté. » (la lampe, nom commun de
  l'aparté lampe.intervention) n'est pas un nom de lieu ; les nombres attendus de lignes passés à 15 apartés et 12
  conseils, 11/9/7 par lieu (le compte de la table du § 4.7).
- I7 : la notion de Rétracter s'appelle « rendre » dans le monde (scenes.js, controle.js), pas « retracter ».

### 3.4 npm test et npm run verifier

Voir § 7.

## 4. Critères portés

Règle D13 (Wilson, 10 × 100 touchers) pour les comportements ; toutes les mesures ci-dessous sur des trames fabriquées
(I8 les rejouera sur les parties du Scripté).

| Critère | Valeur mesurée | Intervalle | Charge | Commande |
|---|---|---|---|---|
| J2-55 touchers, paysage 823 × 707 | 998/1000 ouvrent (99,8 %) ; 1000/1000 par la puce ou la loupe ; 53 loupes | Wilson [0,9927 ; 0,9995] ≥ 0,95 : passe | sous charge (sans effet sur le compte) | `node --test tests/selection-j2.test.mjs` |
| J2-55 touchers, portrait 369 × 905 | 999/1000 (99,9 %) ; 1000/1000 atteintes ; 88 loupes | Wilson [0,9944 ; 0,9998] : passe | idem | idem |
| J2-57 corpus des gestes | 0/1000 d'un autre type en paysage, 0/1000 en portrait | < 2 % : passe | idem | idem |
| J2-56 table état × geste | 15 essais, chaque case rend sa commande ou son refus | — | — | `node --test tests/controle-j2.test.mjs` |
| J2-54 textes | aucun terme hors du lexique (hors « Acte I », § 3.3), aucun terme interdit au carnet, relevé des noms provisoires éprouvé | — | — | `node --test tests/textes-j2.test.mjs` |
| J2-53 carnet (sous Node) | pages 1, 2, 3, 5 ; jour 5 selon le sort ; ancrages une fois ; nom de structure après sa puce ; source unique | — | — | `node --test tests/carnet-acte1.test.mjs` |
| J2-58 puces ancrées | 9 premiers noms, < 1 cellule à chaque image, 3 à 6 s, paysage et portrait, × 1 et × 4 | — | — | `node --test tests/puces-j2.test.mjs` |
| J2-51 observer (trame fabriquée) | rivales, contact, territoires, observateur, apercus, fantome, pioche égaux aux valeurs écrites | — | — | `node --test tests/observer-j2.test.mjs` |
| J2-36 automate (essai d'I7) | Éveil, graine 1, par le contrôle du J2 : gagnée (objectif) au tic 1391 ; aucun refus « notion fermée » | la part de victoires est celle de l'arène (I8, L) | — | `node --test tests/automate-ecran-j2.test.mjs` |
| J2-52 | non mesuré (après la fusion de L) | — | — | — |

## 5. Replis, noms changés, écarts et Divergences

**Noms provisoires (avant I5, § 0.6, décision 24 c)** — l'écran garde le nom provisoire tant que le directeur n'a pas
tranché (RENOMMAGES_ARRETES est vide) ; propositions :

| Nom provisoire | Où | Terme proposé |
|---|---|---|
| [Prendre] | bouton de la pioche (§ 5.6) | Exprimer |
| [Fantôme 10 pouls] | bouton des cartes de Plasticité, Rythme, Largeur (§ 5.6) | Lire |
| exploratrice | aperçu de la Curiosité (§ 5.3), conseil du tic 0 du jour 5 | Avancée |
| [Poussée ici] | bouton de la feuille de ton épingle (§ 5.4) | Poussée |
| [Rejouer l'acte] | carte « Fin de l'acte I » (§ 4.6) | Rejouer |

Le relevé (tests/aides/provisoires.mjs) refuse chaque nom de la liste, en minuscule, sur un bouton sans crochets, dans une
phrase avec crochets, « exploratrice » partout ; il est éprouvé sur la liste entière avec des textes faits pour lui. Sur
les textes de l'écran, il ne refuse que les noms arrêtés : refuser tous les noms provisoires ferait échouer l'écran qui
doit les garder.

**Divergences et écarts (avec leur raison)** :
- Portée des structures en sélection : max(1,5 cellule ; aimant / échelle) au lieu de 1,5 cellule (en portrait, un toucher
  bruité manquait une structure).
- Une structure d'une autre souche compte son voisinage de 1,5 cellule dans la loupe (une cellule de rivale l'emportait).
- La Lame regarde aussi les deux cellules du coin d'un pas en diagonale (une veine en diagonale était franchie sans être
  vue).
- La Branche n'est pas une cible de sélection (le cahier ne lui donne ni puce ni feuille au J2).
- Le glisser droit à Éveil, notion coupe fermée, reste un déplacement de la vue.
- Les paliers du portrait ne valent que pour une caméra du J2 (`j2: true`) : le J1 garde [1 ; 1,5 ; 2].
- Le décompte d'un jeton immobilisé s'écrit « jeton libre dans N s » (le J1 écrit « 0:ss »).
- La lampe : ses deux octants ne sont pas dessinés (l'annonce n'a pas de cellules ; la menace « Lampe · m:ss » paraît au
  bandeau).
- J2-57 : le corpus est celui des touchers de J2-55 (les suites de J2-56 ne sont pas rejouées en gestes bruités).

## 6. Preuve par mutation du test refondé

La ligne `epinglesJetons: tableau(tampon, P.epinglesJetons),` de src/interface/lecteur-trame.js est ôtée dans l'arbre de
travail : `node --test tests/lecteur-trame.test.mjs` rend « not ok 4 - lecteur : une vue par tampon, trois au plus,
recâblée sur son tampon » (7 passent, 1 échoue) ; le fichier rétabli, 8/8 passent.

## 7. Résultats du passage complet

- `nice -n 19 npm test` (au commit c1291c3) : 803 essais, 799 passent, 4 échouent, 0 sautés, 0 à faire ; durée 298 s
  (real 4 min 58 s, **sous charge**, machine partagée). Les 4 échecs sont les 4 essais de la dette, et eux seuls :
  « émergence : la coupe d'une vraie boucle est contournée, celle d'un pont ne l'est pas, sur le même instantané (5
  graines) », « émergence : famine … (graines 1 à 5) », « émergence : famine … (graines 1 à 20) », « trésor : à deux
  nutriments, … la base de non-régression prise à 05807ab (graines 1 à 3) ». La base comptait 730 essais (726 passent) ;
  le lot en ajoute 73.
- `npm run verifier` : « vérification : 145 fichiers, syntaxe correcte ».

## 8. Au directeur

1. Les cinq noms provisoires et leurs termes proposés (§ 5).
2. « U » (la valeur d'une action dans la feuille d'une rivale) n'a pas de terme au lexique ; proposé : l'écrire en tête de
   ligne comme aujourd'hui, ou ajouter « U » au lexique.
3. « Acte I » : le « I » est hors du lexique ; proposé : ajouter « Acte I » (et « acte I ») au lexique.
4. Le code de souche du champ 23 → nom : 2 Azur, 3 Carmin, 4 Lichen (l'ordre de la famille « Rivales et souches ») ;
   proposé tel quel.
5. Les index de locus et d'allèle → noms du lexique, dans l'ordre des familles « Locus » et « Allèles » (l'évolution est
   une souche) ; proposé tel quel jusqu'à la table de L.
6. Les grandeurs {r80} et {r60} des conseils de Rétracter ne sont pas dans la trame : le conseil attend qu'une page les
   passe (option `grandeurs`) ; proposé : un champ du fantôme de rendre, ou l'aperçu de Rétracter au champ 29. {e2} est lu
   comme l'écart des veines du Franc au Calme (aperçus du champ 29).
7. Ancrages non écrits par le cahier : « sur toi » (le télégraphe d'une Morsure d'une rivale), la Veine en déclin (un
   Tronc en sursis), la fin de la première lampe (son annonce finie au champ 26). Proposés tels quels.
8. Le jour 5 sans sort écrit et Azur vivante : la page « épargnée » ; proposé tel quel.
9. La portée des structures au J2, la Branche hors des cibles, le glisser droit d'Éveil (§ 5).

## 9. Limites

- I8 n'est pas fait ; tout ce qui est mesuré l'est sur des trames fabriquées.
- Le rendu DOM des places neuves du HUD (menace, Pouls, pioche, feuilles du J2, carte de fin) n'est pas écrit dans
  creerHud : le modèle pur l'est (modeleHud). Les lentilles du J2 sont dessinées sur la toile.
- modeleJ2 (hud.js) et couchesJ2 (textes des Poussées et des décomptes) allouent à chaque image ; l'essai d'allocation de
  l'écran ne couvre pas le J2.
- L'automate à l'écran ne joue au J2 que les commandes de l'Appel ; les gestes des autres commandes viendront avec les
  politiques des lieux de L.
