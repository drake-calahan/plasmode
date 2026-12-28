# Contre-épreuve de la tâche I2 du J3 (I2-1)

**Tâche éprouvée.** Le lot I2 (rang 8 du § 7.1, partie 5), de d07ce09 à 083bed6, rapport docs/v2/j3/lot-i2.md. Commits,
dans l'ordre (`git log --oneline d07ce09..083bed6`) :
- essais seuls : 518d918 (89 j), 5cb00c2 (90 g), 49807ef et ed74eda (89 g), 4a08160, 9e5828e et 06ef6f7 (champs 39 à
  45), 28f8953 et 720c326 (champ 45, fantôme), ac43b9a (Traces), 06cfb7a (fumée de la sonde) ;
- code : 5f6101a (89 g), e80a14c (trame), bdf4e62 (fantôme), 21ba506 (Traces) ; sonde : ba0975b, b266de9 ;
- 083bed6 : rapport et registres.

**Cadre.** Décision 91 du § 0.15 : « I2 (avec 89 b, g, j et 90 g) → C3 (avec 88 c) → C4 ». Points imposés : 89 (b), 89
(g), 89 (j), 90 (g). Critères portés par l'auteur : J3-85 (43, 44, 45), J3-87 (Traces, sans le mucus), J3-96 (a)
(`deplacerCoeur`), et les quatre points imposés. Non portés, déclarés non faits (lot-i2.md § 2) : J3-88 (cœur, objectif),
J3-89, J3-90, J3-91 (partie I2), J3-100.

**Agent.** L'agent des contre-épreuves. Il n'a écrit aucun commit d'I2.

**Copies de travail** (`git worktree add --detach`, retirées à la fin) :
- /tmp/contre-i2, à 083bed6 : la copie propre (npm test, verifier, registres, sondes) ;
- /tmp/contre-i2-h : copie jetable, posée tour à tour à chaque commit d'essai et de code (ordre essai/code), puis à
  d07ce09 (mutations J1 et A1 sur les essais d'avant) ;
- /tmp/contre-i2-m, à 083bed6 : copie jetable des mutations, une à la fois, le fichier rendu après chaque passage
  (`git status --short` vide à la fin).

Les sondes de cette contre-épreuve restent au scratchpad de la session (décision 81 b), dossier `ci2/` : `mut.mjs` (mes
mutations), `sonde.mjs` (hab hors du joueur, pas jusqu'à l'arrivée, refus en calcul, cible hors maille), `sonde2.mjs`
(champ 45 en mode local et complet contre l'exécution).

**Pièces lues** : le cahier du J3, § 0.15 à § 0.9 (décisions 58 à 91), § 3.1 (trame), partie 4 § 7.4, partie 5 § 2.2,
§ 2.3, § 2.5 et § 10.A à § 10.D (J3-85 à J3-100), § 7.1 (rang 8) ; lot-i2.md ; taches.md ; les diffs de
d07ce09..083bed6, ligne à ligne (code, essais, trame.md, registres).

Toutes les durées sont prises **sous charge** : 4 cœurs partagés, `nice -n 19`, au plus 2 processus lourds à la fois.

**Verdict : renvoyé** (« non tenu » au registre). Les points imposés 89 (b), 89 (g), 89 (j) et 90 (g) sont reproduits.
J3-85 (43, 44, 45) et J3-96 (a) pour `deplacerCoeur` le sont aussi. Chaque essai a été commis avant son code, et je l'ai vu
échouer avant le code ou sous la mutation qu'il vise. Les dix mutations de l'auteur sont prises, et sept de mes dix aussi.
La suite donne 1 844 essais ; seuls les six de la dette échouent, en local comme dans la CI de 083bed6.

Mais un défaut majeur reste, **D1** : la lentille Traces pose le voile à une opacité de 0,6·hab. Le cahier écrit « voile
dont l'opacité vaut hab » (partie 5 § 2.2), et le seuil de J3-87 dit « l'opacité suit hab à 1/100 près ». Cette règle neuve
n'a pas été décidée, et l'essai la fige. J3-87 (Traces), porté par l'auteur, n'est donc pas reproduit à la lettre de son
seuil. Cinq mineurs (m1 à m5) vont aussi au directeur.

## 1. Suite, vérificateur, registres, CI

| Point | Commande | Constat | Verdict |
|---|---|---|---|
| Suite complète | `time nice -n 19 npm test` à 083bed6 | 1 844 essais : 1 838 passent, 6 échouent, 0 annulé, 0 sauté ; 13 min 9,9 s réel, 37 min 57 s de processeur, sous charge. Les six échecs sont la dette nommée : n° 398 (coupe de tronc contournée), 399 (vraie boucle), 508 (exploration clairsemée), 510 et 511 (famines du tiers lointain), 1747 (« trésor : à deux nutriments … base de non-régression prise à 05807ab »). Aucun intermittent R2 | tenu |
| Vérificateur | `nice -n 19 npm run verifier` | « documents : 6 actes, un épilogue, 23 lieux, tableau des actes à jour » ; « recalages : 0 lieu livré, 0 clé changée, toutes inscrites » ; « vérification : 200 fichiers, syntaxe correcte » ; code 0, 4,6 s | tenu |
| Registre des critères | `node tools/verif-j3.mjs --registre` | ok, 114 critères : 7 passe, 95 à faire, 12 en cours | tenu |
| Registre des tâches | `node tools/verif-j3.mjs --taches` | ok, 0 violation ; attentes : P0-2, et I2-1 (« aucune contre-épreuve inscrite »), que lève la ligne de cette contre-épreuve | tenu |
| Sonde des mutations | `node tools/sondes/mutations-i2.mjs /tmp/contre-i2-m` (§ 3) | 10 sur 10 prises | tenu |
| Essais ôtés ou affaiblis | `git diff --numstat d07ce09 083bed6 -- tests/`, puis les lignes ôtées | 545 lignes ajoutées, 26 ôtées. Les lignes ôtées sont celles des essais de taille et de listes refondus (trame-format, trame-j2, trame, lecteur-trame, lecteur-trame-acte2, perf-j2, partie) : chacune cite sa forme d'avant, et la nouvelle forme est au moins aussi stricte (trame-format garde la fin à 76·N + 14 964 pour 38 lignes, trame-j2 ajoute « le champ 39 suit le champ 38 », trame refuse aussi 836 980 octets). Il y a aussi la liste des clés de la fabrique, étendue, et deux refontes d'essai seul, formes citées : ed74eda (cible de `restaurer`) et 9e5828e (boucle arrêtée à l'issue). Aucun essai sauté, renommé ni retiré | tenu |
| CI de 083bed6 | `gh api repos/…/actions/runs/49016843043` et `…/49016848089`, puis `…/jobs` et `actions/jobs/<id>/logs` | runs 49016843043 (push) et 49016848089 (pull_request), sha 083bed60f0…, jobs 150768869440 et 150768885291 (« verifier ») : « vérification : 200 fichiers, syntaxe correcte », puis 1 844 essais, 1 838 passent, 6 échouent, 0 annulé, 0 sauté, dans chacun. Les six sont ceux de la suite locale (398, 399, 508, 510, 511, 1747). La conclusion « failure » (« Process completed with exit code 1 ») vient de ces six seuls | tenu |

## 2. L'essai avant le code

Chaque essai a été rejoué, dans /tmp/contre-i2-h, au commit qui le pose (code d'avant), puis au commit de code.

| Commits | Essais | Au commit de l'essai | Au commit du code | Verdict |
|---|---|---|---|---|
| 49807ef, ed74eda → 5f6101a | tests/sel-habituation.test.mjs | 2 échecs sur 10 aux deux commits (« etatJ2.autodigestion : un nombre par nutriment », « … déclaré à l'acte I aussi ») | 10 sur 10 | tenu |
| 4a08160 → 06ef6f7 → e80a14c | trame-acte2-i2, trame-format, trame-j2, trame, lecteur-trame, lecteur-trame-acte2, partie, perf-j2, trame-j3 (75 essais, `--test-concurrency=1`) | 16 échecs sur 75 à 4a08160 ; 18 sur 75 à 06ef6f7 (plus « lecteur : une vue par tampon » et « trame-j2 : parties et colonnes ») | 75 sur 75 | tenu |
| 28f8953 → bdf4e62 | tests/fantome-acte2.test.mjs | 2 échecs sur 2 | 2 sur 2 | tenu |
| ac43b9a → 21ba506 | tests/lentille-traces.test.mjs | 3 échecs sur 3 (« Cannot read properties of undefined (reading 'cellules') » pour 2 et 3) | 3 sur 3 | tenu |
| 06cfb7a → ba0975b | la fumée de mutations-i2 (outils-diagnostic, `--test-name-pattern=mutations-i2`) | 1 échec sur 1 | 1 sur 1 | tenu |
| 518d918, 5cb00c2, 720c326 (essais sans code, ou ajoutés après le code) | objectifs-acte2, expert-acte2, fantome-acte2 | verts au code ; ils mordent sous leur mutation (§ 3) : J1 et A1 **survivent sur les essais de d07ce09** (0 sur 10 et 0 sur 7, rejoués dans /tmp/contre-i2-h), et sont prises sur ceux de 083bed6 (1 sur 11, 1 sur 7) ; T3 1 sur 8 | — | tenu |

## 3. Mutations

Une à la fois, dans /tmp/contre-i2-m (083bed6), le fichier rendu après chaque passage.

**De l'auteur** (`nice -n 19 node tools/sondes/mutations-i2.mjs /tmp/contre-i2-m`, 31 s réel) : G1 1 sur 10, J1 1 sur 11,
A1 1 sur 7, T1 1 sur 5, T2 1 sur 5, T3 1 sur 8, F1 1 sur 3, F2 1 sur 3, L1 1 sur 3, L2 2 sur 3 : **10 sur 10 prises**. Ce
sont les chiffres de lot-i2.md, sauf F2, que le rapport donne à 1 sur 2 à la première passe (le fichier n'avait alors que
deux essais).

**À moi** (`ci2/mut.mjs`, 35 s réel) :

| Id | Genre | Mutation | Essais | Résultat |
|---|---|---|---|---|
| S1 | signe | champ 44 : R de la ronde en cours, `(tot − cumul0)` inversé | trame-acte2-i2 | prise, 1 sur 5 |
| S2 | signe | `etatJ2.autodigestion` retranché (`ad[k] -= q`) | sel-habituation | prise, 1 sur 10 |
| O1 | ordre | cible du champ 45 en `x·L + y` | fantome-acte2 | prise, 2 sur 3 |
| O2 | ordre | Traces avant Besoins (LENTILLE_TRACES = 3) | lentille-traces, lentilles-acte2 | prise, 2 sur 8 |
| E1 | oubli d'état | la poignée du fantôme (resservie) ne remet pas à zéro l'acte du fantôme d'avant | fantome-acte2 | prise, 1 sur 3 |
| E4 | oubli | champ 44 : fin `a` de `sain` oubliée | trame-acte2-i2 | prise, 1 sur 5 |
| E6 | lettre du cahier | opacité de Traces = hab (§ 2.2) au lieu de 0,6·hab | lentille-traces | « prise », 1 sur 3 : **l'essai échoue sur la règle du cahier** (D1) |
| E2 | oubli d'état | champ 43 : hab écrit sur toute case, cellules mortes comprises | trame-acte2-i2, lentille-traces | **survit**, 0 sur 8 (m1) |
| E3 | oubli | champ 45 : x = `acteReste` même en calcul | fantome-acte2 | **survit**, 0 sur 3 (m2) |
| E5 | oubli | champ 45 : cible hors de la maille non mise à −1 | fantome-acte2 | **survit**, 0 sur 3 (m2) |

Le cahier ne nomme aucune mutation pour J3-85, J3-87 ni J3-96. Celles des points imposés sont J1 (89 j, « la condition des
cellules de coin ôtée ») et A1 (90 g, « stock présent ignoré sous sain ») : prises.

## 4. Critères et points imposés, rejoués

| Point | Rejeu | Constat | Verdict |
|---|---|---|---|
| 89 (b) : champs 43 et 44 après 39 à 42 | trame-acte2-i2 (1), trame-format, trame-j2 ; calcul à la main depuis le § 3.1 et l'errata 85 (d) | 39 à 76·N + 14 964, 40 à 76·N + 15 268, 41 à 77·N + 15 268, 42 à 77·N + 17 316, 43 à 77·N + 17 348, 44 à 78·N + 17 348, 45 à 78·N + 17 380 ; fin 78·N + 17 412 ; chaque décalage est le § 3.1 + 384, tous alignés sur 4 ; Éveil 861 060, 114² 1 031 100 octets | tenu |
| 89 (g) : cumul d'autodigestion | sel-habituation 10 sur 10 ; mesure de l'auteur rejouée : `'autodigestion'` ajouté à CUMULS (corps.js), `nice -n 19 node --test tests/journaux-j2.test.mjs` | **4 échecs sur 6** (J2-45 de detour, contact, lampe à la graine 1, et la campagne), comme lot-i2.md § 1.1 ; donc etatJ2, comme le veut 89 (g). Au code, journaux-j2 passe dans npm test. `autodigerer` ajoute la même quantité q à `cumul.pertes[k]` et à `etatJ2.autodigestion[k]` | tenu (la ligne à l'écran n'est pas faite : § 6) |
| 89 (j) : diagonale fermée par un mur de coin | objectifs-acte2 ; J1 sur les essais de d07ce09 et de 083bed6 | 0 sur 10 avant, 1 sur 11 après | tenu |
| 90 (g) : A1 (3, sain) avec un stock non vide | expert-acte2 ; A1 sur les essais de d07ce09 et de 083bed6 | 0 sur 7 avant, 1 sur 7 après | tenu |
| J3-85 (43, 44, 45) | trame-acte2-i2 5 sur 5, lecteur-trame-acte2 5 sur 5 (npm test) ; T1, T2, T3, S1, E4 prises | fabrique → lecteur exact ; sur le couloir, champ 44 égal à l'état de l'objectif pour les six types ; champ 43 égal au monde ; 39 à 42 et 45 à 0 hors du fantôme. Pas de lieu de l'acte II livré : le couloir en tient lieu (E1 de l'auteur) | tenu |
| J3-96 (a), `deplacerCoeur` | fantome-acte2 3 sur 3 ; `ci2/sonde2.mjs` au couloir, tics 300 et 900, horizons 30 et 60, modes local et complet | local = complet = exécution : [6, 6087, 6, 3, 0, 0, 12000, 0] contre 3 pas restants ; à 60 tics, x = 0 ; à T = 900 : k1 = 8, x = 5 puis 2, égaux à l'exécution. `ci2/sonde.mjs` : l'exécution fait 6 pas en 60 tics jusqu'à la cible (12 000 = 2 000 × 6) | tenu (m3) |
| J3-87 (Traces) | lentille-traces 3 sur 3 ; L1, L2, O2 prises ; lecture de `couchesTraces` et du dessin (ecran-j2.js) | rotation après Besoins, seulement si le lieu l'ouvre ; un point par case salée, hab = bits 0 à 6 / 100 ; **opacité = 0,6·hab**, pas hab (D1) | **non reproduit** |

## 5. Défauts

### D1 (majeur) : l'opacité du voile de Traces n'est pas celle du cahier

- **Constat.** src/interface/lentilles.js pose `OPACITE_TRACES = 0.6` et `o.opacite = OPACITE_TRACES * (v & SH_HAB) / 100`.
  Le cahier écrit : « l'habituation en voile dont l'opacité vaut `hab` (bits 0 à 6, sur 100) » (partie 5 § 2.2). Le seuil
  de J3-87 dit : « l'opacité suit `hab` à 1/100 près ». L'essai (tests/lentille-traces.test.mjs, essai 2) affirme
  `o.opacite === OPACITE_TRACES * hab`.
- **Pourquoi c'est un défaut.** Aucune décision ne pose ce facteur. lot-i2.md § 1.4 le donne comme un fait (« opacite =
  0,6·hab »), sans le dire Choix ni écart. Le § 4, point 6, ne le cite qu'au titre de la lisibilité au banc B1 (« opacité 0,6
  à hab = 1 »), pas comme un écart à la lettre du § 2.2. Une règle neuve est donc posée sans décision (§ 6.2 de la partie 1),
  et l'essai la fige.
- **Reproduction.** Dans une copie de 083bed6, on remplace dans lentilles.js `o.opacite = OPACITE_TRACES * (v & SH_HAB) / 100;`
  par `o.opacite = (v & SH_HAB) / 100;`, la règle du cahier. Puis `node --test tests/lentille-traces.test.mjs` : 1 échec sur
  3 (« … un voile par cellule habituée, lus du champ 43 »). Sur une case à hab = 1, l'opacité vaut 0,6, à 0,4 de hab.
- **Attendu.** Il y a deux voies. Soit l'opacité vaut hab (la constante à 1 ou ôtée, l'essai refondu une fois, sa forme
  d'avant citée). Soit le facteur 0,6 va au directeur comme écart à la lettre du § 2.2 et au seuil de J3-87, avec la
  raison (lisibilité du tissu sous le voile). Dans ce cas, J3-87 (Traces) n'est pas dit atteint avant sa décision.

### Mineurs

- **m1. hab des cellules mortes, sans essai.** `monde.hab` n'est pas remis à 0 quand une cellule meurt (seuls sel.js et la
  copie de croissance.js l. 197 l'écrivent). La garde `proprio[i] === 1` de trame.js (champ 43) est donc utile, mais aucun
  essai ne la tient : E2 survit (0 sur 8). Le couloir salé n'a aucune case hors du joueur avec un hab non nul aux tics 900,
  1 800 et 3 000 (`ci2/sonde.mjs`). Un essai qui tue une cellule habituée (coupe) et relit le champ 43 la prendrait.
- **m2. Deux branches du champ 45 sans essai, et une mutation dite équivalente qui ne l'est pas.**
  - Un fantôme refusé (raison 18) écrit x = −1 tant qu'il calcule, puis 0 une fois prêt (`ci2/sonde.mjs` : en calcul
    [6, 5488, 0, −1, 0, 0, 0, 18], prêt [6, 5488, 0, 0, 0, 0, 0, 18]). Le Choix porté au directeur (lot-i2.md § 4, point 3)
    dit « refus : k1, x et coût à 0 ». L'essai ne regarde le refus qu'une fois prêt : E3 survit (0 sur 3). Pour la même
    raison, la F1 de la première passe (`a[3] = F.acteReste`) n'est pas équivalente comme le disent lot-i2.md (E4) et le
    commentaire de mutations-i2.mjs : elle change x d'un fantôme refusé en calcul.
  - Une cible hors de la maille donne cible −1 et raison 5 (sonde), mais E5 survit (0 sur 3).
- **m3. Le coût du champ 45 se compare à la formule, pas à l'exécution.** J3-96 (a) demande « y, coût et refus prévu égaux
  à l'exécution ». L'essai compare les pas restants à l'exécution, mais le coût à `2000 * d`. La sonde montre l'égalité
  (6 pas faits, 12 000), mais l'essai ne mesure pas le S brûlé par la partie rejouée.
- **m4. Fichiers de mesure.** J3-85 se mesure, au cahier, par tests/lecteur-trame-acte2.test.mjs, et J3-87 par
  tests/lentilles-acte2.test.mjs. Les essais d'I2 sont dans deux fichiers neufs, trame-acte2-i2 et lentille-traces, et la
  commande de criteres.json, restée l'ancienne, ne les joue pas. Il faut soit nommer les deux fichiers dans la commande du
  registre, soit y verser les essais.
- **m5. Documents.** La ligne 45 de docs/v2/trame.md et le commentaire d'`AA_*` (trame-format.js) disent « x les pas
  restants à l'arrivée ». Le code écrit les pas restants à la fin du fantôme, ce que trame.md dit plus bas (« ceux qui
  restent à sa fin ») et lot-i2.md § 4, point 3. Il faut une seule lecture, celle que le directeur tranchera. Le renvoi
  « lot-i2.md § 3 » de l'essai de 89 (g) est déjà relevé par l'auteur (E5).

## 6. Ce qui n'est pas fait, et les questions au directeur

L'auteur déclare le lot partiel, et ce que j'ai rejoué le confirme : `git diff --stat` ne touche ni hud.js, ni observer.js,
ni vue-ecran.js, ni automates/ecran.js, ni textes/. Il ne crée pas grandeurs-affichees.js, ni automate-ecran-acte2 ou
verifier-ecran. Ces points ne sont pas des critères portés. Ils sont donc jugés comme manques déclarés, pas comme défauts :
- J3-88 (feuilles du cœur et de l'objectif, fiches 7 à 12) ;
- J3-89 ;
- J3-90 ;
- J3-91 (Déplacer le cœur) ;
- J3-100 ;
- le mucus du Dédale ;
- la ligne « Autodigestion » à l'écran (89 g).

Le directeur dit s'ils passent avant C3 (décision 91).

Questions de l'auteur, que je reprends sans les trancher : les colonnes « seuil » et « tic de fin » du champ 44, et la
lecture de R(2) ; le champ 43 sous la pénombre ; x du champ 45 ; un champ 46 pour la ligne Autodigestion ; les titres des
champs 39 à 45 ; l'image de Traces au banc B1. J'y ajoute D1 (le facteur 0,6) et m2 (x d'un refus pendant le calcul).

Aucune donnée de lieu n'a changé (`git diff --stat` ne touche aucun JSON de src/logique/lieux/). Aucun module de
src/interface/ n'importe src/logique/ hors de trame-format.js (frontière, dans npm test). La lentille lit la trame seule ;
c'est l'essai qui compare au monde.
