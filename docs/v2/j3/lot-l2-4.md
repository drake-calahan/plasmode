# Lot L2 du J3, tâche 4 : Le dédale, politique écran (`LU`, J3-81 ; décision 115 a, e, g)

Politique écran du Dédale (cahier du J3, partie 4 § 8.1, tâche 4 : « politique écran et `LU` » ; J3-81 ; J3-90 et J3-100
de la partie 5 ; § 0.22, décisions 115 et 117). Base : `j3` = 579bb9d (la contre-épreuve de R5). Les données et les règles
du lieu ne changent pas (`node tools/verifier-recalages.mjs` : « 1 lieu livré, 0 clé changée, toutes inscrites »).

**En bref.**
- La politique écran du Dédale joue le lieu par l'écran seul : le Scripté du lieu, nourri d'une vue rebâtie de la seule
  sortie d'`observer()`, puis ses décisions jouées par gestes à travers `controle.js`. Elle gagne la graine 1 au tic 5 770,
  comme le Scripté. Sur `observer()` seul, elle décide comme le Scripté à chaque tic de décision des graines 1 à 10
  (0 écart).
- Le Scripté déclare `LU`. J3-81 (a) et (b) ont leur ligne du Dédale.
- Le dédale est inscrit au tableau « Livraisons » du registre des recalages : il est livré au sens du § 5.
- 115 (a), (e) et (g) sont faits, l'essai d'abord.
- Joués par gestes, les graines 1 à 10 donnent 8 victoires sur 10 (les graines 6 et 9 sont perdues). `npm run
  verifier-ecran` rend le code 1, parce que Le dédale ouvre toutes les notions de l'acte II. Ces deux points vont au
  directeur (§ 7).

## 1. Fait

### 1.1 Commits (dans l'ordre, sur `j3`, après 579bb9d)

| Commit | Contenu |
|---|---|
| 65c12de | essais d'abord, vus en échec (13 sur 72 dans les six fichiers, § 1.3) ; commis seuls |
| 2ae6ae9 | code : politique écran, `LU`, vue observée, `GRANDEURS_J2`, `POLITIQUES_ECRAN_ACTE2.dedale`, ligne « Livraisons », 115 (a) et (e), sondes suivies |
| 92ad9c7 | essai ajouté après le code (vue observée : trésor, plafond, réglages ; écart E1), vu en échec sur la vue observée de 65c12de |
| c82bef5 | essais d'abord : fumées de `mutations-l24.mjs` et `dedale-ecran-l24.mjs` (scripts absents), vues en échec, commises seules |
| 555a8e4 | outils : `tools/sondes/mutations-l24.mjs`, `tools/sondes/dedale-ecran-l24.mjs` |
| (rapport) | ce rapport, errata 115 (g), registres (criteres.json et .md, taches.md, budget.md) |

### 1.2 La politique écran (partie 4 § 8.1 ; partie 5 § 5.3 ; J3-100)

- `src/interface/automates/politiques-ecran.js` : `LIEUX_ECRAN_ACTE2 = ['dedale']`. `creerPolitiqueEcran('dedale',
  options)` construit le Scripté du Dédale (`politiqueDedale`, `creerMemoireDedale(options)`) et le nourrit de la vue
  rebâtie par `creerVueObservee()` depuis la sortie d'`observer(vue, { j2: true })`, comme les politiques écran du J2.
  Les politiques ne lisent aucune logique. `LIEUX_ECRAN_J2` est inchangé.
- `src/interface/automates/vue-observee.js` : la vue observée refait aussi ce que le Scripté du Dédale lit en plus des
  Scriptés du J2 :
  - le trésor et le plafond de S du premier cœur (champ 11, `CO_TRESOR`, `CO_PLAFOND`), depuis la jauge `coeur` ;
  - le cran, la Curiosité et φC du tableau de bord (champ 29), depuis `apercus.reglages`.

  Le reste du tableau de bord reste à 0. Forme d'avant, citée en tête du fichier : ni tableau de bord, ni trésor, ni
  plafond.
- `tools/verifier-ecran.mjs` : `POLITIQUES_ECRAN_ACTE2 = { dedale }`. La fabrique rend `(o, sortie) => decider`
  (décision 96 i). Forme d'avant : `{}`.
- `docs/v2/j3/recalages.md`, tableau « Livraisons » : `| dedale | 01e9f05 | décision 115 (§ 0.22) … |`.
  - 01e9f05 est le commit dont les relevés de la tâche 3 ont été joués.
  - `dedale.json` est le même depuis fbc0d2d.
  - Le paragraphe d'en-tête dit que Le dédale est livré (sa forme d'avant est citée).
  - `lieuLivre('dedale')` est vrai, ce qui suit :
    - `npm run verifier-ecran` joue Le dédale par sa politique écran, et le couloir des aides n'est plus joué ;
    - J3-81 (a) porte sur `politique-dedale.js`.

  Le dédale est livré au sens du § 5 de la partie 4 : J3-60, J3-68, J3-70, J3-73 et J3-74 tiennent, et chacun a sa
  contre-épreuve (contre-l2d.md, contre-l2-3.md ; § 0.22 : « La refonte du Dédale tient »).

### 1.3 `LU` et la table des grandeurs (J3-81 b ; J3-90)

- `politique-dedale.js` exporte `LU`, une table figée. Chaque entrée donne le champ de la trame, son nom (celui de
  `trame-format.js`) et les colonnes lues :

  | Champ | Nom | Colonnes |
  |---|---|---|
  | 1 | `entete` | `EN_TIC`, `EN_W`, `EN_H` |
  | 3 | `proprio` | — |
  | 7 | `gisements` | `GI_NUMERO`, `GI_X`, `GI_Y`, `GI_RESTE`, `GI_TENU_RAYON` |
  | 9 | `epingles` | `EP_NUMERO`, `EP_X`, `EP_Y`, `EP_TYPE`, `EP_T0` |
  | 10 | `jetons` | `JE_LIBRES`, `JE_X`, `JE_Y` |
  | 11 | `coeurs` | `CO_X`, `CO_Y`, `CO_TRESOR`, `CO_PLAFOND` |
  | 15 | `structures` | `ST_NUMERO`, `ST_X`, `ST_Y`, `ST_ETAT` |
  | 29 | `tableauBord` | `TB_CURIOSITE`, `TB_PHI_COEUR` |
  | 30 | `pioche` | `PI_ETAT` |
- `src/interface/grandeurs-affichees.js` : `GRANDEURS_J2` (18 lignes). Ce sont les grandeurs du J2 (§ 5.8 du cahier du
  J2) qui « restent » (partie 5 § 5.2). Chaque ligne donne un `id`, sa `grandeur`, ses `champs` et son `chemin` dans
  `observer()`.
  - Exemples : `ecran` (champ 1, `tic`), `carte` (champs 3, 20, 11, décision 90 d du J2), `flocons` (7), `coeur` (11),
    `structures` (15), `apercus` (29), `pioche` (30).
  - `GRANDEURS_AFFICHEES` (acte II) est inchangée. **Choix** (§ 7, D3) : le § 5.8 du J2 est une table du cahier, sans
    module ; J3-81 (b) avait besoin de la lire.
- `tests/donnees-lus.test.mjs` (neuf, nommé par la partie 5 § 9) :
  - J3-81 (b) pour chaque lieu de `LIEUX_ECRAN_ACTE2` : chaque entrée de `LU` est dans la trame (numéro et nom). Ses
    colonnes sont exportées par `lecteur-trame.js`. Une grandeur affichée porte le champ, et son chemin est une clé
    d'`observer()` sur la trame du tic 0.
  - `GRANDEURS_J2` est figée, ses ids sont uniques (aussi avec l'acte II), et ses champs sont dans la trame.
  - J3-90, Le dédale, graine 1, partie entière (gagnée au tic 5 770). La vue lue par le Scripté est enveloppée d'un
    relevé (`Proxy`, comme J2-52) :
    - chaque clé lue est une partie d'un champ de `LU` (tic, W, H et N valent pour l'en-tête) ;
    - chaque champ de `LU` est lu au moins une fois ;
    - sa grandeur est dans `observer()` du même tic ;
    - la politique écran, sur `observer()` seul, rend à chaque tic les mêmes commandes que le Scripté (24 décisions).
  - La vue observée : trésor, plafond, cran, Curiosité et φC refaits d'`observer()` égaux à la trame (graine 1, tic 600).
- `tests/frontiere.test.mjs`, J3-81 (a) : la politique de chaque lieu livré de l'acte II (`lieuLivre`) existe. Elle
  n'importe rien de `src/logique/` ni de `src/jeu/` (imports analysés, chemins calculés refusés), elle tient la frontière
  de l'essai d'avant et elle exporte `LU`. L'essai exige que Le dédale soit livré.

### 1.4 Décision 115

- **(a)** `creerMemoireDedale` prend `garde = true, dehors = true` par défaut. La forme d'avant (`false`) est citée au
  docstring et en tête du fichier.
  - `tools/verif-dedale.mjs`, `VARIANTES` : `complet` sans options, `sansDeplacer` et `autoCoupe` avec leur seule option.
    Formes d'avant (L2D, avant L2D) citées.
  - Le Scripté de chaque variante joue toujours garde et dehors : le relevé complet 1 à 10 est rejoué à l'identique
    (§ 5).
  - `tools/sondes/dedale-l2.mjs` : « aucun » reste sans morceau (`SANS_MORCEAU` : chaque morceau de la marche économe à
    faux, puis les options). La fumée de la sonde est inchangée.
  - Les motifs Y3 (`mutations-l2d.mjs`) et F6 (`mutations-l2r.mjs`) suivent le code, formes d'avant citées. Leur
    `--verifier` rend le code 0.
- **(e)** `prochainEssai` :
  - Quand le dernier essai porte `seuil.tient === true` (seuil 112 e), il ne propose aucun levier. Si les critères
    tiennent, il rend « tenu ». Si un critère manque, il rend « directeur », sans levier (Choix, § 7 D4).
  - « Sort après 11:00 » se lit sur la médiane des tics de sortie (`medianeTv > 6 600`). Avant, il suffisait d'une sortie
    au-delà de 6 600.
  - `--prochain` joint à chaque essai son seuil (`seuilL2d` sur ses lignes). `a.jsonl+b.jsonl` fait un seul essai de
    deux relevés : le Scripté et l'arène du novice privé, que le seuil lit aussi.
  - Sur le relevé de la tâche 3 : `--prochain verif-dedale-l2-3.jsonl+arene-dedale-73c-l2-3.jsonl` rend « tenu », avec
    pour raison « seuil 112 (e) tenu, aucun levier (décision 115 e) ». Avant, il rendait le levier 1 (« sortie après
    11:00 », graine 9 à 7 100).
- **(g)** :
  - Essai de `b1Fin` (verif-dedale (8) ter) : b1 posé sous la goutte est tenu au tic 60. La coupe du tic 70 le perd
    (`b1Fin` faux, `b1Rendu` 120) ; sans la coupe, `b1Fin` est vrai. `b2Fin` avait son essai à la tâche 3 ((8) bis).
    L'essai garde un comportement déjà là : il passe sur le code d'avant, et sa valeur se lit par la mutation K1 (§ 4).
  - Le nom de l'appel de la fumée L2D au § 1.6 de lot-l2d.md est corrigé : c'est
    `adopte;base:r40-75-110@598:g3@130:b1@84,58:b2@31,66;base:b2@62,67`, celui de la fumée.
  - « 17 `rendre` en 15 parties sur 30 » au § 3 de lot-l2-3.md. Le compte est refait sur `verif-dedale-l2-3.jsonl` :
    30 parties, 17 `rendre`, 15 parties avec au moins un `rendre`, 2 au plus. Formes d'avant citées.

### 1.5 Essais vus en échec (sur le code de 579bb9d, essais de 65c12de)

Commande : `nice -n 19 node --test tests/politique-dedale.test.mjs tests/verif-dedale.test.mjs tests/donnees-lus.test.mjs
tests/frontiere.test.mjs tests/verifier-ecran.test.mjs tests/automate-ecran-acte2.test.mjs`, code de 579bb9d (le code
ôté de l'arbre). Résultat : `# tests 72`, `# pass 59`, `# fail 13`.

| Essai | Motif de l'échec |
|---|---|
| tests/donnees-lus.test.mjs (fichier) | `does not provide an export named 'GRANDEURS_J2'` |
| J3-81 (a) (frontiere) | `lieux livrés : aucun` |
| J3-100 (L2-4, Le dédale, graine 1) | `actual: 'undefined'` (aucune politique écran) |
| politique-dedale (8), (9), (10), (14), (15), (16) | garde et dehors faux par défaut ; `LU` absent |
| verif-dedale (3) | `VARIANTES` portent encore garde et dehors |
| verif-dedale (5) | « une sortie après 11:00, médiane 6 000 : tenu » : `'essai' !== 'tenu'` |
| verif-dedale (5) bis | `{"action":"essai","levier":"1",…,"raison":"sortie après 11:00 : …"}` |
| verifier-ecran (principal) | le couloir joué, Le dédale « pas encore livré » |

Après le code (2ae6ae9), les six fichiers passent, avec les fichiers voisins : arene-acte2, expert-acte2,
criteres-j3, verif-j3, verifier-recalages, observer-acte2, automate-ecran-lieux-j2, scriptes et lieux-acte2. Résultat :
`# tests 182`, `# pass 182`. Les fumées du Dédale (outils-diagnostic : dedale-l2, prix-pas-l2, mutations-l2r, l2d, l23)
passent 7 sur 7.

## 2. Les critères

- **J3-81 (ligne du Dédale)** : (a) et (b) tiennent (§ 1.3). État au registre : « en cours » (L3 à L7 restent).
- **J3-90 (ligne du Dédale)** : tient sur la graine 1 (§ 1.3).
- **J3-100 (ligne du Dédale)** : `npm run verifier-ecran`, graine 1. Le dédale est gagné au tic 5 770.
  - Soumises : appeler 8, regler 1, deplacerCoeur 10, remplacer 4, pioche 1. Toutes sont jouées par gestes.
  - 8 manquées, 147 pas du cœur, 0 refus « notion fermée », 0 commande directe.
  - `npm test` garde Le dédale, graine 1 (`tests/automate-ecran-acte2.test.mjs`, « L2-4 »), comme le dit J3-100.
  - Le seuil « chaque commande paraît » manque : l'outil rend le code 1 (§ 7, D1).
- **J3-60** : la ligne du Dédale gagne sa livraison au registre (§ 1.2).
- **J3-89 (ligne du Dédale)** : non faite (§ 8).

## 3. La politique écran sur les graines 1 à 10 (sonde)

`nice -n 19 node tools/sondes/dedale-ecran-l24.mjs --graines 1-10 --json` (101 s réelles, sous charge). L'« écran » est la
politique écran jouée par gestes (`verifierLieux`, `partieEcranActe2`). L'« ombre » est le Scripté joué, la politique écran
décidant à côté sur `observer()` seul.

| Graine | Écran | Soumises (deplacerCoeur) | Manquées | Pas du cœur | Refus notion / autres | Ombre : décisions, écarts | Scripté |
|---|---|---|---|---|---|---|---|
| 1 | gagnée, 5 770 | 10 | 8 | 147 | 0 / 0 | 24, 0 | 5 770 |
| 2 | gagnée, 5 350 | 11 | 12 | 119 | 0 / 1 | 28, 0 | 6 130 |
| 3 | gagnée, 5 710 | 6 | 6 | 149 | 0 / 0 | 30, 0 | 6 150 |
| 4 | gagnée, 5 490 | 5 | 3 | 143 | 0 / 0 | 21, 0 | 5 760 |
| 5 | gagnée, 6 370 | 12 | 11 | 151 | 0 / 0 | 30, 0 | 6 440 |
| 6 | **perdue** (fin datée, avancement 0,37) | 27 | 28 | 83 | 0 / 0 | 29, 0 | 6 230 |
| 7 | gagnée, 6 080 | 10 | 8 | 151 | 0 / 0 | 30, 0 | 6 240 |
| 8 | gagnée, 6 090 | 13 | 7 | 150 | 0 / 0 | 26, 0 | 5 900 |
| 9 | **perdue** (fin datée, avancement 0,331) | 22 | 41 | 76 | 0 / 0 | 44, 0 | 7 100 |
| 10 | gagnée, 6 130 | 7 | 6 | 139 | 0 / 0 | 30, 0 | 6 230 |

Résumé :
- Écran : 8 victoires sur 10. Le tic de sortie médian est 5 925.
- 0 refus « notion fermée » et 0 commande directe sur les 10 graines.
- L'ombre a 0 écart sur les 292 décisions des 10 graines. Ce que la politique écran lit d'`observer()` suffit donc à
  décider exactement comme le Scripté.
- Les deux défaites (graines 6 et 9) viennent de la partie jouée par gestes. Une commande manquée ou décalée (cible
  bruitée de ± 12 px) fait diverger le monde. Dans les deux parties, il y a beaucoup d'Appels (53 et 55) et de manques
  (28 et 41).
- J3-79 (≥ 50 % sur 100 graines, batterie de L8) n'est pas mesuré ici. 8 sur 10 en donne un avant-goût.

## 4. Mutations (copie jetable, une à la fois)

`nice -n 19 node tools/sondes/mutations-l24.mjs /home/user/l24-copie --json`. La copie est un `git worktree add --detach`
de 555a8e4, ôtée après. Résultat : 15 sur 15 prises, code 0.

| Id | Mutation | Échecs / essais |
|---|---|---|
| A1 | garde fausse par défaut | 1/1, politique-dedale (15) |
| A2 | dehors faux par défaut | 1/1, politique-dedale (15) |
| A3 | l'outil porte encore garde et dehors (forme L2D) | 1/1, verif-dedale (3) |
| E1 | seuil 112 (e) ignoré par prochainEssai | 1/1, verif-dedale (5) bis |
| E2 | « sort après 11:00 » lu sur la sortie la plus tardive | 1/1, verif-dedale (5) |
| E3 | `--prochain` : « a+b » non joint | 1/1, verif-dedale (5) bis |
| K1 | b1Fin jamais posé (b2Fin seul) | 1/1, verif-dedale (8) ter |
| L1 | `LU` sans le tableau de bord | 1/2, J3-90 (donnees-lus) |
| L2 | `LU` : la pioche au champ 31 | 2/2, J3-81 (b) et J3-90 |
| G1 | `GRANDEURS_J2` sans les aperçus (champ 29) | 2/2, J3-81 (b) et J3-90 |
| V1 | vue observée sans les réglages du tableau de bord | 1/1, vue observée |
| V2 | vue observée sans le trésor du cœur | 1/1, vue observée |
| P1 | politique écran du Dédale ôtée de `POLITIQUES_ECRAN_ACTE2` | 1/1, automate-ecran-acte2 « L2-4 » |
| P2 | ligne de livraison du Dédale ôtée du registre | 1/1, frontiere J3-81 (a) |
| F1 | `politique-dedale.js` importe la logique | 1/1, frontiere J3-81 (a) |

Sondé à la main avant la liste : sans les réglages dans la vue observée, l'ombre de J3-90 diverge au tic 1 799 (la garde).
V1 est aussi prise par l'essai de la vue observée.

## 5. Écarts

- **E1 — Un essai écrit après son code.** L'essai « vue observée » (92ad9c7) vient après le code (2ae6ae9). Je l'ai vu
  échouer sur la vue observée de 65c12de (trésor et plafond à 0 : `+ 0, + 0`), puis passer sur 2ae6ae9. La vue observée
  était déjà gardée par l'ombre de J3-90 pour les réglages (V1), mais pas pour le trésor (V2 aurait survécu, puisque seul
  `remplir`, faux par défaut, lit le trésor).
- **E2 — verif-dedale (8) ter passe sur le code d'avant.** Il garde un comportement qui existait déjà (115 g : « les
  essais de b1Fin et b2Fin »). Sa valeur se lit par la mutation K1.
- **E3 — Le relevé de J3-90 est en ligne.** Il passe par un `Proxy` dans `tests/donnees-lus.test.mjs`, comme J2-52, et non
  par un `tests/aides/releve.mjs` que la partie 5 nomme. La forme est celle du J2.
- **E4 — `--prochain` accepte « a.jsonl+b.jsonl ».** C'est un ajout à l'outil. Sans lui, le seuil 112 (e) d'un essai
  n'est jamais jugé, parce que les lignes de l'arène du novice sont dans un autre fichier.
- **E5 — Seuil tenu et critère qui manque : « directeur » sans levier.** 115 (e) dit « ne propose plus de levier ». Le
  cas d'un critère qui manque alors que le seuil tient n'est pas écrit. J'ai choisi de le porter au directeur, sans
  levier (D4).

## 6. Mesures (conteneur, 4 cœurs partagés, `nice -n 19`, deux processus lourds au plus, sous charge)

| Quoi | Valeur | Commande |
|---|---|---|
| Essais d'abord sur le code d'avant | 13 échecs sur 72 | `nice -n 19 node --test` (6 fichiers, § 1.5) |
| Fichiers touchés, sur le code | 182 sur 182 | idem, avec les 9 fichiers voisins |
| Politique écran, graine 1 | gagnée au tic 5 770, 0 refus notion, 0 directe, 6,4 s | `npm run verifier-ecran` |
| Politique écran, graines 1 à 10 | 8 sur 10, médiane 5 925 ; ombre 0 écart | `nice -n 19 node tools/sondes/dedale-ecran-l24.mjs --graines 1-10 --json` (101 s) |
| Relevé complet 1 à 10 rejoué | 10 lignes identiques à verif-dedale-l2-3.jsonl (tics, r, culs-de-sac, suivi, commandes) | `nice -n 19 node tools/verif-dedale.mjs --variante complet --graines 1-10 --sortie …` (42 s) |
| `--prochain` sur la tâche 3 | « tenu », seuil 112 (e) tenu, aucun levier | `node tools/verif-dedale.mjs --prochain docs/v2/j3/verif-dedale-l2-3.jsonl+docs/v2/j3/arene-dedale-73c-l2-3.jsonl` |
| Registre des recalages | 1 lieu livré, 0 clé changée | `node tools/verifier-recalages.mjs` |
| `rendre` de la tâche 3 | 17 en 15 parties sur 30, 2 au plus | lecture de verif-dedale-l2-3.jsonl (`node -e`) |
| Mutations | 15 sur 15 prises | `nice -n 19 node tools/sondes/mutations-l24.mjs <copie> --json` |
| Suite complète | 2 145 sur 2 151, les 6 dettes connues seules, 1 000 s | `nice -n 19 npm test` |

Heures-cœur : aucune poussée vers `essais/**` ni `batteries/**`, 0 run, 0 heure-cœur au plafond (budget.md, ligne « L2
(tâche 4) », projection écrite avant toute mesure).

## 7. Au directeur

- **D1 — `npm run verifier-ecran` rend le code 1.** Le dédale ouvre toutes les notions de l'acte II (`dedale.json`,
  notions et aides : retenue, citerne, sphincter, troc, pacte, tribut, fusionner, ambition…). Le seuil « chaque commande
  de l'acte II apparaît au moins une fois sur l'ensemble des lieux où sa notion est ouverte » (J3-100) manque donc pour
  retenue, vouer, fermer, ouvrir, troc, accepter, tribut, pacte, fusionner et ambition. Aucune n'a de sens dans un lieu
  de sortie sans source ni rivale. Avant ce lot, le couloir des aides était seul joué, et ce seuil n'y mordait pas.
  - Proposition : juger ce seuil sur l'ensemble des six lieux, en Z1 ou dès que les lieux qui portent ces commandes sont
    livrés. Par lieu, s'en tenir aux trois autres seuils (aucune commande directe, aucun refus « notion fermée », graine
    1 gagnée), qui tiennent pour Le dédale.
  - Autre voie : que l'outil ne compte une commande absente que parmi les lieux qui l'ont dans leur Scripté.
  - Je n'ai rien changé à l'outil.
- **D2 — 8 victoires sur 10 par gestes.** Les graines 6 et 9 sont perdues à l'écran alors que le Scripté les gagne. Sur
  `observer()` seul, la politique décide pareil (0 écart) : la perte vient des gestes (manques et cibles bruitées). J3-79
  (≥ 50 % sur 100 graines) n'est pas en danger à ce rythme, mais le Scripté gagne 10 sur 10.
  - Proposition : laisser la politique telle quelle jusqu'à la batterie de L8 (J3-79).
  - Si le directeur veut plus tôt une marge, je propose de mesurer la cause des manques des graines 6 et 9 (Appels
    refaits, épingles) dans une tâche à part.
- **D3 — `GRANDEURS_J2` (Choix).** C'est une table de données des grandeurs du J2 qui restent (§ 5.8 du J2 ; 18 lignes,
  champ et chemin d'`observer()`), à côté de `GRANDEURS_AFFICHEES`. J3-81 (b) la lit pour les champs du J2 que lit le
  Scripté du Dédale (1, 3, 7, 9, 10, 15, 29, 30). À confirmer, ou à fondre dans `GRANDEURS_AFFICHEES` à I4.
- **D4 — 115 (e), seuil tenu et critère qui manque.** `prochainEssai` rend « directeur » sans levier (E5). À confirmer.
- **D5 — `tools/arene-ecran.mjs --lieu dedale`** refuse encore : « sa politique écran vient de la tâche 4 du lot L2 ».
  Brancher l'arène de l'acte II à l'écran demande des lignes JSONL, une en-tête et les bras de `--fermer`. C'est la
  mesure de J3-79 (batterie de L8). Je ne l'ai pas fait (§ 8). Proposition : le faire avec la batterie (L8) ou dans une
  tâche à part avant elle. La politique est prête : `POLITIQUES_ECRAN_ACTE2.dedale`, `creerPolitiqueEcran('dedale')`.
- **D6 — J3-89, ligne du Dédale.** Elle se juge aux ancrages de la chronique du lieu, dont I5-dédale écrit les textes
  (115 c, d). Proposition : la faire à I5-dédale.

## 8. Non fait

- J3-89 (ligne du Dédale) : voir D6.
- `tools/arene-ecran.mjs` pour Le dédale : voir D5.
- `docs/v2/j3/lieux.md` : l'en-tête de `tools/verifier-recalages.mjs` le nomme (« qu'un lot de livraison remplit en même
  temps »), mais le fichier n'existe pas au dépôt. Je ne l'ai pas créé.
- Aucune notion de commande livrée (NOTION_DE_COMMANDE inchangée).

## 9. Suite complète, vérificateur, registres

- `nice -n 19 npm test` (sous charge, 1 000 s de bout en bout, sur 555a8e4 et les registres non commis) : 2 151 essais,
  2 145 passent, 6 échouent, code 1. Les six sont les dettes connues, et elles seules :
  - « émergence : une coupe de tronc est contournée s'il existe une boucle » (n° 432) ;
  - « émergence : la coupe d'une vraie boucle est contournée, celle d'un pont ne l'est pas » (n° 433) ;
  - « émergence : l'exploration sans cible reste clairsemée » (n° 550) ;
  - « émergence : famine, à +180 s, le tiers lointain survit au plus comme le proche » (graines 1 à 5, n° 552 ;
    graines 1 à 20, n° 553) ;
  - « trésor : à deux nutriments, … la base de non-régression prise à 05807ab » (n° 2022).
  Aucun échec d'allocation R2 cette fois ; rien à rejouer seul.
- `nice -n 19 npm run verifier` : code 0 (documents en ordre, 1 lieu livré au registre des recalages, 223 fichiers de
  syntaxe correcte).
- `npm run verifier-ecran` : code 1, Le dédale gagné au tic 5 770 ; le seuil « chaque commande paraît » manque (D1).
- Registres : `docs/v2/j3/criteres.json` (J3-81 « en cours », ligne du Dédale ; valeurs de J3-90, J3-100 et J3-60) et
  `criteres.md` régénéré (`node tools/verif-j3.mjs --criteres-md`, code 0) ; `taches.md`, ligne J3-111
  (`node tools/verif-j3.mjs --taches`, code 0) ; `batteries/budget.md`, ligne « L2 (tâche 4) », 0 run, 0 heure-cœur.
