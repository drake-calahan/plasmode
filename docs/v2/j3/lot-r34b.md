# Lot R34b du J3 : restes du Lichen et du Phage (§ 7.1, rang 14 bis)

Cahier du J3, décision 107 : « Lot R34b (rang 14 bis, tout de suite) : 104 (a), (b), (g) ; 105 (a), (d), (e), (f) ; plus
les mineurs restants de contre-r3 (garde sans notion coupe, mutation C5 ; case du télégraphe à Math.floor, mutation
C7) ». Critères touchés : J3-21 (`tests/lichen.test.mjs`), J3-22 (`tests/phage.test.mjs`), J3-60 (2)
(`tests/lieux-acte2.test.mjs`). Mutations dans `tools/sondes/mutations-r3.mjs` et `tools/sondes/mutations-r4.mjs`, avec
leurs fumées (décisions 78 f et 86 j). Aucune notion de commande neuve (rien à ajouter à `NOTION_DE_COMMANDE` ni à A1
(8)). Aucun run de CI, aucune poussée vers `essais/**` ni `batteries/**`. Tout au conteneur, **sous charge** (4 cœurs
partagés), `nice -n 19`, au plus deux processus lourds.

## 1. Fait

### 1.1 Commits (dans l'ordre, sur `j3`, après 1daaf62, la seconde contre-épreuve d'I3)

| Commit | Genre | Contenu |
|---|---|---|
| d97c182 | essais seuls | 104 (g) : `tests/lieux-acte2.test.mjs`, J3-60 (2) refondu (l'essai « accepte » passe valeur10 de 20 à 10, forme d'avant citée) et un essai neuf (11 et 20 refusés par `verifierLieu` et `chargerLieu`, 0 et 10 acceptés) ; vu en échec : 1 sur 3, « Missing expected exception: valeur10 11 » |
| 5ba046d | code | 104 (g) : `lieux/charger.js`, « lieu : lumière : valeur10 v (un entier de 0 à 10) » |
| c0cd318 | essai seul | 105 (a) : `tests/phage.test.mjs`, « J3-22 (Sphincter, décision 105 a) », `propagerPhage` seul sur 7 paires (facteurG_i, facteurG_j) ; vu en échec : « facteurG 0.8 et 0.8 : ι_j 0.23737487829598442, attendu 0.25304575405029706 » |
| a12d4c8 | code | 105 (a) : `rivales/phage.js`, l'étiquette × `FACTEUR_FERME` (0,02) sur la seule arête fermée, le flux seul ailleurs (forme d'avant citée) |
| 6d05300 | essai seul | fumée de `mutations-r4.mjs` : P23 neuve, P5 sur le code neuf, l'essai P17 à P22 refondu (forme d'avant citée) ; vue en échec, 1 sur 3 (22 identifiants) |
| bdec958 | outil | `mutations-r4.mjs` : P5 suit le code neuf (motif d'avant cité) ; P23 rend la forme d'avant (× facteurG sur un Sphincter ouvert) |
| 4b0091c | essais seuls | 104 (a) et (b) : `tests/lichen.test.mjs` (§ 1.2, § 1.3) ; vus en échec sur le code d'avant : 4 sur 17 (points 8, 15, 16, 17 ; « graine 1, hors Pacte », « veine 2880 : une coupe ([[62,"entaille",999]]) », « gué, un jeton libre : aucun Appel ») |
| 2f33526 | code | 104 (a) et (b) : `rivales/lichen.js`, `rivales/rivale.js`, `coupe.js` |
| 2508cb5 | essais seuls | fumées de `mutations-r3.mjs` (28 identifiants, L12 sur la zone du gué, L28 joue lieux-acte2) et de `lichen-r3.mjs` (seuil de coupe, zone, gardes) ; vues en échec, 2 sur 2 |
| 70a7b69 | outil | `mutations-r3.mjs` (L12 refondue, L22 à L28) et `lichen-r3.mjs` (seuil de coupe 0,25·Dmax, gardes en coupe et en entaille, pouls où le joueur tient le gué, graines gardées) |
| 706b118 | essai seul | fumée de `lichen-r3.mjs` : `poulsVeineVue` ; vue en échec, 1 sur 1 |
| e780c42 | outil | `lichen-r3.mjs` : `poulsVeineVue` (`veineDuGue` au début du tic, en lecture seule : mêmes empreintes du monde aux 10 graines qu'avant ce champ) |
| (ce commit) | documents | ce rapport, `modele.md` § 3.24 et § 3.25, `lot-r4.md` (§ 1.5), registres (`criteres.json`, `criteres.md`, `taches.md`, `batteries/budget.md`) |

### 1.2 104 (a) : la garde du gué sans seuil absolu

- **La veine** (`veineDuGue`, `rivales/lichen.js`) : l'arête e = 4·i + k du joueur de plus fort D (D > 0), ses deux
  cellules à lui, révélées au Lichen et dans la **zone du gué**, le carré de demi-côté `RAYON_GUE` = 4 autour du point
  `gue` (**Choix**, § 6), départagée par l'indice de l'arête. Plus de distance chanfrein ni de seuil 0,5·Dmax (forme
  d'avant citée dans l'en-tête de `lichen.js`).
- **Coupe ou entaille** (`gardeDuGue`, `rivales/rivale.js`) : décidée à la décision du pouls sur le D de l'arête :
  coupe si D ≥ `SEUIL_COUPE_GUE`·Dmax (0,25·3 600 = 900 pour le joueur), entaille sinon ; la ligne de télégraphe porte
  `acte` = `ACTES_GUE.coupe` (1) ou `ACTES_GUE.entaille` (2).
- **À l'échéance** (`couperDuGue(monde, c, e)`, `coupe.js`) : la coupe ôte la partie au-delà du segment **sans** la passe
  d'entaille du J2 (les arêtes de D ≥ 0,5·Dmax croisées) ; l'entaille divise par 2 le D de la seule arête visée
  (retrouvée du segment par `areteDuSegment`) si ses deux cellules sont encore au joueur, qu'elle n'est pas déjà
  entaillée et que t* > 0,5 ; sinon, c'est la coupe.
- **Essais** (`tests/lichen.test.mjs`, 17 essais) : « (gué, décision 104 a : coupe ou entaille) » : veines tenues de
  2 880 et 900 → une coupe au tic 62, aucune entaille ; 899 et 720 → l'entaille de la seule arête (36, 15) → (37, 15),
  D/2, aucune autre arête entaillée. « (gué, décision 104 a : zone, sans seuil absolu) » : sans veine tenue (D ≤ 2),
  une entaille au tic 62 ; gué (40, 24), hors du corps : rien en 250 tics ; gué (43, 20) : le segment visé est dans la
  zone, hors de la veine tenue (y = 15), puis une entaille. J3-21 (5) refondu sur une veine de 0,2·Dmax
  (`VEINE_ENTAILLE`, 720 ; forme d'avant citée) : une garde par pouls sur l'arête prévue (`areteAttendue` refondue :
  zone ± 4, plus fort D, indice, coupe si D ≥ 0,25·Dmax ou arête déjà entaillée), 10 pouls, graines 1 à 10 ; sous
  Pacte, aucune. Le gué de l'essai passe de (40, 24) à (40, 15) (forme d'avant citée) : sa zone tient la veine.

### 1.3 104 (b) : le jeton gardé

`reserveDuGue(monde, org)` rend 1 pour le Lichen d'un lieu à gué. `calculerCandidats` ne propose alors une action qui
prend un jeton (Appels, coupe étrangère, Poussée ; jamais de Morsure pour le Lichen) que si `jetonsDisponibles(org)` > 1 :
les jetons libres moins ceux que ses télégraphes en attente (Morsure, Poussée, coupe étrangère, la garde comprise)
prendront à leur échéance (**Choix**, § 6). Essai « (gué, décision 104 b) » : avec un jeton libre et un gué, aucun Appel ;
sans gué, des Appels ; deux jetons, des Appels ; deux jetons dont un promis à une coupe télégraphiée, aucun ; trois dont
un promis, des Appels ; en partie (notions appel et coupe, veine de 720), une garde à chacun des 11 pouls des 1 320
premiers tics, graines 1 à 10.

### 1.4 104 (g) : lumière valeur10 > 10 refusée

`verifierLieu` refuse `valeur10` > 10 (« lieu : lumière : valeur10 11 (un entier de 0 à 10) »), et `chargerLieu` aussi ;
J3-60 (2) refondu (essai « accepte » à 10, forme d'avant citée). Mutation L28.

### 1.5 105 (a) : le Sphincter et l'étiquette

`propagerPhage` : `fe = lireG === 1 && min(facteurG_i ; facteurG_j) === FACTEUR_FERME ? FACTEUR_FERME : 1` ; q_e × fe.
Sur un Sphincter fermé, × 0,02 ; sur un ouvert (× 0,8 pour le transport) et ailleurs, × 1 (le flux seul). L'essai neuf
appelle `propagerPhage` seul sur les paires (1, 1), (0,8, 0,8), (0,8, 1), (1, 0,8) → flux seul, et (0,02, 0,02),
(0,02, 1), (0,8, 0,02) → × 0,02. **J3-22 (5) rejoué** sur les graines 1 à 10 : 10 sur 10 (§ 5.3) ; la scène n'a qu'un
Sphincter fermé, les chiffres ne changent pas (ι aval ≤ 4,93e-4 ; témoin à 0,05 aux tics 488 à 497).

### 1.6 105 (d) et (e), C5 et C7 : déjà livrés, vérifiés

Ces points avaient été faits avant la décision, aux corrections après contre-épreuve :

- 105 (d) : essais « J3-22 (mort, repousse) » et « J3-22 (σ) » (0a9d59e, lot-r4.md § 8.3), pris par P17 (C8, ι non
  remis à 0), P18 (C9, tPhage non remis à 0) et P20 (C11, σ_i de la fin du transport) ;
- 105 (e) : J3-22 (6) sur les graines 1 à 10, tPhage non nul au tic 20 et aux tics 1 à 29 (0a9d59e, lot-r4.md § 8.2),
  pris par P22 ;
- C5 (garde sans notion coupe) : essai « (gué, m2 de contre-r3) » (4367ccf), mutation L19 ; C7 (case du télégraphe à
  `Math.floor`) : essai « (gué, m3 de contre-r3) » (4367ccf), mutation L20 (39ca49b).

Rien n'est changé ; les mutations sont rejouées sur la tête de ce lot (§ 5.1 et § 5.2).

### 1.7 105 (f) : documents alignés

`modele.md` § 3.25 : la scène « un gisement de S de 100 par case » (avant : « S inépuisable », n1 de contre-r4-b) ;
l'étiquette sur un Sphincter (105 a) ; σ_i pris au début du transport (105 d) ; ι et tPhage remis à 0 à la mort (105 d) ;
fluxSortant 8N (105 c) ; dénominateur (105 b). `lot-r4.md` § 1.5 : de même. Le commentaire « environ 40 % » de
`phage.js` était déjà corrigé à 4279743 (« que de 33 % (1,30e-2 → 8,74e-3 par tic) ») ; `grep -rn "environ 40"
src/logique/rivales/phage.js` ne rend rien. `modele.md` § 3.24 : la garde du gué de 104 (a) et (b).

## 2. État des critères

- **J3-21** : 17 essais sur 17 (§ 7) ; 104 (a), (b) et (g) livrés. La mesure en partie de 104 (a) se fait à L5 (Mer de
  sel) ; la sonde au conteneur (§ 5.4) en donne une première lecture sur duelMiroir. État : « passe », comme avant (les
  six points du critère tiennent).
- **J3-22** : 14 essais sur 14 ; la décision 105 adopte le Choix du dénominateur (b) et remplace celui du Sphincter (a),
  livré ici ; les points 2 et 5 tiennent sous la décision (10 sur 10). État : **passe** (il était « en cours jusqu'au
  lot R34b », 105 h).
- **J3-60** : « en cours » (les lignes des lieux viennent avec L2 à L7) ; le point 2 est refondu.

## 3. Non fait

- La mesure de 104 (a) sur la Mer de sel (L5) : le lieu n'est pas livré. Le réglage final (RAYON_GUE, 0,25) s'y fait.
- 104 (e) (R7 : Pacte posé par Traiter), 104 (h) (lumière à l'écran, I5), 104 (i) (ligne « apporté », R5) : autres lots.
- 105 (g) et (h) : rien à faire ici (excuse de J3-38 a ; La fièvre à L4).

## 4. Écarts

1. **Le gué de J3-21 (5) passe de (40, 24) à (40, 15)**, et sa veine de 0,8·Dmax à 0,2·Dmax : sous la règle neuve, le
   gué d'avant (zone y de 20 à 28) n'a aucune cellule du joueur, et une veine de 0,8·Dmax donne une coupe qui sépare
   l'aval de la barre ; l'aval meurt et la zone se vide (au tic 362 sur la graine 1, relevé en cours de lot au bloc-notes) : plus de garde aux pouls
   suivants. Le point 5 garde son sens (« une garde par pouls sur l'arête prévue, 10 pouls ; aucune sous Pacte ») ;
   formes d'avant citées dans l'essai.
2. **Le chiffre du commentaire de l'essai 104 (b)** (« sans la réserve, 2 à 8 pouls sur 11 ») vient d'un diagnostic au
   bloc-notes, non versé (réserve forcée à 0, notions appel et coupe, veine de 720 : jeton libre à 2 à 8 pouls sur 11,
   graines 1 à 10). La mutation L26 (la réserve ôtée) fait échouer l'essai (§ 5.1), mais à sa première assertion : elle
   ne rejoue pas ce chiffre. Il reste un commentaire, sans valeur de mesure.
3. **Les essais m1, m2, m3, M1, C3 et 6** de J3-21 passent au gué neuf (40, 15) sans autre changement.

## 5. Mesures (conteneur, 4 cœurs partagés, `nice -n 19`, sous charge)

### 5.1 Mutations du Lichen (`tools/sondes/mutations-r3.mjs`, une à la fois, copie jetable de 70a7b69)

`nice -n 19 node tools/sondes/mutations-r3.mjs /home/user/mut-r34b-r3 --json` (copie retirée ensuite) : code 0, **28 sur
28 prises** (`tests/lichen.test.mjs`, 17 essais ; L28 : `tests/lieux-acte2.test.mjs`, 8 essais) ; 9 min 17 s réel.

| Mutation | Échecs | Essais qui échouent |
|---|---|---|
| L1 Morsure du Lichen gardée (partie 2 § 6.1) | 1 | J3-21 (3) |
| L2 le sucre sans seuil de biomasse | 2 | (1), (2) |
| L3 le sucre n'est pas apporté | 1 | (2) |
| L4 le sucre dans le stock mobile | 2 | (1), (2) |
| L5 le sucre deux fois par tic | 1 | (2) |
| L6 Épargner calculé | 1 | (4) |
| L7 Dévorer remplace Épargner fermé | 1 | (4, lieu sans Épargner) |
| L8 la garde sous Pacte | 1 | (5) |
| L9 la garde sans jeton libre à la décision | 1 | (6) |
| L10 sans jeton à l'échéance, le refus publié | 1 | (6) |
| L11 le départage par indice inversé | 2 | (5), (104 a : coupe ou entaille) |
| L12 la zone du gué sans bord (refondue) | 2 | (5), (104 a : zone) |
| L13 la garde à chaque décision | 3 | (5), (104 a : zone), (104 b) |
| L14 la coupe du gué soumise à l'acceptation | 4 | (5), (C3), (104 a : coupe ou entaille), (104 a : zone) |
| L15 le Lichen bat toutes les 60 tics | 4 | (pouls), (5), (104 a : zone), (104 b) |
| L16, L17 le chargeur sans lumière, sans gué | 1 chacune | (lieu) |
| L18 le sort avant la garde (C2) | 1 | (m1) |
| **L19 la garde ne lit pas la notion coupe (C5)** | 1 | (m2) |
| **L20 la case du télégraphe sans arrondi (C7)** | 1 | (m3) |
| L21 la commande couper atteint la coupe du gué (M1) | 1 | (M1) |
| **L22** seuil de coupe 0,5·Dmax au lieu de 0,25 | 1 | (104 a : coupe ou entaille) |
| **L23** coupe et entaille inversées | 4 | (5), (104 a : coupe ou entaille), (104 a : zone), (104 b) |
| **L24** la coupe du gué garde l'entaille du J2 | 4 | (5), (104 a : coupe ou entaille), (104 a : zone), (104 b) |
| **L25** une arête déjà entaillée entaillée encore | 1 | (5) |
| **L26** aucune réserve de jeton | 1 | (104 b) |
| **L27** la réserve sans les télégraphes en attente | 1 | (104 b) |
| **L28** valeur10 > 10 acceptée | 1 | J3-60 (2, décision 104 g) |

L12 est refondue (son motif d'avant, le seuil de la veine, n'existe plus ; forme d'avant citée dans la sonde).

### 5.2 Mutations du Phage (`tools/sondes/mutations-r4.mjs`, une à la fois, copie jetable de 70a7b69)

`nice -n 19 node tools/sondes/mutations-r4.mjs /home/user/mut-r34b-r4 --json` (copie retirée ensuite) : code 0, **23 sur
23 prises** (`tests/phage.test.mjs`, 14 essais ; P19 aussi `tests/rivales-matiere.test.mjs`, 15 essais) ; 2 min 36 s réel.
P1 « f_i ôté de q_e » (partie 2 § 6.1) 7 ; P2 3 ; P3 3 ; P4 2 ; P5 (le facteur ôté, sur le code neuf) 2, J3-22 (5) et
(Sphincter, 105 a) ; P6 1 ; P7 8 ; P8 2 ; P9 3 ; P10 3 ; P11 à P16 1 chacune ; **P17** (C8, ι non remis à 0 à la mort) 1
et **P18** (C9, tPhage de même) 1, « J3-22 (mort, repousse) » ; P19 (fuite de S) 3 sur 15 ; **P20** (C11, σ_i de la fin
du transport) 2, « J3-22 (σ) » et (Sphincter, 105 a) ; P21 2 ; **P22** (tPhage non déterministe hors de la graine 1) 4,
dont J3-22 (6) ; **P23** (× facteurG sur un Sphincter ouvert, la forme d'avant de 105 a) 1, « J3-22 (Sphincter, décision
105 a) ». 105 (d) et (e) tiennent donc par leurs essais.

### 5.3 Le Phage en scène (`tools/sondes/phage-r4.mjs --graines 1-10`, 1 200 tics, avec et sans Sphincter)

Bilan : `point5 10`, `avalMaxSphincter 0.0004928406176534712`, `temoinAuDessus 10` (témoin à 0,05 aux tics 488 à 497),
`ticsHors 0`, `maxIota 1`, `minIota 0`, `mortsPhage 82`, `pireMatiere 3.87e-15`, flux de l'arête 20 → 21 1,30e-2 (témoin)
et 8,74e-3 (Sphincter fermé) ; 1,8 s pour les 20 parties (sous charge). Les mêmes chiffres qu'au lot R4 (lot-r4.md
§ 5.2) : la scène n'a qu'un Sphincter fermé, que 105 (a) ne change pas.

### 5.4 La garde du gué en partie (`tools/sondes/lichen-r3.mjs --graines 1-10 --tics 6000 --json`)

duelMiroir nourri à l'acte II, le joueur à intentions, l'organisme 2 fait Lichen, lumière 1 partout, gué au centre
(60, 60) ; 45 s réel pour les 10 graines (sous charge).

| Graine | Cellules 1 / 2 | Pouls où le joueur tient le gué | Veine vue | Gardes (coupe / entaille) | D max du joueur (au gué) |
|---|---|---|---|---|---|
| 1 | 627 / 80 | 39 | 0 | 0 / 0 | 1 353,7 (1 347,8) |
| 2 | 488 / 94 | 39 | 27 | 0 / 27 | 785,5 (785,5) |
| 3 | 593 / 170 | 38 | 0 | 0 / 0 | 676,1 (662,5) |
| 4 | 604 / 137 | 39 | 6 | 0 / 6 | 939,7 (939,7) |
| 5 | 610 / 155 | 38 | 0 | 0 / 0 | 1 136,1 (1 136,1) |
| 6 | 606 / 256 | 39 | 0 | 0 / 0 | 1 066,9 (1 065,3) |
| 7 | 509 / 427 | 39 | 0 | 0 / 0 | 623,3 (616,1) |
| 8 | 521 / 224 | 38 | 0 | 0 / 0 | 1 129,4 (1 129,4) |
| 9 | 304 / 284 | 39 | 23 | 0 / 23 | 967 (967) |
| 10 | 240 / 211 | 37 | 0 | 0 / 0 | 656,1 (573,5) |

Bilan : `poulsGueTenu 385`, `poulsVeineVue 56`, `poulsTenusAgis 56`, `gardesCoupe 0`, `gardesEntaille 56`,
`grainesTenues 10`, `grainesGardees 0`, `partJoueur 0.8`, `victoiresLichen 2`, `morsures2 0`, `devorer2 0`,
`poulsJetonLibre 454` sur 500. Avant le lot (lot-r3.md § 5), 0 coupe sur 10 graines.

Lecture : **chaque pouls où la veine est vue a sa garde** (56 sur 56) ; mais le joueur tient le gué à 385 pouls et la
veine n'est vue qu'à 56, dans 3 graines. Le D au gué est > 0 dans les 10 graines (`maxDGue` de 573,5 à 1 347,8) : le
filtre qui reste est la révélation (les deux cellules de l'arête révélées au Lichen, Choix confirmé par 104 c). Le
critère de 104 (a) (« au moins une coupe ou entaille par pouls où le joueur tient le gué, dans 8 graines sur 10 ») n'est
pas atteint sur cette scène : 0 graine sur 10. Le gué de duelMiroir est posé au centre, loin du Lichen ; la mesure qui
compte est à L5, sur la Mer de sel (§ 6, point 1).

## 6. Au directeur

1. **104 (a) et la révélation.** Sur duelMiroir, la garde agit à chaque pouls où elle voit la veine (56 sur 56), mais
   elle ne la voit qu'à 56 des 385 pouls où le joueur tient le gué (§ 5.4) : la veine est prise sur les cellules
   révélées au Lichen (104 c). Proposition : à L5, mesurer d'abord si le Lichen de la Mer de sel voit le gué (son
   territoire touche-t-il la zone ?) ; s'il ne le voit pas, deux voies : le gué révélé au Lichen par la règle du lieu
   (sa zone toujours lue), ou une zone plus grande. Rien n'est changé ici.
2. **`RAYON_GUE` = 4 (Choix)** : « traverse le gué » est lu comme « ses deux cellules dans le carré de demi-côté 4 autour
   du point `gue` » (9 × 9 cellules ; le gué de la Mer de sel a 8 colonnes, x de 84 à 91). À confirmer ou régler à L5.
3. **Lecture de « coupe si D ≥ 0,25·Dmax, entaille sinon »** : prise à la lettre. Elle est l'inverse de la règle du J2
   (une coupe entaille les arêtes fortes, de D ≥ 0,5·Dmax) : ici une veine forte est coupée, une faible entaillée, et
   la coupe du gué saute la passe d'entaille du J2. À confirmer.
4. **Le mode se décide à la décision** (au télégraphe, sur le D de ce tic), pas à l'échéance 60 tics plus tard. À
   confirmer.
5. **Une arête déjà entaillée est coupée** (une entaille ne s'empile pas) ; une entaille dont l'arête n'est plus au
   joueur, ou dont t* ≤ 0,5, devient une coupe. À confirmer.
6. **D > 0 exigé** pour la veine (une arête de D nul ne porte rien). À confirmer.
7. **La réserve compte les télégraphes en attente** (Morsure, Poussée, coupe étrangère) : sans cela, une coupe
   télégraphiée rendrait le jeton gardé à un Appel (mutation L27). À confirmer.
8. **En mode coupe, le joueur perd l'aval et ne tient plus le gué** : sur sceneLichen, une veine de 0,8·Dmax coupée au
   gué sépare l'aval de la barre, qui meurt (§ 4, écart 1). Le seuil 0,25·Dmax rend la coupe fréquente sur un tronc ;
   à régler à L5 avec la mesure du critère.

## 7. Suite complète, vérificateur, registres

Toutes les durées sont sous charge (conteneur, 4 cœurs partagés, `nice -n 19`).

**Suite complète** (`nice -n 19 npm test`, sur e780c42 et les documents de ce commit, non encore commis) : `# tests
2060`, `# pass 2054`, `# fail 6`, `# skipped 0`, `# todo 0`, `# duration_ms 908649` (≈ 15,1 min). Les six échecs sont
exactement ceux de la dette : 426, 427 (« coupe de tronc est contournée », « vraie boucle »), 540 (« exploration sans
cible reste clairsemée »), 542, 543 (« famine … le tiers lointain survit »), 1953 (« trésor : à deux nutriments … base de
non-régression prise à 05807ab ») ; aucun échec d'allocation intermittent à ce passage.

**Vérificateur** (`nice -n 19 npm run verifier`) : code 0 ; « documents : 6 actes, un épilogue, 23 lieux, tableau des
actes à jour », « recalages : 0 lieu livré, 0 clé changée, toutes inscrites », « vérification : 220 fichiers, syntaxe
correcte ».

**Registres** : `node tools/verif-j3.mjs --registre` rend `"ok":true`, 114 critères (`passe` 10, `a faire` 74,
`en cours` 29, `echoue` 1) : J3-22 passe à « passe » (sous la décision 105), J3-21 reste « passe », J3-60 « en cours ».
`node tools/verif-j3.mjs --taches` rend `"ok":true`, aucune violation, deux attentes : P0-2 et R34b-1 (« aucune
contre-épreuve inscrite »). `criteres.md` rendu par `node tools/verif-j3.mjs --criteres-md`. Budget : ligne R34b, 0 run,
0 heure-cœur (projection écrite avant toute poussée : aucune poussée vers `essais/**` ni `batteries/**`).
