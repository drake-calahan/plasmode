# Contre-épreuve du lot 0b « structures et observateur » (J2), second passage

**Libellé de l'agent : contre-epreuves** (P13, § 0.3 et décision 40 du § 0.8). Cet agent n'a codé aucun des lots 0a, 0b,
R ou E, ni aucune de leurs corrections.

- **Objet** : la branche j2-structures à `6c5c32b`, avec le rapport docs/v2/j2/lot-0b.md et son § 9 « Corrections après
  contre-épreuve ». La base j2 est à `1b9b754`.
- **Premier passage** : `1a6d774`, sur `06c842d`, verdict « renvoyé ». Ce document le remplace.
- **Copie propre** : `git worktree add --detach /tmp/contre-j2-0b 6c5c32b`.
- **Copie jetable** : une seconde copie sert à l'historique (chaque commit du lot), aux mutations et aux mesures de
  stabilité.
- Les deux copies sont retirées à la fin.
- **Méthode** : le § 7.1 du cahier. Chaque chiffre vient d'une commande lancée pour cette contre-épreuve.
- **Charge** : les temps et les essais d'allocation sont mesurés **sous charge**. La machine a 4 cœurs, partagés avec
  d'autres agents ; la charge donnée est la moyenne sur une minute.

## Verdict : **renvoyé**

Depuis le premier passage, quatre points ont été corrigés, et je les reproduis :

- la cause déterministe de R2 (`lier`) est corrigée, et un essai la garde ;
- `structAutres` est gardé par un essai d'état ;
- les normales obliques sont éprouvées ;
- les options des replis Cadran et Veines sont livrées.

Le lot reste renvoyé, pour deux raisons.

1. **Des critères portés ne sont pas livrés** (défaut 1, majeur). L'auteur le dit lui-même.
   - J2-14 et J2-15 (observateur). Pour cette tâche 4, la dépendance n'est pas levée : le palier 2 de 0a n'est pas
     fusionné dans j2, qui est encore à `1b9b754`.
   - J2-25, premier passage (aperçus).
   - J2-43d.
   - Les premiers passages publiés de J2-16, J2-17, J2-18 (a et b), J2-19 (a), J2-21 et J2-22.
   - Les options `moyeu` et `etalee` de la tâche 6.
2. **R2 n'est pas établi** (défaut 2, majeur).
   - Mes deux séries ne trouvent aucun échec : 0 sur 30 sous une charge de 4,3 à 10,1, puis 0 sur 30 sous une charge
     de 4,2 à 7,9.
   - L'auteur publie pourtant **3 échecs sur 30** avec la même commande, sur `5efb130`, dont le code est celui de
     `6c5c32b`. Il décrit en plus un reste d'allocation, sans cause trouvée, qu'il voit aussi à la base.
   - Le critère dit qu'un seul échec est un défaut. Mes 60 réussites ne réfutent pas trois échecs publiés et décrits.
     Dans le doute, le point n'est pas reproduit.

## Verdict par critère porté (§ 7.3)

| Critère | Verdict | Constat (commande) |
|---|---|---|
| J2-20 (a) : un Tronc tranché quitte la liste à la passe suivante | **tenu** | `nice -n 19 node --test --test-name-pattern="sursis\|…" tests/structures-suivi.test.mjs` : l'essai « sursis D5 — un tronc tranché sort de la liste visible à la passe suivante » passe. |
| J2-20 (b) : D5, Avancée visible à 10, latente à 11, finie à 26 ; Pont latent à 55, fini à 56 | **tenu** | Les cas dessinés n° 5 et 6 de la même commande passent. `git diff 1b9b754 6c5c32b -- src/logique/structures/parametres.js` n'ajoute que les six paramètres de la Veine en déclin : aucune durée de sursis ni de latence ne change. |
| J2-20 (c) : Veine en déclin (8 cellules, 3 passes, part < 2 %, imp < 0,5 ; refus à 7 cellules, 3 %, 0,6 ; `structureSous`) | **tenu** | Les deux essais J2-20 (c) passent. Ils échouaient à `87f6a06` et passent à `6b3d1ff`. Les mutations A4 et A5 sont tuées. |
| J2-20 (c) : « rendre l'accepte » | **non reproduit** (dépend de 0a) | `node --test tests/apres-0a/rendre-declin.essai.mjs` échoue comme annoncé (« retracte publié ([]) ») : `src/logique/rendre.js` est la souche neutre de 0a. L'essai est écrit, et son nom le tient hors de `npm test`. L'auteur cote ce point « en partie ». |
| J2-20 (c) : Anneau autour de 3 murs | **tenu** | L'essai Anneau passe. Il passait déjà avant le code (comportement du J1). |
| J2-19 (b), R8 : retours des Troncs par vie sous 0,2, D5 inchangé | **tenu** | `nice -n 19 node tools/stabilite-structures.mjs --scene jeu --graines 7,8,9` : Tronc 0,00 (2/28 = 0,07 en lecture stricte R3) ; Pont 0,14 ; Charnière 0,22. `--scene obstacle` : Tronc 0,00 (0/27) ; Pont 0,28 ; Charnière 0,41. Ce sont les chiffres du rapport. |
| R3 : retours en lecture stricte | **tenu** | L'essai R3 échoue à `77b0c2a` et passe à `e540083`. L'outil publie la ligne « R3, lecture stricte » (sortie ci-dessus). |
| R2 : zéro allocation de la passe, 30 fois de suite sous charge, aucun échec | **non reproduit** (défaut 2) | `r2.sh` dans la copie propre. Série 1 : **0 échec sur 30** (charge 4,3 à 10,1). Série 2 : **0 sur 30** (charge 4,2 à 7,9). L'auteur, avec la même commande sur le même code : **3 sur 30**, de 6 144 octets chacun, et un reste sans cause trouvée. |
| R2, part déterministe : `lier` | **tenu** | L'essai `R2 : la passe n'alloue rien … (lier)` (`--turbo-filter=-lier`) échoue à `664eb77`, son commit de test : « 126 passes sans événement sur 261 allouent encore après la 300e (46288 octets en tout) ». Il passe à `75b0c8a` et à la tête. |
| J2-04, part de 0b : passe de l'organisme 2 au tic ≡ 3, champ 32 rempli et trié, territoires en sortie de passe | **tenu**, réserve maintenue | Les trois essais « passes à plusieurs organismes » passent. Les mutations A1 (champ 32 non déclaré) et A2 (normale sans départage) sont tuées. Réserve : `calculerTerritoire` est encore la souche de 0a. La sortie de passe n'est vue que par l'ordre des étapes. |
| Options des replis Cadran et Veines (echangeTournant, veines) | **tenu**, avec deux défauts mineurs | Les trois essais `replis` échouent à `a160da7` et à `461b2fe`, et passent à `2b9fc13`. Les mutations M7 (signe) et M8 (ordre) sont tuées. Défauts mineurs : M10 survit (défaut 3), et l'assertion « D max ≤ 1 200 » est vide (défaut 4). |
| Replis `moyeu` et `etalee` (tâche 6) | **non livré** (défaut 1) | `grep -rn "moyeu\|etalee" src/logique/structures/` ne rend rien. Le `moyeu` demande un point d'appel que le § 3.11 n'a pas, et l'auteur le demande au directeur. `etalee` n'est pas fait, faute de temps. |
| J2-14, J2-15 (règle) : observateur | **non livré** (défaut 1) | `src/logique/observateur.js` est la souche de 11 lignes, et `tests/observateur.test.mjs` n'existe pas. La dépendance n'est pas levée : j2 est encore à `1b9b754`. Les tâches 2 à 4 de 0a sont sur j2-corps (`git log 1b9b754..j2-corps`), mais ne sont pas fusionnées. |
| J2-25, premier passage (aperçus) | **non livré** (défaut 1) | `src/logique/apercus.js` est la souche de 6 lignes, et `tests/apercus.test.mjs` n'existe pas. |
| J2-43d (coût de la passe) | **non livré** (défaut 1) | Seul le coût de `lignesAutres` est publié (lot-0b.md, § 9.7), et je ne l'ai pas remesuré. Le lot ne relance pas `tools/cout-structures.mjs`. |
| J2-16, J2-17, J2-18 (a, b), J2-19 (a), J2-21, J2-22 : premiers passages publiés | **non livré** (défaut 1) | Rien n'est publié, et `tools/murray.mjs` n'existe pas. Le § 7.1 demande de relancer ces passages et de vérifier qu'ils sont publiés, sans les juger. Il n'y a rien à relancer. |

## Tests avant le code (historique)

Chaque test a été relancé à son commit de tests, puis à son commit de code. Pour les tâches 1 à 3, la commande est :
`nice -n 19 node --test --test-name-pattern='R8|R3|J2-20 \(c\)|Anneau|plusieurs organismes' tests/structures-suivi.test.mjs`.

| Commit de tests | Résultat | Commit de code | Résultat |
|---|---|---|---|
| `77b0c2a` (R8, R3) | 0 réussi, 2 échecs | `e540083` | 2 réussis, 0 échec |
| `87f6a06` (J2-20 c, Anneau) | 3 réussis, 2 échecs (l'Anneau passe déjà) | `6b3d1ff` | 5 réussis, 0 échec |
| `90f6bbf` (plusieurs organismes) | 5 réussis, 1 échec | `163f59c` | 6 réussis, 0 échec |
| `664eb77` (R2, `lier`) | échec (126 passes sur 261, 46 288 octets) | `75b0c8a` | réussi |
| `a160da7`, puis `461b2fe` (replis) | 0 réussi, 3 échecs aux deux commits | `2b9fc13` | 3 réussis, 0 échec |
| `48a81fe` (champ 32 restauré ou copié ; normales) | 2 réussis | aucun | Ce sont des essais de garde sur du code existant, prouvés par mutation (A1, A2). |
| `ab12eb9` (rendre, en attente) | échec | (0a) | La règle est à 0a. |

L'ordre est tenu pour chaque essai de ce passage. Deux remarques :

- **Les réserves du premier passage restent.** Des tests ont été modifiés dans les commits de code `e540083` et
  `6b3d1ff`, et l'historique n'est pas réécrit. L'auteur a fait la preuve a posteriori par deux mutations (Sx[kp] et le
  préfixe). Je les ai refaites (A4, A5) : elles mordent.
- **Une assertion retirée avant le code.** `461b2fe` retire l'assertion « sans l'option, une veine passe 1 200 ».
  - Ce retrait est légitime : la partie de référence plafonne à 806, donc l'assertion ne pouvait pas passer. Le message
    du commit et le rapport le disent, et aucun seuil n'est recalé.
  - L'essai y perd sa seule preuve d'effet dans une partie (défaut 4).

## Preuves par mutation

Les mutations sont faites dans la copie jetable, à `6c5c32b`. Un script applique chaque mutation seule, puis l'annule
(`git checkout -- .`). Les essais lancés sont ceux de la colonne « Essais ».

| # | Mutation | Origine | Essais | Résultat |
|---|---|---|---|---|
| A1 | M6b : `structAutres` non déclaré dans `installation.js`, créé à la volée dans `lignesAutres` | premier passage | structures-suivi | **Tuée** : « le champ 32 d'un monde restauré ou copié … » échoue. |
| A2 | Normale sans départage pour ny = 0 (`if (ny < 0)` dans `autres.js`) | auteur | structures-suivi | **Tuée** : « normale du champ 32 sur un squelette vertical … » échoue. |
| A3 | M3, sur un test refondé : R8 retiré (`seuil = partBas` dans `suivi.js`) | premier passage, auteur | jumelle | **Tuée** : « restaurerPartie … versionEtat 1 » attend 270398188 et obtient 4252065937. |
| A4 | Premier tic de `structJ2` sans le + 1 (`Sx[kp] = T`) | auteur | structures-suivi | **Tuée** : la détection J2-20 (c) échoue. |
| A5 | Préfixe `'VD'` changé en `'VX'` | auteur | structures-suivi | **Tuée** : la détection J2-20 (c) échoue. |
| — | `lier` tel qu'avant `75b0c8a` (copie en décimaux) | auteur | structures-moteur | **Tuée** : c'est l'essai de `664eb77` lancé sur le code d'avant (voir l'historique). |
| M7 | **Signe** : `rang--` devient `rang++` dans l'échange tournant (`replis.js`) | contre-épreuve | structures (`replis`) | **Tuée** : « échange tournant … » échoue (rend 2435 au lieu du pôle attendu). |
| M8 | **Ordre** : au choix du pôle, gisements parcourus par numéro décroissant (`replis.js`) | contre-épreuve | structures (`replis`) | **Tuée** : « échange tournant … » échoue (rend 2455). |
| M11 | **Oubli d'état déclaré** : `structJ2` non déclaré, créé à la volée dans `suivre` (`??=`), lu avec un défaut dans `premierTic` | contre-épreuve | structures-suivi, jumelle, etat, determinisme, sauvegarde | **Tuée, de biais** : seul l'essai d'`etat.test` « scène de tous les champs … » échoue (87 réussis, 1 échec), parce que son exclusion nomme le champ. Aucun essai d'instantané ne la voit. Le premier passage avait fait le même constat (M6a). |
| M9 | Cache de `vuePistes` jamais refait (`sources[id] === null`) | contre-épreuve | structures-suivi, jumelle, etat, determinisme | Survit (60 réussis sur 60), mais la mutation est **équivalente**. `restaurer` et `copierMondeDans` copient dans les tableaux en place (`org[c.nom].set(…)`, monde.js l. 585 et 699), et le tableau des pistes ne change jamais d'identité. Ce n'est pas un défaut. |
| M10 | Arête de l'échange tournant toujours prise à `i` (`4 * i + (d >> 1)`), au lieu de la règle d'`arete` de monde.js | contre-épreuve | structures (`replis`) | **Survit** (3 réussis sur 3). Le monde de l'essai est une veine droite : dans les deux sens, l'arête de la cellule voisine existe. Voir le défaut 3. |

Les trois mutations demandées (un signe, un ordre, un oubli d'état déclaré) font chacune échouer un test ; la troisième
n'est tuée que de biais. Les preuves des tests refondés sont refaites (A3). Le rapport du lot les cite maintenant, avec
l'ancienne et la nouvelle valeur (§ 9.6).

## Lecture du diff, ligne à ligne (`git diff 06c842d 6c5c32b -- src tests`)

- **`suivi.js`, `lier`** :
  - la copie par mots de 16 bits recopie les octets des décimaux sans aucun calcul, donc le résultat est identique au
    bit près ;
  - les vues sont rangées par `X.id & 7`, et `ORGANISMES_MAX` vaut 4 : il n'y a pas de collision ;
  - la vue ne se refait que si le tableau change, ce qui n'arrive pas (M9) ;
  - les deux tableaux `vuesPistes` sont alloués dans `Travail`, au chargement ;
  - la vue de chaque organisme naît à sa première passe : c'est une allocation unique, dans un tic, par organisme et par
    monde.
- **`replis.js`** :
  - **déterminisme** : l'ordre est fixe (numéro de gisement croissant), sans aucun hasard ;
  - **état caché** : `marque`, `vus` et `pile` sont des tampons de travail de la fermeture. Le résultat ne dépend que de
    `vus[q] === marque` dans le même appel, donc ni un instantané ni une copie ne changent ce qui est rendu ;
  - **allocation** : `vus` et `pile` (2 × N entiers) sont créés au premier battement impair. Cela arrive une seule fois
    par monde, mais dans un tic, alors que le § 8 veut ces tampons « alloués au chargement du lieu » (défaut 5) ;
  - **la fermeture** naît dans `appelsReplis`, au chargement, et non à chaque tic ;
  - **`bornesVeinesRepli`** écrit 1 200 et 3 dans la sortie déjà remplie, comme le veut le point d'appel de veines.js ;
  - **les fichiers de 0a** : ni pouls.js ni veines.js ne sont touchés (décision 26 h).
- **`travail.js`** : `cA16` est une vue sur `cA`, créée au chargement.
- **Tests** :
  - aucun test n'est retiré, et aucune assertion d'un essai existant n'est relâchée ;
  - l'essai R2 d'origine n'a pas changé : `processus` prend seulement un paramètre de drapeaux, vide par défaut ;
  - l'essai en attente de rendre porte l'extension `.essai.mjs` : il est hors du motif de `npm test`, ni sauté ni marqué
    à faire. L'auteur le dit et le propose au directeur, mais c'est à celui-ci d'arrêter ce choix.
- **Seuils** : aucun seuil n'est recalé. Trois écarts restent déclarés et soumis au directeur : les seuils de maintien
  de la Veine en déclin (6, 0,08, 0,8), l'exclusion des rayons de gisement et le rang 7 de la Sélection.

## `npm test` et `npm run verifier`

- `nice -n 19 npm test` à `6c5c32b`, dans la copie propre, en 219 s sous charge :
  - **742 essais, 738 réussis, 4 échecs**, 0 sauté, 0 à faire ;
  - les échecs sont exactement les quatre de la dette (décision 31) : n° 136, coupe d'une vraie boucle (5 graines) ;
    n° 195 et 196, famine (graines 1 à 5, et 1 à 20) ; n° 711, trésor à deux nutriments (base 05807ab) ;
  - l'essai R2 « une partie neuve » est passé dans ce tour.
- `nice -n 19 npm run verifier` : code 0, « 145 fichiers, syntaxe correcte ».

## R2 en détail

Commande : `r2.sh <copie> 30`.

- Le script lance deux processus parasites sous nice (`node -e "for(;;)…"`).
- Puis il lance 30 fois `nice -n 19 node --test --test-name-pattern="une partie neuve" tests/structures-moteur.test.mjs`.

Toutes les mesures sont faites **sous charge**.

| Série | Version | Échecs | Charge (1 min) |
|---|---|---|---|
| contre-épreuve, série 1 | `6c5c32b` | **0 sur 30** | 4,3 à 10,1 |
| contre-épreuve, série 2 | `6c5c32b` | **0 sur 30** | 4,2 à 7,9 |
| auteur (lot-0b.md, § 9.8) | `5efb130` (même code) | **3 sur 30**, 6 144 octets chacun | 3,0 à 4,8 |
| auteur (§ 9.1), `r2liste.sh` | tête / `1b9b754` | 1 partie sur 40 / 1 sur 40 | 3,3 à 4,9 / 2,8 à 12,6 |
| premier passage de la contre-épreuve | `1b9b754` | 0 sur 30 | 3,2 à 7,5 |

Lecture :

- La régression née du lot a disparu : 176 octets par passe dès la passe 448, et 11 échecs sur 30. Sa cause est
  démontrée par un essai déterministe, ce qui est la bonne forme de preuve.
- Il reste un phénomène rare, que je ne reproduis pas en 60 essais. L'auteur le voit à la tête comme à la base : 16 à
  32 octets par passe, 6 144 octets par partie qui échoue.
- Le critère du § 7.3 ne distingue pas un reste antérieur d'un reste nouveau. Seul le directeur peut l'accepter comme
  dette, comme l'auteur le lui propose.

## Défauts

1. **Majeur. Critères portés non livrés.**
   - Tâche 4 (J2-14, J2-15) : elle attend le palier 2 de 0a, qui n'est pas fusionné dans j2.
   - Tâche 5 (premier passage de J2-25) : non faite, faute de temps.
   - Tâche 7 (J2-43d ; premiers passages publiés de J2-16, J2-17, J2-18 a et b, J2-19 a, J2-21, J2-22) : non faite,
     faute de temps.
   - Tâche 6 : les options `moyeu` et `etalee` ne sont pas codées. Pour `moyeu`, le point d'appel manque, et l'auteur
     le demande au directeur.
   - Reproduction :
     - `wc -l src/logique/observateur.js src/logique/apercus.js` rend 11 et 6 lignes : ce sont les souches ;
     - `ls tests/observateur.test.mjs tests/apercus.test.mjs tools/murray.mjs` : les trois fichiers n'existent pas ;
     - `grep -rn "moyeu\|etalee" src/logique/structures/` ne rend rien.
   - Attendu : les tâches 4 à 7 du § 7.3.
2. **Majeur. R2 n'est pas établi à 30 sur 30.**
   - Reproduction : `r2.sh` à `6c5c32b`. L'auteur obtient 3 échecs sur 30, de 6 144 octets chacun. La contre-épreuve
     obtient 0 sur 30, deux fois.
   - Attendu : 30 réussites de suite sous charge, ou un arbitrage écrit du directeur qui accepte le reste antérieur comme
     dette.
3. **Mineur. La connexité de l'échange tournant n'est éprouvée que sur une veine droite.**
   - Reproduction : avec la mutation M10 (`const e = 4 * i + (d >> 1);` dans `replis.js`), les trois essais `replis`
     passent.
   - Attendu : un cas que M10 fait échouer, par exemple un cœur au bout d'une veine, ou une veine coudée.
4. **Mineur. L'effet de l'option `veines` dans une partie n'est pas éprouvé.**
   - L'assertion « D max ≤ 1 200 » est vraie sans l'option : la partie de référence plafonne à 806 (rapport, § 9.2).
   - Ce que l'essai vérifie : la fonction rend 1 200 et 3 ; l'étape appelle le point avec 3 600 et 9 ; le monde change
     quand l'option est allumée.
   - Ce que l'essai ne vérifie pas : que l'étape borne D à 1 200. Cette part est dans veines.js (0a).
   - Attendu : un cas dessiné où une veine passe 1 200 sans l'option et reste dessous avec elle.
5. **Mineur. Les tampons de l'échange tournant sont alloués dans un tic.**
   - `vus` et `pile` naissent au premier battement impair (`replis.js`), alors que le § 8 veut les tampons alloués au
     chargement du lieu.
   - Attendu : les allouer dans `appelsReplis`, ou à l'installation, à la taille de la maille.
6. **Mineur, réserve reconduite. La sortie de passe des territoires n'est pas vérifiée sur un territoire calculé.**
   - Elle n'est vue que par l'ordre des étapes, parce que `calculerTerritoire` est une souche de 0a.
   - Attendu : la reprendre après la fusion du territoire de 0a, qui est sur j2-corps (`1a89888`).

## Au directeur (constats et propositions de la contre-épreuve)

- **R2.** L'auteur propose d'accepter le reste rare comme dette mesurée du J1, et c'est au directeur de trancher.
  Proposition : ne l'accepter qu'au vu de deux séries de 30, l'une à la base `1b9b754` et l'autre à la tête, faites dans
  la même fenêtre et sous la même charge. Elles diront si la tête fait pire que la base.
- **Essai en attente `tests/apres-0a/rendre-declin.essai.mjs`.** Aucune règle écrite ne permet de garder un essai hors
  de la suite. Proposition : arrêter par écrit son renommage en `.test.mjs` à la fusion du rendre de 0a.
- **`moyeu`.** Il lui faut un point d'appel. La proposition `facteurDescente` de l'auteur va avec le § 3.11, mais elle
  touche veines.js (0a) : c'est au directeur de l'arrêter.
- **Second passage de 0b.** Proposition : le faire pour les tâches 4 (après le palier 2 de 0a), 5 et 7 et pour
  `etalee`, puis une nouvelle contre-épreuve.
