# Contre-épreuve de la tâche T1 du J3

Tâche éprouvée : T1 (cahier du J3, § 0.9, décisions 58, 59, 62 a et e ; mineurs m1 à m3 de contre-k1-b.md), commits
c7fe816 à 3f96338 sur `j3`, branche de batteries `batteries/j3-t1-2026-12-11` (815f715), rapport docs/v2/j3/lot-t1.md.
Agent : l'agent des contre-épreuves, qui n'a écrit aucun commit de T1. Copie propre : `git worktree add --detach` à
3f96338 ; copie « avant » à 3828ca3 (le parent de c7fe816) ; copie des commits d'essais (c7fe816, 878c48b, c91cdf1) ;
copie jetable pour les mutations, remise au propre après chacune (`git status --porcelain` vide à la fin). Toutes les
durées citées sont prises **sous charge** (4 cœurs partagés, `nice -n 19`, au plus deux processus lourds) et ne font
pas verdict. Mes scripts de contre-épreuve sont à moi (relevés d'empreintes, Scripté, lignes de la nuit 1, mutations) :
ils n'emploient pas tools/plafond-empreintes.mjs, l'outil de l'auteur.

**Verdict : tenu.** Chaque critère porté est reproduit ; aucun défaut bloquant ni majeur ; quatre mineurs (§ 6).

## 1. npm test et npm run verifier

| Mesure | Valeur | Commande |
|---|---|---|
| npm test, tête 3f96338 | `# tests 1527`, `# pass 1521`, `# fail 6`, `# skipped 0`, `# todo 0` ; 1 171 s sous charge | `nice -n 19 node --test --test-concurrency=2 "tests/**/*.test.mjs"` (la commande de `npm test`, deux fichiers à la fois) |
| Les six échecs | exactement ceux de la dette nommée : 325 « coupe de tronc contournée … », 326 « vraie boucle … », 420 « exploration sans cible reste clairsemée … », 422 et 423 « famine, à +180 s, le tiers lointain … » (graines 1 à 5 et 1 à 20), 1446 « trésor : à deux nutriments … base de non-régression prise à 05807ab » ; aucun intermittent R2 | idem |
| npm run verifier | code 0, « vérification : 188 fichiers, syntaxe correcte » | `nice -n 19 npm run verifier` |
| Vérification en CI de j3, relue par `gh api …/jobs/<id>/logs` | run 48781259987 (61880b5), tâche 149970003751 : 1527 / 1521 / 6 ; run 48789439054 (3f96338), tâche 149998269934 : 1527 / 1521 / 6 ; dans les deux, les mêmes six numéros 325, 326, 420, 422, 423, 1446 | `gh api repos/…/actions/runs/<id>/jobs` puis `actions/jobs/<id>/logs` |

## 2. Essais avant leur code (git log -p et essais rejoués aux commits d'essais)

L'historique : c7fe816 ne touche que tests/plafond.test.mjs et tests/verif-j3.test.mjs ; 878c48b que
tests/lexique.test.mjs ; c91cdf1 que cinq fichiers d'essais ; le code vient dans fdca276, fdc47e1 et 61880b5. Rejoués
dans la copie des commits d'essais :

```
c7fe816 : nice -n 19 node --test tests/plafond.test.mjs tests/verif-j3.test.mjs
not ok 2 - décision 6 du J3 (décision 58, voie a) : … (« la valeur de la table à l'acte I »)
not ok 3 - décision 58 du J3 : une sauvegarde du J1 … (« J1 : la clé plafondActeI est ignorée à la relecture », attendu true, obtenu false)
not ok 6 - J3-110, décision 58 : … (« Cannot convert undefined or null to object » : CLES_RETIREES absent)
# tests 18 / # pass 15 / # fail 3

878c48b : nice -n 19 node --test tests/lexique.test.mjs
not ok 1 - lexique : la liste close de l'annexe, famille par famille et terme par terme, figée
not ok 2 - décision 59 du J3 : les termes arrêtés sont dans leur famille, …
# tests 8 / # pass 6 / # fail 2

c91cdf1 : nice -n 19 node --test tests/tranche-ci.test.mjs tests/arene-agreger-ecran.test.mjs tests/outils-diagnostic.test.mjs tests/verif-j3.test.mjs tests/criteres-j3.test.mjs
not ok 3 - arene --agreger : les verdicts ne portent aucune durée (ni temps ni heures), à aucune profondeur (décision 62 e)
not ok 18 - tranche-ci : une vraie tranche de 2 graines de J2-38 à Premier contact, lignes « @@ » et fichier réuni
# tests 34 / # pass 32 / # fail 2
```

Les trois décomptes de l'auteur (3 sur 18, 2 sur 8, 2 sur 34) sont reproduits. Les essais de fumée de la décision 62 (a),
posés sur la version 09a7fe2 de tools/plafond-empreintes.mjs : 3 sur 4 échouent (« --comparer », « --journal … »,
« sans mode connu »), comme l'écrit l'auteur. Écarts de méthode : § 6, mineur 1.

## 3. Critères portés, rejoués

### 3.1 Décision 58 : la seule différence est la clé

| Point | Mon relevé | Commande |
|---|---|---|
| Les 13 journaux refigés : rien d'autre que les empreintes ne change | 13 sur 13 : le fichier d'avant (3828ca3) et celui d'après, privés de `empreintes` et `empreinteFin`, sont égaux | `git show 3828ca3:<f>` contre le fichier de la tête, par un script à moi |
| Rejeu indépendant de 5 journaux sur 13 (j1-01-g1, j2-detour-g2, j2-contact-g1, j2-lampe-g3, j2-campagne-g2, 4 blocs) | 3 009 points et 8 fins : l'empreinte d'avant privée de la clé = l'empreinte complète d'après en chaque point (3 009 sur 3 009, 8 fins sur 8) ; l'empreinte d'après = l'empreinte refigée du fichier (3 009 sur 3 009) ; la clé est dans `org.P` à chaque point d'avant, à aucun d'après ; 169 s sous charge | `empreintes-moi.mjs <copie> <journal> 1` (avant) et `… 0` (après), puis comparaison |
| J1 relu (tests/jumelle.test.mjs) | avant : 1552108506 complète, 427303872 sans la clé ; après : 427303872 | `j1-relu-moi.mjs` sur les deux copies |
| Les trois lignes de la nuit 1 (tests/donnees/empreintes-d58.json) | avant, complète = ancienne (938309908, 3809830970, 533257532) ; avant sans la clé = après = nouvelle (279146790, 4237501160, 2918488220) ; mêmes tics (1 790, 2 940, 4 600) | `lignes-moi.mjs` (jouerLieu de tools/arene-j2.mjs) sur les deux copies |
| J2-38, Scripté, graines 1 à 10 des quatre lieux | 40 sur 40 gagnées des deux côtés, 40 tics égaux, 40 empreintes de fin (avant sans la clé = après) ; tics égaux au tableau de lot-t1.md § 2.4, graine par graine ; 189 s sous charge | `scripte-moi.mjs <copie> 1 10 1|0` |
| Sauvegardes de version 1 et 2 | l'essai neuf de tests/plafond.test.mjs passe à la tête, échoue à c7fe816 (§ 2) | npm test |
| modele.md | `plafondActeI` n'y figure plus que dans la phrase de son retrait et de sa relecture (lignes 621 et 1437) ; le tableau des paramètres ne l'a plus | `git grep -n plafondActeI` |
| Repli « puits éteint » | aucun emploi comme paramètre dans src, tools, tests ; seuls des commentaires et le nom de l'ancien essai refondu | `git grep -n "puits éteint"` |

### 3.2 Décision 62 (d) : vérification de livraison de La lampe rejouée

Je n'ai pas rejoué les 300 parties de chaque côté ; j'ai rejoué un sous-ensemble et recompté les pièces :
- les lignes enregistrées par T1 (docs/v2/j3/batteries/t1-2026-12-11/verif-lampe/) contre les lignes publiées du J2
  (docs/v2/j2/verif-lampe-d89-*.jsonl), hors `empreinteFin` et `secondes` : 282 sur 300 ; les 18 autres sont toutes de la
  variante `prive` (graines 1, 3 à 11, 13 à 20), comme le dit l'auteur ;
- `prive`, graines 1 à 20, rejouée avant (3828ca3) et après (3f96338) : 20 sur 20 égales hors empreinte, 0 empreinte
  égale ; après = lignes enregistrées par T1, empreinte comprise, 20 sur 20 ; après = lignes publiées du J2, 2 sur 20.
  La dérive de `prive` précède donc T1 ;
- `complet`, graines 1 à 10, après : 10 sur 10 égales aux lignes enregistrées (empreinte comprise) et aux lignes publiées
  (hors empreinte) ;
- `node tools/verif-lampe.mjs --verdict` sur les lignes enregistrées des graines 1 à 20 (140) : code 1 (manqué), verdict
  égal à verdict-apres.json hors `heures`, `passe` false, manques a et b, comme la ligne VERDICT publiée
  (docs/v2/j2/verif-lampe-d89-bilan.txt).

### 3.3 Décision 59 : lexique

Les onze termes sont dans leur famille (lexique.js et ANNEXE identiques, essais verts) ; Lenteur, Essaimage, Paroi
commune, Canalisation, Photosynthèse et Prendre absents. [Exprimer] était déjà là. La liste des lieux où
« Photosynthèse » reste écrit est incomplète (§ 6, mineur 3).

### 3.4 Décision 62 (e) et J3-108 : relus par gh api et recomptés

| Point | Mon relevé |
|---|---|
| Run 48781313105 | « Batteries J3 », push, `batteries/j3-t1-2026-12-11`, 815f715, success ; quatre tâches : plan 7 s, tranches 23 s et 21 s, agreger 7 s, 58 s × 4 vCPU = 0,064 heure-cœur (budget.md : 0,064, cumul 25,71 + 0,064 = 25,77) |
| Branche de batteries | `git diff --stat 61880b5 815f715` : `batteries/plan.json` seul ; la tâche plan écrit `{"base":"origin/j3","ok":true,"fichiers":["batteries/plan.json"]}` et `{"lot":"t1",…,"lieux":["eveil","contact"],"ok":true}` |
| Lignes « @@ » des quatre journaux | 0, 26, 3 et 4 lignes ; aucune clé `temps`, `tempsCalcul` ni `heures`, à aucune profondeur ; `duree` sur 27 lignes (4 800 pour J1-11, null pour J2-38 : l'horizon en tics, pas une mesure) |
| Journaux enregistrés (tests/donnees/releve-ci/log-*.txt) | lignes « @@ » identiques à celles que rend l'API (empreinte md5 des lignes égale, tâche par tâche) |
| Cases rejouées au conteneur par mes commandes | `nice -n 19 node tools/arene-ecran.mjs --critere 11 --graines 1-25` et `nice -n 19 node tools/arene.mjs --critere J2-38 --lieu contact --variante scripte --graines 1-2`, puis `node tools/arene.mjs --agreger` : J1-11 25 sur 25 lignes égales aux lignes de la CI (hors `temps`), J2-38 2 sur 2 (tics 4 020 et 3 240), verdicts 2 sur 2 égaux et sans durée ; `node tools/releve-ci.mjs --run 48781313105 --comparer …` : `{"egales":25,"ecarts":[]}`, `{"egaux":true,"ci":2,"conteneur":2}`, `{"egales":2,"ecarts":[]}` |
| Registre | J3-108 « passe », run 48781313105, sans champ `decision` ; criteres-j3 et la table rendue verts |

### 3.5 Registre des tâches

`node tools/verif-j3.mjs --taches` (avant cette contre-épreuve) : une seule violation, « essais avant le code », P0
(09a7fe2) ; attentes : P0-2 et T1 (« aucune contre-épreuve inscrite »). Le hash 3828ca3 est reporté.

## 4. Mutations

Une à la fois, dans la copie jetable, essais visés lancés sous `nice -n 19` ; chaque copie remise au propre.

| Mutation | Essai qui échoue |
|---|---|
| N1 décision 6 : `PLAFONDS[1]` = [60, 0, 0] | plafond « décision 6 du J3 » (1 sur 3) |
| N2 décision 6 : `plafondCoeur` lit `PLAFONDS[2]` à l'acte I | idem (1) |
| N3 décision 6 : 15 en dur à l'acte I | idem (1 ; la ligne de la table changée le temps de l'essai le prend) |
| N4 décision 6 : `plafondCoeur` lit `org.P.plafondActeI` | plafond (2) |
| N5 décision 58 : clé refusée à la relecture (ligne `delete` ôtée) | plafond « décision 58 du J3 : une sauvegarde … » (1) |
| N6 décision 58 : clé gardée après `parametres()` | idem (1) |
| N7 J3-110 : textes comparés tels quels | verif-j3 « J3-110, décision 58 » (1 sur 16) |
| N8 J3-110 : toute clé retirée ignorée | idem (1) |
| N8b J3-110 : la clé ignorée même gardée avec une autre valeur | idem (1) |
| N9 62 (e) : `temps` laissé sur les lignes de tranche-ci | tranche-ci « vraie tranche » (1 sur 4) |
| N10 62 (e) : `--agreger` écrit `temps` et `heures` | arene-agreger-ecran « aucune durée » (1 sur 3) |
| N11 62 (a) : `--comparer` compte l'empreinte complète d'avant | outils-diagnostic « --comparer » (1 sur 4) |
| N12 62 (a) : `--comparer-journal` rend 0 sur une autre différence | outils-diagnostic « --journal … » (1) |
| N13 62 (a) : `--refiger` touche `issue` | idem (1) |
| N14 62 (a) : repro-r2 sans `octetsApres` | outils-diagnostic « repro-r2 » (1) |
| N15 m1 : `pc < t.p1` | verif-j3 « J3-111 : la contre-épreuve suit … » (1) |
| N16 m2 : `${base}..HEAD` | verif-j3 « forme à trois points, m2 » (1) |
| N17 m3 : J3-108 « passe » sur le run 48759282472 avec un champ `decision` | criteres-j3 (2 sur 7, dont « J3-108 n'est « passe » que sur … ») |
| N18 59 : « Symbiose » remplacée par « Photosynthèse » | lexique (2 sur 8) |
| N19 chargeur : le refus d'un lieu qui porte `plafondActeI` ôté | donnees-lieux « le plafond de l'acte I est la règle de l'acte … » (1 sur 18) |
| **S (signe, à moi)** : `!(cle in b)` → `(cle in b)` dans `donneesLieuChangent` | verif-j3 « J3-110, décision 58 » (1) |
| **O (ordre, à moi)** : la clé ôtée après `parametres()` dans `apresRestauration` | plafond « décision 58 » et jumelle « versionEtat 1 » (2 sur 11) |
| **E (oubli d'état, à moi)** : la clé ôtée du seul joueur, pas d'Azur | plafond « décision 58 » (1 ; la sauvegarde du J2 à Premier contact porte Azur) |
| E2 (à moi) : `sansDurees` ne descend plus dans les tableaux | **survit** (tranche-ci, arene-agreger-ecran : 7 sur 7) : mineur 4 |

23 mutations sur 24 prises ; toutes celles que le cahier et l'auteur nomment sont prises.

## 5. Lecture du diff

- **Code** : coeur.js (table seule lue, provisoire inchangé), parametres.js (clé ôtée de SCALAIRES, d'ENTIERS et de la
  validation), corps.js (la clé ôtée avant `parametres()` à la relecture, pour tout état relu), charger.js (`surcharges`
  ôté ; un lieu qui porte encore la clé est refusé), chauffe-objectifs.js, verif-j3.mjs (`CLES_RETIREES`,
  `donneesLieuChangent`, `lieuAChange` par `git show`), tranche-ci.mjs (`DUREES`, `sansDurees`), arene.mjs (`--agreger`
  par `sansDurees`), en-tête de batteries-j3.yml, lexique.js : conformes aux décisions 58, 59 et 62 (e).
- **Données des lieux** : les quatre JSON de l'acte I ne perdent que `"plafondActeI": 15,` (une ligne chacun) ;
  notions.json : `"poussee": "plafondActeI"` → `"acte"` (le nom de la règle qui fait la Poussée nécessaire suit le
  retrait). Rien d'autre : aucun changement de données sans décision.
- **Règle neuve** : aucune. Le refus d'un lieu qui porte la clé et la tolérance de J3-110 (`CLES_RETIREES`) sont des
  gardes de cohérence de la décision 58 ; la seconde est au directeur (lot-t1.md § 8, point 1).
- **Essais refondus** : tresor, donnees-lieux, etat, coeur-repu, lignes, partie, arene-j2, jumelle, tranche-ci,
  criteres-j3 ; chacun cite son ancienne forme ; aucun seuil recalé, aucun essai sauté ni retiré (`# skipped 0`,
  `# todo 0`). L'essai de arene-j2 garde la comparaison de toute la ligne et ajoute que l'ancienne empreinte est celle du
  relevé de la nuit 1. tresor joue J1-27 à 60 en posant `PLAFONDS[1][0]` le temps de la partie, avec `try/finally`.
- **Relevés** : rien d'inventé ni de recopié que je n'aie retrouvé (§ 3). Aucune lecture de l'état logique par l'écran
  (T1 ne touche à l'interface que par lexique.js). Aucun nom de personne ni d'appareil ; les journaux de CI enregistrés ne
  portent que le nom du projet dans les chemins du coureur.

## 6. Défauts (tous mineurs)

1. **Essais commis avec leur code, dans fdca276.** Les essais refondus de la décision 58 (tresor, donnees-lieux, etat,
   coeur-repu, lignes, partie, arene-j2, jumelle) et une assertion neuve (« un lieu qui porte encore plafondActeI est
   refusé », quelle que soit sa valeur) sont dans le commit de code, pas dans c7fe816 : ils n'ont pas été vus échouer
   seuls sur j3. Ils mordent (N19 pris) et la règle de fond est tenue par les essais de c7fe816 ; l'auteur ne le déclare
   que pour plafond-empreintes (§ 4 de son rapport). Attendu : les refontes dans le commit d'essais, ou l'écart déclaré.
2. **plafond-empreintes réécrit avant son essai de fumée** (fdca276 avant c91cdf1) : déclaré par l'auteur ; l'essai
   échoue bien sur la version 09a7fe2 (3 sur 4, reproduit).
3. **Liste incomplète des « Photosynthèse » du cahier.** lot-t1.md § 3 et § 8 (point 9) citent les lignes 1800, 1865,
   3304 et 3337 ; `grep -n "hotosynth\|greffePhoto"` sur le cahier (copie de travail et copie du montage, identiques,
   6 262 lignes) en trouve 19, dont 1775, 1801, 1901, 2905, 2936, 3310 (le tableau des greffes, et non 3304), 3340,
   3348, 3369, 5106, 5674 et 5851 hors du texte des décisions. La proposition au directeur (« Symbiose » et
   `greffeSymbiose` partout) doit porter sur toutes.
4. **La descente de `sansDurees` dans les tableaux n'est tenue par aucun essai** (mutation E2 survit). Aucune ligne
   d'aujourd'hui ne porte de durée dans un tableau, d'où mineur. Attendu : un essai avec une durée dans un tableau
   d'objets.

Remarques sans défaut : tests/coeurs.test.mjs, ligne 124, garde un commentaire qui nomme encore `plafondActeI` comme
plafond du cœur de départ. tools/verif-contact.mjs existe ; T1 ne l'a pas rejoué, et la décision 62 (d) ne nomme que La
lampe et Le détour.

## 7. Au directeur (de cette contre-épreuve)

- Les points 1 à 9 de lot-t1.md § 8 restent à trancher ; j'ai vérifié les faits qu'ils citent, sauf la liste des
  « Photosynthèse » (mineur 3).
- La dérive de la variante `prive` de La lampe (18 lignes publiées sur 20 qui ne se rejouent plus, verdict inchangé)
  est confirmée antérieure à T1 ; sa cause n'est pas cherchée ici.
