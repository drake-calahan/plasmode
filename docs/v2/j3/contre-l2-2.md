# Contre-épreuve de la tâche L2-2 du J3 (Le dédale, Scripté et parade jusqu'à J3-68)

**Tâche éprouvée.** Lot L2, tâche 2 « Scripté et parade jusqu'à J3-6x » (partie 4 § 8.1 ; § 3.5 « Scripté » et « Parade
écrite contre le défi » ; § 2.6 « Scripté de lieu » ; décision 107 : L2 en quatre tâches, un agent par tâche). Rapport
de l'auteur : `docs/v2/j3/lot-l2-2.md`. Commits, dans l'ordre (`git log --oneline 85cd933..86e1409`) : ba4cf8e (essais),
606a9ee (code), 484b980 (sonde), f4ad3e8 (essai de fumée), 3b41186 (sonde), 86e1409 (rapport, relevés, registres). Les six
messages commencent par « v2 : » et finissent par les deux lignes demandées (`git log -1 --format=%B <c> | tail -3`, 6
sur 6).

**Agent.** L'agent des contre-épreuves. Il n'a écrit aucun commit de L2-2.

**Copies de travail** (`git worktree add --detach`, retirées à la fin) :
- /tmp/contre-l22, à 86e1409 : la copie propre (npm test, verifier, registres, relevés rejoués) ;
- /tmp/contre-l22-jetable : la copie jetable de l'ordre essai/code (ba4cf8e, 606a9ee, 484b980, f4ad3e8, 3b41186), de la
  sonde du levier 3 (prix réécrit, puis `git checkout -- src`), puis des mutations, une à la fois, à 86e1409.

Mes sondes restent au bloc-notes de la session, dossier `contre-l22/` : `mutations.mjs` (une mutation, ses essais,
restauration par `git checkout`), `relais.mjs` (places des relais de la sonde relues sur le chemin de la trame), `m1.mjs`
(la fenêtre de r de l'essai (7) recomptée hors de l'essai). Toute durée est prise au conteneur, **sous charge** (4 cœurs
partagés, `uptime` jusqu'à 5,90 pendant la suite), sous `nice -n 19`, avec au plus 2 processus lourds à la fois.

## 1. Ordre essai puis code

| Commit | Fichiers | Résultat |
|---|---|---|
| ba4cf8e (essais seuls) | politique-dedale (neuf), verif-dedale, fumée de la sonde | `node --test tests/politique-dedale.test.mjs tests/verif-dedale.test.mjs` : 3 échecs sur 13 entrées (le fichier politique-dedale, module absent ; verif-dedale (3) et (6)) ; (7) passe, comme l'auteur le dit (E6). Fumée : « Cannot find module …/tools/sondes/dedale-l2.mjs » |
| 606a9ee (code) | politique-dedale.js, scriptes.mjs, en-têtes de verif-dedale.mjs et plafond-empreintes.mjs | 23 sur 23 (11 + 12) |
| 484b980 (sonde) | tools/sondes/dedale-l2.mjs | fumée 1 sur 1 |
| f4ad3e8 (essai seul) | fumée : `rayonCoeurMax` | fumée 0 sur 1 (« expected: 0 », undefined) |
| 3b41186 (sonde) | `rayonCoeurMax` | fumée 1 sur 1 |

`git show --stat` : ba4cf8e et f4ad3e8 ne touchent que `tests/` ; 606a9ee, 484b980 et 3b41186 ne touchent aucun fichier
de `tests/` ; `git diff ba4cf8e 86e1409 --stat -- tests/` ne montre que la ligne de f4ad3e8. L'ordre est tenu.

## 2. Suite, vérificateur, registres

- `nice -n 19 npm test` sur 86e1409 : `# tests 2093`, `# pass 2087`, `# fail 6`, `# duration_ms 997836` (16 min 38 s réel,
  sous charge). Les six échecs sont ceux de la dette, et eux seuls : 427, 428 (coupe de tronc contournée, vraie boucle),
  541 (exploration clairsemée), 543, 544 (famine, tiers lointain), 1972 (« trésor : à deux nutriments … base de
  non-régression prise à 05807ab »). Aucun échec d'allocation intermittent. `tests/frontiere.test.mjs` passe (il lit
  tout `src/interface/automates/`).
- `nice -n 19 npm run verifier` : code 0 (« recalages : 0 lieu livré, 0 clé changée, toutes inscrites » ; « vérification :
  222 fichiers, syntaxe correcte »).
- `node tools/verif-j3.mjs --registre` : `"ok":true`, 114 critères. `--criteres-md` rend `criteres.md` à l'identique
  (`git status` vide après). `--taches` avant cette inscription : `"ok":true`, aucune violation, attente « L2-2 : aucune
  contre-épreuve inscrite ».
- `git ls-remote origin j3` : 86e1409 avant ce commit.

## 3. Critères portés

| Point | Verdict | Constat |
|---|---|---|
| J3-68 non atteint (0 victoire sur 10) | tenu (le manque est reproduit) | `nice -n 19 node tools/verif-dedale.mjs --variante complet,sansDeplacer,autoCoupe --graines 1-10 --essai l2-2` (62 s réel, sous charge) : 30 lignes **identiques** à `verif-dedale-l2-2.jsonl` hors `secondes`. `--verdict` : code 1, `"manques":["J3-68"]`, victoires 0 sur 10, rMoyen 0,0039, g3Tenu 0, premierDeplacer 1800. Recompté sur le relevé : causes plusDeCellule 7, plusDeCoeur 3 ; avance 61 à 69 ; pas 0 ou 1 ; 41 à 53 commandes deplacerCoeur ; trésor aux fins de pouls au plus 2,240 S ; aucun tic100 ; G3 jamais tenu |
| Avant-goût de J3-73 (a, b) | tenu (relevé) ; non jugé (20 graines) | même relevé : sansDeplacer rayon² le plus grand 245, autoCoupe 281 (disque 1 764) ; aucune victoire |
| Levier 1 (brèche C à y 68) | tenu | `--breche-c 68` (23 s réel) : 10 lignes identiques au relevé versé ; mêmes issues, causes, tics et avances que la base graine par graine (10 sur 10) ; l0 150 ; `--verdict` code 1 ; `--prochain` : `{"action":"directeur","levier":"3 (directeur)",…}` |
| Levier 3 (prix du pas 1,5 S, copie jetable) | tenu | `nice -n 19 node tools/sondes/prix-pas-l2.mjs /tmp/contre-l22-jetable 1.5 --variante complet --graines 1-10 --json` (23 s réel) : 0 sur 10, pas moyen 1, r moyen 0,0055, avance moyenne 65,1, causes plusDeCellule 8, plusDeCoeur 2 ; copie restaurée ensuite |
| Budget de sucre (sonde, 9 données × 10 graines) | tenu | même commande que l'auteur (4 min 48 s réel, sous charge) : 99 lignes **identiques** octet pour octet à `sonde-dedale-l2-2.jsonl`. Recompté : base avance 64,5 (61–69), extrait 299, entretien 242,2, 108 cellules ; relais ≥ 100 pas 10 sur 10, rayon ≤ 31,4 ; relaisRiches avance 146,5 ; relaisRichesG3 151 pas dans 7 graines, rayon ≤ 33,1, trésor ≤ 11,1, r médian 0,154 ; 0 victoire partout. Les relais (55, 77), (37, 46), (92, 61) et G3 en (94, 63) sont aux pas 40, 75, 140 et 142 du chemin de la trame, disques sans mur (`relais.mjs`) |
| Scripté selon le § 3.5 et le § 2.6 | tenu, avec les écarts que l'auteur porte | lecture ligne à ligne (§ 5) ; politique-dedale 11 sur 11 ; n'importe que `lecteur-trame.js`, `vue-ecran.js` et `scripte.js` ; ne soumet que par le Scripté de `scriptes.mjs`. Le corps relié au cœur suit `ouverte` (monde.js) : diagonale ouverte si ses coins sont libres ou au joueur, ce que `deplacerCoeur` exige (`distanceDansCorps`, refus « cible invalide ») |
| m1 de contre-l2-1 (fenêtre de r, prélèvement par pouls) | tenu | essai (7) ; mes trois oublis d'état de contre-l2-1 (E1 cumul du pouls jamais remis, E2 cumul au premier pas non pris, E3 cumul à la sortie non pris), qui survivaient, sont pris (§ 4). `m1.mjs` : victoire au tic 170, traversée de 119 à 170, preleve 1,634066 = C(170) − C(120) ; 50 tics de cumul contre 51 de durée (D5 de l'auteur, exact) |
| Sonde versée avec sa fumée | tenu, un mineur | fumée 1 sur 1 ; `dedale.json` intact ; une mutation nommée survit (m2) |
| Essais : aucun sauté, affaibli ni retiré ; refonte citée | tenu | verif-dedale (3) et (6) passent du refus au jeu (le Scripté existe), la forme d'avant est citée en commentaire ; le reste des deux essais est inchangé (diff de ba4cf8e). Rien n'est retiré ni sauté |
| npm test, verifier, registres, push | tenu | § 2. Un mineur de compte (m4) |
| J3-70, J3-74 (mesure), J3-81 | non vérifiable | tâches 3 et 4 du lot, non faites |

## 4. Mutations

Dans la copie jetable à 86e1409, une à la fois, `git checkout -- src tools tests` avant et après chacune
(`mutations.mjs` ; copie propre à la fin). Base : les trois fichiers d'essais passent sans mutation (§ 1, § 2).

| Id | Mutation | Essai qui échoue |
|---|---|---|
| A1 | marche : diagonale ouverte malgré un coin de mur | politique-dedale (1) |
| A2 | points tous les 24 pas | (1), (2) bis |
| A3 | Appel à moins de 4 cellules du corps | (2) bis |
| **A4** | seuil de l'étape 4 lu « l0 − L > 100 » (nommée par l'auteur) | **aucun : survit** (11 sur 11) |
| A5 | tic 1 860 au lieu de 1 800 | (4), (4) bis, (5), (8) |
| A6 | cible prise hors du corps relié au cœur | (4) |
| A7 | diagonale du corps fermée faute d'un coin au joueur (l'écriture d'avant) | (4) bis |
| A8 | cœur arrêté non relancé (la correction ôtée) | (5) |
| A9 | écart de l'étape 3 lu « ≥ 6 » | (6) |
| A10 | coupe à 30 pas du front | (4) autoCoupe |
| A11 | pioche ignorée hors des fins de pouls | (7) |
| B1 | début de fenêtre lu avant le tic du premier pas | verif-dedale (7) |
| B2 | prélèvement d'un pouls lu sur le cumul total | verif-dedale (7) |
| F1 à F4 | sonde : donnée ôtée ; budget de l'organisme 0 ; dedale.json réécrit ; option inconnue acceptée | fumée |
| **F5** | sonde : rayon du cœur lu au carré (nommée par l'auteur, f4ad3e8) | **aucun : survit** (1 sur 1) |
| E1, E2, E3 | (contre-l2-1) cumul du pouls jamais remis ; cumul au premier pas non pris ; cumul à la sortie non pris | verif-dedale (7), chacune |
| **S1 (signe, à moi)** | plusAvanceeReliee : la plus grande longueur de sortie au lieu de la plus petite | (4), (4) bis, (5), (8) |
| **O1 (ordre, à moi)** | étape 5 : `lCoeur` mis à jour avant le calcul de `arrete` | (5) |
| **T1 (oubli d'état, à moi)** | étape 3 : la structure rendue n'est pas mémorisée | (6) |
| T2 (oubli d'état, à moi) | `deplacements` jamais compté | (5) |
| T3 (oubli d'état, à moi) | autoCoupe : `coupe` jamais posé | (4) autoCoupe, (8) |
| O3 (à moi) | étape 3 : gisement « tenu » lu à l'envers | (6) |
| **A4b (à moi)** | le déclencheur des 100 pas ôté (seul le tic 1 800 reste) | **aucun : survit** (11 sur 11) |
| **O2 (ordre, à moi)** | étape 2 : l'épingle la plus récente relevée au lieu de la plus ancienne | **aucun : survit** (11 sur 11) |

25 prises sur 29 (survivent A4, A4b, F5, O2). Mes trois mutations demandées (S1, O1, T1) sont prises. Le cahier ne nomme aucune mutation à J3-68
(§ 2.5 et § 3.5 relus).

## 5. Lecture du diff

- **Données d'un lieu** : `dedale.json` n'est pas touché (`git diff 85cd933 86e1409 --stat` : aucun fichier de
  `src/logique/`). Les données d'essai de la sonde (relais, triple, G3 dedans) restent en mémoire ; la fumée vérifie que
  `dedale.json` est intact, et la mutation F3 qui l'écrit est prise.
- **Règle neuve** : aucune dans `src/logique/`. Le Scripté s'écarte du § 3.5 en quatre points, tous écrits et portés au
  directeur (E1 étape 5 complétée, D2 ; E2 portée des Appels, E3 pioche, E4 `parade: false`, D3). La pioche servie hors des
  fins de pouls s'écarte aussi de la lettre du § 2.6 (« ne décide qu'au tic 0 et à chaque fin de pouls ») ; c'est le Choix
  E3, que La lampe fait déjà (une fois, `memoire.pioche`) ; au Dédale, la commande est rendue à chaque trame où la pioche
  est vue ouverte.
- **Essais affaiblis** : aucun (§ 3).
- **Relevés** : les trois relevés versés sont rejoués à l'identique (§ 3) ; aucun n'est recopié.
- **État logique lu par l'écran** : aucun. La politique ne lit que la trame ; l'essai (7) et la sonde lisent le monde, ce
  sont des outils de banc, sans état neuf.
- `tools/verif-dedale.mjs` : seul l'en-tête change (606a9ee) ; `tools/plafond-empreintes.mjs` : seul l'en-tête change.
- Le diagnostic de connexité de l'auteur vient d'un script non versé ; il n'en cite pas les chiffres, et la règle est
  figée par (4) bis (A7 prise).

## 6. Défauts

Aucun défaut bloquant ni majeur. Mineurs :

- **m1 — le déclencheur de l'étape 4 (100 pas) n'a aucun essai.** A4 (nommée par l'auteur en tête de
  `tests/politique-dedale.test.mjs`) et A4b (le déclencheur ôté) survivent : le couloir des essais a l0 = 28, si bien que
  « l0 − L ≥ 100 » ne peut jamais y être vrai ; seul le repli du tic 1 800 est éprouvé. Sur le Dédale, le corps ne passe
  jamais 69 pas, ce qui ne change rien aux relevés d'aujourd'hui, mais la tâche 3 et tout recalage qui portera le corps
  au-delà de 100 pas joueront une branche jamais vue. *Attendu* : un essai sur une trame fabriquée de l0 > 100 où une
  cellule du corps à l0 − L = 100 déclenche le deplacerCoeur avant le tic 1 799, et pas à 99.
- **m2 — fumée de la sonde : « rayon du cœur lu au carré » survit** (F5, nommée dans f4ad3e8). La fumée ne lit le rayon
  qu'au départ, où √0 = 0. *Attendu* : comparer `rayonCoeurMax` à √(coeurDepart.rayon2Max) d'une partie où le cœur a
  bougé (par exemple la partie de l'essai (7) de verif-dedale), ou en tirer une valeur non nulle connue.
- **m3 — le `remplacer` de l'étape 2 n'a aucun essai.** O2 (l'épingle la plus récente relevée au lieu de la plus ancienne)
  survit, alors que 9 parties sur 10 du relevé `complet` rendent un `remplacer`. *Attendu* : une trame fabriquée sans jeton
  libre, deux épingles d'âges différents hors des points voulus, et la plus ancienne relevée.
- **m4 — compte des essais.** lot-l2-2.md et le rapport disent « tests/verif-dedale.test.mjs : 13 sur 13 » ; le fichier en
  compte 12 (`grep -c "^test(" tests/verif-dedale.test.mjs` : 12 ; à 606a9ee, 23 = 11 + 12). Les « 3 sur 13 » vus en
  échec sont ceux d'une passe sur les deux fichiers ensemble.
- **m5 — « r reste sous 0,21 S/s »** (lot-l2-2.md § 5.3, Lecture) vaut pour les médianes du tableau, pas pour chaque
  partie : relaisTriple dépasse 0,21 aux graines 3, 6, 7 et 9 (au plus 0,2529, graine 9). La conclusion (loin sous 0,4)
  n'en change pas.

Observation pour le directeur, avec D1 : l'étape 3 (rendre les culs-de-sac) ne joue jamais sur les graines 1 à 10 (0
`rendre` dans les 10 parties `complet` ; commandes : 5 `appeler`, 41 à 53 `deplacerCoeur`, 0 ou 1 `remplacer`). Le
« premier rendre (1:30) » des événements mesurés du § 3.5 n'arrive pas : b1 et b2 ne sont jamais tenus (extrait 299 = G0
seul), le corps ne s'engage dans aucun cul-de-sac.

## 7. Verdict

**Tenu.** Chaque point porté par la tâche 2 est reproduit : le manque de J3-68 (0 sur 10) et son avant-goût de J3-73,
rejoués à l'identique ; les leviers 1 et 3 ; la sonde du budget de sucre (99 lignes identiques) ; l'ordre essai/code ;
le Scripté lu ligne à ligne, avec ses écarts portés au directeur ; le m1 de contre-l2-1, dont les trois mutations qui
survivaient sont prises ; npm test (seuls les six de la dette), verifier et registres. Mineurs m1 à m5 ; m1 et m3 sont à
faire avant la tâche 3, qui jouera le Scripté sur 20 graines.
