# Lot 0b « structures et observateur » — rapport

Branche j2-structures, partie de 1b9b754 (tâche 1 de 0a fusionnée). Cahier : jalon 2, § 7.3 ; § 0.2 (R1 à R3, R8),
§ 3.10.12, § 8. Tâches 1, 2 et 3 faites ; tâche 8 (documentation) faite pour ce qui est livré ; tâches 4 à 7 non
faites (§ 6).

## 1. Ce qui est fait

| tâche | fait | commits (tests d'abord, puis code) |
|---|---|---|
| 1. Restes du J1 (R1, R2, R3, R8) | R1 constaté ; R3 et R8 faits ; **R2 en défaut** (§ 3) | 77b0c2a, e540083 |
| 2. Veine en déclin et Anneau (J2-20 c) | fait ; l'Anneau était déjà conforme (constaté) | 87f6a06, 6b3d1ff |
| 3. Passes à plusieurs organismes, champ 32 (partie de J2-04) | fait | 90f6bbf, 163f59c |
| 8. structures.md (§ 13), ce rapport | fait | d48c9a0 et le commit de ce rapport |
| 4. Observateur | **non fait** : le palier 2 de 0a n'est pas sur j2-corps (§ 6) | — |
| 5. Aperçus, J2-25 | **non fait** | — |
| 6. Replis en option | **non fait** | — |
| 7. Mesures de premier passage | **non fait** (sauf J2-19 b, tâche 1) | — |

d48c9a0 corrige aussi un refus de `npm run verifier` venu de 163f59c (`Math.atan2` dans `autres.js`, non déterministe
d'un moteur à l'autre) : la normale se calcule maintenant avec `Math.sqrt` seul. Sur sept jeux de moments (isotrope,
axes, diagonales), les deux calculs donnent les mêmes millièmes (`node -e` du journal de travail), et les essais de
structures-suivi, trame, trame-j2, jumelle, determinisme et frontiere passent (75 réussis).

## 2. Fichiers et API

Neufs :
- `src/logique/structures/autres.js` : `lignesAutres(monde, X, org)` remplit `org.structAutres` (`AU_LIGNES` 32 lignes
  de `AU_LARGEUR` 6 entiers : piste + 1, rang du type pont/charniere/isthme/tronc, nx, ny en millièmes, bits des
  gisements, cellules déliées). Exporte `AU_LIGNES`, `AU_LARGEUR`.

Modifiés (lot 0b) :
- `types.js` : drapeau de type `bref` ; type `declin` (préfixe VD, poids 3, classes `['declin']`, attributs
  longueur, part, imp, x, y) ; `T_DECLIN`.
- `parametres.js` : `declinLong` 8, `declinPart` 0,02, `declinImp` 0,5 ; `declinLongBas` 6, `declinPartBas` 0,08,
  `declinImpBas` 0,8.
- `lignes.js` : `declins(monde, X)` ; `detecteurs.js` l'appelle.
- `suivi.js` : hystérésis de retour du tronc (R8) ; tenue 0 et remise à zéro des observations fortes pour un type
  `bref` ; compteurs des types du J2 dans `org.structJ2`.
- `etat.js` : `NT_J1` (12), `NJ2`, `premierTic(org, t)` ; `api.js` : `premiereStructure` passe par `premierTic`.
- `installation.js` : champs d'organisme `structJ2` et `structAutres` (`j2: true`) ; `lignesAutres` après le suivi
  pour les organismes d'id ≥ 2.
- `tools/stabilite-structures.mjs` : `releveRetours`, ligne « R3, lecture stricte », garde `principal`.

Fichiers d'autres lots touchés (tous nommés par le cahier pour ce travail, ou rendus nécessaires par lui) :
- `src/logique/trame-format.js` (B0) : `declin: 12`, classe `declin`, `RANG_SELECTION` à 13 entrées (rang 7 pour le
  déclin), `cleSelection` × 16 au lieu de × 12. Son essai `tests/trame-format.test.mjs` suit (entrée ajoutée, aucune
  assertion retirée).
- `src/logique/trame.js` (0a) : `ecrireStructuresAutres` (champ 32, nommé pour 0b dans son commentaire) fusionne les
  lignes par rang de type, puis par organisme, puis dans l'ordre des lignes, et écrit nx, ny, gisements, cellules.
- `src/interface/textes/structures.js` (I) : classe et description de la Veine en déclin (textes provisoires, au lot I
  de les reprendre).
- `tests/jumelle.test.mjs` (0a) : la littérale de l'empreinte au tic 1 200 refondue ; `tests/donnees/j1-01-g1.json` :
  empreintes des minutes refondues (minutes 4 à 8 à la tâche 2). Cause : R8 puis la Veine en déclin changent les
  structures annoncées, donc l'empreinte du monde, dans la partie d'Éveil.
- `tests/etat.test.mjs` : `organismes[].structJ2` ajouté aux champs du J2 exclus du relevé « change au moins une
  fois » (il ne change pas dans la partie du J1) ; `tests/lexique.test.mjs` : un exemple pour le type `declin`.

Noms changés : aucun. Tout état neuf est déclaré (`structJ2`, `structAutres`, `j2: true`) ; un état sauvé au J1
(`tests/donnees/sauvegarde-j1-eveil.plsm`) se relit (essai etat).

## 3. Tests

`nice -n 19 npm test` à d48c9a0 : **736 essais, 732 réussis, 4 échecs**, exactement ceux de la dette :
- 136 émergence : la coupe d'une vraie boucle est contournée, celle d'un pont ne l'est pas (5 graines) ;
- 195 émergence : famine, graines 1 à 5 ;
- 196 émergence : famine, graines 1 à 20 ;
- 705 trésor : à deux nutriments, base de non-régression prise à 05807ab (graines 1 à 3).

`npm run verifier` à d48c9a0 : code 0 (144 fichiers). À 163f59c, il refusait `Math.atan2` (corrigé, § 1).

Essais neufs, tous vus en échec avant leur code (commits 77b0c2a, 87f6a06, 90f6bbf) :
- `J2-19 (b), R8 — un tronc perdu par sa part ne revient qu'au seuil d'entrée (troncPart), sans garde pendant son absence` ;
- `R3 — lecture stricte des retours (nom repris moins de 30 s après sa sortie de la liste visible)` ;
- `J2-20 (c) — une branche de 8 cellules sous 2 % du flux pendant 3 passes, imp sous 0,5, est une Veine en déclin`
  (structureSous la rend ; « rendre l'accepte » n'y est vu que par deux conditions nécessaires : voir « Corrections après
  contre-épreuve », défaut 4) ;
- `J2-20 (c) — 7 cellules, part à 3 %, imp à 0,6, ou part remontée avant la 3e passe : pas de Veine en déclin` ;
- `Anneau — une Boucle autour de 3 cellules de mur est un Anneau qui enferme un obstacle ; autour de 2, une Boucle`
  (passait avant le code : comportement du J1, constaté) ;
- `passes à plusieurs organismes — org 2 au tic ≡ 3, territoires après la passe, champ 32 rempli et trié`.

Mutations : `declinPart` à 0,035 fait échouer « part à 3 % » ; une tenue sans `bref` (5 s) fait échouer la détection.

### R2 : l'essai de zéro allocation de la passe, 30 fois sous charge — en défaut

Commande : `scratchpad/j2s/r2.sh` (deux processus de calcul parasites sous `nice -n 19`, puis 30 fois
`node --test --test-name-pattern="une partie neuve" tests/structures-moteur.test.mjs`). Toutes ces mesures sont
**sous charge** :

| version | échecs / essais | charge (1 min) |
|---|---|---|
| e540083 (tâche 1) | 2 / 30 (essais 5 et 14) | 0,79 à 4,8 |
| d48c9a0 (fin du lot) | **11 / 30** | 3,65 à 11,1 |
| 1b9b754 (base) | 0 / 22 | faible |

Un seul échec est un défaut (§ 7.3) : **R2 n'est pas tenu**, l'assertion n'est pas relâchée. Ce que j'ai trouvé :
l'échec est une suite de passes à 176 octets qui commence à la passe 448 de la partie, juste après deux naissances de
Veines en déclin à la passe 446 ; sa longueur (9, 19, 39 passes) dépend de la charge. Ce n'est pas l'intégration de
`mesurer` (`%NeverOptimizeFunction` n'y change rien). `--trace-deopt` montre `avancer` et l'enveloppe de l'essai
désoptimisées sur `nonNuls++`, comme conséquence et non comme cause. La cause n'est pas trouvée. Comme le taux monte
entre e540083 et d48c9a0, la Veine en déclin (tâche 2) est la première suspecte, avec un chemin du suivi que la chauffe
de l'essai ne prend pas (structures.md, § 12) ; à reprendre avant toute fusion.

## 4. Critères

| critère | valeur | intervalle, charge | commande | atteint |
|---|---|---|---|---|
| J2-20 (a) tronc tranché sorti à la passe suivante | passe | cas dessiné | `node --test tests/structures-suivi.test.mjs` | oui (R1 constaté, déjà au J1) |
| J2-20 (b) D5 : Avancée 10/11/26, Pont 55/56 | passe | cas dessinés | idem | oui (constaté) |
| J2-20 (c) Veine en déclin | passe (8 cellules, 3 passes, < 2 %, imp < 0,5 ; non à 7, 3 %, 0,6) ; « rendre l'accepte » **non éprouvé** (rendre.js est la souche de 0a ; essai en attente, voir « Corrections après contre-épreuve ») | cas dessinés | idem | en partie |
| J2-19 (b) retours des troncs par vie < 0,2, D5 inchangé | jeu 0,00 (strict 0,07), obstacle 0,00 ; avant : 0,22 et 0,08 | graines 7 à 9, 600 s | `node tools/stabilite-structures.mjs --scene jeu --graines 7,8,9` puis `--scene obstacle` | oui |
| J2-19 (b), publié | ponts 0,14 (jeu), 0,28 (obstacle) ; charnières 0,22, 0,41 | idem | idem | publié, sans seuil |
| R3 lecture stricte | ligne R3 publiée ; essai passe | — | idem | oui |
| R2 zéro allocation, 30 fois sous charge | 11 échecs / 30 | charge 3,65 à 11,1 | `bash r2.sh` | **non** |
| J2-04, passe de l'organisme 2 au tic ≡ 3, champ 32 trié | passe | cas dessiné | `node --test tests/structures-suivi.test.mjs` | oui (partie de 0b) |
| J2-14, J2-15, J2-25, J2-16, J2-17, J2-18, J2-21, J2-22, J2-43d | — | — | — | non mesurés |

Autres mesures :
- Veine en déclin, scène jeu des essais, 1 000 s, graines 7, 8, 9 : naissances 21, 24, 17 ; fins 22, 27, 21 ; visibles
  en moyenne 1,74, 3,27, 1,33 (au plus 6, 8, 5) ; vie médiane 52 s, 66 s, 35 s (`node scratchpad/j2s/declin-jeu.mjs`).
- Stabilité, 600 s, graines 7 à 9 : Veine en déclin jeu 27 annoncées, vie moyenne 90 s, 0,10 retour par vie ; obstacle
  34, 77 s, 0,24.
- Essai du moteur « au moins 800 passes sans événement » : 857 avec l'exclusion des rayons de gisement (752 sans).

## 5. Replis

Aucun repli du § 2.4 n'est joué. La tâche 6 (options moyeu, etalee, echangeTournant, veines) n'est pas faite.

## 6. Écarts et Divergences

- **Tâche 4 non faite.** `git log j2-corps --oneline | grep 'palier 2'` ne rend rien : le dernier commit de j2-corps
  (7efc9fd) dit « tâches 3 à 10 non faites ». Les essais du contact et des coupes de l'observateur ne pouvaient pas
  être fusionnés ; le reste de la tâche 4 (accumulateurs, laborantin, lampe) n'a pas été commencé faute de temps.
- **Tâches 5, 6, 7 non faites**, faute de temps : le défaut R2 et l'abondance de la Veine en déclin ont pris le temps du
  lot.
- **R2 en défaut** (§ 3).
- Seuils de maintien de la Veine en déclin : le cahier ne les donne pas (§ 7).
- Les rayons d'un gisement vivant ne sont pas candidats Veine en déclin : le cahier ne le dit pas (§ 7).

## 7. Au directeur

1. **R2.** 11 échecs sur 30 sous charge à la fin du lot, 0 sur 22 à la base. Proposition : un lot de reprise (ou la
   contre-épreuve) cherche la cause par bissection entre 1b9b754 et 6b3d1ff avec `r2.sh`, en commençant par la Veine en
   déclin ; pas de fusion de j2-structures avant.
2. **Seuils de maintien de la Veine en déclin** (longueur 6, part 8 %, imp 0,8). Sans eux, une veine annoncée dont la
   part oscille autour de 2 % finit et renaît à chaque passe. Proposition : les garder.
3. **Rayons de gisement exclus.** Sans l'exclusion, environ 60 Veines en déclin naissent par partie et l'essai du moteur
   (800 passes sans événement) tombe à 752. Proposition : garder l'exclusion, et le dire au § 3.10.12.
4. **Rang de Sélection 7 pour la Veine en déclin** et `cleSelection` × 16. Proposition : les garder (le déclin se lit
   après les types du J1).
5. **Abondance.** 1,3 à 3,3 Veines en déclin visibles en moyenne, 17 à 24 naissances en 1 000 s. Proposition : L le juge
   sur J2-21 ; si c'est trop, monter `declinLong` à 10.
6. **Textes du lot I** : la classe et la description de la Veine en déclin sont provisoires. Proposition : le lot I les
   reprend.
7. **`rendre`** est encore la souche de 0a ; l'essai J2-20 (c) vérifie qu'il accepte une Veine en déclin, rien de plus.
   Proposition : la suite de 0a le complète, et l'essai suit.
8. **Tâches 4 à 7** : proposition, les rendre à un second passage de 0b, après le palier 2 de 0a.

## 8. Commits

77b0c2a, e540083, 87f6a06, 6b3d1ff, 90f6bbf, 163f59c, d48c9a0, puis le commit de ce rapport.

## 9. Corrections après contre-épreuve

Contre-épreuve : docs/v2/j2/contre-0b.md (1a6d774, verdict « renvoyé »). Chaque défaut a été rejoué ; les chiffres
ci-dessous viennent des commandes citées, lancées pour cette correction. Mesures de temps et d'allocation **sous
charge** (machine de 4 cœurs partagée ; charge sur une minute donnée). Scripts et journaux :
`scratchpad/c0bfix/` (r2liste.sh, partie-test.mjs, partie-diag*.mjs, liste1.txt, liste-base.txt, r2-final.txt,
npmtest.txt, cout-autres*.mjs).

### 9.1 Défaut 1 (bloquant) : R2 régressé par la Veine en déclin — cause trouvée et corrigée ; un reste antérieur au lot

- **Rejoué.** `r2.sh` de la contre-épreuve à 06c842d + 1a6d774 : 1 échec sur 4 dès le premier essai (charge 0,5 à 0,9).
  Une partie de l'essai, passe par passe (`partie-diag.mjs`, 6 parties sans charge) : 3 sur 6 montrent la même suite,
  176 octets aux passes 448 à 459 (hors passes à événement), deux passes après la naissance de deux Veines en déclin
  (passe 446).
- **Cause.** Mesure par étape de la passe (`partie-diag2.mjs`) : les 176 octets sont dans `suivre`. 176 = 11 × 16 : les
  `NA` = 11 attributs d'une observation mis en boîte. `--trace-opt` : dans les parties qui allouent, `lier` (suivi.js)
  n'est jamais compilée à part pendant la chauffe ; dans les autres, elle l'est (`marking … lier` avant la passe 1).
  `--trace-turbo-inlining` : dans les deux cas, `lier` est intégrée à `apparier` et à `suivre` ; un appel qui passe par
  la version non compilée lit donc les décimaux de `X.cA` dans l'interpréteur. Lequel des deux arrive dépend de l'ordre
  des compilations en tâche de fond, donc de la charge.
- **Test d'abord** (664eb77, vu en échec) : `R2 : la passe n'alloue rien après la 300e même quand le moteur ne compile pas
  la copie des attributs (lier)` (tests/structures-moteur.test.mjs) rejoue la partie de l'essai sur 600 passes avec
  `--turbo-filter=-lier` : **126 passes sur 261 allouaient (46 288 octets)**, à chaque fois (3 sur 3, avec et sans
  `--no-maglev`). L'essai R2 d'origine n'est ni changé ni relâché ; `processus` prend seulement des drapeaux en plus.
- **Correction à la racine** (75b0c8a) : la copie se fait par mots de 16 bits (`X.cA16`, vue `Uint16Array` de
  `structPistes` gardée par numéro d'organisme dans `X.vuesPistes`, refaite si le tableau change) : des entiers que tout
  étage du moteur lit sans boîte. L'essai déterministe passe ; structures-moteur, structures-suivi, structures,
  jumelle, determinisme : 74 réussis sur 74.
- **Vérification sous charge.** `r2liste.sh` (deux parasites sous nice, la partie de l'essai 40 fois, passes qui
  allouent après la 300e) : **1 partie sur 40** alloue encore (charge 3,3 à 4,9), et plus jamais à la passe 448 : une
  suite de 16 ou 32 octets des passes 407 à 514. **La même suite existe à la base 1b9b754** : 1 partie sur 40 (charge 2,8
  à 12,6 ; copie `git archive 1b9b754`, même script), passes 407 à 514, 16 et 32 octets. Ce reste n'est donc pas né du
  lot ; la contre-épreuve ne l'a pas vu à la base (0 sur 30), l'auteur l'avait vu une fois à e540083 (2 sur 30, cause non
  trouvée alors). Sa cause n'est pas trouvée : il n'apparaît pas sous `--trace-opt --trace-deopt` (12 parties sous charge,
  aucune n'alloue). `r2.sh` (la commande de la contre-épreuve, `node --test`) à la tête de la branche : voir 9.8.
- **Au directeur** (9.9, point 1).

### 9.2 Défaut 2 (majeur) : tâches 4 à 7

- **Tâche 6, en partie** (tests a160da7 et 461b2fe, vus en échec : module absent ; code 2b9fc13).
  `src/logique/structures/replis.js`, `appelsReplis({ echangeTournant, veines })`, rend les fonctions des points
  d'appel `departOnde` et `bornesVeines` pour `installerRegles({ appels })` ; ni pouls.js ni veines.js ne sont touchés
  (§ 0.7, décision 26 h), ni regles.js : L passe `appelsReplis(données)` au chargeur. Essais (tests/structures.test.mjs) :
  - éteintes, `appelsReplis({})` et `appelsReplis({ echangeTournant: false, veines: false })` sont vides, et la partie
    de référence (graine 7, 900 tics, joueur scripté) a la même `empreinteMonde` que sans elles ; allumées, elle change ;
  - `veines` : le point est appelé avec les valeurs de l'organisme (3 600, 9) et rend 1 200 et 3 ; aucune veine ne passe
    1 200 en 3 000 tics. (Le premier essai demandait aussi qu'une veine passe 1 200 sans l'option : la partie de
    référence plafonne à 806 en 3 000 tics ; l'essai a été corrigé avant le code, 461b2fe.)
  - `echangeTournant` : pouls 0 à 7 sur un monde dessiné, deux gisements reliés et un troisième au corps mais isolé :
    cœur, g1, cœur, g2, cœur, g1, cœur, g2 ; hors battement, second cœur, aucun pôle relié : la cellule du cœur.
  - **Non codées : `moyeu` et `etalee`.** `moyeu` (τDown × 3 à une jonction d'au moins 3 arêtes de D ≥ 0,25·Dmax) agit
    dans l'étape des veines, arête par arête : aucun point d'appel du § 3.11 ne le permet (`bornesVeines` ne porte que
    Dmax et Qh, par organisme). `etalee` (la passe en 10 étapes sur 10 tics) est un découpage de toute la passe, non fait
    faute de temps. Au directeur (9.9, point 3).
- **Tâches 4, 5 et 7 : non faites.** La tâche 4 attend le palier 2 de 0a (§ 7.3, « sa tâche 4 attend le palier 2 de
  0a ») : `git log j2-corps` ne porte que les tâches 0 et 2 de 0a, et j2 est toujours à 1b9b754 ; le scalpel demande
  `sorti[k]`, les cicatrices, la Poussée et la recomposition des corps à chaque tic, qui sont à 0a. Les accumulateurs et
  le laborantin auraient pu s'écrire avant ; ils ne le sont pas, faute de temps. La tâche 5 (aperçus) demande l'entretien
  des veines et du tissu du dernier pouls et le puits du cœur avec φC' : non faite, faute de temps. La tâche 7 (premiers
  passages, tools/murray.mjs) : non faite, sauf la mesure du coût des lignes des autres souches (9.7).

### 9.3 Défaut 4 (majeur) : « rendre l'accepte » de J2-20 (c)

- Constat confirmé : `src/logique/rendre.js` est la souche de 0a ; l'essai J2-20 (c) ne voyait que deux conditions
  nécessaires. Le tableau du § 4 dit maintenant « en partie ».
- Essai écrit (ab12eb9) : `tests/apres-0a/rendre-declin.essai.mjs` soumet `{ type: 'rendre', org, structure }` sur la
  Veine en déclin visible et attend aucun refus et un `retracte` publié. Lancé : **échoue** (« retracte publié ([]) »),
  comme il doit sur la souche. Son nom le tient hors de `npm test` (tests/**/*.test.mjs) : versé dans la suite, il la
  ferait échouer sur un cinquième essai que ce lot ne peut pas rendre vert (la règle est à 0a, tâche 6). Au directeur
  (9.9, point 2).

### 9.4 Défaut 3 (mineur) : `structAutres` gardé par un essai d'état

Essai (48a81fe) : `passes à plusieurs organismes — le champ 32 d'un monde restauré ou copié entre deux passes égale
celui de la partie continue` : trois organismes, douze passes, la passe de l'organisme 2 au tic 203 ; un monde restauré
(`instantane`/`restaurer`) et un monde copié (`copierMondeDans`) donnent le champ 32 de la partie continue, octet pour
octet, avant et après les passes des tics 205 et 213. Il passe sur le code tel qu'il est (l'état est déclaré).
**Preuve par mutation, M6b** (structAutres ôté d'`installation.js`, créé à la volée dans `lignesAutres`) : l'essai
échoue (AssertionError).

### 9.5 Défaut 5 (mineur) : tests modifiés dans des commits de code (e540083, 6b3d1ff)

Constat confirmé (`git show 6b3d1ff -- tests/`, `git show e540083 -- tests/`). L'historique n'est pas réécrit (branche
lue par la contre-épreuve et citée par ses empreintes). Preuve a posteriori que les assertions ajoutées à J2-20 (c)
mordent : la mutation « premier tic sans le + 1 de structJ2 » (`Sx[kp] = T` dans suivi.js) et la mutation du préfixe
(`'VD'` → `'VX'` dans types.js) font chacune échouer l'essai. Les empreintes, l'exclusion d'`etat.test` et l'exemple de
`lexique.test` sont décrits en 9.6 et au § 2. Dans cette correction, chaque test est commis avant son code.

### 9.6 Défaut 6 (mineur) : valeurs des tests refondés et preuves par mutation

| essai | avant | après | cause |
|---|---|---|---|
| tests/jumelle.test.mjs, empreinte du tic 1 200 | 4252065937 | 270398188 | R8 (e540083) |
| tests/donnees/j1-01-g1.json, empreintes des minutes (de la 2ᵉ ligne refondue à la 8ᵉ) | 4252065937, 1770490856, 579601292, 546358242, 2569984250, 2081814309, 1207850592 | 270398188, 1139661557, 3868620103, 597811003, 1233594963, 3848323872, 185549655 | R8 (e540083) |
| idem, cinq dernières | 3868620103, 597811003, 1233594963, 3848323872, 185549655 | 1296963942, 147435419, 1980406876, 397713306, 3344401962 | Veine en déclin (6b3d1ff) |

Preuve par mutation, M3 (R8 retiré : `seuil = partBas` dans suivi.js) : `node --test tests/jumelle.test.mjs` échoue sur
« restaurerPartie … versionEtat 1 », **attendu 270398188, obtenu 4252065937** : sans R8, l'empreinte redevient celle du
J1. La contre-épreuve a fait aussi M3b (rejeu du journal J1-01, `tests/arene.test.mjs`) : il mord.

### 9.7 Défaut 7 (mineur) : territoires, normales, coût des lignes

- **Normales** (48a81fe) : `normale du champ 32 sur un squelette vertical, diagonal et antidiagonal` : (1000, 0),
  (−707, 707), (707, 707). Passe sur le code tel qu'il est ; mutation (départage des x ôté pour ny = 0) : l'essai
  échoue, « organisme 2 : normale [-1000,0] ».
- **Territoires : non fait.** `calculerTerritoire` (territoire.js) est la souche neutre de 0a (§ 3.11) : il n'y a pas de
  territoire calculé à regarder. Ce qui est à 0b, l'appel après la passe de o, reste vérifié par l'ordre des étapes ; le
  contenu se vérifiera par les essais du territoire de 0a (tâche 3).
- **Coût de `lignesAutres` (J2-43d, part du champ 32)**, sous charge (charge 3,4) :
  - graphe maillé porté par un organisme 2 (9 845 cellules, `cout-autres.mjs`) : 0,41 ligne en moyenne, 4 au plus ;
    médiane 0,003 ms, pire 1,05 ms ;
  - organisme 2 en disque avec 8 rayons (2 353 cellules, 9 lignes) : 0,47 ms en médiane, 0,65 au pire ; avec 24 rayons
    (3 201 cellules, 32 lignes) : **2,49 ms en médiane, 2,61 au pire** (`cout-autres2.mjs 8`, `… 24`).
  - Chaque ligne refait un parcours du corps (cellules déliées) : le coût croît comme lignes × cellules. À 32 lignes,
    il dépasse à lui seul la moyenne de D12 vers 2 000 cellules (1,5 ms). Au directeur (9.9, point 4).
  - J2-43d entier (`tools/cout-structures.mjs`) n'est pas remesuré dans cette correction.

### 9.8 npm test, npm run verifier, R2 par la commande de la contre-épreuve

- `nice -n 19 npm test` à ab12eb9 (321 s sous charge) : **742 essais, 738 réussis, 4 échecs**, aucun sauté ni à faire.
  Les quatre sont ceux de la dette (décision 31) : n° 136 (coupe d'une vraie boucle, 5 graines), 195 et 196 (famine,
  graines 1 à 5 et 1 à 20), 711 (trésor à deux nutriments, base 05807ab).
- `nice -n 19 npm run verifier` : 145 fichiers, syntaxe correcte.
- `r2.sh` (contre-épreuve) 30 fois à la tête (5efb130), sous charge (charge 3,0 à 4,8) : **3 échecs sur 30** (essais 4, 5 et 19,
  6 144 octets chacun après la 300e passe), contre 11 sur 30 au rapport initial. R2 n'est donc **pas** rendu vert par la
  commande de la contre-épreuve : le défaut déterministe (`lier`) est corrigé, le reste ne l'est pas.

### 9.9 Au directeur

1. **R2, reste antérieur au lot.** 3 parties sur 30 à la tête par `r2.sh` (9.8) ; une partie sur 40 environ alloue 16 ou 32 octets par passe des passes 407 à 514, à la
   base 1b9b754 comme à la tête. Proposition : l'accepter comme dette mesurée du J1 pour la fusion de 0b (le défaut de
   la Veine en déclin est corrigé et gardé par un essai déterministe), et ouvrir une recherche dédiée (balayage
   `--turbo-filter=-<fonction>` sur les fonctions compilées tard, ce que l'essai déterministe de `lier` a montré
   efficace).
2. **Essai en attente de rendre** (tests/apres-0a/rendre-declin.essai.mjs). Proposition : le renommer en
   rendre-declin.test.mjs à la fusion du rendre de 0a, dans le commit de fusion.
3. **Options `moyeu` et `etalee`.** Proposition pour `moyeu` : un point d'appel `facteurDescente(monde, o, e)` dans
   veines.js (0a), neutre 1, que 0b installerait comme les deux autres ; pour `etalee` : la coder seulement si J2-43d
   ou J2-63 la déclenche (§ 2.4, « Squelette coûteux »), au second passage de 0b.
4. **Coût du champ 32.** Proposition : compter les cellules déliées par l'arbre des blocs (Tarjan, déjà calculé par
   l'analyse) au lieu d'un parcours par ligne, au second passage de 0b ; d'ici là, le coût est publié ici.
5. **Choix de l'échange tournant** (replis.js) : « pouls » = rang du cœur de départ au battement ; « gisement relié » =
   non épuisé, centre au corps et relié au cœur par des arêtes de conductance positive ; l'onde part du centre ; les
   autres cœurs gardent leur cellule. Proposition : les garder.
6. **Tâches 4, 5 et 7** : proposition, un second passage de 0b après le palier 2 de 0a.

Commits de cette correction : 664eb77, 48a81fe, 75b0c8a, a160da7, 461b2fe, 2b9fc13, ab12eb9, 5efb130, et celui de ce
rapport.

## 10. Second passage, 08/12 : R2 (décision 48)

Travail demandé, et rien d'autre : bissection de la régression R2 entre `1b9b754` et la tête, cause corrigée, puis 30
essais de suite sous charge. Branche j2-structures, avancée par avance rapide à `ccbe6de` (j2 après la fusion de tous
les lots). Toutes les mesures sont **sous charge** (machine de 4 cœurs partagée ; charge sur une minute donnée).

### 10.1 Commande de la boucle de 30 (publiée)

`npm test` entier tourne en boucle dans une autre copie (extraite par `git archive <commit> | tar -x -C <autre copie>`)
pendant que l'essai R2 est lancé 30 fois de suite dans la copie de travail :

```bash
#!/bin/bash
# boucle.sh <copie de travail> <autre copie> [N=30] [motif]
COPIE=$1; AUTRE=$2; N=${3:-30}; MOTIF=${4:-une partie neuve}
setsid bash -c "cd '$AUTRE'; while :; do nice -n 19 npm test >/dev/null 2>&1; done" & CH=$!
trap "kill -- -$CH 2>/dev/null" EXIT
sleep 20
cd "$COPIE"; ko=0
for k in $(seq 1 $N); do
  L=$(cut -d' ' -f1 /proc/loadavg)
  O=$(nice -n 19 node --test --test-name-pattern="$MOTIF" tests/structures-moteur.test.mjs 2>&1)
  R=$(echo "$O" | grep -E "^# (pass|fail)" | tr '\n' ' ')
  echo "$O" | grep -q "^# fail 0" || ko=$((ko+1))
  echo "essai $k charge $L : $R"
done
echo "échecs : $ko sur $N"
```

### 10.2 Bissection

Critère de la bissection : la partie de l'essai R2 (le script `PARTIE` de tests/structures-moteur.test.mjs, 1 000
passes, mêmes drapeaux du moteur), jouée 10 fois de suite par commit, sous charge (`npm test` en boucle dans une autre
copie et deux parties tracées en même temps) ; on compte les parties où une passe sans événement alloue après la 300e.
Les commits de code du lot entre `1b9b754` et `6c5c32b` :

| commit | contenu | parties qui allouent | charge |
|---|---|---|---|
| `1b9b754` | base | **0 sur 10** | 11 à 14 |
| `e540083` | R8, R3 | **0 sur 10** | 11 à 14 |
| `6b3d1ff` | Veine en déclin | **2 sur 10** (53 et 48 passes, 15 312 et 12 672 octets) | 13,9 |
| `163f59c` | champ 32 | **4 sur 10** | 12,5 à 13,1 |
| `d48c9a0` | normale sans trigonométrie | **5 sur 10** | 12,5 à 13,6 |
| `75b0c8a` | copie de `lier` par mots de 16 bits | **0 sur 10** | 11 à 14 |

La régression naît à `6b3d1ff` (Veine en déclin) et disparaît à `75b0c8a`. Preuves de la cause :

- **Déterministe** : la même partie avec `--turbo-filter=-lier` (le moteur n'a pas le droit de compiler `lier`) alloue à
  chaque commit jusqu'à `d48c9a0` (de 177 à 208 passes, de 57 376 à 67 056 octets ; 190 passes et 61 248 octets à la
  base `1b9b754`), et n'alloue plus rien à `75b0c8a` ni à `6c5c32b`. Le danger existait donc à la base ; la Veine en
  déclin (`6b3d1ff`) a créé le chemin qui le déclenche dans la partie de l'essai (la naissance des Veines en déclin de la
  passe 446, déjà décrite au § 9.1).
- **Contre-preuve** : `6b3d1ff` avec le seul correctif de `75b0c8a` (suivi.js, travail.js) appliqué : `--turbo-filter=-lier`
  n'alloue plus (0 passe), et **0 partie sur 10** sous charge.

La cause est donc celle du § 9.1, corrigée par `75b0c8a` et gardée par l'essai déterministe `R2 : la passe n'alloue rien
après la 300e même quand le moteur ne compile pas la copie des attributs (lier)` (vu en échec à `664eb77`). Ce passage
ne change aucun fichier de code : il n'y avait plus rien à corriger qu'une mesure montre.

### 10.3 R2 à la tête (`ccbe6de`) : 30 sur 30, deux fois

| série | commande | résultat | charge |
|---|---|---|---|
| 1 | `boucle.sh <copie de travail> <autre copie> 30` | **0 échec sur 30** | 4,0 à 17,0 |
| 2 | idem, pendant que tournaient aussi les 120 parties tracées de 10.4 | **0 échec sur 30** | 13,1 à 26,4 |

### 10.4 Le reste rare du § 9.1 (16 ou 32 octets par passe, passes 407 à 514)

- **Chasse.** 120 parties de l'essai à la tête, tracées (`--trace-deopt --trace-opt`), deux à la fois, sous charge
  (`npm test` en boucle dans une autre copie ; charge 6,2 à 26,4) : **aucune n'alloue** après la 300e. Avec les deux
  séries de 10.3, cela fait 180 parties sans un octet à la tête ; le § 9.1 en voyait une sur 40 environ, et je ne l'ai
  plus vu.
- **Mécanisme, reproduit autrement.** Le drapeau du moteur `--concurrent-recompilation-delay=<ms>` (retard artificiel des
  compilations en tâche de fond) imite un compilateur affamé par la charge. Sans retard, la tête n'alloue rien ; avec
  `--no-concurrent-recompilation` (compilation immédiate) non plus, et aucune désoptimisation n'a lieu après la 300e
  passe. À 50 ms, la tête et la base allouent toutes deux (base `1b9b754` : 93 passes ; `6c5c32b` : 94 et 44 ; tête :
  de 39 à 516 passes sur 596). `--trace-concurrent-recompilation` y montre la cause : la file des
  compilations (8 places) est pleine, des fonctions de la passe (`passeOrganisme`, `extraire`, `empreintes`, `avancees`,
  `deltas`, `faces`…) voient leur compilation remise à plus tard, et tournent sans code compilé, donc mettent leurs
  décimaux en boîte, jusqu'à leur prochaine demande. C'est un retard de compilation imposé, non un défaut du code : il
  frappe la base comme la tête, et la tête ne le montre pas sous la charge réelle mesurée ici.

### 10.5 Essais, npm test, npm run verifier

- Aucun essai neuf : aucune ligne de code n'a changé ; l'essai qui garde la cause existe (`664eb77`, vu en échec).
- `nice -n 19 npm test` à `ccbe6de` avant ce passage (363 s sous charge) : 963 essais, 945 réussis, **18 échecs**. Les
  quatre de la dette (décision 31 : coupe d'une vraie boucle, famine graines 1 à 5 et 1 à 20, trésor à deux nutriments)
  et quatorze hors de ce lot, nés de la fusion : contact (J2-01 a, b, c, d, f ; souche touchée ; instantané au contact),
  J2-08 h (brèche), marques (faits 17 et 5, deux essais), J2-04 a et b (« des tics ≡ 1 où le contact tue (0) », « des pas
  de contact (0) » : la scène contact n'a plus de contact, fichiers de 0a), adaptateur et pilote (peau). Aucun n'est dans
  src/logique/structures/ ni dans ses essais.
- Fin de passage, avec ce rapport (le code est celui de `ccbe6de`) : `nice -n 19 npm test` (311 s sous charge, charge
  6,7 à 11,2) : 963 essais, 945 réussis, **les mêmes 18 échecs** (n° 142 à 145, 147 à 149, 193, 195, 254, 255, 521,
  528, 603, 604, 629, 630, 932), aucun sauté ni à faire ; les deux essais de tests/structures-moteur.test.mjs passent.
  `nice -n 19 npm run verifier` : « 156 fichiers, syntaxe correcte ».

### 10.6 Au directeur

1. **R2.** Bissection faite, cause (`lier`, `6b3d1ff`) démontrée et corrigée (`75b0c8a`), 30 sur 30 deux fois à la tête
   sous `npm test` en parallèle. Proposition : tenir R2 pour établi, la contre-épreuve rejouant `boucle.sh`.
2. **Fragilité de fond.** Le « zéro allocation après la 300e passe » dépend de la vitesse de compilation du moteur
   (10.4) ; une machine plus chargée encore peut le faire échouer, à la base comme à la tête. Proposition : ne rien
   recaler, et si l'échec revient, le traiter comme `lier` : trouver la fonction remise à plus tard (journal
   `--trace-concurrent-recompilation`), la rendre insensible à l'étage du moteur, et garder la correction par un essai
   `--turbo-filter=-<fonction>`.
3. **Les quatorze échecs hors dette de `ccbe6de`** (10.5) appartiennent à 0a (contact), à L ou E (marques, brèche) et à P
   (adaptateur, pilote). Proposition : les renvoyer à ces lots ; ce passage n'y touche pas.

## 11. Troisième passage, 08/12 : tâche 4, l'observateur (§ 7.3, J2-14)

Travail demandé, et rien d'autre : la tâche 4 du lot 0b (§ 3.10.10 ; J2-14 et la règle de J2-15). Essais écrits
d'abord et commis (`1d596cd`), code ensuite (`92256ea`). Mesures de temps **sous charge** (machine de 4 cœurs partagée).

### 11.1 Ce qui est fait

- **src/logique/observateur.js** (la souche du lot 0a remplacée). Exports : `OBSERVATEUR` (ronde 1 800, 64 lignes de
  structures, couloir 15, genres scalpel 1 et laborantin 2), `octant(dx, dy)` (signes et comparaison de |dx|, |dy|, sans
  angle ; (0, 0) dans l'octant 0), `facteurLampe(monde, i)` (1 hors lampe, sinon fu10/10), `installerObservateur(monde)`,
  `configurerObservateur(monde, donnees, { vigilanceDepart, refLieu, sansIntervention })` (données du § 4.3 et du § 4.5
  validées, RangeError sinon), `lireAccumulateurs(monde)` (données simples, hors du tic), et les trois étapes déjà
  nommées par 0a : `effetsDates` (étape 3), `accumuler` et `finDeRonde` (étape 15).
- **État neuf, déclaré** : `monde.etatJ2.observateur` (points, niveau, plafond, finRonde, annonces, réglages du lieu,
  accumulateurs : lignes de structures `sType/sNum/sSomme`, `gisements`, `octants`, `extraction`, `poussee`) ; champs
  `lampe` (Uint8 par cellule, vivant) et `qmFige` (par arête, −1 par défaut) ; compte `sorti` dans `matiere()`.
  `monde.travail.observateur` ne garde que des tableaux de calcul refaits à chaque tic.
- **Scalpel** : cible = argmax de Σ|Qm| sur la ronde parmi les Ponts et Troncs visibles et vivants du joueur ; zone de 3
  cellules fixée à l'annonce (la puce, puis l'alternance arrière/avant sur la chaîne de l'empreinte, cœurs sautés) ;
  prélèvement à la fin de la ronde suivante (tissu, stock mobile, réserve, chantier vers `sorti[k]` et vers Pertes,
  mucus, `cicatriser` de rayon 3 pendant 360 tics) ; au tic 3 599 le prélèvement passe avant l'annonce suivante.
- **Laborantin** : la lampe annoncée tombe à la fin de r + 1 (fu = fu10/10 sur les cellules du joueur des deux octants,
  `duree` tics) ; points ← floor(points/2) + floor(100·n/(12·max(Σn, refLieu))) + floor(extraction/30/25) +
  4·devoresAPorter (remis à 0) ; niveau = min(floor(points/seuilNiveau), plafond) ; au niveau 1 une lampe est annoncée
  sur la paire d'octants voisins de plus grande extraction autour de `coeurs[0]`.
- **Poussée** : un couloir (plus court chemin du § 0, pas 5 et 7, du cœur à l'épingle, élargi de 15) dont chaque arête
  compte le |Qm| figé au départ, rendu à la fin de la Poussée.
- **sansIntervention** (option d'essai de J2-15) : annonces et points inchangés, rien prélevé ni éclairé, aucun événement
  `intervention`.
- **regles.js** (fichier de 0a ; le point d'appel `facteurEntretien` est nommé au § 3.11, ligne « tissu.js, 8 … 0b
  (lampe) ») : `installerObservateur` après `installerBilans`, et `facteurTerritoireEtLampe` = territoire × lampe à la
  place de `facteurTerritoire`.
- **tests/etat.test.mjs** (0a/0b) : `champs.lampe` et `champs.qmFige` rangés parmi les notions d'après du J2 de la scène
  du J1, comme `contactN` et `entaillee` (la scène ne configure aucun observateur ; observateur.test les voit changer).
  **docs/v2/modele.md** : ligne du compte `sorti` (modele.test l'exige).

### 11.2 Essais vus en échec

- `1d596cd` (essais seuls, code souche) : `node --test tests/observateur.test.mjs` échoue à l'import (« does not provide
  an export named 'OBSERVATEUR' ») : 1 échec, 0 réussi. C'est le seul échec vu avant le code.
- Après le code, deux défauts de l'aide `jouer` de l'essai (elle relisait la liste cumulée des événements à chaque tic,
  que la boucle du jeu vide, partie.js) : corrigée pour vider la liste après chaque tic, comme partie.js ; l'essai de la
  Poussée lit donc l'événement `poussee` dans le rappel du tic. Aucune assertion n'a été affaiblie.
- **Mutations, vues en échec** : (1) accumulateurs gardés dans `monde.travail` (copie profonde au premier usage) : l'essai
  « état déclaré » échoue ; (2) lampe débranchée de `facteurEntretien` : l'essai neuf « la lampe coûte du tissu » (partie
  jouée, branche `sansIntervention` sur le même journal) échoue avec des pertes égales (149,24104000330817 des deux
  côtés). Le code est rendu après chaque mutation.
- Échecs nés puis réparés dans npm test : n° 282 (etat.test, `champs.lampe`, `champs.qmFige` ne changent pas dans la
  scène du J1) et n° 539 (modele.test, « compte sorti ») : voir 11.1.

### 11.3 Mesures

- `node --test tests/observateur.test.mjs` : 16 essais, 16 réussis ; 13,3 s, 13,2 s et 13,7 s (charge 2,7 à 1,4). Les
  plus longs : état déclaré (harnais de prises à 1 790 et 3 590, 6,6 s), zéro allocation (processus à part, 2,1 s),
  parties jouées laborantin et scalpel (1,4 s chacune avant l'essai neuf de la lampe).
- Zéro allocation (`node --expose-gc --no-concurrent-recompilation tests/aides/allocations-observateur.mjs`, 2 000 appels
  après 4 000 de chauffe, deux fois, sous `nice -n 19`) : scalpel `nouveaux 0, ramassages 0` ; laborantin `nouveaux 0,
  ramassages 0`.
- Matière à 1e-12 à chaque tic des deux parties jouées (laborantin jusqu'à 3 700, scalpel jusqu'à 3 700) : tenue.

### 11.4 Écarts

1. **Coût de J2-14** : le cahier dit « npm test, 4 s » ; le fichier prend environ 13 s sous charge, dont 6,6 s pour
   l'essai d'état déclaré et 2,1 s pour l'essai d'allocation, qu'exigent les règles de travail et non J2-14 ; aucun
   seuil n'est recalé.
2. **J2-14 (f)** (Dévorer porté sur une campagne fabriquée) n'est pas joué ici : il revient à L (« L pour (f) »). La
   règle (4 × devoresAPorter, puis 0) est gardée par l'essai des gains.
3. **Surcoût de la lampe** : il passe par `facteurEntretien`, qui multiplie le dépérissement du tissu (tissu.js) ; ce
   surcoût est donc rangé en Recyclé et en Pertes au bilan, non sur la ligne Entretien que J2-15 nomme (annexe A).
4. **Le chargeur des lieux** (charger.js, lot L) n'appelle pas encore `configurerObservateur` : hors d'un essai,
   aucun lieu n'a d'observateur.

### 11.5 Au directeur

1. **Ligne du surcoût de la lampe** (11.4, 3). Proposition : garder le point d'appel du § 3.11 (une seule voie pour le
   territoire et la lampe) et faire compter par J2-15 la part de Pertes et de Recyclé que la lampe ajoute (la différence
   avec la branche `sansIntervention`, que l'essai neuf mesure déjà) ; sinon, ajouter un cumul `entretienLampe` au
   bilan (tâche de 0a).
2. **Appel de `configurerObservateur`** (11.4, 4). Proposition : L l'appelle dans charger.js avec les données
   `observateur` du lieu, `vigilanceDepart` et `refLieu` du § 4.5, après la création des organismes et avant
   `devoresAPorter` (partie.js le pose déjà ensuite).
3. **Champs de la trame** : trame.js (0a) écrit encore 0 pour la part, l'extraction et les gains dans l'en-tête du
   champ 26. Proposition : 0a les lit dans `lireAccumulateurs` et `etatJ2.observateur` à la trame.
4. **Coût de J2-14** (11.4, 1). Proposition : compter J2-14 à 4 s pour les essais 1 à 13 du fichier et ranger l'état
   déclaré et l'allocation dans le budget des essais d'état, sans rien raccourcir.
5. **Choix de lecture** (en tête d'observateur.js) : identité d'une structure = son numéro ; départage à somme égale par
   rang de type (tronc avant pont) puis numéro ; structure « vivante » = piste visible dont toutes les cellules sont au
   joueur ; matière d'une cellule prélevée en Pertes avec mucus ; extraction = perte du sol entre l'étape 3 et l'étape
   15 ; couloir élargi de 3 cellules de chaque côté. Proposition : les confirmer ou les trancher autrement.

### 11.6 npm test, npm run verifier

- Base (`e827a34`, avant les essais de ce passage) : `nice -n 19 npm test` : 963 essais, 945 réussis, 18 échecs
  (ceux du § 10.5).
- Premier passage avec le code : 979 essais, 959 réussis, 20 échecs : les 18 de la base, plus n° 282 (etat.test) et
  n° 539 (modele.test), réparés (11.2).
- `92256ea` : `nice -n 19 npm test` (236 s sous charge, charge 2,6 à la fin) : 979 essais, **961 réussis, 18 échecs**,
  les mêmes que la base (n° 142 à 145, 147 à 149, 193, 195, 254, 255, 521, 528, 619, 620, 645, 646, 948 ; numéros
  décalés de 16 par les essais neufs) : les quatre de la dette (coupe d'une vraie boucle, famine graines 1 à 5 et 1 à
  20, trésor à deux nutriments) et les quatorze hors de ce lot du § 10.5 (contact, brèche, marques, J2-04 a et b,
  adaptateur, pilote). Aucun essai sauté ni à faire ; les 16 essais de tests/observateur.test.mjs passent.
- `npm run verifier` : « 156 fichiers, syntaxe correcte ».

## 12. Quatrième passage, 08/12 : tâches 5, 6 et 7 (§ 7.3)

Travail demandé, et rien d'autre : les aperçus des réglages et le premier passage de J2-25 (tâche 5), les replis en
option (tâche 6), les premiers passages sur 20 graines (tâche 7), publiés sans valeur de verdict (§ 0.6, décision 22 ;
décision 48 : les tâches 4 à 7 se font maintenant). Essais écrits d'abord, vus en échec et commis avant le code. Toute
mesure de temps est **sous charge** (machine partagée de 4 cœurs, charge 0,5 à 4,8 pendant ce passage).

Commits : `621e231` et `0e2d4f1` (essais des aperçus), `2be33c2` (aperçus), `2bfdd6b` (tools/apercus.mjs), `0da61d7`
(essais des replis), `0a2d52d` (replis), `a1f9597` et `2bca9f5` (essais de Murray), `fd4a9df` (tools/murray.mjs),
`a25d9db` (tools/premiers-passages.mjs), `3f6ad24` (docs), `affc7a8` (aperçus en noyaux, correction d'allocation).

### 12.1 Ce qui est fait

- **Tâche 5, src/logique/apercus.js** (la souche remplacée). Exports : `APERCUS` (longueurs 293, 387, 554 ; fu 1, 1,
  1,15 ; blocs 0, 16, 12 ; Gardes 0,45, 0,6, 0,8), `AP_TAILLE` (28), `installerApercus`, `apercusOuverts`,
  `calculerApercus(monde, o, sortie)`. À chaque fin de pouls, pour l'organisme 1 et seulement quand une notion cran,
  curiosite ou garde est ouverte : entretien des veines et du tissu du pouls, aperçus du cran, de la Curiosité (et
  exploratrices prévues) et de la Garde, écrits au champ 29 (colonnes 6 à 19). État neuf déclaré : le champ d'organisme
  `apercus` (Float64Array(28), j2 : l'empreinte ne le compte que s'il a servi) ; `monde.travail.apercus` n'en est qu'une
  copie, refaite par `apresRestauration` et `apresCopie`. Les calculs sont faits par quatre noyaux qui ne lisent que des
  tableaux et des entiers passés en arguments, chauffés une fois par processus (voir 12.2).
- **regles.js** (fichier de 0a, une ligne) : `monde.travail.apercus = new Float32Array(24)` remplacé par
  `installerApercus(monde)`. Aucun autre fichier de 0a touché.
- **tools/apercus.mjs** : J2-25, premier passage sur la place de référence (joueur scripté), un état par graine au pouls
  tiré p = 5 + hash32(graine, 25) mod 45, une branche de 600 tics par réglage et par valeur, sans autre commande.
- **Tâche 6, src/logique/structures/replis.js** : `appelsReplis(options, cadre)` ; `cadre.N` fait créer les tableaux de
  l'échange tournant au chargement ; `moyeu` : la règle est livrée (`masqueMoyeu(monde, org, masque)`), mais aucun point
  d'appel du § 3.11 ne la porte dans l'étape des veines : l'option allumée lève une RangeError (12.5, 6) ; `etalee` n'est
  pas codée (12.4, 3).
- **Tâche 7** : `tools/murray.mjs` (J2-22 : `alphaMurray`, `jonctionsMurray`, `murrayMonde`, extraction à part sur un
  travail, un état et un masque copiés : la partie n'en est pas touchée) ; `tools/premiers-passages.mjs --cadran`
  (J2-16, J2-17, J2-18 b, J2-22) et `--scenes` (J2-18 a et c, J2-19 a, J2-21), `--agreger`.
- **Docs** : docs/v2/modele.md § 3.13 (aperçus) ; docs/v2/structures.md § 13.6 (cadre, moyeu, etalee).

### 12.2 Essais vus en échec

- `621e231` : tests/apercus.test.mjs échoue à l'import (APERCUS absent). `0e2d4f1` : l'essai du champ 29 déplacé sur
  duelMiroir (la place de référence de partie.js n'ouvre que appel et visee, donc aucun réglage) et la vue lue par
  `creerLecteur().lire()` ; aucune assertion changée.
- Mutation : l'état des aperçus gardé dans `monde.travail` : l'essai d'état déclaré (prises 1 230 et 1 290, restauration
  et copie) échoue.
- `0da61d7` (rejoué par `git worktree`, `--test-name-pattern=repli`) : 5 réussis, 2 échecs, les deux essais neufs qui
  portent du code neuf (tableaux créés au chargement ; règle de moyeu) ; les deux autres essais neufs (veine coudée,
  option veines dans l'étape) gardent un comportement déjà là : la mutation M10 de l'échange tournant fait échouer
  celui de la veine coudée.
- `a1f9597` : tests/murray.test.mjs échoue à l'import (tools/murray.mjs absent). Avec le code, l'essai des jonctions
  échouait (5 jonctions au lieu de 1) : le graphe dessiné de l'essai partageait ses bouts, qui devenaient des nœuds de
  degré 3. `2bca9f5` donne à chaque bout son segment ; les assertions sont inchangées.
- **Né de ce passage puis corrigé** : tests/tic.test.mjs, les deux essais d'allocation (« aucun ramassage, le tic seul
  alloue moins de 16 Ko hors de ses événements »), échouent à `2be33c2` et passent à `0e2d4f1` (vu par `git worktree`) :
  `calculerApercus`, jouée une fois par pouls, était désoptimisée (« code dependencies ») puis interprétée, et
  l'interpréteur mettait en boîte ses nombres à virgule. Mesures `node --expose-gc tools/alloc.mjs --chauffe 2000 --tics
  5000 --profil 0` : exploration graine 8, tic seul 312 octets à `0e2d4f1`, 71 352 à `2be33c2`, 312 à `affc7a8` ;
  partie graine 1, objets jeunes de la partie entière 417 096, 1 616 688 (un ramassage), 418 808 (aucun). Une première
  chauffe sur un petit monde ne suffisait pas (désoptimisée à nouveau) ; les noyaux sur tableaux, si.

### 12.3 Mesures (premier passage, sans valeur de verdict)

Toutes sur 20 graines (1 à 20), sous `nice -n 19`, joueur scripté de la scène. Fichiers bruts hors du dépôt (scratchpad).

- **J2-25** (`node tools/apercus.mjs --graines 1-10` et `11-20`, `--agreger`), 180 cas, rejoué après `affc7a8` (mêmes
  comptes ; les aperçus changent au plus de 1e-15 en relatif, ordre des sommes par blocs) : cas tenus cran 1 : 0/20,
  cran 2 : 3/20, cran 4 : 14/20 ; Curiosité 0, 1, 2 : 0/20 chacune ; Garde 0,45 : 4/20, 0,6 : 3/20, 0,8 : 16/20. Écart
  relatif médian (aperçu − mesure)/|mesure| : −0,34, −0,22, −0,03 ; −0,43, −0,32, −0,28 ; +0,47, −0,21, 0,00. Seuil (95 %
  par réglage et par valeur) non tenu. Lecture : les états tirés sont en pleine croissance, l'entretien mesuré sur les
  10 pouls de la branche dépasse de 20 à 40 % celui du pouls de l'état ; le puits de la Garde 0,45 est surestimé (le
  cœur tire moins quand φ baisse : effet d'équilibre). Environ 15 s par 10 graines.
- **J2-16** (`node tools/arene.mjs --critere 28 --graines 1-20`, 61 s ; identique, graine par graine, à
  `premiers-passages.mjs --cadran`) : Calme ponts 0,983, boucles 0,05 ; Franc ponts 0,985, boucles 0,05 ; Fort ponts 1,
  boucles 0. Lu contre les seuils : Calme ≥ 0,95 tenu ; Franc ≥ 1 boucle manqué ; Fort ≥ 3 boucles et ponts ≤ 0,85
  manqué.
- **J2-17** (`node tools/premiers-passages.mjs --cadran --graines 1-5` à `16-20`, quatre commandes de 1 à 2,5 min, deux
  en parallèle ; 120 parties de 6 000 tics, 3,9 s en moyenne) : revenu cumulé sans coupe Calme 131 771, Fort 184 562,
  (R_Calme − R_Fort)/R_Fort = −28,6 % (seuil +10 %, 0 graine sur 20 au-dessus) ; avec coupes Calme 115 602, Fort
  167 690, (R_Fort − R_Calme)/R_Calme = +45,1 % (seuil +15 %, 20 graines sur 20). 180 coupes demandées, 180 sur un Pont
  visible. (b) Calme, pont principal coupé au tic 3 000 : plus longue suite de pouls à −30 % ou pire, moyenne 1,55
  pouls (seuil 5 ; de 0 à 3 par graine). Aucune partie perdue.
- **J2-18 b** (mêmes parties, Franc, 6 000 tics) : 81 Boucles, vie médiane 470 tics (seuil 900), 22 Boucles à 900 tics
  ou plus, la plus longue 2 680 ; une graine sans Boucle.
- **J2-22** (`murrayMonde` au tic 3 000 des parties du Franc ; `node tools/murray.mjs --graines 1-3` rend les mêmes
  valeurs) : 13 jonctions retenues dans 11 graines, 10 sans changement de signe sur [1, 6] ; 3 graines ont un α
  (4,11 ; 3,28 ; 4,33) ; médiane des graines 4,11 (seuil 2,5 à 3,3 ; non jugeable : 3 graines).
- **J2-18 a, c ; J2-19 a ; J2-21** (`node tools/premiers-passages.mjs --scenes --graines 1-10` et `11-20`, 6 000 tics) :

  | scène | J2-18 a : part ≥ 300 tics | J2-18 c : suivies ≥ 300, instant médian | J2-19 a : retours / Troncs | J2-21 : graines à ≥ 2, 4, 6 types (1 200, 3 000, 4 800) |
  |---|---|---|---|---|
  | reference (partie) | 831/1 135 = 0,732 | 831, tic 2 821 | 23/176 = 0,131 | 20, 20, 2 sur 20 |
  | jeu | 797/987 = 0,807 | 797, tic 2 691 | 18/171 = 0,105 | 20, 19, 5 sur 20 |
  | obstacle | 681/881 = 0,773 | 681, tic 2 556 | 8/163 = 0,049 | 20, 19, 4 sur 20 |

  Lu contre les seuils : J2-18 a (80 %) tenu sur jeu seulement ; J2-19 a (≤ 0,2) tenu partout ; J2-21 (80 % des
  graines) tenu à 1 200 et 3 000, manqué à 4 800 (moyennes 4,8, 5,05, 4,8 types).
- **J2-43d** (`node tools/cout-structures.mjs`, 3 essais) : gélose de 2 225 cellules, moyenne 0,668 ms, pire 1,027 ms
  (cibles 1,5 et 5) ; graphe maillé de 9 845 cellules au pas 5, moyenne 3,41 ms, 99e centile 6,47 ms (cibles 4 et 10) ;
  partie de référence 0,254 ms en moyenne. Tenu ; le repli « passe étalée » n'est pas déclenché.

### 12.4 Écarts

1. **J2-25** manqué au premier passage (12.3) ; aucun seuil recalé.
2. **J2-16, J2-17, J2-18 b, J2-22** lus manqués en partie au premier passage du joueur scripté ; décision 22 : aucun
   repli n'est ouvert par ce passage, le verdict est à L, avec l'expert.
3. **`etalee`** n'est pas codée : il lui faudrait un état intermédiaire déclaré sur 10 tics, et J2-43d tient.
4. **`moyeu`** : la règle est livrée et essayée, son branchement attend un point d'appel dans veines.js (lot 0a).
5. **Notion coupe** : `premiers-passages.mjs` l'ouvre dans les parties `--cadran` (l'arène coupe, pas le joueur).
6. Un corps sans cellule garde ses derniers aperçus (`calculerApercus` ne fait rien quand n = 0).

### 12.5 Au directeur

1. **Choix des aperçus** (en tête d'apercus.js) : le partage veines / tissu au prorata de Σu1·vol·s et Σu0·m·s à la fin
   du pouls (vérifié à 1–2 % près contre l'exact par tic) ; cX = cellules gagnées / max(1, pointes + exploratrices) ;
   puits sur les cœurs hors détresse et hors repu ; nutriment 0 ; rien quand aucun réglage n'est ouvert (l'Éveil garde
   l'empreinte du J1). Proposition : les confirmer.
2. **Colonnes 0 à 5 du champ 29** (tableau de bord) : personne ne les remplit. Proposition : 0a les écrit dans trame.js
   depuis `tableauDeBord`.
3. **Place de référence de partie.js** : n'ouvre aucun réglage ; J2-25 a donc été joué en ouvrant les notions dans
   l'outil. Proposition : une option `notions` de la scène, ou ouvrir cran, curiosite et garde quand `joueur` est vrai.
4. **J2-25 en croissance** : les états tirés au pouls 5 à 49 sont en croissance. Proposition : que L tire les états
   des lieux 2 à 4 comme prévu et, si l'écart demeure, que l'aperçu du cran et de la Curiosité projette la croissance
   (entretien × n_fin/n) ; la Garde 0,45 mesurée sur l'équilibre.
5. **Pouls tiré** 5 + hash32(graine, 25) mod 45 (Choix). Proposition : le confirmer.
6. **Point d'appel du moyeu** : `masqueDescente(monde, org, sortie Uint8Array(4N))` dans veines.js (lot 0a), appelé une
   fois par organisme avant la descente, neutre par défaut ; kDown/3 sur les arêtes marquées.
7. **`etalee`** : ne la coder que si J2-43d casse sur la machine de L.
8. **Ligne de regles.js** touchée (12.1).
9. **Coupe de l'arène** (J2-17) : direction du squelette par l'axe principal des cellules de l'empreinte à au plus 3
   cellules de la puce ; Σ flux du Pont échantillonné tous les 10 tics. Proposition : les confirmer pour l'arène de L.
10. **Murray** : nœud de gisement exclu, nœud à boucle sur soi exclu, jonction sans changement de signe comptée à part.
    Proposition : les confirmer.

### 12.6 npm test, npm run verifier

- `nice -n 19 node --test` sur les 116 fichiers d'essais en trois tranches (chacune sous 3 minutes ; 1 min 55, 2 min 35,
  1 min 59) : 331 + 333 + 329 = **993 essais, 975 réussis, 18 échecs**, les mêmes que la base : les quatre de la dette
  (coupe d'une vraie boucle, famine graines 1 à 5 et 1 à 20, trésor à deux nutriments) et les quatorze hors de ce lot
  (contact J2-01 a, b, c, d, f, souche touchée, instantané du contact ; brèche J2-08 h ; marques 17 et 5, deux essais ;
  J2-04 a et b ; adaptateur ; pilote). Aucun essai sauté ni à faire ; les 14 essais neufs de ce passage (7 aperçus,
  4 replis, 3 Murray) passent.
- `npm run verifier` : « 159 fichiers, syntaxe correcte ».

## 13. Corrections après contre-épreuve (docs/v2/j2/contre-0b.md, c688ab8)

Chaque défaut a été rejoué ; tout ce qui suit vient de commandes lancées dans ce passage. Temps et séries mesurés
**sous charge** (charge de la machine 5,4 à 11,6 pendant les séries).

### 13.1 Défaut 1 (bloquant) : R2, la passe allouait encore après la 300e

- **Reproduit** : la signature « 267 passes, 6 144 octets » revient avec `--concurrent-recompilation-delay=15` (environ
  une partie sur deux ou trois). Cause, vue par `--trace-opt` et `--trace-turbo-inlining` : `auCentre` (extraction.js)
  était compilée avant `tracer` et n'y était pas fondue ; elle rendait un décimal mis en boîte, 16 octets par lien
  direct cellule-nœud vers site (premier à la passe 407). Seconde signature « 39 passes, 12 736 octets » (passes
  697–714, 898–912, 968–984) : `fragments` (tissus.js), rendue à l'interpréteur au premier fragment d'une partie,
  mettait en boîte la position copiée et le décimal lu par `celluleNourrie`.
- **Essais d'abord** (tests/structures-moteur.test.mjs), rendus déterministes par `--turbo-filter=-<fonction>` :
  `tracer` non compilée, vu en échec « 98 passes sur 261, 2 048 octets » (67542c4) ; `fragments` non compilée, vu en
  échec « 165 passes sur 596, 19 520 octets » (677a02c).
- **Correction à la racine** : 64c2ccc, la longueur au centre est calculée dans `sectionSegment` (marque entière
  `AU_CENTRE = -1`, plus de fonction rendant un décimal) ; aa029df, `fragments` copie la position par mots de 16 bits
  (vues `cSx16`, `cSy16` de travail.js) et lit la cellule nourrie notée par `etatSites` au tampon de la passe
  (`celNourrie`, `celNourrieSt`, remis à zéro avec `gMarque` au tour du tampon dans installation.js).
- **Mêmes structures** : sonde d'empreinte identique avant et après (graine 7 : 136 événements, 409465514 ; graine 3 :
  129, 3864690842).
- **Vérifié** : structures-moteur.test 6/6 ; délai imposé 15 ms : 0 partie sur 16 en défaut ; délais 5 à 35 ms : 0 ;
  série sous vraie charge (copie git-archive, commandes du § 10.1, npm test tournant à côté) : **64/64**, au-delà des
  30/30 de la décision 48.
- **Résidu** (au directeur) : à 40–50 ms de délai imposé seulement, des allocations reviennent parfois dans des
  fonctions froides (isthmes, 16 octets par passe via `X.biomasse` ; chemins changés, 32 à 128 octets). À 50 ms la base
  1b9b754 allouait aussi (§ 10.4). Non corrigé ici : jamais vu sans délai imposé ; docs/v2/structures.md § 13.5 le dit.

### 13.2 Défaut 2 : J2-15 (règle), la lampe

- **Reproduit** à l'identique, tic 4 200, avec − sans lampe : entretien −1,725, pertes +5,330, recyclé +7,995 (et
  extrait −3,537, construit +8,134). Le `facteurEntretien` multiplie la résorption des tissus dans tissu.js (fichier
  de 0a) : le surcoût part en Pertes et Recyclé, non en Entretien.
- **Non corrigé** : le cahier se contredit (§ 3.11 : facteurEntretien sur l'entretien des structures ; § 3.10.11 et
  J2-15 : surcoût lu dans la ligne Entretien) et tissu.js n'est pas à 0b (décision 26 h). J2-15 (règle) est donc coté
  **« en attente d'arbitrage »**, non « atteint ». Propositions : (a) J2-15 lit la différence Pertes + Recyclé ; ou
  (b) 0a cumule un `entretienLampe` affiché dans Entretien.

### 13.3 Défaut 3 : npm test

- `nice -n 19 node --test` en 8 tranches (chacune sous 3 minutes) : **1 008 essais, 987 réussis, 21 échecs**, aucun
  sauté ni à faire. Les 4 de la dette (décision 31) : coupe d'une vraie boucle, famine graines 1–5 et 1–20, trésor à
  deux nutriments. Les 17 autres, aucun dans un fichier de 0b : contact J2-01 a, b, c, d, f, souche touchée,
  instantané (0a) ; J2-04 a et b (scène contact de 0a) ; brèche J2-08 h ; marques 17 et 5, deux essais (E/L) ;
  adaptateur et pilote de peau-souches (P) ; fantôme de carte champ 30 dans apercus-cartes (E) ; rivale, deux essais
  (R : tic ≡ 2, duelMiroir sansTache). Les trois de plus qu'au § 12.6 viennent des lots R et E (fba6e57).
  Non corrigés ici : fichiers d'autres lots (§ 7.1, décision 26 h) ; J2-04 à rejouer quand la scène contact refera
  contact.
- `npm run verifier` : « vérification : 159 fichiers, syntaxe correcte ».

### 13.4 Défaut 4 : C5, l'accumulateur de J2-14 (b)

- Essai neuf (tests/observateur.test.mjs, 443dd5f) : sur le couloir d'une Poussée, chaque arête compte son |Qm| figé
  au départ (qmFige à 0,5 trois tics : 3 × 0,5 × paires ; à 0 : rien ne bouge ; rendu à −1 : + la somme attendue). Il
  passe sur le code et échoue sur la mutation C5 (« T1 : 372 contre 93 ») : c'était un trou d'essai, non de code.

### 13.5 Défaut 5 : replis moyeu et etalee

- La règle du moyeu (`masqueMoyeu`) est codée et essayée (structures.test, « replis : règle de moyeu ») ; son point
  d'appel `masqueDescente` est dans veines.js, fichier de 0a (décision 26 h) : au directeur (§ 12.5, point 6).
- `etalee` n'est pas codée : le cahier ne dit ni comment l'entrelacer avec les passes de plusieurs organismes qui
  partagent X, ni ce qu'elle voit des structures ; J2-43d tient sous charge, le repli n'est pas déclenché. Au
  directeur, proposition inchangée (§ 12.5, point 7).

### 13.6 Défaut 6 : essais commis après le code dans l'historique

- Reconnu ; l'historique n'est pas réécrit (jamais de réécriture ni de poussée). La preuve par mutation M-b a été
  reproduite par la contre-épreuve. Ce passage-ci commet chaque essai avant son code (67542c4, 677a02c avant 64c2ccc,
  aa029df).

### 13.7 Défaut 7 : coût de l'observateur

- Mesuré sous charge (10,4) : observateur.test 17,3 s, dont état déclaré 7,86 s, allocation 2,19 s, configuration et
  import 1,54 s, partie du laborantin 3,08 s, scalpel 1,43 s, Poussée 0,56 s, le reste sous 0,11 s. Aucun seuil touché.
  Au directeur : proposition de l'auteur, J2-14 compte les essais 1 à 13.

### 13.8 Commits de ce passage

67542c4, 677a02c (essais R2), 64c2ccc, aa029df (code R2), 443dd5f (essai C5), puis ce rapport avec
docs/v2/structures.md § 13.5.

## 14. Fusion de j2-structures dans j2, second passage (08/12, soir ; décisions 52 à 62)

Fusion de j2-structures (293afed) dans j2 (e1299c1), commit de fusion b05bef2, puis deux corrections de fusion
(d1832c3, 65208f3). Aucune règle ajoutée, aucun essai touché.

### 14.1 Conflits, résolus en gardant les deux côtés

- `src/logique/regles.js` : les imports de rendre.js (j2) et d'installerObservateur, facteurLampe, installerApercus
  (0b) ; `facteurEntretien: facteurTerritoireEtLampe` (0b) avec `fonteRendre` et `parametresCellule` (0a, décision 45)
  dans le même installerAppels, puis installerRendre et installerTraiter (0a).
- `src/logique/evolution/expression.js` : `fluxOuvert` (0a) et `installerMarques` (E) importés tous deux.
- `src/logique/evolution/marques.js` : le fait 9 lit `evolution.exploration`, le compte que corps.js déclare et que
  croissance.js écrit (0a, décision 45) ; le commentaire d'en-tête le nomme. Le nom `evolution.exploratrice` de l'essai
  du lot E reste au directeur (§ 14.4).
- `docs/v2/modele.md` : la ligne `tresors` de 0a (reste des Poussées) ; la ligne `sorti` réunit les deux textes.
- `tests/etat.test.mjs` : les exclusions des deux côtés, `champs.rendue` (0a) et `champs.lampe`, `champs.qmFige` (0b).

### 14.2 Deux défauts nés de la fusion, corrigés (chaque côté était juste seul)

1. **Compte de matière `sorti` déclaré deux fois** (corps.js côté 0a, observateur.js côté 0b) : l'invariant comptait
   deux fois la matière prélevée par le scalpel. Vu en échec après b05bef2 : J2-13 (scalpel fabriqué), J2-14 (c, d) et
   J2-14 (c) partie jouée, 4 échecs sur observateur.test + matiere-acte1.test + marques.test (dont le fait 9, § 14.4).
   Un relevé des comptes d'une scène contact donnait `comptes en double [ [ 'sorti', 2 ] ]`. Correction d1832c3 : le
   compte n'est déclaré que par installerCorps (corps.js) ; après, `comptes en double []` et 26 sur 26 sur
   observateur.test + matiere-acte1.test.
2. **Blocs de la Curiosité** : apercus.js (0b) pavait les blocs depuis x = 0, alors que blocDe (pointes.js) suit le
   pavage centré adopté par la décision 53 (c8c7827, côté 0a) ; l'essai des aperçus recalcule X par blocDe. Vu en échec
   après la fusion : « Curiosité 0 : 3.833954095840454 au lieu de 3.5039825430444314 ». Correction 65208f3 : blocsBloc
   prend la bande de chaque axe par blocAxe (exportée par pointes.js) et le nombre de bandes par nombreBlocsAxe ; aucun
   littéral ni fermeture ajouté. Après : apercus.test 7 sur 7, dont « calculerApercus n'alloue rien ».

### 14.3 npm test avant et après (nice -n 19, en tranches de fichiers, chacune sous 3 minutes, sous charge)

- Avant (j2 à e1299c1, 125 fichiers) : 1 071 essais, 1 053 réussis, **18 échecs**.
- Après (j2 à 65208f3, 129 fichiers) : 1 116 essais, 1 094 réussis, **22 échecs**.
- Les 18 échecs d'avant sont les mêmes après, nom pour nom ; aucun essai qui passait avant n'échoue après. Les 4 de
  plus sont des essais neufs apportés par la fusion (absents de e1299c1, `git grep` sur leur nom), écrits avant leur
  code par les lots R et E au second passage ; 3 d'entre eux échouaient déjà sur j2-structures seule.
- `npm run verifier` : « vérification : 162 fichiers, syntaxe correcte ».

Les 22 échecs, par lot et par cause :

- **Dette du J1 (décision 31), 4** : « émergence : la coupe d'une vraie boucle est contournée, celle d'un pont ne l'est
  pas, sur le même instantané (5 graines) » (a) ; « émergence : famine, … (graines 1 à 5) » (b) ; « émergence : famine,
  … (graines 1 à 20) » (c) ; « trésor : à deux nutriments, … base de non-régression prise à 05807ab (graines 1 à 3) » (d).
- **Lot 0a, essais à graine fixe que le pavage centré fait tomber (décision 53 : à rejouer un par un, ou
  réenregistrer), 7** : « arène : le journal enregistré de la graine 1 de J1-01 se rejoue à l'identique » et
  « restaurerPartie : un état de versionEtat 1 (J1, Éveil) se relit » (enregistrements à réenregistrer, empreinte
  37375535 contre 1552108506 à la minute 1) ; « cœur repu : partie de référence, graine 1, plafond 15 S » ; « J1-04a :
  600 s, 3 organismes, K = 3 » (« les trois corps vivent à 600 s (0,11,302) ») ; « tresor-croissance : Éveil avec la
  Poussée ouverte » (« poussées : 0 ») — ces trois attribués au pavage par contre-0a.md (verts à 0277494, rouges dès
  c8c7827) ; « émergence : une coupe de tronc est contournée s'il existe une boucle » (graine 2) ; « délié : scène de la
  contre-épreuve (référence, graine 2…) » (délié de 62 cellules pour 31) ; « émergence : l'exploration sans cible reste
  clairsemée » (graine 2, 300 s) — listés au même défaut 1 de contre-0a.md ; je n'en ai pas rejoué la bissection.
- **Lot 0a, contact (décisions 43 et 55), 2** : « J2-01 c » (0 cellule perdue en 10 pouls) ; « J2-01 d » (le tronc perd
  2 cellules).
- **Lot 0a, J2-06 (décision 54), 2** : les deux essais de rendre.test (part 0,74468 pour 0,760 ; 0,50172 pour 0,570) ;
  la décision 54 corrige le cahier (m = 2 ; 0,50 ± 0,01), les essais ne sont pas encore refondés.
- **Lot 0a, J2-43 b (décision 59), 1** : « aucune désoptimisation après le 1 000e tic sur les scènes contact et
  duelMiroir » (duelMiroir).
- **Lot 0a, décision 45, 1** : « décision 45 : largeur du front, bloc et inertie de la cellule … Éclaireuse »
  (« Éclaireuse : l'allèle change le tic » ; lot-0a.md l'explique).
- **Lot 0a, code dû aux essais neufs de R (décision 44), 2** : « rivale : une rivale seulement … toutes les rivales
  décident au même tic, ≡ 2 (mod 10) » (tics de décision 4, 14, 24, 34 : etapeRivales de regles.js décide encore
  l'organisme o au tic ≡ 2·o) ; « rivales : duelMiroir pose sansTache = 1 pour tous ses gisements » (scenes.js ne le pose
  pas). Rouges aussi sur j2-structures seule.
- **Lot 0a, code dû à l'essai neuf de E (décision 47), 1** : « fantôme de carte : la trame republiée pendant le calcul
  montre la progression au champ 30 » (« champ 30 : 0 au lieu de 0.0267 » : trame.js écrit Pi.progression, non
  progressionCarte). Rouge aussi sur j2-structures seule.
- **Fusion, nom du compte du fait 9, 1** : « marques : fait 9, une exploratrice seule atteint un gisement … ; 0 ne suffit
  pas » : l'essai de E pose `evolution.exploratrice`, le compte déclaré par 0a s'appelle `evolution.exploration`
  (corps.js, branchements.test l'exige sous ce nom). Vert sur j2-structures seule (le code de E y lisait
  `exploratrice`).

### 14.4 Au directeur

1. **Fait 9** : deux noms pour un même compte (`exploration`, déclaré et écrit par 0a, exigé par branchements.test ;
   `exploratrice`, posé par l'essai du lot E). Proposition : le nom déclaré `evolution.exploration` reste, et l'essai
   de marques.test est refondé sur ce nom (refonte de montage comme celles de la décision 52, aucun seuil changé) ;
   sinon, renommer le compte partout (corps.js, croissance.js, branchements.test).
2. Les 3 essais neufs de R et E (décisions 44 et 47) attendent leur code dans les fichiers de 0a (regles.js, scenes.js,
   trame.js) : à porter à la suite sur j2.

## 15. Décision 60 : R2 indépendant du compilateur (08/12, nuit)

Cahier : « La passe doit ne rien allouer quel que soit l'état du compilateur : tampons préalloués pour les isthmes et
les chemins changés, aucun littéral ni fermeture dans ces fonctions. Puis 30 sur 30 sous charge, deux fois. » Branche
j2, de e9f5f99 à 5c16122 ; chaque essai écrit, vu en échec et commis avant son code.

### 15.1 Cause commune

Un code non optimisé (interpréteur, code de base) met en boîte (16 octets) tout décimal qu'il lit ou calcule, et toute
lecture d'un élément de `Float64Array`, même entier. Une fonction appelée une fois par passe peut rester dans cet état
toute une partie quand les compilations en tâche de fond tardent (charge, délai imposé) ; une boucle qui n'a que son
code compilé en cours d'exécution refait son début sans code compilé à chaque appel. Remède : la fonction d'une fois par
passe ne lit que des entiers (drapeaux, mots de 16 bits, quotients exacts), le travail décimal va dans une fonction
appelée pour chaque élément, compilée dès la chauffe. Aucun littéral ni fermeture ajouté ; tampons préalloués dans le
travail (travail.js). Détail du moteur : structures.md § 12.

### 15.2 Essais et corrections (essai, puis code)

| fonction | essai (vu en échec avant le code) | correction |
|---|---|---|
| isthmes, cheminsChanges | 1aac63b : sans Turbofan ni Maglev, 264 passes sur 264 (4 224 octets) ; 68 sur 264 (6 112) | a79825e : drapeau `biomasseVive` ; signature et cache comparés par mots, dérive jugée par signerLiaison (`sigCache`, `sig16`, `sigCache16`, `derive`) |
| distancesSites, boucles, Empreinte | 3e07169 : 49 sur 264 (144 672) ; 80 sur 590 (10 496) ; 263 sur 263 (21 879 664) | b085ac7 : `paireSites` (distance rangée dans `dPaire`, recopiée par mots), `segmentMaille`, `qualifierCellule` |
| etatSites | bbc8235 : médiane 5 792 octets par passe | e1985c1 : `reservePositive` (bits du décimal, exacte comme v > 0) |
| couperTroncons | 6c12416 : médiane 5 072 | 32d25eb : quotients exacts, `garderMorceau` |
| suivre, reconnaitre | a2dfa13 : médiane 16 et 32 | 5c16122 : `entierEtat`, `vueEtat` (etat.js ; exacte de 0 à 2^30 − 1, repli décimal sinon, vérifiée contre la lecture directe sur 2 000 038 valeurs) |

Les essais neufs (tests/structures-moteur.test.mjs) jouent la partie de R2 sur 600 ou 1 000 passes avec
`--turbo-filter=-f --maglev-filter=-f` ou `%NeverOptimizeFunction(f)`, et exigent médiane 0 et aucune passe sans
événement qui alloue après la 300e. Après chaque correction : empreinte de structEtat, structPistes et des événements
égale (sceneJeu graines 3, 7, 8 : 187, 176, 214 événements, empreintes 3455355733, 3393604740, 2318888750) ;
`node tools/stabilite-structures.mjs --scene obstacle --graines 7,8,9` égal à l'octet (md5 05307f7f0ca18ae2a7fbad3e729cb74d).

La signature « médiane 16 octets » des séries sous charge venait de suivre : sous délai imposé de 100 ms, la passe tombe
de 32 octets à 0 entre la 218e et la 219e passe quand reconnaitre est compilée avec suivre fondue en elle ; dans la partie
qui alloue, suivre n'était ni compilée ni fondue et lisait `S[E_NPISTES]`.

### 15.3 Preuves demandées

- **Délai imposé** `--concurrent-recompilation-delay=50`, partie de R2 (sonde du scratchpad, 1 000 passes) : avant le
  travail, 4 signatures (isthmes 16 octets ; cheminsChanges 32 à 128 ; distancesSites 3 344 à 4 464 ; boucles 128 dès la
  passe 670 ; qualifierEmpreinte 288) ; à 5c16122, **10 parties sur 10 sans allocation** après la 300e passe.
- **30 essais sous charge, deux fois** (essai « une partie neuve », `npm test` entier en boucle dans une autre copie
  jetable en même temps ; charge = `/proc/loadavg` à 1 minute, sous charge) :
  - b085ac7 : 30 sur 30 (charge 1,02 à 6,52), puis 29 sur 30 (essai 22, charge 6,27, « médiane 16 octets ») ;
  - 32d25eb : 29 sur 30 (essai 14, charge 5,90, « médiane 16 octets » ; charge 5,48 à 10,73) ;
  - **5c16122 : 30 sur 30 (charge 5,62 à 7,93), puis 30 sur 30 (charge 4,60 à 8,07).**

### 15.4 Ce qui reste (au directeur)

1. **Délai imposé de 100 ms** (au-delà de la preuve demandée) : à 5c16122, une partie sur 16 sans trace, 3 sur 16 avec
   les marques de passe, 1 sur 16 avec `--trace-opt`, 0 sur 24 avec le relevé des états, garde 16 octets à chaque passe.
   Seules différences de `--trace-opt` entre la partie qui alloue et 6 propres : `segmentMaille` et `tasTirer` jamais
   compilées seules (peut-être fondues dans leur appelant) ; cause non établie.
2. **« Quel que soit l'état du compilateur » pris à la lettre** : `%NeverOptimizeFunction` sur chaque fonction exportée
   (600 passes, à 32d25eb) laisse allouer toutes celles qui ont une boucle sur les éléments, puisqu'il interdit aussi la
   compilation en cours d'exécution : par exemple balayer 39 840 octets par passe (médiane), sections 144 408, corps
   73 952, deltas 162 080, declins 74 928, rangerSelection 26 912, rangerTroncons 7 520, tarjan 1 248, tableau 448, ponts
   384, evenementsReseau 240, preparer 176, plexus 128, charnieres 96, troncs 32, fragments 16. Aucune fonction écrite en
   JavaScript ne peut sommer des décimaux sans code compilé et sans boîte. **Proposition** : lire la décision comme
   « aucune fonction d'une fois par passe ne dépend de sa propre compilation » (ce qui est fait pour celles que le délai
   et la charge ont montrées), avec pour preuve le délai de 50 ms et les deux séries de 30 ; et, si le directeur veut
   aller plus loin, porter le même remède à preparer, tableau, evenementsReseau et rangerTroncons (fonctions d'une fois
   par passe qui allouent sans leur code) dans un lot suivant.
3. **Mémoire** : `dPaire` (Float64Array de 512 × 512) ajoute 2 Mo par monde. Proposition : la garder (une fois par monde,
   préalloué) ; sinon la limiter aux paires de terminaux effectivement lues (`nt` × `nt`, avec un plafond).
4. **Boutisme** : `reservePositive` et `entierEtat` lisent les mots dans l'ordre de la machine, détecté au chargement du
   module (repli correct sur une machine gros-boutiste, non essayé : aucune n'est disponible ici). Proposition : rien à
   faire.

### 15.5 npm test, npm run verifier

`npm test` entier, nice -n 19, en 8 tranches de fichiers (chacune sous 3 minutes) :

- avant (e9f5f99) : 1 124 essais, 1 107 réussis, **17 échecs** ;
- après (5c16122) : 1 133 essais (les 9 essais neufs de la décision 60), 1 116 réussis, **17 échecs** ;
- les deux listes d'échecs sont identiques nom pour nom (`diff` vide) : aucun échec ajouté, et les 9 essais neufs
  passent. Les 17 : les 4 de la dette du J1 (coupe d'une vraie boucle ; famine graines 1 à 5 ; famine graines 1 à 20 ;
  trésor à deux nutriments) et J1-04a, J2-01 c, cœur repu, décision 45, délié, fantôme de carte (champ 30), marques
  fait 9, restaurerPartie versionEtat 1, rivale ≡ 2 (mod 10), rivales duelMiroir sansTache, tresor-croissance,
  exploration sans cible, coupe de tronc contournée s'il existe une boucle (§ 14.3).
- `npm run verifier` : « vérification : 165 fichiers, syntaxe correcte ».

## 16. Décision 73 : R2 « une partie neuve », 50 rejeux dans les conditions de la suite (09/12)

Cahier, § 0.13, décision 73 : R2 « une partie neuve » (défaut 4 de la contre-épreuve du lot corps, rouvert : 1 échec sur
30 sous charge, « médiane 16 octets par passe sans événement ») ; méthode de la décision 70 : 50 rejeux dans les
conditions de la suite ; s'il retombe, la fonction d'une fois par passe qui dépend encore de sa compilation est trouvée en
privant les fonctions une à une (`--turbo-filter=-F --maglev-filter=-F`) et réparée dans le code, essai d'abord ; le seuil
ne bouge pas. Puis la série R2 (30 sur 30 sous charge, deux fois). Branche j2 à 2b12828. Toutes les mesures sont **sous
charge** (machine de 4 cœurs partagée avec d'autres agents ; charge = `/proc/loadavg` sur une minute, relevée avant
chaque rejeu).

### 16.1 Conditions et commandes (publiées)

Trois copies extraites de 2b12828 (`git archive 2b12828 | tar -x -C <copie>`) : la copie des rejeux, bis et ter.
La charge tourne à part pendant tous les rejeux (pendant les 50 premiers, la même sans le relevé du verdict ; pendant
les deux séries, avec lui, qui note le verdict de R2 dans chacun de ses tours) :

```bash
# charge.sh <dossier> : npm test entier en boucle dans bis, et la tranche t.06 de la suite (les 19 fichiers de sol.test
# à tresor.test, dont structures-moteur, découpés comme au § « npm test » par `split -l 19` de la liste triée) en boucle
# dans ter, tous deux sous nice -n 19
R2='^(not )?ok [0-9]+ - une partie neuve'
setsid bash -c "cd $D/bis; while :; do L=\$(cut -d' ' -f1 /proc/loadavg); r=\$(nice -n 19 node --test --test-reporter=tap 'tests/**/*.test.mjs' 2>&1 | grep -E '$R2|médiane [0-9]+ octets' | head -2 | cut -c1-60 | tr '\n' ' '); echo \"npm test charge \$L : \$r\" >> $D/suite-bis.txt; done" &
setsid bash -c "cd $D/ter; while :; do L=\$(cut -d' ' -f1 /proc/loadavg); r=\$(nice -n 19 node --test --test-reporter=tap \$(cat $D/t.06) 2>&1 | grep -E '$R2|médiane [0-9]+ octets' | head -2 | cut -c1-60 | tr '\n' ' '); echo \"t.06 charge \$L : \$r\" >> $D/suite-ter.txt; done" &
```

Les rejeux (dans la copie des rejeux, par paquets de 6 pour que chaque commande reste sous 3 minutes) :

```bash
# rejeux.sh <copie> <journal> <de> <à> [motif]
cd $C
for k in $(seq $3 $4); do
  L=$(cut -d' ' -f1 /proc/loadavg)
  O=$(nice -n 19 node --test --test-reporter=tap --test-name-pattern="${5:-une partie neuve}" tests/structures-moteur.test.mjs 2>&1)
  R=$(echo "$O" | grep -E "^# (pass|fail)" | tr '\n' ' ')
  M=$(echo "$O" | grep -E "^\s+(error|expected|actual):" | head -3 | tr -s ' ' | tr '\n' ' ')
  echo "rejeu $k charge $L : $R $M" | tee -a $J
done
```

Ainsi chaque rejeu joue l'essai pendant que la tranche de la suite qui le contient tourne à côté (avec ses propres
processus d'allocation : structures-moteur, tic, perf-j2, alloc, desopt) et que la suite entière tourne aussi : trois
à sept processus de calcul pour quatre cœurs, comme dans la tranche où la contre-épreuve l'a vu tomber (charge 4,3 à
4,9), mais plus chargé.

### 16.2 Résultats

| Série | Rejeux | Échecs | Charge (1 min) |
|---|---|---|---|
| 50 rejeux (décision 73) | **50 sur 50** | 0 | 1,12 au premier (la charge montait), puis 3,86 à 11,23 |
| Série R2, première | **30 sur 30** | 0 | 6,68 à 11,69 |
| Série R2, seconde | **30 sur 30** | 0 | 6,83 à 9,25 |
| R2 dans les tours de la charge, pendant les séries : tranche t.06 entière (ter) | 4 sur 4 | 0 | 6,68 à 7,28 (au départ du tour) |
| R2 dans les tours de la charge : `npm test` entier (bis), seul tour fini | 1 sur 1 | 0 | 7,09 (au départ du tour) |

L'essai n'est pas retombé : 110 rejeux sur 110 dans les conditions décrites, et 5 sur 5 dans les tours de la suite et de la tranche
joués en même temps (l'essai y tourne exactement comme dans `npm test`). La recherche par privation de compilation et la réparation que la décision prévoit « s'il retombe » n'ont donc
pas été faites : aucun code n'est changé, aucun essai n'est ajouté, aucun seuil ne bouge.

Lecture honnête de ce résultat : au taux vu par la contre-épreuve (1 sur 30), 110 rejeux sans échec avaient environ
2,5 % de chances d'arriver ((29/30)^110 ≈ 0,024). Le résultat dit que le taux est bien plus bas dans ces conditions à
2b12828 ; il ne prouve pas que la cause est partie. Elle n'a jamais été trouvée (lot-corps.md, défaut 4) : la signature
« médiane 16 octets » est celle d'une fonction d'une fois par passe qui lit un décimal sans code compilé, une seule fois
par passe, dès le milieu de la partie.

### 16.3 npm test, npm run verifier

Avant (2b12828, copie extraite, nice -n 19, 8 tranches de 19 fichiers, chacune sous 3 minutes, charge 2,0 à 4,3) :
1 179 essais, 1 173 réussis, **6 échecs**, 0 sauté, 0 à faire. Ce sont les 6 de la dette nommée (décision 64 d) :
- « émergence : une coupe de tronc est contournée s'il existe une boucle (partie de référence, coupe à 420 s, 5 graines) » ;
- « émergence : la coupe d'une vraie boucle est contournée, celle d'un pont ne l'est pas, sur le même instantané (5 graines) » ;
- « émergence : l'exploration sans cible reste clairsemée, graine par graine comme le prototype (boîte ronde sans joueur,
  600 s ; pointes du délié dégelées, delieGele = 0) » ;
- « émergence : famine, à +180 s, le tiers lointain survit au plus comme le proche dans chaque graine, et 0,03 au moins
  sous lui en moyenne (graines 1 à 5) », et la même « (graines 1 à 20) » ;
- « trésor : à deux nutriments, le cœur prélève chacun pour lui-même ; à 600 s, le trésor atteint au moins la base de
  non-régression prise à 05807ab (graines 1 à 3) ».

Après (ed54d85, qui ne change que ce rapport ; mêmes tranches, nice -n 19, charge 1,9 à 4,9, sans la charge des
rejeux) : 1 179 essais, 1 173 réussis, **6 échecs**, 0 sauté, 0 à faire ; la liste est identique nom pour nom à celle
d'avant (`diff` vide) : aucun échec ajouté. R2 « une partie neuve » est vert dans les deux passes (« ok 14 » de la
tranche t.06).

`npm run verifier` : « vérification : 166 fichiers, syntaxe correcte ».

### 16.4 Au directeur

1. **R2 n'est pas retombé** (110 sur 110, et 5 sur 5 dans les tours de la suite). La décision 73 est tenue à la lettre
   (50 rejeux, puis 30 sur 30 deux fois). La cause du 1 sur 30 de la contre-épreuve n'est pas trouvée, puisque la
   recherche ne se déclenchait que sur une rechute. Proposition : laisser la contre-épreuve suivante rejouer la série ;
   si l'essai retombe un jour, appliquer la recherche par privation de compilation à ce moment-là, sur le commit fautif.
2. **Pour qu'une rechute rare se diagnostique du premier coup** : l'essai ne rend aujourd'hui que la médiane, sans dire
   quelles passes allouent. Proposition : ajouter au message d'échec la liste des passes non nulles (numéro et octets),
   comme les sondes de la décision 60 le faisaient. C'est un changement du message seulement, ni du seuil ni du
   montage. Il n'est pas fait ici, parce qu'il touche un essai que la décision 73 ne demande pas de toucher.
