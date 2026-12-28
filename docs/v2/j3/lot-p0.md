# Lot P0 du jalon 3 : rapport

Lot P0 (cahier du J3, § 7.1, rang 1 ; partie 5 § 8.1 et § 8.2) : tâches P0-1 (recompte de la dette), P0-3 (registres
`taches.md` et `dette.md`, critères J3-111 et J3-112), P0-4 (décision 6 : le plafond de l'acte I ; décision 24 : la liste
du lexique). P0-2, la passe de conception de l'acte I (décision 2 du § 0.8), est faite par un autre agent sur
`essais/lampe-3` ; ce lot n'y touche pas. Tête de départ : `j3` = b63cc08 (fusion du J2 dans v2, PR 3). Toutes les durées
sont mesurées **sous charge** (quatre cœurs partagés, d'autres agents sur la machine) ; elles ne valent pas mesure de coût.

## Ce qui est fait, ce qui ne l'est pas

| Point | État | Où |
|---|---|---|
| Décision 3 : recompte de la dette, `npm test` seul sous `nice -n 19` | fait : 6 échecs, la dette nommée, rien d'autre | § 1 ; dette.md § 1 |
| Décision 3 : dix reprises seules des deux essais R2 (« aucun compilateur », « lier ») | fait : 0 échec sur 10 pour chacun | § 2 |
| Cause probable de l'intermittent R2 et reproduction | fait (lecture du code et reproduction, **sans correction** : C1 la fait) | § 2 ; `tools/repro-r2.mjs` |
| J3-111 : `docs/v2/j3/taches.md` (méthode, une ligne par tâche et par contre-épreuve, première ligne P0) | fait | taches.md |
| J3-112 : `docs/v2/j3/dette.md` (dette de départ du § 0.1, mise à jour du 11/12 ; décision, lot, date de chaque point) | fait | dette.md |
| Essai qui lit dette.md | **non fait, pas demandé** : J3-112 ne l'exige pas (mesure : `npm test`, `verifier`, `construire`, rejeu des journaux, liste des échecs ; seuil au rang P0 : « la dette de départ est inscrite ») | — |
| Décision 6 : `PLAFONDS[1]` = 15, `plafondActeI` retiré, preuve par mutation sur tests/plafond.test.mjs | **fait sur `essais/p0-plafond`, non porté sur `j3`** : les empreintes des parties du Scripté changent, donc arrêt et retour au directeur, comme la consigne le demande | § 3 |
| Décision 24 : liste du lexique, famille par famille, avec les conflits | fait, soumise au directeur ; `lexique.js` **non touché** | lexique-propose.md ; § 4 |
| Décisions 1, 2, 3, 6, 24 du § 0.8 | voir § 5 | § 5 |

## 1. Recompte de la dette (décision 3, J3-112)

Commande, lancée seule sur la machine (aucune arène, aucun autre `npm test` de ce lot) :

```
cd /home/user/plasmode-j3 && nice -n 19 npm test
```

Tête b63cc08, 11/12/2026, 07:16 à 07:29 UTC, **803 s sous charge** (charge 0,00 au départ, celle de `npm test` ensuite) :
**1 472 essais, 1 466 passent, 6 échouent**, 0 sauté, 0 todo, 0 annulé. Les six sont la dette nommée par le § 0.1 du
cahier (décisions 64 d et 31 a à d du J2) : n° 322, 323, 410, 412, 413 (tests/emergence.test.mjs) et 1414
(tests/tresor.test.mjs). Cause, lot et date de chacun : dette.md § 1. L'intermittent R2 n'est pas tombé.

La CI dit la même chose au même commit : run 48734538977 (`j3`, tâche 149811631222) : 1 472 essais, 6 échecs, les mêmes.
Les deux runs de `v2` au même commit : 48734366717 à 6 échecs ; **48734413082 à 7**, le septième étant l'essai R2 n° 1234
« … quand aucun compilateur ne compile boucles (décision 60) » (« 535 passes sans événement sur 590 allouent encore après
la 300e (66688 octets en tout) »). Commande de lecture (seulement l'API REST) :

```
gh api repos/<dépôt>/actions/runs/48734413082/jobs --jq '.jobs[] | [.id, .name, .conclusion] | @tsv'
gh api repos/<dépôt>/actions/jobs/149811216547/logs | grep -E '^.{29}(not )?ok [0-9]+ - |# (tests|pass|fail)'
```

Relevé de la CI sur 83 runs « Vérification » du 10/12 19:07 au 11/12 06:58 (toutes branches ; journaux de chaque tâche
lus de même) : 80 runs à 6 échecs, 3 à 7 (un essai R2 différent chaque fois, vert au run jumeau du même commit) ; avec les
trois runs de b63cc08, **4 runs sur 86** portent l'intermittent. Tableau des runs : dette.md, « L'intermittent R2
d'allocation ».

## 2. L'intermittent R2 (décision 3 ; décision 93 d du J2 ; lot C1)

### Dix reprises seules

Script de la série (dix tours, chaque tour lance les deux motifs l'un après l'autre, seuls, `--test-concurrency=1`) :

```
nice -n 19 node --test --test-concurrency=1 --test-name-pattern='aucun compilateur' tests/structures-moteur.test.mjs tests/alloc-rares.test.mjs
nice -n 19 node --test --test-concurrency=1 --test-name-pattern='\(lier\)' tests/structures-moteur.test.mjs
```

| Motif | Essais par reprise | Reprises | Échecs | Durée d'une reprise (sous charge) | Charge au départ |
|---|---|---|---|---|---|
| « aucun compilateur » | 22 (tous les essais R2 et d'allocation rare qui portent ces mots) | 10 | **0** (220 essais passés) | 124 à 133 s | 1,16 à 2,78 |
| « (lier) » | 1 | 10 | **0** | 6 à 8 s | 1,17 à 2,17 |

Aucun échec en dix reprises seules : l'intermittent ne se montre pas au conteneur quand la machine est calme, comme à la
CI où il tombe une fois sur vingt environ (4 sur 86) et jamais deux fois au même commit.

### Reproduction

`tools/repro-r2.mjs` reprend tel quel le script `PARTIE` de tests/structures-moteur.test.mjs (lu dans le fichier), joue
600 passes avec les drapeaux de l'essai choisi, et ajoute `--concurrent-recompilation-delay=<ms>`, qui retarde le
compilateur de tâche de fond comme le fait une machine chargée :

```
node tools/repro-r2.mjs /home/user/plasmode-j3 distancesSites 100 4
node tools/repro-r2.mjs /home/user/plasmode-j3 empreinte 100 4
node tools/repro-r2.mjs /home/user/plasmode-j3 reconnaitre 100 4
node tools/repro-r2.mjs /home/user/plasmode-j3 aucun <0|15|30|50|100> 2
```

| Essai rejoué | Délai du compilateur | Reprises qui allouent après la 300e passe | Allocation |
|---|---|---|---|
| distancesSites jamais compilée | 100 ms | 4 sur 4 | 264 passes sur 264, 128 à 208 o par passe dès la passe 301 |
| boucle de l'Empreinte ni compilée ni fondue | 100 ms | 4 sur 4 | 264 sur 264, 128 à 208 o |
| reconnaitre jamais compilée | 100 ms | 4 sur 4 | 264 sur 264, 208 à 240 o |
| aucun refus (passe ordinaire) | 0 | 0 sur 2 | 0 o |
| idem | 15 ms | 1 sur 2 | 49 passes × 16 o |
| idem | 30 ms | 0 sur 2 | 0 o |
| idem | 50 ms | 1 sur 2 | 264 passes, 160 o |
| idem | 100 ms | 2 sur 2 | 264 passes, 208 à 240 o |

### Cause probable (lecture du code et sonde ; non corrigée)

Les essais R2 mesurent l'allocation de `passeStructures` entre la 300e et la 600e (ou 1 000e) passe, en supposant que les
fonctions chaudes sont alors optimisées. Quand le compilateur de tâche de fond est en retard (machine chargée : la CI a
deux cœurs, le conteneur en partage quatre), des fonctions chaudes tournent encore en code de base ou interprété après la
300e passe ; toute lecture ou tout retour d'un nombre à virgule (`Float64`) y est alors emboîté, 16 octets par nombre. Une
sonde (`%GetOptimizationStatus` sur les exports des modules des structures à la passe 600, délai 100 contre 0) trouve en
plus non optimisées : `passeStructures` elle-même (installation), `lignesAutres` (autres.js), `empreintes` (lignes.js),
`isthmes` (tissus.js) et les aides de decimaux.js (`auDessous`, `copierF`, `produitQuotient`, `quotientF`,
`quotientProduit` ; `quotientParEntier` marquée pour compilation concurrente). La décision 60 du J2 a rendu robustes les
seules fonctions nommées par les essais ; la signature commune des quatre échecs de la CI (16 o dès la passe 344, puis
80, 112, 144 o… à mesure que les entités croissent) dit qu'un nombre emboîté par entité reste dans une fonction qui n'est
pas encore compilée. Piste pour C1 (non faite ici) : rendre robustes les lieux restants (decimaux.js et les boucles
nommées ci-dessus), ou faire attendre au harnais la fin des compilations de tâche de fond avant la 300e passe ; la seconde
change la mesure et passe donc par le directeur.

## 3. Décision 6 : le plafond de l'acte I (arrêtée, au directeur)

Branche `essais/p0-plafond`, partie de b63cc08, deux commits :

- 3df3ba0 « essai d'abord » : un essai neuf ajouté à tests/plafond.test.mjs (le fichier nommé par la décision ; il ne
  portait jusqu'ici que le plafond d'itérations du solveur, `iterationsMax`, et rien n'y est changé) : `PLAFONDS[1]` vaut
  [15, 0, 0] ; `plafondActeI` n'est plus dans `parametres()` et `parametres({ plafondActeI: 15 })` est refusé ;
  `plafondCoeur` rend `PLAFONDS[1][k]` à l'acte I pour chaque organisme du disque nourri et des quatre lieux de l'acte I,
  0 hors des nutriments du jeu, `Infinity` à l'acte 0, `PLAFONDS[2][0]` à l'acte II ; une table changée en cours d'essai
  (`PLAFONDS[1][0]` = 60) change le plafond rendu. Vu en échec avant le code : `not ok 1`, « la valeur de la table à
  l'acte I », reçu 60, attendu 15.
- 2c1f037 « code » : `PLAFONDS[1]` = [15, 0, 0] dans coeur.js, qui lit la table à tous les actes ; `plafondActeI` retiré
  de parametres.js, de charger.js (un lieu qui le porte encore est refusé, « plafondActeI est retiré »), des quatre lieux
  de l'acte I et de chauffe-objectifs.js ; dans notions.json, la poussée du plafond passe de `plafondActeI` à `acte`.
  Essais refondus, chacun citant son ancienne forme : tresor.test.mjs (J1-27 à 60 se juge en posant `PLAFONDS[1][0]` = 60
  le temps de la partie, au lieu du paramètre ; J1-27 à 15 renommé « (PLAFONDS[1], 15 S) »), donnees-lieux.test.mjs (le
  plafond d'un lieu devient celui de la règle de l'acte, et le lieu qui porte encore `plafondActeI` est refusé),
  etat.test.mjs (la liste des interrupteurs perd `plafondActeI`), coeur-repu.test.mjs, lignes.test.mjs, partie.test.mjs
  (commentaire).

Mutations (copie jetable de 2c1f037, motif « décision 6 du J3 ») :

| Mutation | Essai qui échoue | Message |
|---|---|---|
| témoin (sans mutation) | aucun | — |
| M1 : `PLAFONDS[1]` = [60, 0, 0] | décision 6 du J3 (tests/plafond.test.mjs) | « la valeur de la table à l'acte I » |
| M2 : `plafondCoeur` lit `PLAFONDS[2]` à l'acte I | idem | « organisme 1, nutriment 0 » |
| M3 : `plafondCoeur` rend 15 en dur à l'acte I | idem | « plafondCoeur lit PLAFONDS[1] » |

J2-38 et empreintes, avant et après : `tools/plafond-empreintes.mjs` joue le Scripté sur les graines 1 à 10 des quatre
lieux de l'acte I et relève toutes les 6 s l'empreinte complète (`empreinteMonde`) et l'empreinte sans les paramètres des
organismes :

```
nice -n 19 node tools/plafond-empreintes.mjs /home/user/plasmode-j3 > avant.jsonl
nice -n 19 node tools/plafond-empreintes.mjs <copie de essais/p0-plafond> > apres.jsonl
node tools/plafond-empreintes.mjs --comparer avant.jsonl apres.jsonl
```

Résultat : `{"parties":40,"gagneesDesDeuxCotes":40,"ticsEgaux":40,"empreintesSansPEgales":40,"points":2626,
"pointsEmpreinteCompleteEgale":0}` (175 s sous charge, les deux copies en parallèle). **J2-38 tient, 40 sur 40**, aux mêmes
tics (Éveil 1450 1530 1380 1790 1790 1590 1550 1530 1530 1490 ; Détour 6290 × 10 ; Premier contact 4020 3240 2940 3060 3420
3120 3240 2940 4620 2940 ; La lampe 4520 4820 4500 4600 4580 5060 4530 4470 4870 4590, les tics du troisième contrôle
final du J2), et la partie jouée est la même : l'empreinte sans `org.P` est égale à chaque point des 40 parties. Mais
**l'empreinte complète change à chacun des 2 626 points** : `empreinteMonde` hache `org.P` clé par clé, et la clé
`plafondActeI` n'y est plus. La consigne dit de s'arrêter si les empreintes changent : la décision 6 n'est donc pas portée
sur `j3`.

`npm test` entier sur `essais/p0-plafond` (`cd <copie de essais/p0-plafond> && nice -n 19 npm test`, seul, 702 s sous
charge) : **1 473 essais, 1 453 passent, 20 échouent** : les six de la dette (n° 1415 pour le trésor à deux nutriments,
un numéro plus loin à cause de l'essai neuf) et **14 que la décision 6 fait tomber**, en trois groupes :

| Groupe | Essais (n°, fichier) | Cause |
|---|---|---|
| empreintes enregistrées | 70 (tests/arene-j2.test.mjs, lignes des batteries : « J2-32 eveil graine 4 », empreinte 279146790 au lieu de 938309908), 77 (journal J1-01 graine 1), 675 à 678 (journaux J2-45 de detour, contact, lampe et de la campagne), 813, 814, 815, 817 (J2-45 : journal rejoué, falsifié, campagne, lanceur Node, tests/moteurs-j2.test.mjs) | l'empreinte complète hache `org.P` ; la clé `plafondActeI` n'y est plus |
| sauvegardes anciennes | 685 (tests/jumelle.test.mjs : état de versionEtat 1), 1115 (une sauvegarde du J1 se relit), 1122 (état de version 2 de Premier contact, tests/donnees/sauvegarde-j2-contact-v2.plsm) | « parametres : paramètre inconnu « plafondActeI » » : les sauvegardes du J1 et du J2 portent la clé dans leurs paramètres, et `restaurerPartie` les refuse désormais |
| documentation | 780 (tests/modele.test.mjs : « modele.md : tableau des paramètres et ordre du tic à jour ») | docs/v2/modele.md nomme encore `plafondActeI` |

Le deuxième groupe est plus qu'un changement d'empreinte : sans une lecture qui ignore `plafondActeI` dans les
sauvegardes de version 1 et 2, **les parties sauvegardées au J1 et au J2 ne se relisent plus**.

Ce qui reste à décider : voir « Au directeur ».

## 4. Décision 24 : la liste du lexique

`docs/v2/j3/lexique-propose.md` donne, famille par famille de `LEXIQUE` (src/interface/textes/lexique.js), les mots que
le § 5 du cahier fait paraître à l'écran et qui n'y sont pas encore : Structures (`germe`, `maturité`), Écrans (`Acte I`,
`Acte II`), Commandes et boutons (`Choisir`, `Refaire`), Feuille du bas (`U`), Allèles (`Arborescence`, `Trésor gonflé`,
`Photosynthèse`, `Lenteur`, `Essaimage`, `Paroi commune`, `Canalisation`), et la liste des mots que la décision croit
absents mais que `lexique.js` porte déjà (Besoins, Traces, Troc, Tribut, Pacte, Fusionner, Front commun, Retenue et ses
crans, les organes, Nourrir d'abord, Phage, Sel, Greffe…). Les conflits y sont écrits (§ 3 du fichier). `lexique.js` et
la copie figée `ANNEXE` de tests/lexique.test.mjs ne sont pas touchés : « l'agent la soumet au directeur avant tout
texte ».

## 5. Les décisions du § 0.8 qui touchent P0

| Décision | Ce qu'elle demande à P0 | Fait |
|---|---|---|
| 1 | `j3` part de la tête de `j2` fusionnée dans v2 ; I8 relu, pas rejoué ; dette restante au registre par J3-112 ; J2-60 à J2-63 et la peau datés au plus tard à l'entrée du J4 | `j3` = b63cc08 (fusion du J2, j2 = 61fcf38) ; I8 relu (dette.md § 5) ; dette au registre (dette.md) ; banc daté ≤ entrée du J4, lot B1 (dette.md § 4) |
| 2 | P0-2, passe de conception de l'acte I, sans code dans `j3` | faite par un autre agent sur `essais/lampe-3` ; inscrite au registre (taches.md) et ses points de dette (dette.md § 2) ; ce lot n'y touche pas |
| 3 | recompter la dette, `npm test` seul ; l'intermittent R2 à part | fait (§ 1 et § 2) ; C1 corrige R2 |
| 6 | `PLAFONDS[1]` = 15, `plafondActeI` retiré, preuve par mutation sur tests/plafond.test.mjs | fait et prouvé sur `essais/p0-plafond` ; **non porté sur `j3`** : empreintes changées, au directeur (§ 3) |
| 24 | une décision au rang P0 sur la liste du § 5, soumise au directeur avant tout texte | liste soumise (lexique-propose.md) ; aucun texte écrit |

## Écarts

- **Décision 6 non portée sur `j3`.** Les essais et le code sont prêts sur `essais/p0-plafond`, mais l'empreinte complète
  des parties change (§ 3) ; la consigne du lot dit de s'arrêter et de rendre au directeur.
- **Le cahier dit « 2 sur 12 runs » pour R2** (décision 93 d du J2) ; le relevé de la CI en compte 3 sur 83, puis 4 sur 86
  avec b63cc08. La fréquence est du même ordre ; le registre porte les runs (dette.md).
- **Décision 93 (c) du J2 et § 0.1 du J3 ne rangent pas J2-33 au même lot** : la décision 93 (c) le met parmi les mineurs
  du premier lot d'interface, le § 0.1 du J3 (qui l'emporte) le met dans P0-2. Le registre suit le § 0.1 (dette.md § 2).
  La source des 2 735 s et le patch de la sonde du cran sont nommés par 93 (c) et absents du § 0.1 : rangés au lot I1.
- **Les six échecs de la dette n'ont aucun lot du J3** : ni le § 0.1 ni le § 7.1 ne leur en donnent un ; le registre les
  porte jusqu'à Z1 (« vide ou arrêtée par le directeur »).
- **Décision 24 :** une partie des mots que la décision dit à ajouter sont déjà dans `lexique.js` ; « U » et « Acte I »,
  nommés par la décision 49 du J2, n'y ont jamais été écrits ; `[Prendre]`, écrit au § 5.1 du cahier, a été renommé
  « Exprimer » par les décisions 49 et 93 (b) du J2.
- **Deux outils de mesure ajoutés sans essai** (`tools/repro-r2.mjs`, `tools/plafond-empreintes.mjs`) : outils de
  diagnostic hors du jeu, vérifiés par `npm run verifier` (syntaxe) et par leur sortie citée ici ; ils ne changent aucune
  règle.

## Mesures

| Quoi | Valeur | Commande |
|---|---|---|
| `npm test` sur b63cc08 | 1 472 essais, 1 466 passent, 6 échouent (la dette) ; 803 s sous charge | `nice -n 19 npm test` |
| CI au même commit | `j3` 48734538977 : 6 échecs ; `v2` 48734366717 : 6 ; `v2` 48734413082 : 7 (R2 n° 1234) | `gh api repos/<dépôt>/actions/runs/<id>/jobs`, puis `…/actions/jobs/<id>/logs` |
| Fréquence de R2 à la CI | 4 runs sur 86 (10/12 19:07 → 11/12 07:15) | idem, sur chaque run « Vérification » |
| R2 « aucun compilateur », 10 reprises seules | 0 échec (220 essais) | `nice -n 19 node --test --test-concurrency=1 --test-name-pattern='aucun compilateur' tests/structures-moteur.test.mjs tests/alloc-rares.test.mjs` |
| R2 « (lier) », 10 reprises seules | 0 échec | `nice -n 19 node --test --test-concurrency=1 --test-name-pattern='\(lier\)' tests/structures-moteur.test.mjs` |
| Reproduction de R2 | 12 sur 12 avec le compilateur retardé de 100 ms ; passe ordinaire 0 sur 2 à 0 ms, 2 sur 2 à 100 ms | `node tools/repro-r2.mjs <racine> <essai> <délai> <reprises>` |
| Décision 6, essai vu en échec | `not ok 1`, reçu 60, attendu 15 | `node --test --test-name-pattern='décision 6 du J3' tests/plafond.test.mjs` (sur 3df3ba0) |
| Décision 6, mutations | 3 sur 3 font échouer l'essai ; le témoin passe | idem, sur une copie de 2c1f037 mutée |
| J2-38 avant et après la décision 6 | 40 sur 40 des deux côtés, mêmes tics | `node tools/plafond-empreintes.mjs` |
| Empreintes des parties du Scripté | sans `org.P` : 40 parties égales ; complètes : 0 point égal sur 2 626 | `node tools/plafond-empreintes.mjs --comparer avant.jsonl apres.jsonl` |
| `npm test` final sur `j3` (d2b3df4 et ce rapport) | 1 472 essais, 1 466 passent, 6 échouent (la dette, mêmes noms) ; 746 s sous charge (11/12, 08:37 UTC, charge 0,82 au départ, 3,23 à la fin). Un premier passage, coupé à 10 min par le délai de l'outil pendant que d'autres agents faisaient tourner des sondes, avait fait tomber en plus « J2-43 b : le tic seul tient son budget d'allocation sur les scènes contact et duelMiroir » (795 128 octets pour 41 940) ; rejoué seul : 2 sur 2 passent ; il n'est tombé dans aucun des 86 runs de la CI relevés | `nice -n 19 npm test` ; `nice -n 19 node --test --test-name-pattern='J2-43 b : le tic seul' tests/perf-j2.test.mjs` |
| `npm run verifier` final | « documents : 6 actes, un épilogue, 23 lieux, tableau des actes à jour » ; « vérification : 185 fichiers, syntaxe correcte » ; code 0 | `nice -n 19 npm run verifier` |

## Au directeur

1. **Décision 6.** `PLAFONDS[1]` = [15, 0, 0] ne change aucune partie (J2-38 40 sur 40 aux mêmes tics, empreinte sans
   paramètres égale partout), mais retirer `plafondActeI` de `org.P` change toutes les empreintes complètes. Trois voies :
   (a) adopter le retrait et refiger, par décision, les journaux et relevés qui portent des empreintes (journaux du J1 et du
   J2, lignes des batteries que tests/arene-j2.test.mjs compare : les 10 essais du premier groupe du § 3), et faire lire
   aux sauvegardes de version 1 et 2 une clé `plafondActeI` ignorée (les 3 essais du deuxième groupe ; sans cela les
   parties sauvegardées au J1 et au J2 ne se relisent plus) ; (b) garder la clé dans `org.P` sans effet (`plafondActeI` lu
   nulle part, valeur 15 figée) pour que l'empreinte et la relecture des sauvegardes restent, au prix d'un paramètre mort ; (c) sortir `org.P` de
   l'empreinte, ce qui change aussi toutes les empreintes. Proposition : (a), en un commit de `j3` qui refige et cite la
   décision. À trancher aussi : le repli « puits éteint » (`plafondActeI` = 120, modele.md) disparaît avec le paramètre ;
   docs/v2/modele.md n'est pas encore mis à jour (cinq passages le nomment).
2. **Décision 24.** La liste de lexique-propose.md, et ses conflits : familles de `germe` et `maturité` ; `Trésor gonflé`
   contre `Trésor`, `Paroi commune` contre le locus Paroi, `Photosynthèse` contre Phototrophe ; `vocation` et `site`, dans
   les mots interdits du carnet mais sans famille ; `U` et `Acte I` de la décision 49 du J2 jamais écrits ; `[Prendre]` du
   § 5.1 contre « Exprimer » ; une famille Allèles distincte des Greffes ou non.
3. **R2.** La cause probable et la reproduction sont au § 2 ; si C1 choisit de faire attendre au harnais la fin des
   compilations de tâche de fond, c'est un changement de mesure qui vous revient.
4. **Les six échecs de la dette** n'ont pas de lot au J3 ; dire si un lot les porte avant Z1 ou si vous les arrêtez à Z1.
5. **Contre-épreuve de P0** : à désigner (taches.md).
