# Tâche T6 du J3 : décisions 76 et 78 (§ 0.12 du cahier du J3)

Tête de départ : 0a10926 (contre-épreuve de C1d ; ordre de la décision 79 : C1d, puis T6). Branche `j3`. Aucun run de
CI : tout le travail est local, au conteneur. Toutes les durées sont **sous charge** (machine de 4 cœurs partagés, calculs
sous `nice -n 19`, au plus 2 processus lourds).

## 1. Fait

### 1.1 Commits

| Commit | Genre | Contenu | Vu en échec avant le code |
|---|---|---|---|
| 9c579ed | essais | 76 (b) tests/verif-contact.test.mjs ; 76 (c) tests/donnees-lieux.test.mjs ; 76 (h) tests/sauvegarde-j2.test.mjs (essai neuf, commentaire de l'essai J2-46 refondu corrigé) et tests/plafond.test.mjs (commentaire) | 76 (b) : « expected 'function', actual 'undefined' » (finContact absent) ; 76 (c) : l'ancienne phrase « … n'y perce pas avant la ronde 4 » ; 76 (h) passe à l'état présent (garde, § 1.3) |
| a92dead | essais | 78 (a) et (b) tests/retenue.test.mjs ; 78 (e) tests/trame-j3.test.mjs (deux essais) | 78 (b) : « expected 0, actual 8.333333333333333e-8 » (le reste dans la réserve) ; 78 (a) et (e) passent à l'état présent (gardes, mutations au § 2) |
| 83df9b1 | essais | 78 (f) fumée des quatre sondes (tests/outils-diagnostic.test.mjs) | 4 sur 4 : « Cannot find module …/tools/sondes/… », code 1 au lieu de 0 |
| 2564d84 | essais | 76 (d) trois titres renommés, chacun avec un commentaire qui cite le titre d'avant et la décision | — (renommage seul) |
| 32a3785 | code | 76 (b) tools/verif-contact.mjs | 8 sur 8 (tests/verif-contact.test.mjs) |
| d19a0d4 | données | 76 (c) src/logique/lieux/notions.json | 21 sur 21 (tests/donnees-lieux.test.mjs) |
| cb72482 | code | 78 (b) src/logique/retenue.js ; docs/v2/modele.md § 3.16 (78 b et 78 c) | 15 sur 15 (tests/retenue, retenue-apercu) |
| a970e1f | outils | 78 (f) tools/sondes/paiement-p.mjs, grenier.mjs, colonie.mjs, retenue-apercu.mjs | 4 sur 4 (fumée) |

Puis les commits des registres (taches.md), de la dette, des errata, du budget et de ce rapport.

### 1.2 Décision 76

- **(a) Chronique de Premier contact** : la ligne adoptée, « 10:00 | Sans victoire, la fin datée tombe : défaite | Fin à
  6 000 tics | Rejouer | — », est écrite en note datée (« Note datée du 12/12/2026 (décision 76 du J3) ») au cahier du J2
  copié sous travail/cahiers/ (jalon2.md, juste après la chronique de Premier contact ; la ligne de 12:00 et tout le reste
  du fichier inchangés ; md5 de départ f1a98976…, égal à la copie de travail ; diff après écriture : 5 lignes ajoutées,
  aucune ôtée ; fichier relu 10 s après l'écriture), et à docs/v2/j3/dette.md § 6, juste après la ligne de la dette Z1.
- **(b) tools/verif-contact.mjs** lit la fin dans contact.json : `finContact()` (6 000) ; `mercieAtteinte(r, fin)` et
  `extinctionAvantMerci(r, fin)` ne comptent qu'un instant avant la fin ; `verdictContact(lignes, { fin })` (fin du lieu
  par défaut) ; `jouerContact` et `--duree` prennent la fin du lieu par défaut ; `--fin` au verdict lit des relevés d'une
  autre fin ; la ligne publiée porte `fin`. Plus aucun « 7200 » dans l'outil (l'essai le garde). Les relevés d86 du J2
  passent toujours (mercis aux tics 2 791 à 4 671, avant 6 000).
- **(c) notions.json** : « … la Morsure seule n'y perce presque jamais avant la fin datée » (preuve de la décision :
  privé de Trancher, 212 défaites sur 240 à 6 000, run 48905713030).
- **(d) Trois titres renommés**, chacun avec un commentaire « renommé par la décision 76 (d) du J3 … Titre d'avant : … » :
  l'essai de 69 (f) de tests/verif-j3.test.mjs (« la table d'exceptions n'a, pour la décision 69 (f), que 09a7fe2 … ») ;
  l'essai de 68 (a) de tests/carnet-acte1.test.mjs (« … — cœur, cellule, instant — ; aucune ligne neuve hors celle de la
  décision 74 (b) ») ; l'essai du point 5 de J3-04 de tests/tissus-passifs.test.mjs (« … (inhibition latérale, Q ≥ 0,2,
  décision 73 b) »), dont le commentaire d'en-tête est mis d'accord. Aucun autre renommage ; corps des essais inchangés ;
  aucun fichier ne cite les anciens titres (recherche dans tests/, tools/, src/ et les JSON).
- **(e)** Choix de T5 pour 74 (b) confirmé : rien à faire.
- **(f) lot-t4.md** : section « Errata » ajoutée en fin de fichier, datée, qui donne `node tools/bilan-t4.mjs` ; le corps
  du rapport ne change pas.
- **(g) J2-32 à La lampe** inscrit à dette.md § 6, lot A1 (65 victoires sur 100 avec 0,5 × tenir + 0,5 × F6 ; 56 avant ;
  lot-t2.md § 4.3 ; décision 68 h).
- **(h) Sauvegardes d'avant la décision 72** : l'essai neuf de tests/sauvegarde-j2.test.mjs restaure une sauvegarde v2 de
  Premier contact (fin 7 200) sous les données présentes du lieu (fin 6 000) : la fin restaurée est 7 200, la partie est
  encore en cours au tic 6 001 et finit ['gagne', 6 290, 'objectif'] ; une partie neuve (graine 1, expert privé de
  Trancher) finit ['perdu', 5 999, 'finDatee'] ; une partie neuve sauvegardée au tic 60 et restaurée avec un lieu à fin
  7 200 garde 6 000 (l'argument de lieu est inerte pour la fin). Le commentaire de l'essai J2-46 refondu (argument
  `contact7200` sans effet sur R, seulement sur Q) est corrigé, de même que celui de tests/plafond.test.mjs (R2, R3).
- **(i)** Projection écrite à budget.md avant toute poussée : T6 ne pousse ni vers essais/** ni vers batteries/**
  (projection : 0 partie, 0 heure-cœur au plafond) ; ligne locale au budget.

### 1.3 Décision 78

- **(a) J3-05 point 3** : essai neuf (tests/retenue.test.mjs) : sur les graines 1 à 10, sceneColonie à Piller, le tic du
  lysat décroît strictement de 6 à 9 à 13 cellules tenues, et la colonie tenue entière (13 cellules) lyse avant 1 800
  tics ; il vérifie aussi que la scène pose bien `delta` cellules du joueur sur la colonie. Aucune donnée de la colonie ne
  change. Graine 1 (sonde du dépôt) : 6 → 4 268, 9 → 1 677, 13 → 972.
- **(b) Reste d'un lysat** : règle neuve dans retenue.js (`repousser`) : au tic du lysat, la réserve des cellules de sol de
  la colonie passe au brûlé du même nutriment, puis la colonie devient stérile et `lysat` est publié. Essai : colonie seule
  (sceneColonie sans organisme, N0 = 5e-7) : au premier tic, stérile, un `lysat`, réserve nulle sur toutes ses cellules,
  brûlé accru de N0 (à 1e-12 près), matière exacte, rien ne change pendant 120 tics. Dans sceneColonie sous Piller, N vaut
  exactement 0 au tic du lysat (graines 1 à 10, 13 cellules ; graine 1 à 6 et 9 cellules) : la règle ne change aucune
  partie mesurée. La mutation 5 de J3-10 (le P du lysat disparaît) fait échouer l'essai (§ 2).
- **(c) État des colonies** : colonieK, colonieTaux, sterile restent dans etatJ2 ; la lecture du § 5.2 de la partie 1
  est écrite à docs/v2/modele.md § 3.16 (et rappelée à lot-c2.md § 8). Aucun code.
- **(d)** Choix de C2 confirmés : rien à faire (rappelés à lot-c2.md § 8).
- **(e) Mineurs de contre-c2-b** : essai de 73 f joué aux 10 phases du bloc 1/s (demande posée après d = 0 à 9 tics : une
  publication chacune, au tic t0 + 1 200) ; scène à deux organismes (20 × 8, K = 2, acte II) : champs 36 et 37 à 0 sur les
  cellules de l'autre souche à chaque tic pendant 1 300 tics (champ 36 non nul sur le joueur), les deux typeEnAttente
  publiés dans le monde (org 1 et 2) et la trame ne porte que celui du joueur. lot-c2.md remis d'accord (en-tête, § 3,
  § 6) et § 8 d'errata.
- **(f) Sondes au dépôt** : tools/sondes/paiement-p.mjs (c1c/sonde-a), grenier.mjs (c1c/sonde-e, e2, e3), colonie.mjs
  (c2/proto et contre-c2-b/sonde-mort), retenue-apercu.mjs (c2/proto-apercu), chacune avec son essai de fumée ; le dépôt
  lu par défaut est celui de la sonde (aucun chemin du conteneur écrit). Rejouées sur ce dépôt, leurs sorties sont égales
  à celles des sondes d'origine (paiement-p, grenier : quatre modes ; colonie : 4 268, 2 741, 2 071, 1 677, 972 ;
  retenue-apercu : cran 2, P 0,0451 et 0,0467, N 0,0264 et 0,0276). lot-c1.md § 12.11 et lot-c2.md § 8 citent les chemins
  par une ligne d'errata datée. (La sonde de la gaine était déjà au dépôt, versée par C1d.)

### 1.4 Registres

- docs/v2/j3/taches.md : ligne T6 ; hash de la contre-épreuve de C1d reporté (0a10926).
- docs/v2/j3/batteries/budget.md : ligne locale de T6 et projection (aucune poussée).
- docs/v2/j3/dette.md § 6 : deux lignes (76 a, 76 g).
- docs/v2/j3/criteres.json : non touché (aucune décision de T6 ne change un critère enregistré ; J3-05 point 3 est porté
  par l'essai).

## 2. Mutations (une à la fois, rendues ensuite)

| Point | Mutation | Essai | Résultat |
|---|---|---|---|
| 76 (b) | la fin ignorée au verdict (`avant(t) = t ≥ 0`) | verif-contact, 76 (b) | prise (« expected false, actual true ») |
| 76 (b) | la fin comptée gagnée (`t ≤ fin`) | idem | prise |
| 76 (h) | la fin du lieu reposée à la restauration (`lieu.fin = source.fin` après `restaurer`, copie /home/user/t6-jet) | sauvegarde-j2, 76 (h) | prise (« expected 7200, actual 6000 ») |
| 78 (a) | la scène tient 13 cellules quel que soit delta (scenes.js) | retenue, 78 (a) | prise (« expected 6, actual 13 ») |
| 78 (b) | mutation 5 de J3-10 : le reste du lysat disparaît (réserve à 0, rien au brûlé) | retenue, 78 (b) | prise (matière) |
| 78 (b) | le reste laissé au sol | idem | prise (« expected 0, actual 8.33e-8 ») |
| 78 (e) | garde `pas === 1` ôtée (n1 de contre-c2-b) | trame-j3, 10 phases | prise |
| 78 (e) | champs 36 et 37 écrits sur toute cellule vivante (n2) | trame-j3, deux organismes | prise (« expected 0, actual 5 ») |
| 78 (e) | typeEnAttente de toute souche dans la trame | idem | prise |
| 78 (f) | champ `cellules` ôté de la sonde de la colonie | fumée colonie | prise |
| 78 (f) | mode inconnu accepté par la sonde du grenier | fumée grenier | prise (« expected 2, actual 0 ») |

Survivante : aucune.

## 3. Non fait

- Les sondes des contre-épreuves (sondes à elles, dans leur scratchpad) et celles du rapport de C1b (lot-c1.md § 10 :
  mesures-j304.mjs, grenier.mjs, grenier2.mjs) ne sont pas versées : la décision 78 (f) nomme les rapports de C1c et de
  C2 ; ses premiers mots (« toute sonde dont un rapport cite les chiffres ») pourraient s'étendre à elles (§ 6, point 2).
  Les deux sondes de contre-c2-b pour n1 et n2 (sonde-b7, sonde-b8) sont devenues les essais de 78 (e).
- Les variantes à 6 cellules de lot-c2.md § 5 (corps de rayon 5 à 7, pont élargi, réserves vides) ne se rejouent pas :
  elles venaient de paramètres d'une scène de travail que sceneColonie n'a pas (dit à l'errata).

## 4. Écarts

1. **76 (h), forme de l'essai.** La décision écrit « sauvegarde à fin 7 200 restaurée : la partie finit à 7 200 ». Une
   sauvegarde ancienne de Premier contact jouée sans commande gagne avant 7 200 (6 290), et une partie privée de Trancher
   reprise d'une sauvegarde fabriquée gagne aussi (6 030, 6 500) : une fin « à 7 200 » n'est pas atteignable sans monter
   une partie qui ne gagne pas. L'essai garde donc ce que la règle dit : la fin restaurée est 7 200, la partie passe le tic
   6 000 en cours et finit après lui ; la partie neuve finit au tic 5 999 (finDatee). Le comportement gardé est celui
   qu'avait déjà le code (restaurerPartie reprend la fin de la sauvegarde) : l'essai passe à l'état présent, et sa
   mutation (§ 2) le fait échouer.
2. **78 (a) et (e)** : essais gardes, qui passent à l'état présent (aucune règle à changer) ; leurs mutations sont au § 2.
3. **78 (b)** : la règle ne change aucune mesure publiée (N vaut exactement 0 au lysat dans sceneColonie) ; l'essai monte
   donc une colonie seule de N0 = 5e-7.
4. **Sonde paiement-p, cuirasses** : rejouée à la tête de T6, les cuirasses du front tombent aux tics 325 à 328 ; lot-c1.md
   § 12.11 écrit 325 à 329 (à a6af18d). La sonde d'origine rend la même chose que celle du dépôt sur ce dépôt ; l'errata
   le dit, le corps du rapport n'est pas changé.
5. La note du cahier du J2 (76 a) est une note ajoutée sous la chronique, non une ligne de tableau : la consigne est de
   ne rien réécrire d'autre du fichier.

## 5. Mesures (sous charge)

| Quoi | Valeur | Commande |
|---|---|---|
| Essais 76 vus en échec (9c579ed) | 3 essais : 1 passe (76 h), 2 échouent (76 b, 76 c) ; les quatre fichiers : 44 essais, 42 passent | `nice -n 19 node --test tests/verif-contact.test.mjs tests/donnees-lieux.test.mjs tests/sauvegarde-j2.test.mjs tests/plafond.test.mjs` |
| Essais 78 vus en échec (a92dead) | 4 essais : 3 passent (78 a, 78 e × 2), 1 échoue (78 b), 6,5 s | `nice -n 19 node --test --test-name-pattern="78 \(" tests/retenue.test.mjs tests/trame-j3.test.mjs` |
| Fumée des sondes vue en échec (83df9b1), puis après a970e1f | 4 sur 4 échouent (module absent) ; 4 sur 4 passent, 4,9 s | `nice -n 19 node --test --test-name-pattern="décision 78 f\|décisions 78 a et f" tests/outils-diagnostic.test.mjs` |
| Tic du lysat sous Piller, graine 1 | 6 : 4 268 ; 7 : 2 741 ; 8 : 2 071 ; 9 : 1 677 ; 13 : 972 ; 2,5 s | `nice -n 19 node tools/sondes/colonie.mjs` |
| Aperçu de la Retenue (20 graines, chauffe 300) | crans 0 et 1 : 0 ; cran 2 : P 0,0451 / 0,0467, N 0,0264 / 0,0276 ; 4,9 s | `nice -n 19 node tools/sondes/retenue-apercu.mjs` |
| Paiement en P (bande, front) | organes 150 à 162 ; demande 179 ; cuirasses 325 à 328 ; 0,4 s | `nice -n 19 node tools/sondes/paiement-p.mjs` |
| Greniers (trois scènes ; Éveil ; veines tenues ; disque) | égaux à la sonde de C1c (disque : 4 greniers au tic 2 649 ; veines : premier grenier au tic 599) ; Éveil 3,2 s | `nice -n 19 node tools/sondes/grenier.mjs . scenes\|eveil\|veines\|disque` |
| Verdict des relevés d86 du J2 sous la fin lue | passe (expert 5 mercis, novice 4) | `node tools/verif-contact.mjs --verdict docs/v2/j2/verif-contact-d86-expert.jsonl docs/v2/j2/verif-contact-d86-novice.jsonl` |
| Registre des tâches | ok, aucune violation ; T6 attend sa contre-épreuve | `node tools/verif-j3.mjs --taches` |
| Suite complète (à a970e1f, code final de T6) | 1 663 essais, 1 657 passent, 6 échouent, les six de la dette : coupe de tronc contournée (350), vraie boucle (351), exploration clairsemée (449), les deux famines du tiers lointain (451, 452), « trésor : à deux nutriments … base de non-régression prise à 05807ab » (1571) ; aucun essai d'allocation R2 en échec, aucun rejoué seul ; 11 min 45 s, 33 min 25 s de temps processeur | `nice -n 19 npm test` |
| Vérificateur | code 0 (« vérification : 192 fichiers, syntaxe correcte ») | `nice -n 19 npm run verifier` |

## 6. Au directeur

1. **76 (h)** : l'essai garde « la sauvegarde fait foi » par une partie qui passe 6 000 et gagne à 6 290, non par une
   partie qui finit à 7 200 (écart 1). Si la décision veut une partie qui finit au tic 7 200 exactement, il faut une scène
   montée qui ne gagne pas ; à dire.
2. **78 (f), portée** : versées, les sondes des rapports de C1c et de C2. Restent hors dépôt les sondes de lot-c1.md § 10
   (C1b : mesures-j304.mjs, grenier.mjs, grenier2.mjs) et celles des contre-épreuves. Les verser aussi, ou s'en tenir aux
   deux rapports que nomme la décision ?
3. **Cuirasses du front** : 325 à 328 à la tête de T6 contre 325 à 329 écrit à lot-c1.md § 12.11 (écart 4) ; sans effet
   sur un verdict, signalé.
4. La seconde contre-épreuve de T6 est à faire avant I1 (décision 79).
