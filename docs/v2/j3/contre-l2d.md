# Contre-épreuve du lot L2D du J3 (Le dédale, la refonte)

**Tâche éprouvée.** Lot L2D (cahier du J3, § 0.21, décisions 112 et 113, rang 15 bis) : refonte du Dédale (112 a et b :
b1, b2, G3 et trois relais dans `dedale.json`), option `dehors` du Scripté (Choix), seuil d'adoption 112 (e) dans
`tools/verif-dedale.mjs` (`seuilL2d`), mineurs m1 à m3 de contre-l2r (113). Rapport de l'auteur : `docs/v2/j3/lot-l2d.md`.
Commits, dans l'ordre (`git log --oneline 0731880..a76ab6c`) : 5b6e6d2 (essais), fbc0d2d (code et données), e080deb
(essai), 0dd4144 (code), 019b3fd (rapport, relevés, registres), a76ab6c (rapport complété). Les six titres commencent par
« v2 : » ; les deux dernières lignes de chaque message ont la même empreinte md5 (cf2c2497) que les deux lignes
demandées, 6 sur 6. Auteur des six : l'adresse générique du dépôt ; `git diff 0731880 a76ab6c` ne contient aucun autre
identifiant de modèle.

**Agent.** L'agent des contre-épreuves. Il n'a écrit aucun commit de L2D.

**Copies de travail** (`git worktree add --detach`, retirées à la fin) :
- /tmp/contre-l2d, à a76ab6c : la copie propre (npm test, verifier, relevés rejoués, registres) ;
- /tmp/contre-l2d-essais : 5b6e6d2, puis e080deb et 0dd4144 (ordre essai/code), puis a76ab6c (copie jetable des
  mutations de l'auteur et des miennes ; `git status` vide après chaque passe, `PRIX_PAS_COEUR = 2`).

Mes scripts et sorties restent au bloc-notes de la session (`mutations-contre.mjs` : mes mutations, une à la fois,
fichier rendu ; les relevés rejoués et leurs comparaisons). Toute durée est prise au conteneur, **sous charge** (4 cœurs
partagés, `nice -n 19`, au plus deux processus lourds à la fois : la suite complète plus un relevé, une arène, une passe
de mutations ou une sonde). Aucun verdict de temps.

## 1. Ordre essai puis code

| Commit | Fichiers (`git show --stat`) | Résultat (rejoué) |
|---|---|---|
| 5b6e6d2 (essais seuls) | `tests/` seulement (4 fichiers) | `node --test --test-name-pattern='J3-60 \((5\|6)\)' tests/lieux-acte2.test.mjs` : 2 sur 2 en échec ; `tests/politique-dedale.test.mjs` : 19 essais, 1 échec, (14) dehors ; `tests/verif-dedale.test.mjs` : 16 essais, 8 échecs, (1), (1) borne, (1) bis, (3), (4) ter, (5), (6), (8) ; `tests/outils-diagnostic.test.mjs`, motif `dedale-l2\.mjs\|mutations-l2` : 5 essais, 4 échecs (fumée L2R de la sonde, mutations-l2r, fumée L2D, mutations-l2d) |
| fbc0d2d (code) | `src/`, `tools/`, `recalages.md` ; aucun fichier de `tests/` | (passe dans la suite complète à a76ab6c, § 2) |
| e080deb (essai seul) | `tests/outils-diagnostic.test.mjs` | fumée L2D de la sonde : 0 sur 1, `name: 'TypeError'` (`sauts` absent) |
| 0dd4144 (code) | `tools/sondes/dedale-l2.mjs` | la même fumée : 1 sur 1 |

Ce sont exactement les comptes du rapport (§ 1.7). L'ordre est tenu.

Essais refondus (lu ligne à ligne) : chacun cite sa forme d'avant en commentaire, et aucun n'est affaibli.
- J3-60 (5) : la borne passe de 150–158 à 148–154 (112 a, « L0 adopté ± 3 ») mais `assert.equal(l0, 151)` reste ; les
  repères suivent les données neuves, et un contrôle de détour s'ajoute (G3 et relais 7, 9 sur le chemin, relais 8 à
  2 pas, b1 et b2 à 14 et 9 pas : de vrais culs-de-sac).
- J3-60 (6) : les trois relais de 598 S s'ajoutent aux quantités du § 3.5, qui restent.
- verif-dedale (1), (1) borne, (1) bis, (3), (5), (6) : relais au lieu (598), levier 1 à y 68 puis 66, levier 5 à 897,
  variantes avec `garde` et `dehors` ; les refus d'avant restent, 0 S de relais est désormais refusé.
- fumée L2R de la sonde (m3) : la copie revient au prix 2, `prixJeu` lit 1,5 puis 1 et `prixAvant` reste 2.

## 2. Suite, vérificateur, registres

- `nice -n 19 npm test` sur a76ab6c : `# tests 2109`, `# pass 2103`, `# fail 6`, `# duration_ms 1041611` (17 min 22 s
  réel, sous charge, avec un second processus lourd par moments). Les six échecs sont ceux de la dette, et eux seuls :
  427 et 428 (coupe de tronc contournée, vraie boucle), 541 (exploration clairsemée), 543 et 544 (famine, tiers
  lointain), 1984 (« trésor : à deux nutriments … base de non-régression prise à 05807ab »). Aucun échec d'allocation R2.
- `nice -n 19 npm run verifier` : code 0 (« recalages : 0 lieu livré, 0 clé changée, toutes inscrites » ;
  « vérification : 222 fichiers, syntaxe correcte »).
- `node --test tests/criteres-j3.test.mjs` : 8 sur 8. `node tools/verif-j3.mjs --taches` avant cette inscription :
  `"ok": true`, aucune violation, attente « L2D : aucune contre-épreuve inscrite ».
- `git ls-remote origin j3` : a76ab6c avant ce commit. Aucun run de CI à relire (L2D n'en a lancé aucun ; budget.md le
  dit, 0 heure-cœur).
- Registres : `criteres.json` et `criteres.md` portent J3-68 « passe » ; `recalages.md` inscrit les 9 clés changées de
  `dedale.json` (gisements 1 à 3 x/y, gisements 7 à 9) avec leur décision (112) ; ligne L2D de `taches.md` présente.

## 3. Critères portés

| Point | Verdict | Constat |
|---|---|---|
| J3-68 : victoire avant 7 200 sur les graines 1 à 10 | tenu | `nice -n 19 node tools/verif-dedale.mjs --variante complet,sansDeplacer,autoCoupe --graines 1-10 --essai contre --sortie …` (1 min 57 s réel, sous charge) : les 30 lignes **identiques** au relevé versé `verif-dedale-l2d.jsonl`, champs `secondes` et `essai` ôtés (0 différence sur 30). Complet : 10 victoires, tics 5 760 à 7 100. `--verdict` (mon relevé et mon arène) : `"passe":true`, `"tient":{"j368":true}`, code 0 ; `absents` : J3-74, J3-73 a, b, c, J3-70 (tâche 3) |
| 112 (e), 10 victoires sur 10 | tenu | `seuil112.conditions.victoires` : 10 |
| 112 (e), tic médian de 0,75 à 0,96 de la fin | tenu | recompté sur mon relevé : médiane (6 150 + 6 230) / 2 = 6 190, soit 0,8597 de 7 200 |
| 112 (e), r moyen ≥ 0,4 | tenu | 0,6795 ; sur les 7 parties exactes (`coeursMax` 1 : graines 1, 3, 4, 7, 8, 9, 10), 0,6736 (E5 de l'auteur reproduit) |
| 112 (e), 0 sortie sous `sansDeplacer` et `autoCoupe` | tenu | 0 et 0 (toutes `finDatee` au tic 7 199, et toutes `plusDeCoeur` aux tics 4 125 à 5 548) |
| 112 (e), 0 sortie du novice privé de `deplacerCoeur` | tenu | `nice -n 19 node tools/arene.mjs --lieu dedale --automate novice --fermer deplacerCoeur --critere 73c --graines 1-10 --sortie …` (1 min 23 s) : privé 0 sur 10, muni 0 sur 10 ; les 21 lignes identiques au relevé versé hors du champ `temps` |
| 112 (e), un cul-de-sac tenu dans ≥ 5 parties | tenu | 8 (b2, tics 4 680 à 6 180, médiane 4 920 ; tenu à la fin dans 4) ; b1 dans aucune |
| 112 (d), préférence | tenu | Sonde rejouée (a) : `nice -n 19 node tools/sondes/dedale-l2.mjs --donnees adopte --scripte 'aucun;garde;dehors;garde,dehors' --graines 1-10` (2 min 40 s) : 44 lignes **identiques** au relevé versé (40 parties, 4 résumés). aucun 8/10, r 0,2285 ; garde 6/10 (graines 3, 5, 7, 8 perdues, avance 151, rayon du cœur 39,8 à 40) ; dehors 10/10, r 0,2097 ; garde,dehors 10/10, r 0,6795, f 0,8597. Sauts c/f/m/r recomptés : 445/92/10/7, 1542/117/2/6, 431/80/10/7, 1476/84/0/6, comme au § 3 du rapport. **Ma mesure en plus** (variante plus proche de la conception : G3 laissé hors du disque en (110, 72), b1, b2 et relais adoptés), `--donnees 'base:r40-75-110@598:b1@84,58:b2@31,66' --scripte garde,dehors --variante complet,sansDeplacer,autoCoupe` (1 min 51 s) : complet 10/10, f 0,9076, r 0,637, mais **sansDeplacer sort 3 fois sur 10** : elle manque (e). G3 dans le disque est donc nécessaire, comme l'auteur le dit avec d'autres b1 et b2 |
| 112 (a) et (b), données, aucune règle | tenu | `git diff 0731880 a76ab6c -- src/logique/` : seul `dedale.json` change, et seulement `gisements` (b1, b2, G3 déplacés, gisements 7 à 9 de parCellule 46 = 598 S / 13) ; prix, plafond, fin, anneaux et brèches inchangés. `--longueurs` : 70 → 151, 68 → 150, 66 → 148 |
| 112 (f), errata du § 3.5 dans le rapport | tenu | lot-l2d.md § 7.1 à 7.5. Chiffres vérifiés sur mes relevés : `tic100` médian 3 165 ; G3 tenu médiane 4 055 (3 850 à 4 470) ; b2 médiane 4 920 ; premier `deplacerCoeur` au tic 1 800 dans les 10 parties ; 145 à 149 pas ; traversée médiane 437,5 s ; extrait médian 2 166,9 S, entretien 1 124,9 S, trésor max 8,3 S (sonde, garde,dehors) |
| 113 m1 (mutations-l2r rend coeur.js) | tenu | `nice -n 19 node tools/sondes/mutations-l2r.mjs /tmp/contre-l2d-essais --json --seules=F7,F8,D5,V1,V2,V3` : 6 sur 6 prises, `rendus` porte `src/logique/coeur.js` ; ensuite `git status` vide et `PRIX_PAS_COEUR = 2` |
| 113 m2 (essai de valeur pour b1 et b2 tenus, B1c) | tenu | verif-dedale (8) et fumée L2D de la sonde ; Y2 et Z1 prises (§ 4) ; ma C2 (b1 et b2 permutés) prise |
| 113 m3 (la sonde rend le prix de la copie) | tenu | fumée L2R de la sonde ; Z2 prise |
| Suite complète, verifier | tenu | § 2 |

## 4. Mutations (copie jetable /tmp/contre-l2d-essais, à a76ab6c, une à la fois)

De l'auteur : `nice -n 19 node tools/sondes/mutations-l2d.mjs /tmp/contre-l2d-essais --json` (1 min 23 s) : **14 sur 14
prises**, code 0. X1 à X4 par politique-dedale (14) ; Y1 et Y5 par verif-dedale (4) ter ; Y2 et Y6 par (8) ; Y3 par (3) ;
Y4 par 3 essais ((1), (5), (6)) ; Z1 et Z3 par la fumée L2D ; Z2 par la fumée L2R ; W1 par J3-60 (5). Les mutations que
le cahier nomme (113 m2 : B1c) sont Y2 et Z1, prises.

Les miennes (`mutations-contre.mjs`) :

| Id | Genre | Mutation | Résultat |
|---|---|---|---|
| C1 | signe | `pointDehors` cherché vers le centre (`ex - k·ux`, `ey - k·uy`) | prise, politique-dedale (14) |
| C2 | ordre | `CULS_DE_SAC` permuté (b1 lu sur le gisement 2, b2 sur le 1) | prise, verif-dedale (8) |
| C4 | oubli d'état | `pointDehors: -1` ôté de la mémoire neuve | prise, politique-dedale (14) |
| C5 | données | relais 9 à 299 S (parCellule 23) dans `dedale.json` | prise, J3-60 (6) |
| C7 | signe | r du seuil lu « ≤ 0,4 » | prise, verif-dedale (4) ter |
| C3 | oubli d'état | `b1Fin`/`b2Fin` jamais remis à faux (`if (t) culsDeSac[k + 'Fin'] = t`) | **survit** (16 sur 16 passent) : défaut m-a |
| C6 | oubli | `seuilL2d` : sortie sans `deplacerCoeur` comptée sans `gagne(l)` | survit ; mutation équivalente (une victoire du Dédale est une sortie du cœur de départ, et `coeurDepart.sortie` la porte toujours) : pas un défaut |

Les trois demandées (signe C1, ordre C2, oubli d'état C4) sont prises ; 5 sur 7 en tout.

## 5. Lecture du diff

- **Données d'un lieu** : changées par la décision 112 (a, b), inscrites au registre « Recalages » (9 lignes). Les relais
  quittent les places de 108 (b) (« ± 3 cellules ») : le relais 9 passe de (92, 61), pas 140, à (71, 32), pas 109. Je le lis
  couvert par 112 (b) (« Les relais sur le chemin… et la place de G3 » s'ouvrent), et la forme d'avant est citée au code
  et au registre.
- **Règle neuve** : aucune règle de jeu. Deux Choix d'outil ou d'automate, annoncés par l'auteur : l'option `dehors`
  (E1, D1), dont dépend le 10 sur 10, et le second pas du levier 1 (E4, D8 ; défaut m-b ci-dessous).
- **Lecture de l'état logique par l'écran** : `politique-dedale.js` ne lit que la vue (`vue`, `murA(vue, …)`,
  `memoire.longueur`) ; les essais de frontière passent dans la suite. `verif-dedale.mjs` et la sonde lisent le monde :
  ce sont des outils.
- **Relevés** : le relevé de l'outil, l'arène et la partie (a) de la sonde sont rejoués à l'identique (§ 3) ; aucun n'est
  inventé ni recopié.
- Le rapport (§ 1.6) nomme l'appel de la fumée L2D « `adopte;D1;base:b2@62,67` » ; l'essai joue
  `adopte;base:r40-75-110@598:g3@130:b1@84,58:b2@31,66;base:b2@62,67` (défaut m-c, de forme).

## 6. Défauts

- **m-a (mineur)** : `b1Fin` et `b2Fin` (« tenu à la fin ») ne sont gardés par aucun essai : C3 survit. Le relevé
  s'en sert (rapport : « tenu à la fin dans 4 »), et la sonde a la même forme (`tenusFin`). Le seuil 112 (e) ne les lit
  pas. Attendu : un essai où b2 est tenu puis perdu avant la dernière fin de pouls (par exemple une coupe sous la goutte
  au tic 70), qui attend `b2Fin: false`.
- **m-b (mineur)** : `BRECHES_LEVIER_1` va à y 66 (E4) alors que 109 D7 dit « pas de second pas du levier 1 ». 112 (a) a
  rouvert la borne, mais pas D7 en toutes lettres. L'auteur le porte au directeur (D8), et l'adoption n'en dépend pas
  (brèche à 70). Attendu : la décision du directeur ; si D7 tient, revenir à `[68]` en citant la forme refondue.
- **m-c (mineur)** : le libellé de la fumée au § 1.6 du rapport (§ 5 ici).

Aucun défaut bloquant ni majeur.

## 7. Au directeur (en plus des D1 à D9 de lot-l2d.md, que je confirme par les mesures)

- D2 mesuré de plus : sur les données adoptées, sans `deplacerCoeur`, le cœur ne sort pas, même sans `garde` :
  `--scripte 'aucun;dehors' --variante sansDeplacer,autoCoupe` (2 min 31 s) : 0 sortie sur 40, rayon du cœur au plus
  31,4 (sansDeplacer, 507 à 522 pas de faim, 9 à 10 sauts de morceau) et 5,55 (autoCoupe). Les sauts de morceau
  n'aident donc qu'un cœur déjà mis en marche par la commande.
- D3 : b1 n'est tenu dans aucune partie (0 sur 10 au relevé de l'outil, 0 sur 40 dans ma sonde (a)). La question du
  lieu ne repose que sur b2, atteint tard (médiane 8:12), quand le cœur marche déjà.
- D5 : `--prochain` propose le levier 1 (« sortie après 11:00 », graine 9 au tic 7 100) alors que le seuil tient (rejoué).

## 8. Verdict

**Tenu.** Chaque critère porté est reproduit : relevés rejoués à l'identique, seuil 112 (e) et J3-68 tenus, ordre
essai/code tenu, 14 sur 14 mutations de l'auteur et 6 sur 6 de L2R prises, mes trois mutations demandées prises, suite
complète avec les seuls six échecs de la dette, vérificateur au code 0. Restent trois mineurs (m-a à m-c) et les points
au directeur.
