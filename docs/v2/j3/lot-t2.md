# Tâche T2 du J3 : La lampe S8S, le reste de la décision 64

Tâche T2 (cahier du J3, § 0.9) : décision 63 (La lampe, variante S8S, portée de essais/lampe-3, patch-lampe3.py) et
décision 64 (c), (d), (e), (f) (portée de essais/acte1-b, patch-acte1b.py, RENDRE=1). Une tâche, sur `j3`, partie de
aa17550 (contre-épreuve de T1). Toutes les mesures de temps de ce rapport sont prises **sous charge** (machine de 4
cœurs partagés, calculs sous `nice -n 19`, au plus deux processus lourds à la fois) ; aucune n'est un verdict. Les
mesures de jeu viennent du run d'essais 48811256206 (GitHub Actions), lues par `gh api` et `tools/releve-ci.mjs`.

## 1. Commits

| Commit | Genre | Contenu |
|---|---|---|
| 4997924 | essais seuls | tests/lampe-s8s.test.mjs (neuf, 11 essais : 63 a à e, l'expert et toucher, R1) ; refontes dans arene-j2 (J2-40, J2-41, ablations, J2-38 du relevé T2), donnees-lieux, hud-j2, verif-lampe, verif-j3 |
| ae5000e | essais seuls | trois fautes de scène de lampe-s8s corrigées sans affaiblir d'assertion (§ 5, écart 1) ; deux refontes de plus (verif-lampe « partie jouée » à la place du J2, texte du bandeau) |
| ffd8625 | code et journaux refigés | src/ (sol, regles, monde, charger, regle, objectifs, politique-lampe, acte1.js, cinq JSON de lieux), tools/ (verif-lampe, arene-j2, verif-j3), six journaux refigés |
| e0f37f7 | essai seul (refonte) | verif-j3 : l'essai « livrés par le J2 (décision 93) » reçoit un registre vide (le registre réel existe désormais) |
| 5e5c581 | relevé | run 48811256206 relevé (docs/v2/j3/batteries/t2-2026-12-11/), registre docs/v2/j3/livraisons-acte1.json |
| bd168db | essai seul (refonte) | expert.test.mjs : l'essai de la décision 91 (b) refondu par R1 (§ 5, écart 3) |
| a6273ab | essai seul (refonte) | regle-lieu.test.mjs : « un flocon tenu par un corps sans cœur non provisoire ne compte pas » refondu par la succession (§ 5, écart 4) |
| 8eb2ab0 | code | regle.js : `monde.succession` lu en tête de etapeObjectifs (J2-43 b, § 5, écart 5) |
| (ce commit) | rapport | lot-t2.md, taches.md, budget.md |

Branche d'essais : `essais/t2-2026-12-11`, commit 93ab6ff (essais/outils/ : patch-t2.py, arene-t2.sh, lampe-t2.sh,
reduire-t2.cjs, eveil-t2.mjs, campagnes-t2.sh sur ffd8625), run 48811256206, jamais fusionnée.

### Essais vus en échec avant leur code

Les essais de ae5000e rejoués sur le code d'avant T2 (arbre jetable à aa17550, `git checkout ae5000e -- tests/`),
`nice -n 19 node --test tests/lampe-s8s.test.mjs tests/donnees-lieux.test.mjs tests/hud-j2.test.mjs
tests/verif-lampe.test.mjs tests/verif-j3.test.mjs` :

```
# tests 81
# pass 53
# fail 28
```

Échouent : les 11 de lampe-s8s ; donnees-lieux 5 et 11 (F6 en (46, 64), toucher, succession) ; hud-j2 30 (objectif
abrégé) ; verif-j3 45 à 47 (registre des relivraisons) ; verif-lampe 61, 66 à 73, 77 et 81 (place de base, F6 tenu
pendant la lampe, leviers sur la base neuve, partie jouée). L'essai refondu de bd168db échoue sur ae5000e (code
d'avant R1) : `graine 4, B1 : ΔA = 0 (pénalité R1)`, et passe sur ffd8625.

## 2. Fait

### 2.1 Décision 63 (b) : révélation par les exploratrices

`revelerParExploratrices` (src/logique/sol.js), appelé par `etapeLieu` (src/logique/regles.js) entre `effetsDates` et
`finirMercis` : un gisement `sansTache` se révèle au joueur (organisme 1 seulement) quand une de ses exploratrices
élues (gExploratrice > 0) est à `RAYON_EXPLORATRICE = 16` cellules au plus de son centre (distance euclidienne), dans
tous les lieux. Les cellules nées ne le révèlent plus (exclusion `st[g] !== 1` dans revelerDial et revelerDijkstra).
Essais : lampe-s8s 32, 33 (patch EXPL de patch-lampe3.py ; J2-26 mesuré à 16 et 20, § 4.5).

### 2.2 Décision 63 (a) et (c) : F6 en (46, 64), objectif avec toucher

- lampe.json : F6 en (46, 64) ; objectif `{ type: 'tenir', gisement: 3, apres: 4320, toucher: 6 }`.
- charger.js : `toucher` doit être le numéro entier d'un gisement du lieu, autre que celui de l'objectif (vérifié avant
  le contrôle d'entier générique, pour que le message nomme toucher).
- objectifs.js : `preparerObjectif` pose `etatObjectif.touche = 0` ; `evaluerObjectif` le passe à 1 dès que
  `lieuCompte[toucher + 1] > 0` (une cellule du joueur reliée à un cœur non provisoire) ; gagné seulement tenu, touché
  et après 4 320 ; tenu mais pas touché : progrès 999. Le fait « touché » est dans l'état de l'objectif (instantané,
  empreinte : essai lampe-s8s 37).
- Place « comme au J2 » : `placeValide([46, 64])` manque segment, F1, F2, F3 et F4 (segment 11, F1 26,4, F2 28,8,
  F3 20,4, F4 28,4, F5 57,6) ; F6 est dans la boîte, hors des murs, atteignable, seul sur ses cellules (essai 35). Comme
  la décision 63 (a) le fixe, la place de base est acceptée sans placeValide (`donneesEssai` de verif-lampe) ;
  `PLACE_J2 = [10, 43]` et les places de l'ouest restent contrôlées par placeValide.
- Texte de l'objectif (règles du J2, § 5.1 : 40 caractères, 2 lignes de 20 au plus) : « Caché touché, riche tenu après
  la lampe » (39 caractères).

### 2.3 Décision 63 (e) : succession

Option de monde `succession` (booléen, défaut false), lue des données du lieu ; les quatre lieux de l'acte I portent
`"succession": true`. Dans regle.js, avant la défaite plusDeCoeur : sans cœur non provisoire, le premier cœur provisoire
devient cœur (provisoire 0) et l'événement `coeurSuccede` est publié (essai 38).

### 2.4 Décision 63 (d) : le Scripté et le garde-manger ; l'expert apprend toucher

- politique-lampe.js, étape « 1 ter » (portage du patch SF6) : de la première annonce de la lampe à l'extinction (et
  après tant que le garde-manger n'est pas fait), avec la parade seulement, le premier gisement révélé non tenu à 20
  cellules au plus du point d'attente, hors du disque de la lampe, reçoit une épingle ; sans jeton libre, l'épingle la
  plus ancienne qui n'est pas au point d'attente est rappelée (essais 39, 40).
- objectifs.js, `estimerTenir` : avant le toucher, 0,5 × l'avancement vers le gisement tenu + 0,5 × l'avancement vers
  F6 (s'il est révélé à o, sinon 0), avec le d0 de tenir (essai 41).

### 2.5 Décision 64 (c) : R1

`estimerRelie` retire `0,25 × (1 − d_avec / d_sans)` (d_sans borné à LOIN) à un rendre dont la branche aval porte les
cellules les plus proches du gisement (d_avec < d_sans) ; port ligne à ligne du patch RENDRE=1 (essai lampe-s8s 42).

### 2.6 Décision 64 (d), (e), (f) : critères refondés

Chaque refonte cite sa forme ancienne dans le commentaire de l'essai :

- **J2-40 (64 d)**, méthode de J3-80 : l'instant de chaque événement est recalé sur la médiane du Scripté aux graines 1
  à 10 et jugé à 30 % près sur chaque graine de 11 à 15 (il faut les 5) ; présent dans moins de 8 des graines 1 à 10 :
  hors mesure. *Forme ancienne : « à 30 % près de l'instant écrit de la chronique, sur chaque graine de 1 à 5 ».*
  Sur les relevés fixés de la nuit 1 : Détour 5 sur 9, Premier contact 1 sur 8, La lampe 5 sur 5.
- **J2-41 (64 e)** : la ligne Curiosité 0 devient « forcée à 0, F6 jamais révélé (18/20) ». *Forme ancienne : « forcée
  à 0, lampe annoncée à la fin de la ronde 1, au plus 2/20 ».* La ligne du pont est retirée. *Forme ancienne : « contact
  Trancher : pont d'Azur dans la brèche, D ≥ 0,5·Dmax à 4:00, 16/20 ».* Lecture des relevés fixés : 7 passent,
  4 échouent, 3 sans seuil. *Avant : 12 lignes jugées, [7, 5, 3].*
- **Morsure (64 f)** : sort des ablations de l'acte I (J2-33). *Forme ancienne : « les 7 ablations », clés appel, cran,
  poussee, coupe, morsure, traiter, curiosite ; criteres.morsure ['J2-33', 'J2-41'].* Désormais 6 ablations, et
  notions.json porte criteres.morsure ['J2-41'].

### 2.7 Relivraison des lieux de l'acte I (décision 62 d)

Les quatre lieux changent : succession dans les quatre, F6 et l'objectif à La lampe. Le registre
docs/v2/j3/livraisons-acte1.json inscrit chaque lieu avec la décision, le commit ffd8625, le run 48811256206, son relevé
J2-38 (10 sur 10) et son seuil. tools/verif-j3.mjs lit ce registre (`manquesActeI`). Un lieu changé depuis b63cc08 sans
relivraison au commit de tête est refusé. Vérification :

```
$ echo '{"lot":"t2","cases":[… J2-38, scripte, graines [1,10], eveil, detour, contact, lampe …]}' | node tools/verif-j3.mjs --batteries -
{"lot":"t2","poussee":1,"cases":4,"lieux":["eveil","detour","contact","lampe"],"ok":true,"refus":[]}
```

### 2.8 Journaux refigés

Refigés par `tools/journaux-j2.mjs` dans ffd8625 :
- **La lampe** : g1 4 520 → 4 550, g2 4 820 → 5 020, g3 4 500 → 4 690.
- **Campagnes** : g1 4 680 → 5 310, g2 4 490 → 5 220, g3 perdu → gagné 6 840. Ce dernier chiffre est celui de la
  campagne 3 de S8S.
- Dans les journaux de campagne, les blocs Éveil, Détour et Premier contact gardent des empreintes égales (la
  succession ne s'y déclenche pas).
- Ces essais passent : journaux-j2 6/6, moteurs-j2 11/11, sauvegarde-j2 11/11, scripte-ecran-j2 8/8, page-j2 14/14,
  carnet-acte1 10/10, outils-diagnostic 4/4.

## 3. Non fait

- **J2-40 et J2-41 sous leur forme neuve, sur des lignes CI neuves.** Il faudrait les graines 11 à 15 du Scripté et
  les variantes à 20 graines de J2-41 dans les quatre lieux, hors du lot demandé. Les deux formes ne sont éprouvées que
  sur les lignes fixées et sur les relevés de la nuit 1 (§ 2.6).
- **La ligne « F6 jamais révélé » de J2-41.** Elle est mesurée par la variante force0 du run (100 sur 100, § 4.2), pas
  par une ligne J2-41 de l'arène.
- **Mutations.** Aucune n'a été jouée par la tâche : c'est le rôle de la contre-épreuve. Celles que chaque essai doit
  prendre sont nommées dans son commentaire.

## 4. Mesures, run par run

Un seul run d'essais : **48811256206**, branche `essais/t2-2026-12-11` (93ab6ff), 21 tâches (plan et 20 essais), toutes
en succès. Relevé par `node tools/releve-ci.mjs --run 48811256206 --sortie docs/v2/j3/batteries/t2-2026-12-11`. Les
tranches de J2-38 sont regroupées par lieu dans `J2-38-<lieu>-scripte-1-10.jsonl`. Les recomptes ci-dessous sont faits
par un script local sur ces fichiers.

### 4.1 J2-38, graines 1 à 10, quatre lieux (tâches j238-*)

| Lieu | Tenues | ticGagne |
|---|---|---|
| Éveil | 10/10 | 1450 1530 1380 1790 1790 1590 1550 1530 1530 1490 |
| Le détour | 10/10 | 6290 × 10 |
| Premier contact | 10/10 | 4020 3240 2940 3060 3420 3120 3240 2940 4620 2940 |
| La lampe | 10/10 | 4550 5020 4690 4770 4590 4910 4410 4560 4810 4450 |

Contrôle local au même code (sous charge) : 40/40, mêmes tics à La lampe. L'essai d'arene-j2 qui compare le relevé T2
passe.

### 4.2 La lampe, 100 graines (lampe-complet, sansParade, ruee, force0, prive)

Une variante est « en retard » quand elle n'est pas gagnée ou qu'elle gagne au moins 10 % plus tard que le Scripté
complet.

| Mesure | Valeur | Repère S8S (conception) |
|---|---|---|
| Scripté complet : gagnées avant 6 000 | 92/100 (1 à 10 : 10/10) ; 99 victoires, médiane 4 710 ; graine 41 perdue (finDatee) | même |
| Ruée : en retard | **82/100** (1 à 20 : 17/20) ; 66 victoires (issues : objectif 66, finDatee 34) | ≥ 80 : pas de STOP |
| (a) Curiosité 0 (force0) : en retard | 100/100, 100 perdues ; F6 jamais révélé 100/100 | même |
| (b) F6 tenu pendant la lampe (complet) | 94/100 (1 à 20 : 20/20) ; zéro aux graines 28, 38, 41, 59, 67, 74 ; médiane de f6.lampe 720 ; F6 révélé 100/100, médiane 3 291 | même |
| J2-15 (coût de la lampe) | sans parade 0,341 (n 99), avec 0,003 (n 100) : tient ; 1 à 20 : 0,355 / 0,003 | même |
| Novice privé | 0/100 victoire ; distMin > 12 : 72/100 ; issues finDatee 89, plusDeCoeur 9, plusDeCellule 2 | même |

### 4.3 L'expert à La lampe, avant et après toucher (expert-lampe-avant, expert-lampe-apres)

- **Victoires** : 56/100 avant (AVANT_TOUCHER=1, estimerTenir sans F6), **65/100** après.
- **Apparié par graine** : 12 gagnées en plus, 3 perdues.
- Le document de S8S donnait 56 → 79, mais sur l'ancienne lampe : le gain tient, il est plus petit (§ 7, point 3).

### 4.4 R1 au Détour (r1-detour-avec, r1-detour-sans)

- **Expert, 100 graines** : 31/100 sans R1 (SANS_R1=1), **39/100** avec.
- **Apparié par graine** : 8 gagnées en plus, 0 perdue.
- L'essai acte1-b donnait 29 → 37.

### 4.5 J2-26 à La lampe, RAYON_EXPLORATRICE 16 et 20 (j226-expl16-*, j226-expl20-*)

| Rayon | meilleure1 | meilleure2 | Scores (Curiosité 0 / 1 / 2) | Ligne |
|---|---|---|---|---|
| 16 (retenu) | 9 | 11 | 0,761 / 1,017 / 0,901 | passe |
| 20 (EXPL=20) | 11 | 9 | 0,761 / 1,120 / 0,910 | passe |

### 4.6 Campagnes, graines 1 à 10 (campagnes)

La lampe est gagnée dans les 7 campagnes qui l'atteignent : 1 à 5 310, 2 à 5 220, 3 à 6 840, 5 à 4 620, 6 à 4 550,
7 à 4 850 et 8 à 4 640. Éveil et Le détour sont gagnés partout (Détour 6 290). Les graines 4, 9 et 10 s'arrêtent à
Premier contact (finDatee), une dette connue déjà vue avec S8S.

### 4.7 Dépense

- **Occupation** : 1 586 s × 4 vCPU = **1,762 heure-cœur**.
- **Temps de calcul publié par resume.txt** : 4 899,9 s = 1,361 heure-cœur.
- Inscrit dans docs/v2/j3/batteries/budget.md : cumul 25,77 → 27,53, plafond 219.

## 5. Écarts

1. **Fautes de scène corrigées après le premier commit d'essais.** Trois fautes de scène de lampe-s8s ont été
   corrigées dans ae5000e, après 4997924 et avant le code :
   - le champ de l'observateur ;
   - un cordon non relié, auquel s'ajoute la ligne y = 9 ;
   - l'étape 2 du Scripté qui partait dans la scène du garde-manger (épingle 10 posée en (50, 10)).

   Aucune assertion n'a été affaiblie.
2. **Trois refontes commises après le code** : e0f37f7 (verif-j3), bd168db (expert) et a6273ab (règle du lieu). Elles
   n'ont été vues qu'une fois le code en place, avec le registre réel pour la première et le `npm test` complet pour
   les deux autres. Chacune cite sa forme ancienne et a été vue échouer : e0f37f7 sur le registre réel, bd168db et
   a6273ab sur ae5000e.
3. **L'essai de la décision 91 (b) retourné en partie par R1** (bd168db). B1 à la graine 4, tic 2 040, n'est plus
   rendue :
   - ΔA −0,159, V −137,9 ;
   - la décision est rendre CH2 ;
   - VD1 à la graine 2 est inchangée (ΔA 0, V 4,38, rendre P3).

   La décision 64 (c) le veut. Le constat est inscrit ici pour que le directeur le voie.
4. **L'essai « un flocon tenu par un corps sans cœur non provisoire ne compte pas » retourné par la succession**
   (a6273ab). Le lieu d'essai de tests/regle-lieu.test.mjs est fait des données d'Éveil, qui portent désormais
   `succession: true`. Le cœur rendu provisoire y succède, tient les 3 flocons et gagne au tic 0. *Forme ancienne : le
   même essai sur `lieuEssai()` tel quel, progrès 0 et défaite plusDeCoeur.* Cette forme est gardée sur le même lieu
   avec `succession: false`, et la succession est vue à côté. L'essai refondu échoue sur ae5000e.
5. **Une désoptimisation de etapeObjectifs, introduite par ffd8625 et corrigée par 8eb2ab0.** L'essai J2-43 b de
   tests/perf-j2.test.mjs (« aucune désoptimisation après le 1 000e tic ») échouait sur duelMiroir :
   `etapeObjectifs vers le tic 5000 (wrong map)`, à regle.js:104, la lecture de `monde.succession` dans la branche rare
   du dernier cœur perdu. Il passe sur ae5000e, et échoue seul sur bd168db. La lecture passe en tête de l'étape, sans
   changer la règle. Résultat de `node tools/desopt.mjs --scene duelMiroir --tics 6000 --apres 1000` : « 0
   désoptimisation(s) après le tic 1000 ». perf-j2, regle-lieu et lampe-s8s passent ensemble (29 sur 29).
6. **`verif-j3 --taches` n'était pas vert avant T2.** À aa17550, il signale déjà « essais avant le code » pour P0
   (09a7fe2). T2 n'ajoute aucune violation (§ 6.3).

## 6. Vérifications d'ensemble

### 6.1 npm test (sous charge)

Premier passage, `nice -n 19 npm test` sur 5e5c581 et bd168db : 1 543 essais, 1 533 passent, 10 échouent.
- **Les six dettes connues** : coupe de tronc (327), vraie boucle (328), exploration clairsemée (422), les deux
  famines du tiers lointain (424, 425), trésor à deux nutriments (1459).
- **Arène J2, « des parties gagnées entières » (75)** : il a tourné avant que le relevé T2 soit écrit ; il passe seul
  (`node --test --test-name-pattern="des parties gagnées entières" tests/arene-j2.test.mjs` : 1 sur 1).
- **Trois échecs neufs, nés de T2 et traités** :
  - 482, l'essai de 91 (b), retourné par R1 : refondu par bd168db (§ 5, écart 3) ;
  - 1027, J2-43 b, la désoptimisation : corrigée par 8eb2ab0 (§ 5, écart 5) ;
  - 1082, la règle du lieu, retournée par la succession : refondue par a6273ab (§ 5, écart 4).

Second passage, `nice -n 19 npm test` sur 8eb2ab0 : **1 543 essais, 1 537 passent, 6 échouent**. Ce sont exactement
les six dettes, chacune rejouée seule et toujours en échec :
- tests/coupe.test.mjs : 2 sur 2 en échec ;
- tests/emergence.test.mjs et tests/tresor.test.mjs, filtrés sur les quatre autres : 4 sur 4 en échec.

Aucun essai d'allocation de R2 n'a échoué.

### 6.2 npm run verifier

```
documents : 6 actes, un épilogue, 23 lieux, tableau des actes à jour
vérification : 188 fichiers, syntaxe correcte
```

### 6.3 verif-j3 --taches

Avec la ligne T2 de taches.md, `node tools/verif-j3.mjs --taches` rend :
- **une seule violation**, « essais avant le code » pour P0-1, P0-3, P0-4 (09a7fe2). Elle est la même à aa17550,
  avant T2 (arbre jetable, même commande) ;
- **deux attentes** : P0-2, dont la contre-épreuve est à faire, et T2, sans contre-épreuve inscrite à ce jour.

Aucun commit de T2 n'est « hors tâche ».

### 6.4 Relivraison (décision 62 d) et budget

- **Relivraison** : le contrôle de J3-110 sur un plan J2-38 des quatre lieux de l'acte I passe (§ 2.7).
- **Budget** : budget.md porte la ligne du run 48811256206 et le cumul, 27,53 heures-cœur sur 219.

## 7. Au directeur

1. **La révélation par les exploratrices vaut pour le joueur seul.** Les rivales ne voient jamais un gisement
   `sansTache`, comme dans le patch EXPL. À trancher si les rivales doivent pouvoir le voir.
2. **(46, 64) échoue à `placeValide`** (segment, F1 à F4, § 2.2). La place est prise de la décision 63 (a), et le
   contrôle « comme au J2 » reste appliqué à PLACE_J2 et aux places de l'ouest. À confirmer.
3. **L'expert : 0,5 × tenir + 0,5 × F6, avec le d0 de tenir pour F6.** C'est un choix du port. Il donne 56 → 65, et non
   79 comme S8S sur l'ancienne lampe. Une pondération ou un d0 propre à F6 serait une règle neuve, à décider.
4. **La succession est une option de monde, hors de l'instantané.** Elle vient des données du lieu à chaque chargement
   (même chemin que les autres options du lieu).
5. **Texte de l'objectif : « Caché touché, riche tenu après la lampe ».** À relire. La phrase « nécessité » de la
   Curiosité dans notions.json n'a pas changé.
6. **Les lignes (b) et (c) du verdict J2 de verif-lampe sont gardées** à côté de la ligne neuve « F6 tenu pendant la
   première lampe ».
7. **La ruée est à 82/100, près du seuil de 80.** Pas de STOP, mais la marge est de 2 graines.
8. **EXPL=20 passe aussi J2-26** (11/9). Le rayon reste à 16, comme la décision.
9. **R1 retourne l'essai de 91 (b)** pour la Boucle B1 du Détour (écart 3), alors que l'expert y gagne 8 parties sur
   100. Si la Boucle « inutile » doit rester rendue, R1 devrait épargner les boucles, ce qui serait une règle neuve.
10. **`verif-j3 --taches` garde la violation P0 d'avant T2** (09a7fe2, « essais avant le code »). Elle est hors du
    périmètre de T2.
11. **J2-40 et J2-41 neufs n'ont pas de mesure CI neuve** (§ 3). Proposition : une ligne de batteries au prochain lot
    (Scripté, graines 11 à 15 des trois lieux, et Curiosité 0 sur 20 graines à La lampe), soit 35 parties. Au run
    48811256206, environ 1 070 parties ont coûté 1,762 heure-cœur ; ces 35 parties coûteraient donc de l'ordre de
    0,1 heure-cœur.

## 8. Corrections après contre-épreuve

La contre-épreuve (docs/v2/j3/contre-t2.md, 5a7d33b) a rendu T2 « non tenu » pour un majeur, D1, et cinq mineurs, m1
à m5. Chaque défaut a été rejoué sur 5a7d33b. Commits : essais d9e8be7 (vus en échec, commis seuls), code bb6ce9a. Les
mesures de temps de cette section sont prises **sous charge** et ne font pas verdict.

### 8.1 D1 (majeur) : verdictLampe refondu — corrigé

**Reproduction.** Les 120 parties des graines 1 à 20 sont jouées au conteneur au code de 5a7d33b (`nice -n 19 node
tools/verif-lampe.mjs --variante complet,sansParade,ruee --graines 1-20 --sortie a.jsonl`, puis la même commande avec
`force0,prive,avance5400`, sortie b.jsonl). Les 100 parties que le run 48811256206 a jouées sont égales à la CI (issue,
tic, empreinte de fin, F6 révélé, F6 tenu pendant la lampe : 100 égales, 0 différente ; avance5400 n'est pas jouée en
CI). Puis `node tools/verif-lampe.mjs --verdict l.jsonl` rend :

```
code 1
{"passe":false,"manques":["b","c"],"b":{"tenues":0,"n":20,"seuil":16,"revele":20,"medianeRevele":3389.5},
 "c":{"tenues":12,"n":20,"seuil":18,"distMin":3.8},"f6Lampe":{"parties":20,"tenues":20}}
```

Le défaut est réel. Le seuil de (b) est déjà décidé : décision 2 du § 0.8 du cahier (« (b) F6 tenu pendant la première
lampe dans au moins 50 % des parties du Scripté »). La décision 63 adopte S8S sur ces critères, avec « (b) 94 sur 100 »
parmi ses valeurs mesurées, et la conception (§ 7, texte (f)) les écrit pour verif-lampe. Ni la décision 2 ni la
décision 63 ne donnent de seuil à (c), et la décision 63 dit « le novice privé de Curiosité ne gagne plus La lampe :
c'est voulu ».

**Correction** (tools/verif-lampe.mjs, `verdictLampe`) :
- (b) devient « le Scripté complet tient F6 au moins un tic pendant la première lampe (f6.lampe > 0) dans au moins la
  moitié des graines », soit 10 sur 20. *Forme ancienne : « F6 tenu avant l'étape 4, 16 sur 20 » (décision 28 a du
  J2).* Elle reste publiée sans seuil, sous `detail.b.avantEtape4`.
- (c) sort de `tient` et des manques. Elle est publiée sans seuil (`detail.c.tenues`, `detail.c.distMin`). *Forme
  ancienne : « aucune cellule du novice privé à 12 cellules ou moins de F6, 18 sur 20 ».*
- `detail.f6Lampe` est gardé tel quel.
- `prochainEssai` lit le verdict refondu. Les leviers de (b) (décisions 28 a, 29 et 76 du J2) jouent pour la ligne
  refondue. Ses branches de (c) ne se déclenchent plus sur un verdict de l'outil. Elles restent pour un verdict de la
  forme du J2, que portent les essais nommés des leviers : les retirer obligerait à renommer deux essais (point 1 du
  § 8.4).

**Après correction**, sur les mêmes 120 parties (relevé commis : docs/v2/j3/batteries/t2-corrections/lampe-1-20.jsonl),
`node tools/verif-lampe.mjs --verdict docs/v2/j3/batteries/t2-corrections/lampe-1-20.jsonl` rend :

```
code 0
{"passe":true,"tient":{"j233":true,"j215":true,"j238":true,"ruee":true,"avance5400":true,"a":true,"b":true},"manques":[],
 "b":{"tenues":20,"n":20,"seuil":10,"avantEtape4":0,"revele":20,"medianeRevele":3389.5},"c":{"tenues":12,"n":20,"distMin":3.8},
 "ruee":17,"a":20,"j215":"0.35494009612469063/0.002624957079275221"}
```

**Essais** (tests/verif-lampe.test.mjs, d9e8be7) :
- « verdict : seuils de chaque ligne, aux bornes » est refondu, en citant ses formes anciennes de (b) et de (c). Il porte
  la borne : 10 sur 20 passe, 9 sur 20 manque. Il vérifie aussi qu'un F6 tenu après l'étape 4 passe, qu'un F6 tenu avant
  l'étape 4 mais jamais pendant la lampe manque, et que (c) est publiée sans seuil.
- « verdict : les cinq lignes tiennent » : `tient` sans c. La ligne complet de l'essai fabriqué porte des tics tenus
  pendant la lampe. La forme ancienne est citée.
- Essai neuf : le verdict de l'outil sur les 120 parties relevées passe, avec (b) à 20 sur 20 et (c) publiée à 12 sur 20.
- Essai neuf : `prochainEssai` sur un verdict refondu rend tenu, ou le levier 3 quand (b) manque. Un novice privé près
  de F6 ne déclenche plus aucun levier.

Sur 5a7d33b, ces quatre essais échouent : « 9 sur 20 », `["b","c"]` pour le relevé, le `tient` à huit clés. Le
cinquième échec du commit d'essais est celui de m3 (§ 8.2).

**Mutations** (copie de travail de bb6ce9a, une à la fois, fichier restauré et vérifié par `cmp` à la fin) :

| Mutation | Essais qui échouent (tests/verif-lampe.test.mjs) |
|---|---|
| seuil de (b) à 9 | 3 (bornes, relevé, leviers sur verdict refondu) |
| seuil de (b) à 11 | 2 (bornes, relevé) |
| l'ancienne (b) remise (`f6Avant >= 16`) | 3 |
| (c) remise dans `tient` (`loin >= 18`) | 4 |
| parties sans tic tenu comptées (`>= 0`) | 3 (dont « décision 63 (S8S) : le verdict publie … ») |

### 8.2 m3 : J3-110 recompte le relevé — corrigé ; la limite du code est écrite

**Reproduction.** `manquesActeI` (tools/verif-j3.mjs, 5a7d33b) lit `R.j238`, l'existence des relevés et `lieuChange`.
Il ne lit aucune ligne des relevés : le défaut est réel.

**Correction.** `recompterJ238(lieu, lignes)` relit les lignes des relevés de la relivraison. Il prend le critère
J2-38 et le lieu, et exige les graines 1 à 10, une fois chacune. Une partie tient si elle est gagnée, au tic 6 290 au
Détour, avant 6 000 à Premier contact et à La lampe (la règle de J2-38 dans tools/arene-j2.mjs), et gagnée à Éveil
(seuil du registre). Le compte recompté doit valoir 10 sur 10, en plus de celui du registre. Les relevés sont lus par
`lireReleve`, une dépendance `lire` de `verifierPlan`.

La seconde moitié du constat, le code changé après le commit relivré, n'est pas corrigée : elle est écrite comme limite
dans le commentaire de `manquesActeI`. La décision 62 (d) ne rouvre une livraison que si les données du lieu changent
(« tant que leurs données ne changent pas »). Refuser un changement de code serait une règle neuve, qui va au directeur
(§ 8.4, point 3).

**Essais** (tests/verif-j3.test.mjs, d9e8be7) :
- Essai neuf « le compte de J2-38 de la relivraison est recompté sur les lignes de ses relevés, non cru du registre ».
  Il échoue sur 5a7d33b.
- L'essai de la décision 62 (d) reçoit un relevé fabriqué par `lire`. *Forme ancienne citée : les mêmes dépendances sans
  `lire`.*

`echo '{… J2-38 des quatre lieux, graines [1,10] …}' | node tools/verif-j3.mjs --batteries -` rend
`{"ok":true,"refus":[]}` sur les vrais relevés.

**Mutations** (une à la fois, chacune prise par l'essai neuf) : graines non contrôlées ; registre cru ; 6 000 accepté ;
un autre tic accepté au Détour. Une mutation neutre, sur la condition d'Éveil, ne fait rien échouer, comme attendu.

### 8.3 Les autres mineurs

- **m1, `coeurSuccede` hors de la trame : au directeur.** Le constat est reproduit :
  - `grep -rn coeurSuccede src/` ne le trouve que dans regle.js ;
  - `EVENEMENTS` (trame-format.js) va de 1 à 37 ;
  - trame.js l'écarte.

  Donner un code est une décision : le § 3.2 du cahier réserve déjà les codes 38 à 58 aux événements de l'acte II (38
  typeEnAttente … 58 piochePassee). Le code 38 que propose la contre-épreuve est donc pris. Proposition : un code 59
  `coeurSuccede` (a1 = cœur, a2 = cellule), lu par le carnet de l'acte I ; ou bien l'événement reste hors trame, pour la
  seule mesure, jusqu'au lot L6 (Trois cœurs).
- **m2, la phrase de nécessité de la Curiosité à La lampe : au directeur.** Le constat est reproduit : notions.json porte
  encore la phrase « Vigilance de départ 8 … et la lampe tombe. Au cran 0, non », avec `regles.curiosite:
  "vigilanceDepart"`. Une phrase de nécessité et son chemin de règle passent par une décision (§ 6.2 de la partie 1).
  Proposition : la phrase « Au cran 1, tes exploratrices élues voient le garde-manger sans tache (F6) à 16 cellules ; il
  faut l'avoir touché pour gagner. Au cran 0, il ne se révèle jamais (décision 63 b et c) », avec `regles.curiosite:
  "revelerParExploratrices"`. Mesures : force0, F6 jamais révélé 100 sur 100 et 100 parties perdues (run 48811256206) ;
  20 sur 20 au conteneur.
- **m4, trois refontes d'essais commises après le code : sans correction possible.** L'écart est réel et déjà déclaré
  (§ 5, écart 2). Le récrire demanderait de réécrire l'historique de j3, et le push forcé y est interdit. Les essais de
  cette reprise sont, eux, commis seuls et avant leur code (d9e8be7 avant bb6ce9a).
- **m5, le carnet ne parle pas du garde-manger : au directeur.** Le constat est reproduit (`grep -n "lampe\."
  src/interface/textes/acte1.js` : lampe.debut et lampe.gagne inchangés). La décision 63 (c) confie à la tâche le seul
  « texte du but à l'écran », fait dans le bandeau. Les lignes du carnet sont des textes à relire avec le directeur
  (point 5 du § 7). Proposition :
  - lampe.debut : « Curiosité : tes exploratrices trouvent ce qui ne sent rien. Bouton Pouls. » ;
  - lampe.gagne : « Elle a trouvé le garde-manger, puis tenu le grain riche. ».

  Les deux phrases sont à soumettre au relevé du lexique avant d'être écrites.

### 8.4 Au directeur (suite du § 7)

1. **Les branches de (c) de `prochainEssai`.** Elles ne se déclenchent plus sur un verdict de l'outil. Elles sont
   gardées, parce que deux essais nommés des leviers les portent par leur nom (« leviers : (c) → places de la région
   ouest … », « leviers : (b) qui manque, seule ou avec J2-38 ou (c) … »). Les retirer demanderait de renommer ces
   essais. Proposition : une décision qui retire le levier 3 pour (c), avec ses deux essais refondus et renommés.
2. **Les leviers de (b) jouent pour la ligne refondue.** Tout levier joué (richesse, quantités, place de F6, durée de
   la lampe) change les données de La lampe. Il rouvre donc sa livraison (décision 62 d) et passe par une décision.
3. **m3, le code changé après une relivraison.** Faut-il que J3-110 rouvre aussi la livraison d'un lieu de l'acte I
   quand le code joué change (src/logique/lieux/, politique du lieu) depuis le commit relivré ? Ce serait une règle
   neuve. Aujourd'hui, elle refuserait la tête de j3, puisque 8eb2ab0 a changé regle.js après ffd8625. La contre-épreuve
   a pourtant montré, par 150 rejeux, que rien ne diffère.
4. **m1, m2 et m5** : les trois propositions du § 8.3.

### 8.5 Vérifications d'ensemble

- **npm test**, sur bb6ce9a plus le registre et ce rapport, sous charge : `nice -n 19 node --test --test-concurrency=2
  "tests/**/*.test.mjs"` (la commande de `npm test`, deux fichiers à la fois). Résultat : `# tests 1546`, `# pass 1540`,
  `# fail 6`, en 1 018 s. Il y a trois essais de plus qu'au premier passage (1 543) : le relevé de la variante livrée,
  `prochainEssai` sur un verdict refondu, et le recompte de J3-110.
- **Les six échecs** sont ceux de la dette nommée : 327, 328, 422, 424, 425 et 1459. Rejoués seuls, ils échouent
  encore : tests/coupe.test.mjs, 2 sur 2 en échec ; emergence et tresor filtrés sur les quatre autres, 4 en échec.
  Aucun intermittent R2.
- **npm run verifier** : code 0, « vérification : 188 fichiers, syntaxe correcte ».
- **verif-j3 --taches**, avec la ligne T2 mise à jour (dernier commit bb6ce9a) : une seule violation, celle de P0
  (09a7fe2, d'avant T2). Attentes : P0-2, et T2, dont la seconde contre-épreuve est à faire. Aucun commit hors tâche.
- **Dépense** : aucune CI. Les 120 parties au conteneur (deux processus sous `nice -n 19`) ont pris environ 5 minutes
  d'horloge et 0,145 heure-cœur (somme des `secondes` des lignes), sous charge ; le npm test, 17 minutes. budget.md ne change pas : il ne compte que les runs de CI, et la contre-épreuve
  n'y avait rien inscrit pour ses rejeux au conteneur.
