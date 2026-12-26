# Lot R9c du J3 : la parade de réponse, la scène tenue corrigée, les restes de R9b (décision 139)

Tâche R9c-1, agent du lot R9c. Cahier du J3, § 0.29 (décision 139, points a à g). Sur `j3`, à partir de `16d5a0d`.
Premier commit du lot : `4a75c6b` (budget, projection écrite avant toute mesure). Aucune poussée vers `essais/**` ni
`batteries/**`, aucun run de CI (budget.md, ligne R9c). Toutes les mesures de temps sont prises **sous charge**
(conteneur, 4 cœurs partagés, `nice -n 19`, au plus deux processus lourds). Aucune commande de notion n'est livrée :
NOTION_DE_COMMANDE et A1 (8) restent tels quels (décision 90 e).

En bref :

- **139 (b)** : la parade de réponse est faite et mesurée. Partant de la scène tenue sans parade, avec le couloir nord
  ouvert (Choix R9c-3), **le second chemin pris à l'annonce sauve le pont sur 7 graines sur 10, sous un raid** (graines
  1, 3, 5, 6, 8, 9, 10). Le seuil de 5 sur 10 est atteint, donc il n'y a pas d'arrêt avant R10. La table est publiée dans
  parade-raid.md.
- **139 (c)** : la scène tenue est corrigée. Le cœur du joueur n'a plus faim avant t_A et ne migre plus (Choix R9c-1).
  La règle « un cœur dans l'anneau reste du côté relié » est écrite, essai d'abord (Choix R9c-2). Les tables sont
  refaites : la base et la tenue littérale sont identiques, et seules deux lignes de la tenue « front » changent.
- **139 (a)** : l'en-tête de J3-34 (b) nomme le Choix R9b-2 adopté. **J3-34 passe** au registre.
- **139 (d)** : la dette J2-12 g est étendue de +0,42 à +0,55 ms et reste datée au J4. J3-23 reste « en cours ».
- **139 (e)** : une sonde explique pourquoi le gisement atteint ne crédite pas le trésor d'Azur. La colonie de 2 P est
  vidée en 19 tics, et ce qu'elle donne va au tissu, pas au trésor. φ du cœur ne passe jamais phiCoeur sur S, et Azur
  n'atteint aucun gisement de S. Rien ne change.
- **139 (f)** : les exceptions sont inscrites, essai d'abord.
- **139 (g)** : 135 (b) est faite : un Troc est proposé à chaque graine, 1 à 10. m2 de contre-a2.md est fait : A2 (10)
  a deux rivales. Les mineurs n1 à n5 de contre-r9b.md sont faits.

## 1. Fait

### 1.1 Commits (dans l'ordre, sur `j3`)

| Commit | Genre | Objet |
|---|---|---|
| 4a75c6b | registre | ligne R9c de budget.md (projection écrite avant toute mesure, décision 76 i) |
| c23d2bd | essai | 139 (f) : 8e19753 et 5faa212 attendus à EXCEPTIONS_TACHES sous « essai refondu après le code », décision « 139 (f) » (tests/verif-j3.test.mjs ; liste des commits de la table refondue, forme d'avant citée), vu en échec (2 sur 2) |
| c076a46 | code | 139 (f) : les deux entrées d'EXCEPTIONS_TACHES (tools/verif-j3.mjs) |
| 752f46b | essai (en-tête) | 139 (a) : l'en-tête de J3-34 (b) nomme le Choix R9b-2 adopté (« sans raid, relié » = sauvé ; 133 b non faite ; J3-35 inchangé) ; n1 et n2 de contre-r9b.md (le commentaire « plus rien à viser » corrigé, forme d'avant citée) |
| e9ebcaa | essais | 139 (c) : la scène tenue corrigée (cœur sans faim avant t_A, hors de l'anneau, seul gisement visé) et la règle du cœur dans l'anneau (cœur en (20, 18), (15, 18), (42, 18)) ; pontAttendu suit la règle (forme d'avant citée) ; vus en échec |
| 52a0e6f | essai corrigé | 139 (c) : la règle du cœur dans l'anneau éprouvée sur sceneRaid tenue et non sur la scène de base, qui perd le tissu de la salle est avant le tic 601 (forme d'avant citée) ; vu en échec |
| 6ea54e9 | essai refondu | 139 (c) : `choixReference` (tests/aides/raid-cout.mjs) suit la règle (forme d'avant citée) ; 134 (1) vu en échec au code d'avant |
| 1fc8ae2 | essai refondu | 139 (c) : la fumée de raid-tenue-r9b admet `uRaid` null avec la parade complète (forme d'avant citée) ; l'en-tête de J3-34 (b) dit pourquoi le candidat existait au code de R9b (n4) |
| 93df272 | code | 139 (c) : `relierCoeursOtes` (carmin.js) ; `sceneRaid({ tenu })` : gisement de S du joueur sur toute la salle ouest (rayon O.r, richesse 6) |
| 79cb6d2 | essais | 139 (b) : la parade de réponse sur sceneRaid tenue au couloir nord ouvert (5 sur 10 au moins, rien sans parade) ; fumée de `parade-raid --reponse` ; vus en échec |
| 2c499e0 | code | 139 (b) : `sceneRaid({ nordOuvert })` ; `jouerReponseRaid`, `PARADES_REPONSE`, `APPELS_SECOND_CHEMIN` (tests/aides/raid.mjs) ; `parade-raid --reponse` (et les refus du joueur par partie) |
| 7bc0615 | registres | parade-raid.md (tables refaites, table de réponse) ; criteres.json et criteres.md (J3-34 passe, J3-23 note 139 d) ; dette.md (J2-12 g étendu) |
| bc590c3 | essai | 139 (e) : fumée de tools/sondes/tresor-azur-r9c.mjs, vue en échec (la sonde absente) |
| 8927ec7 | outil | 139 (e) : tools/sondes/tresor-azur-r9c.mjs |
| 3a7b959 | essais | 135 (b) : J3-38 (a, Troc proposé accepté) et J3-38 (c) sur sceneTrocPropose, graines 1 à 10 ; vus en échec (l'aide absente) |
| ac9666d | aide | 135 (b) : `sceneTrocPropose` (tests/aides/troc.mjs) |
| ad74076 | essai | m2 de contre-a2.md : A2 (10), deux rivales au contact ; passe au code, vu échouer sous T1 et T1b dans une copie jetable |
| db12ad3 | essai | fumée de tools/sondes/mutations-r9c.mjs, vue en échec (le script absent) |
| 82e36f3 | outil | tools/sondes/mutations-r9c.mjs (C1, C2, R1, R2, P1, T1, T1b) |
| d1d44da | docs | n3 de contre-r9b.md : « échoue, compteur absent au code du lot R9 » dans lot-r9b.md (§ 1.1, § 1.2, § 5) et taches.md (formes d'avant citées) |

Après eux : le commit de ce rapport et des registres (taches.md, budget.md).

### 1.2 Vus échouer avant le code (ou sous la mutation qu'ils nomment)

- 139 (f) (c23d2bd) : 2 sur 2 en échec à 16d5a0d : les deux entrées absentes d'EXCEPTIONS_TACHES.
- 139 (c) (e9ebcaa) : « graine 1 : coeurAffame du joueur au tic 179, avant t_A 602 » et « graine 1, cœur en (20, 18) :
  le côté isolé (2,1) ». Corrigé avant le code (52a0e6f) : « graine 1, cœur en (20, 18) : le côté isolé (1,2) ».
- 134 (1), refondu avant le code (6ea54e9) : « graine 1 {"tenu":true} tic 302 », au code d'avant.
- 139 (b) (79cb6d2) : `jouerReponseRaid` absente de tests/aides/raid.mjs ; la fumée sort en code 2 sur `--reponse`
  (« usage : node tools/parade-raid.mjs [...] [--tenue] [--json | --table] »).
- 139 (e) (bc590c3) : « Cannot find module .../tools/sondes/tresor-azur-r9c.mjs ».
- 135 (b) (3a7b959) : les deux essais échouent, `sceneTrocPropose` absente de tests/aides/troc.mjs.
- m2 (ad74076), sous T1 et T1b : « not ok 1 - A2 (10) : deux rivales au contact [...] » (§ 5.5).
- Fumée de mutations-r9c (db12ad3) : « Cannot find module .../tools/sondes/mutations-r9c.mjs ».

### 1.3 Décision 139 (c) : la scène tenue corrigée

- **Choix R9c-1** : sous `tenu`, le gisement de S du joueur couvre toute la salle ouest (rayon O.r = 7, richesse 6). Au
  code de R9b, il avait un rayon de 3, le cœur avait faim au tic 179, migrait jusqu'en (20, 18) et finissait dans
  l'anneau du Pont (n4). Désormais le cœur reste en (12, 18) jusqu'à t_A aux graines 1 à 10, avec ou sans la parade
  complète. Ce sont des données de scène d'essai, pas d'un lieu.
- **Choix R9c-2** (`relierCoeursOtes`, carmin.js) : le Choix du lot R9 ôte le Pont et ses 8 voisines. Quand un cœur s'y
  trouve, il est relié au côté atteint depuis les cellules non ôtées les plus proches de lui. Il reste donc du côté
  relié, et le côté isolé ne compte plus tout le corps. Essai sur la scène tenue : cœur posé en (20, 18), (15, 18) et
  (42, 18), graines 1 à 10.
- Les gisements visés à t_A sont désormais le seul gisement de la salle est, aux 10 graines. Avec la parade complète,
  Carmin n'a plus de candidat raid du tout (graine 1, `uRaid` null ; la fumée refondue en 1fc8ae2 le dit).

### 1.4 Décision 139 (b) : la parade de réponse

- **Choix R9c-3** (`sceneRaid({ tenu: true, nordOuvert: true })`) : le couloir du second chemin (y de 3 à 5, de la salle
  ouest à la salle est) est ouvert, mais il n'appartient pas au joueur. Sans cette option, la scène tenue n'a aucun
  second chemin possible : le couloir nord y est un mur. Un `nordOuvert` non booléen lève une RangeError.
- Lignes de réponse (`PARADES_REPONSE`) :
  - `secondChemin` : trois Appels d'étendue du joueur à t_A + 1, en (12, 4), (29, 4) et (46, 4), c'est-à-dire ses
    3 jetons ;
  - `contrePoussee`, `contreMorsure` et `deux` : comme `jouerParadeRaid` ;
  - `complete` : `secondChemin`, puis `deux`.
  - `cuirasseMorsure` n'a pas de ligne : la Cuirasse n'est pas une commande du joueur.
- Table au § 5.2 et dans parade-raid.md. Aucun refus du joueur sur les 60 parties.

### 1.5 Décision 139 (a) et (d) : registres

- **J3-34** passe à « passe » (criteres.json) : (a) 6 sur 6 ; (b) la scène tenue, 10 sur 10 sauvés « sans raid, relié »
  (R9b-2 adopté), et la parade de réponse, 7 sur 10 sous raid. Lots R9, R9b, R9c ; commande `--reponse --table`.
- **J3-23** reste « en cours » ; sa note cite 139 (d) (+0,5 ms acceptés, dette J2-12 g étendue).
- **dette.md § 4** : une ligne neuve « J2-12 g étendu », de +0,42 à +0,55 ms par décision de Carmin, décision 139 (d),
  échéance au plus tard à l'entrée du J4. La recherche incrémentale du côté isolé est candidate du lot de coût du J4.

### 1.6 Décision 139 (g)

- **135 (b)** : `sceneTrocPropose({ graine })` (tests/aides/troc.mjs) est sceneTroc avec la souche 2. La `provision[1]`
  des cellules d'Azur est mise à 0 avant le premier tic (état déclaré). Azur a alors v(P) = 0 au contact, et la
  proposition vient au tic 3 à chaque graine. Les essais :
  - J3-38 (a, Troc proposé accepté), graines 1 à 10 ;
  - J3-38 (c), instantané pendant la proposition : à un tic ≡ 1, accepter après la restauration, mêmes octets sur
    600 tics ; à un tic ≡ 2 et ≡ 5, mêmes octets sur 60 tics ; 30 cas.
  Les essais à 6 graines sur sceneTroc restent tels quels. Pourquoi sceneTroc ne propose pas aux graines 5, 7, 8 et 10
  (sonde du scratchpad) : le contact, v = (0, 2) et une Humeur ≥ 0 ne s'y rencontrent jamais au même tic. Le contact
  vient tôt, tant qu'Azur a encore v(P) = 1 (jusqu'au tic 400 environ), et à la graine 5 l'Humeur est négative.
- **m2 de contre-a2.md** : A2 (10) (tests/expert-a2.test.mjs) ajoute une seconde rivale, Azur, id 3, de 48 cellules
  en disque autour de (25, 22), au contact. La tranche attendue du code 11 est `[[2,troc,5],[2,tribut,12],[2,pacte,14],
  [3,troc,5],[3,tribut,12],[3,pacte,14]]`.
- **n1 à n5 de contre-r9b.md** :
  - n1 et n2 : 752f46b ;
  - n3 : d1d44da ;
  - n4 : 139 (c) ;
  - n5 : 139 (f).

## 2. État des critères

| Critère | Avant (R9b) | Après R9c |
|---|---|---|
| J3-34 | « echoue », au directeur (lecture de « sauvé ») | **passe** : (b) R9b-2 adopté (10 sur 10 / 10 sur 10 sur la scène tenue corrigée) et parade de réponse 7 sur 10 sous raid |
| J3-23 (b) | Carmin +0,42 à +0,55 ms, cible +0,3 non tenue | inchangé, +0,5 ms acceptés (139 d), dette J2-12 g étendue ; état « en cours » laissé (§ 6 point 4) |
| J3-38, Troc proposé | 6 graines sur 10 (sceneTroc) | 10 sur 10 sur sceneTrocPropose ((a) et (c)) ; les essais à 6 graines restent |
| J3-35 | à R10 | inchangé ; la parade de réponse lui donne une ligne jouable après l'annonce |

## 3. Le trésor d'Azur en colonie pauvre (décision 139 e)

Commande : `nice -n 19 node tools/sondes/tresor-azur-r9c.mjs --pas 300` (graines 2 et 6, 3 000 tics), 5,0 s murales
sous charge. Puis `--pas 5 --tics 30` pour le début. En colonie riche : `--colonie 120,150`, 5,9 s.

- **Le seul gisement atteint est la colonie** : gisement 7, nutriment P, 2 P au départ, atteint au tic 9 aux deux
  graines. Elle devient un lysat au tic 19, puis repousse de 0,00034 P en tout. Azur n'est sur aucun gisement de S
  (« sur S 0 » à toutes les fenêtres).
- **Le puits du cœur ne crédite rien** : crédit 0 sur S et 0 sur P, aux deux graines. Le puits n'est ouvert que 1 tic
  sur S et 9 tics sur P (graine 2), 0 et 0 (graine 6). φ de S au cœur reste à 0,57 au plus, sous phiCoeur (0,6).
- **Les 2 P vont au tissu** (script du scratchpad, `colonie.mjs`) : Azur extrait 0,325, 0,319 et 0,315 P aux tics 0 à 2,
  puis 0,0667 P par tic jusqu'au tic 17, et 0,0412 au tic 18. La Retenue est au cran 1, Récolter, plafond de 2 P par
  pouls, soit 0,0667 par tic. **Les tics 0 à 2 sont au-dessus de ce plafond** : je ne l'ai pas creusé (§ 6 point 5).
- Morts aux tics 2 267 (graine 2) et 2 087 (graine 6), comme au lot R9b.
- **En colonie riche** (120 P au départ, capacité 150), Azur vit. Le crédit de P vaut 48,0 (graine 2) et 47,4
  (graine 6), celui de S vaut 0. La demande est d'environ 14 pour une permise de 4 : Récolter borne. De 1 800 à 3 000
  tics, le puits est compté ouvert, mais le crédit est nul. La sonde ne distingue pas la cause (détresse ou cœur
  retenu).

Ma lecture : en colonie pauvre, il n'y a rien à créditer. La colonie est vidée en 19 tics vers le tissu, et le cœur
n'atteint jamais phiCoeur sur S, faute de S. La règle 130 (b) est gardée (139 e), et rien n'est changé.

## 4. Non fait

- **133 (b)** (règle de la coupe 2) : non faite, comme le dit 139 (a).
- **J3-35** (l'arène) : à R10. La parade de réponse en donne la ligne jouable, mais l'arène n'est pas jouée ici.
- **La recherche incrémentale du côté isolé** : candidate du lot de coût du J4 (139 d).
- **L'extraction d'Azur au-dessus du plafond de Récolter aux tics 0 à 2**, et le crédit nul puits ouvert en colonie
  riche : relevés par la sonde, ni creusés ni changés (139 e : rien ne change sans décision).

## 5. Mesures (conteneur, 4 cœurs partagés, `nice -n 19`, sous charge)

### 5.1 Décision 139 (c) : tables refaites à `93df272`

Charge moyenne vers 8,9 sur 4 cœurs, deux processus à la fois.

| Commande | Murales | Processeur | Résultat |
|---|---|---|---|
| `nice -n 19 node tools/parade-raid.mjs --table` | 1 min 4 s | 48 s | identique à la table de base |
| `nice -n 19 node tools/parade-raid.mjs --litterale --table` | 1 min 4 s | 45 s | identique à la table littérale de base |
| `nice -n 19 node tools/parade-raid.mjs --tenue --litterale --table` | 1 min 37 s | 1 min 10 s | identique à la table littérale tenue de R9b |
| `nice -n 19 node tools/parade-raid.mjs --tenue --table` | 1 min 39 s | 1 min 12 s | seules `contrePoussee` et `deux` changent (+300 T, pertes 10 à 12) ; secondChemin et complete 10 sur 10 « sans raid, relié », aucune 10 sur 10 perdu |

### 5.2 Décision 139 (b) : `nice -n 19 node tools/parade-raid.mjs --reponse --table` (à `2c499e0`)

1 min 25 s murales (processeur 1 min 4 s). Sans `--table`, une ligne par partie : 1 min 32 s, aucune ligne de refus.

| Parade | Sauvé | Graines sauvées | Pertes |
|---|---|---|---|
| aucune | 0 / 10 | — | 7 |
| contrePoussee | 1 / 10 | 4 (S) | 1 à 12 |
| contreMorsure | 0 / 10 | — | 7 |
| deux | 1 / 10 | 4 (S) | 0 à 12 |
| secondChemin | **7 / 10** | 1, 3, 5, 6, 8, 9, 10 | 7 |
| complete | 7 / 10 | 1, 3, 5, 6, 8, 9, 10 | 9 à 10 |

La table complète, graine par graine, est dans parade-raid.md. Avant la formalisation, le script `reponse.mjs` du
scratchpad donnait déjà 7 sur 10 avec les trois Appels (22 s) et 0 sur 10 sans parade (19 s).

### 5.3 Décision 139 (e)

Voir le § 3 : 5,0 s (colonie pauvre) et 5,9 s (colonie riche) murales.

### 5.4 Essais ciblés

Rejoués à `d1d44da`, la suite finie (charge vers 1,0) :

| Commande | Résultat | Murales | Processeur |
|---|---|---|---|
| `nice -n 19 node --test --test-name-pattern "139 \(b\)" tests/parade-raid.test.mjs` | 1 sur 1 | 16,5 s | 18,1 s |
| `nice -n 19 node --test --test-concurrency=2 --test-name-pattern "135 \(b\)" tests/rivales-matiere.test.mjs tests/rivales-instantane.test.mjs` | 2 sur 2 | 16,0 s | 22,1 s |
| `nice -n 19 node --test --test-name-pattern "A2 \((7\|10)\)" tests/expert-a2.test.mjs` | 2 sur 2 | 1,8 s | 2,3 s |
| `nice -n 19 node --test --test-name-pattern "R9c" tests/outils-diagnostic.test.mjs` (fumées `parade-raid --reponse`, `tresor-azur-r9c`, `mutations-r9c`) | 3 sur 3 | 8,1 s | 11,0 s |

Pendant le lot, sous charge plus haute : l'essai 139 (b) en 38,8 s murales, les deux de 135 (b) en 20,1 s ; avant les
registres, verif-j3.test 25 sur 25, et raid, raid-cout, parade-raid et les rivales 32 sur 32.

### 5.5 Mutations : `nice -n 19 node tools/sondes/mutations-r9c.mjs /home/user/r9c-mut`

La copie jetable est un `git worktree add --detach` à 82e36f3. Les mutations passent une à une, en 34,7 s murales
(processeur 41,5 s).

| Id | Mutation | Essai qui la prend | Échecs |
|---|---|---|---|
| C1 | 139 (c) : le cœur ôté sauté (`relierCoeursOtes` non appelée ; la forme d'avant) | raid « 139 (c) » | 1 sur 1 |
| C2 | 139 (c) : la scène tenue sans le gisement de toute la salle ouest (rayon 3) | parade-raid « 139 (c) » | 1 sur 1 |
| R1 | 139 (b) : `nordOuvert` sans effet | parade-raid « 139 (b) » | 1 sur 1 |
| R2 | 139 (b) : la réponse `secondChemin` sans ses trois Appels | parade-raid « 139 (b) » | 1 sur 1 |
| P1 | 135 (b) : sceneTrocPropose sans les réserves de P vidées | rivales-matiere « 135 (b) » | 1 sur 1 |
| T1 | m2 : la tranche du code 11 non triée | expert-a2 « A2 (10) » | 1 sur 1 |
| T1b | m2 : la tranche triée sur l'acte seul | expert-a2 « A2 (10) » | 1 sur 1 |

**7 sur 7 sont prises.** `--verifier` trouve chaque motif une fois (fumée). Une remarque sur T1 : appliquée à la main,
elle était déjà prise par A2 (7), avec 8 essais passés et 1 en échec. m2 demandait un essai à deux rivales, et A2 (10)
le donne. T1b, le tri sur l'acte seul, ne se voit qu'à deux rivales.

### 5.6 Suites

- `nice -n 19 npm test -- --test-concurrency=2` à `d1d44da` (le code de ce lot entier ; ce rapport et la ligne de
  taches.md écrits mais non commis, aucun n'est lu par un essai sauf taches.md, que lit verif-j3.test) : **2 378 essais,
  2 372 passent, 6 échouent**, 20 min 28 s murales (processeur 63 min 25 s, système 2 min 36 s), sous charge (charge
  vers 4,3 à la fin). Les six échecs sont ceux de la dette, et eux seuls :
  - 474, coupe de tronc contournée ;
  - 475, vraie boucle ;
  - 594, exploration clairsemée ;
  - 596 et 597, les deux famines du tiers lointain ;
  - 2210, « trésor : à deux nutriments … base de non-régression prise à 05807ab ».
  Aucun intermittent R2.
- `node tools/verif-j3.mjs --taches` après la ligne R9c-1 : ok, aucune violation ; en attente, la contre-épreuve de
  R9c-1 (et celle de P0-2, d'avant).
- `npm run verifier` à `d1d44da` plus ce rapport : code 0 (227 fichiers, syntaxe correcte), 5,6 s.

## 6. Au directeur

1. **Choix R9c-1, R9c-2 et R9c-3** (§ 1.3, § 1.4), tous trois sur des scènes d'essai, aucun lieu touché :
   - le gisement de S de toute la salle ouest sous `tenu` ;
   - la règle du cœur dans l'anneau, telle qu'écrite (relié depuis les cellules non ôtées les plus proches) ;
   - le couloir nord ouvert et non tenu de la parade de réponse.
   *Proposition* : les confirmer. R9c-2 change carmin.js en partie (côté isolé), mais les tables de base sont
   identiques.
2. **Parade de réponse : 7 sur 10 sous raid** (§ 5.2). Le seuil de 139 (b) est tenu. Les graines 2, 4 et 7 perdent,
   parce que le couloir nord n'est pas relié à temps (première perte à t_A + 240 ou + 300). *Proposition* :
   - ouvrir R10 sans changer la durée de l'annonce ;
   - si l'arène de J3-35 veut une marge, le levier est l'heure des Appels (t_A + 1) contre le calendrier des coupes,
     non 133 (b).
3. **J3-34 mis à « passe »** sur la foi de 139 (a) et de la table de réponse. Si le directeur veut que J3-34 attende
   J3-35, il faut le remettre à « en cours ».
4. **J3-23 laissé « en cours »** : 139 (d) accepte le surcoût, mais la cible de J3-23 (b) n'est pas changée dans le
   cahier. *Proposition* : passer J3-23 à « date » (dette J2-12 g, J4), si le directeur l'entend ainsi.
5. **Azur** (§ 3) : la règle 130 (b) est gardée. Deux faits relevés, que je n'ai pas creusés :
   - (i) l'extraction de la colonie dépasse le plafond de Récolter aux tics 0 à 2 (0,32 P par tic contre 0,0667) : un
     défaut possible de la première passe de la Retenue ;
   - (ii) en colonie riche, de 1 800 à 3 000 tics, le puits du cœur est compté ouvert sans crédit.
   *Proposition* : une sonde à part au lot de coût ou à L3, essai d'abord, sans changer la règle avant décision.
6. **135 (b)** : la scène qui propose à chaque graine vide les réserves de P d'Azur au tic 0. C'est un état déclaré, pas
   un lieu. sceneTroc reste à 6 graines sur 10 (§ 1.6).
7. **m2** : T1 était déjà prise par A2 (7). A2 (10) ajoute T1b, qui ne se voit qu'à deux rivales.

## 7. Écarts

1. **Des essais neufs passent sans code neuf de src/** :
   - 135 (b) n'a pour « code » qu'une aide de test (`sceneTrocPropose`). Ses essais sont vus en échec parce que l'aide
     est absente, et la mutation P1 montre qu'ils mordent ;
   - A2 (10) passe au code dès son commit : m2 demandait un essai, pas un changement. Il est vu échouer sous T1 et T1b,
     dans une copie jetable.
2. **52a0e6f** : son message a été amendé avant toute poussée (libellé seulement ; le contenu n'a pas changé). Rien
   n'avait été poussé.
3. **Trois essais refondus ou corrigés avant leur code** (52a0e6f, 6ea54e9, 1fc8ae2), formes d'avant citées : la règle
   de 139 (c) change ce qu'attendaient pontAttendu, choixReference et la fumée de raid-tenue-r9b.
4. **Tables refaites sous une charge haute** (environ 8,9 sur 4 cœurs) : les temps sont indicatifs.

## 8. Registres

Seuls les six essais de la dette échouent (§ 5.6) ; verifier rend le code 0.


taches.md (ligne R9c-1), budget.md (ligne R9c mesurée), criteres.json et criteres.md (J3-34, J3-23 ; 7bc0615),
dette.md (J2-12 g ; 7bc0615), parade-raid.md (7bc0615), lot-r9b.md (n3 ; d1d44da).
