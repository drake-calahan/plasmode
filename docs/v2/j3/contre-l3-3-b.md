# Seconde contre-épreuve de L3-3 (après les corrections de la contre-épreuve)

**Tâche éprouvée.** Les corrections de L3-3 (lot L3, tâche 3 « vérification », Carmin) après sa première contre-épreuve
(contre-l3-3.md, commit 3999301, « non tenu » : majeur M1, mineurs m1 à m3). Rapport de l'auteur : lot-l3-3.md § 10.
Commits, dans l'ordre (`git log --oneline 3999301..746716e`) :
- 729885b, registre (M1 : `criteres.json`, `criteres.md`) ;
- 17cb7ad, essais seuls (m1 : `tests/outils-diagnostic.test.mjs`) ;
- cfcfaf1, outils (`tools/sondes/carmin-l33.mjs`, `tools/sondes/mutations-l33.mjs`) ;
- e037969, essai seul (m1, S7) ; 97b1d65, outil (`carmin-l33.mjs`) ;
- ac345ba, rapport et registres (`lot-l3-3.md` § 10, `criteres.json`, `criteres.md`, `taches.md`) ;
- 746716e, rapport seul (`lot-l3-3.md` § 10.6).

`git diff --stat 3999301 746716e -- src` est vide : la logique n'est pas touchée. Dans `tests/`, les trois lignes ôtées
sont la liste des ids de la fumée de `mutations-l33` et deux lignes de l'en-tête de la fumée de la graine 1 ; chacune a
sa forme d'avant citée en commentaire. Aucun essai n'est sauté, renommé ni retiré. Les sept messages commencent par
« v2 : » et finissent par les deux lignes demandées (relu commit par commit).

**Cadre.** Décision 70 (f) du § 0.10 : une tâche corrigée est contre-éprouvée de nouveau avant la tâche suivante.
Décision 144 (b) du § 0.31 : L3 en ses quatre tâches, une par agent.

**Agent.** L'agent des contre-épreuves. Il n'a écrit aucun commit du lot L3.

**Copies** (retirées à la fin) :
- /tmp/contre-l3-3-b, à 746716e (`git worktree add --detach`) : la copie propre (suite, verifier, verif-j3) ;
- au bloc-notes de la session, une copie par `git archive` de 3999301, 729885b, 17cb7ad, cfcfaf1, e037969 et 97b1d65 ;
- /tmp/contre-l3-3-b-mut et /tmp/contre-l3-3-b-mut2, deux copies jetables à 746716e pour les mutations (`git status`
  vide après chaque série).

Mes deux scripts restent au bloc-notes : `muter.mjs` (une substitution, refusée si le motif n'est pas unique, les essais
nommés, puis le fichier rendu) et `releve-mute.mjs` (une mutation de la sonde, puis ses lignes `raid` comparées à celles
de `sonde-carmin-l3-3.jsonl`). Tout a tourné au conteneur (4 cœurs partagés avec la file du J4), sous `nice -n 19`, avec
au plus deux processus lourds à moi à la fois. La charge relevée allait de 1,6 à 6,4 (moyenne sur une minute). **Toutes
les durées sont sous charge.** Une fausse manœuvre : ma première série de six mutations tournait à deux dans la même
copie ; les deux processus écrivaient le même fichier, les résultats ne valaient rien. Je les ai jetés, j'ai rendu le
fichier (`git checkout`) et j'ai rejoué la série dans deux copies, une par processus. Seule la seconde série est citée.

**Verdict : tenu.** Les quatre corrections se reproduisent :
- M1 : l'état de Carmin à J3-71 est revenu à « a faire » (729885b). L'essai n° 528 échoue à 3999301 et passe à 729885b.
  La suite à 746716e compte 2 568 essais, 2 562 passent et 6 échouent : ce sont les six de la dette. La CI du push de
  746716e donne les mêmes chiffres.
- m1 : les essais neufs sont commis seuls (17cb7ad, e037969) et vus en échec à leur commit. `mutations-l33` prend 10
  mutations sur 10 à 746716e, dont S5 à S9 (X1 à X5 de la première contre-épreuve) et S4.
- m2 et m3 : les textes sont justes. La mesure de D1 se rejoue à l'identique.

Aucune règle ni donnée de lieu n'est changée, et aucun refus n'est à juger. Il reste trois notes (§ 3). Aucun défaut
bloquant, majeur ni mineur ne reste.

## 1. Les défauts de la première contre-épreuve, un à un

### 1.1 M1 (majeur) : l'essai n° 528 cassé par le registre. Corrigé

- Reproduction, copie de 3999301 : `nice -n 19 node --test tests/criteres-j3.test.mjs` donne 8 essais, 7 passent,
  1 échoue (n° 5 du fichier, « décision 66 du J3 : J3-71 inscrit la Poussée nécessaire à Carmin (L3) et le cran à Trois
  cœurs (L6), rendus dans la table » : « The input did not match the regular expression /carmin : a faire \[poussee : a
  faire\]/ »). Copie de 729885b : 8 sur 8.
- Ordre : l'essai existait avant la tâche (décision 66). 729885b ne touche que `criteres.json` et `criteres.md`.
- Mutation : remettre « en cours », c'est l'état de 3999301, que l'essai refuse (ci-dessus).
- À 746716e : `node tools/verif-j3.mjs --registre` donne ok, 114 critères (passe 22, à faire 54, en cours 37, échoue 1).
  `--criteres-md` rend la table sans aucun écart avec le fichier commis (`git status` vide).
- Le choix de l'auteur est la première voie de la contre-épreuve. Aucune décision des § 0.10 à § 0.31 n'adopte « en
  cours » pour Carmin à J3-71. D3 reste donc au directeur, comme le dit lot-l3-3.md § 10.1.

### 1.2 m1 : la fumée de `carmin-l33` ne gardait pas la mesure de D2. Corrigé

- Ordre (`git show --stat`) : 17cb7ad et e037969 ne touchent que `tests/outils-diagnostic.test.mjs` ; cfcfaf1 et
  97b1d65 ne touchent que `tools/sondes/`.
- Vus échouer à leur commit. Commande : `nice -n 19 node --test --test-name-pattern=carmin-l3
  tests/outils-diagnostic.test.mjs`.
  - Copie de 17cb7ad : 5 essais, 2 passent, 3 échouent (« S.sonder is not a function » deux fois, « repuDuTic is not a
    function »). La fumée de `mutations-l33` échoue aussi : « - 'S5' … - 'S9' ».
  - Copie de e037969 : 5 essais, 4 passent, 1 échoue (« S.pontsIsoles is not a function »).
  - Copies de cfcfaf1 et de 97b1d65 (motif `l33`) : 5 sur 5.
- Ce que l'essai neuf de la graine 10 tient : les raisons exactes jusqu'au tic 4 100 (`jetons` 43, `candidat` 7), 50
  vérifications, les tics des écarts, 0 raid annoncé. Il vérifie que la session des distances est refermée après chaque
  lecture qui l'ouvre (7 fois), et que `distancePonts` seule la referme. Il fait aussi trois lectures sur un état touché
  puis rendu : un télégraphe de Morsure donne `jetons`, un pacte donne `pacte`, un pacte avec un jeton pris donne
  `jetons`. Enfin, l'empreinte de la partie est égale à celle de `jouerCarmin`. Cela couvre ce que la contre-épreuve
  demandait (graine à 3 jetons libres, comptes exacts, X3, X5). S4 est pris par l'essai de `repuDuTic` sur des cœurs
  fabriqués. L'en-tête de la fumée de la graine 1 ne nomme plus S4 ; l'ancien texte est cité.
- Mutations, copie jetable à 746716e : `nice -n 19 node tools/sondes/mutations-l33.mjs /tmp/contre-l3-3-b-mut --json`
  (lancé depuis /tmp/contre-l3-3-b) donne **10 sur 10 prises**, code 0 :

| Id | Mutation | Échecs | Essai qui échoue |
|---|---|---|---|
| Q1 | `pillerPartout` au cran 1 | 1 sur 15 | (3) bis de `verif-carmin` |
| S1, S2, S3 | vérification une ronde trop tard, hors du tic ≡ 2, dès la ronde 1 | 2 sur 4 chacune | graine 1, graine 10 |
| S4 | repu compté sur les cœurs provisoires | 1 sur 4 | repu d'un tic |
| S5 (X1) | télégraphe compté `n++` | 1 sur 4 | graine 10 |
| S6 (X2) | pioche avant l'automate | 1 sur 4 | aléatoire, graine 15 |
| S7 (X3) | session des distances non refermée | 1 sur 4 | graine 10 |
| S8 (X4) | `<` devenu `<=` | 1 sur 4 | graine 10 |
| S9 (X5) | pacte lu avant les jetons | 1 sur 4 | graine 10 |

  `node tools/sondes/mutations-l33.mjs . --verifier --json` : les 10 motifs, une fois chacun. Les motifs de S5 à S9 sont
  bien les mutations X1 à X5 de la contre-épreuve (signe du télégraphe, ordre automate et pioche, `finally` vidé, `<=`,
  pacte avant jetons) : je les ai relus un à un dans la table `MUTATIONS`.
- Six mutations à moi, chacune seule dans sa copie (`muter.mjs`, essais `--test-name-pattern=carmin-l33`, 40 à 49 s
  chacune) :

| Id | Mutation de `carmin-l33.mjs` | Essais | Relevé (6 parties) |
|---|---|---|---|
| Y1 | le télégraphe de Poussée ôté de `jetonsDisponibles` | 0 échec sur 4, survit | inchangé |
| Y2 | le voisinage du Pont réduit au rayon 1 (`> 4` devenu `> 1`) | 0 sur 4, survit | inchangé |
| Y3 | `P.a.isole >= 1` devenu `>= 2` | 1 sur 4, prise (graine 10, « actual: 0 ») | — |
| Y4 | `dejaRaide` lu `>` au lieu de `>=` | 0 sur 4, survit | **change** : graine 26, `dejaRaide` 33 devient `enRaid` 33 |
| Y5 | `dmin <= PORTEE` devenu `<` | 0 sur 4, survit | inchangé |
| Y6 | `enRaid` lu `phase > 1` au lieu de `!== 0` | 0 sur 4, survit | inchangé |

  La colonne « Relevé » vient de `releve-mute.mjs`. Il compare les lignes `raid` et l'empreinte de six parties du relevé
  `sonde-carmin-l3-3.jsonl` : complet 2, 6, 10 et 26, expert 3 et 10, c'est-à-dire toutes les parties qui ont une raison
  autre que `jetons`. Avec une mutation neutre, les deux parties témoins (graines 10 et 26) sont égales au relevé. Durée :
  284 s pour les deux séries. Y1, Y2, Y5 et Y6 ne changent aucune de ces parties : sur les données publiées, ce sont des
  mutations équivalentes. Seule Y4 change un nombre publié (§ 3.4 de lot-l3-3.md, « `dejaRaide` 33 après le raid ») sans
  qu'un essai la voie. Je le note en n1 (§ 3). La contre-épreuve ne demandait pas ce point, et D2 (les `jetons`) n'en
  dépend pas.

### 1.3 m2 : « bras identiques » et médianes arrondies. Corrigé

- Relu dans `docs/v2/j3/arene-carmin-l3-3.jsonl` (42 lignes : 2 en-têtes, 4 bras de 10). Le privé et le muni de la
  Citerne ont les mêmes avancements et les mêmes commandes aux 10 graines. Leurs empreintes ne sont égales qu'à la
  graine 1 (graine 2 : 3 069 395 234 contre 2 698 922 813). Le muni de la Citerne a les 10 empreintes du muni de la
  Retenue. Les médianes d'avancement de l'ablation de la Retenue sont 0,103 (privé) et 0,6885 (muni).
- lot-l3-3.md § 2 (ligne de l'ablation de la Citerne) et § 3.3 (tableau, deux puces) disent maintenant exactement cela.
  Les anciennes formes sont citées au § 10.3. La valeur de J3-71 dans `criteres.json` ne dit plus « bras identiques ».
- C'est une correction de texte ; aucun essai n'est attendu.

### 1.4 m3 : D1 est un défaut du code contre la règle écrite. Corrigé en texte ; le code va au premier lot qui touche la logique

- `sed -n 1546,1547p docs/v2/modele.md` : `remplacer` « retire l'épingle et verrouille son jeton 60 tics en gardant la
  cible » ; `rappeler` : « son jeton est verrouillé 60 tics ». `src/logique/intention.js` : `leverEpingle` (l. 212 à 223)
  traite le jeton d'une Morsure (`jetonMorsure`). `remplacerEpingle` (l. 324 à 331) prend `jetonDans(org, PRIS)` sans ce
  cas.
- lot-l3-3.md § 4.1, D1 du § 6 et § 10.4 disent maintenant « défaut du code contre la règle écrite ». La proposition (b)
  est retirée ; les anciennes formes sont citées.
- Mesure rejouée, copie jetable à 746716e : j'ai mis dans `remplacerEpingle` les quatre lignes de `leverEpingle` (la
  cible gardée), puis lancé `nice -n 19 node tools/sondes/carmin-l33.mjs --graine=26 --json`. Résultat : code 0, partie
  perdue (stockInsuffisant) au tic 7 201, stock 41,13 P, 111 cellules, empreinte 141 046 442, deux raids annoncés (tic
  4 222, pont 6 214 ; tic 5 732, pont 6 212), 14 s. Ce sont les chiffres du § 10.4. Le fichier est rendu ensuite
  (`git checkout`). La mesure de portée (30 parties instrumentées) n'est pas rejouée.
- Le code n'est pas corrigé, et c'est la voie que la contre-épreuve donnait : « au premier lot qui touche la logique,
  avec un essai vu échouer d'abord ». L3-3 ne touche pas `src/`. Ce lot reste à désigner par le directeur (§ 4).

## 2. Suite complète, vérificateur, registres, CI

- `nice -n 19 node --test --test-concurrency=2 "tests/**/*.test.mjs"` dans /tmp/contre-l3-3-b (746716e) : **2 568
  essais, 2 562 passent, 6 échouent**, les six de la dette nommée. Ce sont les n° 522 et 523 (coupe de tronc contournée,
  vraie boucle), 642 (exploration clairsemée), 644 et 645 (les deux famines du tiers lointain), et 2358 (« trésor : à
  deux nutriments … base de non-régression prise à 05807ab »). Aucun intermittent R2. Le n° 528 passe, ainsi que les
  quatre fumées `carmin-l33` (n° 1542 à 1545). 2 130 s réel, sous charge.
- `nice -n 19 npm run verifier` : code 0 (« recalages : 1 lieu livré, 0 clé changée, toutes inscrites » ; « vérification
  : 231 fichiers, syntaxe correcte »).
- `node tools/verif-j3.mjs --registre` : ok (114 critères). `--taches`, avant mon commit : ok, aucune violation. Il y
  avait deux attentes : P0-2, et « L3-3 : contre-épreuve non tenu », qui appelait celle-ci.
- CI du push de 746716e : `gh api repos/drake-calahan/plasmode/actions/runs/50535064939` donne `head_sha` 746716e…, j3,
  conclusion « failure ». Le journal du job 155929985044 donne « # tests 2568 / # pass 2562 / # fail 6 », les mêmes six
  échecs et « ok 528 ». La conclusion « failure » vient de la dette.
- Hors dépôt : les cinq fichiers parasites `/b.err`, `/b.fin`, `/b.log`, `/c.err` et `/c.log` (19/12 16:37) sont
  toujours à la racine du conteneur (`ls -la`). Je n'y touche pas.

## 3. Notes neuves (aucune ne bloque)

- **n1. Y4 survit et change un nombre publié.** Si `dejaRaide` est lu `>` au lieu de `>=`, la partie 26 du complet passe
  de « `dejaRaide` 33 » à « `enRaid` 33 » dans le relevé. Aucun essai ne le voit : la graine 10 jusqu'au tic 4 100 n'a
  aucun raid. *Proposition* : au prochain passage sur la sonde, un essai sur la graine 26 arrêtée avant le plantage
  (`duree` 4 500), qui fixe le compte de `dejaRaide` après le raid du tic 4 222. Si la correction de D1 arrive d'abord,
  la graine 26 jusqu'au tic 4 560 ne change pas (elle plante au tic 4 560), et l'essai vaut encore.
- **n2. Y1, Y2, Y5 et Y6 survivent, mais aucune ne change les six parties du relevé qui ont une raison autre que
  `jetons`.** Sur les données publiées, ce sont des mutations équivalentes. La sonde recopie `jetonsDisponibles` de
  `rivale.js` (non exportée ; l'exporter, c'est toucher `src/`). Y1 ne serait visible qu'avec un télégraphe de Poussée
  en attente au moment d'une lecture.
- **n3. D1 reste un plantage de la logique sur `j3`.** `remplacer` sur l'épingle d'une Morsure, sans autre jeton pris,
  lève une TypeError (graine 26 du complet, tic 4 560). La correction est écrite et mesurée, mais n'a pas encore de lot.
  Tant qu'elle manque, J3-70 reste « absent » pour l'outil.

## 4. Au directeur

- D1 : désigner le lot qui corrige `remplacerEpingle` (le jeton d'une Morsure, comme `leverEpingle`), avec un essai vu
  échouer d'abord. L3-4 (politique écran) ne touche pas forcément `src/logique/`.
- D3 : si « tient, nécessité non montrée » ou « en cours » est adopté pour Carmin à J3-71, l'essai de la décision 66 est
  refondu dans le même commit que le registre, ancienne forme citée.
- D2, D4, D5 et D6 de lot-l3-3.md § 6 : ouverts, inchangés.
- n1 : un essai de la graine 26 avant le plantage (proposition ci-dessus).

## 5. Commandes (toutes sous `nice -n 19`, au conteneur, sous charge)

```
git -C /home/user/plasmode-j3 worktree add --detach /tmp/contre-l3-3-b 746716e
node --test --test-concurrency=2 "tests/**/*.test.mjs"                    # 2 568 / 2 562 / 6, 2 130 s
npm run verifier                                                          # code 0
node tools/verif-j3.mjs --registre | --taches | --criteres-md             # ok, ok, aucun écart
node --test tests/criteres-j3.test.mjs                                    # 3999301 : 1 échec ; 729885b et 746716e : 8 sur 8
node --test --test-name-pattern=carmin-l3 tests/outils-diagnostic.test.mjs   # 17cb7ad : 3 échecs ; e037969 : 1 ; 97b1d65 : 0
node tools/sondes/mutations-l33.mjs /tmp/contre-l3-3-b-mut --json         # 10 sur 10 prises
node <bloc-notes>/muter.mjs <copie> tools/sondes/carmin-l33.mjs '<motif>' '<remplacement>' --test-name-pattern=carmin-l33 tests/outils-diagnostic.test.mjs
node <bloc-notes>/releve-mute.mjs <copie> <id> '<motif>' '<remplacement>' complet:2,complet:10,complet:26,complet:6,expert:3,expert:10
node tools/sondes/carmin-l33.mjs --graine=26 --json                       # sous (a) : code 0, perdu, 41,13 P
gh api repos/drake-calahan/plasmode/actions/jobs/155929985044/logs        # # fail 6, ok 528
```
