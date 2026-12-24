# Contre-épreuve du lot I5-carmin (J3, rang 22 du § 7.1)

Agent des contre-épreuves, qui n'a écrit aucun commit d'I5-carmin. Copie propre : `git worktree add --detach
/tmp/contre-i5-carmin 5f53242` (la tête du lot, rapport `docs/v2/j3/lot-i5-carmin.md`), plus une copie jetable
(`/tmp/ordre-i5c`) pour rejouer l'ordre essai/code et les mutations. Toutes les durées sont **sous charge** : la file du
J4 tourne sur la même machine. Base du lot : 4ea90e6 ; lot : 3be3bb4 à 5f53242 (19 commits).

**Verdict : tenu.** Chaque critère porté est reproduit, aucun défaut bloquant ni majeur. Trois mineurs (m1 à m3)
restent, ainsi qu'une remarque sur le banc (r1). Les points D1 à D8 de l'auteur sont confirmés et restent au directeur.

## 1. Ordre essai puis code (git log -p, rejoué)

Fichiers par commit (`git show --stat`) : 3be3bb4, e41fa95, 8bd6293, f813cac, 2f370ff, 8eb8cf1, 23486e4 et 49d959f ne
touchent que `tests/` ; b2e8382, 54f3e6d, b3d0874, 645999d, 33a2aea, 07a342a, 863690f et 913b99b ne touchent que
`src/` ou `tools/` ; 0307f53 et b73fc98 portent le banc et les captures ; 5f53242 porte les documents. `git diff 4ea90e6
5f53242 --stat -- src/logique` est vide : ni règle ni donnée de lieu ne change. Chaque message finit par les deux lignes
d'attribution exigées.

Les essais ont été rejoués à chaque commit dans la copie jetable, sur les cinq fichiers touchés (`node --test
tests/carmin-i5.test.mjs tests/carnet-acte2.test.mjs tests/boutons-u1d.test.mjs tests/page-acte2.test.mjs
tests/rencontres-u1.test.mjs`) :

| Commit | Essais | Échecs |
|---|---|---|
| 3be3bb4 (essais) | 30 | 2 : `carmin-i5` au chargement (exports absents), I5-dédale (4) |
| e41fa95 (essais refondus) | 30 | 6 : U1-14, `carmin-i5` au chargement, I5-dédale (4), (7), (1), U1-9 |
| b2e8382 (code) | 39 | 0 |
| 8bd6293 (essai) / b3d0874 (code) | 39 / 39 | 1, I5-carmin (5) / 0 |
| f813cac / 645999d | 39 / 39 | 1, I5-carmin (5) / 0 |
| 2f370ff / 33a2aea | 39 / 39 | 1, I5-carmin (7) / 0 |
| 8eb8cf1 / 07a342a | 39 / 39 | 1, I5-carmin (3) / 0 |
| 23486e4 (fumée) / 863690f (outil) | 40 / 40 | 1, I5-carmin (11) / 0 |
| 49d959f / 913b99b | 40 / 40 | 1, I5-carmin (5) / 0 |

Les chiffres de l'auteur, 2 échecs sur 12 et 5 sur 29, comptent autrement (sans le fichier `carmin-i5` en échec de
chargement, ou sur un autre ensemble de fichiers) ; les mêmes essais échouent. 54f3e6d est du code sans essai neuf : il
répare l'essai d'I4 n° 1145 de `lentilles-acte2`, qui existait déjà et qui échouait sur b2e8382 (rapport § 8). C'est
conforme à la méthode.

**Essais refondus** (lus ligne à ligne). `boutons-u1d` U1-14, `carnet-acte2` (1), (4) et (7), `page-acte2` (1),
`rencontres-u1` U1-9 et `carmin-i5` (5) (deux refontes, 8bd6293 et 49d959f) citent tous leur forme d'avant. Aucun n'est
affaibli :
- (4) ne vérifie plus que les lignes du Dédale, mais ajoute que l'ensemble des lieux vaut `['carmin', 'dedale']`. Les
  lignes de Carmin sont vérifiées par `carmin-i5` (2), sur la même règle : voix, ancrage et lexique.
- `page-acte2` (1) ajoute le refus de Carmin hors banc.
- (5) remplace « 1 colonie » par les pastilles (`{ faites: 1, total: 2 }`) et resserre les longueurs (34 → 29 signes,
  16 pour le but et l'étape).

Aucun test n'est sauté, renommé ni retiré.

## 2. Critères portés, rejoués

| Point | Commande | Constat | Verdict |
|---|---|---|---|
| Suite complète | `nice -n 19 npm test` (copie propre à 5f53242) | 2 592 essais, 2 586 passent, 6 échouent : n° 533, 534, 661, 663, 664, 2381, les six de la dette ; 56 min 28 s réel, sous charge. Aucun intermittent R2 | tenu |
| CI | `gh api …/actions/runs/50575099219/jobs` puis `…/actions/jobs/156055592249/logs` (run « Vérification », push de 5f53242) | `# tests 2592`, `# pass 2586`, `# fail 6`, les mêmes six numéros ; « vérification : 231 fichiers, syntaxe correcte » | tenu |
| `npm run verifier` | `nice -n 19 npm run verifier` | code 0, « 231 fichiers, syntaxe correcte » | tenu |
| `npm run verifier-ecran` | `nice -n 19 npm run verifier-ecran` | code 0, « tous les seuils tiennent » | tenu |
| Registres | `node tools/verif-j3.mjs --taches` ; `--registre` | ok ; attentes : « I5-carmin : aucune contre-épreuve inscrite » (levée par la ligne de ce document à taches.md, revérifiée ensuite) et P0-2, d'avant le lot ; 114 critères | tenu |
| Textes, page du jour 7, lignes, carte de fin, aide (J3-97, J3-98) | `carmin-i5` (1) à (4), dans la suite | passent ; textes relevés par le lexique (`conforme`), aucun terme neuf dans `lexique.js` (le diff n'y touche pas) | tenu |
| 144 (c), Objectif chiffré | `carmin-i5` (5) ; captures | « Stocke 100 P / 2 colonies à plus de 60 P / Manque 86 P / Temps restant 12:00 » vu sur `carmin-1400-g2-02-debut` | tenu |
| 144 (c), Menace du raid daté | `carmin-i5` (6) ; captures ; `rivales/carmin.js` l. 95 et 384 (`rondeDe`, `desRonde`) | (3 − 1) × 1 800 = 3 600, le premier tic de la ronde 3 : « raids dans 6:00 » est juste. Vu sur g2-02, g26j-08 (« peut lancer un raid » à 6:00 restant), g26j-09 (« Raid · 0:16 »), g26j-12 (« Raid en cours ») | tenu |
| 144 (c), bulles colonie, Citerne, Carmin, raid | `carmin-i5` (7) ; captures | vues sur g2-04, g2-07, g2-08 et g26j-09, et sur mon propre banc (`carmin-1400-g2-07-bulle-citerne`). La « puce de la notion neuve » de 144 (c) est rendue par ces bulles : c'est la lecture de l'auteur, à confirmer par le directeur | tenu |
| 144 (c), légende Besoins | `carmin-i5` (8) ; capture g26j-08 | « −9,9 % de P perdu par pouls, hors Citerne / −5 % dans une Citerne » | tenu |
| `controle-acte2` du lieu | suite : n° 474 « J3-92 (Retenue, I1) », n° 476 « J3-92 (vouer et Sphincter, I3) » | passent ; aucun geste neuf | tenu |
| 144 (d), Carmin seul au banc | `carmin-i5` (9), `page-acte2` (1) | `LIEUX_ECRAN_ACTE_II` reste `['dedale']` ; `&banc&lieu=carmin` admis, refusé hors banc | tenu |
| Sonde du carnet | `nice -n 19 node tools/sondes/carnet-carmin-i5.mjs --graines 1-10 --variantes complet` | 10 parties, 0 gagnée, 10 perdues (`stockInsuffisant` à 7 200), 10 conformes ; debut, colonie (aparté et conseil), siteMur, citerne, perdu 10 fois chacune, lysat 1 ; 2 min 23 s | tenu |
| Scripté joué comme la page | `nice -n 19 node tools/sondes/carmin-page-i5.mjs --graines 1-60 --fin 7300` | 60 parties, 0 raid, 0 gagnée, 60 perdues : 54 `stockInsuffisant`, 5 `plusDeCellule` (17 à 5 042, 37 à 3 542, 39 à 3 432, 44 à 4 582, 53 à 6 542), 1 `plusDeCoeur` (49 à 5 081), 0 erreur ; 12 min 23 s | tenu |
| Graine 26 décidée dès le tic 0 | `… --graines 26-26 --fin 7300 --decision0` | raid annoncé au tic 4 222 (pont 6 214, effet 4 402) ; « Cannot set properties of undefined (setting 'etat') » au tic 4 559 | tenu |
| Journal du banc | `… --graines 26-26 --fin 4550 --decision0 --journal <tmp>` | 34 commandes, identique octet pour octet au JSON de `carmin-g26-journal.json` | tenu |
| Banc 1400 × 966, graine 2 | commande du rapport, `SORTIE` vers mon dossier de travail | 13 captures, 0 erreur, 0 chevauchement, carte de fin « Stock trop bas » au tic 7 200 (« Manque 24 P »), finale identique ; 5 min 11 s. Deux bulles sortent à un autre tic (r1) | tenu |
| Banc 1400 × 966, journal 26 | commande du rapport, `SORTIE` vers mon dossier | 15 captures, 0 erreur, 0 chevauchement, panneaux Menace identiques aux tics 3 600, 4 240 et 4 420 ; finale identique ; 2 min 57 s. Trois bulles sortent à un autre tic (r1) | tenu |
| Chevauchement de 11 px avant 913b99b | `git show 0307f53:docs/v2/j3/captures/i5-carmin/carmin-1400-g2-releve.json` | `['objectif', 'menace', 300, 11]` à chaque capture, puis `[]` après | tenu |
| Captures regardées | lecture de g2-02, g2-08, g2-13, g26j-08, g26j-09, g26j-12 et 369-g2-02 | on y lit ce qu'il faut faire, ce qui menace et pourquoi c'est perdu. Le portrait n'a pas la grammaire d'U1 (« Carmin : raids dans » coupé, D8) | tenu |
| Fin gagnée | non portée par l'auteur (atteint : faux) | 0 victoire sur 60 graines, reproduit ; rien n'est fabriqué | non porté |

## 3. Mutations

Elles sont appliquées une à une dans la copie jetable, par remplacement exact, et chacune est remise en place ensuite.
Le script est `mutations.py`, dans mon dossier de travail ; c'est un outil de contre-épreuve, hors dépôt. Essais lancés
à chaque fois : `carmin-i5`, `carnet-acte2`, `page-acte2`, `rencontres-u1`, `boutons-u1d`, `lentilles-acte2`, soit
48 essais.

| Id | Mutation | Issue |
|---|---|---|
| A1 | (en-tête de `carmin-i5`) les deux textes du jour 7 échangés | prise : (1), (9) |
| A2 | la page lue sans la porte | prise : (1) |
| A3 | la colonie ancrée sur G3 (`COLONIES_CARMIN` [3, 8]) | prise : (2) |
| A4 | les lignes du raid sur `raidFini` | prise : (2) |
| A5 | `colonieSousSeuil` sans sa ligne | prise : (3) |
| A6 | la Retenue dans l'aide sans sa notion | prise : U1-14, (4), I5-dédale (7) |
| A7 | une colonie à 50 P comptée au-dessus de 60 | prise : (5) |
| A8 | la menace datée à desRonde × 1 800 | prise : (6) |
| A9 | la bulle de la colonie qui revient après sa fermeture | prise : (7) |
| X1 (signe) | le décompte de la bulle du raid inversé (`vue.tic − a.numero`) | prise : (7) |
| X2 (ordre) | dans `marqueurMenace`, le raid daté lu avant l'épingle du raid annoncé | prise : (6) |
| X3 (oubli d'état) | la valeur de la bulle du raid jamais rafraîchie | prise : (7) |
| X4 (oubli d'état) | `portePageDe` ne reporte plus `lampeEvitee` | prise : (1) |
| X5 (oubli) | les trésors des cœurs hors du stock du panneau | prise : (5) |
| X6 (oubli) | la bulle Citerne sans la condition « site du joueur » (`V[b + EV_A3] === JOUEUR` ôté) | **survit** : 38 essais sur 38 aussi dans les cinq fichiers qui importent `rencontres.js` (m1) |
| X7 (oubli) | `principal.js` sans `grammaireU1` (`const U1 = !J2 || !acteII;`) | **survit** : 359 essais sur 359 dans les 25 fichiers d'essais qui nomment `principal` (m2) |

Le cahier ne nomme pas de mutation aux critères J3-97 à J3-99. Les neuf mutations nommées dans l'en-tête de
`carmin-i5` (A1 à A9) sont toutes prises.

## 4. Mesure à moi : le stock du panneau contre celui de la logique (Choix C3)

Le script `ecart-stock.mjs` (dans mon dossier de travail) joue le Scripté comme la page, graines 1 à 6. Tous les
300 tics et au tic 7 199, il compare le stock que montre le panneau (`modeleHud`, 100 − « Manque N ») à
`stockCompte(monde, joueur, 1)` d'`objectifs-acte2.js`, la lecture de l'évaluation.

Résultat : le panneau est au plus 4,2 P au-dessus de la logique (graine 6) et au plus 6,1 P en dessous (graine 4). « Stock
tenu » n'est jamais en désaccord avec la logique, mais le stock n'approche jamais 100 dans ces parties : le cas du seuil
n'est donc pas éprouvé. L'approximation C3 reste au directeur, avec ce chiffre.

## 5. Lecture du diff

- **Données de lieu et règles.** Aucune n'est touchée (`src/logique` est hors du diff). Les choix d'écran (raid daté au
  tic (desRonde − 1) × 1 800, souche 3 en dur, stock approché, légende statique, issue retirée) sont écrits en
  C1 à C6, au directeur.
- **État logique.** L'écran ne le lit pas : `panneauStock` et `rencontres.js` ne lisent que la trame (champs 11, 36, 38,
  44, 23 et les événements). `ecranDuLieu` lit les données du lieu (`raids`, `objectif`, `gisements`), comme U1e le fait
  pour le Scalpel. `tests/frontiere.test.mjs` passe dans la suite.
- **Relevés.** Aucun n'est inventé ni recopié. Les chiffres du rapport (§ 4) sont tous reproduits par mes commandes
  (§ 2), et le relevé d'avant 913b99b existe bien à 0307f53.
- **D1 à D8 confirmés.** D1 : `principal.js` l. 284 joue le tic 0 au chargement, sans décision. D2 : plantage reproduit.
  D3 : `grep -rn lampeEvitee src/logique` est vide, et le cahier (partie 4, « Portes `lampeEvitee` et `fievre` ») confie
  la porte à la partie 4, pas à I5. D4 : `page.js` l. 239, `graine = graineSeule`. D5 et D6 : vus sur g2-08 et g2-13.
  D7 : 0 raid sur 60, reproduit. D8 : vu sur 369-g2-02.

## 6. Défauts

Aucun défaut bloquant ni majeur.

- **m1 (mineur, essai manquant).** La condition « site du joueur » de la bulle Citerne (`rencontres.js`, branche
  `siteMur`) n'est éprouvée par aucun essai : X6 survit. Le carnet a cet essai (`carmin-i5` (2), « un site qui n'est pas
  du joueur »), la bulle ne l'a pas. Attendu : un essai (7) avec `a3 = 2` qui n'ouvre pas la bulle Citerne.
- **m2 (mineur, essai manquant).** `principal.js` choisit la grammaire d'U1 par `grammaireU1`, sans essai sous Node : X7
  survit. C'est le cas du m1 de contre-i5-dedale. Attendu : la règle de la page (U1, rencontres, `lieuEcran` pour un
  lieu de l'acte II) dans une fonction de `page.js` éprouvée, que `principal.js` appelle.
- **m3 (mineur, en-tête périmé).** L'en-tête de `tests/carmin-i5.test.mjs` dit encore, pour (5), « le temps et la fin de
  la ronde 4 », alors que l'issue est vide depuis 49d959f et que l'essai vérifie `p.issue === ''`. Attendu : l'en-tête
  dit ce que l'essai vérifie.
- **r1 (remarque, banc).** Rejoué, le banc rend les mêmes panneaux, la même fin et 0 chevauchement. Mais 2 bulles sur
  13 (graine 2 : colonie au tic 280 au lieu de 420, pont à 740 au lieu de 780) et 3 sur 15 (journal 26 : colonie, Citerne,
  bulle du raid à 4 420) sortent à d'autres tics. Les bulles vivent en temps d'affichage : c'est E3 de l'auteur. Les
  relevés de bulles du banc ne sont donc pas reproductibles au tic près ; c'est à dire au rapport quand on les cite.

## 7. Au directeur (rien de neuf à trancher par moi)

- Les textes proposés (décision 44), les Choix C1 à C6 et les points D1 à D8 de l'auteur sont confirmés tels qu'écrits.
- Pour C3, l'écart du stock montré contre le stock jugé : de −6,1 à +4,2 P, graines 1 à 6 (§ 4).
- « Puce de la notion neuve » (144 c) : l'auteur la rend par les bulles de la colonie (Retenue) et de la Citerne. Aucune
  puce propre à la notion n'est ajoutée. La lecture est à confirmer.
