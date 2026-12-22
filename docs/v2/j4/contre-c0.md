# Contre-épreuve du lot C0 (tâche C0-1)

Agent des contre-épreuves, qui n'a écrit aucun commit du lot C0 (cahier du J4, § 8 règle 3). Copie propre :
`git worktree add --detach /tmp/contre-c0 7ab7c91` (tête de `j4` à l'ouverture) ; mutations et rejeu de l'historique dans
une seconde copie jetable (`/tmp/contre-c0-mut`), retirées à la fin. Tous les temps sont pris **sous charge** (4 cœurs
partagés avec la file de `j3` ; charge d'une minute de 1,4 à 9,1 pendant l'épreuve) ; aucun n'est un verdict de coût.

**Verdict : tenu.** Chaque critère porté par C0 est reproduit (chiffres recomptés depuis les relevés bruts, q recompté
sans l'outil, p3 et les itérations remesurés sous le verrou) ; aucun défaut bloquant ni majeur. Quatre défauts mineurs
(§ 5) ; deux points vont au directeur (§ 6).

## 1. Ordre essai puis code (git log -p)

| Commit | Fichiers | Constat |
|---|---|---|
| 572919c | tests/c0-cout.test.mjs seul (+78) | essai d'abord ; rejoué à ce commit : `ERR_MODULE_NOT_FOUND` (tools/cout-c0.mjs absent), `# tests 1`, `# fail 1`, comme le rapport |
| 9dd3690 | tools/cout-c0.mjs seul (+270) | le code ; `git diff 572919c 7ab7c91 -- tests/ src/ tools/` ne montre que ce fichier : l'essai n'est plus touché après son commit |
| cc2e2b8, 632aa8d, 7ab7c91 | docs/v2/j4/ seuls | registre, rapport, relevés, dette ; 632aa8d commettait `docs/v2/j4/c0/chaine.sh` |

Le septième échec dit par l'auteur à 632aa8d est réel et vient bien du lot : à 632aa8d,
`node --test --test-name-pattern="plus rien d'exécutable" tests/outils-diagnostic.test.mjs` échoue (`not ok 1`, liste
`'docs/v2/j4/c0/chaine.sh'`) ; à 7ab7c91 il passe (`ok 1`).

## 2. Critères portés, rejoués

| Point | Commande | Constat |
|---|---|---|
| Essai du lot | `nice -n 19 node --test tests/c0-cout.test.mjs` (7ab7c91) | 4 sur 4 |
| `npm test` | `nice -n 19 npm test` sur 7ab7c91, environ 14 h 15 à 15 h 00 (temps universel), 2 698 s, sous charge | `# tests 2556`, `# pass 2550`, `# fail 6`, 0 annulé, sauté ou todo. Les six échecs : 526 et 527 (coupe de tronc contournée, vraie boucle), 646 (exploration clairsemée), 648 et 649 (les deux famines du tiers lointain), 2361 (trésor à deux nutriments, base 05807ab) : la dette nommée, rien d'autre ; aucun intermittent R2 |
| CI | `gh api repos/drake-calahan/plasmode/actions/runs/50497550754/jobs`, puis `…/actions/jobs/155813456328/logs` (run du push de 7ab7c91 sur `j4`, `head_sha` 7ab7c91) | journal relu et recompté : `# tests 2556`, `# pass 2550`, `# fail 6`, les mêmes six (526, 527, 646, 648, 649, 2361) ; les quatre essais « C0 : … » (224 à 227) et l'essai « plus rien d'exécutable sous docs/ » (1475) passent |
| `npm run verifier` | `nice -n 19 npm run verifier` | code 0 ; « 6 actes, un épilogue, 23 lieux » ; « 1 lieu livré, 0 clé changée » ; « 233 fichiers, syntaxe correcte » |
| Registre | `node tools/verif-j4.mjs --taches`, `--codes`, `--registre`, `--livraisons` (avant ce compte rendu) | `--taches` ok, attente « C0-1 : aucune contre-épreuve inscrite » ; `--codes` ok sur les 10 tables ; `--registre` 72 critères « a faire », rien de manquant ; `--livraisons` ok |
| Tic de `sceneGrandCorps`, rapports par essai (§ 3.1 du rapport) | script à moi (Python, hors du dépôt), qui relit `serie.jsonl` et `serie-2.jsonl` sans `resume()` | 40 mesures par série ; chaque médiane, plus petit, plus grand, p99 et écart du tableau § 3.1 retrouvé au centième (par exemple 5 000/K3 : 17,81 [14,38 ; 18,24], 18,80 [15,24 ; 20,43], 17,91 [14,38 ; 20,43], p99 26,79) ; les six rapports aussi (K3/K2 à 5 000 : 1,400 et 1,226, écart 0,174 ; 5 000/7 000 à K3 : 0,689 et 0,621, 0,682 [0,562 ; 0,844]) ; aucune mesure n'a perdu de cellules ; charge avant chaque mesure : médiane 5,83 [1,41 ; 7,17] |
| p3, parts, itérations, gains d'O4 (§ 3.2) | le même script sur les lignes « sonde » | 10 sondes par taille ; p3 0,225 [0,221 ; 0,230] et 0,230 [0,226 ; 0,233] ; résolutions 0,153 et 0,158 ; itérations 9,35 à 9,73, une résolution par tic et par k ; gain (1) 0,0687 et 0,0666, gain (2) 0,0780 et 0,0818 ; 1/(1 − p3) = 1,290 ; tic sondé 18,24 et 24,19 ms. Les calculs du § 3.2 refaits à la main : g = 1 − 0,73/(1,05 × 5/7) = 2,67 % (« 2,6 % » au rapport, arrondi par défaut) ; (1) couvre tout r ≤ 0,747 ; l'estimation par les arêtes, 0,072 × 0,306 + 0,153 × 0,713 = 13,1 % ; (1 − 0,069)/(1 − 0,225) = 1,20 |
| q, recompté sans l'outil | script à moi (`q.mjs`, hors du dépôt) qui recopie la règle du graphe de src/logique/transport.js l. 352-353, sur l'arbre de 61ab479, graine 1, 600 tics de chauffe | 5 000 cellules : 3 470 sommets, **q = 0,694**, 3 563 arêtes de D ≥ 100 sur 19 528 (0,182) ; 7 000 : 4 975 sommets, **q = 0,711**, 5 102 sur 27 432 (0,186) ; au tic 1 200 : 0,698. Identiques au rapport (le compte est déterministe) |
| p3 et itérations, remesurés | `PLASMODE_J3=/home/user/plasmode-j3 PLASMODE_J4=/home/user/plasmode-j4 nice -n 19 node tools/verrou-mesure.mjs --voie 3 …  -- bash -c "… node tools/cout-c0.mjs --une --racine <copie jetable sondée de 61ab479> --K 3 --cellules 5000|7000 …"` | verrou : attente 391 s, mesure 48 s, charge 2,57 puis 1,80, code 0. 5 000 : p3 0,220 (un essai, 0,001 sous le plus petit des dix de l'auteur), parts 0,221, 0,228, 0,220 ; 7 000 : p3 0,230 ; itérations 9,54, 9,35, 9,53 et 9,73, 9,66, 9,66, au centième près celles du rapport ; q et q au tic 1 200 identiques |
| Sonde : refus et pose unique | `node tools/cout-c0.mjs --sonder /tmp/contre-c0` ; puis deux fois sur la copie jetable | refus sur le dépôt (« est dans ce dépôt », code 1) ; pose sur la copie (code 0) ; seconde pose refusée (« sonde déjà posée », code 1) |
| J3-105 au conteneur, J4-14 (a) (§ 3.3) | relecture de `fil-5000-k3.json`, `fil-7000-k3.json`, `j1-k3-5000.json` | Worker 21,67 [20,36 ; 26,42] (p99 36,81), fil 20,93 (p99 34,44), rapports 1,066 et 1,030, « tenu sous charge » ; 7 000 : 33,00 (p99 56,88), 30,55 (p99 52,48), 1,013 ; 5 000 et 7 000 cellules vivantes à chaque paire ; `--j1` : 10,80 ms, p99 15,81, 7,55 itérations, 2 263 cellules à la fin, `valide: false` |
| Refus de `perf.mjs --fil` sous 4 900 cellules | `grep` dans tools/perf-fil.mjs (l. 56-57) et tests/outils-diagnostic.test.mjs (l. 745-784) | écrit dans l'outil et dans son essai de fumée, comme le dit l'écart 1 du rapport |
| Verdict de la décision 7 | § 0.5 du cahier ; `which pwsh powershell` (rien, code 1) | le substitut manque ; le rapport applique l'arbitrage tel quel (pic de 4 000 cellules, mesure au substitut datée au lot BC4) ; aucune règle neuve |
| Chiffres du J1 cités (§ 4) | docs/v2/j1/lot-c.md l. 79 et 81 | 116,7 ms au substitut (5 063 cellules, K = 3) et `5k3:24.6` au PC : 116,7 / 24,6 = 4,74 |
| Coût du lot | `docs/v2/j4/c0/verrou.jsonl` | 918 s (attente 722 s) et 2 265 s : 3 183 s de mesure, environ une heure-cœur |

## 3. Mutations (copie jetable, chacune seule, restaurée après)

Trois mutations à moi, puis celles que la tâche nomme (registre, colonne Mutations ; le cahier n'en nomme aucune pour
C0 ni pour J4-14). Les trois miennes font échouer un essai ; plusieurs autres, cherchées en plus, passent (§ 5).

| Mutation | Fichier | Essai qui échoue |
|---|---|---|
| **Signe** : seuil strict, `D > seuil` au lieu de `D >= seuil` | tools/cout-c0.mjs, `partReseauM` | « C0 : la part q compte les sommets… » (1 sur 4) |
| **Ordre** : inversion aux essais pairs au lieu des impairs | `ordreEntrelace` | « C0 : l'ordre entrelacé… » (1 sur 4) |
| **Oubli d'état** : le sommet j n'est pas marqué vu (compté à chaque arête) | `partReseauM` | « C0 : la part q… » (1 sur 4) |
| Ordre (en plus) : la résolution relevée avant le calcul du DIC | ancre de la sonde | « C0 : la sonde pose trois points… » (1 sur 4) |
| Nommée : médiane paire prise au rang | `resumer` | « C0 : le résumé d'une série… » |
| Nommée : ancre répétée acceptée (`n < 1`) | `instrumenterTransport` | « C0 : la sonde… » |
| Nommée : sonde déjà posée acceptée | `instrumenterTransport` | « C0 : la sonde… » |
| Nommée : ordre qui ne tourne pas | `ordreEntrelace` | « C0 : l'ordre entrelacé… » |
| Nommée : « une arête vers un mur comptée », lue comme le filtre du graphe ôté en entier | `partReseauM` | « C0 : la part q… » |

Mutations qui **passent** (les quatre essais restent verts) : dans `resume()`, gain (1) écrit `p3·(1 + q)`, rapport
K3/K2 pris à l'envers, dernière série non isolée (`debut` gardé à 0) ; dans `partReseauM`, condition `mur` aux coins ôtée,
condition `proprio[j]` seule ôtée, coin d'une autre souche compté ; dans `sonder`, refus de sonder ce dépôt ôté ; dans
`une`, chauffe sans vider les événements. Aucune ne change un chiffre publié (tout est recompté au § 2 sans `resume()` ni
`partReseauM`), d'où des défauts mineurs (§ 5, m1 à m3).

## 4. Lecture du diff (61ab479..7ab7c91 pour le lot : 1648c75..7ab7c91)

- Aucun fichier de src/ ni d'assets/ ; aucune donnée de lieu ; aucune lecture de l'état logique par l'écran ; aucun
  essai existant touché ; aucune règle neuve. `git diff --stat 61ab479 7ab7c91 -- src/` : porte-type.js et
  trame-format.js seulement (lot K4), comme le rapport le dit.
- La sonde reproduit le calcul : `iterations += __c0i` avec `__c0i = gradientConjugue(…)` ; l'essai vérifie que retirer
  les trois ajouts rend le source d'origine. `partReseauM` recopie le filtre de transport.js (l. 352-353) à la lettre.
- Les relevés sont ceux que les commandes écrivent (mesures, charge et en-tête par ligne) ; rien n'est recopié à la main
  dans les fichiers de `docs/v2/j4/c0/` ; les tableaux du rapport s'en déduisent (§ 2).
- Commits : titres « v2 : », les deux lignes de fin présentes ; aucun nom de personne ni d'appareil ; les chemins
  `/home/user/…` sont ceux du conteneur.
- Les mesures ont tourné pendant que `j3` testait (charge 5 à 7) : le verrou a été pris (attente de 722 s la première
  fois) et la file `j3` est repartie ensuite, ce que l'arbitrage 49 du § 0.5 permet (« c'est le J4 qui attend ») ; le
  rapport le dit et publie les rapports entre processus sans verdict (voie 4), sans en tirer de seuil.

## 5. Défauts (tous mineurs)

- **m1. `resume()` n'a pas d'essai.** C'est elle qui calcule les rapports K3/K2 et 5 000/7 000 et les gains (1) et (2)
  d'O4 ; trois mutations y passent (§ 3). Les chiffres publiés sont justes (recomptés au § 2). Attendu : un essai sur un
  relevé fabriqué (deux en-têtes, quelques lignes « tic » et « sonde ») qui fixe les rapports, p3, q et les deux gains,
  avant que L11 et O4 réutilisent l'outil.
- **m2. Le filtre du graphe de `partReseauM` n'est tenu que d'un bloc.** L'arête vers un mur de l'essai est exclue à la
  fois par `proprio[j]` et par `mur` au coin : ôter l'une ou l'autre condition passe, ôter les deux échoue ; les coins
  d'une autre souche ne sont pas éprouvés. Le q publié est juste (recompté par la règle de transport.js). Attendu : un cas
  par condition (diagonale coupée par un mur au coin, coin d'une autre souche), surtout avant le Grand bac où les
  souches se touchent.
- **m3. Le refus de sonder ce dépôt n'a pas d'essai** (mutation qui passe) ; il marche au réel (§ 2), mais le rapport
  le dit « vérifié » sans essai.
- **m4. « Mesures voisines » est inexact.** Avec `ordreEntrelace` sur 8 réglages, les deux termes d'un rapport sont
  parfois à 6 ou 7 rangs l'un de l'autre (série 1, essai 1 : 5 000/K2 au rang 0, 5 000/K3 au rang 7 ; essai 2 :
  5 000/K3 et 7 000/K3 à 6 rangs), soit plusieurs minutes sous une charge qui change : ce n'est pas la paire alternée
  de la voie 3 (`tools/cout-entrelace.mjs`). Le rapport ne juge rien sur ces rapports, donc rien n'est faux ; pour O4,
  la mesure des rapports gagnerait à se faire par paires adjacentes.

## 6. Au directeur

1. Les quatre propositions de l'auteur (lot-c0.md § 6) sont des questions ouvertes, sans règle appliquée en silence ;
   je les appuie telles quelles, en particulier la reprise de la base de J4-14 (d) en voie 2 en tête d'O4 (les deux
   séries s'écartent de 0,068 sur ce rapport, au-delà de la garde de 0,05).
2. Sur la question 1 de l'auteur (× 1 au téléphone dès L11) : le repli de J3-105 au cahier du J3 prévoit une valeur
   « substitut au conteneur, sous charge » (Chromium sans tête par `tools/conteneur.mjs`, bridé × 4) et déclenche les
   deux réserves si elle dépasse 60 ms. L'outil est au dépôt et Chrome est au conteneur (`/usr/bin/google-chrome`).
   **Proposition** : si le directeur veut trancher avant BC4, cette mesure (environ 15 minutes sous le verrou) le
   permet sans règle neuve ; sinon l'arbitrage du § 0.5 tient tel quel.

## 7. Nettoyage

Les deux copies (`/tmp/contre-c0`, `/tmp/contre-c0-mut`) sont retirées par `git worktree remove --force` ; la copie
sondée et mes scripts de recompte sont restés dans le dossier temporaire de la session, hors du dépôt.
