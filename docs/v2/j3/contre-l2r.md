# Contre-épreuve de la passe L2R du J3 (Le dédale, l'économie de la traversée)

**Tâche éprouvée.** Passe de recalage L2R (cahier du J3, § 0.20, décisions 108 et 109, rang 16 a) : marche économe du
Scripté (108 a), levier 5 (108 b, 109 D1), levier 3 mesuré en copie jetable (108 c), mineurs de contre-l2-2 et D5
(108 f), ordre des leviers (108 h). Rapport de l'auteur : `docs/v2/j3/lot-l2r.md`. Commits, dans l'ordre
(`git log --oneline c322358..b2bc731`) : afede3a (essais), a29a72c (code), 4d50a89 (essai de fumée), 66f749f (outil des
mutations), b2bc731 (rapport, relevé, registres). Les cinq titres commencent par « v2 : » et les cinq messages finissent
par les deux lignes demandées (les deux dernières lignes de chaque message ont la même empreinte md5 que le texte
attendu, 5 sur 5).

**Agent.** L'agent des contre-épreuves. Il n'a écrit aucun commit de L2R.

**Copies de travail** (`git worktree add --detach`, retirées à la fin ; `git archive` pour les copies du levier 3) :
- /tmp/contre-l2r, à b2bc731 : la copie propre (npm test, verifier, registres, relevés rejoués) ;
- /tmp/contre-l2r-afede (afede3a puis a29a72c) et /tmp/contre-l2r-4d50 (4d50a89 puis 66f749f) : l'ordre essai/code ;
- /tmp/contre-l2r-mut et /tmp/contre-l2r-mut2, à b2bc731 : les mutations de l'auteur, puis les miennes ;
- /tmp/contre-l2r-prix1 et /tmp/contre-l2r-prix15 (`git archive b2bc731 src tools package.json`) : le prix du pas réécrit
  par la sonde (1 et 1,5 S).

Mes scripts restent au bloc-notes de la session : `compare-l2r.mjs` (lignes rejouées contre le relevé versé, clé prix,
données, morceaux, variante, graine), `mutations-contre-l2r.mjs` (mes mutations, une à la fois, fichier rendu),
`sondes-contre/b1b2.mjs` (b1 et b2 lus directement sur `proprio`, sans `gisementTenu`). Toute durée est prise au
conteneur, **sous charge** (4 cœurs partagés, `uptime` jusqu'à 6,36 pendant la suite), sous `nice -n 19`, au plus deux
processus lourds à la fois. Aucun verdict de temps.

## 1. Ordre essai puis code

| Commit | Fichiers (`git show --stat`) | Résultat |
|---|---|---|
| afede3a (essais seuls) | `tests/` seulement (3 fichiers) | `node --test tests/politique-dedale.test.mjs tests/verif-dedale.test.mjs` : 32 essais, 22 passent, 10 échouent — politique-dedale (2) ter, (9), (10), (11), (12), (13) ; verif-dedale (1), (1) bis, (5), (7) bis. (4) ter passe (l'auteur le dit, E7). Fumée L2R : « expected: 0, actual: 2 » |
| a29a72c (code) | `src/`, `tools/`, `recalages.md` ; aucun fichier de `tests/` | politique-dedale, verif-dedale et frontière : 48 sur 48 ; fumées `dedale-l2.mjs` (L2 et L2R) et `prix-pas-l2` : 3 sur 3 |
| 4d50a89 (essai seul) | `tests/outils-diagnostic.test.mjs` | fumée de mutations-l2r : 0 sur 1, « Cannot find module '…/tools/sondes/mutations-l2r.mjs' » |
| 66f749f (outil) | `tools/sondes/mutations-l2r.mjs` | 1 sur 1 |

L'ordre est tenu. Les deux essais refondus (verif-dedale (1) et (5)) citent leur forme d'avant en commentaire ; ils ne
sont pas affaiblis : (1) garde les clés des leviers 1 et 2 et y ajoute le 5 ; (5) garde le levier 3 « prix d'un pas du
cœur » au bout de la chaîne et le levier 4 de J3-73, et place le levier 5 entre 2 et 3 (108 h).

## 2. Suite, vérificateur, registres

- `nice -n 19 npm test` sur b2bc731 : `# tests 2104`, `# pass 2098`, `# fail 6`, `# duration_ms 1004243` (16 min 44 s
  réel, sous charge). Les six échecs sont ceux de la dette et eux seuls : 427, 428 (coupe de tronc contournée, vraie
  boucle), 541 (exploration clairsemée), 543, 544 (famine, tiers lointain), 1981 (« trésor : à deux nutriments … base
  de non-régression prise à 05807ab »). Aucun échec d'allocation R2.
- `nice -n 19 npm run verifier` : code 0 (« recalages : 0 lieu livré, 0 clé changée, toutes inscrites » ;
  « vérification : 222 fichiers, syntaxe correcte »).
- `node tools/verif-j3.mjs --taches` avant cette inscription : `"ok": true`, aucune violation, attente « L2R : aucune
  contre-épreuve inscrite ». `node --test tests/criteres-j3.test.mjs` : 8 sur 8.
- `git ls-remote origin j3` : b2bc731 avant ce commit. Aucun run de CI à relire (L2R n'en a lancé aucun ; budget.md le
  dit, 0 heure-cœur).
- `git diff c322358 b2bc731 --stat` : ni `src/logique/` ni `dedale.json` ne changent ; `PRIX_PAS_COEUR` reste 2 au dépôt.

## 3. Critères portés

| Point | Verdict | Constat |
|---|---|---|
| J3-68 : aucun échelon de 108 ne tient le seuil (g), rien n'est adopté (108 d) | tenu (le manque est reproduit) | Relevé versé rejoué par les commandes du § 5 de lot-l2r.md (§ 4 ici) : 1 + 2 + 3 + 4 + 5 + 6 + 7, soit 610 parties rejouées (600 distinctes : toutes celles du relevé) et 61 résumés : toutes les lignes de partie **identiques** octet pour octet, les résumés aussi hors du champ `prixAvant` (m3). Recompté sur le relevé : 60 configurations de 10 parties ; au mieux 2 victoires sur 10 (prix 1 S, relaisRichesG3 ; graines 2 et 7, tics 6 400 et 7 060 ; avec `traine,garde` 6 400 et 7 090, avec `garde` 6 580 et 7 070) ; r moyen le plus haut 0,501 (prix 2, relaisRiches, sansGrandir, traine, garde) sans victoire ; 0 sortie sous `sansDeplacer` et `autoCoupe` pour la meilleure combinaison. Aucune configuration n'approche « 10 sur 10 » |
| Levier 5 de l'outil = données de la sonde | tenu | `nice -n 19 node tools/verif-dedale.mjs --variante complet --relais 897 --graines 1-10` (44 s réel) : issue, tic, avance, pas et r **identiques** graine par graine (10 sur 10) aux lignes `relaisRiches`, `aucun`, prix 2 de la sonde ; `--verdict` : `"manques":["J3-68"]`, 0 victoire, rMoyen 0,1325 |
| 108 (h) : `prochainEssai` dans l'ordre 1, 2, 5, 3 | tenu | verif-dedale (5) ; `node tools/verif-dedale.mjs --prochain verif-dedale-l2-2.jsonl verif-dedale-l2-2-levier1.jsonl` : `{"action":"essai","levier":"5","donnees":{"brecheC":68,"richesseG3":20,"relais":299},…}` (G3 jamais tenu : le levier 2 est sauté, le 5 suit) ; ma mutation O1c (levier 5 avant le 2) est prise |
| 109 D1 : ligne du levier 5 au tableau « Leviers » | tenu | `recalages.md` : `dedale | 5 | gisements[7], gisements[8], gisements[9] | … | décision 108 b` ; verif-dedale (1) vérifie que `donneesEssai({ relais })` ne change que ces clés, pour 299, 598 et 897 ; `npm run verifier` code 0 |
| 108 (f) : m1 (A4, A4b), m2 (F5), m3 (O2), m4, m5 et D5 | tenu | A4, A4b prises par (4) ter ; O2 et M3 par (2) ter ; F5 par la fumée L2R ; D5 par (7) bis (§ 5). m4 et m5 : errata datés dans lot-l2-2.md (§ 1.5 et § 5.3), lus dans le diff. D5 : la durée vaut `(finLecture − premierPas − 1) / 10` à la sortie, inchangée sans sortie (finLecture = monde.tic = dernier + 1), ce que dit D5 de lot-l2-2.md (« le cumul ne court que de la fin du tic du premier pas ») |
| 108 (g) : `rendre` de l'étape 3 publié ; b1 et b2 | tenu, un mineur | Recompté sur le relevé : 27 `rendre` en 580 parties `complet` (26 parties) ; b1 et b2 tenus dans 0 partie sur 600. Ma sonde `b1b2.mjs` (base et relaisRiches avec sansGrandir, traine, garde, graines 1 et 2) : le code du sol en (70, 44) est 2 (numéro + 1, la convention de `gisementTenu`, comme G3 + 1 dans verif-dedale), G0 est tenu au tic 60, et aucune cellule du corps n'entre dans le disque de b1 ou de b2 (au plus près : 5,8 à 16 cellules). Le chiffre publié est juste ; aucun essai ne le garde (m2) |
| Méthode : npm test, verifier, push | tenu | § 1 et § 2 |

## 4. Relevés rejoués

| Commande de lot-l2r.md § 5 | Rejoué | Résultat (compare-l2r.mjs) |
|---|---|---|
| 1 (échelon a, base, 60 parties) | `--donnees base --scripte 'aucun;remplir;sansGrandir;traine;garde;econome'` (2 min 1 s) | 66 lignes sur 66 identiques |
| 2 (relais 299 S, 70 parties) | même commande | 77 sur 77 identiques |
| 3 (598 et 897 S, G3 dedans, 150 parties) | même commande (9 min 31 s) | 165 sur 165 identiques |
| 4 (prix 1,5, copie jetable, 120 parties) | même commande, copie neuve | 132 sur 132 identiques (ma copie était neuve : `prixAvant` 2, comme au relevé) |
| 5 (prix 1, 120 parties) | même commande | 132 lignes : 120 parties identiques ; 12 résumés identiques hors `prixAvant` (2 au relevé, 1 chez moi : ma copie avait déjà servi) |
| 6 (meilleure combinaison sous sansDeplacer et autoCoupe) | `--variante complet,sansDeplacer,autoCoupe` (1 min 53 s) | 33 lignes : 31 identiques, 2 résumés hors `prixAvant` (1 au relevé, 2 chez moi) |
| 7 (prix 1, `aucun;garde;traine,garde`, 60 parties) | même commande | 66 lignes : 60 parties identiques ; 6 résumés identiques hors `prixAvant` (1,5 au relevé, 1 chez moi) |

Recomptés sur le relevé, les chiffres du § 2 et du § 5 de lot-l2r.md que j'ai lus se retrouvent : meilleure combinaison,
avance médiane 149,5 (137 à 151), 131 pas du cœur, rayon médian 32,1 (42,2 et 43,2 aux deux victoires), 8 défaites
finDatee, r de 0,2064 à 0,3721 ; seule victoire au prix 2 : relaisDoublesG3 sans morceau, graine 1, tic 6 830, r 0,107 ;
premier `deplacerCoeur` au tic 1 800 (370 parties) ou 2 400 (210, avec remplir), aucun dans les 20 parties sansDeplacer et
autoCoupe ; front à 100 pas au plus tôt au tic 2 920 (médiane 3 250) ; trésor le plus haut avec remplir 96,7 S ; 504
parties sur 520 hors base au-delà de 100 pas ; causes des 571 défaites `complet` : 445 finDatee, 82 plusDeCoeur, 44
plusDeCellule.

## 5. Mutations

**De l'auteur** (`nice -n 19 node tools/sondes/mutations-l2r.mjs /tmp/contre-l2r-mut`, lancé depuis la copie propre, 2 min
39 s réel) : 20 sur 20 prises, code 0, chacune par l'essai de la table de lot-l2r.md § 3 et par lui seul (A4, A4b : (4)
ter ; O2, M3 : (2) ter ; T1, T2 : (12) ; R1 à R3 : (11) ; G1, G2 : (10) ; S1 : (13) ; F5 à F8 : fumée L2R ; D5 : (7) bis ;
V1, V3 : verif-dedale (5) ; V2 : (1) bis). Après le passage, `git status` de la copie : `M src/logique/coeur.js`
(`PRIX_PAS_COEUR = 1`) : F8 laisse la copie au prix 1, comme l'auteur l'a vu (m1). Copie remise (`git checkout -- src`),
`--seules=D5,V1,V2,V3` : 4 sur 4 prises, code 0.

**Mutations nommées par le cahier au critère** (108 f) : A4, A4b et O2 (contre-l2-2), et le rayon au carré de la fumée
(F5) : prises ci-dessus.

**Les miennes** (`mutations-contre-l2r.mjs` sur /tmp/contre-l2r-mut2, une à la fois, fichier rendu, `git status` vide
après) :

| Id | Genre | Mutation | Résultat |
|---|---|---|---|
| S1c | signe | traîne : `lc − ls` au lieu de `ls − lc` (les structures devant le cœur rendues) | prise, politique-dedale (12) |
| O1c | ordre | `prochainEssai` : le bloc du levier 5 avant celui du levier 2 (1, 5, 2, 3) | prise, verif-dedale (5) |
| E1c | oubli d'état | garde sans remplir : `memoire.phase` reste 0 (regler à chaque décision) | prise, politique-dedale (10) |
| E2c | oubli d'état | traîne : `memoire.rendues` non tenu (la même structure rendue à chaque décision) | prise, politique-dedale (12) |
| P1c | oubli d'état | la phase 1 ne retient plus le premier `deplacerCoeur` (remplir sans attente) | prise, politique-dedale (11) |
| B1c | oubli (indice) | sonde : b1 et b2 lus sur les gisements 0 et 1 (`g` au lieu de `g + 1`) | **survit** (fumée 1 sur 1 : elle ne lit que les clés de `tenus`) — m2 |

5 sur 6 prises.

## 6. Lecture du diff

`git diff c322358 b2bc731` lu ligne à ligne (code, essais, sonde, outil, registres).

- **Lieu et règles.** `dedale.json`, `src/logique/` et `PRIX_PAS_COEUR` ne changent pas ; les relais n'existent que dans
  `donneesEssai` (levier 5, décision 108 b) et dans la sonde ; le prix 1,5 ou 1 n'est écrit que dans des copies, la sonde
  refuse le dépôt (fumée, F8). Aucune donnée de lieu changée sans décision, aucune règle neuve.
- **Écran.** `politique-dedale.js` n'importe que `lecteur-trame.js`, `vue-ecran.js` et `scripte.js` ; les morceaux lisent
  trésor et plafond du cœur (champ 11), φC et Curiosité au tableau de bord (champ 29), structures (champ 15), épingles
  (champ 9) ; `tests/frontiere.test.mjs` passe. La sonde lit le monde (outil, pas politique).
- **Options fausses par défaut.** Toutes à `false` (essai (9)) ; `econome` ne fait rien quand aucune n'est vraie (la phase
  passe 0 → 2 au déclencheur, sans commande) ; la ligne `aucun` de la sonde rend les chiffres de L2-2 sur la base (avance
  64,5, extrait 299, rejoué).
- **Choix portés au directeur** (traîne, Curiosité rendue, G3 dedans sans le relais 9, déclencheur commun, garde à 0,45 =
  « Forte » de `REGLAGES.garde`, que 108 (a) désigne et que le § 3.5 étape 6 décrit autrement) : écrits en E2 à E6 de
  lot-l2r.md et en D3, D5 du § 6. Rien d'inventé en silence.
- **sansGrandir** : à front au pas l0, l'étape 2 n'a déjà plus de point voulu (`Lg[p] < best` impossible à best = 0) ; le
  morceau ne fait que rappeler les épingles d'étendue. Cela suit la lettre de 108 (a) ; l'auteur l'écrit (« ne joue
  jamais » sur la base ; mêmes chiffres que `aucun` sur le relais 299 S).
- **Relevé.** Rejoué (§ 4) ; rien d'inventé ni de recopié.

## 7. Défauts

Aucun bloquant, aucun majeur.

- **m1 — `tools/sondes/mutations-l2r.mjs` laisse la copie au prix 1 après F8.** La fumée mutée réécrit
  `src/logique/coeur.js` de la copie (le dépôt accepté comme copie), et l'outil ne rend que le fichier muté ; D5 et V1 à
  V3 tournent ensuite sur une copie au prix 1. Reproduit : `git status` après le passage, `PRIX_PAS_COEUR = 1`. Elles
  restent prises sur une copie remise. Attendu : l'outil rend aussi `coeur.js` (ou joue F8 en dernier, ou vérifie la
  copie propre avant chaque mutation).
- **m2 — b1 et b2 tenus (108 g) sans essai de valeur.** Ma mutation B1c (gisements 0 et 1 au lieu de 1 et 2 : b1 serait
  « tenu » au tic 60 de chaque partie, G0 l'étant) survit : la fumée ne lit que les clés. Ma sonde montre que le code
  versé lit les bons gisements et que le chiffre 0 sur 600 est juste. Attendu : un essai où b1 est tenu (ou une fumée qui
  attend `tenus.b1 === null` et un G0 vu tenu par la même lecture).
- **m3 — `prixAvant` des résumés du relevé** dit l'état de la copie réutilisée (1, 1,5 ou 2 selon la passe d'avant),
  pas le prix du dépôt : 8 des 32 résumés au prix réécrit portent 1 ou 1,5. Sans effet sur les chiffres ; à lire comme
  « prix de la copie avant cette passe ».

## 8. Verdict

**Tenu.** L'ordre essai/code est tenu ; npm test ne laisse échouer que les six de la dette ; verifier rend 0 ; les 20
mutations de l'auteur et 5 des 6 miennes sont prises ; le relevé de 600 parties se rejoue à l'identique ; aucune donnée
de lieu ni règle ne change sans décision. Le constat de l'auteur est reproduit : aucun échelon de 108 ne tient le seuil
(g) (au mieux 2 victoires sur 10), J3-68 reste « en cours » et, par 108 (d) et 111, la tâche 3 de L2 ne part pas : la
refonte du lieu est au directeur (D1 à D6 de lot-l2r.md). Trois mineurs (§ 7).
