# Budget des batteries et des essais du J3 (J3-109)

Tenu à partir du lot K1 (cahier du J3, partie 5 § 7.3 et § 10.F ; décision 49 du § 0.8 : plafond de premier passage
219 heures-cœur). Chaque lot de batteries écrit sa ligne : avant la poussée, sa projection (parties × coût d'une partie
mesuré par J3-82) ; après, la dépense réelle tirée des durées des tâches que donne l'API REST
(`node tools/releve-ci.mjs --run <id>`, champ `occupation`). Une poussée dont la projection ferait dépasser le plafond
n'est pas faite avant une décision du directeur.

Deux chiffres, nommés partout :

- **occupation des machines** : somme des durées des tâches du run (début et fin selon l'API), × 4 vCPU par tâche, en
  heures-cœur ; c'est la dépense comptée au plafond ;
- **temps de calcul** : somme des temps des parties publiés par les tâches (lignes « @@ tache » des batteries,
  « resume.txt » des essais), en heures-cœur ; un compte du travail utile, jamais un verdict de temps. *Corrigé après
  la contre-épreuve de K1 (D2) : ces temps sont mesurés en CI par les outils (`performance.now`). Tranché par la
  décision 62 (e) du J3 (tâche T1) : le workflow n'en écrit plus aucun (tools/tranche-ci.mjs ôte `temps` et
  `tempsCalcul`, `arene --agreger` n'écrit ni `temps` ni `heures`) ; à partir du run 48781313105, cette colonne
  porte « — » pour les batteries ; la dépense comptée au plafond reste l'occupation des machines.*

## Dépense par run

| Lot | Run | Branche | Workflow | Tâches | Projection | Occupation (s) | Occupation (heures-cœur) | Temps de calcul (heures-cœur) |
|---|---|---|---|---|---|---|---|---|
| K1 | 48759282472 | batteries/j3-k1-essai | Batteries J3 | 4 (plan, 2 tranches, agreger) | 27 parties (25 de J1-11 à Éveil, 2 de J2-38 à Premier contact), visée < 0,2 heure-cœur ; J3-82 pas encore mesuré | 62 | 0,069 | 0,017 |
| K1 | 48759286397 | essais/j3-k1-essai | Essais | 3 (plan, 2 essais) | 2 parties de J2-38 | 42 | 0,047 | 0,003 |
| K1 (reprise) | 48767322678 | batteries/j3-k1-2026-12-11-reprise | Batteries J3 | 3 (plan, 1 tranche, agreger) | 1 partie de J2-38 à Premier contact | 28 | 0,031 | 0,001 |
| K1 (reprise) | 48767352421 | batteries/j3-k1-2026-12-11-refus | Batteries J3 | 3 (plan refusé par --branche ; tranche et agreger sautées) | 0 partie | 6 | 0,007 | 0 |
| **K1** | | | | | | **138** | **0,153** | **0,021** |
| T1 | 48781313105 | batteries/j3-t1-2026-12-11 | Batteries J3 | 4 (plan, 2 tranches, agreger) | 27 parties (25 de J1-11 à Éveil, 2 de J2-38 à Premier contact), visée ≈ 0,07 heure-cœur comme le run 48759282472 | 58 | 0,064 | — (plus écrit, décision 62 e) |
| **T1** | | | | | | **58** | **0,064** | — |
| T2 | 48811256206 | essais/t2-2026-12-11 | Essais | 21 (plan et 20 essais) | ≈ 1 070 parties (J2-38 graines 1 à 10 des quatre lieux ; La lampe, 5 variantes × 100 graines ; expert à La lampe avant et après toucher, 2 × 100 ; R1 au Détour, 2 × 100 ; J2-26 à La lampe, rayons 16 et 20, 2 × 60 ; 10 campagnes), visée sous 2 heures-cœur | 1 586 | 1,762 | 1,361 (resume.txt des essais) |
| **T2** | | | | | | **1 586** | **1,762** | **1,361** |
| C1 | — (aucun run) | j3 | — | 0 | travail local seulement, au conteneur (§ 8 de lot-c1.md) : ≈ 2,1 heures-cœur sous charge, estimées des durées des commandes × processus, non comptées au plafond des runs | 0 | 0 | — |
| **C1** | | | | | | **0** | **0** | — |
| T3 | — (aucun run) | j3 | — | 0 | travail local seulement, au conteneur (§ 6 de lot-t3.md) : ≈ 1,5 heure-cœur sous charge, estimée des durées des commandes × processus (dont la suite complète, 1 015 s × 2), non comptée au plafond des runs | 0 | 0 | — |
| **T3** | | | | | | **0** | **0** | — |
| T4 | 48877706546 | essais/contact-2026-12-11 | Essais | 12 (plan et 11 essais) | 2 220 parties et 50 campagnes : J2-38 à Premier contact, graines 1 à 100, et campagnes 1 à 10, à 7 200, sous trois Scriptés (j3, décision 67 a, proposition P1) ; à 6 000 et à 5 400, novice privé de Trancher, novice, Scripté de j3, expert, graines 1 à 240, et campagnes 1 à 10 ; visée sous 5 heures-cœur (plafond de la tâche : 6) | 3 945 | 4,383 | 3,445 (resume.txt des essais) |
| **T4** | | | | | | **3 945** | **4,383** | **3,445** |
| C1 (seconde partie) | — (aucun run) | j3 | — | 0 | travail local seulement, au conteneur (§ 10 de lot-c1.md) : ≈ 1,4 heure-cœur sous charge, estimée des durées des commandes × processus (dont la suite complète, 760 s, 36 min de temps processeur), non comptée au plafond des runs | 0 | 0 | — |
| **C1 (seconde partie)** | | | | | | **0** | **0** | — |
| T5 | 48905713030 | essais/contact-t5-2026-12-12 | Essais | 5 (plan et 4 essais) | 960 parties et 10 campagnes : à 6 000 sous P1, novice privé de Trancher, novice, Scripté, expert, graines 1 à 240, et campagnes 1 à 10 (les bras F60 de T4, le Scripté sous P1) ; aucune projection chiffrée écrite avant la poussée (lot-t5.md, écarts) | 1 506 | 1,673 | 1,434 (resume.txt des essais) |
| T5 (au conteneur) | — | j3 | — | 0 | travail local, non compté au plafond des runs (§ 4 de lot-t5.md) : ≈ 2,2 heures-cœur sous charge, estimées des durées des commandes × processus (trois suites complètes, dont une sur une copie jetable, 915 s × 2 ; journaux réenregistrés ; essais ciblés) | 0 | 0 | — |
| **T5** | | | | | | **1 506** | **1,673** | **1,434** |
| C1 (troisième partie) | — (aucun run) | j3 | — | 0 | travail local seulement, au conteneur (§ 12 de lot-c1.md) : ≈ 1,3 heure-cœur sous charge, estimée des durées des commandes × processus (une suite complète, 723 s ; deux séries de 22 mutations sur quatre fichiers d'essais à 2 processus ; sondes des scènes et d'Éveil pour (a), (d) et (e) ; essais ciblés), non comptée au plafond des runs | 0 | 0 | — |
| **C1 (troisième partie)** | | | | | | **0** | **0** | — |
| C2 | — (aucun run) | j3 | — | 0 | travail local seulement, au conteneur (§ 5 de lot-c2.md) : ≈ 2 heures-cœur sous charge, estimées des durées des commandes × processus (trois suites complètes, dont une arrêtée en cours, 759 s chacune à 3 processus de `node --test` ; sondes de la colonie et de l'aperçu sur 10 et 20 graines ; dix mutations à 1 processus ; essais ciblés), non comptées au plafond des runs | 0 | 0 | — |
| **C2** | | | | | | **0** | **0** | — |
| C1 (quatrième partie, C1d) | — (aucun run) | j3 | — | 0 | travail local seulement, au conteneur (§ 13 de lot-c1.md) : ≈ 0,8 heure-cœur sous charge, estimée des durées des commandes × processus (une suite complète à 3 processus de `node --test` ; sondes de la gaine, quelques secondes chacune, sur j3 et trois copies jetables ; essais de tissus-passifs dans les trois copies ; mutations des outils et de l'appétit, essais ciblés), non comptée au plafond des runs ; aucune poussée vers essais/** ni batteries/**, donc aucune projection à écrire (décision 76 i) | 0 | 0 | — |
| **C1 (quatrième partie)** | | | | | | **0** | **0** | — |
| T6 | — (aucun run) | j3 | — | 0 | projection écrite avant tout travail de poussée (décision 76 i) : aucune poussée vers essais/** ni batteries/**, 0 partie, 0 heure-cœur au plafond ; travail local seulement, au conteneur (§ 5 de lot-t6.md) : ≈ 0,7 heure-cœur sous charge, estimée des durées des commandes × processus (une suite complète, 705 s, 33 min de temps processeur ; essais ciblés, mutations et sondes, ≈ 8 min), non comptée au plafond des runs | 0 | 0 | — |
| **T6** | | | | | | **0** | **0** | — |
| I1 | — (aucun run) | j3 | — | 0 | projection écrite avant tout travail : aucune poussée vers essais/** ni batteries/**, 0 partie, 0 heure-cœur au plafond ; travail local seulement, au conteneur (§ 5 de lot-i1.md) : ≈ 0,9 heure-cœur sous charge, estimée des durées des commandes × processus (une suite complète, 692 s, 33 min de temps processeur ; essais ciblés et 11 mutations, quelques minutes), non comptée au plafond des runs | 0 | 0 | — |
| **I1** | | | | | | **0** | **0** | — |
| C1 (cinquième partie, C1e) | — (aucun run) | j3 | — | 0 | projection écrite avant tout travail de poussée (décision 76 i) : aucune poussée vers essais/** ni batteries/**, 0 partie, 0 heure-cœur au plafond ; travail local seulement, au conteneur (§ 14 de lot-c1.md) : ≈ 1,6 heure-cœur sous charge, estimée des durées des commandes × processus (deux suites complètes à 3 processus de `node --test`, 33 min de temps processeur chacune ; une troisième, dans une copie jetable, arrêtée à mi-course ; sondes de la gaine et de C1b, bissection des deux dérives sur 12 commits, 7 mutations, quelques minutes), non comptée au plafond des runs | 0 | 0 | — |
| **C1 (cinquième partie)** | | | | | | **0** | **0** | — |
| I1 (seconde partie, I1b) | — (aucun run) | j3 | — | 0 | projection écrite avant tout travail de poussée (décision 76 i) : aucune poussée vers essais/** ni batteries/**, 0 partie, 0 heure-cœur au plafond ; travail local seulement, au conteneur (lot-i1.md, « Seconde partie (I1b) ») : ≈ 1,3 heure-cœur sous charge, estimée des durées des commandes × processus (une suite complète, 33 min de temps processeur environ ; 25 mutations dans une copie jetable ; le mode planches deux fois, 14 s ; la sonde du cran sur 20 graines deux fois, 40 s ; essais ciblés), non comptée au plafond des runs | 0 | 0 | — |
| E1 (première partie) | — (aucun run) | j3 | — | 0 | projection écrite avant tout travail de poussée (décision 76 i) : aucune poussée vers essais/** ni batteries/**, 0 partie, 0 heure-cœur au plafond ; travail local seulement, au conteneur (lot-e1.md § 5) : ≈ 0,9 heure-cœur sous charge, estimée des durées des commandes × processus (une suite complète, 33 min de temps processeur environ ; trois lots d'essais ciblés, 141, 143 et 28 essais ; essais d'un fichier et une mutation), non comptée au plafond des runs | 0 | 0 | — |
| E1 (corrections après contre-épreuve) | — (aucun run) | j3 | — | 0 | projection écrite avant tout travail de poussée (décision 76 i) : aucune poussée vers essais/** ni batteries/**, 0 partie, 0 heure-cœur au plafond ; travail local seulement, au conteneur (lot-e1.md § 8) : ≈ 0,7 heure-cœur sous charge, estimée des durées des commandes × processus (une suite complète, environ 33 min de temps processeur ; 12 mutations sur un fichier d'essais, quelques secondes chacune ; journaux du J2 une fois ; sondes), non comptée au plafond des runs | 0 | 0 | — |
| E1 (seconde partie, E1b) | — (aucun run) | j3 | — | 0 | projection écrite avant tout travail de poussée (décision 76 i) : aucune poussée vers essais/** ni batteries/**, 0 partie, 0 heure-cœur au plafond ; travail local seulement, au conteneur (lot-e1.md § 9) : ≈ 2,8 heures-cœur sous charge, estimées des durées des commandes × processus (trois suites complètes et une interrompue, environ 38 min de temps processeur chacune ; deux passes de tools/sondes/mutations-e1.mjs, 17 puis 28 mutations sur un ou deux fichiers d'essais ; essais ciblés et sondes), non comptées au plafond des runs | 0 | 0 | — |
| **I1 (seconde partie)** | | | | | | **0** | **0** | — |
| L1 | — (aucun run) | j3 | — | 0 | projection écrite avant tout travail de poussée (décision 76 i) : aucune poussée vers essais/** ni batteries/**, 0 partie, 0 heure-cœur au plafond ; travail local seulement, au conteneur (lot-l1.md § 5 et § 7) : ≈ 2 heures-cœur sous charge, estimées des durées des commandes × processus (deux suites complètes, 12 min 44 et 36 min 38 s de temps processeur la première ; jeux de régression de chaque critère, 1 à 3 min chacun ; deux passes de tools/sondes/mutations-l1.mjs, 14 puis 5 mutations ; bissection de l'allocation du tic sur cinq commits), non comptées au plafond des runs | 0 | 0 | — |
| **L1** | | | | | | **0** | **0** | — |
| A1 | — (aucun run) | j3 | — | 0 | projection écrite avant tout travail de poussée (décision 76 i) : aucune poussée vers essais/** ni batteries/** (J3-110 : aucune batterie au lot), 0 partie, 0 heure-cœur au plafond ; travail local seulement, au conteneur (lot-a1.md § 3 et § 6) : ≈ 1,2 heure-cœur sous charge, estimée des durées des commandes × processus (une suite complète, 748 s réel à 3 processus de `node --test` ; deux jeux d'essais voisins, 1 min 35 et 1 min 9 à 2 processus ; une passe de tools/sondes/mutations-a1.mjs, 16 mutations, 1 min 5 ; sondes de la scène, quelques secondes chacune ; essais ciblés), non comptée au plafond des runs | 0 | 0 | — |
| **A1** | | | | | | **0** | **0** | — |
| I2 | — (aucun run) | j3 | — | 0 | projection écrite avant tout travail de poussée (décision 76 i) : aucune poussée vers essais/** ni batteries/**, 0 partie, 0 heure-cœur au plafond ; travail local seulement, au conteneur (lot-i2.md § 5 et § 6) : au moins 0,9 heure-cœur sous charge, estimée des durées notées (une suite complète, 752 s réel à 3 processus de `node --test` ; une boucle d'essai sans fin, environ 15 min à 1 processus, tuée ; journaux-j2, 65 s) plus deux passes de tools/sondes/mutations-i2.mjs non chronométrées, non comptée au plafond des runs | 0 | 0 | — |
| I2 (corrections après contre-épreuve) | — (aucun run) | j3 | — | 0 | projection écrite avant tout travail de poussée (décision 76 i) : aucune poussée vers essais/** ni batteries/**, 0 partie, 0 heure-cœur au plafond ; travail local seulement, au conteneur (lot-i2.md § 7) : ≈ 0,7 heure-cœur sous charge, mesurée des temps processeur notés (une suite complète, 12 min 33 s réel, 36 min 20 s de processeur ; une passe de tools/sondes/mutations-i2.mjs, 53 s réel, 1 min 27 s de processeur ; essais ciblés et sondes, quelques secondes chacun), non comptée au plafond des runs | 0 | 0 | — |
| **I2** | | | | | | **0** | **0** | — |
| I2 (seconde partie, I2b) | — (aucun run) | j3 | — | 0 | projection écrite avant toute poussée (décision 76 i) : aucune poussée vers essais/** ni batteries/**, 0 partie, 0 heure-cœur au plafond ; travail local seulement, au conteneur (lot-i2b.md § 5) : ≈ 1,2 heure-cœur sous charge, estimée des temps des commandes (une suite complète, voir § 6 de lot-i2b.md ; une passe de tools/sondes/mutations-i2b.mjs, 13 mutations ; essais ciblés, de quelques secondes à 30 s chacun ; npm run verifier-ecran, 2,5 s), non comptée au plafond des runs | 0 | 0 | — |
| I2 (seconde partie, corrections après contre-épreuve) | — (aucun run) | j3 | — | 0 | projection écrite avant toute poussée (décision 76 i) : aucune poussée vers essais/** ni batteries/**, 0 partie, 0 heure-cœur au plafond ; travail local seulement, au conteneur (lot-i2b.md § 7) : ≈ 0,9 heure-cœur sous charge, estimée des temps processeur notés (une suite complète, 13 min 20 s réel, 40 min 51 s de processeur ; une suite interrompue au début pour changer la sonde, environ 9 min de processeur, estimé ; une passe de tools/sondes/mutations-i2b.mjs, 22 mutations, 49,8 s réel, 1 min 21 s de processeur ; essais ciblés et npm run verifier-ecran, quelques secondes à 30 s chacun), non comptée au plafond des runs | 0 | 0 | — |
| **I2 (seconde partie)** | | | | | | **0** | **0** | — |
| C3 | — (aucun run) | j3 | — | 0 | projection écrite avant tout travail de poussée (décision 76 i) : aucune poussée vers essais/** ni batteries/**, 0 partie, 0 heure-cœur au plafond ; travail local seulement, au conteneur (lot-c3.md § 6) : ≈ 0,6 heure-cœur sous charge, estimées des durées des commandes × processus, non comptées | 0 | 0 | — |
| **C3** | | | | | | **0** | **0** | — |
| C4 | — (aucun run) | j3 | — | 0 | projection écrite avant tout travail (décision 76 i) : aucune poussée vers essais/** ni batteries/** ; J3-13 (a) (deux passes de la suite, dans le fil et sur le fil principal), J3-13 (b), J3-14 (c) et J3-15 (a) se jouent au conteneur, sous `nice -n 19`, au plus 2 processus lourds : 0 heure-cœur au plafond ; travail local estimé à ≈ 1,5 heure-cœur sous charge, non compté ; relevé en fin de lot : ≈ 4,7 heures-cœur locales (deux passes de tests-fil --comparer, dont une arrêtée sans résultat, npm test, bancs), non comptées (lot-c4.md § 6) | 0 | 0 | — |
| **C4** | | | | | | **0** | **0** | — |
| E2 | — (aucun run) | j3 | — | 0 | projection écrite avant toute poussée (décision 76 i) : aucune poussée vers essais/** ni batteries/**, 0 partie, 0 heure-cœur au plafond ; travail local seulement, au conteneur (lot-e2.md § 5) : ≈ 2,0 heures-cœur sous charge, estimées des temps processeur notés (deux suites complètes, 13 min 25 s réel et 39 min 38 s de processeur, puis 13 min 48 s réel et 40 min 33 s de processeur, et une troisième arrêtée au début ; une passe de tools/sondes/mutations-e2.mjs, 17 mutations, 2 min 0 s réel, 3 min 9 s de processeur ; essais ciblés, de quelques secondes à 1 min 31 s chacun), non comptée au plafond des runs | 0 | 0 | — |
| **E2** | | | | | | **0** | **0** | — |
| E4 | — (aucun run) | j3 | — | 0 | projection écrite avant toute poussée (décision 76 i) : aucune poussée vers essais/** ni batteries/**, 0 partie, 0 heure-cœur au plafond ; travail local seulement, au conteneur (lot-e4.md § 5 et § 7) : suites complètes, essais ciblés, une passe de tools/sondes/mutations-e4.mjs (12 mutations), deux relevés de tools/sondes/scores-e4.mjs et de tools/alloc.mjs, non comptés au plafond des runs | 0 | 0 | — |
| **E4** | | | | | | **0** | **0** | — |
| E4b | — (aucun run) | j3 | — | 0 | projection écrite avant toute poussée (décision 76 i) : aucune poussée vers essais/** ni batteries/**, 0 partie, 0 heure-cœur au plafond ; travail local seulement, au conteneur, sous `nice -n 19`, au plus 2 processus lourds (lot-e4b.md § 5 et § 7) : essais ciblés, deux passes de tools/sondes/mutations-e4.mjs (M13 à M26 : 1 min 18 s réel, 3 min 2 s de processeur ; M1 à M12), trois relevés de tools/sondes/maturite-e4b.mjs (≈ 8 s chacun) et un de tools/sondes/scores-e4.mjs, une suite complète, non comptés au plafond des runs | 0 | 0 | — |
| **E4b** | | | | | | **0** | **0** | — |
| R1 | — (aucun run) | j3 | — | 0 | projection écrite avant toute poussée (décision 76 i) : aucune poussée vers essais/** ni batteries/**, 0 partie, 0 heure-cœur au plafond ; travail local seulement, au conteneur, sous `nice -n 19`, au plus 2 processus lourds (lot-r1.md § 5 et § 7) : essais ciblés, une passe de tools/sondes/mutations-r1.mjs (N1 à N13, ≈ 3 min réel à 2 ou 3 processus) et N10 rejouée seule, trois relevés de tools/perf.mjs --rivales (≈ 30 s réel chacun, un processus), une partie de 6 000 tics à trois souches (7,9 s), une suite complète ; ≈ 0,9 heure-cœur sous charge, estimée des durées notées × processus, non comptées | 0 | 0 | — |
| **R1** | | | | | | **0** | **0** | — |
| R4 | — (aucun run) | j3 | — | 0 | projection écrite avant toute poussée (décision 76 i) : aucune poussée vers essais/** ni batteries/**, 0 partie, 0 heure-cœur au plafond ; travail local seulement, au conteneur, sous `nice -n 19` ; J3-22 (20 scènes × 1 200 tics) mesuré à 1,5 s au total par tools/sondes/phage-r4.mjs, soit 0,0004 heure-cœur, sous charge (seuil du cahier : 0,02) ; lot-r4.md § 5 | 0 | 0 | — |
| **R4** | | | | | | **0** | **0** | — |
| R34b | — (aucun run) | j3 | — | 0 | projection écrite avant toute poussée (décision 76 i) : aucune poussée vers essais/** ni batteries/**, 0 partie, 0 heure-cœur au plafond ; travail local seulement, au conteneur, sous `nice -n 19`, au plus 2 processus lourds (lot-r34b.md § 5 et § 7) : essais ciblés, une passe de tools/sondes/mutations-r3.mjs (L1 à L28) et une de tools/sondes/mutations-r4.mjs (P1 à P23), chacune dans sa copie jetable, deux relevés de tools/sondes/lichen-r3.mjs (10 graines × 6 000 tics, 45 s réel chacun) et un de tools/sondes/phage-r4.mjs (≈ 2 s), une suite complète, non comptés au plafond des runs | 0 | 0 | — |
| **R34b** | | | | | | **0** | **0** | — |
| L2 (tâche 1) | — (aucun run) | j3 | — | 0 | projection écrite avant toute poussée (décision 76 i) : aucune poussée vers essais/** ni batteries/** (J3-110 : Le dédale n'est pas livré, aucune batterie ne s'y lance), 0 partie, 0 heure-cœur au plafond ; travail local seulement, au conteneur, sous `nice -n 19`, au plus 2 processus lourds (lot-l2-1.md § 4 et § 7) : relevé de tools/verif-dedale.mjs (5 variantes × 10 graines), arène J3-73 (c) en avant-goût (10 graines, deux bras), une passe de tools/sondes/prix-pas-l2.mjs (expert, 10 graines, copie jetable), essais ciblés, une suite complète, non comptés au plafond des runs | 0 | 0 | — |
| **L2 (tâche 1)** | | | | | | **0** | **0** | — |

## Runs d'essais du J3 avant K1, relevés pour le compte commun

Relevés par K1 le 11/12 (durées des tâches par `gh api repos/…/actions/runs/<id>/jobs`, sans les journaux) ; ils
appartiennent à leurs tâches (P0 et la passe de conception P0-2), qui en gardent le détail. Les essais comptent au
plafond de 219 heures-cœur avec les batteries : tranché par la décision 62 (c) du J3 (« le plafond de 219 heures-cœur
s'applique au total, essais et batteries ensemble »).

| Branche | Runs | Tâches | Occupation (s) | Occupation (heures-cœur) |
|---|---|---|---|---|
| essais/lampe-3 | 48737160927, 48738193034, 48739080698, 48739755456, 48740766365, 48741313971, 48742522264, 48743097383 | 218 | 13 822 | 15,36 |
| essais/acte1-b | 48745871078, 48745999287, 48748117401, 48749765544 | 103 | 8 356 | 9,28 |
| essais/p0-plafond | 48742648751 (Vérification, avant que verification.yml n'ignore essais/**) | 1 | 821 | 0,91 |

## Cumul au 13/12/2026 (après T5, C1c, C2, C1d, T6, I1, C1e, I1b, E1 et ses corrections, E1b, L1, A1, I2 et ses corrections, C3, C4, I2b et ses corrections, E2, E4, E4b, R1 ; C1, T3, C2, C1d, T6, I1, C1e, I1b, E1, E1b, L1, A1, I2, C3, C4, I2b, E2, E4, E4b et R1 n'ont lancé aucun run)

| | Heures-cœur |
|---|---|
| Batteries (batteries/**) | 0,171 (0,069 au premier run de K1, 0,038 à sa reprise, 0,064 au run de T1) |
| Essais (essais/**, y compris K1) | 32,50 (24,69 avant T2 ; 1,762 au run 48811256206 de T2 ; 4,383 au run 48877706546 de T4 ; 1,673 au run 48905713030 de T5) |
| Vérification sur une branche d'essai (essais/p0-plafond) | 0,91 |
| **Total** | **33,58** (31,91 au 11/12, après T4 ; inchangé par T6, I1, C1e, I1b, E1, corrections comprises, E1b, L1, A1 et I2, corrections comprises, C3, C4 et I2b, corrections comprises, E2, E4, E4b, R1, R2, R3, R4, I3, R34b et L2 (tâche 1) : aucun run de CI aux lots R3, R4, I3, R34b et L2 (tâche 1), 0 heure-cœur ; ses mesures au conteneur sont dans lot-r3.md § 5) |
| Plafond de premier passage (décision 49) | 219 |
