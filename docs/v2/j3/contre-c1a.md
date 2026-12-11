# Contre-épreuve du lot C1 du J3, premier passage (c1a)

Tâche éprouvée : C1-0, C1-1, C1-2 et C1-3 (cahier du J3, § 0.9 décision 60 ; partie 1, J3-01, J3-02 et la Divergence
D-1), commits 3b74829 à d0fc0cf sur `j3`, rapport docs/v2/j3/lot-c1.md. Agent : l'agent des contre-épreuves, qui n'a
écrit aucun commit de C1. Copie propre : `git worktree add --detach` à d0fc0cf ; copie « avant » à 81755d5 (le parent
de 3b74829) ; copie jetable pour les mutations et les commits d'essais, remise au propre après chacune
(`git checkout -- .`). Toutes les durées citées sont prises **sous charge** (4 cœurs partagés, `nice -n 19`, au plus
deux processus lourds) et ne font pas verdict. Mes scripts (hachage des quatre lieux, hachage à K = 2, sonde à K = 3,
poseur de mutations) sont à moi ; je n'ai pas employé le script de hachage de l'auteur.

**Verdict : tenu.** Chaque critère porté comme atteint est reproduit ; aucun défaut bloquant ni majeur ; six mineurs
(§ 6). Les parties de C1 non faites (J3-19 champs 36 et 37, J3-03, J3-04) sont déclarées non faites par l'auteur et ne
sont pas jugées ici : C1 reste ouvert sur elles.

## 1. npm test, npm run verifier, Vérification en CI

| Mesure | Valeur | Commande |
|---|---|---|
| npm test, tête d0fc0cf | `# tests 1560`, `# pass 1554`, `# fail 6`, `# skipped 0`, `# todo 0` ; 1 150 s sous charge | `nice -n 19 node --test --test-concurrency=2 "tests/**/*.test.mjs"` (la commande de `npm test`, deux fichiers à la fois) |
| Les six échecs | exactement la dette nommée : 327 « coupe de tronc est contournée … », 328 « la coupe d'une vraie boucle … » (tests/coupe.test.mjs), 422 « l'exploration sans cible reste clairsemée … », 424 et 425 « famine, à +180 s, le tiers lointain … » (graines 1 à 5 et 1 à 20 ; tests/emergence.test.mjs), 1473 « trésor : à deux nutriments … base de non-régression prise à 05807ab » (tests/tresor.test.mjs) ; aucun intermittent R2 | idem |
| Le trésor de la dette, avant et après C1 | même échec, mêmes valeurs aux deux têtes : « graine 1 : trésor 4.80,328.89, base de 05807ab 10.41,346.74 » (81755d5 et d0fc0cf) | `nice -n 19 node --test --test-name-pattern='base de non-régression prise à 05807ab' tests/tresor.test.mjs` dans chaque copie |
| npm run verifier | code 0, « vérification : 189 fichiers, syntaxe correcte » | `nice -n 19 npm run verifier` |
| Vérification en CI de d0fc0cf, relue par `gh api` | run 48846769308 (push), tâche 150201208673 : 1560 / 1554 / 6 ; run 48846778836 (pull_request), tâche 150201241583 : 1560 / 1554 / 6 ; dans les deux, les mêmes six numéros 327, 328, 422, 424, 425, 1473 et « 189 fichiers, syntaxe correcte » | `gh api repos/…/actions/runs?branch=j3`, puis `…/runs/<id>/jobs` et `actions/jobs/<id>/logs` |

Le rapport dit « aucun run de CI » : c'est vrai des essais et des batteries ; la poussée de d0fc0cf a lancé les deux
Vérifications ci-dessus, que budget.md ne compte pas (même usage qu'aux lots précédents, seules les Vérifications d'une
branche d'essai y sont comptées).

## 2. Essais avant leur code (git log -p et essais rejoués aux commits d'essais)

L'historique : 3b74829 ne touche que tests/structures-moteur.test.mjs ; 43ad8b4 que tests/perissable-p.test.mjs ;
ef50dfc que tests/tissu-types.test.mjs ; 9d1b50d que quatre fichiers d'essais ; le code vient dans f8b322b, 67f6812,
39336d8 et c01c3ae. Rejoués dans la copie jetable, chaque fichier d'essais posé sur le code qui le précède :

```
3b74829 (essais du harnais sur leur propre commit, harnais d'avant) :
  nice -n 19 node --test --test-concurrency=2 --test-name-pattern='harnais' tests/structures-moteur.test.mjs
  not ok 1 - R2, harnais (décision 60 du J3) : une passe qui alloue un tableau neuf …
  not ok 2 - R2, harnais (décision 60 du J3) : sous le compilateur retardé de 100 ms …
  # pass 0 / # fail 2
perissable-p de 43ad8b4 sur f8b322b : nice -n 19 node --test tests/perissable-p.test.mjs
  # pass 1 / # fail 5   (seul « cas 4 : à K = 1 … » passe)
tissu-types de ef50dfc sur 67f6812 : nice -n 19 node --test tests/tissu-types.test.mjs
  # pass 0 / # fail 6
```

Mais les commits de code ne sont pas tous du code seul : 67f6812 refond six fichiers d'essais (tests/aides.mjs,
emergence, joueur-intentions, lignes, minimum, tresor) dans le commit du code, et 39336d8 corrige tests/tissu-types.test.mjs
dans le sien (§ 6, m2). verif-j3 ne le voit pas (un commit de code qui touche aussi tests/ reste un commit de code).

## 3. Critères portés, rejoués

### 3.1 Décision 60 : le harnais R2

- **Chauffe jusqu'à l'état établi.** Lu dans PARTIE (tests/structures-moteur.test.mjs) : `FENETRE = 100`,
  `CHAUFFE_MAX = 2000`, `debut` posé à la première passe ≥ 300 qui clôt 100 passes sans événement de suite à 0 octet ;
  la mesure suit (700 ou 300 passes, prolongées jusqu'à 500 ou 250 sans événement). Une passe non comptée (ramassage,
  `x` NaN) n'entre pas dans la série. `exigerR2` exige `etabli`, `apres ≥ min`, `nonNuls = 0` (et la médiane nulle là où
  l'essai d'avant l'exigeait). Les formes d'avant sont citées au-dessus de `partieR2`. Conforme au texte de la décision.
- **Une mutation qui alloue dans la passe fait échouer chaque essai R2.** Ma mutation, distincte de celle de l'auteur :
  `globalThis.__c1a = new Array(4);` à la fin de `passeDuTic` (src/logique/structures/installation.js), l'étape du tic.
  `nice -n 19 node --test --test-concurrency=2 --test-name-pattern='^R2|une partie neuve' tests/structures-moteur.test.mjs`
  → `# tests 24`, `# pass 1`, `# fail 23` (5 min 43 s sous charge) : échouent « une partie neuve », les 21 « R2 : … » et
  l'essai du compilateur retardé, tous sur « aucun état établi en 2000 passes … 1901 : 96 o, 1902 : 9… » ; le seul qui
  passe est l'essai du harnais qui pose sa propre mutation et attend l'échec. **Reproduit.**
- **tools/repro-r2.mjs ne fait plus échouer les essais.** Avant (copie 81755d5) :
  `nice -n 19 node tools/repro-r2.mjs /tmp/contre-c1a-base aucun 100 1` → `apres 264`, `nonNuls 264`, 208 octets par
  passe (19 s). Après (d0fc0cf) : `nice -n 19 node tools/repro-r2.mjs /tmp/contre-c1a aucun 100 2` → reprises 1 et 2
  `etabli: true`, `debut: 748`, `apres 250`, `nonNuls 0` (52 s). L'auteur écrit 80 octets par passe avant et un état
  établi à 992 puis 748 : le nombre dépend de la charge ; le sens est le même. **Reproduit.** Les deux essais du harnais
  passent dans npm test (1297, 1298). La commande citée au rapport (`tools/repro-r2.mjs aucun 100 1`, sans la racine)
  échoue à la lecture du fichier (§ 6, m4).

### 3.2 J3-01 : le périssable de P

- perissable-p : 6 sur 6 dans npm test (1033 à 1038). Lu : les quatre cas du critère avec les formules exactes
  10 × (1 − 0,0174 × 0,1)^60 et 60 × (1 − 0,00174)^600, 1e-12, brûlé et cumul `perissable` égaux à la somme des pertes,
  matière vérifiée à chaque tic ; le cas 3 passe par le point d'appel `tauxPerte` ; la scène à deux nutriments vérifie
  la matière par k à chaque tic sur 600 tics.
- Code lu : la perte du stock mobile et de la réserve est prise sur `st` (le contenu corrigé, `Sa * cFac`) ; le chantier
  et le trésor à la fin de `transporter`, avant `verserBrule` ; aucune écriture de m ni de mtEcart dans perir.js.
  `PERTE_PAR_K = [0 ; 0,0174 ; 0 ; 0]` et `PERISSABLE` sont les valeurs du cahier (partie 1 § 2.1 et § 5.1).
- Mutations nommées : toutes prises (§ 4).
- Sonde à K = 3 (mon script, disque de 13 cellules, ordinaire, organe et blindé mêlés, stocks des trois nutriments,
  600 tics de transport et de tissu) : pire écart relatif de matière 1,7e-15, `perissable` = [0 ; 39,32 ; 0]. Le code
  tient à K = 3 ; aucun essai commis ne le joue (§ 6, m5).

### 3.3 J3-02 : mt[k] et types de tissu ; D-1

- tissu-types : 6 sur 6 dans npm test (1415 à 1420). Lu : les six points du critère, 1e-12.
- Représentation : mt[k] = composition[k]·m + mtEcart[k] (écart 1 du rapport, au directeur). Toutes les sorties de
  matière d'une cellule lues dans le diff ajoutent mtEcart (leguer, sortirCellule, mourirAuSol, prélèvement et disque de
  l'observateur, devorer de traiter.js, cQ du contact, matiereOrganisme, le compte `tissus`) ; la remise à 0 à la mort
  vient du mécanisme commun des champs « vivants » (monde.js, `retirer`).
- **Bit pour bit au J2 (mes scripts).** Quatre lieux de l'acte I, graine 1, 600 tics : m, φ, brûlé et empreinte
  identiques à 81755d5 et d0fc0cf (Éveil : brûlé 29,052689462709104, empreinte 895651021 ; Le détour 101313000 ; Premier
  contact 3497783886 ; La lampe 3594636725). À K = 2, `sceneDeuxNutriments` graine 1, 600 tics : la tête d0fc0cf sous
  `CORPS_J2` est identique bit pour bit à 81755d5 sans surcharge (empreinte 2126614549) ; sans surcharge, elle diffère
  (1023910352), comme D-1 et J3-01 le veulent. **Reproduit**, et plus large que la mesure de l'auteur.
- **Liste de D-1.** `grep -l "sceneDeuxNutriments\|composition" tests/*.test.mjs` : 23 fichiers à d0fc0cf (21 à
  81755d5, plus perissable-p et tissu-types), les mêmes que ceux du rapport. Tous passent dans npm test hors la dette.
- **Preuves par mutation des refontes** (rejouées) : `CORPS_J2 = {}` → joueur-intentions et minimum : 4 échecs hors
  dette (« à sa première décision … », « sans second nutriment nulle part … », « sans gisement du second nutriment … »,
  « trésor plafonné : un nutriment absent … ») ; loi du minimum qui ignore P (`&& k !== 1` dans la construction,
  transport.js) → minimum : 3 échecs. **Reproduit.**

### 3.4 Allocation du tic

`nice -n 19 node --expose-gc tools/alloc.mjs --scene explo --graine 8 --chauffe 2000 --tics 5000 --profil 0` : 408 octets
à 81755d5, 264 octets à d0fc0cf (le rapport dit 408 après correction ; ma mesure est plus basse, aucun recul). Les essais
d'allocation de npm test passent.

### 3.5 verif-j3 et registre

`node tools/verif-j3.mjs --taches` : code 1 aux deux têtes. À 81755d5 : violation « essais avant le code » de P0
(09a7fe2), T2 en attente. À d0fc0cf : la même, plus la violation « contre-épreuve » de T2 (sa contre-épreuve est « non
tenu » et C1 la suit), C1 en attente de sa contre-épreuve. Le constat de l'auteur est exact (§ 6, m6).

## 4. Mutations

Toutes dans la copie jetable de d0fc0cf, une à la fois, remise au propre après chacune ; commande :
`nice -n 19 node --test --test-concurrency=1 <fichiers>`.

| Mutation | Fichier | Résultat |
|---|---|---|
| J3-01 (a) chantier oublié (`chan[i] = c - q` ôté) | perir.js | prise : perissable-p, cas 1 et cas 3 |
| J3-01 (b) trésor oublié | perir.js | prise : perissable-p, cas 2 |
| J3-01 (c) le tissu périt aussi (mt × perte retiré de mtEcart, compté au brûlé) | perir.js | prise : cas 1 et cas 3 |
| J3-01 (d) perte avant la correction (prise sur le contenu provisoire, que la correction rétablit) | transport.js | prise : cas 1, 2, 3 et la scène à deux nutriments |
| D-1 défait (composition [1,5 ; 0,5]) | parametres.js | prise : tissu-types, points 1, 2 et 6 |
| satisfaction qui ignore le type (entretien de l'organe ôté du minimum) | transport.js | prise : tissu-types, point 5 |
| sortie sans l'écart (sortirCellule rend composition × m) | corps.js | prise : tissu-types, point 6 |
| décision 60 : un tableau neuf par passe dans passeDuTic | structures/installation.js | prise : 23 sur 24 (§ 3.1) |
| refontes D-1 : `CORPS_J2` vidé ; loi du minimum qui ignore P | tests/aides.mjs ; transport.js | prises (§ 3.3) |
| **À moi, signe** : la résorption ajoute à l'écart (`e + qe`) | tissu.js | prise : tissu-types, point 2 |
| **À moi, ordre** : la part Δm/m calculée après la baisse de m (`mi -= dm; f = dm / mi`) | tissu.js | prise : tissu-types, point 2 |
| **À moi, oubli d'état** : mtEcart déclaré non vivant (pas remis à 0 à la mort de la cellule) | corps.js | **survit** : tissu-types, perissable-p, etat, matiere-acte1, bilan, 40 sur 40 |
| sonde, signe : la morsure multiplie l'écart par (1 + r) | contact.js | **survit** : contact, tissu-types, traiter, 51 sur 51 |
| sonde, signe : la fonte de Rendre ajoute à l'écart | rendre.js | **survit** : rendre, tissu-types, 17 sur 17 |
| sonde, oubli d'état : l'état creux n'écrit jamais les champs j3 (`c.j3` au lieu de `c.j3 && version < 4`) | src/jeu/creux.js | **survit** : etat, jumelle, sauvegarde, tissu-types, monde, 66 sur 66 |
| sonde, oubli d'état : restaurer ignore les champs j3 | monde.js | **survit** : etat, monde, determinisme, tissu-types, jumelle, 44 sur 44 |

Le code de chacun des chemins des mutations qui survivent est juste à la lecture (contact : cQ compte `mtEcart × r`, et
l'écart garde `1 − r` ; Rendre : f = k0·ri = Δm/m ; creux : les champs j3 entrent à la version 4 ; restaurer : copie
tout champ présent ; la mort remet tout champ vivant à son défaut). Ce qui manque est l'essai (§ 6, m1).

## 5. Lecture du diff (81755d5..d0fc0cf, 33 fichiers)

- **Aucune donnée de lieu changée** : aucun fichier sous src/logique/lieux/ ni assets/ dans le diff ; les quatre lieux
  rejouent bit pour bit (§ 3.3).
- **Aucune lecture de l'état logique par l'écran** : aucun fichier sous src/interface/ ni de la peau dans le diff.
- **Aucun essai affaibli** à la lecture : les seuils des essais refondus sont inchangés ; les essais R2 passent par
  `exigerR2` selon la décision 60 ; etat.test ajoute typeTissu et mtEcart[0] aux notions « d'après » de sa scène à K = 1
  (aucun type n'y est posé), avec la raison écrite.
- **Règles neuves sans décision** : aucune qui change le jeu d'aujourd'hui. Deux choix de lecture sont écrits dans le
  code et envoyés au directeur par l'auteur : comp(type) = ordinaire de l'organisme + surcoût du type (identique à la
  table du cahier tant qu'aucun allèle de composition ne s'exprime) ; l'entretien propre du type hors du couplage sigma.
  `poserTypeTissu` (pose sans paiement) sert aux essais. La représentation mtEcart et l'état creux de version 4 sont des
  écarts au § 5.2 signalés au rapport, pas appliqués en silence.
- **Relevés** : ceux que j'ai rejoués concordent (au bruit de charge près pour repro-r2) ; l'allocation finale est
  meilleure que celle citée ; aucun relevé inventé constaté.
- **Commits** : 9 commits, titres « v2 : », les deux lignes de fin dans chacun ; aucun nom de personne ni d'appareil
  (grep sur le diff).

## 6. Défauts (tous mineurs)

- **m1. mt sur les chemins non essayés.** Le point 2 de J3-02 n'est essayé que sur la résorption et l'autodigestion ;
  la morsure (que le cahier, partie 1 § 2.2, nomme) et la fonte de Rendre ne le sont pas ; la remise à 0 de l'écart à la
  mort ne l'est pas ; l'état creux de version 4 et `restaurer` ne sont essayés que sur des champs j3 neutres (les
  refontes de jumelle et sauvegarde-j2 ne regardent que le numéro de version). Cinq mutations survivent (§ 4).
  Attendu : un essai de morsure et un de fonte sur un organe (Δm/m de chaque mt, matière exacte) ; une cellule née sur
  l'indice d'un organe mort porte mtEcart = 0 ; un état avec un organe posé passe par copierEtat/restaurerPartie et par
  instantane/restaurer, typeTissu et mtEcart égaux (le reste revient à J3-18).
- **m2. Essais refondus dans les commits du code.** 67f6812 refond six fichiers d'essais (CORPS_J2) et 39336d8 corrige
  tissu-types dans le commit du code ; frontiere et etat sont refondus après les commits qui les avaient cassés (la
  suite était rouge à 67f6812 et 39336d8 : 24 échecs, écart 4 du rapport). Règle : chaque essai écrit, vu en échec et
  commis avant son code (§ 8, P5 § 9.1). Attendu : les refontes dans un commit d'essais qui précède le code, et la suite
  lancée avant chaque commit de code.
- **m3. Titre d'un essai changé.** tests/sauvegarde-j2.test.mjs : « J2-46 : l'état creux est de version 3 et garde … »
  devient « … de version 4 (3 avant l'acte II) et garde … ». La forme d'avant est citée, mais la règle interdit de
  renommer un essai. Attendu : garder le titre (l'assertion refondue citant l'ancienne), ou une décision.
- **m4. Commande fausse au rapport.** `node --allow-natives-syntax tools/repro-r2.mjs aucun 100 1` (lot-c1.md § 8 et
  rapport) prend « aucun » pour la racine et échoue (fichier introuvable). Attendu : `node tools/repro-r2.mjs <racine>
  aucun 100 1`, la forme de l'usage de l'outil.
- **m5. Rien d'essayé à K = 3.** Le cahier (partie 1 § 2.1) veut le code de la partie testé à K = 3 ; seuls les
  paramètres le sont (perissable-p, `parametres({}, 3).perte`). Ma sonde passe (§ 3.2). Attendu : un essai de matière à
  K = 3 avec P périssable et un type à M (blindé).
- **m6. Ordre des tâches.** C1 a commencé alors que la contre-épreuve de T2 était « non tenu » sans seconde
  contre-épreuve (§ 8.1 de la partie 5 : la contre-épreuve avant que la tâche suivante commence) ; verif-j3 en tire une
  violation neuve. Ce n'est pas un défaut du contenu de C1 ; il revient au pilotage (§ 7).

## 7. Au directeur (de cette contre-épreuve)

1. Les points 1 à 5 du § 7 de lot-c1.md restent à trancher ; mes mesures appuient le premier (mtEcart garde les quatre
   lieux et la scène à deux nutriments sous CORPS_J2 bit pour bit, empreintes comprises).
2. Les refontes de D-1 par `CORPS_J2` gardent les essais sur le corps du J2 (tissu à 0,5 de P, rien ne périt), que le
   jeu n'a plus ; leur preuve par mutation montre qu'ils en dépendent et que la loi du minimum y mord encore. À
   confirmer comme forme de refonte, ou à refaire sur un organe quand J3-03 existera.
3. La seconde contre-épreuve de T2 est à faire avant que verif-j3 puisse revenir au vert (m6).
