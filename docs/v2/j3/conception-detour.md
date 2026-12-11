# Essais E-D du J3 : Le détour refondu, la fin datée de Premier contact, les campagnes 4, 9 et 10

Tâche E-D du J3 (cahier du J3, § 0.9, décision 64 b et h ; décision 63 lue). C'est une proposition au directeur. Aucune
ligne de `j3` n'est modifiée. Les essais sont sur la branche `essais/detour-3`, partie de 1affc02 (tête de `j3` au
départ de la tâche). Chaque changement de données ou de règle y est un patch par variables d'environnement, appliqué dans
une copie jetable sur GitHub Actions. Rien n'est fusionné. La variante retenue revient au directeur avant tout code
(décision 64 b).

## 0. En bref

- **Le détour : aucun levier essayé ne rend la Poussée ni le cran nécessaires** sous la lecture de la décision 87. Ni F3
  éloigné de 4 ou de 8 cellules, ni une durée par fenêtre (900/240, 600/240), ni, au-delà de la demande, F3 éloigné de
  16, 24 ou 32 cellules, ni le Scripté privé de sa parade. Sur 100 graines aux données de `j3`, le Scripté sans Poussée
  ne manque F3 dans la première fenêtre que sur 2 graines, et au Calme il ne perd que 2 parties. Ce sont les mêmes 2
  graines que le Scripté complet perd (21 et 31).
- **La cause est chiffrée.** La croissance seule tient F3 dès 2 480 tics en médiane (de 2 050 à 3 270), avant le
  premier cœur repu (médiane 2 757), donc avant que la Poussée parte. L'écart entre graines (plus de 1 200 tics) écrase
  le gain de la Poussée, quand elle en a un (0 à 310 tics). Éloigner F3 casse le Scripté avant que la Poussée compte :
  à F3 + 16, le Scripté gagne 16/20 et le Scripté sans Poussée tient F3 dans la première fenêtre sur 14 graines ; à
  F3 + 32, le Scripté gagne 3/20. Le second chemin vient de la parade (décision 87 d), pas du cran : sans parade, le
  Scripté gagne 9/20, et au Calme il en gagne 10.
- **Variante retenue pour Le détour : aucune.** Les données de `j3` restent les meilleures pour J2-38 (98/100,
  10/10). Je propose au directeur de sortir la Poussée et le cran des lignes de nécessité du Détour (J2-41) et des
  ablations de l'acte I (J2-33), comme la Morsure par la décision 64 f. Une refonte plus profonde, qui touche la
  Poussée elle-même, reste possible, mais elle n'est pas mesurée (§ 2.7).
- **J2-23 tient (0,655 sur 20 graines), J2-24 manque au Détour** sur toutes les variantes (0,71 à 0,77), et aussi à
  Premier contact sur 100 graines (0,350 à 0,358 selon la fin). La lampe tient (0,072).
- **Premier contact, la fin datée à 5 400 rend Trancher nécessaire** : le novice privé de Trancher perd 90 parties sur
  100 (Wilson 82,6–94,5, le seuil de 80 est tenu) ; le novice avec Trancher gagne 76 parties ; J2-38 tient (10/10) ; le
  Scripté gagne 80 parties sur 100. À 6 000, le privé perd 84 parties : il faut porter à 240 tirages. Prix de la fin à
  5 400 : l'expert ne gagne plus que 79 parties sur 100 (contre 89 à 7 200), et la campagne 1, qui gagne Premier contact
  à 6 380, s'y arrêterait.
- **Campagnes 4, 9 et 10** : ce sont des défauts du Scripté de Premier contact à la graine du lieu, pas de l'état porté
  ni des variantes. Les empreintes sont égales sous S8S et sans S8S, et l'issue est la même sans état porté. Il y a trois
  façons de perdre : Azur prend F2 et le Scripté n'approche jamais la brèche (campagne 9) ; les deux jetons restent
  épinglés et il n'y a plus de jeton pour la coupe (campagne 10) ; le corps reste à 3 à 7 cellules des bouts de la coupe,
  hors de portée, et l'étape 4 bis ne part jamais (campagne 4). Une proposition est faite au § 4.4.
- **Coût** : 5,49 heures-cœur de GitHub Actions sur les 12 permises (4 courses, § 8).

## 1. Base, méthode, lecture

**Base.** 1affc02 (tête de `j3`), avec R1 (`RENDRE=1`, décision 64 c, patch-acte1b.py repris d'essais/acte1-b) et S8S
(`EXPL=16 OBJF6=2 SF6T=1 F6P=46,64 SF6=20 SUCC=1`, décision 63, patch-lampe3.py repris d'essais/lampe-3). Les deux patchs
sont copiés tels quels. R1 ne touche que l'expert, et S8S que La lampe et la succession. Le Scripté du Détour et celui
de Premier contact ne changent pas. Les campagnes sans R1 ni S8S (essai CB) le vérifient : les empreintes de Premier
contact y sont égales à celles de CS (§ 4.1).

**Outils** (commits 7fe2880, essai d'abord, vu en échec ; efb92da, les outils ; b845442 puis 510bd55, SANSPARADE de la
même façon) :
- `essais/outils/patch-detour3.py` lit `F3P=x,y` (F3 du Détour déplacé), `DUREES=a,b` (une durée par fenêtre de
  l'objectif `relie` : `objectifs.js` lit `o.duree[k]` quand `duree` est une liste), `FIN_CONTACT=t` (fin de
  `contact.json`), `PGARDE=t` (non joué) et `SANSPARADE=1` (Scripté du Détour sans jeton gardé et sans étape 2 ter ;
  diagnostic seulement). Il ajoute toujours, dans les parties du Scripté du Détour, `f3.tenus`, les intervalles des
  évaluations où F3 est tenu au sens de l'objectif.
- `essais/outils/bilan-detour3.mjs` relit les fenêtres de n'importe quelle durée sur `f3.tenus`. Le Scripté ne lit pas
  l'objectif : ses parties sont les mêmes quelle que soit la durée, seule l'issue change. Il calcule aussi les bras du
  Détour et de Premier contact, et J2-23.
- `essais/outils/sonde-contact.mjs` relève toutes les 300 tics une partie du Scripté de Premier contact (graine de
  lieu, ou campagne avec son état porté).
- `essais/outils/tache-detour3.sh` et `jobs-detour3.sh` donnent une tâche par essai (tranches de 5 graines, 4 à la
  fois).

**Les relevés** sont lus dans les journaux des tâches (lignes `@@`) par `tools/releve-ci.mjs` (`gh api`, REST
seulement).

**Lecture de la décision 87 (b).** Une fenêtre est tenue si F3 est tenu à au moins une de ses évaluations. Les fenêtres
sont [3 600, 3 600 + d1 − 1] et [5 400, 5 400 + d2 − 1] ; la victoire tombe à la dernière évaluation de la seconde
(6 290 pour 900). Les lignes jugées sont celles de la décision 64 b, comme le cahier de conception de l'acte I les
écrit sous cette lecture (conception-acte1-criteres.md, § 2.4) :
- **sans Poussée** : F3 jamais tenu dans la première fenêtre, sur au moins 18 graines sur 20 ;
- **complet** : F3 tenu au moins une fois dans la première fenêtre, sur au moins 18 graines sur 20 ;
- **Calme** (reglagesForces cran 1) : le Scripté perd, sur au moins 18 graines sur 20 ;
- **complet** : victoire, sur au moins 18 graines sur 20 ;
- **J2-38** : graines 1 à 10, toutes gagnées.

Les bras du novice privé (J2-33 : Poussée fermée ; cran forcé à 1) et l'expert (J2-18, pour J2-23 et J2-24) lisent
l'objectif. Ils ne se relisent donc pas : pour une autre durée, il faut une course où la durée est vraiment changée (BW,
D8W).

## 2. Le détour

### 2.1 Les variantes

| Essai | Changement (données de `detour.json`, sauf mention) | Course |
|---|---|---|
| B | aucun : F3 en (57, 72), duree 900 (décision 87 c) | 48772514611 |
| D4 | F3 en (57, 76) : 4 cellules plus loin du départ (57, 20), derrière le rectangle de roche | 48772514611 |
| D8 | F3 en (57, 80) : 8 cellules (c'est la place d'avant la décision 87 c) | 48772514611 |
| BW | F3 en (57, 72), `duree` [900, 240] (règle `relie` : une durée par fenêtre) | 48772514611 |
| D8W | F3 en (57, 80), `duree` [900, 240] | 48772514611 |
| D16, D24, D32 | F3 en (57, 88), (57, 96), (57, 104) : hors demande, pour mesurer le gain de la Poussée quand F3 est hors de portée | 48775235345 |
| B100 | B, 100 graines (Scripté, sans Poussée, Calme) | 48776125310 |
| SPB, SPD8 | B et D8, Scripté sans parade (SANSPARADE=1) : diagnostic du cran | 48778590946 |

Les fenêtres 900/240 et 600/240 sont aussi relues hors course sur les parties du Scripté de chaque essai.

**La parade du Scripté** n'est pas ajustée (PARADE de politique-detour.js inchangée, garde 900). Le Scripté complet
tient J2-38 sur toutes les variantes demandées où il peut le tenir : un réglage plus fort de la parade ne pouvait que
renforcer aussi le Scripté au Calme et sans Poussée. Pour savoir ce que la parade apporte, je l'ai retirée en entier
(SPB, SPD8), et je ne l'ai pas réglée.

### 2.2 Résultats par bras (graines 1 à 20 ; durées 900/900 sauf mention)

| Essai | Scripté : victoires (g. 1–10) | Complet, F3 tenu en fenêtre 1 | Sans Poussée : jamais tenu en fenêtre 1 (victoires) | Calme : perd | Novice privé de Poussée : défaites | Novice privé de cran : défaites | Novice : victoires | Expert : victoires, J2-24 |
|---|---|---|---|---|---|---|---|---|
| B | 20 (10) | 20 | **0** (20) | **0** | 9 | 12 | 8 | 10 ; 0,730 |
| B, relu 900/240 | 17 (8) ; perd 2, 9, 13 | 20 | 0 (17) | 3 | — | — | — | — |
| B, relu 600/240 | 16 (7) | 19 | 1 (16) | 4 | — | — | — | — |
| BW (course 900/240) | 17 (8) ; perd 2, 9, 13 | 20 | 0 (17) | 3 | 9 | 12 | 8 | 10 ; 0,714 |
| D4 | 18 (10) ; perd 13, 16 | 19 | 1 (19) | 2 | 11 | 11 | 9 | 6 ; 0,756 |
| D4, relu 900/240 | 16 (8) ; perd 2, 7, 13, 16 | 19 | 1 (15) | 4 | — | — | — | — |
| D8 | 20 (10) | 20 | 0 (20) | 0 | 11 | 12 | 8 | 6 ; 0,762 |
| D8W (course 900/240) | 16 (7) ; perd 5, 7, 8, 18 | 20 | 0 (15) | 4 | 13 | 14 | 6 | 6 ; 0,749 |
| D16 | 16 (8) ; perd 1, 7, 14, 16 | 16 | 6 (13) | 4 | 19 | 19 | 1 | 2 ; 0,744 |
| D16, relu 900/240 | 11 (7) | 16 | 6 (11) | 9 | — | — | — | — |
| D24 | 12 (6) | 12 | 7 (13) | 8 | 20 | 20 | 0 | 0 ; 0,769 |
| D24, relu 600/240 | 10 (4) | 11 | 9 (8) | 11 | — | — | — | — |
| D32 | 3 (2) | 3 | 17 (3) | 17 | 20 | 20 | 0 | 0 ; 0,769 |
| D32, relu 600/240 | 1 (1) | 2 | **19** (1) | **18** | — | — | — | — |
| SPB (sans parade) | 9 (3) | 17 | 3 (9) | 10 | — | — | — | — |
| SPD8 (sans parade) | 7 (2) | 17 | 3 (7) | 13 | — | — | — | — |

**Sur 100 graines (B100, données de `j3`)** :

| Fenêtres | Scripté : victoires (g. 1–10) | Sans Poussée : jamais tenu en fenêtre 1 | Calme : perd |
|---|---|---|---|
| 900/900 | **98** (10) ; perd 21, 31 | **2** (21, 31) | **2** (21, 31) |
| 900/240 (relu) | 78 (8) | 2 | 22 |
| 600/240 (relu) | 77 (7) | 3 | 23 |

Sous 900/240, sur 100 graines, le Calme perd 3 parties que le complet gagne (18, 73, 74), et le complet en perd 3 que
le Calme gagne (2, 22, 65). Le Scripté sans Poussée perd 2 parties que le complet gagne (17, 37), et le complet en perd
6 que le Scripté sans Poussée gagne (2, 22, 48, 57, 81, 95). Ni l'une ni l'autre notion n'a d'effet mesurable.

Le seul essai où une ligne de nécessité passe est D32 relu à 600/240 : sans Poussée 19/20, Calme 18/20. Mais le
Scripté complet n'y gagne qu'une partie sur 20, et J2-38 tombe à 1 sur 10. Cela ne dit pas que les notions servent :
cela dit que le lieu est devenu injouable.

### 2.3 Résultats par graine

Chaque case donne, pour le Scripté complet, sans Poussée et au Calme : l'issue sous 900/900, puis l'issue relue sous
900/240 (G gagnée, p perdue), puis le premier tic où F3 est tenu par le complet. Courses 48772514611 (B, D4, D8) et
48775235345 (D16, D24, D32).

| Graine | B | D4 | D8 | D16 | D24 | D32 |
|---|---|---|---|---|---|---|
| 1 | GGG · GGG · 2960 | GGG · GGG · 2720 | GGG · GGG · 3260 | ppp · ppp · — | GGG · GGG · 3220 | GGG · GGG · 3930 |
| 2 | GGG · pGG · 2400 | GGG · ppG · 2470 | GGG · GGG · 2690 | GGG · ppp · 3230 | GGG · GpG · 3380 | ppp · ppp · — |
| 3 | GGG · GGG · 2050 | GGG · GGG · 2110 | GGG · GGG · 2240 | GGG · GGG · 2870 | GGG · GGG · 3810 | ppp · ppp · — |
| 4 | GGG · GGG · 2380 | GGG · GGG · 2330 | GGG · GGG · 2640 | GGG · GGG · 3060 | ppp · ppp · — | ppp · ppp · — |
| 5 | GGG · GGG · 2820 | GGG · GGG · 2620 | GGG · ppp · 2880 | GGG · GGG · 2960 | GGG · GGG · 3270 | GGG · GGG · 4280 |
| 6 | GGG · GGG · 2890 | GGG · GGG · 2330 | GGG · GGG · 2550 | GGG · GGG · 2920 | ppp · ppp · — | ppp · ppp · — |
| 7 | GGG · GGG · 2080 | GGG · ppp · 2240 | GGG · ppp · 2360 | ppp · ppp · — | ppp · ppp · — | ppp · ppp · — |
| 8 | GGG · GGG · 2590 | GGG · GGG · 2660 | GGG · ppp · 2630 | GGG · GGG · 3360 | GGG · ppp · 4000 | ppp · ppp · — |
| 9 | GGG · ppp · 2510 | GGG · GGG · 2790 | GGG · GGG · 2730 | GpG · GpG · 2970 | pGp · pGp · — | ppp · ppp · — |
| 10 | GGG · GGG · 2380 | GGG · GGG · 2400 | GGG · GpG · 2390 | GGG · GGG · 2770 | GGG · ppp · 4360 | ppp · ppp · — |
| 11 | GGG · GGG · 2170 | GGG · GGG · 2470 | GGG · GpG · 2690 | GGG · GGG · 3000 | GGG · GGG · 4100 | ppp · ppp · — |
| 12 | GGG · GGG · 2370 | GGG · GGG · 2510 | GGG · GGG · 3180 | GGG · GpG · 3200 | GGG · GGG · 3240 | ppp · ppp · — |
| 13 | GGG · ppp · 2730 | ppp · ppp · — | GGG · GGG · 2720 | GGG · pGp · 3240 | ppp · ppp · — | ppp · ppp · — |
| 14 | GGG · GGG · 2480 | GGG · GGG · 2540 | GGG · GGG · 2820 | ppp · ppp · — | ppp · ppp · — | ppp · ppp · — |
| 15 | GGG · GGG · 2230 | GGG · GGG · 2540 | GGG · GGG · 2580 | GGG · GGG · 3500 | ppp · ppp · — | ppp · ppp · — |
| 16 | GGG · GGG · 3270 | pGp · ppp · 3740 | GGG · GGG · 4270 | ppp · ppp · — | ppp · ppp · — | ppp · ppp · — |
| 17 | GGG · GpG · 2220 | GGG · GpG · 2570 | GGG · GGG · 2440 | GGG · pGp · 3260 | GGG · GGp · 3800 | GGG · pGG · 3990 |
| 18 | GGG · GGp · 2630 | GGG · GGp · 2870 | GGG · pGp · 2830 | GpG · ppp · 3960 | GGG · GGG · 3920 | ppp · ppp · — |
| 19 | GGG · GGG · 2830 | GGG · GGG · 3000 | GGG · GGG · 3100 | GGG · GGG · 3060 | GGG · GGG · 3620 | ppp · ppp · — |
| 20 | GGG · GGG · 2470 | GGG · GGG · 2550 | GGG · GGG · 2730 | GpG · ppp · 3400 | GGG · GpG · 4100 | ppp · ppp · — |

Les bras qui lisent l'objectif, par graine de 1 à 20 (G gagnée, point perdue) :

| Bras | B | D4 | D8 | D16 |
|---|---|---|---|---|
| novice privé de Poussée | `G.....GGGGG.GG.G.GG.` | `G.G...G.GG..GG.GG...` | `.GGG..G.G...GG..GG..` | `..G.................` |
| novice privé de cran | `......GG.GG.GG.G..G.` | `G.G...G.GG..GG.GG...` | `.G.G..G.G...GG..GG..` | `..G.................` |
| novice | `......GG.GG.GG.G..G.` | `G.G...G.GG..GG.GG...` | `.G.G..G.G...GG..GG..` | `..G.................` |
| expert | `..GGG....GGGGG...G.G` | `..G....G...GG..G...G` | `.GG.G.G....G...G....` | `......G......G......` |

**Le novice privé de cran joue la même partie que le novice** sur les 100 parties comparées (B, D4, D8, BW, D8W) : même
issue, même tic, même nombre de cellules. L'empreinte diffère parce que le réglage forcé fait partie de l'état. Le
novice ne quitte donc jamais le cran 1 au Détour, et l'ablation du cran ne mesure rien. Pour la Poussée, le novice privé
a la même empreinte que le novice sur 15 à 19 graines sur 20 : il ne pousse presque jamais.

### 2.4 Diagnostic : pourquoi la Poussée ne compte pas

1. **F3 est tenu avant que la Poussée parte.** Le Scripté pousse au premier `coeurRepu` (étape 3 de
   politique-detour.js). Le premier tic où F3 est tenu est le même avec et sans Poussée sur 18 graines sur 20 (B),
   et l'écart vaut au plus 110 tics. Ce premier tic vaut en médiane 2 480 (de 2 050 à 3 270) en B, 2 540 en D4 et 2 720
   en D8. Le premier repu tombe en médiane à 2 757, 2 797 et 2 802 tics. La croissance relie F3 avant le repu sur la
   plupart des graines. La table de nécessité du J2 (§ 4.1) voulait le contraire : « F3 est placé pour que la croissance
   seule le relie après 6:12, et la Poussée de 40 S avant ».
2. **Huit cellules ne coûtent qu'environ 240 tics** à la croissance (médiane 2 480 en B contre 2 720 en D8). Pour que
   la croissance seule manque toute la première fenêtre (jusqu'à 4 490), il faudrait retarder ce premier tic d'environ
   2 000 tics, soit une soixantaine de cellules. Ce n'est pas possible dans la boîte du Détour (rayon 55, F3 au plus vers
   y = 108).
3. **Quand F3 est hors de portée, la Poussée gagne trop peu.** En D16, le premier tic tenu ne recule sans Poussée que
   sur 5 graines sur 15, de 10 à 170 tics. La Poussée sauve 3 parties : 9 et 18 en fenêtre 1, 20 en fenêtre 2. En D24, sans Poussée, le Scripté
   tient F3 plus tôt sur 3 graines et gagne une partie de plus que le complet (graine 9). En D32, le gain va de 170 à
   310 tics, sur 3 graines seulement, et ne change aucune issue. L'écart entre graines dépasse 1 200 tics. Le Scripté
   complet tombe à 16, 12 puis 3 victoires sur 20 bien avant que l'absence de Poussée fasse perdre.
4. **La fenêtre 1 se tient dès 3 600, sans reprise.** Sur 100 graines (B100), F3 est encore tenu à l'évaluation de
   3 600 dans 84 parties : la coupe du scalpel ne délie pas F3, parce que la parade l'a doublé. Ailleurs, il est repris
   entre 3 610 et 4 420 (médiane 3 800). C'est la même chose sans Poussée (86 parties ; reprise médiane 3 960).

### 2.5 Diagnostic : pourquoi le cran ne compte pas

1. **Au Calme, le Scripté tient F3 à 5 400 comme le complet** (15 graines sur 20 en B ; 68 sur 100 contre 70 en B100).
   La reprise de la seconde fenêtre est la même : médiane 5 780 sur 100 graines dans les deux bras.
2. **Le second chemin, c'est la parade qui le fait, pas le cran.** Sans parade (SPB, F3 en 57,72), le Scripté complet
   ne gagne que 9 parties sur 20. Il perd surtout la seconde fenêtre : 11 graines n'y tiennent jamais F3. Au Calme, il
   en perd 10, et il gagne même la graine 4, que le complet perd. Sous SPD8, c'est 7 victoires sur 20 et 13 défaites
   au Calme. Le passage au Franc à la première Boucle ne fait pas repousser un chemin en 900 tics. La parade le fait :
   « doubler » avant la coupe, « réparer » après, avec des Appels d'étendue (décision 87 d).
3. La table du J2 (§ 4.1, « Cran du pouls ») dit : « Seul un second chemin tenu au Franc ou au Fort garde F3 relié ».
   Depuis la décision 87 d, ce second chemin est fait par l'Appel, une notion d'Éveil. Le cran n'y est pour rien,
   qu'il y ait une parade ou non.

### 2.6 J2-41, J2-33, J2-24 et J2-23 rejugés

| Critère (lecture) | B | D4 | D8 | BW / D8W | Seuil |
|---|---|---|---|---|---|
| J2-41, sans Poussée, F3 jamais tenu en fenêtre 1 | 0/20 (B100 : 2/100) | 1/20 | 0/20 | 0/20 ; 0/20 | 18/20, **manque** |
| J2-41, complet, F3 tenu en fenêtre 1 | 20/20 | 19/20 | 20/20 | 20/20 ; 20/20 | 18/20, tient |
| J2-41, Calme, perd | 0/20 (B100 : 2/100) | 2/20 | 0/20 | 3/20 ; 4/20 | 18/20, **manque** |
| J2-41, complet, victoire | 20/20 (B100 : 98/100) | 18/20 | 20/20 | 17/20 ; 16/20 | 18/20, tient en B, D4, D8 |
| J2-38 (graines 1 à 10) | 10/10 | 10/10 | 10/10 | 8/10 ; 7/10 | 10/10 |
| J2-33 Poussée, privé perd | 9/20 | 11/20 | 11/20 | 9/20 ; 13/20 | 80 %, **manque** |
| J2-33 cran, privé perd | 12/20 | 11/20 | 12/20 | 12/20 ; 14/20 | 80 %, **manque** (partie égale à celle du novice) |
| J2-32 / J2-33, novice gagne | 8/20 | 9/20 | 8/20 | 8/20 ; 6/20 | 60 %, **manque** |
| J2-32, expert gagne | 10/20 | 6/20 | 6/20 | 10/20 ; 6/20 | 90 %, **manque** |
| J2-24, Détour | 0,730 | 0,756 | 0,762 | 0,714 ; 0,749 | ≤ 0,30, **manque** |
| J2-23 (lieux 2 à 4 par graine, 20 graines) | 0,655 | 0,665 | 0,662 | 0,674 ; 0,685 | ≥ 0,5, tient |

Pour J2-23, l'expert est joué au Détour (variante), à Premier contact (fin 7 200) et à La lampe (S8S) ; course
48775235345, J23. Avec Premier contact à 5 400, J2-23 vaut 0,651 en B (J23C54). Les autres lieux de J2-24, sur
l'expert de la même course : Premier contact 0,313 sur 20 graines (0,358 sur 100, § 3.2), La lampe 0,072. J2-24 ne
dépend pas de la variante du Détour : il reste à la dette (décision 64 a).

### 2.7 Ce qu'il faudrait pour que la Poussée et le cran comptent (non mesuré)

- **La Poussée.** Il faudrait un gain de plusieurs centaines de tics, sur F3 placé hors de portée de la croissance
  seule (vers D16). Avec 40 S poussés une fois au repu, le gain mesuré va de 0 à 310 tics. Les leviers seraient la
  quantité poussée (40 S portés à 80 ou 120), la Poussée offerte avant le repu, ou la croissance ralentie (données de
  F1 et F2). Ce sont des changements de règle ou de données, au-delà des leviers de la décision 64 b.
- **Le cran.** Il faudrait un Détour où le Franc fait repousser un chemin qui manque au Calme dans la fenêtre de 900 :
  par exemple une cicatrice plus longue, ou une fenêtre courte avec un Anneau de la roche que seul le Franc garde épais.
  Il faudrait aussi un Scripté dont la parade ne fasse pas le second chemin. Cela reviendrait sur la décision 87 d.
- Aucun de ces essais n'a été joué : chacun change une règle ou une décision prise, et revient donc au directeur
  avant d'être essayé.

## 3. Premier contact : la fin datée

### 3.1 Résultats par bras (100 graines ; sans Trancher : 20)

| Fin | Scripté gagne avant min(6 000, fin) | J2-38 (g. 1–10) | Novice privé de Trancher : défaites (Wilson) | Novice : victoires (Wilson) | Expert sans Trancher, aucune cellule dans l'anneau avant 5 400 | Expert : victoires | Course |
|---|---|---|---|---|---|---|---|
| 7 200 (j3) | 84 | 10/10 | 44 (34,7–53,8) | 87 (79,0–92,2) | 20/20 | 89 | 48772514611 (C72) ; 48776125310 (X72) |
| 6 000 | 84 | 10/10 | **84** (75,6–89,9 : porter à 240) | 83 (74,5–89,1) | 20/20 | 87 | C60 ; X60 |
| 5 400 | 80 | 10/10 | **90** (82,6–94,5 : tient) | 76 (66,8–83,3) | 20/20 | 79 | C54 ; X54 |

- **La troncature est exacte.** Les issues jouées à 6 000 et à 5 400 sont celles des parties à 7 200 coupées à la fin,
  sur 320 parties sur 320 à chaque fin (Scripté, privé et novice sur 100 graines, expert sans Trancher sur 20). L'expert joué à 7 200, 6 000 et 5 400 sur 100
  graines donne 89, 87 et 79 victoires : ce sont exactement les chiffres que la troncature des parties de la nuit 3
  donnait. Les empreintes, elles, diffèrent, parce que la fin fait partie de l'état.
- **Le novice privé de Trancher** gagne tard : 56 victoires à 7 200 (médiane 6 290), 16 avant 6 000 et 10 avant 5 400.
  Le novice avec Trancher gagne tôt (médiane 3 540).
- **Le Scripté** ne gagne pas avant 6 000 sur 16 graines : 13 (plusDeCellule à 4 472), 15, 17, 24, 55, 62, 68 et 83
  (finDatee), 29 et 34 (plusDeCoeur à 5 752 et 2 421), et 37, 65, 86, 88, 91 et 96, gagnées après 6 000 (6 180 à
  7 160). À 5 400, il perd en plus les graines 33, 50, 58 et 94, gagnées entre 5 460 et 5 640. La médiane de ses
  victoires est 3 180.

### 3.2 Les seuils

| Critère | 7 200 | 6 000 | 5 400 |
|---|---|---|---|
| J2-33 Trancher, privé perd ≥ 80 % (D13) | manque | porter à 240 | **tient** |
| J2-33, novice gagne ≥ 60 % | tient | tient | tient |
| J2-32, novice dans [50, 80] % | porter à 240 (87) | porter à 240 (83) | porter à 240 (76) |
| J2-32, expert ≥ 90 % | porter à 240 (89) | porter à 240 (87) | **manque** (79 ; 70,0–85,8) |
| J2-38, graines 1 à 10 avant 6 000 | tient | tient | tient |
| J2-41, expert sans Trancher hors de l'anneau avant 5 400 | tient | tient | tient |
| J2-24, Premier contact (100 graines) | manque (0,358) | manque (0,354) | manque (0,350) |

### 3.3 Le prix pour les campagnes

La campagne 1 gagne Premier contact à 6 380 (essai CB, course 48772514611). Sous une fin à 6 000 ou à 5 400, elle s'y
arrêterait. Avec les campagnes 4, 9 et 10, ce seraient alors 4 campagnes sur 10 arrêtées à Premier contact, contre 3 à
7 200. Les campagnes 2, 3, 5, 6, 7 et 8 gagnent Premier contact entre 2 940 et 3 420.

## 4. Les campagnes 4, 9 et 10

### 4.1 Où elles se perdent

| Campagne | Graine du lieu | Issue à Premier contact (sans S8S, CB) | Sous S8S et R1 (CS) |
|---|---|---|---|
| 4 | 548615139 | finDatee à 7 199 | même empreinte (4245421132) |
| 9 | 4046735353 | finDatee à 7 199 | même empreinte (1023412527) |
| 10 | 1214019533 | finDatee à 7 199 | même empreinte (3194078350) |

Éveil et Le détour sont gagnés dans les trois campagnes (Le détour à 6 290). Joué au conteneur à la même graine de lieu
sans état porté, Premier contact donne la même issue et la même suite de tailles d'Azur. L'état porté (génome, marques,
profil, sort et humeur d'Azur) n'y est pour rien. Les variantes du Détour non plus : elles ne touchent pas
`contact.json`. Sous une fin datée à 6 000 ou à 5 400, ces trois campagnes s'arrêtent aussi à Premier contact.

### 4.2 Pourquoi (sondes, course 48772514611 ; mémoire du Scripté relue au conteneur, sous charge)

Le Scripté de Premier contact (politique-contact.js) n'approche la brèche que par deux gestes, chacun fait une seule
fois. L'étape 2 bis fait un Appel d'étendue sur la bouche de la brèche, une fois, et seulement si F2 est tenu. L'étape
4 bis fait un Appel près d'un bout de la coupe, une fois, et seulement après 600 tics de suite à 5 cellules au plus de
ce bout. La coupe (étape 4) demande un jeton libre et un bout à 2 cellules au plus du corps. La coupe de la brèche
(78–82 × 56–57) passe en x = 80, de y = 55 à y = 58.

- **Campagne 9 : Azur prend F2.** Le joueur ne tient jamais F2 (0 relevé sur 24). Azur a des cellules à 2 au plus du
  centre de F2 sur 21 relevés. L'étape 2 bis ne part donc jamais. Le corps reste à 26 à 33 cellules de la brèche. Le
  Scripté fait 61 Appels de gisement (sur F2 et, dans le délai DELAI_F2, sur le gisement révélé le plus riche hors F2,
  en (34, 36)) et 12 rappels, et
  ne mord que 2 fois, à 5 999 et à 6 599. Il ne coupe jamais (C reste à 0) et il n'y a pas de merci. Le joueur tombe de
  180 cellules à 37–50. Les graines de lieu 15, 24, 62 et 83 de l'essai C72 se perdent de même : F2 jamais tenu, Azur
  sur F2 sur 21 à 22 relevés, corps à 23–43 cellules de la brèche.
- **Campagne 10 : plus de jeton pour la coupe.** Le joueur tient F2 de 1 200 à 1 800 environ. L'Appel de la bouche part
  à 1 139, sur (77, 56). Une coupe part à 1 859 sur un Pont d'Azur, pas sur la brèche (C reste à 0). Azur reprend
  ensuite F2 (7 puis 19 cellules dans la zone). Dès 2 400, les deux jetons sont pris jusqu'à la fin : l'un reste
  épinglé sur la bouche (77, 56), l'autre est rappelé puis renvoyé sur F2 (49, 57) toutes les 600 tics (8 rappels, 11
  Appels de gisement). Il n'y a plus de jeton libre pour l'étape 4, alors que le corps est à 4 à 8 cellules des bouts
  de la coupe entre 2 100 et 4 800. Le joueur tombe de 182 cellules à 48.
- **Campagne 4 : hors de portée, jamais rapproché.** Le joueur tient F2 vers 1 200–1 800. L'Appel de la bouche part à
  1 139. Le corps arrive à 3 cellules (pas de 8 voisines) des bouts de la coupe à 1 800, puis reste entre 4 et 12
  cellules jusqu'à 6 900 (1 cellule au dernier relevé, à la fin datée), avec 1 à 2 jetons libres. Azur est dans la brèche sur 19 relevés sur 24. Aucune coupe ne
  part : aucun bout n'est à 2 cellules du corps. L'étape 4 bis commence deux fois à compter ses 600 tics (à 1 739 et à
  4 019), et la proximité se rompt les deux fois. Ses 73 Appels de gisement vont à F2 et à d'autres gisements. Azur
  maigrit de 136 cellules à 9 à 7 199 sans s'éteindre (une extinction vaudrait merci, décision 26 e du J2).
- **Les autres défaites du Scripté sur 100 graines** (C72) : 55 coupe la brèche (C à 1 vers 4 500) et met Azur à merci
  à 5 841 sans traiter avant la fin ; 68 coupe (C à 1 vers 2 400) sans merci ; 13 est dévorée par Azur (merci du joueur
  à 4 411) ; 17 tient F2 sur 2 relevés, reste à 1–4 cellules de la brèche, mord 5 fois et ne coupe pas, comme la
  campagne 4.

### 4.3 Chiffre de base

Le Scripté seul, sur 100 graines de lieu, perd ou gagne après 6 000 sur 16 graines (§ 3.1), dont 7 fins datées. Trois
campagnes sur 10 tombent sur une telle graine, ce qui est cohérent avec ce taux. Les campagnes ne révèlent pas un
défaut de l'enchaînement : elles tirent les graines de lieu où le Scripté de Premier contact ne sait pas finir.

### 4.4 Proposition (au directeur, non mesurée)

Le défaut est dans le Scripté (décisions 75 a, 79 b, 86 c et 91 a du J2), pas dans les données. Je propose une tâche,
essai d'abord, qui donne au Scripté de Premier contact :
- (a) l'Appel de la bouche (2 bis) même sans F2 tenu, quand F2 est pris par Azur (étape 2 ter) ou dès 2 400 (4:00),
  tant que la brèche n'est pas coupée ;
- (b) l'étape 4 bis répétable toutes les DELAI_BOUT (600) tics, avec une proximité comptée en cumul plutôt que d'affilée,
  et son Appel sur la cellule libre la plus proche du bout ;
- (c) une épingle posée sur la bouche depuis plus de DELAI_F2 tics, brèche non coupée et aucun jeton libre, relevée
  pour servir l'étape 4 bis.

Elle serait jugée sur J2-38 (graines 1 à 10, et la part avant 6 000 sur 100 graines, à comparer aux 84), sur les
campagnes 1 à 10, et sous la fin datée retenue.

## 5. Les seuils de la tâche

| Critère | Atteint | Preuve |
|---|---|---|
| Le détour : une variante où la Poussée est nécessaire (sans Poussée, F3 jamais tenu en fenêtre 1, ≥ 18/20) avec J2-38 | non | 0 à 1/20 en B, D4, D8, BW, D8W ; 2/100 en B100 ; 19/20 seulement en D32 relu à 600/240, où le Scripté gagne 1/20 |
| Le détour : une variante où le cran est nécessaire (Calme perd ≥ 18/20) avec J2-38 | non | 0 à 4/20 ; 2/100 en B100 ; 18/20 seulement en D32 relu à 600/240 |
| Garde-fou J2-38 (graines 1 à 10) | oui sur B, D4, D8 ; non sur BW, D8W, D16 et au-delà | 10/10 ; 8/10, 7/10, 8/10 |
| Garde-fou J2-41 (complet tenu en fenêtre 1, victoire ≥ 18/20) | oui sur B, D4, D8 | 20, 19, 20 ; 20, 18, 20 ; B100 98/100 |
| J2-24 rejugé | manque | Détour 0,71 à 0,77 ; Premier contact 0,350 à 0,358 (100 graines) |
| J2-23 rejugé | tient | 0,655 (B) à 0,685 (D8W), 20 graines |
| Premier contact : Trancher nécessaire (privé perd ≥ 80 %, D13) | oui à 5 400 ; à porter à 240 à 6 000 | 90/100 ; 84/100 |
| Garde-fou J2-38 à Premier contact | oui (7 200, 6 000, 5 400) | 10/10 |
| Campagnes 4, 9, 10 : diagnostic chiffré | oui | § 4.2 |

## 6. Recommandation et texte de la décision proposée

**Le détour.** Je recommande de garder les données de `j3` et de sortir la Poussée et le cran de la nécessité de
l'acte I. Aucun levier de la décision 64 b ne les rend nécessaires. Les leviers au-delà de la demande cassent le Scripté
avant de les rendre nécessaires. La parade de la décision 87 d, faite d'Appels, tient lieu de second chemin.

**Premier contact.** Je recommande la fin datée à 5 400. C'est la seule qui tient J2-33 pour Trancher, mais elle coûte
10 victoires sur 100 à l'expert, et la campagne 1. Si le directeur refuse ces prix, 6 000 demande 140 graines de plus
pour J2-33 (privé à 84 sur 100), et la nécessité de Trancher n'y est pas assurée.

**Les campagnes.** Je recommande la tâche Scripté du § 4.4, avant L3, essai d'abord.

Le texte proposé suit. Il est à adopter ou à modifier par le directeur.

> **Décision (proposée) — Le détour et Premier contact après les essais E-D (décision 64 b et h ; essais/detour-3,
> courses 48772514611, 48775235345, 48776125310 et 48778590946).**
>
> (a) **Le détour garde ses données de `j3`** (F3 en (57, 72), `duree` 900, `une` vrai ; décision 87 c du J2). Aucune
> variante n'est retenue. La règle `relie` garde une seule durée : la durée par fenêtre n'est pas adoptée. Mesuré : F3
> éloigné de 4 et de 8 cellules, durées 900/240 et 600/240 (et, hors demande, F3 éloigné de 16, 24 et 32 cellules) ;
> sans Poussée, F3 jamais tenu en fenêtre 1 sur 0 à 1 graine sur 20 aux variantes qui tiennent J2-38, et sur 2 sur 100
> aux données de `j3` ; au Calme, 0 à 4 défaites sur 20, et 2 sur 100 ; le Scripté complet gagne 98 parties sur 100.
>
> (b) **La Poussée et le cran sortent des ablations de l'acte I** (J2-33) et des lignes de nécessité du Détour (J2-41),
> comme la Morsure (décision 64 f). Ce sont des notions utiles non nécessaires à l'acte I. Elles deviennent nécessaires
> sur un lieu de l'acte II, que le directeur désigne, et s'y mesurent. Les critères refondus citent leur ancienne forme :
> - J2-33 : « cran et Poussée au Détour : privé, il perd dans au moins 80 % des graines » (mesuré : 9 à 13 sur 20 ; le
>   novice privé de cran joue la même partie que le novice) ;
> - J2-41, Poussée : « Scripté sans Poussée, F3 non tenu à l'évaluation du tic 3 600 dans au moins 18 graines sur 20 ;
>   Scripté complet, F3 tenu à chaque évaluation de [3 600, 3 719] dans au moins 18 graines sur 20 », lue sous la
>   décision 87 (b) comme « jamais tenu dans [3 600, 4 499] » (mesuré : 2 sur 100) ;
> - J2-41, cran : « Scripté au cran bloqué sur Calme, F3 non tenu dans la fenêtre [5 400, 5 519] dans au moins 18
>   graines sur 20 » (lue « le Scripté perd » ; mesuré : 2 sur 100).
>
> La ligne « premier coeurRepu à 30 % près de 4:40 » reste, et la victoire du Scripté complet (≥ 18 sur 20) reste aussi.
> La table de nécessité du J2 (§ 4.1) retire les lignes « Poussée » et « Cran du pouls » du Détour. J2-24 reste à la
> dette au Détour (0,71 à 0,77) et à Premier contact (0,350 sur 100 graines à la fin 5 400) ; J2-23 tient (0,65).
>
> (c) **Premier contact : fin datée à 5 400** (`contact.json`, `fin` 5 400 au lieu de 7 200). Trancher devient
> nécessaire : le novice privé perd 90 parties sur 100 (Wilson 82,6–94,5), le novice avec Trancher en gagne 76, et J2-38
> tient (10 sur 10 avant 5 400 ; 80 sur 100). L'expert sans Trancher n'entre pas dans l'anneau avant 5 400 (20 sur 20).
> Prix connus : l'expert gagne 79 parties sur 100 (J2-32 à 90 % manque, contre 89 à 7 200) ; la campagne 1, gagnée à
> 6 380, s'arrête à Premier contact. La chronique de Premier contact et le texte de la fin à l'écran suivent la nouvelle
> fin (tâche de `j3`, essai d'abord).
>
> (d) **Les campagnes 4, 9 et 10** s'arrêtent à Premier contact par trois défauts du Scripté de ce lieu : Azur prend
> F2, et l'Appel de la bouche, qui demande F2 tenu, ne part jamais ; les deux jetons restent épinglés (bouche et F2) ;
> le corps reste hors de portée des bouts de la coupe, et l'étape 4 bis ne part jamais. L'état porté et les variantes
> n'y sont pour rien (empreintes égales sous S8S, issue égale sans état porté). Une tâche avant L3, essai d'abord,
> donne au Scripté de Premier contact : l'Appel de la bouche sans F2 tenu quand F2 est pris ou dès 2 400 ; l'étape 4 bis
> répétable (DELAI_BOUT), proximité en cumul ; l'épingle de la bouche relevée après DELAI_F2 quand aucun jeton n'est
> libre. Elle est jugée sur J2-38 (graines 1 à 10, et la part avant la fin sur 100), et sur les campagnes 1 à 10 à la
> fin datée retenue.

## 7. Au directeur

1. **Le Détour ne peut pas porter la Poussée et le cran sans changer une règle.** Il faut choisir entre leur sortie de
   la nécessité de l'acte I (proposée, § 6 b) et une refonte qui touche la Poussée (quantité, moment) ou la parade
   (décision 87 d), non mesurée (§ 2.7).
2. **Premier contact : 5 400 ou 6 000.** 5 400 tient J2-33, mais l'expert y tombe à 79 et la campagne 1 s'y perd.
   6 000 garde l'expert à 87 et laisse J2-33 indécis (84 sur 100, à porter à 240).
3. **J2-32 au Détour** : avec les données de `j3`, le novice gagne 8 parties sur 20 et l'expert 10. Le Détour reste
   une pièce à pile ou face pour les automates qui lisent l'objectif. Ce n'est pas l'objet de cette tâche, mais il faut
   le savoir avant L3.
4. **Le Scripté de Premier contact** perd ou finit après 6 000 sur 16 graines sur 100. La correction du § 4.4 touche des
   décisions du J2 (75 a, 79 b, 86 c, 91 a) : elle passe par le directeur.

## 8. Limites, coûts et reproduction

**Limites.**
- Le Détour est jugé sur 20 graines par variante (100 aux données de `j3`, pour les bras du Scripté seulement). Les bras
  qui lisent l'objectif (novice, privés, expert) n'ont que 20 graines : leurs parts ne passent pas par D13.
- Les durées par fenêtre sont relues hors course pour le Scripté. C'est exact parce que le Scripté ne lit pas l'objectif
  (les courses BW et D8W donnent les mêmes victoires que la relecture : 17 et 16).
- D16, D24 et D32 ne passent pas par `placeValide`. Les places sont dans la boîte ronde (rayon 55 autour de (57, 57)).
- SANSPARADE est un diagnostic. Ce n'est pas une variante proposée : la parade est une décision prise (87 d).
- Les sondes des campagnes relèvent toutes les 300 tics. Les instants entre deux relevés sont estimés. La relecture de
  la mémoire du Scripté a été jouée au conteneur, sous charge, sur 3 parties ; ces sondes ne sont pas commises (outils
  jetables).
- La proposition du § 4.4 n'est pas mesurée.
- J2-24 à Premier contact sur 20 graines valait 0,2935 à 5 400 : sur 100 graines, c'est 0,350. Une part sur 20 graines
  ne suffit pas pour J2-24.

**Coût en heures-cœur.** C'est la somme des durées des tâches, lue par `tools/releve-ci.mjs` (`gh api
repos/.../actions/runs/<id>/jobs`), multipliée par 4 vCPU.

| Course | Commit | Contenu | Tâches | Heures-cœur |
|---|---|---|---|---|
| 48772514611 | 31d3f27 | vague 1 : B, D4, D8, BW, D8W (7 bras, 20 graines) ; C72, C60, C54 (100 graines) ; campagnes CB (1 à 10) et CS (3, 4, 9, 10) ; sondes | 11 | 3,352 |
| 48775235345 | 27e09e5 | vague 2 : D16, D24, D32 (7 bras) ; J2-18 de l'expert à Premier contact (7 200 et 5 400) et à La lampe | 6 | 0,784 |
| 48776125310 | 035ed90 | vague 3 : B100 (3 bras, 100 graines) ; expert de Premier contact à 7 200, 6 000 et 5 400 (100 graines) | 5 | 1,164 |
| 48778590946 | 1befe56 | vague 4 : SPB, SPD8 (Scripté sans parade, 3 bras) | 3 | 0,193 |
| **Total** | | | | **5,493** |

**Reproduction.** Depuis la racine d'une copie d'`essais/detour-3` (une tâche de `essais/jobs/` en donne la ligne) :

```
RENDRE=1 EXPL=16 OBJF6=2 SF6T=1 F6P=46,64 SF6=20 SUCC=1 F3P=57,80 bash essais/outils/tache-detour3.sh D8 \
  J2-38:detour:scripte:1-20 J2-41:detour:sansPoussee:1-20 J2-41:detour:cranCalme:1-20
node tools/releve-ci.mjs --run 48772514611 --sortie <dossier>/
node essais/outils/bilan-detour3.mjs <dossier> --essai D8 --durees 900,240
node essais/outils/bilan-detour3.mjs <dossier> --essai C54 --fin 5400
```

Les tâches d'essai (`essais/jobs/*.sh`) sont retirées de la tête de la branche ; chaque vague est dans son commit.
