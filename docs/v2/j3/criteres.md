# Registre des critères du jalon 3

Table rendue de `docs/v2/j3/criteres.json` par `node tools/verif-j3.mjs --criteres-md` (lot K1) ; ne pas la modifier à
la main : on change le JSON, puis on rend la table. Un essai de `npm test` (tests/criteres-j3.test.mjs) refuse un
critère du cahier absent du registre et une table qui ne suit pas le JSON. États : « a faire », « en cours », « passe », « echoue », « date », « arrete ».
Les colonnes valeur, intervalle, charge, run et commit se remplissent au verdict de chaque critère (J3-114).

| Critère | Titre | Partie | Lot | Commande | État | Valeur | Intervalle | Charge | Run | Commit |
|---|---|---|---|---|---|---|---|---|---|---|
| J3-01 | Le second nutriment P et le périssable hors tissu | 1 | C1 | tests/perissable-p.test.mjs | passe | tests/perissable-p.test.mjs : 6 essais sur 6 à 2ea1096 (périssable de P hors tissu, lot-c1.md § 3 ; paiement en P sous le périssable, décision 73 a, § 12.2) ; lot C1 fermé à la tâche C1e (décision 80, lot-c1.md § 14) | règle déterministe (essais de npm test) | conteneur : sous charge, nice -n 19 (sans verdict de temps) | — | 2ea1096 (j3 ; code de la gaine 5427567) |
| J3-02 | mt[k] par cellule et types de tissu | 1 | C1 | tests/tissu-types.test.mjs | passe | tests/tissu-types.test.mjs : 13 essais sur 13 à 2ea1096 (mt[k] par cellule, types de tissu, Divergence D-1, lot-c1.md § 4) ; lot C1 fermé à la tâche C1e (décision 80, lot-c1.md § 14) | règle déterministe (essais de npm test) | conteneur : sous charge, nice -n 19 (sans verdict de temps) | — | 2ea1096 (j3 ; code de la gaine 5427567) |
| J3-03 | Changement de type payé au chantier | 1 | C1 | tests/changement-type.test.mjs | passe | tests/changement-type.test.mjs : 18 essais sur 18 à 2ea1096 (changement de type payé au chantier, lot-c1.md § 10.2 ; part de type sous le périssable, décisions 73 a et 77, § 12.2 et § 13.5) ; lot C1 fermé à la tâche C1e (décision 80, lot-c1.md § 14) | règle déterministe (essais de npm test) | conteneur : sous charge, nice -n 19 (sans verdict de temps) | — | 2ea1096 (j3 ; code de la gaine 5427567) |
| J3-04 | Tissus passifs : Cuirasse, Grenier, Gaine | 1 | C1 | tests/tissus-passifs.test.mjs | passe | tests/tissus-passifs.test.mjs : 27 essais sur 27 à 2ea1096 (cuirasse, grenier, gaine ; lus par les décisions 73 b, c, e et 80 : seuil Q ≥ 0,2, retrait, grenier hors absorption, gaine à D > max(25 ; Dmax/4) sans \|Qm\| ; jugement (1') du disque de rayon 3 : 5 gaines sur 21 aux tics 599, 899 et 1 199) ; lot C1 fermé à la tâche C1e (lot-c1.md § 14) | règle déterministe (essais de npm test) | conteneur : sous charge, nice -n 19 (sans verdict de temps) | — | 2ea1096 (j3 ; code de la gaine 5427567) |
| J3-05 | Sources de P et Retenue | 1 | C2 | tests/retenue.test.mjs | a faire | — | — | — | — | — |
| J3-06 | Aperçu de la Retenue | 1 | C2 | tests/retenue-apercu.test.mjs | a faire | — | — | — | — | — |
| J3-07 | Niche des crans de la Retenue | 1 | C5 | tools/niche-retenue.mjs | a faire | — | — | — | — | — |
| J3-08 | Battement, Arythmie et test du § 4 | 1 | C3 | tests/battement-j3.test.mjs | a faire | — | — | — | — | — |
| J3-09 | Trésor de l'acte II | 1 | C2 | tests/tresor-acte2.test.mjs | a faire | — | — | — | — | — |
| J3-10 | Matière exacte à 2 nutriments et 3 souches | 1 | C3, et C5 pour (b) | tests/matiere-acte2.test.mjs | a faire | — | — | — | — | — |
| J3-11 | Départ pré-simulé (departSimule) | 1 | C3 | tests/depart-simule.test.mjs | a faire | — | — | — | — | — |
| J3-12 | Troncs affichés à D ≥ 100 | 1 | C5 | tools/troncs-d100.mjs | a faire | — | — | — | — | — |
| J3-13 | Worker : tous les tests passent dans un fil | 1 | C4 | node tools/tests-fil.mjs | a faire | — | — | — | — | — |
| J3-14 | Tic dans le Worker à 5 000 cellules et K = 2 | 1 | C4 | tools/perf.mjs --fil --scene grandCorps --K 2 --cellules 5000 | a faire | — | — | — | — | — |
| J3-15 | Coût du tic de l'acte II et allocations | 1 | C3, avec une nouvelle mesure en fin de C4 | tools/cout-entrelace.mjs | a faire | — | — | — | — | — |
| J3-16 | Cœur repu de l'expert ≤ 30 % du temps, lieux 5 à 10 | 1 | C5 | tools/arene.mjs --critere repu | a faire | — | — | — | — | — |
| J3-17 | Niche de la Garde, lieux 4 à 8 | 1 | C5 | tools/niche-garde.mjs | a faire | — | — | — | — | — |
| J3-18 | Ordre du tic de l'acte II, état déclaré et instantanés | 1 | C3 | tests/ordre.test.mjs | a faire | — | — | — | — | — |
| J3-19 | Trame de l'acte II : champs 36 à 38 | 1 | C1 pour les champs 36 et 37, C2 pour le champ 38, C4 pour le point 3 | tests/trame-format.test.mjs | a faire | — | — | — | — | — |
| J3-20 | Carmin : trésor sans plafond et pouls de 3 s | 2 | R2 | tests/carmin.test.mjs | a faire | — | — | — | — | — |
| J3-21 | Le Lichen : lumière, ni Morsure ni Dévorer, garde du gué | 2 | R3 | tests/lichen.test.mjs | a faire | — | — | — | — | — |
| J3-22 | Le Phage | 2 | R4 | tests/phage.test.mjs | a faire | — | — | — | — | — |
| J3-23 | Décision des rivales à l'acte II, et son coût | 2 | R1, puis remesuré à R9 | tests/rivale.test.mjs | a faire | — | — | — | — | — |
| J3-24 | Front commun | 2 | R5 | tests/front-commun.test.mjs | a faire | — | — | — | — | — |
| J3-25 | Rivale contre rivale | 2 | R5 | tests/rivales-entre-elles.test.mjs | a faire | — | — | — | — | — |
| J3-26 | Retour des rivales et Humeur bornée | 2 | R5 | tests/campagne-rivales.test.mjs | a faire | — | — | — | — | — |
| J3-27 | Troc : formule, y au fantôme, refus « y changé », test du § 18 | 2 | R6 | tests/troc.test.mjs | a faire | — | — | — | — | — |
| J3-28 | Troc proposé par une rivale, accepté depuis sa feuille | 2 | R6 | tests/troc-propose.test.mjs | a faire | — | — | — | — | — |
| J3-29 | Tribut et Pacte | 2 | R7 | tests/tribut-pacte.test.mjs | a faire | — | — | — | — | — |
| J3-30 | Fusionner : conditions et effets | 2 | R8 | tests/fusion.test.mjs | a faire | — | — | — | — | — |
| J3-31 | Le Symbiote fusionne dans 30 à 70 % des graines de Trois cœurs | 2 | R10 | tools/arene.mjs --critere j3-31 | a faire | — | — | — | — | — |
| J3-32 | Aucune fusion moins de 5 pouls après une Morsure | 2 | R10 | tools/arene.mjs --critere j3-32 | a faire | — | — | — | — | — |
| J3-33 | Le Symbiote se sert du Tribut dans au moins 30 % des graines d'un lieu où il est ouvert | 2 | R10 | batterie des archétypes : tools/campagne-arene.mjs --profil symbiote, Mer de sel (graines avec au moins un tribut) | a faire | — | — | — | — | — |
| J3-34 | Raid de Carmin : mécanique et table de parade recalculée | 2 | R9 | tests/raid.test.mjs | a faire | — | — | — | — | — |
| J3-35 | Le raid à l'arène : parade ≥ 50 %, sans parade ≥ 80 % | 2 | R10 | tools/arene.mjs --critere j3-35 | a faire | — | — | — | — | — |
| J3-36 | Glouton et Jardinier | 2 | R10 | tools/arene.mjs --critere j3-36 | a faire | — | — | — | — | — |
| J3-37 | Bandes des rivales 3 × 3, et calibration des poids | 2 | R10 | tools/arene.mjs --critere j3-37 | a faire | — | — | — | — | — |
| J3-38 | Matière exacte et déterminisme des actes des rivales | 2 | R9 pour (b) ; les autres suivent chaque lot (R4, R6, R7, R8), et R9 les rejoue tous | tests/rivales-matiere.test.mjs | a faire | — | — | — | — | — |
| J3-39 | Contrats : état déclaré, ordre du tic, trame, commandes, raisons, événements | 2 | chaque lot écrit sa part ; R9 rejoue le tout | tests/trame-rivales.test.mjs | a faire | — | — | — | — | — |
| J3-40 | Génome et lot de l'acte II | 3 | E1 | tests/alleles-acte2.test.mjs | en cours | E1, première partie et E1b (lot-e1.md § 9) : points 1 et 2 tenus (ALLELES 21, GREFFES 3, 41 places, décision 86 a) ; point 3 tenu pour cinq règles propres sur huit (Horloge interne ; Autotomie, Quorum, Trésor gonflé, Arborescence, décision 86 k) ; points 4 et 5 sur la scène de chacune (matière à 1e-12 par k à chaque tic, même empreinte à 3 000 tics, instantané pris pendant l'effet) ; Anastomose, Phototrophe, Symbiose avec la Fusion et la lumière ; 33 sur 33, 23,5 s de processeur sous charge | — | sous charge | — | 12786ab |
| J3-41 | Expression de l'acte II | 3 | E2 | tests/expression-acte2.test.mjs | a faire | — | — | — | — | — |
| J3-42 | Exclusions vérifiées à l'expression, refus publié | 3 | E2 | tests/greffes.test.mjs | a faire | — | — | — | — | — |
| J3-43 | Pioches de l'acte II | 3 | E3 | tests/pioche-acte2.test.mjs | a faire | — | — | — | — | — |
| J3-44 | Au moins une pioche par lieu | 3 | E7 | tools/campagne-arene.mjs --profil expert | a faire | — | — | — | — | — |
| J3-45 | L'expert passe moins de 30 % des pioches | 3 | E7 | tools/campagne-arene.mjs --profil expert (part des pioches passables où l'expert passe) | a faire | — | — | — | — | — |
| J3-46 | Aucune carte choisie par l'expert dans plus de 60 % des offres | 3 | E7 | tools/pioche-rejeu.mjs --parts | a faire | — | — | — | — | — |
| J3-47 | Paires de cartes : 25 à 75 % par archétype | 3 | E7 | tools/pioche-rejeu.mjs --paires | a faire | — | — | — | — | — |
| J3-48 | Niche des allèles et des greffes | 3 | E7, avant J3-56 (la table nourrit la règle de choix) | tools/alleles.mjs niche --carte c --lieu ℓ | a faire | — | — | — | — | — |
| J3-49 | Signature, chiffres d'arène et planches | 3 | E6 | tools/alleles.mjs parties | a faire | — | — | — | — | — |
| J3-50 | Distinction des locus et des greffes | 3 | E6 | tools/alleles.mjs | a faire | — | — | — | — | — |
| J3-51 | Critère des 900 s | 3 | E6 (peut passer avant les lieux : la place de référence existe) | tools/alleles.mjs parties | a faire | — | — | — | — | — |
| J3-52 | Phototrophe | 3 | E6, après le champ `lumiere` (partie 2, lot R3) | tools/alleles.mjs lumiere --part f | a faire | — | — | — | — | — |
| J3-53 | Sites, vocations et organes : règles | 3 | E4 | tests/organes.test.mjs | a faire | — | — | — | — | — |
| J3-54 | Site mûr avant 6:00 | 3 | E7 | tools/campagne-arene.mjs --profil expert (tic du premier siteMur de chaque lieu) | a faire | — | — | — | — | — |
| J3-55 | Vocations : choix par profil | 3 | E7 | tools/campagne-arene.mjs --profil expert\|predateur\|batisseur\|symbiote\|sobre (vocations par profil) | a faire | — | — | — | — | — |
| J3-56 | Archétypes | 3 | E7, après J3-48 | tools/campagne-arene.mjs --profil predateur\|batisseur\|symbiote\|sobre | a faire | — | — | — | — | — |
| J3-57 | Ambitions | 3 | E3 pour (a), E7 pour (b) | tests/ambitions.test.mjs | a faire | — | — | — | — | — |
| J3-58 | Ablation | 3 | E7 | tools/arene.mjs --ablation <notion> | a faire | — | — | — | — | — |
| J3-59 | Marques de l'acte II et contre-allèles | 3 | E3 pour (a), E7 pour (b) | tests/marques-acte2.test.mjs | a faire | — | — | — | — | — |
| J3-60 | Données des six lieux et table des notions de l'acte II | 4 | L1 (chargeur et test), puis une ligne par lieu dans son lot (L2 à L7) | tests/lieux-acte2.test.mjs | en cours | L1 (lot-l1.md § 1) : le chargeur et l'essai sur un lieu de l'acte II fabriqué (points 1, 2, 4, 7 ; champs neufs acceptés, refus en français, métriques sans notion, ambitions) ; aucun des six lieux livré (leurs lignes viennent avec L2 à L7) | — | sous charge | — | bfe2596 |
| J3-61 | Sel, habituation et laborantin de l'acte II | 4 | L1 | tests/sel-habituation.test.mjs | passe | tests/sel-habituation.test.mjs 8 sur 8 et tests/laborantin-acte2.test.mjs 5 sur 5 ; mutations (a) à (e) prises (tools/sondes/mutations-l1.mjs, lot-l1.md § 2), et S61f, S61g, survivantes de la contre-épreuve (contre-l1.md m1, m2), prises après les essais neufs b63c935 (lot-l1.md § 8) | — | sous charge | — | b63c935 |
| J3-62 | Les six objectifs neufs | 4 | L1 | tests/objectifs-acte2.test.mjs | en cours | contre-épreuve de L1 non tenue (contre-l1.md, D1 : sortie gagné sans sortir) ; corrigé, essais af0aed7 et faa57cb, code 8ed1218 : tests/objectifs-acte2.test.mjs 10 sur 10 ; mutations (a) à (e), O62f et O62g prises (tools/sondes/mutations-l1.mjs, lot-l1.md § 8) ; seconde contre-épreuve de J3-62 à faire | — | sous charge | — | 8ed1218 |
| J3-63 | Campagne de l'acte II | 4 | L1 (squelette, avec des lieux factices), puis L8 avec les six lieux | tests/campagne-acte2.test.mjs | en cours | L1, squelette sur six lieux factices : tests/campagne-acte2.test.mjs 7 sur 7 (lot-l1.md § 1) ; bloc de l'acte II livré, non branché au conteneur de sauvegarde (partie 5) ; L8 rejoue les sept points avec les six lieux | — | sous charge | — | 98a4651 |
| J3-64 | Carmin livré : le Scripté et sa parade gagnent les graines 1 à 10 | 4 | L3 | nice -n 19 node tools/verif-carmin.mjs --variante complet --graines 1-10 | a faire | — | — | — | — | — |
| J3-65 | Mer de sel livré | 4 | L5 | tools/verif-merdesel.mjs --variante complet --graines 1-10 | a faire | — | — | — | — | — |
| J3-66 | La fièvre livré | 4 | L4 | tools/verif-fievre.mjs --variante complet --graines 1-10 | a faire | — | — | — | — | — |
| J3-67 | Trois cœurs livré | 4 | L6 | tools/verif-troiscoeurs.mjs --variante complet --graines 1-10 | a faire | — | — | — | — | — |
| J3-68 | Le dédale livré | 4 | L2 | tools/verif-dedale.mjs --variante complet --graines 1-10 | a faire | — | — | — | — | — |
| J3-69 | L'étau livré | 4 | L7 | tools/verif-etau.mjs --variante complet --graines 1-10 | a faire | — | — | — | — | — |
| J3-70 | Vérification sur 20 graines neuves et gradient des automates | 4 | la ligne de chaque lieu dans son lot (L2 à L7) | tools/verif-<lieu>.mjs --variante complet,naif,aleatoire,inerte --graines 11-30 | a faire | — | — | — | — | — |
| J3-71 | Nécessité des notions et contournements, sur les données des lieux | 4 | les lignes de chaque lieu dans son lot | tools/verif-<lieu>.mjs --variante <v> --graines 1-20 | a faire (carmin : a faire [poussee : a faire], merdesel : a faire, fievre : a faire, troiscoeurs : a faire [cran : a faire], dedale : a faire, etau : a faire) | — | — | — | — | — |
| J3-72 | La fièvre : le Scripté qui évite la colonie perd 10 fois sur 10 | 4 | L4 | tools/verif-fievre.mjs --variante eviteColonie --graines 1-10 | a faire | — | — | — | — | — |
| J3-73 | Le dédale : privés de `deplacerCoeur`, le Scripté et le novice n'en sortent jamais | 4 | L2 | tools/verif-dedale.mjs --variante sansDeplacer | a faire | — | — | — | — | — |
| J3-74 | Le dédale : le cœur prélève au moins 0,4 S/s pendant la traversée | 4 | L2 | tools/verif-dedale.mjs --variante complet --graines 1-20 (prélèvement du cœur de départ pendant la traversée) | a faire | — | — | — | — | — |
| J3-75 | Notion neuve servie avant 2:00 | 4 | L8 | lu sur les parties du novice de J3-76 (tools/arene.mjs --lieu <nom> --automate novice --graines 1-100) | a faire | — | — | — | — | — |
| J3-76 | Bandes de victoire du novice à l'acte II | 4 | L8 | tools/arene.mjs --lieu <nom> --automate novice --graines 1-100 | a faire | — | — | — | — | — |
| J3-77 | Bande de l'expert à l'acte II | 4 | L8 | tools/arene.mjs --lieu <nom> --automate expert --graines 1-100 | a faire | — | — | — | — | — |
| J3-78 | Densité de décisions | 4 | L8 | expert, graines 1 à 20, fenêtres de 60 s de jeu, trois branches par décision (outil du lot L8) | a faire | — | — | — | — | — |
| J3-79 | Automate à l'écran | 4 | politiques écran dans L2 à L7 ; batterie en L8 | tools/arene-ecran.mjs --lieu <nom> --graines 1-100 | a faire | — | — | — | — | — |
| J3-80 | Chroniques | 4 | L8 | tools/verif-<lieu>.mjs --variante complet --graines 1-100 (premières occurrences des événements mesurés) | a faire | — | — | — | — | — |
| J3-81 | Test de données et frontière des Scriptés | 4 | L2 à L7, une ligne par lieu | tests/frontiere.test.mjs | a faire | — | — | — | — | — |
| J3-82 | Coût d'une partie de l'acte II, par lieu | 4 | L8, en premier | tools/perf.mjs --lieu <nom> --automate scripte | a faire | — | — | — | — | — |
| J3-83 | `deplacerCoeur` | 4 | L1 | tests/deplacer-coeur.test.mjs | passe | tests/deplacer-coeur.test.mjs 7 sur 7 (points 1 à 9 ; dédale graines 1 à 20) ; mutations (a) à (d) prises (lot-l1.md § 2), et D83e, survivante de la contre-épreuve (contre-l1.md m3), prise après l'essai neuf b63c935 (lot-l1.md § 8) | — | sous charge | — | b63c935 |
| J3-84 | Registre des recalages | 4 | L1 (outil), puis à chaque recalage | tools/verifier-recalages.mjs | en cours | L1 : l'outil, appelé par npm run verifier ; tests/verifier-recalages.test.mjs 5 sur 5 ; registre vide, aucun lieu livré (« recalages : 0 lieu livré, 0 clé changée, toutes inscrites ») ; puis à chaque recalage | — | sous charge | — | 8fc3ac9 |
| J3-85 | Lecture des champs neufs | 5 | I1 (36 à 38), I2 (43, 44, 45), I3 (40, 41), I4 (39, 42) | node --test tests/lecteur-trame-acte2.test.mjs tests/trame-acte2-i2.test.mjs (le second, les champs 39 à 45 du lot I2 ; contre-i2.md, m4) | en cours | I2 (lot-i2.md § 1.2) : champs 43 selHab, 44 objectifActe et 45 apercuActe écrits par trame.js et le fantôme, lus par lecteur-trame.js (trame.md, après les champs 39 à 42, 85 d) ; tests/trame-acte2-i2.test.mjs 6 sur 6 (dont la garde « cellules du joueur » du champ 43, après contre-i2.md, m1), tests/lecteur-trame-acte2.test.mjs 5 sur 5 ; mutations T1 à T4 prises (tools/sondes/mutations-i2.mjs) ; champs 36 à 38 en I1, 40 et 41 en I3, 39 et 42 en I4 | — | — | — | b266de9 (j3) |
| J3-86 | Bandeau de l'acte II | 5 | I1 | tests/hud-acte2.test.mjs | a faire | — | — | — | — | — |
| J3-87 | Lentilles Besoins et Traces | 5 | I1 (Besoins sans Front commun), I2 (Traces), I4 (Front commun) | node --test tests/lentilles-acte2.test.mjs tests/lentille-traces.test.mjs (le second, Traces du lot I2 ; contre-i2.md, m4) | en cours | I2 (lot-i2.md § 1.4) : lentille Traces (champ 43 : voile d'opacité hab et sel) dans la rotation quand le lieu la nomme ; opacité = hab depuis la correction de contre-i2.md, D1 (le facteur 0,6 du premier passage est ôté) ; tests/lentille-traces.test.mjs 3 sur 3 ; mutations L1, L2, L3 prises ; mucus non fait (aucun champ), image au banc B1 ; Front commun en I4 | — | — | — | b266de9 (j3) |
| J3-88 | Feuilles de l'acte II | 5 | I1 à I4, une ligne par feuille | tests/feuilles-acte2.test.mjs | a faire | — | — | — | — | — |
| J3-89 | Couverture des décisions | 5 | I2 (table et outil) ; une ligne par lieu à la tâche 4 de chaque lot de lieu | npm test (observer() sur la graine 1 de chaque lieu livré), puis l'arène sur les graines suivantes | a faire | — | — | — | — | — |
| J3-90 | Grandeurs lues par le Scripté | 5 | I2 (outil) ; tâche 4 de chaque lot de lieu (partie 4) | npm test | a faire | — | — | — | — | — |
| J3-91 | Touchers par commande | 5 | I1 (Retenue), I2 (Déplacer le cœur), I3 (vouer, Sphincter, Soin, Passer), I4 (Traiter, Troc, Accepter, Tribut, Ambition) | tests/gestes-acte2.test.mjs | a faire | — | — | — | — | — |
| J3-92 | Table état × geste de l'acte II | 5 | I4 (Troc), I1 à I3 (lignes neuves) | tests/controle-acte2.test.mjs | a faire | — | — | — | — | — |
| J3-93 | Touchers sur la rivale et sur la feuille de Troc | 5 | I6 (sur trames réelles) ; une première passe sur trames fabriquées en I4 | npm test (1 000 touchers bruités de ± 12 px, tests/aides/touchers-j2.mjs étendu) | a faire | — | — | — | — | — |
| J3-94 | Corpus des gestes de l'acte II | 5 | I6 | npm test | a faire | — | — | — | — | — |
| J3-95 | Refus et annonces lisibles | 5 | I3 (29 à 31), I4 (21 à 28 et 32, annonces) | tests/refus-acte2.test.mjs | a faire | — | — | — | — | — |
| J3-96 | Fantôme des actes de l'acte II | 5 | I2 (`deplacerCoeur`), I3 (vouer, Sphincter), I4 (Traiter, Troc, Accepter) | tests/fantome-acte2.test.mjs | en cours | I2 (lot-i2.md § 1.3) : deplacerCoeur dans le fantôme (champ 45 : code, cible, pas, reste, coût 1 000 × PRIX_PAS_COEUR × pas, refus) ; tests/fantome-acte2.test.mjs 5 sur 5 (refus en calcul, cible hors maille et coût contre le S brûlé jusqu'à l'arrivée, après contre-i2.md, m2 et m3) ; mutations F1 à F5 prises ; vouer et Sphincter en I3, Traiter, Troc et Accepter en I4 | — | — | — | b266de9 (j3) |
| J3-97 | Carnet de l'acte II | 5 | I5-<lieu> ; arène en Z1 | tests/carnet-acte2.test.mjs | a faire | — | — | — | — | — |
| J3-98 | Textes de l'acte II | 5 | I5-<lieu> ; I3 et I4 pour les textes de leurs feuilles | tests/lexique.test.mjs | a faire | — | — | — | — | — |
| J3-99 | Campagne de l'acte II à l'écran | 5 | I5 (après L7) | tests/page-acte2.test.mjs | a faire | — | — | — | — | — |
| J3-100 | La chaîne de l'automate à l'écran | 5 | I2 (chaîne et commandes), tâche 4 de chaque lot de lieu (une ligne) | tests/automate-ecran-acte2.test.mjs | a faire | — | — | — | — | — |
| J3-101 | Portrait de l'acte II | 5 | I6 | tests/portrait-acte2.test.mjs | a faire | — | — | — | — | — |
| J3-102 | Robot tactile : Carmin et La fièvre | 5 | B1 | tools/banc/jalon3.mjs | a faire | — | — | — | — | — |
| J3-103 | Images à × 4 avec 3 souches | 5 | B1 | tools/banc/jalon3.mjs | a faire | — | — | — | — | — |
| J3-104 | Bandeau à K = 3 | 5 | B1 | tools/banc/jalon3.mjs | a faire | — | — | — | — | — |
| J3-105 | Substitut à 5 000 cellules et K = 3 : déclencheur des réserves | 5 | B1 | tools/perf.mjs --fil --scene grandCorps --K 3 --cellules 5000 | a faire | — | — | — | — | — |
| J3-106 | Écran de chargement du départ pré-simulé | 5 | I5 (a), B1 (b) | tests/chargement.test.mjs | a faire | — | — | — | — | — |
| J3-107 | Captures désignées de l'acte II | 5 | B2 | tools/banc/jalon3.mjs | a faire | — | — | — | — | — |
| J3-108 | Batteries en CI : identité avec le conteneur | 5 | K1, T1 | nice -n 19 node tools/arene-ecran.mjs --critere 11 --graines 1-25 --sortie c11.jsonl et nice -n 19 node tools/arene.mjs --critere J2-38 --lieu contact --variante scripte --graines 1-2 --sortie c38.jsonl au conteneur (les commandes que tools/tranche-ci.mjs lance pour ces cases) ; node tools/arene.mjs --agreger c11.jsonl c38.jsonl > v.jsonl ; les mêmes cases poussées sur batteries/j3-t1-2026-12-11 ; node tools/releve-ci.mjs --run 48781313105 --comparer J1-11-eveil-ecran-1-25 c11.jsonl --verdicts v.jsonl, puis --comparer J2-38-contact-scripte-1-2 c38.jsonl (code 0 les deux fois) | passe | seuils 1, 2 et 3 tenus (décision 62 e du J3, tâche T1) : run 48781313105, J1-11 à Éveil, graines 1 à 25, les 25 lignes relues des lignes « @@ » égales ligne pour ligne à celles du conteneur ({"egales":25,"ecarts":[]}, 25 victoires, tics égaux à ceux du run 48759282472 de K1) ; J2-38 à Premier contact, graines 1 et 2 : 2 sur 2 égales (tics 4 020 et 3 240) ; verdicts de la tâche agreger égaux à arene --agreger au conteneur ({"egaux":true,"ci":2,"conteneur":2}) ; le journal des quatre tâches, enregistré dans tests/donnees/releve-ci/, ne porte aucun champ temps, tempsCalcul ni heures. Les lignes de J1-11 gardent duree (4 800), l’horizon de la partie en tics donné à l’outil, pas une mesure de temps (docs/v2/j3/lot-t1.md) | règle déterministe, 25 + 2 graines | conteneur : sous charge, deux processus sous nice -n 19 (sans verdict de temps) | 48781313105 | 61880b5 (j3) ; 815f715 (batteries/j3-t1-2026-12-11) |
| J3-109 | Budget des batteries tenu | 5 | K1 (outil), Z1 (bilan) ; chaque lot de batteries tient sa ligne | node tools/releve-ci.mjs --run <id> (occupation des machines, heures-cœur) ; docs/v2/j3/batteries/budget.md | en cours | outil livré (occupation des machines par tools/releve-ci.mjs) ; docs/v2/j3/batteries/budget.md ouvert : K1 0,153 heure-cœur (0,116 au premier passage, 0,038 à la reprise après contre-épreuve, runs 48767322678 et 48767352421) ; cumul du J3 25,71 | — | — | — | — |
| J3-110 | Lieux livrés avant les batteries | 5 | K1 | tools/verif-j3.mjs --batteries <plan.json> | en cours | outil livré (tools/verif-j3.mjs --batteries, lancé par la tâche plan du run 48759282472 : lieux eveil et contact acceptés) ; mutation nommée tenue (tests/verif-j3.test.mjs) ; reprise après contre-épreuve : toute case nomme son lieu, et la tâche plan refuse une branche qui ajoute à j3 autre chose que batteries/plan.json (tools/verif-j3.mjs --branche origin/j3 : run 48767352421 refusé, run 48767322678 accepté) ; verdict sur les lieux de l'acte II à leur livraison (L2 à L7) | — | — | — | — |
| J3-111 | Une tâche, une contre-épreuve | 5 | K1 (outil) ; Z1 (verdict final) | tools/verif-j3.mjs --taches | en cours | outil livré (tools/verif-j3.mjs --taches) ; sur b63cc08..d3d43e9 et le registre : 1 manquement, P0 (09a7fe2, outils sans essai), au directeur ; verdict final en Z1 | — | — | — | — |
| J3-112 | Critères du J1 et du J2 verts, dette datée | 5 | P0 (inventaire), chaque tâche (non-régression), Z1 | npm test ; npm run verifier ; npm run construire | en cours | — | — | — | — | — |
| J3-113 | Frontière de l'interface de l'acte II | 5 | I6 | tests/frontiere.test.mjs | a faire | — | — | — | — | — |
| J3-114 | Contrôle final du J3 | 5 | Z1 | relecture de docs/v2/j3/criteres.md ; node tools/verif-j3.mjs --registre ; node tools/verif-j3.mjs --taches --final | a faire | — | — | — | — | — |
