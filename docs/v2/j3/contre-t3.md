# Contre-épreuve de la tâche T3 du J3

Tâche éprouvée : T3, décisions 68 (a), (b), (c), (d), (g), 69 (f) et 70 (e) du § 0.10 du cahier, plus le mineur n1 de
contre-t2-b.md (écart 6 de l'auteur). Commits 9db1e69 à 4f47982, puis c651a97 (rapport lot-t3.md, registre, budget).
Cadre : décision 71 (T3 avant T4) et § 8 du cahier. Agent : l'agent des contre-épreuves, qui n'a écrit aucun commit de T3.

Copies de travail, retirées ou jetées à la fin :
- /tmp/contre-t3, `git worktree add --detach` à c651a97 : copie propre (npm test, verifier, verif-j3, repro-r2) ;
- /tmp/mut-t3, clone jetable à c651a97 : les mutations, une à la fois, remise au propre (`git checkout -- .`, statut vide
  vérifié) après chacune ;
- /tmp/hist-t3, clone jetable : les essais rejoués à chaque commit d'essais, sur le code d'avant.

Toutes les mesures sont prises au conteneur (4 cœurs partagés), sous `nice -n 19`, au plus deux processus lourds à la
fois. Les durées sont **sous charge** et ne font pas verdict.

## 1. npm test, npm run verifier, CI

| Quoi | Valeur | Commande |
|---|---|---|
| Suite complète à c651a97 | 1 573 essais, 1 567 passent, 6 échouent, 0 sauté, 0 todo, 0 annulé ; 1 022 s sous charge | `nice -n 19 node --test --test-concurrency=2 "tests/**/*.test.mjs"` |
| Les six échecs | exactement la dette nommée : coupe de tronc contournée (n° 328), vraie boucle (329), exploration clairsemée (424), famine du tiers lointain sur 5 et sur 20 graines (426, 427), « trésor : … base de non-régression prise à 05807ab » (1484) ; aucun échec R2 d'allocation | idem |
| Les six rejoués seuls | 3 sur 3 échouent (coupe, coupe, trésor) ; 3 sur 3 échouent (émergence) | `nice -n 19 node --test --test-name-pattern=… tests/coupe.test.mjs tests/tresor.test.mjs` ; `… tests/emergence.test.mjs` |
| npm run verifier | code 0 : « 6 actes, un épilogue, 23 lieux, tableau des actes à jour » ; « 189 fichiers, syntaxe correcte » | `nice -n 19 npm run verifier` |
| CI sur c651a97 (relue par gh api) | runs 48868099515 (push sur j3) et 48868106998 (pull_request) : tâche `verifier` en échec à « Run npm test » ; dans chacun des deux journaux (tâches 150276820124 et 150276845373) : `# tests 1573`, `# pass 1567`, `# fail 6`, `# skipped 0`, `# todo 0`, et les six `not ok` sont les six de la dette ci-dessus, aux mêmes numéros | `gh api repos/drake-calahan/plasmode/actions/runs?head_sha=c651a97…` ; `…/actions/jobs/<id>/logs` |

L'auteur annonçait, à 4f47982, 1 573 essais dont 6 échecs de la dette, et verifier au code 0 : **reproduit**, au
conteneur et en CI.

## 2. Essais avant leur code (git log -p, essais rejoués aux commits d'essais)

L'ordre des commits suit la règle : chaque commit d'essais (tests/ seul) précède le commit de code de son point, et
aucun commit de code ne touche un essai. Chaque commit finit par les deux lignes d'attribution demandées.

Rejoués dans /tmp/hist-t3, au commit d'essais (donc sur le code d'avant) :
`nice -n 19 node --test --test-concurrency=1 <fichiers>`.

| Point | Commit d'essais | Résultat sur le code d'avant | Annoncé |
|---|---|---|---|
| 68 (a) | 9db1e69 | 4 échecs sur 37 : l'essai neuf du carnet, trame-format (codes, refondu), trame-j2 (codes neufs, refondu), l'essai neuf de la trame | 4 sur 4 |
| 68 (b) | 017251c | 1 échec sur 19 (l'essai neuf de la phrase) ; sous `--test-name-pattern="J2-50\|68 \(b\)"` : 1 sur 5 | 1 sur 5 |
| 68 (c) | 9eb57d8 | 1 échec sur 8 | 1 sur 1 |
| 68 (d) | b358aa0 | 2 échecs sur 23 (les deux essais refondus et renommés) | 2 sur 8 |
| 68 (g) | 018acea, puis c3e9a5a | 1 échec sur 24 à chacun (l'essai 68 g) | 1 sur 1 |
| 69 (f) | 9109a5b | 1 échec sur 20 (l'essai 69 f) | 1 sur 1 |
| 70 (e) | 03e985e | 13 sur 13 passent : le code était juste, l'essai n'est vu en échec que sous mutation (§ 4) | idem (écart 5) |

**Reproduit.** Les comptes de l'auteur sont ceux de ses sélections (motif ou essais neufs) ; les nombres d'échecs sont
les mêmes.

## 3. Critères portés, rejoués

| Critère | Rejoué | Verdict |
|---|---|---|
| 68 (a) coeurSuccede au code 59 (a1 cœur, a2 cellule), lu par le carnet de l'acte I | `EVENEMENTS.coeurSuccede = 59`, codes 38 à 58 libres ; `coderJ2` range [59, cœur, cellule, org] ; `regle.js` publie `coeurSuccede` avec `{ org, coeur, cellule }` ; le carnet relève les seules successions du joueur (a3 = 1) dans `successions()` sans changer ses lignes. Essais au vert dans la suite ; mutations prises (§ 4) | reproduit |
| 68 (b) phrase et chemin | notions.json porte mot pour mot la phrase de la décision et `revelerParExploratrices` ; « exploratrice » absent ; ancienne phrase et ancien chemin cités dans l'essai. J2-50 est refondu (REGLES_DU_CODE), forme envoyée au directeur | reproduit |
| 68 (c) textes | lampe.debut et lampe.gagne mot pour mot ; voix conseil et aparté ; `conforme` (lexique) et `releverProvisoires` à 0 ; anciens textes cités dans le code et l'essai | reproduit |
| 68 (d) levier (c) retiré, deux essais refondus et renommés, ancien nom cité | `SANS_LEVIER = ['avance5400', 'c']`, branches de (c) ôtées ; les deux essais portent « décision 68 (d) du J3 » et citent leur ancien nom et leur ancienne forme | reproduit |
| 68 (g) table (lieu, gisement, décision), F6 seule, lue par le contrôle | `DEROGATIONS_PLACE` gelée, une entrée ; `donneesEssai` passe par `placeAdmise` ; balayage 114 × 114 : une seule place invalide admise, (46, 64) ; sonde : sur les sept gisements de lampe.json, seule F6 est admise à sa place | reproduit (mineur m1 : une forme de mutation survit) |
| 69 (f) table d'exceptions, 09a7fe2 seul | `EXCEPTIONS_TACHES` gelée, une entrée (commit, règle, raison, décision) ; à c651a97, `node tools/verif-j3.mjs --taches` rend 09a7fe2 dans `excusees` ; à 7ece9fa (avant T3), 09a7fe2 était une violation | reproduit |
| verif-j3 --taches vert (annoncé non atteint) | code 1 ; une violation : « contre-épreuve tardive » de T2 (7ece9fa après 3b74829) ; attentes P0-2 et T3. À 7ece9fa : deux violations (09a7fe2, et la même contre-épreuve tardive, lue alors à 79c7517). La violation restante n'est pas dans la table décidée ; la faire disparaître demande une décision (proposition de l'auteur, § 5 de lot-t3.md) | reproduit tel qu'annoncé (non atteint, au directeur) |
| 70 (e) mt sous la morsure, la fonte et la mort ; mtEcart non vivant pris | essais neufs au vert ; les cinq mutations qui survivaient à contre-c1a.md (§ 4) sont prises (§ 4 ci-dessous) | reproduit |
| 70 (e) transport, perirHorsTissu et types à K = 3 | deux essais à K = 3 au vert ; sonde dans la copie jetable : écart de matière relatif au pire 1,323e-15 sur 600 tics, périssable [0 ; 27,119 ; 0] (l'auteur : 1,3e-15 et [0 ; 27,12 ; 0]) | reproduit |
| 70 (e) état creux et restaurer non neutres | deux essais au vert ; les mutations creux et restaurer sont prises | reproduit |
| 70 (e) commande de repro-r2 corrigée | `nice -n 19 node tools/repro-r2.mjs . aucun 100 1` : `etabli: true`, `debut: 748`, `passes: 1064`, `nonNuls: 0`, 26,8 s sous charge ; l'ancienne forme (`node --allow-natives-syntax tools/repro-r2.mjs aucun 100 1`) : `ENOENT … 'aucun/tests/structures-moteur.test.mjs'` | reproduit |
| Rapport, registre, budget | lot-t3.md, ligne T3 de taches.md, ligne T3 de budget.md (aucun run) présents à c651a97 ; poussés (j3 distant = c651a97, `git ls-remote`) | reproduit |
| npm test, verifier, push | § 1 | reproduit |

## 4. Mutations

Dans /tmp/mut-t3, une à la fois ; commande `nice -n 19 node --test --test-concurrency=1 <fichiers>` ; script
d'application qui vérifie que le motif n'apparaît qu'une fois et que la copie est propre après chaque remise.

| Mutation | Fichier | Résultat |
|---|---|---|
| 70 (e), nommée : mtEcart déclaré non vivant (pas remis à 0 à la mort) | corps.js | prise : tissu-types, « à la mort d'un organe » (1 sur 13) |
| 70 (e), nommée : la morsure multiplie l'écart par (1 + r) | contact.js | prise : « la morsure d'un organe » (1) |
| 70 (e), nommée : la fonte de Rendre ajoute à l'écart | rendre.js | prise : « la fonte de Rendre d'un organe » (1) |
| 70 (e), nommée : l'état creux n'écrit jamais les champs j3 (`c.j3` au lieu de `c.j3 && version < 4`) | src/jeu/creux.js | prise : « l'état creux de version 4 » (1) |
| 70 (e), nommée : restaurer ignore les champs j3 | monde.js | prise : « instantane puis restaurer » et « l'état creux » (2) |
| 68 (a) : le cas `coeurSuccede` ôté du codage | trame.js | prise : trame, « décision 68 (a) » (1 sur 6) |
| 68 (a) : code 58 au lieu de 59 | trame-format.js | prise : 4 essais (carnet, trame-format, trame-j2, trame) |
| 68 (a) : le carnet lit la succession de tout organisme (a3 non lu) | carnet.js | prise : carnet-acte1, « décision 68 (a) » (1) |
| 68 (b) : l'ancienne phrase ; l'ancien chemin `vigilanceDepart` | notions.json | prises : donnees-lieux, « décision 68 (b) » (1 chacune) |
| 68 (c) : l'ancien lampe.gagne ; l'ancien lampe.debut | textes/acte1.js | prises : textes-j2, « décision 68 (c) » (1 chacune) |
| 68 (d), nommée : 'c' ôté de SANS_LEVIER | verif-lampe.mjs | prise : les deux essais refondus (2 sur 24) |
| 68 (g), nommée : table des dérogations vidée | verif-lampe.mjs | prise : 7 sur 35 (verif-lampe et lampe-s8s) |
| 68 (g), nommée : dérogation lue sans la place | verif-lampe.mjs | prise : « places de F6, décision 68 (g) » (1) |
| 68 (g), nommée : dérogation lue sans le gisement, la place étant celle du gisement que l'appel nomme (`d.gisement !== gisement` ôté) | verif-lampe.mjs | **survit** : verif-lampe 24 sur 24 (mineur m1) |
| 68 (g), nommée : dérogation lue sans le gisement, la place étant celle de F6 pour tout gisement | verif-lampe.mjs | prise : « places de F6, décision 68 (g) » (1) |
| 68 (g), à moi : dérogation lue sans le lieu | verif-lampe.mjs | prise : idem (1) |
| 69 (f), nommées : table lue sans la règle ; table ignorée ; préfixe de commit trop court (6 caractères) | verif-j3.mjs | prises : « décision 69 (f) » (1 chacune) |
| n1, nommée : `vues.size === 10` ôté | verif-j3.mjs | prise : « recompté sur les lignes de ses relevés » (1) |
| **À moi, signe** : le chantier de P croît au lieu de périr (`chan[i] = c + q`) | perir.js | prise : tissu-types, « à K = 3, perirHorsTissu » (1) |
| **À moi, ordre** : `ok` de verifierTaches jugé avant le tri des excusées (sur `violations`, non sur `relevees`) | verif-j3.mjs | prise : « décision 69 (f) » (1) |
| **À moi, oubli d'état** : typeTissu déclaré non vivant (le type d'un organe mort n'est pas remis à l'ordinaire) | corps.js | prise : « à la mort d'un organe » (1) |

Sonde de la mutation qui survit (un script hors dépôt qui appelle `placeValide` et `placeAdmise` pour chaque gisement de lampe.json, dans la copie jetable) : sur le code de T3,
`placeAdmise([x, y], { gisement: n })` n'est vrai que pour F6 en (46, 64) parmi les sept gisements de La lampe ; sous la
mutation, il est vrai pour les sept (F0 à F5, chacun à sa place, aucune ne tenant `placeValide`). L'essai 68 (g) ne
l'appelle avec un autre gisement qu'en (46, 64), place que F1 n'occupe pas : il ne voit rien. L'effet est nul pour le
jeu et pour l'outil : `donneesEssai`, seul appelant, nomme toujours F6.

## 5. Lecture du diff (7ece9fa..c651a97, 22 fichiers)

- **Essais affaiblis ?** Non. Trois essais sont refondus, chacun cite son ancienne forme : trame-format (codes), trame-j2
  (37 → 38 codes), et J2-50 (un chemin de règle peut nommer une règle du code, sous deux conditions : la fonction existe,
  le lieu porte sa donnée ; forme envoyée au directeur). Les deux essais des leviers sont refondus et renommés par la
  décision 68 (d), l'ancien nom cité. Ce qu'ils ôtent est ce que la décision retire (le levier de (c)) ; le meilleur pas,
  la place suivante et l'échec des 16 places restent essayés sur (b). Le second commit de 68 (g) (c3e9a5a) compte avant de
  comparer : même exigence, ancienne forme citée.
- **Données d'un lieu changées sans décision ?** Non : aucun JSON de lieu ne change (seul notions.json, par la décision
  68 b). `lieuAChange` n'est pas concerné.
- **Règle neuve sans décision ?** Non. Deux lectures de l'auteur sont dites dans son rapport : a3 = organisme (68 a), et
  le champ `regle` de la table d'exceptions (69 f), qui la restreint. Une troisième est décrite au § 1 de lot-t3.md sans
  être rangée parmi les écarts : sous 68 (d), une ligne (c) qui manque avec (a) ou J2-38 envoie au directeur (SANS_LEVIER),
  au lieu d'être ignorée ; avant, (a) avec (c) ouvrait le levier 1. Depuis la décision 63, `verdictLampe` ne met plus (c)
  dans `tient` : le cas ne naît que d'un verdict de la forme du J2. C'est la lecture prudente (rien ne s'invente, tout va
  au directeur) ; je la signale au directeur (§ 7) sans en faire un défaut.
- **Relevé inventé ou recopié ?** Non : chaque nombre du rapport que j'ai rejoué est retrouvé (§ 1 à § 4) ; la sonde
  K = 3 rend 1,323e-15 et [0 ; 27,119 ; 0].
- **Lecture de l'état logique par l'écran ?** Non : le carnet lit la trame (`V[b + EV_A3]`, champ 17), pas le monde.
  L'allocation de `successions.push` n'a lieu que sur un événement.
- **Registre.** T3 reporte les hashs de deux contre-épreuves d'autres tâches (c1a : 79c7517 ; seconde de T2 : 7ece9fa),
  comme T1 l'avait fait pour K1 ; le texte d'avant est gardé, le report est dit. Sans ce report, verif-j3 lisait d0fc0cf
  et 79c7517, des commits qui ne sont pas ces contre-épreuves.
- **lot-c1.md** est modifié par la décision 70 (e) (commande seule, valeurs de C1 gardées, ancienne forme citée).
- Aucun nom de personne ni d'appareil dans le diff.

## 6. Défauts

Aucun bloquant, aucun majeur.

- **m1 (mineur), tests/verif-lampe.test.mjs, essai « places de F6, décision 68 (g) ».** Le commentaire nomme la mutation
  « une dérogation lue sans le gisement » comme prise ; une forme plausible survit (§ 4) : `placeAdmise` qui ne compare
  pas `d.gisement` au gisement demandé admet chacun des sept gisements de La lampe à sa propre place. Attendu : une
  assertion de plus, par exemple `placeAdmise([40, 40], { gisement: 1 })` faux (F1 de lampe.json), ou le balayage de
  la boîte répété pour un autre gisement. Effet nul sur le jeu et sur `donneesEssai`, qui nomme toujours F6.

## 7. Au directeur (de cette contre-épreuve)

1. verif-j3 --taches reste rouge de la seule contre-épreuve tardive de T2, comme T3 l'annonce : la proposition de T3
   (seconde entrée de la table, décision 70 f, et la violation « contre-épreuve tardive » qui porte le commit de la
   contre-épreuve) attend une décision. Les autres points de T3 au directeur (ligne du carnet pour `coeurSuccede`, forme
   de J2-50, n1) sont inchangés.
2. 68 (d) : confirmer qu'une ligne (c) qui manque avec une autre ligne envoie au directeur (lecture de T3), plutôt que
   d'être ignorée pour laisser jouer le levier de l'autre ligne.
3. Ma ligne du registre ne porte pas encore le hash de son commit (« v2 : contre-épreuve, t3 ») : un hash écrit avant le
   commit serait lu comme celui de la contre-épreuve. La tâche suivante le reporte, comme T3 l'a fait pour c1a et T2.
   Jusque-là, verif-j3 --taches range T3 en attente (« contre-épreuve sans commit dans l'historique »).

## 8. Verdict

**Tenu.** Chaque critère porté est reproduit ; le seul critère que l'auteur annonçait non atteint (verif-j3 --taches
vert) l'est pour la raison qu'il donne et attend une décision. Aucun défaut bloquant ni majeur ; un mineur (m1), pour
T4 ou la tâche que le directeur désigne.

Coût : environ 1,1 heure-cœur au conteneur, sous charge (suite complète 1 022 s × 2 processus ; mutations, essais aux
commits d'essais et rejeux ≈ 10 minutes sur un processus ; repro-r2 27 s), aucun run de CI lancé.
