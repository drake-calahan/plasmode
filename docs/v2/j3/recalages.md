# Registre des recalages des lieux de l'acte II

Cahier du jalon 3, partie 4 § 5, critère J3-84 (leçons a et c). `tools/verifier-recalages.mjs`, appelé par
`npm run verifier`, compare pour chaque lieu livré les clés de `src/logique/lieux/<lieu>.json` changées depuis son commit
de livraison aux lignes du tableau « Recalages ». Chaque clé changée a sa ligne ; un levier qui change une règle de lieu
(marqué « directeur » au § 3 de la partie 4) cite la décision du directeur.

Mode d'emploi :

- un lot de livraison (L2 à L8) ajoute la ligne de son lieu au tableau « Livraisons » (le commit joué par J3-64 à J3-71,
  et la décision qui le livre) ;
- chaque recalage ajoute une ligne par clé changée au tableau « Recalages » : le levier (numéro du § 3 du lieu, suivi de
  « (directeur) » quand c'en est un), la clé (chemin JSON, par exemple `gisements[5].richesse10`), la valeur avant et
  après, le fichier d'essai (`docs/v2/j3/verif-<lieu>-<essai>.jsonl`), les graines, le verdict, la décision (« — » sans
  décision requise).

Au lot L1, aucun lieu de l'acte II n'est livré : les deux tableaux sont vides.

Lot L2D (décision 112, refonte du Dédale) : les clés changées de `dedale.json` sont inscrites au tableau « Recalages »
avant toute livraison, pour la trace (l'outil ne les juge que pour un lieu livré) ; la colonne « Levier » y nomme la
partie de la décision 112 (a : culs-de-sac, b : G3) ou le levier 5 (les relais).

Lot L3, tâche 5 (décision 145, § 0.32 du cahier) : les données de `carmin.json` changées par la décision avant toute
livraison de Carmin sont inscrites au tableau « Recalages », pour la trace, comme celles du Dédale au lot L2D ; la
colonne « Levier » y nomme le point de la décision (« 145 b (directeur) » : les jetons de Carmin, une donnée décidée par le
directeur hors des leviers du § 3.1).

Sprint S1, lot S1-1a (décisions 151 et 152, § 0.34 du cahier) : les données neuves `service`, `usure`, `jetonsJoueur` et la
notion `priorite` des quatre lieux de l'acte I sont inscrites au tableau « Recalages », pour la trace (l'acte I n'a pas de
ligne au tableau « Livraisons » : l'outil ne le juge pas) ; la colonne « Levier » y nomme la proposition du cahier S1
(`docs/v2/s1/SPEC.md` § 0.3 : 2 service, 3 d'abord, 5 usure, 6 jetons). Le dédale et Carmin n'ont aucune de ces données.

Tableau « Leviers » (lot L2, tâche 1) : la tâche de relevé d'un lieu y déclare ses leviers du § 3 de la partie 4, dans
leur ordre : le numéro (« (directeur) » pour une règle de lieu, § 8.2), les clés de données qu'il change (« — » pour une
règle), son pas et sa borne, sa condition, la décision. L'outil refuse un levier de données sans clé, un levier directeur
qui ne cite ni sa décision ni « au directeur », un levier déclaré deux fois ; pour un lieu livré qui déclare ses leviers,
une ligne de recalage qui nomme un levier non déclaré ou une clé hors de son levier. Les leviers de Le dédale sont lus par
`tools/verif-dedale.mjs` (`--prochain`) et éprouvés par `tests/verif-dedale.test.mjs` (1) ; ceux de Carmin (lot L3, tâche 1)
par `tools/verif-carmin.mjs` (`--prochain`) et `tests/verif-carmin.test.mjs` (1). Carmin n'est pas livré : sa ligne au
tableau « Livraisons » attend J3-64, J3-70 et J3-71 (tâches 2 et 3 du lot L3). Le dédale est livré au sens
du § 5 de la partie 4 depuis la tâche 4 du lot L2 (lot-l2-4.md) : J3-60, J3-68, J3-70, J3-73 et J3-74 tiennent, contre-éprouvés
(§ 0.22, décision 115) ; sa ligne au tableau « Livraisons » nomme le commit dont les relevés de la tâche 3 ont été joués
(forme d'avant : « Le dédale n'est pas livré : sa ligne au tableau « Livraisons » vient de la tâche 2 du lot L2 »).

## Livraisons

| Lieu | Commit de livraison | Décision |
|---|---|---|
| dedale | 01e9f05 | décision 115 (§ 0.22) : la refonte tient, contre-éprouvée (L2D, L2 tâche 3) ; livré à L2 tâche 4 |

## Recalages

| Lieu | Levier | Clé | Avant | Après | Essai | Graines | Verdict | Décision |
|---|---|---|---|---|---|---|---|---|
| dedale | refonte (112 a) | `gisements[1].x` | 70 | 84 | `docs/v2/j3/verif-dedale-l2d.jsonl`, `docs/v2/j3/arene-dedale-73c-l2d.jsonl` | 1 à 10 | seuil 112 (e) tenu (10/10, médiane 6 190 = 0,86 de la fin, r 0,679, 0 sortie sans deplacerCoeur, culs-de-sac 8/10) ; J3-68 tenu | décision 112 (lot L2D, lot-l2d.md) |
| dedale | refonte (112 a) | `gisements[1].y` | 44 | 58 | `docs/v2/j3/verif-dedale-l2d.jsonl`, `docs/v2/j3/arene-dedale-73c-l2d.jsonl` | 1 à 10 | seuil 112 (e) tenu (10/10, médiane 6 190 = 0,86 de la fin, r 0,679, 0 sortie sans deplacerCoeur, culs-de-sac 8/10) ; J3-68 tenu | décision 112 (lot L2D, lot-l2d.md) |
| dedale | refonte (112 a) | `gisements[2].x` | 40 | 31 | `docs/v2/j3/verif-dedale-l2d.jsonl`, `docs/v2/j3/arene-dedale-73c-l2d.jsonl` | 1 à 10 | seuil 112 (e) tenu (10/10, médiane 6 190 = 0,86 de la fin, r 0,679, 0 sortie sans deplacerCoeur, culs-de-sac 8/10) ; J3-68 tenu | décision 112 (lot L2D, lot-l2d.md) |
| dedale | refonte (112 a) | `gisements[2].y` | 84 | 66 | `docs/v2/j3/verif-dedale-l2d.jsonl`, `docs/v2/j3/arene-dedale-73c-l2d.jsonl` | 1 à 10 | seuil 112 (e) tenu (10/10, médiane 6 190 = 0,86 de la fin, r 0,679, 0 sortie sans deplacerCoeur, culs-de-sac 8/10) ; J3-68 tenu | décision 112 (lot L2D, lot-l2d.md) |
| dedale | refonte (112 b) | `gisements[3].x` | 110 | 90 | `docs/v2/j3/verif-dedale-l2d.jsonl`, `docs/v2/j3/arene-dedale-73c-l2d.jsonl` | 1 à 10 | seuil 112 (e) tenu (10/10, médiane 6 190 = 0,86 de la fin, r 0,679, 0 sortie sans deplacerCoeur, culs-de-sac 8/10) ; J3-68 tenu | décision 112 (lot L2D, lot-l2d.md) |
| dedale | refonte (112 b) | `gisements[3].y` | 72 | 49 | `docs/v2/j3/verif-dedale-l2d.jsonl`, `docs/v2/j3/arene-dedale-73c-l2d.jsonl` | 1 à 10 | seuil 112 (e) tenu (10/10, médiane 6 190 = 0,86 de la fin, r 0,679, 0 sortie sans deplacerCoeur, culs-de-sac 8/10) ; J3-68 tenu | décision 112 (lot L2D, lot-l2d.md) |
| dedale | 5 | `gisements[7]` | absent | { numero 7, (54, 77), rayon 2, parCellule 46 (598 S), richesse10 15, odorat 6 } | `docs/v2/j3/verif-dedale-l2d.jsonl`, `docs/v2/j3/arene-dedale-73c-l2d.jsonl` | 1 à 10 | seuil 112 (e) tenu (10/10, médiane 6 190 = 0,86 de la fin, r 0,679, 0 sortie sans deplacerCoeur, culs-de-sac 8/10) ; J3-68 tenu | décision 112 (lot L2D, lot-l2d.md) |
| dedale | 5 | `gisements[8]` | absent | { numero 8, (36, 45), rayon 2, parCellule 46 (598 S), richesse10 15, odorat 6 } | `docs/v2/j3/verif-dedale-l2d.jsonl`, `docs/v2/j3/arene-dedale-73c-l2d.jsonl` | 1 à 10 | seuil 112 (e) tenu (10/10, médiane 6 190 = 0,86 de la fin, r 0,679, 0 sortie sans deplacerCoeur, culs-de-sac 8/10) ; J3-68 tenu | décision 112 (lot L2D, lot-l2d.md) |
| dedale | 5 | `gisements[9]` | absent | { numero 9, (71, 32), rayon 2, parCellule 46 (598 S), richesse10 15, odorat 6 } | `docs/v2/j3/verif-dedale-l2d.jsonl`, `docs/v2/j3/arene-dedale-73c-l2d.jsonl` | 1 à 10 | seuil 112 (e) tenu (10/10, médiane 6 190 = 0,86 de la fin, r 0,679, 0 sortie sans deplacerCoeur, culs-de-sac 8/10) ; J3-68 tenu | décision 112 (lot L2D, lot-l2d.md) |
| carmin | 145 b (directeur) | `rivales[0].jetons` | 3 | 4 | `docs/v2/j3/raids-carmin-l3-5-avant.json`, `docs/v2/j3/raids-carmin-l3-5-apres.json` (`tools/sondes/raids-carmin-l35.mjs --graines=1-10`) | 1 à 10 | avant : 99,25 % des décisions de Carmin (3 573 sur 3 600) échouent sur les jetons, 0 raid ; après : 97,83 % (3 522 sur 3 600), 0 raid, 0 partie sur 10 (sous 3 sur 10 : `desRonde` au directeur, 145 b) ; `raid.jetons` (3) et `raids.desRonde` (3) inchangés | décision 145 (b) (§ 0.32 ; lot L3, tâche 5, lot-l3-5.md) |
| eveil | S1, 2 (directeur) | `service` | absente (« max ») | « relatif » | `docs/v2/s1/releves/` : J1-01 (`j1-01.jsonl`), S1-08 (`s1-08*.jsonl`), S1-10 (`usure-*.jsonl`) | 1 à 10 | J1-01 10/10 (moyenne 1 242) ; J2-38 10/10 ; S1-10 à l'écran 0 % (3,4 % avant), 10/10 gagnées ; avec « d'abord » sur B, A usée 10/10 (au directeur) | décision 151 (§ 0.34 du cahier du J3 ; lot-s1-1a.md) |
| eveil | S1, 5 (directeur) | `usure` | absente | 300 | `docs/v2/s1/releves/` : J1-01 (`j1-01.jsonl`), S1-08 (`s1-08*.jsonl`), S1-10 (`usure-*.jsonl`) | 1 à 10 | J1-01 10/10 (moyenne 1 242) ; J2-38 10/10 ; S1-10 à l'écran 0 % (3,4 % avant), 10/10 gagnées ; avec « d'abord » sur B, A usée 10/10 (au directeur) | décision 151 (§ 0.34 du cahier du J3 ; lot-s1-1a.md) |
| eveil | S1, 6 (directeur) | `jetonsJoueur` | absente (2, l'acte I) | 2 | `docs/v2/s1/releves/` : J1-01 (`j1-01.jsonl`), S1-08 (`s1-08*.jsonl`), S1-10 (`usure-*.jsonl`) | 1 à 10 | J1-01 10/10 (moyenne 1 242) ; J2-38 10/10 ; S1-10 à l'écran 0 % (3,4 % avant), 10/10 gagnées ; avec « d'abord » sur B, A usée 10/10 (au directeur) | décision 151 (§ 0.34 du cahier du J3 ; lot-s1-1a.md) |
| eveil | S1, 3 (directeur) | `notions[1]` | (priorite absente) | `priorite` ajoutée | `docs/v2/s1/releves/` : J1-01 (`j1-01.jsonl`), S1-08 (`s1-08*.jsonl`), S1-10 (`usure-*.jsonl`) | 1 à 10 | J1-01 10/10 (moyenne 1 242) ; J2-38 10/10 ; S1-10 à l'écran 0 % (3,4 % avant), 10/10 gagnées ; avec « d'abord » sur B, A usée 10/10 (au directeur) | décision 151 (§ 0.34 du cahier du J3 ; lot-s1-1a.md) |
| detour | S1, 2 (directeur) | `service` | absente (« max ») | « relatif » | `docs/v2/s1/releves/` : J2-38 (`j2-38-detour.jsonl`), S1-10 (`usure-*.jsonl`) | 1 à 10 | J2-38 10/10 au tic 6 290 ; S1-10 à l'écran 4,0 % (1,4 % avant), 29 usées sur 173, 10/10 gagnées (9 avant) | décision 151 (§ 0.34 du cahier du J3 ; lot-s1-1a.md) |
| detour | S1, 5 (directeur) | `usure` | absente | 300 | `docs/v2/s1/releves/` : J2-38 (`j2-38-detour.jsonl`), S1-10 (`usure-*.jsonl`) | 1 à 10 | J2-38 10/10 au tic 6 290 ; S1-10 à l'écran 4,0 % (1,4 % avant), 29 usées sur 173, 10/10 gagnées (9 avant) | décision 151 (§ 0.34 du cahier du J3 ; lot-s1-1a.md) |
| detour | S1, 6 (directeur) | `jetonsJoueur` | absente (2, l'acte I) | 3 | `docs/v2/s1/releves/` : J2-38 (`j2-38-detour.jsonl`), S1-10 (`usure-*.jsonl`) | 1 à 10 | J2-38 10/10 au tic 6 290 ; S1-10 à l'écran 4,0 % (1,4 % avant), 29 usées sur 173, 10/10 gagnées (9 avant) | décision 151 (§ 0.34 du cahier du J3 ; lot-s1-1a.md) |
| detour | S1, 3 (directeur) | `notions[1]` | (priorite absente) | `priorite` ajoutée | `docs/v2/s1/releves/` : J2-38 (`j2-38-detour.jsonl`), S1-10 (`usure-*.jsonl`) | 1 à 10 | J2-38 10/10 au tic 6 290 ; S1-10 à l'écran 4,0 % (1,4 % avant), 29 usées sur 173, 10/10 gagnées (9 avant) | décision 151 (§ 0.34 du cahier du J3 ; lot-s1-1a.md) |
| contact | S1, 2 (directeur) | `service` | absente (« max ») | « relatif » | `docs/v2/s1/releves/` : J2-38 (`j2-38-contact.jsonl`), merci (`merci-contact.jsonl`), S1-10 (`usure-*.jsonl`) | 1 à 10 | J2-38 10/10 (Scripté adapté, étape 5 bis) ; S1-10 à l'écran 0 % (18,3 % avant), 13 usées sur 76, 10/10 gagnées (9 avant) ; merci 10/10 à l'écran (9 avant) | décision 151 (§ 0.34 du cahier du J3 ; lot-s1-1a.md) |
| contact | S1, 5 (directeur) | `usure` | absente | 300 | `docs/v2/s1/releves/` : J2-38 (`j2-38-contact.jsonl`), merci (`merci-contact.jsonl`), S1-10 (`usure-*.jsonl`) | 1 à 10 | J2-38 10/10 (Scripté adapté, étape 5 bis) ; S1-10 à l'écran 0 % (18,3 % avant), 13 usées sur 76, 10/10 gagnées (9 avant) ; merci 10/10 à l'écran (9 avant) | décision 151 (§ 0.34 du cahier du J3 ; lot-s1-1a.md) |
| contact | S1, 6 (directeur) | `jetonsJoueur` | absente (2, l'acte I) | 3 | `docs/v2/s1/releves/` : J2-38 (`j2-38-contact.jsonl`), merci (`merci-contact.jsonl`), S1-10 (`usure-*.jsonl`) | 1 à 10 | J2-38 10/10 (Scripté adapté, étape 5 bis) ; S1-10 à l'écran 0 % (18,3 % avant), 13 usées sur 76, 10/10 gagnées (9 avant) ; merci 10/10 à l'écran (9 avant) | décision 151 (§ 0.34 du cahier du J3 ; lot-s1-1a.md) |
| contact | S1, 3 (directeur) | `notions[1]` | (priorite absente) | `priorite` ajoutée | `docs/v2/s1/releves/` : J2-38 (`j2-38-contact.jsonl`), merci (`merci-contact.jsonl`), S1-10 (`usure-*.jsonl`) | 1 à 10 | J2-38 10/10 (Scripté adapté, étape 5 bis) ; S1-10 à l'écran 0 % (18,3 % avant), 13 usées sur 76, 10/10 gagnées (9 avant) ; merci 10/10 à l'écran (9 avant) | décision 151 (§ 0.34 du cahier du J3 ; lot-s1-1a.md) |
| lampe | S1, 2 (directeur) | `service` | absente (« max ») | « relatif » | `docs/v2/s1/releves/` : J2-38 (`j2-38-lampe.jsonl`), S1-10 (`usure-*.jsonl`) | 1 à 10 | J2-38 10/10 ; S1-10 à l'écran 0,02 % (21,6 % avant), 24 usées sur 144, 9/10 gagnées (10 avant ; graine 7 au directeur) | décision 151 (§ 0.34 du cahier du J3 ; lot-s1-1a.md) |
| lampe | S1, 5 (directeur) | `usure` | absente | 300 | `docs/v2/s1/releves/` : J2-38 (`j2-38-lampe.jsonl`), S1-10 (`usure-*.jsonl`) | 1 à 10 | J2-38 10/10 ; S1-10 à l'écran 0,02 % (21,6 % avant), 24 usées sur 144, 9/10 gagnées (10 avant ; graine 7 au directeur) | décision 151 (§ 0.34 du cahier du J3 ; lot-s1-1a.md) |
| lampe | S1, 6 (directeur) | `jetonsJoueur` | absente (2, l'acte I) | 3 | `docs/v2/s1/releves/` : J2-38 (`j2-38-lampe.jsonl`), S1-10 (`usure-*.jsonl`) | 1 à 10 | J2-38 10/10 ; S1-10 à l'écran 0,02 % (21,6 % avant), 24 usées sur 144, 9/10 gagnées (10 avant ; graine 7 au directeur) | décision 151 (§ 0.34 du cahier du J3 ; lot-s1-1a.md) |
| lampe | S1, 3 (directeur) | `notions[1]` | (priorite absente) | `priorite` ajoutée | `docs/v2/s1/releves/` : J2-38 (`j2-38-lampe.jsonl`), S1-10 (`usure-*.jsonl`) | 1 à 10 | J2-38 10/10 ; S1-10 à l'écran 0,02 % (21,6 % avant), 24 usées sur 144, 9/10 gagnées (10 avant ; graine 7 au directeur) | décision 151 (§ 0.34 du cahier du J3 ; lot-s1-1a.md) |
| contact | S1, 10 (directeur) | `objectif.siege` | absente (« breche ») | « sansBreche » | `docs/v2/s1/releves/` : merci (`s1-11.jsonl`, `s1b-merci-apres-tenir.jsonl`), J2-38 (`s1b-j2-38-contact-apres-tenir.jsonl`), J2-41 (`s1b-j2-41-contact-sans-coupe.jsonl`) | 1 à 10 (S1-11), 1 à 15 (J2-38), 1 à 20 (J2-41) | naïf 10 mercis et 10 victoires sur 10 (0 avant) ; écran 10/10 ; inerte 0 ; J2-38 15/15 ; J2-41 sans coupe 2/20 (au directeur) | décision 151 a et b (§ 0.34 du cahier du J3 ; lot-s1-1b.md) |
| contact | S1, 8 (directeur) | `aides[1]` | (tenir absente) | `tenir` ajoutée | `docs/v2/s1/releves/` : S1-16 b (`s1b-tenir-naif.jsonl`), J2-38 (`s1b-j2-38-contact-apres-tenir.jsonl`) | 1 à 10 (S1-16 b), 1 à 15 (J2-38) | naïf avec Tenir 7/10, sans 10/10 (au directeur) ; J2-38 15/15 | décision 151 a (§ 0.34 du cahier du J3 ; lot-s1-1b.md) |
| lampe | S1, 8 (directeur) | `aides[1]` | (tenir absente) | `tenir` ajoutée | `docs/v2/s1/releves/` : J2-38 (`s1b-j2-38-lampe.jsonl`) | 1 à 15 | J2-38 15/15 ; gardée ouverte par la règle J2-50 des lieux qui suivent (au directeur) | décision 151 a (§ 0.34 du cahier du J3 ; lot-s1-1b.md) |
| eveil | S1, 21 (directeur) | `tresorMinJoueur` | absente (1 S) | 5 | `docs/v2/s1/releves/` : J2-38 (`s1c-j2-38-eveil.jsonl`), Poussées (`s1c-poussees-scriptes.jsonl`), J1-01 (`s1c-j1-01.jsonl`) | 1 à 10 | J2-38 10/10 ; J1-01 10/10 (moyenne 1 242) ; aucune Poussée au Scripté | décision 151 i (§ 0.34 du cahier du J3 ; lot-s1-1c.md) |
| detour | S1, 21 (directeur) | `tresorMinJoueur` | absente (1 S) | 5 | `docs/v2/s1/releves/` : J2-38 (`s1c-j2-38-detour.jsonl`), Poussées (`s1c-poussees-scriptes.jsonl`) | 1 à 10 | J2-38 10/10 au tic 6 290 ; 43 Poussées au Scripté, 0 refusée, 15 S au moins | décision 151 i (§ 0.34 du cahier du J3 ; lot-s1-1c.md) |
| contact | S1, 21 (directeur) | `tresorMinJoueur` | absente (1 S) | 5 | `docs/v2/s1/releves/` : J2-38 (`s1c-j2-38-contact.jsonl`), Poussées (`s1c-poussees-scriptes.jsonl`), merci (`s1c-s1-11.jsonl`) | 1 à 10 | J2-38 10/10 ; naïf et écran 10/10 (S1-11) ; aucune Poussée au Scripté | décision 151 i (§ 0.34 du cahier du J3 ; lot-s1-1c.md) |
| lampe | S1, 21 (directeur) | `tresorMinJoueur` | absente (1 S) | 5 | `docs/v2/s1/releves/` : J2-38 (`s1c-j2-38-lampe.jsonl`), Poussées (`s1c-poussees-scriptes.jsonl`) | 1 à 10 | J2-38 10/10 ; 8 Poussées au Scripté, 0 refusée, 15 S au moins | décision 151 i (§ 0.34 du cahier du J3 ; lot-s1-1c.md) |

## Leviers

| Lieu | Levier | Clés | Pas et borne | Condition | Décision |
|---|---|---|---|---|---|
| dedale | 1 | `murs.anneaux[2].breches[0].y0`, `murs.anneaux[2].breches[0].y1` | la brèche de l'anneau C glisse de 2 rangées (y 70 à 74 → y 68 à 72, L0 151 → 150 ; puis y 66 à 70, L0 148) ; borne : J3-60 (5), L0 adopté ± 3, 148 à 154 pas depuis la décision 112 a (avant : 150 à 158, y0 68 seul), soit y0 68 et 66 (mesure du lot L2D, `node tools/verif-dedale.mjs --longueurs`) ; au-delà, au directeur | J3-74 manque (r < 0,4) ou le Scripté sort après 11:00 | — |
| dedale | 2 | `gisements[3].richesse10` | G3 de 20 à 25 (richesse 2,5), une fois | r < 0,4 alors que le corps tient G3 | — |
| dedale | 3 (directeur) | — | prix d'un pas du cœur de 2 S à 1,5 S (règle, `PRIX_PAS_COEUR` de `src/logique/coeur.js`) | après les leviers 1, 2 et 5 (ordre 1, 2, 5, 3 : décision 108 h), J3-74 ou J3-68 manque encore | au directeur (aucune décision au cahier ; docs/v2/j3/lot-l2-1.md) |
| dedale | 4 (directeur) | — | règle du lieu `migrationBornee {cx, cy, rayon}` : la migration de faim du cœur de départ ne sort pas du disque (62, 62, 42) | J3-73 manque (le cœur de départ sort sans `deplacerCoeur`) ; décision 38 : seulement si J3-73 (c) manque | décision 38 |
| dedale | 5 | `gisements[7].parCellule`, `gisements[8].parCellule`, `gisements[9].parCellule` | les trois gisements relais du chemin, au lieu depuis la décision 112 b (lot L2D) : aux pas 41, 76 et 109, (54, 77), (36, 45), (71, 32), rayon 2, richesse 1,5, odorat 6 (comme b1), 598 S chacun ; le levier les porte à 897 S (299 S reste jouable à l'essai) ; jamais dans un cul-de-sac ; le chemin reste de 151 pas (`tests/verif-dedale.test.mjs` (1) bis). Forme d'avant (lot L2R) : clés `gisements[7]` à `gisements[9]` ajoutées aux pas 40, 75 et 140, (55, 77), (37, 46), (92, 61), 299, puis 598, puis 897 S | après les leviers 1 et 2, J3-68 ou J3-74 manque encore ; avant le levier 3 | décision 108 b (décision 109 D1 : la ligne au tableau ; décision 112 b : les relais au lieu) |
| carmin | 1 | `objectif.quantite` | le seuil de 100 P descend au plus grand entier sous 0,9 × S* mesuré (S* : le stock de P médian à la fin du Scripté complet, graines 1 à 10 ; Choix du lot L3, tâche 1), une fois par essai ; borne : au-dessus de 1,1 × 80,8 = 89 P (sans Citerne, il faut perdre), soit 90 à 100 ; la variante (90 P au tic 5 400) ne bouge pas | J3-64 manque par stock insuffisant (cause 5) et une valeur est admise (`quantiteLevier1` de `tools/verif-carmin.mjs`) | — |
| carmin | 2 | `observateur.plafond` | le plafond du laborantin de 3 à 2, une fois | l'antibiotique tombe dans plus de 30 % des parties du Scripté (J3-64, graines 1 à 10) | — |
| carmin | 3 | `gisements[8].x`, `gisements[8].y` | C2 rapprochée du départ par pas de 5 cellules sur la droite C2 → départ, arrondie à la cellule : (46, 92) → (43, 88), (40, 84), (38, 80) (`node tools/verif-carmin.mjs --places`) ; au plus 3 pas (Choix du lot L3, tâche 1 : au-delà, C2 passerait plus près du départ que C1), chaque disque libre de mur et loin des autres gisements (`tests/verif-carmin.test.mjs` (1) bis) | le raid prend C2 (pont non sauvé, C2 non tenue au `raidFini`) dans plus de 50 % des graines malgré la parade | — |
| carmin | 4 (directeur) | `raids.desRonde` | `raids.desRonde` de 3 à 4 (règle du lieu, § 3.1 et § 8.2) | C2 encore prise au dernier pas du levier 3 | au directeur (aucune décision au cahier ; docs/v2/j3/lot-l3-1.md) |
| carmin | 5 | `gisements[3].richesse10`, `gisements[5].richesse10` | « G3 et G5 en richesse 1,5 » : la valeur est ambiguë (G5 est déjà à 15 ; G3 passerait de 20 à 15, moins de S) ; aucun essai avant décision | le S manque pour bâtir la Citerne avant 6:00 (Citerne active après le tic 3 600, ou jamais, dans plus de la moitié des parties) | au directeur (sens de la valeur ; docs/v2/j3/lot-l3-1.md) |
