# Tâche T1 du J3 : plafond de l'acte I, lexique, pilotage

Tâche T1 (cahier du J3, § 0.9, décision 65 : « après K1 : T1 (décisions 58, 59, 62 a et e) ») et les trois mineurs m1
à m3 que la seconde contre-épreuve de K1 laisse à T1 (docs/v2/j3/contre-k1-b.md). Une tâche, sur `j3`, partie de
3828ca3 (seconde contre-épreuve de K1-1). Toutes les mesures de temps de ce rapport sont prises **sous charge** (machine
de 4 cœurs partagés, calculs sous `nice -n 19`, au plus deux processus lourds à la fois) ; aucune n'est un verdict.

## 1. Commits

| Commit | Genre | Contenu |
|---|---|---|
| c7fe816 | essais seuls | décision 58 : tests/plafond.test.mjs (essai de 3df3ba0 repris, essai neuf des sauvegardes de version 1 et 2), tests/verif-j3.test.mjs (J3-110 et la clé retirée) |
| fdca276 | code et journaux refigés | décision 58 : repris de 2c1f037 (`essais/p0-plafond`), `plafondActeI` retiré, relecture des sauvegardes, verif-j3, modele.md, plafond-empreintes, 13 journaux refigés, empreintes-d58.json |
| 878c48b | essai seul | décision 59 : ANNEXE de tests/lexique.test.mjs et essai neuf |
| fdc47e1 | code | décision 59 : src/interface/textes/lexique.js |
| c91cdf1 | essais seuls | décision 62 (a) : tests/outils-diagnostic.test.mjs (neuf) ; 62 (e) : tranche-ci, arene-agreger-ecran ; m1, m2 (verif-j3), m3 (criteres-j3) |
| 61880b5 | code | décision 62 (e) : tools/tranche-ci.mjs, tools/arene.mjs --agreger, en-tête de batteries-j3.yml |
| 14f9401 | relevé | J3-108 : run 48781313105 relevé, journaux enregistrés, registre des critères |
| (ce commit) | rapport | lot-t1.md, taches.md, budget.md |

Branche de batteries : `batteries/j3-t1-2026-12-11`, commit 815f715 (n'ajoute que `batteries/plan.json` à 61880b5),
run 48781313105, jamais fusionnée.

### Essais vus en échec avant leur code

Rejoués dans un arbre de travail à chaque commit d'essais (le code d'avant), `nice -n 19 node --test <fichiers>` :

```
c7fe816 : tests/plafond.test.mjs tests/verif-j3.test.mjs
not ok 2 - décision 6 du J3 (décision 58, voie a) : le plafond du trésor à l'acte I est PLAFONDS[1] = [15, 0, 0], lu par plafondCoeur ; le paramètre plafondActeI n'existe plus
not ok 3 - décision 58 du J3 : une sauvegarde du J1 (version 1) et une du J2 (version 2) se relisent sans la clé plafondActeI et rejouent 600 tics égaux
not ok 6 - J3-110, décision 58 : le retrait de plafondActeI ne change pas les données d'un lieu de l'acte I ; tout autre changement en est un
# tests 18 / # pass 15 / # fail 3

878c48b : tests/lexique.test.mjs
not ok 1 - lexique : la liste close de l'annexe, famille par famille et terme par terme, figée
not ok 2 - décision 59 du J3 : les termes arrêtés sont dans leur famille, et aucun terme sans emploi n'entre (Photosynthèse, Lenteur, Essaimage, Paroi commune, Canalisation)
# tests 8 / # pass 6 / # fail 2

c91cdf1 : tests/tranche-ci.test.mjs tests/arene-agreger-ecran.test.mjs tests/outils-diagnostic.test.mjs tests/verif-j3.test.mjs tests/criteres-j3.test.mjs
not ok 3 - arene --agreger : les verdicts ne portent aucune durée (ni temps ni heures), à aucune profondeur (décision 62 e)
not ok 18 - tranche-ci : une vraie tranche de 2 graines de J2-38 à Premier contact, lignes « @@ » et fichier réuni
# tests 34 / # pass 32 / # fail 2
```

Les essais de m1, m2, m3 et de la décision 62 (a) passent dès leur ajout (§ 4 et § 6 : ils mordent sur une mutation).

## 2. Décision 58 : plafond de l'acte I, voie (a)

### 2.1 Ce qui est fait

- **Repris de `essais/p0-plafond`** (3df3ba0 pour l'essai, 2c1f037 pour le code) : `PLAFONDS[1]` = 15 remplace la clé,
  `plafondCoeur` lit la table à l'acte I ; src/logique/coeur.js, lieux/charger.js, lieux/chauffe-objectifs.js, les
  quatre JSON de lieux (eveil, detour, contact, lampe : la clé `plafondActeI` ôtée de leurs paramètres), notions.json,
  parametres.js ; et les essais que 2c1f037 refondait (tresor, donnees-lieux, etat, coeur-repu, lignes, partie).
- **La clé disparaît de `org.P`.** parametres.js ne la connaît plus ; `parametres()` refuse donc une clé
  `plafondActeI` comme toute clé inconnue.
- **Relecture des sauvegardes.** src/logique/corps.js, `apresRestauration` : `if ('plafondActeI' in org.P) delete
  org.P.plafondActeI;` avant `parametres(org.P)`. Essai neuf (tests/plafond.test.mjs) : « décision 58 du J3 : une
  sauvegarde du J1 (version 1) et une du J2 (version 2) se relisent sans la clé plafondActeI et rejouent 600 tics égaux »
  (il couvre aussi un état creux de version 3). L'essai de 3df3ba0 est gardé, renommé « décision 6 du J3 (décision 58,
  voie a) … » (ancienne forme citée dans l'essai).
- **J3-110 et la clé retirée.** tools/verif-j3.mjs : `CLES_RETIREES = { plafondActeI: 'décision 58 du J3' }` et
  `donneesLieuChangent(avant, apres)`, qui compare les JSON d'un lieu sans les clés retirées ; `lieuAChange` passe par
  `git show b63cc08:<lieu>`. Sans cela, les quatre lieux de l'acte I auraient « changé depuis b63cc08 » et
  `--batteries` aurait refusé toute batterie. Essai neuf : « J3-110, décision 58 … » (tests/verif-j3.test.mjs) ; preuve
  au run : la tâche `plan` du run 48781313105 accepte `eveil` et `contact` (`{"lot":"t1",…,"lieux":["eveil","contact"],"ok":true}`).
- **modele.md** décrit `PLAFONDS[1]` et la relecture ; la clé n'y figure plus.
- **tools/plafond-empreintes.mjs** réécrit pour la preuve : empreinte « sans clé » (celle de l'ancien `org.P` privé de
  `plafondActeI`), modes `--journal`, `--comparer-journal` (code 1 si une différence n'est pas la clé), `--refiger`,
  `--lignes`, et le relevé scripté.

### 2.2 Journaux et relevés refigés (même commit que le code, fdca276)

Refigés : tests/donnees/j1-01-g1.json et les douze tests/donnees/j2-{campagne,contact,detour,lampe}-g{1,2,3}.json (seules
les empreintes changent : vérifié fichier par fichier). Les relevés d'empreintes cités par les essais de la nuit 1 sont
mis à part dans **tests/donnees/empreintes-d58.json** (lu par tests/arene-j2.test.mjs, refondu) ; les relevés du J2 et
de K1 sous docs/ ne sont pas réécrits (ce sont des pièces datées).

| Pièce | Ancienne empreinte | Nouvelle empreinte |
|---|---|---|
| J1 relu (tests/jumelle.test.mjs) | 1552108506 | 427303872 (= empreinte sans clé de l'ancienne) |
| J2-32 Éveil, expert, graine 4 | 938309908 | 279146790 |
| J2-38 Premier contact, graine 3 | 3809830970 | 4237501160 |
| J2-38 La lampe, graine 4 | 533257532 | 2918488220 |

Les empreintes de chaque point des 13 journaux sont dans les fichiers eux-mêmes (ancien : `git show c7fe816:<fichier>`).

### 2.3 Preuve que la seule différence est la clé

Avant = un arbre de travail à c7fe816 (code d'avant, essais neufs) ; après = fdca276. Commandes :
`nice -n 19 node tools/plafond-empreintes.mjs` (relevé scripté), `--journal <f>` des deux côtés puis
`--comparer-journal`, `--lignes`.

| Mesure | Valeur |
|---|---|
| Relevé scripté (J2-38, 4 lieux × 10 graines) | `{"parties":40,"gagneesDesDeuxCotes":40,"ticsEgaux":40,"empreintesSansPEgales":40,"points":2626,"pointsEmpreinteCompleteEgale":0,"pointsSansCleAvantEgauxCompletApres":2626,"finsSansCleAvantEgalesCompletApres":40}` |
| 13 journaux | `seuleDifferenceLaCle: true` pour les 13 ; 9 398 points (9 390 du J2), 22 fins (21 du J2) ; empreintes enregistrées = rejouées avant ; fins enregistrées = rejouées avant |
| Lignes de la nuit 1 | empreinte sans clé d'avant = empreinte complète d'après pour les trois lignes |
| Durée d'un relevé de journaux | ≈ 14 min 40 s chacun, deux en parallèle, sous charge |

### 2.4 J2-38, graines 1 à 10 des quatre lieux : mêmes tics avant et après

| Lieu | Tics de victoire (graines 1 à 10) |
|---|---|
| Éveil | 1450 1530 1380 1790 1790 1590 1550 1530 1530 1490 |
| Le détour | 6290 × 10 |
| Premier contact | 4020 3240 2940 3060 3420 3120 3240 2940 4620 2940 |
| La lampe | 4520 4820 4500 4600 4580 5060 4530 4470 4870 4590 |

Et au run 48781313105 (après 61880b5) : J1-11 à Éveil, 25 tics égaux à ceux du run 48759282472 de K1 (graines 1 à 25 :
1400, 1530, 1480, …, 1470) ; J2-38 à Premier contact, graines 1 et 2 : 4020 et 3240, comme K1 ; les empreintes, elles,
changent (3918828780 et 3596746198 au lieu de 4093001036 et 2070780170), ce qu'attend la voie (a).

### 2.5 Vérification de livraison de La lampe et du Détour (décision 62 d)

La décision 62 (d) veut que « la tâche qui change La lampe ou Le détour rejoue leur vérification de livraison ». T1 ne
change de leurs données que la clé `plafondActeI`. Rejoué : la vérification de La lampe de la décision 89 du J2 (les
sept variantes, 300 parties, `tools/verif-lampe.mjs`) avant (c7fe816) et après (tête de T1), voir § 7.1 pour le
résultat. Le détour n'a pas d'outil de vérification propre (pas de tools/verif-detour.mjs) ; sa livraison est
rejouée par J2-38 graines 1 à 10 (§ 2.4, 6 290 aux dix graines avant et après) et par ses trois journaux refigés
(§ 2.3).

Écart trouvé en chemin, **antérieur à T1** : 18 des 20 lignes publiées de la variante `prive`
(docs/v2/j2/verif-lampe-d89-prive.jsonl) ne se rejouent plus à l'identique ; graine 1, par exemple, porte `biomasse`
37,62 et `cellulesFin` 73 au fichier publié, 36,95 et 65 rejouée (même tic de victoire 4 730) ; sur 4 graines, l'issue ou
le tic change. Avant T1 et après T1, ces lignes sont les mêmes hors empreinte : T1 n'y est pour rien. Le verdict n'en
bouge pas (J2-33 : 17 perdues sur 20 publiées et rejouées). Ce qui a fait bouger le novice depuis la décision 89 n'est pas
cherché ici (au directeur, § 8).

### 2.6 Repli « puits éteint » (120)

`git grep` sur src, tests, tools : aucune scène ne l'emploie ; seul tests/tresor.test.mjs le testait, refondu par 2c1f037
(repris). Rien ne le remplace, comme le dit la décision 58.

## 3. Décision 59 : lexique

- **L'ANNEXE d'abord** (878c48b) : tests/lexique.test.mjs reçoit les termes de la décision 59, et l'essai neuf
  « décision 59 du J3 : les termes arrêtés … ». Vu en échec : 2 essais sur 8 (le neuf et l'ANNEXE contre lexique.js).
- **lexique.js** (fdc47e1), termes ajoutés en fin de famille : *Organes et tissus* germe, site, vocation ; *Commandes et
  boutons* Choisir, Refaire ; *Feuille du bas et carte de lecture* U, maturité ; *Écrans* Acte I, Acte II ; *Allèles*
  Arborescence, Trésor gonflé, **Symbiose**. 85 sur 85 sur lexique, textes-eveil, textes-j2, carnet-acte1, hud, hud-j2,
  lentilles, lentilles-j2.
- **[Exprimer]** : déjà appliqué depuis la décision 93 (b) du J2 (`RENOMMAGES_ARRETES` de src/interface/textes/acte1.js,
  `bouton('prendre')` rend « Exprimer ») ; rien à changer.
- **Où « Photosynthèse » apparaît encore** (aucun code) : le cahier du J3, lignes 1800, 1865, 3304 (tableau des greffes)
  et 3337 (`greffePhoto`) ; docs/v2/j3/lexique-propose.md ; docs/v2/j3/lot-p0.md lignes 178 et 242. Le nom de code
  `greffePhoto` du cahier est à renommer par le lot qui codera la greffe (proposition au § 8).

## 4. Décision 62 (a) : essais de fumée des outils de diagnostic

Les outils de diagnostic commis sur j3 hors d'une tâche sont ceux du commit 09a7fe2 de P0, celui que relève
`verif-j3 --taches` : tools/repro-r2.mjs et tools/plafond-empreintes.mjs. tests/outils-diagnostic.test.mjs (neuf,
c91cdf1), hors réseau, quatre essais de fumée : repro-r2 rejoue la passe des essais R2 (une reprise, ≈ 9 s sous charge) ;
plafond-empreintes `--comparer` sur des relevés du Scripté ; `--journal`, `--comparer-journal` et `--refiger` sur un
journal court, sans toucher au reste ; sans mode connu, un usage et le code 2. Ils passent sur la tête de T1 ; sur la version 09a7fe2 de
plafond-empreintes, 3 sur 4 échouent. Écart de méthode : plafond-empreintes a été réécrit dans le commit de code de la
décision 58 (fdca276), avant que son essai de fumée existe (c91cdf1) ; l'essai a été vu échouer contre la version
antérieure de l'outil, pas contre l'absence de code.

## 5. Décision 62 (e) : le workflow n'écrit plus aucune durée ; J3-108

- **Essais d'abord** (c91cdf1) : tests/tranche-ci.test.mjs, « vraie tranche » refondu (aucune durée ; ancienne forme
  citée) ; tests/arene-agreger-ecran.test.mjs, essai neuf « aucune durée ». Vus en échec : 2.
- **Code** (61880b5) : tools/tranche-ci.mjs exporte `DUREES = ['temps','tempsCalcul','heures']` et `sansDurees`
  (récursif) ; les lignes passent par `sansDurees`, « @@ tache » ne porte plus `tempsCalcul`. tools/arene.mjs
  `--agreger` écrit chaque sortie par `sansDurees`. En-tête de batteries-j3.yml : le seuil 3 est tenu. Essais
  tranche-ci, arene-agreger-ecran, workflows-j3, releve-ci, criteres-j3, outils-diagnostic : 34 sur 34.
- **Nouvelle poussée** : `batteries/j3-t1-2026-12-11` (815f715), plan de K1 (J1-11 à Éveil 1-25, automate à l'écran ;
  J2-38 Scripté à Premier contact 1-2), chaque case avec son lieu. `verif-j3 --branche origin/j3` et `--batteries` verts
  au conteneur puis dans la tâche `plan`.

| Mesure (run 48781313105) | Valeur | Commande |
|---|---|---|
| Conclusion, tâches | success ; plan 7 s, deux tranches 23 s et 21 s, agreger 7 s | `gh api repos/…/actions/runs/48781313105/jobs` |
| Occupation des machines | 58 s × 4 vCPU = 0,064 heure-cœur | `node tools/releve-ci.mjs --run 48781313105 --sortie docs/v2/j3/batteries/t1-2026-12-11` |
| J1-11, lignes CI = conteneur | `{"comparer":"J1-11-eveil-ecran-1-25","lignesCI":25,"egales":25,"ecarts":[]}`, 25 victoires, D13 « passe » [0,867 ; 1], tic médian 1 480 | `… --comparer J1-11-eveil-ecran-1-25 c11.jsonl --verdicts v.jsonl` (code 0) |
| Verdicts CI = conteneur | `{"verdicts":{"egaux":true,"ci":2,"conteneur":2}}` | idem |
| J2-38, lignes CI = conteneur | `{"comparer":"J2-38-contact-scripte-1-2","lignesCI":2,"egales":2,"ecarts":[]}` | `… --comparer J2-38-contact-scripte-1-2 c38.jsonl` (code 0) |
| Durées dans le journal | aucune : 0 ligne des quatre journaux ne contient `temps` ni `heures` | `grep -c "temps\|heures" tests/donnees/releve-ci/log-14997*.txt` |
| Conteneur, les deux cases | 38 s de mur, deux processus sous `nice -n 19`, sous charge | `nice -n 19 node tools/arene-ecran.mjs --critere 11 --graines 1-25 --sortie c11.jsonl` et `nice -n 19 node tools/arene.mjs --critere J2-38 --lieu contact --variante scripte --graines 1-2 --sortie c38.jsonl` ; `node tools/arene.mjs --agreger c11.jsonl c38.jsonl > v.jsonl` |

Au conteneur, les cases sont jouées par les commandes que `tranche-ci.mjs` lance (`commandesCase`), en un processus
par case au lieu de quatre sous-tranches, pour tenir la règle des deux processus lourds ; les lignes conteneur gardent
`temps` (outil au conteneur, pas le workflow) et la comparaison de releve-ci l'ignore, comme à K1.

J3-108 est inscrit **« passe »** dans docs/v2/j3/criteres.json (run 48781313105, commit 61880b5 sur j3 et 815f715 sur la
branche), sans champ `decision` ; criteres.md rendu par `node tools/verif-j3.mjs --criteres-md` ; tests/criteres-j3.test.mjs
l'accepte (7 sur 7). Les journaux et la liste des tâches sont enregistrés dans tests/donnees/releve-ci/
(jobs-48781313105.json, run-48781313105.json, log-149970193606.txt, log-149970277469.txt, log-149970277528.txt,
log-149970509504.txt), réduits aux étapes utiles et sans le nom du dépôt, comme ceux de K1. Le relevé est dans
docs/v2/j3/batteries/t1-2026-12-11/, avec les mêmes cases au conteneur (`conteneur-*.jsonl`).

Les lignes de J1-11 gardent le champ `duree` (4 800) : c'est l'horizon de la partie en tics, passé à l'outil
(`partieEcran(graine, { duree = DUREE })`, tools/arene-ecran.mjs), pas une mesure de temps ; il n'est pas dans la
liste de la décision 62 (e). Point au directeur (§ 8).

## 6. Mineurs m1 à m3 (contre-k1-b.md)

| Mineur | Essai (c91cdf1) | Correction |
|---|---|---|
| m1 : borne `pc < t.p1` | tests/verif-j3.test.mjs : une contre-épreuve qui cite le dernier commit de sa tâche est refusée | aucune à faire : le code (`pc <= t.p1`) tenait ; l'essai passe dès son ajout et attrape la mutation `pc < t.p1` (sed sur une copie, puis `git checkout`) |
| m2 : `git diff` à deux points | tests/verif-j3.test.mjs : essai neuf sur un dépôt git temporaire (base qui avance après la branche) | idem : le code employait déjà la forme à trois points ; l'essai attrape la mutation à deux points |
| m3 : J3-108 « passe » avec un champ decision | tests/criteres-j3.test.mjs : essai de J3-108 refondu (ancienne forme citée), aides `dureesDuRun` et `refusJ3108` | J3-108 n'est « passe » que sur le journal enregistré d'un run sans durée ; la mutation D2 bis (run 48759282472, champ decision) est refusée |

Le décompte du § 9.3 de lot-k1.md (relevé par m1 de contre-k1-b.md) n'est pas corrigé : c'est une pièce de K1, datée.

## 7. Vérifications d'ensemble

### 7.1 Vérification de La lampe rejouée (décision 62 d)

Rejouée en entier avant (arbre à c7fe816) et après (tête de T1), sept variantes, 300 parties de chaque côté, deux
processus sous `nice -n 19` (≈ 24 min de mur, 1 356 s de calcul côté après, sous charge) :
`nice -n 19 node tools/verif-lampe.mjs --variante <v> --graines 1-100|1-20 --sortie d89-<v>.jsonl` pour complet et
ruee (1-100), sansParade, force0, avance0, avance5400, prive (1-20) ; puis `node tools/verif-lampe.mjs --verdict` sur
les graines 1 à 20 réunies.

| Mesure | Valeur |
|---|---|
| Lignes avant = après, hors `empreinteFin` et `secondes` | 300 sur 300 |
| `empreinteFin` égale avant et après | 0 sur 300 (la clé, attendu) |
| Verdict avant = verdict après | égaux hors `heures` (temps de calcul) : `"passe":false,"manques":["a","b"]`, J2-33 17 perdues sur 20, J2-15 0,351 sans parade et 0,006 avec, J2-38 20 sur 20 avant 6 000 (médiane 4 595), ruée 16 sur 20, (a) 1 perdue, (b) 0 sur 20, (c) 20 sur 20 |
| Verdict = verdict publié (docs/v2/j2/verif-lampe-d89-bilan.txt, ligne VERDICT) | égal sur chaque champ publié |
| Lignes après = lignes publiées (docs/v2/j2/verif-lampe-d89-*.jsonl), hors empreinte et temps | 282 sur 300 ; les 18 autres sont toutes de la variante `prive` (graines 1, 3 à 11, 13 à 20), et elles sont les mêmes avant T1 |

Les lignes rejouées et les deux verdicts sont dans docs/v2/j3/batteries/t1-2026-12-11/verif-lampe/. La livraison de La
lampe tient après T1, au même verdict qu'à la décision 89 du J2 (les manques (a) et (b) y étaient déjà).

### 7.2 npm test et npm run verifier

- `nice -n 19 node --test --test-concurrency=2 "tests/**/*.test.mjs"` (la commande de `npm test`, limitée à deux
  fichiers à la fois pour tenir la règle des deux processus lourds), sur 14f9401 : `# tests 1527`, `# pass 1521`,
  `# fail 6`, en 1 162 s sous charge. Les six échecs sont ceux de la dette et eux seuls : « une coupe de tronc est
  contournée s'il existe une boucle », « la coupe d'une vraie boucle est contournée … », « l'exploration sans cible reste
  clairsemée … », les deux « famine, à +180 s, le tiers lointain … » (graines 1 à 5 et 1 à 20), « trésor : à deux
  nutriments … base de non-régression prise à 05807ab ». Aucun intermittent R2 dans ce passage.
- `nice -n 19 npm run verifier` : code 0, « vérification : 188 fichiers, syntaxe correcte ».

### 7.3 Registre des tâches

`node tools/verif-j3.mjs --taches` : une seule violation, permanente et antérieure, « essais avant le code » de P0
(09a7fe2) ; attentes : P0-2 (contre-épreuve à faire, tâche sans commit sur j3) et T1 (aucune contre-épreuve inscrite,
à faire). Le hash 3828ca3 de la seconde contre-épreuve de K1-1 est reporté dans taches.md.

### 7.4 Budget

budget.md : ligne de T1 (run 48781313105, 58 s, 0,064 heure-cœur ; la colonne « temps de calcul » porte « — », la CI
n'en écrit plus) ; cumul 25,77 heures-cœur sur 219 ; la phrase « que les essais comptent au plafond … est une question
au directeur » est remplacée par la décision 62 (c) ; la note sur le seuil 3 de J3-108 par la décision 62 (e).

## 8. Au directeur

1. **J3-110 tolère une clé retirée** (`CLES_RETIREES` dans tools/verif-j3.mjs) : sans cela, la voie (a) rendait les
   quatre lieux de l'acte I « non livrés ». Proposition : toute clé retirée par décision s'inscrit dans cette table, avec
   la décision qui la retire ; un autre changement de données reste un changement.
2. **« Sauvegarde de version 1 ou 2 »** est lu comme la version du conteneur PLSM (1 au J1, 2 au J2) ; la clé est ignorée
   pour tout état relu, y compris l'état creux de version 3. Proposition : garder cette lecture large (aucune sauvegarde
   ne peut porter la clé après T1).
3. **Les relevés d'empreintes datés** (docs/v2/j2/…, docs/v2/j3/batteries/k1-*) ne sont pas refigés ; les trois
   empreintes de la nuit 1 que lisent les essais sont mises à part dans tests/donnees/empreintes-d58.json, avec
   l'ancienne valeur. Proposition : les pièces datées gardent leur empreinte d'époque.
4. **Lignes publiées de la vérification de La lampe qui ont bougé avant T1** (§ 2.5 et § 7.1 : 18 lignes sur 20 de la
   variante `prive`, le novice ; verdict inchangé). Proposition : la tâche qui adopte la variante S8S (T2, décision 63) republie la vérification
   complète et cherche le commit qui l'a fait bouger.
5. **Le champ `duree` des lignes de J1-11** (horizon en tics, 4 800) reste dans le journal ; ce n'est pas une mesure de
   temps. Proposition : le garder ; s'il faut une lecture littérale de « aucune durée », le renommer `horizon` dans
   arene-ecran.mjs (un renommage de champ, avec son essai).
6. **Noms d'essais refondus** (ancienne forme citée dans chaque essai) : tests/plafond.test.mjs (décision 6 → décision
   58), tests/tranche-ci.test.mjs (« vraie tranche »), tests/criteres-j3.test.mjs (J3-108), et les essais repris de
   2c1f037 (tresor, donnees-lieux, etat, coeur-repu, lignes, partie, arene-j2, jumelle).
7. **Ordre de méthode pour plafond-empreintes** (§ 4) : l'outil a été réécrit dans le commit de code de la décision 58,
   avant son essai de fumée (c91cdf1).
8. **Manquement permanent de P0** (09a7fe2, « essais avant le code ») : reste la seule violation de `verif-j3 --taches`.
9. **« Photosynthèse »** (§ 3) : le cahier l'écrit encore aux lignes 1800, 1865, 3304 et 3337 (`greffePhoto`). Proposition :
   le cahier dit « Symbiose » et `greffeSymbiose`.

## 9. Ce qui n'est pas fait

- Le décompte du § 9.3 de lot-k1.md (m1) n'est pas corrigé (pièce datée de K1).
- Pas de tools/verif-detour.mjs : la livraison du Détour est rejouée par J2-38 et ses journaux, pas par un outil propre.
- Deux fichiers d'erreur parasites (`/prive.log`, `/force0.log`, 671 octets chacun, à la racine du conteneur, hors du
  dépôt) laissés par une commande mal formée ; le retrait est refusé par la garde du conteneur, ils sont sans effet sur
  le dépôt.
