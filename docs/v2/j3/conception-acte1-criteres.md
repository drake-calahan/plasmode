# Passe de conception de l'acte I : les critères renvoyés

Tâche P0-2 du J3, seconde partie (cahier du J3, § 0.8, décision 2 ; cahier du J2, décisions 91 c et 92 a, b). C'est une
proposition au directeur. Aucune ligne de `j3` n'est modifiée. Les essais sont sur la branche `essais/acte1-b`, partie
de `essais/lampe-3` (ace1d09), donc de b63cc08, la tête de `j3`. Chaque changement de règle ou de données y est un
patch par variables d'environnement, appliqué dans une copie jetable de `src/` sur GitHub Actions. Rien n'est fusionné.
Une proposition retenue passe par une décision du directeur au cahier, puis par une tâche de `j3`.

La première partie (`docs/v2/j3/conception-acte1-lampe.md`) recommande S8S pour La lampe :
- F6 en (46, 64), révélé aux seules exploratrices (EXPL=16) ;
- objectif « toucher F6, puis tenir F3 après 4 320 » (OBJF6=2) ;
- garde-manger du Scripté (SF6=20, SF6T=1) ;
- succession de l'acte I (SUCC=1) ;
- pas de famine.

Partout ici, « S8S » désigne ces variables, et chaque essai qui touche La lampe les porte.

## 0. En bref

- **Le Trésor (J2-24) ne se répare pas sans casser la ruée de La lampe.** Le pas 1 du repli (3 jetons, plafond 15) ne
  change pas la part repue au Détour : 0,708, contre 0,725 à la nuit 3. Le plafond 120 la porte à 0,313, encore au-dessus
  de 0,30. Les trois essais font tomber la ruée de 82 à 77 ou 78 sur 100, sous la ligne de 80. Le plafond 120 contredit
  aussi la décision 6 du J3, adoptée. **Proposition : J2-24 reste à la dette, jugé au Détour refondu (§ 2.1).**
- **Le Détour ne demande ni la Poussée ni le cran.** Trois mesures concordent : J2-33 privé (46 et 51 défaites sur 100,
  seuil 80), J2-41 (sans Poussée, F3 tenu au moins une fois dans [3 600, 4 499] sur 20 graines sur 20), et le Calme
  qui ne perd sur aucune graine. La cause est la décision 87 b, « une évaluation tenue suffit à la fenêtre », avec des
  fenêtres de 900 tics. **Proposition : refondre les données du Détour, ce qui est l'affaire du directeur (§ 2.4,
  § 2.10).**
- **S8S répare deux lignes et en casse deux autres.** Elle répare J2-33 Curiosité (100 défaites sur 100, contre 76) et
  le novice de J2-32 à La lampe (70 sur 100 dans la bande, contre 85 au-dessus). Elle fait baisser l'expert de La lampe
  à 56 sur 100 (79 avant). Elle fait aussi manquer la ligne Curiosité de J2-26 : la valeur 2 est la meilleure dans 15
  graines sur 20, au-dessus de la limite de 70 %. Cette ligne est la ligne vérifiée 6 de La lampe. **Au directeur
  (§ 2.13).**
- **`rendre` pénalisé près de F3 rend à l'expert 8 victoires sur 13.** L'expert du Détour passe de 29 à 37 sur 100. Les
  8 graines gagnées étaient perdues, et aucune graine gagnée n'est perdue. Le novice reste à 48 (49 avant).
  **Proposition : adopter la règle de l'expert RENDRE=1 (§ 2.12).**
- **Les boucles se forment dans les veines, mais le squelette ne les compte presque pas.** Sur 24 instants, le joueur
  prototype a 1 cycle du squelette, et 10 à 11 boucles de veines épaisses. J2-16, J2-18 b et J2-34 vont donc au lot des
  structures, avec l'essai rouge « vraie boucle ». **Dette argumentée (§ 2.11).**
- **J2-35, J2-21, J2-25, J2-28 f, J2-27 et J2-18 a restent à la dette**, chacun avec sa cause chiffrée et l'essai qui le
  jugera. J2-40 se recale par la méthode de J3-80 (§ 2.3). J2-41 a une ligne mal posée (Curiosité 0) et une ligne que
  les données de Premier contact ne tiennent pas (pont de la brèche) (§ 2.4).
- **Coût** : 2,31 heures de tâches GitHub Actions (3 courses, 99 tâches), soit 9,25 heures-vCPU (4 × la durée des
  tâches). La somme des temps des parties est de 8,19 heures. Le budget de 10 est tenu sur la plus haute des trois
  mesures. Le conteneur n'a joué que des sondes et des rejeux de relevés, sous charge.

## 1. Base, méthode et reproduction

**Base de code.** b63cc08 (`j3`). `git diff 4a4cf65 b63cc08` ne touche ni `src/logique` (hors un commentaire de
`objectifs.js`) ni les automates. Les relevés de la nuit 3 du J2 (`docs/v2/j2/batteries/n3-*.jsonl`) restent donc
valides, et je les rejoue par `node tools/arene.mjs --agreger`. Les relevés antérieurs à `rendre` ou à la décision 91 a
sont rejoués sur GitHub (vague 1).

**Outils d'essai** (commits 68e3a2d, test seul, vu en échec ; e2b00b1, code ; `tests/essais-acte1b.test.mjs`, 3
essais verts) :

- `essais/outils/patch-acte1b.py` :
  - `ESSAI_JETONS_DEPART=n` : n jetons de départ dans les lieux 2 à 4 (pas 1 du repli Trésor) ;
  - `ESSAI_PLAFOND_ACTE_I=s` : plafond de sucre de l'acte I dans les lieux 2 à 4 (pas 2) ;
  - `RENDRE=1` : règle de l'expert du § 2.12.
- `essais/outils/patch-lampe3.py` : les variables de S8S (première partie).
- `essais/outils/jobs-acte1b.sh`, `tache-acte1b.sh`, `extraire-acte1b.mjs` (lignes « @@c » des journaux),
  `bilan-lampe3.mjs` (verdict des bras de La lampe).

**Courses.**

| Course | Commit | Contenu | Tâches | Durée des tâches | Heures-vCPU | Σ temps des parties |
|---|---|---|---|---|---|---|
| 48745871078 | 1741ba7 | Vague 1 : rejeu sur b63cc08 de J2-33 (7 notions, 100 graines), J2-35 (fourche, 20 graines par lieu), J2-41 (8 variantes, 20 graines), J2-25 (lieux 2 à 4, 100 graines), J2-28 f (La lampe, 20 graines) | 44 | 0,932 h | 3,729 | 3,510 h |
| 48745999287 | ff9a0dd | Vague 2 : S8S sous J2-32, J2-33, J2-26 et J2-36 ; T120 et T60 avec S8S sous J2-18 (lieux 2 à 4), les cinq bras de La lampe et J2-38 ; R1 au Détour sous J2-32, J2-07 et J2-18 | 45 | 1,119 h | 4,474 | 3,807 h |
| 48748117401 | 39d6990 | Vague 3 : T15 avec S8S sous J2-18 (lieux 2 à 4) et les bras complet et ruée ; S8S seul sous J2-18 à La lampe | 10 | 0,262 h | 1,049 | 0,877 h |
| **Total** | | | **99** | **2,313 h** | **9,252** | **8,194 h** |

Les noms d'essai : T15 (3 jetons, plafond 15), T60 (3 jetons, plafond 60), T120 (3 jetons, plafond 120), R1
(RENDRE=1).

**Lecture des résultats.** Les artefacts ne se téléchargent pas : les relevés se lisent dans les journaux des tâches
(`gh api repos/drake-calahan/plasmode/actions/runs/<id>/jobs`, puis `actions/jobs/<id>/logs`), en lignes « @@c »
(arène) ou « @@ » (La lampe). Ensuite :

- `node essais/outils/extraire-acte1b.mjs <dossier des journaux> <sortie>` écrit un `.jsonl` par essai et par critère ;
- `node tools/arene.mjs --agreger <fichier.jsonl>` donne les verdicts du J2 ;
- `node essais/outils/bilan-lampe3.mjs <journaux>` donne ceux de La lampe.

Les vagues se rejouent par `bash essais/outils/jobs-acte1b.sh` (les lignes de chaque vague sont dans les messages des
commits 1741ba7, ff9a0dd et 39d6990).

## 2. Les critères

### 2.1 J2-23 et J2-24 : la dépense et le cœur repu de l'expert

**Ce qu'ils mesurent.**
- J2-23 : la matière que l'expert dépense par ses commandes, rapportée à ce que le cœur prélève, lieux 2 à 4 réunis par
  graine. Seuil : au moins 50 %.
- J2-24 : la part des tics où le cœur est repu, lieu par lieu. Seuil : au plus 30 % sur chacun des lieux 2 à 4.

Les deux critères demandent la même chose : un trésor qui sert, et pas un trésor qui dort plein.

**Diagnostic.** J2-23 tient déjà (0,588 à la nuit 3). J2-24 manque au Détour (0,725) et à Premier contact (0,354). Le
repli Trésor du § 2.4 a trois pas : 3 jetons de départ, puis plafond 120, puis dépenses du lieu (décision 6 du J2). Je
l'ai joué pas à pas, avec S8S, sur 100 graines par lieu.

| Essai | Jetons | Plafond | J2-23 (lieux 2-4) | J2-24 Détour | J2-24 Contact | J2-24 Lampe | Ruée de La lampe (≥ 80/100) |
|---|---|---|---|---|---|---|---|
| Nuit 3 (Lampe d'avant S8S) | 2 | 15 | 0,588 | 0,725 | 0,354 | 0,081 | 84/100 (base R0, première partie) |
| S8S seul | 2 | 15 | — | — | — | 0,067 | 82/100 (première partie) |
| T15 + S8S | 3 | 15 | 0,637 | 0,708 | **0,413** | 0,107 | **78/100** |
| T60 + S8S | 3 | 60 | 0,652 | 0,504 | 0,200 | 0,021 | **78/100** |
| T120 + S8S | 3 | 120 | 0,575 | **0,313** | 0,053 | 0,002 | **77/100** |

Ce que dit la table :

- **Les jetons ne changent rien au Détour.** La part repue y reste à 0,708 sous T15.
- **Le plafond fait tout.** La part repue du Détour passe de 0,708 à 0,504, puis à 0,313. Même à 120, elle manque le
  seuil de 0,30 en moyenne (médiane 0,289).
- **Les trois pas cassent la ruée.** Elle tombe de 82 à 77 ou 78 sur 100. Le reste du verdict de La lampe tient : J2-38
  10/10 et 92/100, (b) 95/100, J2-15 0,34 / 0,003 sous T60 et T120. Sous T15, seuls les bras complet et ruée ont été
  joués. Les lignes (a) et J2-15 y sont donc marquées « manque » par défaut de mesure, pas par échec.
- **Le plafond 120 contredit la décision 6 du J3**, adoptée : `PLAFONDS[1]` vaut 15, et `plafondActeI` est retiré en P0.
- **J2-38 tient au Détour et à Premier contact sous T60 comme sous T120.** Le Détour gagne 20/20 et Premier contact
  19/20. La graine perdue est la 13, qui l'est aussi à la nuit 3.

Pourquoi le Détour reste repu : son objectif ne demande qu'une Poussée, que le cœur rembourse en quelques pouls (§ 2.4).
Le lieu n'offre aucune autre dépense utile. C'est le pas 3 du repli, « le directeur revoit les occasions de dépense du
lieu ».

**Proposition.** Ne pas allumer les pas 1 et 2. Ils cassent la ruée sans tenir J2-24, et le pas 2 contredit une
décision adoptée. Juger J2-24 au Détour refondu (§ 2.4), où la Poussée redevient nécessaire, et donc dépensée. C'est
le pas 3 du repli.

**Essai qui le jugera.** `jobs-acte1b.sh` sous J2-18 pour les lieux 2 à 4, 100 graines, sur les données du Détour
refondu, avec S8S. Il remesure J2-23, J2-24 et les cinq bras de La lampe.

> **Texte de décision proposé.** Repli Trésor : les pas 1 (3 jetons) et 2 (plafond 120) ne sont pas allumés. Mesurés
> avec S8S sur 100 graines, ils laissent J2-24 au Détour à 0,708 et 0,313, et font tomber la ruée de La lampe à 78 et
> 77 sur 100 (essai acte1-b, courses 48745999287 et 48748117401). Le pas 2 contredirait la décision 6 du J3. J2-24
> reste à la dette. Il est rejugé, avec J2-23, sur les données du Détour que fixe la décision sur J2-41 (pas 3 du
> repli).

### 2.2 J2-35 : la densité de décisions

**Ce qu'il mesure.** Une décision ouverte : au moins deux candidats de l'expert ont V > 0 et des valeurs proches (la
plus petite vaut au moins la moitié de la plus grande). Une décision compte si, jouée en fourche (rang 1, rang 2, ne
rien faire, puis l'expert finit le lieu), elle donne des scores moyens écartés de plus de 5 % et si aucun rang n'est le
meilleur dans plus de 70 % des graines. Seuils : au moins une décision qui compte par minute de jeu, et aucune fenêtre
de plus de 90 s (900 tics) sans décision ouverte, sur aucune graine.

**Diagnostic** (vague 1, graines 1 à 20, b63cc08).

| Lieu | Fenêtres | Décisions jouées | Dont à une seule graine | Comptent | Densité (≥ 1) | Graines avec un trou de plus de 900 tics | Plus long trou : min, médiane, max |
|---|---|---|---|---|---|---|---|
| Le détour | 11 | 19 | 4 | 4 | 0,364 | 20/20 | 2 220, 3 600, 6 240 |
| Premier contact | 6 | 12 | 0 | 2 | 0,333 | 11/20 | 960, 1 920, 3 600 |
| La lampe | 9 | 9 | 3 | 2 | 0,222 | 20/20 | 1 980, 4 020, 5 214 |

Avant `rendre` (nuit 2, rejouée), les densités étaient de 0 au Détour, 0,333 à Premier contact et 0,111 à La lampe.
`rendre` en ajoute donc un peu, sans changer l'ordre de grandeur. Les décisions ouvertes sont rares : en moyenne 4 et 6
graines sur 20 en ont une dans une fenêtre du Détour ou de La lampe. Une fenêtre où une seule graine a une décision
ouverte ne peut pas compter, car son meilleur rang l'est à 100 %. Les trous de plus de 900 tics se trouvent sur toutes
les graines du Détour et de La lampe. Ce ne sont pas des accidents : entre deux interventions datées, l'expert n'a qu'un
candidat utile, ou aucun.

**Proposition.** Rester à la dette, et rattacher J2-35 à J3-78, qui reprend la même méthode pour l'acte II. La
question de fond est de conception : un lieu de 6 000 tics doit offrir un choix au moins toutes les 90 s. Au Détour et
à La lampe, il n'en offre pas aujourd'hui. Les refontes du Détour (§ 2.4) et de La lampe (S8S) peuvent en ajouter : à
La lampe, le garde-manger F6 ouvre la question « explorer ou attendre ». J2-35 se rejoue après elles. Changer la
définition de la décision ouverte n'est pas proposé : elle est arrêtée par la décision 5 du J2 (D7).

**Essai qui le jugera.** `jobs-acte1b.sh <vague> <essai> "<variables>" J2-35 <lieu> x 1 20`, sur les données retenues,
puis `node tools/fourche.mjs --agreger`. Coût mesuré à la vague 1 : 0,30 heure de tâches pour les trois lieux.

> **Texte de décision proposé.** J2-35 reste à la dette. Rejoué sur b63cc08 (course 48745871078) : densité 0,364,
> 0,333 et 0,222 ; des trous de plus de 900 tics dans 20, 11 et 20 graines sur 20. Il est rejugé avec J3-78, sur les
> données du Détour et de La lampe que fixent les décisions sur J2-41 et sur La lampe.

### 2.3 J2-40 : les chroniques

**Ce qu'il mesure.** Chaque événement mesuré des chroniques du § 4, à sa première occurrence, à 30 % près de l'instant
écrit, sur les graines 1 à 5 du Scripté.

**Diagnostic** (relevés de la nuit 3, 100 graines du Scripté, rejoués par un script du bloc-notes).

- **Contre les instants du cahier, J2-40 manque.** Les instants sont écrits avant que les lieux ne soient mesurés.
  - Le détour : la Delta n'est présente que dans 7 graines sur 100. F1 n'est jamais épuisé. `coeurAffame` vient à 539,
    contre 2 100 au cahier. Les annonces glissent au second créneau aux graines 1 et 3.
  - Premier contact : le télégraphe et l'entaille sont présents dans 0 graine sur 100.
  - La lampe : F1 est révélé à 338, contre 600 au cahier.
- **Selon la méthode de J3-80** (instant recalé sur la médiane des graines 1 à 10, jugé sur les graines 11 à 15) :
  - Le détour : 5 événements mesurés sur 9 tiennent. Manquent : la révélation de F1 à la graine 15 (710 pour 181),
    l'annonce et l'intervention du prélèvement 1 à la graine 14 (glissées au créneau suivant), et la Veine en déclin,
    qui est trop dispersée (1 201 à 4 121).
  - Premier contact : 1 sur 8. Le Scripté perd les graines 13 et 15, ce qui laisse 4 événements absents. `delie Azur`
    va de 409 à 1 659. F1 est atteint entre 399 et 1 369.
  - La lampe : 5 sur 5.
- **Les événements présents dans moins de 8 graines sur 10** ne peuvent pas être des événements mesurés : la Delta, la
  Boucle anneau, l'annonce et l'intervention du prélèvement 2, la Fourche, F1 épuisé, le télégraphe et l'entaille.

**Proposition.** J2-40 n'est pas un défaut de lieu : c'est un critère écrit avant la mesure. Je propose de le refonder
sur la méthode de J3-80 et de passer en « hors mesure » les événements présents dans moins de 8 graines sur 10. Les
écarts qui restent sont réels. Au Détour, c'est l'annonce glissée de la graine 14. À Premier contact, ce sont les
défaites du Scripté et la dispersion de `delie`. Ils vont aux refontes de ces lieux. La chronique de La lampe se recale
après l'adoption de S8S : F6 révélé à 3 711 et tenu à 3 909 à la graine 1, par exemple.

**Essai qui le jugera.** `tools/arene.mjs --critere J2-38 --lieu <l> --graines 1-15`, sur les données retenues, puis
le recalage de J3-80. Le coût est de 45 parties, compris dans J2-38.

> **Texte de décision proposé.** J2-40 est refondé sur la méthode de J3-80 : l'instant de chaque événement mesuré est
> recalé sur la médiane du Scripté aux graines 1 à 10, et jugé à 30 % près sur les graines 11 à 15. Un événement
> présent dans moins de 8 des graines 1 à 10 passe hors mesure. Ancienne forme : « à 30 % près de l'instant de la
> chronique, sur chaque graine de 1 à 5 ». Mesuré sur la nuit 3 : Détour 5/9, Premier contact 1/8, La lampe 5/5. Les
> chroniques du § 4 sont réécrites avec les instants recalés, après les refontes du Détour et de La lampe.

### 2.4 J2-41 : la nécessité des notions sur les données des lieux

**Ce qu'il mesure.** Chaque ligne de la table de nécessité du § 4.1, rejouée sur les données des lieux, 20 graines par
variante.

**Diagnostic** (vague 1, b63cc08).

| Ligne | Mesure | Seuil | Verdict |
|---|---|---|---|
| Détour, premier `coeurRepu` du Scripté | médiane 2 755 (cible 2 800) | à 30 % | tient |
| Détour, sans Poussée, F3 non tenu à 3 600 | 4/20 | 18/20 | manque |
| Détour, complet, F3 tenu à chaque évaluation de [3 600, 3 719] | 14/20 | 18/20 | manque |
| *Lecture de la décision 87 :* sans Poussée, F3 jamais tenu dans [3 600, 4 499] | **0/20** | publié | — |
| *Lecture de la décision 87 :* complet, F3 tenu au moins une fois dans [3 600, 4 499] | 20/20 | publié | — |
| Détour, Calme, F3 non tenu dans [5 400, 5 519] | 6/20 | 18/20 | manque |
| *Lecture de la décision 87 :* Calme, perd | **0/20** | publié | — |
| Détour, complet, victoire à 6 290 | 20/20 | 18/20 | tient |
| Premier contact, pont d'Azur dans la brèche, D ≥ 0,5·Dmax à 4:00 | 0/20 (médiane 0,083) | 16/20 | manque |
| Premier contact, expert sans Trancher, aucune cellule dans l'anneau avant 5 400 | 20/20 | 16/20 | tient |
| Premier contact, Traiter, cas fixes | 17/17 (graines 13, 15 et 17 sans merci) | chaque cas | tient |
| La lampe, Curiosité 1, lampe annoncée en fin de ronde 1 | 20/20 | 18/20 | tient |
| La lampe, Curiosité 0, lampe annoncée en fin de ronde 1 | 20/20 | au plus 2/20 | manque |
| La lampe, ruée | 16/20 (médianes 4 595 et 5 130) | 16/20 | tient |
| La lampe, avance au tic 5 400 | 20/20 | 16/20 | tient |

**Le Détour.** Avec la décision 87 b, une évaluation tenue dans une fenêtre de 900 tics suffit. Sans Poussée, la
croissance seule tient F3 au moins une fois dans [3 600, 4 499] sur les 20 graines. Au Calme, le corps repousse jusqu'à
F3 dans la seconde fenêtre et ne perd sur aucune graine. Les deux notions ne sont donc pas nécessaires. La lecture
stricte ([3 600, 3 719], toutes les évaluations) ne sauve rien : le Scripté complet n'y tient que 14 graines sur 20, ce
qui casserait J2-38. Ni le critère ni l'objectif ne sont fautifs seuls : ce sont les données du lieu. F3 est trop près
pour la croissance seule, et le Pont de la roche repousse en moins de 900 tics.

**Premier contact, pont de la brèche.** La ligne se lit à 4:00 (tic 2 400) dans les parties du Scripté
(`tools/arene-j2.mjs`, `pontBreche`). On pourrait croire que le pont est mince parce qu'il est déjà coupé : ce n'est pas
le cas. Sur les graines 1 à 20 de la nuit 3, il vaut en médiane 0,066 Dmax (max 0,155) dans les 12 parties où le
Scripté a coupé Azur avant 2 400, et 0,089 (max 0,127) dans les 8 où il ne l'a pas encore fait. Le pont d'Azur dans la
brèche est mince dans tous les cas : un coup de Lame suffit. La ligne décrit une propriété que les données du lieu
n'ont pas. La nécessité de Trancher tient pourtant par l'autre ligne (aucune cellule dans l'anneau sans Trancher,
20/20).

**La lampe, Curiosité 0.** La lampe est annoncée par l'observateur à date fixe (1 799), quelle que soit la Curiosité.
La ligne ne peut donc pas manquer pour une raison de jeu. Sous S8S, la nécessité de la Curiosité est portée par F6 :
révélé aux seules exploratrices, il n'est jamais révélé sous Curiosité 0 (première partie, § 4 : 98 fins datées, 2
défaites, F6 jamais révélé), et il l'est dans 100 parties sur 100 du Scripté complet (bilan T120 et T60 : `revele`
100/100).

**Proposition.**
1. **Le Détour, données (au directeur).** F3 doit être hors de portée de la croissance seule avant 4 499, et le Pont de
   la roche ne doit pas repousser en moins de 900 tics après le second prélèvement. Deux leviers, à mesurer dans cet
   ordre :
   - (a) F3 éloigné du point de départ, de 4 cellules puis de 8, avec la même tache ;
   - (b) une seconde fenêtre plus courte (`duree` par fenêtre : [900, 240]), ce qui change la règle `relie` et passe
     donc par une décision.
   Les garde-fous sont J2-38 (10/10) et le Scripté complet tenu 18/20 sous la lecture de la décision 87.
2. **Pont de la brèche (au directeur).** Soit les données d'Azur donnent un pont épais dans la brèche (veines de
   départ d'Azur plus larges sur ce passage), et la ligne reste telle quelle ; soit la ligne « deux coups » est retirée
   de la table de nécessité, puisque la nécessité de Trancher tient par la ligne de l'anneau. Ancienne forme : « D ≥
   0,5·Dmax à 4:00, 16 graines sur 20 ».
3. **Curiosité 0 (refonte du critère, après S8S).** « Forcée à 0, F6 jamais révélé dans au moins 18 graines sur 20 ;
   forcée à 1, F6 révélé avant l'étape 4 dans au moins 18. » Ancienne forme : « lampe annoncée à la fin de la ronde 1 ;
   forcée à 0, au plus 2 ».

**Essai qui les jugera.** Pour (1) : `patch` des données du Détour (`detour.json` : position de F3 ; `duree` par
fenêtre), puis J2-41 (8 variantes), J2-33 cran et Poussée (100 graines), J2-38 (graines 1 à 20). Pour (2) et (3) : J2-41
rejoué, 20 graines (pour (2), sur des données d'Azur modifiées si le directeur choisit cette voie). Ces essais n'ont pas été joués : il fallait d'abord une décision sur le levier, et le budget était
pris par le Trésor.

> **Texte de décision proposé.** (a) Le Détour est refondu : F3 hors de portée de la croissance seule avant la fin de
> la première fenêtre, Pont de la roche qui ne repousse pas dans la seconde. Les leviers sont essayés dans l'ordre F3
> éloigné de 4 puis 8 cellules, puis `duree` par fenêtre, garde-fous J2-38 et J2-41 sous la lecture de la décision 87.
> Mesuré sur b63cc08 : sans Poussée, F3 tenu dans [3 600, 4 499] sur 20 graines sur 20 ; au Calme, 0 défaite sur 20
> (course 48745871078). (b) Le pont d'Azur dans la brèche est mince avec ou sans coupe préalable (médianes 0,066 et
> 0,089 Dmax, nuit 3) : le directeur choisit entre des données d'Azur qui l'épaississent et le retrait de la ligne
> « deux coups » (ancienne forme : D ≥ 0,5·Dmax à 4:00, 16/20). (c) Après S8S, la ligne Curiosité 0 devient « F6 jamais révélé dans au moins 18 graines sur 20 » (ancienne
> forme : « lampe annoncée, au plus 2 »).

### 2.5 J2-21 : les types visibles à 2, 5 et 8 minutes

**Ce qu'il mesure.** Le nombre de types distincts parmi les structures visibles de l'expert aux tics 1 200, 3 000 et
4 800, sur les lieux 2 à 4. Seuil : au moins 2, 4 et 6 types, dans 80 % des graines, sur chaque lieu. Un instant après
l'issue de la partie compte comme manqué.

**Diagnostic** (100 graines par lieu ; graines où le seuil est atteint à 1 200, 3 000 et 4 800).

| Essai | Détour | Premier contact | La lampe |
|---|---|---|---|
| Nuit 3 | 55 / 3 / 0 | 97 / 5 / 0 | 3 / 0 / 0 |
| S8S seul | — | — | 3 / 4 / 0 |
| T15 + S8S | 56 / 5 / 0 | 99 / 4 / 0 | 60 / 5 / 3 |
| T120 + S8S | 61 / 8 / 0 | 99 / 2 / 0 | 60 / 7 / 2 |
| R1 (Détour) | 57 / 5 / 0 | — | — |

- **Les parties vivantes n'ont pas plus de types.** Dans les parties encore en cours, la moyenne des types à 3 000 et
  4 800 est entre 1,2 et 2,5 sur les trois lieux. Le maximum observé est de 6 types, une seule fois.
- **À Premier contact, la fin compte comme manquée.** La victoire médiane est à 2 880 sous T120 : 64 parties sont
  finies avant 3 000, et 91 avant 4 800. Les instants 3 000 et 4 800 y sont donc manqués par construction.
- **Le troisième jeton fait le saut de La lampe à 1 200** (3 graines sous S8S seul, 60 sous T15) : un Appel de plus,
  une branche de plus. Ce n'est pas une variété de forme.
- **Même l'union des types vus aux trois instants** n'atteint 4 que dans 11, 21 et 0 graines à la nuit 3, et dans 27,
  9 et 38 sous T120.

**Proposition.** Rester à la dette, au lot des structures et du corps, avec J2-18 a. La cause est la même : un corps de
100 à 300 cellules porte 1 ou 2 types durables, pas 6. Le seuil de 6 types à 8 minutes demande une variété de formes
que le corps ne produit pas. Deux refontes sont possibles ; je ne recommande aucune avant le lot des structures :
- compter les types sur la partie entière (union) ;
- baisser les seuils à 2, 3 et 3.
Dans les deux cas, l'instant après l'issue ne doit plus compter comme manqué à Premier contact : c'est une erreur de
pose, qu'il faut corriger quel que soit le seuil.

**Essai qui le jugera.** J2-18 (lieux 2 à 4, 100 graines), qui relève J2-21, après le lot des structures.

> **Texte de décision proposé.** J2-21 reste à la dette du lot des structures, avec J2-18 a. Un instant après l'issue
> ne compte plus comme manqué : il est retiré du dénominateur (ancienne forme : « un instant après l'issue compte comme
> manqué »). Mesuré : moyenne de 1,2 à 2,5 types dans les parties vivantes à 3 000 et 4 800, maximum 6 (nuit 3 ; courses
> 48745999287 et 48748117401).

### 2.6 J2-25 : les aperçus des réglages

**Ce qu'il mesure.** L'écart entre l'aperçu affiché d'un réglage et l'effet mesuré sur 600 tics sans autre commande.
Seuil : |aperçu − mesuré| ≤ max(0,15·|mesuré| ; 0,05 S) dans au moins 95 % des cas, pour chaque réglage et chaque valeur.

**Diagnostic** (vague 1, lieux 2 à 4, 300 cas par valeur).

| Réglage | Dans la tolérance | Aperçu/mesuré : médiane [q10 ; q90] | À 30 % | Aperçu nul |
|---|---|---|---|---|
| Cran 1 | 145 (0,483) | 0,93 [0,71 ; 1,20] | 250 | 0 |
| Cran 2 | 112 (0,373) | 1,06 [0,76 ; 1,45] | 229 | 0 |
| Cran 4 | 89 (0,297) | 1,25 [0,87 ; 1,79] | 154 | 0 |
| Curiosité 0 | 97 (0,323) | 1,02 [0,64 ; 1,34] | 205 | 0 |
| Curiosité 1 | 134 (0,447) | 0,86 [0,71 ; 1,17] | 265 | 0 |
| Curiosité 2 | 107 (0,357) | 0,83 [0,68 ; 1,15] | 247 | 0 |
| Garde 0,45 | 111 (0,37) | 2,64 [0,47 ; 10,9] | 121 | 116 |
| Garde 0,6 | 153 (0,51) | 0 [0 ; 3,31] | 156 | 249 |
| Garde 0,8 | 249 (0,83) | 0 [0 ; 0] | 249 | 300 |

Deux défauts distincts apparaissent :

- **Cran et Curiosité : le modèle est juste en moyenne mais trop dispersé.** La médiane est à moins de 17 % de 1, sauf
  pour le cran 4 (+25 %). L'intervalle q10 à q90 couvre ±30 %. Aucune tolérance de 15 % ne peut tenir 95 % des cas.
- **La Garde : l'aperçu est presque toujours nul.** Il vaut 0 dans 249 cas sur 300 à 0,6 et dans 300 sur 300 à 0,8,
  alors que l'effet mesuré dépasse 0,05 S dans environ 100 cas à 0,6. Les cas de la Garde à 0,8 ne tiennent que par le
  plancher de 0,05 S. C'est un défaut de l'aperçu, pas du critère.

**Proposition.** Rester à la dette des lots 0b et E (aperçus), en deux parts :
1. **Garde.** Corriger l'aperçu de la Garde, qui doit prédire le prélèvement du cœur par pouls. C'est un défaut à
   reproduire par un cas dessiné (aperçu nul, effet mesuré non nul) avant toute correction.
2. **Cran et Curiosité.** Corriger le biais du cran 4. Puis, au directeur : soit un aperçu dynamique sur 10 pouls (le
   fantôme de 28 f), soit un seuil refondé (à 30 % dans 80 % des cas, ce que la mesure actuelle tient pour cran 1 et 2
   et Curiosité 1 et 2, mais pas pour cran 4 ni Curiosité 0).

**Essai qui le jugera.** `jobs-acte1b.sh <v> <e> "" J2-25 <lieu> expert 1 100 50` pour les lieux 2 à 4. Coût mesuré
à la vague 1 : 0,20 heure de tâches.

> **Texte de décision proposé.** J2-25 reste à la dette des lots 0b et E. L'aperçu de la Garde est nul dans 249 et 300
> cas sur 300 (0,6 et 0,8) : défaut à reproduire puis corriger. Le cran 4 est surestimé de 25 % en médiane. La
> tolérance de 15 % dans 95 % des cas ne tient pour aucune valeur (0,30 à 0,48 pour cran et Curiosité ; course
> 48745871078). Après correction, le directeur choisit entre un aperçu sur 10 pouls et un seuil refondé.

### 2.7 J2-28 f : l'aperçu de Plasticité

**Ce qu'il mesure.** L'aperçu de Plasticité doit prédire le signe de ΔD sur au moins 90 % des arêtes, contre un fantôme
de 10 pouls sans onde d'expression, sur les états de fin de La lampe (Scripté, graines 1 à 20).

**Diagnostic** (vague 1). Part juste : Maillée 0,628, Fidèle 0,557, Tranchante 0,836, pour un seuil de 0,9 ; environ 215
arêtes par état. Fidèle est proche d'un tirage à pile ou face. Tranchante est la seule à approcher le seuil. Le relevé
ne garde que les comptes par carte, pas |ΔD| par arête : je ne peux pas dire si les erreurs portent sur les arêtes
presque immobiles.

**Proposition.** Rester à la dette du lot E, avec J2-25 (même famille d'aperçus). Première tâche : relever |ΔD| du
fantôme par arête et la part juste par décile de |ΔD|. Si les erreurs sont toutes sous le premier décile, le critère se
refonde sur les arêtes où |ΔD| dépasse ce décile. Sinon, l'aperçu est à refaire.

**Essai qui le jugera.** J2-28 f à La lampe, 20 graines, avec le relevé par décile (0,01 heure de tâches à la vague 1).

> **Texte de décision proposé.** J2-28 f reste à la dette du lot E. Part juste 0,628, 0,557 et 0,836 pour 0,9 (course
> 48745871078). Le lot E relève la part juste par décile de |ΔD| avant de refonder le seuil ou l'aperçu.

### 2.8 J2-27 : les allèles de la première pioche

**Ce qu'il mesure.** (a) La niche : gain de score d'au moins 10 % sur un des lieux 2 à 4. (b) La signature : au moins
une des quatre composantes de jeu s'écarte de 15 %. (d) La distinction.

**Diagnostic.** Non rejoué : le critère coûte 2,07 heures-cœur (`batteries.md`), et le budget allait d'abord au Trésor
et à La lampe. Les relevés existants :
- nuit 2, `n2-J2-27-run48625466781.jsonl` : (a) tenu par fidèle, fermentation et charognard seulement, 8 allèles
  manquent ; (b) arythmie et fermentation manquent ;
- lot d92, `d92-J2-27-run48710017245.jsonl` : (b) et (c) avec l'expert, et une Plasticité de 0,018 à 0,058, toutes sous
  0,15.

(a) a été mesuré avant `rendre`. Son verdict peut changer, mais le repli ne dépend pas de cette mesure.

**Proposition.** Pas de proposition nouvelle. La décision 91 c a déjà tranché : recalibrage par le lot E, retrait d'un
allèle par le directeur. J2-27 (a) se rejoue après le recalibrage, sur le code de `j3`.

**Essai qui le jugera.** `tools/arene.mjs --critere J2-27`, lieux 2 à 4, 20 graines appariées par allèle, environ 2,1
heures-cœur.

> **Texte de décision proposé.** J2-27 reste à la dette du lot E (décision 91 c). Il est rejoué en entier sur le code
> de `j3` après le recalibrage, le niveau (a) compris (dernière mesure avant `rendre`).

### 2.9 J2-18 a : la durée de vie des structures

**Ce qu'il mesure.** Au moins 80 % des structures annoncées de l'expert vivent 300 tics ou plus (J2-32, 4 lieux, 100
graines).

**Diagnostic.**

| Essai | Éveil | Détour | Premier contact | La lampe | Tous lieux |
|---|---|---|---|---|---|
| Nuit 3 | 0,737 | 0,493 | 0,714 | 0,611 | 0,621 |
| T15 + S8S | — | 0,514 | 0,682 | 0,660 | 0,616 (lieux 2-4) |
| T120 + S8S | — | 0,523 | 0,744 | 0,706 | 0,644 (lieux 2-4) |
| S8S seul | — | — | — | 0,641 | — |
| R1 | — | 0,494 | — | — | — |

Aucune variante de données ne déplace la part de plus de 5 points. Le Détour est le plus bas : 1 756 structures pour
866 qui atteignent 300 tics, à la nuit 3. La règle de moyeu (τDown × 3 à une jonction d'au moins 3 arêtes de
D ≥ 0,25·Dmax) est le repli prévu. Elle n'a pas de point d'appel dans `veines.js` (lot 0b, § 13.5 ; `replis.js` lève une
erreur).

**Proposition.** Rester à la dette du lot des structures et du corps. Le directeur arrête le point d'appel de la règle
de moyeu (proposition de lot-0a.md : `facteurDescente(monde, o, e)` dans l'étape des veines). Puis l'essai suivant se
joue sur une branche d'essais.

**Essai qui le jugera.** J2-18 sur les 4 lieux, 100 graines, avec et sans moyeu. Il relève aussi J2-21, J2-23 et J2-24.
Coût mesuré à la vague 2 : 0,03 à 0,05 heure de tâches par lieu.

> **Texte de décision proposé.** J2-18 a reste à la dette du lot des structures. Les données ne le déplacent pas
> (0,616 à 0,644 sous T15 et T120, 0,621 à la nuit 3). Le directeur arrête le point d'appel de la règle de moyeu dans
> `veines.js`, puis J2-18 est rejoué avec et sans moyeu.

### 2.10 J2-33 : l'ablation

**Ce qu'il mesure.** Le novice privé de la notion, sur le lieu qui l'introduit, doit perdre dans au moins 80 % des
graines. Avec la notion (J2-32), il doit gagner dans au moins 60 %.

**Diagnostic.** La part « privé » n'existait qu'à la nuit 1, avant que l'expert sache rendre (écart signalé par
`controle-final-3.md`). Elle est rejouée sur b63cc08 (vague 1) et sous S8S pour la Curiosité (vague 2).

| Notion (lieu) | Privé : défaites sur 100 | Verdict | Avec : victoires | Verdict |
|---|---|---|---|---|
| Appel (Éveil) | 100 | tient | 61 | « porter à 240 » (seuil 60 dans l'intervalle) |
| Cran (Détour) | 51 | **manque** | 49 | manque |
| Poussée (Détour) | 46 | **manque** | 49 | manque |
| Trancher (Premier contact) | 44 | **manque** | 87 | tient |
| Morsure (Premier contact) | 13 | **manque** | 87 | tient |
| Traiter (Premier contact) | 91 | tient | 87 | tient |
| Curiosité (La lampe, nuit 3) | 76 (« porter à 240 ») | — | 85 | tient |
| **Curiosité (La lampe, S8S)** | **100** | **tient** | **70** | **tient** |

- **Cran et Poussée.** La cause est celle de J2-41 au Détour (§ 2.4). Le novice gagne 49 % avec ou sans la notion :
  le lieu se joue à pile ou face, et la notion n'y change rien.
- **Trancher.** Le novice privé gagne 56 parties, mais tard (médiane 6 250, contre 3 540 avec). Si la fin datée de
  Premier contact tombait plus tôt, la troncature des mêmes parties donnerait au novice privé 16 victoires à 6 000 et
  10 à 5 400, et au novice avec la notion 83 et 77. C'est une estimation par troncature : elle suppose que le novice
  joue de même avec une fin plus proche.
- **Morsure.** 96 parties sur 100 ont la même empreinte avec et sans la notion : le novice n'utilise presque jamais la
  Morsure. Azur est mise à merci par la coupe (Trancher), pas par la pression. La Morsure est une notion en trop dans
  ce lieu, pas une notion mal mesurée.
- **Curiosité.** S8S la rend nécessaire (§ 2.13).

**Proposition.**
1. **Cran, Poussée** : la refonte du Détour (§ 2.4).
2. **Trancher** : fin datée de Premier contact avancée vers 5 400 ou 6 000 (données du lieu, au directeur). La
   troncature estime 10 à 16 victoires sur 100 privé, et 77 à 83 avec. Le garde-fou est J2-38, le Scripté gagnant avant
   6 000 (Premier contact : 19/20 sous T120, victoire médiane 2 820).
3. **Morsure** : au directeur, deux voies.
   - (a) Données : la merci d'Azur demande une pression que seule la Morsure donne. Par exemple, Azur garde un second
     pont hors de portée de la Lame, et la merci par coupe seule devient impossible. C'est la ligne J2-41 « φ ≥ 5,6 sans
     Morsure », qui passerait du calcul au jeu.
   - (b) La Morsure sort de la liste des ablations de l'acte I, et devient une notion utile non nécessaire.
   La règle de la décision 92 a, « une notion privée qui ne coûte rien est un défaut de lieu », penche pour (a).

**Essai qui le jugera.** `jobs-acte1b.sh <v> <e> "<données>" J2-33 <lieu> <notion> 1 100 50` et J2-32 sur le même lieu,
100 graines, sur les données retenues. Pour Trancher : une variable `FIN_CONTACT=t` du patch (données de `contact.json`),
non écrite dans cette passe.

> **Texte de décision proposé.** J2-33 reste à la dette pour cran, Poussée, Trancher et Morsure ; il tient pour Appel,
> Traiter et, sous S8S, Curiosité (100 défaites privé, 70 victoires avec ; course 48745999287). Cran et Poussée suivent
> la refonte du Détour. Pour Trancher, la fin datée de Premier contact est essayée à 6 000 puis 5 400 (estimation par
> troncature : 16 et 10 victoires privé). Pour la Morsure, le directeur choisit entre des données où la merci la demande
> et son retrait des ablations (96 parties sur 100 identiques avec et sans elle).

### 2.11 Les crans qui font des boucles : J2-16, J2-18 b et J2-34

**Ce qu'ils mesurent.**
- J2-16 : au tic 3 000 sur la place de référence, la fragilité (ponts) et le nombre de cycles du squelette (boucles),
  cran bloqué. Seuils : Calme, ponts ≥ 0,95 ; Franc, boucles ≥ 1 ; Fort, boucles ≥ 3 et ponts ≤ 0,85.
- J2-18 b : la vie médiane des Boucles au Franc, au moins 900 tics.
- J2-34 : la bande de l'Ouvrage, avec l'expert entre 35 % et 65 % de victoires, et les charges fixes à 10 % au plus.

**Diagnostic** (nuit 3, rejouée).

| Critère | Mesure | Seuil | Verdict |
|---|---|---|---|
| J2-16, Calme | ponts 0,998 | ≥ 0,95 | tient |
| J2-16, Franc | boucles 0,01 | ≥ 1 | manque |
| J2-16, Fort | boucles 0,03, ponts 0,996 | ≥ 3, ≤ 0,85 | manque |
| J2-18 b | 119 Boucles, vie médiane 140 tics, 38 graines sans Boucle | ≥ 900 | manque |
| J2-22 (même parties) | α médian 3,441 | 2,5 à 3,3 | manque |
| J2-34 | expert 0/100 ; charges fixes 0/100 | 35-65 % ; ≤ 10 % | manque ; tient |

Une sonde au conteneur (sous charge, place de référence, 6 graines × 4 instants de 1 200 à 6 000, script du
bloc-notes) compare deux définitions de la boucle :

| Joueur | Cycles du squelette (tableau de bord) | Boucles annoncées | Boucle de veines épaisses (`boucleEtPont`, tests/mesures.mjs) |
|---|---|---|---|
| Joueur prototype (essai « vraie boucle ») | 1 instant sur 24 | — | 10 à 11 sur 24 |
| Expert, cran 4 | 4 sur 24 | 3 sur 24 | 12 à 13 sur 24 |

Les routes de contournement vont de 4 à 110 cellules. Les veines forment des cycles. Le squelette (masque, fermeture
3 × 3, amincissement) ne les compte presque pas. La cause de l'écart entre les deux définitions n'est pas établie. Le
manque de l'Ouvrage chez l'expert (0/100) en découle : l'Ouvrage demande des boucles comptées par le tableau de bord.
Enfin, l'expert ne peut pas valoir une boucle sur 10 pouls, ce que la décision 92 b nomme un choix de conception.

**Proposition.** Rester à la dette du lot des structures et du corps, en deux temps :
1. Établir la cause de l'écart entre le squelette et les veines, avec l'essai rouge de la dette « vraie boucle »
   (`tests/coupe.test.mjs`, l. 141), qui reste rouge et n'est pas affaibli.
2. Selon la cause, corriger l'extraction du squelette ou refonder J2-16 et J2-18 b sur le graphe des veines épaisses.
   Le choix va au directeur. L'horizon de l'expert ne se touche qu'après : un cran qui fait des boucles ne peut pas se
   valoir tant que la boucle n'est pas comptée.

**Essai qui le jugera.** J2-16 et J2-18 b (100 graines par cran, 3 000 tics, puis 6 000 au Franc), avec la définition
retenue, et J2-34 sur la même souche.

> **Texte de décision proposé.** J2-16, J2-18 b, J2-22 et J2-34 restent à la dette du lot des structures. Les veines
> font des cycles (10 à 13 instants sur 24, `boucleEtPont`) que le squelette ne compte pas (1 à 4 sur 24). Le lot
> établit la cause avec l'essai rouge « vraie boucle », puis le directeur choisit entre corriger le squelette et
> refonder J2-16 et J2-18 b sur le graphe des veines. L'horizon de l'expert n'est revu qu'après.

### 2.12 La régression de l'expert au Détour avec `rendre` (42 → 29 sur 100)

**Ce qu'elle mesure.** J2-32 au Détour, expert : 42 victoires sur 100 avant `rendre`, 29 après (décision 92 b).

**Diagnostic.** L'avancement de l'objectif `relie` vaut 0,25·[tenu] avant la première fenêtre (`objectifs.js`, l. 11
à 14). Un `rendre` qui ôte la branche qui va vers F3 a donc un ΔA nul, tant que F3 n'est pas encore tenu : rien, dans
V = 1000·ΔA + ΔR − ΔE − prix, ne retient l'expert de rendre cette branche pour économiser de la matière. C'est la cause
que l'essai R1 met à l'épreuve.

**Essai R1** (`RENDRE=1`, vague 2). `estimerRelie` est enveloppé par le patch : quand la branche aval d'un `rendre`
porte les cellules les plus proches de F3, l'estimation perd `0,25·(1 − d_avec / min(d_sans ; LOIN))`. Ici, d_avec est
la distance de F3 au corps qui reste, et d_sans celle au corps entier.

| Mesure (Détour, 100 graines) | Nuit 3 | R1 |
|---|---|---|
| J2-32 expert, victoires | 29 | **37** (8 graines gagnées, 0 perdue, appariées) |
| J2-32 novice, victoires | 49 | 48 (0 gagnée, 1 perdue) |
| J2-24, part repue | 0,725 | 0,709 |
| J2-23, lieu seul | 0,462 | 0,484 |
| J2-21 | 55 / 3 / 0 | 57 / 5 / 0 |
| J2-18 a | 0,493 | 0,494 |
| J2-07, perte de matière avec `rendre` (20 graines) | −0,288 | −0,258 |

Les 8 graines gagnées contre 0 perdue donnent p = 2⁻⁸ ≈ 0,004 au test des signes unilatéral. R1 rend donc à l'expert
8 des 13 victoires perdues, sans rien coûter ailleurs. L'expert ne revient pas à 42. Le reste de l'écart est dans les
défaites `objectifManque`, qui sont 57 sur 100 : c'est le Détour lui-même (§ 2.4).

**Proposition.** Adopter R1 comme règle de l'expert (§ 2.2 du cahier du J2) : un `rendre` qui éloigne le corps du
gisement d'un objectif `relie` est pénalisé dans l'estimation. `rendre` reste appris (décision 92 b). Le code va dans
`objectifs.js` (`estimerRelie`), avec un cas dessiné d'abord : un `rendre` de la branche de F3 doit avoir un ΔA négatif.

**Essai qui le jugera.** J2-32 au Détour, 100 graines, sur `j3` après la tâche, plus J2-07, J2-18 et J2-35 (non
régression).

> **Texte de décision proposé.** L'expert pénalise, dans l'estimation de `relie`, un `rendre` dont la branche aval
> porte les cellules les plus proches du gisement : 0,25·(1 − d_avec/min(d_sans ; LOIN)). Mesuré au Détour sur 100
> graines : expert 29 → 37 (8 gagnées, 0 perdue), novice 49 → 48, J2-24 0,709, J2-07 −0,258 (course 48745999287). La
> régression restante relève du Détour (décision sur J2-41).

### 2.13 Ce que S8S fait aux autres critères de La lampe

La première partie a jugé S8S sur les cinq bras de la vérification. Ses effets sur les automates n'avaient pas été
mesurés : la vague 2 les mesure.

| Critère (La lampe, S8S) | Mesure | Avant S8S (nuit 3) | Seuil | Verdict |
|---|---|---|---|---|
| J2-32 novice | 70/100 | 85/100 | bande [50 ; 80] % | **tient** (manquait par excès) |
| J2-32 expert | 56/100 (27 fins datées, 12 plusDeCoeur, 5 plusDeCellule) | 79/100 | ≥ 90 % | manque, plus bas |
| J2-33 Curiosité privée | 100 défaites | 76 | ≥ 80 % | **tient** |
| J2-36 automate à l'écran | 78/100 ; garde-fou 10/10 | — | ≥ 50 % | tient |
| J2-26 Curiosité : 0, 1, 2 | 0/20, 10/20, 14/20 victoires ; meilleure : 1 dans 5 graines, 2 dans 15 | Curiosité 9/11 (tenu) | aucune > 70 % | **manque** (75 %) |

- **L'expert et l'automate à l'écran ne connaissent pas l'objectif F6.** Le patch OBJF6=2 met `f6vu` dans l'évaluation
  de l'objectif, pas dans `estimerTenir` (vérifié sur une copie patchée : `f6vu` n'apparaît qu'aux lignes 175 et 176 de
  `objectifs.js`). L'expert ne voit donc aucun gain à toucher F6. Il le touche par hasard, ou pas, et finit par une fin
  datée dans 27 parties. Dans la tâche de `j3` qui fera de S8S une règle, l'estimation de l'objectif doit porter la
  condition « F6 touché », comme l'évaluation.
- **J2-26 manque parce que S8S récompense la Curiosité 2.** F6 n'est révélé qu'à une exploratrice ; avec plus
  d'exploratrices, il est trouvé plus tôt. La valeur 2 a le meilleur score moyen (1,045, contre 0,948 et 0,924) et gagne
  15 graines sur 20. La ligne Curiosité de J2-26 est la ligne vérifiée 6 de La lampe : « si elle manque, le directeur
  tranche » (§ 4.5 du cahier du J2). Deux leviers de données sont possibles : un rayon de révélation plus grand
  (EXPL=20), où une exploratrice suffit plus souvent ; ou un prix de la Curiosité 2 plus haut. Ni l'un ni l'autre n'est
  mesuré. Le premier peut toucher la ligne (a) (Curiosité 0), qui tient aujourd'hui à 100/100 avec marge.

**Proposition.** Ne pas remettre en cause S8S : la ligne de nécessité de la Curiosité (J2-33) et la bande du novice
tiennent, et ce sont les lignes que S8S devait donner. Au directeur : la ligne Curiosité de J2-26 manque à 15 sur 20
pour une limite de 14, et l'essai EXPL=20 est proposé avant L3. La tâche de `j3` qui code S8S porte aussi l'estimation
de l'objectif F6 pour l'expert.

**Essai qui le jugera.** S8S avec EXPL=20 : J2-26 Curiosité (60 parties), les cinq bras de La lampe (500 parties) et
J2-32 (200 parties). Coût estimé d'après la vague 2 : environ 0,4 heure de tâches.

> **Texte de décision proposé.** Sous S8S, la ligne Curiosité de J2-26 (ligne vérifiée 6 de La lampe) manque : la
> valeur 2 est la meilleure dans 15 graines sur 20, pour 14 au plus (course 48745999287). L'essai EXPL=20 est joué avant
> L3 ; s'il manque aussi, le directeur tranche. La tâche de `j3` qui code S8S met la condition « F6 touché » dans
> l'estimation de l'objectif (`estimerTenir`), comme dans son évaluation.

## 3. Synthèse

| Critère | Mesure clé (essai, course) | Seuil | Cause | Proposition | Nature |
|---|---|---|---|---|---|
| J2-23 | 0,575 à 0,652 sous T15, T60, T120 (48745999287, 48748117401) | ≥ 0,5 | — | tient | — |
| J2-24 | Détour 0,708 / 0,504 / 0,313 sous T15 / T60 / T120 ; ruée 77-78/100 | ≤ 0,3 par lieu | plafond seul agit ; le Détour n'offre pas de dépense | dette, rejugé au Détour refondu ; pas 1 et 2 non allumés | données (Détour), décision |
| J2-35 | densité 0,364 / 0,333 / 0,222 ; trous dans 20 / 11 / 20 graines (48745871078) | ≥ 1 ; aucun trou > 900 | décisions ouvertes rares | dette, avec J3-78 après les refontes | conception |
| J2-40 | Détour 5/9, Contact 1/8, Lampe 5/5 selon J3-80 (nuit 3) | 30 % | instants écrits avant la mesure | refonder sur J3-80 ; hors mesure sous 8/10 | critère mal posé |
| J2-41 Détour | sans Poussée F3 tenu 20/20 ; Calme perd 0/20 (48745871078) | 18/20 | décision 87 b et données du Détour | refonte des données du Détour | données, décision |
| J2-41 pont de la brèche | 0/20, médiane 0,083 | 16/20 | pont d'Azur mince, coupé ou non (0,066 / 0,089) | données d'Azur, ou retrait de la ligne | données ou critère, décision |
| J2-41 Curiosité 0 | lampe annoncée 20/20 | ≤ 2/20 | annonce datée | « F6 jamais révélé » sous S8S | critère mal posé |
| J2-21 | Détour 61/8/0, Contact 99/2/0, Lampe 60/7/2 (T120) | 80 % à 2/4/6 types | corps à 1-2 types durables ; fin comptée manquée | dette (structures) ; retirer l'instant après l'issue | dette, critère en partie mal posé |
| J2-25 | 0,30 à 0,51 (Garde 0,8 : 0,83) (48745871078) | 95 % | Garde : aperçu nul ; cran 4 +25 % ; dispersion ±30 % | dette 0b/E ; Garde corrigée d'abord | code (aperçus) |
| J2-28 f | 0,628 / 0,557 / 0,836 (48745871078) | 0,9 | aperçu de Plasticité | dette E ; part juste par décile de abs(ΔD) | code (aperçus) |
| J2-27 | (a) 3 allèles sur 11 (nuit 2) | (a), (b), (d) | allèles | dette E (décision 91 c) ; rejeu complet | recalibrage |
| J2-18 a | 0,616 à 0,644 (T15, T120) | 0,8 | vies courtes, Détour 0,49 | dette ; arrêter le point d'appel du moyeu | règle du corps, décision |
| J2-33 | privé : cran 51, Poussée 46, Trancher 44, Morsure 13 ; Curiosité S8S 100 | 80 | Détour ; fin de Contact tardive ; Morsure inutilisée | Détour refondu ; fin de Contact avancée ; Morsure au directeur | données, décision |
| J2-16, 18 b, 22, 34 | boucles 0,01 / 0,03 ; vie 140 ; expert 0/100 (nuit 3) | voir § 2.11 | squelette contre veines | dette (structures), essai rouge « vraie boucle » | structures |
| Expert au Détour | 29 → 37, appariées (48745999287) | — | ΔA nul de `rendre` avant la fenêtre | adopter R1 | règle de l'expert |
| J2-26 Curiosité (S8S) | meilleure 2 dans 15/20 (48745999287) | ≤ 70 % | S8S récompense la Curiosité 2 | essai EXPL=20 avant L3 ; au directeur | données (La lampe) |
| J2-32 expert (S8S) | 56/100 | 90 % | l'expert ignore F6 | estimation de l'objectif F6 | code (automates) |

## 4. Ordre recommandé des tâches de `j3`

1. **Décisions du directeur sur ce document**, avant tout code : Trésor (§ 2.1), Détour (§ 2.4), Trancher et Morsure
   (§ 2.10), R1 (§ 2.12), J2-26 sous S8S (§ 2.13), refontes de J2-40, J2-41 et J2-21.
2. **Tâche S8S** (première partie), avec l'estimation de l'objectif F6 pour l'expert (§ 2.13). Le test d'abord : un cas
   dessiné où toucher F6 a un ΔA positif.
3. **Tâche R1** : `estimerRelie` et le cas dessiné du `rendre` de la branche de F3 (§ 2.12).
4. **Essais sur une branche d'essais** : Détour (F3 éloigné de 4 puis 8 cellules ; `duree` par fenêtre si décidé),
   EXPL=20 à La lampe, fin datée de Premier contact (6 000 puis 5 400), Morsure si (a). Environ 1,5 heure de tâches en
   tout, d'après les coûts mesurés ici.
5. **Tâches de données** qui suivent les décisions de ces essais (Détour, Premier contact, La lampe).
6. **Refontes des critères** dans le cahier et dans les outils (J2-40 selon J3-80, les deux lignes de J2-41, l'instant
   après l'issue de J2-21 ; la ligne du pont de la brèche si elle est retirée). Chaque test refondu cite son ancienne
   forme.
7. **Lot des structures et du corps** : la cause « squelette contre veines » avec l'essai rouge « vraie boucle »,
   puis le point d'appel du moyeu (J2-18 a, J2-21, J2-16, J2-18 b, J2-22, J2-34).
8. **Lot E** : l'aperçu de la Garde (cas dessiné d'abord), le biais du cran 4, le décile de J2-28 f, le recalibrage des
   allèles (J2-27).
9. **Rejeu de la batterie** sur `j3` : J2-32, J2-33, J2-23 et 24, J2-35 (avec J3-78), J2-40, J2-41, J2-26, J2-36 et la
   vérification de La lampe.

Les points 2 et 3 n'attendent que leurs décisions : ils changent l'automate, pas un lieu. Le point 7 est le plus long et
le moins certain : il ne doit pas bloquer les points 2 à 6.

## 5. Au directeur

- **Plafond.** Le pas 2 du repli Trésor (120 S) contredit la décision 6 du J3, adoptée. Je propose de ne pas l'allumer
  (§ 2.1).
- **La ruée de La lampe** tombe sous 80/100 avec tout pas du Trésor, le pas 1 seul compris (78/100). Toute dépense
  ajoutée doit être rejouée contre elle.
- **Le Détour est à refondre** (§ 2.4). C'est la plus grosse part : J2-24, J2-33 cran et Poussée, J2-41, J2-35 et le
  reste de la régression de l'expert en dépendent.
- **Les automates doivent apprendre « toucher F6 »** sous S8S (§ 2.13). Sans cela, l'expert de La lampe tombe à 56/100.
- **J2-26 Curiosité manque sous S8S** (15 sur 20 pour la Curiosité 2) : c'est la ligne vérifiée 6 de La lampe.
- **J2-40** se recale selon la méthode de J3-80 (§ 2.3).
- **J2-41** : la ligne Curiosité 0 est mal posée ; la ligne du pont de la brèche décrit un pont que les données
  d'Azur n'ont pas (§ 2.4).
- **La Morsure** n'est pas utilisée par le novice (96 parties sur 100 identiques avec et sans elle) : données ou
  retrait (§ 2.10).
- **J2-35** est rattaché à J3-78. **J2-16, J2-18 b, J2-22 et J2-34** vont au lot des structures (squelette contre
  veines). **J2-18 a et J2-21** vont aux structures et au corps (point d'appel du moyeu). **J2-25 et J2-28 f** vont aux
  lots 0b et E. **J2-27** reste au lot E (décision 91 c), et c'est le directeur qui retire un allèle.

## 6. Limites

- **J2-27 n'est pas rejoué.** Son niveau (a) date d'avant `rendre`.
- **Les propositions de données du Détour, de Premier contact (fin datée, Morsure, pont d'Azur) et de La lampe (EXPL=20)
  ne sont pas mesurées.** Elles sont écrites avec l'essai qui les jugera.
- **L'estimation de J2-33 Trancher est une troncature** : elle suppose que le novice joue de même avec une fin plus
  proche.
- **Sous T15, deux bras de La lampe sur cinq ont été joués** (complet et ruée). Les lignes (a) et J2-15 du bilan y sont
  « manquées » faute de mesure.
- **La sonde des boucles est petite** (6 graines × 4 instants, conteneur, sous charge) et joue la place de référence,
  pas le protocole de J2-16.
- **J2-23 « nuit 3 » (0,588)** est la valeur de l'agrégateur sur les relevés de la nuit 3 ; les valeurs par lieu sont
  0,462 (Détour), 0,396 (Contact) et 0,694 (La lampe).
- **Les relevés de la nuit 3 sont de l'ancienne Lampe.** Les comparaisons « avant S8S » à La lampe mêlent donc les
  effets de S8S et ceux des jetons. La vague 3 (S8S seul) les sépare pour J2-21, J2-24 et J2-18 a.
- **Le coût** est donné en trois mesures (durée des tâches, heures-vCPU, Σ temps des parties). Le budget est jugé sur
  la plus haute, 9,25.
