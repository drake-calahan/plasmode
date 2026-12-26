# Lot L3 du J3, tâche 1 : Carmin, relevé et données (partie 4, § 3.1, § 2.2, § 5, § 8.1)

Cahier du J3, partie 4 § 8.1 : « Chaque lot de lieu (L2 à L7) se découpe en quatre tâches : 1. relevé et données ;
2. Scripté et parade jusqu'à J3-6x ; 3. vérification, gradient et nécessité (J3-70, J3-71 et les lignes propres) ;
4. politique écran et `LU`. » Cette tâche écrit les données du lieu (`src/logique/lieux/carmin.json`), le relevé du lieu
(`tools/verif-carmin.mjs`, avec `--verdict`) et les leviers au registre des recalages (J3-84). Elle ne fait ni le Scripté
et sa parade (tâche 2), ni la vérification (tâche 3), ni la politique écran (tâche 4). Aucune notion de commande neuve :
`retenue` et `vouer` (la Citerne, par sa carte) sont déjà dans `NOTION_DE_COMMANDE` (tools/arene-acte2.mjs, lot E4,
décision 90 e, pour `vouer`) ; l'outil n'en ajoute aucune. Aucun run de CI, aucune poussée vers `essais/**` ni `batteries/**`. Tout au conteneur,
**sous charge** (4 cœurs partagés avec une autre file), `nice -n 19`, au plus deux processus lourds.

## 1. Fait

### 1.1 Commits (dans l'ordre, sur `j3`, après 00d88de, la seconde contre-épreuve d'E4c)

| Commit | Genre | Contenu |
|---|---|---|
| fa9a0a1 | essais seuls, vus en échec | `tests/lieux-acte2.test.mjs` (4 essais de Carmin : J3-60 (1) et (8), (6), (4) et (7), (3)) ; `tests/verif-carmin.test.mjs` (neuf, 10 essais). Vus en échec dans une copie à 00d88de (`git worktree add --detach`) : **5 sur 20** — les 4 essais de Carmin (`carmin.json` absent) et `tests/verif-carmin.test.mjs` entier (« Cannot find module … tools/verif-carmin.mjs ») |
| 15b4cc9 | code et données | `src/logique/lieux/carmin.json` ; ligne `carmin` de `src/logique/lieux/notions.json` ; `stockCompte` (`src/logique/lieux/objectifs-acte2.js`, lecture seule) ; `tools/verif-carmin.mjs` ; cinq lignes de Carmin au tableau « Leviers » de `docs/v2/j3/recalages.md` |
| 001673f | essais seuls | fumée de `tools/sondes/mutations-l31.mjs` (`tests/outils-diagnostic.test.mjs`), vue en échec (« Cannot find module … mutations-l31.mjs ») ; `verif-carmin (5) bis` (l'ordre des leviers 1 et 2), qui passe déjà : il garde le code contre la mutation V6 (§ 5.3) |
| 03dc5d6 | outil | `tools/sondes/mutations-l31.mjs` (décisions 78 f et 86 j) ; en-tête de `tests/verif-carmin.test.mjs` à jour |
| (suivant) | rapport et registres | ce rapport ; le relevé `docs/v2/j3/verif-carmin-l3-1.jsonl` ; `criteres.json`, `criteres.md`, `taches.md`, `batteries/budget.md` |

### 1.2 Les données (`src/logique/lieux/carmin.json`, J3-60)

Le JSON du § 3.1 (« Lieu 5, Carmin (rang 4) ») tel qu'écrit, sauf l'observateur : il prend la forme commune des lieux de
l'acte II du § 2.2 (laborantin, plafond 3, seuil 6, lampe, sel, antibiotique), sans `abri`, comme au Dédale (lot-l2-1.md
E3). Ce que les essais vérifient (`tests/lieux-acte2.test.mjs`, 4 essais de Carmin ; le fichier passe 19 sur 19) :

- (1) et (8) : se charge aux graines 1 et 2, même empreinte à la même graine ; goutte de 40, 3 jetons, trésor 0 ; rang 4,
  le premier de `LIEUX_ACTE_II` (`4 + LIEUX_ACTE_II.indexOf('carmin')`) ; maille 114 × 114 de boîte ronde (57, 57, 55) ;
  Carmin (souche 3) à Récolter (`retenue` 1), 3 jetons, raids dès la ronde 3 ; le laborantin commun ;
- (6) : chaque gisement est dans la boîte, son disque de rayon 2 libre de mur (13 cellules) ; quantités du § 3.1 (299,
  715, 1 404 et 988 S), richesses, distances au départ ; C1 et C2 des colonies de K 120, N 120 au chargement ;
- (4) et (7) : aucune métrique ne nomme une notion ; ambitions [1, 3, 4, 5, 6, 7] dans la réserve (Affamer et Bon voisin
  permis : Carmin est là) ; objectif `stock` (k 1, 100 P, colonies 60, tic 7 200) et sa variante, notions, aides, actes,
  lentilles et marques du § 3.1 ;
- (3) : la ligne `carmin` de `notions.json`, avant `dedale` : `retenue` et `citerne` neuves, aides `exprimer` et
  `ambition`, les deux phrases de nécessité de la conception (revision3.md, l. 802 et 803, mot pour mot), critères
  `["J3-71", "J3-58"]` pour chacune, règles `retenue` → `objectif.colonies` et `citerne` → `objectif.quantite` (chemins
  dans `carmin.json`, E4) ; la table reste valide (`verifierNotions`).

### 1.3 Le stock compté (`stockCompte`, lecture seule)

Le relevé doit publier « stock de P, part du P en Citerne » (J3-64). L'objectif `stock` (`objectifs-acte2.js`) compte le
stock par `marquerCorps` puis `stockMarque`, sans l'exposer. `stockCompte(monde, org, k, enCiterne = false)` rend ce
même nombre (l'essai (2) le compare au progrès de `evaluerActeII` : `progres = floor(1000·(½·min(1, S/q) + ½·min(1,
Nmin/c)))`) et, avec `enCiterne`, la part portée par les cellules marquées de facteur C égal à `FACTEUR_C_CITERNE` (4) :
`pv + (cap·m + capV·vol)·fC·φ + ch`. Aucun état n'est écrit (E2).

### 1.4 Le relevé (`tools/verif-carmin.mjs`, J3-64, J3-70, J3-71, J3-80)

Sur le modèle de `tools/verif-dedale.mjs`. L'en-tête du fichier décrit chaque champ ; l'essentiel :

- **Variantes** : `complet`, `sansParade`, `jardinier`, `sansCiterne`, `cueillirSansCiterne` (le Scripté, options du
  § 3.1 : `parade`, `jardinier`, `sansCiterne`, `cran`) ; `naif`, `aleatoire`, `inerte` (automates du J2) ; `expert`,
  `novice` (horizon 10 et 1). Tant que `tools/automates/scriptes.mjs` ne connaît pas `carmin`, les variantes du Scripté
  sont refusées, code 2, avec un message qui nomme la tâche 2 du lot L3 ; un essai peut passer une fabrique (essai (3)).
- **Une ligne par partie** : issue, tic de victoire, avancement, score, portée de départ ; **à chaque fin de pouls** stock
  de P compté, revenu P et S, N de C1 et C2 ; **à chaque fin de ronde** (le relevé du corps du J3-64) stock de P, part en
  Citerne, N de C1 et C2, portée, vitesse du front (`(portée − portée de la ronde d'avant) / 3`, cellules par minute),
  cellules, largeur moyenne des branches (`cellules / longueurVeines` du tableau de bord), revenus, prise du joueur sur
  Carmin (`etatJ2.prise[1]` de Carmin), cellules de Carmin ; **événements** (premiers tics : C1 atteint, Retenue acceptée,
  C2 atteint, site mûr qui offre la Citerne, Citerne active, raid annoncé, lieu gagné) ; C2 révélée ; raids (annonce,
  pont, effet, fin, sauvé, pertes, C2 tenue) ; interventions du laborantin ; stock et part en Citerne à la fin ;
  commandes ; empreinte finale ; matière.
- **Verdict** (`--verdict`, `verdictCarmin`) : J3-64 (complet, graines 1 à 10, victoire au tic 7 200) ; J3-70 (graines 11
  à 30 : Scripté ≥ 18, ordre inerte ≤ aléatoire ≤ naïf ≤ Scripté, l'inerte ne gagne pas, l'aléatoire perd 20) ; J3-71
  (graines 1 à 20 : `sansCiterne` perd ≥ 18 et stock moyen ≤ 85 P (E6) ; `cueillirSansCiterne` perd ≥ 18). Un critère
  sans toutes ses lignes n'est pas jugé ; sans les lignes de J3-64, refus (code 2). Code 0 si chaque critère jugé tient.
- **Publication** (J3-80) : S* (stock médian à la fin du Scripté complet, graines 1 à 10, E5), part en Citerne,
  antibiotiques, raids, C2 prise, Citerne tardive, événements médians.
- **Levier suivant** (`--prochain`, § 1.5) ; **`--places`** : les places de C2 du levier 3.

### 1.5 Les leviers au registre (J3-84)

Le § 3.1 : « **Leviers de recalage** (dans cet ordre, un à la fois, chacun mesuré par J3-64 sur les graines 1 à 10, puis
contre-épreuve) » ; « Après trois leviers sans succès, le directeur tranche. » Cinq lignes au tableau « Leviers » de
`docs/v2/j3/recalages.md` (forme confirmée par la décision 109, D1), vérifiées par `npm run verifier` :

| Levier | Clés | Pas et borne | Condition (`--prochain`) | Décision |
|---|---|---|---|---|
| 1 | `objectif.quantite` | le plus grand entier sous 0,9 × S*, au-dessus de 1,1 × 80,8 = 89 P, sous le seuil en cours (`quantiteLevier1`) ; une fois par essai | J3-64 manque par stock insuffisant et une valeur est admise | — |
| 2 | `observateur.plafond` | 3 → 2, une fois | l'antibiotique tombe dans plus de 30 % des parties du Scripté | — |
| 3 | `gisements[8].x`, `.y` | C2 rapprochée du départ par pas de 5 cellules, au plus 3 pas (E7) : (46, 92) → (43, 88), (40, 84), (38, 80) | C2 prise dans plus de 50 % des graines malgré la parade | — |
| 4 (directeur) | `raids.desRonde` | 3 → 4 (règle du lieu) | C2 encore prise au dernier pas du levier 3 | au directeur (§ 6 D1) |
| 5 | `gisements[3].richesse10`, `gisements[5].richesse10` | « G3 et G5 en richesse 1,5 » : valeur ambiguë, aucun essai | Citerne active après le tic 3 600, ou jamais, dans plus de la moitié des parties | au directeur (§ 6 D2) |

L'ordre de `prochainEssai` : J3-64 tenu → rien ; 8 essais joués ou 3 leviers déjà joués → directeur ; J3-64 tenu mais un
autre critère manque → directeur ; sinon 1, puis 2, puis 3 (ou 4, directeur, quand le levier 3 est au bout), puis 5
(directeur), sinon directeur. Les leviers 4 et 5 ne sont jamais rendus comme essais de données (mutation V7 prise).
`tests/verif-carmin.test.mjs` (1) vérifie que les leviers 1, 2 et 3 de l'outil ne changent que les clés du registre.

## 2. État des critères

| Critère | État | Ce que la tâche 1 en fait |
|---|---|---|
| J3-60 | en cours | la ligne de Carmin passe (points 1, 3, 4, 6, 7, 8, ceux que l'en-tête des essais nomme) ; restent Mer de sel, La fièvre, Trois cœurs, L'étau |
| J3-64 | en cours | outil, verdict, publication et leviers livrés ; la mesure attend le Scripté (tâche 2) ; avant-goût des automates (§ 5.1) |
| J3-70 | en cours | verdict livré pour Carmin ; mesure aux tâches 2 et 3 |
| J3-71 | en cours | verdict livré pour Carmin (sansCiterne, cueillirSansCiterne) ; la Poussée (décision 66) reste à la tâche 3 |
| J3-80 | à faire | la publication de Carmin est livrée ; le critère se juge en L8 (graines 1 à 100) |
| J3-84 | en cours | les cinq leviers de Carmin déclarés |

## 3. Non fait

- Le Scripté de Carmin et sa parade (tâche 2), donc aucune mesure de J3-64, J3-70, J3-71 ; aucun levier joué (rien ne
  l'appelle tant que J3-64 n'est pas mesuré).
- La nécessité de la Poussée à Carmin (décision 66 ; `criteres.json`, J3-71, `lieux.carmin.notions.poussee` : « ablation :
  privé de la Poussée, le Scripté perd dans au moins 80 % des graines (D13) ») : ni variante ni verdict dans l'outil ; la
  ligne `carmin` de `notions.json` ne porte que les notions neuves du lieu. Tâche 3.
- La politique écran et `LU` (tâche 4), J3-81 et J3-100 pour Carmin.
- La ligne de Carmin au tableau « Livraisons » : à la livraison.
- m3 de contre-e4c-b.md (huit lectures de facteurC sans garde, « à couvrir avant L3, ou au lot E4d ») : hors de cette
  tâche ; signalé au § 6 D10.
- Le Glouton (R10) n'est pas une variante de l'outil : le § 3.1 ne le nomme pas pour J3-64 à J3-71.

## 4. Écarts

- **E1, l'observateur.** Forme commune du § 2.2, sans `abri` (§ 1.2), comme au Dédale.
- **E2, `stockCompte` dans `src/logique`.** Une fonction de lecture exportée, qui reprend le compte de l'objectif sans le
  changer ; l'outil ne pouvait pas lire la part en Citerne autrement qu'en recopiant `stockMarque`. **Choix**, au
  directeur (§ 6 D6).
- **E3, les variantes du Scripté refusées** (code 2) jusqu'à la tâche 2 ; `--verdict` refuse un relevé sans J3-64.
- **E4, chemins des règles de `notions.json`** : `retenue` → `objectif.colonies` (le seuil de N que la Retenue garde),
  `citerne` → `objectif.quantite` (le stock que la Citerne porte). Le § 3.1 n'en nomme aucun : **Choix** (§ 6 D5).
- **E5, S*.** Le § 3.1 dit « sous 0,9 × le S* mesuré du Scripté » sans définir S*. **Choix** : le stock de P compté au
  tic 7 200, médiane du Scripté complet sur les graines 1 à 10 ; la valeur est le plus grand entier strictement sous
  0,9 × S* (mutation V2 prise) (§ 6 D3).
- **E6, « ≤ 85 P (publié) ».** La table de J3-71 écrit pour `sansCiterne` : « perd dans ≥ 18 graines sur 20 ; stock de P
  moyen à la fin ≤ 85 P (publié) ». L'outil lit les deux comme conditions (mutation V9 prise). **Choix** (§ 6 D4).
- **E7, pas du levier 3.** « Par pas de 5 cellules » sans nombre de pas : **Choix**, au plus 3 (à 4 pas, C2 en (35, 76)
  passerait à 23,02 cellules du départ, plus près que C1 en (20, 32), à 25,08) (§ 6 D7).
- **E8, vitesse et largeur.** « Vitesse du front » lue comme l'avance de la portée par ronde, en cellules par minute ;
  « largeur moyenne des branches » comme cellules du corps / longueur des veines. **Choix** (§ 6 D8).
- **E9, numérotation.** Le gisement n du lieu est le gisement n + 1 du monde (`populationColonie(monde, n + 1)`) ; la
  mutation V4 (C1 lue sans le + 1) est prise par l'essai (2) bis.
- **E10, état de Carmin sous J3-71.** Le registre garde `lieux.carmin.etat` à « a faire » (l'essai de la décision 66,
  `tests/criteres-j3.test.mjs`, l'attend tant que rien n'est mesuré) ; J3-71 passe « en cours » au niveau du critère,
  pour le verdict livré (§ 7).

## 5. Mesures (conteneur, 4 cœurs partagés, `nice -n 19`, sous charge)

### 5.1 Relevé des automates, graines 1 à 10

Deux processus en parallèle :
`nice -n 19 node tools/verif-carmin.mjs --variante inerte,naif,aleatoire --graines 1-10 --essai l3-1 --sortie a.jsonl` et
`nice -n 19 node tools/verif-carmin.mjs --variante expert,novice --graines 1-10 --essai l3-1 --sortie b.jsonl`, mis bout à
bout dans `docs/v2/j3/verif-carmin-l3-1.jsonl` (50 lignes). Calcul total 557,7 s (somme des `secondes` des parties,
≈ 0,155 heure-cœur ; partie médiane de 6,6 s (inerte) à 13,1 s (novice)). Résumé par un script de la session (médianes
sur les parties ; « fin » = tic 7 200 ou défaite) :

| Variante | Victoires | Causes | Stock de P à la fin (médiane, max) | C1 atteinte (n, tic médian) | C2 atteinte | Retenue acceptée | Site mûr qui offre la Citerne |
|---|---|---|---|---|---|---|---|
| inerte | 0 sur 10 | plusDeCoeur 7, plusDeCellule 3 | 0 ; 0 | 0 | 0 | 0 | 0 |
| naïf | 0 sur 10 | stockInsuffisant 10 | 32,5 ; 59,2 | 10, 584 | 7, 3 539 | 0 | 10, 2 159 |
| aléatoire | 0 sur 10 | stockInsuffisant 3, plusDeCoeur 4, plusDeCellule 3 | 0 ; 45,6 | 7, 1 189 | 4, 1 554 | 0 | 7, 2 159 |
| expert | 0 sur 10 | stockInsuffisant 9, plusDeCellule 1 | 37,5 ; 72,9 | 10, 1 494 | 6, 5 169 | 9, 3 300 | 10, 2 759 |
| novice | 0 sur 10 | stockInsuffisant 10 | 37,8 ; 89,9 (graine 5) | 7, 1 359 | 5, 3 739 | 7, 2 640 | 9, 2 519 |

Lu sur le relevé : **aucune Citerne active** (0 sur 50), **aucun raid** (0 sur 50), **aucun antibiotique** (genre 4 :
0 sur 50) ; le laborantin n'allume que la lampe (naïf 6, aléatoire 1, expert 9, novice 7 interventions) et un sel (naïf).
Part en Citerne nulle partout. Prise du joueur sur Carmin, médiane des fins de ronde : au plus 2 (novice, ronde 4), 0,3
sous le naïf. Corps à la ronde 1 : vitesse médiane du front 6,7 (inerte) à 12,5 (novice) cellules par minute, largeur
1,72 à 1,96 (inerte 9,07 : un corps qui ne pousse pas de veines) ; revenu de P par pouls, médiane de la ronde 3, 4,0
(expert), 4,2 (novice), 6,8 (naïf), 1,6 (aléatoire, 6 parties encore en vie). Matière exacte (écart relatif le plus grand 2,7·10⁻¹⁴). `node tools/verif-carmin.mjs --verdict
docs/v2/j3/verif-carmin-l3-1.jsonl` : code 2, « Carmin : il faut les graines 1 à 10 du Scripté complet (J3-64), une fois
chacune », comme prévu ; `--prochain` sur le même relevé : même refus, code 2.

Ce que ce relevé ne dit pas : il ne mesure aucune condition de levier (toutes se lisent sur le Scripté) ; les automates
n'ont aucun candidat `vouer` (aucune Citerne), et sans prise Carmin ne raide pas (décision 135 d : « sans prise, Carmin ne
raide pas. L3 (Carmin) doit donc provoquer une prise dans sa chronique »).

### 5.2 Places de C2 (levier 3)

`node tools/verif-carmin.mjs --places` : pas 0 (46, 92), départ à 42,44 cellules, Carmin à 57,8 ; pas 1 (43, 88), 37,44 ;
pas 2 (40, 84), 32,45 ; pas 3 (38, 80), 28,02, Carmin à 58,69. Chaque disque est dans la boîte, libre de mur et loin des
autres gisements (essai (1) bis).

### 5.3 Mutations (`tools/sondes/mutations-l31.mjs`)

`nice -n 19 node tools/sondes/mutations-l31.mjs /home/user/l3-essais`, copie jetable à 03dc5d6 (`git worktree add
--detach`), une mutation à la fois, motif rendu après chacune (2 min 7 s réel, sous charge) : **16 sur 16 prises**.
`--verifier` sur le dépôt : chaque motif une fois, code 0 (fumée de `tests/outils-diagnostic.test.mjs`).

| Id | Mutation | Échecs |
|---|---|---|
| V1 | borne du levier 1 à 89 P | 2 sur 11 |
| V2 | 0,9 × S* lu « au plus » | 3 sur 11 |
| V3 | pas de C2 à 4 cellules | 3 sur 11 |
| V4 | colonies lues au numéro du lieu | 1 sur 11 |
| V5 | vitesse sur la portée entière | 1 sur 11 |
| V6 | leviers 1 et 2 inversés | 1 sur 11 |
| V7 | levier 4 rendu comme un essai | 1 sur 11 |
| V8 | seuil de l'antibiotique à 50 % | 2 sur 11 |
| V9 | J3-71 sansCiterne sans les 85 P | 1 sur 11 |
| V10 | trois leviers ne vont pas au directeur | 1 sur 11 |
| O1 | part en Citerne sur toute cellule (facteurC > 0) | 2 sur 11 |
| D1 | C2 déplacée d'une cellule | 1 sur 5 |
| D2 | laborantin au plafond 2 | 1 sur 5 |
| D3 | Carmin à Piller | 1 sur 5 |
| D4 | ambition 8 au lieu de 7 | 1 sur 5 |
| D5 | phrase de nécessité de la Citerne changée | 1 sur 5 |

## 6. Au directeur

- **D1, levier 4 : `raids.desRonde` à 4 (règle du lieu).** Le cahier ne l'a pas décidé ; rien n'est codé, `--prochain`
  rend « directeur » au lieu d'un essai. Aucune mesure possible ici : 0 raid sur 50 parties d'automates (§ 5.1), faute de
  prise. *Proposition* : le juger sur les mesures du Scripté (tâche 2), quand le levier 3 aura été joué jusqu'au bout.
- **D2, levier 5 : « G3 et G5 en richesse 1,5 ».** Dans `carmin.json` (§ 3.1), G5 est déjà à 15 et G3 à 20 : la lettre
  baisserait le S de G3, à l'inverse du but (« si le S manque pour bâtir la Citerne avant 6:00 »). Deux lectures : (a)
  « × 1,5 » (G3 30, G5 22 ou 23, `richesse10` entier) ; (b) une coquille pour 2,5 (G3 et G5 à 25). Aucun essai sans
  décision. Mesure de la session : le site mûr qui offre la Citerne arrive avant 6:00 (tic 3 600) dans 10 parties sur 10
  sous le naïf (médiane tic 2 159), 10 sur 10 sous l'expert (2 759), 9 sur 10 sous le novice (2 519) ; ce qui manque sous
  les automates n'est pas le site mais le vote (aucune Citerne active).
  *Correction (lot L3, tâche 2 ; m3 de contre-l3-1.md)* : ces comptes étaient ceux des parties où le site vient, à
  n'importe quel moment. Recomptés sur `verif-carmin-l3-1.jsonl` (`siteMurCiterne` avant le tic 3 600) : naïf 10 sur 10 ;
  expert 9 (graine 8 au tic 4 139) ; novice 8 (graine 8 au tic 3 719, graine 3 jamais) ; aléatoire 6 (graine 6 au tic
  3 899 ; graines 5, 7 et 9 jamais). Le constat tient : ce qui manque est le vote, pas le site.
- **D3, S* et la borne du levier 1.** S* défini au E5. Borne basse « au-dessus de 1,1 × 80,8 = 89 P (sans Citerne, il faut
  perdre) » : sans Citerne, le novice atteint **89,9 P** au tic 7 200 (graine 5) ; à 90 P il perd encore, de 0,1 P. La
  marge est mince ; *proposition* : garder 90 comme plancher du levier 1 et rejuger sur `sansCiterne` (J3-71, tâche 3).
- **D4, J3-71 : « ≤ 85 P (publié) » lu comme condition** (E6). Si « (publié) » veut dire « publié sans seuil », V9
  devient la règle et l'essai (4) change, forme citée.
- **D5, chemins des règles** de la ligne `carmin` de `notions.json` (E4).
- **D6, `stockCompte` exporté de `src/logique`** (E2), lecture seule.
- **D7, au plus 3 pas pour le levier 3** (E7).
- **D8, vitesse et largeur** (E8).
- **D9, aucune Citerne, aucun raid, aucun antibiotique sous les automates.** 0 victoire sur 50 ; les défaites par le
  stock (32) laissent au plus 89,9 P. Le défi du lieu (la Citerne contre l'antibiotique, la parade contre le raid) ne se
  montre que si un joueur vote la Citerne et prend du P à Carmin : la tâche 2 dira si le Scripté y arrive. Pour J3-76 et
  J3-77 (L8), le novice et l'expert n'ont aujourd'hui aucun candidat `vouer` citerne (§ 3.1, « Candidats propres au lieu :
  `retenue` sur chaque colonie tenue (3 crans) et `vouer` citerne »), ce que la tâche 3 ou L8 devra ajouter.
- **D10, m3 de contre-e4c-b.md** (« huit lectures de facteurC sans garde ; à couvrir avant L3, ou au lot E4d ») : non
  fait par cette tâche ; L3 ne touche pas ces lectures, mais la Citerne de Carmin en dépend.

## 7. Suite complète, vérificateur, registres

- `nice -n 19 npm test` (24 min 26 s, sous charge, avec ce rapport et les registres dans l'arbre) : **2 547 essais,
  2 540 passent, 7 échouent** : les six de la dette nommée (n° 522 et 523, coupe de tronc contournée et vraie boucle ;
  642, exploration clairsemée ; 644 et 645, les deux famines du tiers lointain ; 2341, « trésor : à deux nutriments …
  base de non-régression prise à 05807ab ») et le n° 528 de `tests/criteres-j3.test.mjs` (« décision 66 du J3 : J3-71
  inscrit la Poussée nécessaire à Carmin … »), qui attend `carmin : a faire [poussee : a faire]` dans la table : j'avais
  mis l'état du lieu Carmin sous J3-71 à « en cours » ; rien n'y est mesuré, l'état est rendu à « a faire » (E10), la
  table rendue de nouveau, et le fichier rejoué seul passe 8 sur 8 (`nice -n 19 node --test
  tests/criteres-j3.test.mjs`). Aucun échec intermittent d'allocation R2. Les essais du lot passent : les 4 de Carmin
  dans `tests/lieux-acte2.test.mjs`, les 11 de `tests/verif-carmin.test.mjs`, la fumée de `mutations-l31.mjs`.
- `nice -n 19 npm run verifier` : code 0 (« recalages : 1 lieu livré, 0 clé changée, toutes inscrites » ;
  « vérification : 230 fichiers, syntaxe correcte »).
- Registres : `criteres.json` (J3-60, J3-64, J3-71, J3-84) et `criteres.md` rendu par
  `node tools/verif-j3.mjs --criteres-md` ; `taches.md` (ligne L3-1 ; `node tools/verif-j3.mjs --taches` : ok, aucune
  violation, attente « aucune contre-épreuve inscrite ») ; `batteries/budget.md` (projection écrite à la fin de la tâche,
  avant toute poussée : aucune, 0 heure-cœur).
- Relevé versé : `docs/v2/j3/verif-carmin-l3-1.jsonl` (50 lignes).
