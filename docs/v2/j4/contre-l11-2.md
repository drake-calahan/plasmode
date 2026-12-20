# Contre-épreuve de la tâche L11-2 (lot L11, étape 2 : Le noir en données et lancé seul)

Agent des contre-épreuves, qui n'a écrit aucun commit de la tâche L11-2 (cahier du J4, § 8 règle 3). Copie propre :
`git worktree add --detach /tmp/contre-l11-2 aa4c9c0` (tête de `j4` à l'ouverture, vérifiée par `git ls-remote origin
j4` : `aa4c9c0b…  refs/heads/j4`). L'essai d'abord dans deux autres copies (`/tmp/contre-l11-2-essai` à b7343c7,
`/tmp/contre-l11-2-fumee` à c0ace75), les mutations et le relevé dans une troisième (`/tmp/contre-l11-2-mut` à aa4c9c0,
rendue à son texte après chaque mutation), la fusion d'essai de `j3` dans une quatrième (`/tmp/contre-l11-2-fusion`,
fusion abandonnée) ; toutes retirées à la fin. Tous les temps sont pris **sous charge** (4 cœurs partagés avec la file de
`j3` ; charge d'une minute relevée de 1,7 à 4,2 par `uptime`), sous `nice -n 19`, au plus deux processus lourds à la fois.
Cadence de la décision 53 : au conteneur, les essais touchés et nommés ; la suite complète lue dans la CI (§ 6).

**Verdict : renvoyé.** Le fond tient : l'essai précède le code (14 essais, 0 passe à b7343c7 ; la fumée de M30 et M31 en
échec à c0ace75), les 14 essais de la tâche passent, la sonde rend **14 prises sur 14, code 0**, mes trois mutations
(signe, ordre, oubli d'état) et M30, M31 sont prises, le relevé des graines 1 à 10 se rejoue **au bit près** (hors temps)
dans les deux variantes, et la CI de 5860df5 ne montre que les six de la dette. Restent : **un majeur**, D1 (règle 8 :
page.js, fichier chaud de l'acte II, retouché au-delà d'une ligne d'appel, sans le dire au rapport ; la fusion d'essai de
`j3` y montre un conflit neuf) ; **un critère porté non reproduit au sens littéral**, J4-44 point 5 (premier
`chargerLieu` du Noir d'un processus neuf : 3,5 à 4,4 s sous charge, chauffe comprise ; la question E6 est posée au
directeur, je ne la tranche pas) ; et six mineurs (m1 à m6), dont quatre mutations survivantes.

## 1. Ordre essai puis code (git log -p)

| Commit | Fichiers | Constat |
|---|---|---|
| c0ace75 | tests/outils-diagnostic.test.mjs seul (+27 −1) | essai d'abord de la décision 54 (c). Rejoué à ce commit : `nice -n 19 node --test --test-name-pattern='mutations-l11-1b' tests/outils-diagnostic.test.mjs` donne 2 essais, 1 passe, 1 échoue : `not ok 2 - fumée : … porte M30 … et M31 …`, `+ []` contre `- ['M30', 'M31']`. La refonte de l'essai de M18 à M29 (`.slice(0, 12)`) cite sa forme d'avant (7c4420a, l. 2069) ; elle n'affaiblit rien, l'essai neuf exige `slice(12)` égal à `['M30', 'M31']` |
| 9b02f96 | tools/sondes/mutations-l11-1b.mjs seul (+9) | la sonde |
| f9b035a, b7343c7 | tests/j4-lieux.test.mjs, tests/j4-objectifs.test.mjs, tests/j4-lieu-seul.test.mjs seuls | essais d'abord. Rejoués à b7343c7 : `# tests 14`, `# pass 0`, `# fail 14` (noir.json, notions-actes34.json, objectifs-actes34.js, campagne-actes34.js absents). b7343c7 change la scène de J4-45 avant le code (vue 3, flocons à 14 cellules) et cite la forme d'avant dans son message |
| d4ead71 | 15 fichiers de src/ et tools/, aucun de tests/ | le code |
| 5860df5, aa4c9c0 | docs/v2/j4/ seuls | relevé, rapport, registre |

Les sept messages finissent par les deux lignes d'attribution demandées (comptées : 2 sur 2 dans chacun).

## 2. Essais, sonde et mutations

- Les trois fichiers de la tâche à aa4c9c0 : `nice -n 19 node --test tests/j4-lieux.test.mjs tests/j4-objectifs.test.mjs
  tests/j4-lieu-seul.test.mjs` : 14 sur 14 (12,8 s sous charge).
- Fumées : `--test-name-pattern='mutations-l11-1b|mutations-a1'` sur tests/outils-diagnostic.test.mjs : 3 sur 3 (dont
  mutations-a1, cassée pendant la tâche selon l'auteur, réparée par une ligne à part dans tools/arene.mjs).
- Essais touchés (29 fichiers de tests/ dont le nom contient campagne, page, depart, objectif, lieu, porte, arene, j4-noir,
  j4-trame, frontiere) : `nice -n 19 node --test --test-concurrency=2 <les 29>` : **245 essais, 245 passent** (6 min 16 s
  sous charge).
- Sonde : `nice -n 19 node tools/sondes/mutations-l11-1b.mjs /tmp/contre-l11-2-mut` : **14 prises sur 14, code 0**, 23,7 s
  sous charge ; M30 prise par « J4-02 (b) : un gisement dont le centre est sur une borne », M31 par « J4-02 : un lieu de
  l'acte I ou II qui donne vue » (les deux mutations que le cahier nomme, décision 54 c).
- Mutations à moi (script hors dépôt, une à la fois, essais de la tâche) :

| Id | Mutation | Essais | Résultat |
|---|---|---|---|
| X1 | **signe** : `m.vus >= m.n` devient `m.vus > m.n` (objectifs-actes34.js) | j4-objectifs | prise, 3 échecs sur 6 (« vrai à la limite », « variante dCalibre 0 », « tenue interrompue ») |
| X2 | **ordre** : la victoire lue avant la mise à jour de la suite | j4-objectifs | prise, 3 sur 6 |
| X3 | **oubli d'état** : la suite rompue garde son début (`E.debut = -1` ôté) | j4-objectifs | prise, 1 sur 6 (« tenue interrompue … ») |
| X4 | calibre oublié au second `marquerCorps` | j4-objectifs | prise, 3 sur 6 |
| X6 | Provision non comptée dans `monde.apporte` | j4-lieu-seul | prise, 1 sur 3 |
| X9 | depart.js à sa forme d'avant (`graine !== monde.graine`, E3) | j4-lieu-seul | prise, 1 sur 3 (volet 2, graine 3) : E3 est nécessaire, comme l'auteur le dit |
| X10 | `verifierClesActes34(d)` ôté | j4-lieux | prise, 1 sur 5 |
| X11 | Souvenir du sel ignoré | j4-lieu-seul | prise, 1 sur 3 |
| X12 | la page lance le Noir par `creerPartie` sans porté type | j4-lieu-seul | prise, 1 sur 3 |
| X14 | calcite vide encore tenue | j4-objectifs | prise, 1 sur 6 |
| X5 | Provision à chaque lieu de l'acte (la condition `PREMIERS_RANGS` ôtée) | j4-lieu-seul, j4-lieux | **survit**, 0 sur 8 (m1) |
| X7 | plafond des jetons à 7 (`<` devient `<=`) | j4-lieu-seul, j4-lieux | **survit**, 0 sur 8 (m2) |
| X8 | calcite tenue à 9 cellules (`>=` devient `>`) | j4-objectifs | **survit**, 0 sur 6 (m3) |
| X13 | avancement sans le terme des calcites reliées | j4-objectifs | **survit**, 0 sur 6 (m4) |

## 3. Critères portés, rejoués

| Critère | Rejoué | Verdict |
|---|---|---|
| Décision 54 (c) d'abord | § 1 et § 2 (fumée vue échouer, sonde 14 sur 14) | tenu |
| J4-44 points 1 à 4 et 6 | essais 4 à 8 de la tâche ; ok 1060 à 1064 en CI (§ 6) | tenu |
| J4-44 point 5 (chargerLieu en moins de 2 s) | script hors dépôt, un processus neuf par mesure, `performance.now()` autour de `chargerLieu(noir, { graine })` : **premier chargement 3,57 / 3,50 / 4,43 s** (graines 1 à 3, chauffe des objectifs comprise, puisque chargerLieu l'appelle, charger.js l. 418) ; chauffe mise à part : chauffe 2,00 / 2,44 / 1,96 s, puis chargement 1,56 / 1,67 / 1,41 s ; chargements suivants 0,83 à 1,00 s. Pour mesure, le Dédale au même script : premier chargement 2,31 et 2,84 s, suivant 0,05 s | **non reproduit au sens littéral** : sous la borne seulement hors chauffe, ce que dit E6 de l'auteur. Je ne tranche pas E6 |
| J4-45, type 20 `revele` | essais 9 à 14 ; X1 à X4, X14 prises ; ok 1091 à 1096 en CI | tenu, avec m3 et m4 |
| J4-17 volet 2 et volet 1 (c) | essais 1 à 3 ; X9, X12 prises ; ok 1057 à 1059 en CI | tenu |
| Relevé, graines 1 à 10, deux variantes | `nice -n 19 node tools/verif-lieux-j4.mjs --lieu noir --variante sansJoueur --graines 1-10 --essai contre-sans` et `--variante minimal … --essai contre-min`, dans la copie jetable ; comparés ligne à ligne aux relevés commis, champ `temps` ôté : **10 sur 10 identiques dans chaque variante** | tenu |
| Chiffres du relevé (§ 3 de lot-l11-2.md) | recomptés sur mes lignes : sans joueur, perdu 10 sur 10 (plusDeCoeur 7, plusDeCellule 3 aux graines 2, 3, 10), tics 3 655 à 4 541 ; vus en fin 3, 1, 0, 2, 1, 2, 1, 1, 0, 0 ; premier vu 174 à 573 (7 graines) ; calcite 9 au tic 637, graine 3 seule ; M prélevé 0 ; écart de matière ≤ 1,46e-14 ; minimal : finDatee aux graines 1, 6, 7, 8 (178, 190, 63, 123 cellules), plusDeCoeur 5, plusDeCellule 1 ; vus 2, 1, 0, 1, 1, 2, 1, 3, 0, 0 ; graines 9 et 10 de même empreinte de fin que sans joueur ; tic 0 : 80 à 105 cellules, 4 jetons, S 93,566 à 118,343, P 3,711, M 0 | tenu |
| Leviers | aucun appliqué ; aucune ligne de levier au registre | tenu |
| Registre et rapport | `node tools/verif-j4.mjs --taches` à aa4c9c0 : `"ok": true`, aucune violation, une attente (L11-2, la contre-épreuve) ; `--codes` : `"ok": true`, aucun refus ; `npm run verifier` : 241 fichiers, syntaxe correcte | tenu |
| Suite complète | CI relue (§ 6) | tenu |
| E1, E2 (constats) | rejoués : fait 24 → `RangeError lieu : marquesOffertes, des numéros de faits (1 à 23)` ; ambition 9 → `ambition 9 hors de la réserve (1 à 8)` ; colonie sans `richesse10` → `poserGisement : quantité 9.23…, richesse NaN` ; aucun autre lieu n'a de colonie | constats exacts ; la décision reste au directeur (m6) |

## 4. Diff ligne à ligne

- **Tests** : aucun essai sauté, affaibli, renommé ni retiré ; la seule refonte (fumée de M18 à M29) est citée.
- **Données du lieu** : noir.json suit la fiche du § 4.9.1 clé pour clé (positions, quantités, départ pré-simulé,
  objectif, variante, Azur, notions, aides, actes, lentilles), sauf E1 (fait 24 et ambition 9 ôtés) et E2 (`richesse10:
  15` à la colonie), tous deux déclarés au rapport avec une proposition (m6).
- **Règles** : l'objectif 20, les effets portés et le lancement seul suivent le § 4.3, le § 3.13.1 et le § 3.18 ; les
  lectures faites sans décision sont toutes listées en E5 (graine du lancement seul, calcite reliée par une cellule,
  avancement, table des notions à part, Provision aux rangs 10 et 14, refus au-delà du plafond au lieu de la voie du Lobe
  gras, clés de gisement). Rien d'inventé en silence de ce côté.
- **Relevés** : rejoués au bit près (§ 3), rien de recopié.
- **Lecture de l'état logique par l'écran** : aucune ; `ligneObjectifActes34` vit dans la logique, page.js passe par
  `partieSeuleActes34` de src/jeu ; tests/frontiere.test.mjs passe (dans les 245 essais touchés).
- **Règle 8** (fichiers chauds de l'acte II), `git diff --numstat d2dfbb4 aa4c9c0` : campagne.js 3 −1 (import et ligne
  d'appel, forme d'avant citée) ; partie.js 2 −0 (import et ligne d'appel) ; objectifs.js 6 −2 (renvois d'une ligne) ;
  charger.js 6 −3 (imports, `...NOTIONS_J4`, une condition élargie de `&& !estActes34(t)`, un renvoi) ; objectifs-acte2.js
  2 −2 (deux exports, E4) ; depart.js 3 −1 (une condition changée, E3) ; tools/arene.mjs 15 −0 ; **page.js 10 −4** : import,
  `LIEUX_ECRAN` étendu, `nomDuRang` neuf, la résolution du lieu dans `creerSeance` récrite, le choix de la partie dans
  `nouvellePartie` récrit (D1). E3 et E4 sont déclarés ; page.js ne l'est pas.
- **Fusion d'essai de `j3`** (863690f, tête locale de `j3` au moment de l'essai) : à aa4c9c0, conflits dans
  `src/jeu/page.js`, `src/logique/organes/sites-organe.js` et `tests/outils-diagnostic.test.mjs` ; à d2dfbb4 (avant la
  tâche), seulement dans les deux derniers. Le conflit de page.js est neuf : deux blocs, `LIEUX_ECRAN` et `acteIIEcran`
  contre `LIEUX_BANC_ACTE_II`, `LIEUX_U1`, `portePageDe` du lot I5-carmin, et la ligne `const r = …` de `creerSeance`
  contre celle de `j3`.

## 5. Défauts

| Id | Gravité | Fichier | Constat | Reproduction | Attendu |
|---|---|---|---|---|---|
| D1 | majeur | src/jeu/page.js | règle 8 : fichier chaud de l'acte II (le lot I5 de `j3` le modifie) retouché au-delà d'une ligne d'appel (10 lignes ajoutées, 4 ôtées, en cinq endroits), non déclaré au rapport (E3 et E4 ne nomment que depart.js et objectifs-acte2.js) ; la fusion d'essai de `j3` y montre un conflit neuf | `git diff --numstat d2dfbb4 aa4c9c0 -- src/jeu/page.js` → `10 4` ; dans une copie à aa4c9c0, `git merge --no-commit --no-ff j3` → `CONFLICT (content): Merge conflict in src/jeu/page.js` ; le même essai à d2dfbb4 ne liste pas page.js | réduire page.js à un import et des renvois d'une ligne vers campagne-actes34.js (par exemple une fonction `lieuSeulActes34(lieu)` qui rend le rang, et une `partieDeSeance(c, seul, d, options)` qui choisit la partie), ou porter le résidu au directeur avec la fusion d'essai, sur le modèle des décisions 52 (a) et 54 (a) |
| D2 | mineur (critère non reproduit, question déjà posée) | src/logique/lieux/charger.js, noir.json | J4-44 point 5 : le premier `chargerLieu(noir)` d'un processus neuf prend 3,5 à 4,4 s sous charge, chauffe des objectifs comprise ; 1,4 à 1,7 s sans elle | § 3, script hors dépôt, trois graines, sous `nice -n 19` | E6 tranchée par le directeur ; jusque-là, J4-44 ne se dit pas atteint sans réserve |
| m1 | mineur | tests/j4-lieu-seul.test.mjs | « Provision au premier lieu de l'acte seulement » (§ 3.13.1, § 2 point 6 du rapport) sans essai : X5 survit | § 2, X5 | un essai sur un lieu de l'acte III de rang 11 (données fabriquées) où la Provision manque |
| m2 | mineur | tests/j4-lieu-seul.test.mjs | plafond 6 des jetons (Jeton, § 3.13.1) sans essai : X7 survit | § 2, X7 | un essai à 6 jetons de lieu où Jeton n'ajoute rien |
| m3 | mineur | tests/j4-objectifs.test.mjs | la borne des 8 cellules d'une calcite tenue n'est pas éprouvée (la goutte de 200 en couvre 13) : X8 survit | § 2, X8 | une scène à 8 cellules tenues (vrai) et à 7 (faux) |
| m4 | mineur | tests/j4-objectifs.test.mjs | « estimerAvancement croissant avec la mesure » (J4-45) n'est éprouvé que sur les gisements vus : X13 survit | § 2, X13 | un essai où l'avancement croît quand une calcite devient reliée |
| m5 | mineur | src/logique/lieux/notions-actes34.json | la table du § 4.5 donne au Noir les règles `vue` et `gisements.nature` ; la ligne ne porte que `regles: { oeil: "vue" }` | `cat src/logique/lieux/notions-actes34.json` ; § 4.5 du cahier | les deux règles, ou la lecture à une seule règle portée en E5 |
| m6 | mineur | src/logique/lieux/noir.json | E1 et E2 : données du lieu qui s'écartent de la fiche en attendant une décision (déclarées) ; l'essai J4-44 (4), qui recopie la fiche, ne garde ni `marquesOffertes` ni `ambitions`, ni l'absence de `richesse10` de la colonie | § 3, E1 et E2 rejoués | décision du directeur sur E1 et E2, puis la table recopiée de J4-44 (4) étendue à ces clés |

Notes sans défaut : la Provision est posée avant le départ pré-simulé, qui la consomme (S 60 → trésor de 93,6 à 118,3,
P 30 → 3,711 au tic 0) ; c'est la lecture de l'auteur (« comme au C3 »), à confirmer avec E5. Le corps meurt sans joueur
dans 10 graines sur 10 (6:05 à 7:34) : rien à juger avant l'Œil et le Scripté (étape 3).

## 6. Suite complète en CI

- Run 50567347977 (« Vérification », push de 5860df5, job 156031116326), journal relu par `gh api
  repos/drake-calahan/plasmode/actions/jobs/156031116326/logs` et recompté : `# tests 2605`, `# pass 2599`, `# fail 6`,
  `# cancelled 0`. Les six `not ok` : 526 (coupe de tronc contournée), 527 (vraie boucle), 646 (exploration clairsemée),
  648 et 649 (famine du tiers lointain, graines 1 à 5 et 1 à 20), 2410 (trésor à deux nutriments contre 05807ab) : la
  dette nommée, aucun R2 (les essais « décision 66 », « décision 70 », « décision 91 » passent). Les essais de la tâche :
  ok 1057 à 1064, ok 1091 à 1096 ; fumées ok 1535 (mutations-a1), 1606, 1607 (mutations-l11-1b).
- Run 50569811951 (« Vérification », push de aa4c9c0, le rapport seul, job 156038868341), attendu puis relu de même :
  `# tests 2605`, `# pass 2599`, `# fail 6`, `# cancelled 0` ; les mêmes six `not ok` (526, 527, 646, 648, 649, 2410),
  aucun R2 ; les quatorze essais de la tâche et la fumée de M30 et M31 passent, 15 lignes (`ok 1057` à `1064`, `1091` à `1096`, `1607`).

## 7. Au directeur

1. D1 : réduire page.js à des renvois d'une ligne (proposition au § 5), ou accepter le résidu par décision comme 52 (a)
   et 54 (a), en sachant que la fusion de `j3` y aura un conflit à résoudre.
2. D2 : E6 de l'auteur reste la question ; mesure de cette contre-épreuve : 3,5 à 4,4 s chauffe comprise, 1,4 à 1,7 s
   sans, sous charge ; le Dédale, au même script, 2,3 à 2,8 s chauffe comprise.
3. m1 à m4 : quatre essais à ajouter, chacun pris par sa mutation (X5, X7, X8, X13).
4. m5 et m6 : la table des notions et la fiche du Noir à mettre d'accord après les décisions E1, E2, E5.
