# Contre-épreuve du lot R9c du J3 : la parade de réponse, la scène tenue corrigée, les restes de R9b

Je suis l'agent des contre-épreuves et je n'ai écrit aucun commit du lot R9c. J'ai suivi la méthode du § 7.1 du cahier
(partie 5 § 8.1) :

- chaque essai et chaque critère porté, rejoués avec les commandes du rapport et les miennes ;
- l'ordre essai/code, relu dans `git log -p` et rejoué dans des copies jetables ;
- les 7 mutations du lot, appliquées une à une ;
- trois mutations à moi (un signe, un ordre, un oubli d'état) ;
- les quatre tables refaites et la table de réponse, recalculées et comparées ligne à ligne à parade-raid.md ;
- la sonde du trésor d'Azur, rejouée et relue ;
- le diff `16d5a0d..9a2b761` (25 fichiers, +1 110 / −31), lu ligne à ligne ;
- la CI de 9a2b761, relue par `gh api`.

Tout a tourné au conteneur (4 cœurs partagés), sous `nice -n 19`, avec au plus deux processus lourds à la fois. D'autres
travaux tournaient sur la machine : la charge relevée va de 0,3 à 5,5. **Tous les temps sont donc sous charge.**

Copies de travail :

- `/tmp/contre-r9c` : copie propre, à 9a2b761, la tête de R9c-1 ;
- deux copies jetables (`git worktree add --detach`), menées de commit en commit : c23d2bd, c076a46, ad74076, 1fc8ae2,
  93df272, 79cb6d2, 2c499e0, 3a7b959, ac9666d, bc590c3, 8927ec7, db12ad3 et 82e36f3 ;
- une copie à 9a2b761 pour les mutations.

**Verdict : tenu.** Chaque critère porté est reproduit, chiffres compris : la parade de réponse (7 sur 10 sous raid), les
tables refaites, 135 (b) à 10 graines sur 10, m2, les exceptions, la suite (seuls les six essais de la dette échouent).
Il ne reste aucun défaut bloquant ni majeur. Je relève trois mineurs (n1 à n3, § 5) :

- n1 : une mutation de signe dans la règle neuve du cœur dans l'anneau survit à tous les essais du raid ;
- n2 et n3 : deux lectures inexactes de la sonde d'Azur dans lot-r9c.md. L'une d'elles porte au directeur une fausse piste
  (§ 6 point 5 (i) du rapport).

## 1. Ordre essai/code (J3-111)

`git log --reverse --stat 16d5a0d..9a2b761` donne 21 commits. Chaque message finit par les deux lignes de rigueur (21 sur
21), et aucun autre identifiant de modèle n'y paraît. Chaque essai précède son code, et je l'ai vu échouer avant ce code,
puis passer après :

| Essai | Code | Avant le code | Après le code |
|---|---|---|---|
| c23d2bd (139 f) | c076a46 | 2 sur 2 en échec (« 74 (a) », liste refondue, et « 139 (f) ») | 2 sur 2 |
| e9ebcaa, 52a0e6f, 6ea54e9, 1fc8ae2 (139 c) | 93df272 | à 1fc8ae2 : 3 échecs sur 8 : « graine 1 : coeurAffame du joueur au tic 179, avant t_A 602 » ; 134 (1) « graine 1 {"tenu":true} tic 302 » ; « graine 1, cœur en (20, 18) : le côté isolé (1,2) » | 8 sur 8 |
| 79cb6d2 (139 b) | 2c499e0 | 2 sur 2 en échec (l'essai et la fumée `--reponse`) | 2 sur 2 |
| bc590c3 (fumée, 139 e) | 8927ec7 | 1 sur 1 en échec (« Cannot find module ») | 1 sur 1 |
| 3a7b959 (135 b) | ac9666d (aide) | 2 sur 2 en échec (« sceneTrocPropose (tests/aides/troc.mjs) ») | 2 sur 2 |
| ad74076 (A2 10) | aucun : l'essai passe au code | voir § 3.1 (T1, T1b) | 2 sur 2 avec A2 (7) |
| db12ad3 (fumée) | 82e36f3 | 1 sur 1 en échec | 1 sur 1 |

- Les refontes avant le code (52a0e6f, 6ea54e9, 1fc8ae2) citent leur forme d'avant. La refonte de la fumée
  raid-tenue-r9b (1fc8ae2) admet `uRaid` null avec la parade complète. Ce n'est pas un affaiblissement gratuit : je l'ai
  rejouée, `raid-tenue-r9b --graines 1-3 --tenue --json` rend `uRaid` 322,33 / 321,28 / 322,18 sans parade, `null` avec
  `complete`, et le cœur reste en (12, 18) au tic 602.
- 52a0e6f a été amendé localement (le reflog dit « commit (amend) », à 10:43), avant les commits qui le suivent.
- `node tools/verif-j3.mjs --taches` à 9a2b761 : ok, aucune violation. En attente : P0-2 (d'avant) et la contre-épreuve
  de R9c-1 (celle-ci).

## 2. Critères portés

### 2.1 139 (f), les exceptions

Les deux entrées `8e19753` et `5faa212`, règle « essai refondu après le code », décision « 139 (f) », sont dans
`EXCEPTIONS_TACHES`. L'essai vérifie l'historique : code ancêtre de la refonte, et refonte qui ne touche que `tests/`.
Rejoué : vu échouer à c23d2bd, passe à c076a46 (§ 1).

### 2.2 139 (a), l'en-tête de J3-34 (b)

L'en-tête de `tests/parade-raid.test.mjs` nomme le Choix R9b-2, adopté par 139 (a), dit que 133 (b) n'est pas faite et
que J3-35 reste tel qu'écrit. Le commentaire « plus rien à viser » (n2 de contre-r9b) est corrigé, et sa forme d'avant est
citée. Pour n1 de contre-r9b : l'essai passe toujours sous R9b-2, mais ce Choix est désormais tranché.

### 2.3 139 (c), la scène tenue corrigée et le cœur dans l'anneau

- **Scène.** L'essai « J3-34 (b), décision 139 (c) » passe à 9a2b761 (suite complète). À 1fc8ae2, avec la scène d'avant,
  il échoue sur la faim du cœur au tic 179 (§ 1). Le changement de `sceneRaid` ne vaut que sous `tenu` :
  `rayon: tenu ? O.r : 3` et `richesse: tenu ? 6 : 3`. Aucun lieu n'est touché, et aucun fichier de
  `src/logique/lieux/` n'est dans le diff.
- **Règle.** `relierCoeursOtes` (carmin.js) et la règle recopiée (`pontAttendu`, `coteIsoleReference`) lisent la même
  chose : une recherche par couches à travers les cellules ôtées, jusqu'à la première couche qui touche une cellule non
  ôtée. J'ai écrit ma propre sonde (scratchpad, `sonde-anneau.mjs`) : sceneRaid tenue au tic 601, cœur posé en
  (x, 18) pour x de 16 à 44, graines 1, 2 et 5. Le Pont vu va de x = 20 à x = 43. Le code et la règle recopiée donnent
  [2] (la salle est isolée) jusqu'à x = 29, et [1] à partir de x = 35, aux trois graines. Ils sont égaux partout.
- **Tables refaites**, recalculées à 9a2b761 et comparées ligne à ligne (diff vide) à parade-raid.md :
  - `--table` et `--litterale --table` : identiques aux deux premières tables (scène de base) ;
  - `--tenue --litterale --table` : identique à la table littérale tenue de R9b (1 min 12 s) ;
  - `--tenue --table` : identique à la table « Scène tenue corrigée » (1 min 7 s). Seules `contrePoussee` et `deux` y
    diffèrent de la table tenue de R9b (+300, pertes 10 à 12), comme le dit le rapport.

### 2.4 139 (b), la parade de réponse

`nice -n 19 node tools/parade-raid.mjs --reponse --table` (58 s murales) : **identique** à la table publiée, ligne à
ligne. `aucune` 0 sur 10 ; `contrePoussee` et `deux` 1 sur 10 (graine 4) ; `contreMorsure` 0 ; **`secondChemin` 7 sur 10**
(graines 1, 3, 5, 6, 8, 9, 10) ; `complete` 7 sur 10. Avec `--reponse --json` : 60 parties, **0 refus** de commande du
joueur, et les 7 sauvetages du second chemin sont des `raidFini` à `sauve` vrai (issue « sauvé »), donc sous un raid. Le
seuil de 5 sur 10 de 139 (b) est atteint, et il n'y a pas d'arrêt.

Le couloir nord ouvert (`nordOuvert`, Choix R9c-3) est une donnée de la scène d'essai. Il n'existe qu'avec `--reponse`, et
l'essai vérifie qu'il est mur sans l'option. Il change la graine 4 même sans être pris : `contrePoussee` y sauve 1 sur 10,
contre 0 sur la scène tenue. Le rapport le dit.

### 2.5 139 (d), la dette et J3-23

- La ligne « J2-12 g étendu » est dans dette.md § 4 (+0,42 à +0,55 ms, échéance au plus tard à l'entrée du J4).
- J3-23 reste « en cours » ; sa note cite 139 (d).
- J3-34 passe à « passe ».
- `node tools/verif-j3.mjs --criteres-md` ne change rien. `--registre --cahier` : ok, 114 critères (22 passent, 56 à
  faire, 35 en cours, 1 échoue).

### 2.6 139 (e), le trésor d'Azur

`nice -n 19 node tools/sondes/tresor-azur-r9c.mjs --pas 300` (3,0 s) :

- seul gisement atteint : le gisement 7 (P, colonie), au tic 9 ;
- lysat au tic 19, repousse 0,00034117 P ;
- crédit 0 / 0 aux deux graines ;
- puits ouvert 1 / 9 tics (graine 2) et 0 / 0 (graine 6) ;
- morts aux tics 2 267 et 2 087 ;
- aucune cellule sur S.

`--colonie 120,150` : Azur vit, crédit de P 48,005743 et 47,445705, de S 0, demande de 14 à 16 pour une permise de 4.
`--pas 1 --tics 20` : la colonie perd 1,4257 P au premier pouls de relevé (tic 10), puis 0,5743 (tic 20). C'est la somme
des chiffres par tic du rapport (0,325 + 0,319 + 0,315 + 7 × 0,0667). Ces chiffres-là viennent d'un script du scratchpad,
non versé, mais leur somme se recoupe. Rien n'est changé dans `src/` pour (e). Deux lectures du § 3 de lot-r9c.md sont
inexactes : voir n2 et n3.

### 2.7 139 (g)

- **135 (b)** : les deux essais sur `sceneTrocPropose` passent, avec une proposition à chacune des graines 1 à 10, et la
  mutation P1 les fait échouer (§ 3.1). Les essais à 6 graines sur sceneTroc sont gardés tels quels.
- **m2 de contre-a2** : A2 (10) passe à ad74076. Dans une copie jetable : sous T1 (tranche non triée), A2 (7) et A2 (10)
  échouent ; sous T1b (tri sur l'acte seul), seul A2 (10) échoue ; sous une mutation à moi (tri sur l'acte, puis la
  rivale), seul A2 (10) échoue. Le rapport le dit : T1 était déjà prise par A2 (7), A2 (10) ajoute T1b.
- **n3 de contre-r9b** : corrigé dans lot-r9b.md et taches.md, formes d'avant citées. n4 est fait par 139 (c) et n5 par
  139 (f).

### 2.8 « Seuls les six de la dette échouent »

- `nice -n 19 npm test -- --test-concurrency=2` à 9a2b761 : **2 378 essais, 2 372 passent, 6 échouent**, et ce sont
  les six de la dette : 474 et 475 (coupe de tronc contournée, vraie boucle), 594 (exploration clairsemée), 596 et 597
  (famines du tiers lointain), 2210 (« trésor : à deux nutriments … base de non-régression prise à 05807ab »).
  21 min 15 s murales, 65 min 57 s de processeur, sous charge. Aucun intermittent R2.
- `npm run verifier` : code 0 (227 fichiers, syntaxe correcte).
- CI de 9a2b761 (workflow Vérification, run 49531135882, job 152495433429), journal lu par `gh api` : `# tests 2378`,
  `# pass 2372`, `# fail 6`, les mêmes six (474, 475, 594, 596, 597, 2210). Ce run est la vérification automatique de la
  poussée. Le rapport dit « 0 run » pour les poussées vers essais/** et batteries/**, et aucune n'est faite.
- `git ls-remote origin refs/heads/j3` = 9a2b761.

## 3. Mutations

### 3.1 Celles du lot

`nice -n 19 node tools/sondes/mutations-r9c.mjs /tmp/c9c-mut` (copie de 9a2b761), une à la fois, 33,3 s murales :
**7 sur 7 prises**, avec les mêmes essais que le rapport. C1 est prise par raid « 139 (c) ». C2 est prise par parade-raid
« 139 (c) ». R1 et R2 sont prises par parade-raid « 139 (b) ». P1 est prise par rivales-matiere « 135 (b) ». T1 et T1b sont
prises par A2 (10). La copie est rendue propre (`git status` vide).

La mutation nommée par l'essai 139 (c) (« la recherche qui part du seul cœur, ôté », la forme d'avant) est C1 : prise.

### 3.2 Les miennes

| Id | Genre | Mutation (carmin.js, `relierCoeursOtes` / `coteIsole`) | Essais joués | Résultat |
|---|---|---|---|---|
| M1 | signe | `if (oteM[j] === m) file[fin++] = j; else ds[ng++] = j;` → `!==` (les départs pris dans l'anneau, la recherche poursuivie hors de lui) | raid « 139 (c) », raid-cout « 134 (1) » ; puis raid, raid-cout, parade-raid, rivales-instantane, rivales-matiere entiers (35 essais, 2 min 45 s) | **survit** : 35 sur 35 passent (n1) |
| M2 | ordre | `relierCoeursOtes` appelée après le jugement des cellules salies, et non avant | raid « 139 (c) », raid-cout « 134 (1) » | prise : 2 échecs sur 3 (134 (1) sur sceneRaid, 139 (c)) |
| M3 | oubli d'état | `const b = ++T.b;` → `const b = T.b;` dans `relierCoeursOtes` (la marque de visite non renouvelée) | idem | prise : 1 échec sur 3 (139 (c)) |

Pourquoi M1 survit. Ma sonde (`sonde-anneau.mjs`, sur la copie mutée) montre ceci. Sous M1, le côté isolé reste juste
quand le cœur est à moins de deux pas d'une cellule non ôtée : en (16, 18), (18, 18), (20, 18), (40, 18), (42, 18) et
(44, 18). Ce sont les positions de l'essai (20, 18), (15, 18) et (42, 18). Il devient faux plus loin dans l'anneau : en
(22, 18), (25, 18), (29, 18) et (35, 18), la copie mutée rend [1, 2], tout le corps isolé, là où le code et la règle
recopiée rendent [2] ou [1], aux graines 1, 2 et 5. Le cœur de la règle neuve, la recherche à travers plusieurs couches
ôtées, n'est donc gardé par aucun essai.

## 4. Lecture du diff (16d5a0d..9a2b761, 25 fichiers, +1 110 / −31)

- **src/logique/rivales/carmin.js** (+48) :
  - `relierCoeursOtes` ne lit que l'état logique (`proprio`, `voisin`, `mur`, `pasX`, `pasY`, les cœurs) et les tableaux
    de travail de `travailRaid`. Elle n'alloue rien : `file`, `ds`, `vuB` et `statut` sont réutilisés.
  - `ds` est écrasé après le calcul des intervalles, et rien ne le relit ensuite dans `coteIsole`.
  - La marque `statut = 2m + 1` est celle qu'`atteinteSansPont` lit déjà.
  - `T.visites` compte ses parcours, et 134 (3) passe toujours.
  - Aucune règle hors du Choix R9c-2 déclaré.
- **src/logique/scenes.js** (+19 / −1) :
  - le gisement de S de `sceneRaid` ne change que sous `tenu` (rayon O.r, richesse 6) ;
  - `nordOuvert` ouvre le couloir sans le donner au joueur, et lève une RangeError s'il n'est pas un booléen ;
  - la scène de base est inchangée : ses deux tables sont identiques (§ 2.3).
  Ce sont des données de scènes d'essai, déclarées en Choix R9c-1 et R9c-3. Aucun lieu n'est touché.
- **tests/aides/** : `pontAttendu` et `coteIsoleReference` reçoivent la même règle, marquée comme ajout. `jouerReponseRaid`
  soumet trois Appels d'étendue à t_A + 1 et ne lit que le monde logique. `sceneTrocPropose` vide la provision de P
  d'Azur avant le premier tic (état déclaré).
- **tools/** :
  - `parade-raid.mjs` : `--reponse` exclut `--tenue` et les lignes hors de PARADES_REPONSE (code 2, fumée), et relève les
    refus ;
  - `verif-j3.mjs` : deux entrées gelées ;
  - deux sondes, l'une et l'autre avec leur fumée.
- **Aucun essai affaibli en silence.** Les trois refontes citent leur forme d'avant. La seule assertion relâchée, `uRaid`
  null admis dans la fumée raid-tenue-r9b, est justifiée et vérifiée (§ 1).
- **Aucune lecture de l'état logique par l'écran** : le lot ne touche ni `src/jeu/` ni `src/interface/`.
- **Aucun relevé recopié sans mesure** : chaque table publiée est recalculée à l'identique (§ 2.3, § 2.4), et les
  chiffres de la sonde aussi, sauf les deux lectures de n2 et n3.
- **Les documents** ne nomment personne et aucun appareil. Le seul chemin local cité, une copie jetable sous un dossier
  générique, est celui d'une commande.

## 5. Défauts

Aucun bloquant, aucun majeur.

- **n1** (`tests/raid.test.mjs`, essai « J3-34, décision 139 (c) » ; `src/logique/rivales/carmin.js`,
  `relierCoeursOtes`) : la mutation de signe M1 survit.
  - *Constat.* Inverser `oteM[j] === m` dans la première recherche de `relierCoeursOtes` laisse passer les 35 essais de
    raid, raid-cout, parade-raid, rivales-instantane et rivales-matiere. Les trois positions de l'essai sont toutes à
    moins de deux pas d'une cellule non ôtée.
  - *Reproduction.* Dans une copie de 9a2b761, appliquer M1, puis lancer
    `node --test tests/raid.test.mjs tests/raid-cout.test.mjs tests/parade-raid.test.mjs` : tout passe. Ma sonde, cœur en
    (25, 18) à la graine 1 : la copie mutée rend [1, 2], le code rend [2].
  - *Attendu.* Ajouter à l'essai 139 (c) une position au milieu du Pont, par exemple (25, 18) → [gE] et (35, 18) → [gO],
    vue échouer sous M1. Ajouter M1 à mutations-r9c.
- **n2** (`docs/v2/j3/lot-r9c.md` § 3, résumé, ligne R9c-1 de taches.md) : « φ de S au cœur reste à 0,57 au plus, sous
  phiCoeur (0,6) » est faux à la graine 2.
  - *Constat.* `tresor-azur-r9c.mjs --pas 300 --json` donne, à la graine 2, φ S max 0,7091 (fenêtre jusqu'au tic 2 100, le
    cœur sur 2 cellules), et le rapport compte lui-même 1 tic de puits ouvert en S à cette graine. Le chiffre 0,57
    (0,5725) est celui de la graine 6. Le même tableau compte aussi, à la graine 2, 9 tics de puits ouvert en P (φ P max
    1,04) sans aucun crédit. C'est le fait (ii) que le rapport relève en colonie riche ; il paraît aussi en colonie
    pauvre.
  - *Attendu.* Écrire le maximum par graine, et ne pas conclure « le cœur n'atteint jamais phiCoeur sur S » pour la
    graine 2. La conclusion principale, la colonie vidée en 19 tics, tient.
- **n3** (`docs/v2/j3/lot-r9c.md` § 3 et § 6 point 5 (i)) : le plafond est mal nommé, et la cause de l'extraction des
  tics 0 à 2 est manquée.
  - *Constat.* Le rapport écrit « Récolter, plafond de 2 P par pouls, soit 0,0667 par tic ». Or `CRANS_POULS = [2, 4,
    Infinity]` (retenue.js) : Récolter vaut 4 P par pouls (4/60 = 0,0667), et 2 P est Cueillir. Surtout, la sonde du dépôt
    (`--pas 1 --tics 20`) lit le cran 2 (Piller, sans plafond, `CRAN_DEPART`) après les tics 0 et 1, et le cran 1 à partir
    du tic 2. L'extraction au-dessus de 0,0667 aux tics 0 à 2 vient donc du cran de départ, Piller, et non d'« un défaut
    possible de la première passe de la Retenue ». Le point (i) porté au directeur est une fausse piste.
  - *Attendu.* Corriger le libellé et retirer le point (i), ou le reformuler : Azur part à Piller et passe à Récolter au
    tic 2.

Remarque sans défaut : en colonie riche, le crédit de P est nul dès la fenêtre qui finit au tic 1 600, et non seulement
de 1 800 à 3 000.

## 6. Au directeur

1. **Choix R9c-1, R9c-2 et R9c-3** : je n'ai rien vu qui les contredise.
   - Le code et la règle recopiée sont égaux de x = 16 à x = 44.
   - Les tables de base sont inchangées.
   - Le couloir nord n'existe qu'en réponse.
   - R9c-3 change le terrain de la graine 4 même sans second chemin (1 sur 10 à la contre-Poussée).
2. **J3-34 à « passe »**, comme le rapport. La parade de réponse sauve 7 sur 10 sous raid, ce qui donne à J3-35 (R10) une
   ligne jouable qui ne repose pas sur la lecture « sans raid, relié ».
3. **Azur, point (i) du rapport** : à retirer (n3). Le point (ii) mérite la sonde proposée : crédit nul, puits compté
   ouvert, en colonie riche dès le tic 1 600, et 9 tics à la graine 2 en colonie pauvre.
4. **n1** : un essai de plus (cœur au milieu du Pont) au prochain lot qui touche le raid. Rien ne presse pour R10.

## 7. Budget

Aucune poussée vers essais/** ni batteries/**, aucun run lancé. Environ 1,4 heure-cœur au conteneur, sous charge :

- la suite, 66 min de processeur ;
- les tables, environ 6 min ;
- les essais avant et après le code, et les mutations, environ 10 min.
