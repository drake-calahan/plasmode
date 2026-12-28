# Contre-épreuve du lot L3, tâche 3 (Carmin, vérification)

Agent des contre-épreuves, qui n'a écrit aucun commit du lot L3. Copie propre : `git worktree add --detach /tmp/contre-l3-3
9dd8541`. Copies jetables : `/tmp/contre-l3-3-avant` (à 161c7be : essais vus en échec) et `/tmp/contre-l3-3-mut` (à 9dd8541 :
mutations, puis la proposition (a) de D1 essayée et rendue). Toutes retirées à la fin. Conteneur à 4 cœurs partagés avec la
file du J4, `nice -n 19`, au plus deux processus lourds : **toutes les durées sont sous charge**. Cahier lu : § 0.31
(décision 144 b : L3 en quatre tâches, e : pas de mesure de coût), § 0.30, § 0.29, § 0.27 (135 d), § 0.8, § 7 et § 8 ;
partie 4 § 3.1 (Lieu 5, Carmin : contournements à mesurer), § 5 (J3-64, J3-70, J3-71, « Lieu livré »), § 8.1 à § 8.3 ;
J3-16, J3-35, J3-36, J3-58, J3-75. Outils à moi, hors du dépôt (scratchpad) : `comparer.cjs` (relevé contre relevé, champ
à champ hors `secondes` et `essai`), `stats.cjs` (les tableaux du rapport recomptés sur les relevés), `jetons.mjs` (compte
indépendant des jetons de Carmin aux tics de décision, par une enveloppe de la politique passée à `jouerCarmin`, sans la
sonde de l'auteur), `mutations-moi.mjs`.

**Verdict : renvoyé.** Toutes les mesures du rapport sont reproduites aux mêmes chiffres (relevé rejoué en entier : 109
lignes sur 109 identiques ; ablation de la Retenue : 20 sur 20 ; sondes : 6 parties sur 6), J3-70 est reproduit non atteint
et la graine 26 plante au même tic, par la même pile. Mais le commit poussé (9dd8541) **casse un essai hors de la dette** :
la suite de `j3` a 7 échecs et non 6 (M1, majeur). Quatre mineurs (§ 3).

## 1. Ce qui est rejoué

| Point | Commande | Résultat |
|---|---|---|
| Suite complète | `nice -n 19 node --test --test-concurrency=1 "tests/**/*.test.mjs"` (la suite de `npm test`, un fichier à la fois) à **9dd8541** | **2 565 essais, 2 558 passent, 7 échouent** : n° 522, 523, 642, 644, 645 et 2355, les six de la dette nommée (coupe de tronc contournée et vraie boucle, exploration clairsemée, les deux famines du tiers lointain, « trésor : à deux nutriments … base de non-régression prise à 05807ab »), **plus le n° 528**, hors de la dette (M1). Aucun intermittent R2. Les 15 essais de `verif-carmin` (dont (3) bis) et les deux fumées (`mutations-l33`, `carmin-l33`) passent. 76 min 14 s réel (4 573,9 s), 88 min 34 s de calcul, sous charge. |
| Vérification en CI (push de j3) | `gh api …/actions/runs?head_sha=9dd8541…` puis `…/actions/runs/50519559554/jobs` et `…/actions/jobs/155881634493/logs` | job `verifier` sur 9dd8541c338… : « # tests 2565 », « # pass 2558 », « # fail 7 » ; `not ok` 522, 523, **528**, 642, 644, 645 et 2355. Le n° 528 est « décision 66 du J3 : J3-71 inscrit la Poussée nécessaire à Carmin (L3) et le cran à Trois cœurs (L6), rendus dans la table » (M1). « recalages : 1 lieu livré, 0 clé changée, toutes inscrites », « vérification : 231 fichiers, syntaxe correcte ». |
| L'essai cassé, isolé | `node --test tests/criteres-j3.test.mjs` à 9dd8541, puis à 161c7be | à 9dd8541 : 8 essais, 7 passent, 1 échoue (« The input did not match the regular expression /carmin : a faire \[poussee : a faire\]/ », la ligne rendue porte « carmin : en cours [poussee : a faire] ») ; à 161c7be : 8 sur 8. |
| Vérificateur | `nice -n 19 npm run verifier` | code 0 ; « recalages : 1 lieu livré, 0 clé changée, toutes inscrites » ; « vérification : 231 fichiers, syntaxe correcte ». |
| Registres | `node tools/verif-j3.mjs --registre` ; `--taches` ; `--criteres-md` | `--registre` : ok, 114 critères (passe 22, à faire 54, en cours 37, échoue 1). `--taches` : ok, aucune violation ; attente « L3-3 : aucune contre-épreuve inscrite », levée par ce rapport. `--criteres-md` : `criteres.md` inchangé (la table est bien rendue du registre). |
| Verdict sur les relevés de l'auteur | `node tools/verif-carmin.mjs --verdict docs/v2/j3/verif-carmin-l3-2.jsonl docs/v2/j3/verif-carmin-l3-3.jsonl` | code 1 ; `absents: ["J3-70"]`, `manques: ["J3-64"]` ; J3-71 `sansCiterne` perd 20 sur 20, stock moyen 46,877 P (seuil 85) ; `cueillirSansCiterne` perd 20 sur 20, stock moyen 21,004 P. Comme lot-l3-3.md § 3.1 et § 3.2. |
| **Relevé rejoué en entier** | `nice -n 19 node tools/verif-carmin.mjs --variante complet --graines 11-30` (s'arrête à 26), puis `--variante complet --graines 27-30`, `sansCiterne 11-20`, `cueillirSansCiterne 11-20`, `pillerPartout 1-10`, `naif 11-30`, `aleatoire,inerte 11-30` | **109 lignes sur 109 identiques** à `verif-carmin-l3-3.jsonl`, champ à champ hors `secondes` et `essai` (`comparer.cjs`). `--verdict` sur mes lignes et celles de L3-2 : mêmes sorties, code 1. 1 303,8 s réel au total (210,2 ; 48,7 ; 125,1 ; 155,4 ; 136,2 ; 259,6 ; 368,6). |
| Plantage de la graine 26 | la première commande ci-dessus ; `nice -n 19 node tools/sondes/carmin-l33.mjs --graine=26 --json` | `TypeError: Cannot set properties of undefined (setting 'etat')` à `verrouiller` (`intention.js:164`) ← `remplacerEpingle` (`intention.js:328`) ← `remplacer` (`commandes.js:194`). Sonde : code 3, plantage au tic 4 560 ; dernières commandes `mordre` (tic 4 500, cible 2, (60, 55)), `appeler` et `remplacer` (épingle 31, vers (57, 57)) au tic 4 560 ; lignes `raid`, `repu` et `fin` identiques à celles de `sonde-carmin-l3-3.jsonl` (13,8 s). |
| Cause du plantage (lecture) | `src/logique/intention.js` l. 205 à 235 et 300 à 331 | `remplacerEpingle` prend `jetonDans(org, PRIS)` ; `leverEpingle` (l. 215 à 219) et `leverTout` (l. 310 à 312) traitent le jeton immobilisé d'une Morsure (`jetonMorsure`, cause 3) ; `remplacerEpingle` non. Reproduit tel que § 4.1 le dit. |
| Proposition (a) de D1, essayée (copie jetable, rendue) | `remplacerEpingle` traite la Morsure comme `leverEpingle` (4 lignes), puis `carmin-l33.mjs --graine=26 --json` ; `git checkout` ensuite | la partie va au bout : perdue au tic 7 200, `stockInsuffisant`, stock 41,13 P, 111 cellules ; deux raids annoncés (tic 4 222, pont 6 214 ; tic 5 732, pont 6 212). Avec (a), J3-70 serait donc 0 sur 20 au Scripté. Mesure de contre-épreuve, rien n'est versé au dépôt. |
| Tableaux du § 3 | `stats.cjs` sur les relevés | complet 19 parties, 0 victoire, causes stockInsuffisant 16, plusDeCoeur 2 (14, 29), plusDeCellule 1 (17) ; stock médian 40,1, moyen 38,3, max 77,1 ; naïf 11,7 / 25,4 / 74,1 ; aléatoire 14,3 / 20,2 / 77,3 ; inerte 0. Seul raid du relevé : naïf, graine 29, annoncé au tic 3 652, `sauve: false`. J3-71 apparié : sans-Citerne au-dessus du complet de 37,0 ; 36,7 ; 36,6 ; 73,5 ; 37,0 P aux graines 8, 10, 12, 14, 18 ; au plus +6,2 ou −28,9 ailleurs. `pillerPartout` : 0 sur 10, stock moyen 16,6 (médiane 8,8, max 60,5) ; C1 et C2 sous 11 aux graines 2, 3, 7, 8, 9, 10. J3-75 (complet, graines 1 à 30 sauf 26) : `retenueAcceptee` médiane 840, q1 720, q3 900, de 660 à 1 800, 22 sur 29 avant 1 200 ; `c1Atteint` médiane 629 (569, 699 ; 499 à 1 159). Secondes : complet 13,3 en moyenne (max 23,8), naïf 11,6, aléatoire 11,5, inerte 5,2. Tout comme le rapport. |
| Sonde du raid (D2) | `nice -n 19 node tools/sondes/carmin-l33.mjs --graine=g --json` aux graines 1, 2, 10 ; `--variante=expert` aux graines 2 et 3 | 5 parties sur 5 identiques à `sonde-carmin-l3-3.jsonl` (lignes `raid`, `repu`, `fin`) : complet graine 1 `jetons` 360 sur 360 ; graine 2 `jetons` 355, `candidat` 5 ; graine 10 `jetons` 344, `candidat` 16 ; expert repu S 0,1587 (graine 2) et 0,2041 (graine 3), P 0. Les sommes du § 3.4 (3 573 sur 3 600 et 3 213 sur 3 240, soit 6 786 sur 6 840, 99,2 % ; 41 candidats, jamais choisis) se relisent sur le relevé versé. |
| **D2 par un compte indépendant** | `nice -n 19 node jetons.mjs /tmp/contre-l3-3 g complet` (graines 1, 2, 10, 26) | Carmin a 3 jetons. Aux tics de décision (≡ 2 mod 10) dès le tic 3 600, moins de 3 jetons libres : 360 sur 360 (graine 1), 355 sur 360 (2), 344 sur 360 (10), 68 sur 96 (26, jusqu'au plantage). Les décisions à 3 jetons libres (5 et 16) sont exactement les `candidat` de la sonde. Les jetons de Carmin sont presque toujours pris (état 1 : 1 006 sur 1 080 jetons relevés à la graine 1, de même à la graine 2 ; 859 à la graine 10). Empreintes et stocks de fin : ceux du relevé. La cause de D2 est établie sans la sonde. |
| Ablation de la Retenue | `nice -n 19 node tools/arene.mjs --lieu carmin --automate novice --fermer retenue --graines 1-10` | 20 lignes sur 20 identiques à `arene-carmin-l3-3.jsonl` (hors `temps`) ; 281,5 s. Privé 0 sur 10, muni 0 sur 10. |
| Ablation de la Citerne | lecture de `arene-carmin-l3-3.jsonl` | privé 0, muni 0 ; aucun `vouer` ; mêmes avancements et mêmes commandes graine à graine, **mais empreintes différentes aux graines 2 à 10** (m2). |
| Essais avant le code | copie à 161c7be : `node --test --test-name-pattern="\(3\) bis" tests/verif-carmin.test.mjs` ; `node --test --test-name-pattern=l33 tests/outils-diagnostic.test.mjs` | (3) bis : `not ok`, « Cannot read properties of undefined (reading 'automate') » ; fumées : 2 sur 2 en échec, « Cannot find module … mutations-l33.mjs » et « … carmin-l33.mjs ». Comme le dit 161c7be. |
| Ordre des commits | `git show --stat` sur 161c7be, cd88e23, 9dd8541 | 161c7be : `tests/` seuls (2 fichiers, 76 lignes) ; cd88e23 : `tools/` seuls ; 9dd8541 : `docs/` seuls. |
| Données du lieu, règles, essais | `git diff 605e23c 9dd8541 --stat` ; `… -- tests/ \| grep "^-"` | `src/` inchangé (ni `carmin.json`, ni `donnees.js`, ni `intention.js`) ; aucune ligne ôtée dans `tests/` ; aucune règle écrite. Aucun nom de personne ni d'appareil dans le diff. |
| Mutations de l'auteur | depuis la copie propre : `nice -n 19 node tools/sondes/mutations-l33.mjs /tmp/contre-l3-3-mut --json` ; `--verifier` | **4 sur 5 prises**, code 1, 121,8 s ; Q1 1 sur 15 ((3) bis) ; S1, S2, S3 1 sur 1 ; **S4 survit** (0 sur 1), comme le dit lot-l3-3.md § 5 ; `--verifier` : 5 motifs trouvés une fois, code 0. Copie rendue propre. |

## 2. Mutations à moi

Dans `/tmp/contre-l3-3-mut`, une à la fois, fichier rendu après chacune (`mutations-moi.mjs`, 166,0 s) ; l'essai est la
fumée de `carmin-l33` (X1 à X6) ou `tests/verif-carmin.test.mjs` (X7) :

| Mutation | Genre | Résultat |
|---|---|---|
| X1 dans `jetonsDisponibles` de la sonde, un télégraphe compté `n++` au lieu de `n--` | signe | **survit** (1 sur 1 passe) |
| X2 `prendrePiochePassable(P)` avant `A.apres(P, ev)` (l'ordre de `jouerCarmin` inversé) | ordre | **survit** |
| X3 `finally { invaliderEstimateurs(monde); }` → `finally { }` (session des distances de Carmin laissée ouverte) | oubli d'état | **survit** |
| X4 `jetonsDisponibles(org) < RD.jetons` → `<=` | signe (comparaison) | **survit** |
| X5 la condition `pacte` lue avant `jetons` | ordre | **survit** |
| X6 `let r = 0` → `let r = 1` (le repu d'un tic non remis à zéro) | oubli d'état | prise : la fumée échoue |
| X7 `pillerPartout` sans ses options (`options: {}`) | oubli | prise : (3) bis échoue (1 sur 15) |

Les trois mutations demandées (un signe, un ordre, un oubli d'état : X1, X2, X3) survivent toutes, comme S4 : la fumée de
`carmin-l33` ne voit que la graine 1 jusqu'au tic 3 700, où Carmin n'a jamais 3 jetons libres (`jetons` 10 sur 10) ; tout ce
qui vient après la condition `jetons`, et le compte des jetons lui-même, n'est éprouvé par aucun essai (m1). Le chiffre de
D2 tient pourtant : je l'ai refait sans la sonde (§ 1, `jetons.mjs`). Le cahier ne nomme pas de mutation aux critères J3-70
et J3-71 ; celles des en-têtes d'essais sont Q1 et S1 à S4 de `mutations-l33.mjs`.

## 3. Défauts

- **M1 (majeur) — le commit poussé casse l'essai n° 528 ; la suite de `j3` a 7 échecs, pas 6.** 9dd8541 passe dans
  `criteres.json` l'état de J3-71 pour Carmin de « a faire » à « en cours » (la table rendue dit « carmin : en cours
  [poussee : a faire] »). `tests/criteres-j3.test.mjs` (décision 66, l. 63 à 72) attend `/carmin : a faire \[poussee : a
  faire\]/` : il échoue à 9dd8541 et passe à 161c7be (§ 1). La CI du push le montre (run 50519559554, job 155881634493 :
  2 565, 2 558, 7). Le rapport (§ 8 de lot-l3-3.md, la ligne L3-3 de `taches.md`, le résumé) donne « 2 565 essais, 2 559
  passent, 6 échouent, les six de la dette » mesurés **à cd88e23**, avec « ce commit-ci n'ajoute que des documents » : or
  `criteres.json` est lu par des essais. *Attendu* : soit l'état de Carmin laissé à « a faire » (la ligne ne tient pas :
  le rapport lui-même dit la nécessité non montrée, D3), soit l'essai refondu, ancienne forme citée, si le directeur
  adopte « en cours » ; puis la suite rejouée **sur le commit poussé** et le § 8 corrigé.
- **m1 — la fumée de `carmin-l33.mjs` ne garde pas la mesure qui fonde D2.** X1, X2, X3, X4 et X5 survivent (§ 2), avec S4 ;
  l'en-tête de l'essai nomme S4 parmi les mutations « qui doivent faire échouer l'essai », ce qui n'est pas le cas. *Attendu* :
  une fumée sur une graine et une durée où Carmin a 3 jetons libres (graine 2 : 5 `candidat` ; graine 10 : 16), comptes
  exacts des raisons, vue échouer sous X1, X4, X5 ; une assertion qui voie la session fermée après `raisonRaid` (X3) ; un
  cas avec un cœur provisoire repu (S4) ; l'en-tête aligné sur ce qui est pris.
- **m2 — § 3.3 et § 2 de lot-l3-3.md : « bras identiques » et deux médianes arrondies.** L'ablation de la Citerne a les
  mêmes avancements et commandes dans les deux bras, mais des empreintes différentes aux graines 2 à 10 (par exemple
  3 069 395 234 contre 2 698 922 813 à la graine 2) : les parties ne sont pas identiques, seules les grandeurs relevées le
  sont. Les médianes d'avancement de l'ablation de la Retenue sont 0,103 (privé) et 0,6885 (muni) sur le relevé, non 0,105
  et 0,685 (calculées sur les valeurs arrondies du tableau). *Attendu* : « mêmes avancements et mêmes commandes,
  empreintes différentes » ; les médianes exactes.
- **m3 — D1 dit la règle « non écrite » alors que `modele.md` l. 1546 l'écrit.** La ligne de `remplacer` dit « retire
  l'épingle et verrouille **son** jeton 60 tics en gardant la cible » ; pour une épingle de Morsure, son jeton est celui qui
  est immobilisé, ce que fait `leverEpingle`. La proposition (a) de D1 est donc la lettre de la règle, non une règle
  neuve, et la proposition (b) en serait une. Mesuré sous (a), copie jetable : la graine 26 va au bout, perdue (§ 1).
  *Attendu* : D1 reformulé (défaut du code contre la règle écrite, correction (a) avec un essai vu échouer, au premier lot
  qui touche la logique), avec cette mesure ; le Scripté (`politique-carmin.js` l. 117 et 134) remplace la plus vieille
  épingle sans écarter celles de Morsure, ce que le rapport dit déjà.

Hors défaut de la tâche : les cinq fichiers parasites à la racine (`/b.err`, `/b.fin`, `/b.log`, `/c.err`, `/c.log`, du
19/12 16:37) sont toujours là ; l'auteur les a signalés, ils ne sont pas dans le dépôt, je n'y ai pas touché.

## 4. Lecture du diff

- `tools/verif-carmin.mjs` : une variante (`pillerPartout`, Scripté au cran 2), déclarée « approche » du Glouton et non
  le Glouton (R10) ; `verdictCarmin` ne la juge pas (essai (3) bis). Rien d'autre ne change.
- `tools/sondes/carmin-l33.mjs` : `raisonRaid` suit l'ordre de `candidatRaid` (`carmin.js` l. 380 à 389) ;
  `jetonsDisponibles` est la copie exacte de `rivale.js` l. 523 à 529, et `rivale.js` l. 360 passe bien ce compte à
  `candidatRaid`. La sonde lit la logique (hors frontière, ce que son en-tête dit) et ne change pas la partie (empreintes
  égales, § 1). La lecture « approchée » (état du tic précédent) est déclarée ; mon compte indépendant, fait au même point
  de la boucle, rend les mêmes comptes.
- `tools/sondes/mutations-l33.mjs` : sur le modèle de `mutations-l32.mjs` ; refuse le dépôt lui-même (il faut le lancer
  depuis une autre copie que celle qu'il mute : lancé depuis la copie jetable sur elle-même, code 2, comme voulu).
- Essais : ajouts seuls (`tests/verif-carmin.test.mjs` (3) bis ; deux fumées dans `tests/outils-diagnostic.test.mjs`) ;
  aucun essai ôté, sauté ni affaibli ; mais un essai existant (n° 528) est cassé par les registres (M1).
- Aucune donnée de lieu ni règle : `src/` intact ; D1, D2 (jetons de Carmin à 4, `raid.jetons` à 2, jetons libérables)
  vont au directeur sans être joués. Aucune lecture de l'état logique par l'écran (la tâche ne touche pas `src/interface/`).
- Registres : `criteres.json` (valeurs de J3-64, J3-70, J3-71 et état de Carmin à J3-71 : voir M1), `criteres.md` rendu,
  `taches.md` (ligne L3-3), `budget.md` (ligne « L3 (tâche 3) », 0 heure-cœur au plafond, aucun run).

## 5. Pour la suite (au directeur, avec D1 à D6 de lot-l3-3.md)

- M1 se corrige en un commit de registre (et, si « en cours » est voulu, un essai refondu) ; à refaire avant L3-4.
- D2 est solide : sur les graines 1, 2 et 10, Carmin n'a 3 jetons libres que dans 0, 5 et 16 décisions sur 360. Tant que
  cette condition tient, le levier 4 (`raids.desRonde`) ne peut rien changer, et ni J3-35 ni la nécessité de la Poussée
  (D6) ne sont mesurables.
- D1 : la correction (a) est la règle écrite (m3) ; sous (a), la graine 26 finit perdue à 41,1 P, avec deux raids annoncés.
  Elle ne change pas le verdict de J3-70 (0 sur 20).
