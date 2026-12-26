# Lot L2 du J3, tâche 1 : Le dédale, relevé et données (partie 4, § 3.5, § 5, § 8.1)

Cahier du J3, partie 4 § 8.1 : « Chaque lot de lieu (L2 à L7) se découpe en quatre tâches : 1. relevé et données ;
2. Scripté et parade jusqu'à J3-6x ; 3. vérification, gradient et nécessité (J3-70, J3-71 et les lignes propres) ;
4. politique écran et `LU`. » Cette tâche écrit les données du lieu (`src/logique/lieux/dedale.json`), le relevé du lieu
(`tools/verif-dedale.mjs`, avec `--verdict`) et les leviers au registre des recalages (J3-84). Elle ne fait ni le Scripté
(tâche 2), ni la vérification (tâche 3), ni la politique écran (tâche 4). Critères du lot : J3-60, J3-68, J3-70, J3-73,
J3-74, J3-81 (ligne du lieu). Aucune notion de commande neuve : `deplacerCoeur` est déjà dans `NOTION_DE_COMMANDE`
(tools/arene-acte2.mjs, lot A1) avec son cas A1 (8). Aucun run de CI, aucune poussée vers `essais/**` ni `batteries/**`.
Tout au conteneur, **sous charge** (4 cœurs partagés), `nice -n 19`, au plus deux processus lourds.

## 1. Fait

### 1.1 Commits (dans l'ordre, sur `j3`, après f2ae7cb, la contre-épreuve de R34b)

| Commit | Genre | Contenu |
|---|---|---|
| 6821849 | essais seuls, vus en échec | `tests/verif-dedale.test.mjs` (neuf, 11 essais) ; `tests/lieux-acte2.test.mjs` (5 essais du Dédale) ; `tests/verifier-recalages.test.mjs` (2 essais du tableau « Leviers ») ; `tests/arene-acte2.test.mjs` (L2 (1), lieuLivre) ; `tests/donnees-lieux.test.mjs` (deux essais J2-50 refondés, forme d'avant citée, § 4 E1). Vus en échec : 9 sur 51 (module `tools/verif-dedale.mjs` absent, `dedale.json` absent, ligne `dedale` de `notions.json` absente, `lieuLivre` absent, leviers non lus) |
| 00e9a7e | code et données | `src/logique/lieux/dedale.json` ; ligne `dedale` de `src/logique/lieux/notions.json` ; `tools/verif-dedale.mjs` ; tableau « Leviers » de `docs/v2/j3/recalages.md`, lu et vérifié par `tools/verifier-recalages.mjs` ; `lieuLivre` (`tools/arene-acte2.mjs`), lu par `tools/verifier-ecran.mjs` |
| a7d66af | essai seul, vu en échec | fumée de `tools/sondes/prix-pas-l2.mjs` (`tests/outils-diagnostic.test.mjs`) : « Cannot find module » |
| 7442e49 | outil | `tools/sondes/prix-pas-l2.mjs` (mesure du levier 3 sur une copie jetable) |
| (suivant) | rapport et registres | ce rapport ; les deux relevés ; `criteres.json`, `criteres.md`, `taches.md`, `batteries/budget.md` |

### 1.2 Les données (`src/logique/lieux/dedale.json`, J3-60)

Le JSON du § 3.5 tel qu'écrit, sauf l'observateur : le § 3.5 écrit `"observateur"` sous la forme commune des lieux de
l'acte II (laborantin, plafond 3, seuil 6, lampe, sel, antibiotique) ; il est repris tel quel, sans `abri` (aucun abri au
Dédale). Ce que les essais vérifient (`tests/lieux-acte2.test.mjs`, 5 essais du Dédale, 13 sur 13 avec ceux de L1 et
R34b) :

- (1) et (8) : se charge aux graines 1 et 2, même empreinte à la même graine ; goutte de 40, 3 jetons, trésor 0 ; rang 8
  de `LIEUX_ACTE_II` ; maille 124 × 124 de boîte ronde (62, 62, 60) ;
- (5) : le plus court chemin à pied du départ au premier pas hors du disque de rayon 42 vaut **151 pas** (borne 150 à
  158), en (103, 72) ; repères du § 3.5 : b1 30, b2 81, G3 158, G5 202, G4 221, G6 263 ;
- (6) : chaque gisement est dans la boîte, son disque de rayon 2 libre de mur (13 cellules) ; quantités du § 3.5 (299,
  1 404 et 988 S) ;
- (4) et (7) : aucune métrique ne nomme une notion ; ambitions [1, 5, 6, 7, 8] dans la réserve, sans Affamer ni Bon
  voisin (aucune rivale) ; notions, aides, actes, lentilles et marques du § 3.5 ;
- (3) : la ligne `dedale` de `notions.json` : `deplacerCoeur` neuve, aucune aide neuve, la phrase de nécessité de la
  conception (revision3.md, ligne « Le dédale | Déplacer le cœur »), critères `J3-73` et `J3-58`, règle `murs.anneaux`
  (chemin dans `dedale.json`) ; la table reste valide (`verifierNotions`).

### 1.3 Le relevé (`tools/verif-dedale.mjs`, J3-68, J3-70, J3-73, J3-74)

Sur le modèle de `tools/verif-lampe.mjs`. L'en-tête du fichier décrit chaque champ ; l'essentiel :

- **Variantes** : `complet`, `sansDeplacer`, `autoCoupe` (le Scripté, tâche 2) ; `naif`, `aleatoire`, `inerte` (les
  automates du J2, inchangés) ; `expert`, `novice` (horizon 10 et 1, publiés sans verdict). Tant que
  `tools/automates/scriptes.mjs` ne connaît pas `dedale`, les trois variantes du Scripté sont refusées, code 2, avec un
  message qui nomme la tâche 2 du lot L2 ; un essai peut passer une fabrique de Scripté (`politique`).
- **Une ligne par partie** : l0, issue, tic de victoire, tic de sortie, score de lieu ; avance du corps sur le chemin (et
  le premier tic à 100 pas) ; première commande `deplacerCoeur`, premier pas commandé, pas, commandes ; trésor et
  prélèvement à chaque fin de pouls ; **traversée** (J3-74 : du premier pas commandé à la sortie, S prélevé, durée, r,
  `exact` à un seul cœur) ; cœur de départ (plus grand dx² + dy², tic de sortie, tic de mort) ; G3 tenu ; commandes par
  type ; empreinte finale ; matière.
- **Verdict** (`--verdict`, `verdictDedale`) : J3-68 (complet, graines 1 à 10, victoire avant le tic 7 200), J3-74
  (moyenne de r sur 1 à 20 ≥ 0,4 S/s ; une partie sans pas compte 0), J3-73 (a) sansDeplacer et (b) autoCoupe sur 1 à
  20, le cœur de départ ne sort jamais ; (c) les lignes de l'arène, bras privé, aucune victoire), J3-70 (graines 11 à
  30). Un critère sans toutes ses lignes n'est pas jugé (`absents`) ; sans les lignes de J3-68, refus (code 2). Code 0 si
  chaque critère jugé tient, 1 sinon.
- **Levier suivant** (`--prochain`) : 1 (brèche C), puis 2 (G3) si r < 0,4 alors que G3 est tenu, puis 3 (directeur) ;
  J3-73 qui manque : 4 (directeur, décision 38) ; au plus 8 essais.
- **`--longueurs`** : L0 pour chaque pas du levier 1.

Une faute trouvée en route : les automates (expert, naïf, aléatoire) soumettent par `soumettreAutomate`, hors du journal
de la partie ; le premier jet ne comptait que le journal (expert, graine 1 : 9 pas, 0 commande relevée). L'outil compte
maintenant leur dernière décision, comme l'arène (`tools/arene-acte2.mjs`) ; l'essai (2) l'avait pris.

### 1.4 Les leviers au registre (J3-84)

Le cahier dit « les leviers au registre » sans en donner la forme. **Choix (au directeur, § 6 D1)** : un tableau
« Leviers » dans `docs/v2/j3/recalages.md`, une ligne par levier du § 3 (lieu, levier, clés, pas et borne, condition,
décision), lu par `lireRegistre` (champ `leviers`) et vérifié par `tools/verifier-recalages.mjs` (`npm run verifier`) :
un levier de données nomme au moins une clé ; un levier directeur cite sa décision (« décision N ») ou dit « au
directeur » ; un levier n'est déclaré qu'une fois ; pour un lieu livré qui déclare ses leviers, chaque ligne de recalage
nomme un levier déclaré et une clé de ce levier (un lieu sans leviers déclarés garde la règle de L1). Les quatre leviers
du Dédale :

| Levier | Clés | Pas et borne | Décision |
|---|---|---|---|
| 1 | `murs.anneaux[2].breches[0].y0`, `.y1` | 2 rangées (y 70 à 74 → 68 à 72, L0 151 → 150) ; un seul pas dans la borne de J3-60 (5) | — |
| 2 | `gisements[3].richesse10` | 20 → 25 (G3 en richesse 2,5) | — |
| 3 (directeur) | — | prix d'un pas du cœur, 2 S → 1,5 S (règle) | au directeur (§ 6 D2) |
| 4 (directeur) | — | règle du lieu `migrationBornee {cx, cy, rayon}` | décision 38 |

`tests/verif-dedale.test.mjs` (1) vérifie que les leviers 1 et 2 de l'outil ne changent que les clés que le registre leur
donne. Le levier 4 est la proposition de la décision 38 (« seulement si J3-73 (c) manque »), adoptée par le § 0.8
(« 35 à 42. Adoptées. ») : rien n'est codé ici, J3-73 (c) n'étant pas encore jugé (§ 3).

### 1.5 « Livré » n'est plus « chargeable » (`lieuLivre`)

Dès que `dedale.json` existe, `npm run verifier-ecran` (J3-100) disait « dedale : livré, politique écran absente » et
l'essai J3-100 (D1) échouait (« pas encore livré » attendu). Or le § 5 et le § 8.3 de la partie 4 disent qu'un lieu est
livré par sa vérification et sa contre-épreuve, non par ses données. **Choix (au directeur, § 6 D3)** : `lieuLivre(nom)`
(tools/arene-acte2.mjs) = données chargeables **et** ligne au tableau « Livraisons » du registre des recalages, que le lot
de livraison écrit ; `verifierLieux` (tools/verifier-ecran.mjs) le lit par défaut. L'arène garde `lieuChargeable` : elle
doit jouer Le dédale pour le relevé (J3-73 (c)). L'essai L2 (1) de `tests/arene-acte2.test.mjs` le vérifie.

### 1.6 A1 (5, dédale) rejoué sur dedale.json (décision 90 f)

« La consigne de L2 dira de rejouer A1 (5, dédale) sur dedale.json et de refondre l'essai, forme citée, s'il est trop
long pour npm test. » L'essai (tests/expert-acte2.test.mjs) bascule de lui-même sur les données dès qu'elles existent :
il joue l'expert sur les graines 1 à 5, durée entière. Il passe (§ 7) ; seul, il a pris 11,05 s (sous charge). **Non
refondu** : 11 s tiennent dans `npm test`.

## 2. État des critères

| Critère | État | Ce que la tâche 1 en fait |
|---|---|---|
| J3-60 | en cours | la ligne du Dédale passe (points 1, 3 à 8 ; le point 2 est celui de L1) ; les cinq autres lieux viennent de L3 à L7 |
| J3-68 | en cours | outil et verdict livrés ; la mesure attend le Scripté (tâche 2) |
| J3-70 | en cours | verdict livré ; mesure aux tâches 2 et 3 |
| J3-73 | en cours | verdict livré (a, b, c) ; (a) et (b) attendent le Scripté ; avant-goût de (c) sur 10 graines (§ 5.2) |
| J3-74 | en cours | relevé de la traversée livré ; mesure avec le Scripté |
| J3-81 | à faire | rien : la ligne du lieu porte sur `politique-dedale.js` (frontière, `LU`), qui vient des tâches 2 et 4 |
| J3-84 | en cours | tableau « Leviers » et ses vérifications ; leviers du Dédale déclarés |

## 3. Non fait

- Le Scripté du Dédale et sa parade (tâche 2), donc aucune mesure de J3-68, J3-74, J3-73 (a) et (b), J3-70.
- J3-73 (c) sur les graines 1 à 20 (le bras est joué ici sur 1 à 10 seulement, en avant-goût ; il se rejoue en L8 avec
  le novice complet, § 2.5 du cahier).
- J3-81 (frontière et `LU` de `politique-dedale.js`) : tâches 2 et 4.
- La ligne de Le dédale au tableau « Livraisons » : à la livraison (tâche 2, après sa contre-épreuve).
- Aucun recalage (aucun levier appliqué) : rien ne l'appelle tant que J3-68 n'est pas mesuré.
- Aucun script de mutations au lot : les mutations nommées en tête de `tests/verif-dedale.test.mjs`, de l'essai L2 (1)
  et des deux essais « Leviers » sont à appliquer par la contre-épreuve.

## 4. Écarts

- **E1, J2-50 refondu.** La ligne `dedale` de `notions.json` fait échouer deux essais J2-50 de
  `tests/donnees-lieux.test.mjs`, écrits pour une table de quatre lignes (acte I). Ils sont refondus sur les lignes de
  l'acte I (`ACTE_I(NOTIONS())`), le premier vérifie en plus que les lignes de l'acte I viennent en tête ; la forme d'avant
  est citée dans l'essai (`const T = NOTIONS();` et la ligne `deepEqual` sur `LIEUX`). La ligne de l'acte II est éprouvée
  par J3-60 (3).
- **E2, critères de la ligne de notions.** J3-60 (3) écrit « au moins un critère (J3-71 et J3-58) » ; le Dédale porte
  `["J3-73", "J3-58"]`, parce que J3-71 dit : « Le dédale a ses lignes en J3-73. »
- **E3, l'observateur.** Repris de la forme commune des lieux de l'acte II, sans `abri` (§ 1.2).
- **E4, chemin de la règle.** `regles.deplacerCoeur` vaut `murs.anneaux` : le chemin JSON de ce qui rend la notion
  nécessaire (les anneaux et leurs brèches). Le § 3.5 n'en nomme aucun : **Choix**, au directeur (§ 6 D4).
- **E5, prélèvement exact à un cœur seul.** `cumul.coeur` somme tous les cœurs du joueur (trésor et Lobe) ; il n'existe
  pas de cumul par cœur. Le r de J3-74 est exact tant que le joueur n'a qu'un cœur (champ `exact`), un majorant sinon.
  Aucun état neuf n'est ajouté (§ 6 D5).

## 5. Mesures (conteneur, 4 cœurs partagés, `nice -n 19`, sous charge)

### 5.1 Relevé des automates, graines 1 à 10

`nice -n 19 node tools/verif-dedale.mjs --variante inerte,naif,aleatoire,expert,novice --graines 1-10 --essai l2-1 --sortie docs/v2/j3/verif-dedale-l2-1.jsonl`
(50 parties, 1 min 55 s réel, sous charge). Relevé : `docs/v2/j3/verif-dedale-l2-1.jsonl`.

| Variante | Victoires | Causes de défaite (tic) | Avance du corps (pas sur 151) | Pas commandés | r (médiane) |
|---|---|---|---|---|---|
| inerte | 0 sur 10 | plusDeCellule 4, plusDeCoeur 6 (4 026 à 4 829) | 8 à 14 | 0 | — |
| naïf | 0 sur 10 | plusDeCellule, plusDeCoeur (4 806 à 6 399) | 8 à 16 | 0 | — |
| aléatoire | 0 sur 10 | plusDeCellule, plusDeCoeur, finDatee 1 (4 806 à 7 199) | 8 à 19 | 0 | — |
| expert | 0 sur 10 | plusDeCoeur 3, plusDeCellule 7 (3 975 à 5 141) | 6 à 18 | 44 à 63 (moyenne 53,3) | 0,270 |
| novice | 0 sur 10 | plusDeCellule, plusDeCoeur (4 599 à 6 601) | 6 à 16 | 48 à 73 (moyenne 60,2) | 0,273 |

Lu sur le relevé : aucun corps n'atteint 100 pas sur le chemin (`avance.tic100` nul partout) ; aucun ne tient G3 ; un
seul cœur à chaque partie (r exact 20 sur 20) ; matière exacte (écart relatif le plus grand 1,1·10⁻¹⁴). Le cœur de départ
ne sort jamais du disque ; sans `deplacerCoeur`, la migration de faim le porte jusqu'à dx² + dy² = 389 (aléatoire) et
388 (naïf), soit un rayon d'environ 19,7 cellules sur 42. Première commande `deplacerCoeur` de l'expert : tic 600, 120,
660, puis 120 sur les graines 4 à 10. `--verdict` sur ce relevé : code 2, « il faut les graines 1 à 10 du Scripté
complet (J3-68) », comme prévu.

### 5.2 Avant-goût de J3-73 (c), graines 1 à 10

`nice -n 19 node tools/arene.mjs --lieu dedale --automate novice --fermer deplacerCoeur --critere 73c --graines 1-10 --sortie docs/v2/j3/arene-dedale-73c-l2-1.jsonl`
(20 parties, 43 s réel, sous charge). Résumé de l'outil : bras privé 0 victoire sur 10, bras muni 0 sur 10. Au bras
muni, le novice pose 28 à 60 `deplacerCoeur` et fait 48 à 73 pas, sans sortir. Le seuil (c) se juge sur 20 graines : ceci
n'est pas un verdict.

### 5.3 Le levier 3 mesuré (prix d'un pas, règle)

`nice -n 19 node tools/sondes/prix-pas-l2.mjs /home/user/plasmode-l2-prix 1.5 --variante expert --graines 1-10`, sur une
copie jetable (`git worktree add --detach … 7442e49`), le dépôt inchangé (26 s réel, sous charge) :

| Prix d'un pas | Victoires | Pas (moyenne) | r (médiane) | Avance (moyenne) |
|---|---|---|---|---|
| 2 S (dépôt, § 5.1) | 0 sur 10 | 53,3 | 0,270 | 10,4 |
| 1,5 S (copie) | 0 sur 10 | 55,7 | 0,269 | 10,6 |

La moyenne de r à 1,5 S (0,468, résumé de la sonde) est tirée par la graine 3, où l'expert perd au tic 683 après 8 pas
(r 2,348) ; la médiane ne bouge pas. Sur les graines 5, 6 et 8, la partie finit au même tic avec les mêmes
pas, l'empreinte finale différant (graine 5 : 3506634293 contre 1275258033). Sous l'expert, le prix du pas ne décide
pas : le corps ne grandit pas (§ 6 D6).

### 5.4 Longueurs du levier 1

`node tools/verif-dedale.mjs --longueurs` : `{"brecheC":70,"l0":151}`, `{"brecheC":68,"l0":150}`. Mesure de la session,
par la même fonction (`longueurDepart`), aux autres positions de la brèche : y0 58 → 142, 60 → 142, 62 → 144, 64 → 146,
66 → 148, 68 → 150, 70 → 151, 72 → 154, 74 → 155, 76 → 157. Seul y0 68 garde L0 dans 150 à 158 (§ 6 D7).

## 6. Au directeur

- **D1, forme des leviers au registre.** Tableau « Leviers » de `recalages.md` (§ 1.4) : à confirmer, ou une autre forme.
- **D2, levier 3 : prix d'un pas du cœur (règle, § 8.2).** Le cahier ne l'a pas décidé ; rien n'est codé. Mesure (§ 5.3) :
  sous l'expert, 1,5 S ne change ni les victoires (0 sur 10), ni r (médiane 0,270 → 0,269), ni l'avance. *Proposition* :
  garder 2 S ; rejuger le levier 3 sur les mesures du Scripté (tâche 2), quand les leviers 1 et 2 auront été joués,
  avec la même sonde (`tools/sondes/prix-pas-l2.mjs --variante complet`).
- **D3, « livré » au sens du § 5 pour `verifier-ecran`.** `lieuLivre` lit le tableau « Livraisons » (§ 1.5). Effet : la
  tâche 4 (politique écran) n'est exigée par J3-100 qu'à la livraison. À confirmer, ou J3-100 exige une politique dès les
  données.
- **D4, chemin de la règle de `deplacerCoeur`** : `murs.anneaux` (E4).
- **D5, r à plusieurs cœurs** (E5) : un cumul par cœur serait un état neuf du modèle ; *proposition* : non, le champ
  `exact` suffit, le Scripté du Dédale n'ayant pas de relais.
- **D6, le corps ne grandit pas au Dédale sous les automates.** 0 victoire sur 50 parties, avance au plus 19 pas sur 151,
  toutes perdues, 49 avant le tic 7 199 et une par la fin datée (aléatoire, graine 10). Le défi du § 3.5 suppose un corps qui
  « passe 100 pas sur le chemin » ; aucun automate du J2 ni l'expert n'y arrive. La tâche 2 dira si le Scripté y arrive ;
  sinon, les leviers 1 et 2 ne suffiront pas (ils raccourcissent de 1 pas et enrichissent G3, que personne n'atteint).
- **D7, borne du levier 1.** « Par pas de 2 rangées » et la borne de J3-60 (5) (150 à 158 pas ; conception : « au moins
  150 cellules ») ne laissent qu'un pas (y0 68, L0 150). Au-delà, L0 sort de la borne (y0 66 : 148). L'outil s'arrête à
  ce pas ; un second pas va au directeur.
- **D8, cause de la défaite.** Le cœur unique mort donne `plusDeCoeur` (19 parties sur 50 au § 5.1) et non la cause 8 de l'objectif `sortie` : c'est la règle de L1 (`coeurDeDepart`), relevée ici sans la
  changer.
- **D9, levier 4 (décision 38).** Rien n'est codé : J3-73 (c) n'est pas jugé. L'avant-goût (§ 5.2) et la migration de
  faim (rayon ≈ 19,7 au plus sur 42) ne montrent aucune sortie sans `deplacerCoeur` sur 10 graines.

## 7. Suite complète, vérificateur, registres

- `nice -n 19 npm test` (16 min 55 s réel, sous charge, avec ce rapport et les registres dans l'arbre) : **2 080 essais,
  2 074 passent, 6 échouent**, les six de la dette nommée seuls : n° 427 et 428 (coupe de tronc contournée, vraie
  boucle), 541 (exploration clairsemée), 543 et 544 (les deux famines du tiers lointain), 1960 (« trésor : à deux
  nutriments … base de non-régression prise à 05807ab »). Aucun échec intermittent d'allocation R2. A1 (5, dédale) passe
  sur `dedale.json` (n° 583, 9,5 s sous charge).
- `nice -n 19 npm run verifier` : code 0 (« recalages : 0 lieu livré, 0 clé changée, toutes inscrites » ; « vérification :
  221 fichiers, syntaxe correcte »).
- Registres : `criteres.json` (J3-60, J3-68, J3-70, J3-73, J3-74, J3-84) et `criteres.md` rendu par
  `node tools/verif-j3.mjs --criteres-md` ; `taches.md` (ligne L2-1 ; `node tools/verif-j3.mjs --taches` : ok, aucune
  violation, attente « aucune contre-épreuve inscrite ») ; `batteries/budget.md` (projection écrite avant toute poussée :
  aucune, 0 heure-cœur).
- Relevés versés : `docs/v2/j3/verif-dedale-l2-1.jsonl` (50 lignes) et `docs/v2/j3/arene-dedale-73c-l2-1.jsonl`
  (en-tête, 20 lignes, résumé).
