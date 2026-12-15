# Contre-épreuve de la tâche R2 du J3 (R2-1, Carmin)

**Tâche éprouvée.** Le lot R2 (Carmin, J3-20), rapport de l'auteur : lot-r2.md. Commits, dans l'ordre
(`git log --oneline 9b25f4b..cbea597`) :
- 7ae0785, essais seuls (tests/carmin.test.mjs, 4 essais ; deux fumées dans tests/outils-diagnostic.test.mjs) ;
- b01ca8d, code (src/logique/rivales/carmin.js neuf ; coeur.js, lieux/charger.js, scenes.js, src/jeu/partie.js) ;
- bf8a723, outils (tools/sondes/mutations-r2.mjs, tools/sondes/carmin-r2.mjs) ;
- 68e1e28, essai seul (fumée de tools/sondes/trois-souches-carmin.mjs) ;
- c4f9ed7, outil (tools/sondes/trois-souches-carmin.mjs) ;
- 8967307 et cbea597 : rapport et registres (lot-r2.md, modele.md § 3.23, criteres.json, criteres.md, taches.md,
  budget.md).

`git diff --stat 9b25f4b cbea597` : 16 fichiers, 751 lignes ajoutées et 9 ôtées. Aucune ligne n'est ôtée sous tests/, et
aucun fichier de données de lieu (`src/logique/lieux/*.json`) ne change.

**Cadre.** Cahier du J3 : partie 2 § 2.2 (Carmin), J3-20 (l. 1893 à 1904 de la copie), § 9 (« R2 | Carmin | J3-20 »,
mutation nommée « R2 : plafond fini pour Carmin ») ; décision 99 (E4b → R1 → R2). Aucune décision des § 0.9 à § 0.17 ne
tranche les quatre lectures que l'auteur porte au directeur. Il les écrit comme des **Choix**, avec une proposition et ses
mesures (§ 6.2 de la partie 1).

**Agent.** L'agent des contre-épreuves. Il n'a écrit aucun commit de R2.

**Copies de travail** (`git worktree add --detach`, retirées à la fin) :
- /tmp/contre-r2, à cbea597 : la copie propre (npm test, verifier, registres, sondes) ;
- /tmp/contre-r2-mut, à cbea597 : la copie jetable des mutations, une à la fois, chaque fichier rendu après
  (`git status --short` vide après chaque passe) ;
- /tmp/contre-r2-ordre : à 7ae0785, 68e1e28, c4f9ed7 et b01ca8d, pour vérifier l'ordre essai puis code ;
- /tmp/contre-r2-avant, à 9b25f4b : le bras « avant R2 » de la sonde de jeu.

Mes sondes restent au scratchpad de la session, dans le dossier `contre-r2/` : `mutations-moi.mjs` (MA à MF),
`sonde-moi.mjs` (plafonds, trésor nourri, pouls, instantané), `partie-carmin.mjs`, et les relevés (`*.log`, `*.jsonl`).
Toute durée est prise au conteneur, **sous charge** (4 cœurs partagés), sous `nice -n 19`, avec au plus deux processus
lourds à la fois.

**Verdict : tenu.** J3-20 points 1 à 3 sont reproduits, par l'essai et par ma propre sonde, aux chiffres de l'auteur
(356,83 S au plus, au tic 653 ; 20 battements à 30 tics d'écart). Les essais précèdent le code et échouent sur le code
d'avant (4 sur 4 avec un bouchon d'export). Les 7 mutations de l'auteur sont prises, dont Q1 « plafond fini pour
Carmin », la mutation nommée par le cahier. Sur mes six mutations, quatre sont prises : un signe, une condition, un ordre
et une variante de la mutation nommée. Les deux qui oublient un état survivent ; l'une est gardée ailleurs dans la suite,
l'autre donne le mineur m1. `npm test` donne 1 990 essais, et seuls les six de la dette échouent ; les deux runs de CI
de cbea597 (push et pull_request) donnent la même chose. `verifier` rend le code 0 et les registres sont ok. Il ne reste aucun défaut
bloquant ni majeur. Je note deux mineurs (m1, m2) et quatre remarques.

## 1. Ordre essai puis code

| Commit | Commande | Résultat |
|---|---|---|
| 7ae0785 (essais seuls) | `nice -n 19 node --test tests/carmin.test.mjs` | échec à l'import : « Cannot find module '…/src/logique/rivales/carmin.js' » (1 sur 1) |
| 7ae0785 + mon bouchon (`SOUCHE_CARMIN`, `estCarmin`, `marquerRivale` qui ne pose que la souche et le drapeau ; rien d'autre) | même commande | **4 sur 4 en échec** (points 1, 2, 3, et l'essai de `marquerRivale` et de l'option). Bouchon ôté, `git status` vide |
| 7ae0785 | `node --test --test-name-pattern='lot R2' tests/outils-diagnostic.test.mjs` | 2 sur 2 en échec (fumées de mutations-r2 et carmin-r2, scripts absents) |
| 68e1e28 | `--test-name-pattern='trois-souches-carmin'` | 1 sur 1 en échec (script absent) |
| c4f9ed7 | les trois fumées | 3 sur 3 passent |
| b01ca8d (code) | `node --test tests/carmin.test.mjs` | 4 sur 4 passent |

L'ordre est tenu pour J3-20 et pour les trois outils. Seule exception : la ligne de `src/jeu/partie.js` (b01ca8d), que
n'éprouve aucun essai (m1).

## 2. J3-20 rejoué

| Point | Essai (dans npm test, et seul) | Ma sonde (`contre-r2/sonde-moi.mjs`, sur /tmp/contre-r2) | Verdict |
|---|---|---|---|
| 1. Infinity pour k = 0 et 1 aux actes 1 à 3 ; un relais garde le plafond des relais | passe | duelMiroir avec Carmin, graine 2, actes 0 à 4 et k = 0 à 3 : Carmin rend Infinity pour k = 0, 1 et 2 à tous les actes, et 0 pour k = 3 (le test `k > 2` passe avant). Le joueur rend 15/0/0 à l'acte 1, 120/60/0 à l'acte 2, 200/80/45 aux actes 3 et 4 | tenu |
| 2. Nourri à 600 S, trésor > 200 S sans prélèvement, matière exacte | passe | ma propre écriture de la nourriture (600 S répartis au prorata du volume mobile de chaque cellule, 600,000000 S ajoutés au compte), acte II, 1 200 tics. Graine 1 : **356,8297 S** au plus, au tic 653 ; dépense 0 ; cumul du cœur = trésor = 356,8297 ; écart de matière au plus 8,2e-16. Graines 2 et 3 : 358,29 S (tic 659) et 371,55 S (tic 686). Témoin sans l'option : 120 S dès le tic 18, avec un cumul du cœur de 120,25 (le surplus va au Lobe gras) | tenu (lecture de l'auteur, point 3 de son § 6) |
| 3. Battements tous les 30 tics sur 600 tics | passe | graine 3 : 20 battements, tous à 30 tics d'écart, le premier au tic 0 | tenu |
| 4 et 5 (Troc) | non écrits : lot R6 (partie 2 § 5.1, `troc.js` aux lots R6 et R7) | — | hors du lot ; J3-20 reste « en cours » dans criteres.json, ce qui est juste |

Coût : `tests/carmin.test.mjs` tourne en 4 à 5 s de mur sous charge, bien sous le seuil de 0,01 heure-cœur.

**Instantané** (l'auteur l'affirme au § 1.2 et dans modele.md § 3.23, sur la foi d'une sonde de son scratchpad) : je
reprends un instantané de duelMiroir avec Carmin (graine 3, tic 600), passé par JSON et restauré dans un duelMiroir sans
l'option. `estCarmin` reste vrai, la période vaut 30 et le réfractaire 15 ; sur 300 tics, les battements et l'empreinte
sont les mêmes que dans la partie continue. Tenu.

**Partie** (`contre-r2/partie-carmin.mjs`) : `creerPartie({ scene: 'duelMiroir', carmin: true })` donne bien Carmin
(période 30), et `carmin: false` une souche 3 qui n'est pas Carmin (période 60). Aucun essai ne le garde (m1).

## 3. Mutations

### 3.1 Celles de l'auteur

Commande : depuis la copie propre, `nice -n 19 node tools/sondes/mutations-r2.mjs /tmp/contre-r2-mut --json`, code 0,
28 s de mur sous charge. **7 sur 7 prises**, avec les comptes de lot-r2.md § 5.1 : Q1 « plafond fini pour Carmin »
(nommée par la partie 2 § 9) 2 sur 4 (points 1 et 2), Q2 1 sur 4, Q3 1, Q4 1, Q5 2, Q6 1, Q7 3 sur 4.

### 3.2 Les miennes

Une à la fois, motif unique, fichier rendu après (`contre-r2/mutations-moi.mjs`).

| Id | Genre | Mutation | Essais lancés | Résultat |
|---|---|---|---|---|
| MA | signe | `return -Infinity` pour le cœur de Carmin (coeur.js) | carmin | **prise**, 2 sur 4 (points 1 et 2) |
| MB | signe d'une condition | `H.provisoire === 1` au lieu de `!== 1` : seul le relais est sans plafond | carmin | **prise**, 2 sur 4 (points 1 et 2) |
| MC | ordre | `marquerRivale` lit `estCarmin` avant de poser la souche et le drapeau | carmin | **prise**, 1 sur 4 (point 3) |
| MF | la mutation nommée, autre forme | plafond fini de 1 000 S pour Carmin (le point 2 tient encore à 356 S) | carmin | **prise**, 1 sur 4 (point 1, égalité stricte à Infinity) |
| MD | oubli d'état | `partie.js` ne passe plus `carmin: source.carmin ?? false` à la scène | carmin, partie, sauvegarde (46 essais) | **survit**, 0 sur 46 ; aucun essai de la suite ne crée de partie avec Carmin (m1) |
| ME | oubli d'état | `restaurer` ne remet plus `org.P` | carmin et sauvegarde (33) ; puis monde, etat, determinisme, expression, alleles-acte2, expression-acte2, greffes (90) | survit dans les 33 ; **prise** dans les 90 (2 échecs : l'instantané de J3-40 et celui de la scène de tous les champs). La propriété est gardée par la suite, sans essai propre à Carmin (remarque 1) |

`git status --short` de la copie jetable : vide après chaque passe.

### 3.3 La lecture littérale de « souche 3 » (écart 1 de l'auteur)

L'auteur écrit (lot-r2.md § 4, point 1) que la lecture littérale fait échouer « 3 essais sur 249 » dans 15 fichiers : J2-01
a, J2-01 (Morsure) et les 6 000 tics de J3-23 (a). Il ajoute que « la mutation Q5 (lecture littérale) est prise ». J'ai
appliqué Q5 dans la copie jetable et lancé les 15 fichiers qu'il nomme
(`node --test --test-concurrency=2 tests/contact.test.mjs … tests/ordre.test.mjs`) : **249 essais, 1 échec**, « J2-01 :
Morsure par la commande mordre sur l'organisme 2, de souche 2 ou 3 ». J2-01 a et l'essai des 6 000 tics passent sous Q5.
La conclusion de l'auteur tient : la lecture littérale casse un essai du J2. Mais le relevé « 3 sur 249 » vient d'une
autre écriture, sans doute avec le pouls de 30 tics pour toute souche 3. Elle a été faite dans le dépôt puis rendue, et le
rapport ne la donne pas. Je ne peux donc pas la rejouer (m2).

## 4. Suite complète, vérificateur, registres, CI

- **`nice -n 19 npm test`** à cbea597 : **1 990 essais**, 1 984 passent, **6 échouent, les six de la dette**, et rien
  d'autre : n° 425 (coupe de tronc contournée), 426 (vraie boucle), 539 (exploration clairsemée), 541 et 542 (famines du
  tiers lointain, graines 1 à 5 et 1 à 20), 1883 (« trésor : à deux nutriments … base de non-régression prise à
  05807ab »). Aucun intermittent d'allocation, aucun essai sauté ni annulé. 942 s de mur (15 min 43 s), sous charge.
- **Les six, rejoués seuls** : `node --test tests/coupe.test.mjs` donne 2 échecs sur 2 ;
  `--test-name-pattern="prélève chacun pour lui-même" tests/tresor.test.mjs`, 1 sur 1 ;
  `--test-name-pattern="exploration sans cible reste clairsemée|le tiers lointain survit" tests/emergence.test.mjs`, 3 sur
  3.
- **CI de cbea597.** `gh api repos/…/actions/runs?head_sha=<cbea597>` donne deux runs « Vérification ». Le run
  49107661305 (push, job 151059899882 « verifier ») est terminé en `failure`. Son journal (`gh api
  repos/…/actions/jobs/151059899882/logs`) donne **1 990 essais, 1 984 passent, 6 échouent**, les mêmes : 425, 426, 539,
  541, 542 et 1883 ; 0 annulé, 0 sauté. Le run 49107665047 (pull_request, job 151059911078) donne le même compte et les
  mêmes six. L'auteur dit n'avoir lancé aucun run : ces deux runs sont ceux que déclenche la poussée de j3, et budget.md n'a
  pas à les compter (ils sont hors d'`essais/**` et de `batteries/**`).
- **`nice -n 19 npm run verifier`** : code 0 ; « documents : 6 actes, un épilogue, 23 lieux, tableau des actes à jour » ;
  « recalages : 0 lieu livré, 0 clé changée, toutes inscrites » ; « vérification : 218 fichiers, syntaxe correcte ».
- **Registres** : `node tools/verif-j3.mjs --registre --cahier <cahier du J3>` donne `"ok": true`, 114 critères (8 passe,
  78 à faire, 27 en cours, 1 échoue), aucun manquant ni doublon. `node tools/verif-j3.mjs --taches` donne `"ok": true` et
  aucune violation ; les attentes sont P0-2 (antérieure) et R2-1, « aucune contre-épreuve inscrite », que cette
  contre-épreuve lève.

## 5. Les mesures de jeu de l'auteur, rejouées

- **Sonde carmin-r2** (`nice -n 19 node tools/sondes/carmin-r2.mjs --graines 1-10 --json`, et `--depot
  /tmp/contre-r2-avant` à 9b25f4b ; deux processus) : graine à graine, ce sont les chiffres du tableau de lot-r2.md § 5.2.
  Après R2 : cellules moyennes 540,6 (joueur) et 123,5 (Carmin), trésor max moyen 38,47 S, au plus 131,06 S (graine 7),
  1,3 Morsure sur le joueur par partie, part du joueur 1 (10 sur 10). Avant R2 : 589,4 et 104,9, trésor 31,76 S, au plus
  120 S (graine 10), 0,1 Morsure. 45,9 s et 47,5 s de mur, sous charge. Aucun seuil n'est écrit pour R2 : ce sont des
  relevés, et l'auteur les donne comme tels.
- **Sonde trois-souches-carmin** (`--graines 1-4 --json`, position de l'essai (87, 68)) : l'assertion de J3-23 (a) n'est
  tenue dans aucune des 4 parties, aucune Morsure d'une rivale sur l'autre, et Carmin meurt aux graines 3 et 4 (un sort
  d'Azur). Graine 1 : 1 200 décisions, cellules 696, 37 et 118. Ce sont les chiffres de l'auteur. Je n'ai pas rejoué les
  42 autres parties de son § 5.3.
- **Aide de J3-23 (a), inchangée** (`nice -n 19 node tests/aides/trois-souches.mjs 6000 1`) : empreintes 2399323008
  (décisions) et 426525199 (fin), cellules 733, 39 et 112, 2 Morsures sur une rivale, 79 candidats. Ce sont les chiffres
  de R1 (contre-r1-b.md § 1) : le trésor sans plafond ne change pas cette partie.

## 6. Lecture du diff

- **carmin.js** : `estCarmin` exige `etatJ2.rivale === true` et la souche 3. `marquerRivale` pose la souche et le
  drapeau ; pour Carmin, elle pose aussi la période 30 (lue dans `DONNEES_RIVALES.carmin.periode`) et le réfractaire 15.
  Rien d'autre.
- **coeur.js** : la ligne Carmin vient après `acte < 1` et `k > 2`, et avant le plafond du lieu, le plafond provisoire et
  le facteur `plafondTresor`. Seul un cœur provisoire de Carmin garde un plafond fini. J'ai relu tous les appelants
  (`grep -rn "plafondCoeur(" src tools`). `0,9 × Infinity` (repu, transport.js l. 512, apercus.js l. 104) et `place =
  Infinity − trésor` (fondreCoeur, l. 671) se comportent comme le dit l'auteur. Le champ 11 de la trame
  (trame.js l. 375) ne lit que les cœurs du joueur (`org = monde.organismes[1]`, l. 262).
  `verifierInstantane` refuse un trésor non fini, mais le trésor reste fini : seul le plafond est infini.
- **charger.js** : `marquerRivale` remplace les deux affectations (forme d'avant citée par l'auteur). Pour Azur et le
  Lichen, rien ne change ; la suite entière le confirme.
- **scenes.js et partie.js** : l'option `carmin` est refusée hors de la souche 3 ou si elle n'est pas un booléen (essai
  4). Sans l'option, le comportement ne change pas : les empreintes du J2 passent toutes.
- **Essais** : aucune ligne ôtée sous tests/, aucun seuil affaibli, aucun essai renommé. L'aide de J3-23 (a) est
  inchangée.
- **Données d'un lieu, règle neuve** : aucun JSON de lieu ne change. Les quatre lectures (souche 3 *rivale*, cœur
  principal, « nourri à 600 S », points 4 et 5 à R6) sont dites comme des **Choix** et portées au directeur (lot-r2.md
  § 6), avec leurs mesures. Le réfractaire de 15 tics n'est pas au cahier, qui ne dit que `P.periodePouls` = 30 : c'est
  la règle d'`appliquerJeu` pour toute période (alleles.js l. 147, `per / 2` hors Arythmie), et le rapport le dit au
  § 1.2. Il n'est pas dans la liste « Au directeur » (remarque 3).
- **État logique lu par l'écran** : aucun fichier d'interface n'est touché.
- **Relevés** : ceux de J3-20, des mutations et des deux sondes sont rejoués ici aux mêmes chiffres. Le relevé de la
  lecture littérale ne l'est pas (m2). Deux relevés viennent de sondes du scratchpad de l'auteur. Le premier, sur
  l'instantané, je l'ai rejoué (§ 2). Le second (« une goutte sur un gisement de 600 S plafonne vers 21 S ») soutient
  l'écart 3 ; il n'est pas un critère, et je ne l'ai pas rejoué (remarque 2).

## 7. Défauts

### m1 (mineur) : l'option `carmin` de `partie.js` n'est gardée par aucun essai

**Constat.** b01ca8d ajoute `carmin: source.carmin ?? false` à la source `duelMiroir` de `src/jeu/partie.js` (l. 113).
Aucun essai ne crée de partie avec Carmin : `grep -rln "carmin: true\|marquerRivale\|estCarmin" tests` ne trouve que
tests/carmin.test.mjs et tests/outils-diagnostic.test.mjs, qui passent tous deux par `sceneDuelMiroir`. La ligne est
venue sans essai vu en échec, et la mutation MD (l'option n'est plus passée) survit.

**Reproduction.** Dans une copie jetable de cbea597, ôter `, carmin: source.carmin ?? false` de partie.js l. 113, puis
`nice -n 19 node --test tests/carmin.test.mjs tests/partie.test.mjs tests/sauvegarde.test.mjs` : 46 essais, 0 échec.
`contre-r2/partie-carmin.mjs` montre que la ligne fonctionne aujourd'hui.

**Attendu.** Un essai, vu échouer sous MD puis commis seul : `creerPartie({ scene: 'duelMiroir', carmin: true }, { graine:
1 })` donne un organisme 2 qui est Carmin (période 30), et `carmin: false` donne la souche 3 du J2 (période 60). Il peut
aller dans tests/carmin.test.mjs ou tests/partie.test.mjs, et MD dans mutations-r2.mjs.

### m2 (mineur) : le relevé « 3 échecs sur 249 » de la lecture littérale ne se rejoue pas

**Constat.** lot-r2.md § 4, point 1, et l'écart 1 du rapport : avec la lecture littérale, 3 échecs sur 249 dans 15
fichiers (J2-01 a, J2-01 Morsure, 6 000 tics de J3-23 a). Le texte présente Q5 comme cette lecture. Sous Q5, les mêmes 15
fichiers donnent **1 échec sur 249** (J2-01 Morsure). L'écriture qui donne 3 échecs n'est ni commise ni décrite (diff ou
commande). La proposition au directeur (point 1 du § 6) s'appuie pourtant sur ce chiffre.

**Reproduction.** § 3.3 : Q5 appliquée dans /tmp/contre-r2-mut, puis `nice -n 19 node --test --test-concurrency=2` sur
les 15 fichiers nommés : `# tests 249`, `# fail 1`.

**Attendu.** Au § 4 de lot-r2.md : donner l'écriture exacte de la lecture littérale qui donne 3 échecs (au moins ce
qu'elle change en plus de Q5, sans doute le pouls de 30 tics pour toute souche 3), ou corriger le relevé en « 1 sur 249
sous Q5 (J2-01 Morsure) ». La conclusion au directeur ne change pas : la lecture littérale casse au moins un essai du J2.

## 8. Remarques

1. **L'instantané de Carmin** n'a pas d'essai propre. La mutation ME (restaurer sans `P`) survit dans les essais de
   Carmin et de sauvegarde, mais deux essais d'instantané du reste de la suite la prennent. Ma sonde (§ 2) montre qu'un
   monde restauré garde Carmin. Ce n'est pas un défaut ; un essai de Carmin restaurée serait une garde plus directe pour
   les lots qui toucheront `P` des rivales (génome des rivales, O-9).
2. **Deux relevés viennent d'une sonde hors du dépôt.** L'instantané est rejoué ici. La goutte posée sur un gisement de
   600 S, qui plafonne vers 21 S, ne l'est pas : elle soutient la lecture du point 2 (« 600 S au stock mobile »). Le
   directeur, qui doit trancher cette lecture, gagnerait à avoir la commande.
3. **Réfractaire de 15 tics.** C'est la règle existante d'`appliquerJeu` pour une période de 30 (Tachycarde), et le
   rapport le dit. Il pourrait figurer au § 6 parmi les lectures, à côté du pouls.
4. **J3-23 (a) éprouve une Carmin au pouls de 60.** L'essai des 6 000 tics reste vert parce que l'aide pose Carmin par
   `etatJ2`, sans `marquerRivale`. Avec la vraie Carmin, l'assertion ne tient à la position de l'essai dans aucune des
   graines 1 à 4 (§ 5). C'est le n1 de contre-r1-b.md, qui l'avait prévu. L'auteur n'a ni affaibli ni refondu l'essai,
   et il porte le choix au directeur (point 5 de son § 6), ce qui est la règle. Tant que le directeur n'a pas tranché,
   l'en-tête de tests/aides/trois-souches.mjs ne dit pas que sa Carmin bat à 60 tics : l'option (a) de l'auteur le
   prévoit.
