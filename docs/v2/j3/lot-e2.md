# Lot E2 du J3 : acquis, expression, greffes, exclusions (§ 7.1, rang 11)

Cahier du J3, partie 3 § 2.3 et § 2.4 ; critères J3-41 (`tests/expression-acte2.test.mjs`, six points) et J3-42
(`tests/greffes.test.mjs`, six points) ; essai de la décision 88 (e) (une onde d'expression, mode 2 de `modeJeu`, passe
sur une règle propre) ; mutations dans `tools/sondes/mutations-e2.mjs` avec sa fumée (décisions 78 f et 86 j). Ordre des
lots (décision 95) : I2b → **E2** → E4. Aucun run de CI, aucune poussée vers `essais/**` ni `batteries/**`.

## 1. Fait

### 1.1 Commits (dans l'ordre, sur `j3`, après 6bb424e, la seconde contre-épreuve d'I2b)

| Commit | Genre | Contenu |
|---|---|---|
| 1813c3a | essais seuls | `tests/expression-acte2.test.mjs` (bits d'acquis, J3-41 (1) à (6), décision 88 e) et `tests/greffes.test.mjs` (J3-42 (1) à (6)) neufs ; trois essais refondus une fois, forme d'avant citée (expression : `acquerir` avant d'exprimer (0,2) et (1,1) ; trame-format : RAISONS gagne 29 et 30 ; etat : les exclus gagnent `organismes[].acquis` et `organismes[].greffeOfferte`) |
| 4685e92 | code | l'acquis : `src/logique/evolution/acquis.js` (`bitCarte`, `estAcquis`, `acquerir`) ; `corps.js` déclare `acquis` (Uint32, j3) et `greffeOfferte` (Uint8, j3). À ce commit, expression-acte2 a 5 échecs sur 8 (points 1, 3, 5, 6 et 88 e), greffes échoue à l'import (`offrirGreffe` absent), trame-format 1 échec |
| 8c9e33a | essai seul refondu | 88 e : la scène passe à une barre de 3 × 64 cellules (le second cœur était à 2,1 cellules du premier dans la scène d'avant, citée au message) ; à 8c9e33a, 7 échecs sur 37 dans les cinq fichiers |
| 411eb6d | essai seul | `tests/trame-j2.test.mjs` compte 22 raisons (forme d'avant citée : `assert.equal(Object.keys(F.RAISONS).length, 20)`) ; vu en échec à ce commit |
| b857161 | code | `expression.js` (acquis et exclusion à la commande, revérification au paiement, greffes dans les cases, `offrirGreffe`, `attenteGratuite`, `caseLibre`), `commandes.js` et `trame-format.js` (raisons 29 et 30), `coeur.js` (plafond), `pioche.js` (greffe choisie, acquis à l'acte II), `partie.js` et `campagne.js` (acquis porté), `acquis.js` (`acquisDuPorte`), modele.md § 3.20, trame.md |
| 032f3aa | essai seul | fumée de `tools/sondes/mutations-e2.mjs` dans `tests/outils-diagnostic.test.mjs` (X1 à X17 ; le dépôt lui-même refusé, code 2 ; sans argument, `--seules=Z9`, `--inconnu`) ; vue en échec |
| 7fbc55b | outil | `tools/sondes/mutations-e2.mjs`, X1 à X17 ; `--verifier` trouve chaque motif une fois, code 0 ; la fumée passe |
| c731aaa | essai seul | `tests/commandes.test.mjs` : la table RAISONS gagne 29 et 30 (forme d'avant citée dans l'essai : table close sur `'expression en attente': 20`) ; oubli trouvé par la suite complète à b857161 (§ 4) ; vu en échec à 4685e92, 1 sur 14 ; 14 sur 14 à c731aaa |
| 073cd3e | code | `acquis.js` : `bitCarte` rend `1 << k` au lieu de `2 ** k` (k au plus 30, même valeur) : `npm run verifier` refusait `**` (« Non déterministe dans src/logique/evolution/acquis.js : ** », code 1) ; le motif de X14 suit ; expression-acte2, greffes, commandes et outils-diagnostic 63 sur 63 ; `mutations-e2.mjs --verifier` code 0 |

### 1.2 J3-41 : expression de l'acte II

`tests/expression-acte2.test.mjs`, 8 essais sur 8 à c731aaa (`nice -n 19 node --test tests/expression-acte2.test.mjs`) :

- bits d'acquis : `3·l + a − 1` pour l'allèle `a` du locus `l`, 24 à 30 pour les greffes 1 à 7 ; le sauvage toujours acquis ;
- (1) `exprimer` d'un allèle non acquis : refus « allèle non acquis » (30), empreinte du monde égale à celle du jumeau ;
  une greffe non acquise de même (Choix, § 6 point 2) ;
- (2) retour au sauvage puis à l'allèle : deux expressions, 80 S chacune, brûlées dans les Pertes ;
- (3) la carte de La lampe portée en `expressionEnAttente` se paie au premier pouls où le trésor atteint 80 S, l'onde
  part alors de la cellule du cœur, la carte est acquise ; joué sur `suiteActeII` (§ 3) ;
- (4) après `lieuGagne`, `exprimer` refusé (12), même pour un allèle acquis ;
- (5) une greffe dans une case pleine remplace l'ancienne, qui reste acquise ; case hors de {0, 1} et numéro hors de
  `GREFFES` refusés (5) ;
- (6) pendant l'attente, le plafond du cœur vaut le prix (décision 46) ; une greffe offerte (prix 0) ne le monte pas ;
- décision 88 (e) : sur une barre de 3 × 64 cellules à l'acte II, le Trésor gonflé exprimé part du premier cœur ;
  l'onde passe cellule par cellule (mode 2 de `modeJeu`) et le second cœur, aux trois quarts de la barre, ne prend le
  plafond × 1,5 qu'au pouls où l'onde l'atteint.

### 1.3 J3-42 : exclusions vérifiées à l'expression, refus publié

`tests/greffes.test.mjs`, 7 essais sur 7 à c731aaa :

- (1) Symbiose sous Phototrophe, Arborescence sous Maillée, Fidèle ou Tranchante : refus « greffe exclue » (29) à la
  commande, état intact ;
- (2) Phototrophe sous Symbiose, une Plasticité sous Arborescence : refus dans l'autre sens ;
- (3) carte choisie quand rien ne l'exclut, puis allèle exclu porté avant le paiement : au pouls de paiement rien n'est
  payé, `expressionEnAttente` vaut `null`, un seul événement `refus` (« greffe exclue », commande `exprimer`), la greffe
  reste acquise ; second essai : la pioche n'écarte pas une greffe exclue, choisie elle est refusée au paiement, et une
  seconde greffe va à la case libre ;
- (4) greffe offerte (`offrirGreffe`, substitut de la Fusion, § 3) : exprimée au prix 0 ; exclue, refusée et publiée,
  elle reste acquise avec son bit gratuit ; une offre pendant une attente n'en pose pas de seconde ;
- (5) pour chacune des cinq lignes de `EXCLUSIONS`, les deux ordres ;
- (6) matière exacte à chaque tic (écart ≤ 1e-12) et déterminisme sur la scène du point 3, instantané pris pendant
  l'attente.

### 1.4 Règles écrites (modele.md § 3.20)

- `exprimer` (commande 12) : lieu gagné → 12 ; forme greffe `{ greffe, case }` valide si le numéro est dans `GREFFES`,
  la case dans {0, 1} et la greffe pas déjà dans l'autre case, sinon 5 ; puis acquis (30), puis exclusion (29).
- `etapeExpression` : après le contrôle du trésor, l'exclusion est revérifiée contre le génome et les greffes du
  moment ; exclue, l'attente est levée et le refus publié, rien n'est payé. Une greffe payée va à sa case ; une greffe
  offerte se paie 0 et son bit gratuit tombe à l'expression.
- `plafondCoeur` : une attente gratuite ne monte pas le plafond.
- `piocher` : une carte de greffe va à la première case libre (`caseLibre`, sinon 0) et, à l'acte II, entre dans
  l'acquis.
- `partie.js` : à l'entrée de l'acte II, l'acquis porté est l'union de l'acquis du porte, du génome, des greffes et de
  l'attente (`acquisDuPorte`) ; `porteePartie` rend `acquis`, `greffes`, `greffeOfferte` à l'acte II seulement ;
  `lireBlocCampagneII` les dérive (§ 6 point 6).

## 2. Essais refondus (une fois, forme d'avant citée)

`tests/expression.test.mjs`, `tests/trame-format.test.mjs`, `tests/etat.test.mjs` (1813c3a) ; `tests/trame-j2.test.mjs`
(411eb6d) ; `tests/commandes.test.mjs` (c731aaa). Aucun essai sauté, affaibli, renommé ni ôté.

## 3. Non fait

- J3-41 (3) sur Carmin : le lieu vient au lot L3 ; l'essai joue `suiteActeII` avec l'état porté de La lampe et dit que
  L3 le rejoue. J3-41 reste « en cours ».
- La Fusion elle-même (partie 2, rang 13) : J3-42 (4) passe par `offrirGreffe`, que la Fusion appellera. J3-42 reste
  « en cours ».
- Les octets d'acquis et de greffes au bloc de campagne de l'acte II (§ 6 point 6) : rien n'est ajouté au format sans
  décision.
- L'exclusion « par case » (la greffe remplacée ignorée) : non écrite (§ 6 point 9).
- Raisons 21 à 28 (partie 2) : non touchées.

## 4. Écarts

- **Ordre essai/code, deux fois.** `tests/trame-j2.test.mjs` (compte des raisons) et `tests/commandes.test.mjs` (table
  des raisons) auraient dû être refondus au premier commit d'essais. Le premier est apparu en jouant le code (essai
  411eb6d avant le commit du code) ; le second n'est apparu qu'à la suite complète à b857161 (essai 328 « refus : chaque
  raison porte son code du § 3.6 » en échec, 7 échecs dont les six de la dette). Les deux sont commis seuls, chacun vu
  en échec à un commit sans le code (411eb6d ; 4685e92 pour c731aaa). La fenêtre b857161 à 7fbc55b porte donc un essai
  en échec hors de la dette.
- **`**` dans acquis.js** : le code de 4685e92 à c731aaa ne passe pas `npm run verifier` (refus de `**`, code 1) ; vu au contrôle de fin de lot, corrigé par 073cd3e sans changer de valeur.
- **Scène de 88 (e) refondue après l'écriture du code** (8c9e33a, avant le commit du code) : la scène d'avant mettait
  le second cœur à 2,1 cellules du premier ; l'essai ne montrait pas l'onde.
- **J3-42 (3) : l'allèle exclu est posé dans le génome par l'essai.** À l'acte II, pendant qu'une carte attend,
  `exprimer` est refusé « expression en attente » (20) : aucune commande ne porte un allèle exclu avant le paiement.
  Le chemin atteignable (la pioche choisit une greffe déjà exclue) est essayé à part (§ 1.3).
- **Acquis non écrit à l'acte I** : écrire l'acquis à la pioche de l'acte I change les empreintes de J2-45. Mesuré
  (sous charge, 1 min 4 s, `node --test tests/journaux-j2.test.mjs`) : 2 essais en échec, lampe graine 1 (attendu
  311365670, obtenu 903726792) et campagne graine 1 (attendu 3060437191, obtenu 2885017905). L'acquis s'écrit donc à
  l'acte II seulement, et la carte de La lampe y entre par le porte (`acquisDuPorte`). La mutation X9 rejoue ce
  bris (2 sur 6 dans journaux-j2).

## 5. Mesures (sous charge, 4 cœurs partagés, `nice -n 19`)

| Quoi | Valeur | Commande |
|---|---|---|
| J3-41 | 8 essais sur 8 à c731aaa | `nice -n 19 node --test tests/expression-acte2.test.mjs` |
| J3-42 | 7 essais sur 7 à c731aaa | `nice -n 19 node --test tests/greffes.test.mjs` |
| Mutations | 17 sur 17 prises (§ 5.1) ; 2 min 0 s réel, 3 min 9 s de processeur, sous charge | `nice -n 19 node tools/sondes/mutations-e2.mjs <copie jetable de c731aaa> --json` |
| Suite complète à b857161 | 1 941 essais, 1 934 passent, 7 échecs : les six de la dette (421, 422, 535, 537, 538, 1837) et 328 (commandes, corrigé par c731aaa) ; 13 min 25 s réel, 39 min 38 s de processeur, sous charge | `nice -n 19 npm test` dans une copie jetable de b857161 |
| Bris de J2-45 si l'acquis s'écrit à l'acte I | 2 échecs (empreintes au § 4) ; 1 min 4 s, sous charge | `nice -n 19 node --test tests/journaux-j2.test.mjs` (essai défait) |

Heures-cœur locales du lot : ≈ 2,0, estimées des temps processeur notés, non comptées au plafond des runs
(budget.md, ligne E2).

### 5.1 Mutations (`tools/sondes/mutations-e2.mjs`, une à la fois, copie jetable de c731aaa)

X14 rejouée seule à 073cd3e (motif changé) : prise, 1 sur 15 (`--seules=X14`).

| Id | Mutation | Échecs |
|---|---|---|
| X1 | partie 3 § 6.1 (mutation « E2, revérification au paiement ôtée ») : la revérification de l'exclusion au pouls de paiement ôtée | 3 sur 15 |
| X2 | `exprimer` n'exige plus l'acquis | 1 sur 15 |
| X3 | `exprimer` ne vérifie plus l'exclusion à la commande | 3 sur 15 |
| X4 | la greffe payée va toujours à la case 1 | 2 sur 15 |
| X5 | la greffe offerte paie le prix plein | 1 sur 15 |
| X6 | la gratuité gardée après la première expression | 1 sur 15 |
| X7 | la greffe offerte exclue passe en attente sans refus | 1 sur 15 |
| X8 | la carte choisie à la pioche n'est pas acquise | 2 sur 15 |
| X9 | la carte choisie à la pioche acquise dès l'acte I (J2-45) | 2 sur 6 (journaux-j2) |
| X10 | la greffe offerte monte le plafond du cœur au prix | 1 sur 15 |
| X11 | la carte en attente portée n'entre pas dans l'acquis | 1 sur 15 |
| X12 | une greffe déjà portée dans l'autre case acceptée | 1 sur 15 |
| X13 | une greffe choisie ou offerte va toujours à la case 0 | 1 sur 15 |
| X14 | le bit d'une greffe décalé d'un rang | 1 sur 15 |
| X15 | au paiement, le refus d'exclusion n'est pas publié | 3 sur 15 |
| X16 | au paiement, l'attente exclue reste posée (le refus revient à chaque pouls) | 3 sur 15 |
| X17 | décision 88 (e) : `placeJeu` lit l'ancien jeu pendant l'onde (le mode 2 ignoré) | 1 sur 8 (expression-acte2) |

## 6. Au directeur

1. **Acquis à l'acte I.** Non écrit (bris mesuré de J2-45, § 4) ; la carte de La lampe entre dans l'acquis à l'entrée
   de l'acte II. Proposition : garder ainsi, ou décider de réenregistrer les journaux de J2-45.
2. **Raison d'une greffe non acquise.** Refusée 30, dont le nom dit « allèle ». Proposition : garder 30 (« carte non
   acquise » au lexique si le directeur le veut).
3. **Même greffe dans les deux cases** : refusée 5 (Choix).
4. **Case d'une greffe choisie ou offerte** : la première case libre, sinon 0 (Choix).
5. **Greffe offerte et plafond** : une attente gratuite ne monte pas le plafond (décision 46 lue pour un prix > 0).
6. **Bloc de campagne de l'acte II** (58 + 14 octets, décision 89 h) : aucun octet pour l'acquis, les greffes ni
   `greffeOfferte` ; une attente de greffe y est perdue. `lireBlocCampagneII` dérive l'acquis du génome et de l'attente
   et pose `greffes` [0, 0]. Proposition : version 2 du bloc, + 7 octets (acquis Uint32, greffes Uint8 × 2,
   greffeOfferte Uint8).
7. **Trame** : le champ 30 (`PI_LOCUS_ATTENTE`, `PI_ALLELE_ATTENTE`) et l'événement `expression` écrivent −1/−1 pour
   une greffe (trame.js l. 592 et l. 228) ; l'information est perdue. Proposition : a2 = 8 + case, a3 = numéro de la
   greffe.
8. **J3-42 (3)** : inatteignable par commandes à l'acte II (§ 4) ; l'essai écrit le génome. Proposition : garder, ou
   reformuler le point autour de la pioche.
9. **Exclusion par case** : la greffe que la nouvelle remplace n'est pas ignorée ; seul 1 ↔ 7 en dépendrait, et la
   greffe 7 n'est pas à l'acte II.
10. **Le paiement n'acquiert pas** : l'acquis vient de la pioche et du porte seulement.
11. **J3-41 et J3-42 « en cours »** : seuils 6 sur 6 tenus sur des scènes de substitution (§ 3) ; à passer quand L3
    (Carmin) et la Fusion (rang 13) les rejouent, ou dès maintenant si le directeur le décide.

## 7. Suite complète, vérificateur, registres (sous charge)

- `nice -n 19 npm test` à 073cd3e (arbre de travail : ce rapport et les registres non encore commis) : 1 942 essais,
  1 936 passent, 6 échouent, les six de la dette (421 et 422 coupe de tronc et vraie boucle, 535 exploration
  clairsemée, 537 et 538 famines du tiers lointain, 1838 trésor à deux nutriments, base 05807ab) ; aucun intermittent
  R2 ; 13 min 48 s réel, 40 min 33 s de processeur, sous charge.
- `nice -n 19 npm run verifier` : code 0 (« vérification : 213 fichiers, syntaxe correcte »).
- `node tools/verif-j3.mjs --taches` : ok, aucune violation ; une attente, E2-1 sans contre-épreuve inscrite.
- `node tools/verif-j3.mjs --registre --cahier <cahier du J3>` : ok, 114 critères (8 passent, 24 en cours, 81 à faire,
  1 échoue).
- `node tools/verif-j3.mjs --criteres-md` : criteres.md réécrit (J3-41 et J3-42 « en cours »).
