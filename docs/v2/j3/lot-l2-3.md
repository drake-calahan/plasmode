# Lot L2 du J3, tâche 3 : Le dédale, vérification (J3-70, J3-73, J3-74 ; nécessité)

Vérification du Dédale sur le lieu adopté par L2D (cahier du J3, § 0.21, décisions 112 et 114 ; § 0.20, décisions 109 D9
et 111 ; partie 4, § 3.5, § 5 et § 8.1, tâche 3 : « vérification, gradient et nécessité »). Base : `j3` = 64fc1e9 (la
contre-épreuve de L2D). Les données et les règles du lieu ne changent pas. Aucun levier n'est appliqué.

**Tout tient.** `node tools/verif-dedale.mjs --verdict docs/v2/j3/verif-dedale-l2-3.jsonl
docs/v2/j3/arene-dedale-73c-l2-3.jsonl` rend le code 0. Sont jugés J3-68, J3-70, J3-73 (a), (b) et (c) et J3-74, et aucun
critère du lot ne manque (`absents` vide) :
- J3-70 : le Scripté complet gagne 20 graines sur 20 (11 à 30). Le naïf, l'aléatoire et l'inerte n'en gagnent aucune.
- J3-73 : 0 sortie sur 20 dans chacun des trois bras, sur les graines 1 à 20.
- J3-74 : r moyen 0,684 S/s sur les graines 1 à 20.
- J3-68 : le relevé est rejoué à l'identique.
- Le seuil 112 (e) tient encore.

La nécessité du lieu, ce sont les lignes de J3-73 (le § 2.5 dit, sous J3-71 : « Le dédale a ses lignes en J3-73 »). Elle
tient. J3-73 (c) tient, donc le levier 4 n'est pas codé (109 D9).

Publié pour le directeur :
- b1 n'est jamais atteint (0 sur 30).
- b2 est atteint dans 21 parties sur 30 et tenu dans 19. Il n'est jamais rendu.
- Les sorties vont du tic 5 610 au tic 7 100 (médiane 6 190 sur 1 à 10, 6 070 sur 11 à 30).
- Une sortie a lieu après 11:00 (graine 9, tic 7 100), si bien que `--prochain` propose encore le levier 1. Il n'est pas
  appliqué (§ 7).

La tâche 4 (politique écran, `LU`, J3-81) n'est pas faite (consigne).

## 1. Fait

### 1.1 Commits (dans l'ordre, sur `j3`, après 64fc1e9)

| Commit | Rôle | Contenu |
|---|---|---|
| f654707 | essais seuls, vus en échec | `tests/verif-dedale.test.mjs` : (8) bis, le suivi des culs-de-sac (atteint, rendu ; « tenu à la fin » remis à faux, m-a de contre-l2d.md) ; (4) quater, la publication (`publicationDedale`, `--verdict`) |
| 01e9f05 | code | `tools/verif-dedale.mjs` : `suiviCulsDeSac`, `surGisement`, `publicationDedale`, la clé `publication` de `--verdict` ; deux médianes de l'essai (4) quater corrigées (E2) |
| 4f2fe7e | essai seul, vu en échec | `tests/outils-diagnostic.test.mjs` : fumée de `tools/sondes/mutations-l23.mjs` (« Cannot find module ») |
| 0be5773 | code | `tools/sondes/mutations-l23.mjs` (7 mutations, sur le modèle de mutations-l2d.mjs) |
| (ce commit) | relevés, rapport, registres | `docs/v2/j3/verif-dedale-l2-3.jsonl` (130 parties), `docs/v2/j3/arene-dedale-73c-l2-3.jsonl` (40 parties et l'en-tête), ce rapport, `criteres.json` et `criteres.md` (J3-68, J3-70, J3-73, J3-74), `taches.md` (ligne L2, tâche 3), `batteries/budget.md` |

### 1.2 L'outil : le suivi des culs-de-sac et la publication (`tools/verif-dedale.mjs`)

- **`suiviCulsDeSac`**, sur chaque ligne : `{ b1Atteint, b2Atteint, b1Rendu, b2Rendu }`.
  - *Atteint* : le tic de l'événement `gisementAtteint` du joueur (org 1) sur le gisement 1 ou 2. L'événement porte le
    numéro du lieu, mesuré : `{"numero":2, "gisement":2, "x":62, "y":67}` pour b2 placé en (62, 67).
  - *Rendu* : la première fin de pouls (tic ≡ 0 mod 60), après l'atteinte, où aucune cellule du joueur n'est plus sur
    le disque du gisement (`surGisement` : `gisement[i] === numero` et `proprio[i]` = le joueur). Le corps l'a quitté,
    par `rendre`, par une coupe ou par la mort.
  - La ligne `culsDeSac` de L2D (premier tic tenu, tenu à la fin) n'a pas changé. Le motif de la mutation Y2 de
    mutations-l2d.mjs y est toujours (`--verifier` : 14 motifs trouvés une fois).
- **`publicationDedale(lignes)`**, publiée par `--verdict` sous `publication`, sans verdict. On la calcule sur les parties
  du Scripté complet, pour chaque plage de graines entière : livraison (1 à 10), nécessité (1 à 20) et vérification
  (11 à 30). Elle donne :
  - les culs-de-sac, b1 et b2 : `atteints`, `tenus`, `rendus` et `tenusFin` ;
  - `parties` : les parties où un cul-de-sac est atteint, puis rendu ou tenu ;
  - `suivies` : les lignes qui portent le suivi ;
  - les tics de sortie, par graine, avec la médiane, le plus tôt, le plus tard et le nombre de victoires ;
  - la somme des commandes `rendre`.
- **Essai (8) bis.** b2 est placé en (62, 67), sous la goutte. Il est atteint au tic 9 (l'événement, lu par l'essai), puis
  tenu au tic 60. Une coupe de (50, 64) à (74, 64) au tic 70 le sépare du cœur : il est rendu au tic 120, et `b2Fin` vaut
  faux. Sans la coupe, il n'est pas rendu et `b2Fin` vaut vrai. Sous l'inerte, sur le lieu adopté, rien n'est atteint.
  C'est l'essai que demandait le mineur m-a de contre-l2d.md : C3 y est la mutation S4, prise (§ 4).
- **Essai (4) quater.** Il porte sur des lignes fabriquées, sur les graines 1 à 20 et 1 à 10, et sur `--verdict`.

### 1.3 Essais vus en échec

- À f654707 (code de 64fc1e9), `node --test --test-name-pattern='\(8\) bis|\(4\) quater' tests/verif-dedale.test.mjs` :
  0 sur 2. (8) bis échoue sur `suiviCulsDeSac` (`undefined`) ; ses assertions sur `culsDeSac` et sur l'événement passent
  déjà. (4) quater échoue sur « publicationDedale exportée » (`'undefined'`).
- À 4f2fe7e : la fumée de mutations-l23 échoue (« Cannot find module »).
- À 01e9f05 puis 0be5773 : `tests/verif-dedale.test.mjs` passe 18 essais sur 18. Les fumées mutations-l2d et
  mutations-l23 passent, 2 sur 2.

## 2. Les critères (relevé de la tâche 3)

Relevé `docs/v2/j3/verif-dedale-l2-3.jsonl` : Scripté complet (options `garde` et `dehors`, variante `complet` de l'outil)
sur les graines 1 à 30 ; `sansDeplacer` et `autoCoupe` sur 1 à 20 ; naïf, aléatoire et inerte sur 11 à 30. Arène
`docs/v2/j3/arene-dedale-73c-l2-3.jsonl` : novice, `deplacerCoeur` fermé, graines 1 à 20, bras privé et bras muni.

| Critère | Mesure | Seuil | Tient |
|---|---|---|---|
| J3-68 (graines 1 à 10) | 10 victoires sur 10, tics 5 760 à 7 100, médiane 6 190 ; r moyen 0,679 ; G3 tenu dans 10 parties ; `tic100` médian 3 165 ; premier `deplacerCoeur` au tic 1 800 | victoire avant 7 200 sur chaque graine | oui |
| J3-70 (graines 11 à 30) | victoires : Scripté 20, naïf 0, aléatoire 0, inerte 0 | Scripté ≥ 18 ; inerte ≤ aléatoire ≤ naïf ≤ Scripté à une graine près ; inerte 0 ; aléatoire perd ≥ 14 | oui (l'aléatoire perd 20) |
| J3-70, ligne de l'acte (publiée) | le naïf perd 20 sur 20 | « le naïf perd ≥ 6 dans 4 lieux sur 6 » | jugée sur l'acte |
| J3-73 (a) `sansDeplacer` (1 à 20) | 0 sortie ; cœur de départ au plus à 37,2 cellules du centre (graine 15), puis 32,2 ; 20 `finDatee` ; corps à 151 pas (médiane) | le cœur reste dans le disque de rayon 42 | oui |
| J3-73 (b) `autoCoupe` (1 à 20) | 0 sortie ; rayon au plus 31,0 (graine 12) ; 19 `plusDeCoeur`, 1 `finDatee` | idem | oui |
| J3-73 (c) novice privé de `deplacerCoeur` (1 à 20) | bras privé : 0 victoire, avancement au plus 0,841 ; bras muni : 0 victoire, avancement au plus 0,947, jusqu'à 152 pas du cœur | aucune victoire du bras privé | oui |
| J3-74 (graines 1 à 20) | r moyen 0,684 S/s (0,556 à 0,764) ; aucune partie sans pas ; 6 parties à deux cœurs dans la fenêtre (r majorant) ; sur les 14 exactes, 0,687 | moyenne ≥ 0,4 | oui |
| Seuil 112 (e) (graines 1 à 10) | 10 victoires ; médiane 0,860 de la fin ; r 0,679 ; 0 sortie sous les trois bras ; un cul-de-sac tenu dans 8 parties | celui de L2D | oui |

Autres lectures du relevé :
- Sur les graines 11 à 30, le Scripté sort aux tics 5 610 à 6 540, médiane 6 070, avec r moyen 0,682. Le cœur fait 148
  pas en médiane, 112 au moins (graine 12, à deux cœurs dans la fenêtre).
- Le naïf porte le corps jusqu'à la sortie (avance 151 sur 151 au plus, médiane 139), mais jamais le cœur : le rayon du
  cœur de départ va au plus à 32,7. L'aléatoire a une avance au plus de 142 et un rayon au plus de 31,9. L'inerte a une
  avance au plus de 16.
- Commandes du Scripté complet sur les 30 parties : 559 `deplacerCoeur`, 320 `appeler`, 30 `regler`, 30 `pioche` et
  17 `rendre`.

**Reproduction.** Les 30 lignes de `verif-dedale-l2d.jsonl` (complet, `sansDeplacer`, `autoCoupe`, graines 1 à 10) sont
rejouées à l'identique, sur tous leurs champs sauf `secondes` et `essai`. Les 20 lignes de `arene-dedale-73c-l2d.jsonl`
le sont aussi, sauf `temps` (comparaison par script ; § 6).

**Nécessité (J3-71).** Le tableau de J3-71 n'a pas de ligne pour Le dédale (« Le dédale a ses lignes en J3-73 », § 2.5).
Le § 3.5 nomme trois contournements à mesurer : `sansDeplacer`, `autoCoupe` et le novice privé de `deplacerCoeur`. Ce
sont les bras (a), (b) et (c) de J3-73, et aucun ne sort. Le levier 4 n'est pas codé (109 D9 : « le levier 4 n'est pas
codé tant que J3-73 (c) tient. Il est jugé à la tâche 3, sur les graines 1 à 20 »). Il n'est pas jugé nécessaire.

## 3. Les culs-de-sac et les tics de sortie (publication)

`publication` de `--verdict`. Toutes les parties portent le suivi (`suivies` = n). « Parties » : un cul-de-sac atteint,
puis rendu ou tenu.

| Plage | n | b1 : atteint / tenu / rendu / tenu à la fin | b2 : atteint / tenu / rendu / tenu à la fin | Parties | `rendre` | Victoires | Sortie : médiane (plus tôt, plus tard) |
|---|---|---|---|---|---|---|---|
| livraison, 1 à 10 | 10 | 0 / 0 / 0 / 0 | 8 / 8 / 0 / 4 | 8 | 4 | 10 | 6 190 (5 760, 7 100) |
| nécessité, 1 à 20 | 20 | 0 / 0 / 0 / 0 | 15 / 15 / 0 / 7 | 15 | 9 | 20 | 6 115 (5 610, 7 100) |
| vérification, 11 à 30 | 20 | 0 / 0 / 0 / 0 | 13 / 11 / 0 / 5 | 11 | 13 | 20 | 6 070 (5 610, 6 540) |

Tics de sortie par graine (Scripté complet) :
- 1 à 10 : 5 770, 6 130, 6 150, 5 760, 6 440, 6 230, 6 240, 5 900, 7 100, 6 230 ;
- 11 à 20 : 5 910, 5 960, 5 860, 6 100, 5 610, 6 470, 6 150, 6 070, 6 260, 5 730 ;
- 21 à 30 : 6 090, 6 380, 5 770, 6 070, 6 530, 6 190, 5 910, 5 850, 5 990, 6 540.

Lecture :
- **b1 n'est jamais atteint.** Aucune cellule du joueur n'entre dans son disque, dans aucune des 30 parties.
- **b2 est atteint tard**, aux tics 3 699 à 6 179 (médiane 4 949 sur 1 à 30, 4 899 sur 1 à 10). C'est après le premier pas
  commandé du cœur (médiane 1 809) et après la prise de G3 (médiane 3 960). b2 est tenu à la fin de pouls qui suit
  l'atteinte (médiane 4 920), sauf dans les graines 21 et 25, où il est atteint sans être tenu.
- **b2 n'est jamais rendu.** Le corps garde des cellules sur b2 jusqu'à la fin dans les 21 parties où il l'atteint. Dans
  la moitié d'entre elles, b2 n'est plus tenu à la fin (`b2Fin` faux) : ses cellules ne sont plus dans un corps qui porte
  un cœur.
- **Peu de `rendre`** : 17 `rendre` en 15 parties sur 30, au plus 2 par partie (graines 27 et 29) (errata du lot L2, tâche 4,
  décision 115 g ; m-2 de contre-l2-3.md ; forme d'avant : « 17 sur 30 parties »).
- La condition 112 (e) (« atteint, puis rendu ou tenu », lue « tenu » par l'E3 de L2D) tient par « tenu » seul. Le
  « rendu » de la question du lieu (« Que vaut un chemin qui ne mène nulle part ? ») n'est jamais vu (§ 7, D1).

## 4. Mutations (copie jetable, une à la fois)

`nice -n 19 node tools/sondes/mutations-l23.mjs /home/user/l23-mut --json` (copie `git worktree` de 0be5773 ; l'outil
refuse le dépôt lui-même ; 10 s) : **7 sur 7 prises**, et la copie est propre après (`git status --short` vide).

| Mutation | Ce qu'elle casse | Essai qui échoue |
|---|---|---|
| S1 | atteint lu sur le numéro du monde (g + 1) au lieu du numéro du lieu | verif-dedale (8) bis |
| S2 | rendu à l'envers (le corps encore sur le gisement) | verif-dedale (8) bis |
| S3 | rendu sans atteinte | verif-dedale (8) bis |
| S4 | « tenu à la fin » jamais remis à faux (C3 de contre-l2d.md, m-a) | verif-dedale (8) bis |
| P1 | `parties` : un cul-de-sac rendu ou tenu sans atteinte compte | verif-dedale (4) quater |
| P2 | `rendre` non sommé | verif-dedale (4) quater |
| P3 | `publication` absente de `--verdict` | verif-dedale (4) quater |

`node tools/sondes/mutations-l2d.mjs . --verifier` et `node tools/sondes/mutations-l2r.mjs . --verifier` : chaque motif
est trouvé une fois, rien ne manque après le code de cette tâche.

## 5. Écarts

- **E1 — Choix : « rendu »** se lit « le corps a quitté le gisement » : à une fin de pouls après l'atteinte, aucune cellule
  du joueur n'est sur son disque. Un gisement atteint, puis délié du cœur sans être quitté, n'est pas « rendu ». Il peut
  être « tenu », puis ne plus l'être (`b2Fin`). « Atteint » est l'événement `gisementAtteint` (première cellule d'un
  organisme). Le Dédale n'a pas de rivale : c'est donc le joueur.
- **E2 — L'essai (4) quater est corrigé au commit du code** (01e9f05). L'essai d'abord attendait les médianes 6 000 et
  5 550. C'est une faute de calcul de ma part : sans la graine 7, la médiane des 19 tics est le 10e, 6 100, et celle des
  9 tics de 1 à 10 est le 5e, 5 500. La correction est citée dans l'essai, avec l'ancienne valeur. L'essai n'est pas
  affaibli : il attend toujours une valeur exacte.
- **E3 — Les graines 1 à 10 du Scripté complet ont été rejouées**, au lieu de reprendre `verif-dedale-l2d.jsonl` :
  les lignes neuves portent `suiviCulsDeSac`. Elles sont identiques aux anciennes sur les champs communs (§ 2).
- **E4 — Les essais sont joués au conteneur, dans une copie jetable** (`git worktree` de 01e9f05, `/home/user/l23-mesure`,
  retirée après usage), et non en CI sur `essais/dedale-<n>` (partie 4, § 8.4). La consigne le permet (« une copie jetable
  ou une branche essais/** »). 170 parties, environ 6 minutes réelles à deux processus.
- **E5 — Les mutations courent sur des essais nommés** (`--test-name-pattern` : (8) bis ou (4) quater), comme
  mutations-l2d.mjs.

## 6. Mesures (conteneur, 4 cœurs partagés, `nice -n 19`, deux processus lourds au plus, sous charge)

| Quoi | Commande | Valeur (sous charge) |
|---|---|---|
| Relevé, Scripté complet | `nice -n 19 node tools/verif-dedale.mjs --variante complet --graines 1-30 --essai l2-3 --sortie …/a1.jsonl` (copie jetable) | 30 parties, somme des `secondes` 112,1 s |
| Relevé, J3-73 (a) et (b) | `nice -n 19 node tools/verif-dedale.mjs --variante sansDeplacer,autoCoupe --graines 1-20 --essai l2-3 --sortie …/a2.jsonl` | 40 parties ; 96,1 s et 54,1 s |
| Relevé, J3-70 | `nice -n 19 node tools/verif-dedale.mjs --variante naif,aleatoire,inerte --graines 11-30 --essai l2-3 --sortie …/b1.jsonl` | 60 parties ; 97,2 s, 81,2 s et 29,5 s |
| Arène, J3-73 (c) | `nice -n 19 node tools/arene.mjs --lieu dedale --automate novice --fermer deplacerCoeur --critere 73c --graines 1-20 --sortie …/b2.jsonl` | 40 parties ; privé 83,9 s, muni 80,1 s (somme des `temps`) |
| Relevés commis | a1, a2 et b1 mis bout à bout dans `docs/v2/j3/verif-dedale-l2-3.jsonl` ; b2 dans `docs/v2/j3/arene-dedale-73c-l2-3.jsonl` | 130 et 41 lignes |
| Verdict | `node tools/verif-dedale.mjs --verdict docs/v2/j3/verif-dedale-l2-3.jsonl docs/v2/j3/arene-dedale-73c-l2-3.jsonl` | code 0 ; `tient` : j368, j374, j373a, j373b, j373c, j370 vrais ; `absents` vide ; `seuil112.tient` vrai ; `publication` du § 3 |
| Prochain | `node tools/verif-dedale.mjs --prochain docs/v2/j3/verif-dedale-l2-3.jsonl` | `{"action":"essai","levier":"1","donnees":{"brecheC":68,…},"raison":"sortie après 11:00 …"}` (non appliqué, § 7 D2) |
| Reproduction de L2D | script Python au conteneur : lignes de `verif-dedale-l2d.jsonl` et de `arene-dedale-73c-l2d.jsonl` contre les neuves, par (variante, graine) et (bras, graine) | 30 lignes, 0 différence hors `secondes` et `essai` ; 20 lignes d'arène communes, 0 différence hors `temps` |
| Mutations | `nice -n 19 node tools/sondes/mutations-l23.mjs /home/user/l23-mut --json` | 7 sur 7 prises, 10 s réelles |
| Registre des tâches | `node tools/verif-j3.mjs --taches` | ok, 0 violation ; attente « L2, tâche 3 : aucune contre-épreuve inscrite » |
| Calcul total | somme des `secondes` et des `temps` des 170 parties | 634 s, soit 0,18 heure-cœur au conteneur, hors plafond des runs |

Suite complète et vérificateur : § 9.

## 7. Au directeur

- **D1 — La question du lieu n'est posée qu'à moitié.**
  - Mesures :
    - b1 n'est jamais atteint (0 sur 30 ici ; 0 sur 130 dans la sonde de L2D).
    - b2 est atteint dans 21 parties sur 30, tard (médiane 4 949, après G3 et pendant la marche du cœur). Il est tenu
      dans 19 parties et n'est **jamais rendu** (0 sur 21).
    - Le Scripté rend au plus 2 structures par partie.
  - La condition 112 (e) tient par « tenu » (lecture E3 de L2D). Mais le « tu le rends ; le mucus reste » de la
    chronique n'arrive dans aucune partie.
  - Proposition :
    - garder la lecture « tenu » (112 e), et inscrire à l'errata du § 3.5 que la chronique 0:40 à 1:30 (b1) n'est pas
      vue ;
    - si le directeur veut voir le rendu, le mesurer à part, dans une sonde, sans rien adopter : b1 rapproché du chemin
      (données, par le registre), ou l'étape 3 du Scripté qui rend b2 une fois le cœur passé (Choix du Scripté).
  - Rien n'est changé ici.
- **D2 — La sortie après 11:00 et `--prochain`** (D5 de lot-l2d.md, non tranché).
  - Une seule sortie sur 40 passe 6 600 : graine 9, tic 7 100. Sur 11 à 30, la plus tardive est au tic 6 540.
  - `--prochain` propose le levier 1 (« sortie après 11:00 »). Or J3-68, J3-74 et le seuil 112 (e) (médiane ≤ 0,96)
    tiennent.
  - Le levier 1 n'est pas appliqué : le § 3.5 dit « si le Scripté sort après 11:00 » sans dire si c'est sur une partie
    ou sur la médiane.
  - Proposition (celle de L2D) : lire « sort après 11:00 » sur la médiane, ou ne plus proposer le levier 1 quand le
    seuil 112 (e) tient.
- **D3 — J3-74 : r est un majorant dans 6 parties sur 20** (graines 2, 5, 6, 12, 18 et 19 : deux cœurs dans la
  fenêtre). Sur les 14 parties exactes, r moyen vaut 0,687, au-dessus du seuil de 0,4 : le verdict ne change pas. Ce point
  reprend D6 de lot-l2d.md.
- **D4 — La marge de J3-73 (a).** Sous `sansDeplacer`, la migration de faim porte le cœur de départ jusqu'à 37,2 cellules
  du centre (graine 15), pour un disque de 42. Les autres graines restent à 32,2 au plus. Le bras (c) sera rejoué en L8
  avec le novice complet (§ 2.5, J3-73). Si un écart y paraît, il va au registre (J3-84) et rouvre la livraison.
- **D5 — La nécessité du Dédale, c'est J3-73** (pas de ligne propre dans J3-71). Elle tient, et le levier 4 n'est pas
  codé (109 D9). La décision 38 du § 0.8 (`migrationBornee`) reste suspendue.
- **D6 — Restent ouverts de L2D** (non touchés ici) :
  - D1, l'option `dehors` ;
  - D2, les sauts de morceau et de faim (ici, aucun cœur ne sort sans `deplacerCoeur` dans les 40 parties de J3-73 (a)
    et (b) ; ce relevé ne compte pas les sauts par cause, la sonde de L2D le fait) ;
  - D7, le défaut du Scripté dans l'outil ;
  - D8 et m-b de contre-l2d, le levier 1 à y 66 contre 109 D7.
- **D7 — Livraison.** Le dédale n'est pas encore livré au sens du § 5 de la partie 4. Restent la tâche 4 (J3-81, ligne du
  lieu) et la contre-épreuve de cette tâche.

## 8. Non fait

- La tâche 4 de L2 (politique écran, `LU`, J3-81), selon la consigne.
- Aucun levier n'est appliqué. Aucune donnée de lieu ni aucune règle n'a changé, ni le registre « Recalages ».
- Aucune poussée vers `essais/**` ni `batteries/**`, aucun run de CI (E4).
- Aucune commande de notion livrée, donc rien à ajouter à NOTION_DE_COMMANDE (décision 90 e).

## 9. Suite complète, vérificateur, registres

- **Suite complète.** `nice -n 19 npm test`, lancée sur 0be5773 avec les relevés et les registres de ce commit dans
  l'arbre (seul processus lourd ; 862 s réelles, sous charge) : 2 112 essais, 2 106 passent et 6 échouent. Ce sont les
  six de la dette, seuls :
  - 427 et 428 (coupe de tronc contournée, vraie boucle) ;
  - 541 (exploration clairsemée) ;
  - 543 et 544 (les deux famines du tiers lointain) ;
  - 1985 (« trésor : à deux nutriments, … la base de non-régression prise à 05807ab » ; numéro 1984 à L2D, décalé par
    l'essai neuf).

  Aucun échec intermittent d'allocation R2.
- **Vérificateur.** `nice -n 19 npm run verifier` : code 0 (« recalages : 0 lieu livré, 0 clé changée, toutes
  inscrites » ; « vérification : 222 fichiers, syntaxe correcte »).
- Registres :
  - `criteres.json`, rendu dans `criteres.md` par `node tools/verif-j3.mjs --criteres-md` :
    - J3-73 et J3-74 « passe » ;
    - J3-70 « en cours » (la ligne du Dédale tient ; les cinq autres lieux restent) ;
    - J3-68, valeur complétée ;
    - les relevés l2-3 ajoutés.
  - `taches.md` : la ligne « L2, tâche 3 ».
  - `batteries/budget.md` : la projection est écrite avant toute mesure. Aucune poussée, 0 heure-cœur au plafond.
- La copie jetable `l23-mesure` et la copie des mutations `l23-mut` sont retirées (`git worktree remove`).
