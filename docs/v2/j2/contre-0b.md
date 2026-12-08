# Contre-épreuve du lot 0b « structures et observateur » (J2), troisième passage

**Libellé de l'agent : contre-epreuves** (P13, § 0.3 et décision 40 du § 0.8). Cet agent n'a codé aucun des lots 0a, 0b,
R ou E, ni aucune de leurs corrections.

- **Objet** : la branche j2-structures à `fba6e57` (tête qui porte aussi les seconds passages de R et E), avec le rapport
  docs/v2/j2/lot-0b.md, §§ 10 (R2, décision 48), 11 (tâche 4, observateur) et 12 (tâches 5 à 7).
- **Contre-épreuves précédentes** : `1a6d774` (premier passage) puis celle de `6c5c32b` (second passage), toutes deux
  « renvoyé ». Ce document les remplace.
- **Copie propre** : `git worktree add --detach /tmp/contre-j2-0b fba6e57`. Une copie jetable sert à l'historique et aux
  mutations ; une troisième copie, extraite par `git archive fba6e57`, fait tourner `npm test` en boucle pendant R2.
  Toutes sont retirées à la fin.
- **Méthode** : le § 7.1 du cahier. Chaque chiffre ci-dessous vient d'une commande lancée pour cette contre-épreuve.
- **Charge** : la machine a 4 cœurs partagés avec d'autres agents ; toute mesure de temps et tout essai d'allocation est
  **sous charge** (moyenne sur une minute donnée) et n'a pas valeur de verdict de temps.

## Verdict : **renvoyé**

Ce passage a livré ce qui manquait au précédent : l'observateur (J2-14, règle de J2-15), les aperçus (J2-25, premier
passage), les tableaux de l'échange tournant au chargement, les outils et les premiers passages de la tâche 7. Je reproduis
à l'identique tous les chiffres publiés de la tâche 7 et de J2-25, et la plupart des preuves par mutation.

Le lot reste renvoyé, pour trois raisons :

1. **R2 n'est pas tenu** (défaut 1, bloquant). Avec la commande du § 10.1, j'ai **2 échecs sur 60** : un dans chaque
   série de 30. La décision 48 exige 30 sur 30, et la tâche 1 compte un seul échec comme un défaut. Les deux échecs ont
   la même signature que ceux du premier passage : « 267 passes sans événement sur 596 allouent encore après la 300e
   (6144 octets en tout) ».
2. **La règle de J2-15 n'est pas tenue telle que le cahier l'écrit** (défaut 2, majeur). Le surcoût de la lampe ne va pas
   en Entretien. Avec la lampe, l'Entretien est même plus bas que sans elle (−1,73), et le surcoût part en Pertes (+5,33)
   et en Recyclé (+8,00). Le cahier se contredit sur ce point (point d'appel de tissu.js contre ligne Entretien).
   L'auteur l'a porté au directeur (§ 11.5, 1), mais son rapport du § 12 marque pourtant J2-15 (règle) « atteint ».
3. **`npm test` échoue sur 21 essais** à la tête, et non sur les 4 de la dette seulement (défaut 3, majeur). Aucun de ces
   essais n'est dans les fichiers du lot 0b, mais la règle de la décision 31 vaut pour la branche rendue. Deux d'entre eux
   sont J2-04 (a) et (b), un critère que 0b porte avec 0a.

## Verdict par critère porté (§ 7.3)

| Critère | Verdict | Constat (commande) |
|---|---|---|
| R2 (tâche 1, décision 48) : zéro allocation de la passe, 30 fois de suite sous charge, aucun échec | **non reproduit** (défaut 1) | `npm test` en boucle sous `nice -n 19` dans une copie extraite par `git archive fba6e57`. En même temps, 60 fois de suite dans la copie propre : `nice -n 19 node --test --test-name-pattern="une partie neuve" tests/structures-moteur.test.mjs` (la commande du § 10.1). Série 1 (essais 1 à 30, charge 8,8 à 10,9) : **1 échec**, à l'essai 20 (charge 9,10). Série 2 (essais 31 à 60, charge 5,8 à 12,1) : **1 échec**, à l'essai 31 (charge 6,41). Les deux échecs : « 267 passes sans événement sur 596 allouent encore après la 300e (6144 octets en tout) ». |
| R2, part déterministe (`lier`, `--turbo-filter=-lier`) | **tenu** | L'essai « R2 : la passe n'alloue rien après la 300e même quand le moteur ne compile pas la copie des attributs (lier) » passe dans `npm test` (n° 174 de la troisième tranche). |
| Bissection de la décision 48 (§ 10.2) | **non refaite** | La bissection est un moyen ; le critère qu'elle sert (30 sur 30) n'est pas reproduit à la tête. |
| J2-20 (a, b, c) : suivi, sursis D5, Veine en déclin, Anneau | **tenu** | Dans `npm test`, les essais n° 193 à 199 et 213 à 216 de la troisième tranche passent. `git diff --stat 6c5c32b fba6e57 -- src/logique/structures/` ne touche que replis.js : aucune durée de D5 n'a changé. « Rendre l'accepte » reste chez 0a (contre-épreuve précédente). |
| J2-19 (b), R8 : retours des Troncs par vie sous 0,2 | **tenu** | `nice -n 19 node tools/stabilite-structures.mjs --scene obstacle --graines 7,8,9` : Tronc 0,00 (0/27 en lecture stricte). Avec `--scene jeu` : Tronc 0,00 (2/28 = 0,07 en lecture stricte). |
| J2-04, part de 0b : passe de l'organisme 2 au tic ≡ 3, champ 32 rempli et trié, territoires en sortie de passe | **tenu** pour la part de 0b ; J2-04 (a, b) **non reproduit** (0a) | Les trois essais « passes à plusieurs organismes » passent (n° 217 à 219, troisième tranche). J2-04 a et b (tests/ordre.test.mjs:499 et 509) échouent : « des tics ≡ 1 où le contact tue (0) », « des pas de contact (0) ». La scène contact ne fait plus de contact, et ses fichiers sont ceux de 0a. |
| J2-14 (a) : annonce à la fin de r, appliquée à la fin de r + 1 | **tenu** | `nice -n 19 node --test tests/observateur.test.mjs` : 16 sur 16, dont les essais 10 et 11. |
| J2-14 (b) : Poussée dans les 60 derniers tics, même cible ; couloir au \|Qm\| figé | **tenu**, avec un défaut d'essai (défaut 4, mineur) | L'essai 13 passe : il vérifie le \|Qm\| figé dans `qmFige` et la même cible. Mais rien ne vérifie que l'accumulateur lise ce \|Qm\| figé : la mutation C5 survit. Ma sonde (plus bas) montre que le code le fait. |
| J2-14 (c) : matière exacte, journal rejoué, même empreinte | **tenu** | Essais 6, 11 et 12. |
| J2-14 (d) : scalpel (argmax, zone de 3, prélèvement à r + 1, cicatrice 3 × 360) | **tenu** | Essais 5 et 6 ; la mutation C2 (ordre au tic 3 599) est tuée. |
| J2-14 (e) : Vigilance (24 % : 6 points, lampe ; 20 % : 5, rien) | **tenu** | Essai 8. |
| J2-14 (f) : Dévorer porté sur une campagne | **à L** (le cahier le lui donne) | La règle 4 × devoresAPorter, puis 0, est gardée par l'essai 9. |
| J2-14, coût « npm test, 4 s » | **non tenu** (écart signalé par l'auteur) | Le fichier prend 15,4 s, sous charge 5,2. |
| J2-15 (règle) : option `sansIntervention` | **tenu** | Essai 7 ; la branche sans intervention de l'essai 11 joue. |
| J2-15 (règle) : surcoût de la lampe rangé en Entretien | **non reproduit** (défaut 2) | Sonde sur la partie de l'essai 11 (LAMPE, Vigilance de départ 12, même journal, avec et sans intervention), cumuls de l'organisme 1 au tic 4 200, avec moins sans : entretien **−1,725** ; pertes **+5,330** ; recyclé **+7,995** ; 89 cellules sous la lampe. |
| État neuf déclaré (observateur, aperçus), zéro allocation par tic | **tenu** | Mutations M-a, M-c et C3 tuées (table plus bas). `tests/aides/allocations-observateur.mjs` passe par l'essai 16 ; l'essai d'allocation des aperçus passe. tic.test, allocations : échec à `2be33c2`, réussite à `affc7a8` (reproduit). |
| J2-25, premier passage (aperçus) | **reproduit et publié** ; seuil manqué, au directeur | `nice -n 19 node tools/apercus.mjs --graines 1-10` puis `11-20`, `--agreger`. Cas tenus : cran 1, 2, 4 : 0, 3, 14 sur 20 ; Curiosité 0, 1, 2 : 0, 0, 0 ; Garde 0,45, 0,6, 0,8 : 4, 3, 16. Écarts médians −0,34, −0,22, −0,03 ; −0,43, −0,32, −0,28 ; +0,47, −0,21, 0,00. Identique au § 12.3. |
| J2-16, J2-17, J2-18 (b), J2-22 : premiers passages, sans verdict | **relancés, identiques, publiés** (non jugés, § 7.1) | `nice -n 19 node tools/arene.mjs --critere 28 --graines 1-20` : ponts 0,983, 0,985, 1 ; Boucles 0,05, 0,05, 0. `premiers-passages.mjs --cadran` sur 1-5, 6-10, 11-15 et 16-20, `--agreger` : J2-17, −28,6 % (sans coupe) et +45,1 % (avec coupes) ; (b) 1,55 pouls ; 180 coupes sur 180 Ponts. J2-18 (b) : 81 Boucles, vie médiane 470 tics. J2-22 : 3 graines avec α, médiane 4,11 ; `tools/murray.mjs --graines 1-3` donne 4,1126 pour la graine 1. Tout est identique au § 12.3. |
| J2-18 (a, c), J2-19 (a), J2-21 : premiers passages | **relancés, identiques** | `premiers-passages.mjs --scenes --graines 1-10` et `11-20`. J2-18 a : 0,732, 0,807, 0,773. J2-19 a : 0,131, 0,105, 0,049. J2-21 à 4 800 tics : 2, 5 et 4 graines sur 20. Mêmes valeurs que le § 12.3. |
| J2-43d : coût de la passe | **tenu sous charge** (sans valeur de verdict) | `nice -n 19 node tools/cout-structures.mjs --scenes gelose,maille --repetitions 1` (charge 9,8 à 8,2). Gélose de 2 225 cellules : moyenne 0,607 ms, pire 0,846 ms. Maillé au pas 5 : moyenne 3,242 ms, 99e centile 5,609 ms, pire 6,482 ms. Cibles : 1,5 et 5 ; 4 et 10. |
| Options des replis Cadran et Veines (`echangeTournant`, `veines`) | **tenu** | `node --test --test-name-pattern=repli tests/structures.test.mjs` : 5 réussis et **2 échecs** à `0da61d7` (essais 6 et 7), 7 sur 7 à `0a2d52d` et à la tête. M10 (M-d) est tuée. |
| Replis `moyeu` et `etalee` (tâche 6) | **non livrés** (défaut 5, mineur, au directeur) | `appelsReplis({ moyeu: true })` lève une RangeError : aucun point d'appel dans veines.js (0a). `etalee` n'est pas codée. |
| `npm run verifier` | **tenu** | « vérification : 159 fichiers, syntaxe correcte ». |
| `npm test` n'échoue que sur les 4 essais de la dette | **non reproduit** (défaut 3) | Voir la section « npm test ». |

## Tests avant le code (historique, `git log -p` et copie jetable)

| Commit d'essais | Constat au commit d'essais | Commit de code |
|---|---|---|
| `1d596cd` observateur.test.mjs, aide d'allocation | `node --test tests/observateur.test.mjs` : 1 échec à l'import (« does not provide an export named 'OBSERVATEUR' ») | `92256ea` |
| `621e231` apercus.test.mjs, aide d'allocation | 1 échec à l'import (« … 'APERCUS' ») | `2be33c2`, puis `affc7a8` |
| `0da61d7` replis (4 essais neufs) | 5 réussis, 2 échecs (tableaux au chargement ; règle de moyeu) | `0a2d52d` |
| `a1f9597` murray.test.mjs | échec à l'import (tools/murray.mjs absent) | `fd4a9df` |
| (essais existants) tic.test, allocations | À `2be33c2` : 2 échecs (« objets jeunes alloués par le tic : 12432 octets » ; 1 ramassage). À `affc7a8` : 3 sur 3. | `affc7a8` |

Écarts à la règle « écrit avant, commis avant » (défaut 6, mineur) :

- `92256ea`, commit de code, ajoute l'assertion « la lampe coûte du tissu » à l'essai 11 et modifie l'aide `jouer` et
  l'essai 13. L'auteur le dit : l'assertion est écrite après le code, et elle est la **seule** à tuer la mutation M-b.
- Le même commit ajoute `lampe` et `qmFige` aux exclus de tests/etat.test.mjs (notions d'après du J2), comme `contactN`
  et `entaillee` ; c'est une liste d'exclusion élargie, justifiée par la scène du J1 sans observateur.
- `2bca9f5` corrige le dessin de l'essai de Murray avant le code, mais après l'avoir vu échouer avec le code ; les
  assertions ne changent pas (diff lu).
- `0e2d4f1` change la scène d'un essai des aperçus avant le code ; les assertions ne changent pas (diff lu).

## Preuves par mutation (copie jetable à `fba6e57`, chaque fichier rendu après)

| Mutation | Essais lancés | Résultat |
|---|---|---|
| M-a (auteur) : accumulateurs cachés (propriété non énumérable de `etatJ2.observateur`) | observateur.test | **tuée** : 15 réussis, 1 échec (n° 14, état déclaré) |
| M-b (auteur) : lampe débranchée de `facteurEntretien` (regles.js) | observateur.test, motif « laborantin » | **tuée** : 1 échec (n° 2, partie jouée, assertion ajoutée après le code) |
| M-c (auteur) : état des aperçus dans `monde.travail` | apercus.test | **tuée** : 5 réussis, 2 échecs (champ 29 ; état déclaré) |
| M-d (auteur, M10) : arête de la direction d toujours rangée chez la cellule i (replis.js) | structures.test, motif « repli » | **tuée** : 6 réussis, 1 échec (veine coudée) |
| C1 (signe) : extraction `s − sol[a]` au lieu de `sol[a] − s` (observateur.js, `accumuler`) | observateur.test | **tuée** : 3 échecs (extraction, gains, laborantin pas à pas) |
| C2 (ordre) : au tic 3 599, l'annonce avant le prélèvement (`finDeRonde`) | observateur.test | **tuée** : 1 échec (n° 6) |
| C3 (oubli d'état déclaré) : `monde.lampe = new Uint8Array(N)` au lieu de `champ(monde, 'lampe', …)` | observateur.test ; etat.test ; modele.test | observateur.test : **16 sur 16, survit**. **Tuée** par etat.test (1 échec, n° 10 : l'exclu `champs.lampe` doit exister). modele.test : 3 sur 3. |
| C4 (signe) : Curiosité 1 `(Xc − X1)` au lieu de `(X1 − Xc)` (apercus.js, `noyau`) | apercus.test | **tuée** : 1 échec (n° 2) |
| C5 : l'accumulateur ignore le \|Qm\| figé (`s += q` au lieu de `s += f >= 0 ? f : q`) | observateur.test | **survit** : 16 sur 16 (défaut 4) |

Sonde de C5 (fichier provisoire dans la copie jetable, retiré ensuite) : sur le monde dessiné du scalpel, une passe de
`accumuler` donne 124, 22, 93, 31 et 22 sans arête figée, et 0 partout quand `qmFige` vaut 0. La sonde passe sur le code
et échoue sous C5 : le comportement existe, mais aucun essai du lot ne le garde.

## Lecture du diff (`git diff ccbe6de 38b3286 -- src tests tools`)

- **Déterminisme** : ni `Date`, ni `Math.random`, ni `performance` dans observateur.js, apercus.js ou replis.js. Les
  départages sont fixés : la structure par rang de type puis par numéro, la puce par indice, l'octant par numéro, le tas par
  la clé distance·N + cellule. Les lots R et E (`82a647a` à `fba6e57`) ne touchent aucun fichier de 0b.
- **État caché** : l'état de l'observateur est dans `etatJ2.observateur`, avec les champs `lampe` et `qmFige` et le compte
  `sorti` ; les aperçus sont dans le champ d'organisme `apercus`. La fonction `departOnde` de l'échange tournant garde dans
  sa fermeture `vus`, `pile` et un compteur `marque`. Ce sont des tampons de travail : le résultat ne dépend que de
  l'égalité `vus[q] === marque` dans un même appel. Ce n'est pas un défaut.
- **Allocations** :
  - `figerCouloir` crée un tableau `chemin` au départ d'une Poussée, une fois par Poussée, au tic qui suit son événement.
    C'est hors de la lettre « tampons alloués au chargement » (remarque, sans essai qui échoue).
  - `prelever` et `annoncerScalpel` allouent à leurs événements, ce qui est permis.
  - `prechaufferApercus` alloue une fois par processus.
- **Écart de lecture** : la part visible de la Vigilance compte toutes les cellules, sans retirer les zones cachées
  (§ 3.10.10). À l'acte I, `zonesCachees` est vide (§ 4.5) : sans effet pour l'instant.
- **Tests affaiblis ou seuils recalés** : aucun trouvé. Les modifications de tests sont listées plus haut.
- **Fichiers de 0a touchés** : regles.js (`installerObservateur`, `facteurTerritoireEtLampe`, `installerApercus`). Ils
  sont dits au rapport, §§ 11.1 et 12.1.

## `npm test` et `npm run verifier`

- `nice -n 19 node --test` sur les 117 fichiers de `npm test`, en trois tranches de moins de 3 minutes (charge 4,1 à
  9,4) : **1 005 essais, 984 réussis, 21 échecs**, 0 sauté, 0 à faire.
  - Les 4 de la dette (décision 31) : coupe d'une vraie boucle ; famine, graines 1 à 5 et 1 à 20 ; trésor à deux
    nutriments.
  - 14 hors du lot 0b, déjà au § 10.5 : contact J2-01 a, b, c, d et f ; souche touchée ; instantané au contact ; J2-08 h ;
    marques, faits 17 et 5 (deux essais) ; J2-04 a et b ; adaptateur ; pilote.
  - 3 nommés par les lots R et E, en attente de 0a : fantôme de carte, champ 30 ; rivales au tic ≡ 2 ; duelMiroir
    `sansTache`.
  - Aucun échec dans les essais des fichiers du lot 0b.
- `nice -n 19 npm run verifier` : « vérification : 159 fichiers, syntaxe correcte ».

## Défauts

1. **Bloquant — R2 n'est pas à 30 sur 30** (tests/structures-moteur.test.mjs, src/logique/structures/).
   - **Reproduction** : extraire `git archive fba6e57` dans une autre copie, y faire tourner
     `while :; do nice -n 19 npm test; done`, puis lancer 30 fois de suite dans la copie de travail
     `nice -n 19 node --test --test-name-pattern="une partie neuve" tests/structures-moteur.test.mjs`.
   - **Constat** : 2 échecs sur 60 (essais 20 et 31), tous deux « 267 passes sans événement sur 596 allouent encore après
     la 300e (6144 octets en tout) ». C'est la signature des 3 échecs sur 30 publiés au second passage. Le § 10.4 n'en
     voyait aucun sur 180 parties.
   - **Attendu** : 0 échec sur 30, deux fois (décision 48). Proposition : chercher la fonction remise à plus tard par
     `--trace-concurrent-recompilation` sur une partie qui échoue (la signature est stable : 267 passes, 6 144 octets),
     comme pour `lier`, et la garder par un essai `--turbo-filter=-<fonction>`.
2. **Majeur — surcoût de la lampe hors de la ligne Entretien** (src/logique/observateur.js, src/logique/regles.js).
   - **Reproduction** : la partie de l'essai 11 de tests/observateur.test.mjs, jouée avec et sans `sansIntervention` sur
     le même journal jusqu'au tic 4 200.
   - **Constat** : avec moins sans, entretien −1,725, pertes +5,330, recyclé +7,995. Le § 3.10.11 et J2-15 rangent ce
     surcoût en Entretien (E_avec − E_sans) ; le § 3.11 le fait passer par `facteurEntretien`, dans l'étape du tissu
     (dépérissement). Le cahier se contredit donc, et l'auteur l'a dit au directeur (§ 11.5, 1). Le § 12 du rapport cote
     pourtant J2-15 (règle) « atteint ».
   - **Attendu** : l'arbitrage du directeur, puis une règle et un essai qui le suivent. La proposition de l'auteur (J2-15
     lit Pertes et Recyclé de la branche) ou un cumul `entretienLampe` (0a).
3. **Majeur — `npm test` échoue sur 21 essais à la tête de la branche** (décision 31).
   - **Reproduction** : la section « npm test ».
   - **Constat** : 17 échecs hors de la dette. Aucun n'est dans un fichier de 0b ; ils viennent de la fusion de 0a, de R,
     de E et de P à `ccbe6de` et des seconds passages de R et E. Parmi eux, J2-04 (a, b), que 0b porte avec 0a.
   - **Attendu** : les 4 de la dette au plus. Proposition : les renvoyer à 0a, R, E et P comme le dit le § 10.6, 3, et
     rejouer J2-04 quand la scène contact refera du contact.
4. **Mineur — la lecture du \|Qm\| figé par l'accumulateur n'est gardée par aucun essai** (tests/observateur.test.mjs,
   essai 13).
   - **Reproduction** : la mutation C5 laisse observateur.test à 16 sur 16.
   - **Attendu** : une assertion de J2-14 (b) sur l'accumulateur, par exemple la sonde plus haut. `qmFige` imposé sur une
     empreinte dessinée : les sommes suivent le \|Qm\| figé.
5. **Mineur — replis `moyeu` et `etalee` non livrés** (src/logique/structures/replis.js).
   - **Reproduction** : `appelsReplis({ moyeu: true })` lève une RangeError ; `grep -n etalee src/logique/structures/*.js`
     ne rend rien.
   - **Constat** : le premier passage de J2-18 (a) est sous 0,8 sur la référence et l'obstacle, et (b) donne 470 tics,
     sous 900. Le repli de J2-18 est la règle de moyeu, et L en aura probablement besoin.
   - **Attendu** : l'arrêt du directeur sur le point d'appel `masqueDescente` proposé (§ 12.5, 6) ; `etalee` codée ou
     dispensée par écrit.
6. **Mineur — un essai écrit après son code, dans le commit de code** (`92256ea`).
   - **Constat** : l'assertion « la lampe coûte du tissu », seule à tuer M-b, est entrée avec le code. L'aide `jouer` et
     l'essai 13 sont modifiés dans le même commit.
   - **Attendu** : essais commis avant le code (§ 8). Ici, la preuve par mutation est faite et reproduite.
7. **Mineur — coût de J2-14** : le fichier prend 15,4 s sous charge, pour un coût de 4 s au cahier. L'auteur l'a
   signalé (§ 11.4, 1) ; aucun seuil n'est recalé.

## Au directeur (constats et propositions de la contre-épreuve)

1. **R2** : la signature des échecs (267 passes, 6 144 octets) ne bouge pas d'un passage à l'autre. Elle se présente
   environ une fois sur 30 sous `npm test` en parallèle. Proposition : le lot 0b la poursuit comme il a poursuivi `lier`,
   sans relâcher l'assertion.
2. **J2-15** : trancher la ligne du surcoût de la lampe (défaut 2) avant la batterie de L.
3. **J2-04 (a, b)** : à rejouer à la contre-épreuve de 0a ou de L, quand la scène contact refera du contact.
4. Les premiers passages de J2-16, J2-17, J2-18 (b) et J2-22 sont publiés (§ 12.3) et reproduits à l'identique. Je ne
   les juge pas (§ 7.1).
