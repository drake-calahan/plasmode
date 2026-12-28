# Contre-épreuve du lot L3, tâche 2 (Carmin, Scripté et parade)

Agent des contre-épreuves, qui n'a écrit aucun commit du lot L3. Copie propre : `git worktree add --detach /tmp/contre-l3-2
bd6504f`. Copies jetables : `/tmp/c32-417` (à 417b94a, puis f03d50b et de45efb : essais vus en échec) et `/tmp/c32-mut` (à
bd6504f : mutations). Toutes retirées à la fin. Conteneur à 4 cœurs partagés avec la file du J4, `nice -n 19`, au plus deux
processus lourds : **toutes les durées sont sous charge**. Cahier lu : § 0.31 (décision 144 b : L3 en quatre tâches),
§ 0.30, § 0.29, § 0.28, § 0.8, § 7, § 8 ; partie 4 § 3.1 (Lieu 5, Carmin : Scripté, parade écrite, calcul de nécessité,
leviers), § 2.6 (Scripté de lieu), § 5 (J3-64), § 8.1 et § 8.2. Sondes à moi, hors du dépôt (scratchpad) : `appels.mjs`
(les Appels et les événements du joueur sur une graine), `filtre.mjs` (le Scripté joué tel quel ou sans un type de
commande, avec la même boucle que `creerScripteLieu`), `mutations-moi.mjs` (mes mutations).

**Verdict : tenu.** Chaque point que la tâche porte comme atteint est reproduit, et le point non atteint (J3-64) est
reproduit non atteint, aux mêmes chiffres. Quatre défauts mineurs restent (§ 3) ; aucun bloquant, aucun majeur.

## 1. Ce qui est rejoué

| Point | Commande | Résultat |
|---|---|---|
| Suite complète | `nice -n 19 node --test --test-concurrency=1 "tests/**/*.test.mjs"` (la suite de `npm test`, un fichier à la fois) à bd6504f | **2 562 essais, 2 556 passent, 6 échouent** : n° 522, 523, 642, 644, 645 et 2353, les six de la dette nommée (coupe de tronc contournée et vraie boucle, exploration clairsemée, les deux famines du tiers lointain, « trésor : à deux nutriments … base de non-régression prise à 05807ab »). Aucun intermittent R2. Les 10 essais de `politique-carmin`, ceux de `verif-carmin` et les deux fumées (`mutations-l32`, `carmin-l32`) passent. 4 358 s réel (72 min 38 s), sous charge (la file du J4 a repris pendant la suite). |
| Vérification en CI (push de j3) | `gh api …/actions/runs?head_sha=bd6504f…` puis `…/actions/runs/50503728251/jobs` et `…/actions/jobs/155832500447/logs` | job `verifier` sur bd6504f2127… : « # tests 2562 », « # pass 2556 », « # fail 6 » ; `not ok` 522, 523, 642, 644, 645 et 2353, les six de la dette nommée ; « recalages : 1 lieu livré, 0 clé changée, toutes inscrites », « vérification : 231 fichiers, syntaxe correcte ». Le job est en échec (code 1) à cause de ces six seuls. |
| Vérificateur | `nice -n 19 npm run verifier` | code 0 ; « 231 fichiers, syntaxe correcte ». |
| Registres | `node tools/verif-j3.mjs --registre` ; `--taches` | `--registre` : ok, 114 critères (passe 22, à faire 54, en cours 37, échoue 1). `--taches` : ok, aucune violation ; attente « L3-2 : aucune contre-épreuve inscrite », levée par ce rapport. |
| Verdict et levier sur le relevé de l'auteur | `node tools/verif-carmin.mjs --verdict docs/v2/j3/verif-carmin-l3-2.jsonl` ; `--prochain` | `--verdict` code 1 : J3-64 0 sur 10, `stockInsuffisant` 10, S* 36,579 P, part en Citerne 0,2973, antibiotique 0, C2 prise 0, Citerne tardive 0,1, raids 0 ; événements médians c1Atteint 574 (10), retenueAcceptee 750 (10), c2Atteint 3 159 (5), siteMurCiterne 2 219 (10), citerneActive 2 729 (10), raidAnnonce et lieuGagne absents. `--prochain` code 0 : `directeur`, « aucune condition de levier du § 3.1 ne tient (S* 36.6 P, antibiotique 0 %, C2 prise 0 %, Citerne tardive 10 %) ». Mot pour mot lot-l3-2.md § 5.1. |
| **Relevé rejoué en entier** | `nice -n 19 node tools/verif-carmin.mjs --variante complet,sansCiterne --graines 1-10` puis `--variante sansParade,jardinier,cueillirSansCiterne --graines 1-10` | **50 lignes sur 50 identiques** à `verif-carmin-l3-2.jsonl`, champ à champ hors `secondes` et `essai` ; 568,3 s de calcul sous charge. `--verdict` et `--prochain` sur mes 50 lignes : mêmes sorties que ci-dessus. |
| Tableau du § 5.1 | script sur les 50 lignes | stocks par graine et variante identiques au tableau (0,6 / 78,4 / 42,4 / 0,3 / 12,2 / 9,2 / 77,4 / 36,6 / 78,8 / 36,6 pour le complet) ; 638,5 s au total dans le relevé de l'auteur ; 0 raid dans les 50 parties ; moyennes sansParade = jardinier = 37,24, sansCiterne 42,37, cueillirSansCiterne 19,53. |
| Revenu et part en Citerne (§ 5.2) | champ `rondes` du relevé | ronde 4 : revenuP 8,00 aux graines 2, 7 et 9 ; partCiterne 0,29, 0,17 et 0,24 ; sansCiterne 72,8 à 73,6 P aux graines 2 et 7 à 10. Reproduit. |
| Graine 3 (§ 5.2, D2) | `nice -n 19 node tools/sondes/carmin-l32.mjs --graine=3` | tic 3 600 : joueur sur C2 cran 2, demande 5,09, permise 5,09 ; Carmin sur C2 cran 1, demande 8,93, permise 4 ; N de C2 55,7 → 25,5 (4 200) → 3,1 (4 800) → 0. Chiffres reproduits ; la lecture « deux preneurs à 4 P chacun » ne l'est pas (m1). |
| Graines 8 et 10 (§ 5.2, D7) | `carmin-l32.mjs --graine=8`, `--graine=10` | graine 8 : faim du cœur 0 au tic 5 819, `delie` 104 cellules au tic 5 899, stock 77,66 → 36,47 (6 000) → 36,57 → 36,58 ; permise 4 sur C1 et C2 aux tics 6 600 et 7 200. Graine 10 : `delie` 112 au tic 5 719 (faim précédente au tic 3 839), 77 au tic 6 799 ; stock 77,41 → 36,44 → 36,64 → 36,57. Reproduit. |
| m3 de contre-l3-1.md | script sur `verif-carmin-l3-1.jsonl` (`siteMurCiterne` < 3 600) | naïf 10 ; expert 9 (graine 8 à 4 139) ; novice 8 (graine 3 jamais, graine 8 à 3 719) ; aléatoire 6 (graine 6 à 3 899 ; 5, 7, 9 jamais). La correction de lot-l3-1.md § 6 D2 est juste. |
| Essais avant le code | copie à 417b94a : `node --test tests/politique-carmin.test.mjs tests/verif-carmin.test.mjs` | `politique-carmin.js` absent ; « Cannot find module … politique-carmin.js » ; verif-carmin : 10 passent, 5 échouent — (3) et (6) et (5) ter sur le refus « tâche 2 du lot L3 », (2) ter « expected: 3089, actual: ~ » (c2Revele nul). Comme le dit 417b94a. |
| Fumée étendue avant l'outil | copie à f03d50b, puis à de45efb : `node --test --test-name-pattern=carmin-l32 tests/outils-diagnostic.test.mjs` | à f03d50b : `not ok`, « error: '[]' » ; à de45efb : 1 sur 1. |
| Ordre des commits | `git show --stat` sur 417b94a, 4fec6d3, d823d1a, f03d50b, de45efb, bd6504f | 417b94a ne contient que des essais ; 4fec6d3 le code (`politique-carmin.js`, `scriptes.mjs`, `verif-carmin.mjs`), aucun essai ; f03d50b l'essai seul, de45efb l'outil seul ; d823d1a met les deux sondes **et** leurs fumées dans le même commit (m4). |
| Mutations de l'auteur | `nice -n 19 node tools/sondes/mutations-l32.mjs /tmp/c32-mut` | **19 sur 19 prises**, code 0, 261 s réel sous charge ; mêmes comptes que lot-l3-2.md § 5.4 : P1 1/10, P2 2/10, P3 à P11 1/10, P12 3/10, M1 à M5, M3b et m1 1/14 chacune, chacune par l'essai que le rapport nomme. Copie rendue propre (`git status` vide). |
| Données du lieu | `git diff 59bea39 bd6504f --stat` | `src/logique/` inchangé (ni `carmin.json` ni règle) ; seuls changent `src/interface/automates/politique-carmin.js` (neuf), `tools/`, `tests/` et `docs/`. |
| Frontière | `tests/frontiere.test.mjs` (lit tout `src/interface/automates/`) et lecture des imports | `politique-carmin.js` n'importe que `../lecteur-trame.js` et `./scripte.js` ; il ne lit que la trame. Les sondes lisent la logique, hors frontière, ce que leur en-tête dit. |

## 2. Mutations à moi

Dans `/tmp/c32-mut`, une à la fois, `tests/politique-carmin.test.mjs`, fichier rendu après chacune
(`mutations-moi.mjs`) :

| Mutation | Genre | Résultat |
|---|---|---|
| X1 `vue.tic + 1 >= tA + DELAI_POUSSER` → `vue.tic - 1 >= …` | signe | prise : (6) échoue (9 passent, 1 échoue) |
| X2 `const voulus = [C1, G1]` → `[G1, C1]` | ordre | prise : (2) échoue (l'ordre des Appels du tic 0) |
| X3 `m.antibiotique.clear()` en tête de `retenues` (l'annonce oubliée d'une décision à l'autre) | oubli d'état | prise : (4) échoue (« jusqu'à la fin, l'annonce passée ») |
| X4 `m.ponts.add(num)` ôté | oubli d'état | prise : (7) échoue (« une fois par pont ») |
| X5 `R.mord = true` ôté | oubli d'état | prise : (6) échoue (« une fois chacun ») |
| X6 dans `tools/sondes/carmin-l32.mjs`, le filtre `e.cellules >= 10` des corps déliés ôté | oubli | **survit** : la fumée passe (1 sur 1) ; aucun `delie` du joueur avant le tic 1 210 de la graine 1, l'assertion `every(cellules >= 10)` est vide (m4) |

Le cahier ne nomme pas de mutation au critère J3-64 ; celles des en-têtes d'essais sont celles de `mutations-l32.mjs`.

## 3. Défauts (tous mineurs)

- **m1 — graine 3, la part du joueur sur C2 mal dite (§ 5.2, D2, résumé).** Le rapport dit « deux preneurs à 4 P par pouls
  chacun ». Mesuré (`carmin-l32.mjs --graine=3`) : le joueur prend sur C2 **au cran 2 (Piller), sans plafond**, demande
  3,03 au tic 3 000 et 5,09 au tic 3 600, parce que le Scripté ne pose la Retenue que sur une colonie tenue (étape 2 du
  § 3.1, mutation P11) et que C2 est touchée sans être tenue ; Carmin seule est à 4. La conclusion de D2 tient (avec Carmin
  à 4 P, il ne reste que 0,5 P de repousse au plus fort, 0,15 × 120 / 4 = 4,5), mais le directeur doit savoir que le
  joueur pille C2 avant de la tenir : une Retenue posée sur toute colonie touchée serait une piste côté Scripté, au même
  titre que la règle de rivale proposée. *Attendu* : la phrase corrigée, et D2 complété de la part du joueur.
- **m2 — graines 1, 4, 5 et 6 : la cause n'est pas mesurée, et un chiffre est faux (§ 5.2 ; D1).** « le corps fond à 37 à
  52 cellules » : 37, 40 et 52 aux graines 1, 5 et 6, mais **103** à la graine 4 (relevé, `cellulesFin` et ronde 4). Le
  rapport ne dit pas que **C1 est perdue aussi** : N de C1 revient à 117,0, 119,5 et 112,1 aux graines 1, 4 et 5 (plus
  d'extraction). « Le Scripté n'arrive pas à tenir C2 avec une seule colonie et la Citerne à nourrir » n'est appuyé par
  aucune mesure ; `sansCiterne` perd aussi ces graines (6,8 ; 1,0 ; 11,8 ; 0,5 P). Mesures à moi, graine 4
  (`appels.mjs`) : G1 est ré-Appelé à 72 fins de pouls et G3 à 52 (gisements atteints mais jamais tenus : l'épingle est
  consommée, le Scripté la repose), 128 `intentionAtteinte`, 84 `coeurDeplace`, 3 `delie` ; le Rendre du tic 5 519
  (structure 3, code de type 4, en (20, 54), près de G0 vide) coupe l'extraction de C1 (demande 2,49 au tic 5 400, 0 au
  tic 6 000) ; sans aucun Rendre (`filtre.mjs`), la graine 4 finit à 15,45 P au lieu de 0,33, toujours perdue. D1 dit
  « Les causes mesurées (§ 5.2) sont du côté des règles et des données » : c'est mesuré aux graines 2, 7 et 9 (8,00 P par
  pouls, f de 17 à 29 %, au plus 78,8 P), et l'argument central tient (même ces graines restent sous 100 P) ; mais 6
  graines sur 10 perdent d'abord pour des raisons non établies (1, 4, 5, 6, et 8, 10 que D7 nomme), et 1 (graine 3) en
  partie par le Scripté (m1). *Attendu* : D1 borné aux graines 2, 7 et 9 ; la cause des graines 1, 4, 5 et 6 marquée « non
  établie », avec les chiffres ci-dessus, pour la sonde de la tâche 3.
- **m3 — écarts du Scripté non inscrits au § 4.** Lus dans `politique-carmin.js` contre le § 3.1 : (a) étape 5, le cahier
  dit « si le lien qui sert C2 est un Pont » ; le code exige aussi C2 **tenue** et prend tout Pont à **15 cellules** de C2
  (`RAYON_PONT`), sans lire s'il sert C2 ; (b) étape 6, « Appel sur la colonie servie par le pont visé » : le code appelle
  toujours C2 ; (c) étape 9, « cran du pouls du J2 (règles de `politique-lampe.js`) » : ni fait ni dit. Aucun raid dans les
  50 parties, donc aucun effet mesuré. *Attendu* : E7 à E9 au § 4 et à D6.
- **m4 — la fumée de `carmin-l32.mjs` ne garde pas le seuil des corps déliés, et d823d1a mêle essais et outils.**
  Mutation X6 survivante (§ 2) : à la graine 1 jusqu'au tic 1 210, aucun `delie` du joueur ; l'en-tête de f03d50b dit que
  la fumée « attend » les corps déliés de 10 cellules ou plus, elle ne l'éprouve pas. d823d1a commet les deux sondes avec
  leurs fumées (à L3-1, la fumée de `mutations-l31` était commise seule avant, 001673f). *Attendu* : un essai qui voie un
  petit délié filtré (une durée ou une graine où il en vient un de moins de 10 cellules), écrit avant, vu échouer sous X6.

Remarque sans défaut : `scripteCarmin` garde son refus « tâche 2 du lot L3 » (`tools/verif-carmin.mjs` l. 177), devenu
inatteignable depuis que `scriptes.mjs` connaît `carmin` ; aucun essai ne l'éprouve plus (les formes d'avant de (3) et (6)
sont citées dans l'essai, comme il faut).

## 4. Lecture du diff

- `politique-carmin.js` suit l'ordre du § 3.1 et le contrat du § 2.6 (`creerMemoireCarmin`, `politiqueCarmin`,
  `paradeCarmin`, constantes exportées ; options nommées, `RangeError` hors domaine). Écarts E1 à E6 inscrits et
  justifiés ; m3 pour ceux qui ne le sont pas.
- `tests/politique-carmin.test.mjs` (neuf, 10 essais) et `tests/verif-carmin.test.mjs` : (3) et (6) refondus, forme d'avant
  citée mot pour mot (le refus et `assert.equal(r.status, 2)`) ; aucun essai ôté, sauté ni affaibli ailleurs (`git diff
  59bea39 bd6504f -- tests/` : seulement des ajouts hors de (3) et (6)).
- Aucune donnée de lieu ni règle neuve : `carmin.json` intact, `src/logique/` intact ; les propositions (D1 b et c, D2, D3)
  vont au directeur sans être jouées.
- Registres : ligne L3-2 de `taches.md` ; `criteres.json` (J3-64, J3-71 : valeurs et commit, états inchangés) et
  `criteres.md` rendu ; `budget.md`, ligne « L3 (tâche 2) », 0 heure-cœur au plafond. La correction m3 de `lot-l3-1.md`
  est juste (§ 1).
- Aucun nom de personne ni d'appareil dans le diff (relu).

## 5. Pour la suite (au directeur, avec D1 à D7 de lot-l3-2.md)

- La conclusion de D1 tient sur les graines où deux colonies sont tenues (2, 7, 9 : 8,00 P par pouls, au plus 78,8 P) :
  le Scripté du § 3.1 n'atteint pas 100 P avec ces données. Mais un levier de données ne suffira pas tant que 6 graines
  sur 10 perdent avant d'en arriver là (m2, D7) ; la sonde de la tâche 3 devrait lire d'abord les graines 1, 4, 5, 6, 8
  et 10 (topologie, faim du cœur, ré-Appels de G1 et G3, Rendre près de G0).
- La part du joueur sur C2 au cran Piller (m1) est à mesurer avec la règle proposée en D2.
