# Seconde contre-épreuve de la tâche L11-1a (lot L11, étape 1, première moitié)

Agent des contre-épreuves, qui n'a écrit aucun commit de la tâche L11-1a (cahier du J4, § 8 règle 3), après les
corrections de la tâche à la suite de la première contre-épreuve (docs/v2/j4/contre-l11-1a.md, commit 6bb7bda, **non
tenu**) ; une tâche corrigée est contre-éprouvée de nouveau avant la tâche suivante (décision 70 f du J3). Copie propre :
`git worktree add --detach /tmp/contre-l11-1a-b 5ce3106` (tête de `j4` à l'ouverture, vérifiée par `git ls-remote origin
j4`) ; l'historique, les mutations et la fusion d'essai de `j3` dans une deuxième copie (`/tmp/contre-l11-1a-b-mut`,
remise à 5ce3106 et propre après chaque geste, fusion annulée par `git merge --abort`) ; les deux retirées à la fin. Tous
les temps sont pris **sous charge** (4 cœurs partagés avec la file de `j3`, charge d'une minute relevée de 3,2 à 6,3 par
`uptime` pendant l'épreuve), sous `nice -n 19`, au plus deux processus lourds à la fois.

**Verdict : non tenu (renvoyé au directeur, non à l'auteur).** Chaque correction faite est reproduite : D1 (la sonde
prend M1 et M10 par J1-04a à K = 3), la partie charger.js de D2 (bloc du lot C2 du J3 rendu tel quel), m1, m2, m3 et m6 ;
la sonde rend **17 prises sur 17, code 0** ; l'essai précède chaque correction ; une mutation de chaque correction fait
échouer son essai. Reste **un défaut majeur**, le reste de D2 : transport.js, veines.js, coeur.js et corps.js touchés
au-delà d'une ligne d'appel (règle 8 du § 8, liste fermée du § 3.5.1), refusé par l'auteur et renvoyé au directeur ;
aucune décision du § 0.5, ni aucune décision venue après, ne le tranche. Il n'y a plus rien à reprendre du côté de
l'auteur tant que le directeur n'a pas tranché : si la décision accepte ces retouches (ma proposition, § 6), la tâche
tient, à la correction de m5 près (§ 4).

## 1. Ordre essai puis code (git log -p)

| Commit | Fichiers | Constat |
|---|---|---|
| 2d8f0a6 | tests/ seuls (j4-mineraux, lignes, outils-diagnostic ; +152 −6) | essai d'abord. Rejoué à ce commit (copie à 2d8f0a6) : `node --test tests/j4-mineraux.test.mjs` donne `# tests 14`, `# pass 12`, `# fail 2` (`not ok 13 - J4-01 (a), masque …`, `not ok 14 - J4-01 (e), acte II …`) ; `--test-name-pattern=mutations-l11-1a tests/outils-diagnostic.test.mjs` donne `# fail 1` (`not ok 2 - fumée : … juge M1 et M10 aussi sur J1-04a à K = 3 …`). Soit les 3 échecs annoncés par le message du commit. Les deux autres essais neufs (deux organismes, instantané un tic avant) passent à ce commit : ce sont des essais de non-régression sur un code déjà juste, qui mordent sous mutation (§ 3) |
| 551f46c | src/ et tools/ (charger-actes34.js, charger.js, mineraux.js, mutations-l11-1a.mjs) | le code ; aucun fichier de tests/ |
| 430c157 | tests/j4-mineraux.test.mjs seul (+6) | essai d'abord pour M8 (nutriments 3 et une calcite aux actes I et II) ; il complète l'essai « J4-01 (e), acte II » écrit au commit 2d8f0a6 de la même correction, ajout commenté |
| 39884ac | tools/sondes/mutations-l11-1a.mjs seul (+1 −1) | M8 jugée aussi sur « J4-01 (e), acte II » |
| a7c4bb6, 5ce3106 | docs/v2/j4/ seuls | rapport (§ 8 de lot-l11-1a.md) et ligne du registre |

Les six messages finissent par les deux lignes d'attribution demandées (comptées : 2 sur 2 dans chacun). Aucun chemin
local (`/home/`, `/tmp/`, scratchpad) dans `git diff 6bb7bda 5ce3106`.

## 2. Défaut par défaut

| Défaut (première contre-épreuve) | Reproduction rejouée | Correction | Mutation de la correction | Verdict |
|---|---|---|---|---|
| **D1** (majeur) : la sonde, le rapport et le registre disaient M1 et M10 survivantes | `nice -n 19 node tools/sondes/mutations-l11-1a.mjs /tmp/contre-l11-1a-b-mut --json` (lancée depuis la copie propre ; depuis la copie mutée elle-même, l'outil refuse : « le dépôt lui-même est refusé ») : **code 0, 17 prises sur 17**, 39 s sous charge. M1 : 1 échec sur 2 essais, `not ok 2 - J1-04a : 600 s, 3 organismes, K = 3 …` (J4-01 (a) passe : c'est bien l'essai ajouté qui la prend). M10 : 1 échec sur 2, le même J1-04a | `et(A, LIGNES_K3)` pour M1, `et(J4-11, LIGNES_K3)` pour M10 (551f46c) ; fumée de la sonde refondue (forme d'avant citée, c757ab7, l. 2015 et 2018) et essai neuf qui exige J1-04a parmi les essais de M1 et de M10 ; rapport § 2, § 3, § 4, § 6 et ligne du registre corrigés (forme d'avant citée, « faux ») | à moi : `et(A, LIGNES_K3)` ramené à `A` pour M1 dans la sonde, puis la fumée : `not ok 2 - fumée : …`, `error: 'M1 : tests/lignes.test.mjs parmi ses essais'` | **tenu** |
| **D2** (majeur), partie charger.js : bloc du lot C2 du J3 sorti de `verifierLieu` | `git diff 61ab479 5ce3106 -- src/logique/lieux/charger.js` : dans `verifierLieu`, seulement des lignes ajoutées (l'import, `if (relevesActes34(d)) verifierLieuActes34(d); else {` avec sa ligne de commentaire, et la `}` qui ferme) ; le bloc C2 de 61ab479 est intact, mot pour mot | bloc C2 rendu ; `relevesActes34` (charger-actes34.js) : acte ≥ 3, ou une clé de gisement du J4 (`nature`, `k`) avant l'acte III, pour qu'elle y soit refusée ; essai « J4-01 (e), acte II » (les quatre messages du bloc C2 mot pour mot) | M17 de la sonde (l'appel sans condition) prise ; à moi : `relevesActes34` réduit à l'acte (`return false;` à la place de la ligne des clés de gisement) : `not ok 3 - J4-01 (e), acte II …`, `"Missing expected exception: une calcite à l'acte II"` | **tenu**, avec une réserve de lecture (§ 4, n1) |
| **D2** (majeur), le reste : transport.js, veines.js, coeur.js, corps.js | `git diff 61ab479 5ce3106 -- src/logique/transport.js src/logique/veines.js src/logique/coeur.js src/logique/corps.js` : transport.js +4 −1 (import ; appel de `masquerM`, permis par le § 3.5.1 ; `\| plafonnerCalcite(…)` ajouté sur la ligne de la Retenue ; une ligne `facteurM`) ; veines.js +2 −1 (import ; la ligne du flux réécrite) ; coeur.js trois lignes de code changées (`PLAFONDS`, `PL`, `base0`) contre « une ligne » ; corps.js deux lignes (`natures: []`, la ligne `parGisement`), hors de la liste | **refusé**, renvoyé au directeur (lot-l11-1a.md § 8.2, point 1) | — | **reste ouvert** : le refus n'est justifié par aucune décision (§ 0.5 ne tranche que les décisions 1 à 51 ; aucune ne vise la règle 8 ni le § 3.5.1). Mesure de l'auteur reproduite et étendue (§ 5) |
| **m1** : aucune scène à deux organismes sur une calcite | X3 = M14 (`S.ticPris = monde.tic` ôté) | essai « J4-01 (b), deux organismes » (sceneDeuxSurCalcite, témoin à un organisme) | M14 prise par la sonde (`not ok 1 - J4-01 (b), deux organismes …`) ; relevé de l'essai dans la suite, au chiffre près de l'auteur : § 3 | **tenu** ; le partage entre organismes reste au directeur (point 2 de l'auteur), l'essai ne le juge pas, à bon droit |
| **m2** : la remise du prélevé après restauration sans essai | X4 = M15 (ligne `apresRestauration` ôtée) | essai « J4-01, état : un instantané pris un tic avant … » | M15 prise (`not ok 1 - J4-01, état : …`) | **tenu** |
| **m3** : branche morte dans `masquerM` | relecture de mineraux.js à 5ce3106, l. 93 à 103 : la branche « de b vers a » est ôtée, `if (d === 4) throw new Error(\`masquerM : arête …\`)` à sa place, forme d'avant citée en commentaire | assertion, et essai « J4-01 (a), masque » (arête retournée, `/masquerM/` attendu) | M16 prise (`not ok 1 - J4-01 (a), masque : …`) | **tenu** |
| **m4** : `etatJ2.natures` contre « Rien d'autre » du § 3.6.1 | corps.js à 5ce3106 : `natures: []` dans `etatMondeJ2` | refusé, écart 8 du rapport, au directeur (point 3) | — | **reste ouvert, refus justifié** : le § 3.6.1 est un contrat d'état fermé ; l'étendre ou changer la forme de la fiche du gisement est une règle neuve (§ 8 règle 5), donc une décision |
| **m5** : un cœur hors de V_M met du M au trésor | script de la première contre-épreuve recopié et rejoué sur 5ce3106 (sceneDisqueM, graine 1, sans calcite, acte 3, φ_M et réserve à 0,8, 600 tics) : D = 50, trésor de M **0 → 0.030099009900990126** ; D = 200, **0 → 0.15002373940632785** (les nombres de l'auteur, au chiffre près) | refusé, au directeur (point 4) | — | **reste ouvert, refus justifié en partie seulement** (§ 4, m5) |
| **m6** : refonte de `recalculer` citée en prose ; colonie à trois nutriments hors des écarts | `git show 67f6812:tests/lignes.test.mjs`, l. 55, 205, 230, 233, 240, 249, 256 : les sept lignes citées dans le commentaire de 2d8f0a6 sont recopiées mot pour mot ; `git diff --stat 67f6812 c757ab7 -- tests/lignes.test.mjs` vide (inchangé jusqu'à c757ab7, comme dit) ; écart 7 du rapport (noir.json, gisement 4, cahier l. 2704 ; `"nutriments": 3` l. 2692, relus dans le cahier) | commentaire « refondu » complété ; écart 7 | — (texte) | **tenu** |

Effet de bord trouvé par l'auteur et corrigé (M8 survivante après le retour du bloc C2) : la sonde prend M8 par
« J4-01 (e), acte II » (1 échec sur 2 essais), l'essai 430c157 précède 39884ac. **Tenu.**

## 3. Sonde, suite et outils

| Point | Commande | Constat |
|---|---|---|
| Sonde des mutations | `nice -n 19 node tools/sondes/mutations-l11-1a.mjs /tmp/contre-l11-1a-b-mut --json` (copie à 5ce3106) | code 0 ; M1 à M17 toutes prises (M1 1/2, M2 1/1, M3 1/1, M4 2/2, M5 1/1, M6 1/1, M7 1/1, M8 1/2, M9 1/1, M10 1/2, M11 1/1, M12 1/1, M13 1/1, M14 1/1, M15 1/1, M16 1/1, M17 1/1) ; 39 s sous charge ; la copie reste propre (`git status --short` vide) |
| Suite complète | `nice -n 19 node --test --test-concurrency=1 "tests/**/*.test.mjs"` (la commande de `npm test`, un fichier à la fois) dans la copie à 5ce3106 | `# tests 2577`, `# pass 2571`, `# fail 6`, 0 annulé, sauté ou todo ; 3 826 s sous charge. Les six échecs sont la dette nommée : 526 et 527 (coupe de tronc contournée, vraie boucle), 646 (exploration clairsemée), 648 et 649 (les deux famines du tiers lointain), 2382 (« trésor : à deux nutriments … base de non-régression prise à 05807ab ») ; aucun intermittent R2. `ok 1251 - J1-04a : 600 s, 3 organismes, K = 3 …` : l'essai qui prend M1 et M10 passe sur le code intact. Relevé de m1 : « J4-01 (b), deux organismes : au pire 0.03333333333335986 M par tic, 2.0000000000000284 M par pouls ; extrait par organisme 9.999999999999975, 9.999999999999975 », les chiffres de l'auteur |
| `npm run verifier` | `nice -n 19 npm run verifier` | code 0 ; « 6 actes, un épilogue, 23 lieux, tableau des actes à jour » ; « 1 lieu livré, 0 clé changée, toutes inscrites » ; « 237 fichiers, syntaxe correcte » |
| Registre | `node tools/verif-j4.mjs --taches` à 5ce3106 | `"ok": true`, aucune violation ; une attente, L11-1a (la contre-épreuve « non tenu » de 6bb7bda) ; après ma ligne : `"ok": true`, aucune violation ; l'attente de L11-1a demeure, avec les deux contre-épreuves « non tenu » (la mienne et celle de 6bb7bda) |
| CI | `gh api repos/drake-calahan/plasmode/actions/runs?head_sha=5ce3106…` puis `actions/jobs/155932710573/logs` | run 50535915071 (« Vérification », j4, 5ce3106) : `# tests 2577`, `# pass 2571`, `# fail 6`, 0 annulé, sauté ou todo ; `not ok` 526, 527, 646, 648, 649 et 2382, les six de la dette nommée ; la conclusion « failure » vient d'eux seuls |

## 4. Défauts qui restent

**D2, le reste (majeur, au directeur).** La règle 8 du § 8 (« un fichier chaud de l'acte II n'est touché que par une
ligne d'appel, et la contre-épreuve le vérifie sur le diff ») et la liste fermée du § 3.5.1 (« Les retouches des
fichiers chauds de l'acte II sont bornées à des appels d'une ligne. La liste suivante est fermée. ») ne sont pas tenues
pour transport.js (deux lignes et un import au-delà de l'appel de `masquerM`), veines.js (hors de la liste), coeur.js
(trois lignes contre « une ligne ») et corps.js (hors de la liste). Le refus de l'auteur n'est justifié par aucune
décision ; il est bien porté au directeur avec une proposition et une mesure, comme le veut le § 6.2 de la partie 1, ce
qui est la bonne voie, mais tant que le directeur n'a pas tranché, le défaut reste. À noter pour la décision : le
§ 3.5.1 se contredit lui-même pour coeur.js, qui y reçoit à la fois `PLAFONDS[4]` et « `plafondCoeur` dès l'acte 2 »
(deux changements) et « une ligne ».

**m4 (mineur, au directeur).** Refus justifié : `etatJ2.natures` étend un état déclaré que le § 3.6.1 ferme (« Rien
d'autre »). Une décision est nécessaire dans les deux voies.

**m5 (mineur).** Refus justifié en partie seulement. La règle n'est pas à créer : le § 3.8.1 la donne déjà (« Une
cellule hors de V_M ne reçoit ni ne donne de M ; son stock de M ne change que par la consommation et la croissance »),
et l'auteur le cite lui-même (lot-l11-1a.md § 8.2, point 4) ; un cœur hors de V_M qui crédite son trésor du M de sa
cellule va contre cette phrase. Ce qui demande la décision, c'est seulement la ligne de plus dans transport.js (règle
8), c'est-à-dire la même question que D2. La correction (essai d'abord : disque à D = 50, trésor de M à 0 sur 600 tics,
aujourd'hui 0.0301 ; puis `facteurM` sur le prélèvement du cœur pour k = 2) suit donc la décision sur D2 sans décision
de règle à part.

**n1 (remarque, sans gravité).** `relevesActes34` route vers `verifierLieuActes34` tout lieu des actes I et II qui donne
`k` à un gisement, même `k: 0` (la valeur par défaut). Pour un tel lieu, les messages du bloc C2 changent (par exemple
« (nutriments: 2 ou 3 attendu) » au lieu de « (nutriments: 2 attendu) »). Aucun lieu ne le fait : les sept JSON de
`origin/j3` (746716e : carmin, contact, dedale, detour, eveil, lampe, notions) n'ont aucun gisement avec `k` ni
`nature`. Rien à corriger ; à garder en tête si un lieu de `j3` écrit `k: 0`.

## 5. Mesure pour la décision du directeur sur D2

Fusion d'essai de la tête actuelle de `j3` (`origin/j3` = 746716e, plus récente que 729885b, qui en est un ancêtre) dans
la copie à 5ce3106 : `git merge --no-commit --no-ff origin/j3`, puis `git merge --abort`. Deux conflits seulement :
src/logique/organes/sites-organe.js et tests/outils-diagnostic.test.mjs, les mêmes que ceux de l'auteur et de la première
contre-épreuve. Aucun conflit dans transport.js, veines.js, coeur.js, corps.js, charger.js, sol.js ni mineraux.js ; les
changements de `j3` y entrent seuls (`git diff --cached --stat 5ce3106` pendant la fusion : transport.js +5 −5, coeur.js
+1 −1, corps.js +11 −5 ; veines.js, charger.js, sol.js, mineraux.js sans changement venu de `j3`). La raison de la règle
8 (fusionner `j3` sans conflit dans les fichiers chauds) est donc tenue à ce jour.

## 6. Au directeur

1. **D2 (reste)** : je reprends la proposition de la première contre-épreuve et de l'auteur : accepter par une décision
   au cahier les retouches de transport.js, veines.js, coeur.js et corps.js (et les deux lignes de `chargerLieu`), avec
   la mesure du § 5. Cette décision suffit à rendre la tâche tenue pour D2.
2. **m5** : la décision sur D2 devrait dire aussi que la ligne `facteurM` sur le prélèvement du cœur (k = 2) est admise
   dans transport.js : la règle elle-même est déjà au § 3.8.1. La correction se fait ensuite, essai d'abord, et se
   contre-éprouve.
3. **m4** : accepter `etatJ2.natures` dans l'état déclaré du § 3.6.1 (proposition de l'auteur, que je reprends : la
   voie de la fiche change la forme de toutes les fiches de gisement).
4. **Partage du plafond de la calcite** (point 2 de l'auteur) : la règle tenue par l'essai, « par tic et par gisement »,
   est celle de J4-01 (b) ; seul l'ordre de service entre organismes reste à dire (10 M chacun dans la scène symétrique,
   relevé de l'auteur).

## 7. Mémoire de l'utilisateur

Je ne l'ai pas lue ; rien n'en vient dans ce rapport.
