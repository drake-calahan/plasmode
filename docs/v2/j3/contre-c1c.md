# Contre-épreuve de la tâche C1c du J3 (C1-6, décision 73)

Agent des contre-épreuves, qui n'a écrit aucun commit de C1c. Copie propre : `git worktree add --detach /tmp/contre-c1c
31eb434` ; historique rejoué et mutations dans une seconde copie jetable (`/tmp/contre-c1c-jet`), une mutation à la fois,
remise à l'état commis après chacune. Toutes les durées sont **sous charge** (4 cœurs partagés, `nice -n 19`, au plus 2
processus lourds). Pièces lues : § 0.11 (décisions 72 à 75), § 0.10, § 0.9, § 2.2 (J3-01 à J3-04) et la décision ouverte
11 du cahier du J3 ; lot-c1.md § 12 ; contre-c1b.md et contre-c1b-b.md (m1 à m5, n1) ; le diff 988cd80..31eb434 ligne à
ligne. Aucun run de CI dans C1c (budget.md : 0) : aucun journal à recompter. Les sondes de cette contre-épreuve sont au
scratchpad de la session, dossier `contre-c1c` (`sonde.mjs`, `sonde-eveil.mjs`, `sonde-e-bande.mjs`, `muter.py`,
`muts.sh`), en lecture seule sur l'état logique.

**Verdict : tenu.** Chaque critère porté par C1c (73 a, b, c, e, g, h) est reproduit, et la mesure de 73 (d) qui le
renvoie au directeur aussi ; aucun défaut bloquant ni majeur ; quatre mineurs (§ 6). Le lot C1 reste ouvert sur (d), comme
le dit lot-c1.md § 12.9.

## 1. Suite, vérificateur, registre

| Point | Commande | Constat | Verdict |
|---|---|---|---|
| Suite complète à 31eb434 | `nice -n 19 npm test` | 1 624 essais, 1 618 réussis, 6 échecs, exactement la dette nommée : 349 et 350 (coupe de tronc contournée, vraie boucle), 447 (exploration clairsemée), 449 et 450 (famines du tiers lointain), 1533 (« trésor : à deux nutriments … base de non-régression prise à 05807ab ») ; aucun intermittent R2 ; 729 s sous charge ; 0 skipped, 0 todo | tenu |
| Vérificateur | `nice -n 19 npm run verifier` | code 0 (« vérification : 191 fichiers, syntaxe correcte ») | tenu |
| J3-111 avant ma ligne | `node tools/verif-j3.mjs --taches` | `"ok": true`, aucune violation ; attentes P0-2 et C1-6 (« aucune contre-épreuve inscrite ») ; excusées 09a7fe2 (69 f) et 7ece9fa (74 a) | tenu |
| Tête poussée | `gh api repos/drake-calahan/plasmode/branches/j3` | 31eb434… = tête locale | tenu |
| Messages de commit | `git log --format=%B 988cd80..31eb434` | 10 commits, titres « v2 : », chacun fini par les deux lignes demandées ; aucun autre identifiant de modèle dans les messages ni le diff | tenu |

## 2. Essais d'abord (historique)

Ordre lu dans `git log -p 988cd80..31eb434` : 034d569 → a6af18d ; e9f6691 → 8284c54 ; dadf71b → d7398f9 ; 7264bf5 →
74bb5cc ; puis 5cca3a2 (essais seuls, après leur code : écart 1 déclaré) et 31eb434 (documents). Chaque commit d'essais ne
touche que `tests/` ; chaque commit de code ne touche que `src/logique/` et `docs/v2/modele.md`. Rejoué, dans la copie
jetable, à chaque commit : `nice -n 19 node --test --test-concurrency=2 tests/changement-type.test.mjs
tests/tissus-passifs.test.mjs`.

| Commit | Constat | Verdict |
|---|---|---|
| 034d569 (essais 73 a) | 3 échecs sur 26 : « une cellule dont le chantier déborde … », « la bande nourrie … le devient » (périssable), « le front … devient cuirasse, payée en P » | tenu |
| a6af18d (code 73 a) | 0 sur 26 | tenu |
| e9f6691 (essais 73 b) | 1 échec sur 27 : « J3-04, points 1 et 2 » (le front adossé ne pose pas la demande sous Q ≥ 0,5) | tenu |
| 8284c54 (code 73 b) | 0 sur 27 | tenu |
| dadf71b (essais 73 c) | 2 échecs sur 29 : les deux essais du retrait | tenu |
| d7398f9 (code 73 c) | 0 sur 29 | tenu |
| 7264bf5 (essais 73 e) | 2 échecs sur 31 : bande aux veines tenues (grenier au tic 599), disque nourri sans montage | tenu |
| 74bb5cc (code 73 e) | 0 sur 31 | tenu |

Aucun essai retiré, sauté ni renommé : `grep -c "^test("` passe de 13 à 17 (changement-type) et de 10 à 20
(tissus-passifs), et aucun titre d'avant ne manque (diff des titres vide côté « avant »). Deux refontes citent leur
ancienne forme : l'essai des points 1 et 2 (forme 6947dd6/2239e9d, front d'une colonne, gardée comme `points12(1)` après
`points12(2)` ; pour une colonne, `a.front` = `a.cs`, rien d'affaibli) ; le montage « usage tenu » du point 3 (`usage = u`
devient `usage = u + absorbe`, pour que l'usage que lit la règle reste u ; sans tableau `absorbe`, la forme d'avant).

## 3. Lecture du diff

- **transport.js** : (a) la part de type `manqueType(...)` divisée par `1 − perte·dt` de la cellule (point d'appel
  `tauxPerte` s'il n'est pas neutre), à l'appétit (l. 523) et au plafond de la fin du transport (l. 802) ; seule la part
  de type est divisée, le besoin de croissance ne l'est pas (lettre de 73 a). Sans périssable, division par 1. (e) le
  tableau de travail `absorbe` (Σk poidsFlux[k]·xa/dt), remis à 0 avec l'usage. Rien d'autre.
- **tissu.js** : (c) retrait d'une demande de cuirasse, de gaine ou de grenier dont l'indicateur du tissu visé est < 1 ;
  toute autre demande garde q = 1 et n'est jamais retirée (vocation) ; la cellule est ensuite évaluée au même passage
  (Choix, au directeur). (e) `usage − absorbe` à l'entrée et au retour du grenier (Choix pour le retour, au directeur).
- **parametres.js** : `seuilQ` 0,5 → 0,2 (décision 73 b, citée en commentaire). Aucune autre donnée.
- Aucun JSON de lieu, aucune scène (`src/logique/scenes.js` intact : 73 g), aucun fichier d'interface ; aucune lecture de
  l'état logique par l'écran. modele.md suit le code.
- Règles hors décision : les deux Choix ci-dessus, déclarés au directeur (lot-c1.md § 12.10, points 2 et 3) et fixés par
  un essai chacun ; pas de règle neuve silencieuse.

## 4. Critères et mesures rejoués (sondes à moi)

`nice -n 19 node sonde.mjs /tmp/contre-c1c` (scènes écrites par moi, mêmes montages que les essais), `sonde-e-bande.mjs`,
`sonde-eveil.mjs`, à 31eb434 :

| Point | Mesure de l'auteur | Mesure rejouée | Verdict |
|---|---|---|---|
| 73 (a) organes de la bande nourrie, perte[P] = 0,0174, demande au tic 10 | tics 150, 151, 153, 155, 157, 157, 157, 162 | les mêmes ; écart de matière au plus 7,9e-16 | tenu |
| 73 (a) front d'une colonne sous le périssable | demande au tic 179 ; cuirasses aux tics 325 à 329 (à a6af18d) | demande au passage 179 ; cuirasses 325 à 328 à 31eb434, et 325 à 329 en rejouant la sonde de l'auteur (`c1c/sonde-a.mjs`) à a6af18d : le chiffre vaut à son commit | tenu |
| 73 (b) Q du front adossé ; deux avancées | 0,2167 aux bouts, 0,26 au milieu ; 0,1625 | recalculé à la main sur la scène : 0,65 × 1/3 = 0,2167 (deux voisines derrière, une au front), 0,65 × 2/5 = 0,26, 0,65 × 1/4 = 0,1625 ; l'essai des points 1 et 2 passe sous 0,2 et échoue sous 0,5 et 0,22, celui des avancées échoue sous 0,15 (§ 5) | tenu |
| 73 (c) rivale tuée au tic 200 | retrait au passage 209, jamais cuirasse | retrait au passage 209, aucune cuirasse en 700 tics | tenu |
| 73 (e) disque r = 5 sur un gisement r = 2, sans montage | 4 greniers au passage 2 649 ; aucun sous l'ancienne lecture | 4 greniers au passage 2 649 (13 cellules) ; `absorbe` tenu à 0 avant `tissusPassifs` (ancienne lecture) : aucun en 3 000 tics | tenu |
| 73 (e) bande aux veines tenues, usage non tenu | 6 sur 8 au passage 599 ; 0 en 1 500 tics avant | 6 sur 8 au passage 599 ; 0 en 1 500 tics sous l'ancienne lecture | tenu |
| 73 (d) bande nourrie de J3-04 (8 cellules, tics 100 à 900) | règle 7 à 8 ; D > Dmax/4 seul 6 à 7 ; \|Qm\| seul 7 à 8 ; arêtes 71 à 86 % | règle 7 à 8 ; D relatif 6 à 7 ; \|Qm\| 7 à 8 ; arêtes 71 à 86 % : plus de la moitié, le jugement de 73 (d) échoue, le retour au directeur est celui que la décision prévoit | tenu |
| 73 (d) Éveil, commandes de tests/partie.test.mjs, tics 300 à 3 000 | 45 à 146 cellules ; règle 35 à 79 ; D relatif 13 à 41 ; \|Qm\| 34 à 79 ; arêtes 9 à 20 % | mêmes plages (avec la commande du tic 151 que la sonde de l'auteur omettait) | tenu |
| 73 (e) compteurs d'Éveil (35 contre 41 cellules) | — | non rejoué (acte I, règle inactive, n'est pas un critère) | non reproduit |
| 73 (h) n1 et signe de mtEcart au plafond | essais neufs | pris par leurs mutations (§ 5) | tenu |
| 73 (g) | scenes.js intact | `git diff 988cd80..31eb434 --stat` ne le touche pas | tenu |

## 5. Mutations

`muts.sh` : une à la fois, sur tests/changement-type, tissus-passifs, tissu-types et perissable-p (56 essais),
`node --test --test-concurrency=2` ; sans mutation, 0 échec.

| Mutation | Origine | Résultat |
|---|---|---|
| signe : `absorbe[i] -= …` au lieu de `+=` | à moi | prise, 4 (les quatre essais de 73 e) |
| ordre : indicateurs du retrait permutés (cuirasse lue sur qG, gaine sur qC) | à moi | prise, 2 (les deux essais du retrait) |
| oubli d'état : `typeCible[i] = SANS_DEMANDE` ôté du retrait | à moi | prise, 2 |
| bord : retrait à q ≤ 1 | à moi | prise, 5 |
| plafond : `P.perte[k]` (par seconde) au lieu de `perte·dt` | à moi | prise, 2 |
| appétit : `perteK` (par seconde) au lieu de `perte·dt` | à moi | **survit** (m1, § 6) |
| J3-01 (a) chantier oublié par perirHorsTissu | cahier | prise, 5 |
| J3-01 (b) trésor oublié | cahier | prise, 2 |
| J3-01 (d) perirHorsTissu avant le transport | cahier | prise, 2 (essais de 73 a) |
| m4 de contre-c1b.md, sous la règle neuve : seuil remis à 0,5 | décision 73 b | prise, 1 (points 1 et 2) |
| m5 : aucun retrait | décision 73 c | prise, 3 |
| n1 : sansContact divisé par 2 au contact | décision 73 h | prise, 1 |
| signe de mtEcart au seul plafond | décision 73 h | prise, 1 |

Les 22 mutations de l'auteur (lot-c1.md § 12.7) : ses résultats « après » (muts-apres.txt) disent toutes prises ; j'en ai
rejoué cinq de même nature (seuil 0,5, aucun retrait, n1, signe au plafond, division ôtée/altérée au plafond), avec les
mêmes comptes d'échecs pour les quatre identiques.

## 6. Défauts

Aucun bloquant, aucun majeur. Mineurs :

- **m1.** La grandeur de l'appétit de type sous le périssable n'est gardée par aucun essai : l'appétit qui divise par
  `1 − perteK` (taux par seconde, 10 fois trop) au lieu de `1 − perte·dt` passe les 56 essais, car le plafond ramène le
  chantier au manque exact et l'essai « chantier au manque » ne lit que l'ouverture. L'écart change le flux tiré vers la
  cellule (environ 1,6 % de la part de type). Attendu : un essai qui lit, sur un tic, ce que l'appétit tire (dT ou le
  débit vers une cellule en demande sous le périssable) contre le calcul, à 1e-12.
- **m2.** Les cinq essais de 5cca3a2 viennent après leur code (écart 1, déclaré ; même genre que m7 de C1b). Vus
  échouer sous leurs mutations, ici aussi (m5, n1, signe au plafond).
- **m3.** Le titre de l'essai du point 5 garde « Q ≥ 0,5 » alors que la règle est 0,2 (déclaré, au directeur).
- **m4.** Les sondes du § 12 de lot-c1.md (et les miennes) sont au scratchpad de la session, hors dépôt : les chiffres ne
  se rejouent pas depuis le dépôt seul. Je les ai rejoués avec des sondes écrites à part (§ 4), égaux.

## 7. Au directeur (inchangé par cette contre-épreuve)

La décision 73 (d) revient avec les mesures de lot-c1.md § 12.5, que je reproduis (bande : 71 à 86 % des arêtes au seuil
relatif) ; les Choix de (c) (évaluation au même passage) et de (e) (retour du grenier hors absorption) ; le titre du point
5 ; criteres.json, où J3-01 à J3-04 restent « a faire ». Le lot C1 n'est pas fermé.
