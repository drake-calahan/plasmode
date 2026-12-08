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
  (structureSous la rend ; rendre l'accepte) ;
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
| J2-20 (c) Veine en déclin | passe (8 cellules, 3 passes, < 2 %, imp < 0,5 ; non à 7, 3 %, 0,6) | cas dessinés | idem | oui |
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
