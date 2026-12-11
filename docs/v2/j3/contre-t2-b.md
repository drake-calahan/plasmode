# Seconde contre-épreuve de la tâche T2 du J3

Tâche éprouvée : les corrections de T2 après sa première contre-épreuve (contre-t2.md, renvoyé pour D1). Elles portent
sur D1 (verdictLampe refondu selon la décision 63 f) et sur m3 (J3-110 recompte le relevé). Commits : d9e8be7 (essais),
bb6ce9a (code) et 81755d5 (rapport, lot-t2.md § 8). S'y ajoute la dérive de la variante « prive » de La lampe, que la
décision 68 (k) confie à cette contre-épreuve. Cadre : décisions 70 (f) et 71 du § 0.10. Agent : l'agent des
contre-épreuves, qui n'a écrit aucun commit de T2.

Les refus de l'auteur sont tranchés par la décision 68 et vont à la tâche T3 : m1 (code 59 de `coeurSuccede`, 68 a), m2
(phrase de nécessité, 68 b), m4 (sans correction possible) et m5 (carnet, 68 c). Ils ne sont plus des défauts de T2 et ne
sont pas rejugés ici.

Copies de travail (toutes `git worktree add --detach`, retirées à la fin) :
- /tmp/contre-t2b, à 81755d5 : copie propre (npm test, verifier, verdicts) ;
- /tmp/contre-t2b-essais, à d9e8be7 : les essais neufs sur le code d'avant (5a7d33b) ;
- /tmp/contre-t2b-mut, à 81755d5 : copie jetable des mutations. Après chaque mutation, `git checkout` du fichier, puis
  `git status --porcelain` vide, vérifié par le script ;
- /tmp/contre-t2b-bis : bissection (011ba8e … b63cc08), puis rejeux à 90b8b46, 9d399f7, b63cc08, c7fe816 et 81755d5.

Toutes les durées sont prises **sous charge** (4 cœurs partagés, `nice -n 19`, au plus deux processus lourds) et ne font
pas verdict.

**Verdict : tenu.** D1 et m3 sont reproduits sur 81755d5 et corrigés. Les essais précèdent le code. Les dix mutations
du § 8 de lot-t2.md, rejouées une à une, se comportent comme l'auteur l'écrit. Sur mes quatre mutations, trois sont
prises et une survit : c'est le mineur n1, un essai à compléter (§ 5). `verif-lampe --verdict` rend 0, sur le relevé
commis comme sur les relevés de la CI. La dérive de la variante « prive » vient de 9d399f7, la passe de l'expert voulue
par la décision 91 (b) du J2. Ce n'est pas une régression, et le verdict publié du J2 tient (§ 4).

## 1. D1 et m3 : essais d'abord, reproduction

| Point | Constat | Commande |
|---|---|---|
| Ordre des commits | d9e8be7 ne touche que tests/verif-j3.test.mjs, tests/verif-lampe.test.mjs et le relevé docs/v2/j3/batteries/t2-corrections/lampe-1-20.jsonl. bb6ce9a ne touche que tools/verif-j3.mjs et tools/verif-lampe.mjs. 81755d5 ne touche que lot-t2.md et taches.md. `git diff --stat 5a7d33b d9e8be7 -- src tools` est vide. | `git show --stat` des trois commits |
| Essais neufs sur le code d'avant (copie à d9e8be7) | `# tests 42`, `# pass 37`, `# fail 5`. Échouent : verif-j3 5 (« recompté sur les lignes de ses relevés ») ; verif-lampe 23 (« les cinq lignes tiennent »), 24 (« seuils de chaque ligne, aux bornes »), 26 (« sur les 120 parties relevées ») et 32 (« sur un verdict de l'outil refondu »). C'est le décompte de l'auteur (5 sur 42). | `nice -n 19 node --test --test-concurrency=1 tests/verif-lampe.test.mjs tests/verif-j3.test.mjs` |
| D1 : verdict sur le relevé commis, à 81755d5 | **code 0**, `"passe":true`, `manques []`, `tient` à sept clés (sans c). b : 20 tenues sur 20, seuil 10, avantEtape4 0, révélé 20, médiane 3 389,5. c : 12 sur 20, distMin 3,8, sans seuil. Ruée 17, a 20, J2-33 20, J2-38 20 avant 6 000 (médiane 4 700, max 5 020), J2-15 0,3549 / 0,0026. | `node tools/verif-lampe.mjs --verdict docs/v2/j3/batteries/t2-corrections/lampe-1-20.jsonl` |
| D1 : même relevé, code d'avant (d9e8be7) | code 1 | idem, dans la copie à d9e8be7 |
| m3 | `recompterJ238` relit les lignes des relevés (critère, lieu, graines 1 à 10 une fois chacune, tic de J2-38 par lieu). `manquesActeI` le joint au compte du registre. La limite « code changé non vu » est écrite au commentaire ; la décision 68 (e) la tranche (pas de règle neuve). | lecture de `git show bb6ce9a -- tools/verif-j3.mjs` |

## 2. Relevés du run 48811256206, relus par gh api

Le run joue la branche essais/t2-2026-12-11, tête 93ab6ff, conclusion « success ». Ses 21 tâches sont toutes
« success » (`gh api repos/drake-calahan/plasmode/actions/runs/48811256206/jobs`). J'ai lu les journaux des cinq tâches
de La lampe (complet, sansParade, ruee, force0, prive) par `actions/jobs/<id>/logs`, et j'en ai extrait les lignes
« @@ c-*.jsonl » : 500 lignes, soit 100 par variante.

- **Les mêmes parties.** Les 100 lignes des graines 1 à 20 égalent celles du relevé commis sur tous les champs
  (issue, tics, ticGagne, empreinteFin, f6, ticEtape4, biomasse, cellulesFin, annonces de la lampe, coût de J2-15…). Il y
  a trois exceptions de forme, pas de valeur :
  - la CI écrit `lampe.interventions` comme un compte, le relevé local comme une liste ;
  - la CI omet `j215.depart`, `j215.fin` et `j215.sans` ;
  - la durée s'appelle `temps` en CI, `secondes` au conteneur.
  Script à moi (normalisation de ces trois champs, puis comparaison JSON) : 100 égales sur 100.
- **avance5400.** La CI ne joue pas cette variante. Je l'ai rejouée au conteneur à 81755d5 (`nice -n 19 node
  tools/verif-lampe.mjs --variante avance5400 --graines 1-20`, 55 s sous charge) : 20 lignes sur 20 égales au relevé
  commis.
- **Verdict sur les relevés de la CI.** Les 100 lignes de la CI, plus les 20 avance5400 commises et rejouées, donnent
  `node tools/verif-lampe.mjs --verdict ci-1-20-plus-a54.jsonl` → **code 0**. Le résultat est `passe: true`,
  `manques []`, b 20/20 (seuil 10, avantEtape4 0), c 12/20 (distMin 3,8), ruée 17, a 20, J2-33 20, J2-38 20/20 avant 6 000
  (médiane 4 700, max 5 020). C'est le même verdict que sur le relevé commis.

## 3. Mutations

Elles sont faites une à la fois, dans la copie jetable de 81755d5. Chacune est un remplacement unique dans le fichier
nommé, suivi de `nice -n 19 node --test --test-concurrency=1 tests/verif-lampe.test.mjs tests/verif-j3.test.mjs`
(42 essais). Le script est à moi, dans mon dossier de travail.

| Mutation | Source | Essais qui échouent |
|---|---|---|
| seuil de (b) à 9 (`Math.ceil(n / 2) - 1`) | lot-t2.md § 8.1 | 3 : verif-lampe 24, 26, 32 |
| seuil de (b) à 11 | idem | 2 : 24, 26 |
| l'ancienne (b) remise (`b: f6Avant >= 16`) | idem | 3 : 24, 26, 32 |
| (c) remise dans `tient` (`c: loin >= 18`) | idem | 4 : 23, 24, 26, 32 |
| parties sans tic tenu comptées (`f6.lampe >= 0`) | idem | 3 : 24, 25 (« le verdict publie … »), 32 |
| m3 : graines non contrôlées (`graines: true`) | lot-t2.md § 8.2 | 1 : verif-j3 5 |
| m3 : registre cru (recompte sauté) | idem | 1 : verif-j3 5 |
| m3 : 6 000 accepté (`<= 6000`) | idem | 1 : verif-j3 5 |
| m3 : autre tic accepté au Détour | idem | 1 : verif-j3 5 |
| m3 : condition d'Éveil (neutre, `l.gagne === true` redit) | idem, annoncée neutre | 0, comme annoncé |
| **à moi**, variante lue : (b) comptée sur la ruée au lieu du complet (`compte(A0, …)`) | — | 4 : verif-lampe 23, 24, 25, 32 |
| **à moi**, quand : (b) comptée sur « F6 tenu un jour » (`f6.ticTenu >= 0`) au lieu de « pendant la lampe » | — | 3 : 24, 25, 32 |
| **à moi**, critère : le filtre `critere === 'J2-38'` ôté du recompte | — | 1 : verif-j3 5 |
| **à moi**, oubli de contrôle : `vues.size === 10` ôté (seul `L.length === 10` gardé) | — | **0 : survit** (mineur n1) |

## 4. La dérive de la variante « prive » de La lampe (décision 68 k)

Pièce : docs/v2/j2/verif-lampe-d89-prive.jsonl (20 lignes), commise par 011ba8e (décision 89 du J2).

**Rejouer.** La commande rejoue la variante aux données de la décision 89 :

```
nice -n 19 node tools/verif-lampe.mjs --variante prive --graines 1-1 --place 10,43 --duree-lampe 720 \
  --richesse10 15 --quantite 0 --richesseF6 20 --sortie …
```

Je compare à la ligne publiée hors `secondes` et `empreinteFin`. Script `bis-test.sh` : code 0 si égale, 1 si elle
diffère, 125 si l'outil ne joue pas.

- **Bornes.** 011ba8e rejoue les graines 1 et 2 à l'identique, empreinte comprise. b63cc08 (fusion du J2) et c7fe816
  (premier commit de T1) font différer la graine 1 : biomasse 36,95 contre 37,62 publiée, 65 cellules contre 73, même
  victoire à 4 730. La dérive précède donc la fusion du J2. La bissection se fait sur l'historique de v2 ; celui de j3 n'y
  entre pas, puisque c7fe816 égale b63cc08 (ci-dessous).
- **Bissection.** `git bisect start b63cc08 011ba8e` puis `git bisect run bis-test.sh` : sept essais, aucun « skip ».
  Bons : fcdbaab, 01c0a7f, 90b8b46. Mauvais : 4ba0478, 5e1c33e, 0dd7b88, 9d399f7.
  **Premier mauvais : 9d399f7**, « v2 : décision 91 b, l'expert apprend rendre et le cran à l'Ouvrage … » (expert.js,
  objectifs.js, rendre.js).
- **Contrôle sur les 20 graines**, empreinte comprise :

| Commit | Lignes égales à la pièce publiée | Lignes égales à 9d399f7 | Perdues |
|---|---|---|---|
| 90b8b46 (parent) | 20 sur 20 | 2 | 17 sur 20 |
| 9d399f7 | 2 sur 20 | 20 | 17 sur 20 |
| b63cc08 | 2 | 20 | 17 sur 20 |
| c7fe816 | 2 | 20 | 17 sur 20 |

Un seul commit fait donc bouger les 18 lignes, et rien ne les bouge plus jusqu'à T1.

**Ce qui change.** Sur 18 graines, la biomasse et le nombre de cellules de fin. Sur 4 graines, le tic de fin : graine 3,
victoire 4 490 → 4 500 ; graine 8, plusDeCoeur 5 138 → 4 890 ; graine 15, 4 773 → 4 762 ; graine 20, 4 773 → 4 772. Sur
20 graines sur 20, l'issue (état et cause) et `f6.distMin` restent égaux. Ce sont les « 4 graines » de lot-t1.md § 2.5.

**Changement voulu, pas une régression.** La variante « prive » joue le novice, c'est-à-dire l'expert à l'horizon 1
(en-tête de tools/verif-lampe.mjs). 9d399f7 est le commit de code de la décision 91 (b) du J2 (cahier du J2, § 0.26) :
« *Passe de l'expert (§ 2.2), au J2 :* l'expert apprend `rendre`, les crans qui font des boucles, et le cran à
l'Ouvrage ». Son diff ajoute le candidat `rendre` lu sur la branche aval (`brancheRendre`) au choix de l'expert, donc du
novice. L'essai qui le précède (90b8b46) l'annonce. Le lot de la décision 91 (b) n'a pas rejoué la vérification de La
lampe, d'où la pièce restée à l'état d'avant.

**Le verdict publié du J2 tient.** J'ai rejoué les 120 parties de la vérification (complet, sansParade, ruee, force0,
avance5400, prive ; graines 1 à 20 ; données de la décision 89) à b63cc08, en 6 min 16 s sous charge. Puis
`node tools/verif-lampe.mjs --verdict` à b63cc08 rend code 1 :
- `passe: false`, manques `["a","b"]` ;
- J2-33 : 17 perdues sur 20 (Wilson [0,640 ; 0,948]) ;
- (c) : 20 sur 20, distMin 26,2 ;
- ruée : 16 sur 20 ;
- J2-38 : 20 sur 20 avant 6 000 (médiane 4 595, max 5 060) ;
- J2-15 : 0,3513 sans parade contre 0,00596 avec ;
- (a) : 1 perdue ; (b) : 0.

C'est, ligne pour ligne, le verdict de docs/v2/j2/verif-lampe-d89-bilan.txt. Les cinq autres variantes rejouent leurs
100 lignes publiées à l'identique, empreinte comprise. Seule la variante prive bouge, et sans changer aucun compte du
verdict.

Depuis la décision 63, La lampe a d'autres données (S8S) et son verdict est celui du § 2, qui passe. Aux paramètres de la
décision 89, la tête 81755d5 fait perdre le novice privé 20 fois sur 20, mais cette partie n'est plus celle du J2 : il
faut toucher F6, et la succession joue.

## 5. Défauts

Aucun bloquant, aucun majeur.

**n1 (mineur) — l'essai du recompte ne tient pas « une fois chacune ».**

`recompterJ238` exige `L.length === 10 && vues.size === 10`. L'essai « recompté sur les lignes de ses relevés »
(tests/verif-j3.test.mjs) refuse 9 lignes, puis 11 lignes (une graine en double), puis aucune ligne. Il ne refuse jamais
10 lignes où une graine est doublée et une autre absente.

Reproduction : mutation `L.length === 10 && vues.size === 10` → `L.length === 10` dans tools/verif-j3.mjs, à 81755d5. Les
42 essais passent. Le code livré est juste ; c'est l'essai qui ne le tient pas, alors que son commentaire nomme
« accepter une graine en double ou absente ».

Attendu : ajouter à cet essai le cas `[...dix('lampe', 4550).slice(0, 9), ligne('lampe', 5, 4550)]`, refusé par
« graines 1 à 10 une fois chacune ». C'est un essai renforcé sans nouvelle règle : proposé pour T3, avec les mineurs de
la décision 70 (e).

## 6. npm test, verifier, registre

| Mesure | Valeur | Commande |
|---|---|---|
| npm test, à 81755d5 | `# tests 1546`, `# pass 1540`, `# fail 6`, `# skipped 0`, `# todo 0`. Durée 31 min 37 s sous charge, un fichier à la fois, en parallèle avec la bissection. | `nice -n 19 node --test --test-concurrency=1 "tests/**/*.test.mjs"` |
| Les six échecs | exactement la dette nommée, sans intermittent R2 : 327 « coupe de tronc contournée … », 328 « vraie boucle … », 422 « exploration sans cible reste clairsemée … », 424 et 425 « famine, à +180 s, le tiers lointain … » (graines 1 à 5 et 1 à 20), 1459 « trésor : à deux nutriments … base de non-régression prise à 05807ab » | idem |
| npm run verifier | code 0, « vérification : 188 fichiers, syntaxe correcte » | `nice -n 19 npm run verifier` |
| verif-j3 --taches, à 81755d5 | une violation, P0 (09a7fe2) ; attentes P0-2 et T2 (contre-épreuve « non tenu ») | `node tools/verif-j3.mjs --taches` |
| verif-j3 --taches, à la tête de j3 avant ce commit (79c7517) | violations P0 (09a7fe2) et T2 (« contre-épreuve » non tenue, C1 ayant suivi) | idem |

Ma ligne au registre cite « après 79c7517 », le commit qui précède celui de ce rapport. verif-j3 lit ce hachage comme
position de la contre-épreuve. Celle-ci vient après le premier commit de C1 (3b74829) : l'outil relèvera donc une
« contre-épreuve tardive » pour T2 au lieu d'une contre-épreuve non tenue. C'est l'ordre réel, que la décision 70 (f)
reconnaît comme une faute d'ordonnancement et non de C1 (§ 7, point 2).

## 7. Au directeur

1. **Dérive de « prive » (68 k).** Elle vient de 9d399f7, voulue par la décision 91 (b) du J2. Le verdict publié tient.
   Proposition : la pièce docs/v2/j2/verif-lampe-d89-prive.jsonl reste datée (comme le veut la décision 69 c pour les
   empreintes). Une note à dette.md, ou à l'index des pièces du J2, dirait qu'elle précède 9d399f7 et nommerait les 120
   parties rejouées à b63cc08 (verdict identique). Pas de republication : aucun compte du verdict ne bouge.
2. **Registre.** Proposition : la seconde contre-épreuve de T2, tardive par la décision 70 (f), s'inscrit dans la table
   d'exceptions de verif-j3 que crée la décision 69 (f) (commit, raison, décision 70 f). Sinon, verif-j3 --taches ne
   redeviendra pas vert. Cette table est à faire par T3.
3. **n1** : à T3, avec les mineurs de la décision 70 (e).

## 8. Limites et coûts

- **Aucune CI.** Rejeux au conteneur, sous charge :
  - bissection : 7 parties ;
  - 20 graines prive à cinq commits ;
  - 120 parties à b63cc08 (0,104 heure-cœur d'après le verdict) ;
  - 20 parties avance5400.
  Au total, environ 0,2 heure-cœur. budget.md ne change pas : il ne compte que les runs de CI.
- **Bissection.** Je n'ai bissecté que sur la graine 1. Le contrôle sur 20 graines aux deux côtés de 9d399f7 montre
  qu'il n'y a pas d'autre cause.
- **J2-40 et J2-41 sous leur forme neuve.** Ils ne sont pas rejoués (35 parties au prochain lot de batteries, décision
  68 i).
- **Mémoire.** Aucun élément n'a été utilisé.
