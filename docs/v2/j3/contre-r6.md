# Contre-épreuve de la tâche R6 du J3 (R6-1)

**Tâche éprouvée.** C'est le lot R6, au rang 18 du § 7.1, avec les décisions 102 d, 116 b, 116 d et 121. Il porte J3-27
(le Troc), J3-28 (le Troc proposé), les points 4 et 5 de J3-20, la Retenue dynamique d'Azur (116 b) et les colonnes
Front commun du champ 39 (116 d). Le rapport de l'auteur est `docs/v2/j3/lot-r6.md`.

Commits (`git log --oneline f8bbb5b..38b4505`), dans l'ordre :
- 98040a4 (budget) ;
- bb0828e et 44f231e (essais) ;
- 799096d (code) ;
- 333020a (essai refondu) ;
- 0e03aac (modele.md) ;
- 21d426d (essai) ;
- 4eea839 (fumée) ;
- 77914a5 (outil) ;
- 38b4505 (rapport et registres).

Les dix titres commencent par « v2 : ». Les dix messages finissent par les deux lignes demandées. Le diff et les messages
ne portent aucun autre identifiant de modèle (`git diff f8bbb5b..38b4505 | grep -iE 'opus|sonnet|haiku'` : rien).

**Agent.** L'agent des contre-épreuves. Il n'a écrit aucun commit de R6.

**Copies de travail.** Elles ont été faites par `git worktree add --detach` et retirées à la fin :
- /tmp/contre-r6, à 38b4505 : la copie propre (npm test, verifier, registres, sondes) ;
- /tmp/contre-r6-bb : la copie jetable. Elle a servi à l'ordre essai puis code (bb0828e, 44f231e, 4eea839), puis, à
  38b4505, aux mutations. `git status --short` était vide après chaque mutation.

Mes deux sondes restent au bloc-notes de la session, dossier `contre-r6/outils/` :
- `muter.mjs` : une mutation à la fois, ses essais nommés, puis la restauration ;
- `cas.mjs` : quatre cas joués sur une copie donnée, A signe, B ordre, C état, D raison d'accepter.

Toute durée est prise au conteneur, **sous charge** (4 cœurs partagés, `nice -n 19`, au plus 2 processus lourds à la
fois).

## 1. Ordre essai puis code

| Commit | Essais rejoués | Résultat | Relevé de l'auteur |
|---|---|---|---|
| bb0828e (essais seuls) | troc, troc-propose, trame-rivales, retenue-azur, carmin, commandes-j2, trame-format, trame-j2, arene-acte2 | 46 essais, 30 passent, **16 échouent** (troc.js absent, codes absents, aucune proposition, 116 b, A1 (8)) | 46 / 30 / 16 : reproduit |
| 44f231e (essais refondus) | troc, troc-propose, trame-rivales, carmin, outils-diagnostic | 77 essais, 65 passent, **12 échouent** (troc.js et sondes absents) | 77 / 65 / 12 : reproduit |
| 4eea839 (fumée seule) | outils-diagnostic, motif retenue-azur-r6 | 2 essais, **1 échoue** (`--colonie 2,5`) | reproduit |

Le code (799096d) suit ses essais. Deux essais ont été refondus après le code : la table des raisons (333020a) et la
ligne de modele.md (0e03aac). L'essai 21d426d a été écrit contre une mutation. Les trois cas sont déclarés au § 4.9 de
lot-r6.md. Les essais refondus citent leur forme d'avant (A1 (8), commandes-j2, commandes, trame-format, trame-j2).
Aucun n'est affaibli : A1 (8) passe de `troc` à `pacte`, une notion encore sans commande, et garde ses assertions sur
`troc` comme notion fermable.

## 2. Suite, vérificateur, registres

- `nice -n 19 node --test --test-concurrency=2 "tests/**/*.test.mjs"` (la commande de `npm test`, à 2 processus), à
  38b4505 : **2 221 essais, 2 215 passent, 6 échouent**, en 31 min 59 s sous charge (49 min 52 s de processeur). Les
  six sont ceux de la dette : 450 (coupe de tronc contournée), 451 (vraie boucle), 568 (exploration clairsemée), 570
  et 571 (les deux famines du tiers lointain), 2076 (« trésor : à deux nutriments … base de non-régression prise à
  05807ab »). Aucun échec d'allocation R2. Le relevé de l'auteur est reproduit.
- `nice -n 19 npm run verifier` : « vérification : 224 fichiers, syntaxe correcte », code 0.
- `node tools/verif-j3.mjs --taches` : `ok: false`. La seule violation est « essais avant le code », L2-5, f68eda0 :
  elle précède R6 et sa mise en exception relève de 123 (c), à P1. Une attente est « R6-1 : aucune contre-épreuve
  inscrite ». C'est ce que dit l'auteur.
- `node tools/verif-j3.mjs --registre --cahier <cahier du J3>` : `ok: true`, 114 critères.

## 3. Critères portés, rejoués

| Point | Verdict | Constat |
|---|---|---|
| J3-20 (points 4 et 5) | tenu | carmin.test.mjs : 7 sur 7 à la suite. La mutation du cahier « R2 : plafond fini pour Carmin » est prise par 4 essais, dont J3-20 (4) et (5). Le point 5 se joue au lieu de l'acte II, et non sur `duelMiroir`. Cet écart est déclaré (§ 4.8 e). `duelMiroir` a K = 1, et la proposition y serait vide par construction. |
| J3-27 | tenu par le code, mal gardé par les essais | troc.test.mjs : 8 sur 8. Les mutations « R6 : y non recalculé » (N1a) et « R7 : plafond de +3 ôté » (N2) sont prises. Mon cas A (v(P) = 2, v(S) = 1, x = 20, y = 10) donne +1 d'Humeur, ce que demande floor((2·20 − 1·10)/20). Mais la mutation de signe M1 survit (défaut D1). |
| J3-28 | non reproduit (point 3) | troc-propose 5 sur 5 et trame-rivales 3 sur 3. N1b est prise. Le point 3 tient pour le cas de l'essai (P du joueur 40 pour y = 30). Si le trésor du joueur tombe sous y, accepter rend « trésor insuffisant » (32) et non « y changé » (21) : c'est mon cas D, défaut D3. La mutation M3 (proposition non fermée) survit (défaut D2). |
| 116 (b) Retenue d'Azur | tenu | retenue-azur.test.mjs : 3 sur 3. R1 à R4 sont prises. Les deux sondes rejouées rendent les mêmes chiffres, ligne pour ligne, que lot-r6.md § 5.2. Dans le lieu d'essai : minimum 0,517, moyenne 0,825, 10 réglages, 0 refus, en 8,6 s. Sous la colonie 2,5 : moyenne 0,378, 34 réglages, Azur à 0 cellule aux graines 2 et 6, en 9,2 s. |
| 116 (d) champ 39 | tenu | C1 à C5 sont prises. Les colonnes suivent la table de la partie 2 (l. 4330 du cahier). `RL_LARGEUR` vaut 19 et `RL_LIGNES` 4, sans errata. trame.md est à jour. |
| Mutations de l'auteur | reproduit | `mutations-r6.mjs /tmp/contre-r6-bb` : 31 prises sur 33, en 2 min 33 s sous charge. T3 et J1 survivent. Elles sont bien équivalentes : v·x / max(1 ; v) est entier pour v ∈ {0, 1, 2} et x ∈ {20, 40, 80}, et v(k1) = 0 est impossible chez Carmin, dont le plafond est infini. |
| Données des lieux, règles neuves | tenu, sauf D3 et m1 | Aucun fichier `src/logique/lieux/*.json` et aucun `DONNEES_RIVALES` n'a changé. Aucune lecture de la logique par `src/interface`. Les Choix sont déclarés (§ 4), à deux exceptions : D3, non déclaré, et m1, déclaré, mais contre 102 (d). |

### Mutations appliquées (copie jetable, `muter.mjs`, 51 s sous charge)

| Mutation | Essais | Résultat |
|---|---|---|
| N1a, cahier « R6 : y non recalculé à l'exécution » (Troc du joueur : `const y = c.y`) | troc | **prise** : J3-27 (4) |
| N1b, la même pour accepter (`const y = P.y`) | troc-propose | **prise** : J3-28 (3) |
| N2, cahier « R7 : plafond de +3 ôté » (`reste = Infinity`) | troc, troc-propose | **prise** : J3-27 (6) |
| N3, cahier « R2 : plafond fini pour Carmin » (`return 120`) | carmin | **prise** : J3-20 (1), (2), (4), (5) |
| **M1, signe** : net = v(k1)·x **+** v(k2)·y | troc, troc-propose, trame-rivales | **survit** (0 sur 16) |
| **M2, ordre** : « Troc refusé » vérifié avant « y changé » | troc, carmin | **survit** (0 sur 15) |
| **M3, oubli d'état** : accepter ne ferme pas la proposition (`fermer(P)` ôté) | troc-propose, trame-rivales | **survit** (0 sur 8) |

Aucune des trois n'est équivalente. Je l'ai vérifié avec `cas.mjs`, sur 38b4505 puis sous chaque mutation :
- **M1, cas A** : la rivale à v(P) = 2 et v(S) = 1 reçoit 20 P et donne 10 S. Son Humeur gagne +1 avec le code, et +2
  sous M1.
- **M2, cas B** : le joueur envoie y = 5 alors que le y rendu vaut 0. Le code répond « y changé » (21), et M2 répond
  « Troc refusé » (22).
- **M3, cas C** : je joue deux `accepter` de suite dans la fenêtre de la proposition du tic 462. Avec le code, le second
  est refusé « pas de proposition » et les Échanges du joueur valent [40, −30]. Sous M3, le second Troc se fait aussi,
  et les Échanges valent [80, −60].

## 4. Défauts

**D1 (majeur) : J3-27 (6) n'est éprouvé que pour v(k2) = 0.**
- Fichier : tests/troc.test.mjs (essai J3-27 (6)), et tests/troc-propose.test.mjs (J3-28 (6)).
- Constat : les deux essais de l'Humeur ne jouent que des Trocs où la rivale donne un nutriment de valeur 0. Le second
  terme de la valeur nette, v(k2)·y, y vaut toujours 0. La mutation M1, qui change son signe, ne fait échouer aucun
  essai.
- Reproduction : `node muter.mjs /tmp/contre-r6-bb M1`, puis le cas A de `cas.mjs`.
- Attendu : un essai où v(k2) ≥ 1 et y ≥ 1 du côté de la rivale. Par exemple le cas A : il donne +1, et +2 sous M1.

**D2 (majeur) : rien ne garde la fermeture de la proposition après accepter.**
- Fichier : tests/troc-propose.test.mjs.
- Constat : sous M3, le joueur accepte deux fois la même proposition dans sa fenêtre et troque deux fois. Cela contredit
  « au plus une fois par ronde » (§ 3.3). Aucun essai ne le voit.
- Reproduction : `node muter.mjs /tmp/contre-r6-bb M3`, puis le cas C de `cas.mjs`.
- Attendu : un essai où le second `accepter`, au tic suivant, est refusé « pas de proposition ». Le champ 39 (colonnes 6
  à 10) et le champ 24 sont vides dès le tic qui suit l'acceptation.

**D3 (majeur) : accepter a un refus « trésor insuffisant » que le cahier exclut.**
- Fichier : src/logique/troc.js, l. 167 (`accepterTroc`).
- Constat : la reprise M2 du § 3.3 (partie 2) dit : « `accepter` n'a pas besoin de la raison 32 […] un trésor qui a
  baissé change y, d'où « y changé » ». Le code refuse pourtant 32 quand le trésor du joueur en k2 est sous y. Or J3-28
  (3) dit : « accepter après un changement du trésor du joueur est refusé « y changé » ». L'écart n'est pas déclaré :
  lot-r6.md § 1.4 et modele.md listent 32 parmi les refus d'accepter, sans le donner pour un écart. L'étape 5 de la
  feuille de Troc (partie 5 § 3.2) attend le refus 21 avec le nouveau y et [Refaire].
- Reproduction : le cas D de `cas.mjs`. Le trésor de P du joueur passe à 20, pour un y proposé de 30. Le refus est
  « trésor insuffisant » (32).
- Attendu : « y changé » (21), comme le dit la reprise M2. Une autre voie est de porter ce Choix au directeur. Dans les
  deux cas, il faut un essai, vu échouer d'abord, sur un trésor tombé sous y.

**m1 (mineur, au directeur) : satisfaction_k pour S.**
- Fichier : src/logique/troc.js (`satisfactionOrganisme`, `valeurNutriment`) et criteres.json.
- Constat : la décision 102 (d) demandait à R6 de proposer une définition de la satisfaction_k « avec mesures avant de
  coder valeurNutriment, et [de s'arrêter] sur ce point ». La décision 116 (b) ne la tranche que pour P. Le lot l'a
  étendue à S sans mesure de la satisfaction en S. Il a déclaré le Choix (§ 4.1, au directeur), et J3-27 et J3-28 sont
  marqués « passe » sur ce Choix. Les citations de revision3.md, l. 612 et 1573, sont exactes.
- Attendu : la décision du directeur. D'ici là, J3-27 et J3-28 sont « passe sous réserve de 102 (d) pour k = S ».

**m2 (mineur) : l'ordre du cahier n'est éprouvé qu'en tête.**
- Fichier : tests/troc.test.mjs (J3-27 (5)).
- Constat : la reprise M2 du § 3.2 fixe un ordre : notion fermée, pas de contact, Humeur insuffisante, trésor
  insuffisant, y changé, Troc refusé. L'essai n'éprouve que les trois premiers refus. M2 survit.
- Reproduction : `node muter.mjs /tmp/contre-r6-bb M2`, puis le cas B de `cas.mjs`.
- Attendu : un cas où « y changé » et « Troc refusé » tombent ensemble. Le cas B (y envoyé 5, y rendu 0) doit rendre 21.

## 5. Au directeur (rien n'est tranché ici)

- Les points 1 à 5 de lot-r6.md § 6 restent ouverts : satisfaction_k pour S, la Retenue d'Azur sans hystérésis, les
  Choix, les écarts d'ordre, le Lichen à Récolter.
- J'ajoute une lecture de la sonde rejouée. Dans le lieu d'essai, Azur finit à 1 à 6 cellules (graines 1 à 10) avec
  une satisfaction moyenne de 0,80 à 0,84. La moyenne sur peu de cellules n'y dit pas qu'Azur dépérit. C'est la limite
  que lot-r6.md § 6.2 nomme ; elle pèse sur la remesure prévue à R9.

## 6. Verdict

**Renvoyé.**
- Le code tient les critères portés tels que leurs essais les mesurent, et chaque relevé de l'auteur se reproduit :
  ordre, suite, verifier, mutations, sondes.
- Mais mes trois mutations plausibles (signe, ordre, oubli d'état) survivent toutes. Deux d'entre elles (D1, D2) laissent
  sans garde une règle du Troc dont le code est juste aujourd'hui.
- Accepter porte en outre un refus 32 que le cahier exclut, et l'écart n'est pas déclaré (D3).
- Pour reprendre le lot, il faut les essais de D1, D2 et D3 (vus échouer sous M1, M3 et sur le cas D), la correction ou
  la déclaration de D3, puis une seconde contre-épreuve.

Heures-cœur de cette contre-épreuve, au conteneur : environ 1,0. La suite a pris 0,87 heure-cœur ; les mutations, les
sondes et les essais ciblés, le reste. Aucun run de CI, aucune poussée vers essais/** ni batteries/**.
