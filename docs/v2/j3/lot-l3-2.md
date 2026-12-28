# Lot L3 du J3, tâche 2 : Carmin, Scripté et parade (partie 4, § 3.1, J3-64)

Cahier du J3, partie 4 § 8.1 : « 2. Scripté et parade jusqu'à J3-6x ». Pour Carmin (lieu 5, rang 4, premier lieu de
l'acte II), le critère de la tâche est **J3-64** : « Scripté graines 1 à 10 », victoire au tic 7 200 à chaque graine
(`tools/verif-carmin.mjs --variante complet --graines 1-10`). Cette tâche écrit le Scripté de Carmin et sa parade
(`src/interface/automates/politique-carmin.js`), le fait connaître de `tools/automates/scriptes.mjs` sous le nom
`carmin`, débloque les variantes du Scripté dans l'outil du relevé, et joue les graines 1 à 10. Elle ne fait ni la
vérification, le gradient et la nécessité (tâche 3), ni la politique écran et `LU` (tâche 4). Aucune notion de commande
neuve : le Scripté n'envoie que `regler`, `appeler`, `pousser`, `mordre`, `retenue`, `vouer`, `rendre` et `pioche`, déjà
dans `NOTION_DE_COMMANDE` ; la case A1 (8) n'est pas touchée (décision 90 e). Aucun run de CI, aucune poussée vers
`essais/**` ni `batteries/**`. Tout au conteneur, **sous charge** (4 cœurs partagés avec une autre file), `nice -n 19`,
au plus deux processus lourds.

**Résultat : J3-64 n'est pas atteint.** Le Scripté perd les 10 graines, toutes par le stock (`stockInsuffisant`) ;
S* (médiane du stock compté au tic 7 200) vaut 36,6 P, le meilleur stock 78,8 P pour 100 P demandés. `--prochain` rend
« directeur » : aucune condition de levier du § 3.1 ne tient. Les causes mesurées et les propositions sont au § 6.

## 1. Fait

### 1.1 Commits (dans l'ordre, sur `j3`, après 59bea39, la contre-épreuve de L3-1)

| Commit | Genre | Contenu |
|---|---|---|
| 417b94a | essais seuls, vus en échec | `tests/politique-carmin.test.mjs` (neuf, 10 essais) ; `tests/verif-carmin.test.mjs` : (3) et (6) refondus (forme d'avant citée dans l'essai), (2) ter, (5) ter, (5) quater neufs. Vus en échec, `politique-carmin.js` écarté de l'arbre : `politique-carmin.test.mjs` entier (« Cannot find module … politique-carmin.js ») ; (3), (6) et (5) ter sur le refus « tâche 2 du lot L3 » de l'outil ; (2) ter sur `c2Revele` (attendu 3 089, lu `null`) ; (5) quater passe déjà (il garde le code contre la mutation M2) |
| 4fec6d3 | code | `src/interface/automates/politique-carmin.js` ; `tools/automates/scriptes.mjs` (`carmin`) ; `tools/verif-carmin.mjs` : variantes du Scripté jouées, `c2Revele` lu sur C2 (m1), `finirRaid` exportée (m2). Après : `politique-carmin`, `verif-carmin`, `scriptes`, `frontiere` passent 72 sur 72 |
| d823d1a | outils | `tools/sondes/mutations-l32.mjs` et `tools/sondes/carmin-l32.mjs`, avec leurs essais de fumée dans `tests/outils-diagnostic.test.mjs` (décisions 78 f et 86 j) |
| f03d50b | essai seul, vu en échec | la fumée de `carmin-l32.mjs` attend aussi la faim du cœur (graine 1, tic 539) et les corps déliés de 10 cellules ou plus ; vue en échec (« [] » : aucun événement relevé) |
| de45efb | outil | `carmin-l32.mjs` relève `coeurAffame`, `delie` (≥ 10 cellules) et `retracte` du joueur ; la fumée passe |
| (suivant) | rapport et registres | ce rapport ; le relevé `docs/v2/j3/verif-carmin-l3-2.jsonl` (50 lignes) ; `criteres.json`, `criteres.md`, `taches.md`, `batteries/budget.md` ; la correction m3 dans `lot-l3-1.md` § 6 D2 |

### 1.2 Le Scripté (`src/interface/automates/politique-carmin.js`)

Il ne lit que la trame (`lecteur-trame.js`, `vue-ecran.js`) et décide au tic 0 et à chaque fin de pouls
(`tic % 60 === 59`) ; la pioche ouverte ou passable reçoit la carte 0 à tout tic. Les étapes du § 3.1, dans l'ordre :

1. `regler` garde Moyenne (0,6) à la première décision.
2. Appel sur C1 (gisement 7 du lieu) et sur G1 ; quand C1 est tenue, Appel sur C2 (8) et G3. Un gisement caché est
   visé par un Appel d'étendue au centre de sa tache ; dès qu'il est révélé sous l'épingle (≤ 8 cellules), l'épingle
   d'étendue est remplacée par un Appel de gisement. Sans jeton libre, C1 ou C2 remplace la plus vieille épingle qui ne
   sert pas un but voulu.
3. Retenue au cran de l'option (1 par défaut, 4 P par pouls) sur chaque colonie tenue ; à l'annonce de l'antibiotique
   sur une colonie (`AN_CIBLE` − 1, le numéro du monde rendu à celui du lieu), cran 0 sur cette colonie pour la fin de la
   partie.
4. Citerne (`vouer`) sur le premier site mûr qui l'offre à ≤ 12 cellules d'une colonie révélée, ou sur n'importe lequel
   après le tic 3 000 ; un nouveau vœu si la Citerne s'étiole (sauf `sansCiterne`).
5. Parade du raid (intention genre 10 de Carmin, organisme 2) : t_A = tic d'effet − 180 ; Appel de gisement sur C2 s'il
   n'est pas servi ; `pousser` à t_A + 180 ; `mordre` la cellule de Carmin la plus proche de l'épingle à t_A + 240 ; une
   fois chacun. Avant 6:00 (tic 3 600), si C2 est tenue et qu'un Pont du joueur est à ≤ 15 cellules de C2 : un Appel
   d'étendue à 8 cellules du pont, à l'opposé du barycentre de Carmin, une fois par pont.
6. Après 9:00 (tic 5 400), `rendre` chaque structure à ≤ rayon + 2 d'un gisement vide, une fois.

Options : `parade` (vrai), `jardinier` (faux ; jardinier ⇒ sans parade), `sansCiterne` (faux), `cran` (0, 1 ou 2) ;
une option inconnue ou hors domaine lève `RangeError`.

### 1.3 L'outil du relevé (`tools/verif-carmin.mjs`)

- Les variantes du Scripté (`complet`, `sansParade`, `jardinier`, `sansCiterne`, `cueillirSansCiterne`) ne sont plus
  refusées : elles jouent `scripteCarmin` avec leurs options.
- **m1** (contre-l3-1.md) : `c2Revele` lu sur `e.gisement === C2` (le numéro du lieu, comme `gisementRevele` le donne) ;
  la forme d'avant, `C2 + 1`, est citée en commentaire ; l'essai (2) ter la prend (mutation m1, § 5.4).
- **m2** : `finirRaid(raids, e, monde, org)` exportée, qui ferme un raid et lit `c2Tenu` sur C2 ; l'essai (5) ter la
  garde (mutation M5). (5) quater garde l'ordre des leviers 2 et 3 (mutation M2). Ces deux essais et (2) ter ont été
  écrits avant que le premier `--prochain` soit joué, comme les mineurs le demandaient.
- **m3** : les comptes du § 6 D2 de `lot-l3-1.md` étaient ceux du site venu à n'importe quel moment ; recomptés sur
  `verif-carmin-l3-1.jsonl` (`siteMurCiterne` avant le tic 3 600) et corrigés en note dans ce paragraphe.

### 1.4 Les sondes (`tools/sondes/`, décisions 78 f et 86 j)

- `mutations-l32.mjs` : 19 mutations (P1 à P12 sur le Scripté ; M1, M2, M3, M3b, M4, M5 et m1 sur l'outil), jouées
  une à une dans une copie jetable du dépôt (`node tools/sondes/mutations-l32.mjs <copie>`), chacune contre les essais
  qui la nomment. Fumée : refus sans copie, refus du dépôt lui-même.
- `carmin-l32.mjs` : joue le Scripté sur une graine et, tous les `--pas` tics, écrit les cellules du joueur et de Carmin,
  le stock de P et sa part en Citerne, les cellules de la Citerne, N de C1 et C2, et pour le joueur et Carmin le cran,
  la demande et la permise de chaque colonie (`SU_DEMANDE_DER`, `SU_PERMISE_DER`), puis les événements (site mûr,
  organe actif ou étiolé, raid annoncé, intervention ; depuis de45efb, la faim du cœur, les corps déliés de 10 cellules
  ou plus et Rendre). Fumée : une graine sur peu de tics, code 2 sur argument faux.

## 2. État des critères

| Critère | État | Ce que la tâche 2 en fait |
|---|---|---|
| J3-64 | en cours | **mesuré : 0 victoire sur 10** (stockInsuffisant 10), S* 36,6 P ; `--prochain` : directeur (§ 6 D1) |
| J3-70 | en cours | non jugé (le verdict le dit absent : il demande `complet`, `naif`, `aleatoire`, `inerte` sur les graines de vérification) ; tâche 3 |
| J3-71 | en cours | avant-goût : `sansCiterne` 0 victoire sur 10, stock moyen 42,4 P ; `cueillirSansCiterne` 0 sur 10, 19,5 P ; la nécessité ne se montre pas tant que le Scripté complet perd (§ 6 D4) ; tâche 3 |
| J3-84 | en cours | aucun levier joué : aucune condition du § 3.1 ne tient (§ 6 D1) |

`criteres.json` : valeurs de J3-64 et J3-71 complétées (commit, relevé) ; états inchangés ; `criteres.md` rendu par
`node tools/verif-j3.mjs --criteres-md`.

## 3. Non fait

- **J3-64** : le Scripté ne gagne aucune graine (§ 5.1) ; cause mesurée au § 5.2 ; ce qui reste relève du directeur
  (§ 6). Aucun levier joué, aucune donnée du lieu changée (`carmin.json` intact).
- **Glouton** : J3-36 attend « le Glouton échoue 10 sur 10 » ; `politique-glouton.js` n'existe pas (lot R10). Non joué.
- **Jardinier gagne** : non tenu ; le jardinier perd 10 sur 10, identique au complet (§ 5.1), faute de raid.
- **Ambition** (§ 3.1, étape « ambition ») : aucune commande ne la porte ; sautée (écart E2).
- La vérification, le gradient et la nécessité (tâche 3) : J3-70, J3-71 sur les graines 1 à 20, la Poussée (décision 66).
- La politique écran et `LU` (tâche 4).
- Aucune notion de commande neuve, donc rien à `NOTION_DE_COMMANDE` ni à la case A1 (8).

## 4. Écarts

- **E1, gisement caché.** Le § 3.1 dit « Appel sur C1 » ; C1 est cachée au tic 0. **Choix** : Appel d'étendue au centre
  de sa tache, remplacé par un Appel de gisement quand C1 est révélée sous l'épingle (essais (2) et (3)).
- **E2, ambition sautée.** Aucune commande ne porte l'ambition ; le Scripté ne fait rien à cette étape.
- **E3, Citerne près d'une colonie.** Le § 3.1 parle d'une empreinte de Citerne ≤ 8 cellules ; la taille de l'empreinte
  n'est pas lisible dans la trame (champ 41). **Choix** : le premier site mûr qui offre la Citerne à ≤ 12 cellules d'une
  colonie révélée, ou n'importe lequel après le tic 3 000 (essai (5) ; mutations P3, P4).
- **E4, nouveau vœu après étiolement.** Le § 3.1 ne dit rien d'une Citerne étiolée ; **Choix** : la vouer de nouveau
  (mutation P5).
- **E5, « à t ».** Le Scripté décide sur la trame du tic t − 1 ; « pousser à t_A + 180 » est lu comme la décision dont
  le tic suivant est ≥ t_A + 180 (`vue.tic + 1 >= tA + 180`) ; de même pour mordre (essai (6) ; mutation P6).
- **E6, numéros.** Gisements de la trame, de `retenue`, de `gisementAtteint` et de `gisementRevele` : numéro du lieu ;
  `AN_CIBLE` de l'annonce de l'antibiotique et `populationColonie` : numéro du monde (lieu + 1). P1 (la cible lue sans
  − 1) est prise par l'essai (4) ; m1 corrige la lecture de `c2Revele` dans l'outil.

## 5. Mesures (conteneur, 4 cœurs partagés, `nice -n 19`, sous charge)

### 5.1 Relevé, graines 1 à 10

Commandes : `nice -n 19 node tools/verif-carmin.mjs --variante complet,sansParade,jardinier --graines 1-10 --essai l3-2
--sortie …` et `--variante sansCiterne,cueillirSansCiterne` (deux processus), lignes réunies dans
`docs/v2/j3/verif-carmin-l3-2.jsonl` ; 50 parties, 638,5 s de calcul sous charge. Stock de P compté au tic 7 200 :

| Graine | complet | sansParade | jardinier | sansCiterne | cueillirSansCiterne | N de C1 / C2 (complet) |
|---|---|---|---|---|---|---|
| 1 | 0,6 | 0,6 | 0,6 | 6,8 | 18,3 | 117,0 / 120,0 |
| 2 | 78,4 | 78,4 | 78,4 | 72,8 | 6,1 | 80,1 / 80,6 |
| 3 | 42,4 | 42,4 | 42,4 | 37,0 | 18,7 | 80,0 / 0,0 |
| 4 | 0,3 | 0,3 | 0,3 | 1,0 | 18,2 | 119,5 / 120,0 |
| 5 | 12,2 | 12,2 | 12,2 | 11,8 | 18,4 | 112,1 / 120,0 |
| 6 | 9,2 | 9,2 | 9,2 | 0,5 | 1,5 | 92,4 / 120,0 |
| 7 | 77,4 | 77,4 | 77,4 | 73,4 | 36,7 | 80,1 / 80,6 |
| 8 | 36,6 | 36,6 | 36,6 | 73,6 | 34,7 | 83,8 / 80,5 |
| 9 | 78,8 | 78,8 | 78,8 | 73,5 | 18,3 | 80,1 / 80,5 |
| 10 | 36,6 | 36,6 | 36,6 | 73,3 | 24,5 | 91,6 / 80,5 |

Toutes les parties sont perdues par `stockInsuffisant` ; 0 raid dans les 50. `node tools/verif-carmin.mjs --verdict
docs/v2/j3/verif-carmin-l3-2.jsonl` (code 1) : J3-64 0 sur 10, S* 36,58 P, part en Citerne 0,297, antibiotique 0,
C2 prise 0, Citerne tardive 0,1, raids 0 ; événements (médiane du tic, présents sur 10) : C1 atteinte 574 (10),
Retenue acceptée 750 (10), C2 atteinte 3 159 (5), site mûr qui offre la Citerne 2 219 (10), Citerne active 2 729 (10),
raid annoncé (0), lieu gagné (0). `--prochain` (code 0) : `{"action":"directeur","raison":"J3-64 manque (0/10,
stockInsuffisant 10) : aucune condition de levier du § 3.1 ne tient (S* 36.6 P, antibiotique 0 %, C2 prise 0 %,
Citerne tardive 10 %)"}`.

### 5.2 Pourquoi le stock manque (relevé par ronde et `tools/sondes/carmin-l32.mjs`)

Trois familles de graines :

- **C2 jamais atteinte (graines 1, 4, 5, 6)** : C2 reste à 120 ; le corps fond à 37 à 52 cellules, le stock tombe vers 0.
  Le Scripté n'arrive pas à tenir C2 avec une seule colonie et la Citerne à nourrir.
- **C2 tuée (graine 3)** : `node tools/sondes/carmin-l32.mjs --graine 3 --pas 600` : au tic 3 600, le joueur a C2 au
  cran 2, non tenue (demande 5,09) ; Carmin tient C2 au cran 1, demande 8,93, permise 4. N de C2 : 55,7 → 25,5
  (tic 4 200) → 3,1 (4 800) → 0. Deux preneurs à 4 P par pouls chacun dépassent la repousse la plus forte d'une colonie
  (r K / 4 = 0,15 × 120 / 4 = 4,5 P par pouls). Citerne de 23 cellules, part 36 à 51 %, stock final 42,4 P.
- **Deux colonies tenues (graines 2, 7, 8, 9, 10)** : au relevé par ronde, le revenu de P vaut exactement 8,00 P par
  pouls à la ronde 4 (graines 2, 7 et 9) : deux Retenues au cran 1 (4 P chacune), le plafond du cahier. Le stock plafonne :
  sans Citerne 72,8 à 73,6 P à ces graines (le cahier prévoit S* sans Citerne 80,8 P), avec une Citerne 77,4 à 78,8 P.
  La part en Citerne à la fin est de 29 %, 17 % et 24 % (graines 2, 7, 9), sous le f ≥ 0,39 du calcul de nécessité du
  cahier (SPEC, partie 4, « calcul de nécessité »). Graine 9 (`--graine 9`) : Citerne de 15 cellules, part 24 à 29 %,
  demande du joueur ≈ 17,7 P par pouls contre une permise de 4 par colonie ; d'autres sites mûrs offrent la Citerne aux
  tics 3 479, 4 259, 6 659 et 6 899, non voués (le § 3.1 ne parle que d'une Citerne).
- **Graines 8 et 10, le corps délié** (`node tools/sondes/carmin-l32.mjs --graine=8`, puis `--graine=10`, après le
  commit de45efb qui relève aussi la faim du cœur et les corps déliés) : graine 8, stock 77,66 P au tic 5 400, faim du
  cœur 0 au tic 5 819, un corps de **104 cellules délié** au tic 5 899, stock 36,47 P au tic 6 000 puis 36,57 et 36,58 aux
  tics 6 600 et 7 200, alors que les deux Retenues reçoivent encore leurs 4 P par pouls (permise 4 sur C1 et C2 aux tics
  6 600 et 7 200). Graine 10 : stock 77,41 P au tic 5 400, un corps de **112 cellules délié** au tic 5 719 (aucune faim
  du cœur juste avant : la dernière est au tic 3 839), puis 77 cellules au tic 6 799 ; stock 36,44, 36,64 et 36,57 P aux
  tics 6 000, 6 600 et 7 200. Aucun Rendre dans ces deux parties (`commandes` du relevé : aucun `rendre`). Lecture :
  `stockCompte` ne compte que le corps relié à un cœur non provisoire ; la part déliée, avec la colonie qu'elle tient,
  sort du compte, et le stock retombe à l'équilibre d'une colonie seule (4 P par pouls sous une perte de 9,9 % par pouls :
  ≈ 40 P ; 36,5 P mesurés). Sans Citerne, ces deux graines finissent à 73,6 et 73,3 P : la coupure n'y vient pas avant le
  tic 7 200. Pourquoi le corps se délie (la faim du cœur à la graine 8, rien de relevé à la graine 10) n'est **pas
  établi** ; c'est la piste côté Scripté la plus nette (§ 6 D7).
- **Aucun raid** : la prise de Carmin à la ronde 4 monte jusqu'à 12,4 P (graine 3) et 9,1 P (graine 6), mais aucun raid
  n'est annoncé. `candidatRaid` (`src/logique/rivales/carmin.js`) demande, entre autres, la ronde `desRonde` (3) ou
  après, trois jetons libres, les notions appel, poussée, morsure et coupe ouvertes, et un Pont du joueur isolé à portée
  de Carmin qui sert un gisement. Laquelle manque n'est **pas mesuré** ici ; la parade n'a donc jamais joué, d'où
  `sansParade` et `jardinier` identiques au complet.

### 5.3 Ce que le Scripté ne peut pas changer

Avec le Scripté tel que le § 3.1 l'écrit (Retenue au cran 1, une Citerne), le revenu plafonne à 8 P par pouls et le
stock à ≈ 73 P sans Citerne (mesuré) ; la Citerne mesurée garde 17 à 51 % du stock, et le gain qu'elle donne est au
plus 6 P (graine 9 : 78,8 contre 73,5). Une variante de brouillon (plusieurs Citernes), jouée hors dépôt, n'a gagné
aucune graine ; ses chiffres ne sont pas cités (aucune sonde versée). Le cran 2 n'est pas permis par le § 3.1 sur une
colonie tenue à deux (option `cran` pour la tâche 3).

### 5.4 Mutations (`tools/sondes/mutations-l32.mjs`)

`nice -n 19 node tools/sondes/mutations-l32.mjs <copie jetable de d823d1a>` : **19 sur 19 prises**, 239 s réel sous
charge, code 0. Les essais qui échouent sous chaque mutation :

| Mutation | Échecs | Pris par |
|---|---|---|
| P1 antibiotique lu sans − 1 | 1 sur 10 | politique-carmin (4) |
| P2 C2 et G3 avant C1 tenue | 2 sur 10 | (2), (3) |
| P3 seuil de la Citerne loin à 6:00 | 1 sur 10 | (1) (constantes) |
| P4 distance de colonie à 15 | 1 sur 10 | (1) (constantes) |
| P5 Citerne étiolée comptée vivante | 1 sur 10 | (5) |
| P6 pousser à t_A + 120 | 1 sur 10 | (1) (constantes) |
| P7 Morsure sur la cellule la plus loin | 1 sur 10 | (6) |
| P8 détour du côté de Carmin | 1 sur 10 | (7) |
| P9 rendre avant 9:00 | 1 sur 10 | (8) |
| P10 pioche hors des fins de pouls ignorée | 1 sur 10 | (9) |
| P11 Retenue sur une colonie non tenue | 1 sur 10 | (4) |
| P12 jardinier qui pare | 3 sur 10 | (1), (6), (7) |
| M1 signe du revenu de P | 1 sur 14 | verif-carmin (2) ter |
| M2 levier 3 avant le 2 | 1 sur 14 | (5) quater |
| M3 `porteeAvant` figée | 1 sur 14 | (2) ter |
| M3b `rP` et `rS` figés | 1 sur 14 | (2) ter |
| M4 `c1Atteint` lu sur C1 + 1 | 1 sur 14 | (2) ter |
| M5 `c2Tenu` lu sur C1 | 1 sur 14 | (5) ter |
| m1 `c2Revele` lu sur C2 + 1 | 1 sur 14 | (2) ter |

P3, P4 et P6 ne sont prises que par l'essai des constantes (1) : aucune partie jouée ne les distingue.

## 6. Au directeur

- **D1, J3-64 hors d'atteinte du Scripté du § 3.1.** 0 sur 10, S* 36,6 P, au plus 78,8 P. `--prochain` : directeur ;
  aucune condition de levier ne tient. Le levier 1 donnerait un seuil entier de 90 à 100 sous 0,9 × S* = 32,9 P : il n'a
  aucune valeur (`quantiteLevier1`). Les causes mesurées (§ 5.2) sont du côté des règles et des données : revenu plafonné
  à 8 P par pouls par deux Retenues au cran 1, S* sans Citerne mesuré ≈ 73 P (le cahier dit 80,8), part en Citerne 17 à
  29 % quand deux colonies sont tenues (le cahier demande f ≥ 0,39). Baisser le seuil ne suffit pas : aux graines où deux
  colonies sont tenues, le complet finit à 77,4 à 78,8 P et `sansCiterne` à 72,8 à 73,6 P ; aucun seuil ne fait gagner
  l'un en faisant perdre l'autre avec la marge du cahier (1,1 × 73,6 = 81 P > 78,8 P). *Propositions*, à décider avant
  toute nouvelle mesure, chacune par le registre (J3-84) : (b) relever ce que la Retenue permet au cran 1, ou permettre
  le cran 2 sur une colonie que le joueur tient seul ; (c) une Citerne plus grande, ou plusieurs, pour que f atteigne
  0,39 ; puis (a) le seuil, rejugé sur les nouvelles mesures. Je recommande de mesurer (b) et (c) avant (a).
- **D2, co-extraction de C2 par Carmin.** À la graine 3, Carmin tient C2 au cran 1 (4 P par pouls) pendant que le joueur
  y prend aussi ; la somme dépasse la repousse la plus forte (4,5 P par pouls) et C2 meurt (§ 5.2). *Proposition* : que
  la Retenue de Carmin baisse quand un autre preneur est sur la colonie, ou que la règle soit écrite (règle de rivale,
  décision du directeur).
- **D3, raids absents.** 0 raid sur 50 parties malgré une prise de 9 à 12 P à la ronde 4 ; la condition manquante n'est
  pas établie (§ 5.2). `raids.desRonde` est une règle du directeur (L3-1, D1). *Proposition* : une sonde de
  `candidatRaid` condition par condition à la tâche 3, avant tout changement de `desRonde`.
- **D4, J3-71 et la nécessité.** `sansCiterne` perd 10 sur 10 (moyen 42,4 P ≤ 85) et `cueillirSansCiterne` 10 sur 10,
  mais le complet perd aussi : la nécessité de la Citerne n'est pas montrée. Aux graines 8 et 10, le complet finit même
  sous `sansCiterne` (36,6 contre 73,6 et 73,3 P), par le corps délié (§ 5.2, D7).
- **D5, Glouton et jardinier (J3-36).** Le Glouton n'existe pas (R10) ; le jardinier ne gagne pas (10 sur 10 perdues,
  identique au complet, faute de raid). Rien n'est jugeable tant que D1 et D3 restent ouverts.
- **D6, écarts du Scripté** (§ 4, E1 à E5) : à confirmer, surtout E3 (l'empreinte de la Citerne illisible dans le
  champ 41 : *proposition*, une colonne de taille d'empreinte, lot d'interface).
- **D7, le corps délié (graines 8 et 10, § 5.2)** : la perte mesurée la plus nette qui pourrait venir du jeu du
  Scripté et non des données (la cause n'est pas établie). *Proposition* : à la tâche 3, une sonde de la topologie (ce que porte la branche déliée) et, si
  la cause est le Scripté, une étape qui garde le corps relié (Appel de renfort sur la branche, ou Déplacer le cœur) ;
  elle ne suffirait pas seule à J3-64 : les deux graines finiraient au mieux vers 77 P comme les graines 2, 7 et 9.

## 7. Suite complète, vérificateur, registres

- `nice -n 19 node --test --test-concurrency=2 "tests/**/*.test.mjs"` (la suite de `npm test`, à deux fichiers à la
  fois pour tenir sous deux processus lourds ; 2 831 s réel, sous charge ; lancée à 4fec6d3 + d823d1a, les fichiers
  `tests/outils-diagnostic.test.mjs` et `tools/sondes/carmin-l32.mjs` étant déjà à f03d50b et de45efb quand la suite
  les a joués) : **2 562 essais, 2 556 passent, 6 échouent**, les six de la dette nommée : n° 522 et 523 (coupe de tronc
  contournée, vraie boucle), 642 (exploration clairsemée), 644 et 645 (les deux famines du tiers lointain), 2353
  (« trésor : à deux nutriments … base de non-régression prise à 05807ab »). Aucun échec intermittent d'allocation R2.
  Les essais du lot passent : `tests/politique-carmin.test.mjs` (10), `tests/verif-carmin.test.mjs`, les fumées de
  `mutations-l32.mjs` et `carmin-l32.mjs` (rejouée seule après de45efb : 1 sur 1).
- `nice -n 19 npm run verifier` : code 0 (« recalages : 1 lieu livré, 0 clé changée, toutes inscrites » ;
  « vérification : 231 fichiers, syntaxe correcte »).
- Registres : `criteres.json` (J3-64, J3-71 : valeurs, commit, relevé ; états inchangés) et `criteres.md` rendu par
  `node tools/verif-j3.mjs --criteres-md` ; `node tools/verif-j3.mjs --registre` : ok, 114 critères ; `taches.md`
  (ligne L3-2 ; `node tools/verif-j3.mjs --taches` : ok, aucune violation, attente « aucune contre-épreuve inscrite ») ;
  `batteries/budget.md` (ligne « L3 (tâche 2) » : aucun run, 0 heure-cœur au plafond ; le relevé, 638,5 s de calcul sous
  charge, ≈ 0,18 heure-cœur au conteneur).
- Relevé versé : `docs/v2/j3/verif-carmin-l3-2.jsonl` (50 lignes). Aucune poussée vers `essais/**` ni `batteries/**` ;
  `j3` poussée à la fin.
