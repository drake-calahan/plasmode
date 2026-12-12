# Lot A1 du J3 : l'arène des lieux de l'acte II et trois candidats de l'expert (§ 7.1, rang 7 bis ; reprise M4, M5, m2)

Le § 7.1 (rang 7 bis) demande : « `tools/arene.mjs` et `tools/arene-ecran.mjs` avec `--lieu` (les six lieux), `--fermer
<notion>` (alias `--ablation`) avec son bras muni apparié, `--critere` lu en chaîne (« 73c », « 36c ») ; candidats de
l'expert `retenue`, `deplacerCoeur` et `regler {garde}` ». Il dépend de L1 seul. Le lot n'apporte aucun critère neuf ; ses
essais vont au registre comme preuves (J3-111). Aucune batterie ne part (J3-110), et rien n'est poussé vers `essais/**` ni
`batteries/**`.

Méthode : l'essai d'abord. Il est vu en échec à la tête d'avant (sortie gardée) et commis seul. Le code vient dans un
autre commit. Toutes les durées sont mesurées **sous charge** (4 cœurs partagés, `nice -n 19`).

## 1. Fait

| Objet | Essai (commit, vu en échec) | Code (commit) | Résultat |
|---|---|---|---|
| Arène de l'acte II | b05b847, `tests/arene-acte2.test.mjs` (5 essais). Vu à 25c29e9, dans une copie jetable : « ERR_MODULE_NOT_FOUND … tools/arene-acte2.mjs » ; le module ajouté seul : « does not provide an export named 'entete' » (`tools/arene.mjs`) | 7ebdc92 : `tools/arene-acte2.mjs` (neuf), `tools/arene.mjs`, `tools/arene-ecran.mjs` | 5/5 (4,7 s) |
| Candidats de l'expert | b05b847, `tests/expert-acte2.test.mjs` (5 essais) et `tests/aides/couloir-sortie.mjs`. Vu à 25c29e9 : « does not provide an export named 'prevoirColonie' » (`src/logique/retenue.js`) | 7ebdc92 : `src/jeu/automates/expert.js`, `src/logique/lieux/objectifs-acte2.js`, `src/logique/lieux/objectifs.js`, `src/logique/retenue.js` | 5/5 (3,6 s) |
| Sonde des mutations | b4b7420, fumée dans `tests/outils-diagnostic.test.mjs` (vue en échec : AssertionError, le script absent) | 4f687e1 : `tools/sondes/mutations-a1.mjs` | fumée 1/1 ; 16 prises sur 16 (§ 2) |
| Sonde de la scène de la sortie | c7c444d, fumée dans `tests/outils-diagnostic.test.mjs` (vue en échec, le script absent) | e3ef1ad : `tools/sondes/couloir-a1.mjs` | fumée 1/1 ; chiffres au § 3 |

### 1.1 L'arène (`tools/arene.mjs`, `tools/arene-ecran.mjs`, `tools/arene-acte2.mjs`)

- **`--lieu`** accepte les six lieux de l'acte II (`LIEUX_ACTE_II` de `campagne.js`). Il accepte aussi les lieux de la
  campagne et `reference`, que les critères J2-16, J2-17, J2-27 et J2-34 emploient déjà. Un lieu inconnu est refusé.
  *(Erratum, § 8.1 : la liste oubliait « duel » (J2-03) et « campagne » (J2-53) ; `--lieu` lit désormais les places des
  critères du jalon 2 dans leurs tables.)*
- **Un lieu pas encore livré** (ses données `src/logique/lieux/<lieu>.json` absentes) est refusé proprement : code 2,
  message sans pile, aucune ligne ni aucun fichier écrits, et le message nomme le lot qui le livre (`LOT_DU_LIEU` : dédale
  L2, carmin L3, fièvre L4, mer de sel L5, trois cœurs L6, étau L7). Au lot A1, les six lieux le sont, par les deux outils
  (essai A1 (2)). Commande :

  ```
  node tools/arene.mjs --lieu dedale --automate novice --fermer deplacerCoeur --critere 73c --graines 1-1
  ```

  Elle sort avec le code 2 et le message « arène : le lieu « dedale » n'est pas encore livré : ses données
  (src/logique/lieux/dedale.json) viennent du lot L2 ». `node tools/arene-ecran.mjs --lieu dedale --critere 36c` donne le
  même message et le code 2.
- **`--fermer <notion>`** et son alias **`--ablation`** : la notion doit être connue (`NOMS_NOTIONS` de `charger.js`), une
  seule à la fois, et seulement sur un lieu de l'acte II (à l'acte I, ce sont les variantes des critères du J2). Une notion
  que le lieu n'ouvre pas est refusée avant toute ligne. Sous `--fermer`, chaque graine se joue deux fois, sur la même
  graine : d'abord le bras `prive` (la notion fermée), puis le bras `muni` (toutes les notions du lieu). « Privé » se lit
  ainsi :
  - la notion est ôtée des notions du lieu (décision 17 du J2) ;
  - si une rivale du lieu s'en sert, elle reste au lieu et se ferme au joueur seul, par un expert qui filtre ses candidats
    (`creerExpertFerme`, comme `creerExpertPrive` de `tools/arene-j2.mjs`).

  Sans `--automate`, l'arène prend le novice sous `--fermer` (J3-58, J3-73 c) et l'expert sinon.
- **`--critere`** se lit en chaîne. Le motif admis est `J2-nn`, un numéro du jalon 1, ou un critère du J3 avec son bras
  (« 73c », « 36c »). `critereTexte` garde la chaîne telle qu'écrite ; `critere` est un nombre pour une chaîne de chiffres
  seuls, ce qui garde les critères du jalon 1 (`--critere 1` marche toujours), et la chaîne sinon. À e28af5e, « 73c »
  devenait NaN.
- **Option inconnue** : refusée (RefusArene), code 2, par les deux outils. Avant le lot, `tools/arene.mjs` ignorait une
  option inconnue.
- **Sortie JSONL** :
  - d'abord une ligne `{ entete: { outil, critere, lieu, automate, fermer, bras, graines, duree } }` ;
  - puis une ligne par partie : critère, lieu, automate, fermer, bras, graine, durée, issue, gagne, ticGagne, avancement,
    score, notions, commandes par type, pasCoeur (les pas commandés du cœur de départ), coeurDepart, cellules,
    empreinte, temps ;
  - enfin `{ resume }`, qui donne les parties et les victoires par bras, **sans verdict** (le seuil est celui du critère,
    que son lot juge).
- **`--agreger`** saute la ligne d'en-tête. Il range les parties de l'acte II par critère, lieu, automate et bras.
- **`tools/arene-ecran.mjs`** a son propre `lireOptions` (mêmes options) et son propre `entete` (outil `arene-ecran`,
  automate `ecran`). L'automate à l'écran sur un lieu de l'acte II est refusé tant que le lieu n'a pas ses données, puis
  tant qu'il n'a pas sa politique écran, qui vient de la tâche 4 de son lot (`verifierLieuEcran`).

### 1.2 Les candidats de l'expert (`src/jeu/automates/expert.js`)

- **`deplacerCoeur` (code 6)** n'existe que si la notion est ouverte (acte ≥ 2). Il porte sur le cœur de départ seul
  (`coeurDeDepart`), sans déplacement en cours. Deux cibles au plus, chacune une cellule du corps atteignable :
  - (a) la cellule la plus proche du barycentre lissé de l'absorption (`baryX/baryPoids`, si `baryPoids > 0`, hors de la
    cellule du cœur) ;
  - (b) sous l'objectif `sortie`, la cellule de plus petit L (chemin à pied jusqu'au dehors, `longueursSortie`), s'il est
    strictement plus petit qu'au cœur.

  En cas d'égalité, la plus petite cellule l'emporte. L'indice du candidat est la cellule.

  Prix = `PRIX_PAS_COEUR` (2 S) × les pas faits sur l'horizon : `pasDeplacement(d, H, trésor) = min(d ; 6·H ; ⌊trésor/2⌋)`,
  avec d les pas dans le corps. On a ΔR = ΔE = 0 ; ΔA vient d'`estimerActeII` (§ 4, Choix A1-3). Essai A1 (1), sur le
  couloir de la sortie (L0 = 21) :

  | Cas | Cibles | ΔA | Prix (S) | V |
  |---|---|---|---|---|
  | Trésor 120, expert (horizon 10) | (73, 52) | 1 | 42 | 958 ; l'expert la choisit |
  | Novice (horizon 1) | (73, 52) | 6/21 | 12 | — |
  | Trésor 11 | (73, 52) | 5/21 | 10 | — |
  | Trésor 1 | (73, 52) | 0 | 0 | 0 |
  | Barycentre en (60, 52) | une seconde cible, (60, 52) | 8/21 | 16 | — |
  | Déplacement en cours | aucun candidat | — | — | — |
- **`retenue` (code 14)** n'existe que si la notion est ouverte. Il couvre chaque colonie g ≤ 32 révélée au joueur, et
  pour chacune chaque cran autre que le cran tenu ; l'indice vaut 3 × numéro + cran. On a ΔR = ΔE = 0 et prix 0 ; ΔA vient
  d'`estimerActeII` sous `stock` et `sain` (§ 4, Choix A1-4). Pour cela, `prevoirColonie(monde, org, numero, cran, pouls)`
  est ajoutée à `retenue.js`. Elle rend la prise par pouls au cran et la population de la colonie au bout de l'horizon
  (`simuler`), et elle ne change rien au monde.
- **`regler {garde}`** : les trois crans `REGLAGES.garde` (0,45, 0,6, 0,8) étaient déjà candidats dès que la notion
  `garde` est ouverte, valorisés à ΔA = 0 comme au J2 (essai A1 (4) : les deux crans non tenus). Le lot ajoute deux options
  sur le modèle de `cranBloque` : le réglage bloqué n'a que le retour à sa valeur pour candidat, forcé (V = +∞).
  - `gardeImposee` (0,45, 0,6 ou 0,8) sert pour J3-17 ;
  - `retenueImposee` (0, 1 ou 2) sert pour J3-07.

  Une valeur hors liste lève RangeError.
- **Notion fermée et acte I** : à Le détour, et quand la notion est fermée, il n'y a aucun candidat 6 ni 14 (essai A1 (2)).

### 1.3 L'essai des 5 graines (preuve demandée)

Essai A1 (5) : sur les graines 1 à 5, l'expert pose au moins un `deplacerCoeur` et le cœur fait au moins un pas commandé.
La scène est celle de l'objectif sortie que fournit L1, car Le dédale n'est pas chargeable (écart E1, § 5).

## 2. Mutations

`tools/sondes/mutations-a1.mjs` est passé dans une copie jetable (`git worktree add --detach`) de b4b7420, une mutation à
la fois. Commande :

```
nice -n 19 node tools/sondes/mutations-a1.mjs <copie> --json
```

La passe a pris 1 min 5 s réel, sous charge.

| Id | Mutation | Essai qui échoue | Échecs | Verdict |
|---|---|---|---|---|
| A1a | `--critere` relu par Number | arene-acte2 (1) | 1 sur 5 | prise |
| A1b | l'alias `--ablation` ôté | arene-acte2 (1) | 1 sur 5 | prise |
| A1c | l'en-tête sans la notion fermée | arene-acte2 (1), (1 écran) | 2 sur 5 | prise |
| A1d | le refus d'un lieu pas encore livré ôté | arene-acte2 (2) | 1 sur 5 | prise |
| A1e | le bras muni non joué | arene-acte2 (3) | 1 sur 5 | prise |
| A1f | le bras privé qui ne ferme pas la notion | arene-acte2 (3) | 1 sur 5 | prise |
| A1g | `--agreger` qui compte l'en-tête | arene-acte2 (4) | 1 sur 5 | prise |
| A1h | option inconnue acceptée (`arene.mjs`) | arene-acte2 (1), (2) | 2 sur 5 | prise |
| A1i | option inconnue acceptée (`arene-ecran.mjs`) | arene-acte2 (1 écran), (2) | 2 sur 5 | prise |
| X1a | le candidat `deplacerCoeur` ôté | expert-acte2 (1), (5) | 2 sur 5 | prise |
| X1b | le prix des pas ignoré | expert-acte2 (1) | 1 sur 5 | prise |
| X1c | les pas non bornés par le trésor | expert-acte2 (1) | 1 sur 5 | prise |
| X1d | la cible de plus petit L prise au plus grand | expert-acte2 (1) | 1 sur 5 | prise |
| X1e | le gain de la Retenue compté au cran tenu | expert-acte2 (3) | 1 sur 5 | prise |
| X1f | `gardeImposee` non forcée | expert-acte2 (4) | 1 sur 5 | prise |
| X1g | `retenueImposee` qui garde les autres crans | expert-acte2 (3) | 1 sur 5 | prise |

`--verifier` sur le dépôt : chaque motif est trouvé une fois. Les trois sondes de mutations d'avant (`mutations-e1`,
`-i1`, `-l1`) gardent chacune ses motifs uniques. Un premier état du code dupliquait le motif O62g de `mutations-l1.mjs`
(le test du mur de coin). L'essai de fumée de L1 a échoué (« motif trouvé 2 fois »). L'ordre des murs de
`longueursSortie` a été changé avant le commit, ce qui ne change pas le résultat.

## 3. Mesures (sous charge)

| Mesure | Valeur | Commande |
|---|---|---|
| Expert et novice sur la scène de la sortie, graines 1 à 5, durée 1 500, bras privé de `deplacerCoeur` puis muni | munis : 5 victoires sur 5 chacun. Expert aux tics 730, 760, 730, 790, 790 ; novice aux tics 730, 760, 730, 730, 790. Trois `deplacerCoeur` et 20 à 21 pas par partie ; le cœur de départ finit en (73, 52). Privés : aucune victoire à 1 500 tics, aucun `deplacerCoeur`, avancement 0 à 0,047. 9 s réel | `nice -n 19 node tools/sondes/couloir-a1.mjs` |
| Avant le code, expert sur la même scène (sonde au scratchpad, 2 graines) | aucun `deplacerCoeur` ; le corps pousse jusqu'à x = 87, le trésor est plein à 120, la partie est perdue à la fin datée (3 000) | sonde jetable, non versée (ses chiffres ne servent qu'à motiver le lot) |
| Retenue sur la colonie de la scène de `tests/objectifs-acte2.test.mjs` (N = K = 120), demande du dernier pouls 3, horizon 10 | Cueillir : 2 par pouls, N prévu 109,2 ; Récolter : 3, N 103,4 ; Piller : 3, N 103,4 ; ΔA sous stock −0,05 (Cueillir) et 0 (Récolter) | essai A1 (3) |
| Retenue, demande 10, stock bas | Cueillir : 2 par pouls, N 109,2 ; Récolter : 4, N 97,4 ; Piller : 10, N 53,7 ; ΔA de Cueillir −0,276 : Piller vaut mieux sur 10 pouls | sonde jetable au scratchpad, chiffres d'appoint (Choix A1-4) |
| Essais neufs | arene-acte2 5/5 en 4,7 s ; expert-acte2 5/5 en 3,6 s | `nice -n 19 node --test tests/arene-acte2.test.mjs tests/expert-acte2.test.mjs` |
| Essais voisins, avant le commit du code | expert, arene, arene-j2, arene-agreger-ecran, objectifs-acte2, deplacer-coeur : 66/66 (1 min 35) ; arene-j2-suite, journaux-j2, frontiere, outils-diagnostic, retenue, retenue-apercu : 67/68 ; l'échec était la fumée de `mutations-l1` (motif O62g dupliqué), corrigée (§ 2) puis 39/39 | `nice -n 19 node --test …` |
| Suite complète et vérificateur | § 6 | |

## 4. Choix du lot (au directeur)

Aucune règle du jeu ne lit ces choix. Ce sont des estimations de l'expert, que le cahier ne fixe pas (partie 4 § 2.6 donne
V = 1 000·ΔA + ΔR − ΔE − prix, mais aucune forme de ΔA pour ces commandes).

- **A1-1. Cible « barycentre ».** La cible (a) de `deplacerCoeur` est le barycentre lissé de l'absorption que le corps
  tient déjà (`baryX`, `baryY`, `baryPoids`), et non « l'extraction du dernier pouls ». Ce barycentre est le seul relevé
  du dernier pouls disponible sans état neuf. *Proposition* : le garder ; une lecture plus fine attend une mesure sur Le
  dédale (L2).
- **A1-2. Cible « plus petit L ».** Sous `sortie`, la cible (b) est la cellule du corps de plus petit chemin à pied vers le
  dehors, avec le même chemin que `longueurSortie` de L1 (8 voisines, diagonale fermée par un mur de coin, aucun organisme
  ne barre). Elle n'est retenue que si elle est strictement plus proche que le cœur.
- **A1-3. ΔA de `deplacerCoeur` sous `sortie`.** Sur l'horizon, le cœur fait k = min(d ; 6·H ; ⌊trésor/2⌋) pas. Le
  trésor n'est pas compté en marchant ; le prélèvement continue pendant la marche, donc k est prudent. L prévu = L(cible)
  si k ≥ d, sinon max(L(cible) ; L(cœur) − k) : un pas raccourcit L d'au plus 1. On a ΔA = av(L prévu) − av(L(cœur)),
  avec av(l) = 1 − l/L0 et av(0) = 1. Sous les autres objectifs, ΔA = 0 : le cœur ne bouge que pour un ΔR ou un ΔE que
  l'expert ne chiffre pas. *Proposition* : le directeur dira si `deplacerCoeur` doit valoir sous `poles`, `rive` ou `sain`
  (fièvre au cœur), où le cahier ne donne pas d'estimation.
- **A1-4. ΔA de la Retenue.** Il ne vaut que sous `stock` et `sain`, et pour une colonie du nutriment de l'objectif. Sur H
  pouls, le stock reçoit H × parPouls, où parPouls est la demande du dernier pouls bornée par le plafond du cran ; ce qui
  périt n'est pas compté. La colonie vaut la population prévue au cran (`prevoirColonie`). La formule de l'avancement du
  type est appliquée :
  - stock : 0,5·min(1 ; S/q) + 0,5·min(1 ; Nmin/colonies) ;
  - sain : min(1 ; (tic + 60·H)/a)·min(1 ; S/q).

  ΔA = f(cran neuf) − f(cran tenu). Sous les autres objectifs, la Retenue vaut ΔA = 0 : elle n'a pas de `valeurNutriment`
  avant le lot R6. **Myopie** : l'horizon de 10 pouls fait préférer Piller quand le stock est bas (demande 10 : ΔA de
  Cueillir −0,276, § 3), même si la colonie tombe à 53,7 sur 120. La défaite par `colonieSousSeuil` peut venir après
  l'horizon. *Proposition* : garder la forme pour L2 à L4, et mesurer à Carmin (L3, J3-07, J3-58) si l'expert vide la
  colonie. Le cas échéant, compter la colonie à la fin de la partie plutôt qu'à H pouls.
- **A1-5. Garde.** Elle reste valorisée à 0, comme au J2 : l'expert ne choisit un cran de Garde que s'il est imposé.
  `gardeImposee` (J3-17) et `retenueImposee` (J3-07) suivent `cranBloque`.
- **A1-6. Ablation.** La notion est ôtée du lieu (décision 17 du J2). Si une rivale du lieu s'en sert, la notion reste au
  lieu et se ferme au joueur seul : le cahier ne dit pas comment « priver » le joueur d'une notion qu'une rivale emploie.
  La Retenue fermée laisse le cran à Piller, le cran de départ (J3-58).
- **A1-7. `--critere`.** Une chaîne de chiffres seuls reste un nombre. Ainsi les critères du jalon 1 (`--critere 1`, 11,
  25, 36, 60) gardent leur chemin, et `critereTexte` garde la chaîne pour l'en-tête.
- **A1-8. « Chargeable » n'est pas « livré ».** L'arène joue un lieu dès que ses données existent, avant la fin de sa
  livraison : L2 joue J3-73 c avant de livrer Le dédale. C'est J3-110 qui empêche une batterie de partir sur un lieu non
  livré, avant la poussée, pas l'arène.

## 5. Écarts

- **E1. Le dédale n'est pas chargeable.** Ses données viennent du lot L2. L'essai des 5 graines (A1 (5)) et la sonde
  `couloir-a1.mjs` se jouent sur la scène de l'objectif sortie la plus proche que L1 fournit : la maille d'Éveil, la salle
  et le couloir de murs de `couloirSortie` (`tests/objectifs-acte2.test.mjs`), la zone de rayon 20 autour de (52, 52).
  Elle est reprise dans `tests/aides/couloir-sortie.mjs`. Le bras (c) de J3-73 se jouera au lot L2 sur Le dédale, avec ces
  options.
- **E2. Le novice gagne aussi la scène.** À horizon 1, un pouls de 6 pas vaut 1 000 × 6/21 ≈ 286 pour 12 S. Le novice muni
  gagne donc les 5 graines, comme l'expert (§ 3). J3-73 c compare le novice privé au novice muni : la scène montre que le
  bras muni s'en sert, mais elle ne dit rien du dédale.
- **E3. L'automate à l'écran de l'acte II** est refusé, et pas joué : sa politique écran vient de la tâche 4 de chaque lot
  de lieu. `--lieu`, `--fermer` et `--critere` y sont lus et rendus dans l'en-tête.
- **E4. La dette J2-32** (`dette.md`, trois lignes à l'échéance « A1 » : l'expert à Premier contact, 211 sur 240 ; Le
  détour, novice 8 sur 20 et expert 10 sur 20 ; l'expert à La lampe, 65 sur 100) **n'est pas traitée**. Les trois candidats
  du lot n'existent qu'à l'acte II, et ne changent rien aux lieux de l'acte I. La reprendre demande une batterie (J3-110
  l'interdit au lot) et un changement de l'expert à l'acte I, qui n'est pas au § 7.1 du lot. Au directeur (§ 7).

## 6. Suite complète et vérificateur

- `nice -n 19 npm test`, lancé à 4f687e1 (code, sonde des mutations et sa fumée). Résultat : 1 824 essais, 1 818 réussis
  et 6 échecs, en 747,6 s réel, sous charge. Les six échecs sont ceux de la dette, et seulement eux :
  - coupe de tronc contournée ;
  - vraie boucle ;
  - exploration clairsemée ;
  - les deux famines du tiers lointain (graines 1 à 5 et 1 à 20) ;
  - « trésor : à deux nutriments … base de non-régression prise à 05807ab ».

  Aucun intermittent R2 d'allocation n'est apparu. La fumée de `couloir-a1.mjs` et sa sonde, commises après (c7c444d,
  e3ef1ad), passent seules : 1/1.
- `nice -n 19 npm run verifier` donne le code 0, avec les sorties « documents : 6 actes, un épilogue, 23 lieux, tableau
  des actes à jour », « recalages : 0 lieu livré, 0 clé changée, toutes inscrites » et « vérification : 200 fichiers,
  syntaxe correcte ».

## 7. Au directeur

1. Les Choix A1-1 à A1-8 (§ 4). En particulier :
   - la myopie de la Retenue sous `stock` (A1-4), à mesurer à Carmin ;
   - `deplacerCoeur` à ΔA = 0 hors de `sortie` (A1-3).
2. La dette J2-32 (E4) : trois lignes datées « A1 » que le lot ne peut pas solder. *Proposition* : les reporter au lot L8
   (batteries), où l'expert de l'acte I est rejoué. Sinon, une décision qui dit quel changement de l'expert à l'acte I les
   solde.
3. L'automate à l'écran de l'acte II (E3) attend la tâche 4 de chaque lot de lieu. L'arène le refuse d'ici là.

## 8. Corrections après contre-épreuve

Contre-épreuve : docs/v2/j3/contre-a1.md (4006fe4), verdict **non tenu** : majeurs D1 et D2, mineurs m1 et m2. Chaque
défaut a été rejoué avant d'être traité. Méthode : l'essai d'abord, vu en échec, commis seul ; puis le code dans un autre
commit. Aucun essai n'est ôté, sauté ni affaibli ; la fumée de la sonde des mutations est refondue (§ 8.5), sa forme
d'avant citée. Toutes les durées sont prises **sous charge** (4 cœurs partagés, `nice -n 19`).

| Défaut | Rejoué | Essai (commit) | Code (commit) | Issue |
|---|---|---|---|---|
| D1 (majeur) : `--lieu duel` et `--lieu campagne` refusés, J2-03 et J2-53 ne se rejouent plus | oui | 923cc9d (vu en échec) | c13f088 | corrigé ; A1j prise |
| D2 (majeur) : ablation d'une notion dont une rivale se sert sans essai ; notion sans commande connue jouée sans refus | oui (C5 et C6 survivent ; sonde ca1/rivale.mjs) | fe15cd3 (A1 (7) vu en échec sous C5 et C6, A1 (8) vu en échec au code d'avant) | 0546fd7 | corrigé ; A1k, A1l, A1m prises |
| m1 : la Retenue sous `sain` sans essai | oui (C8 survit) | e1b9387 (vu en échec sous C8) | aucun (le code est juste) | couvert ; X1h prise |
| m2 : l'essai « à Le dédale » ne se joue pas avant L2 | oui (`dedale.json` absent) | a02dde2 (essai armé pour L2) | aucun | couvert à A1 autant que possible ; rejoué par L2 (§ 8.4) |

### 8.1 D1 : les places des critères du jalon 2

**Rejoué.** À 4006fe4, `nice -n 19 node tools/arene.mjs --critere J2-03 --lieu duel --variante permutee --graines 1-1
--duree 30` sort avec le code 2 : « arène : lieu « duel » inconnu (eveil, detour, contact, lampe, carmin, merdesel, fievre,
troiscoeurs, dedale, etau, reference) » ; de même `--critere J2-53 --lieu campagne --variante symbiote`. À 25c29e9 (copie
jetable), les deux jouent leur partie : « "parties":1 », code 0 (2,3 s et 2,2 s réel).

**Racine.** `lireOptions` (7ebdc92) admettait les lieux de la campagne et une liste recopiée à la main,
`LIEUX_J2_HORS_CAMPAGNE = ['reference']`. Les places des critères du jalon 2 sont écrites dans les tables `CRITERES_J2`
(tools/arene-j2.mjs) et `CRITERES_SUITE` (tools/arene-j2-suite.mjs) ; la copie avait oublié `duel` (J2-03, l. 697) et
`campagne` (J2-53, l. 706).

**Essai** (923cc9d, A1 (6) de tests/arene-acte2.test.mjs) : `lireOptions` sur chaque (critère, lieu, variante) des deux
tables ; puis les commandes de J2-03 et J2-53, une partie de 30 tics, code 0, résumé du bon critère et du bon lieu ; un lieu
inconnu reste refusé. Vu en échec à 4006fe4 : « arène : lieu « duel » inconnu (…, reference) ».

**Code** (c13f088, tools/arene.mjs) : `placesJ2()` lit les places dans les deux tables, à l'appel de `lireOptions`. Elle
ne les lit pas au chargement du module : tools/arene-j2.mjs et tools/arene-j2-suite.mjs importent tools/arene.mjs
(`wilson`, `regleD13`), et leurs tables ne sont pas encore évaluées quand ce module l'est par eux. Vérifié en important
tour à tour arene-j2, arene-j2-suite, arene-ecran, arene-acte2, tranche-ci, journaux-j2, morceaux, apercus puis arene
(sonde jetable `ca1corr/cycle.mjs` au scratchpad) : chaque fois, `placesJ2()` rend « detour, contact, lampe, eveil,
reference, duel, campagne ».

**Après.** Les deux commandes rejouent leur partie (code 0 ; J2-03 : « "victoires":1 », J2-53 : « "victoires":0 » à 30
tics). tests/arene-acte2.test.mjs 6 sur 6 à c13f088 ; arene, arene-j2, arene-agreger-ecran et frontiere : 36 sur 36 (1 min
32 s réel).

### 8.2 D2 : fermer une notion au joueur seul

**Rejoué.** `node ca1/rivale.mjs <dépôt>` (la sonde de la contre-épreuve, au scratchpad) à 4006fe4 : « auJoueur true » ;
bras privé, 0 `deplacerCoeur` et 0 pas (graines 1 et 2) ; bras muni, 1 `deplacerCoeur` (graine 1 : 9 pas, gagnée ;
graine 2 : 1 pas). Le chemin marche, mais aucun essai ne le tient : C5 et C6 survivaient.

**Racine.** Deux manques. (a) Aucun essai ne posait de rivale. (b) La table `COMMANDES_NOTION` allait de la notion à ses
commandes. Elle oubliait `rappeler` (appel), `exprimer` et les Appels de type « soin » et « route ». Et une notion qu'elle
ne nommait pas (troc, pacte, citerne, tribut, sphincter, relais, bouche, jardin, enclos…) ne filtrait rien : le bras privé
jouait comme le muni, sans refus ni trace.

**Essais** (fe15cd3, tests/arene-acte2.test.mjs, scène neuve tests/aides/contact-rivale.mjs : Premier contact passé à
l'acte II, la rivale Azur et le joueur ouvrant la notion, objectif `sortie` de rayon 12 autour de (22, 57), la scène de
ca1/rivale.mjs) :
- A1 (7) : `fermerNotion` rend `auJoueur` vrai, la notion reste au lieu et dans les notions de la rivale ; au bras privé,
  pour le novice et pour l'expert, la notion est au lieu, aucune commande `deplacerCoeur` et aucun pas commandé ; au bras
  muni, le joueur s'en sert. Il passait à 4006fe4 (le chemin marchait). Vu en échec sous C5 : « novice : le joueur privé
  n'en joue aucune ({"appeler":5,"rappeler":1,"deplacerCoeur":1}) » ; sous C6 : « la notion reste au lieu ».
- A1 (8) : `--fermer troc`, dont la rivale se sert, est refusé (RefusArene) par `fermerNotion` et par
  `jouerTrancheActe2`, avant toute ligne ; sans rivale qui s'en sert, troc est ôté du lieu sans refus ; appel, coupe,
  cran, garde, retenue et deplacerCoeur ne sont pas refusés. Vu en échec à 4006fe4 : « Missing expected exception. ».

**Code** (0546fd7, tools/arene-acte2.mjs) : la table va désormais de la commande à sa notion (`NOTION_DE_COMMANDE`). C'est
la notion que vérifie l'exécuteur de chaque commande dans src/logique/commandes.js (`fermee(monde, c, notion)`) :
- `appeler` porte « soin » ou « route » selon son type d'Appel, et « appel » sinon ;
- `remplacer` et `rappeler` portent « appel » ;
- `regler` porte la notion de son paramètre (toutes les clés de `REGLAGES`) ;
- `couper`, `deplacerCoeur`, `rendre`, `pousser`, `mordre`, `traiter`, `exprimer` et `retenue` portent leur notion.

`interdite` se lit sur cette table. `fermerNotion` refuse une notion dont une rivale se sert et qui n'est pas dans
`NOTIONS_FERMABLES_AU_JOUEUR`. Le message dit que ses commandes viennent avec son lot. Une notion dont aucune rivale ne se
sert reste ôtée du lieu, comme avant (décision 17 du J2). Aucune règle du jeu ne change : c'est l'automate du bras privé.

**Après.** tests/arene-acte2.test.mjs 8 sur 8. La mutation « le refus ôté » fait échouer A1 (8) (« Missing expected
exception. »).

### 8.3 m1 : la Retenue sous `sain`

**Rejoué.** C8 (le type `sain` ôté de la condition de `estimerActeII`) survivait aux essais du lot : le code était juste,
l'essai manquait.

**Essai** (e1b9387, A1 (3, sain) de tests/expert-acte2.test.mjs, à côté de A1 (3), qui n'est pas touché) : la scène de la
colonie de A1 (3) sous l'objectif `sain` (iota 0,5, P, quantité 100, a = 7 200) ; colonie révélée, demande du dernier pouls
3, stock vide ; `prevoirColonie` rend 2, 3 et 3 P par pouls pour Cueillir, Récolter et Piller. Au tic 0 puis au tic 6 000,
ΔA de Cueillir = min(1 ; (tic + 60·H)/a)·(min(1 ; H·2/100) − min(1 ; H·3/100)) (−0,00833 au tic 0, −0,0917 au tic 6 000),
ΔA de Récolter = 0, V = 1 000·ΔA. Il passe à 0546fd7 ; sous C8 : « tic 0 : ΔA(Cueillir) 0, attendu -0.008333333333333331 ».

### 8.4 m2 : l'essai à Le dédale

**Rejoué.** `ls src/logique/lieux/dedale.json` : absent ; l'arène refuse le lieu (« … viennent du lot L2 »). L'écart E1
(§ 5) tient : l'essai du § 7.1 ne peut pas se jouer à A1.

**Essai** (a02dde2, A1 (5, dédale) de tests/expert-acte2.test.mjs). C'est la lettre du § 7.1, armée pour L2 :
- tant que `dedale.json` manque, l'essai vérifie que l'arène refuse le lieu en nommant L2 (comme A1 (2) pour les lieux non
  livrés) ;
- dès que L2 pose les données, l'expert joue Le dédale sur les graines 1 à 5, sur toute la durée du lieu, et chacune doit
  poser au moins un `deplacerCoeur` et faire faire au cœur au moins un pas commandé.

La branche du dédale a été éprouvée dans une copie jetable (git worktree, retirée), avec un faux `dedale.json` (la scène du
couloir, fin 1 500) : l'essai passe ; sous X1a (le candidat `deplacerCoeur` ôté), « 3 échec(s) sur 7 », dont
A1 (5, dédale).

**Ce qui reste à L2.** L'essai sera rejoué par L2 sur ses vraies données, sans rien faire de plus : il passe de lui-même
sur la branche du dédale dès que le fichier existe. La ligne de la tâche L2 au registre des tâches doit le dire. Elle
n'existe pas encore (une ligne s'écrit quand sa tâche se fait) : au directeur (§ 8.7, point 2). Si la durée du lieu rend
l'essai trop long pour `npm test`, L2 le refond en citant cette forme.

### 8.5 Sonde des mutations

Fumée refondue (387f0b7, tests/outils-diagnostic.test.mjs) : vingt et une mutations au lieu de seize. Forme d'avant citée
dans son commentaire : titre « porte les seize mutations du lot (arène de l'acte II, candidats de l'expert) », liste A1a à
A1i, X1a à X1g. Vue en échec avant la sonde : la liste des identifiants diffère (« - 'A1j' … »). Sonde (5f8e9b9) :

| Id | Mutation | Essai qui échoue | Échecs |
|---|---|---|---|
| A1j | les places du jalon 2 recopiées (« reference » seule ; D1) | arene-acte2 A1 (6) | 1 sur 8 |
| A1k | l'expert fermé ne filtre plus la notion (C5) | arene-acte2 A1 (7) | 1 sur 8 |
| A1l | la notion ôtée du lieu malgré la rivale (C6) | arene-acte2 A1 (7) | 1 sur 8 |
| A1m | le refus d'une notion sans commande connue ôté (D2) | arene-acte2 A1 (8) | 1 sur 8 |
| X1h | le gain de la Retenue sous `sain` ôté (C8) | expert-acte2 A1 (3, sain) | 1 sur 7 |

`nice -n 19 node tools/sondes/mutations-a1.mjs <copie jetable de 387f0b7, sonde de 5f8e9b9>` : **21 sur 21 prises**, code 0,
3 min 1 s réel. Les seize d'avant restent prises ; A1e et A1f font désormais échouer 2 essais sur 8 (A1 (3) et A1 (7)).
`--verifier` des quatre sondes de mutations (a1, e1, i1, l1) : chaque motif trouvé une fois.

### 8.6 Suite complète et vérificateur

- `nice -n 19 npm test`, lancé à 5f8e9b9 (tous les essais et le code des corrections) : **1 829 essais, 1 823 réussis,
  6 échecs, 0 annulé, 0 sauté**, 12 min 27 s réel, sous charge. 1 829 = 1 824 (contre-a1.md) + 3 (arene-acte2 : A1 (6),
  (7), (8)) + 2 (expert-acte2 : A1 (3, sain), A1 (5, dédale)). Les six échecs sont ceux de la dette, et seulement eux
  (n° 398, 399, 508, 510, 511 et 1732) : coupe de tronc contournée ; vraie boucle ; exploration clairsemée ; les deux
  famines du tiers lointain (graines 1 à 5 et 1 à 20) ; « trésor : à deux nutriments … base de non-régression prise à
  05807ab ». Aucun intermittent R2 d'allocation.
- `nice -n 19 npm run verifier` à 5f8e9b9 : code 0, « documents : 6 actes, un épilogue, 23 lieux, tableau des actes à
  jour », « recalages : 0 lieu livré, 0 clé changée, toutes inscrites », « vérification : 200 fichiers, syntaxe
  correcte ».
- Aucun run de CI lancé à la main ; la poussée de `j3` en déclenche un, que la seconde contre-épreuve lira.

### 8.7 Au directeur

1. **A1-6 précisé.** Fermer une notion au joueur seul, quand une rivale s'en sert, passe par la commande que l'exécuteur
   vérifie (`NOTION_DE_COMMANDE`). Une notion dont l'arène ne connaît aucune commande est refusée tant que son lot ne
   l'ajoute pas. Cela touche J3-58 à Mer de sel (Troc, Pacte), Carmin (Citerne), La fièvre (Sphincter), Trois cœurs
   (Cœur relais, Nourrir d'abord) et L'étau (Bouche, Jardin, Enclos), si une rivale de ces lieux emploie la notion.
   *Proposition* : chaque lot qui livre la commande d'une notion l'ajoute à `NOTION_DE_COMMANDE`, avec un cas dans A1 (8).
2. **m2.** La ligne de la tâche L2 au registre doit dire qu'elle rejoue A1 (5, dédale) sur ses données. *Proposition* :
   l'écrire dans la consigne de L2.
3. Restent ouverts du § 7 : les Choix A1-1 à A1-8, et la dette J2-32 à l'échéance A1 (proposition : la reporter à L8).
