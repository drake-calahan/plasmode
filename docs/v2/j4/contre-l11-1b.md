# Contre-épreuve de la tâche L11-1b (lot L11, étape 1, seconde moitié)

Agent des contre-épreuves, qui n'a écrit aucun commit de la tâche L11-1b (cahier du J4, § 8 règle 3). Copie propre :
`git worktree add --detach /tmp/contre-l11-1b 611e044` (tête de `j4` à l'ouverture, vérifiée par `git ls-remote origin
j4` : `611e0443…  refs/heads/j4`) ; l'essai d'abord rejoué dans une deuxième copie (`/tmp/contre-l11-1b-avant`, à
adf78ab puis 60e51e1) ; les mutations dans une troisième (`/tmp/contre-l11-1b-mut`, à 611e044, rendue propre après chaque
mutation, `git status --short` vide) ; les trois retirées à la fin. Tous les temps sont pris **sous charge** (4 cœurs
partagés avec la file de `j3`, qui lançait sa suite pendant l'épreuve ; charge d'une minute relevée de 3,1 à 4,0 par
`uptime`), sous `nice -n 19`, au plus deux processus lourds à la fois. Cadence de la décision 53 : au conteneur, les
seuls essais touchés et nommés ; la suite complète lue dans la CI de la poussée (§ 5).

Ce que la tâche porte (rapport docs/v2/j4/lot-l11-1b.md, § 2) : décision 52 (c) ; décisions 52 (b) et (e) avec les
champs 61 à 64 ; J4-02 (vue 6, pas de tache, odeurs au-delà, lentille tracesOdeurs) ; la sonde M18 à M29 et sa fumée ; le
rapport et le registre. Ce qu'elle ne porte pas, et le dit (§ 3 du rapport) : les points 4 à 7 (Œil, pioche de l'acte
III, objectif 20, état porté type), que le § 0.5 (décision 51) met pourtant dans la tâche 1b. Ils ne sont pas jugés ici ;
ils vont au directeur (§ 7, P4).

**Verdict : non tenu (renvoyé au directeur).** Chaque critère porté est reproduit : l'essai précède chaque code (6 échecs
sur 7 à adf78ab, 3 sur 19 à 60e51e1, la valeur 0.030099009900990126 de l'auteur retrouvée), la sonde rend **12 prises sur
12, code 0**, mes mutations de signe, d'ordre et d'oubli d'état sont prises, les essais touchés passent (174 sur 174), la
CI de la poussée de 611e044 (§ 5 : 2 587 essais, 2 581 passent) ne montre que les six de la dette nommée. Reste **un défaut majeur**, de même nature que le D2 de
L11-1a : sol.js et trame.js, fichiers chauds de l'acte II, sont touchés au-delà de la liste fermée du § 3.5.1 sans
décision (D1). Il ne demande aucun code : une décision du directeur suffit (proposition au § 7). S'y ajoutent quatre
défauts mineurs (m1 à m4).

## 1. Ordre essai puis code (git log -p, rejoué)

| Commit | Fichiers | Constat |
|---|---|---|
| 60e51e1 | tests/ seuls (11 fichiers, +114 −23) | essai d'abord (52 c, champs 61 à 64, tailles refondues). Rejoué à ce commit (copie à 60e51e1) : `nice -n 19 node --test --test-concurrency=1 tests/j4-mineraux.test.mjs tests/j4-trame.test.mjs` donne `# tests 19`, `# pass 16`, `# fail 3` (`not ok 15 - J4-01 (c), décision 52 (c) …`, `not ok 17 - J4-16 (c) : chaque champ du J4 présent …`, `not ok 19 - J4-16 (c), champs 61 à 64 …`) ; seul, l'essai 52 (c) imprime « trésor de M au plus 0.030099009900990126 à D = 50, 0.15002373940632785 à D = 200 », les nombres du rapport |
| 9e72a90 | src/ et docs/ seuls (transport, mineraux, trame-format, trame-j4, lecteur-trame, trame.md) | le code ; aucun fichier de tests/ |
| adf78ab | tests/j4-noir.test.mjs seul (+131) | essai d'abord. Rejoué (copie à adf78ab) : `# tests 7`, `# pass 1`, `# fail 6` ; le message de Dijkstra est celui du rapport (« la cellule révélée la plus lointaine est à 12.37 cellules (8 au plus) ») ; l'essai (c) passe déjà, le champ 61 étant posé à 9e72a90 |
| 0e7d58b | src/ et le registre (sol, charger-actes34, charger, trame) | le code ; aucun fichier de tests/ |
| 7c4420a | tests/ seuls (fumée de la sonde ; en-têtes de mutation de j4-noir et j4-trame) | essai d'abord de la sonde ; dans j4-trame, seul le commentaire « Mutations qui doivent faire échouer cet essai » change, l'ancienne liste citée ; aucune assertion touchée |
| 8a43cd1 | tools/sondes/mutations-l11-1b.mjs seul | la sonde |
| f53f122, ff20307, 611e044 | docs/v2/j4/ seuls | rapport et registre |
| 8fa35fd | tests/lignes.test.mjs (+3 −1) et le rapport | refonte de l'oracle indépendant du transport (J1-04a à K = 3) **après** le code de 9e72a90, trouvée par la CI (m3) ; la forme d'avant est citée (« à 9e72a90, l. 250 ») ; l'assertion n'est pas affaiblie : l'oracle applique la décision 52 (c), le reste est mot pour mot |

Refontes de taille : `git diff bb85fb5 611e044 -- tests/ | grep '^-' ` donne 24 lignes ôtées ; chacune a sa ligne
« refondu au lot L11 du J4, tâche 1b … forme d'avant : « … » » (24 lignes `+` portent « refondu »). Les nombres neufs se
recomptent : 91 × 10 816 + 18 888 = 1 003 144 (Éveil, 104 × 104) ; 91 × 12 996 + 18 888 = 1 201 524 (114 × 114) ; et
13·N + 1 456 (champs 60 à 64 : 12N + N + 896 + 48 + 512) sur 78·N + 17 432 donnent bien 91·N + 18 888. Aucun essai sauté,
renommé ni retiré ; aucune donnée de lieu changée (`git diff --stat bb85fb5 611e044` : aucun fichier sous
`src/logique/lieux/*.json`).

## 2. Les critères portés, rejoués

| Critère | Commande | Résultat | Verdict |
|---|---|---|---|
| Décision 52 (c) | `nice -n 19 node --test …` (liste du § 4) ; la sonde (M18) ; ma mutation X1 | l'essai passe à 611e044 ; échoue sans le code (§ 1) ; M18 et X1 prises | tenu |
| Décisions 52 (b), 52 (e), champs 61 à 64 (J4-16 c) | idem ; M19 à M21 | J4-16 (c) passe (forme, décalages, valeurs : odeur aux bits 4 à 7, 62 et 63 à zéro, fiche 64, calcite seule à 0) ; `natures` déjà à l'état déclaré (tests/etat.test.mjs, dans la CI, § 5) | tenu |
| J4-02 (a) vue 6 (Dial 30 et 35, défaut 60 et 65 ; Dijkstra ; goutte), graines 1 à 3 | idem ; M22, M23, M27 ; X2 | passe ; chaque mutation prise | tenu |
| J4-02 (b) pas de tache au Noir ni dans `zonesCachees` | idem ; M24 à M26 ; X3 | passe ; prises ; les bornes des zones ne sont pas éprouvées (m1) | tenu |
| J4-02 (c) odeurs au-delà, champ 61 à chaque cellule | idem ; X6 | passe ; plus de 100 cellules non révélées odorantes par graine (assertion de l'essai) | tenu |
| Lentille tracesOdeurs connue, `vue` bornée | idem ; M28, M29 | passe ; prises | tenu (lecture A3 au directeur) |
| Sonde et fumée | `nice -n 19 node tools/sondes/mutations-l11-1b.mjs /tmp/contre-l11-1b-mut` ; `nice -n 19 node --test --test-name-pattern=mutations-l11-1 tests/outils-diagnostic.test.mjs` | 12 prises sur 12, code 0, de 23:34:01 à 23:34:24 UTC (23 s, sous charge) ; fumée 3 sur 3 | tenu |
| Registre | `node tools/verif-j4.mjs --taches` à 611e044 | `"ok": true`, `"violations": []`, attente « L11-1b : aucune contre-épreuve inscrite » | tenu |
| Codes, vérificateur | `node tools/verif-j4.mjs --codes` ; `nice -n 19 npm run verifier` | `{"ok":true,"refus":[]…}` ; « vérification : 237 fichiers, syntaxe correcte » | tenu |
| Rapport : CI lue | `gh api …/actions/jobs/155979769904/logs` (ff20307) et `…/155970117349/logs` (9e72a90) | ff20307 : `# tests 2587`, `# pass 2580`, `# fail 7` (526, 527, 646, 648, 649, 1083 J4-72 (a), 2392) ; 9e72a90 : `# tests 2579`, `# pass 2571`, `# fail 8` (dont 1253 J1-04a à K = 3 et 1076 J4-72 a) : les nombres du rapport, recomptés | tenu |

## 3. Mutations

**Celles de la tâche** (tools/sondes/mutations-l11-1b.mjs, copie à 611e044) : M18 à M29, 12 prises sur 12, chacune
1 échec sur 1 essai nommé, l'essai nommé par le rapport (§ 6 de lot-l11-1b.md) : reproduit mot pour mot.

**Les miennes** (script à moi, une mutation à la fois, fichier rendu après ; `nice -n 19 node --test
--test-concurrency=1` sur les fichiers nommés) :

| Id | Mutation | Essais | Résultat |
|---|---|---|---|
| X1, signe | transport.js : `(k === 2 ? 1 - T.facteurM[a] : 1)` (le cœur hors de V_M prend le M, celui dans V_M non) | j4-mineraux, motif « J4-01 (c), décision 52 » | **prise** : `not ok 1 - J4-01 (c), décision 52 (c) …` |
| X2, ordre | charger.js : l'appel de `chargerLieuActes34` déplacé après `poserGoutte` | j4-noir | **prise** : `not ok 3 - J4-02 (a) : la goutte du Noir ne révèle que sa vue …` (1 sur 7) |
| X3, oubli d'état | sol.js : la tache vide ne remet pas `sortie.rayon` à 0 (l'objet de sortie, réutilisé par trame.js, garde le rayon d'avant) | j4-noir | **prise** : `not ok 5 - J4-02 (b) : au Noir …`, `not ok 6 - J4-02 (b) : dans zonesCachees …` |
| X6, ordre | trame-j4.js : `ecrireOdeursEtGisements` après le retour anticipé de K < 3 | j4-noir, j4-trame | **prise** : `not ok 7 - J4-02 (c) : au Noir, le champ 61 …` (1 sur 11) |
| X4, bornes | sol.js, `dansZoneCachee` : bornes exclues (`>` et `<`) | j4-noir | **survit** (0 sur 7) : m1 |
| X5, oubli | charger-actes34.js : la ligne neuve de `relevesActes34` (`vue` ou `zonesCachees` avant l'acte III) ôtée | j4-noir, j4-mineraux | **survit** (0 sur 22) : m2 |
| X7, plafond | trame-j4.js : `min(15, …)` ôté de l'odeur | j4-noir, j4-trame | survit, **équivalente** : `peindreOdeur` (sol.js, l. 118) borne l'odeur à 1, donc round(15·odeur) ≤ 15 toujours |

Le cahier ne nomme aucune mutation à J4-02 ; à J4-01 (c) et à la décision 52 (c) (« scène de la contre-épreuve : trésor
de M inchangé à D = 50 »), M18 et X1 la font échouer.

## 4. Essais touchés et nommés (décision 53)

`nice -n 19 node --test --test-concurrency=2 tests/j4-mineraux.test.mjs tests/j4-trame.test.mjs tests/j4-noir.test.mjs
tests/lignes.test.mjs tests/partie.test.mjs tests/autodigestion-acte2.test.mjs tests/lecteur-trame-acte2.test.mjs
tests/lecteur-trame.test.mjs tests/perf-j2.test.mjs tests/trame-acte2-i2.test.mjs tests/trame-j2.test.mjs
tests/trame.test.mjs tests/ui-u1.test.mjs tests/trame-format.test.mjs tests/trame-j3.test.mjs tests/j4-plages.test.mjs
tests/frontiere.test.mjs tests/j4-pilotage.test.mjs` (copie à 611e044) : `# tests 174`, `# pass 174`, `# fail 0`, code 0.
J4-72 de j4-pilotage passe au conteneur, comme le dit le rapport après ea48964.

## 5. Suite complète en CI

Run « Vérification » de la poussée de 611e044, événement `push` : run 50553890669, job 155988888048, de 23:29:21 à
00:05:29 UTC (36 min). Relu par `gh api repos/drake-calahan/plasmode/actions/runs/50553890669/jobs` puis
`gh api repos/drake-calahan/plasmode/actions/jobs/155988888048/logs` ; le journal dit `git log -1 --format=%H` →
`611e0443923bd4c67d09f109571d6ffbb2d45b70`. Recompté : `# tests 2587`, `# pass 2581`, `# fail 6`, `# cancelled 0` ; les six
`not ok` sont 526 et 527 (coupe de tronc contournée, vraie boucle), 646 (exploration clairsemée), 648 et 649 (les deux
famines du tiers lointain), 2392 (« trésor : à deux nutriments … base de non-régression prise à 05807ab »), soit les six
de la dette nommée ; aucun intermittent R2 ; J4-72 (a) passe. Le run `pull_request` du même commit (50553895800) finit
aussi en échec : voir P3 (§ 8).

## 6. Lecture du diff (bb85fb5..611e044)

- **Règle neuve sans décision.** La décision 52 (c) est faite telle qu'adoptée (une ligne de transport.js, facteurM sur le
  puits du cœur pour k = 2). Trois lectures sont neuves et portées au directeur, non tues : `vue` donne « pas de tache »
  (A1), `zonesCachees` en rectangles bornes comprises (A2), `vue` de 1 à 12 (A3). Elles sont codées en attendant la
  décision, comme la réserve n1 de L11-1a ; je les reprends au § 7.
- **Données d'un lieu.** Aucune : aucun `.json` de lieu touché ; les essais chargent Éveil mis à l'acte III en mémoire.
- **Relevé inventé ou recopié.** Aucun : chaque nombre du rapport que j'ai rejoué se retrouve (§ 1, § 2, § 5).
- **Lecture de l'état logique par l'écran.** Aucune : src/interface/ ne gagne que trois lignes de lecteur-trame.js, qui lit
  les champs 61 à 64 par nom dans `disposition().parties` ; tests/frontiere.test.mjs passe.
- **État.** `monde.rayonRevelation`, `monde.sansTaches` et `monde.zonesCachees` sont des données du lieu posées au
  chargement, hors de l'instantané ; `restaurer` (monde.js) restaure sur le monde chargé, qui les garde. Pas d'état
  oublié.
- **Fichiers chauds (règle 8, § 3.5.1)** : voir D1.
- **Fusion d'essai de j3.** `git merge-tree --write-tree --name-only 611e044 j3` (j3 à c4174ce, sans copie de travail ni
  écriture de branche) : deux conflits, src/logique/organes/sites-organe.js et tests/outils-diagnostic.test.mjs ; les
  mêmes deux à bb85fb5 (avant la tâche). La tâche n'en ajoute aucun ; j3 n'a pas touché sol.js depuis 61ab479
  (`git diff --numstat 61ab479 j3 -- src/logique/sol.js` vide).

## 7. Défauts

**D1 (majeur) : sol.js et trame.js touchés au-delà de la liste fermée du § 3.5.1, sans décision.** Le § 3.5.1 (« La
liste suivante est fermée ») donne à sol.js « `monde.rayonRevelation` | deux lectures » et ne nomme pas trame.js ; la
règle 8 veut qu'un fichier chaud de l'acte II ne soit touché que par une ligne d'appel. `git diff bb85fb5 611e044 --
src/logique/sol.js src/logique/trame.js` : sol.js +21 −6, soit les deux lectures permises (revelerDial, relacherR), plus
une ligne de défaut dans `installerRevelation`, une ligne de retour vide au début de `tache()` et une fonction neuve
`dansZoneCachee` de six lignes ; trame.js une ligne (`if (sortieTache.rayon === 0) continue;`). Le § 3.8.2 exige pourtant
que `tache()` rende vide : le cahier se contredit, et l'auteur l'a écrit (E5), mais sans demander de décision (ses points
A1 à A5 ne le portent pas) et en comptant « deux retouches » de sol.js quand il y en a trois. Même nature que le D2 de
L11-1a, que la décision 52 (a) a tranché. **Proposition** : accepter ces retouches par une décision, sur le modèle de
52 (a) : elles sont minimales et la fusion d'essai de j3 n'y montre aucun conflit (§ 6). À défaut, déplacer
`dansZoneCachee` dans un fichier neuf (ou charger-actes34.js) et ne laisser dans `tache()` qu'une ligne d'appel.

**m1 (mineur) : « bornes comprises » des zones cachées non éprouvé.** X4 (bornes exclues) survit : la zone de l'essai
(x0 5, x1 15) contient le centre du gisement (10, 52) loin de ses bords. Si le directeur adopte A2, un essai doit poser un
gisement dont le centre est sur une borne.

**m2 (mineur) : `relevesActes34` étendu sans essai, et un lieu des actes I ou II qui donne `vue` sort du bloc du lot C2.**
X5 survit. La ligne neuve fait relever de `verifierLieuActes34` tout lieu qui donne `vue` ou des `zonesCachees` non vides,
à tout acte ; à l'acte II, un tel lieu n'est donc plus vérifié par le bloc C2 du J3 gardé mot pour mot (correction D2 de
L11-1a), mais par celui du J4, aux messages différents. Aucun lieu ne le fait aujourd'hui (§ 4.2 : `vue` au Noir seul) ;
la conduite n'est pas éprouvée. Proposition : un essai qui le dise (ou réserver `vue` aux actes III et IV et le refuser
avant, ce qui est une règle au directeur).

**m3 (mineur) : l'oracle de tests/lignes.test.mjs refondu après le code.** La décision 52 (c) changeait l'oracle
indépendant de J1-04a à K = 3 ; il n'est pas refondu à 60e51e1 avec les autres essais, mais à 8fa35fd, après que la CI de
9e72a90 l'a vu échouer (dit par l'auteur, forme d'avant citée, assertion non affaiblie).

**m4 (mineur) : la ligne L11-1b du registre ne nomme pas ses deux derniers commits.** « Dernier commit » dit 8fa35fd, puis
« le commit « v2 : L11-1b, registre » » ; ff20307 et 611e044 (rapport) suivent, et 611e044 n'y est pas. `verif-j4
--taches` les rattache par leur titre (ok: true), mais la colonne dit faux.

## 8. Au directeur

- **P1 (D1)** : décider des retouches de sol.js et trame.js (proposition au § 7).
- **P2** : trancher A1 à A3 de l'auteur (vue donne « pas de tache » ; rectangles bornes comprises ; vue de 1 à 12). Je
  n'y vois pas d'objection de fond ; m1 et m2 suivent de A2 et de la portée de `vue`.
- **P3, CI des poussées en `pull_request`.** Depuis bb85fb5, chaque poussée sur j4 lance aussi un run `pull_request`
  (une demande de fusion est ouverte sur la branche) qui vérifie un commit de fusion « Merge … into 61ab479 » :
  J4-72 (a) y échoue toujours sur « fusion » (run 50546392817 à bb85fb5 : commit 3f44a69 ; run 50551070525 à ea48964 :
  commit b08b7c5). C'est l'environnement, non la tâche ; le run à lire est celui de `push`. Proposition : le dire au
  registre, ou excuser dans verif-j4 le commit de fusion de la CI.
- **P4, la portée de la tâche.** Les points 4 à 7 (Œil, pioche de l'acte III, objectif 20, état porté type) restent ; je
  reprends la proposition A5 de l'auteur (1c pour l'Œil seul, 1d pour le reste), chacune avec sa contre-épreuve.
