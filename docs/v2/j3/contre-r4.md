# Contre-épreuve de la tâche R4 du J3 (R4-1, le Phage)

**Tâche éprouvée.** Le lot R4 (le Phage : J3-22, J3-38 (a) en partie), rapport de l'auteur : lot-r4.md. Commits, dans
l'ordre (`git log --oneline 59c8d1e..4fb20ba`) :
- 34305c4, essais seuls (tests/phage.test.mjs, tests/aides/phage.mjs ; refontes de trame-format, trame-j2 et de la
  scène de tous les champs d'etat.test) ;
- 5273321, code (src/logique/rivales/phage.js neuf ; transport.js, regles.js, corps.js, trame.js, trame-format.js,
  lieux/charger.js, scenes.js) ;
- 915c6b5, essais seuls (J3-22 (1) par arête, (4, seuil), (source), (flux), cellule cachée du champ 40) ;
- d17abd4, essais seuls (fumées de mutations-r4 et phage-r4) ; d6c32aa, outils (tools/sondes/mutations-r4.mjs,
  tools/sondes/phage-r4.mjs) ;
- a7d90c0, essai (tests/rivales-matiere.test.mjs, J3-38 (a), écrit après le code) ;
- acd7ae2 et 4fb20ba : rapport et registres (lot-r4.md, modele.md § 3.25, trame.md, criteres.json, criteres.md,
  taches.md, budget.md).

`git diff --stat 59c8d1e 4fb20ba` : 24 fichiers, 1 183 lignes ajoutées, 16 ôtées. Aucun fichier de données de lieu
(`src/logique/lieux/*.json`) ne change ; aucun fichier de src/interface ni de src/jeu.

**Cadre.** Cahier du J3 : partie 2 § 2.4 (le Phage), § 5.1 à § 5.6 (fichiers, état, ordre du tic, champ 40, événement
49), § 6.1 (« R4 | Phage | J3-22, J3-38 (a) en partie », mutation nommée « R4 : `f_i` ôté de q_e ») ; J3-22 (six points,
graines 1 à 10, 10 sur 10, < 0,02 heure-cœur) ; J3-38 (a) ; décision 103 (R3 → R4 → I3). Conception, révision 3, § 20 du
modèle (le Phage). Aucune décision des § 0.9 à § 0.18 ne tranche les lectures que l'auteur porte au directeur.

**Agent.** L'agent des contre-épreuves. Il n'a écrit aucun commit de R4.

**Copies de travail** (`git worktree add --detach`, retirées à la fin) :
- /tmp/contre-r4, à 4fb20ba : la copie propre (npm test, verifier, registres, sondes) ;
- /tmp/contre-r4-mut, à 4fb20ba : la copie jetable des mutations, une à la fois, chaque fichier rendu après (`git status
  --short` vide après chaque passe) ; aussi passée à 34305c4 et à 5273321 pour l'ordre essai puis code.

Mes sondes restent au scratchpad de la session, dossier `cr4/` : `sonde.mjs` (empreintes en deux processus, instantané
et restauration, borne du point 1), `tp.mjs` (tPhage au fil de la partie), `muter.mjs` (mes mutations C1 à C11). Toute
durée est prise au conteneur, **sous charge** (4 cœurs partagés, charge relevée de 4,0 à 5,3 pendant la suite), sous
`nice -n 19`, avec au plus deux processus lourds à la fois.

**Verdict : non tenu (renvoyé).** Ce que le code fait se rejoue aux chiffres de l'auteur : 11 essais sur 11, les 16
mutations de l'auteur prises (dont P1, la mutation nommée), la sonde aux mêmes bilans, la suite complète avec les seuls
six échecs de la dette, le vérificateur à 0. Mais **J3-22 est inscrit « passe » alors que deux de ses six points ne
tiennent que par des règles que le cahier ne pose pas et qu'aucune décision n'a adoptées** (D1, majeur). Le point 5
repose sur un facteur de l'étiquette propre au Sphincter, contre la lettre du § 2.4 : « il n'a aucune règle propre au
Sphincter ». Le point 2 repose sur un dénominateur qui n'est pas celui du § 2.4. À la lettre, le point 5 tient 0 fois sur
10 et le point 2 échoue (490 tics hors de [0 ; 1]). L'auteur ne cache rien : il porte les deux Choix au directeur. Mais il
déclare le critère atteint avant la décision. C'est le cas de D1 de contre-i2.md (« J3-87 n'est pas dit atteint avant sa
décision »). Il y a aussi cinq mineurs (m1 à m5).

## 1. Ce qui est rejoué

### 1.1 Suite complète et vérificateur (copie propre, 4fb20ba)

| Commande | Résultat |
|---|---|
| `nice -n 19 npm test` | `# tests 2021`, `# pass 2015`, `# fail 6`, `# skipped 0`, `# todo 0`, `# duration_ms 1084558` (sous charge). Échecs : 426 et 427 (coupe de tronc contournée, vraie boucle), 540 (exploration clairsemée), 542 et 543 (famine, tiers lointain), 1914 (« trésor : à deux nutriments … base de non-régression prise à 05807ab ») : les six de la dette, aucun autre, aucun échec d'allocation |
| idem, essais du lot | ok 1364 à 1374 (les 11 essais de tests/phage.test.mjs) ; ok 1514 (J3-38 (a, Phage)) ; ok 1267 et 1268 (fumées mutations-r4 et phage-r4) ; ok 573 (scène de tous les champs) ; ok 1862 (trame-format, codes des événements) ; ok 1870 (trame-j2, codes neufs) |
| `nice -n 19 node --test tests/phage.test.mjs` | `# tests 11`, `# pass 11`, 6,0 s (sous charge) |
| `nice -n 19 node --test tests/rivales-matiere.test.mjs` | `# tests 1`, `# pass 1` |
| `nice -n 19 npm run verifier` | code 0 ; « documents : 6 actes, un épilogue, 23 lieux, tableau des actes à jour », « recalages : 0 lieu livré, 0 clé changée, toutes inscrites », « vérification : 220 fichiers, syntaxe correcte » |
| `node tools/verif-j3.mjs --registre` | `"ok":true`, 114 critères (passe 10, a faire 75, en cours 28, echoue 1) |
| `node tools/verif-j3.mjs --taches` (avant cette contre-épreuve) | `"ok":true`, aucune violation ; attentes P0-2 et R4-1 (« aucune contre-épreuve inscrite ») |

CI : voir § 1.7.

### 1.2 Ordre essai puis code (`git log -p 59c8d1e..4fb20ba`, `git show --stat`)

34305c4 ne touche que tests/ ; 5273321 ne touche que src/logique ; 915c6b5 et d17abd4 ne touchent que tests/ ; d6c32aa
ne touche que tools/sondes. 915c6b5 ôte 3 lignes de tests/phage.test.mjs : l'import et les deux lignes d'agrégat que
l'essai étend (pireArete) ; aucune assertion ôtée. Rejoué dans /tmp/contre-r4-mut :
- à 34305c4 (essais posés, code absent) : `node --test tests/phage.test.mjs` échoue à l'import
  (`ERR_MODULE_NOT_FOUND … src/logique/rivales/phage.js`) ; trame-format : `not ok 4 - trame-format : codes des
  événements`, `# fail 1` ; trame-j2 : `not ok 4 - trame-j2 : codes neufs`, `# fail 1` ; etat.test, « scène de tous les
  champs » : `not ok 1`, « des exclus ne sont pas dans l'instantané », `# fail 1` ;
- à 5273321 avec les essais de 34305c4 : `# tests 8`, `# pass 8` ; sous P6 (flux négatif non cumulé), encore `# pass 8` :
  P6 survivait bien aux essais d'avant, comme le dit lot-r4.md § 1.6 ; l'essai (flux) de 915c6b5 la prend (§ 1.4).
- **Exception déclarée** : a7d90c0 (J3-38 (a)) vient après le code 5273321 (lot-r4.md § 4.9). C'est le mineur m4.

### 1.3 J3-22 et J3-38 (a), point par point

| Point | Rejoué | Constat | Verdict |
|---|---|---|---|
| (1) Σ q_e ≤ ι_i·σ_i | ok 1364 ; P1, P2, P4, ma C1 prises | sur 20 parties de 1 200 tics, sortie du code et règle recalculée depuis `fluxSortant` ; chaque arête ≤ ι_i·F_e | tenu |
| (2) ι ∈ [0 ; 1] | ok 1365 ; P4 prise | 0 tic hors bornes sur 20 parties **sous le Choix du dénominateur** ; à la lettre (P4, `--litterale`) : 490 tics hors bornes, ι max 1,9787 | tenu sous le Choix, **non reproduit à la lettre** (D1) |
| (3) matière, ligne « Mort par Phage » | ok 1366 ; P7, P10, P11, P12, ma C6 prises | écart relatif max 3,87e-15 (sonde) ; ligne = matière des cellules mortes à 1e-9 ; mortPhage compte les morts | tenu ; tolérance diluée (m3) |
| (4) mort au 30e, pas au 29e | ok 1367, 1368 ; P8, P9, P13, ma C4 prises | ι posé à la main avant chaque tic (montage déclaré) ; seuil strict | tenu |
| (5) Sphincter fermé : aval < 0,05 dès 180 tics | ok 1371 ; P3, P5, mes C1, C2, C5 prises | 10 sur 10 **sous le Choix du facteur** (ι aval de 2,88e-4 à 4,93e-4 ; témoin au-dessus de 0,05 aux tics 488 à 497, ι aval de 0,503 à 0,535) ; à la lettre (P5 ou `--sans-facteur`) : 0 sur 10, ι aval jusqu'à 0,5436 ; graine 1, « 0.47638619598090504 (passe 0,05 au tic 750) » | tenu sous le Choix, **non reproduit à la lettre** (D1) |
| (6) deux processus, mêmes empreintes à 1 200 tics | ok 1372 ; ma sonde, graines 1 à 10 | l'essai ne joue que la graine 1 ; ma sonde, 20 parties × 2 processus, sha256 de ι et de tPhage et empreinteMonde : identiques ; **tPhage est nul partout à 1 200 tics** dans les 20 parties | tenu, essai faible (m1) |
| (lieu), (trame), (source), (flux) | ok 1373, 1374, 1369, 1370 ; P2, P6, P14, P15, P16 prises | | tenu |
| J3-22, coût | `phage-r4.mjs`, champ ms | 20 scènes × 1 200 tics en 1 900 ms sous charge, soit 0,0005 heure-cœur (seuil 0,02) | tenu |
| J3-38 (a), Phage | ok 1514 ; ma C10 survit | 600 tics, graines 1 à 10, avec et sans Sphincter, ≤ 1e-12, des morts dans chaque partie | tenu ; tolérance diluée (m3) |

Mutation nommée du cahier (« R4 : `f_i` ôté de q_e », P1) : prise, 4 échecs sur 11 (points 1, 4, 5 et source).

### 1.4 Mutations de l'auteur

`nice -n 19 node tools/sondes/mutations-r4.mjs /tmp/contre-r4-mut --json` (1 min 42 s sous charge ; `git status --short`
vide après) : **16 sur 16 prises**, aux mêmes comptes que lot-r4.md § 5.1. P1 4 sur 11 ; P2 2 ; P3 1 ; P4 2 ; P5 1 ;
P6 1 ; P7 4 ; P8 2 ; P9 2 ; P10 2 ; P11 à P16 1 chacune.

### 1.5 Mes mutations (`cr4/muter.mjs`, une à la fois, essais phage et rivales-matiere, 12 essais)

| Id | Genre | Mutation | Échecs | Verdict |
|---|---|---|---|---|
| C1 | signe | l'étiquette part vers l'amont (`j = i − voisin[d]`) | 3 : (1), (5), (trame) | prise |
| C2 | signe | croissance logistique de signe contraire (`v − 0,05·v(1 − v)·dt`) | 1 : (5) | prise |
| C3 | ordre | `propagerPhage` après `perirHorsTissu` (l'ordre que nomme la partie 2 § 5.3) | 0 | survit, **équivalente** : même empreinteMonde à 2 400 tics, graines 1 et 4 (619057799 et 3451768838 des deux côtés) ; `perirHorsTissu` ne touche que chantier et trésor, que σ ne compte pas |
| C4 | ordre | les morts du Phage enterrées avant d'être marquées | 1 : (4) | prise |
| C5 | ordre | `cumulerFlux` ôté après la résolution (le flux n'est plus celui de φ*) | 3 : (5), (6), (trame) | prise |
| C6 | oubli d'état | `Ph.morts` non remis à 0 après la publication | 1 : (3) | prise |
| C7 | oubli d'état | `mourante` non remise à 0 par `enterrerPhage` | 0 | survit ; quasi équivalente : `releverMorts` réécrit `mourante` de toute cellule tenue à chaque tic (croissance.js l. 231) |
| C8 | oubli d'état | ι non remis à 0 à la mort (champ non vivant) | 0 | survit, **non équivalente** (m2) |
| C9 | oubli d'état | tPhage non remis à 0 à la mort (champ non vivant) | 0 | survit, **non équivalente** (m2) |
| C10 | matière | fuite de 1e-9 du stock de S d'une cellule à chaque tic, dans `propagerPhage` | 0 | survit (m3) |
| C11 | lecture | σ_i pris à la fin du transport et non au début | 0 | survit : le Choix de lot-r4.md § 4.4 n'est gardé par aucun essai (m2) |

Les trois genres demandés sont pris : signe (C1, C2), ordre (C4, C5), oubli d'état (C6). C8 et C9 ensemble changent la
partie : à 2 400 tics, graine 1, empreinte 782326529 au lieu de 619057799, et tPhage n'est plus nul.

### 1.6 Sondes rejouées et mes propres relevés

| Commande | Bilan | Rapport de l'auteur |
|---|---|---|
| `nice -n 19 node tools/sondes/phage-r4.mjs --graines 1-10 --tics 1200 --json` | point5 10, avalMaxSphincter 4,928e-4, témoin 10, ticsHors 0, ι max 1, morts 82, matière 3,87e-15, flux 20 → 21 1,3005e-2 / 8,7445e-3, 1 900 ms | identique (1 535 ms) |
| idem `--sans-facteur` | point5 **0**, avalMaxSphincter 0,5436, morts 108, flux 1,3005e-2 / 8,7501e-3 | identique |
| idem `--litterale` | point5 10, ticsHors **490**, ι max **1,9787**, morts 267 | identique |
| idem `--litterale --sans-facteur` (la lettre entière) | point5 **0**, avalMaxSphincter 0,7643, ticsHors 490, ι max 1,9787, morts 376 | (non mesuré par l'auteur) |
| `cr4/sonde.mjs empreinte 1200 g s`, deux processus en parallèle, g de 1 à 10, avec et sans Sphincter | 20 sur 20 identiques (sha256 de ι et de tPhage, empreinteMonde) | l'essai ne joue que g = 1 |
| `cr4/sonde.mjs instantane g s [t0]` : instantané (passé par JSON) à t0, restauré dans une seconde scène, 700 tics de part et d'autre | g 1 à 3, avec et sans Sphincter, t0 = 500 : empreinteMonde, ι et tPhage égaux, mêmes mortPhage ; t0 = 40 (etatJ2.phage.morts = 3 en attente) : égaux, mortPhage « 59:3 » des deux côtés | (J3-38 (b) est à R9) |
| `cr4/tp.mjs` | tics avec un tPhage non nul : témoin 50 à 102, Sphincter 29 (les trois sources) ; ι max à 1 200 tics de 0,263 à 0,491 : aucune cellule au-dessus de 0,5 au tic 1 200 | — |

Flux de l'arête 20 → 21 : 8,7445e-3 / 1,3005e-2 = 0,672, soit −33 % (le commentaire de phage.js l. 23 dit « environ
40 % » : m5). Les chiffres de lot-r4.md § 5 se rejouent ; aucun n'est recopié sans source.

### 1.7 CI

Deux runs de « Vérification » sur 4fb20ba, lancés par la poussée de l'auteur : 49133022008 (push, job 151140323044) et
49133027276 (pull_request, job 151140338346). Les deux finissent en `failure` : ce sont les six échecs de la dette (§ 6).

## 2. Lecture du diff

- **Règle de propagation** (`propagerPhage`) : conforme au § 2.4 sauf deux Choix déclarés : le facteur
  `min(facteurG_i ; facteurG_j)` sur q_e (l. 182 et 183) et le dénominateur `max(σ_j,nouveau ; σ_j,reste + Σ c)` (l.
  193). Le facteur ne pèse que sur la part infectée : la matière c passe entière, son étiquette à 2 % sur une arête de
  Sphincter fermé, **et à 80 % sur une arête de Sphincter ouvert** (facteurG = 0,8). C'est la règle neuve de D1.
- **Flux** (`cumulerFlux`) : F = dt·g_e·(φ*_a − φ*_b) est bien en matière par tic : le système résout
  (C/dt)(φ* − φ) + Σ g(φ*_i − φ*_j) = … avec C = capacite·m + capaciteVeine·vol (transport.js l. 525), et σ = C·φ. Les
  arêtes du système vont toujours de i vers i + voisin[2k] (l. 352 à 355), et les directions 2k et 2k + 1 sont opposées
  (monde.js l. 8 et 9) : l'indexation 8·i + 2k et 8·j + 2k + 1 est juste. `fluxSortant` est en 8N et non 4N (écart 3
  déclaré).
- **Morts** : `marquerMortsPhage` avant `enterrer`, `enterrerPhage` après, dans la même étape ; une cellule déjà relevée
  par la maigreur n'est pas marquée (écart 6 déclaré). `mourirAuSol` est la fonction établie du J1 : le Phage ne déplace
  aucune matière lui-même.
- **Trame** : champ 40 à 76·N + 15 268, comme trame.md et trame-format.js ; un drapeau par tampon (`vues()` crée un
  objet par tampon) remet le champ à 0 une fois sans Phage. `mortPhage` 49 rangé avec a1 = cellules.
- **Chargeur** : `phage` sort de `CHAMPS_EN_ATTENTE`, la forme d'avant est citée ; aucun lieu livré n'a de `phage`
  (`grep -l '"phage"' src/logique/lieux/*.json` vide).
- **Essais refondus** : trame-format, trame-j2, etat.test (exclus `champs.iota` et `champs.tPhage`, « notion d'après »,
  comme `champs.lumiere` au lot R3) citent leur forme d'avant ; aucun essai sauté, renommé ni retiré ; aucun seuil
  affaibli.
- **Données d'un lieu** : aucune changée. **Écran** : rien sous src/interface ni src/jeu. **Notions** : aucune neuve.
- **Relevés** : rejoués (§ 1.6), aux mêmes chiffres, temps exceptés (sous charge).

## 3. Défauts

### D1 (majeur) : J3-22 est inscrit « passe » alors que ses points 2 et 5 reposent sur deux règles non décidées

- **Constat.** criteres.json, J3-22 : `"etat": "passe"`, avec une réserve. Le point 5 ne tient que par la multiplication
  de q_e par `min(facteurG_i ; facteurG_j)` (phage.js l. 182 et 183). Le cahier, partie 2 § 2.4, dit : « Un Sphincter
  fermé réduit le flux de ses arêtes à 2 %, donc l'étiquette aussi. Le Phage lit la conductance réduite par le
  transport : il n'a aucune règle propre au Sphincter. » Le transport lit déjà facteurG dans g (transport.js l. 354) ;
  le lot le relit une seconde fois sur l'étiquette seule. Cela fait une règle propre au Sphincter, qui joue aussi sur un
  Sphincter ouvert (× 0,8). Le point 2 ne tient que par le dénominateur `max(σ_j,nouveau ; σ_j,reste + Σ c)`. Le § 2.4
  (et le § 20 du modèle) écrit `/σ_j,nouveau`. Aucune des décisions 58 à 103 ne pose l'une ou l'autre.
- **Pourquoi c'est un défaut.** Les deux Choix sont déclarés et portés au directeur (lot-r4.md § 4.1, § 4.2, § 6), donc
  rien n'est caché. Mais le critère est dit atteint avant la décision. Le § 6.2 de la partie 2 dit : « La décision
  s'écrit au § 0 du cahier du J3 avant le code ». contre-i2.md D1 tranche le cas pareil : « J3-87 (Traces) n'est pas dit
  atteint avant sa décision ». Le défaut n'est pas dans le code : la lettre du cahier se contredit (le transport ne
  réduit pas le flux à 2 %). Il est dans l'état inscrit.
- **Reproduction.** Dans /tmp/contre-r4-mut à 4fb20ba, remplacer `const fe = lireG === 1 ? (fG[i] < fG[j] ? fG[i] :
  fG[j]) : 1;` par `const fe = 1;` (la lettre), puis `nice -n 19 node --test --test-name-pattern="J3-22 \(5\)"
  tests/phage.test.mjs` : `not ok 1`, « graine 1 : ι en aval, Sphincter fermé : 0.47638619598090504 (passe 0,05 au tic
  750) ». Sans copie : `nice -n 19 node tools/sondes/phage-r4.mjs --graines 1-10 --tics 1200 --json --sans-facteur` donne
  `"point5":0` et `"avalMaxSphincter":0.5435569535239617`. Avec `--litterale` : `"ticsHors":490` et
  `"maxIota":1.978733686829048` (point 2). La lettre entière (`--litterale --sans-facteur`) donne point5 0 et ι aval
  jusqu'à 0,7643.
- **Attendu.** J3-22 inscrit « en cours » et non « passe ». La valeur dit que les points 2 et 5 attendent la décision du
  directeur sur les deux Choix (proposition de l'auteur, lot-r4.md § 6 points 1 et 2, que je reprends au § 5). Une fois
  la décision écrite au § 0, J3-22 passe à « passe » si elle adopte les Choix. Sinon, le code et les essais suivent la
  décision, refondus en citant leur forme d'avant. Le registre criteres.md suit criteres.json.

### Mineurs

- **m1. Point 6 : une seule graine, et tPhage vide.** L'essai (6) ne joue que la graine 1, alors que la règle de J3-22 dit
  « graines 1 à 10, 10 sur 10 ». À 1 200 tics, tPhage est nul sur toute la maille dans les 20 parties (même sha256
  a1a4f572… que 384 octets nuls ; `cr4/tp.mjs` : ι max au tic 1 200 de 0,263 à 0,491). L'empreinte de tPhage n'y dit
  donc rien. J'ai rejoué les graines 1 à 10 en deux processus (§ 1.6) : 20 sur 20 identiques. Attendu : l'essai joue
  les graines 1 à 10, ou au moins compare aussi tPhage à un tic où il n'est pas nul (par exemple au tic 40, ou au tic
  où le témoin tue).
- **m2. Choix et remises à zéro sans essai.** C8 et C9 survivent (ι et tPhage d'une cellule morte non remis à 0), et
  elles changent la partie (§ 1.5). Or lot-r4.md § 1.2 et phage.js l. 5 posent ces champs comme « vivants : 0 à la
  naissance et à la mort ». C11 survit aussi (σ_i du début du transport, Choix § 4.4). Attendu : un essai où une cellule
  morte du Phage, puis repoussée à la même place, repart à ι = 0 et tPhage = 0 ; un essai qui fixe le σ_i de q_e.
- **m3. Tolérance de matière diluée par le gisement de S.** scenePhage pose 1e7 S par case sous trois cellules :
  `matiere(monde, 0)` vaut 30 000 086,4 au départ, P 146,4. L'écart relatif de 1e-12 (J3-22 (3), J3-38 (a)) admet donc
  3e-5 S en absolu. C10 (une fuite de 1e-9 du stock de S d'une cellule à chaque tic, dans `propagerPhage`) survit aux
  deux essais. L'auteur a vu l'essai échouer sous une perte de la moitié du stock de S d'une cellule morte (8,2e-9),
  bien au-dessus. Attendu : l'écart de S rapporté à la matière hors du gisement inépuisable (ou un gisement de S fini à
  l'échelle de la scène), l'ancienne forme citée.
- **m4. J3-38 (a) écrit après son code** (a7d90c0 après 5273321). Déclaré (lot-r4.md § 4.9) et vu échouer sur le code
  d'avant et sous une mutation. `verif-j3 --taches` ne le relève pas : sa règle ne regarde que le premier essai de la
  tâche. À excuser par le directeur, comme 69 (f) l'a fait pour P0.
- **m5. Commentaire de phage.js, l. 23.** Il dit « ne réduit le flux de l'arête que d'environ 40 % ». La mesure (lot-r4.md
  § 5.2 et ma sonde) donne −33 % (1,3005e-2 → 8,7445e-3). Attendu : le chiffre mesuré.

## 4. Ce qui tient

- Le code fait ce que le rapport dit, aux mêmes chiffres. Les essais précèdent le code, sauf a7d90c0, qui est déclaré.
  Les 16 mutations de l'auteur sont prises, la nommée comprise. Mes mutations des trois genres demandés sont prises.
- L'ordre du tic est celui du § 5.3 : `propagerPhage` après le dernier k, avant `perirHorsTissu` ; morts en deux phases.
  L'instantané porte ι, tPhage et `etatJ2.phage` (morts en attente compris) : rejoué.
- Aucun lieu, aucune notion, aucun fichier d'écran ne change ; aucun essai n'est affaibli.

## 5. Au directeur

Je m'associe aux points 1 à 5 de lot-r4.md § 6, et j'ajoute :

1. **Sphincter et étiquette (D1).** Les mesures se rejouent : à la lettre, le Sphincter fermé retarde l'aval (0,05 passé
   aux tics 648 à 750 au lieu de 488 à 497) mais ne l'isole pas (0 sur 10). Si le Choix est adopté, la décision dit
   aussi ce qu'il fait d'un Sphincter **ouvert** : l'étiquette y passe à 80 %, alors que le cahier ne prévoit rien pour
   ce cas.
2. **Ordre « propagerPhage avant perirHorsTissu ».** Avec le σ du lot (stock mobile), l'ordre ne change rien (C3
   équivalente, même empreinte à 2 400 tics). La raison du § 5.3, « le périssable change σ », ne vaut pas ici. L'ordre
   est tenu au code, mais aucun essai ne peut le garder.
3. **Départ pré-simulé avec Phage** : non éprouvé (lot-r4.md § 1.3) ; à L4, avec J3-66 et J3-72.

## 6. CI

Journaux lus par `gh api repos/drake-calahan/plasmode/actions/jobs/<id>/logs` et recomptés de ma main (grep sur les
lignes `# tests`, `# pass`, `# fail` et `not ok`) :

| Run (job) | Événement | Conclusion | Comptes | Échecs | Essais du lot |
|---|---|---|---|---|---|
| 49133022008 (151140323044) | push | failure | `# tests 2021`, `# pass 2015`, `# fail 6`, `# duration_ms 1645966` | 426, 427, 540, 542, 543, 1914 : les six de la dette | ok 1364 à 1374, 1514, 1267, 1268 (14 sur 14) |
| 49133027276 (151140338346) | pull_request | failure | `# tests 2021`, `# pass 2015`, `# fail 6`, `# duration_ms 1306890` | les mêmes six | 14 sur 14 |

Les deux journaux portent aussi « vérification : 220 fichiers, syntaxe correcte ». Aucune ligne « @@ » propre au lot :
R4 n'a ni batterie ni relevé de CI.

## 7. Limites

- Durées sous charge ; aucune mesure de temps n'a valeur de verdict.
- Les échecs de la dette n'ont pas été rejoués seuls ici : ce sont les six numéros attendus, et aucun septième.
- Je n'ai pas joué La fièvre (non livrée) ni le rendu du champ 40 (lot I3).
