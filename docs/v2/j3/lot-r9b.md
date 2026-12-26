# Lot R9b du J3 : le raid se pare, le candidat raid réécrit, les restes de R8, R9 et A2 (décisions 133 à 135)

Tâche R9b-1, agent du lot R9b. Cahier du J3, § 0.27 (décisions 133, 134, 135). Sur `j3`, après la contre-épreuve de A2
(`420f325` puis le commit de contre-a2.md). Premier commit du lot : `1a822dd` (budget, projection écrite avant toute
mesure). Aucune poussée vers `essais/**` ni `batteries/**`, aucun run de CI (budget.md, ligne R9b). Toutes les mesures
de temps sont prises **sous charge** (conteneur, 4 cœurs partagés, `nice -n 19`).

En bref :

- **133 (a)** : la scène tenue est faite (`sceneRaid({ tenu: true })`) et la parade écrite complète est ajoutée à la
  table. Avec elle, le pont est sauvé 10 fois sur 10 et perdu 10 fois sur 10 sans parade, **mais aucun raid n'est
  lancé** contre la parade complète : Carmin n'attaque plus. Lu strictement (un raid lancé puis repoussé), c'est 0 sur 10.
  Je n'ai pas mesuré (b). La lecture à retenir revient au directeur (§ 6, point 1).
- **134** : le côté isolé est réécrit, et ses sorties sont égales à celles du lot R9 (essais (1), (2), (4), (5)). Le
  surcoût passe de +4,7 ms à **+0,42 à +0,55 ms** par décision de Carmin (deux séries de mesures). **La cible de +0,3 ms n'est pas tenue**
  (§ 5.2, § 6 point 2).
- **135** :
  - (a) est fait.
  - (b) n'est pas fait.
  - (c) est écrit (§ 3).
  - (f) : les mineurs sont faits, sauf m2 de contre-a2.md, et m4 de contre-r9.md, qui revient au directeur.

## 1. Fait

### 1.1 Commits (dans l'ordre, sur `j3`)

| Commit | Genre | Objet |
|---|---|---|
| 1a822dd | registre | ligne R9b de budget.md (projection écrite avant toute mesure, décision 76 i) |
| 36943b4 | essais | 133 (a) : J3-34 (b) relu sur sceneRaid tenue (tests/parade-raid.test.mjs) et fumée de `parade-raid --tenue`, vus en échec |
| 60a2ae0 | code | 133 (a) : `sceneRaid({ tenu })` (empreinte pleine du joueur au tic 0), parade `complete` (PARADES_RAID), `parade-raid --tenue`, colonnes « sans parade » ; en-tête de sceneRaid corrigé (m5 de contre-r9.md) |
| 4bef897 | essai | fumée de tools/sondes/raid-tenue-r9b.mjs, vue en échec (la sonde absente) |
| 0c66e9b | outil | tools/sondes/raid-tenue-r9b.mjs |
| 269579b | essais | 134 : (1) choix du candidat raid égal au lot R9 (scène de perf ; sceneRaid de base, tenue, deux ponts), (2) décisions de Carmin égales au relevé du lot R9 (tests/donnees/decisions-raid-r9b.json), passent au code du lot R9 ; (3) au plus 25 000 cellules parcourues par appel : échoue, compteur absent au code du lot R9 (n3 de contre-r9b.md, corrigé au lot R9c) |
| db68a92 | code | 134 : côté isolé réécrit (carmin.js : preparerCotes, salie, atteinteSansPont, coteIsole) |
| 6bf9886 | essai | 134 (4) : ce que rend candidatRaid (épingle, prix, gains) égale le relevé du code du lot R9 (tests/donnees/sorties-raid-r9b.json, 1 230 appels, 809 candidats), vu en échec à db68a92 |
| 86681bf | code | 134 : la clé `gp` des gains n'est plus reprise par un tableau d'entiers (faute de db68a92, § 6 point 3) ; tris numériques |
| f2ba922 | essai | 135 (a) : instantané à un tic ≡ 2 ou ≡ 5 pendant un Troc proposé, champ 34 compris, vu en échec |
| a01f265 | code | 135 (a) : `contactTenue` et `contactPression` déclarés `travailGarde` (contact.js) |
| bb3924c | essais | 135 (f), m2 et m3 de contre-r9.md : D3 (Morsure levée à t_A + 360) et D7 (le plus riche, pas le premier) ; passent, vus échouer sous D3 et D7 |
| c7b5fca | essai | 135 (f), m1 de contre-a2.md : A2 (9), vu en échec |
| 5b07cc5 | code | m1 de contre-a2.md : Pacte et Fusionner proposés avant la garde des deux cœurs (expert.js) |
| 027c554 | essai | fumée de tools/sondes/mutations-r9b.mjs, vue en échec (le script absent) |
| f45b8c6 | essais | 135 (f), m1 à m4 de contre-r8.md (tests/fusion.test.mjs) et 134 (5) (tests/raid-cout.test.mjs) ; passent, vus échouer sous F1 à F4 et B3 (§ 5.3) |
| 4d68b9b | outil | tools/sondes/mutations-r9b.mjs (B1 à B5, G1, F1 à F4, D3, D7, P1) |
| 303e599 | essai | m7 de contre-r9.md : J3-38 (d) à deux processus sur sceneRaid (un raid annoncé et fini), vu en échec (l'aide absente) |
| 685ac2b | aide | tests/aides/raid-processus.mjs ; libellé de l'option raids de tests/aides/trois-souches.mjs corrigé |
| 678549e | essai | fumée de tools/sondes/mort-azur-r9b.mjs, vue en échec (la sonde absente) |
| 797db16 | outil | tools/sondes/mort-azur-r9b.mjs (135 c) |
| be18a2a | essai | m1 de contre-r9.md : sauve et pertes de raidFini égaux à un recalcul fait à part ; un cœur perdu, le pont relié, fait sauve faux ; passe, vu échouer sous S1, O1, E1, E2 |
| 3516085 | essai | fumée de mutations-r9b : S1, O1, E1, E2 attendues, vue en échec |
| e7abb33 | outil | mutations-r9b : S1, O1, E1, E2 |
| 5faa212 | essai | scène de tous les champs (tests/etat.test.mjs) : travail.contactTenue et travail.contactPression listés en notions d'après (la suite à e7abb33 l'a vu échouer ; écart 6) |
| e3f325c | code | 134 : rangs du côté isolé rangés par un tri par tas (rangerEntiers), « tri déterministe » refusant le tri natif hors d'alea.js (la suite à e7abb33 l'a vu échouer ; écart 6) |
| 72c5d01 | outil | mutations-r9b : `avant.replace(motif, remplacement)`, la forme que lit l'essai 120 (h) (3) (vu échouer dans la suite à e7abb33 ; écart 6) |

Après eux : le commit de ce rapport, de `parade-raid.md`, du libellé corrigé de lot-r9.md (m5) et des registres.

### 1.2 Vus échouer avant le code (ou sous la mutation qu'ils nomment)

- J3-34 (b) sur la scène tenue, et la fumée de `--tenue` (36943b4) : en échec à 1a822dd, parce que l'option `tenu` et
  la parade `complete` n'existaient pas encore.
- 134 (3), au code du lot R9 : échoue, compteur absent au code du lot R9 (« cellules parcourues : undefined » ; n3 de
  contre-r9b.md, corrigé au lot R9c ; le libellé d'avant disait « plus de 25 000 cellules parcourues par appel »). Au code réécrit : 22 576 cellules (scène de
  perf, 22 Ponts).
- 134 (4) à db68a92 : « graine 1 », U 4 contre 4,52 attendu. Le tableau `gp` remplaçait les gains (§ 6 point 3).
- 135 (a) à f2ba922 : « graine 1, instantané au tic 502 (≡ 2) : octets différents au tic 0 (octet 142180) ».
- D3, sous la mutation D3 : « graine 1 : la Morsure levée au tic t_A + 360 ».
- D7, sous la mutation D7 : « graine 1 : le pont visé ».
- A2 (9) à c7b5fca : « Pacte proposé ».
- m1 de contre-r9.md (be18a2a) :
  - sous E1 : « graine 1, aucune : les cœurs du joueur notés à t_A » (attendu 1) ;
  - sous S1 : « graine 1, aucune : pertes » (attendu 7) ;
  - O1 et E2 sont prises aussi (§ 5.3).
- m7 (303e599) : l'aide absente, le processus sort en code 1.
- Fumées (027c554, 678549e, 4bef897, 3516085) : le script absent, ou sans S1 à E2.

### 1.3 Décision 133 (a) : la scène tenue

`sceneRaid({ tenu: true })` pose, au tic 0, l'empreinte pleine sur chaque arête entre deux cellules du joueur (Choix
R9b-1, § 7). C'est ce qui manquait au second chemin. Le joueur ne s'affamait pas : aucune cellule sous sFaim au tic 200
(sonde raid-tenue-r9b). Le problème était autre : son tissu sans flux se résorbait (tissu.js), et le second chemin, qui
ne porte pas de flux, disparaissait avant t_A.

La parade `complete` est la parade écrite du § 2.9 sans soin, en trois temps :

1. avant : le second chemin ;
2. à l'annonce : la contre-Poussée ;
3. au raid : la contre-Morsure.

Table publiée dans parade-raid.md : base « front », base littérale, tenue « front », tenue littérale.

### 1.4 Décision 134 : le côté isolé réécrit

Avant, le lot R9 cherchait, pour chaque Pont, toutes les cellules atteintes depuis les cœurs, Pont ôté, puis parcourait
toute la liste du joueur : deux passes sur le corps par Pont.

Maintenant, au premier Pont à portée de chaque appel de candidatRaid, le calcul se prépare une fois :

- un arbre de recherche depuis les cœurs non provisoires ;
- pour chaque cellule, son rang dans un parcours en profondeur et la taille de son sous-arbre ;
- la liste des cellules du joueur sur un gisement.

Puis, pour chaque Pont à portée :

1. Les cellules ôtées (le Pont et ses 8 voisines) donnent des intervalles de rangs ; leurs descendants y tombent.
2. Seules sont jugées les cellules sur un gisement qui tombent dans ces intervalles, et celles hors de l'arbre.
3. Une recherche locale part de chacune et s'arrête à la première cellule propre.

Les sorties sont égales à celles du code du lot R9 :

- le choix du candidat ;
- les décisions de Carmin sur 10 graines ;
- l'épingle, le prix et les gains de 1 230 appels ;
- une région coupée des cœurs.

Ce sont les essais (1), (2), (4) et (5) de tests/raid-cout.test.mjs.

**Une fois par passe des structures ?** Dans une partie, Carmin décide une fois par passe : la passe tombe aux tics ≡ 1
et la décision aux tics ≡ 2. Calculer une fois par appel revient donc à calculer une fois par passe. Un cache par passe
ne servirait que dans le banc perf, où les structures ne changent pas d'une décision à l'autre. Je ne l'ai pas fait, et
ce n'est pas un résultat de jeu (écart 3, § 6 point 2).

### 1.5 Décision 135

- **(a)** `travailGarde(monde, 'contactTenue')` et `travailGarde(monde, 'contactPression')` dans installerContacts. Un
  instantané pris à un tic ≡ 2 ou ≡ 5 rend les mêmes octets pendant 60 tics, champ 34 compris. Essai « J3-38 (c),
  décision 135 (a) » : graines 1, 2, 3, 4, 6 et 9, 12 instantanés.
- **(c)** Voir § 3.
- **(f)**, mineurs de contre-r8.md (tests/fusion.test.mjs) :
  - m1 : `pos` et `liste` du joueur après la fusion, puis après le retrait d'une cellule reçue ;
  - m2 : une Poussée de la rivale en cours à la fusion ; son reste va au cœur du joueur, la ligne est remise à vide, et
    la matière reste exacte 120 tics ;
  - m3 : une rivale aux paramètres différents ; matière exacte à la fusion et pendant 120 tics ;
  - m4 : la rivale fusionnée n'a plus de cœur.
  - Ces quatre essais passent au code. Ils sont vus échouer sous F1 à F4, c'est-à-dire E1, E4, S2 et E2 de
    contre-r8.md refaites sur fusion.js (§ 5.3).
- **(f)**, mineurs de contre-r9.md :
  - m1 : § 1.2, avec un cœur perdu pendant le raid alors que le pont reste relié. Montage : un second cœur est posé au
    tic t_A ; le gisement servi est remplacé, à t_A + 1, par celui de la salle ouest ; le second cœur est tué à t_A + 1.
    Résultat : sauve faux, graines 1 à 3.
  - m2 et m3 : D3 et D7. D7 est jugé sur la scène dessinée de perf, où le plus riche n'est pas le premier pont à au
    moins une graine.
  - m5 : l'en-tête de sceneRaid (60a2ae0) et le « 504 → 241 » de lot-r9.md (écart 2 de R9), corrigé dans le commit du
    rapport.
  - m6 = 135 (a).
  - m7 : un raid annoncé et fini sur sceneRaid, en deux processus. Le libellé de trois-souches dit maintenant que
    `raids ouverts` n'y joue aucun raid (raidsAnnonces 0).
  - m8 : la ligne `complete` de la table.
- **(f)**, m1 de contre-a2.md : une rivale dont les cœurs sont tous provisoires se voit proposer Pacte et Fusionner,
  puisque la règle les accepte (refusDe null). Les blocs Pacte et Fusionner passent avant `if (hj < 0 || hr < 0)
  continue;`, et Fusionner lit `valeursDe(monde, J, hj)` sous `hj >= 0`. L'ancienne forme est citée en commentaire.

## 2. État des critères

| Critère | Avant (R9) | Après R9b |
|---|---|---|
| J3-34 (a) | 6 sur 6 | 6 sur 6, plus D3, D7, m1 et le pont sauvé (raid.test 11 essais) |
| J3-34 (b) | échoue (0 sur 10) | scène tenue, lecture « sans raid, relié » = sauvé : 10 sur 10 sauvé avec la parade complète, 10 sur 10 perdu sans ; lecture stricte : 0 sur 10 ; **au directeur** (état laissé « echoue ») |
| J3-23 (b) | Carmin 5,9 à 6,0 ms (raid + Front), 1,24 sans | Carmin 1,647 / 1,705 / 1,733 ms, 1,224 sans : +0,42 à +0,51 ms ; cible +0,3 non tenue ; sous charge, sans verdict |
| J3-38 (c) | instantané borné aux tics ≡ 1 | aussi aux tics ≡ 2 et ≡ 5, champ 34 compris |
| J3-38 (d) | raids ouverts sans raid | plus sceneRaid à deux processus, un raid annoncé et fini |
| J3-38, Troc proposé | 6 graines sur 10 | inchangé (135 b non fait) |

## 3. La mort d'Azur en colonie pauvre (décision 135 c)

Ce paragraphe décrit seulement, sans rien coder. Sonde : `nice -n 19 node tools/sondes/mort-azur-r9b.mjs` (graines 2 et
6, colonie 2,5, 3 000 tics, un relevé tous les 100 tics), 3,7 s sous charge. Lieu : celui de tests/retenue-azur.test.mjs.

| Tic | g2 : cellules, matière S / P d'Azur | g6 : cellules, matière S / P |
|---|---|---|
| 0 | 40, 50,4 / 14,4 | 40, 50,4 / 14,4 |
| 100 | 42, 40,3 / 13,8 | 42, 40,2 / 13,8 |
| 500 | 22, 25,3 / 6,7 | 23, 25,5 / 6,8 |
| 1 000 | 16, 15,7 / 2,8 | 18, 15,7 / 2,8 |
| 1 500 | 18, 8,7 / 1,2 | 15, 8,5 / 1,1 |
| 2 000 | 1, 1,3 / 0,14 | 1, 0,95 / 0,11 |
| mort | 2 267 | 2 087 |

Cause, telle que la sonde la montre, aux deux graines :

1. **La colonie pauvre est vide au tic 100.** Elle reste vide : reste 2 au tic 0, puis 0 de 100 à la mort.
2. **Le trésor du cœur d'Azur reste à 0** pendant toute la partie : `cœurs [[cellule, 0, 0, 0]]` à chaque relevé.
   Témoin : avec la colonie riche (120,150), son trésor de S vaut 9,0 au tic 500 et Azur vit (fumée de la sonde, graine
   6).
3. **Sa matière baisse sans arrêt**, sans un seul relevé en hausse :
   - S : de 50,4 à 0, environ −2,3 par 100 tics ;
   - P : de 14,4 à 0.
   Sa satisfaction reste entre 0,44 et 0,78 (S et P) jusqu'au bout. Elle ne signale donc pas la faim ; le cran de
   Retenue reste à 1 ou 2.
4. **Le corps se défait** : 40 cellules, puis 16 à 18 vers le tic 1 000. La matière tombe sous environ 7 S. Le cœur se
   déplace alors une dizaine de fois, par refuge puis par faim. Le corps se délie en morceaux, et le cœur passe sur le
   morceau qu'il occupe (« morceau ») :
   - g2 : tics 1 649 et 1 759 ;
   - g6 : tics 1 669 et 1 919.
5. **Le cœur est perdu avec la dernière cellule** (coeurPerdu ; un coeurAffame est publié une fois dans chaque partie,
   à un tic que les 15 derniers événements relevés ne montrent pas) :
   - g2 : cellule 6822, tic 2 267 ;
   - g6 : cellule 6415, tic 2 087.
   Azur n'a jamais touché le joueur : contact 0 à chaque relevé.

En une phrase : la colonie pauvre ne remplit jamais le trésor du cœur d'Azur, rien d'autre ne le remplit, et Azur use sa
matière de départ jusqu'à la dernière cellule. Les bascules de Retenue (lot R9 § 5.5) ne sont pas la cause : de 1 100 à
1 700 (graine 2), la matière de S baisse de 1,1 à 1,9 par 100 tics, au cran 1 comme au cran 2. Proposition au directeur au § 6 point 4. Je n'ai pas cherché pourquoi le
gisement atteint (gisementAtteint 1, gisementRevele 1) ne nourrit pas le trésor : c'est la suite naturelle si la question
est rouverte.

## 4. Non fait

- **133 (b)**, la règle « coupe 2 seulement si Carmin tient le territoire du segment » : non mesurée. Sous la lecture
  « sans raid, relié » (§ 6 point 1), (a) tient et (b) n'a pas lieu. Sous la lecture stricte, (a) ne tient pas, et (b)
  passe d'abord par une question : ce que « tenir le territoire » veut dire (une cellule de Carmin sur le segment ?
  au contact ? la carte de Front ?). Arrêt et retour au directeur (133 c).
- **135 (b)**, une scène qui donne un Troc proposé à chaque graine : non fait. J3-38 reste à 6 graines sur 10 (1, 2, 3,
  4, 6, 9).
- **m2 de contre-a2.md** (T1 : tri par (rivale, acte) de la tranche du code 11) : non fait. Il faut une scène à deux
  rivales qui proposent chacune un acte de code 11 ; aucune des scènes de tests/expert-a2.test.mjs n'en a deux.
- **m4 de contre-r9.md** (refontes de trame-format et trame-j2 venues après le code 7f04bdc) : il n'y a rien à coder.
  L'exception revient au directeur (§ 6 point 5).
- **Cache par passe des structures** pour le candidat raid (§ 1.4) : non fait.

## 5. Mesures (conteneur, 4 cœurs partagés, `nice -n 19`, sous charge)

### 5.1 Décision 133 (a) : table de parade et sonde raid-tenue

- `nice -n 19 node tools/parade-raid.mjs --tenue --table`, puis `--tenue --litterale --table` : 1 min 2 s murales
  chacune. Toutes les parades sont à 0 sur 10, sauf `secondChemin` et `complete` : 10 sur 10 « sans raid, relié ». Le
  pont est perdu sans parade 10 fois sur 10.
- Sur la scène de base, `--table` et `--litterale --table` : 44 s et 45 s. `complete` y fait 0 sur 10. Les six lignes
  du lot R9 sont identiques.
- `nice -n 19 node tools/sondes/raid-tenue-r9b.mjs --graines 1-1 --tenue --json` (graine 1, scène tenue) :
  - 0 cellule sous sFaim au tic 200 ;
  - au tic 602, l'U du raid de Carmin vaut 322,33 sans parade et −21,44 avec la parade complète, contre 33,95 pour son
    meilleur autre candidat (un Appel d'étendue) ;
  - le cœur du joueur est en (20, 18) au tic 602 (migration de faim).
  - Sur les graines 1 à 10 (relevé du scratchpad), l'U du raid avec la parade complète va de −21,4 à −24,7, contre
    environ 310 à 334 sans parade.

### 5.2 Décision 134 : `nice -n 19 node tools/perf.mjs --rivales --raid --front` (trois relevés), puis `--rivales --front`

Même protocole que lot-r9.md § 5.2 : scène dessinée, 1 000 décisions après 50 de chauffe, médiane de 3 exécutions. Le
2026-12-15 entre 03:53 et 03:55 UTC, au code de 86681bf (carmin.js inchangé depuis).

| Relevé | Azur moy. / p99 / pire (ms) | Carmin moy. / p99 / pire (ms) | Deux au même tic moy. / p99 | Charge |
|---|---|---|---|---|
| raid + Front 1 | 1,184 / 1,239 / 1,268 | 1,647 / 1,711 / 1,795 | 2,997 / 3,089 | 2,18 → 2,50 |
| raid + Front 2 | 1,263 / 1,327 / 1,377 | 1,705 / 1,786 / 1,817 | 3,132 / 3,273 | 2,50 → 2,47 |
| raid + Front 3 | 1,282 / 1,355 / 1,507 | 1,733 / 1,833 / 1,921 | 3,190 / 3,317 | 2,52 → 2,41 |
| Front seul | 1,270 / 1,342 / 1,391 | 1,224 / 1,279 / 1,330 | 2,655 / 2,769 | 2,41 → 2,55 |

Remesuré après le tri par tas (e3f325c), à 72c5d01, le même jour entre 04:57 et 04:58 UTC, même commande :

| Relevé | Azur moy. / p99 / pire (ms) | Carmin moy. / p99 / pire (ms) | Deux au même tic moy. / p99 | Charge |
|---|---|---|---|---|
| raid + Front 1 | 1,288 / 1,412 / 1,553 | 1,779 / 1,877 / 2,038 | 3,256 / 3,418 | 3,45 → 3,09 |
| raid + Front 2 | 1,285 / 1,359 / 1,428 | 1,772 / 1,857 / 1,931 | 3,219 / 3,354 | 3,09 → 2,75 |
| raid + Front 3 | 1,217 / 1,279 / 1,338 | 1,726 / 1,819 / 2,064 | 3,090 / 3,294 | 2,75 → 2,95 |
| Front seul | 1,282 / 1,349 / 1,417 | 1,231 / 1,288 / 1,373 | 2,677 / 2,786 | 3,20 → 3,29 |

Surcoût : +0,548 / +0,541 / +0,495 ms, sous une charge plus haute que la première série.

- Carmin a 41 candidats avec le raid, 40 sans.
- Surcoût du candidat raid (première série) : +0,423 / +0,481 / +0,509 ms en moyenne, contre environ +4,7 ms au lot R9. **La cible de
  +0,3 ms n'est pas tenue.**
- Voie 4 (charge > 1,5) : publié sans verdict.
- Coût interne, d'un chronométrage par parties sur la même scène (scratchpad, sous charge) :
  - environ 0,17 ms pour préparer l'arbre ;
  - environ 0,19 ms pour les 32 recherches locales ;
  - le reste, environ 0,14 ms, est le parcours des Ponts et l'estimation, sans le côté isolé.
- Cellules parcourues : 22 576 par appel, essai (3), le code du lot R9 n'ayant pas de compteur (n3 de contre-r9b.md ; le libellé d'avant disait « contre plus de 25 000 au code du lot R9 »).

### 5.3 Mutations : `nice -n 19 node tools/sondes/mutations-r9b.mjs <copie> --json`

Dans une copie jetable : `git worktree add --detach`, à 4d68b9b puis à e7abb33. Une mutation à la fois.

| Id | Mutation | Essai qui la prend | Échecs |
|---|---|---|---|
| B1 | côté isolé : aucune cellule salie | raid-cout | 3 sur 6 |
| B2 | intervalle d'une cellule ôtée réduit à elle-même | raid-cout | 3 sur 6 |
| B3 | cellules sur un gisement hors de l'arbre oubliées | raid-cout (5) | 1 sur 6 |
| B4 | composante d'une recherche locale épuisée notée atteinte | raid-cout | 3 sur 6 |
| B5 | la clé gp des gains reprise (la faute de db68a92) | raid-cout (4) | 1 sur 6 |
| G1 | contactTenue et contactPression non gardés (135 a) | rivales-instantane « 135 » | 1 sur 1 |
| F1 à F4 | E1, E2, E4, S2 de contre-r8.md sur fusion.js | fusion « contre-r8 » | 1 sur 4 chacune |
| D3, D7 | celles de mutations-r9.mjs (m2, m3) | raid « D3\|D7 » | 1 sur 2 chacune |
| P1 | la garde des deux cœurs remise devant Pacte et Fusionner | expert-a2 « A2 (9) » | 1 sur 1 |
| S1, O1, E1, E2 | les survivantes de contre-r9.md § 3.2 (m1) | raid « m1 : » | 1 sur 1 chacune |

**17 sur 17 prises.** Les 13 premières en 2 min 35 s murales (à 4d68b9b), les 4 dernières en 14 s (à e7abb33). Après le
tri par tas, B1 à B5 rejouées à 72c5d01 : 5 sur 5 prises, mêmes échecs (3, 3, 1, 3, 1 sur 6), 2 min 8 s.
`--verifier` : chaque motif trouvé une fois (fumée de tests/outils-diagnostic.test.mjs). Au premier passage, avant
l'essai (5), B3 survivait (0 sur 5) : c'est pour elle que l'essai (5) a été écrit.

### 5.4 Décision 135 (c) : `nice -n 19 node tools/sondes/mort-azur-r9b.mjs`

Voir § 3 : morts aux tics 2 267 (graine 2) et 2 087 (graine 6), 3 655 ms au total, sous charge.

### 5.5 Suites

- `nice -n 19 npm test -- --test-concurrency=2` à e7abb33 : 2 323 essais, 2 314 passent, 9 échouent, en 32 min 37 s
  murales (processeur 55 min 49 s), sous charge (jusqu'à 12,6 sur 4 cœurs). Les six de la dette (coupe de tronc
  contournée, vraie boucle, exploration clairsemée, les deux famines du tiers lointain, « trésor : à deux nutriments … »)
  et trois du lot :
  - « tri déterministe » (tests/etat.test.mjs) : `.sort(` dans preparerCotes ;
  - « scène de tous les champs » (idem) : les deux champs gardés ne changent pas à l'acte I ;
  - « 120 (h) (3) » (tests/juger-mutation.test.mjs) : mutations-r9b écrivait `() => remplacement`.
  Corrigés par 5faa212, e3f325c et 72c5d01.
- Rejoués seuls à 72c5d01 : `nice -n 19 node --test --test-concurrency=2 tests/etat.test.mjs tests/juger-mutation.test.mjs
  tests/raid-cout.test.mjs tests/raid.test.mjs tests/rivales-instantane.test.mjs tests/parade-raid.test.mjs` : 41 sur 41,
  2 min 2 s. Fumées du lot (`--test-name-pattern 'R9b' tests/outils-diagnostic.test.mjs`) : 4 sur 4.
- `npm run verifier` à 72c5d01 : code 0 (227 fichiers, syntaxe correcte), 5,7 s.

## 6. Au directeur

1. **Décision 133 (a) : quelle lecture de « sauvé » ?** Avec la scène tenue et la parade écrite complète, Carmin ne
   lance **aucun** raid. Sur les 10 graines, la règle « Pont sauvé » (§ 2.8) est vraie au tic où la partie sans parade
   rend son raidFini : les gisements visés restent reliés, et le joueur a autant de cœurs. Sans parade, le pont tombe
   10 fois sur 10.
   - *Choix R9b-2* : compter « sans raid, relié » comme sauvé. Le double seuil tient alors, 10 sur 10 et 10 sur 10, et
     133 (a) est adoptée sans changer la règle. Le raid se pare **avant** l'annonce : le second chemin tenu ôte au raid
     sa valeur (U −21 contre 322).
   - *Lecture stricte* (un raid lancé puis repoussé) : 0 sur 10. Il faudrait alors 133 (b), qui demande d'abord de
     définir « Carmin tient le territoire du segment ».
   - *Ma proposition* : adopter R9b-2. Une parade qui dissuade reste une parade, et le joueur voit le raid ne pas venir.
     Un essai qui force le raid contre la parade complète (par exemple, jetons et prise fabriqués) ne mesurerait plus
     une partie.
   - Remarque sur la scène tenue : le cœur du joueur y migre en (20, 18), au bord du couloir sud, dans l'anneau des
     cellules ôtées. Le calcul du côté isolé (Choix du lot R9) compte alors tout le corps comme isolé, dans les deux
     parties (graine 1). C'est sans effet sur les tables, mais le Choix du lot R9 (« Pont et 8 voisines ôtés ») est à
     revoir si un cœur se trouve sur un Pont.
2. **Décision 134 : +0,42 à +0,51 ms, cible +0,3 non tenue** (§ 5.2). Ce qui reste est surtout la préparation de
   l'arbre (environ 0,17 ms) et les recherches locales (environ 0,19 ms). *Propositions* :
   - (a) garder le résultat sur une passe des structures (un cache indexé par le numéro de passe). Le banc perf, aux
     structures fixes, tomberait sous la cible, mais en partie la décision et la passe sont 1 pour 1 : rien n'y serait
     gagné. Je ne le propose donc pas pour tenir le chiffre.
   - (b) accepter +0,5 ms, avec Carmin vers 1,7 ms par décision au total, la dette J2-12 g (environ 1,2 ms) étant déjà
     datée au J4 ;
   - (c) rendre la recherche du côté isolé incrémentale entre deux passes (seulement les Ponts dont l'anneau a changé).
     C'est un lot à part.
   Je propose (b).
3. **Une faute découverte et corrigée dans le lot** : à db68a92, une clé `gp` en double dans le littéral de
   travailRaid remplaçait le Float64Array(5) des gains par un tableau d'entiers, ce qui tronquait l'U du raid. Les essais
   (1) et (2) passaient (mêmes choix et décisions à la scène de perf) ; seul l'essai (4), écrit ensuite, l'a prise. Une
   mutation, B5, la garde désormais.
4. **Décision 135 (c), Azur** : la cause est un trésor jamais rempli (§ 3), pas les bascules. *Proposition* : regarder,
   au lieu suivant où Azur a une colonie pauvre, pourquoi son gisement atteint ne crédite pas son trésor (Récolter sous
   Retenue ? taux 5 ‰ trop bas ?). Sinon, garder la règle telle quelle (130 b) et accepter qu'une colonie de capacité 2
   ne nourrisse pas une rivale.
5. **m4 de contre-r9.md** : les refontes de trame-format et trame-j2 sont venues après le code 7f04bdc (écart 6 de
   lot-r9.md). J'attends l'exception du directeur, comme pour les précédentes. Rien n'est à coder.
6. **135 (b) et m2 de contre-a2.md** : non faits (§ 4). Je les propose en tête du lot suivant qui touche l'acte II des
   rivales (I4 ou L3).

## 7. Écarts (Choix du lot, non écrits dans le cahier)

1. **Choix R9b-1, la scène tenue** : l'empreinte pleine posée au tic 0 sur chaque arête interne du joueur (en-tête de
   sceneRaid). Ce sont des données de scène d'essai, pas d'un lieu.
2. **Choix R9b-2, « sans raid, relié » = sauvé** dans la table (colonne « Sauvé », case « sans raid, relié ») : au
   directeur (§ 6 point 1).
3. **Calcul par appel, pas par passe** (§ 1.4) : c'est équivalent en partie et différent au banc perf.
4. **Le montage de l'essai m1** (cœur ajouté, gisement servi remplacé, cœur tué) fabrique l'état du raid. C'est le seul
   moyen d'avoir un cœur perdu avec un pont relié sur sceneRaid, où le joueur n'a qu'un cœur et où les coupes séparent
   toujours le gisement est.
5. **D7 jugée sur la scène de perf** (Carmin y est l'organisme 3), par `choixReference` (tests/aides/raid-cout.mjs), et
   non par `pontAttendu`, qui lit l'organisme 2.
6. **Trois essais de la suite rompus par le lot, vus dans la suite finale et non avant** : je n'avais lancé, avant elle,
   que les fichiers d'essais du lot. Ils sont corrigés après coup (5faa212, e3f325c, 72c5d01) : la liste d'exclusion de
   la scène de tous les champs étendue de deux champs (forme d'avant citée), le tri natif remplacé, l'appel de
   compileApres remis à la forme attendue. Le surcoût de 134 a été remesuré après le tri par tas (§ 5.2).

## 8. Suites et registres

Voir § 5.5. Seuls les six essais de la dette échouent, une fois rejoués les trois que le lot avait rompus.

Registres : taches.md (ligne R9b-1), criteres.json et criteres.md (J3-23, J3-34, J3-38), budget.md (ligne R9b mesurée).
