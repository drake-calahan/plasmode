# Contre-épreuve de la tâche T4 du J3

Tâche éprouvée : T4, décision 66 (la Poussée et le cran sortent de J2-33 et J2-41 au Détour, J3-71 les inscrit à Carmin
et à Trois cœurs) et décision 67 (a) et (b) (Scripté de Premier contact, fin datée) du § 0.10 du cahier. Commits sur `j3` :
9536802 (essais), 98f0b17 (code), a4e93a9 (rapport lot-t4.md, relevé, registres). Branche d'essai
`essais/contact-2026-12-11` : 8c0c92b (essai de 67 a), e1c3364 (politique d'essai et tâches), run 48877706546.
Agent : l'agent des contre-épreuves, qui n'a écrit aucun commit de T4.

Copies de travail, toutes retirées à la fin (`git worktree remove --force`) :
- /tmp/contre-t4, à a4e93a9 : copie propre (npm test, verifier, verif-j3, bilan, recomptes) ;
- /tmp/contre-t4-essai, à 9536802 : les essais de la décision 66 sur le code d'avant (9536802 ne touche que tests/) ;
- /tmp/contre-t4-mut, à a4e93a9 : les mutations, une à la fois, remise au propre (`git checkout -- .`) après chacune ;
- /tmp/contre-t4-67, à 8c0c92b : l'essai de 67 (a), puis la politique d'essai de e1c3364 copiée, puis remise au propre.

Mesures au conteneur (4 cœurs partagés), sous `nice -n 19`, au plus deux processus lourds à la fois ; les durées sont
**sous charge** et ne font pas verdict. Les scripts de recompte sont à moi (lecture seule, hors dépôt).

## 1. npm test, npm run verifier, CI

| Quoi | Valeur | Commande |
|---|---|---|
| Suite complète à a4e93a9 | 1 577 essais, 1 571 passent, 6 échouent, 0 sauté, 0 todo, 0 annulé ; 956 s sous charge (des mutations tournaient à côté) | `nice -n 19 npm test` |
| Les six échecs | exactement la dette nommée : 329 coupe de tronc contournée, 330 vraie boucle, 427 exploration clairsemée, 429 et 430 famines du tiers lointain, 1487 « trésor : à deux nutriments … base de non-régression prise à 05807ab » ; aucun échec R2 d'allocation | idem |
| npm run verifier | code 0 ; « 189 fichiers, syntaxe correcte » | `nice -n 19 npm run verifier` |
| CI sur a4e93a9 (relue par gh api) | runs 48883176613 (push) et 48883184438 (pull_request), tâche `verifier` en échec à `npm test` ; dans les deux journaux (tâches 150329849283, 150329887482) : `# tests 1577`, `# pass 1571`, `# fail 6`, et les six `not ok` sont ceux de la dette, aux mêmes numéros | `gh api …/actions/runs?head_sha=a4e93a9…` ; `…/actions/jobs/<id>/logs` |

Annoncé par l'auteur : 1 577 essais, les six de la dette, verifier au code 0 : **reproduit**, au conteneur et en CI.

## 2. Essais avant leur code

`git show --stat` : 9536802 ne touche que `tests/` (arene-j2, criteres-j3, donnees-lieux, verif-j3) ; 98f0b17 touche le
code et les registres (`tools/arene-j2.mjs`, `tools/verif-j3.mjs`, `src/logique/lieux/charger.js`, `notions.json`,
`criteres.json`, `criteres.md`) et aucun essai. Sur la branche d'essai, 8c0c92b n'ajoute que
`tests/contact-campagnes-67.test.mjs`, e1c3364 n'ajoute que `essais/`. Chaque commit finit par les deux lignes
d'attribution demandées ; aucun autre identifiant de modèle dans les diffs.

| Point | Rejoué | Résultat | Annoncé |
|---|---|---|---|
| Décision 66, essais sur le code d'avant | /tmp/contre-t4-essai (9536802), `nice -n 19 node --test tests/arene-j2.test.mjs tests/donnees-lieux.test.mjs tests/criteres-j3.test.mjs tests/verif-j3.test.mjs` | **6 échecs sur 42** : arene-j2 1, 9, 11 ; donnees-lieux (le fichier entier, export absent) ; criteres-j3 17 ; verif-j3 30 | 6 sur 42, les mêmes |
| Décision 66, après le code | /tmp/contre-t4 (a4e93a9), même commande | **61 sur 61** | 61 sur 61 |
| 67 (a), essai sur le Scripté de j3 | /tmp/contre-t4-67 (8c0c92b), `nice -n 19 node --test --test-concurrency=1 tests/contact-campagnes-67.test.mjs` | **0 sur 3** : campagnes 4, 9, 10 en finDatee à 7 199 (Éveil à 1 660, 1 640, 1 480 ; Le détour à 6 290) ; 31 s sous charge | 0 sur 3, mêmes tics |
| 67 (a) telle qu'écrite | même essai, politique de e1c3364 copiée, `OPT=a1,a2,c` | **1 sur 3** : 4 finDatee 7 199, 9 plusDeCoeur 7 122, 10 gagnée | 1 sur 3, mêmes issues |
| Proposition P1 | même essai, `OPT=a1,c,p40` | **2 sur 3** : 4 et 10 gagnées, 9 finDatee 7 199 | 2 sur 3 |

## 3. Décision 66 rejouée

- `ABLATIONS` : appel, coupe, traiter, curiosite (aucune au Détour) ; `VARIANTES_41.detour` vide ; restent au Détour les
  lignes « premier coeurRepu … » et « complet, victoire au tic 6 290 … » (lues dans le diff et tenues par l'essai 9).
- Agrégation de la nuit 1 : J2-41 [7, 1, 0] (forme d'avant citée : [7, 4, 3]) ; J2-33 sans cran ni poussee (forme d'avant
  citée) : tenu par l'essai 11, qui passe.
- `notions.json` : le Détour garde `neuves: ["cran", "poussee"]` et leurs règles, `necessite` et `criteres` vides ;
  aucune donnée de lieu ne change (`git diff --stat 8fa7caf a4e93a9 -- src/logique/lieux/*.json` : notions.json seul).
  Aucun code de `src/` ne lit les phrases de nécessité (seul le chargeur ; recherche de `necessite` dans src et tools).
- J3-71 et J3-110, sur le registre réel, plan lu par l'entrée standard (`node tools/verif-j3.mjs --batteries -`) :
  - les quatre lieux de l'acte I (J2-38, graines 1 à 10) et Carmin (J3-77) : acte I livré ; Carmin refusé, dont
    « nécessité de poussee non passée pour carmin sous J3-71 (décision 66 du J3, a faire) » (code 1) ;
  - Trois cœurs seul (J3-80) : refusé, dont « nécessité de cran non passée pour troiscoeurs sous J3-71 (décision 66 du
    J3, a faire) » (code 1).

Chaque forme refondue cite son ancienne forme dans l'essai (commentaires de tests/arene-j2.test.mjs, tests 1, 9, 11 ;
tests/donnees-lieux.test.mjs, J2-50 et le refus d'une phrase manquante, passé de `cran` à `coupe`) et au § 1.1 de
lot-t4.md. Aucun essai n'est sauté, renommé ou retiré ; le relâchement de J2-50 pour les deux notions reportées est celui
que la décision 66 demande.

## 4. Décision 67 : le run 48877706546 relu et recompté

Run « Essais » sur `essais/contact-2026-12-11`, tête e1c3364 (vue dans le journal de chaque tâche), 12 tâches (plan et
11 essais), toutes en succès. Journaux lus par `gh api repos/drake-calahan/plasmode/actions/runs/48877706546/jobs` puis
`actions/jobs/<id>/logs`, lignes « @@ » recomptées par un script à moi.

| Quoi | Recompte | Annoncé |
|---|---|---|
| Parties | 2 220 lignes, 2 220 clés distinctes (essai, critère, variante, graine), 0 doublon ; S0, S1, P1 : 100 graines chacun ; 184 lignes de campagne | 2 220 ; 184 (50 campagnes) |
| Relevé commis contre journaux | 494 fichiers `c-*.jsonl` commis, 494 dans les journaux, tous égaux ligne à ligne ; aucun absent | relevé par releve-ci |
| S0 (Scripté de j3) | J2-38 1–10 : 10/10 (4 020, 3 240, 2 940, 3 060, 3 420, 3 120, 3 240, 2 940, 4 620, 2 940) ; 84 avant 6 000 ; 90 victoires ; campagnes : 7 (4, 9, 10 finDatee 7 199) | idem |
| S1 (67 a telle qu'écrite) | J2-38 1–10 : **8/10** (6 et 7 finDatee) ; **79** avant 6 000 ; 81 victoires ; campagnes : 6 (1 et 4 finDatee 7 199, 8 plusDeCellule 3 152, 9 plusDeCoeur 7 122 ; 10 gagnée à 2 820) | idem |
| P1 | J2-38 1–10 : 10/10 ; 86 avant 6 000 ; 89 victoires ; campagnes : 9 (9 finDatee) ; 1 à 3 840, 4 à 5 580, 10 à 6 360 | idem |
| F60 (fin 6 000, Scripté de j3) | privé de Trancher perd 212/240, Wilson 95 % [0,837 ; 0,918] ; novice 199/240 ; Scripté 194/240, graines 1–10 : 10/10 ; expert 211/240 ; campagnes arrêtées à Premier contact par la fin datée : 1, 4, 9, 10 ; dernière victoire à 5 990, fins datées à 5 999 | idem |
| F54 (fin 5 400) | privé perd 222/240, Wilson [0,885 ; 0,952] ; novice 188/240 ; Scripté 189/240, 1–10 : 10/10 ; expert 202/240 ; campagnes arrêtées : 1, 4, 9, 10 ; dernière victoire à 5 340, fins datées à 5 399 | idem |
| Troncature | F60 coupée à 5 400 contre F54 : 960/960 ; S0 (J2-38 1–100) coupée à 6 000 contre F60 : 100/100, à 5 400 contre F54 : 100/100 | 960/960 ; 100/100 |
| Graines de S0 non gagnées avant 6 000 | 13, 15, 17, 24, 29, 34, 37, 55, 62, 65, 68, 83, 86, 88, 91, 96 : celles du § 3.1 de conception-detour.md (branche essais/detour-3) | idem |
| Occupation | somme des durées des 12 tâches : 3 945 s × 4 vCPU = 4,383 heures-cœur ; releve.json : occupation 3 945 s, 4,383 ; tempsCalcul 12 400 s, 3,445 | 4,383 ; 3,445 |
| Budget | 26,45 + 4,383 = 30,83 (essais) ; 27,53 + 4,383 = 31,91 (total) | 30,83 ; 31,91 |
| bilan-t4.mjs | rejoué à a4e93a9 : code 0, verdict « retour au directeur (ni 6 000 ni 5 400 ne tient les trois conditions) », aucun fichier modifié | idem |

Au conteneur, la politique de e1c3364 sous `OPT=a1,a2,c` rejoue les graines 6 et 7 de J2-38 à Premier contact
(`node tools/arene.mjs --critere J2-38 --lieu contact --variante scripte --graines 6-7`) : finDatee à 7 199, empreintes
3247970301 et 234515909, identiques aux lignes du run.

La politique d'essai (`essais/outils/politique-contact-67.js`) lue contre `src/interface/automates/politique-contact.js` :
(a1) l'Appel de la bouche dès 2 400, brèche non coupée ; (a2) quand F2 est pris au sens de l'étape 2 ter ; (b) 4 bis
répétable, proximité en cumul, Appel sur la voisine libre la plus proche ; (c) l'épingle de la bouche relevée après
DELAI_F2 quand aucun jeton n'est libre. C'est le texte de la décision 67 (a) et du § 4.4 de conception-detour.md ; le
seuil de 8 cellules (`p40`) n'est joué que par P1, présenté comme proposition. Rien de 67 n'est commis dans `src/` ;
`contact.json` est inchangé (7 200).

Lecture des jugements :
- 67 (a) : J2-38 8 sur 10, 79 avant 6 000 contre 84, 6 campagnes contre 7 : **la correction échoue ses trois jugements**,
  non adoptée ; renvoi au directeur conforme au § 6.2 de la partie 1.
- 67 (b) : conditions 1 et 2 tenues aux deux fins, condition 3 manquée aux deux (campagnes 1, 4, 9, 10) : la règle dit
  « retour au directeur avec les deux tables », ce que fait T4 ; les deux tables sont au § 1.3 de lot-t4.md.
- L'écart de l'auteur (bras de 67 b mesurés avec le Scripté de j3 alors que la décision dit « ensuite seulement ») est
  déclaré ; il ne change rien à `src/` et donne au directeur les tables qu'il demande.

## 5. Mutations

Une à la fois dans /tmp/contre-t4-mut, remise au propre après chacune ; `nice -n 19 node --test <fichier>`.

| Mutation | Origine | Fichier | Résultat |
|---|---|---|---|
| M1 signe : `x?.etat !== 'passe'` → `=== 'passe'` (J3-110, notions de J3-71) | à moi | tools/verif-j3.mjs | **prise** : verif-j3, « J3-110, décision 66 » (1 échec) |
| M2 ordre : l'exigence de phrase jugée avant l'exemption des notions reportées | à moi | src/logique/lieux/charger.js | **prise** : donnees-lieux, 3 échecs (J2-50, refus, décision 66) |
| M3 oubli d'état : la notion reportée n'est plus marquée ouverte (`ouvertes.add(n)` ôté de sa branche) | à moi | src/logique/lieux/charger.js | **survit** : donnees-lieux 20 sur 20. Sonde : `cran` rouvert neuf à La lampe est refusé (« déjà ouverte ») avant la mutation, accepté après (mineur m1) |
| Ablation du cran remise | T4 | tools/arene-j2.mjs | prise : arene-j2 1 et 11 |
| Ablation de la Poussée remise | T4 | tools/arene-j2.mjs | prise : arene-j2 1 et 11 |
| Variante cranCalme gardée | T4 | tools/arene-j2.mjs | prise : arene-j2 9 |
| Une ligne retirée de J2-41 gardée (« sans Poussee, F3 non tenu a 3 600 ») | T4 | tools/arene-j2.mjs | prise : arene-j2 9 et 11 |
| Une ligne qui reste retirée (victoire du complet au tic 6 290) | T4 | tools/arene-j2.mjs | prise : arene-j2 9 et 11 |
| Table des reportées vide | T4 | charger.js | prise : donnees-lieux, 3 |
| Phrase remise acceptée | T4 | charger.js | prise : donnees-lieux, 1 |
| Critère remis accepté | T4 | charger.js | prise : donnees-lieux, 1 |
| Reportée non neuve acceptée | T4 | charger.js | prise : donnees-lieux, 1 |
| Cran ôté de Trois cœurs | T4 | docs/v2/j3/criteres.json | prise : criteres-j3, 2 |
| Poussée inscrite au mauvais lieu (merdesel) | T4 | criteres.json | prise : criteres-j3, 2 |
| Notions non rendues dans la table | T4 | tools/verif-j3.mjs (registreMd) | prise : criteres-j3, 2 |
| Notions de J3-71 ignorées | T4 | tools/verif-j3.mjs | prise : verif-j3, 1 |
| Une seule notion lue | T4 | tools/verif-j3.mjs | prise : verif-j3, 1 |
| Mutation nommée de J3-110 au cahier : un lieu sans relevé accepté (`!releves.length` ôté) | cahier, J3-110 | tools/verif-j3.mjs | prise : verif-j3, « J3-110 : un lieu de l'acte II passe avec son relevé… » (1) |

Les décisions 66 et 67 ne nomment pas de mutation ; J3-71 n'en nomme pas.

## 6. Lecture du diff

- Aucun essai affaibli hors de ce que la décision 66 demande ; chaque refonte cite son ancienne forme.
- Aucune donnée de lieu changée ; aucune règle neuve dans `src/` (`NECESSITES_REPORTEES` transcrit la décision 66) ; P1
  n'existe que sur la branche d'essai et est rendue au directeur comme proposition.
- Aucun relevé inventé ou recopié : le relevé commis est égal, ligne à ligne, aux lignes « @@ » des journaux (§ 4).
- Aucune lecture de l'état logique par l'écran : le diff ne touche ni `src/interface/` ni `src/jeu/` sur `j3`.
- La décision 71 range T4 sous la décision 67 ; T4 y a joint la décision 66, qu'aucune autre tâche ne portait, et le
  registre des tâches le dit. Pas un défaut.

## 7. Défauts

Aucun bloquant, aucun majeur.

- **m1 (mineur, essai)** : la mutation M3 survit. La règle de J2-50 « une notion n'est neuve qu'une fois » n'est plus
  gardée par un essai pour les deux notions reportées : sans `ouvertes.add(n)` dans la branche des reportées, une table qui
  rouvre `cran` ou `poussee` neuve dans un lieu suivant passe `verifierNotions`. Attendu : un cas de plus dans l'essai
  « décision 66 du J3 : la table refuse … » (une reportée rouverte plus loin, refusée « déjà ouverte »).
- **m2 (mineur, registre)** : la décision 66 dit « J2-32 au Détour (novice 8 sur 20, expert 10 sur 20) passe à la dette
  datée du lot A1 » ; `docs/v2/j3/dette.md` n'a aucune ligne J2-32 ni A1 (`grep -n "A1\|datée\|J2-32" docs/v2/j3/dette.md` :
  la seule ligne rendue, la 83, parle de la dette du banc), et lot-t4.md n'en parle pas. Attendu : la ligne au § 2 de dette.md (décision 66, lot A1, entrée 11/12).
- **m3 (mineur, méthode)** : `docs/v2/j3/batteries/t4-2026-12-11/bilan-t4.mjs` est un script exécutable (il importe
  `tools/arene.mjs`) commis sans essai de fumée. Rangé sous `docs/`, il échappe à la règle « essais avant le code » de
  J3-111 (`estCode` de verif-j3 ignore `docs/`) et à la décision 62 (a). Il ne lit que le relevé et rend la même
  sortie que bilan-t4.json. Attendu : un essai de fumée, ou une règle du directeur sur les scripts de bilan rangés avec
  un relevé.

## 8. Verdict

**Tenu.** Chaque critère porté est reproduit : la décision 66 (essais vus en échec 6 sur 42 puis 61 sur 61, J3-71
inscrit, J3-110 qui refuse Carmin et Trois cœurs) ; l'essai de 67 (a) vu en échec (0 sur 3) ; l'échec de 67 (a) telle
qu'écrite sur ses trois jugements (8/10, 79 contre 84, campagnes 1 et 8 perdues) ; la règle de 67 (b), qui ne choisit
aucune fin (condition 3 manquée à 6 000 et à 5 400) ; 4,383 heures-cœur ; npm test (la dette seule) et verifier. Les
mutations nommées sont toutes prises ; une des miennes survit (m1). T4 reste « au directeur » sur 67 (a), P1 et 67 (b),
comme l'auteur l'écrit. `verif-j3 --taches` reste rouge de la seule contre-épreuve tardive de T2, antérieure à T4.
