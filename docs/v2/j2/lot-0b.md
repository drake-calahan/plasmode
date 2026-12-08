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
