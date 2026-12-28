# Contre-épreuve du lot L (tâches 1 à 7 du § 7.7, j2 à 9dcfcae)

Agent : **contre-epreuves** (P13, cahier du jalon 2, § 0.3 et § 0.8, décision 40). Il n'a codé aucune tâche du lot L,
ni aucun des lots 0a, 0b, R et E.

- Branche jugée : **j2 à 9dcfcae**. Commits jugés : `git log 0fa6600..9dcfcae`, 36 commits (tâches 1 à 7 ; la tâche 0,
  décision 74, est hors de la portée et n'est relue que par la série R2 de la décision 74 g).
- `git diff --stat 0fa6600 9dcfcae` : 58 fichiers, +8 327 −88. Dans src/logique : charger.js, regle.js, objectifs.js,
  chauffe-objectifs.js (neuf), les quatre JSON des lieux et notions.json, corps.js (+8 −2), traiter.js (+2 −2),
  trame.js (+9 −1), rivale.js (+9 −2), estimateurs.js (+12 −9). Dans src/jeu : campagne.js, automates/expert.js,
  inerte.js, aleatoire.js et naif.js. Dans src/interface/automates : scripte.js et les trois politiques. Dans tests/ :
  **dix fichiers neufs et aucun fichier existant modifié** (`git diff --name-status 0fa6600 9dcfcae -- tests` : que des A).
- Copie propre : `git -C /home/user/plasmode-j2 worktree add --detach /tmp/contre-j2-l 9dcfcae` (la suite, les rejeux,
  les outils de l'auteur ; `git status --short` vide à la fin). Copies jetables, hors du dépôt, dans le bloc-notes de la
  session (`contre-l/`) : `mut/` (extraite par `git archive 9dcfcae`, les mutations, chacune remise par `git checkout`,
  `git status --short` vide à la fin) et `avant/<commit>/` (les arbres des commits d'essais, pour voir les essais en
  échec).
- Scripts du bloc-notes (`contre-l/outils/`) : `suite.sh` (un fichier d'essais par processus, deux à la fois,
  `timeout 175 nice -n 19 node --test --test-reporter=tap`), `mut.sh` (une mutation par `perl`, vérifiée appliquée,
  essais lancés, fichier remis), `rejeu.mjs` (rejoue un journal de lieu et compare chaque empreinte de seconde),
  `rejeu-expert.mjs` (le même rejeu, en appelant `evaluerExpert` pendant la partie), `points.mjs` (points de
  l'observateur aux fins de ronde de La lampe).
- **Toutes les mesures sont sous charge** : 4 cœurs partagés avec d'autres agents, tout sous `nice -n 19`, charge relevée
  de 0,25 à 6,88. Aucun temps de ce document n'a valeur de verdict.

## Verdict : **tenu**

Lecture du verdict. Une ligne est « tenu » quand ce que l'auteur publie pour ce critère (atteint ou manqué, avec ses
valeurs) se retrouve par mes commandes. Tout ce que l'auteur dit atteint est reproduit, sauf J2-43 g, que personne ne
peut juger hors de la fenêtre P12 (décision 67) ; l'auteur ne lui donne pas de verdict non plus. Tout ce que l'auteur
dit manqué est reproduit manqué, avec les mêmes valeurs :
- la vérification de Premier contact (J2-32 préalable) ;
- la vérification de La lampe : J2-15, J2-38 et la condition (b) ;
- J2-38 à La lampe, graine 1 ;
- l'écart de J2-51 sur les cellules d'Azur ;
- les bras du § 5.8.

Le cahier envoie ces manques au directeur (§ 7.7, tâche 7 : « un manque revient au directeur avant J2-32 » ;
« s'arrête au directeur avant la première nuit »). Ce ne sont pas des défauts du lot. Mais ils ne sont pas tranchés :
**le lot L ne peut pas aborder la tâche 8 avant l'arbitrage.** Si l'on lit « critère reproduit » comme « seuil
atteint », ces cinq points ne le sont pas, et le verdict serait « renvoyé ». Le lot ne pourrait pourtant rien y
corriger sans arbitrage.

- `npm test` : **1 311 essais, 1 305 réussis, 6 échecs, 0 sauté, 0 à faire, 0 annulé**. Les 6 échecs sont exactement
  la dette nommée (décisions 31, 64 d et 74 b). L'auteur compte 1 310 ; l'écart d'un essai vient du décompte, pas de la
  suite. Le résumé TAP compte 1 297 essais de premier niveau, plus les 14 sous-essais du seul essai de
  tests/ecran-allocations.test.mjs. Aucun échec ne s'ajoute.
- `npm run verifier` passe : « vérification : 174 fichiers, syntaxe correcte ».
- Chaque fichier d'essais neuf précède son code dans l'historique, et je l'ai vu en échec sur l'arbre de son commit.
- Je refais six des mutations publiées par l'auteur, et chacune fait tomber l'essai annoncé. J'en ajoute six à moi : un
  signe, un ordre, deux oublis d'état déclaré et deux autres. Chacune fait tomber au moins un essai.
- Il reste cinq défauts, tous **mineurs** (1 à 5 ci-dessous), et aucun défaut bloquant ni majeur. Le défaut 3 (le prix
  de l'expert divisé à l'horizon, d'où un novice identique à l'expert) touche directement J2-32 et J2-33 : il doit être
  tranché avant les bandes.

## Commandes rejouées

| Quoi | Commande | Résultat |
|---|---|---|
| Suite entière | `contre-l/outils/suite.sh /tmp/contre-j2-l …` : 145 fichiers, un processus chacun, deux à la fois, de 0 à 138 s par fichier (aucun n'atteint le `timeout 175`), charge 0,25 à 6,88 | **1 311 essais, 1 305 réussis, 6 échecs**, 0 sauté, 0 à faire, 0 annulé ; échecs dans coupe, emergence et tresor (les 6 noms de la dette, ci-dessous) |
| Vérificateur | `npm run verifier` | « documents : 6 actes, un épilogue, 23 lieux, tableau des actes à jour ; vérification : 174 fichiers, syntaxe correcte » |
| Essais du lot L dans la suite | `grep '^# ' tests_<f>.test.mjs.tap` | donnees-lieux 18/18, objectifs 21/21, campagne 7/7, expert 17/17, gradient 5/5, scriptes 14/14, journaux-j2 6/6 (65 s, charge 5,26), grandeurs 18/18, verif-contact 7/7, verif-lampe 18/18 ; et, touchés par L : estimateurs 12/12, rivale 27/27, contact 32/32, frontiere 14/14, trame-j2 10/10 |
| Rejeu des neuf journaux de lieu (les graines 2 et 3 ne sont pas rejouées par `npm test`) | `node contre-l/outils/rejeu.mjs /tmp/contre-j2-l tests/donnees/j2-<lieu>-g<n>.json`, n = 1 à 3 | **0 écart** sur 551 + 360 + 360 (Détour), 543 + 482 + 720 (contact), 637 + 720 + 607 (lampe) empreintes de seconde ; issues égales à celles enregistrées |
| Réenregistrement par l'outil de l'auteur | `nice -n 19 node tools/journaux-j2.mjs --lieu lampe --graine 1`, `--lieu detour --graine 2`, `--campagne --graine 1`, `--sortie` dans le bloc-notes, puis `cmp` avec tests/donnees | **les trois fichiers sont identiques octet pour octet** ; lampe g1 gagnée à 6 370 (matière 9,5e-16), Détour g2 perdu à 3 600 (objectifManque), campagne 1 : Éveil 1 410, Détour 5 510, contact perdu à 5 452 |
| Neutralité de la chauffe des objectifs (`chaufferObjectifs`, appelée au premier `chargerLieu`) | dans `mut/`, l'appel de charger.js mis en commentaire, puis `rejeu.mjs` des journaux de graine 1 des trois lieux | **0 écart** sur les trois parties : la chauffe ne change aucune empreinte |
| Pureté de l'expert (état caché, session des estimateurs) | `rejeu-expert.mjs` : rejeu de j2-contact-g1 avec `evaluerExpert` sur chaque organisme vivant tous les 37 tics (294 appels, hors des fins de pouls comprises), et de j2-lampe-g1 tous les 60 tics (107 appels) | **0 écart** d'empreinte : la décision de l'expert ne change pas la partie, même entre deux décisions d'une rivale |
| Allocation de l'étape des objectifs (tâche 2) | `--test-name-pattern='alloue rien hors événements' tests/objectifs.test.mjs`, 9 fois, trois à la fois | **27 sur 27** (contact, lampe, detour), sous charge 3,1 à 3,8 |
| Série R2 « une partie neuve » (décision 74 g) | `--test-name-pattern='une partie neuve' tests/structures-moteur.test.mjs`, 31 fois, trois à la fois | **31 sur 31**, sous charge 3,1 à 3,8 ; pas de rechute |
| Vérification de Premier contact, verdict publié | `node tools/verif-contact.mjs --verdict docs/v2/j2/verif-contact-expert.jsonl docs/v2/j2/verif-contact-novice.jsonl` | code 1 ; **15 manques** nommés ; expert et novice : 0 coupe, 1 merci atteinte (extinction, graine 5) |
| Vérification de Premier contact, parties rejouées | `nice -n 19 node tools/verif-contact.mjs --automate expert --graines 1-1` puis `5-5`, `--automate novice --graines 5-5` puis `3-3` | empreintes finales **égales aux relevés publiés** (1 765 297 636 ; 2 588 321 497 ; 2 588 321 497 ; 740 405 254) ; E, C et merci à −1 ; extinction 5 081, victoire 5 090 (graine 5) ; graine 3 perdue (plus de cœur, 6 733) ; novice graine 5 = expert graine 5 |
| Vérification de La lampe, verdict publié | `node tools/verif-lampe.mjs --verdict docs/v2/j2/verif-lampe-e01.jsonl` ; `--prochain` | code 1 ; manques J2-15, J2-38, b ; J2-33 20/20 [0,839 ; 1], (a) 20/20, (c) 20/20 (18,2), avance0 et avance5400 20/20 ; J2-38 : 1 avant 6 000, 14 victoires, médiane 6 365 ; (b) 0/20, révélé sur 6 ; J2-15 : sansLampe 20 ; `--prochain` : « echec », projection 32,01 |
| Vérification de La lampe, parties rejouées | `nice -n 19 node tools/verif-lampe.mjs --variante complet --graines 7-9`, `prive 1-2`, `force0 1-2`, `--essai e01` | **7 empreintes finales égales** aux lignes publiées ; complet g7 gagné à 5 980 (F6 révélé à 4 302, non tenu), g8 6 370, g9 6 760 (F6 tenu à 4 379) ; aucune annonce, aucune intervention |
| Cause de J2-15, par mon propre relevé | `node contre-l/outils/points.mjs /tmp/contre-j2-l 1` et `4` (Scripté de La lampe, points aux fins de ronde) | graine 1 : points 4, 2, 1 aux tics 1 799, 3 599, 5 399, avec 117, 111 et 116 cellules et une extraction de 343, 281 et 296 ; graine 4 : 4, 2, 1 (115, 158 et 131 cellules). refLieu 2 000, seuil 6. Aucun niveau 1, donc aucune lampe : **la cause publiée (part = 0, extraction < 750) se retrouve** |
| J2-51, part de l'outil | `nice -n 19 node tools/grandeurs.mjs --lieu contact --comparer` | écart seul sur `rivales[2].cellules` (au tic 4 800 : écran 15, monde 28), comme publié |
| Coût de l'expert (J2-43 g), sous charge | `nice -n 19 node tools/perf.mjs --expert contact --executions 1` ; `--expert lampe` | contact : 120 décisions, moyenne **2,10 ms**, pire 5,87 (charge 4,6) ; lampe : 75 décisions, moyenne **6,47 ms**, pire 11,94 (charge 4,6). `valide: false, sousCharge: true` |
| Report de l'expert sur la table du § 2.1 | `node -e` : la formule et les entrées de la section « Tâche 7, seconde partie » (f = 120·c/coût d'une partie, c = 3,35 ms au bas et 8,79 ms au haut) | f = 0,0558 et 0,0977 ; table 12,95 et 37,49 ; total **13,58 au bas et 40,43 au haut** (l'auteur : 40,44, à l'arrondi près ; la ligne du rejeu, +0,050 et +0,121, est reprise du rapport) |
| graineDuLieu | `node -e` sur `graineDuLieu` | (1, 2), (2, 1) et (3, 0) donnent tous 3 546 750 422 ; (5, 3) et (6, 0) donnent tous deux 4 095 569 166 ; (1, 1) et (2, 2) donnent 1 (défaut 5) |

Les six échecs de `npm test`, par leur nom exact (lignes `not ok` de premier niveau) :
- « émergence : une coupe de tronc est contournée s'il existe une boucle (partie de référence, coupe à 420 s, 5 graines) » ;
- « émergence : la coupe d'une vraie boucle est contournée, celle d'un pont ne l'est pas, sur le même instantané (5 graines) » ;
- « émergence : l'exploration sans cible reste clairsemée, graine par graine comme le prototype (boîte ronde sans joueur, 600 s ; pointes du délié dégelées, delieGele = 0) » ;
- « émergence : famine, à +180 s, le tiers lointain survit au plus comme le proche dans chaque graine, et 0,03 au moins sous lui en moyenne (graines 1 à 5) » ;
- la même « (graines 1 à 20) » ;
- « trésor : à deux nutriments, le cœur prélève chacun pour lui-même ; à 600 s, le trésor atteint au moins la base de non-régression prise à 05807ab (graines 1 à 3) ».

## Les essais avant le code

Pour chaque fichier d'essais, `git log` dit son premier commit et le premier commit du code. Puis, sur l'arbre extrait
de ce commit d'essais (`git archive <commit>`),
`timeout 175 nice -n 19 node --test --test-reporter=tap tests/<f>.test.mjs` :

| Fichier | Commit des essais → du code | Vu en échec sur l'arbre des essais |
|---|---|---|
| donnees-lieux | 1fb3eb8 → 5ce94b8 | le fichier tombe à l'import (« does not provide an export named 'verifierNotions' ») |
| objectifs | 402248a → fd8c847 | **21 sur 21** |
| campagne | 4e3a225, montage 47ab6d2 → 786e42b | tombe à l'import (« … 'TAILLE_BLOC_CAMPAGNE' ») |
| expert, gradient | 7eda1a4, montage a26d9eb → e07d6b5 | **16 sur 17** et **5 sur 5** (21 sur 22, comme publié ; reste vert l'essai de l'aide du relevé) |
| scriptes | 3e6c9dc → 50b39ff | **14 sur 14** |
| journaux-j2 | 8e8fdcc → 6f37d8d | **6 sur 6** |
| grandeurs | e698f93, montages da1cfa4 et 90d8060 → 8b30aba | **18 sur 18** (à 90d8060) |
| verif-contact | 2c85326 → e4ffa5d | **7 sur 7** |
| verif-lampe | db711d9 → 017ffb2 ; af34d7b → c5a6a7d | **17 sur 17** ; puis **1 sur 18** (l'essai neuf de la révélation de F6) |

- Les commits de montage (47ab6d2, a26d9eb, da1cfa4, 90d8060) précèdent tous le code. Je les ai lus : ils déplacent
  des positions ou des noms de montage, et ne touchent aucune assertion ni aucun seuil.
- Un montage a changé **dans** le commit du code : l'essai 18 de donnees-lieux, dans 5ce94b8 (défaut 2). Je l'ai rejoué
  sous sa forme de 5ce94b8, sur l'arbre de 1fb3eb8 muni d'un `verifierNotions` vide
  (`--test-name-pattern='colonnes 0 à 5'`) : il **tombe** (AssertionError). L'essai garde donc sa preuve.
- Du code est arrivé avec les essais (défaut 1) : scripte.js et tools/automates/scriptes.mjs dans 3e6c9dc,
  tools/journaux-j2.mjs dans 8e8fdcc. Les petites souches arrivées avec les essais (expert.js +5, aleatoire.js +4,
  naif.js +3, grandeurs.mjs +7, verif-contact.mjs +8, verif-lampe.mjs +17) sont neutres.

## Mutations

Chaque mutation est faite dans la copie `mut/` par `contre-l/outils/mut.sh` : appliquée par `perl`, vérifiée par
`git diff`, les essais nommés lancés (`timeout 175 nice -n 19 node --test`), puis le fichier remis. Les diffs sont dans
`contre-l/mutations/`. À la fin, `git status --short` est vide.

| Mutation | Origine | Fichier | Essais qui tombent |
|---|---|---|---|
| S : V = 1 000·ΔA + ΔR **+** ΔE − prix (le signe de l'entretien) | à moi (signe) | src/jeu/automates/expert.js | expert 4 et 5 (2 sur 17) |
| O : départage de l'acte inversé (`c.acte > d.acte`, Épargner avant Dévorer) | à moi (ordre) | expert.js | expert 6 (1 sur 17) |
| E : le pic de c_A sorti de etatObjectif vers le travail (état non déclaré) | à moi (oubli d'état déclaré) | src/logique/lieux/objectifs.js | objectifs 2 et 3 (2 sur 21) |
| E2 : d0 de « tenir » sorti de etatObjectif vers le travail | à moi (oubli d'état déclaré, second) | objectifs.js | objectifs 6 et 9 (2 sur 21) |
| X2 : la défaite « objectif manqué » du Détour retirée | à moi | objectifs.js | objectifs 8 |
| X5 : garde faible du Scripté de La lampe à 0,7 au lieu de 0,8 | à moi | politique-lampe.js | scriptes 8, 9, 10 |
| X5b : cran franc du Scripté du Détour à 1 au lieu de 2 | à moi | politique-detour.js | scriptes 3 |
| A1 : charger.js sans sansTache | de l'auteur (tâche 1) | charger.js | donnees-lieux 11 |
| A3 : une défaite qui fait aussi avancer la campagne | de l'auteur (tâche 3) | src/jeu/campagne.js | campagne 4 |
| A6 : un gisement vide compté tenu | de l'auteur (tâche 6) | tools/grandeurs.mjs | grandeurs 2 |
| A7a : ticC levé par le drapeau E | de l'auteur (tâche 7) | tools/verif-contact.mjs | verif-contact 1 |
| A7b : seuil de J2-33 à 15 graines | de l'auteur (tâche 7) | tools/verif-lampe.mjs | verif-lampe 5 |

Un détail sur la mutation E. Ce sont les essais de goal() qui la prennent, et non l'essai 18 de l'état déclaré. Dans
cet essai, la reprise par instantané de Premier contact ne verrait pas un pic caché tant qu'Azur ne passe pas sous son
pic dans les 120 tics joués. La garde reste suffisante, puisque les essais 2 et 3 lisent `etatObjectif.pic`. Je le note
pour la contre-épreuve suivante, sans en faire un défaut.

Aucun essai existant n'est refondu par les tâches 1 à 7 (aucun fichier existant de tests/ n'est modifié). Il n'y a donc
pas de preuve par mutation d'un essai refondu à refaire : je refais les mutations publiées par l'auteur.

## Lecture du diff

- **Déterminisme.** Ni `Math.random` ni `Date` dans les fichiers de src/logique touchés (`git diff --name-only 0fa6600 9dcfcae -- src/logique | xargs grep` : rien). L'ordre des boucles est fixe
  (indices, numéros d'organisme). Les preuves sont celles du tableau ci-dessus : les neuf journaux de lieu rejouent à
  l'identique, l'outil de l'auteur réenregistre trois fichiers octet pour octet, la chauffe ne change rien, et l'expert
  appelé hors des fins de pouls ne change rien.
- **Allocations.** `motsDe` (un Float64Array) et `travail()` n'allouent qu'à l'installation du lieu. L'évaluation ne lit
  que des entiers (lieuTenu et lieuPlein, des Int32Array) et `milliemes` divise par dichotomie entière. Les colonnes du
  champ 29 sont écrites dans le Float32Array de la trame. La chauffe-objectifs alloue une fois par processus, au premier
  `chargerLieu`. Les trois essais d'allocation passent 27 fois sur 27 chez moi, sous charge.
- **État caché.**
  - L'état neuf est déclaré : `etatObjectif.pic`, `d0`, `serie` et `etatJ2.lieu` (rang, actes, brèche, pioche,
    marquesOffertes, longueurCible10).
  - `monde.travail.lieuPlein` est écrit par `debits` à chaque tic, avant l'évaluation du même tic (regle.js,
    etapeObjectifs). `lieuTenu` est écrit par `evaluer` juste avant `evaluerObjectif`. Aucun des deux ne passe d'un tic à
    l'autre.
  - Le compteur `compte` de la chauffe est un état de module. Il n'est lu que par `chauffeObjectifs()`, et la chauffe
    est neutre (rejeu ci-dessus).
  - La session des estimateurs (0d08e2f) partage `monde.travail` avec les rivales. Mon rejeu avec l'expert sur les deux
    organismes ne montre aucun effet sur la partie.
- **Essais affaiblis, seuils recalés.** Aucun : aucun fichier existant de tests/ n'est touché. Les montages corrigés
  avant le code ne changent ni assertion ni seuil (je les ai lus). Les valeurs des données des lieux sont celles du § 4
  (je les ai lues dans les quatre JSON). Les notions et aides ouvertes sont celles de la table du § 4.1. refLieu vaut
  2 000 dans les quatre lieux, comme les JSON du cahier.
- **Écarts déclarés, confirmés par lecture et laissés au directeur.**
  - La cible du champ 14 vaut `objectif.n` et non 1 000 (§ 3.5).
  - La fin 6 000 de l'ouvrage n'est pas posée.
  - Une liste d'actes vide vaut « les deux actes » au Détour.
  - goal() peut rendre 1 sans victoire.
  - Le duel a l'id 6, hors de la trame.
  - `creerCampagne` prend `lieux`.

## Verdicts par critère

| Tâche | Critère | Verdict | Constat (mes commandes) |
|---|---|---|---|
| 1 | J2-50 : au plus 3 notions neuves par lieu, phrase, critère, règle ; une 4e refusée | tenu | donnees-lieux 1 et 2 verts dans la suite ; notions des JSON égales à la table du § 4.1 (`node -e` sur les quatre JSON) |
| 1 | J2-50 : notions et aides cumulées de chaque lieu | tenu | essais 3 et 4 verts ; eveil [appel] ; detour + [rendre] ; contact 6 + [rendre] ; lampe 7 + [rendre, garde] |
| 1 | Matière à 1e-12, déterminisme, instantané JSON et copierEtat par lieu | tenu | essai 15 vert ; rejeu des neuf journaux sans écart, matière ≤ 2,6e-15 |
| 1 | Empreinte d'Éveil inchangée | tenu | essai 13 vert ; journaux du J1 verts dans la suite |
| 1 | Décision 61 (actes, observateur, pioche, Traiter d'une rivale, 4 mercis, champ 29) et décision 26 b (sansTache) | tenu | essais 12, 14, 16, 17 et 18 verts ; mutation A1 prise par l'essai 11 |
| 1 | Décision 42 a : plafondActeI 15 porté par les données | tenu | essai 10 vert ; `plafondActeI` 15 dans les quatre JSON |
| 2 | J2-10 (d) : victoire au tic 60, à l'évaluation du tic ≡ 0 qui suit | tenu | objectifs 13 vert dans la suite |
| 2 | goal() de chaque type, fenêtres du Détour, défaite cause 4, victoire 5 510, tenir, ouvrage, Premier contact, estimerAvancement | tenu | objectifs 1 à 17 verts ; X2 prise par l'essai 8 ; S et O (expert) prises ; Détour g1 rejoué gagné à 5 510, g2 et g3 perdus à 3 600 (objectifManque) |
| 2 | État neuf déclaré (pic, d0, serie), déterminisme | tenu | essai 18 vert ; mutations E et E2 prises (essais 2, 3, 6, 9) |
| 2 | Zéro allocation par tic hors événements | tenu | essais 19 à 21 : 27 sur 27 sous charge, trois à la fois |
| 3 | J2-37 sans la page (ordre, graines, état porté, état d'entrée, défaite, [Rejouer]) | tenu | campagne 1 à 5 verts ; mutation A3 prise ; campagne g1 réenregistrée identique |
| 3 | J2-14 (f) | tenu | campagne 6 vert |
| 3 | J2-46 (état de campagne, bloc de 58 octets) | tenu | campagne 7 vert ; écriture et relecture lues (aucune allocation, DataView) |
| 4 | Candidats ≤ 64, valeur V, départage (Dévorer avant Épargner), options, aucune lecture cachée, miroir de J2-03, inerte | tenu | expert 17/17 ; mutations S et O prises ; rejeu avec l'expert sans effet sur la partie |
| 4 | J2-80 : aléatoire et naïf | tenu | gradient 5/5 |
| 4 | J2-43 g : ≤ 5 ms en moyenne, ≤ 20 ms au pire | non vérifiable | hors fenêtre P12 (décision 67), comme l'écrit l'auteur ; sous charge, contact 2,10 ms (pire 5,87) et lampe 6,47 ms (pire 11,94) |
| 5 | Étapes des Scriptés (§ 4.3 à § 4.5), options avance et curiosite | tenu | scriptes 1 à 11 verts ; X5 et X5b prises |
| 5 | J2-52 (part de L), graine 1 des trois lieux | tenu | scriptes 12 à 14 verts |
| 5 | J2-38 graine 1 : Le détour (5 510) et Premier contact (5 430) | tenu | rejeu des journaux de graine 1 : gagnés à 5 510 et à 5 430, 0 écart ; journaux-j2 6 vert |
| 5 | J2-38 graine 1, La lampe : manqué (6 370) | tenu (manque reproduit) | j2-lampe-g1 réenregistré identique : gagné à 6 370, donc ≥ 6 000 ; au directeur par la vérification |
| 5 | J2-45 (part de L) : journaux des graines 1 à 3 et des campagnes 1 à 3 | tenu | 9 journaux de lieu rejoués sans écart ; 3 fichiers réenregistrés identiques |
| 6 | Définitions du § 5.8 sur monde fabriqué (sauf les bras) | tenu | grandeurs 18/18 ; mutation A6 prise ; les bras ne sont pas couverts, comme le dit l'auteur (au directeur) |
| 6 | J2-51, part de l'outil : 0 écart à Éveil, au Détour et à La lampe ; à Premier contact, un écart sur les cellules d'Azur | tenu (écart reproduit) | `--comparer` contact : l'écart seul est `rivales[2].cellules` (écran 15, monde 28 au tic 4 800) |
| 7 | Vérification de Premier contact jouée et publiée ; manquée (0 coupe, 1 merci par extinction, novice = expert) | tenu (manque reproduit) | verdict publié rejoué (15 manques) ; 4 parties rejouées, empreintes égales ; essais 7/7 ; mutation A7a prise |
| 7 | Vérification de La lampe, essai 1 : J2-33, (a), (c) et « Quand avancer » tiennent ; J2-15, J2-38 et (b) manquent ; levier suivant : échec | tenu (manque reproduit) | verdict et `--prochain` rejoués ; 7 parties rejouées, empreintes égales ; cause de J2-15 retrouvée par mon relevé ; mutation A7b prise |
| 7 | Projection du Choix 59 (32,135 avant, 32,01 après) et report de l'expert sur la table du § 2.1 (13,58 à 40,44) | tenu | `--prochain` : 32,01 ; ma propre arithmétique : 13,58 et 40,43 |
| 7 | J2-26 non jouée faute d'essai retenu | tenu | aucun essai retenu (`--prochain` : échec) |
| tous | Essais écrits avant le code, vus en échec | tenu | tableau « Les essais avant le code » ; défauts 1 et 2 (mineurs) |
| tous | `npm test` sans échec hors de la dette ; `npm run verifier` | tenu | 1 311 essais, 6 échecs, ceux de la dette ; verifier passe |

## Défauts

Les numéros sont propres à cette contre-épreuve du lot L.

**Défaut 1 (mineur) : du code est commis avec les essais, et non après eux.**
- Constat : 3e6c9dc, le commit des essais des Scriptés, porte aussi src/interface/automates/scripte.js (222 lignes :
  distances, classes de quantité, suivi des Appels atteints, `appelOuRemplacement`) et tools/automates/scriptes.mjs
  (82 lignes). 8e8fdcc, le commit des essais des journaux, porte l'enregistreur tools/journaux-j2.mjs (102 lignes).
  Aucun des trois fichiers ne change ensuite (`git log 3e6c9dc^..9dcfcae` sur ces trois fichiers : 3e6c9dc et 8e8fdcc
  seulement). Leur logique n'a donc jamais suivi un essai vu en échec contre elle. Les essais tombent bien à 3e6c9dc
  (14 sur 14) et à 8e8fdcc (6 sur 6), mais sur les politiques neutres et sur les fichiers absents. L'auteur déclare
  l'écart pour scripte.js (écart 2 de la tâche 5).
- Reproduction : `git show --stat 3e6c9dc 8e8fdcc`.
- Attendu (§ 8) : des souches neutres dans le commit des essais, puis la logique, en particulier le suivi des Appels
  atteints, que l'écart 3 de la tâche 5 décrit comme une règle.

**Défaut 2 (mineur) : un montage d'essai change dans le commit du code.**
- Constat : l'essai 18 de donnees-lieux (colonnes 0 à 5 du champ 29) passe d'une partie sans commande au journal
  j1-01-g1, dans 5ce94b8, le commit du code. Le seuil (3 mesures) est inchangé. Rejoué sous sa forme de 5ce94b8 sur
  l'arbre d'avant le code, l'essai tombe : la preuve tient, seul l'ordre des commits manque. L'auteur le déclare (écart 2
  de la tâche 1).
- Reproduction : `git show 5ce94b8 -- tests/donnees-lieux.test.mjs`.
- Attendu (§ 8) : le montage corrigé commis avant le code, comme l'auteur l'a fait aux tâches 3, 4 et 6.

**Défaut 3 (mineur, à trancher avant J2-32 et J2-33) : l'expert divise aussi le prix par H/10, et le novice joue les
mêmes parties que l'expert.**
- Constat :
  - evaluerExpert (expert.js, ligne 404) pose `c.prix = s * prix`, avec s = H/10. La matière brûlée de la Morsure
    (50 S) et de la coupe y est donc divisée par 10 à l'horizon 1.
  - Le § 2.2 définit le prix comme « matière brûlée ou donnée, plus 5 S par jeton et par pouls d'immobilisation, plus
    3 S par point d'Humeur perdu ». Seuls ΔR et ΔE y sont « sur H pouls ».
  - Comme ΔR, ΔE et le prix sont tous multipliés par le même s, l'ordre des candidats ne change pas tant que ΔA est nul.
    Le novice rejoue alors l'expert. Mesuré : novice graine 5 = expert graine 5 (empreinte 2 588 321 497), et la
    graine 3 du novice rend l'empreinte publiée de l'expert (740 405 254).
  - L'auteur déclare la règle comme un Choix (tâche 4, « Au directeur » 1) et en publie la conséquence (tâche 7,
    « Au directeur » 2). Elle est déclarée, mais elle va contre la lettre du § 2.2 pour la matière brûlée, et elle retire
    aux bandes de J2-32 (novice 50 à 80 %, expert au moins 90 %) et à J2-33 la différence entre les deux automates.
- Reproduction : `nice -n 19 node tools/verif-contact.mjs --automate novice --graines 5-5 --sortie n5.jsonl` et
  `--automate expert --graines 5-5` : même `empreinteFin`.
- Attendu : le prix pris tel que le § 2.2 le définit (matière brûlée entière ; immobilisation comptée sur les pouls de
  l'horizon), ou bien une forme du novice tranchée par le directeur. Dans les deux cas, J2-32 et la ligne J2-33 privé de
  La lampe se rejouent ensuite.

**Défaut 4 (mineur) : des chiffres publiés viennent de scripts non commis.**
- Constat :
  - Le report de l'expert sur la table du § 2.1 (« node table-expert.mjs 3.35 8.79 ») et le diagnostic qui donne c
    = **8,79 ms au haut** (« script du bloc-notes, non commis ») ne sont pas dans le dépôt. Ce c porte le haut de la
    table à 40,44, au-dessus du plafond de 40.
  - Le relevé Pont/Tronc de la brèche (cause a de Premier contact) et la mesure des points de l'observateur (cause de
    J2-15) sont aussi des scripts du bloc-notes.
  - J'ai refait l'arithmétique de la table (13,58 et 40,43), la cause de J2-15 par mon propre relevé, et le coût de
    l'expert à La lampe sous charge (6,47 ms). En revanche, le 8,79 ms et la classification Pont/Tronc ne se rejouent
    pas depuis le dépôt.
- Reproduction : `git ls-files | grep -c table-expert` rend 0 ; la section « Tâche 7, seconde partie », table du report.
- Attendu (§ 8) : « chaque critère porté avec … la commande qui le rejoue ». Les scripts qui fondent un chiffre envoyé
  au directeur doivent être commis dans tools/, ou le chiffre doit être pris d'une commande du dépôt (par exemple
  tools/perf.mjs --expert lampe : 7,18 ms).

**Défaut 5 (mineur, le cahier l'écrit ainsi, au directeur) : les graines des lieux de la campagne se recouvrent.**
- Constat :
  - `graineDuLieu(g, r) = hash32(g, r)` (§ 4.6 : « hash32(graine, rang) ») ne dépend que de g XOR r. Ainsi (1, 2),
    (2, 1) et (3, 0) donnent tous 3 546 750 422 ; (5, 3) et (6, 0) donnent tous deux 4 095 569 166 ; (g, g) donne 1.
  - Le Détour de la campagne 1 est donc le Détour de graine 1, rejoué : c'est la ligne « detour graine 1 » de mon
    réenregistrement de la campagne 1. Les journaux de campagne ne sont pas indépendants de ceux des lieux.
  - L'auteur le publie (tâche 5, « Au directeur » 3).
- Reproduction : `node -e "import('./src/jeu/campagne.js').then(m => console.log(m.graineDuLieu(1,2), m.graineDuLieu(2,1), m.graineDuLieu(3,0), m.graineDuLieu(1,1)))"`.
- Attendu : un hachage qui mélange ses deux arguments, par exemple hash32(graine, rang + 1, constante) comme le
  propose l'auteur, puis les journaux de campagne réenregistrés. C'est une décision du directeur, puisque le cahier écrit
  hash32(graine, rang).

## Au directeur

1. **Avant la tâche 8 du lot L**, les manques reproduits ici attendent l'arbitrage. Ce sont ceux de la tâche 7 :
   - Premier contact : pas de Pont à couper dans la brèche, l'expert ne mord pas, le Scripté ne coupe pas ;
   - La lampe : J2-15 sans lampe faute de points, J2-38 et (b).
   Mon relevé confirme la cause de J2-15 : 111 à 158 cellules aux fins de ronde, part = 0, extraction sous 750, points
   4 → 2 → 1, jamais 6. Le cahier fixe refLieu à 2 000 dans le JSON de La lampe.
2. **Défaut 3** : à trancher avant tout rejeu de J2-32, des bandes de Premier contact et de J2-33 (le novice ne se
   distingue pas de l'expert).
3. **J2-43 g** : sous charge, La lampe dépasse 5 ms en moyenne (6,47 ms chez moi, 7,18 ms chez l'auteur). Le critère se
   mesure sur Premier contact et duelMiroir, où il passe sous charge (2,10 ms chez moi). Le verdict reste à la fenêtre
   P12.
4. Pour la contre-épreuve suivante : l'essai 18 d'objectifs ne voit pas, à lui seul, un pic de c_A caché (les essais 2
   et 3 le voient). Proposition : ajouter à sa reprise par instantané une Azur qui passe sous son pic.

## Restes

- Copie propre retirée à la fin (`git worktree remove --force /tmp/contre-j2-l`). Les copies jetables (`mut/`,
  `avant/`) sont hors du dépôt.
- Un seul commit dans /home/user/plasmode-j2 : ce fichier, « v2 : contre-épreuve du lot L ».
