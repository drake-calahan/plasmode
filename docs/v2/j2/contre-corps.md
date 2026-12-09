# Contre-épreuve du lot corps (0a, 0b, R et E sur j2), stabilisation du 08/12 au soir

Agent : **contre-epreuves** (P13, cahier du jalon 2, § 0.3 et § 0.8, décision 40). Il n'a codé aucun des lots 0a, 0b, R
et E.

- Branche jugée : **j2 à 8eefa77**. Commits jugés : `git log --first-parent e1299c1..8eefa77`, soit la fusion de
  j2-structures (b05bef2) et les 52 commits qui la suivent, jusqu'à 8eefa77.
- Portée : les critères portés des § 7.2 à § 7.5, lus avec les décisions 52 à 62 (§ 0.10).
- Copie propre : `git worktree add --detach /tmp/contre-j2-corps 8eefa77`. Deux autres copies jetables ont servi, au même
  commit :
  - `/tmp/contre-j2-corps-bis`, pour rejouer chaque commit d'essais sur son propre code, puis comme charge (`npm test` en
    boucle) pendant la série R2 ;
  - `/tmp/contre-j2-corps-mut`, pour les mutations et pour l'attribution au pavage. Chaque fichier y est remis par
    `git checkout` après l'essai.
- Les scripts sont dans le scratchpad de la session (`contre-corps/`) :
  - `suite.sh` lance `npm test` en six tranches ;
  - `muter.sh` applique une mutation par `perl`, vérifie que le fichier a changé, lance les essais et remet le fichier ;
  - `pavage.sh` remet le pavage parti de x = 0 dans la copie mut et rejoue les essais tombés ;
  - `mesures.sh` lance desopt, alloc, percee et le biais ;
  - `r2.sh` lance la série R2 sous charge ;
  - `empreinte.mjs` relève l'empreinte et un haché des pistes du joueur.
- **Toutes les mesures sont sous charge.** La machine cloud a 4 cœurs partagés ; tout tourne sous `nice -n 19`, et
  `uptime` relève une charge de 0,3 à 7,1. Aucun temps de ce document n'a valeur de verdict.

## Verdict : **renvoyé**

Le rapport de l'auteur est exact sur tout ce que j'ai rejoué :
- la suite donne les **mêmes 14 échecs**, nom pour nom ;
- chaque essai neuf échoue sur le code d'avant et passe sur le sien ;
- les refontes de J2-06 et de la marque de perf.mjs sont prises par leurs mutations ;
- desopt donne 0 et le budget d'allocation est tenu sur contact et duelMiroir ;
- la sauvegarde figée se refait octet pour octet ;
- les structures sont identiques avant et après la décision 60.

Mes trois mutations (un signe, un ordre, un oubli d'état) sont toutes prises. Le lot n'est pourtant pas rendu :

1. **`npm test` échoue sur 14 essais, dont 10 hors de la dette** (décision 31). Chacun a une cause nommée, sauf
   tresor-croissance : sa cause est mal établie (défaut 5).
2. **Des critères portés restent manqués** :
   - J2-01 c, J2-02 a (décision 55, au directeur) ;
   - J2-01 d, refondu vert, mais vide : il ne peut pas échouer sur la règle qu'il porte (défaut 3) ;
   - J2-29, avec le fait 9 ;
   - la ligne Éclaireuse de la décision 45 ;
   - la règle de J2-15, que la décision 58 n'a fait reprendre par aucun essai ;
   - les deux assertions de J2-05 sans essai.
3. **Deux essais de la décision 60 sont intermittents sous charge** (défaut 4). La décision elle-même (« ne rien
   allouer quel que soit l'état du compilateur ») n'est pas tenue, et l'auteur le dit.

## Commandes rejouées

| Quoi | Commande | Résultat |
|---|---|---|
| Suite entière | `contre-corps/suite.sh` : `find tests -name "*.test.mjs"` (133 fichiers, dont tests/apres-0a/), six tranches, `nice -n 19 node --test --test-reporter=tap`, de 31 à 94 s par tranche, charge 0,3 à 4,2 | **1 136 essais, 1 122 réussis, 14 échecs, 0 sauté, 0 à faire, 0 annulé.** Ce sont les 14 noms de l'auteur (liste plus bas). |
| Vérificateur | `npm run verifier` | « documents : 6 actes, un épilogue, 23 lieux, tableau des actes à jour ; vérification : 165 fichiers, syntaxe correcte » |
| J2-43 b, désoptimisations | `nice -n 19 node tools/desopt.mjs --scene contact\|duelMiroir --tics 6000` | contact : 0 ; duelMiroir : 0 désoptimisation après le tic 1 000. |
| J2-43 b, allocation | `nice -n 19 node --expose-gc tools/alloc.mjs --scene contact\|duelMiroir --chauffe 2000 --tics 5000 --profil 0` | contact : 8 424 octets pour un seuil de 18 732 ; duelMiroir : 1 832 octets pour un seuil de 16 484. 0 ramassage, **tenu**. |
| J2-02 a | `nice -n 19 node tools/percee.mjs --json` | **0 percée sur 20** (force 0, r0 1, kC 0,1, souche 2, paroi 1). Contact entre les tics 190 et 276, toujours en x = 29 ou 30. |
| J2-42 (publication) | `nice -n 19 node tools/puits-seuil.mjs --graines 1-3 --tics 6000` | \|écart[S]\| de 6,9e-11 S au plus, 0 partie au-delà de 0,1 S. 3 graines seulement, pas 20 : le calcul n'a pas changé depuis la contre-épreuve de 0a (b96daae), qui avait rejoué les 20. |
| J2-19 b (R8) | `nice -n 19 node tools/stabilite-structures.mjs --scene jeu\|obstacle --graines 7,8,9` | Troncs, lecture stricte : **0,07** (2/28, jeu) et **0,08** (2/25, obstacle), pour un seuil de 0,2. |
| Biais (décisions 44 et 53) | `nice -n 19 node tools/biais-position.mjs --graines 1-50` | p(ouest) = 0,46 [0,33 ; 0,596]. C'est le chiffre de contre-0a.md sur les mêmes graines : la scène du biais n'a pas changé. |
| Structures identiques (décision 60) | `node contre-corps/empreinte.mjs <copie> 3\|7` à e9f5f99 (avant la décision 60) et à 8eefa77 | Empreinte de la partie et haché des pistes du joueur égaux aux tics 1 000, 2 000 et 3 000, graines 3 et 7. |
| Sauvegarde figée (décision 53) | `git archive 60dcf09` dans le scratchpad, puis `node tools/figer-sauvegarde-j1.mjs <code J1> <journal de cdef3f0^> <sortie>` et `cmp` contre `cdef3f0^:tests/donnees/sauvegarde-j1-eveil.plsm` | **Identique** octet pour octet (170 244 octets, versionEtat 1). L'outil fait ce qu'il dit. |
| Attribution au pavage (décision 53) | `contre-corps/pavage.sh` : blocAxe et nombreBlocsAxe ramenés au pavage parti de x = 0 dans la copie mut, essais rejoués | Cœur repu, coupe de tronc, délié, exploration et J1-04a passent tous **verts**. tresor-croissance et versionEtat 1 restent rouges (défaut 5). |
| Série R2 | `contre-corps/r2.sh` : R2 « une partie neuve… » et les deux essais isthmes et cheminsChanges de la décision 60, 60 fois de suite, avec `npm test` en boucle dans la copie bis | Voir « Série R2 sous charge » plus bas. |

Les 14 échecs, identiques à la liste de l'auteur :
- Dette du J1 (décision 31) :
  - « émergence : la coupe d'une vraie boucle… (5 graines) » ;
  - les deux famines (graines 1 à 5, puis 1 à 20) ;
  - « trésor : à deux nutriments… (graines 1 à 3) ».
- Pavage centré (décision 53), régressions publiées : cœur repu, J1-04a à 3 organismes, coupe de tronc contournée,
  délié de la contre-épreuve, exploration clairsemée.
- Autres causes :
  - restaurerPartie versionEtat 1 (accusFlux) ;
  - tresor-croissance (cause à établir, défaut 5) ;
  - J2-01 c (décision 55) ;
  - décision 45, ligne Éclaireuse ;
  - marques, fait 9 (nom du compte).

## Verdict par critère porté

### Lot 0a (§ 7.2)

| Critère | Verdict | Constat |
|---|---|---|
| J2-01 a, b, e, f ; souche touchée ; instantané | tenu | Verts. Ma mutation S1 (signe de l'excès, `Nj + R`) en fait échouer 5 : b, c, f, la grille et le suivi J2-02 b. La tenue nulle (M2bis) fait échouer a et c. |
| J2-01 c | **non reproduit** | Rouge : « le bord capillaire a perdu 0 cellules en 10 pouls », pour un seuil de 10. La grille de la décision 55 est au directeur. |
| J2-01 d (refondu, décision 55) | **non reproduit** | Vert, mais **vide**. Sous la mutation M2 (tenue nulle, `R = 0`), il reste vert (1 réussi, 0 échec) : il ne détecte pas une tenue supprimée. L'auteur le mesure aussi : la veine imposée n'est jamais au contact. Défaut 3. |
| J2-02 a | **non reproduit** | 0 percée sur 20 au point du cahier. La grille de 49 points n'est pas rejouée ici. |
| J2-02 b, fonction de relevé | tenu | Les 8 essais « J2-02 b » sont verts ; S1 fait échouer le suivi sur la scène contact. |
| J2-04 | tenu | 4 essais verts dans la suite. |
| J2-05 | **non reproduit en entier** | 6 essais verts. Les deux assertions sans essai de la contre-épreuve d'avant restent sans essai : `grep "rallum\|60 tics avant" tests/poussee.test.mjs` ne trouve rien. Défaut 6. |
| J2-06 (refondu, décision 54) | tenu | rendre.test : 11 sur 11. Les mutations R1 à R5 de l'auteur, rejouées, sont toutes prises : R1 (recyclage 0,75) 6 échecs ; R2 (τM 5) 3 ; R3 (recyclage du tissu 0,65) 2 ; R4 (tauTissu 6) 1 ; R5 (mMort 0,1) 2, dont « sans mort ». Réserve sur l'aperçu : défaut 10. |
| J2-08 a à h | tenu | 9 essais verts. |
| J2-09 | tenu | 7 essais verts. |
| J2-10 a à d | tenu | 11 essais verts. La mutation O de la décision 56 n'est pas rejouée ici ; contre-0a.md l'avait vue prise. |
| J2-11 a, b | tenu | 12 essais verts. |
| J2-13 | tenu, avec un reste | 9 sur 9. L'essai du scalpel est rouge à b05bef2 (la fusion) et vert à d1832c3 : le double compte « sorti » est bien levé. Reste sans essai : J2-13 au tic qui suit une mort par contact (défaut 6). |
| J2-42 | tenu | Publication : 3 graines rejouées, voir plus haut. |
| J2-43 a, b sur les scènes ; f | tenu pour b | desopt 0 et 0 ; allocation tenue. Réserve : défaut 13 (le monde de duelMiroir meurt pendant la mesure). (a) et (f) sont des temps : non vérifiables hors de la fenêtre P12. |
| J2-44 | tenu | trame-j2 et frontiere verts, dont l'essai neuf du point d'appel masqueDescente. |
| Décision 52 (souche par défaut) | tenu | L'essai de duelMiroir est rouge à ad9114d et vert à be9953e. |
| Décision 53 (pavage centré, enregistrements) | tenu en partie | Les cinq régressions viennent bien du pavage (attribution reproduite). Le journal j1-01-g1 passe. La sauvegarde est refaite à l'identique. tresor-croissance n'est pas examiné un par un : défaut 5. |
| Décision 57 (aperçu de Rétracter) | tenu | apercu-retracter.test est rouge à 347d7fe (2 échecs) et vert à 1fc5db4. |
| Décision 58 (masqueDescente) | tenu ; J2-15 non | masque-descente.test est rouge à 3a7182f et vert à 26e6ef0. La lecture de J2-15 qu'elle fixe n'est reprise par aucun essai : défaut 6. |
| Décision 59 (J2-43 b) | tenu | desopt 0 ; allocation tenue. Ma mutation E1 (la sélection n'est pas refaite après restauration) fait tomber l'essai gardien de fcfa854. |

### Lot 0b (§ 7.3)

| Critère | Verdict | Constat |
|---|---|---|
| J2-04, passe de l'organisme 2 | tenu | Essais verts. |
| J2-14 | tenu | 11 essais verts, dont J2-14 c et d après la levée du double compte (d1832c3). |
| J2-15 (règle) | **non reproduit** | La décision 58 fixe la lecture (différence Pertes + Recyclé avec et sans lampe). Aucun commit depuis 443dd5f ne touche tests/observateur.test.mjs ni observateur.js pour elle (`git log e1299c1..HEAD -- tests/observateur.test.mjs src/logique/observateur.js`). Défaut 6. |
| J2-19 b | tenu | 0,07 et 0,08, pour un seuil de 0,2. |
| J2-20 a, b, c | tenu | Essais verts. |
| J2-43 d | non vérifiable | C'est un coût de passe : un temps, hors de la fenêtre P12. |
| R2 et décision 60 | **non reproduit** | Chaque paire essai puis code est reproduite (voir l'historique). Les structures sont identiques. Mais l'essai isthmes de la décision 60 échoue sous charge à la 2e reprise de ma série, et cheminsChanges une fois à 5c16122. Défaut 4. |
| J2-16, J2-17, J2-18 b, J2-22 (premier passage) | non jugés | Décision 22. |
| J2-18 a, J2-19 a, J2-21, J2-25 (premier passage), options des replis | non rejoués | Fichiers et outils non touchés par les commits jugés, hors des tableaux de la décision 60, dont les structures sont identiques. apercus.test est rouge à d1832c3 et vert à 65208f3 (blocs au pavage centré). |

### Lot R (§ 7.4)

| Critère | Verdict | Constat |
|---|---|---|
| Décision 44 : toutes les rivales au tic ≡ 2 (mod 10), sur l'état figé | tenu | rivale.test : les deux essais de la décision 44 sont rouges à 346bfac. Celui du tic est vert à 93fbd5d, celui de sansTache à 0ea5be7. Ma mutation O1 (chaque rivale agit aussitôt après sa décision) fait tomber « deciderRivales — échéances, puis toutes les décisions sur l'état figé, puis les actions dans l'ordre des indices ». |
| perf-j2.test refondu (marque de rivale) | tenu | Rouge à 346bfac, vert à 93fbd5d. La mutation de l'auteur (ancienne règle `(2·o) mod 10 === r` dans marquesTic) le fait échouer. |
| J2-10 e, J2-11 (restriction), J2-12 (sauf a sur Premier contact) | tenu | Essais verts (rivale, azur, estimateurs : 46 essais, 0 échec hors mutation). |
| J2-12 g, J2-43 c | non vérifiable | Un temps, dans la fenêtre P12 (contre-r.md). |

### Lot E (§ 7.5)

| Critère | Verdict | Constat |
|---|---|---|
| J2-27 b, c, d ; J2-28 ; J2-62 b (le calcul) | tenu | alleles-*, expression, pioche et apercus-cartes sont verts. L'essai du champ 30 (décision 47) est rouge à 0ea5be7 et vert à 5967717. |
| J2-29 | **non reproduit** | marques.test, fait 9 : rouge. Le code lit evolution.exploration, l'essai pose evolution.exploratrice. Défaut 7. |
| Décision 62 | tenu | L'essai de l'expression en attente (d30b250) est vert ; la mutation de l'auteur, « finie » retiré de la garde, le fait échouer avec un autre (2 échecs). alleles-detritus.test échoue à b3f437f (export absent) et passe à 39c66ba. La mesure des 20 graines du Charognard n'est pas rejouée. |

## Les essais précèdent-ils le code ?

Chaque essai a été lancé sur son propre commit, puis sur le commit de code qui le suit (copie bis).

| Essai | Code | Sur l'essai | Sur le code |
|---|---|---|---|
| ad9114d (contact, duelMiroir) | be9953e | 1 échec | vert |
| 3a7182f (masque-descente) | 26e6ef0 | 2 échecs | vert |
| 347d7fe (apercu-retracter) | 1fc5db4 | 2 échecs | vert |
| 346bfac (perf-j2, refondu) | 93fbd5d | 1 échec | vert |
| rivale.test, décision 44 (déjà rouge) | 93fbd5d, puis 0ea5be7 | 2 échecs | 1 échec, puis vert |
| apercus-cartes, champ 30 (déjà rouge) | 5967717 | 1 échec à 0ea5be7 | vert |
| b3f437f (alleles-detritus) | 39c66ba | échec du fichier | vert |
| 1aac63b (isthmes, cheminsChanges) | a79825e | 2 échecs | 8 sur 8 |
| 3e07169 (distancesSites, boucles, Empreinte) | b085ac7 | 3 échecs | 11 sur 11 |
| bbc8235 (etatSites) | e1985c1 | 1 échec | 12 sur 12 |
| 6c12416 (couperTroncons) | 32d25eb | 1 échec | 13 sur 13 |
| a2dfa13 (suivre, reconnaitre) | 5c16122 | 2 échecs | 14 sur 15 (cheminsChanges rouge, sous charge : défaut 4) |
| matiere-acte1 (déjà présent) | d1832c3 | 1 échec à b05bef2 | vert |
| apercus.test (déjà présent) | 65208f3 | 1 échec à d1832c3 | vert |

Les commits sans essai à eux ne changent aucun code exécuté :
- ab5cf3b, 47354d4 et d545060 : `git show -U0 <c> -- src` ne montre que des commentaires (un commentaire de fin de ligne
  dans corps.js) ;
- 145ef23 : des outils de mesure seulement (percee --grille, reglage-contact.mjs) ;
- cdef3f0 : des enregistrements, plus l'outil qui les refait.

Dans le commit de fusion b05bef2, seul tests/etat.test.mjs change côté essais (`git show --cc b05bef2 -- tests`) : les
exclusions des deux côtés sont gardées.

## Mutations

| Mutation | Fichier | Essais lancés | Résultat |
|---|---|---|---|
| R1 à R5 (auteur, J2-06 refondu) | parametres.js | rendre.test | prises : 6, 3, 2, 1, 2 échecs |
| M2 (auteur, tenue nulle) | contact.js:167 `R = 0 * r0…` | J2-01 d seul | **non prise** (vert) ; sur tout contact.test : a et c tombent |
| P1 (auteur, ancienne marque de rivale) | tools/perf.mjs | perf-j2 « décision de rivale » | prise |
| X1 (auteur, d30b250, « finie » retiré) | evolution/expression.js:151 | expression.test | prise (2 échecs) |
| **S1, signe** (à moi) : `exces = Nj + R` | contact.js:170 | contact.test | prise : 5 échecs (J2-01 b, c, f, grille, suivi J2-02 b) |
| **O1, ordre** (à moi) : chaque rivale applique son action dès sa décision, avant la décision des suivantes | rivales/rivale.js:558 | rivale, azur, estimateurs | prise : « deciderRivales — échéances, puis toutes les décisions sur l'état figé… » |
| **E1, oubli d'état** (à moi) : la sélection du joueur (déduite des pistes, gardée dans le travail) n'est plus refaite après une restauration | structures/installation.js:60 | trame-structures, jumelle, trame-j2 | prise : l'essai de fcfa854 (« une partie restaurée au milieu d'un pouls publie au premier tic les champs 15 et 4… ») et versionEtat 1 |
| E2 (à moi) : la même chose après une copie dans la jumelle | structures/installation.js:61 | trame-structures, jumelle, trame-j2, apercus-cartes | non prise : seul versionEtat 1, déjà rouge, tombe. Sans effet aujourd'hui, car aucune trame n'est écrite d'une jumelle (défaut 11). |

## Série R2 sous charge (décision 60)

Le script `r2.sh` enchaîne 60 lancements de trois essais de structures-moteur :
- « une partie neuve : la passe alloue au plus 1 Kio… » (R2 du § 0.2) ;
- « … quand aucun compilateur ne compile isthmes » ;
- « … quand aucun compilateur ne compile cheminsChanges ».

Pendant ce temps, `npm test` tourne en boucle dans la copie bis, et la charge reste de 3,3 à 7,1.

Résultats sur 60 reprises :
- **R2 « une partie neuve »** : 60 sur 60, soit deux séries de 30 tenues.
- **cheminsChanges** : 60 sur 60 dans cette série. Il a pourtant échoué une fois, sous charge, dans le fichier entier à
  5c16122.
- **isthmes** : **58 sur 60**. Il échoue aux reprises 2 (charge 6,63) et 36 (charge 6,39), avec la même signature les
  deux fois : « 225 passes sans événement sur 264 allouent encore après la 300e (12256 octets en tout) ».

Cet essai est dans `npm test` : la suite peut donc échouer hors de la dette sans aucun changement de code (défaut 4).

## Lecture du diff (b05bef2..8eefa77, src/ et tools/ : 33 fichiers, +603 −187)

- **Déterminisme.** Ni Date, ni Math.random, ni ordre d'itération neuf.
  - entierEtat (structures/etat.js) lit les mots de 16 bits d'un Float64 selon le boutisme détecté au chargement
    (PETIT_BOUT). Le résultat ne dépend donc pas de la machine, et une valeur hors de 0 à 2^30 − 1 retombe sur la lecture
    directe.
  - signerLiaison calcule la dérive et la signature du cache. tableau ne l'atteint que si nLp > 0 (le `return` sur
    `nt < 2 || nLp === 0` le précède) : aucune valeur restée d'une autre passe n'est lue.
- **État caché.**
  - La sélection du joueur (selLignes, selRang, selN) vit dans `monde.travail`. Elle se déduit des pistes, que seul
    suivi.js écrit, pendant la passe (`grep "P_FINI\] = \|P_LATENT\] = " src/logique`) : la recopier à la passe de
    l'organisme 1 égale l'ancien tri de chaque trame. Elle est refaite après restauration (gardé, E1) et après copie
    (non gardé, E2).
  - decisionRivale (8 entiers par organisme) et `T.choix` sont remplis et lus dans le même tic.
  - Aucun état neuf n'est déclaré dans ce passage.
- **Allocations.**
  - vueEtat crée un Uint16Array seulement quand le tableau d'état change (restauration).
  - masqueDescente : le Float64Array(4N) n'est créé qu'à l'installation, et seulement si le point d'appel n'est pas
    neutre.
  - grandeursRetracter rend un objet neuf, côté page, hors du tic.
  - `publier('sortAnnonce', {…})` passe par le tampon des événements.
- **Essais affaiblis, seuils recalés.**
  - J2-06 : seuils tirés de la décision 54. Les noms changent parce qu'ils portaient les valeurs que la décision corrige ;
    les anciens noms sont cités en commentaire.
  - perf-j2 : refondu par la décision 44, ancien et nouveau cités.
  - J2-01 d : refondu selon la lettre de la décision 55, mais vide (défaut 3).
  - Aucun seuil n'est recalé sur le code.
- **Écarts relevés** : l'aperçu de Rétracter garde la résorption à 1 − e^−3 (défaut 10) ; la doc de grandeursRetracter
  dit « null », le code rend `{ r80: null, r60: null }` (défaut 12).

## Défauts

1. **Bloquant. `npm test` échoue hors de la dette (décision 31, § 8).**
   - Reproduction : `contre-corps/suite.sh` donne 14 échecs, dont 10 hors de la dette :
     - les cinq régressions du pavage centré (décision 53, au directeur) ;
     - versionEtat 1 (accusFlux) ;
     - tresor-croissance ;
     - J2-01 c ;
     - la ligne Éclaireuse de la décision 45 ;
     - le fait 9.
   - Attendu : au plus les quatre essais de la dette, ou un arbitrage écrit pour chacun des autres.
2. **Majeur. Contact : J2-01 c et J2-02 a manqués.**
   - Reproduction : `npm test` (0 cellule pour 10) et `node tools/percee.mjs --json` (0 percée sur 20).
   - Attendu : ces seuils, ou l'arbitrage de la grille (décision 55). La proposition de l'auteur (Appel du corps 1 au
     delà du front, veine tenue jusqu'au front) est à trancher.
3. **Majeur. J2-01 d refondu ne peut pas échouer sur sa règle.**
   - Reproduction : dans contact.js, `let R = 0 * r0 * m[j] …` (tenue nulle), puis `node --test
     --test-name-pattern="J2-01 d" tests/contact.test.mjs` : vert. L'auteur mesure la même limite : la veine imposée
     n'est au contact à aucun pas, sur les graines 1 à 3.
   - Attendu : un essai qui exerce la veine au contact. Proposition de l'auteur, que je reprends : `tenirVeine` à 400,
     et exiger au moins un pas où une cellule de la veine est au contact. L'essai serait alors rouge pour la même cause
     que J2-01 c, jusqu'à l'arbitrage.
4. **Majeur. Essais de la décision 60 intermittents sous charge ; la décision n'est pas tenue à la lettre.**
   - Reproduction 1, série R2 : à la 2e reprise (charge 6,63), « R2 : la passe n'alloue rien après la 300e même quand
     aucun compilateur ne compile isthmes » échoue : « 225 passes sans événement sur 264 allouent encore après la 300e
     (12256 octets en tout) ».
   - Reproduction 2 : structures-moteur entier à 5c16122, sous charge : « … cheminsChanges » rouge.
   - L'auteur dit lui-même qu'environ 1 partie sur 16 garde 16 octets par passe sous un délai de 100 ms.
   - Attendu : 0 échec sous charge, ou l'arbitrage de la proposition de l'auteur (lot-0b.md § 15).
5. **Majeur. tresor-croissance : cause non établie, critère non examiné un par un (décision 53).**
   - Reproduction : copie mut, chaque commit de 0277494 à a355c67 avec le pavage parti de x = 0 imposé (`pavage.sh`,
     boucle sur `git rev-list`).
     - L'essai est vert à 0277494, où le pavage est celui d'avant, en demi-pavages depuis chaque bord.
     - Il est rouge dès c8c7827, au pavage centré comme au pavage parti de x = 0 (« poussées : 0 »).
   - La comparaison de l'auteur au seul pavage parti de x = 0 ne prouve donc pas que la cause soit « ailleurs ». La
     bascule tombe à c8c7827, le changement de pavage. Le critère n'a pas été rejoué tel qu'écrit, comme la décision 53
     le demande.
   - Le rapport final (8eefa77, lot-r.md et lot-e.md § 12) range tresor-croissance et versionEtat 1 sous « pavage
     centré », contre le texte de lot-0a.md (« cause à chercher : pas le pavage » ; accusFlux).
   - Attendu : le critère de tresor-croissance rejoué selon la décision 53, et une seule cause écrite pour chaque échec.
6. **Majeur. Restes non faits.**
   - J2-05 : le puits rallumé sur un cœur repu et l'épingle d'Azur posée 60 tics avant n'ont pas d'essai.
   - J2-13 au tic qui suit une mort par contact : pas d'essai (`grep -rln "mort par contact" tests/` ne rend rien).
   - J2-15 (règle) relu selon la décision 58 : aucun essai.
   - Attendu : faits, ou reportés par écrit.
7. **Majeur. Fait 9 : conflit de nom.**
   - Constat : l'essai de E pose `evolution.exploratrice`, et marques.js lit `evolution.exploration`, déclaré par 0a.
   - Reproduction : `npm test`, « marques : fait 9… ; 0 ne suffit pas ».
   - Attendu : l'arbitrage du nom (la décision 42 b exclut l'alias), puis l'autre côté aligné.
8. **Majeur. Décision 45, ligne Éclaireuse.**
   - Reproduction : `npm test`, branchements, « Éclaireuse : l'allèle change le tic ».
   - Attendu : le branchement des rayons de l'Éclaireuse (croissance.js, transport.js).
9. **Majeur, au directeur. Les cinq régressions publiées du pavage centré.**
   - Ce sont le cœur repu, la coupe de tronc, le délié, l'exploration et J1-04a.
   - Reproduction : `pavage.sh` les rend vertes au pavage parti de x = 0. Elles sont rouges au pavage centré.
   - Attendu : votre arbitrage (proposition de l'auteur dans lot-0a.md).
10. **Mineur. L'aperçu de Rétracter garde l'ancienne résorption.**
    - Constat : apercuRendre (rendre.js:153) compte la part laissée à la résorption à 0,6 × (1 − e^−3) ≈ 57 %
      (`UN_MOINS_E_M3`, rendre.js:27). Rendre lui-même suit 0,6 × (1 − e^−1,8) ≈ 50 % en 3 pouls (tauTissu = 10 s,
      décision 54). rendre.test « aperçu de Rétracter » fige l'ancienne formule.
    - Conséquence : la page montre au joueur un écart « 76 % contre 57 % » au lieu de « 76 % contre 50 % ».
    - Attendu : votre décision. Proposition : l'aperçu tire la résorption de tauTissu, comme la décision 54, et l'essai
      est refondu avec ancien et nouveau cités.
11. **Mineur. La sélection refaite après une copie n'est gardée par aucun essai** (mutation E2). Aucun effet visible
    aujourd'hui. Attendu : un essai le jour où une jumelle publie une trame.
12. **Mineur.** La doc de grandeursRetracter (partie.js) et le titre de son essai disent « null ». Le code et l'essai
    rendent `{ r80: null, r60: null }`.
13. **Mineur, repris de contre-0a.md (défaut 7).** La seconde mesure d'alloc sur duelMiroir porte sur un monde sans
    naissance ni mort (« de 0 à 98 cellules ; mesure 2 : 0 naissances, 0 morts ») : le budget y est tenu sans effort.

## Au directeur

1. **Contact.** Il faut trancher la grille de la décision 55 et la refonte de J2-01 d (défauts 2 et 3).
2. **Pavage.**
   - Les cinq régressions sont à arbitrer (défaut 9).
   - Pour tresor-croissance, je propose de l'examiner comme les cinq autres, selon la décision 53 (défaut 5).
3. **versionEtat 1.** La proposition de l'auteur est de comparer hors d'accusFlux et de lire le tic dans le journal
   réenregistré.
4. **Fait 9.** Un seul nom (défaut 7).
5. **Décision 60.** Il faut statuer sur la lecture à la lettre et sur les essais intermittents (défaut 4).
6. **Aperçu de Rétracter.** Il faut l'aligner sur la décision 54 (défaut 10).
7. **Proposition.** Renvoyer 0a pour les défauts 5, 6 et 8, et 0b pour les défauts 4 et 6 (J2-15). Après vos
   arbitrages 1 à 6, une contre-épreuve courte rejouera la suite, les mutations ci-dessus et la série R2.
