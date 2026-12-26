# Seconde contre-épreuve de la tâche L1 du J3 (L1-1)

**Tâche éprouvée.** Il s'agit des corrections de L1 faites après sa première contre-épreuve. Celle-ci (contre-l1.md, commit
69ca9f1) avait rendu « non tenu », pour le majeur D1 et les mineurs m1 à m5.

**Commits des corrections**, dans l'ordre :
- af0aed7 : essai seul, D1 ;
- 8ed1218 : code, D1 ;
- b63c935 : essais seuls, m1 à m3 ;
- faa57cb : essais, l'avancement de sortie et la fumée de la sonde ;
- ee9cef7 : la sonde, 19 mutations ;
- 7354394 : le rapport (lot-l1.md § 6 points 12 à 15, et § 8) et les registres.

`git diff --stat 69ca9f1 7354394` montre un seul fichier de code changé : `src/logique/lieux/objectifs-acte2.js`.

**Cadre.** Décision 70 (f) du § 0.10 et décision 87 du § 0.14 : une tâche corrigée est contre-éprouvée de nouveau avant
la suivante. L1 vient avant A1.

**Agent.** L'agent des contre-épreuves. Il n'a écrit aucun commit de L1.

**Copies de travail** (`git worktree add --detach`, toutes retirées à la fin) :
- /tmp/contre-l1-b, à 7354394 : la copie propre, pour npm test, verifier et les sondes ;
- /tmp/contre-l1-b-af : copie jetable, posée tour à tour à af0aed7, faa57cb et ee9cef7, pour l'ordre de l'essai et du code ;
- /tmp/contre-l1-b-mut, à 7354394 : copie jetable pour les mutations, appliquées une à la fois. Après chaque passage, le
  fichier est rendu, et `git status` est resté vide.

Les sondes de cette contre-épreuve sont gardées hors du dépôt, au scratchpad de la session :
- `contre-l1/sonde-sortie.mjs` et `contre-l1/sonde-bloc.mjs`, celles de la première contre-épreuve ;
- `contre-l1-b/sonde-sortie-b.mjs` et `contre-l1-b/mut-b.mjs`, neuves.

Selon la décision 81 (b), les sondes d'une contre-épreuve ne sont pas tenues d'aller au dépôt.

**Pièces lues** :
- le cahier du J3 : § 0.14, § 0.13, § 0.12, § 0.11 et § 0.10 (décisions 66 à 87), partie 4 § 2.4 (table des objectifs,
  avancement), J3-62, et § 3.5 (Dédale) ;
- contre-l1.md ;
- lot-l1.md § 6 et § 8 ;
- taches.md ;
- les diffs de 69ca9f1..7354394, ligne à ligne.

Toutes les durées sont prises **sous charge** : 4 cœurs partagés, `nice -n 19`, au plus 2 processus lourds à la fois.

**Verdict : tenu.**
- **D1** : corrigé et reproduit. La sonde de la contre-épreuve rend maintenant « enCours » avec la coupe. L'essai neuf
  échoue au code d'avant, et chacun de ses trois cas l'attrape à lui seul. La victoire tombe quand le cœur sort vraiment
  du disque.
- **m1 à m3** : couverts. Les trois mutations qui survivaient sont prises.
- **Refus de m4 et m5** : justifiés. m4 ne se corrige pas sans pousser de force sur j3. Pour m5, la première
  contre-épreuve renvoyait elle-même le point au branchement de la partie 5. Aucune décision de 66 à 87 ne tranche ces
  deux points.
- **Sonde de l'auteur** : 19 mutations sur 19 prises. Sur mes neuf mutations, sept sont prises. B7 est équivalente. B3
  survit et devient le seul défaut neuf, **n1** (mineur, voir le § 4).

Aucun défaut bloquant ni majeur ne reste.

## 1. Suite, vérificateur, registres

| Point | Commande | Constat | Verdict |
|---|---|---|---|
| Suite complète | `time nice -n 19 npm test` à 7354394 | 1 812 essais : 1 806 passent, 6 échouent, 0 annulé, 0 sauté, 0 todo. Les six échecs sont la dette nommée : n° 390 et 391 (coupe de tronc contournée, vraie boucle), 500 (exploration clairsemée), 502 et 503 (famines du tiers lointain, 5 et 20 graines), 1715 (« trésor : à deux nutriments … base de non-régression prise à 05807ab »). Aucun intermittent R2. Durée : 12 min 47 s de mur, 36 min 3 s de processeur | tenu |
| Compte | même sortie | 1 812 = 1 807 (contre-l1.md) + les cinq essais neufs : un dans af0aed7, trois dans b63c935, un dans faa57cb | tenu |
| Vérificateur | `nice -n 19 npm run verifier` | « recalages : 0 lieu livré, 0 clé changée, toutes inscrites » ; « vérification : 199 fichiers, syntaxe correcte » ; code 0 | tenu |
| Registre des critères | `node tools/verif-j3.mjs --registre --cahier <cahier du J3>` | ok, 114 critères : 7 passe, 9 en cours, 98 à faire | tenu |
| Registre des tâches | `node tools/verif-j3.mjs --taches` à 7354394 | ok, aucune violation. Deux attentes : P0-2, et L1-1 (contre-épreuve « non tenu »), que lève la ligne de cette contre-épreuve | tenu |
| CI de 7354394 | `gh api repos/…/actions/runs/<id>/jobs`, puis `actions/jobs/<id>/logs` | Runs 48998449164 (push) et 48998454806 (pull_request), jobs 150709149737 et 150709167617 (« verifier »). Dans chacun : 1 812 essais, 1 806 passent, 6 échouent, les mêmes six de la dette (n° 390, 391, 500, 502, 503, 1715). Conclusion « failure », due à ces six seuls | tenu |
| Essais retirés | `git diff 69ca9f1 7354394 -- tests \| grep '^-'` | Trois lignes ôtées seulement. (1) Un import élargi (`nouveauCoeur`) dans deplacer-coeur.test.mjs. (2 et 3) Le commentaire et le titre de la fumée de mutations-l1 : « quatorze » devient « dix-neuf », la liste passe de 14 à 19 identifiants, et la forme d'avant est citée. Rien n'est affaibli | tenu |

## 2. Défauts de la première contre-épreuve

### D1 (majeur) : corrigé, reproduit

**Le défaut était réel.** Avec `src/` de 69ca9f1 posé sur la copie de af0aed7, l'essai neuf échoue :
`node --test tests/objectifs-acte2.test.mjs` donne 8 sur 9, avec le message « coupe en travers du couloir, cœur en
(52, 52) : {"etat":"gagne","tic":20,"cause":"objectif"} 'gagne' !== 'enCours' ». C'est le message du commit af0aed7.

**Chaque cas de l'essai mord seul.** J'ai rejoué le code d'avant en ôtant chaque fois le cas (a) de l'essai, puis aussi le
cas (b). L'essai échoue encore :
- sur (b) : « cellules détachées en travers du couloir : {"etat":"gagne","tic":10,…} » ;
- puis sur (c) : « chemin introuvable au tic 10 : {"etat":"gagne","tic":10,…} ».

Les trois manières de rendre le dehors inatteignable (coupe, cellules détachées, mur) sont donc chacune gardées par une
assertion.

**L'ordre est respecté.** L'essai af0aed7 est commis seul et précède le code 8ed1218 :
`git show --stat af0aed7` ne touche que `tests/objectifs-acte2.test.mjs`. Avec l'objectifs-acte2.js de 8ed1218, le
fichier passe à 9 sur 9.

**La sonde de la contre-épreuve**, à 7354394 (`nice -n 19 node contre-l1/sonde-sortie.mjs /tmp/contre-l1-b`) :

| Cas | Tic 0 | Tic 10 | Tic 20 | Tic 30 | Issue |
|---|---|---|---|---|---|
| avec la coupe en (64, 51)–(64, 53) | cœur (52, 52), d² = 0 | idem | idem | idem | enCours à chaque tic (à 69ca9f1 : gagne au tic 0) |
| `--sans-coupe` | idem | idem | idem | idem | enCours |

**La victoire tombe quand le cœur sort vraiment.** Pour le vérifier, j'ai écrit une sonde neuve,
`contre-l1-b/sonde-sortie-b.mjs` :
- même salle, même couloir ;
- disque de rayon 12 ;
- notion `deplacerCoeur` ouverte ;
- trésor du cœur de départ à 120 ;
- commande `deplacerCoeur` vers (70, 52).

Le cœur marche dans le couloir. Sa cellule passe hors du disque au tic 130, en (65, 52), avec d² = 169 > 144. L'issue est
`{"etat":"gagne","tic":130,"cause":"objectif"}`, au même tic. La victoire suit donc la position du cœur, au tic
d'évaluation près.

**Le code.** J'ai lu le diff de 8ed1218 :
- `horsDisque` porte la règle du § 2.4 (dx² + dy² > rayon²).
- `evaluerActeII` décide la victoire par `horsDisque(H.cellule, …)` avant tout parcours.
- `longueurSortie` ne s'arrête qu'aux murs, et ferme une diagonale si l'une de ses cases de coin est un mur. Elle rend −1
  sans chemin. L'avancement vaut alors 0, et `preparerActeII` borne L0 à 0.
- `longueurSortie` n'a pas d'autre appelant :
  `grep -rn longueurSortie src tools tests` ne trouve que objectifs-acte2.js et les motifs de la sonde. Le −1 ne peut donc
  pas être lu comme « le plus court » ailleurs.

**Le registre suit.** La ligne J3-62 de criteres.json et criteres.md est repassée à « en cours ». C'était l'attendu de la
contre-épreuve.

**Mutations de D1** : voir le § 3.

### m1 : deux sels de suite, couvert

L'essai « J3-61 (4, 7) : deux interventions 2 de suite… » est ajouté dans b63c935, un commit d'essais seuls.

Ma mutation C8 sur la copie de 7354394 : la repose ôtée de `retirerSelPose`, par `if (false) poserSel(...)`. Elle donne
1 échec sur 13, et c'est cet essai qui échoue. Elle survivait aux essais de fde843c (0 sur 11, contre-l1.md). L'essai passe
au code, qui n'a pas changé : le code était juste, et il manquait l'essai.

### m2 : Pertes de l'autodigestion, couvert

L'essai « J3-61 (1) : la perte d'autodigestion entre aux Pertes de l'organisme, et aux Pertes du délié pour une cellule
déliée seulement » est ajouté dans b63c935.

Ma mutation C11 (`cu.pertes[k] += q` ôté de sel.js) donne 1 échec sur 13, sur cet essai.

La ligne « Autodigestion » propre est portée au directeur, au § 6 point 14 de lot-l1.md, avec une proposition : un cumul
`autodigestion[k]` compté dans les Pertes, à mesurer d'abord sur les journaux du J2. C'est ce que la contre-épreuve
demandait (« le directeur tranche »).

### m3 : pas bloqué par un autre cœur, et deux choix, couvert

L'essai « J3-83 (4, 5) : un pas bloqué par un autre cœur sur la case suivante attend et ne coûte rien ; la case
libérée… » est ajouté dans b63c935.

Ma mutation C4 (le prix pris avant `if (occupe) continue`) donne 1 échec sur 7, sur cet essai. Les deux choix sont inscrits
au § 6 de lot-l1.md :
- point 12 : un pas bloqué attend sans rien coûter ;
- point 13 : une seule annonce par ronde, le sel ou l'antibiotique remplaçant la lampe au niveau 2 ou plus.

### m4 : essais refondus dans des commits de code, refus justifié

**Le constat tient.** `git show --stat` le montre toujours : 1a9b119, ed1f04e et 98a4651 touchent `tests/`.

**Le refus est justifié.** Corriger m4 demanderait de réécrire l'historique de j3. Or la règle de travail interdit toute
poussée forcée sur j3. Aucune décision de 66 à 87 ne traite ce cas : la seule exception écrite du registre est celle de
P0, à la décision 69 (f).

**Ces corrections respectent la méthode.** Leurs refontes d'essais sont toutes dans des commits d'essais seuls :
- af0aed7, `--stat` sur tests/ seulement ;
- b63c935, de même ;
- faa57cb, de même.

La refonte de la fumée dans faa57cb a été vue échouer avant la sonde. À faa57cb,
`node --test --test-name-pattern=mutations-l1 tests/outils-diagnostic.test.mjs` donne « not ok 1 … - 'S61f' ». À ee9cef7,
il donne 1 sur 1.

**Reste au directeur** : inscrire ou non une exception au registre des tâches, comme pour P0.

### m5 : bloc du J2 reconnu à la longueur de la vue, refus justifié

**Le constat tient.** `node contre-l1/sonde-bloc.mjs /tmp/contre-l1-b` rend :
- « vue de 58 octets : relu, rang 0, graine 77 » ;
- « vue de 74 octets : RangeError « campagne : version 0 du bloc de l'acte II (1) » ».

**Le refus est justifié.** La première contre-épreuve écrivait elle-même « à trancher par la partie 5 au branchement ». Le
cahier ne fixe pas le format du bloc au-delà de 58 octets : la partie 4 § 4 en fait un « contrat avec la partie 5 pour le
bloc de sauvegarde, qui passe au-delà de 58 octets ». L1 ne branche pas ce bloc (lot-l1.md § 3).

La proposition de l'auteur va au directeur, au § 8.4 de lot-l1.md : la version du conteneur PLSM choisit le format et le
passe à `lireBlocCampagneII` par une option explicite. Aucun effet aujourd'hui.

## 3. Mutations

### Sonde de l'auteur

`nice -n 19 node tools/sondes/mutations-l1.mjs /tmp/contre-l1-b-mut`, lancé depuis la copie propre. La sonde refuse d'être
lancée depuis la copie qu'elle mute : elle rend le code 2, comme le veut son usage.

Résultat : **19 sur 19 prises**, en 1 min 4 s de mur sous charge, code 0. Les nombres sont ceux du § 8.3 de lot-l1.md :

| Mutations | Échecs, dans l'ordre |
|---|---|
| S61a à S61g | 1, 1, 1, 2, 2, 1, 1 sur 13 |
| O62a à O62g | 2, 1, 1, 2, 1, 1, 1 sur 10 |
| D83a à D83e | 1, 1, 2, 1, 1 sur 7 |

### Mes mutations

Script `contre-l1-b/mut-b.mjs`, sur /tmp/contre-l1-b-mut à 7354394, une mutation à la fois. Le motif est unique dans son
fichier, et le fichier est rendu après chaque passage.

| Id | Mutation | Essais | Résultat |
|---|---|---|---|
| B1 | sortie : l < 0 (aucun chemin) lu comme une victoire | objectifs-acte2 | 1 sur 10, prise (« J3-62 (1, 4) : sortie se décide par la position… ») |
| B2 | `horsDisque` : d² ≥ rayon² au lieu de d² > rayon² | idem | 2 sur 10, prise |
| B3 | `longueurSortie` : les cases de coin d'une diagonale ignorées (seul `mur[j]` ferme) | idem | **0 sur 10, survit** (n1) |
| B4 | avancement calculé avec l = −1 (garde `l >= 0` ôtée) | idem | 1 sur 10, prise |
| B5 | `longueurSortie` : une case d'un autre propriétaire barre le pas | idem | 2 sur 10, prise |
| B6 | victoire par la position ôtée | idem | 2 sur 10, prise |
| B7 | L0 sans `Math.max(0, …)` | idem | 0 sur 10. **Équivalente** : L0 = −1 et L0 = 0 donnent tous deux `E.l0 > 0` faux, donc un avancement de 0 |
| C4 | prix pris avant la case occupée | deplacer-coeur | 1 sur 7, prise |
| C8 | repose du sel actif ôtée | sel-habituation, laborantin-acte2 | 1 sur 13, prise |
| C11 | perte d'autodigestion hors des Pertes | idem | 1 sur 13, prise |

## 4. Défaut neuf

| Id | Gravité | Fichier | Constat | Reproduction | Attendu |
|---|---|---|---|---|---|
| n1 | mineur | tests/objectifs-acte2.test.mjs | Aucun essai ne garde la fermeture d'une diagonale par un mur de coin dans `longueurSortie`. Le commit 8ed1218 et le § 8.1 de lot-l1.md l'annoncent pourtant (« comme le BFS à diagonale fermée du Dédale, § 3.5 »). La mutation B3 survit. Il n'y a d'effet que sur l'avancement (le score sans victoire et le guide du novice), pas sur la victoire : un chemin à travers un coin de mur serait compté plus court que le pas du cœur, que `ouverte()` ferme | Dans objectifs-acte2.js, remplacer `(mur[j] \| mur[i + pasX[d]] \| mur[i + pasY[d]]) !== 0` par `mur[j] !== 0`, puis lancer `node --test tests/objectifs-acte2.test.mjs` : 0 échec sur 10 | Un essai avec un passage en diagonale entre deux murs de coin : L compte le détour, et B3 est prise. Il peut se faire au lot A1 ou avec le Dédale (L2), avant que J3-62 repasse à « passe » |

**Remarque, sans défaut.** L'essai de faa57cb (« l'avancement de sortie se mesure entre les murs… ») passe dès son
commit, car il vient après le code 8ed1218. L'auteur le dit dans le message du commit. L'essai vise O62g, qu'aucun essai
d'af0aed7 ne prenait : au cas (a), le cœur est au centre et l'avancement vaut 0 avec ou sans coupe. Sous O62g, il échoue
(1 sur 10), ce que j'ai rejoué par la sonde de l'auteur.

## 5. Au directeur

- **J3-62** : D1 est corrigé et tenu par cette contre-épreuve. La ligne J3-62 de criteres.json peut repasser à « passe »,
  par la tâche qui suit, avec n1 noté. Ou bien elle reste « en cours » jusqu'à l'essai de n1 : c'est au directeur de le
  dire.
- **Point 15 du § 6 de lot-l1.md**, à ratifier. Sans chemin vers le dehors, l'avancement vaut 0, et l'objectif reste en
  cours, perdu au tic `avant` s'il est donné. Le cahier ne fixe pas ce cas. Les essais (c) et B4 le gardent.
- **Points 12, 13 et 14 du § 6** (m2 et m3) : choix et proposition de l'auteur, à trancher.
- **m4** : l'exception au registre des tâches est à décider. Elle se ferait sur le modèle de la décision 69 (f), avec les
  commits 1a9b119, ed1f04e et 98a4651.
- **m5** : la proposition du § 8.4 de lot-l1.md est pour le lot de la partie 5 qui branchera le bloc.
- **n1** : un essai à écrire (§ 4).
- Rien n'est tiré de la mémoire.
