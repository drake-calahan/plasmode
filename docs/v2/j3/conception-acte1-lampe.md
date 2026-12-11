# Passe de conception de l'acte I : La lampe et la campagne 3

Tâche P0-2 du J3 (cahier du J3, § 0.8, décision 2). C'est une proposition au directeur. Aucune ligne de `j3` n'est
modifiée. Les essais sont sur la branche `essais/lampe-3`, partie de b63cc08 (la tête de départ de `j3`). Chaque
changement de règle ou de données y est un patch par variables d'environnement, appliqué dans une copie jetable sur
GitHub Actions. Rien n'est fusionné. La refonte retenue passe par une décision du directeur, puis par une tâche de `j3`
avant L3 (décision 2).

## 0. En bref

- **Retenue pour (h) : la variante S8.** F6 passe de (10, 43) à (46, 64). Un gisement sans tache ne se révèle qu'à une
  exploratrice (Curiosité ≥ 1, à 16 cellules au plus de son centre). L'objectif devient « toucher F6, puis tenir F3
  après 4 320 ». Le Scripté gagne une parade, le garde-manger.
- **Sur 100 graines, S8 tient tous les seuils.** J2-38 10/10, 90/100 avant 6 000, médiane 4 700 ; ruée 80/100 ; (a)
  100/100 ; (b) 94/100 ; J2-15 sans parade 0,345, avec 0,003.
- **La campagne 3 reste perdue sous S8** : plusDeCoeur à 5 743. Elle n'est gagnée qu'avec la succession (g), à 6 840
  sous S8S.
- **La famine autour de F3 ne sert à rien de mesurable.** Le disque de 20 cellules autour de F3 donne S4 ; sur 500
  parties appariées, S4 et S8 ne diffèrent que sur 2 parties de la ruée. Globale, la famine coûte au Scripté 14 à 20 %
  (J2-15) et ne retarde la Curiosité 0 que de 3 % environ. Elle n'est pas proposée.
- **(g) La succession** sauve toutes les défaites plusDeCoeur du Scripté. C'est 5 parties sur 100 sous la base comme sous
  S8, et la campagne 3. Elle ne change ni la ruée, ni la Curiosité 0, ni le novice privé. Elle ne peut pas se mesurer
  sur Trois cœurs, qui n'existe pas encore (§ 6). Je propose de la prendre pour les seuls lieux de l'acte I, et je
  propose la mesure du lot L qui dira si elle peut aller plus loin.
- **Coût** : 3,84 heures-cœur de GitHub Actions sur les 12 permises (8 courses, § 8). Le conteneur n'a joué que des
  sondes et des parties isolées, sous charge.

## 1. La demande et ce que la mesure a changé

La décision 2 porte les deux pistes de la décision 89 du J2.

- **(g)** Quand meurt le dernier cœur, un cœur provisoire lui succède. C'est à arbitrer avec le relais de Trois cœurs :
  une succession gratuite à l'acte I n'est prise que si elle ne vide pas le relais de son prix.
- **(h)** F6 devient le garde-manger de l'attente : sans tache, à portée d'exploratrice du point d'attente, hors de portée
  du corps qui attend. La lampe porte en plus une famine autour de F3.
- **Seuils** : (a) Curiosité 0 perd, ou gagne au moins 10 % plus tard, sur 18 graines sur 20 ; (b) F6 est tenu pendant
  la première lampe dans au moins 50 % des parties du Scripté.
- **Garde-fous de la décision 89** :
  - J2-38 : le Scripté gagne les graines 1 à 10 avant 6 000.
  - ruée : perd, ou gagne au moins 10 % plus tard, sur 16 graines sur 20.
  - J2-15 : le coût sans parade vaut au moins le double du coût avec parade, et le coût avec parade est au plus 20 %.

Deux constats de mesure ont écarté la lettre de la piste (h).

1. **« À portée d'exploratrice, hors de portée du corps » ne se distingue pas avec les règles du J2.**
   - Toute cellule qui naît révèle les gisements à RAYON_REVELATION = 60 (unités chanfrein, environ 12 cellules), quelle
     que soit la Curiosité (src/logique/sol.js, l. 209).
   - Une exploratrice est une pointe du corps, élue à raison d'une par bloc de 16 × 16. Elle ne croît que si
     gExploratrice > 0 (Curiosité ≥ 1).
   - Mes sondes au conteneur (8 graines, sous charge) placent les exploratrices aux bouts du corps : autour du cœur, le
     long de la route x ≈ 55 à 62, et à la pointe qui attend. La Curiosité 1 ou 2 ne déplace la frontière révélée que de
     1 à 3 cellules par rapport à la Curiosité 0. L'arc sud-ouest (45 à 50, 81 à 87) est révélé à la Curiosité 1 dans 3
     à 6 graines sur 8, contre 0 à 1 à la Curiosité 0, mais seulement vers le tic 4 200.
   - Conséquence : partout où le Scripté révèle F6, la Curiosité 0 le révèle aussi. Les variantes H1 à H3, P1 à P5 et
     P8 le montrent : (a) y vaut au plus 5 sur 20.
2. **Une famine n'apprend pas à explorer.**
   - Famine globale, F6 exempté (H3, P1, P8) : le Scripté paie 14 à 15 % au J2-15. La Curiosité 0 ne perd que 3 % de
     temps (médiane 5 030 contre 4 880 sous P8), si bien que (a) vaut 4 sur 20.
   - Famine sur un disque autour de F3 : sans effet mesurable (S4 contre S8, § 3).

D'où les deux règles proposées. Elles remplacent ce que la piste attendait d'une portée et d'une famine.

- **La révélation par l'exploratrice.** C'est le sens de « sans tache » : la tache manque, seule une exploratrice trouve
  le gisement.
- **L'objectif qui exige F6.** Sans lui, la Curiosité 0 gagne 37 parties sur 40 sous S7 : un F6 qu'elle ne voit pas ne
  lui manque pas.

## 2. Le moteur des essais

C'est le moteur du J2 (décision 90 g du J2), repris sur `essais/lampe-3`.

| Fichier | Rôle |
|---|---|
| `.github/workflows/essais.yml` | Une tâche de matrice par `essais/jobs/*.sh`, 20 à la fois, Node 22. Le résumé est publié en lignes « @@ » du journal. |
| `.github/workflows/verification.yml` | `branches-ignore: ['essais/**']`, pour que la vérification ne tourne pas sur les essais. |
| `essais/outils/patch-lampe3.py` | Patchs par variables, appliqués à une copie fraîche (src et tools/verif-lampe.mjs). |
| `essais/outils/lampe3.sh`, `reduire-lampe3.cjs` | Joue `tools/verif-lampe.mjs --variante <bras>` sur les graines, en 4 tranches, puis écrit une ligne par partie. |
| `essais/outils/campagne3.sh` | `tools/journaux-j2.mjs --campagne --graine <g>` sous les patchs, puis écrit une ligne par lieu. |
| `essais/outils/jobs-lampe3.sh` | Écrit les tâches d'une vague. |
| `essais/outils/bilan-lampe3.mjs` | Verdict par essai : J2-38, ruée, (a), (b), J2-15, novice privé. Son essai `tests/essais-lampe3.test.mjs` a été écrit d'abord et vu en échec (commit dd22b69, module absent). |

Les variables utilisées dans ce document :

- `F6P=x,y` : place de F6.
- `FAM=g|r` : famine pendant chaque lampe qui brûle (tEffet < tic ≤ fin). L'absorption vaut 0 sur toutes les cellules
  du joueur (g) ou sur le disque de rayon r autour du centre de la lampe ; F6 est exempté.
- `SF6=d` : le garde-manger du Scripté, à d cellules au plus du point d'attente (§ 7 c).
- `SF6T=1` : le garde-manger continue après l'extinction tant qu'aucun gisement qu'il a appelé n'a été tenu.
- `SCUR=2` : Curiosité 2 de l'étape 4 à l'extinction.
- `LDUREE=t` : durée de la lampe, avec « apres » = 3 600 + t.
- `EXPL=r` : F6 ne se révèle plus par les cellules nouvelles. Il se révèle quand une cellule élue du joueur se trouve à
  r cellules au plus de son centre, gExploratrice > 0.
- `OBJF6=1` : F6 tenu (TENU_MIN, 8 cellules) avant 4 320. `OBJF6=2` : F6 touché, c'est-à-dire une cellule reliée à un
  cœur non provisoire, à un tic quelconque avant la victoire.
- `SUCC=1` : avant la défaite plusDeCoeur, le premier cœur provisoire passe à `provisoire = 0`.

« F6 tenu pendant la première lampe » (b) se compte avec la mesure du J2 : `gisementTenu`, une cellule d'un corps à cœur
sur F6, à un tic de la lampe (3 601 à 4 320). Le relevé porte le nombre de ces tics, de 0 à 720.

## 3. Les variantes et leurs résultats par bras

Bras : Scripté complet, sans parade (J2-15), ruée, Curiosité 0 (`force0`), novice privé (`prive`). « nm » : non mesuré
dans cette course. Les médianes sont prises sur les parties gagnées.

| Variante | Changement (variables) | Graines | J2-38 (1-10 / avant 6 000 / médiane) | Ruée | (a) | (b) | J2-15 sans / avec | Privé gagne | Campagne 3 | Course |
|---|---|---|---|---|---|---|---|---|---|---|
| R0 (base) | aucun | 1-20 | 10/10, 20/20, 4 595 | 16/20 | 1/20 (gagne 19, méd. 4 630) | 0/20 | 0,351 / 0,006 | 3/20 | perdue, pC 5 614 | 48737160927 |
| R0 | aucun | 1-100 | 10/10, 91/100, 4 660 | 84/100 | nm | 0/100 | nm / 0,011 | nm | | 48739080698 |
| G1 | SUCC=1 | 1-20 | 10/10, 20/20, 4 595 | 16/20 | 1/20 | 0/20 | nm / 0,006 | nm | **gagnée 6 810** | 48737160927 |
| G1 | SUCC=1 | 1-100 | 10/10, 93/100, 4 675 | 85/100 | nm | 0/100 | nm / 0,010 | nm | | 48739080698 |
| H1 | F6P=45,82 FAM=g SF6=20 | 1-20 | 9/10, 17/20, 5 000 | 15/20 | 4/20 | 5/20 | 0,491 / 0,307 | 2/20 | perdue, pC 5 664 | 48737160927 |
| H2 | H1 + SCUR=2 LDUREE=960 | 1-20 | 5/10, 10/20, 5 270 | 16/20 | 4/20 | 5/20 | 0,602 / 0,500 | 2/20 | perdue, pC 5 807 | 48737160927 |
| H3 | F6P=46,70 FAM=g SF6=20 | 1-20 | 10/10, 20/20, 4 690 | 15/20 | 2/20 | 19/20 | 0,421 / 0,151 | 7/20 | perdue, pC 5 357 | 48737160927 |
| H3S | H3 + SUCC=1 | 1-20 | 10/10, 20/20, 4 690 | 15/20 | 2/20 | 19/20 | nm / 0,151 | nm | **gagnée 5 360** | 48738193034 |
| P1 | EXPL=12 F6P=46,70 FAM=g SF6=20 | 1-20 | 10/10, 20/20, 4 860 | nm | 5/20 | 16/20 | nm / 0,144 | nm | | 48738193034 |
| P2 | P1 avec EXPL=16 | 1-20 | 10/10, 20/20, 4 860 | nm | 5/20 | 16/20 | nm / 0,143 | nm | | 48738193034 |
| P3 | EXPL=12 F6P=45,60 FAM=g SF6=20 | 1-20 | 10/10, 20/20, 4 945 | nm | 3/20 | 17/20 | nm / 0,246 | nm | | 48738193034 |
| P4 | EXPL=16 F6P=44,76 FAM=g SF6=20 | 1-20 | 8/10, 14/20, 4 880 | nm | 3/20 | 17/20 | nm / 0,260 | nm | | 48738193034 |
| P5 | P1 + SCUR=2 | 1-20 | 9/10, 18/20, 4 715 | nm | 5/20 | 18/20 | nm / 0,140 | nm | | 48738193034 |
| P6 | P2 + OBJF6=1 | 1-20 | 2/10, 4/20, 4 520 | nm | 20/20 | 16/20 | nm / 0,143 | nm | | 48738193034 |
| P7 | EXPL=16 F6P=45,60 FAM=g SF6=20 OBJF6=1 | 1-20 | 1/10, 3/20, 4 470 | nm | 20/20 | 19/20 | nm / 0,236 | nm | | 48738193034 |
| P8 | EXPL=16 F6P=46,64 FAM=g SF6=20 | 1-20 | 10/10, 20/20, 4 880 | 16/20 | 4/20 (méd. 5 030) | 18/20 | 0,442 / 0,146 | 3/20 | perdue, pC 5 825 | 48738193034, 48739080698 |
| Q1 | P8 + OBJF6=2 SF6T=1 | 1-20 | 10/10, 20/20, 4 880 | 16/20 | 20/20 | 18/20 | 0,444 / 0,170 | 0/20 | perdue, pC 5 672 | 48739080698 |
| Q1 | idem | 1-100 | 10/10, 90/100, 4 895 | **62/100** | 100/100 | 84/100 | 0,428 / **0,203** | 1/100 | | 48739755456 |
| Q1S | Q1 + SUCC=1 | 1-100 | 10/10, 95/100, 4 910 | **63/100** | 100/100 | 84/100 | 0,428 / **0,208** | 1/100 | **gagnée 6 940** | 48739755456 |
| Q2 | EXPL=12 F6P=46,70 FAM=g SF6=20 OBJF6=2 SF6T=1 | 1-20 | 9/10, 19/20, 4 850 | 15/20 | 20/20 | 16/20 | 0,447 / 0,163 | 0/20 | perdue, pC 5 718 | 48739080698 |
| Q3 | Q2 sans EXPL | 1-20 | 10/10, 20/20, 4 700 | nm | 1/20 | 19/20 | nm / 0,141 | nm | | 48739080698 |
| Q4 | P8 + LDUREE=1080 | 1-20 | 6/10, 14/20, 5 130 | 18/20 | 12/20 | 18/20 | nm / 0,316 | nm | | 48739080698 |
| S1 | EXPL=16 OBJF6=2 SF6T=1 F6P=45,60 FAM=g SF6=22 | 1-40 | 6/10, 24/40, 4 950 | 27/40 | 40/40 | 15/40 | 0,446 / 0,245 | 0/40 | | 48740766365 |
| S2 | idem, F6P=42,66 SF6=20 | 1-40 | 10/10, 33/40, 5 050 | 28/40 | 40/40 | 27/40 | 0,430 / 0,254 | 0/40 | | 48740766365 |
| S3 | idem, F6P=48,58 SF6=20 | 1-40 | 8/10, 35/40, 4 785 | 32/40 | 35/40 | 37/40 | 0,418 / 0,183 | 0/40 | | 48740766365 |
| S4 | EXPL=16 OBJF6=2 SF6T=1 F6P=46,64 FAM=20 SF6=20 | 1-100 | 10/10, 90/100, 4 700 | 80/100 | 100/100 | 94/100 | 0,345 / 0,003 | 0/100 | perdue, pC 5 743 | 48741313971 |
| S4S | S4 + SUCC=1 | 1-100 | 10/10, 92/100, 4 710 | 82/100 | 100/100 | 94/100 | 0,341 / 0,003 | 0/100 | **gagnée 6 790** | 48741313971 |
| S5 | S1 avec FAM=20 | 1-40 | 8/10, 30/40, 4 660 | 29/40 | 40/40 | 27/40 | 0,328 / 0,001 | 0/40 | | 48740766365 |
| S6 | S4 avec FAM=14 | 1-40 | 10/10, 38/40, 4 630 | 34/40 | 40/40 | 38/40 | 0,353 / 0,005 | 0/40 | | 48741313971 |
| S7 | S4 sans OBJF6 ni SF6T | 1-40 | 10/10, 38/40, 4 630 | 34/40 | **4/40** (gagne 37, méd. 4 630) | 38/40 | 0,354 / 0,009 | 12/40 | | 48741313971 |
| **S8** | **EXPL=16 OBJF6=2 SF6T=1 F6P=46,64 SF6=20 (sans famine)** | **1-100** | **10/10, 90/100, 4 700** | **80/100** | **100/100** | **94/100** | **0,345 / 0,003** | **0/100** | perdue, pC 5 743 | 48742522264 |
| **S8S** | **S8 + SUCC=1** | **1-100** | **10/10, 92/100, 4 710** | **82/100** | **100/100** | **94/100** | **0,341 / 0,003** | **0/100** | **gagnée 6 840** | 48743097383 |

R0 sur 100 graines retrouve la contre-épreuve du J2 (cahier du J3, § 0.1). Le Scripté gagne 93 parties sur 100 et la
ruée 39 sur 100 ; la ruée perd ou gagne au moins 10 % plus tard 84 fois sur 100.

Ce que disent les familles de variantes :

- **H1 à H3** (F6 près du point d'attente, révélation ordinaire, famine globale) : la Curiosité 0 voit F6 comme le
  Scripté et gagne au plus 2 % plus tard ; (a) vaut au plus 4 sur 20. Une lampe plus longue (H2) casse J2-38 et J2-15.
  H3 donne (b) à 19 sur 20, mais la ruée manque d'une graine (15 sur 20).
- **P1 à P5, P8** (révélation par l'exploratrice, sans objectif) : (b) vaut 16 à 18 sur 20. Mais la Curiosité 0 gagne
  quand même 20 sur 20, 3 % plus tard : (a) vaut 3 à 5 sur 20.
- **P6, P7** (OBJF6=1, F6 tenu à 8 cellules avant 4 320) : (a) vaut 20 sur 20, mais le Scripté perd J2-38. Sous P6, il touche F6
  pendant la lampe dans 16 graines sur 20 (dès 3 600 dans 9). Pourtant, l'objectif n'est rempli que dans 4 graines : il
  manque les 8 cellules de TENU_MIN reliées au cœur avant 4 320.
- **Q1, Q2** (OBJF6=2 et garde-manger poursuivi) : tout tient sur 20 graines pour Q1. Sur 100 graines, la ruée tombe à 62
  sur 100. F6 en (46, 64), à 19,4 cellules de F3, nourrit pendant toute la lampe la ruée assise sur F3 (100 parties sur
  100). La famine globale, elle, ralentit le Scripté : J2-15 avec parade vaut 0,203.
- **S1 à S3** (F6 plus loin de F3) :
  - S1 (45, 60) : F6 se révèle ou se tient trop tard pour le Scripté (J2-38 6/10, (b) 15/40), et la ruée ne passe pas
    (27/40).
  - S2 (42, 66) : la ruée ne passe pas (28/40), et J2-15 avec parade vaut 0,254.
  - S3 (48, 58), à 9 cellules de la route : la Curiosité 0 touche F6 sans l'avoir vu dans 5 parties sur 40 et gagne ;
    (a) tombe à 35/40, et J2-38 à 8/10.
- **S4, S6, S8** (F6 en 46,64, famine sur un disque de 20, de 14, ou aucune) : sur 40 graines, S4 et S6 rendent le même
  relevé, partie pour partie. Sur 100 graines, S4 et S8 ne diffèrent que sur deux parties de la ruée (graine 55 : 6 470
  contre 6 870 ; graine 68 : fD contre 6 800). C'est le retrait de la famine globale qui rend la ruée (80 sur 100) et
  J2-15 (0,003). Sur le disque, la famine ne touche que l'absorption de F3 et des débris voisins, que la lampe brûle
  déjà.
- **S7** (S4 sans l'objectif F6) : la Curiosité 0 gagne 37 parties sur 40, à la médiane du Scripté (4 630). L'objectif
  est nécessaire à (a).

## 4. Résultats par graine de la variante retenue

S8, course 48742522264, graines 1 à 20. Chaque case donne le tic de victoire ; fD = fin datée (7 200), pC = plus de cœur,
pCel = plus de cellule. Entre parenthèses, les tics où le Scripté tient F6 pendant la première lampe (sur 720).

| graine | complet (tics de F6 pendant la lampe) | ruée | Curiosité 0 | sans parade | novice privé |
|---|---|---|---|---|---|
| 1 | 4550 (411) | 7050 | fD | 6730 | fD |
| 2 | 5020 (481) | 6700 | fD | 7140 | pCel |
| 3 | 4690 (720) | 5320 | fD | 4630 | fD |
| 4 | 4770 (720) | 5360 | fD | 5000 | fD |
| 5 | 4590 (720) | 4950 | fD | 6850 | fD |
| 6 | 4910 (720) | 6930 | fD | 5040 | fD |
| 7 | 4410 (720) | fD | fD | 5130 | fD |
| 8 | 4560 (61) | 6960 | fD | 5050 | pC |
| 9 | 4810 (661) | fD | fD | fD | fD |
| 10 | 4450 (720) | 4970 | fD | 6830 | fD |
| 11 | 4620 (720) | fD | fD | fD | fD |
| 12 | 4880 (720) | 5130 | fD | 6400 | fD |
| 13 | 4780 (531) | fD | fD | 7020 | pCel |
| 14 | 4510 (241) | fD | fD | fD | fD |
| 15 | 4710 (720) | fD | fD | 6370 | pC |
| 16 | 4720 (720) | fD | fD | 4920 | fD |
| 17 | 4790 (491) | 4950 | fD | 5360 | fD |
| 18 | 4530 (671) | fD | fD | 6750 | fD |
| 19 | 4710 (720) | 5290 | fD | 7080 | fD |
| 20 | 4620 (441) | 5300 | fD | pC | pC |

Graines 21 à 100 (même course) :

- **Scripté** : il perd 6 graines, la 22 (pC), la 41 (fD), la 59 (pC), la 72 (pC), la 73 (pC) et la 97 (pC). Il gagne
  après 6 000 aux graines 35 (6 860), 45 (6 760), 74 (6 760) et 84 (6 480). Il tient F6 pendant la lampe dans 94
  parties ; la médiane est de 720 tics.
- **Ruée** : elle gagne 66 parties, à la médiane 5 310, dont 43 avant 6 000. Elle tient F6 pendant toute la lampe dans les
  100 parties.
- **Curiosité 0** : 98 fins datées et 2 défaites pC. F6 n'est jamais révélé.
- **Novice privé** : 87 fD, 10 pC, 3 pCel.

Avec la succession (S8S, course 48743097383), seules les 5 défaites pC du Scripté changent : graine 22 → 6 740, 59 →
5 380, 72 → 5 010, 73 → 6 850, 97 → 7 110. La ruée, la Curiosité 0 et le novice privé ne changent sur aucune graine.

Les tableaux des 100 graines de chaque bras se rejouent par `node essais/outils/bilan-lampe3.mjs <journaux>` (§ 8).

## 5. Les seuils

| Critère | S8 (100 graines) | S8S (100 graines) | Preuve |
|---|---|---|---|
| (a) Curiosité 0 perd ou gagne ≥ 10 % plus tard, ≥ 18/20 | tenu : 100/100 (20/20 sur 1 à 20) ; 0 victoire | tenu : 100/100 | 48742522264, 48743097383, bras force0 |
| (b) F6 tenu pendant la première lampe, ≥ 50 % des parties du Scripté | tenu : 94/100 (20/20 sur 1 à 20) | tenu : 94/100 | idem, bras complet, champ ft |
| J2-38 : graines 1 à 10 gagnées avant 6 000 | tenu : 10/10 ; 90/100 avant 6 000 | tenu : 10/10 ; 92/100 | idem |
| Ruée : perd ou gagne ≥ 10 % plus tard, ≥ 16/20 | tenu, au seuil : 80/100 (16/20 sur 1 à 20) | tenu : 82/100 | idem, bras ruee |
| J2-15 : sans ≥ 2 × avec, avec ≤ 20 % | tenu : 0,345 / 0,003 | tenu : 0,341 / 0,003 | idem, bras sansParade et complet |
| Campagne 3 | **non** : La lampe perdue, pC 5 743 | gagnée 6 840 | 48742522264, 48743097383 |

La ruée est au seuil exact sur 100 graines (80 sur 100 pour un seuil de 16 sur 20). Il suffit d'une graine pour qu'elle
manque. Le directeur doit le savoir avant d'en faire un critère de livraison.

## 6. La piste (g) : la succession et le relais

**Mesures sur La lampe.**

| Mesure | Résultat |
|---|---|
| Base, 100 graines | Le Scripté perd par plusDeCoeur aux graines 22, 59, 72, 73 et 97. La succession les gagne toutes (6 250, 5 100, 5 320, 6 910, 6 850). La ruée change sur 2 graines : la 1 (pC → fD) et la 16 (pC → 6 730). |
| S8, 100 graines | Mêmes 5 graines sauvées (§ 4). La ruée, la Curiosité 0 et le novice privé ne changent sur aucune graine. |
| Campagne 3 | Gagnée sous G1 (6 810), H3S (5 360), Q1S (6 940), S4S (6 790) et S8S (6 840). Perdue sans succession sous toutes les variantes (pC entre 5 357 et 5 825). |
| Campagnes des graines 1 à 10 (48739755456, 48741313971, 48743097383) | La succession ne change que la graine 3. Sous S8 comme sous la base, La lampe est gagnée aux graines 1, 2 et 5 à 8. Les graines 4, 9 et 10 s'arrêtent à Premier contact (fin datée), sous toutes les variantes, la base comprise. C'est une dette connue hors de cette passe, que je signale. |

**Ce que la succession prend au relais.**

D'après le cahier du J3, le relais de Trois cœurs (§ 31) apporte quatre choses : un cœur non provisoire de plus,
plafond [40, 20, 15] ; un jeton de plus ; son propre pouls ; et des pôles comptés par l'objectif `poles`, qui veut 8
gisements à 40 pas au plus d'un cœur non provisoire pendant 1 800 tics. Il coûte du P (colonie C) et 0,05 S/s.

La succession ne crée un cœur non provisoire que lorsqu'il n'en reste plus aucun. Elle ne donne donc jamais deux cœurs
non provisoires à la fois, ni de jeton, ni de pôle. Ce qu'elle partage avec le relais, c'est l'assurance contre la mort
du dernier cœur. C'est précisément la ligne de nécessité de J3-71 : `sansRelais` et `sansFusion` ensemble, « un seul
cœur, il doit perdre ».

Deux règles écrites du J3 limitent déjà ce partage, et la succession doit les garder :

- « `sortie` est perdu à la mort du cœur de départ, même si un relais vit » ;
- le drapeau `depart` n'appartient qu'au cœur de départ.

Un cœur promu par succession ne prend donc pas le drapeau `depart`.

**Pourquoi rien ne se mesure aujourd'hui sur Trois cœurs.** Le lieu n'existe pas dans b63cc08 : pas de
`troiscoeurs.json`, pas de `politique-troiscoeurs.js`, pas de `tools/verif-troiscoeurs.mjs`. Les seuls lieux sont
eveil, detour, contact et lampe, tous de l'acte I. Toute mesure « sur Trois cœurs » serait inventée.

**Mesure proposée pour le lot L.** Elle se fait dès que Trois cœurs et son Scripté existent.

1. Les lignes de J3-71 `sansRelais`, `sansFusion` et la ligne « un seul cœur », jouées avec et sans la succession (SUCC
   forcée à Trois cœurs), sur les graines 1 à 20. Le seuil ne change pas : chacune perd dans au moins 18 graines.
2. Un Scripté adverse, « héritier ». Avant 1 200, il coupe une branche de 30 cellules au moins posée sur un gisement,
   pour obtenir un cœur provisoire. Il ne voue pas de site au relais et laisse mourir le cœur principal. Il doit perdre
   dans au moins 18 graines sur 20, et ne jamais tenir `poles`.
3. Le verdict : si les deux points tiennent, la succession ne vide pas le relais de son prix et peut valoir pour tous
   les actes. Sinon, elle reste limitée à l'acte I, ou prend un prix (par exemple, le trésor du cœur mort perdu au sol).
   Ce choix revient au directeur.

**Proposition pour l'acte I.**

- La succession est prise pour les seuls lieux de l'acte I. Elle passe par une donnée du lieu, `succession: true`, posée
  dans les quatre lieux de l'acte I.
- Elle reste fermée aux actes II et suivants tant que la mesure du lot L n'est pas faite.
- Limitée ainsi, elle ne peut pas vider le relais à Trois cœurs, où elle est absente. Le seul risque est d'enseigner au
  joueur qu'un cœur se succède : à l'acte II, le carnet doit le dire quand la règle change.

## 7. Recommandation et texte de la décision proposée

Je recommande S8 pour (h), avec la succession de l'acte I pour (g), soit S8S. Si le directeur refuse la succession, S8
seul tient tous les seuils, mais la campagne 3 reste une défaite connue (pC 5 743).

Le texte proposé suit. Il est à adopter ou à modifier par le directeur. C'est une tâche de `j3` avant L3, avec l'essai
d'abord.

> **Décision (proposée) — La lampe, acte I (pistes 89 g et h du J2 ; décision 2 du J3).**
>
> (a) **Données de La lampe** (`src/logique/lieux/lampe.json`). Le gisement 6 (F6 : sansTache, rayon 2, 108 par
> cellule, richesse10 20, odorat 6) passe de (10, 43) à **(46, 64)**. La place est retenue sans `placeValide` du J2 :
> sa validité est à confirmer par la tâche. Les autres gisements, les murs, le départ et l'observateur sont inchangés :
> laborantin, plafond 1, seuilNiveau 6, lampe en forme gisement sur F3, rayon 4, durée 720, cicatrice 600, fin 7 200,
> curiositeDepart 1. **Pas de famine** : la famine de la piste 89 h, globale ou sur un disque de 14 ou de 20 autour de
> F3, est mesurée et non retenue.
>
> (b) **Révélation d'un gisement sans tache.** Un gisement `sansTache` ne se révèle plus par les cellules nouvelles
> (RAYON_REVELATION). Il se révèle au joueur au tic où l'une de ses cellules élues exploratrices (`elu`), avec
> gExploratrice > 0 (Curiosité ≥ 1), se trouve à **16 cellules au plus** (distance euclidienne) de son centre ; le
> fait `gisementRevele` est publié. La règle vaut pour tout gisement `sansTache`. À l'acte I, F6 de La lampe est le
> seul. Tout lieu du J3 qui pose un gisement `sansTache` la reçoit, et son critère de livraison la mesure.
>
> (c) **Objectif de La lampe.** `{ "type": "tenir", "gisement": 3, "apres": 4320, "toucher": 6 }`. Tenir F3 à partir
> du tic 4 320 (décision 88 c), après avoir touché F6 au moins une fois depuis le début du lieu. « Touché » veut dire :
> à une évaluation (tic ≡ 0 mod 10), au moins une cellule du joueur sur F6 est reliée à un cœur non provisoire par le
> parcours de l'évaluation (lieux/regle.js). Le fait est gardé dans l'état de l'objectif (instantané et empreinte),
> pas dans le travail. L'avancement reste celui de tenir. Le texte du but à l'écran est à écrire par la tâche (§ 7.9
> du J2), par exemple : « Trouve le garde-manger caché, puis tiens la tache riche après la lampe. »
>
> (d) **Le Scripté de La lampe** (`politique-lampe.js`) reçoit, avec parade seulement, une **étape 1 ter, le
> garde-manger**. Elle court de la première annonce de lampe vue (le point d'attente posé) jusqu'à l'extinction de la
> première lampe, et au-delà tant qu'aucun gisement appelé par elle n'a été tenu.
> - À chaque fin de pouls, le premier gisement révélé non tenu (dans l'ordre des lignes de la trame) qui remplit les
>   conditions suivantes reçoit un Appel de gisement : à 20 cellules au plus du point d'attente ; à plus de r + 2
>   cellules du centre de la lampe ; non épinglé ; non appelé par cette étape depuis moins de APPEL_VAIN (600) tics.
> - L'Appel prend un jeton libre. Sinon, il rappelle l'épingle la plus ancienne qui n'est pas au point d'attente. Sans
>   une telle épingle, l'étape attend.
> - Un tel gisement vu tenu clôt l'étape.
> - Sans parade (`sansParade`, `ruee`), rien ne change. La Curiosité 0 (`force0`) garde l'étape, mais ne voit jamais F6.
>
> (e) **Succession, acte I seulement.** Quand l'évaluation de la règle du lieu ne trouve plus de cœur non provisoire,
> et si le lieu porte `succession: true` (les quatre lieux de l'acte I), le premier cœur provisoire de `coeurs[]`
> devient non provisoire (`provisoire = 0`), au lieu de la défaite plusDeCoeur. Il ne prend pas le drapeau `depart`,
> et le fait `coeurSuccede` est publié. Hors de l'acte I, la règle est fermée jusqu'à la mesure de Trois cœurs au lot
> L (§ 6 : J3-71 avec et sans succession, et le Scripté héritier).
>
> (f) **Critères de la tâche** (verif-lampe, après la refonte) :
> - J2-38, Scripté graines 1 à 10 gagnées avant 6 000 ;
> - ruée ≥ 16 sur 20 ;
> - (a) Curiosité 0 ≥ 18 sur 20 ;
> - (b) F6 tenu pendant la première lampe ≥ 50 % ;
> - J2-15, sans ≥ 2 × avec et avec ≤ 20 % ;
> - la campagne de la graine 3 gagnée.
>
> Valeurs mesurées (S8S, 100 graines) : 10/10 et 92/100, 82/100, 100/100, 94/100, 0,341 / 0,003, et la campagne 3
> gagnée à 6 840. Le novice privé ne gagne plus La lampe (0 sur 100). La Curiosité y devient une notion nécessaire :
> c'est la ligne de nécessité de La lampe.

## 8. Limites, coûts et reproduction

**Limites.**

- La ruée n'a pas de marge : 80/100 sous S8, 82/100 sous S8S. Une graine de moins, et la ligne manque.
- (b) se lit avec `gisementTenu` (une cellule), comme au J2. Au sens de la règle du lieu (TENU_MIN, 8 cellules reliées),
  le Scripté tient rarement F6 ; c'est pourquoi l'objectif dit « toucher ».
- Les patchs d'essai gardent le fait « F6 touché » dans `monde.travail`, pas dans l'état. La tâche de `j3` doit le mettre
  dans l'état de l'objectif, sans quoi l'instantané le perd.
- La place (46, 64) n'est pas passée par `placeValide` du J2 (le patch retire ce contrôle). Le Scripté la révèle dans
  100 parties sur 100.
- « Toucher » ne demande pas que F6 soit révélé. Un F6 trop près de la route est touché par hasard par la Curiosité 0
  (S3 : 5 sur 40). La place (46, 64) ne l'est dans aucune des 100 parties.
- La succession et le relais ne sont pas mesurés sur Trois cœurs (§ 6).
- Le novice privé à 0 sur 100 change le gradient de l'acte I. Que la Curiosité devienne nécessaire à La lampe est une
  décision de conception, à prendre en connaissance de cause.
- Les campagnes des graines 4, 9 et 10 s'arrêtent à Premier contact sous toutes les variantes : dette hors de cette passe.
- Les sondes de révélation (§ 1) ont été jouées au conteneur, sous charge, sur 8 graines. Elles ne sont pas commises :
  ce sont des outils jetables.

**Coût en heures-cœur.** Somme des durées des tâches lues par `gh api repos/.../actions/runs/<id>/jobs`.

| Course | Commit | Contenu | Tâches | Heures-cœur |
|---|---|---|---|---|
| 48737160927 | 518e9e1 | Vague 1 : R0, H1, H2, H3, G1, campagnes de la graine 3. Conclusion « failure » à cause de `tail -3`, sans perte de relevé. | 29 | 0,321 |
| 48738193034 | 3b0c027 | Vague 2 : P1 à P8, H3S | 21 | 0,245 |
| 48739080698 | 0423190 | Vague 3 : Q1 à Q4, bras de P8, R0 et G1 sur 100 graines | 26 | 0,457 |
| 48739755456 | 1c2d943 | Vague 4 : Q1 et Q1S sur 100 graines, campagnes 1 à 10 | 41 | 0,744 |
| 48740766365 | b0ba22d | Vague 5 : S1 à S5 sur 40 graines | 26 | 0,516 |
| 48741313971 | 29bc4e3 | Vague 6 : S4 et S4S sur 100 graines, S6, S7, campagnes 1 à 10 | 41 | 0,900 |
| 48742522264 | ea42109 | Vague 7 : S8 sur 100 graines, campagnes de la graine 3 | 8 | 0,248 |
| 48743097383 | cfbca50 | Vague 8 : S8S sur 100 graines, campagnes 1 à 10 | 26 | 0,408 |
| **Total** | | | 218 | **3,839** |

**Reproduire.**

- Rejouer une vague : remettre ses tâches dans `essais/jobs/`. Par exemple :
  `bash essais/outils/jobs-lampe3.sh v8 1-100 S8S "EXPL=16 OBJF6=2 SF6T=1 F6P=46,64 SF6=20 SUCC=1"`.
  Puis pousser `essais/lampe-3`.
- Lire les résultats : `gh api repos/<dépôt>/actions/runs/<id>/jobs`, puis `actions/jobs/<id>/logs`.
  Garder les lignes « @@ », puis lancer `node essais/outils/bilan-lampe3.mjs <journaux...>` : un verdict JSON par essai.
- Les artefacts (`out/` de chaque tâche) restent sur GitHub. Le conteneur ne les lit pas.
