# Contre-épreuve de la tâche E1-2 du J3 (E1b, seconde partie du lot E1)

Tâche éprouvée : E1b (décision 87 du § 0.14 du cahier du J3), commits 97afe37 à e9be5b5 sur `j3` (22 commits après
e06bd5c) : restes de C1e (84 a, b, c, d), d'I1b (85 c) et d'E1 (86 h, j), puis la seconde partie du lot (86 k) :
Autotomie, Quorum, Trésor gonflé, Arborescence, J3-40 (3), (4), (5) règle par règle. Agent : l'agent des
contre-épreuves, qui n'a écrit aucun commit d'E1b.

Copies de travail (toutes par `git worktree add --detach`, retirées à la fin par `git worktree remove --force`) :
- /tmp/contre-e1b, à e9be5b5 : copie propre (npm test, verifier, registres, sondes) ;
- /tmp/contre-e1b-mut, à e9be5b5 : les 28 mutations de l'auteur (tools/sondes/mutations-e1.mjs) ;
- /tmp/contre-e1b-hist : l'ordre essai puis code (commits un à un), puis mes mutations à e9be5b5.

Pièces lues : § 0.14 (décisions 84 à 87), § 0.13 à § 0.9, § 2.4 (J3-40) et partie 3 § 2.2 à § 2.4 et § 5.3 du cahier du
J3 ; lot-e1.md § 9 ; taches.md ; dette.md ; criteres.json ; le diff de e06bd5c à e9be5b5 ligne à ligne (code, essais,
outils, documents). Toutes les durées sont prises **sous charge** (4 cœurs partagés, `nice -n 19`, au plus 2 processus
lourds ; `uptime` 4,09 au départ de la suite).

**Verdict : tenu.** La suite, le vérificateur, les registres, les deux runs de CI de e9be5b5, l'ordre essai puis code,
les 28 mutations de l'auteur et les quatre sorties chiffrées de J3-40 (3) se reproduisent. Mes trois mutations (signe,
ordre, oubli d'état) sont prises. Aucune donnée de lieu n'a changé ; aucun essai n'est affaibli. Trois mineurs vont au
directeur (§ 5) : « par pouls » du Trésor gonflé lu à 60 tics quel que soit le Rythme (m1), les chemins « onde
d'expression » des quatre règles sans essai (m2), « un essai du J2 » qui est un essai d'E1b (m3).

## 1. Suite, vérificateur, registres, CI

| Point | Commande | Constat | Verdict |
|---|---|---|---|
| Suite complète | `time nice -n 19 npm test` à e9be5b5 | 1 762 essais, 1 756 passent, 6 échouent, 0 annulé, 0 sauté, 0 todo. Les six sont la dette nommée : n° 383 et 384 (coupe de tronc contournée, vraie boucle), 486 (exploration clairsemée), 488 et 489 (famines du tiers lointain, 5 et 20 graines), 1670 (« trésor : à deux nutriments … base de non-régression prise à 05807ab »). Aucun intermittent R2. 13 min 17 s de mur, 38 min 30 s de processeur (+ 1 min 35 s système) | tenu |
| Sorties de diagnostic de J3-40 (3) | même sortie (lignes 108 à 111) | Autotomie : part rendue en 150 tics 0.7357 sans l'allèle, 0.8736 avec ; référence graine 1, recyclé / pertes 1.877 sauvage, 2.248 Autotomie ; Trésor gonflé : 15.00 S sauvage, 22.05 S avec la greffe ; Arborescence : 5 fermetures sans la greffe, 0 avec. Les chiffres du rapport, à l'identique | tenu |
| Vérificateur | `nice -n 19 npm run verifier` | « 6 actes, un épilogue, 23 lieux, tableau des actes à jour » ; « 196 fichiers, syntaxe correcte » ; code 0 | tenu |
| Registre des tâches | `node tools/verif-j3.mjs --taches` (avant ma ligne) | ok, 0 violation ; attentes P0-2 et E1-2 (« aucune contre-épreuve inscrite ») | tenu |
| Registre des critères | `node tools/verif-j3.mjs --registre --cahier <cahier du J3>` | ok, 114 critères (5 passe, 5 en cours, 104 à faire) ; J3-40 « en cours » | tenu |
| CI de e9be5b5 | `gh api repos/…/actions/runs?branch=j3` ; `…/runs/<id>/jobs` ; `…/jobs/<id>/logs` | runs 48982974291 (push) et 48982977643 (pull_request), tâche « verifier » : chacun 1 762 essais, 1 756 passent, 6 échouent (les mêmes n° 383, 384, 486, 488, 489, 1670), 0 annulé, 0 sauté ; « 196 fichiers, syntaxe correcte ». Tête distante de `j3` : e9be5b5 | tenu |
| Aucun run d'essais | même liste | seuls des runs « Vérification » (déclenchés par la poussée) depuis e06bd5c ; rien sur essais/** ni batteries/** | tenu |

## 2. Essai d'abord, puis code

Chaque commit d'essais rejoué seul dans /tmp/contre-e1b-hist (`git checkout --detach <c>`, puis `nice -n 19 node --test
tests/alleles-acte2.test.mjs`, ou `--test-name-pattern` sur tests/outils-diagnostic.test.mjs) :

| Commit d'essais | Échecs à ce commit | Commit de code | Échecs au commit de code |
|---|---|---|---|
| c76e43d (86 h) | 1 sur 15 (« décision 86 h ») | f701d75 | — (fichier vert aux commits suivants) |
| 70858ca (84 b) | 1 sur 1 (« décision 84 b ») | 1e429a3 | 0 sur 1 |
| 82f9e38 (86 j) | 1 sur 1 (fumée de mutations-e1.mjs) | 5e78018 | 0 sur 1 |
| 79f92af (Autotomie) | 5 sur 20 (n° 16 à 20) | de2272a | 0 sur 20 |
| 3c261db (Quorum) | 3 sur 24 (n° 21, 23, 24 ; le seuil de 30 passe avant) | bad1db8 | 0 sur 24 |
| 78a4127 (Trésor gonflé) | 3 sur 28 (n° 25, 26, 27 ; le déterminisme passe avant) | 6c3bd84 | 0 sur 28 |
| bb5a81d (Arborescence) | 2 sur 31 (anneau, scène avec obstacle ; l'entretien × 0,85 passe avant) | 5195c2d | 0 sur 31 |
| 05eb1b9, 12786ab (essais ajoutés après le code) | — | — | 0 sur 32, 0 sur 33 |

Les nombres d'échecs sont ceux du § 9.1 de lot-e1.md. Les essais de 97afe37 (84 a) et de 86a241c (85 c) ne changent
aucune règle et passent à leur commit, comme annoncé ; ils sont pris sous leurs mutations (§ 3). Les deux essais
écrits après le code (écart 2) et l'essai corrigé dans le commit du code (écart 1) sont déclarés.

## 3. Mutations

**De l'auteur** : `nice -n 19 node tools/sondes/mutations-e1.mjs /tmp/contre-e1b-mut --json` (outil de /tmp/contre-e1b,
copie jetable à e9be5b5) : **28 sur 28 prises**, code 0, 8 min 36 s de mur, 9 min 22 s de processeur. M1 à M5 1 sur 33
chacune, M6 2 sur 33, C1m1 à C1m3 1 sur 30 chacune, H86h 1 sur 33, I1m1 1 sur 10, A1 à A4 1 sur 33 chacune, Q1 2 sur 33,
Q2 et Q3 1 sur 33, T1 à T4 1 sur 33 chacune, R1 à R5 1 sur 33 chacune, R6 2 sur 33 : les comptes et les essais du § 9.5
de lot-e1.md, à l'identique. Le cahier ne nomme pas d'autre mutation au critère J3-40 ; 86 (j) nomme M1 à M6.

**À moi**, une à la fois dans /tmp/contre-e1b-hist à e9be5b5 (script au scratchpad, `muter.mjs` : motif unique remplacé,
essais lancés, fichier rendu ; `git status` propre après), d'abord sur tests/alleles-acte2.test.mjs (33 essais) :

| Mutation | Ce qu'elle change | Échecs | Essai qui la prend |
|---|---|---|---|
| S1 (signe) | coeur.js, `brulerTresorsGonfles` : `monde.brule[k] -= q` au lieu de `+=` | 2 sur 33 | « Trésor gonflé : à chaque pouls … 2 % » ; « (4, 5) Trésor gonflé : matière » |
| O2 (ordre) | corps.js, `leguer` : les poids `rr` et `1 − rr` du recyclage de la branche rendue et du recyclage ordinaire échangés | 2 sur 33 | « Autotomie : sous mMort … 0,95 » ; « Horloge interne : la zone gèle à prevu − 60 » |
| E1 (oubli d'état) | pointes.js, `arboExclue` : les distances de la recherche ne sont plus remises à −1 | 2 sur 33 | « Arborescence : une pointe n'entre pas … » (anneau) ; « Arborescence, scène avec obstacle » |

Sondes de plus, sur 15 fichiers (alleles-acte2, accus-flux, apercu-retracter, apercus-cartes, branchements, coeur-repu,
coeur-tue, coeur, coeurs, commandes-j2, expression, jumelle, poussee, rendre, tresor-acte2 : 144 essais) :

| Mutation | Ce qu'elle change | Échecs |
|---|---|---|
| O1 (ordre) | coeur.js, `etapeCoeurs` : la brûlure du Trésor gonflé avant `composerCorps` et la migration, au lieu d'après les fontes | **0 sur 144** (m1) |
| E2 (oubli d'état) | regles-propres.js, `placeJeu` : pendant une onde (mode 2), le jeu de la cellule n'est plus relu | 1 sur 144 (« décision 45 : veines.js lit μ et Qh de la cellule — une onde couvrante de Tranchante… »), aucun essai des quatre règles |
| E3 (oubli d'état) | rendre.js, `fonteRendre` : pendant une onde, le recyclage de chaque cellule n'est plus relu | **0 sur 144** (m2) |

## 4. Le diff, ligne à ligne

- **Données d'un lieu** : `git diff e06bd5c e9be5b5` ne touche aucun fichier de lieu ni aucune donnée d'allèle ou de
  greffe (alleles.js et greffes.js inchangés ; seul .json changé : docs/v2/j3/criteres.json, la ligne J3-40). Les valeurs
  0,95, × 2, × 1,5, 60 S, × 0,85 sont celles du tableau du § 2.2 et de GREFFES, posées au lot E1.
- **Essais** : `git log --numstat e06bd5c..e9be5b5 -- tests` : lignes ôtées seulement dans de2272a (1, l'assertion
  « pertes du délié doublées », remplacée par une assertion exacte, l'ancienne forme citée) et 12786ab (3, la signature
  de l'aide `anneau` qui gagne `sansK`, ses autres appels inchangés). Aucun essai sauté, renommé ni retiré.
- **Règle neuve sans décision** : aucune silencieuse. Les Choix (lecture par `placeJeu` ; 180 tics, droit et 30 cellules
  du Quorum ; brûlure à la fonte de tout provisoire porteur du drapeau ; plafond × 1,5 des provisoires ; « par pouls »
  aux tics ≡ 59 ; distance par pas ouverts, cellules de corps 0, revue à la naissance) sont au § 9.4 et au § 9.7 de
  lot-e1.md, au directeur. Le m1 ci-dessous complète la pièce du point 4.
- **Écran** : aucun fichier de src/interface ni de src/jeu ne change (`git diff --stat e06bd5c e9be5b5 -- src/interface
  src/jeu` vide) ; les règles lisent l'état logique (jeu de la cellule, trésor, champ corps).
- **Relevés** : chaque chiffre cité par le rapport sur J3-40 vient d'une sortie d'essai, rejouée ici (§ 1).
- **Arborescence, revers « aucune Boucle ne se ferme »** (point 5 du § 9.7) : ma sonde au scratchpad
  (`sonde-boucles.mjs`) joue la scène de l'essai (sceneObstacle, graine 7, joueur prototype, 600 s) et lit le détecteur
  des structures (`lireStructures`, type Boucle, tous les 10 tics) : sauvage, 1 Boucle distincte vue en 600 s (aucune
  visible à 600 s) ; Arborescence, 0. Le détecteur va dans le sens de la mesure de l'auteur (5 fermetures contre 0), sur
  un effectif faible ; le jugement des Boucles reste à J3-50, comme il le propose.

## 5. Défauts

Aucun bloquant, aucun majeur.

**m1 (mineur, au directeur) — Trésor gonflé : « par pouls » lu à 60 tics, quel que soit le Rythme.** coeur.js l. 896 :
`if (monde.tic % 60 === 59) brulerTresorsGonfles(monde);`. Le pouls d'un organisme est `P.periodePouls` (30 tics sous
Tachycarde, 120 sous Bradycarde : alleles.js l. 61-62 et 147 ; migrerCoeurs le lit ainsi, coeur.js l. 858), et le
Trésor gonflé n'est exclu avec rien (§ 2.4). Sonde au scratchpad (`sonde-pouls.mjs`, disqueNourri de 60 cellules, greffe
2, 1 200 tics) : sauvage 20 pouls, 20 brûlures de 2 % ; Tachycarde 40 pouls, 20 brûlures (1 % par pouls) ; Bradycarde
10 pouls, 20 brûlures (4 % par pouls). Le point 4 du § 9.7 soumet bien « tics ≡ 59 (mod 60) » au directeur, mais sans
dire cet écart. La place de la brûlure dans l'étape des cœurs n'est pas tenue par un essai non plus (O1 : 0 sur 144),
et le cahier ne la fixe pas (partie 3 § 5.3). Proposition : trancher entre (a) 60 tics fixes, comme codé, ou (b) le pouls
de l'organisme (`tic % per === per − 1`, comme `faimTic`) ; dire où la brûlure se place par rapport aux fontes ; un essai
sous Tachycarde suit la décision.

**m2 (mineur) — chemins « onde d'expression » des quatre règles sans essai.** Chaque règle lit le jeu de chaque
cellule pendant une onde (mode 2 de `modeJeu` : fonteRendre, apercuRendre, leguer, tissu.js, pointes.js, croissance.js,
plafondCoeur, pousser, brulerTresorsGonfles) ; aucun essai d'E1b ne fait passer une onde. E3 (fonteRendre ne relit plus
le recyclage de la cellule) survit aux 144 essais des 15 fichiers ; E2 n'est prise que par un essai de veines.js
(décision 45 du J2). Proposition : un essai par lot à venir (E2, qui porte l'expression) ou un reste de la tâche : une
onde d'Autotomie qui traverse une branche rendue, les cellules couvertes à 0,95, les autres à 0,8.

**m3 (mineur, documentation) — « un essai du J2 refondu ».** lot-e1.md § 9.1 (ligne de2272a), § 9.4 écart 1 et le
rapport de l'auteur disent qu'un essai du J2 est refondu. L'assertion « pertes du délié doublées » vient de 79f92af, le
commit d'essais d'E1b : `git grep -n 'doublées' e06bd5c -- tests` ne trouve rien, `git grep … 79f92af` la trouve
(tests/alleles-acte2.test.mjs l. 656). La refonte elle-même est juste (la résorption n'est pas doublée, l'ancienne forme
est citée, l'assertion neuve est exacte) ; seul le mot « du J2 » est à corriger.

## 6. Critères portés

| Critère | Constat | Verdict |
|---|---|---|
| J3-40 (3), (4), (5), Autotomie | 5 essais, 5 échecs à 79f92af, verts à de2272a ; A1 à A4 prises ; O2 prise | tenu |
| J3-40 (3), (4), (5), Quorum | 4 essais, 3 échecs à 3c261db, verts à bad1db8 ; Q1 à Q3 prises | tenu |
| J3-40 (3), (4), (5), Trésor gonflé | 4 essais, 3 échecs à 78a4127, verts à 6c3bd84 ; T1 à T4 prises ; S1 prise ; m1 | tenu |
| J3-40 (3), (4), (5), Arborescence | 5 essais, 2 échecs à bb5a81d, verts à 5195c2d, deux ajoutés après ; R1 à R6 prises ; E1 prise | tenu |
| J3-40 entier | « en cours », 5 règles propres sur 8 (86 k) ; criteres.json et registre ok | tenu (en cours) |
| Restes 84 a à d, 85 c, 86 h, 86 j | essais et outils vus échouer puis passer (§ 2) ; C1m1 à C1m3, I1m1, H86h, M1 à M6 prises ; errata du § 14.2 de lot-c1.md ; dette.md R2 au lot Z1 ; taches.md C1-8 | tenu |
| npm test : seuls les six de la dette | § 1, ici et en CI | tenu |
| J3-111 | ligne E1-2 ; ma ligne de contre-épreuve ajoutée ; `verif-j3 --taches` rejoué après | tenu |

Coût de cette contre-épreuve : ≈ 1,2 heure-cœur au conteneur (estimation : une suite complète, 40 min de processeur ;
les 28 mutations, 9 min ; mes mutations et les commits rejoués, environ 15 min ; deux sondes), 0 run de CI lancé.
