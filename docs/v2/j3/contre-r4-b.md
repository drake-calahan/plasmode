# Seconde contre-épreuve de la tâche R4 du J3 (R4-1)

**Tâche éprouvée.** Les corrections de R4 après sa première contre-épreuve (contre-r4.md, commit c1d6375, « non tenu » :
majeur D1, mineurs m1 à m5). Rapport de l'auteur : lot-r4.md § 8. Commits, dans l'ordre
(`git log --oneline c1d6375..2052468`) :
- 0a9d59e, essais seuls (`tests/phage.test.mjs`, `tests/rivales-matiere.test.mjs`, `tests/aides/phage.mjs`, la fumée de
  `tests/outils-diagnostic.test.mjs`) ;
- 4279743, code (`src/logique/scenes.js` : `scenePhage` à 100 S par case ; `src/logique/rivales/phage.js` : le
  commentaire seul) ;
- 106feab, outil (`tools/sondes/mutations-r4.mjs` : P17 à P22) ;
- 2052468, rapport et registres (`lot-r4.md` § 8, `criteres.json`, `criteres.md`, `taches.md`).

`git diff c1d6375 2052468 --numstat` : phage.js 4/4 (le commentaire), scenes.js 8/3, tests 166 lignes ajoutées et 12
ôtées, l'outil 16/0. Les lignes ôtées des essais sont l'ancienne forme de J3-22 (6), la ligne d'import, le `return` de
`jouer` (un champ `depart` de plus), le mode d'appel de l'aide et l'assertion de la fumée P1 à P16. Les deux assertions
refondues citent leur forme d'avant : J3-22 (6), « Forme d'avant (lot R4, 34305c4) : la graine 1 seule… », et la fumée,
« la forme d'avant, `assert.deepEqual(l.map(x => x.id), Array.from({ length: 16 }, …))` ». Aucun essai n'est sauté,
renommé ni retiré. Les quatre messages finissent par les deux lignes demandées.

**Cadre.** Décision 70 (f) du § 0.10 : une tâche corrigée est contre-éprouvée de nouveau avant la tâche suivante.
Décision 103 : « R3 … → R4 (Phage) → I3 … ». J'ai cherché aux § 0.9 à 0.18 (décisions 58 à 103) ce qui trancherait les
points refusés ou portés au directeur : le facteur du Sphincter sur l'étiquette, le dénominateur du mélange, et J3-38 (a)
commis après son code. Rien ne les tranche. La décision 98 (i) (« Le facteur du Sphincter vaut aussi dans les veines,
g × min(fG_i, fG_j) ») porte sur la conductance du transport, pas sur l'étiquette. Le § 2.4 de la partie 2 (l. 3553 du
cahier) reste le seul texte : « Le Phage lit la conductance réduite par le transport : il n'a aucune règle propre au
Sphincter ». La leçon (c) (l. 160) le confirme : « La décision s'écrit au § 0 du cahier du J3 avant le code ». Pour m4,
la décision 89 (i) (« m4 de contre-l1 … : excusé une fois au registre des tâches, comme P0 (69 f) ; la règle du commit
d'essai seul reste stricte ») montre que l'excuse revient au directeur, cas par cas. Elle ne couvre pas R4.

**Agent.** L'agent des contre-épreuves. Il n'a écrit aucun commit de R4.

**Copies de travail** (`git worktree add --detach`, retirées à la fin) :
- /tmp/contre-r4-b, à 2052468 : la copie propre (npm test, verifier, registres, sonde de jeu) ;
- /tmp/contre-r4-b-mut : la copie jetable. Elle est d'abord à 0a9d59e (essais neufs sur le code d'avant), puis à 106feab
  (la fumée), puis à 2052468 (les mutations, une à la fois ; `git status --short` vide après chaque série).

Mes sondes restent au scratchpad de la session, dossier `cr4b/` : `muter.mjs` (V1 à V8), les relevés `npmtest.log`,
`verifier.log`, `mutations.jsonl`, `mutations-2.jsonl`, `mutations-auteur.jsonl`, `serie-100.json` et `serie-1e7.json`.
Toute durée est prise au conteneur, **sous charge** (4 cœurs partagés), sous `nice -n 19`, avec au plus 2 processus
lourds à la fois.

**Verdict : tenu.** D1 est corrigé comme la première contre-épreuve le demandait : J3-22 est revenu à « en cours », et sa
valeur dit que les points 2 et 5 attendent la décision sur les deux Choix. Le code garde les Choix jusque-là, comme pour
contre-i2 D1. Les mesures à la lettre se retrouvent à l'identique. m1, m2, m3 et m5 sont corrigés. Les essais de m1, m2
et m3 ont été commis seuls avant le code, et ceux de m3 ont été vus échouer sur le code d'avant. Chaque correction échoue
sous sa mutation, sous la forme de l'auteur et sous une autre forme à moi. Le refus de m4 est justifié : seule une
réécriture de j3 le corrigerait, et la poussée forcée est interdite. Le point reste au directeur. Un mineur neuf (n1) :
`docs/v2/modele.md` § 3.25 dit encore « S inépuisable » pour `scenePhage`. Aucun défaut bloquant ni majeur ne reste.

## 1. Les défauts de la première contre-épreuve

| Défaut | Reproduction rejouée | Essai, vu en échec avant le code | Mutation de la correction | Verdict |
|---|---|---|---|---|
| D1 (majeur) : J3-22 inscrit « passe » sur deux Choix non décidés | registres : `grep '"J3-22"' criteres.json` donne `"etat": "en cours"`, et la valeur commence par « En cours jusqu'à la décision du directeur sur les deux Choix du lot (contre-r4.md, D1 ; lot-r4.md § 6, points 1 et 2) : les points 2 et 5 n'en tiennent que par eux » ; criteres.md l. 31 de même ; `verif-j3 --registre` : ok, passe 9, a faire 75, en cours 29, echoue 1. Sonde `phage-r4.mjs --graines 1-10 --tics 1200 --json`, sur 2052468 : voir le tableau du § 2 | — (registre ; le code n'avait pas à changer avant la décision) | V1 (`const fe = 1;`, la lettre « aucune règle propre au Sphincter ») : 1 échec sur 14, J3-22 (5), « graine 1 : ι en aval, Sphincter fermé : 0.47638619598090504 (passe 0,05 au tic 750) ». V2 (`den = sn;`, la lettre du § 2.4) : 2 sur 14, J3-22 (2), « graine 1, Sphincter false : {"t":1,"i":196,"v":1.0125057603830374} », et J3-22 (1), « graine 2, Sphincter true : reçu − envoyé = 0.025021031545939362 » | corrigé (la décision reste au directeur, § 4) |
| m1 : point 6 sur la seule graine 1, et tPhage nul au tic 1 200 | `node tests/aides/phage.mjs serie 1200` : 20 parties ; tPhage non nul sur 29 à 102 tics selon la partie ; 3 cellules à tPhage non nul au tic 20 dans les 20 | refonte d'un essai qui passait : à 0a9d59e, il passe sur le code (juste) | P22 de l'auteur (tPhage non déterministe hors de la graine 1) : la forme neuve échoue (`# fail 1`) ; l'ancienne, tirée de `git show c1d6375:tests/phage.test.mjs`, passe (`# pass 1`, `# fail 0`). V7 à moi (tPhage des sources avancé d'un cran au tic 10, une fois sur deux, toutes graines) : 1 sur 14, J3-22 (6), « graine 1, Sphincter true : tPhage non nul à 28 tics » | corrigé |
| m2 : remise à 0 de ι et de tPhage à la mort, σ_i du début, sans essai | — (essais manquants) | à 0a9d59e, (mort, repousse) et (σ) passent : le code était juste ; ils sont éprouvés par mutation | P17 (C8) et P18 (C9) de l'auteur : 1 chacune, (mort, repousse). V3 à moi (ι écrit à 1 sur la cellule après `mourirAuSol`) : 1 sur 14, « graine 1 : ι de la cellule morte » ; V4 (tPhage écrit à 30 de même) : 1 sur 14, « graine 1 : tPhage de la cellule morte ». P20 (C11) et P21 : 1 chacune, (σ). V6 à moi (σ_i,reste lu sur σ de la fin, f_i laissé sur σ du début) : 1 sur 14, (σ), « ι_i 0.5113900960453169, attendu 0.6012 » | corrigé |
| m3 : 1e7 S par case de gisement, l'écart relatif dilué | à 0a9d59e : `matière de départ 30000086.4` ; sur 2052468, `serie 1200` à 100 et à 1e7 S par case : les 20 parties ont la même empreinte de ι et de tPhage au tic 1 200 et au tic 20, la même suite de leurs empreintes à chaque tic et le même nombre de tics à tPhage non nul ; seule l'empreinte du monde change (le sol) | à 0a9d59e : `# tests 14`, `# pass 12`, `# fail 2`, J3-22 (3) et J3-38 (a), « graine 1, Sphincter false, k 0 : matière de départ 30000086.4 (au plus 1 000, sinon l'écart relatif est dilué) » ; à 2052468 : 14 sur 14 | P19 (C10) de l'auteur : 3 sur 14. V5 à moi (fuite **absolue** de 1e-11 S par tic, mille fois moins que C10, sur une autre cellule) : 3 sur 14, J3-22 (3) « écart relatif de matière 3.105616063371496e-11 », (σ) et J3-38 (a) « 1.552808031685748e-11 ». V8 (la scène rendue à 1e7) : 2 sur 14, (3) et J3-38 (a), « matière de départ 30000086.4 » | corrigé |
| m4 : J3-38 (a) commis (a7d90c0) après son code (5273321) | `git log --oneline 59c8d1e..4fb20ba` : inchangé, l'histoire de j3 ne se réécrit pas ; `verif-j3 --taches` : ok, aucune violation, deux exceptions (P0 et T2), aucune pour R4 | depuis 0a9d59e, l'assertion d'échelle de J3-38 (a) est vue échouer avant le code 4279743 (ci-dessus) | P19 et V5 prennent J3-38 (a) | refus justifié ; au directeur (§ 4) |
| m5 : commentaire « d'environ 40 % » | sonde sur 2052468 : flux20Temoin 0,013005073955594929, flux20Sphincter 0,008744520818368896, soit −32,8 % ; phage.js l. 22-23 : « que de 33 % (1,30e-2 → 8,74e-3 par tic ; le gradient monte) » | — (commentaire) | — | corrigé |

Les essais (mort, repousse), (σ) et (6) ne pouvaient pas échouer sur le code, qui était juste. La première contre-épreuve
demandait des essais qui gardent un comportement. Je les ai donc éprouvés par mutation, sous les formes de l'auteur et
sous d'autres formes à moi : V3 et V4 écrivent sur la cellule après sa mort, au lieu d'ôter le drapeau « vivant » du
champ ; V5 est une fuite absolue mille fois plus petite que C10 ; V6 ne change que le reste, pas f_i ; V7 touche toutes
les graines et seulement les premiers tics.

L'ordre essai puis code est rejoué dans la copie jetable. À 0a9d59e (essais neufs, code d'avant) : `node --test
tests/phage.test.mjs tests/rivales-matiere.test.mjs` donne `# tests 14`, `# pass 12`, `# fail 2`. À 2052468 : 14 sur 14.
La fumée de l'outil : à 0a9d59e, `not ok 2 - fumée : tools/sondes/mutations-r4.mjs porte aussi P17 à P22` ; à 106feab,
2 sur 2.

## 2. D1 : les mesures à la lettre, rejouées

`nice -n 19 node tools/sondes/phage-r4.mjs --graines 1-10 --tics 1200 --json [lecture]`, sur 2052468, la dernière ligne
(le bilan) :

| Lecture | point5 | avalMaxSphincter | ticsHors | maxIota | mortsPhage | pireMatiere | flux20 témoin / Sphincter |
|---|---|---|---|---|---|---|---|
| le lot (les deux Choix) | 10 | 4,928e-4 | 0 | 1 | 82 | 3,87e-15 | 1,3005e-2 / 8,7445e-3 |
| `--sans-facteur` | **0** | 0,5436 | 0 | 1 | 108 | 3,68e-15 | 1,3005e-2 / 8,7501e-3 |
| `--litterale` | 10 | 4,84e-3 | **490** | **1,9787** | 267 | 3,68e-15 | 1,1742e-2 / 7,4635e-3 |
| `--litterale --sans-facteur` | **0** | 0,7643 | 490 | 1,9787 | 376 | 3,68e-15 | 1,1742e-2 / 7,1771e-3 |

C'est, au chiffre près, le tableau de lot-r4.md § 8.1. À la lettre du § 2.4, le point 5 tient 0 fois sur 10 et le point
2 sort de [0 ; 1] pendant 490 tics. J3-22 ne peut donc pas passer sans une décision. La correction le dit et n'invente
rien : le code garde les deux Choix, et l'état inscrit est « en cours ». C'est ce que demandait la première
contre-épreuve, sous la forme de contre-i2 D1.

## 3. Suite, vérificateur, registres, CI

- `nice -n 19 npm test` (copie propre, 2052468) : `# tests 2024`, `# pass 2018`, `# fail 6`, `# skipped 0`, `# todo 0`, `# duration_ms
  1105587` (≈ 18,4 min sous charge). Les six échecs sont ceux de la dette : 426 et 427 (les deux coupes de tronc), 540
  (l'exploration clairsemée), 542 et 543 (les deux famines du tiers lointain) et 1917 (« trésor : à deux nutriments …
  base de non-régression prise à 05807ab »). Aucun échec d'allocation, rien à rejouer seul.
- `nice -n 19 npm run verifier` : code 0. « documents : 6 actes, un épilogue, 23 lieux, tableau des actes à jour »,
  « recalages : 0 lieu livré, 0 clé changée, toutes inscrites », « vérification : 220 fichiers, syntaxe correcte ».
- `node tools/verif-j3.mjs --registre` : `"ok":true`, 114 critères (passe 9, a faire 75, en cours 29, echoue 1).
  `--taches` : `"ok":true`, aucune violation ; attentes P0-2 et R4-1. `--criteres-md` rend `criteres.md` sans
  changement (`git status --short` vide), et `tests/criteres-j3.test.mjs` passe 8 sur 8.
- Outil de l'auteur, `nice -n 19 node tools/sondes/mutations-r4.mjs /tmp/contre-r4-b-mut --json
  --seules=P1,P17,P18,P19,P20,P21,P22` : 7 sur 7 prises (P1, la mutation nommée par la partie 2 § 6.1 : 6 sur 13 ;
  P17, P18, P20, P21 : 1 ; P19 : 3 sur 14 ; P22 : 4), 1 min 9 s sous charge.
- Mes mutations V1 à V8 (`cr4b/muter.mjs`, tests/phage.test.mjs et tests/rivales-matiere.test.mjs, 14 essais) : 8 sur 8
  prises, 1 min 20 s sous charge.
- CI de 2052468 : run 49139503886 (pull_request), job 151160887360, journal lu par `gh api
  repos/drake-calahan/plasmode/actions/jobs/151160887360/logs` : `# tests 2024`, `# pass 2018`, `# fail 6`, les mêmes six
  (426, 427, 540, 542, 543, 1917). Le run 49139498424 (push) était encore en cours au moment de ce rapport.

## 4. Défauts restants et points au directeur

**n1 (mineur, neuf) : `docs/v2/modele.md` l. 1368 décrit encore `scenePhage` avec « S inépuisable sous les cellules 38
à 40 ».** Depuis 4279743, le gisement est fini : 100 S par case, environ 6 000 tics. lot-r4.md l. 78 garde aussi
« S inépuisable (1e7 ; 100 par case depuis le § 8.4) », ce qui se contredit. Reproduction : `grep -n "inépuisable"
docs/v2/modele.md`. Attendu : « un gisement de S de 100 S par case (richesse 1,5) », comme l'en-tête de `scenePhage`, au
prochain lot qui touche modele.md § 3.25 (I3 pour le rendu du Phage, ou L4). Aucun essai n'en dépend.

**Au directeur** (rien de neuf : l'auteur les porte déjà, lot-r4.md § 6 et § 8.8) :
1. **D1, les deux Choix.** J3-22 reste « en cours » jusqu'à votre décision. Le premier Choix multiplie l'étiquette par
   min(facteurG_i ; facteurG_j). Il vaut × 0,02 sur un Sphincter fermé, mais aussi × 0,8 sur un Sphincter ouvert, un cas
   que le cahier ne prévoit pas et que personne n'a mesuré. Le second Choix est le dénominateur max(σ_j,nouveau ;
   σ_j,reste + Σ c). Les mesures à la lettre sont au § 2. Si la décision n'adopte pas les deux Choix, `phage.js` l. 182 et
   193 suivent la décision, et les essais (5) et (2) se refondent en citant leur forme d'avant. V1 et V2 montrent quels
   essais tomberont : (5) pour le premier, (1) et (2) pour le second.
2. **m4** : J3-38 (a) est commis après son code. À excuser, comme la décision 89 (i) l'a fait pour L1 et 69 (f) pour P0,
   ou à faire refaire. `verif-j3 --taches` ne relève pas ce cas ; s'il est excusé, il s'inscrit à la table d'exceptions.
3. L'ordre « propagerPhage avant perirHorsTissu » ne change rien avec le σ du lot, et aucun essai ne peut le garder :
   je ne l'ai pas rejoué de nouveau. La première contre-épreuve l'avait vu (C3, même empreinte à 2 400 tics).
