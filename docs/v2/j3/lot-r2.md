# Lot R2 du J3 : Carmin, trésor sans plafond et pouls de 3 s (§ 7.1, rang 13)

Cahier du J3, partie 2 § 9 : « R2 | Carmin | J3-20 ». Le lot suit R1 (fait, contre-épreuve tenue à la seconde passe,
contre-r1-b.md) ; ordre de la décision 99 : E4b → R1 → **R2** → R3, R4, I3. Critère J3-20 (`tests/carmin.test.mjs`).
Modèle : partie 2 § 2.2 (Carmin) et § 5.1 (`coeur.js` et `rivales/carmin.js` au lot R2). Mutation nommée par la partie 2
§ 6.1 : « R2 : plafond fini pour Carmin ». Mutations et sondes dans `tools/sondes/` avec leurs fumées (décisions 78 f et
86 j). Aucune notion de commande neuve (décision 90 e : rien à ajouter à `NOTION_DE_COMMANDE` ni à A1 (8)). Aucun run de
CI, aucune poussée vers `essais/**` ni `batteries/**`. Tout au conteneur, **sous charge** (4 cœurs partagés), `nice -n 19`,
au plus deux processus lourds à la fois.

## 1. Fait

### 1.1 Commits (dans l'ordre, sur `j3`, après 9b25f4b, la seconde contre-épreuve de R1)

| Commit | Genre | Contenu |
|---|---|---|
| 7ae0785 | essais seuls | `tests/carmin.test.mjs` (4 essais : J3-20 points 1, 2, 3 et `marquerRivale` / option `carmin`) ; deux fumées dans `tests/outils-diagnostic.test.mjs` (`mutations-r2.mjs`, `carmin-r2.mjs`). Vus en échec (§ 1.5) |
| b01ca8d | code | `src/logique/rivales/carmin.js` (neuf) ; `coeur.js` (`plafondCoeur`) ; `lieux/charger.js` (`marquerRivale`) ; `scenes.js` (option `carmin` de duelMiroir) ; `src/jeu/partie.js` (`source.carmin`) |
| bf8a723 | outils | `tools/sondes/mutations-r2.mjs` (Q1 à Q7) et `tools/sondes/carmin-r2.mjs` (sonde de jeu, 10 graines) ; leurs fumées passent |
| 68e1e28 | essai seul | fumée de `tools/sondes/trois-souches-carmin.mjs`, vue en échec (le script absent, 1 sur 1) |
| c4f9ed7 | outil | `tools/sondes/trois-souches-carmin.mjs` (§ 4) ; sa fumée passe |
| (le commit de ce rapport) | document | ce rapport, `docs/v2/modele.md` (§ 3.23, et la ligne de la scène contact), registres (taches, criteres.json et criteres.md, budget) |

### 1.2 Carmin (`src/logique/rivales/carmin.js`)

- `SOUCHE_CARMIN` = 3 (lu dans `DONNEES_RIVALES.carmin.souche`).
- `estCarmin(org)` : `etatJ2.rivale === true` et `etatJ2.souche === 3` (lecture du lot, § 6 point 1).
- `marquerRivale(org, souche)` : pose `etatJ2.souche` et `etatJ2.rivale`, et ce que la souche règle dans `org.P` : pour
  Carmin, `periodePouls` = 30 (`DONNEES_RIVALES.carmin.periode`) et `refractaire` = 15 (la moitié de la période, comme
  `appliquerJeu` d'alleles.js pour tout battement). À appeler avant `placerCoeur`. Le chargeur des lieux pose désormais toute
  rivale par elle (forme d'avant : `org.etatJ2.souche = r.souche; org.etatJ2.rivale = true;`) ; pour Azur (souche 2) elle ne
  change rien.
- L'instantané porte `P` et `etatJ2` : un monde restauré dans un monde d'accueil sans Carmin garde le pouls 30, le
  réfractaire 15 et le drapeau, et rejoue la même empreinte 300 tics plus loin (sonde du scratchpad, rejouable :
  `instantane`, `JSON`, `restaurer`, `avancer`).

### 1.3 Trésor sans plafond (`coeur.js`, `plafondCoeur`)

`plafondCoeur(monde, org, k, c)` rend `Infinity` pour tout cœur de Carmin qui n'est pas un relais (`H.provisoire !== 1`), à
tous les actes, après le test `k > 2` (un nutriment au-delà de M garde 0). Un relais de Carmin (cœur provisoire) garde
`PLAFOND_PROVISOIRE`. Conséquences, vérifiées par lecture des appelants (`grep -rn plafondCoeur src/logique`) : `0,9 ×
Infinity` et `t ≥ Infinity` sont faux, donc le cœur de Carmin n'est jamais repu (`evaluerRepu`, `transport.js` l. 512,
`apercus.js`) et rien ne passe à son Lobe gras (`crediterDans` : `place` = Infinity). Le champ 11 de la trame (cœurs) ne
porte que les cœurs du joueur.

### 1.4 Pouls de 3 s

`pouls.js` lit déjà `P.periodePouls` par organisme (mode 0 : aucune rivale n'exprime de génome ; `exprimerGenome` n'est
appelé que pour le joueur). Le champ 23 de la trame (souches) écrit `per` = 30 pour Carmin.

### 1.5 Essais vus en échec (7ae0785, sur le code d'avant)

- `node --test tests/carmin.test.mjs` : « Cannot find module … src/logique/rivales/carmin.js » (1 sur 1).
- Avec un bouchon d'export posé le temps de l'essai (`SOUCHE_CARMIN`, `estCarmin`, `marquerRivale` sans le pouls ; ni
  plafond ni option de scène) : **4 sur 4 échouent** (point 1 « duelMiroir, option carmin : l'organisme 2 est Carmin » ;
  point 2 ; point 3 ; « Missing expected exception (RangeError) » pour l'option refusée hors de la souche 3). Bouchon ôté.
- Les deux fumées : 2 sur 2 échouent (scripts absents) ; celle de `trois-souches-carmin.mjs` (68e1e28) : 1 sur 1.

## 2. J3-20 : ce que l'essai éprouve (`tests/carmin.test.mjs`)

| Point | Essai | Résultat (b01ca8d) |
|---|---|---|
| 1 | duelMiroir, option `carmin` : `plafondCoeur(monde, carmin, k, 0)` = Infinity pour k = 0 et 1 aux actes 1, 2 et 3 ; un relais (cœur provisoire posé sur une cellule de Carmin) rend `PLAFOND_PROVISOIRE[k]` ; le joueur `PLAFONDS[acte][k]` ; témoin : la souche 3 de duelMiroir sans l'option rend `PLAFONDS[acte][0]` ; la rivale de la souche 3 d'un lieu de l'acte II fabriqué (forme de `lieuActe2`, tests/lieux-acte2.test.mjs) est Carmin dès le chargement, plafond Infinity, et le joueur du lieu garde 120 S | passe |
| 2 | duelMiroir, option `carmin`, acte II ; 600 S ajoutés au stock mobile des 40 cellules de Carmin à parts égales avant le premier tic ; 1 200 tics : trésor S de Carmin > 200 S ; rien de dépensé ; trésor = cumul du cœur − dépenses à 1e-9 (tout le prélevé au trésor) ; écart relatif de matière ≤ 1e-12 à chaque tic ; témoin sans l'option : le trésor atteint 120 S et s'y tient | passe : **356,83 S** au plus (tic 653) ; témoin 120 S (dès le tic 18) |
| 3 | Les tics où le rang du cœur 0 de Carmin avance sur 600 tics : **0, 30, …, 570** (20 battements) ; `periodePouls` 30, `refractaire` 15 ; témoin : le joueur bat 10 fois (60 tics) ; la rivale de la souche 3 d'un lieu : 20 battements à 30 tics d'écart ; la souche 3 du J2 garde 60 | passe |
| — | `marquerRivale(b, 2)` : souche et drapeau, pouls 60 et réfractaire 30 inchangés, pas Carmin ; option `carmin` refusée (RangeError) avec `souche2: 1` ou une valeur non booléenne | passe |
| 4 | trocRendu avec Carmin, y ≤ 0, refus « Troc refusé » | **non écrit** (§ 3) |
| 5 | aucun `trocPropose` de Carmin sur 6 000 tics | **non écrit** (§ 3) |

J3-20 est inscrit « en cours » (criteres.json) : points 1 à 3 tenus, 4 et 5 au lot R6.

## 3. Non fait

- **J3-20 points 4 et 5.** `trocRendu`, la commande `traiter {acte: 'troc'}`, la raison 22 et `proposerTroc` sont du lot
  R6 (partie 2 § 5.1 : `troc.js` aux lots R6 et R7 ; § 6.1 : « R6 | Troc, accepter | J3-27, J3-28 »). Les écrire ici
  ferait R6 en avance, et `valeurNutriment` demande une satisfaction_k **par organisme** que le cahier ne définit pas (il ne
  définit que la satisfaction d'une cellule, partie 1 § 2.2 ; § 6 point 4). Ce que Carmin y apporte est livré : avec un
  plafond infini, v_k ne vaut jamais 0 (trésor ≥ 0,8 × ∞ est faux) et la part au-dessus de 50 % d'un plafond infini est
  nulle, donc y = 0. Proposition au § 6.
- **La feuille de Carmin qui grise le Troc** (partie 2 § 2.2) : interface, avec le Troc (R6) et I3.
- **Retenue des rivales** (partie 2 § 2.5, décision 16 ; R1 l'a proposée à R2 ou R3) : non faite. Le chargeur pose déjà le
  cran de départ de chaque rivale par ses données (`rivales[].retenue`, Piller sinon), ce qui donne « Carmin pille » dès
  qu'un lieu la pose sans `retenue` ; la règle dynamique (Azur pille sous satisfaction P 0,5, une fois par pouls hors du
  créneau d'action) n'est pas écrite. Le cahier se contredit sur Carmin (l. 254 de la copie du cahier : « la partie 4 met
  Carmin à Récolter au lieu Carmin » ; § 2.5 : « Carmin pille ») : au directeur (§ 6 point 6).
- **Raid** (`candidatRaid`, `avancerRaid`, `pontSauve`) : lot R9.
- **Pouls du Lichen** (120 tics, § 2.1) : posé dans les données par R1, lu par personne ; `marquerRivale` ne règle que
  Carmin. Au lot R3 (§ 6 point 7).
- **J3-23 (b)** : non remesuré (le coût d'une décision ne dépend pas de la période du pouls ; `tools/perf.mjs --rivales`
  pose Carmin par `etatJ2`, inchangé).

## 4. Écarts

1. **« Carmin » = la souche 3 *rivale*.** Le cahier dit « un organisme de souche 3 » (§ 2.2) ; le code lit « souche 3 et
   drapeau de rivale ». Raison, mesurée : avec la lecture littérale (toute souche 3, sans drapeau : la mutation Q5,
   `estCarmin` sans `etatJ2.rivale`), les 15 fichiers d'essais touchés par la souche 3 rejoués (`node --test
   --test-concurrency=2` sur contact, tissus-passifs, expert, lieux-acte2, trame-acte2-i2, rivale, fantome, alloc-rares,
   accus-flux, apercus, chauffe-corps, formes-etat, frontiere, objectifs, ordre) donnent **1 échec sur 249** : « J2-01 :
   Morsure par la commande mordre sur l'organisme 2, de souche 2 ou 3 » (la souche 3 y est « une souche étrangère sans
   règle propre », décision 52 du J2). Dans le jeu, toute souche 3 est une rivale posée par le chargeur : les deux
   lectures ne diffèrent que dans les scènes du J2. La mutation Q5 est prise par l'essai (témoins des points 1 et 2). Au
   directeur (§ 6 point 1).
   - *Relevé corrigé au lot R3 (décision 102 i ; contre-r2.md, m2).* Ce point disait « **3 échecs sur 249** », avec
     « J2-01 a : depuis un état miroir d'un tic ≡ 0 où les corps se touchent, un tic de contact rend un état miroir à
     1e-9 » et l'essai des 6 000 tics de J3-23 (a) en plus. Ce relevé venait d'une écriture non commise qui changeait aussi
     le pouls : Q5 **et** pouls de 30 tics, réfractaire 15, pour toute souche 3, lus dans `pouls.js` (`car = souche 3 ;
     période = car ? 30 : P.periodePouls ; réfractaire = car ? 15 : P.refractaire`). Rejouée au lot R3 sur une copie
     jetable de 6638172 (`git worktree add --detach`, les deux changements posés, les 15 fichiers par la même commande sous
     `nice -n 19`), elle donne `# tests 249`, `# fail 3` : ces trois essais (not ok 32, 52 et 212). Q5 seule donne 1 sur
     249 (contre-r2.md, m2, mesure du contradicteur).

2. **La scène à trois souches de J3-23 (a) garde une Carmin au pouls de 60.** `tests/aides/trois-souches.mjs` (lot R1) pose
   Carmin par `etatJ2` sans `marquerRivale` ; depuis R2 elle y a le trésor sans plafond (même empreinte qu'avant :
   décisions 2399323008, monde 426525199, `node tests/aides/trois-souches.mjs 6000 1`), mais bat à 60 tics. Avec la vraie
   Carmin, l'assertion « au moins une Morsure sur une autre rivale et trois souches vivantes » ne tient plus (contre-r1-b.md,
   n1, l'avait prévu) : `tools/sondes/trois-souches-carmin.mjs` (§ 5.3) la trouve tenue dans **0 partie sur 46** (la
   position de l'essai, graines 1 à 4 ; 11 autres positions à la graine 1 ; 10 positions aux graines 1 à 3) ; aucune n'a de
   Morsure d'une rivale sur l'autre, et Carmin meurt dans 18 (sort d'Azur). Je n'ai ni refondu ni affaibli l'essai, ni
   changé l'aide : au directeur (§ 6 point 5).
3. **« Nourri à 600 S » et « sans prélèvement »** (point 2) : lus comme 600 S ajoutés au stock mobile de la goutte de
   Carmin avant le premier tic, et « tout ce que le cœur prélève reste au trésor, rien n'est dépensé ». Une goutte posée
   sur un gisement de 600 S ne suffit pas : sur duelMiroir à l'acte II, le trésor de Carmin plafonne vers 21 S en 4 000 tics
   (son corps grandit et le cœur ne prend que le surplus au-dessus de φC) ; avec la goutte nourrie de duelMiroir (2 990 S),
   21,2 S en 3 000 tics (sondes du scratchpad). Au directeur (§ 6 point 3).
4. **« Le cœur principal »** : tout cœur de Carmin qui n'est pas un relais (cœur provisoire). Un second cœur non provisoire
   de Carmin (aucun lieu du J3 n'en pose) serait lui aussi sans plafond. Au directeur (§ 6 point 2).

## 5. Mesures (conteneur, 4 cœurs partagés, `nice -n 19`, sous charge)

### 5.1 Mutations (`tools/sondes/mutations-r2.mjs`, une à la fois, copie jetable de bf8a723)

Commande : `git worktree add --detach /home/user/r2-mut bf8a723`, puis, du dépôt, `nice -n 19 node
tools/sondes/mutations-r2.mjs /home/user/r2-mut --json` (code 0) ; `git status --short` de la copie vide après ; copie
retirée.

| Id | Mutation | Échecs (tests/carmin.test.mjs) | Prise |
|---|---|---|---|
| Q1 | plafond fini pour Carmin (**nommée par la partie 2 § 6.1**) | 2 sur 4 (points 1 et 2) | oui |
| Q2 | un relais de Carmin sans plafond non plus | 1 sur 4 (point 1) | oui |
| Q3 | Carmin bat toutes les 60 tics | 1 sur 4 (point 3) | oui |
| Q4 | réfractaire de Carmin non posé | 1 sur 4 (point 3) | oui |
| Q5 | toute souche 3 est Carmin, rivale ou non | 2 sur 4 (points 1 et 2, témoins) | oui |
| Q6 | le chargeur pose la rivale sans `marquerRivale` | 1 sur 4 (point 3, lieu) | oui |
| Q7 | l'option `carmin` de duelMiroir sans effet | 3 sur 4 | oui |

**7 sur 7 prises.**

### 5.2 Carmin en partie : `tools/sondes/carmin-r2.mjs` (10 graines, 6 000 tics)

Scène : duelMiroir nourrie à l'acte II (K = 1), l'organisme 1 mené par le joueur scripté à intentions
(`creerJoueurIntentions`), l'organisme 2 rivale de la souche 3 aux poids de Carmin. Deux bras, graine à graine : **après
R2** (`nice -n 19 node tools/sondes/carmin-r2.mjs --graines 1-10 --json`, à bf8a723, 44,9 s réel) et **avant R2** (le même
outil, `--depot /home/user/r2-avant`, copie jetable de 9b25f4b où la rivale n'a que le drapeau : pouls 60, plafond de
l'acte ; 44,1 s réel). Charge sur une minute au départ : 0,17 puis 0,77. Part du duel : la règle de l'arène du J2
(`vainqueurDuel`, la plus grande biomasse vivante gagne).

| Graine | Avant R2 : cellules (joueur, rivale) | trésor max | Après R2 : cellules (joueur, Carmin) | trésor max | Morsures de Carmin sur le joueur |
|---|---|---|---|---|---|
| 1 | 631, 101 | 22,2 | 613, 58 | 20,0 | 0 |
| 2 | 647, 61 | 20,1 | 598, 126 | 25,8 | 0 |
| 3 | 673, 59 | 23,1 | 588, 89 | 21,4 | 0 |
| 4 | 634, 127 | 19,0 | 514, 62 | 22,7 | 0 |
| 5 | 651, 120 | 12,4 | 583, 78 | 14,7 | 0 |
| 6 | 615, 83 | 18,2 | 591, 161 | 19,1 | 5 |
| 7 | 471, 125 | 21,2 | 513, 116 | **131,1** | 0 |
| 8 | 539, 74 | 22,1 | 554, 187 | 26,1 | 8 |
| 9 | 502, 191 | 39,3 | 425, 189 | 22,0 | 0 |
| 10 | 531, 108 | **120,0** (plafond) | 427, 169 | 82,0 | 0 |
| **Bilan** | 589,4 ; 104,9 | 31,8 (max 120) | 540,6 ; 123,5 | 38,5 (max 131,1) | 1,3 (avant : 0,1) |

- Le joueur scripté gagne les **10 graines sur 10** dans les deux bras (part du joueur 1,0 ; Carmin jamais éteinte).
- Après R2, Carmin finit plus grande (123,5 cellules contre 104,9 en moyenne) et le joueur plus petit (540,6 contre 589,4) ;
  ses actions sont des Appels d'étendue (125,1 par partie contre 121,2) et 13 Morsures sur le joueur en 10 parties (1
  avant). Le trésor ne dépasse 120 S que dans une graine (7 : 131,1 S) ; à la graine 10, la rivale d'avant touchait son
  plafond de 120 S.
- Lecture : sur cette scène, Carmin seule ne menace pas le joueur scripté ; le trésor sans plafond ne pèse qu'avec le raid
  (R9, Poussée de min(120 ; trésor S)) et le lieu (L3). Ce n'est pas un critère : aucun seuil de jeu n'est écrit pour R2.

### 5.3 La scène à trois souches avec la vraie Carmin : `tools/sondes/trois-souches-carmin.mjs`

Commandes (6 000 tics) : `nice -n 19 node tools/sondes/trois-souches-carmin.mjs --graines 1-2 --json` et `--graines 3-4`
(position de l'essai, (87, 68)) ; `--positions "86,66;84,66;88,70;87,64;89,68;86,68;88,68;87,67;87,69;85,68;88,66;90,70"`
(graine 1) ; `--positions "92,70;95,68;96,64;84,60;82,64;86,72;91,71;94,72;80,68;83,70" --graines 1-3`. Deux processus à
la fois.

| Jeu | Parties | Assertion de l'essai tenue | Avec une Morsure sur une rivale | Carmin morte |
|---|---|---|---|---|
| (87, 68), graines 1 à 4 | 4 | 0 | 0 | 2 (graines 3 et 4 : sort d'Azur) |
| 12 positions, graine 1 | 12 | 0 | 0 | 6 |
| 10 positions, graines 1 à 3 | 30 | 0 | 0 | 10 |

À (87, 68), graine 1 : 1 200 décisions, cellules 696, 37, 118 (avec Carmin au pouls de 60, la même graine donne 733, 39,
112 et 2 Morsures sur une autre rivale, lot-r1.md § 8.1).

## 6. Au directeur

1. **Carmin = la souche 3 rivale** (écart 1). *Proposition* : adopter (`estCarmin` : souche 3 et `etatJ2.rivale`) ; la
   souche 3 des scènes du J2 reste « sans règle propre » (décision 52 du J2). Sinon, la lecture littérale fait échouer
   J2-01 a et J2-01 (Morsure) ; il faudrait alors une décision qui donne aux scènes du J2 une autre souche étrangère.
2. **Le cœur principal** (écart 4) : *proposition* : tout cœur de Carmin hors relais (cœur provisoire).
3. **« Nourri à 600 S » et « sans prélèvement »** (écart 3) : *proposition* : la lecture du point 2 telle qu'écrite dans
   l'essai (600 S au stock mobile, tout le prélevé au trésor) ; errata au critère si le directeur l'accepte.
4. **J3-20 points 4 et 5 au lot R6** (§ 3) : *proposition* : R6 écrit `trocRendu` et la commande, puis ajoute à
   `tests/carmin.test.mjs` le point 4 (y ≤ 0 pour k1, k2 ∈ {0, 1} et x ∈ {20, 40, 80}, refus « Troc refusé », raison 22)
   et le point 5 (aucun `trocPropose` sur 6 000 tics de duelMiroir avec Carmin) ; J3-20 passe alors « passe ». Une
   question pour R6 : la satisfaction_k **d'un organisme** dont `valeurNutriment` a besoin n'est pas définie (moyenne des
   cellules ? celle de la cellule du cœur ?).
5. **Scène de J3-23 (a)** (écart 2) : l'essai des 6 000 tics tient parce que la Carmin de l'aide bat à 60 tics. *Choix
   à trancher* : (a) garder l'aide telle quelle jusqu'à L7 (L'étau) et le dire dans son en-tête ; (b) la poser par
   `marquerRivale` et refondre l'assertion (forme d'avant citée) sur une propriété qui tienne avec la vraie Carmin — les
   candidats de Morsure sur une autre rivale y sont présents (142 à la graine 1, 28 à la graine 2, relevé de l'aide) mais
   aucune Morsure ne part en 46 parties ; (c) une scène dessinée à R5 (« rivale contre rivale »). *Proposition* : (c), avec
   (a) d'ici là.
6. **Retenue des rivales** (§ 3 ; décision 16 ; partie 2 § 2.5 contre la ligne « la partie 4 met Carmin à Récolter au lieu
   Carmin ») : *proposition* : le cran de départ reste celui des données du lieu (chargeur), et la règle dynamique d'Azur
   va au lot R5 avec le Front commun.
7. **Pouls du Lichen** (§ 3) : *proposition* : R3 l'ajoute à `marquerRivale` (`DONNEES_RIVALES.lichen.periode`, 120), essai
   d'abord, comme pour Carmin.
8. **Mesure 90 b** (myopie de la Retenue à Carmin) : non faite ici, elle se prend à L3 (J3-07, J3-58), où le lieu existe.

## 7. Suite complète, vérificateur, registres

Passage fait sur 8967307 (le code et les essais du lot, plus ce rapport et les registres ; ce § 7 seul vient après).

- `nice -n 19 npm test` : 1 990 essais, 1 984 passent, 6 échouent, aucun sauté ; 876 s de mur, sous charge (`# duration_ms 876147`).
  Les six échecs sont exactement les six essais de la dette nommée :
  - `not ok 425` émergence : une coupe de tronc est contournée s'il existe une boucle (…) ;
  - `not ok 426` émergence : la coupe d'une vraie boucle est contournée, celle d'un pont ne l'est pas (…) ;
  - `not ok 539` émergence : l'exploration sans cible reste clairsemée (…) ;
  - `not ok 541` et `not ok 542` émergence : famine, à +180 s, le tiers lointain survit au plus comme le proche (graines 1 à 5, puis 1 à 20) ;
  - `not ok 1883` trésor : à deux nutriments, le cœur prélève chacun pour lui-même ; (…) base de non-régression prise à 05807ab (graines 1 à 3).

  Aucun essai d'allocation n'a raté dans ce passage, et aucun essai du lot R2 non plus.
- Les six, rejoués seuls (sous `nice -n 19`, sous charge), échouent de même :
  - `node --test tests/coupe.test.mjs` donne 0 passe et 2 échecs (les deux coupes, 24 s, en même temps que le suivant) ;
  - `node --test --test-name-pattern="prélève chacun pour lui-même" tests/tresor.test.mjs` donne 1 échec ;
  - `node --test --test-name-pattern="exploration sans cible reste clairsemée|le tiers lointain survit" tests/emergence.test.mjs` donne 3 échecs sur 3 (45 s).
- `nice -n 19 npm run verifier` sort avec le code 0 : « documents : 6 actes, un épilogue, 23 lieux, tableau des actes à jour », « recalages : 0 lieu livré, 0 clé changée, toutes inscrites », « vérification : 218 fichiers, syntaxe correcte ».
- `node tools/verif-j3.mjs --registre --cahier <SPEC du jalon 3>` donne `"ok":true`, aucun manquant, aucun doublon, aucun critère hors cahier, 114 critères (8 passe, 78 à faire, 27 en cours, 1 échoue).
- `node tools/verif-j3.mjs --taches` donne `"ok": true` et aucune violation. Il reste deux attentes : P0-2 (contre-épreuve à désigner, antérieure à ce lot) et R2-1 (« aucune contre-épreuve inscrite », qui attend le directeur).
