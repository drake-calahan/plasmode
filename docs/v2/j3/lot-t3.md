# Lot T3 — décisions 68, 69 (f) et 70 (e) du J3

Tâche T3 du registre (docs/v2/j3/taches.md), dans l'ordre de la décision 71 du § 0.10 : seconde contre-épreuve de T2 →
**T3 (décisions 68, 69, 70 e)** → T4. Agent : l'agent de la tâche T3. Branche `j3`, de 9db1e69 à 4f47982, puis le commit
de ce rapport. Chaque point : l'essai d'abord, vu en échec et commis seul, puis le code dans un autre commit. Les points
dont le code était déjà juste (70 e) sont vus en échec sous mutation.

## 1. Fait

| Point | Essais (vus en échec) | Code | Après |
|---|---|---|---|
| 68 (a) `coeurSuccede` au code 59 (a1 = cœur, a2 = cellule), lu par le carnet de l'acte I | 9db1e69 : tests/trame-format, trame-j2, trame, carnet-acte1 ; 4 sur 4 en échec sur 7ece9fa | cc533e9 : trame-format.js (EVENEMENTS), trame.js (coderJ2), carnet.js (`successions()` du carnet de l'acte I), docs/v2/trame.md | 87 sur 87 sur les fichiers touchés |
| 68 (b) phrase de nécessité de la Curiosité à La lampe, chemin `revelerParExploratrices` | 017251c : tests/donnees-lieux (J2-50 refondu, essai neuf de la phrase) ; 1 sur 5 en échec sur cc533e9 | bea01e4 : notions.json, charger.js (doc) | donnees-lieux 19 sur 19 |
| 68 (c) lampe.debut et lampe.gagne au texte de la décision, relevé et lexique d'abord | 9eb57d8 : tests/textes-j2 ; 1 sur 1 en échec sur bea01e4 | b6afc3d : textes/acte1.js (ancien texte cité) | textes-j2, carnet-acte1, ecran-j2 : 31 sur 31 |
| 68 (d) levier (c) de prochainEssai retiré ; deux essais refondus et renommés par la décision, l'ancien nom cité | b358aa0 : tests/verif-lampe ; 2 sur 8 en échec sur b6afc3d ; aa0e7f7 : commentaires de mutation corrigés | 1838383 : tools/verif-lampe.mjs (`SANS_LEVIER = ['avance5400', 'c']`) | verif-lampe et lampe-s8s : 34 sur 34 |
| 68 (g) table des dérogations de `placeValide` (lieu, gisement, décision), F6 de La lampe seule | 018acea : tests/verif-lampe ; 1 sur 1 en échec sur aa0e7f7 ; c3e9a5a : même exigence, message d'échec borné (§ 3, écart 3) | 0570da9 : `DEROGATIONS_PLACE`, `placeAdmise`, `donneesEssai` qui la lit | verif-lampe et lampe-s8s : 35 sur 35 |
| 69 (f) table d'exceptions de verif-j3 --taches, 09a7fe2 seul | 9109a5b : tests/verif-j3 ; 1 sur 1 en échec sur 0570da9 | fb3da0f : `EXCEPTIONS_TACHES`, option `exceptions` de `verifierTaches`, violations excusées rendues dans `excusees` | verif-j3 : 20 sur 20 |
| 70 (e) mt sous la morsure, la fonte de Rendre et la mort (mtEcart remis à 0) ; transport, perirHorsTissu et types à K = 3 ; état creux et restaurer avec des champs j3 non neutres | 03e985e : tests/tissu-types, sept essais neufs ; le code était juste (13 sur 13), vus en échec sous les sept mutations du § 4 | — (aucun défaut de code) | tissu-types 13 sur 13 |
| 70 (e) commande de repro-r2 du rapport de C1 | — | e1455bb : docs/v2/j3/lot-c1.md (trois lignes, l'ancienne forme citée) | la commande corrigée, rejouée : § 4 |
| n1 de contre-t2-b.md (écart 6) | 4f47982 : tests/verif-j3, une assertion de plus ; passe sur le code | — | la mutation qui survivait est prise |

Détail :

- **68 (a).** `EVENEMENTS.coeurSuccede = 59` ; les codes 38 à 58 restent ceux du § 3.2 (aucun n'est écrit). `coderJ2`
  range `[59, cœur, cellule, organisme]` ; a3 est l'organisme, comme pour `coeurProvisoire` (la décision ne fixe que a1 et
  a2). Le carnet de l'acte I lit les lignes 59 du joueur (a3 = 1) et les rend par `successions()` :
  `[{ coeur, cellule, temps }]`. Il n'écrit aucune ligne neuve, faute de texte décidé (§ 5, point 2). Les essais des
  codes (trame-format) et du nombre de codes (trame-j2, 37 → 38) sont refondus, avec leur ancienne forme citée.
- **68 (b).** notions.json, Curiosité à La lampe : la phrase exacte de la décision et `"regles": "revelerParExploratrices"`.
  L'essai J2-50 ne voyait comme chemin de règle qu'une clé de règle du lieu. Il admet désormais une règle du code
  (`REGLES_DU_CODE` : la fonction `SOL.revelerParExploratrices` existe, et le lieu porte la donnée sur laquelle elle agit,
  un gisement `sansTache`). L'ancienne lecture est citée. L'essai neuf vérifie aussi que le mot « exploratrice » reste
  absent et que `RAYON_EXPLORATRICE` vaut 16.
- **68 (c).** Les deux textes sont exacts. Les voix (conseil, aparté), `conforme()` et `releverProvisoires` (0) sont
  essayés, et le lexique (`relever`) ne relève rien.
- **68 (d).** (c) rejoint les lignes sans levier (directeur). Les branches du levier 3 qui servaient (c) sont ôtées. Le
  meilleur pas et la place suivante se rejouent sur (b) seul. Les deux essais refondus :
  - « leviers : (c) → places de la région ouest… » devient « leviers, décision 68 (d) du J3 : (c) n'ouvre plus aucun
    levier (directeur) ; … » ;
  - « leviers : (b) qui manque, seule ou avec J2-38 ou (c)… » devient « leviers, décision 68 (d) du J3 : (b) qui manque,
    seule ou avec J2-38, … ; (c) avec elle → directeur ».

  Dans les deux, l'ancien nom et l'ancienne forme sont cités en commentaire.
- **68 (g).** `DEROGATIONS_PLACE = [{ lieu: 'lampe', gisement: 6, decision: '63 (a)' }]`, gelée. `placeAdmise(place,
  { lieu, gisement, derogations })` admet une place qui tient `placeValide`. Elle admet aussi la place que les données du
  lieu (lampe.json) donnent au gisement nommé par une dérogation. `donneesEssai` passe par elle : avant, la place de
  départ passait sans contrôle. Le balayage de la boîte (0 à 113 × 0 à 113) ne trouve qu'une place invalide admise,
  (46, 64). Restent refusées :
  - (45, 64), (47, 64), (46, 63), (22, 88) et (45, 43) ;
  - la même place sous un autre gisement ou un autre lieu.
- **69 (f).** `EXCEPTIONS_TACHES = [{ commit: '09a7fe2', regle: 'essais avant le code', raison, decision: '69 (f)' }]`.
  Une exception n'excuse que ce commit sous cette règle. L'essai montre que restent relevés :
  - le même manquement sous un autre commit ;
  - 09a7fe2 sous une autre règle (commit hors tâche) ;
  - une contre-épreuve tardive et une fusion dans le même historique.

  Sur le dépôt, 09a7fe2 passe dans `excusees`.
- **70 (e).** Sept essais neufs dans tests/tissu-types.test.mjs :
  - morsure d'un organe (`etapeContacts`, deux corps face à face) : chaque mt[k] et l'écart perdent Δm/m ; matière exacte
    à 1e-12 ;
  - fonte de Rendre d'un organe : Δm/m de chaque mt ; recyclé + pertes = Δmt ; matière exacte au brûlé de l'organisme près
    (versé au monde par `transporter`) ;
  - mort au sol ou par sortie : mtEcart à 0, type ordinaire ; une cellule née sur l'indice porte mt = [0,75 ; 0] ;
  - K = 3, `perirHorsTissu` seul : le chantier et le trésor de P périssent, ceux de S et de M non, le tissu jamais ;
    périssable = brûlé ; matière exacte au brûlé près ;
  - K = 3, 600 tics de `transporter` et `ajusterTissu` sur un disque de 13 cellules (ordinaire, organe, blindé) : matière
    des trois nutriments à 1e-12 ; mt = comp(type) × m, et la table du cahier lue en dur (organe 0,5 × m de P, blindé
    0,25 × m de M) ; P périt, S et M non ;
  - `instantane` puis `restaurer` (K = 3, types et écarts non neutres après 20 tics) : typeTissu et mtEcart égaux ;
  - `copierEtat` puis `restaurerPartie` (Éveil, graine 2, tic 300, trois cellules du joueur aux types 1, 3, 6 et aux
    écarts 0,125, 0,25, 0,375 posés à la main) : version 4 à l'en-tête, champs égaux, même empreinte.

  Aucun type ne se pose encore dans un lieu de l'acte I : d'où les valeurs posées à la main. Le reste de l'état creux
  revient à J3-18.
- **Registre.** Deux hashs sont reportés (comme T1 l'a fait pour K1) :
  - la contre-épreuve c1a : 79c7517 (verif-j3 lisait d0fc0cf, le premier hash de la case) ;
  - la seconde contre-épreuve de T2 : 7ece9fa (il lisait 79c7517).

  Ligne de T3 ajoutée. Ligne T3 du budget ajoutée.

## 2. Non fait

- **verif-j3 --taches n'est pas vert.** La décision 69 (f) veut qu'il « redevienne vert ». Avec la seule entrée 09a7fe2,
  il relève encore une violation : la contre-épreuve tardive de T2 (7ece9fa après 3b74829, le premier commit de C1). La
  décision 70 (f) la reconnaît comme une faute d'ordonnancement, mais aucune décision ne l'inscrit à la table : § 5,
  point 1. Les attentes sont P0-2 et T3 (sa contre-épreuve).
- **Aucune ligne de carnet pour `coeurSuccede`.** Le texte n'est pas décidé, et la règle des ancrages (toute ancre a sa
  ligne) interdit une ancre sans ligne : § 5, point 2.
- Les autres points de la décision 68 ne demandaient pas de code à T3 :
  - (e) J3-110 n'est pas étendu ;
  - (f) adopté jusqu'au lot R ;
  - (h) J2-32 à La lampe passe à la dette du lot A1 ;
  - (i) prochain lot de batteries ;
  - (j) voulu ;
  - (k) fait par la seconde contre-épreuve de T2.

  Il en va de même pour la décision 69, points (a) à (e) : adoptés, ou faits par le directeur.

## 3. Écarts

1. **68 (a), a3.** L'organisme en a3 n'est pas dans le texte de la décision (a1, a2 seulement). C'est la forme de
   `coeurProvisoire`. La lecture par le carnet est un accesseur, sans ligne (§ 2).
2. **68 (b), J2-50 refondu.** L'essai J2-50 refusait un chemin de règle qui n'est pas une clé de règle du lieu. Or le
   chemin décidé, `revelerParExploratrices`, est une règle du code (sol.js). L'essai admet donc une règle du code dont la
   fonction existe et dont le lieu porte la donnée. L'ancienne lecture est citée.
3. **68 (g), deux commits d'essais.** 018acea comparait le tableau entier des places dérogées. Sous la mutation qui
   admet toute place (12 256), le message d'échec épuisait la mémoire du conteneur, et le fichier tombait sans dire quel
   essai. c3e9a5a compte d'abord (1), puis compare la place : même exigence, ancienne forme citée. `placeAdmise` est un
   nom neuf (la décision ne nomme que la table).
4. **69 (f), champ `regle`.** La table porte (commit, règle, raison, décision) : la règle borne l'exception, pour qu'une
   autre violation du même commit reste relevée.
5. **70 (e), pas de commit de code.** Le code de ces chemins était juste, comme contre-c1a.md (§ 4) l'avait lu. Les
   essais passent dès leur commit. Ils sont vus en échec sous les cinq mutations que la contre-épreuve laissait survivre,
   et sous deux de plus (§ 4).
6. **n1 de contre-t2-b.md.** Il n'est pas dans la liste de la décision 71 pour T3 ; contre-t2-b.md (§ 7, point 3) le
   propose « à T3, avec les mineurs de la décision 70 (e) ». Fait : une assertion de plus, sans code, dans un commit
   d'essais seul (4f47982). À retirer si le directeur ne le veut pas.

## 4. Mesures

Toutes au conteneur, sous charge (4 cœurs partagés, `nice -n 19`). Les durées sont données sous charge, jamais comme
verdict.

| Quoi | Valeur | Commande |
|---|---|---|
| Essais de T3 vus en échec avant leur code | 68 (a) 4 sur 4 ; 68 (b) 1 sur 5 ; 68 (c) 1 sur 1 ; 68 (d) 2 sur 8 ; 68 (g) 1 sur 1 ; 69 (f) 1 sur 1 | `nice -n 19 node --test <fichier>` (ou `--test-name-pattern`) sur le commit qui précède le code |
| Mutations de 68 (a) | a3 ignoré par le carnet : carnet-acte1, 1 échec ; a1 et a2 inversés au codage : trame, 1 échec | `nice -n 19 node --test --test-concurrency=1 tests/carnet-acte1.test.mjs tests/trame.test.mjs` |
| Mutation de 68 (d) | 'c' ôté de SANS_LEVIER : les deux essais refondus échouent | `nice -n 19 node --test tests/verif-lampe.test.mjs` |
| Mutations de 68 (g) | table vidée : 7 échecs sur 35 (verif-lampe et lampe-s8s) ; dérogation lue sans la place : l'essai 68 (g) échoue (12 256 places dérogées) | `nice -n 19 node --test tests/verif-lampe.test.mjs tests/lampe-s8s.test.mjs` |
| Mutations de 69 (f) | table lue sans la règle : 1 échec ; table ignorée : 1 échec | `nice -n 19 node --test --test-name-pattern="69 \(f\)" tests/verif-j3.test.mjs` |
| Mutations de 70 (e) (§ 4 de contre-c1a.md, toutes « survit » à d0fc0cf) | mtEcart non vivant : 1 échec ; morsure × (1 + r) : 1 ; fonte qui ajoute à l'écart : 1 ; creux sans champs j3 (`c.j3` au lieu de `c.j3 && version < 4`) : 1 ; restaurer qui ignore les champs j3 : 2 | `nice -n 19 node --test --test-concurrency=1 tests/tissu-types.test.mjs` |
| Mutations de plus, 70 (e) | chantier oublié par perirHorsTissu (`chan[i] = c - q` ôté) : 1 échec ; blindé sans M (`COMPOSITIONS[3] = [1,5 ; 0 ; 0]`) : 1 échec (après l'ajout de la table lue en dur ; avant, elle survivait) | idem |
| Mutation de n1 | `vues.size === 10` ôté : 1 échec (survivait à 81755d5) | `nice -n 19 node --test --test-name-pattern="recompté sur les lignes" tests/verif-j3.test.mjs` |
| K = 3, 600 tics | écart de matière relatif au pire 1,3e-15 ; périssable [0 ; 27,12 ; 0] | sonde au conteneur, reprise dans l'essai (seuil 1e-12) |
| Morsure d'un organe | m 1 → 0,23295 ; mt [1,5 ; 0,5] → [0,349425 ; 0,116475] = × m1/m0 ; ΔS 5,7e-14, ΔP 0 | sonde au conteneur, reprise dans l'essai |
| repro-r2, commande corrigée | reprise 1 établie à la passe 748, 1 064 passes, nonNuls 0 ; 25,3 s sous charge | `nice -n 19 node tools/repro-r2.mjs . aucun 100 1` (à 03e985e) |
| repro-r2, ancienne forme | ENOENT `aucun/tests/structures-moteur.test.mjs` | `node --allow-natives-syntax tools/repro-r2.mjs aucun 100 1` |
| verif-j3 --taches, à 4f47982 avec le registre de ce commit | code 1 ; une violation, « contre-épreuve tardive » de T2 (7ece9fa après 3b74829) ; attentes P0-2 et T3 ; excusée : 09a7fe2 (décision 69 f) | `node tools/verif-j3.mjs --taches` |
| verif-j3 --taches, à 7ece9fa (avant T3) | code 1 ; « essais avant le code » 09a7fe2 et « contre-épreuve tardive » de T2 ; attente P0-2 | idem |
| npm test, à 4f47982 | 1 573 essais, 1 567 passent, 6 échouent : les six de la dette (coupe : « une coupe de tronc est contournée… » et « la coupe d'une vraie boucle… » ; émergence : exploration clairsemée, famine du tiers lointain sur 5 et sur 20 graines ; trésor : « … base de non-régression prise à 05807ab ») ; aucun échec d'allocation R2 ; 1 015 s sous charge ; rejoués seuls, les six échouent encore (coupe 2 sur 2, 26,6 s ; trésor 1 sur 1, 3,2 s ; émergence 3 sur 3, 49,8 s ; `nice -n 19 node --test --test-name-pattern=… tests/coupe.test.mjs`, `tests/tresor.test.mjs`, `tests/emergence.test.mjs`) : la dette connue, sans échec neuf | `nice -n 19 node --test --test-concurrency=2 "tests/**/*.test.mjs"` |
| npm run verifier | code 0 : « 6 actes, un épilogue, 23 lieux, tableau des actes à jour » ; « 189 fichiers, syntaxe correcte » | `nice -n 19 npm run verifier` |

## 5. Au directeur

1. **verif-j3 --taches et la contre-épreuve tardive de T2.** La décision 69 (f) ne met que 09a7fe2 à la table, et veut
   que l'outil redevienne vert. Il reste rouge d'une violation, que la décision 70 (f) attribue à l'ordonnancement.
   Proposition (celle de contre-t2-b.md, § 7, point 2) : une seconde entrée, avec 7ece9fa, « contre-épreuve tardive »,
   pour raison « C1 a commencé avant la seconde contre-épreuve de T2, faute de l'ordonnancement » et la décision 70 (f).
   Il faudrait une ligne de code de plus : la violation « contre-épreuve tardive » porte aujourd'hui la tâche, pas le
   commit de la contre-épreuve ; elle devrait porter ce commit pour que la table la lise. Non fait sans décision.
2. **Ligne du carnet pour `coeurSuccede`.** Le carnet lit l'événement (`successions()`) mais n'écrit rien. Proposition :
   une ligne de l'acte I, ancrée sur la première succession du joueur, au texte à décider et à passer au relevé du
   lexique, par exemple « Un autre cœur a pris le relais. ».
3. **J2-50 refondu (68 b).** À confirmer comme forme : un chemin de règle peut nommer une règle du code (`REGLES_DU_CODE`
   de tests/donnees-lieux.test.mjs), pourvu que la fonction existe et que le lieu porte sa donnée.
4. **n1** (§ 3, écart 6) : gardé ou retiré.

## 6. Limites et coûts

- **Aucun run de CI.** Aucune branche essais/** ni batteries/** poussée par T3 : rien n'est compté au plafond.
- **Travail local**, au conteneur, sous charge. Environ 1,5 heure-cœur, estimée des durées des commandes × processus :
  - les essais ciblés et les mutations (de quelques secondes à 2 minutes chacun) ;
  - repro-r2 (25 s) ;
  - la suite complète (1 015 s, 2 processus, soit 0,56 heure-cœur) et le rejeu seul des six essais de la dette.
- **Pas de contre-épreuve.** La contre-épreuve de T3 est à faire par un autre agent, avant T4.
- **70 (e), état creux.** L'essai de l'état creux pose les champs j3 à la main dans un lieu de l'acte I : aucune pose de
  type n'existe encore dans un lieu.
